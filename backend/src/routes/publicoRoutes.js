/** Rotas publicas: saude da API, expediente, totem e painel. */
const { Router } = require('express');
const a = require('../middlewares/assincrono');
const { estadoBanco } = require('../repositories');
const expediente = require('../services/expedienteService');
const senhaService = require('../services/senhaService');
const atendimentoService = require('../services/atendimentoService');
const guicheService = require('../services/guicheService');

const r = Router();

r.get('/saude', a(async (_req, res) => {
  const banco = await estadoBanco();
  res.status(banco.status === 'ok' ? 200 : 503).json({
    api: 'ok', banco, expediente: expediente.status(), versao: '2.0.0',
  });
}));

r.get('/expediente', (_req, res) => res.json(expediente.status()));

// Totem (Agente Cliente - anonimo)
r.post('/senhas', a(async (req, res) => {
  const senha = await senhaService.emitir(String((req.body && req.body.tipo) || '').toUpperCase());
  res.status(201).json(senha);
}));

// Painel de chamadas: apenas as 5 ultimas chamadas
r.get('/painel', a(async (_req, res) => res.json(await atendimentoService.painel())));

// Lista de guiches ativos para a tela de login
r.get('/guiches', a(async (_req, res) => res.json(await guicheService.listar({ somenteAtivos: true }))));

module.exports = r;
