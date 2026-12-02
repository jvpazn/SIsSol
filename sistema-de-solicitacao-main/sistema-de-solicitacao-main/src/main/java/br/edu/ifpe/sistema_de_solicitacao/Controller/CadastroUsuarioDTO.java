package br.edu.ifpe.sistema_de_solicitacao.Controller;

public class CadastroUsuarioDTO {

    private String nome;
    private String matricula;
    private String senha;
    private String tipoUsuario; // "ALUNO", "PROFESSOR" ou "TECNICO"

    // Campos específicos de cada tipo
    private Long turmaId;         // ALUNO
    private String cradt;         // PROFESSOR
    private String especialidade; // TECNICO (SUPORTE_LOCAL, SISTEMAS_E_ACESSOS, INFRAESTRUTURA_REDES)

    public CadastroUsuarioDTO() {
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getMatricula() {
        return matricula;
    }

    public void setMatricula(String matricula) {
        this.matricula = matricula;
    }

    public String getSenha() {
        return senha;
    }

    public void setSenha(String senha) {
        this.senha = senha;
    }

    public String getTipoUsuario() {
        return tipoUsuario;
    }

    public void setTipoUsuario(String tipoUsuario) {
        this.tipoUsuario = tipoUsuario;
    }

    public Long getTurmaId() {
        return turmaId;
    }

    public void setTurmaId(Long turmaId) {
        this.turmaId = turmaId;
    }

    public String getCradt() {
        return cradt;
    }

    public void setCradt(String cradt) {
        this.cradt = cradt;
    }

    public String getEspecialidade() {
        return especialidade;
    }

    public void setEspecialidade(String especialidade) {
        this.especialidade = especialidade;
    }
}