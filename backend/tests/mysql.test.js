/**
 * Os mesmos cenarios de regras.test.js, agora contra um MySQL 8.0 real.
 * So executa quando TESTAR_MYSQL=true (usa as variaveis DB_* do .env).
 * ATENCAO: apaga os dados do banco configurado! Use um banco de testes:
 *   TESTAR_MYSQL=true DB_NAME=nassaudb_teste npm test
 */
const { test } = require('node:test');

if (process.env.TESTAR_MYSQL === 'true') {
  require('./cenarios').executar('mysql');
} else {
  test('cenarios no MySQL (defina TESTAR_MYSQL=true para executar)', { skip: true }, () => {});
}
