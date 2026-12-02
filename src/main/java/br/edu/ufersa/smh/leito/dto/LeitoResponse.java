package br.edu.ufersa.smh.leito.dto;

import br.edu.ufersa.smh.leito.model.StatusLeito;
import org.springframework.validation.annotation.Validated;

@Validated
public record LeitoResponse(
        Integer numeroLeito,
        String codigo,
        String localizacao,
        String ala,
        String equipamentos,
        StatusLeito statusLeito,
        Integer idPaciente,
        String nomePaciente
) {
}