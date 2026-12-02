/** Rotas exclusivas do gestor: cadastros, relatorios, simulacao e expediente. */
const { Router } = require('express');
const a = require('../middlewares/assincrono');
const { autenticar, exigirGestor } = require('../middlewares/autenticacao');
const usuarioService = require('../services/usuarioService');
const guicheService = require('../services/guicheService');
const relatorioService = require('../services/relatorioService');
const simulacaoService = require('../services/simulacaoService');
const expediente = require('../services/expedienteService');
const senhaService = require('../services/senhaService');

const r = Router();
r.use(autenticar, exigirGestor);

// Atendentes
r.get('/usuarios', a(async (_req, res) => res.json(await usuarioService.listar())));
r.post('/usuarios', a(async (req, res) => res.status(201).json(await usuarioService.criar(req.body || {}))));
r.put('/usuarios/:id', a(async (req, res) => res.json(
  await usuarioService.atualizar(Number(req.params.id), req.body || {}, req.usuario),
)));
r.put('/usuarios/:id/senha', a(async (req, res) => res.json(
  await usuarioService.redefinirSenha(Number(req.params.id), (req.body || {}).senha),
)));

// Guiches
r.get('/guiches', a(async (_req, res) => res.json(await guicheService.listar())));
r.post('/guiches', a(async (req, res) => res.status(201).json(await guicheService.criar(req.body || {}))));
r.put('/guiches/:id', a(async (req, res) => res.json(await guicheService.atualizar(Number(req.params.id), req.body || {}))));

// Relatorios: ?tipo=diario&data=AAAA-MM-DD  ou  ?tipo=mensal&mes=AAAA-MM
r.get('/relatorios', a(async (req, res) => res.json(await relatorioService.gerar(req.query))));

// Historico (maquina de estados) de uma senha
r.get('/senhas/:id/historico', a(async (req, res) => res.json(await senhaService.historico(Number(req.params.id)))));

// Simulacao de um dia de atendimento
r.post('/simulacao', a(async (req, res) => res.status(201).json(await simulacaoService.simular(req.body || {}))));
r.delete('/simulacao', a(async (req, res) => res.json(await simulacaoService.limpar(req.query.data))));

// Encerramento manual do expediente (descarta senhas que ainda aguardam)
r.post('/expediente/encerrar', a(async (req, res) => res.json(
  await expediente.encerrar((req.body || {}).data || undefined, req.usuario.id),
)));

module.exports = r;
