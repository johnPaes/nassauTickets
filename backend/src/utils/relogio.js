/**
 * Relogio da aplicacao. Centraliza o "agora" para que os testes
 * automatizados consigam simular datas e horarios.
 */
let deslocamentoFixo = null;

function agora() {
  return deslocamentoFixo ? new Date(deslocamentoFixo.getTime()) : new Date();
}

/** Usado apenas pelos testes: fixa o horario atual. */
function definirAgora(data) {
  deslocamentoFixo = data ? new Date(data) : null;
}

module.exports = { agora, definirAgora };
