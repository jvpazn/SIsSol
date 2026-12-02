package br.edu.ifpe.sistema_de_solicitacao.Controller;

import java.util.List;
import java.util.Map;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import br.edu.ifpe.sistema_de_solicitacao.DAO.AlunoDAO;
import br.edu.ifpe.sistema_de_solicitacao.DAO.InstituicaoDAO;
import br.edu.ifpe.sistema_de_solicitacao.DAO.ProfessorDAO;
import br.edu.ifpe.sistema_de_solicitacao.DAO.TecnicoDAO;
import br.edu.ifpe.sistema_de_solicitacao.DAO.TurmasDAO;
import br.edu.ifpe.sistema_de_solicitacao.DAO.UsuarioDAO;
import br.edu.ifpe.sistema_de_solicitacao.Model.Aluno;
import br.edu.ifpe.sistema_de_solicitacao.Model.Professor;
import br.edu.ifpe.sistema_de_solicitacao.Model.Tecnico;
import br.edu.ifpe.sistema_de_solicitacao.Model.Turmas;
import br.edu.ifpe.sistema_de_solicitacao.Model.Usuario;
import br.edu.ifpe.sistema_de_solicitacao.Model.instituicao;

@RestController
@RequestMapping("/api/usuarios")
@CrossOrigin(origins = "*")
public class UsuarioController {

    // Exatamente 8 caracteres, sem espaços, com pelo menos 1 letra, 1 número e 1 caractere especial
    private static final String REGEX_SENHA = "^(?=.*[A-Za-z])(?=.*\\d)(?=.*[^A-Za-z0-9\\s])\\S{8}$";
    private static final String MSG_SENHA_INVALIDA =
        "A senha deve ter exatamente 8 caracteres, sem espaços, contendo pelo menos 1 letra, 1 número e 1 caractere especial.";

    private final UsuarioDAO usuarioDAO;
    private final AlunoDAO alunoDAO;
    private final ProfessorDAO professorDAO;
    private final TecnicoDAO tecnicoDAO;
    private final InstituicaoDAO instituicaoDAO;
    private final TurmasDAO turmasDAO;
    private final ImagemService imagemService;

    public UsuarioController(
        UsuarioDAO usuarioDAO,
        AlunoDAO alunoDAO,
        ProfessorDAO professorDAO,
        TecnicoDAO tecnicoDAO,
        InstituicaoDAO instituicaoDAO,
        TurmasDAO turmasDAO,
        ImagemService imagemService
    ) {
        this.usuarioDAO = usuarioDAO;
        this.alunoDAO = alunoDAO;
        this.professorDAO = professorDAO;
        this.tecnicoDAO = tecnicoDAO;
        this.instituicaoDAO = instituicaoDAO;
        this.turmasDAO = turmasDAO;
        this.imagemService = imagemService;
    }

    private boolean senhaValida(String senha) {
        return senha != null && senha.matches(REGEX_SENHA);
    }

