package br.edu.ufersa.smh.manutencao;

import br.edu.ufersa.smh.manutencao.dto.ManutencaoDTO;
import br.edu.ufersa.smh.manutencao.dto.ManutencaoPagina;
import br.edu.ufersa.smh.manutencao.dto.ManutencaoResponse;
import br.edu.ufersa.smh.manutencao.dto.ManutencaoResumo;
import br.edu.ufersa.smh.manutencao.model.StatusManutencao;
import jakarta.annotation.security.RolesAllowed;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v3/manutencoes")
public class ManutencaoController {

    private final ManutencaoService service;

    @GetMapping
    @RolesAllowed({"ADMIN", "MANUTENCAO"})
    public ResponseEntity<ManutencaoPagina> listar(
            @RequestParam(required = false) String busca,
            @RequestParam(required = false) String setor,
            @RequestParam(required = false) StatusManutencao status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                service.listar(busca, setor, status, page, size)
        );
    }

    @GetMapping("/resumo")
    @RolesAllowed({"ADMIN", "MANUTENCAO"})
    public ResponseEntity<ManutencaoResumo> resumo() {
        return ResponseEntity.ok(service.resumo());
    }

    @PostMapping
    @RolesAllowed({"ADMIN", "MANUTENCAO"})
    public ResponseEntity<ManutencaoResponse> criar(
            @RequestBody @Valid ManutencaoDTO dto
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.criar(dto));
    }

    @PatchMapping("/{id}")
    @RolesAllowed({"ADMIN", "MANUTENCAO"})
    public ResponseEntity<ManutencaoResponse> atualizar(
            @PathVariable Long id,
            @RequestBody @Valid ManutencaoDTO dto
    ) {
        return ResponseEntity.ok(service.atualizar(id, dto));
    }

    @DeleteMapping("/{id}")
    @RolesAllowed({"ADMIN", "MANUTENCAO"})
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        service.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
