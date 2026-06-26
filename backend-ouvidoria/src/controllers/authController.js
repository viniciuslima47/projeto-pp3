const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { JWT_SECRET } = require('../middleware/auth');

// ── POST /auth/cadastro ───────────────────────────────────────────
async function cadastro(req, res) {
  const { nome, email, telefone, vinculo, matricula, senha } = req.body;

  if (!nome || !email || !senha) {
    return res.status(400).json({ erro: 'Nome, e-mail e senha são obrigatórios.' });
  }
  if (senha.length < 6) {
    return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres.' });
  }

  const vinculos = ['aluno', 'colaborador', 'externo'];
  if (vinculo && !vinculos.includes(vinculo)) {
    return res.status(400).json({ erro: 'Vínculo inválido.' });
  }

  const existe = db.prepare('SELECT id FROM usuarios WHERE email = ?').get(email);
  if (existe) {
    return res.status(409).json({ erro: 'E-mail já cadastrado.' });
  }

  const senha_hash = await bcrypt.hash(senha, 10);
  const id = uuidv4();

  db.prepare(`
    INSERT INTO usuarios (id, nome, email, telefone, vinculo, matricula, senha_hash)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, nome, email, telefone || null, vinculo || 'aluno', matricula || null, senha_hash);

  const token = gerarToken({ id, nome, email, vinculo: vinculo || 'aluno' });

  return res.status(201).json({
    mensagem: 'Cadastro realizado com sucesso.',
    token,
    usuario: { id, nome, email, vinculo: vinculo || 'aluno' },
  });
}

// ── POST /auth/login ──────────────────────────────────────────────
async function login(req, res) {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ erro: 'E-mail e senha são obrigatórios.' });
  }

  const usuario = db.prepare('SELECT * FROM usuarios WHERE email = ? AND ativo = 1').get(email);
  if (!usuario) {
    return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
  }

  const senhaCorreta = await bcrypt.compare(senha, usuario.senha_hash);
  if (!senhaCorreta) {
    return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
  }

  const token = gerarToken({
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    vinculo: usuario.vinculo,
  });

  return res.json({
    token,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      telefone: usuario.telefone,
      vinculo: usuario.vinculo,
      matricula: usuario.matricula,
    },
  });
}

// ── GET /auth/me ──────────────────────────────────────────────────
function me(req, res) {
  const usuario = db.prepare('SELECT id, nome, email, telefone, vinculo, matricula, criado_em FROM usuarios WHERE id = ?').get(req.usuario.id);
  if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });
  return res.json({ usuario });
}

// ── PUT /auth/senha ───────────────────────────────────────────────
async function alterarSenha(req, res) {
  const { senha_atual, nova_senha } = req.body;
  if (!senha_atual || !nova_senha) return res.status(400).json({ erro: 'Informe a senha atual e a nova senha.' });
  if (nova_senha.length < 6) return res.status(400).json({ erro: 'A nova senha deve ter pelo menos 6 caracteres.' });

  const usuario = db.prepare('SELECT senha_hash FROM usuarios WHERE id = ?').get(req.usuario.id);
  const ok = await bcrypt.compare(senha_atual, usuario.senha_hash);
  if (!ok) return res.status(401).json({ erro: 'Senha atual incorreta.' });

  const novo_hash = await bcrypt.hash(nova_senha, 10);
  db.prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?').run(novo_hash, req.usuario.id);
  return res.json({ mensagem: 'Senha alterada com sucesso.' });
}

function gerarToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

module.exports = { cadastro, login, me, alterarSenha };
