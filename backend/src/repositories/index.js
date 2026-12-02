/**
 * Escolhe o repositorio conforme DB_DRIVER e controla a disponibilidade
 * do banco (recuperacao de desastres): se o MySQL cair ou nao estiver
 * acessivel, a API continua no ar, responde 503 com mensagem clara e
 * tenta reconectar automaticamente a cada 5 segundos.
 */
const config = require('../config/env');
const { RepositorioMemoria } = require('./memoriaRepository');
const { RepositorioMySQL } = require('./mysqlRepository');
const { erro } = require('../utils/erros');

let repositorio = null;
let ultimoErro = null;
let temporizador = null;

function criar(driver) {
  if (driver === 'mysql') return new RepositorioMySQL(config.db);
  if (driver === 'arquivo') return new RepositorioMemoria({ arquivo: config.arquivoDados });
  if (driver === 'memoria') return new RepositorioMemoria();
  throw new Error(`DB_DRIVER inválido: ${driver} (use mysql ou arquivo)`);
}

/**
 * Inicializa o repositorio. "aoConectar" roda depois da primeira conexao
 * bem-sucedida (cria usuarios/guiches iniciais).
 */
async function iniciar({ driver = config.dbDriver, aoConectar } = {}) {
  repositorio = criar(driver);
  const tentar = async () => {
    try {
      await repositorio.init();
      ultimoErro = null;
      if (aoConectar) await aoConectar(repositorio);
      return true;
    } catch (e) {
      ultimoErro = e.message;
      repositorio.pronto = false;
      return false;
    }
  };
  const ok = await tentar();
  if (!ok) {
    console.error(`[banco] Falha ao conectar (${driver}): ${ultimoErro}. Nova tentativa em 5s...`);
    temporizador = setInterval(async () => {
      if (await tentar()) {
        console.log('[banco] Conexão restabelecida.');
        clearInterval(temporizador);
        temporizador = null;
      }
    }, 5000);
    temporizador.unref();
  }
  return repositorio;
}

/** Usar sempre esta funcao nos services: falha com 503 se o banco nao estiver pronto. */
function repo() {
  if (!repositorio || !repositorio.pronto) {
    throw erro.indisponivel('Banco de dados indisponível. O sistema está tentando reconectar...');
  }
  return repositorio;
}

async function estadoBanco() {
  if (!repositorio) return { driver: config.dbDriver, status: 'nao_iniciado' };
  if (!repositorio.pronto) return { driver: repositorio.nome, status: 'indisponivel', detalhe: ultimoErro };
  try {
    await repositorio.saude();
    return { driver: repositorio.nome, status: 'ok' };
  } catch (e) {
    return { driver: repositorio.nome, status: 'indisponivel', detalhe: e.message };
  }
}

async function encerrar() {
  if (temporizador) clearInterval(temporizador);
  if (repositorio && repositorio.pronto) await repositorio.encerrar();
  repositorio = null;
}

module.exports = { iniciar, repo, estadoBanco, encerrar };
