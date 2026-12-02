/** Modo DB_DRIVER=arquivo: os dados sobrevivem ao reinicio do backend. */
const { it, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const config = require('../src/config/env');

const arquivo = path.join(os.tmpdir(), `nassau-teste-${process.pid}.json`);
config.arquivoDados = arquivo;
config.expediente.ignorar = true;

const repositorios = require('../src/repositories');
const { popular } = require('../src/services/seedService');
const senhaService = require('../src/services/senhaService');

after(() => fs.rmSync(arquivo, { force: true }));

it('24. modo arquivo persiste senhas e sequencias apos reiniciar', async () => {
  await repositorios.iniciar({ driver: 'arquivo', aoConectar: popular });
  const a = await senhaService.emitir('SG');
  await repositorios.encerrar();

  await repositorios.iniciar({ driver: 'arquivo', aoConectar: popular });
  const b = await senhaService.emitir('SG');
  assert.equal(Number(b.numero.slice(-3)), Number(a.numero.slice(-3)) + 1);
  assert.equal((await repositorios.repo().listarUsuarios()).length, 3, 'seed nao duplica usuarios');
  await repositorios.encerrar();
});
