package br.edu.ufersa.smh.paciente;

import br.edu.ufersa.smh.common.vo.Cpf;
import br.edu.ufersa.smh.common.vo.Nome;
import br.edu.ufersa.smh.leito.model.Leito;
import br.edu.ufersa.smh.leito.LeitoRepository;
import br.edu.ufersa.smh.leito.exception.LeitoOcupadoException;
import br.edu.ufersa.smh.paciente.dto.PacienteDTO;
import br.edu.ufersa.smh.paciente.dto.PacienteResponse;
import br.edu.ufersa.smh.paciente.dto.PacienteUpdateDTO;
import br.edu.ufersa.smh.paciente.exception.PacienteComSensoresException;
import br.edu.ufersa.smh.paciente.exception.PacienteJaCadastradoException;
import br.edu.ufersa.smh.paciente.exception.PacienteNaoEncontradoException;
import br.edu.ufersa.smh.sensor.SensorPacienteRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
class PacienteService {
    private final PacienteRepository pacienteRepository;
    private final SensorPacienteRepository sensorPacienteRepository;
    private final LeitoRepository leitoRepository;

    @Transactional(readOnly = true)
    public List<PacienteResponse> listarPacientes() {
        return pacienteRepository
                .findAllByAtivoTrue()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PacienteResponse buscarPaciente(Integer id) {
        return toResponse(validarPaciente(id));
    }

    @Transactional
    public PacienteResponse cadastrarPaciente(PacienteDTO dto) {
        String cpfLimpo = dto.cpf().replaceAll("\\D", "");
        Cpf cpfVo = new Cpf(cpfLimpo);

        if (existePaciente(cpfVo)) {
            throw new PacienteJaCadastradoException("Paciente ja cadastrado: " + dto.nome());
        }

        Paciente paciente = toEntity(dto, cpfVo);
        paciente = pacienteRepository.save(paciente);

        if (dto.numeroLeito() != null && !dto.numeroLeito().isBlank()) {
            vincularLeito(paciente, dto.numeroLeito());
        }

        return toResponse(paciente);
    }

    @Transactional
    public PacienteResponse atualizarPaciente(Integer id, PacienteUpdateDTO dto) {
        Paciente paciente = validarPaciente(id);

        paciente.atualizarDados(
                new Nome(dto.nome()),
                dto.dataNascimento(),
                dto.sexo(),
                dto.telefone(),
                dto.email(),
                dto.endereco(),
                dto.numero(),
                dto.complemento(),
                dto.bairro(),
                dto.cidade(),
                dto.estado(),
                dto.cep(),
                null,
                dto.statusClinico(),
                dto.observacoes()
        );

        atualizarVinculoLeito(paciente, dto.numeroLeito());

        return toResponse(pacienteRepository.save(paciente));
    }

    @Transactional
    public void deletarPaciente(Integer id) {
        Paciente paciente = validarPaciente(id);

        boolean leitoOcupado = leitoRepository.existsByPaciente_IdPaciente(id);
        if (leitoOcupado) {
            throw new LeitoOcupadoException("O paciente: " + id + " está ocupando um leito; desocupe-o antes de excluir");
        }

        boolean pacienteVinculado = sensorPacienteRepository.existsByIdPaciente(id);
        if (pacienteVinculado) {
            throw new PacienteComSensoresException("O paciente: " + id + " possui sensores conectados a ele, remova-os antes de excluir");
        }

        paciente.darAlta();
    }

    private boolean existePaciente(Cpf cpf) {
        return pacienteRepository.existsByCpf(cpf);
    }

    private Paciente validarPaciente(Integer id) {
        return pacienteRepository.findByIdPaciente(id)
                .orElseThrow(() -> new PacienteNaoEncontradoException("Paciente: " + id + " não encontrado"));
    }

    private void vincularLeito(Paciente paciente, String identificadorLeito) {
        Leito leito = buscarLeitoPorCodigoOuNumero(identificadorLeito)
                .orElseThrow(() -> new EntityNotFoundException("Leito não encontrado: " + identificadorLeito));

        if (leito.getPaciente() != null && !leito.getPaciente().getIdPaciente().equals(paciente.getIdPaciente())) {
            throw new LeitoOcupadoException("O leito " + identificadorLeito + " já está ocupado por outro paciente.");
        }

        leito.vincularPaciente(paciente);
        paciente.vincularLeito(leito);
    }

    private void atualizarVinculoLeito(Paciente paciente, String novoIdentificadorLeito) {
        Leito leitoAtual = paciente.getLeito();

        if (novoIdentificadorLeito == null || novoIdentificadorLeito.isBlank()) {
            if (leitoAtual != null) {
                leitoAtual.desvincularPaciente();
                paciente.vincularLeito(null);
            }
            return;
        }

        if (leitoAtual != null) {
            String idAtual = leitoAtual.getCodigo() != null
                    ? leitoAtual.getCodigo()
                    : String.valueOf(leitoAtual.getNumeroLeito());
            if (idAtual.equalsIgnoreCase(novoIdentificadorLeito.trim())) {
                return;
            }
            leitoAtual.desvincularPaciente();
            paciente.vincularLeito(null);
        }

        vincularLeito(paciente, novoIdentificadorLeito);
    }

    private Optional<Leito> buscarLeitoPorCodigoOuNumero(String identificador) {
        String valor = identificador.trim();
        Optional<Leito> porCodigo = leitoRepository.findByCodigoIgnoreCase(valor);
        if (porCodigo.isPresent()) {
            return porCodigo;
        }
        try {
            Integer numero = Integer.parseInt(valor.replaceAll("\\D", ""));
            return leitoRepository.findById(numero);
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
    }

    private PacienteResponse toResponse(Paciente paciente) {
        String codigoOuNumeroLeito = null;
        String setor = null;

        if (paciente.getLeito() != null) {
            codigoOuNumeroLeito = paciente.getLeito().getCodigo() != null
                    ? paciente.getLeito().getCodigo()
                    : String.valueOf(paciente.getLeito().getNumeroLeito());
            setor = paciente.getLeito().getLocalizacao();
        }

        return new PacienteResponse(
                paciente.getIdPaciente(),
                paciente.getNome().nome(),
                paciente.getCpf() != null ? paciente.getCpf().cpf() : null,
                paciente.getDataNascimento(),
                paciente.getSexo(),
                paciente.getTelefone(),
                paciente.getEmail(),
                paciente.getEndereco(),
                paciente.getNumero(),
                paciente.getComplemento(),
                paciente.getBairro(),
                paciente.getCidade(),
                paciente.getEstado(),
                paciente.getCep(),
                paciente.getAtivo(),
                paciente.getStatusClinico(),
                paciente.getObservacoes(),
                codigoOuNumeroLeito,
                setor
        );
    }

    private Paciente toEntity(PacienteDTO dto, Cpf cpfVo) {
        return new Paciente(
                new Nome(dto.nome()),
                cpfVo,
                dto.dataNascimento(),
                dto.sexo(),
                dto.telefone(),
                dto.email(),
                dto.endereco(),
                dto.numero(),
                dto.complemento(),
                dto.bairro(),
                dto.cidade(),
                dto.estado(),
                dto.cep(),
                dto.statusClinico(),
                dto.observacoes()
        );
    }
}