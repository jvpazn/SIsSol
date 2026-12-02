import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const API_URL = "http://10.31.37.12:8080/api";
const BASE_SERVER_URL = "http://10.31.37.12:8080";

const REGEX_SENHA = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8}$/;

const STATUS_OPCOES = [
  { valor: "CRIADA", label: "Criada" },
  { valor: "EM_ANALISE", label: "Em análise" },
  { valor: "CONCLUIDA", label: "Concluída" },
];

const ESPECIALIDADES_TECNICO = [
  { valor: "SUPORTE_LOCAL", label: "Suporte Local" },
  { valor: "SISTEMAS_E_ACESSOS", label: "Sistemas e Acessos" },
  { valor: "INFRAESTRUTURA_REDES", label: "Infraestrutura e Redes" },
];

const TIPOS_REQUISICAO = [
  { valor: "MANUTENCAO_COMPUTADOR", label: "Manutenção de Computador" },
  { valor: "SUBSTITUICAO_EQUIPAMENTO", label: "Substituição de Equipamento" },
  { valor: "MANUTENCAO_CABOS", label: "Manutenção de Cabos" },
  { valor: "INSTALACAO_EQUIPAMENTO", label: "Instalação de Equipamento" },
  { valor: "MANUTENCAO_PROJETOR", label: "Manutenção de Projetor" },
  { valor: "INSTALACAO_SOFTWARE_PADRAO", label: "Instalação de Software Padrão" },
  { valor: "INSTALACAO_SOFTWARE_ESPECIFICO", label: "Instalação de Software Específico" },
  { valor: "ATUALIZACAO_SISTEMA_OPERACIONAL", label: "Atualização de Sistema Operacional" },
  { valor: "RELATO_BUG_SISTEMA_INTERNO", label: "Relato de Bug no Sistema Interno" },
  { valor: "RECUPERACAO_ARQUIVOS", label: "Recuperação de Arquivos" },
  { valor: "CRIACAO_NOVO_USUARIO", label: "Criação de Novo Usuário" },
  { valor: "REDEFINICAO_SENHA", label: "Redefinição de Senha" },
  { valor: "LIBERACAO_ACESSO_PASTAS", label: "Liberação de Acesso a Pastas" },
  { valor: "CRIACAO_EMAIL_INSTITUCIONAL", label: "Criação de E-mail Institucional" },
  { valor: "BLOQUEIO_USUARIO", label: "Bloqueio de Usuário" },
  { valor: "QUEDA_INTERNET", label: "Queda de Internet" },
  { valor: "LIBERACAO_SITE_BLOQUEADO", label: "Liberação de Site Bloqueado" },
  { valor: "CRIACAO_PONTO_REDE", label: "Criação de Ponto de Rede" },
  { valor: "CONFIGURACAO_WIFI", label: "Configuração de Wi-Fi" },
  { valor: "CONFIGURACAO_VPN", label: "Configuração de VPN" },
];

function mostrarAlerta(titulo, mensagem, aoConfirmar) {
  if (Platform.OS === "web") {
    window.alert(`${titulo}\n\n${mensagem}`);
    if (aoConfirmar) aoConfirmar();
  } else {
    Alert.alert(
      titulo,
      mensagem,
      aoConfirmar ? [{ text: "OK", onPress: aoConfirmar }] : undefined
    );
  }
}

function resolverUrlImagem(caminho) {
  if (!caminho) return null;
  if (
    caminho.startsWith("http://") ||
    caminho.startsWith("https://") ||
    caminho.startsWith("file://") ||
    caminho.startsWith("data:image")
  ) {
    return caminho;
  }
  return caminho.startsWith("/")
    ? `${BASE_SERVER_URL}${caminho}`
    : `${BASE_SERVER_URL}/${caminho}`;
}

function formatarTipoUsuario(tipo) {
  switch (tipo) {
    case "PROFESSOR":
      return "Professor";
    case "TECNICO":
      return "Técnico";
    case "ALUNO":
      return "Aluno";
    default:
      return tipo || "Usuário";
  }
}

function formatarEspecialidade(valor) {
  const item = ESPECIALIDADES_TECNICO.find((e) => e.valor === valor);
  return item ? item.label : valor || "Não informada";
}

function formatarStatus(status) {
  const item = STATUS_OPCOES.find((s) => s.valor === status);
  return item ? item.label : status || "Criada";
}

function verificarRequisitosSenha(senha) {
  return {
    tamanhoExato: senha.length === 8,
    temLetra: /[A-Za-z]/.test(senha),
    temNumero: /\d/.test(senha),
    temEspecial: /[^A-Za-z0-9\s]/.test(senha),
    semEspacos: !/\s/.test(senha),
    valida: REGEX_SENHA.test(senha),
  };
}

// ---------- Datas ----------

function extrairData(valor) {
  if (!valor) return null;

  // LocalDate serializado como array: [2026, 11, 12]
  if (Array.isArray(valor)) {
    const [ano, mes, dia] = valor;
    return { ano, mes, dia };
  }

  // "2026-11-12" ou "2026-11-12T00:00:00.000+00:00"
  const m = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return { ano: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };

  return null;
}

function formatarData(valor) {
  const d = extrairData(valor);
  if (!d) return "Sem data";
  const dd = String(d.dia).padStart(2, "0");
  const mm = String(d.mes).padStart(2, "0");
  return `${dd}/${mm}/${d.ano}`;
}

function chaveData(valor) {
  const d = extrairData(valor);
  return d ? d.ano * 10000 + d.mes * 100 + d.dia : 0;
}

function ordenarMaisRecentes(lista) {
  return [...lista].sort((a, b) => {
    const diff = chaveData(b.data) - chaveData(a.data);
    if (diff !== 0) return diff;
    return (b.id ?? 0) - (a.id ?? 0);
  });
}

// ---------- Componentes base ----------

function AppIcon() {
  return (
    <View style={styles.appIcon}>
      <Ionicons name="person-outline" size={26} color="#FFFFFF" />
    </View>
  );
}

function Campo({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  icon,
  multiline = false,
  erro = false,
}) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={[styles.label, erro && styles.labelErro]}>{label}</Text>

      <View
        style={[
          styles.inputContainer,
          multiline && styles.inputContainerMultiline,
          erro && styles.inputContainerErro,
        ]}
      >
        <Ionicons
          name={icon}
          size={17}
          color={erro ? "#DC2626" : "#9AA0A6"}
          style={multiline ? styles.inputIconTop : styles.inputIcon}
        />

        <TextInput
          style={[styles.input, multiline && styles.inputMultiline]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#B7BCC5"
          secureTextEntry={secureTextEntry}
          autoCapitalize="none"
          multiline={multiline}
          textAlignVertical={multiline ? "top" : "center"}
        />
      </View>
    </View>
  );
}

