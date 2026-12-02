package br.edu.ufersa.smh.manutencao;

import br.edu.ufersa.smh.manutencao.model.Manutencao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ManutencaoRepository
        extends JpaRepository<Manutencao, Long>,
                JpaSpecificationExecutor<Manutencao> {
}
