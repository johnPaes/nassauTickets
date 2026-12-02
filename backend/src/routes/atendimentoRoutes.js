/** Rotas do guiche (Agente Atendente autenticado). */
const { Router } = require('express');
const a = require('../middlewares/assincrono');
const { autenticar } = require('../middlewares/autenticacao');
const s = require('../services/atendimentoService');

const r = Router();
r.use(autenticar);

r.get('/', a(async (req, res) => res.json(await s.situacao(req.usuario))));
r.post('/chamar-proxima', a(async (req, res) => res.json(await s.chamarProxima(req.usuario))));
r.post('/chamar-novamente', a(async (req, res) => res.json(await s.chamarNovamente(req.usuario))));
r.post('/iniciar', a(async (req, res) => res.json(await s.iniciar(req.usuario))));
r.post('/finalizar', a(async (req, res) => res.json(await s.finalizar(req.usuario))));
r.post('/nao-compareceu', a(async (req, res) => res.json(await s.naoCompareceu(req.usuario))));

module.exports = r;
