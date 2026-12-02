package br.edu.ufersa.smh.paciente.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import org.springframework.validation.annotation.Validated;

import java.time.LocalDate;

@Validated
public record PacienteResponse(
        Integer idPaciente,
        String nome,
        String cpf,
        @JsonFormat(pattern = "dd/MM/yyyy")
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
        String observacoes,
        String numeroLeito,
        String setorLeito
) {
}