package br.edu.ifpe.sistema_de_solicitacao.Controller;

import java.sql.Date;
import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.edu.ifpe.sistema_de_solicitacao.DAO.RequesicaoDAO;
import br.edu.ifpe.sistema_de_solicitacao.DAO.UsuarioDAO;
import br.edu.ifpe.sistema_de_solicitacao.Model.Requesicao;
import br.edu.ifpe.sistema_de_solicitacao.Model.Requesicao.StatusRequesicao;
import br.edu.ifpe.sistema_de_solicitacao.Model.Requesicao.TipoRequisicao;
import br.edu.ifpe.sistema_de_solicitacao.Model.Usuario;

@RestController
@RequestMapping("/api/requisicoes")
@CrossOrigin(origins = "*")
public class RequesicaoController {

    private final RequesicaoDAO requesicaoDAO;
    private final UsuarioDAO usuarioDAO;

    public RequesicaoController(RequesicaoDAO requesicaoDAO, UsuarioDAO usuarioDAO) {
        this.requesicaoDAO = requesicaoDAO;
        this.usuarioDAO = usuarioDAO;
    }

    public static class CriarRequisicaoDTO {
        private Long usuarioId;
        private String tipo;
        private String descricao;

        public Long getUsuarioId() { return usuarioId; }
        public void setUsuarioId(Long usuarioId) { this.usuarioId = usuarioId; }

        public String getTipo() { return tipo; }
        public void setTipo(String tipo) { this.tipo = tipo; }

        public String getDescricao() { return descricao; }
        public void setDescricao(String descricao) { this.descricao = descricao; }
    }

    public static class AtualizarStatusDTO {
        private Long usuarioId;
        private String status;
        private String feedback;

        public Long getUsuarioId() { return usuarioId; }
        public void setUsuarioId(Long usuarioId) { this.usuarioId = usuarioId; }

        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }

        public String getFeedback() { return feedback; }
        public void setFeedback(String feedback) { this.feedback = feedback; }
    }

    @GetMapping
    public ResponseEntity<List<Requesicao>> listarTodas() {
        return ResponseEntity.ok(requesicaoDAO.findAll());
    }

    @PostMapping("/criar")
    public ResponseEntity<?> criar(@RequestBody CriarRequisicaoDTO dados) {
        if (dados.getUsuarioId() == null) {
            return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body("Usuário solicitante não informado.");
        }

        if (dados.getTipo() == null || dados.getTipo().isBlank()
            || dados.getDescricao() == null || dados.getDescricao().isBlank()) {
            return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body("Tipo e descrição são obrigatórios.");
        }

        Optional<Usuario> usuarioOpt = usuarioDAO.findById(dados.getUsuarioId());
        if (usuarioOpt.isEmpty()) {
            return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body("Usuário não encontrado.");
        }

        TipoRequisicao tipoEnum;
        try {
            tipoEnum = TipoRequisicao.valueOf(dados.getTipo().trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body("Tipo de requisição inválido: " + dados.getTipo());
        }

        Requesicao nova = new Requesicao();
        nova.setUsuario(usuarioOpt.get());
        nova.setTipo(tipoEnum);
        nova.setDescricao(dados.getDescricao().trim());
        nova.setStatus(StatusRequesicao.CRIADA);
        nova.setData(new Date(System.currentTimeMillis()));

        Requesicao salva = requesicaoDAO.save(nova);
        return ResponseEntity.status(HttpStatus.CREATED).body(salva);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> atualizarStatus(
        @PathVariable Long id,
        @RequestBody AtualizarStatusDTO dados
    ) {
        if (dados.getUsuarioId() == null) {
            return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body("ID do usuário é obrigatório para alterar o status.");
        }

        Optional<Usuario> usuarioOpt = usuarioDAO.findById(dados.getUsuarioId());
        if (usuarioOpt.isEmpty()) {
            return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body("Usuário não encontrado.");
        }

        String tipoUsuario = usuarioOpt.get().getTipoUsuario();
        boolean podeAnalisar = "PROFESSOR".equalsIgnoreCase(tipoUsuario)
            || "TECNICO".equalsIgnoreCase(tipoUsuario);

        if (!podeAnalisar) {
            return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body("Apenas professores e técnicos podem analisar solicitações e alterar o status.");
        }

        Optional<Requesicao> reqOpt = requesicaoDAO.findById(id);
        if (reqOpt.isEmpty()) {
            return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body("Requisição não encontrada.");
        }

        StatusRequesicao novoStatus;
        try {
            novoStatus = StatusRequesicao.valueOf(dados.getStatus().trim().toUpperCase());
        } catch (Exception e) {
            return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body("Status inválido. Use CRIADA, EM_ANALISE ou CONCLUIDA.");
        }

        Requesicao requesicao = reqOpt.get();
        requesicao.setStatus(novoStatus);

        if (dados.getFeedback() != null) {
            requesicao.setFeedback(dados.getFeedback().trim());
        }

        Requesicao salva = requesicaoDAO.save(requesicao);
        return ResponseEntity.ok(salva);
    }

    @PutMapping("/atualizar/{id}")
    public ResponseEntity<Requesicao> atualizar(
        @PathVariable Long id,
        @RequestBody Requesicao requesicaoAtualizada
    ) {
        if (requesicaoDAO.existsById(id)) {
            requesicaoAtualizada.setId(id);
            Requesicao salva = requesicaoDAO.save(requesicaoAtualizada);
            return ResponseEntity.ok(salva);
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/deletar/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        if (requesicaoDAO.existsById(id)) {
            requesicaoDAO.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}