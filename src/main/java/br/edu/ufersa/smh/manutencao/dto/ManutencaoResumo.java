package br.edu.ufersa.smh.manutencao.dto;

public record ManutencaoResumo(
        long atrasadas,
        long emAndamento,
        long agendadas,
        long concluidas
) {
}