    @GetMapping
    public ResponseEntity<List<Usuario>> listarTodos() {
        List<Usuario> usuarios = usuarioDAO.findAll();
        return ResponseEntity.ok(usuarios);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Usuario> buscarPorId(@PathVariable Long id) {
        return usuarioDAO.findById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/criar")
    public ResponseEntity<?> criar(@RequestBody CadastroUsuarioDTO dados) {
        try {
            if (dados.getNome() == null || dados.getNome().isBlank()
                || dados.getMatricula() == null || dados.getMatricula().isBlank()) {
                return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body("Nome e matrícula são obrigatórios.");
            }

            if (!senhaValida(dados.getSenha())) {
                return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body(MSG_SENHA_INVALIDA);
            }

            String matriculaLimpa = dados.getMatricula().trim();
            Optional<Usuario> usuarioExistente = usuarioDAO.findByMatricula(matriculaLimpa);

            if (usuarioExistente.isPresent()) {
                return ResponseEntity
                    .status(HttpStatus.CONFLICT)
                    .body("A matrícula já está cadastrada.");
            }

            Optional<instituicao> instituicaoOpt = instituicaoDAO.findById("12345678");

            if (instituicaoOpt.isEmpty()) {
                return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body("Instituição não encontrada.");
            }

            instituicao instituicao = instituicaoOpt.get();
            String tipo = (dados.getTipoUsuario() == null || dados.getTipoUsuario().isBlank())
                ? "ALUNO"
                : dados.getTipoUsuario().trim().toUpperCase();

            switch (tipo) {
                case "ALUNO": {
                    if (dados.getTurmaId() == null) {
                        return ResponseEntity
                            .status(HttpStatus.BAD_REQUEST)
                            .body("A turma é obrigatória para o cadastro de aluno.");
                    }

                    Optional<Turmas> turmaOpt = turmasDAO.findById(dados.getTurmaId());
                    if (turmaOpt.isEmpty()) {
                        return ResponseEntity
                            .status(HttpStatus.BAD_REQUEST)
                            .body("Turma não encontrada. ID recebido: " + dados.getTurmaId());
                    }

                    Aluno aluno = new Aluno(
                        turmaOpt.get(),
                        dados.getNome().trim(),
                        dados.getSenha(),
                        matriculaLimpa,
                        instituicao,
                        null
                    );

                    return ResponseEntity
                        .status(HttpStatus.CREATED)
                        .body(alunoDAO.save(aluno));
                }

                case "PROFESSOR": {
                    if (dados.getCradt() == null || dados.getCradt().isBlank()) {
                        return ResponseEntity
                            .status(HttpStatus.BAD_REQUEST)
                            .body("O CRADT é obrigatório para o cadastro de professor.");
                    }

                    Professor professor = new Professor(
                        dados.getCradt().trim(),
                        dados.getNome().trim(),
                        dados.getSenha(),
                        matriculaLimpa,
                        instituicao,
                        null
                    );

                    return ResponseEntity
                        .status(HttpStatus.CREATED)
                        .body(professorDAO.save(professor));
                }

                case "TECNICO": {
                    if (dados.getEspecialidade() == null || dados.getEspecialidade().isBlank()) {
                        return ResponseEntity
                            .status(HttpStatus.BAD_REQUEST)
                            .body("A especialidade é obrigatória para o cadastro de técnico.");
                    }

                    Tecnico.EspecialidadeTecnico especialidade;
                    try {
                        especialidade = Tecnico.EspecialidadeTecnico.valueOf(
                            dados.getEspecialidade().trim().toUpperCase()
                        );
                    } catch (IllegalArgumentException e) {
                        return ResponseEntity
                            .status(HttpStatus.BAD_REQUEST)
                            .body("Especialidade inválida. Use SUPORTE_LOCAL, SISTEMAS_E_ACESSOS ou INFRAESTRUTURA_REDES.");
                    }

                    Tecnico tecnico = new Tecnico(
                        especialidade,
                        dados.getNome().trim(),
                        dados.getSenha(),
                        matriculaLimpa,
                        instituicao,
                        null
                    );

                    return ResponseEntity
                        .status(HttpStatus.CREATED)
                        .body(tecnicoDAO.save(tecnico));
                }

                default:
                    return ResponseEntity
                        .status(HttpStatus.BAD_REQUEST)
                        .body("Tipo de usuário inválido. Use ALUNO, PROFESSOR ou TECNICO.");
            }

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body("Erro ao criar usuário: " + e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<Usuario> login(@RequestBody Usuario dadosLogin) {
        Optional<Usuario> usuario = usuarioDAO.findByMatriculaAndSenha(
            dadosLogin.getMatricula(),
            dadosLogin.getSenha()
        );

        if (usuario.isPresent()) {
            return ResponseEntity.ok(usuario.get());
        }

        return ResponseEntity
            .status(HttpStatus.UNAUTHORIZED)
            .build();
    }

    @PutMapping("/{id}/foto")
    public ResponseEntity<?> atualizarFoto(
        @PathVariable Long id,
        @RequestParam("foto") MultipartFile foto
    ) {
        try {
            Optional<Usuario> existente = usuarioDAO.findById(id);

            if (existente.isEmpty()) {
                return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body("Usuário não encontrado.");
            }

            String nomeImagem = imagemService.salvarImagem(foto);
            Usuario usuario = existente.get();
            usuario.setFotoUrl("/imagens/" + nomeImagem);

            return ResponseEntity.ok(usuarioDAO.save(usuario));

        } catch (IllegalArgumentException e) {
            return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(e.getMessage());
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body("Erro ao salvar foto: " + e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> atualizar(
        @PathVariable Long id,
        @RequestBody Map<String, String> dados
    ) {
        Optional<Usuario> existente = usuarioDAO.findById(id);

        if (existente.isEmpty()) {
            return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body("Usuário não encontrado.");
        }

        Usuario usuario = existente.get();

        String nome = dados.get("nome");
        if (nome != null && !nome.isBlank()) {
            usuario.setNome(nome.trim());
        }

        String senha = dados.get("senha");
        if (senha != null && !senha.isBlank()) {
            if (!senhaValida(senha)) {
                return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body(MSG_SENHA_INVALIDA);
            }
            usuario.setSenha(senha);
        }

        usuarioDAO.save(usuario);

        return ResponseEntity.ok(usuario);
    }

    @DeleteMapping("/deletar/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        if (usuarioDAO.existsById(id)) {
            usuarioDAO.deleteById(id);
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}