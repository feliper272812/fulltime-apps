/* =========================================================
  ARQUIVO: routes/index.js

  ROTAS PRINCIPAIS, AUTENTICAÇÃO E TELAS GERAIS DO SISTEMA

  Tecnologias:
- Node.js
- ExpressJS
- MySQL2
- EJS (Embedded JavaScript)

  Autor: Felipe Rodrigues - FullTime Technology (Otimizado 2026)
========================================================= */

const express = require('express');
const { obterVitrinePorSlug } = require('../private/js/vitrine-config');
const { hashPassword, verifyPassword, isPasswordHash } = require('../private/js/password-utils');
const { exigirAutenticacao, obterConexao } = require('../private/js/shared');

const router = express.Router();

async function importarListaUsuariosParaMySQL(conn, lista) {
  let importados = 0;
  for (const item of lista) {
    if (!item || !item.usuario) continue;
    const usuario = String(item.usuario).trim();
    let senhaHash;
    if (typeof item.senhaHash === 'string') {
      if (!isPasswordHash(item.senhaHash)) {
        throw new Error(`Hash de senha inválido para o usuário "${usuario}".`);
      }
      senhaHash = item.senhaHash;
    } else if (typeof item.senha === 'string' && item.senha.trim()) {
      senhaHash = await hashPassword(item.senha.trim());
    } else {
      continue;
    }
    const departamento = item.departamento ? String(item.departamento).trim() : 'Geral';
    const imagem = item.imagem ? String(item.imagem) : null;

    await conn.query(
      `INSERT INTO usuarios (usuario, senha_hash, departamento, imagem)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         senha_hash = VALUES(senha_hash),
         departamento = VALUES(departamento),
         imagem = COALESCE(VALUES(imagem), imagem)`,
      [usuario, senhaHash, departamento, imagem]
    );
    importados++;
  }
  return importados;
}

// Rota inicial (Tela Terra + Modal de Login conectado ao MySQL)
router.get('/', async (req, res) => {
  let totalUsuarios = 0;
  let dbConectado = false;

  try {
    const conn = await obterConexao();
    const [rows] = await conn.query('SELECT COUNT(*) AS total FROM usuarios');
    const registroTotal = rows.at(0);
    totalUsuarios = registroTotal ? (registroTotal.total || 0) : 0;
    dbConectado = true;
    await conn.end();
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na rota /');
  }

  res.render('index/index', {
    dbConectado,
    totalUsuarios
  });
});
// Rota de Autenticação (Login via MySQL)
router.post('/login', async (req, res) => {
  const { usuario, senha } = req.body;

  if (!usuario || !senha) {
    return res.status(400).json({ sucesso: false, mensagem: 'Informe usuário e senha.' });
  }

  let conn;
  try {
    conn = await obterConexao();
    const [rows] = await conn.execute(
      'SELECT id, usuario, departamento, perfil, imagem, senha_hash FROM usuarios WHERE usuario = ? LIMIT 1',
      [usuario.trim()]
    );

    const user = rows.at(0);
    if (!user || !(await verifyPassword(senha.toString().trim(), user.senha_hash))) {
      return res.status(401).json({
        sucesso: false,
        mensagem: 'Falha na autenticação! Usuário ou senha incorretos.'
      });
    }

    req.session.usuario = {
      id: user.id,
      usuario: user.usuario,
      departamento: user.departamento,
      perfil: user.perfil || 'operador',
      imagem: user.imagem
    };

    return res.json({
      sucesso: true,
      mensagem: `Bem-vindo, ${user.usuario}! Sistema liberado.`,
      usuario: req.session.usuario
    });
  } catch (err) {
    req.log.error({ err }, 'Erro MySQL na autenticação');
    return res.status(500).json({
      sucesso: false,
      mensagem: 'Não foi possível autenticar neste momento.'
    });
  } finally {
    if (conn) await conn.end();
  }
});

