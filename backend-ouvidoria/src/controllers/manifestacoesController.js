const { v4: uuidv4 } = require("uuid");
const db = require("../db/database");

const TIPOS = ["Reclamação", "Sugestão", "Elogio", "Denúncia", "Solicitação"];
const STATUS = ["Recebida", "Em andamento", "Concluída", "Arquivada"];
const CAMPI = [
  "Recife",
  "Jaboatão",
  "Caruaru",
  "Garanhuns",
  "Pesqueira",
  "Belo Jardim",
];

// ── Gera protocolo único ──────────────────────────────────────────
function gerarProtocolo() {
  const ano = new Date().getFullYear();
  const num = String(Math.floor(Math.random() * 900000) + 100000);
  return `OUV-${ano}-${num}`;
}

// ── POST /manifestacoes ───────────────────────────────────────────
function criar(req, res) {
  const { titulo, descricao, tipo, campus, anonimo } = req.body;

  if (!titulo || !descricao || !tipo || !campus) {
    return res
      .status(400)
      .json({ erro: "Título, descrição, tipo e campus são obrigatórios." });
  }
  if (!TIPOS.includes(tipo)) {
    return res
      .status(400)
      .json({ erro: `Tipo inválido. Use: ${TIPOS.join(", ")}` });
  }
  if (!CAMPI.includes(campus)) {
    return res.status(400).json({ erro: `Campus inválido.` });
  }
  if (descricao.trim().length < 20) {
    return res
      .status(400)
      .json({ erro: "A descrição deve ter pelo menos 20 caracteres." });
  }

  const isAnonimo = !!anonimo;
  const id = gerarProtocolo();
  const usuario_id = req.usuario?.id || null;

  db.prepare(
    `
    INSERT INTO manifestacoes (id, titulo, descricao, tipo, campus, anonimo, usuario_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    id,
    titulo.trim(),
    descricao.trim(),
    tipo,
    campus,
    isAnonimo ? 1 : 0,
    usuario_id,
  );

  // Notificação de recebimento
  if (!isAnonimo) {
    criarNotificacao(
      req.usuario.id,
      "Manifestação recebida",
      `Sua ${tipo.toLowerCase()} "${titulo}" foi recebida com protocolo ${id}.`,
      id,
    );
  }

  const manifestacao = db
    .prepare("SELECT * FROM manifestacoes WHERE id = ?")
    .get(id);
  return res
    .status(201)
    .json({ mensagem: "Manifestação registrada com sucesso.", manifestacao });
}

// ── GET /manifestacoes ────────────────────────────────────────────
function listar(req, res) {
  const { status, tipo, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let query = "SELECT * FROM manifestacoes WHERE usuario_id = ?";
  const params = [req.usuario.id];

  if (status) {
    query += " AND status = ?";
    params.push(status);
  }
  if (tipo) {
    query += " AND tipo = ?";
    params.push(tipo);
  }

  query += " ORDER BY criado_em DESC LIMIT ? OFFSET ?";
  params.push(parseInt(limit), offset);

  const manifestacoes = db.prepare(query).all(...params);
  const total = db
    .prepare(
      "SELECT COUNT(*) as c FROM manifestacoes WHERE usuario_id = ?" +
        (status ? " AND status = ?" : "") +
        (tipo ? " AND tipo = ?" : ""),
    )
    .get(
      ...[req.usuario.id, ...(status ? [status] : []), ...(tipo ? [tipo] : [])],
    ).c;

  return res.json({
    manifestacoes,
    paginacao: {
      total,
      pagina: parseInt(page),
      limite: parseInt(limit),
      paginas: Math.ceil(total / parseInt(limit)),
    },
  });
}

// ── GET /manifestacoes/:id ────────────────────────────────────────
function buscarPorId(req, res) {
  const { id } = req.params;
  const m = db.prepare("SELECT * FROM manifestacoes WHERE id = ?").get(id);

  if (!m) return res.status(404).json({ erro: "Manifestação não encontrada." });

  // Só o dono pode ver (ou se for anônima, apenas pelo protocolo)
  if (!m.anonimo && m.usuario_id !== req.usuario.id) {
    return res.status(403).json({ erro: "Acesso negado." });
  }

  return res.json({ manifestacao: m });
}

// ── PUT /manifestacoes/:id ────────────────────────────────────────
function atualizar(req, res) {
  const { id } = req.params;
  const m = db.prepare("SELECT * FROM manifestacoes WHERE id = ?").get(id);

  if (!m) return res.status(404).json({ erro: "Manifestação não encontrada." });
  if (m.usuario_id !== req.usuario.id)
    return res.status(403).json({ erro: "Acesso negado." });
  if (m.status !== "Recebida") {
    return res.status(400).json({
      erro: 'Só é possível editar manifestações com status "Recebida".',
    });
  }

  const { titulo, descricao, tipo, campus } = req.body;
  if (tipo && !TIPOS.includes(tipo))
    return res.status(400).json({ erro: "Tipo inválido." });

  db.prepare(
    `
    UPDATE manifestacoes
    SET titulo = COALESCE(?, titulo),
        descricao = COALESCE(?, descricao),
        tipo = COALESCE(?, tipo),
        campus = COALESCE(?, campus),
        atualizado_em = datetime('now')
    WHERE id = ?
  `,
  ).run(titulo || null, descricao || null, tipo || null, campus || null, id);

  const atualizada = db
    .prepare("SELECT * FROM manifestacoes WHERE id = ?")
    .get(id);
  return res.json({
    mensagem: "Manifestação atualizada.",
    manifestacao: atualizada,
  });
}

// ── DELETE /manifestacoes/:id ─────────────────────────────────────
function deletar(req, res) {
  const { id } = req.params;
  const m = db.prepare("SELECT * FROM manifestacoes WHERE id = ?").get(id);

  if (!m) return res.status(404).json({ erro: "Manifestação não encontrada." });
  if (m.usuario_id !== req.usuario.id)
    return res.status(403).json({ erro: "Acesso negado." });
  if (!["Recebida", "Arquivada"].includes(m.status)) {
    return res.status(400).json({
      erro: 'Só é possível excluir manifestações com status "Recebida" ou "Arquivada".',
    });
  }

  db.prepare("DELETE FROM manifestacoes WHERE id = ?").run(id);
  return res.json({ mensagem: "Manifestação excluída." });
}

// ── GET /manifestacoes/protocolo/:id (busca pública por protocolo) ─
function buscarPorProtocolo(req, res) {
  const { id } = req.params;
  const m = db
    .prepare(
      "SELECT id, titulo, tipo, status, campus, criado_em, atualizado_em, resposta FROM manifestacoes WHERE id = ?",
    )
    .get(id);
  if (!m) return res.status(404).json({ erro: "Protocolo não encontrado." });
  return res.json({ manifestacao: m });
}

// ── Helper interno ────────────────────────────────────────────────
function criarNotificacao(
  usuario_id,
  titulo,
  descricao,
  manifestacao_id = null,
) {
  const id = uuidv4();
  db.prepare(
    `
    INSERT INTO notificacoes (id, usuario_id, titulo, descricao, manifestacao_id)
    VALUES (?, ?, ?, ?, ?)
  `,
  ).run(id, usuario_id, titulo, descricao, manifestacao_id);
}

module.exports = {
  criar,
  listar,
  buscarPorId,
  atualizar,
  deletar,
  buscarPorProtocolo,
};
