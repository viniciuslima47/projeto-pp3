const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../../ouvidoria.db');

const db = new Database(DB_PATH);

// Performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── TABELAS ───────────────────────────────────────────────────────

db.exec(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id         TEXT PRIMARY KEY,
    nome       TEXT NOT NULL,
    email      TEXT NOT NULL UNIQUE,
    telefone   TEXT,
    vinculo    TEXT NOT NULL DEFAULT 'aluno',   -- aluno | colaborador | externo
    matricula  TEXT,
    senha_hash TEXT NOT NULL,
    ativo      INTEGER NOT NULL DEFAULT 1,
    criado_em  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS manifestacoes (
    id          TEXT PRIMARY KEY,              -- OUV-2026-XXXXXX
    titulo      TEXT NOT NULL,
    descricao   TEXT NOT NULL,
    tipo        TEXT NOT NULL,                 -- Reclamação | Sugestão | Elogio | Denúncia | Solicitação
    status      TEXT NOT NULL DEFAULT 'Recebida', -- Recebida | Em andamento | Concluída | Arquivada
    campus      TEXT NOT NULL,
    anonimo     INTEGER NOT NULL DEFAULT 0,
    usuario_id  TEXT,                          -- NULL se anônimo
    resposta    TEXT,
    criado_em   TEXT NOT NULL DEFAULT (datetime('now')),
    atualizado_em TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
  );

  CREATE TABLE IF NOT EXISTS notificacoes (
    id              TEXT PRIMARY KEY,
    usuario_id      TEXT NOT NULL,
    titulo          TEXT NOT NULL,
    descricao       TEXT NOT NULL,
    lida            INTEGER NOT NULL DEFAULT 0,
    manifestacao_id TEXT,
    criado_em       TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (manifestacao_id) REFERENCES manifestacoes(id)
  );
`);

module.exports = db;
