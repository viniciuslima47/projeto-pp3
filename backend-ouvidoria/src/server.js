const express = require('express');
const cors    = require('cors');

// Inicializa o banco antes de qualquer coisa
require('./db/database');

const authRoutes          = require('./routes/auth');
const manifestacoesRoutes = require('./routes/manifestacoes');
const notificacoesRoutes  = require('./routes/notificacoes');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middlewares globais ───────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Log simples de cada requisição
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ── Rotas ─────────────────────────────────────────────────────────
app.use('/auth',           authRoutes);
app.use('/manifestacoes',  manifestacoesRoutes);
app.use('/notificacoes',   notificacoesRoutes);

// Health-check
app.get('/health', (_req, res) => res.json({ status: 'ok', versao: '1.0.0' }));

// 404
app.use((_req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

// Erros gerais
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ erro: 'Erro interno no servidor.' });
});

// ── Start ─────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🟢  Servidor rodando em http://localhost:${PORT}`);
  console.log(`📋  Endpoints disponíveis:`);
  console.log(`    POST   /auth/cadastro`);
  console.log(`    POST   /auth/login`);
  console.log(`    GET    /auth/me`);
  console.log(`    PUT    /auth/senha`);
  console.log(`    POST   /manifestacoes`);
  console.log(`    GET    /manifestacoes`);
  console.log(`    GET    /manifestacoes/:id`);
  console.log(`    PUT    /manifestacoes/:id`);
  console.log(`    DELETE /manifestacoes/:id`);
  console.log(`    GET    /manifestacoes/protocolo/:id  (pública)`);
  console.log(`    GET    /notificacoes`);
  console.log(`    PUT    /notificacoes/ler-todas`);
  console.log(`    PUT    /notificacoes/:id/lida\n`);
});
