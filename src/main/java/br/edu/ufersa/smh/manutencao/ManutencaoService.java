package br.edu.ufersa.smh.manutencao;

import br.edu.ufersa.smh.manutencao.dto.ManutencaoDTO;
import br.edu.ufersa.smh.manutencao.dto.ManutencaoPagina;
import br.edu.ufersa.smh.manutencao.dto.ManutencaoResponse;
import br.edu.ufersa.smh.manutencao.dto.ManutencaoResumo;
import br.edu.ufersa.smh.manutencao.model.Manutencao;
import br.edu.ufersa.smh.manutencao.model.StatusManutencao;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class ManutencaoService {

    private final ManutencaoRepository repository;

    @Transactional(readOnly = true)
    public ManutencaoPagina listar(
            String busca,
            String setor,
            StatusManutencao status,
            int page,
            int size
    ) {
        Specification<Manutencao> spec =
                (root, query, cb) -> cb.conjunction();

        if (busca != null && !busca.isBlank()) {
            String termo = "%" + busca.toLowerCase() + "%";

            spec = spec.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("equipamento")), termo),
                    cb.like(cb.lower(root.get("patrimonio")), termo),
                    cb.like(cb.lower(root.get("descricao")), termo),
                    cb.like(cb.lower(root.get("responsavel")), termo)
            ));
        }

        if (setor != null && !setor.isBlank()) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(
                            cb.lower(root.get("setor")),
                            setor.toLowerCase()
                    )
            );
        }

        if (status != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("status"), status)
            );
        }

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.max(size, 1),
                Sort.by("dataPrevista").ascending()
        );

        Page<Manutencao> resultado =
                repository.findAll(spec, pageable);

        return new ManutencaoPagina(
                resultado.getContent().stream()
                        .map(this::converter)
                        .toList(),
                resultado.getTotalElements(),
                resultado.getTotalPages(),
                resultado.getNumber()
        );
    }

    @Transactional(readOnly = true)
    public ManutencaoResumo resumo() {
        return new ManutencaoResumo(
                contar(StatusManutencao.ATRASADA),
                contar(StatusManutencao.EM_ANDAMENTO),
                contar(StatusManutencao.AGENDADA),
                contar(StatusManutencao.CONCLUIDA)
        );
    }

    public ManutencaoResponse criar(ManutencaoDTO dto) {
        Manutencao manutencao = new Manutencao();

        preencher(manutencao, dto);

        if (dto.status() == null) {
            manutencao.setStatus(StatusManutencao.AGENDADA);
        }

        return converter(repository.save(manutencao));
    }

    public ManutencaoResponse atualizar(Long id, ManutencaoDTO dto) {
        Manutencao manutencao = repository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Manutenção não encontrada"
                ));

        preencher(manutencao, dto);

        return converter(repository.save(manutencao));
    }

    public void excluir(Long id) {
        if (!repository.existsById(id)) {
            throw new RuntimeException("Manutenção não encontrada");
        }

        repository.deleteById(id);
    }

    private long contar(StatusManutencao status) {
        return repository.count(
                (root, query, cb) ->
                        cb.equal(root.get("status"), status)
        );
    }

    private void preencher(Manutencao m, ManutencaoDTO dto) {
        m.setEquipamento(dto.equipamento());
        m.setPatrimonio(dto.patrimonio());
        m.setTipo(dto.tipo());
        m.setDescricao(dto.descricao());
        m.setSetor(dto.setor());
        m.setLocal(dto.local());
        m.setDataPrevista(dto.dataPrevista());
        m.setResponsavel(dto.responsavel());
        m.setObservacoes(dto.observacoes());

        if (dto.status() != null) {
            m.setStatus(dto.status());
        }
    }

    private ManutencaoResponse converter(Manutencao m) {
        return new ManutencaoResponse(
                m.getId(),
                m.getEquipamento(),
                m.getPatrimonio(),
                m.getTipo(),
                m.getDescricao(),
                m.getSetor(),
                m.getLocal(),
                m.getDataPrevista(),
                m.getResponsavel(),
                m.getStatus(),
                m.getObservacoes()
        );
    }
}
