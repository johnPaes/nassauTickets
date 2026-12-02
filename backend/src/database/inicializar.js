/**
 * npm run db:init
 * Cria o banco/tabelas no MySQL e os dados iniciais, depois encerra.
 */
const config = require('../config/env');
const repositorios = require('../repositories');
const { popular } = require('../services/seedService');

(async () => {
  let ok = false;
  await repositorios.iniciar({
    aoConectar: async (repo) => { await popular(repo); ok = true; },
  });
  if (ok) console.log(`Banco "${config.db.database}" pronto (${config.dbDriver}).`);
  else console.error('Não foi possível conectar ao banco. Verifique o arquivo .env e se o MySQL esta rodando.');
  await repositorios.encerrar();
  process.exit(ok ? 0 : 1);
})();
