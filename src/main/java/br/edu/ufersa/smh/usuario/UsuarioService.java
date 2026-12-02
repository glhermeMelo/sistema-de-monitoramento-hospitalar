package br.edu.ufersa.smh.usuario;

import br.edu.ufersa.smh.admin.model.CpfCadastrado;
import br.edu.ufersa.smh.admin.CpfCadastradoRepository;
import br.edu.ufersa.smh.admin.exception.CpfNaoEncontradoException;
import br.edu.ufersa.smh.common.vo.Cpf;
import br.edu.ufersa.smh.common.vo.Login;
import br.edu.ufersa.smh.common.vo.Nome;
import br.edu.ufersa.smh.common.vo.Senha;
import br.edu.ufersa.smh.usuario.dto.UsuarioDTO;
import br.edu.ufersa.smh.usuario.dto.UsuarioPatchDTO;
import br.edu.ufersa.smh.usuario.dto.UsuarioResponse;
import br.edu.ufersa.smh.usuario.exception.LoginEmUsoException;
import br.edu.ufersa.smh.usuario.exception.UsuarioJaCadastradoException;
import br.edu.ufersa.smh.usuario.exception.UsuarioNaoEncontradoException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
class UsuarioService {
    private final UsuarioRepository usuarioRepository;
    private final CpfCadastradoRepository cpfCadastradoRepository;
    private final PasswordEncoder encoder;

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listarUsuarios() {
        return usuarioRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public UsuarioResponse cadastrarUsuario(UsuarioDTO dto) {
        validarCadastro(dto);

        if (!cpfCadastradoRepository.existsByCpf(new Cpf(dto.cpf()))) {
            throw new CpfNaoEncontradoException("CPF não encontrado");
        }

        return toResponse(usuarioRepository.save(toEntity(dto)));
    }

    @Transactional(readOnly = true)
    public UsuarioResponse buscarUsuarioPorCpf(String cpf) {
        return toResponse(usuarioRepository.findByCpf(new Cpf(cpf)).orElseThrow(
                () -> new UsuarioNaoEncontradoException("Usuário não cadastrado"))
        );
    }

    @Transactional
    public UsuarioResponse atualizarUsuario(String cpf, UsuarioPatchDTO dto) {
        Usuario usu = usuarioRepository.findByCpf(new Cpf(cpf)).orElseThrow(
                () -> new UsuarioNaoEncontradoException("Usuário não encontrado")
        );

        Nome novoNome = dto.nome() != null && !dto.nome().isBlank()
                ? new Nome(dto.nome())
                : null;

        Login novoLogin = null;
        if (dto.login() != null && !dto.login().equals(usu.getLogin().login())) {
            if (existeLogin(new Login(dto.login()))) {
                throw new LoginEmUsoException("Login em uso");
            }
            novoLogin = new Login(dto.login());
        }

        Senha novaSenha = dto.senha() != null && !dto.senha().isBlank()
                ? new Senha(encoder.encode(dto.senha()))
                : null;

        usu.atualizarDados(
                novoNome,
                novoLogin,
                novaSenha,
                dto.telefone(),
                dto.ativo(),
                dto.observacoes()
        );

        return toResponse(usuarioRepository.save(usu));
    }

    @Transactional
    public void deletarUsuarioPorCpf(String cpf) {
        Usuario usu = usuarioRepository.findByCpf(new Cpf(cpf)).orElseThrow(
                () -> new UsuarioNaoEncontradoException("Usuário não encontrado")
        );
        usuarioRepository.delete(usu);
    }

    private UsuarioResponse toResponse(Usuario usuario) {
        String cargo = cpfCadastradoRepository.findByCpf(usuario.getCpf())
                .map(CpfCadastrado::getCargo)
                .map(Enum::name)
                .orElse(null);

        return new UsuarioResponse(
                usuario.getIdUsuario(),
                usuario.getNome().nome(),
                usuario.getCpf().cpf(),
                usuario.getLogin().login(),
                cargo,
                usuario.getTelefone(),
                usuario.getAtivo(),
                usuario.getObservacoes()
        );
    }

    private void validarCadastro(UsuarioDTO dto) {
        if (existeLogin(new Login(dto.login()))) {
            throw new LoginEmUsoException("Login em uso");
        }
        if (existeUsuario(new Cpf(dto.cpf()))) {
            throw new UsuarioJaCadastradoException("Usuario ja cadastrado");
        }
    }

    private Usuario toEntity(UsuarioDTO dto) {
        return new Usuario(
                new Nome(dto.nome()),
                new Cpf(dto.cpf()),
                new Login(dto.login()),
                new Senha(encoder.encode(dto.senha())),
                dto.telefone(),
                dto.ativo(),
                dto.observacoes()
        );
    }

    private boolean existeLogin(Login login) {
        return usuarioRepository.existsByLogin(login);
    }

    private boolean existeUsuario(Cpf cpf) {
        return usuarioRepository.existsByCpf(cpf);
    }
}