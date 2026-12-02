/**
 * Regra de priorizacao da fila:  [SP] -> [SE|SG] -> [SP] -> [SE|SG] ...
 *
 *  - Se a ultima senha chamada foi SP, procura primeiro SE, depois SG
 *    e, se as duas filas estiverem vazias, outra SP.
 *  - Caso contrario (ultima foi SE/SG ou nenhuma), procura SP primeiro,
 *    depois SE e por fim SG.
 *  - Dentro do mesmo tipo vale a ordem de chegada (a mais antiga primeiro).
 */
function ordemDePrioridade(ultimoTipoChamado) {
  return ultimoTipoChamado === 'SP' ? ['SE', 'SG', 'SP'] : ['SP', 'SE', 'SG'];
}

/**
 * Versao "pura" usada pela simulacao e pelos testes:
 * recebe a lista de senhas aguardando (em ordem de chegada) e devolve a proxima.
 */
function escolherProxima(aguardando, ultimoTipoChamado) {
  for (const tipo of ordemDePrioridade(ultimoTipoChamado)) {
    const s = aguardando.find((x) => x.tipo === tipo);
    if (s) return s;
  }
  return null;
}

module.exports = { ordemDePrioridade, escolherProxima };
