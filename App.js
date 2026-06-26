import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import axios from "axios";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const API_BASE_URL = "http://localhost:3000";

const api = axios.create({ baseURL: API_BASE_URL });

// Injeta o token JWT em toda requisição autenticada
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("@token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── HELPERS ──────────────────────────────────────────────────────
const salvarSessao = async (token, usuario) => {
  await AsyncStorage.setItem("@token", token);
  await AsyncStorage.setItem("@usuario", JSON.stringify(usuario));
};

const limparSessao = async () => {
  await AsyncStorage.multiRemove(["@token", "@usuario"]);
};

const lerSessao = async () => {
  const token = await AsyncStorage.getItem("@token");
  const raw = await AsyncStorage.getItem("@usuario");
  const usuario = raw ? JSON.parse(raw) : null;
  return { token, usuario };
};

const formatarData = (iso) => {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("pt-BR");
};

// ─── CORES ────────────────────────────────────────────────────────
const COLORS = {
  primary: "#10B981",
  primaryDark: "#059669",
  primaryLight: "#d1fae5",
  bg: "#f8fafc",
  white: "#fff",
  border: "#e2e8f0",
  text: "#1e293b",
  textMuted: "#64748b",
  error: "#ef4444",
  errorBg: "#fee2e2",
  warning: "#f59e0b",
  warningBg: "#fef3c7",
  info: "#3b82f6",
  infoBg: "#dbeafe",
  success: "#10B981",
  successBg: "#d1fae5",
  purple: "#8b5cf6",
  purpleBg: "#ede9fe",
};

// ─── NAVIGATOR ────────────────────────────────────────────────────
const Stack = createNativeStackNavigator();

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(false);

  // Restaura sessão salva ao abrir o app

  const handleLogin = async (token, dadosUsuario) => {
    await salvarSessao(token, dadosUsuario);
    setUsuario(dadosUsuario);
  };

  const handleLogout = async (navigation) => {
    await limparSessao();
    setUsuario(null);
    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  if (carregando) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: COLORS.white,
        }}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName={usuario ? "Home" : "Login"}>
        <Stack.Screen name="Login" options={{ headerShown: false }}>
          {(props) => <LoginScreen {...props} onLogin={handleLogin} />}
        </Stack.Screen>

        <Stack.Screen
          name="Register"
          options={{ title: "Criar Conta", headerTitleAlign: "center" }}
        >
          {(props) => <RegisterScreen {...props} onLogin={handleLogin} />}
        </Stack.Screen>

        <Stack.Screen
          name="ForgotPassword"
          options={{ title: "Recuperar Senha", headerTitleAlign: "center" }}
          component={ForgotPasswordScreen}
        />

        <Stack.Screen
          name="Home"
          options={({ navigation }) => ({
            title: "Ouvidoria IFPE",
            headerTitleAlign: "center",
            headerStyle: { backgroundColor: COLORS.primary },
            headerTintColor: "#fff",
            headerRight: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate("Notificacoes")}
                style={{ marginRight: 10 }}
              >
                <Ionicons name="notifications-outline" size={24} color="#fff" />
              </TouchableOpacity>
            ),
          })}
        >
          {(props) => <HomeScreen {...props} usuario={usuario} />}
        </Stack.Screen>

        <Stack.Screen
          name="NovaManifestacao"
          options={{
            title: "Nova Manifestação",
            headerTitleAlign: "center",
            headerStyle: { backgroundColor: COLORS.primary },
            headerTintColor: "#fff",
          }}
        >
          {(props) => <NovaManifestacaoScreen {...props} usuario={usuario} />}
        </Stack.Screen>

        <Stack.Screen
          name="DetalheManifestacao"
          options={{
            title: "Detalhes",
            headerTitleAlign: "center",
            headerStyle: { backgroundColor: COLORS.primary },
            headerTintColor: "#fff",
          }}
          component={DetalheManifestacaoScreen}
        />

        <Stack.Screen
          name="Notificacoes"
          options={{
            title: "Notificações",
            headerTitleAlign: "center",
            headerStyle: { backgroundColor: COLORS.primary },
            headerTintColor: "#fff",
          }}
          component={NotificacoesScreen}
        />

        <Stack.Screen
          name="Confirmacao"
          options={{
            title: "Manifestação Enviada",
            headerTitleAlign: "center",
            headerStyle: { backgroundColor: COLORS.primary },
            headerTintColor: "#fff",
            headerLeft: () => null,
          }}
          component={ConfirmacaoScreen}
        />

        <Stack.Screen
          name="Perfil"
          options={{
            title: "Meu Perfil",
            headerTitleAlign: "center",
            headerStyle: { backgroundColor: COLORS.primary },
            headerTintColor: "#fff",
          }}
        >
          {(props) => (
            <PerfilScreen
              {...props}
              usuario={usuario}
              onLogout={handleLogout}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// ─── LOGIN ────────────────────────────────────────────────────────
function LoginScreen({ navigation, onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setErro("");
    if (!email || !password) {
      setErro("Preencha todos os campos.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", {
        email,
        senha: password,
      });
      await onLogin(data.token, data.usuario);
      navigation.reset({ index: 0, routes: [{ name: "Home" }] });
    } catch (err) {
      setErro(
        err.response?.data?.erro ||
          "Erro ao fazer login. Verifique sua conexão.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.white }}>
      <ScrollView contentContainerStyle={styles.loginScroll}>
        <StatusBar style="dark" />

        <View style={styles.loginTop}>
          <View style={styles.iconContainer}>
            <Ionicons name="chatbox-outline" size={32} color="#fff" />
          </View>
          <Text style={styles.loginTitle}>Ouvidoria IFPE</Text>
          <Text style={styles.loginSubtitle}>Sua voz importa para nós</Text>
        </View>

        <View style={styles.loginForm}>
          {erro ? (
            <View style={styles.alertBox}>
              <Text style={styles.alertText}>{erro}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={styles.input}
            value={email}
            placeholder="seu@email.com"
            placeholderTextColor={COLORS.textMuted}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Senha</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              value={password}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textMuted}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
            />
            <TouchableOpacity
              onPress={() => setShowPass(!showPass)}
              style={styles.eyeBtn}
            >
              <Ionicons
                name={showPass ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate("ForgotPassword")}
            style={{ marginTop: 8, marginBottom: 24 }}
          >
            <Text style={styles.linkText}>Esqueci minha senha</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnPrimary}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnPrimaryText}>Entrar</Text>
            )}
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>ou</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.btnOutline}
            onPress={() => navigation.navigate("Register")}
          >
            <Text style={styles.btnOutlineText}>Criar conta</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── RECUPERAR SENHA ──────────────────────────────────────────────
function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);

  // O backend não tem rota de reset de senha por e-mail ainda,
  // então mantemos o comportamento visual de confirmação.
  const handleEnviar = () => {
    if (!email) return;
    setEnviado(true);
  };

  if (enviado) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
        <View style={styles.centeredBox}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: COLORS.primary, marginBottom: 20 },
            ]}
          >
            <Ionicons name="mail-outline" size={32} color="#fff" />
          </View>
          <Text style={styles.h2}>E-mail enviado!</Text>
          <Text
            style={[
              styles.bodyText,
              { textAlign: "center", marginVertical: 12 },
            ]}
          >
            Verifique sua caixa de entrada em{"\n"}
            <Text style={{ fontWeight: "bold" }}>{email}</Text>
          </Text>
          <TouchableOpacity
            style={[styles.btnPrimary, { marginTop: 24 }]}
            onPress={() => navigation.navigate("Login")}
          >
            <Text style={styles.btnPrimaryText}>Voltar ao login</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.formPage}>
        <Ionicons
          name="lock-closed-outline"
          size={48}
          color={COLORS.primary}
          style={{ marginBottom: 16 }}
        />
        <Text style={styles.h2}>Recuperar senha</Text>
        <Text
          style={[styles.bodyText, { textAlign: "center", marginBottom: 24 }]}
        >
          Informe seu e-mail cadastrado e enviaremos um link para redefinir sua
          senha.
        </Text>
        <Text style={styles.label}>E-mail</Text>
        <TextInput
          style={styles.input}
          value={email}
          placeholder="seu@email.com"
          placeholderTextColor={COLORS.textMuted}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TouchableOpacity
          style={[styles.btnPrimary, { marginTop: 8 }]}
          onPress={handleEnviar}
        >
          <Text style={styles.btnPrimaryText}>Enviar link</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── CADASTRO ─────────────────────────────────────────────────────