// Rota protegida para importação inicial controlada de usuários
router.post('/importar-usuarios', exigirAutenticacao, async (req, res) => {
  if (process.env.ALLOW_USER_IMPORT !== 'true') {
    return res.status(403).json({
      sucesso: false,
      mensagem: 'Importação de usuários desabilitada em execução normal.'
    });
  }

  let conn;
  try {
    let { usuarios } = req.body;
    if (!usuarios) {
      return res.status(400).json({ sucesso: false, mensagem: 'Nenhum dado enviado para importação.' });
    }
    if (!Array.isArray(usuarios)) {
      usuarios = [usuarios];
    }

    conn = await obterConexao();
    const [existentes] = await conn.query('SELECT COUNT(*) AS total FROM usuarios');
    const regExistentes = existentes.at(0);
    if (regExistentes && Number(regExistentes.total) > 0) {
      return res.status(409).json({
        sucesso: false,
        mensagem: 'A importação só é permitida quando não há usuários cadastrados.'
      });
    }

    const importados = await importarListaUsuariosParaMySQL(conn, usuarios);
    const [contagem] = await conn.query('SELECT COUNT(*) AS total FROM usuarios');
    const regContagem = contagem.at(0);

    return res.json({
      sucesso: true,
      mensagem: `${importados} usuário(s) importado(s) e sincronizado(s) com o MySQL!`,
      totalUsuarios: regContagem ? regContagem.total : 0
    });
  } catch (err) {
    req.log.error({ err }, 'Erro na importação controlada de usuários');
    return res.status(500).json({
      sucesso: false,
      mensagem: 'Erro interno ao importar usuários para o MySQL.'
    });
  } finally {
    if (conn) await conn.end();
  }
});
// Rotas de Logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ sucesso: true });
  });
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

async function carregarVitrineSegura(req, slug) {
  try {
    return await obterVitrinePorSlug(slug);
  } catch (err) {
    req.log?.warn({ err, slug }, 'Vitrine indisponível; usando padrão da view');
    return null;
  }
}

// Rotas de telas gerais do sistema
router.get('/index-sistema', exigirAutenticacao, (req, res) => res.render('index/index-sistema', { pageTitle: 'Sistema | FullTime Technology' }));
router.get('/terra', exigirAutenticacao, async (req, res) => res.render('index/index-terra', { pageTitle: 'Planeta Terra | FullTime Technology', vitrine: await carregarVitrineSegura(req, 'terra') }));

// Rotas institucionais e perfis (views/institucional/)
router.get('/about', exigirAutenticacao, async (req, res) => res.render('institucional/about', { pageTitle: 'Sobre o Sistema | FullTime Technology', vitrine: await carregarVitrineSegura(req, 'about') }));
router.get('/fulltime', exigirAutenticacao, async (req, res) => res.render('institucional/index-fulltime', { pageTitle: 'FullTime Technology | Institucional', vitrine: await carregarVitrineSegura(req, 'fulltime') }));
router.get('/gabriel-constantino', exigirAutenticacao, async (req, res) => res.render('institucional/gabriel-constantino', { pageTitle: 'Gabriel Constantino | Institucional', vitrine: await carregarVitrineSegura(req, 'gabriel-constantino') }));
router.get('/felipe', exigirAutenticacao, async (req, res) => res.render('institucional/felipe', { pageTitle: 'Felipe Rodrigues | Institucional', vitrine: await carregarVitrineSegura(req, 'felipe') }));

// Rotas de símbolos e páginas temáticas (views/simbolos/)
router.get('/brasil', exigirAutenticacao, async (req, res) => res.render('simbolos/index-brasil', { pageTitle: 'Brasil | Símbolos', vitrine: await carregarVitrineSegura(req, 'brasil') }));
router.get('/rs', exigirAutenticacao, async (req, res) => res.render('simbolos/index-rs', { pageTitle: 'Rio Grande do Sul | Símbolos', vitrine: await carregarVitrineSegura(req, 'rs') }));
router.get('/canoas', exigirAutenticacao, async (req, res) => res.render('simbolos/index-canoas', { pageTitle: 'Canoas | Símbolos', vitrine: await carregarVitrineSegura(req, 'canoas') }));
router.get('/sesc', exigirAutenticacao, async (req, res) => res.render('simbolos/index-sesc', { pageTitle: 'Sesc | Símbolos', vitrine: await carregarVitrineSegura(req, 'sesc') }));
router.get('/constantino', exigirAutenticacao, async (req, res) => res.render('simbolos/index-constantino', { pageTitle: 'Constantino | Símbolos', vitrine: await carregarVitrineSegura(req, 'constantino') }));
router.get('/pt', exigirAutenticacao, async (req, res) => res.render('simbolos/index-pt', { pageTitle: 'Partido dos Trabalhadores | Símbolos', vitrine: await carregarVitrineSegura(req, 'pt') }));

router.get('/sistema', exigirAutenticacao, (req, res) => {
  res.redirect('/index-sistema');
});

module.exports = router;


