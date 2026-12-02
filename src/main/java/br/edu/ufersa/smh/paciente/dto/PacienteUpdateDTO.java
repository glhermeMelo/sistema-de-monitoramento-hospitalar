package br.edu.ufersa.smh.paciente.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.*;
import org.springframework.validation.annotation.Validated;

import java.time.LocalDate;

@Validated
public record PacienteUpdateDTO(
        @NotBlank(message = "O nome é obrigatório")
        @Size(max = 255, message = "O nome deve ter no máximo 255 caracteres")
        @Pattern(
                regexp = "^[A-Za-zÀ-ÿ' ]+$",
                message = "O nome deve conter apenas letras e espaços")
        String nome,

        @NotNull
        @Past(message = "A data de nascimento deve ser passada")
        @JsonFormat(pattern = "dd/MM/yyyy")
        LocalDate dataNascimento,

        String sexo,
        String telefone,
        @Email(message = "E-mail inválido")
        String email,
        String endereco,
        String numero,
        String complemento,
        String bairro,
        String cidade,
        String estado,
        String cep,
        String statusClinico,
        String observacoes,
        String numeroLeito
) {
}