function RegisterScreen({ navigation, onLogin }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [vinculo, setVinculo] = useState("aluno");
  const [matricula, setMatricula] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCadastrar = async () => {
    setErro("");
    if (!nome || !email || !password || !confirmPass) {
      setErro("Preencha todos os campos obrigatórios.");
      return;
    }
    if (password !== confirmPass) {
      setErro("As senhas não coincidem.");
      return;
    }
    if (password.length < 6) {
      setErro("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/auth/cadastro", {
        nome,
        email,
        telefone: telefone || undefined,
        vinculo,
        matricula: matricula || undefined,
        senha: password,
      });
      await onLogin(data.token, data.usuario);
      navigation.reset({ index: 0, routes: [{ name: "Home" }] });
    } catch (err) {
      setErro(
        err.response?.data?.erro || "Erro ao criar conta. Tente novamente.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.formPage}>
        {erro ? (
          <View style={styles.alertBox}>
            <Text style={styles.alertText}>{erro}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Nome Completo *</Text>
        <TextInput
          style={styles.input}
          value={nome}
          placeholder="João da Silva"
          placeholderTextColor={COLORS.textMuted}
          onChangeText={setNome}
        />

        <Text style={styles.label}>E-mail *</Text>
        <TextInput
          style={styles.input}
          value={email}
          placeholder="seu@email.com"
          placeholderTextColor={COLORS.textMuted}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.label}>Telefone</Text>
        <TextInput
          style={styles.input}
          value={telefone}
          placeholder="(81) 99999-9999"
          placeholderTextColor={COLORS.textMuted}
          onChangeText={setTelefone}
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Vínculo *</Text>
        <View style={styles.switchContainer}>
          {["aluno", "colaborador", "externo"].map((v) => (
            <TouchableOpacity
              key={v}
              style={[styles.option, vinculo === v && styles.optionActive]}
              onPress={() => setVinculo(v)}
            >
              <Text
                style={[
                  styles.optionText,
                  vinculo === v && styles.optionTextActive,
                ]}
              >
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Matrícula / SIAPE</Text>
        <TextInput
          style={styles.input}
          value={matricula}
          placeholder="Número de matrícula"
          placeholderTextColor={COLORS.textMuted}
          onChangeText={setMatricula}
        />

        <Text style={styles.label}>Senha *</Text>
        <TextInput
          style={styles.input}
          value={password}
          placeholder="Mínimo 6 caracteres"
          placeholderTextColor={COLORS.textMuted}
          onChangeText={setPassword}
          secureTextEntry
        />

        <Text style={styles.label}>Confirmar Senha *</Text>
        <TextInput
          style={styles.input}
          value={confirmPass}
          placeholder="Digite a senha novamente"
          placeholderTextColor={COLORS.textMuted}
          onChangeText={setConfirmPass}
          secureTextEntry
        />

        <TouchableOpacity
          style={[styles.btnPrimary, { marginTop: 8 }]}
          onPress={handleCadastrar}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnPrimaryText}>Criar conta</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={{ marginTop: 16, alignItems: "center" }}
          onPress={() => navigation.navigate("Login")}
        >
          <Text style={styles.linkText}>Já tenho uma conta</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── HOME ─────────────────────────────────────────────────────────
function HomeScreen({ navigation, usuario }) {
  const [manifestacoes, setManifestacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  const nome = usuario?.nome?.split(" ")[0] || "Usuário";
  const vinculo = usuario?.vinculo
    ? usuario.vinculo.charAt(0).toUpperCase() + usuario.vinculo.slice(1)
    : "Usuário";

  const carregarManifestacoes = useCallback(async () => {
    setLoading(true);
    setErro("");
    try {
      const { data } = await api.get("/manifestacoes");
      setManifestacoes(data.manifestacoes || []);
    } catch (err) {
      setErro("Não foi possível carregar as manifestações.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Recarrega ao focar a tela (ex: ao voltar de NovaManifestacao)
  useEffect(() => {
    const unsub = navigation.addListener("focus", carregarManifestacoes);
    return unsub;
  }, [navigation, carregarManifestacoes]);

  const statusColor = {
    "Em andamento": { bg: COLORS.purpleBg, text: COLORS.purple },
    Recebida: { bg: COLORS.infoBg, text: COLORS.info },
    Concluída: { bg: COLORS.successBg, text: COLORS.primaryDark },
    Arquivada: { bg: "#f1f5f9", text: COLORS.textMuted },
  };

  const tipoColor = {
    Reclamação: COLORS.error,
    Sugestão: COLORS.info,
    Elogio: COLORS.primaryDark,
    Denúncia: COLORS.warning,
    Solicitação: COLORS.purple,
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {/* Header banner */}
      <View style={styles.homeBanner}>
        <View>
          <Text style={styles.homeBannerTitle}>Olá, {nome}! 👋</Text>
          <Text style={styles.homeBannerSub}>{vinculo}</Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate("Perfil")}
          style={styles.avatarBtn}
        >
          <Ionicons name="person-outline" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{manifestacoes.length}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNum, { color: COLORS.purple }]}>
            {manifestacoes.filter((m) => m.status === "Em andamento").length}
          </Text>
          <Text style={styles.statLabel}>Em andamento</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNum, { color: COLORS.primaryDark }]}>
            {manifestacoes.filter((m) => m.status === "Concluída").length}
          </Text>
          <Text style={styles.statLabel}>Concluídas</Text>
        </View>
      </View>

      {/* Lista */}
      <View style={{ flex: 1, paddingHorizontal: 16 }}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Minhas Manifestações</Text>
          <TouchableOpacity
            style={styles.btnSmall}
            onPress={() => navigation.navigate("NovaManifestacao")}
          >
            <Ionicons name="add" size={16} color="#fff" />
            <Text style={styles.btnSmallText}>Nova</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
          >
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : erro ? (
          <View style={styles.emptyState}>
            <Ionicons
              name="cloud-offline-outline"
              size={48}
              color={COLORS.border}
            />
            <Text style={styles.emptyText}>{erro}</Text>
            <TouchableOpacity
              style={[styles.btnPrimary, { marginTop: 16 }]}
              onPress={carregarManifestacoes}
            >
              <Text style={styles.btnPrimaryText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            {manifestacoes.length === 0 && (
              <View style={styles.emptyState}>
                <Ionicons
                  name="chatbox-outline"
                  size={48}
                  color={COLORS.border}
                />
                <Text style={styles.emptyText}>
                  Nenhuma manifestação ainda.
                </Text>
                <TouchableOpacity
                  style={[styles.btnPrimary, { marginTop: 16 }]}
                  onPress={() => navigation.navigate("NovaManifestacao")}
                >
                  <Text style={styles.btnPrimaryText}>
                    Criar primeira manifestação
                  </Text>
                </TouchableOpacity>
              </View>
            )}
            {manifestacoes.map((m) => {
              const sc = statusColor[m.status] || {
                bg: "#f1f5f9",
                text: COLORS.textMuted,
              };
              return (
                <TouchableOpacity
                  key={m.id}
                  style={styles.card}
                  onPress={() =>
                    navigation.navigate("DetalheManifestacao", {
                      manifestacao: m,
                    })
                  }
                >
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {m.titulo}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: sc.bg }]}>
                      <Text style={[styles.badgeText, { color: sc.text }]}>
                        {m.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.cardDesc} numberOfLines={2}>
                    {m.descricao}
                  </Text>
                  <View style={styles.cardBottom}>
                    <Text
                      style={[
                        styles.tipoTag,
                        { color: tipoColor[m.tipo] || COLORS.textMuted },
                      ]}
                    >
                      {m.tipo}
                    </Text>
                    <Text style={styles.cardCode}>{m.id}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            <View style={{ height: 24 }} />
          </ScrollView>
        )}
      </View>
    </View>
  );
}

// ─── DETALHE DA MANIFESTAÇÃO ──────────────────────────────────────
function DetalheManifestacaoScreen({ route }) {
  const { manifestacao: m } = route.params;

  const statusConfig = {
    Recebida: { color: COLORS.info, icon: "time-outline" },
    "Em andamento": { color: COLORS.purple, icon: "reload-outline" },
    Concluída: { color: COLORS.primaryDark, icon: "checkmark-circle-outline" },
    Arquivada: { color: COLORS.textMuted, icon: "archive-outline" },
  };
  const sc = statusConfig[m.status] || statusConfig["Recebida"];

  const dataFormatada = formatarData(m.criado_em) || m.data || "";

  const timeline = [
    { label: "Recebida", done: true, date: dataFormatada },
    { label: "Em análise", done: m.status !== "Recebida", date: null },
    {
      label: "Em andamento",
      done: m.status === "Em andamento" || m.status === "Concluída",
      date: null,
    },
    { label: "Concluída", done: m.status === "Concluída", date: null },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <Text style={styles.detailCode}>{m.id}</Text>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Ionicons name={sc.icon} size={16} color={sc.color} />
              <Text style={[styles.detailStatus, { color: sc.color }]}>
                {m.status}
              </Text>
            </View>
          </View>
          <Text style={styles.detailTitle}>{m.titulo}</Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
            <View style={styles.chip}>
              <Text style={styles.chipText}>{m.tipo}</Text>
            </View>
            <View style={styles.chip}>
              <Text style={styles.chipText}>{m.campus}</Text>
            </View>
            {(m.anonimo === 1 || m.anonimo === true) && (
              <View
                style={[styles.chip, { backgroundColor: COLORS.warningBg }]}
              >
                <Text style={[styles.chipText, { color: COLORS.warning }]}>
                  Anônimo
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.detailCard}>
          <Text style={styles.detailSectionTitle}>Descrição</Text>
          <Text style={styles.bodyText}>{m.descricao}</Text>
        </View>

        <View style={styles.detailCard}>
          <Text style={styles.detailSectionTitle}>Acompanhamento</Text>
          {timeline.map((step, i) => (
            <View
              key={i}
              style={{
                flexDirection: "row",
                alignItems: "flex-start",
                marginBottom: 12,
              }}
            >
              <View style={{ alignItems: "center", marginRight: 12 }}>
                <View
                  style={[
                    styles.timelineDot,
                    step.done && styles.timelineDotDone,
                  ]}
                >
                  {step.done && (
                    <Ionicons name="checkmark" size={10} color="#fff" />
                  )}
                </View>
                {i < timeline.length - 1 && (
                  <View
                    style={[
                      styles.timelineLine,
                      step.done && styles.timelineLineDone,
                    ]}
                  />
                )}
              </View>
              <View>
                <Text
                  style={[
                    styles.timelineLabel,
                    step.done && {
                      color: COLORS.primaryDark,
                      fontWeight: "600",
                    },
                  ]}
                >
                  {step.label}
                </Text>
                {step.date ? (
                  <Text style={styles.timelineDate}>{step.date}</Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>

        {m.resposta ? (
          <View
            style={[
              styles.detailCard,
              { borderLeftWidth: 4, borderLeftColor: COLORS.primary },
            ]}
          >
            <Text style={styles.detailSectionTitle}>Resposta da Ouvidoria</Text>
            <Text style={styles.bodyText}>{m.resposta}</Text>
          </View>
        ) : (
          <View style={[styles.detailCard, { backgroundColor: COLORS.infoBg }]}>
            <Text style={[styles.bodyText, { color: COLORS.info }]}>
              <Ionicons name="information-circle-outline" size={14} /> Sua
              manifestação está sendo analisada. Você receberá uma resposta em
              breve.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── NOVA MANIFESTAÇÃO ────────────────────────────────────────────
function NovaManifestacaoScreen({ navigation }) {
  const [titulo, setTitulo] = useState("");
  const [tipo, setTipo] = useState("Reclamação");
  const [campus, setCampus] = useState("Recife");
  const [descricao, setDescricao] = useState("");
  const [anonimo, setAnonimo] = useState(false);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const TIPOS = ["Reclamação", "Sugestão", "Elogio", "Denúncia", "Solicitação"];
  const CAMPI = [
    "Recife",
    "Jaboatão",
    "Caruaru",
    "Garanhuns",
    "Pesqueira",
    "Belo Jardim",
  ];

  const handleEnviar = async () => {
    setErro("");
    if (!titulo.trim()) {
      setErro("Informe o título da manifestação.");
      return;
    }
    if (!descricao.trim() || descricao.length < 20) {
      setErro("A descrição deve ter pelo menos 20 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/manifestacoes", {
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        tipo,
        campus,
        anonimo,
      });
      // Navega para confirmação com o protocolo real vindo do backend
      navigation.navigate("Confirmacao", { id: data.manifestacao.id });
    } catch (err) {
      console.log("Erro completo:", err);
      console.log("Status:", err.response?.status);
      console.log("Dados:", err.response?.data);
      console.log("Mensagem:", err.message);

      setErro(
        err.response?.data?.erro ||
          err.message ||
          "Erro ao enviar manifestação.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView contentContainerStyle={styles.formPage}>
        {erro ? (
          <View style={styles.alertBox}>
            <Text style={styles.alertText}>{erro}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Tipo de Manifestação *</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 16 }}
        >
          {TIPOS.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.tipoChip, tipo === t && styles.tipoChipActive]}
              onPress={() => setTipo(t)}
            >
              <Text
                style={[
                  styles.tipoChipText,
                  tipo === t && styles.tipoChipTextActive,
                ]}
              >
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>Título *</Text>
        <TextInput
          style={styles.input}
          value={titulo}
          placeholder="Resumo breve da sua manifestação"
          placeholderTextColor={COLORS.textMuted}
          onChangeText={setTitulo}
          maxLength={80}
        />
        <Text style={styles.charCount}>{titulo.length}/80</Text>

        <Text style={styles.label}>Campus *</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 16 }}
        >
          {CAMPI.map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.tipoChip, campus === c && styles.tipoChipActive]}
              onPress={() => setCampus(c)}
            >
              <Text
                style={[
                  styles.tipoChipText,
                  campus === c && styles.tipoChipTextActive,
                ]}
              >
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>Descrição *</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          value={descricao}
          placeholder="Descreva sua manifestação detalhadamente (mínimo 20 caracteres)..."
          placeholderTextColor={COLORS.textMuted}
          onChangeText={setDescricao}
          multiline
          numberOfLines={6}
          maxLength={1000}
          textAlignVertical="top"
        />
        <Text style={styles.charCount}>{descricao.length}/1000</Text>

        <TouchableOpacity
          style={styles.checkRow}
          onPress={() => setAnonimo(!anonimo)}
        >
          <View style={[styles.checkbox, anonimo && styles.checkboxActive]}>
            {anonimo && <Ionicons name="checkmark" size={14} color="#fff" />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.checkLabel}>Enviar de forma anônima</Text>
            <Text style={styles.checkHint}>
              Sua identidade não será revelada à área responsável
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btnPrimary, { marginTop: 8 }]}
          onPress={handleEnviar}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons
                name="send-outline"
                size={18}
                color="#fff"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.btnPrimaryText}>Enviar Manifestação</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── CONFIRMAÇÃO ──────────────────────────────────────────────────
function ConfirmacaoScreen({ route, navigation }) {
  const { id } = route.params;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <View style={styles.centeredBox}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: COLORS.primary, marginBottom: 20 },
          ]}
        >
          <Ionicons name="checkmark-circle-outline" size={40} color="#fff" />
        </View>
        <Text style={styles.h2}>Enviada com sucesso!</Text>
        <Text
          style={[styles.bodyText, { textAlign: "center", marginVertical: 12 }]}
        >
          Sua manifestação foi registrada e será analisada em breve.
        </Text>
        <View style={[styles.chip, { marginBottom: 24 }]}>
          <Text style={styles.chipText}>Protocolo: {id}</Text>
        </View>
        <Text
          style={[
            styles.bodyText,
            { textAlign: "center", marginBottom: 24, fontSize: 12 },
          ]}
        >
          Guarde esse número para acompanhar o andamento da sua manifestação.
        </Text>
        <TouchableOpacity
          style={styles.btnPrimary}
          onPress={() => navigation.navigate("Home")}
        >
          <Text style={styles.btnPrimaryText}>Ver minhas manifestações</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ─── NOTIFICAÇÕES ─────────────────────────────────────────────────
function NotificacoesScreen() {
  const [notificacoes, setNotificacoes] = useState([]);
  const [naoLidas, setNaoLidas] = useState(0);
  const [loading, setLoading] = useState(true);

  const tipoIcone = (titulo) => {
    if (titulo?.includes("concluída") || titulo?.includes("Concluída"))
      return { icone: "checkmark-circle-outline", cor: COLORS.primaryDark };
    if (titulo?.includes("andamento"))
      return { icone: "reload-outline", cor: COLORS.purple };
    return { icone: "mail-outline", cor: COLORS.info };
  };

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/notificacoes");
        setNotificacoes(data.notificacoes || []);
        setNaoLidas(data.nao_lidas || 0);
      } catch (e) {
        // silencia erro — tela mostra vazia
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const marcarTodasLidas = async () => {
    try {
      await api.put("/notificacoes/ler-todas");
      setNotificacoes((prev) => prev.map((n) => ({ ...n, lida: 1 })));
      setNaoLidas(0);
    } catch (e) {}
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {naoLidas > 0 && (
        <TouchableOpacity
          style={{ padding: 12, alignItems: "flex-end", paddingHorizontal: 16 }}
          onPress={marcarTodasLidas}
        >
          <Text
            style={{ color: COLORS.primary, fontWeight: "600", fontSize: 13 }}
          >
            Marcar todas como lidas ({naoLidas})
          </Text>
        </TouchableOpacity>
      )}

      {loading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {notificacoes.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons
                name="notifications-off-outline"
                size={48}
                color={COLORS.border}
              />
              <Text style={styles.emptyText}>Nenhuma notificação ainda.</Text>
            </View>
          )}
          {notificacoes.map((n) => {
            const { icone, cor } = tipoIcone(n.titulo);
            const tempo = formatarData(n.criado_em);
            return (
              <View
                key={n.id}
                style={[
                  styles.card,
                  { flexDirection: "row", alignItems: "flex-start", gap: 12 },
                  !n.lida && {
                    borderLeftWidth: 3,
                    borderLeftColor: COLORS.primary,
                  },
                ]}
              >
                <View
                  style={[styles.notifIcon, { backgroundColor: cor + "22" }]}
                >
                  <Ionicons name={icone} size={22} color={cor} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { fontSize: 14 }]}>
                    {n.titulo}
                  </Text>
                  <Text style={styles.cardDesc}>{n.descricao}</Text>
                  <Text style={[styles.cardCode, { marginTop: 4 }]}>
                    {tempo}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

// ─── PERFIL ───────────────────────────────────────────────────────
function PerfilScreen({ navigation, usuario, onLogout }) {
  const nome = usuario?.nome || "Usuário";
  const email = usuario?.email || "";
  const vinculo = usuario?.vinculo
    ? usuario.vinculo.charAt(0).toUpperCase() + usuario.vinculo.slice(1)
    : "";

  const opcoes = [
    { icone: "notifications-outline", label: "Preferências de notificação" },
    { icone: "shield-checkmark-outline", label: "Privacidade e segurança" },
    { icone: "help-circle-outline", label: "Ajuda e suporte" },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView>
        <View style={styles.perfilHeader}>
          <View style={styles.perfilAvatar}>
            <Text style={styles.perfilAvatarText}>
              {nome.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.perfilNome}>{nome}</Text>
          <Text style={styles.perfilEmail}>{email}</Text>
          {vinculo ? (
            <View style={styles.chip}>
              <Text style={styles.chipText}>{vinculo}</Text>
            </View>
          ) : null}
        </View>

        <View style={{ padding: 16 }}>
          {opcoes.map((o, i) => (
            <TouchableOpacity key={i} style={styles.perfilOpcao}>
              <Ionicons name={o.icone} size={20} color={COLORS.textMuted} />
              <Text style={styles.perfilOpcaoText}>{o.label}</Text>
              <Ionicons
                name="chevron-forward-outline"
                size={18}
                color={COLORS.border}
              />
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={[
              styles.btnOutline,
              { marginTop: 24, borderColor: COLORS.error },
            ]}
            onPress={() => onLogout(navigation)}
          >
            <Ionicons
              name="log-out-outline"
              size={18}
              color={COLORS.error}
              style={{ marginRight: 8 }}
            />
            <Text style={[styles.btnOutlineText, { color: COLORS.error }]}>
              Sair da conta
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────
const styles = StyleSheet.create({
  // Login
  loginScroll: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    backgroundColor: COLORS.white,
  },
  loginTop: { alignItems: "center", marginBottom: 32 },
  loginTitle: {
    fontSize: 26,
    fontWeight: "bold",
    color: COLORS.text,
    marginTop: 12,
  },
  loginSubtitle: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },
  loginForm: { width: "90%", maxWidth: 400 },

  iconContainer: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },

  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.text,
    marginBottom: 6,
    marginTop: 4,
  },
  input: {
    backgroundColor: COLORS.white,
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 16,
  },
  textarea: { height: 120, paddingTop: 12 },
  inputRow: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  eyeBtn: { position: "absolute", right: 14, padding: 4 },

  btnPrimary: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  btnPrimaryText: { color: "#fff", fontWeight: "bold", fontSize: 15 },
  btnOutline: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 10,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  btnOutlineText: { color: COLORS.primary, fontWeight: "bold", fontSize: 15 },
  linkText: { color: COLORS.primary, fontWeight: "600", fontSize: 13 },

  divider: { flexDirection: "row", alignItems: "center", marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { marginHorizontal: 12, color: COLORS.textMuted, fontSize: 13 },

  alertBox: {
    backgroundColor: COLORS.errorBg,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  alertText: { color: COLORS.error, fontSize: 13 },

  formPage: { padding: 20, paddingTop: 24 },

  // Home
  homeBanner: {
    backgroundColor: COLORS.white,
    padding: 20,
    paddingTop: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  homeBannerTitle: { fontSize: 20, fontWeight: "bold", color: COLORS.text },
  homeBannerSub: { color: COLORS.textMuted, fontSize: 13, marginTop: 2 },
  avatarBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  statsRow: { flexDirection: "row", padding: 12, gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statNum: { fontSize: 22, fontWeight: "bold", color: COLORS.text },
  statLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: COLORS.text },
  btnSmall: {
    flexDirection: "row",
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: "center",
    gap: 4,
  },
  btnSmallText: { color: "#fff", fontWeight: "bold", fontSize: 13 },

  emptyState: { alignItems: "center", paddingVertical: 48 },
  emptyText: { color: COLORS.textMuted, marginTop: 12, fontSize: 14 },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
    flex: 1,
    marginRight: 8,
  },
  cardDesc: { color: COLORS.textMuted, fontSize: 13, marginBottom: 10 },
  cardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardCode: { fontSize: 11, color: COLORS.textMuted },
  tipoTag: { fontSize: 12, fontWeight: "600" },

  badge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: "600" },

  // Detail
  detailCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  detailCode: { fontSize: 12, color: COLORS.textMuted },
  detailStatus: { fontSize: 13, fontWeight: "700" },
  detailTitle: { fontSize: 18, fontWeight: "bold", color: COLORS.text },
  detailSectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 10,
  },
  chip: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: { fontSize: 12, color: COLORS.primaryDark, fontWeight: "600" },

  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineDotDone: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  timelineLine: {
    width: 2,
    height: 24,
    backgroundColor: COLORS.border,
    marginTop: 2,
  },
  timelineLineDone: { backgroundColor: COLORS.primary },
  timelineLabel: { fontSize: 14, color: COLORS.textMuted },
  timelineDate: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },

  bodyText: { fontSize: 14, color: COLORS.textMuted, lineHeight: 22 },

  tipoChip: {
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
    backgroundColor: COLORS.white,
  },
  tipoChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  tipoChipText: { fontSize: 13, color: COLORS.textMuted, fontWeight: "500" },
  tipoChipTextActive: { color: COLORS.primaryDark, fontWeight: "700" },
  charCount: {
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: "right",
    marginTop: -12,
    marginBottom: 16,
  },

  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 20,
    padding: 14,
    backgroundColor: COLORS.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkLabel: { fontSize: 14, fontWeight: "600", color: COLORS.text },
  checkHint: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },

  notifIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },

  perfilHeader: {
    alignItems: "center",
    paddingVertical: 32,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  perfilAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  perfilAvatarText: { fontSize: 30, fontWeight: "bold", color: "#fff" },
  perfilNome: { fontSize: 20, fontWeight: "bold", color: COLORS.text },
  perfilEmail: { fontSize: 13, color: COLORS.textMuted, marginVertical: 4 },
  perfilOpcao: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  perfilOpcaoText: { flex: 1, fontSize: 14, color: COLORS.text },

  centeredBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  h2: { fontSize: 22, fontWeight: "bold", color: COLORS.text },

  switchContainer: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
  },
  option: { flex: 1, padding: 8, borderRadius: 8, alignItems: "center" },
  optionActive: {
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  optionText: { color: COLORS.textMuted, fontWeight: "500", fontSize: 13 },
  optionTextActive: { color: COLORS.primaryDark, fontWeight: "700" },
});
