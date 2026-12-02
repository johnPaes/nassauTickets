/** Montagem da aplicacao Express (sem iniciar o servidor - facilita os testes). */
const express = require('express');
const { cors, cabecalhosSeguranca } = require('./middlewares/seguranca');
const { rotaNaoEncontrada, tratarErros } = require('./middlewares/erros');

function criarApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors);
  app.use(cabecalhosSeguranca);
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (_req, res) => res.json({ sistema: 'nassauTickets API', documentacao: '/api/saude' }));
  app.use('/api', require('./routes/publicoRoutes'));
  app.use('/api/auth', require('./routes/authRoutes'));
  app.use('/api/atendimento', require('./routes/atendimentoRoutes'));
  app.use('/api/gestao', require('./routes/gestaoRoutes'));

  app.use(rotaNaoEncontrada);
  app.use(tratarErros);
  return app;
}

module.exports = { criarApp };
