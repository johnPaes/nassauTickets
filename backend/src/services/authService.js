/**
 * Login do Agente Atendente.
 *  - senhas armazenadas com hash scrypt (nunca em texto puro);
 *  - token assinado (HMAC-SHA256) com validade configuravel;
 *  - bloqueio de 5 minutos apos 5 tentativas erradas (forca bruta);
 *  - um guiche so pode estar em uso por um atendente por vez.
 */
const config = require('../config/env');
const { repo } = require('../repositories');
const { erro } = require('../utils/erros');
const { conferirSenha, assinarToken, verificarToken } = require('../utils/seguranca');
const { usuarioParaJSON } = require('../models/apresentacao');

const MAX_FALHAS = 5;
const JANELA_BLOQUEIO_MS = 5 * 60 * 1000;
const SESSAO_INATIVA_MS = 2 * 60 * 1000;

const falhas = new Map(); // login -> { quantidade, primeiraEm }
const sessoes = new Map(); // numero do guiche -> { usuarioId, nome, vistoEm }

function verificarBloqueio(login) {
  const f = falhas.get(login);
  if (!f) return;
  if (Date.now() - f.primeiraEm > JANELA_BLOQUEIO_MS) { falhas.delete(login); return; }
  if (f.quantidade >= MAX_FALHAS) {
    throw erro.muitasTentativas('Muitas tentativas de login. Aguarde 5 minutos e tente novamente.');
  }
}

function registrarFalha(login) {
  const f = falhas.get(login) || { quantidade: 0, primeiraEm: Date.now() };
  f.quantidade += 1;
  falhas.set(login, f);
}

function guicheOcupadoPorOutro(numero, usuarioId) {
  const s = sessoes.get(numero);
  return s && s.usuarioId !== usuarioId && Date.now() - s.vistoEm < SESSAO_INATIVA_MS ? s : null;
}

function liberarGuichesDoUsuario(usuarioId) {
  for (const [numero, s] of sessoes) if (s.usuarioId === usuarioId) sessoes.delete(numero);
}

async function login({ login, senha, guiche }) {
  const usuarioLogin = String(login || '').trim().toLowerCase();
  if (!usuarioLogin || !senha) throw erro.requisicao('Informe usuário e senha.');
  verificarBloqueio(usuarioLogin);

  const u = await repo().obterUsuarioPorLogin(usuarioLogin);
  if (!u || !Number(u.ativo) || !conferirSenha(senha, u.senha_hash)) {
    registrarFalha(usuarioLogin);
    throw erro.naoAutorizado('Usuário ou senha inválidos.');
  }
  falhas.delete(usuarioLogin);

  let numeroGuiche = null;
  if (guiche !== undefined && guiche !== null && guiche !== '') {
    const g = await repo().obterGuichePorNumero(guiche);
    if (!g || !Number(g.ativo)) throw erro.requisicao('Guichê inválido ou inativo.');
    numeroGuiche = Number(g.numero);
    const ocupante = guicheOcupadoPorOutro(numeroGuiche, u.id);
    if (ocupante) {
      throw erro.conflito(`O guichê ${numeroGuiche} já está em uso por ${ocupante.nome}.`, 'GUICHE_OCUPADO');
    }
  } else if (u.perfil !== 'GESTOR') {
    throw erro.requisicao('Selecione o guichê de atendimento.');
  }

  liberarGuichesDoUsuario(u.id);
  if (numeroGuiche) sessoes.set(numeroGuiche, { usuarioId: u.id, nome: u.nome, vistoEm: Date.now() });

  const token = assinarToken(
    { uid: u.id, nome: u.nome, perfil: u.perfil, guiche: numeroGuiche },
    config.tokenSecret, config.tokenHoras,
  );
  return { token, usuario: { ...usuarioParaJSON(u), guiche: numeroGuiche } };
}

/** Valida o token e devolve o usuario da requisicao. */
function autenticarToken(token) {
  const dados = verificarToken(token, config.tokenSecret);
  if (!dados) return null;
  const usuario = { id: dados.uid, nome: dados.nome, perfil: dados.perfil, guiche: dados.guiche };
  if (usuario.guiche) {
    // "batimento" da sessao: mantem o guiche reservado para este atendente
    const s = sessoes.get(usuario.guiche);
    if (!s || s.usuarioId === usuario.id || Date.now() - s.vistoEm >= SESSAO_INATIVA_MS) {
      sessoes.set(usuario.guiche, { usuarioId: usuario.id, nome: usuario.nome, vistoEm: Date.now() });
    }
  }
  return usuario;
}

function logout(usuario) {
  if (usuario) liberarGuichesDoUsuario(usuario.id);
}

function guichesEmUso() {
  const r = {};
  for (const [numero, s] of sessoes) {
    if (Date.now() - s.vistoEm < SESSAO_INATIVA_MS) r[numero] = s.nome;
  }
  return r;
}

/** Apenas para testes. */
function _limpar() { falhas.clear(); sessoes.clear(); }

module.exports = { login, autenticarToken, logout, guichesEmUso, _limpar };
