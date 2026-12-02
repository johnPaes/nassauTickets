/** CORS e cabecalhos basicos de seguranca (sem dependencias externas). */
const config = require('../config/env');

function cors(req, res, next) {
  const origem = req.headers.origin;
  const permitida = config.corsOrigin === '*' || (origem && config.corsOrigin.split(',').includes(origem));
  if (permitida) {
    res.setHeader('Access-Control-Allow-Origin', config.corsOrigin === '*' ? '*' : origem);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  return next();
}

function cabecalhosSeguranca(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  next();
}

module.exports = { cors, cabecalhosSeguranca };