function RequisitosSenha({ senha }) {
  const r = verificarRequisitosSenha(senha);
  const passouLimite = senha.length > 8;

  const itens = [
    {
      ok: r.tamanhoExato && r.semEspacos,
      erro: passouLimite,
      texto: passouLimite
        ? `Limite excedido: máximo de 8 caracteres (${senha.length}/8)`
        : `Exatamente 8 caracteres, sem espaços (${senha.length}/8)`,
    },
    { ok: r.temLetra, erro: false, texto: "Pelo menos 1 letra" },
    { ok: r.temNumero, erro: false, texto: "Pelo menos 1 número" },
    {
      ok: r.temEspecial,
      erro: false,
      texto: "Pelo menos 1 caractere especial (!@#$%...)",
    },
  ];

  return (
    <View
      style={[
        styles.passwordRulesBox,
        passouLimite && styles.passwordRulesBoxErro,
      ]}
    >
      {itens.map((item) => (
        <View key={item.texto} style={styles.passwordRuleRow}>
          <Ionicons
            name={
              item.erro
                ? "close-circle"
                : item.ok
                ? "checkmark-circle"
                : "ellipse-outline"
            }
            size={14}
            color={item.erro ? "#DC2626" : item.ok ? "#059669" : "#9AA0A6"}
          />
          <Text
            style={[
              styles.passwordRuleText,
              item.ok && styles.passwordRuleTextOk,
              item.erro && styles.passwordRuleTextErro,
            ]}
          >
            {item.texto}
          </Text>
        </View>
      ))}
    </View>
  );
}

// ---------- Login ----------

