/** Erro de regra de negocio com status HTTP associado. */
class ErroApp extends Error {
  constructor(status, mensagem, codigo) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo || 'ERRO';
  }
}

const erro = {
  requisicao: (m, c) => new ErroApp(400, m, c || 'REQUISICAO_INVALIDA'),
  naoAutorizado: (m) => new ErroApp(401, m || 'Faça login para continuar.', 'NAO_AUTORIZADO'),
  proibido: (m) => new ErroApp(403, m || 'Acesso permitido apenas ao gestor.', 'PROIBIDO'),
  naoEncontrado: (m) => new ErroApp(404, m || 'Registro não encontrado.', 'NAO_ENCONTRADO'),
  conflito: (m, c) => new ErroApp(409, m, c || 'CONFLITO'),
  muitasTentativas: (m) => new ErroApp(429, m, 'MUITAS_TENTATIVAS'),
  indisponivel: (m) => new ErroApp(503, m || 'Banco de dados indisponível no momento.', 'BANCO_INDISPONIVEL'),
};

module.exports = { ErroApp, erro };
