package br.edu.ufersa.smh.paciente;

import br.edu.ufersa.smh.common.vo.Cpf;
import br.edu.ufersa.smh.common.vo.Nome;
import br.edu.ufersa.smh.leito.model.Leito;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.Objects;

@Entity
@Table(name = "paciente")
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class Paciente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_paciente")
    private Integer idPaciente;

    @Embedded
    @Valid
    @Column(name = "nome", nullable = false)
    private Nome nome;

    @Embedded
    @Valid
    private Cpf cpf;

    @Column(name = "data_nascimento", nullable = false)
    private LocalDate dataNascimento;

    @Column(name = "sexo", length = 20)
    private String sexo;

    @Column(name = "telefone", length = 20)
    private String telefone;

    @Column(name = "email", length = 255)
    private String email;

    @Column(name = "endereco", length = 255)
    private String endereco;

    @Column(name = "numero", length = 20)
    private String numero;

    @Column(name = "complemento", length = 100)
    private String complemento;

    @Column(name = "bairro", length = 100)
    private String bairro;

    @Column(name = "cidade", length = 100)
    private String cidade;

    @Column(name = "estado", length = 2)
    private String estado;

    @Column(name = "cep", length = 10)
    private String cep;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo = true;

    @Column(name = "status_clinico", nullable = false, length = 20)
    private String statusClinico = "Estável";

    @Column(name = "observacoes", columnDefinition = "TEXT")
    private String observacoes;

    @OneToOne(mappedBy = "paciente")
    private Leito leito;

    public Paciente(Nome nome, Cpf cpf, LocalDate dataNascimento) {
        this.nome = nome;
        this.cpf = cpf;
        this.dataNascimento = dataNascimento;
        this.ativo = true;
        this.statusClinico = "Estável";
    }

    public Paciente(
            Nome nome,
            Cpf cpf,
            LocalDate dataNascimento,
            String sexo,
            String telefone,
            String email,
            String endereco,
            String numero,
            String complemento,
            String bairro,
            String cidade,
            String estado,
            String cep,
            String statusClinico,
            String observacoes
    ) {
        this.nome = nome;
        this.cpf = cpf;
        this.dataNascimento = dataNascimento;
        this.sexo = sexo;
        this.telefone = telefone;
        this.email = email;
        this.endereco = endereco;
        this.numero = numero;
        this.complemento = complemento;
        this.bairro = bairro;
        this.cidade = cidade;
        this.estado = estado;
        this.cep = cep;
        this.ativo = true;
        this.statusClinico = (statusClinico != null && !statusClinico.isBlank()) ? statusClinico : "Estável";
        this.observacoes = observacoes;
    }

    public void atualizarDados(
            Nome nome,
            LocalDate dataNascimento,
            String sexo,
            String telefone,
            String email,
            String endereco,
            String numero,
            String complemento,
            String bairro,
            String cidade,
            String estado,
            String cep,
            Boolean ativo,
            String statusClinico,
            String observacoes
    ) {
        this.nome = nome;
        this.dataNascimento = dataNascimento;
        this.sexo = sexo;
        this.telefone = telefone;
        this.email = email;
        this.endereco = endereco;
        this.numero = numero;
        this.complemento = complemento;
        this.bairro = bairro;
        this.cidade = cidade;
        this.estado = estado;
        this.cep = cep;
        if (ativo != null) {
            this.ativo = ativo;
        }
        if (statusClinico != null && !statusClinico.isBlank()) {
            this.statusClinico = statusClinico;
        }
        this.observacoes = observacoes;
    }

    public void vincularLeito(Leito leito) {
        this.leito = leito;
    }

    public void darAlta() {
        this.ativo = false;
    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Paciente paciente = (Paciente) o;
        return Objects.equals(cpf, paciente.cpf);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(cpf);
    }
}