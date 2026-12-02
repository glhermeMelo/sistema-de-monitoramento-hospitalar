package br.edu.ufersa.smh.manutencao.dto;

import java.util.List;

public record ManutencaoPagina(
        List<ManutencaoResponse> content,
        long totalElements,
        int totalPages,
        int number
) {
}
