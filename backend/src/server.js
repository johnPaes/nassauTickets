/** Ponto de entrada do backend nassauTickets. */
const config = require('./config/env');
const { criarApp } = require('./app');
const repositorios = require('./repositories');
const { popular } = require('./services/seedService');
const expediente = require('./services/expedienteService');

async function iniciar() {
  if (!config.envEncontrado) {
    console.warn('[config] Arquivo .env não encontrado: usando DB_DRIVER=arquivo (sem MySQL).');
  }
  await repositorios.iniciar({
    aoConectar: async (repo) => {
      await popular(repo);
      await expediente.descartarDiasAnteriores().catch((e) => console.error('[expediente]', e.message));
      console.log(`[banco] Conectado (${repo.nome}).`);
    },
  });
  expediente.iniciarAgendador();

  const app = criarApp();
  const servidor = app.listen(config.porta, () => {
    console.log(`nassauTickets API rodando em http://localhost:${config.porta}`);
    console.log(`Banco: ${config.dbDriver} | Expediente ${config.expediente.inicio}-${config.expediente.fim}`
      + `${config.expediente.ignorar ? ' (IGNORAR_EXPEDIENTE=true)' : ''}`);
  });

  const desligar = async () => {
    console.log('\nEncerrando...');
    servidor.close();
    await repositorios.encerrar();
    process.exit(0);
  };
  process.on('SIGINT', desligar);
  process.on('SIGTERM', desligar);
}

iniciar();
