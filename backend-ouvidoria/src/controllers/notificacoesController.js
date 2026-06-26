const db = require('../db/database');

// GET /notificacoes
function listar(req, res) {
  const notificacoes = db.prepare(
    'SELECT * FROM notificacoes WHERE usuario_id = ? ORDER BY criado_em DESC LIMIT 50'
  ).all(req.usuario.id);

  const nao_lidas = db.prepare(
    'SELECT COUNT(*) as c FROM notificacoes WHERE usuario_id = ? AND lida = 0'
  ).get(req.usuario.id).c;

  return res.json({ notificacoes, nao_lidas });
}

// PUT /notificacoes/:id/lida
function marcarLida(req, res) {
  const { id } = req.params;
  const n = db.prepare('SELECT * FROM notificacoes WHERE id = ? AND usuario_id = ?').get(id, req.usuario.id);
  if (!n) return res.status(404).json({ erro: 'Notificação não encontrada.' });

  db.prepare('UPDATE notificacoes SET lida = 1 WHERE id = ?').run(id);
  return res.json({ mensagem: 'Notificação marcada como lida.' });
}

// PUT /notificacoes/ler-todas
function marcarTodasLidas(req, res) {
  db.prepare('UPDATE notificacoes SET lida = 1 WHERE usuario_id = ?').run(req.usuario.id);
  return res.json({ mensagem: 'Todas as notificações foram marcadas como lidas.' });
}

module.exports = { listar, marcarLida, marcarTodasLidas };
