/** Cadastro de guiches (somente gestor). Qualquer guiche atende qualquer tipo de senha. */
const { repo } = require('../repositories');
const { erro } = require('../utils/erros');
const { guicheParaJSON } = require('../models/apresentacao');
const { guichesEmUso } = require('./authService');

async function listar({ somenteAtivos = false } = {}) {
  const emUso = guichesEmUso();
  return (await repo().listarGuiches())
    .map(guicheParaJSON)
    .filter((g) => !somenteAtivos || g.ativo)
    .map((g) => ({ ...g, emUsoPor: emUso[g.numero] || null }));
}

async function criar({ numero, descricao }) {
  const n = Number(numero);
  if (!Number.isInteger(n) || n < 1 || n > 99) throw erro.requisicao('Número do guichê deve ser inteiro entre 1 e 99.');
  if (await repo().obterGuichePorNumero(n)) throw erro.conflito(`O guichê ${n} já existe.`, 'GUICHE_DUPLICADO');
  const id = await repo().inserirGuiche({ numero: n, descricao: String(descricao || '').trim() || null, ativo: 1 });
  return guicheParaJSON(await repo().obterGuiche(id));
}

async function atualizar(id, { descricao, ativo }) {
  const g = await repo().obterGuiche(id);
  if (!g) throw erro.naoEncontrado('Guichê não encontrado.');
  const campos = {};
  if (descricao !== undefined) campos.descricao = String(descricao).trim() || null;
  if (ativo !== undefined) {
    if (!ativo) {
      const andamento = await repo().senhaEmAndamentoDoGuiche(g.numero);
      if (andamento) throw erro.conflito('Guichê com atendimento em andamento não pode ser inativado.', 'GUICHE_EM_USO');
    }
    campos.ativo = ativo ? 1 : 0;
  }
  await repo().atualizarGuiche(g.id, campos);
  return guicheParaJSON(await repo().obterGuiche(g.id));
}

module.exports = { listar, criar, atualizar };
