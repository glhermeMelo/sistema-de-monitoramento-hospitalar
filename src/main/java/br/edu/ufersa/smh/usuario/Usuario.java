package br.edu.ufersa.smh.usuario;

import br.edu.ufersa.smh.common.vo.Cpf;
import br.edu.ufersa.smh.common.vo.Login;
import br.edu.ufersa.smh.common.vo.Nome;
import br.edu.ufersa.smh.common.vo.Senha;
import jakarta.persistence.*;
import jakarta.validation.Valid;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.Objects;

@Entity
@Table(name = "usuario")
@Getter
@NoArgsConstructor
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_usuario")
    private Integer idUsuario;

    @Embedded
    @Valid
    private Nome nome;

    @Embedded
    @Valid
    private Cpf cpf;

    @Embedded
    @Valid
    private Login login;

    @Embedded
    @Valid
    private Senha senha;

    @Column(name = "telefone", length = 20)
    private String telefone;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo = true;

    @Column(name = "observacoes", columnDefinition = "TEXT")
    private String observacoes;

    public Usuario(Nome nome, Cpf cpf, Login login, Senha senha) {
        this.nome = nome;
        this.cpf = cpf;
        this.login = login;
        this.senha = senha;
        this.ativo = true;
    }

    public Usuario(
            Nome nome,
            Cpf cpf,
            Login login,
            Senha senha,
            String telefone,
            Boolean ativo,
            String observacoes
    ) {
        this.nome = nome;
        this.cpf = cpf;
        this.login = login;
        this.senha = senha;
        this.telefone = telefone;
        this.ativo = ativo != null ? ativo : true;
        this.observacoes = observacoes;
    }

    public void atualizarDados(
            Nome nome,
            Login login,
            Senha senha,
            String telefone,
            Boolean ativo,
            String observacoes
    ) {
        if (nome != null) {
            this.nome = nome;
        }
        if (login != null) {
            this.login = login;
        }
        if (senha != null) {
            this.senha = senha;
        }
        if (telefone != null) {
            this.telefone = telefone;
        }
        if (ativo != null) {
            this.ativo = ativo;
        }
        if (observacoes != null) {
            this.observacoes = observacoes;
        }
    }

    public void trocarLogin(Login login) {
        this.login = login;
    }

    public void trocarSenha(Senha senha) {
        this.senha = senha;
    }

    public void desativar() {
        this.ativo = false;
    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Usuario usuario = (Usuario) o;
        return Objects.equals(cpf, usuario.cpf);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(cpf);
    }
}