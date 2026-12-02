/** Tratamento centralizado de erros: sempre responde JSON com mensagem clara. */
const { ErroApp } = require('../utils/erros');

const CODIGOS_BANCO_FORA = new Set([
  'ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ETIMEDOUT', 'ENOTFOUND', 'EHOSTUNREACH',
  'ER_CON_COUNT_ERROR', 'POOL_CLOSED', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR',
]);

function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: `Rota não encontrada: ${req.method} ${req.originalUrl}`, codigo: 'ROTA_INEXISTENTE' });
}

// eslint-disable-next-line no-unused-vars
function tratarErros(err, req, res, _next) {
  if (err instanceof ErroApp) {
    return res.status(err.status).json({ erro: err.message, codigo: err.codigo });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição.', codigo: 'JSON_INVALIDO' });
  }
  if (err && CODIGOS_BANCO_FORA.has(err.code)) {
    console.error('[banco] Falha de conexao:', err.code);
    return res.status(503).json({
      erro: 'Banco de dados indisponível no momento. Tente novamente em instantes.',
      codigo: 'BANCO_INDISPONIVEL',
    });
  }
  console.error('[erro]', err);
  return res.status(500).json({ erro: 'Erro interno no servidor.', codigo: 'ERRO_INTERNO' });
}

module.exports = { rotaNaoEncontrada, tratarErros };
