# Backend — Ouvidoria IFPE

API REST em **Node.js + Express + SQLite + JWT**.

---

## Como rodar

```bash
cd backend-ouvidoria
npm install
cp .env.example .env      # ajuste JWT_SECRET em produção
npm start                 # produção
npm run dev               # desenvolvimento (com nodemon)
```

O servidor sobe em `http://localhost:3000`.  
O banco de dados (`ouvidoria.db`) é criado automaticamente na raiz do projeto.

---

## Estrutura

```
backend-ouvidoria/
├── src/
│   ├── server.js                        # Entry point
│   ├── db/
│   │   └── database.js                  # SQLite + criação de tabelas
│   ├── middleware/
│   │   └── auth.js                      # Verificação JWT
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── manifestacoesController.js
│   │   └── notificacoesController.js
│   └── routes/
│       ├── auth.js
│       ├── manifestacoes.js
│       └── notificacoes.js
├── .env.example
├── package.json
└── ouvidoria.db                         # gerado automaticamente
```

---

## Endpoints

### Auth

| Método | Rota           | Auth? | Descrição             |
|--------|----------------|-------|-----------------------|
| POST   | /auth/cadastro | ❌    | Registrar usuário     |
| POST   | /auth/login    | ❌    | Login                 |
| GET    | /auth/me       | ✅    | Dados do usuário      |
| PUT    | /auth/senha    | ✅    | Alterar senha         |

### Manifestações

| Método | Rota                         | Auth? | Descrição                         |
|--------|------------------------------|-------|-----------------------------------|
| POST   | /manifestacoes               | ✅    | Criar manifestação                |
| GET    | /manifestacoes               | ✅    | Listar (do usuário logado)        |
| GET    | /manifestacoes/:id           | ✅    | Detalhe                           |
| PUT    | /manifestacoes/:id           | ✅    | Editar (só status "Recebida")     |
| DELETE | /manifestacoes/:id           | ✅    | Excluir (só status "Recebida")    |
| GET    | /manifestacoes/protocolo/:id | ❌    | Consulta pública por protocolo    |

### Notificações

| Método | Rota                      | Auth? | Descrição                    |
|--------|---------------------------|-------|------------------------------|
| GET    | /notificacoes             | ✅    | Listar notificações          |
| PUT    | /notificacoes/ler-todas   | ✅    | Marcar todas como lidas      |
| PUT    | /notificacoes/:id/lida    | ✅    | Marcar uma como lida         |

---

## Integração com o App React Native (Axios)

### 1. Instalar Axios

```bash
npm install axios
```

### 2. Criar arquivo `src/api.js`

```js
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const api = axios.create({
  baseURL: 'http://localhost:3000',   // troque pelo IP da máquina em dispositivo físico
  timeout: 10000,
});

// Injeta o token automaticamente em todas as requisições
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
```

> Em dispositivo físico ou emulador Android, troque `localhost` pelo IP local da sua máquina, ex: `http://192.168.0.10:3000`.

### 3. Exemplos de uso nas telas

#### Login

```js
import api from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';

async function handleLogin() {
  try {
    const { data } = await api.post('/auth/login', { email, senha: password });
    await AsyncStorage.setItem('token', data.token);
    await AsyncStorage.setItem('usuario', JSON.stringify(data.usuario));
    navigation.navigate('Home');
  } catch (err) {
    const msg = err.response?.data?.erro || 'Erro ao conectar.';
    setErro(msg);
  }
}
```

#### Cadastro

```js
const { data } = await api.post('/auth/cadastro', {
  nome, email, telefone, vinculo, matricula, senha,
});
await AsyncStorage.setItem('token', data.token);
```

#### Listar manifestações

```js
const { data } = await api.get('/manifestacoes');
setManifestacoes(data.manifestacoes);
```

#### Criar manifestação

```js
const { data } = await api.post('/manifestacoes', {
  titulo, descricao, tipo, campus, anonimo,
});
// data.manifestacao.id contém o protocolo OUV-2026-XXXXXX
```

#### Buscar por protocolo (sem login)

```js
const { data } = await api.get(`/manifestacoes/protocolo/${protocolo}`);
```

#### Notificações

```js
const { data } = await api.get('/notificacoes');
// data.notificacoes  → array
// data.nao_lidas     → número para exibir no badge
```

---

## Filtros e paginação (GET /manifestacoes)

```
GET /manifestacoes?status=Em andamento&tipo=Reclamação&page=1&limit=20
```

---

## Tipos válidos de manifestação

`Reclamação` · `Sugestão` · `Elogio` · `Denúncia` · `Solicitação`

## Campi válidos

`Recife` · `Olinda` · `Caruaru` · `Garanhuns` · `Pesqueira`  
`Belo Jardim` · `Afogados` · `Igarassu` · `Palmares` · `Ipojuca`

## Status possíveis

`Recebida` → `Em andamento` → `Concluída` · `Arquivada`
