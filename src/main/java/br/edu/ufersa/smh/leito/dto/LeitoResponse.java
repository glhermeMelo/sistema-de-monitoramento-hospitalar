package br.edu.ufersa.smh.leito.dto;

import br.edu.ufersa.smh.leito.model.StatusLeito;

public record LeitoResponse(
        Integer numeroLeito,
        String localizacao,
        StatusLeito statusLeito,
        Integer idPaciente,
        String nomePaciente
) {
}