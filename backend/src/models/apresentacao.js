/** Converte registros do banco para o formato JSON devolvido pela API. */
const { TIPOS } = require('./tiposSenha');

function senhaParaJSON(s) {
  if (!s) return null;
  return {
    id: s.id,
    numero: s.numero,
    tipo: s.tipo,
    tipoDescricao: TIPOS[s.tipo] ? TIPOS[s.tipo].descricao : s.tipo,
    estado: s.estado,
    emitidaEm: s.emitida_em,
    chamada1Em: s.chamada1_em || null,
    chamada2Em: s.chamada2_em || null,
    inicioEm: s.inicio_em || null,
    fimEm: s.fim_em || null,
    guiche: s.guiche || null,
    atendenteId: s.atendente_id || null,
    motivo: s.motivo_encerramento || null,
  };
}

function usuarioParaJSON(u) {
  if (!u) return null;
  return {
    id: u.id, nome: u.nome, login: u.login, perfil: u.perfil,
    ativo: Boolean(Number(u.ativo)), criadoEm: u.criado_em,
  };
}

function guicheParaJSON(g) {
  if (!g) return null;
  return { id: g.id, numero: Number(g.numero), descricao: g.descricao || '', ativo: Boolean(Number(g.ativo)) };
}

module.exports = { senhaParaJSON, usuarioParaJSON, guicheParaJSON };
