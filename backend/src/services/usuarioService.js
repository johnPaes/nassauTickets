/** Cadastro de atendentes (somente gestor). */
const { repo } = require('../repositories');
const { erro } = require('../utils/erros');
const { agora } = require('../utils/relogio');
const { dataHoraSQL } = require('../utils/datas');
const { gerarHashSenha } = require('../utils/seguranca');
const { usuarioParaJSON } = require('../models/apresentacao');

const PERFIS = ['ATENDENTE', 'GESTOR'];

function validarSenha(senha) {
  if (!senha || String(senha).length < 6) throw erro.requisicao('A senha deve ter pelo menos 6 caracteres.');
}

/** A especificacao preve um UNICO atendente com perfil adicional de gestor. */
async function garantirGestorUnico(perfil, ignorarId = null) {
  if (perfil !== 'GESTOR') return;
  const outros = (await repo().listarUsuarios())
    .filter((u) => u.perfil === 'GESTOR' && Number(u.ativo) && u.id !== ignorarId);
  if (outros.length) {
    throw erro.conflito(`Já existe um gestor (${outros[0].nome}). O sistema permite apenas um.`, 'GESTOR_UNICO');
  }
}

async function listar() {
  return (await repo().listarUsuarios()).map(usuarioParaJSON);
}

async function criar({ nome, login, senha, perfil = 'ATENDENTE' }) {
  const nomeLimpo = String(nome || '').trim();
  const loginLimpo = String(login || '').trim().toLowerCase();
  if (nomeLimpo.length < 3) throw erro.requisicao('Informe o nome completo (mínimo 3 letras).');
  if (!/^[a-z0-9._-]{3,40}$/.test(loginLimpo)) {
    throw erro.requisicao('Login inválido: use de 3 a 40 letras minúsculas, números, ponto, hífen ou sublinhado.');
  }
  if (!PERFIS.includes(perfil)) throw erro.requisicao('Perfil inválido.');
  validarSenha(senha);
  if (await repo().obterUsuarioPorLogin(loginLimpo)) throw erro.conflito('Este login já está em uso.', 'LOGIN_DUPLICADO');
  await garantirGestorUnico(perfil);
  const id = await repo().inserirUsuario({
    nome: nomeLimpo, login: loginLimpo, senha_hash: gerarHashSenha(senha),
    perfil, ativo: 1, criado_em: dataHoraSQL(agora()),
  });
  return usuarioParaJSON(await repo().obterUsuario(id));
}

async function atualizar(id, { nome, perfil, ativo }, usuarioLogado) {
  const u = await repo().obterUsuario(id);
  if (!u) throw erro.naoEncontrado('Atendente não encontrado.');
  const campos = {};
  if (nome !== undefined) {
    if (String(nome).trim().length < 3) throw erro.requisicao('Nome muito curto.');
    campos.nome = String(nome).trim();
  }
  if (perfil !== undefined) {
    if (!PERFIS.includes(perfil)) throw erro.requisicao('Perfil inválido.');
    if (u.id === usuarioLogado.id && perfil !== 'GESTOR') {
      throw erro.conflito('Você não pode remover o seu próprio perfil de gestor.', 'AUTO_REBAIXAMENTO');
    }
    await garantirGestorUnico(perfil, u.id);
    campos.perfil = perfil;
  }
  if (ativo !== undefined) {
    if (u.id === usuarioLogado.id && !ativo) throw erro.conflito('Você não pode inativar o próprio usuário.', 'AUTO_INATIVACAO');
    campos.ativo = ativo ? 1 : 0;
  }
  await repo().atualizarUsuario(u.id, campos);
  return usuarioParaJSON(await repo().obterUsuario(u.id));
}

async function redefinirSenha(id, senha) {
  const u = await repo().obterUsuario(id);
  if (!u) throw erro.naoEncontrado('Atendente não encontrado.');
  validarSenha(senha);
  await repo().atualizarUsuario(u.id, { senha_hash: gerarHashSenha(senha) });
  return { ok: true };
}

module.exports = { listar, criar, atualizar, redefinirSenha, PERFIS };
