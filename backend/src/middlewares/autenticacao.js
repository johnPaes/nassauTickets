/** Middlewares de autenticacao e autorizacao (perfil gestor). */
const { autenticarToken } = require('../services/authService');
const { erro } = require('../utils/erros');

function autenticar(req, _res, next) {
  const cabecalho = req.headers.authorization || '';
  const token = cabecalho.startsWith('Bearer ') ? cabecalho.slice(7) : null;
  const usuario = token ? autenticarToken(token) : null;
  if (!usuario) return next(erro.naoAutorizado('Sessão expirada ou inválida. Faça login novamente.'));
  req.usuario = usuario;
  return next();
}

function exigirGestor(req, _res, next) {
  if (!req.usuario || req.usuario.perfil !== 'GESTOR') return next(erro.proibido());
  return next();
}

module.exports = { autenticar, exigirGestor };
