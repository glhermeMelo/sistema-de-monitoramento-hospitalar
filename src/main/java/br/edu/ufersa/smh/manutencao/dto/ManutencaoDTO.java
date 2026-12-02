package br.edu.ufersa.smh.manutencao.dto;

import br.edu.ufersa.smh.manutencao.model.StatusManutencao;
import br.edu.ufersa.smh.manutencao.model.TipoManutencao;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ManutencaoDTO(

        @NotBlank
        @Size(max = 150)
        String equipamento,

        @NotBlank
        @Size(max = 50)
        String patrimonio,

        @NotNull
        TipoManutencao tipo,

        @NotBlank
        String descricao,

        @NotBlank
        @Size(max = 100)
        String setor,

        @NotBlank
        @Size(max = 150)
        String local,

        @NotNull
        LocalDate dataPrevista,

        @NotBlank
        @Size(max = 150)
        String responsavel,

        StatusManutencao status,

        String observacoes
) {
}
