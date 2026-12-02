const { Router } = require('express');
const a = require('../middlewares/assincrono');
const { autenticar } = require('../middlewares/autenticacao');
const authService = require('../services/authService');

const r = Router();

r.post('/login', a(async (req, res) => res.json(await authService.login(req.body || {}))));

r.post('/logout', autenticar, (req, res) => {
  authService.logout(req.usuario);
  res.json({ ok: true });
});

r.get('/eu', autenticar, (req, res) => res.json(req.usuario));

module.exports = r;