function LoginScreen({ onNavigate, onLoginSuccess }) {
  const [matricula, setMatricula] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);

  const fazerLogin = async () => {
    if (!matricula.trim() || !senha.trim()) {
      Alert.alert("Atenção", "Preencha a matrícula e a senha!");
      return;
    }

    setCarregando(true);

    try {
      const resposta = await fetch(`${API_URL}/usuarios/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          matricula: matricula.trim(),
          senha: senha,
        }),
      });

      const resultado = await resposta.text();
      console.log("Resposta do login:", resultado);

      if (resposta.ok) {
        let dadosUsuario = { matricula: matricula.trim() };

        try {
          const json = JSON.parse(resultado);
          if (json && typeof json === "object") {
            dadosUsuario = { ...dadosUsuario, ...json };
          }
        } catch {
          // Caso o backend retorne apenas texto simples no login
        }

        if (!dadosUsuario.id || !dadosUsuario.nome) {
          try {
            const respLista = await fetch(`${API_URL}/usuarios`);
            if (respLista.ok) {
              const lista = await respLista.json();
              if (Array.isArray(lista)) {
                const encontrado = lista.find(
                  (u) => String(u.matricula) === String(matricula.trim())
                );
                if (encontrado) {
                  dadosUsuario = { ...dadosUsuario, ...encontrado };
                }
              }
            }
          } catch (e) {
            console.log("Não foi possível complementar dados do usuário:", e);
          }
        }

        onLoginSuccess(dadosUsuario);
        onNavigate("home");
      } else {
        Alert.alert("Login inválido", "Matrícula ou senha incorretos!");
      }
    } catch (erro) {
      console.error("Erro ao conectar com o backend:", erro);

      Alert.alert(
        "Erro de conexão",
        "Não foi possível conectar ao servidor.\n\nVerifique se o Spring Boot está rodando e se o IP está correto."
      );
    } finally {
      setCarregando(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <AppIcon />

          <Text style={styles.title}>Login</Text>

          <Text style={styles.subtitle}>Acesse sua conta do sistema</Text>

          <Campo
            label="Matrícula"
            value={matricula}
            onChangeText={setMatricula}
            placeholder="Digite sua matrícula"
            icon="person-outline"
          />

          <Campo
            label="Senha"
            value={senha}
            onChangeText={setSenha}
            placeholder="Digite sua senha"
            secureTextEntry
            icon="lock-closed-outline"
          />

          <TouchableOpacity
            style={styles.forgotButton}
            onPress={() =>
              Alert.alert(
                "Recuperação de senha",
                "A função de recuperação de senha ainda não foi implementada."
              )
            }
          >
            <Text style={styles.forgotText}>Esqueceu sua senha?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={fazerLogin}
            disabled={carregando}
          >
            {carregando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Entrar</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.bottomText}>
            Não tem uma conta?{" "}
            <Text style={styles.link} onPress={() => onNavigate("cadastro")}>
              Criar conta
            </Text>
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

// ---------- Cadastro ----------

function CadastroScreen({ onNavigate }) {
  const [tipoUsuario, setTipoUsuario] = useState("ALUNO");
  const [nome, setNome] = useState("");
  const [matricula, setMatricula] = useState("");
  const [senha, setSenha] = useState("");
  const [turmaId, setTurmaId] = useState(1);
  const [cradt, setCradt] = useState("");
  const [especialidade, setEspecialidade] = useState("SUPORTE_LOCAL");
  const [carregando, setCarregando] = useState(false);

  const tiposUsuario = [
    { valor: "ALUNO", label: "Aluno", icone: "school-outline" },
    { valor: "PROFESSOR", label: "Professor", icone: "book-outline" },
    { valor: "TECNICO", label: "Técnico", icone: "construct-outline" },
  ];

  const turmas = [
    { id: 1, nome: "1º Ano A" },
    { id: 2, nome: "1º Ano B" },
    { id: 3, nome: "2º Ano A" },
    { id: 4, nome: "2º Ano B" },
    { id: 5, nome: "3º Ano B" },
  ];

  const cadastrarUsuario = async () => {
    if (!nome.trim() || !matricula.trim() || !senha) {
      Alert.alert("Atenção", "Preencha nome, matrícula e senha!");
      return;
    }

    const checkSenha = verificarRequisitosSenha(senha);
    if (!checkSenha.valida) {
      Alert.alert(
        "Senha inválida",
        "A senha deve ter exatamente 8 caracteres (sem espaços), contendo pelo menos 1 letra, 1 número e 1 caractere especial."
      );
      return;
    }

    if (tipoUsuario === "PROFESSOR" && !cradt.trim()) {
      Alert.alert("Atenção", "Informe o CRADT para cadastrar como professor.");
      return;
    }

    if (tipoUsuario === "TECNICO" && !especialidade) {
      Alert.alert(
        "Atenção",
        "Selecione uma especialidade para cadastrar como técnico."
      );
      return;
    }

    const payload = {
      nome: nome.trim(),
      matricula: matricula.trim(),
      senha: senha,
      tipoUsuario: tipoUsuario,
    };

    if (tipoUsuario === "ALUNO") {
      payload.turmaId = turmaId;
    } else if (tipoUsuario === "PROFESSOR") {
      payload.cradt = cradt.trim();
    } else if (tipoUsuario === "TECNICO") {
      payload.especialidade = especialidade;
    }

    setCarregando(true);

    try {
      const resposta = await fetch(`${API_URL}/usuarios/criar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const resultado = await resposta.text();
      console.log("Resposta do cadastro:", resultado);

      if (resposta.ok) {
        setNome("");
        setMatricula("");
        setSenha("");
        setTurmaId(1);
        setCradt("");
        setEspecialidade("SUPORTE_LOCAL");
        setTipoUsuario("ALUNO");

        Alert.alert(
          "Cadastro realizado",
          `Conta de ${formatarTipoUsuario(tipoUsuario).toLowerCase()} criada com sucesso!`
        );

        onNavigate("login");
      } else {
        Alert.alert(
          "Erro no cadastro",
          resultado || "Não foi possível criar a conta."
        );
      }
    } catch (erro) {
      console.error("Erro ao conectar com o backend:", erro);

      Alert.alert(
        "Erro de conexão",
        "Não foi possível conectar ao servidor.\n\nVerifique se o Spring Boot está rodando."
      );
    } finally {
      setCarregando(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <AppIcon />

          <Text style={styles.title}>Cadastro</Text>

          <Text style={styles.subtitle}>
            Escolha o tipo de conta e preencha seus dados
          </Text>

          <Text style={styles.label}>Tipo de usuário</Text>

          <View style={styles.roleSelectorRow}>
            {tiposUsuario.map((item) => {
              const ativo = tipoUsuario === item.valor;
              return (
                <TouchableOpacity
                  key={item.valor}
                  style={[
                    styles.roleButton,
                    ativo && styles.roleButtonSelected,
                  ]}
                  onPress={() => setTipoUsuario(item.valor)}
                >
                  <Ionicons
                    name={item.icone}
                    size={16}
                    color={ativo ? "#FFFFFF" : "#40454D"}
                  />
                  <Text
                    style={[
                      styles.roleButtonText,
                      ativo && styles.roleButtonTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Campo
            label="Nome"
            value={nome}
            onChangeText={setNome}
            placeholder="Digite seu nome completo"
            icon="person-outline"
          />

          <Campo
            label="Matrícula"
            value={matricula}
            onChangeText={setMatricula}
            placeholder="Digite sua matrícula"
            icon="card-outline"
          />

          <Campo
  label="Senha (8 caracteres)"
  value={senha}
  onChangeText={setSenha}
  placeholder="Ex.: Ab1!cd2@"
  secureTextEntry
  icon="lock-closed-outline"
  erro={senha.length > 8}
/>

          <RequisitosSenha senha={senha} />

          {tipoUsuario === "ALUNO" && (
            <>
              <Text style={styles.label}>Turma</Text>

              <View style={styles.turmaContainer}>
                {turmas.map((turma) => (
                  <TouchableOpacity
                    key={turma.id}
                    style={[
                      styles.turmaButton,
                      turmaId === turma.id && styles.turmaButtonSelected,
                    ]}
                    onPress={() => setTurmaId(turma.id)}
                  >
                    <Text
                      style={[
                        styles.turmaButtonText,
                        turmaId === turma.id && styles.turmaButtonTextSelected,
                      ]}
                    >
                      {turma.nome}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {tipoUsuario === "PROFESSOR" && (
            <Campo
              label="CRADT"
              value={cradt}
              onChangeText={setCradt}
              placeholder="Digite seu código CRADT"
              icon="id-card-outline"
            />
          )}

          {tipoUsuario === "TECNICO" && (
            <>
              <Text style={styles.label}>Especialidade</Text>

              <View style={styles.turmaContainer}>
                {ESPECIALIDADES_TECNICO.map((esp) => (
                  <TouchableOpacity
                    key={esp.valor}
                    style={[
                      styles.turmaButton,
                      especialidade === esp.valor && styles.turmaButtonSelected,
                    ]}
                    onPress={() => setEspecialidade(esp.valor)}
                  >
                    <Text
                      style={[
                        styles.turmaButtonText,
                        especialidade === esp.valor &&
                          styles.turmaButtonTextSelected,
                      ]}
                    >
                      {esp.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={cadastrarUsuario}
            disabled={carregando}
          >
            {carregando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Cadastrar</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.bottomText}>
            Já tem uma conta?{" "}
            <Text style={styles.link} onPress={() => onNavigate("login")}>
              Entrar
            </Text>
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

// ---------- Home ----------

function getStatusStyle(status) {
  switch (status) {
    case "EM_ANALISE":
      return {
        container: styles.badgePendente,
        text: styles.badgeTextPendente,
      };

    case "CONCLUIDA":
      return {
        container: styles.badgeResolvido,
        text: styles.badgeTextResolvido,
      };

    case "CRIADA":
    default:
      return {
        container: styles.badgeNovo,
        text: styles.badgeTextNovo,
      };
  }
}

function CardRequisicao({ item, onPress, podeAnalisar }) {
  const statusStyle = getStatusStyle(item.status);
  const tipo = item.tipo ? item.tipo.replace(/_/g, " ") : "GERAL";

  return (
    <TouchableOpacity
      style={styles.chamadoCard}
      activeOpacity={0.8}
      onPress={() => onPress(item)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.chamadoCategory} numberOfLines={1}>
          {tipo}
        </Text>

        <View style={[styles.badge, statusStyle.container]}>
          <Text style={[styles.badgeText, statusStyle.text]}>
            {formatarStatus(item.status)}
          </Text>
        </View>
      </View>

      <Text style={styles.chamadoTitle} numberOfLines={2}>
        {item.descricao || "Sem descrição"}
      </Text>

      <View style={styles.cardFooter}>
        <Text style={styles.chamadoDate}>{formatarData(item.data)}</Text>

        <View style={styles.cardFooterRight}>
          {podeAnalisar && (
            <Text style={styles.analisarHint}>Analisar</Text>
          )}
          <Ionicons name="chevron-forward" size={16} color="#9AA0A6" />
        </View>
      </View>
    </TouchableOpacity>
  );
}

function ColunaRequisicoes({
  titulo,
  itens,
  carregando,
  vazioTexto,
  onSelecionarItem,
  podeAnalisar,
}) {
  return (
    <View style={styles.column}>
      <Text style={styles.columnTitle}>{titulo}</Text>

      {carregando ? (
        <ActivityIndicator color="#3F6FE5" style={{ marginTop: 30 }} />
      ) : itens.length === 0 ? (
        <View style={styles.columnEmpty}>
          <Ionicons name="document-text-outline" size={30} color="#B7BCC5" />

          <Text style={styles.columnEmptyText}>{vazioTexto}</Text>
        </View>
      ) : (
        itens.map((item, index) => (
          <CardRequisicao
            key={item.id ?? index}
            item={item}
            onPress={onSelecionarItem}
            podeAnalisar={podeAnalisar}
          />
        ))
      )}
    </View>
  );
}

function HomeScreen({ onNavigate, usuarioLogado, onLogout }) {
  const [chamados, setChamados] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState("TODAS");

  // Modal de detalhes / análise
  const [requisicaoSelecionada, setRequisicaoSelecionada] = useState(null);
  const [statusSelecionado, setStatusSelecionado] = useState("CRIADA");
  const [feedbackTexto, setFeedbackTexto] = useState("");
  const [salvandoAnalise, setSalvandoAnalise] = useState(false);

  const podeAnalisar =
    usuarioLogado?.tipoUsuario === "PROFESSOR" ||
    usuarioLogado?.tipoUsuario === "TECNICO";

  const buscarRequisicoes = async () => {
    try {
      setCarregando(true);

      const resposta = await fetch(`${API_URL}/requisicoes`);

      if (resposta.ok) {
        const dados = await resposta.json();
        console.log("Requisições recebidas:", dados);
        setChamados(Array.isArray(dados) ? ordenarMaisRecentes(dados) : []);
      } else {
        console.error("A API retornou um erro:", resposta.status);
        Alert.alert("Erro", "Não foi possível carregar as requisições.");
      }
    } catch (erro) {
      console.error("Erro ao conectar com o back-end:", erro);
      Alert.alert("Erro de conexão", "Não foi possível carregar as requisições.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    buscarRequisicoes();
  }, []);

  const abrirDetalhes = (item) => {
    setRequisicaoSelecionada(item);
    setStatusSelecionado(item.status || "CRIADA");
    setFeedbackTexto(item.feedback || "");
  };

  const fecharModal = () => {
    if (salvandoAnalise) return;
    setRequisicaoSelecionada(null);
    setFeedbackTexto("");
  };

  const salvarAnalise = async () => {
    if (!requisicaoSelecionada?.id || !usuarioLogado?.id) {
      Alert.alert("Erro", "Não foi possível identificar a requisição ou o usuário.");
      return;
    }

    setSalvandoAnalise(true);

    try {
      const resposta = await fetch(
        `${API_URL}/requisicoes/${requisicaoSelecionada.id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            usuarioId: usuarioLogado.id,
            status: statusSelecionado,
            feedback: feedbackTexto.trim(),
          }),
        }
      );

      const texto = await resposta.text();

      if (resposta.ok) {
        let atualizada = {
          ...requisicaoSelecionada,
          status: statusSelecionado,
          feedback: feedbackTexto.trim(),
        };

        try {
          const json = JSON.parse(texto);
          if (json && typeof json === "object") {
            atualizada = { ...atualizada, ...json };
          }
        } catch {
          // Resposta sem JSON
        }

        setChamados((prev) =>
          prev.map((c) => (c.id === atualizada.id ? atualizada : c))
        );
        setRequisicaoSelecionada(null);
        Alert.alert("Sucesso", "Status da solicitação atualizado!");
      } else {
        Alert.alert(
          "Não foi possível atualizar",
          texto || "Verifique suas permissões e tente novamente."
        );
      }
    } catch (erro) {
      console.error("Erro ao atualizar status:", erro);
      Alert.alert("Erro de conexão", "Não foi possível conectar ao servidor.");
    } finally {
      setSalvandoAnalise(false);
    }
  };

  const filtrarLista = (lista) => {
    if (filtroStatus === "TODAS") return lista;
    return lista.filter((item) => (item.status || "CRIADA") === filtroStatus);
  };

  const suasRequisicoes = filtrarLista(
    usuarioLogado
      ? chamados.filter(
          (item) =>
            (item.usuario?.id && item.usuario.id === usuarioLogado.id) ||
            (item.usuarioId && item.usuarioId === usuarioLogado.id) ||
            (item.usuario?.matricula &&
              item.usuario.matricula === usuarioLogado.matricula)
        )
      : []
  );

  const requisicoesRecentes = filtrarLista(chamados);

  return (
    <View style={styles.homeContainer}>
      <View style={styles.headerBar}>
        <View style={styles.headerBrandRow}>
          <Text style={styles.headerTitle}>SISOL</Text>
          {usuarioLogado?.tipoUsuario && (
            <View style={styles.headerRoleBadge}>
              <Text style={styles.headerRoleBadgeText}>
                {formatarTipoUsuario(usuarioLogado.tipoUsuario)}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={buscarRequisicoes}
          >
            <Ionicons name="refresh-outline" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => onNavigate("usuario")}
          >
            <Ionicons name="person-circle-outline" size={26} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
            <Ionicons name="log-out-outline" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.homeScroll}>
        <View style={styles.welcomeRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.welcomeText}>Pedidos de Requisição</Text>
            {podeAnalisar && (
              <Text style={styles.welcomeSubtext}>
                Toque em uma solicitação para analisar e alterar o status.
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.newButton}
            onPress={() => onNavigate("novaRequisicao")}
          >
            <Text style={styles.newButtonText}>+ Novo</Text>
          </TouchableOpacity>
        </View>

        {/* Filtro rápido por status */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {[{ valor: "TODAS", label: "Todas" }, ...STATUS_OPCOES].map((op) => {
            const ativo = filtroStatus === op.valor;
            return (
              <TouchableOpacity
                key={op.valor}
                style={[styles.filterChip, ativo && styles.filterChipActive]}
                onPress={() => setFiltroStatus(op.valor)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    ativo && styles.filterChipTextActive,
                  ]}
                >
                  {op.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.columnsRow}>
          <ColunaRequisicoes
            titulo="Suas requisições"
            itens={suasRequisicoes}
            carregando={carregando}
            vazioTexto="Nenhuma requisição encontrada."
            onSelecionarItem={abrirDetalhes}
            podeAnalisar={podeAnalisar}
          />

          <ColunaRequisicoes
            titulo="Requisições recentes"
            itens={requisicoesRecentes}
            carregando={carregando}
            vazioTexto="Nenhuma requisição encontrada."
            onSelecionarItem={abrirDetalhes}
            podeAnalisar={podeAnalisar}
          />
        </View>
      </ScrollView>

      {/* Modal de Detalhes / Análise de Solicitação */}
      <Modal
        visible={!!requisicaoSelecionada}
        transparent
        animationType="fade"
        onRequestClose={fecharModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {podeAnalisar
                  ? "Analisar Solicitação"
                  : "Detalhes da Solicitação"}
              </Text>
              <TouchableOpacity onPress={fecharModal} disabled={salvandoAnalise}>
                <Ionicons name="close" size={22} color="#40454D" />
              </TouchableOpacity>
            </View>

            {requisicaoSelecionada && (
              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={styles.modalMetaLabel}>Tipo</Text>
                <Text style={styles.modalMetaValue}>
                  {requisicaoSelecionada.tipo
                    ? requisicaoSelecionada.tipo.replace(/_/g, " ")
                    : "GERAL"}
                </Text>

                <Text style={styles.modalMetaLabel}>Solicitante</Text>
                <Text style={styles.modalMetaValue}>
                  {requisicaoSelecionada.usuario?.nome || "Não informado"}
                  {requisicaoSelecionada.usuario?.tipoUsuario
                    ? ` (${formatarTipoUsuario(
                        requisicaoSelecionada.usuario.tipoUsuario
                      )})`
                    : ""}
                </Text>

                <Text style={styles.modalMetaLabel}>Data</Text>
                <Text style={styles.modalMetaValue}>
                  {formatarData(requisicaoSelecionada.data)}
                </Text>

                <Text style={styles.modalMetaLabel}>Descrição</Text>
                <Text style={styles.modalMetaValue}>
                  {requisicaoSelecionada.descricao || "Sem descrição"}
                </Text>

                {podeAnalisar ? (
                  <>
                    <View style={styles.profileDivider} />

                    <Text style={styles.label}>Alterar Status</Text>
                    <View style={styles.statusButtonsRow}>
                      {STATUS_OPCOES.map((op) => {
                        const ativo = statusSelecionado === op.valor;
                        return (
                          <TouchableOpacity
                            key={op.valor}
                            style={[
                              styles.statusOptionButton,
                              ativo && styles.statusOptionButtonSelected,
                            ]}
                            onPress={() => setStatusSelecionado(op.valor)}
                          >
                            <Text
                              style={[
                                styles.statusOptionText,
                                ativo && styles.statusOptionTextSelected,
                              ]}
                            >
                              {op.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <Campo
                      label="Feedback / Parecer (opcional)"
                      value={feedbackTexto}
                      onChangeText={setFeedbackTexto}
                      placeholder="Escreva observações sobre a análise..."
                      icon="chatbox-ellipses-outline"
                      multiline
                    />

                    <View style={styles.editActionsRow}>
                      <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={fecharModal}
                        disabled={salvandoAnalise}
                      >
                        <Text style={styles.cancelButtonText}>Cancelar</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.primaryButton, { flex: 1, marginTop: 0 }]}
                        onPress={salvarAnalise}
                        disabled={salvandoAnalise}
                      >
                        {salvandoAnalise ? (
                          <ActivityIndicator color="#FFFFFF" />
                        ) : (
                          <>
                            <Ionicons
                              name="checkmark-outline"
                              size={18}
                              color="#FFFFFF"
                            />
                            <Text style={styles.primaryButtonText}>
                              Salvar análise
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={styles.modalMetaLabel}>Status</Text>
                    <Text style={styles.modalMetaValue}>
                      {formatarStatus(requisicaoSelecionada.status)}
                    </Text>

                    <Text style={styles.modalMetaLabel}>Feedback</Text>
                    <Text style={styles.modalMetaValue}>
                      {requisicaoSelecionada.feedback ||
                        "Nenhum parecer registrado ainda."}
                    </Text>

                    <TouchableOpacity
                      style={[styles.primaryButton, { marginTop: 12 }]}
                      onPress={fecharModal}
                    >
                      <Text style={styles.primaryButtonText}>Fechar</Text>
                    </TouchableOpacity>
                  </>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ---------- Perfil do usuário ----------

function UsuarioScreen({ onNavigate, usuarioLogado, onAtualizarUsuario }) {
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState(usuarioLogado?.nome || "Usuário");
  const [matricula, setMatricula] = useState(usuarioLogado?.matricula || "");
  const [email, setEmail] = useState(usuarioLogado?.email || "");
  const [senha, setSenha] = useState("");
  const [fotoLocal, setFotoLocal] = useState(null);
  const [salvandoFoto, setSalvandoFoto] = useState(false);
  const [salvandoDados, setSalvandoDados] = useState(false);

  const fotoServidor = resolverUrlImagem(
    usuarioLogado?.fotoUrl || usuarioLogado?.foto || usuarioLogado?.imagem
  );
  const avatarAtual = fotoLocal || fotoServidor;

  useEffect(() => {
    if (usuarioLogado) {
      setNome(usuarioLogado.nome || "Usuário");
      setMatricula(usuarioLogado.matricula || "");
      setEmail(usuarioLogado.email || "");
    }
  }, [usuarioLogado]);

  const enviarFotoParaBackend = async (asset) => {
    if (!usuarioLogado?.id) {
      Alert.alert(
        "Imagem selecionada",
        "A imagem foi carregada na tela, mas o ID do usuário não foi retornado pelo login."
      );
      return;
    }

    setSalvandoFoto(true);

    try {
      const uri = asset.uri;
      const extensao = uri.split(".").pop()?.toLowerCase() || "jpg";
      const mimeType =
        asset.mimeType || (extensao === "png" ? "image/png" : "image/jpeg");

      const formData = new FormData();
      formData.append("foto", {
        uri: Platform.OS === "ios" ? uri.replace("file://", "") : uri,
        name: `usuario_${usuarioLogado.id}.${extensao}`,
        type: mimeType,
      });

      const resposta = await fetch(
        `${API_URL}/usuarios/${usuarioLogado.id}/foto`,
        {
          method: "PUT",
          headers: {
            Accept: "application/json",
          },
          body: formData,
        }
      );

      if (resposta.ok) {
        const texto = await resposta.text();
        let atualizado = { ...usuarioLogado };

        try {
          const json = JSON.parse(texto);
          if (json && typeof json === "object") {
            atualizado = { ...atualizado, ...json };
          }
        } catch {
          // Backend retornou apenas confirmação em texto
        }

        onAtualizarUsuario(atualizado);
        setFotoLocal(null);
        Alert.alert("Sucesso", "Foto de perfil atualizada com sucesso!");
      } else {
        const erroTexto = await resposta.text();
        console.error("Erro ao enviar foto:", resposta.status, erroTexto);
        setFotoLocal(null);
        Alert.alert(
          "Erro ao atualizar foto",
          erroTexto ||
            `O servidor respondeu com status ${resposta.status}. Verifique o endpoint /usuarios/{id}/foto.`
        );
      }
    } catch (erro) {
      console.error("Erro de conexão ao enviar foto:", erro);
      setFotoLocal(null);
      Alert.alert(
        "Erro de conexão",
        "Não foi possível enviar a imagem para o servidor."
      );
    } finally {
      setSalvandoFoto(false);
    }
  };

  const escolherImagem = async () => {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissao.granted) {
      Alert.alert(
        "Permissão necessária",
        "Autorize o acesso à galeria para alterar sua foto de perfil."
      );
      return;
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!resultado.canceled && resultado.assets && resultado.assets.length > 0) {
      const asset = resultado.assets[0];
      setFotoLocal(asset.uri);
      await enviarFotoParaBackend(asset);
    }
  };

  const salvarAlteracoes = async () => {
    if (!nome.trim() || !matricula.trim()) {
      Alert.alert("Atenção", "Nome e matrícula não podem ficar vazios.");
      return;
    }

    if (senha && !verificarRequisitosSenha(senha).valida) {
      Alert.alert(
        "Senha inválida",
        "A nova senha deve ter exatamente 8 caracteres (sem espaços), contendo pelo menos 1 letra, 1 número e 1 caractere especial."
      );
      return;
    }

    if (!usuarioLogado?.id) {
      Alert.alert("Erro", "ID do usuário não encontrado na sessão.");
      return;
    }

    setSalvandoDados(true);

    try {
      const payload = {
        nome: nome.trim(),
        matricula: matricula.trim(),
        email: email.trim(),
      };

      if (senha) {
        payload.senha = senha;
      }

      const resposta = await fetch(`${API_URL}/usuarios/${usuarioLogado.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (resposta.ok) {
        const texto = await resposta.text();
        let usuarioAtualizado = { ...usuarioLogado, ...payload };

        try {
          const json = JSON.parse(texto);
          if (json && typeof json === "object") {
            usuarioAtualizado = { ...usuarioAtualizado, ...json };
          }
        } catch {
          // Resposta sem JSON
        }

        onAtualizarUsuario(usuarioAtualizado);
        setSenha("");
        setEditando(false);
        Alert.alert("Sucesso", "Dados do usuário atualizados!");
      } else {
        const erroTexto = await resposta.text();
        Alert.alert(
          "Erro ao salvar",
          erroTexto || "Não foi possível atualizar os dados."
        );
      }
    } catch (erro) {
      console.error("Erro ao atualizar usuário:", erro);
      Alert.alert("Erro de conexão", "Não foi possível conectar ao servidor.");
    } finally {
      setSalvandoDados(false);
    }
  };

  const cancelarEdicao = () => {
    setNome(usuarioLogado?.nome || "Usuário");
    setMatricula(usuarioLogado?.matricula || "");
    setEmail(usuarioLogado?.email || "");
    setSenha("");
    setEditando(false);
  };

  return (
    <View style={styles.homeContainer}>
      <View style={styles.innerHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => onNavigate("home")}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.innerHeaderTitle}>
          {editando ? "Editar Perfil" : "Meu Perfil"}
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.profileScroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.profileCard}>
          <TouchableOpacity
            style={styles.profileAvatarWrapper}
            onPress={escolherImagem}
            disabled={salvandoFoto}
            activeOpacity={0.85}
          >
            <View style={styles.profileAvatar}>
              {salvandoFoto ? (
                <ActivityIndicator size="large" color="#3F6FE5" />
              ) : avatarAtual ? (
                <Image
                  source={{ uri: avatarAtual }}
                  style={styles.profileAvatarImage}
                />
              ) : (
                <Ionicons name="person" size={45} color="#3F6FE5" />
              )}
            </View>

            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={16} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <Text style={styles.profileName}>{nome}</Text>

          <Text style={styles.profileSubtitle}>
            Toque na foto para alterar a imagem
          </Text>

          <View style={styles.profileDivider} />

          {editando ? (
            <>
              <Campo
                label="Nome"
                value={nome}
                onChangeText={setNome}
                placeholder="Digite seu nome"
                icon="person-outline"
              />

              <Campo
                label="Matrícula"
                value={matricula}
                onChangeText={setMatricula}
                placeholder="Digite sua matrícula"
                icon="card-outline"
              />

              <Campo
                label="E-mail"
                value={email}
                onChangeText={setEmail}
                placeholder="Digite seu e-mail"
                icon="mail-outline"
              />

              <Campo
  label="Nova Senha (opcional - 8 caracteres)"
  value={senha}
  onChangeText={setSenha}
  placeholder="Deixe em branco para manter a atual"
  secureTextEntry
  icon="lock-closed-outline"
  erro={senha.length > 8}
/>

              {senha.length > 0 && <RequisitosSenha senha={senha} />}

              <View style={styles.editActionsRow}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={cancelarEdicao}
                  disabled={salvandoDados}
                >
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.primaryButton, { flex: 1, marginTop: 0 }]}
                  onPress={salvarAlteracoes}
                  disabled={salvandoDados}
                >
                  {salvandoDados ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons
                        name="checkmark-outline"
                        size={18}
                        color="#FFFFFF"
                      />
                      <Text style={styles.primaryButtonText}>Salvar</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="shield-outline" size={20} color="#3F6FE5" />
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Perfil</Text>
                  <Text style={styles.infoValue}>
                    {formatarTipoUsuario(usuarioLogado?.tipoUsuario)}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="person-outline" size={20} color="#3F6FE5" />
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Nome</Text>
                  <Text style={styles.infoValue}>{nome}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="card-outline" size={20} color="#3F6FE5" />
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Matrícula</Text>
                  <Text style={styles.infoValue}>
                    {matricula || "Não informada"}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="mail-outline" size={20} color="#3F6FE5" />
                </View>

                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>E-mail</Text>
                  <Text style={styles.infoValue}>
                    {email || "Não informado"}
                  </Text>
                </View>
              </View>

              {usuarioLogado?.tipoUsuario === "ALUNO" && (
                <View style={styles.infoRow}>
                  <View style={styles.infoIcon}>
                    <Ionicons name="school-outline" size={20} color="#3F6FE5" />
                  </View>

                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Turma</Text>
                    <Text style={styles.infoValue}>
                      {usuarioLogado?.turma?.nome || "Não informada"}
                    </Text>
                  </View>
                </View>
              )}

              {usuarioLogado?.tipoUsuario === "PROFESSOR" && (
                <View style={styles.infoRow}>
                  <View style={styles.infoIcon}>
                    <Ionicons
                      name="id-card-outline"
                      size={20}
                      color="#3F6FE5"
                    />
                  </View>

                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>CRADT</Text>
                    <Text style={styles.infoValue}>
                      {usuarioLogado?.cradt || "Não informado"}
                    </Text>
                  </View>
                </View>
              )}

              {usuarioLogado?.tipoUsuario === "TECNICO" && (
                <View style={styles.infoRow}>
                  <View style={styles.infoIcon}>
                    <Ionicons
                      name="construct-outline"
                      size={20}
                      color="#3F6FE5"
                    />
                  </View>

                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Especialidade</Text>
                    <Text style={styles.infoValue}>
                      {formatarEspecialidade(
                        usuarioLogado?.especialidadeTecnico
                      )}
                    </Text>
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setEditando(true)}
              >
                <Ionicons name="create-outline" size={18} color="#3F6FE5" />
                <Text style={styles.secondaryButtonText}>
                  Editar informações
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// ---------- Nova requisição ----------

function NovaRequisicaoScreen({ onNavigate, usuarioLogado }) {
  const [tipo, setTipo] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [local, setLocal] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviarRequisicao = async () => {
    if (!tipo || !titulo.trim() || !descricao.trim()) {
      mostrarAlerta("Atenção", "Preencha o tipo, título e descrição.");
      return;
    }

    if (!usuarioLogado?.id) {
      mostrarAlerta(
        "Sessão inválida",
        "Não foi possível identificar o usuário logado. Faça login novamente."
      );
      return;
    }

    const partesDescricao = [`Título: ${titulo.trim()}`];
    if (local.trim()) {
      partesDescricao.push(`Local: ${local.trim()}`);
    }
    partesDescricao.push(`Descrição: ${descricao.trim()}`);

    setEnviando(true);

    try {
      const resposta = await fetch(`${API_URL}/requisicoes/criar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          usuarioId: usuarioLogado.id,
          tipo: tipo,
          descricao: partesDescricao.join("\n"),
        }),
      });

      const resultado = await resposta.text();
      console.log("Resposta ao criar requisição:", resposta.status, resultado);

      if (resposta.ok) {
        mostrarAlerta("Sucesso", "Requisição criada com sucesso!", () =>
          onNavigate("home")
        );
      } else {
        mostrarAlerta(
          "Erro ao enviar",
          resultado || `O servidor retornou erro ${resposta.status}.`
        );
      }
    } catch (erro) {
      console.error("Erro ao enviar requisição:", erro);
      mostrarAlerta(
        "Erro de conexão",
        "Não foi possível conectar ao servidor. Verifique se o Spring Boot está rodando."
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View style={styles.homeContainer}>
      <View style={styles.innerHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => onNavigate("home")}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.innerHeaderTitle}>Nova Requisição</Text>

        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.newRequestScroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Criar nova requisição</Text>

          <Text style={styles.formSubtitle}>
            Preencha as informações abaixo.
          </Text>

          <Text style={styles.label}>Tipo de requisição</Text>

          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={tipo}
              onValueChange={(itemValue) => setTipo(itemValue)}
              style={styles.picker}
              dropdownIconColor="#40454D"
            >
              <Picker.Item
                label="Selecione um tipo..."
                value=""
                color="#9AA0A6"
              />
              {TIPOS_REQUISICAO.map((item) => (
                <Picker.Item
                  key={item.valor}
                  label={item.label}
                  value={item.valor}
                  color="#292D32"
                />
              ))}
            </Picker>
          </View>

          <Campo
            label="Título"
            value={titulo}
            onChangeText={setTitulo}
            placeholder="Ex.: Computador não liga"
            icon="text-outline"
          />

          <Campo
            label="Descrição"
            value={descricao}
            onChangeText={setDescricao}
            placeholder="Descreva o problema ou requisição"
            icon="document-text-outline"
            multiline
          />

          <Campo
            label="Local"
            value={local}
            onChangeText={setLocal}
            placeholder="Ex.: Laboratório 02"
            icon="location-outline"
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={enviarRequisicao}
            disabled={enviando}
          >
            {enviando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="send-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryButtonText}>Enviar requisição</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

// ---------- App ----------

export default function App() {
  const [currentScreen, setCurrentScreen] = useState("login");
  const [usuarioLogado, setUsuarioLogado] = useState(null);

  const handleLogout = () => {
    setUsuarioLogado(null);
    setCurrentScreen("login");
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {currentScreen === "login" && (
        <LoginScreen
          onNavigate={setCurrentScreen}
          onLoginSuccess={setUsuarioLogado}
        />
      )}

      {currentScreen === "cadastro" && (
        <CadastroScreen onNavigate={setCurrentScreen} />
      )}

      {currentScreen === "home" && (
        <HomeScreen
          onNavigate={setCurrentScreen}
          usuarioLogado={usuarioLogado}
          onLogout={handleLogout}
        />
      )}

      {currentScreen === "usuario" && (
        <UsuarioScreen
          onNavigate={setCurrentScreen}
          usuarioLogado={usuarioLogado}
          onAtualizarUsuario={setUsuarioLogado}
        />
      )}

{currentScreen === "novaRequisicao" && (
        <NovaRequisicaoScreen
          onNavigate={setCurrentScreen}
          usuarioLogado={usuarioLogado}
        />
      )}    </KeyboardAvoidingView>
  );
}

// ---------- Estilos ----------

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F7F9FC",
  },

  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },

  card: {
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.08,
    shadowRadius: 15,
    elevation: 5,
  },

  appIcon: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: "#3F6FE5",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 16,
  },

  title: {
    textAlign: "center",
    color: "#202124",
    fontSize: 24,
    fontWeight: "700",
  },

  subtitle: {
    textAlign: "center",
    color: "#777E87",
    fontSize: 12,
    marginTop: 4,
    marginBottom: 24,
  },

  roleSelectorRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },

  roleButton: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    backgroundColor: "#E8ECF4",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  roleButtonSelected: {
    backgroundColor: "#3F6FE5",
  },

  roleButtonText: {
    color: "#40454D",
    fontSize: 12,
    fontWeight: "600",
  },

  roleButtonTextSelected: {
    color: "#FFFFFF",
  },

  fieldContainer: {
    marginBottom: 14,
  },

  label: {
    color: "#40454D",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },

  inputContainer: {
    height: 46,
    borderWidth: 1,
    borderColor: "#E0E3E8",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },

  inputContainerMultiline: {
    height: 110,
    alignItems: "flex-start",
    paddingTop: 12,
  },

  inputIcon: {
    marginLeft: 12,
    marginRight: 8,
  },

  inputIconTop: {
    marginLeft: 12,
    marginRight: 8,
    marginTop: 2,
  },

  input: {
    flex: 1,
    height: "100%",
    color: "#292D32",
    fontSize: 13,
    paddingRight: 12,
  },

  inputMultiline: {
    paddingTop: 0,
    paddingBottom: 10,
  },

  passwordRulesBox: {
    backgroundColor: "#F7F9FC",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E8ECF4",
    padding: 10,
    marginTop: -6,
    marginBottom: 14,
    gap: 5,
  },

  passwordRuleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  passwordRuleText: {
    fontSize: 11,
    color: "#777E87",
  },

  passwordRuleTextOk: {
    color: "#065F46",
    fontWeight: "600",
  },

  forgotButton: {
    alignSelf: "flex-end",
    marginTop: 4,
    marginBottom: 16,
  },

  forgotText: {
    color: "#3769D4",
    fontSize: 11,
    fontWeight: "500",
  },

  primaryButton: {
    height: 46,
    backgroundColor: "#3F6FE5",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginTop: 4,
    shadowColor: "#3F6FE5",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },

  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 8,
  },

  bottomText: {
    textAlign: "center",
    color: "#7B8189",
    fontSize: 12,
    marginTop: 20,
  },

  link: {
    color: "#3266D5",
    fontWeight: "600",
  },

  turmaContainer: {
    marginBottom: 18,
  },

  turmaButton: {
    height: 44,
    backgroundColor: "#E8ECF4",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },

  turmaButtonSelected: {
    backgroundColor: "#3F6FE5",
  },

  turmaButtonText: {
    color: "#40454D",
    fontSize: 13,
    fontWeight: "600",
  },

  turmaButtonTextSelected: {
    color: "#FFFFFF",
  },

  homeContainer: {
    flex: 1,
    backgroundColor: "#F7F9FC",
  },

  headerBar: {
    height: 64,
    backgroundColor: "#3F6FE5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    elevation: 4,
  },

  headerBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 1.2,
  },

  headerRoleBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },

  headerRoleBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },

  headerButton: {
    padding: 6,
    marginRight: 4,
  },

  logoutButton: {
    padding: 6,
  },

  homeScroll: {
    padding: 20,
    maxWidth: 600,
    width: "100%",
    alignSelf: "center",
  },

  welcomeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  welcomeText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#202124",
  },

  welcomeSubtext: {
    fontSize: 11,
    color: "#777E87",
    marginTop: 2,
  },

  newButton: {
    backgroundColor: "#3F6FE5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 10,
  },

  newButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },

  filterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },

  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#E8ECF4",
  },

  filterChipActive: {
    backgroundColor: "#3F6FE5",
  },

  filterChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#40454D",
  },

  filterChipTextActive: {
    color: "#FFFFFF",
  },

  columnsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  column: {
    flex: 1,
    marginHorizontal: 4,
  },

  columnTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#40454D",
    marginBottom: 10,
  },

  columnEmpty: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E0E3E8",
    padding: 16,
    alignItems: "center",
  },

  columnEmptyText: {
    color: "#9AA0A6",
    fontSize: 11,
    textAlign: "center",
    marginTop: 8,
  },

  chamadoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E0E3E8",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },

  chamadoCategory: {
    fontSize: 11,
    fontWeight: "600",
    color: "#777E87",
    textTransform: "uppercase",
    flex: 1,
  },

  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },

  badgePendente: {
    backgroundColor: "#FEF3C7",
  },

  badgeResolvido: {
    backgroundColor: "#D1FAE5",
  },

  badgeNovo: {
    backgroundColor: "#DBEAFE",
  },

  badgeText: {
    fontSize: 10,
    fontWeight: "600",
  },

  badgeTextPendente: {
    color: "#92400E",
  },

  badgeTextResolvido: {
    color: "#065F46",
  },

  badgeTextNovo: {
    color: "#1E40AF",
  },

  chamadoTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#202124",
    marginBottom: 12,
  },

  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F0F2F5",
    paddingTop: 10,
  },

  cardFooterRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  analisarHint: {
    fontSize: 11,
    fontWeight: "600",
    color: "#3F6FE5",
  },

  chamadoDate: {
    fontSize: 11,
    color: "#9AA0A6",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },

  modalCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    maxWidth: 460,
    width: "100%",
    maxHeight: "88%",
    alignSelf: "center",
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#202124",
    flex: 1,
  },

  modalMetaLabel: {
    fontSize: 11,
    color: "#9AA0A6",
    fontWeight: "600",
    marginTop: 8,
  },

  modalMetaValue: {
    fontSize: 14,
    color: "#292D32",
    marginTop: 2,
  },

  statusButtonsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },

  statusOptionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#E8ECF4",
    alignItems: "center",
  },

  statusOptionButtonSelected: {
    backgroundColor: "#3F6FE5",
  },

  statusOptionText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#40454D",
  },

  statusOptionTextSelected: {
    color: "#FFFFFF",
  },

  innerHeader: {
    height: 64,
    backgroundColor: "#3F6FE5",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    elevation: 4,
  },

  innerHeaderTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },

  backButton: {
    padding: 5,
    width: 40,
  },

  headerSpacer: {
    width: 40,
  },

  profileScroll: {
    padding: 20,
    maxWidth: 600,
    width: "100%",
    alignSelf: "center",
  },

  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: "#E0E3E8",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },

  profileAvatarWrapper: {
    width: 96,
    height: 96,
    alignSelf: "center",
    marginBottom: 14,
    position: "relative",
  },

  profileAvatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#EAF0FF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#D6E2FF",
  },

  profileAvatarImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  cameraBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#3F6FE5",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },

  profileName: {
    textAlign: "center",
    fontSize: 21,
    fontWeight: "700",
    color: "#202124",
  },

  profileSubtitle: {
    textAlign: "center",
    fontSize: 12,
    color: "#777E87",
    marginTop: 4,
  },

  profileDivider: {
    height: 1,
    backgroundColor: "#F0F2F5",
    marginVertical: 22,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },

  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#EEF3FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    fontSize: 11,
    color: "#9AA0A6",
    marginBottom: 3,
  },

  infoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#292D32",
  },

  secondaryButton: {
    height: 46,
    borderWidth: 1,
    borderColor: "#3F6FE5",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },

  secondaryButtonText: {
    color: "#3F6FE5",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 8,
  },

  editActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },

  cancelButton: {
    height: 46,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: "#E0E3E8",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F7F9FC",
  },

  cancelButtonText: {
    color: "#777E87",
    fontSize: 14,
    fontWeight: "600",
  },

  newRequestScroll: {
    padding: 20,
    maxWidth: 600,
    width: "100%",
    alignSelf: "center",
  },

  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E0E3E8",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },

  formTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#202124",
  },

  formSubtitle: {
    fontSize: 12,
    color: "#777E87",
    marginTop: 4,
    marginBottom: 22,
  },

  pickerContainer: {
    height: 46,
    borderWidth: 1,
    borderColor: "#E0E3E8",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    marginBottom: 14,
    justifyContent: "center",
  },

  picker: {
    height: "100%",
    width: "100%",
  },
});