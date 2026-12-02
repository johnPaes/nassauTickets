/**
 * Carrega as variaveis do arquivo .env (sem dependencias externas)
 * e expoe a configuracao da aplicacao.
 */
const fs = require('node:fs');
const path = require('node:path');

function carregarArquivoEnv(arquivo) {
  if (!fs.existsSync(arquivo)) return false;
  const linhas = fs.readFileSync(arquivo, 'utf8').split(/\r?\n/);
  for (const linha of linhas) {
    const limpa = linha.trim();
    if (!limpa || limpa.startsWith('#')) continue;
    const i = limpa.indexOf('=');
    if (i === -1) continue;
    const chave = limpa.slice(0, i).trim();
    let valor = limpa.slice(i + 1).trim();
    if ((valor.startsWith('"') && valor.endsWith('"')) || (valor.startsWith("'") && valor.endsWith("'"))) {
      valor = valor.slice(1, -1);
    }
    if (process.env[chave] === undefined) process.env[chave] = valor;
  }
  return true;
}

const envEncontrado = carregarArquivoEnv(path.join(__dirname, '..', '..', '.env'));

const bool = (v, padrao) => (v === undefined ? padrao : String(v).toLowerCase() === 'true');

const config = {
  envEncontrado,
  porta: Number(process.env.PORT || 3001),
  // Sem .env o sistema sobe em modo "arquivo" para nao depender do MySQL.
  dbDriver: (process.env.DB_DRIVER || (envEncontrado ? 'mysql' : 'arquivo')).toLowerCase(),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'nassau',
    password: process.env.DB_PASSWORD || 'nassau123',
    database: process.env.DB_NAME || 'nassaudb',
  },
  arquivoDados: process.env.ARQUIVO_DADOS || path.join(__dirname, '..', '..', 'dados', 'nassaudb.json'),
  tokenSecret: process.env.TOKEN_SECRET || 'nassau-segredo-desenvolvimento',
  tokenHoras: Number(process.env.TOKEN_HORAS || 10),
  expediente: {
    inicio: process.env.EXPEDIENTE_INICIO || '07:00',
    fim: process.env.EXPEDIENTE_FIM || '17:00',
    ignorar: bool(process.env.IGNORAR_EXPEDIENTE, true),
  },
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

module.exports = config;
