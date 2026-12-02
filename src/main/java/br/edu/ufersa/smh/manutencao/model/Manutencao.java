package br.edu.ufersa.smh.manutencao.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDate;

@Entity
@Table(name = "manutencao")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Manutencao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String equipamento;

    @Column(nullable = false, length = 50)
    private String patrimonio;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "tipo_manutencao")
    private TipoManutencao tipo;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String descricao;

    @Column(nullable = false, length = 100)
    private String setor;

    @Column(name = "local", nullable = false, length = 150)
    private String local;

    @Column(name = "data_prevista", nullable = false)
    private LocalDate dataPrevista;

    @Column(nullable = false, length = 150)
    private String responsavel;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, columnDefinition = "status_manutencao")
    private StatusManutencao status;

    @Column(columnDefinition = "TEXT")
    private String observacoes;
}
