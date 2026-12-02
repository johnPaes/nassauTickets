/**
 * Maquina de estados da senha.
 *
 *   EMITIDA -> AGUARDANDO -> CHAMADA -> CHAMADA_NOVAMENTE -> EM_ATENDIMENTO -> ATENDIDA
 *                                \______________________________^
 *   CHAMADA_NOVAMENTE -> NAO_COMPARECEU   (cliente nao veio apos 2 chamadas)
 *   AGUARDANDO        -> NAO_COMPARECEU   (descartada no fim do expediente)
 */
const ESTADOS = {
  EMITIDA: 'EMITIDA',
  AGUARDANDO: 'AGUARDANDO',
  CHAMADA: 'CHAMADA',
  CHAMADA_NOVAMENTE: 'CHAMADA_NOVAMENTE',
  EM_ATENDIMENTO: 'EM_ATENDIMENTO',
  ATENDIDA: 'ATENDIDA',
  NAO_COMPARECEU: 'NAO_COMPARECEU',
};

const TRANSICOES = {
  EMITIDA: ['AGUARDANDO'],
  AGUARDANDO: ['CHAMADA', 'NAO_COMPARECEU'],
  CHAMADA: ['CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'],
  CHAMADA_NOVAMENTE: ['EM_ATENDIMENTO', 'NAO_COMPARECEU'],
  EM_ATENDIMENTO: ['ATENDIDA'],
  ATENDIDA: [],
  NAO_COMPARECEU: [],
};

/** Estados em que a senha esta "presa" a um guiche. */
const EM_ANDAMENTO = ['CHAMADA', 'CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'];

function podeTransitar(de, para) {
  return (TRANSICOES[de] || []).includes(para);
}

function validarTransicao(de, para) {
  if (!podeTransitar(de, para)) {
    const { ErroApp } = require('../utils/erros');
    throw new ErroApp(409, `Transição de estado inválida: ${de} -> ${para}.`, 'TRANSICAO_INVALIDA');
  }
}

module.exports = { ESTADOS, TRANSICOES, EM_ANDAMENTO, podeTransitar, validarTransicao };
