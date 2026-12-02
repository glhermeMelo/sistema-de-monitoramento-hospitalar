package br.edu.ufersa.smh.manutencao.dto;

import br.edu.ufersa.smh.manutencao.model.StatusManutencao;
import br.edu.ufersa.smh.manutencao.model.TipoManutencao;

import java.time.LocalDate;

public record ManutencaoResponse(
        Long id,
        String equipamento,
        String patrimonio,
        TipoManutencao tipo,
        String descricao,
        String setor,
        String local,
        LocalDate dataPrevista,
        String responsavel,
        StatusManutencao status,
        String observacoes
) {
}
