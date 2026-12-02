/**
 * Comunicacao com a API REST do backend (fetch + async/await + JSON).
 *
 * Tambem monitora a conexao para a estrategia de recuperacao de falhas:
 *  - "online"           : API e banco respondendo;
 *  - "banco_offline"    : API no ar, mas banco de dados indisponivel (HTTP 503);
 *  - "offline"          : backend fora do ar / sem rede.
 */
const BASE = (import.meta.env && import.meta.env.VITE_API_URL) || '/api';
const TEMPO_LIMITE_MS = 8000;
const CHAVE_TOKEN = 'nassau.token';

export class ErroApi extends Error {
  constructor(mensagem, status, codigo) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

// --------------------------------------------------- status da conexao
let statusConexao = 'online';
const ouvintes = new Set();

function definirStatus(novo) {
  if (novo !== statusConexao) {
    statusConexao = novo;
    ouvintes.forEach((fn) => fn());
  }
}

export const conexao = {
  obter: () => statusConexao,
  assinar: (fn) => { ouvintes.add(fn); return () => ouvintes.delete(fn); },
};

// ------------------------------------------------------------- token
export const sessao = {
  token: () => sessionStorage.getItem(CHAVE_TOKEN),
  salvar: (token) => sessionStorage.setItem(CHAVE_TOKEN, token),
  limpar: () => sessionStorage.removeItem(CHAVE_TOKEN),
};

let aoExpirarSessao = () => {};
export function registrarExpiracaoSessao(fn) { aoExpirarSessao = fn; }

// ---------------------------------------------------------- requisicao
async function requisitar(metodo, rota, corpo) {
  const controle = new AbortController();
  const temporizador = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  const headers = { Accept: 'application/json' };
  if (corpo !== undefined) headers['Content-Type'] = 'application/json';
  const token = sessao.token();
  if (token) headers.Authorization = `Bearer ${token}`;

  let resposta;
  try {
    resposta = await fetch(`${BASE}${rota}`, {
      method: metodo,
      headers,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      signal: controle.signal,
    });
  } catch {
    definirStatus('offline');
    throw new ErroApi('Sem conexão com o servidor. Tentando reconectar...', 0, 'SEM_CONEXAO');
  } finally {
    clearTimeout(temporizador);
  }

  let dados = null;
  try { dados = await resposta.json(); } catch { dados = null; }

  // proxy do Vite responde 500/502/504 quando o backend esta desligado
  if (!dados && resposta.status >= 500) {
    definirStatus('offline');
    throw new ErroApi('Sem conexão com o servidor. Tentando reconectar...', resposta.status, 'SEM_CONEXAO');
  }
  if (resposta.status === 503) {
    definirStatus('banco_offline');
  } else {
    definirStatus('online');
  }
  if (resposta.status === 401 && token) aoExpirarSessao();
  if (!resposta.ok) {
    throw new ErroApi((dados && dados.erro) || `Erro ${resposta.status}`, resposta.status, dados && dados.codigo);
  }
  return dados;
}

const get = (r) => requisitar('GET', r);
const post = (r, c = {}) => requisitar('POST', r, c);
const put = (r, c = {}) => requisitar('PUT', r, c);
const del = (r) => requisitar('DELETE', r);

// ------------------------------------------------------ endpoints da API
export const api = {
  saude: () => get('/saude'),
  expediente: () => get('/expediente'),

  // Totem
  emitirSenha: (tipo) => post('/senhas', { tipo }),

  // Painel
  painel: () => get('/painel'),

  // Autenticacao
  guiches: () => get('/guiches'),
  login: (login, senha, guiche) => post('/auth/login', { login, senha, guiche }),
  logout: () => post('/auth/logout'),

  // Guiche
  situacao: () => get('/atendimento'),
  chamarProxima: () => post('/atendimento/chamar-proxima'),
  chamarNovamente: () => post('/atendimento/chamar-novamente'),
  iniciar: () => post('/atendimento/iniciar'),
  finalizar: () => post('/atendimento/finalizar'),
  naoCompareceu: () => post('/atendimento/nao-compareceu'),

  // Gestao
  usuarios: () => get('/gestao/usuarios'),
  criarUsuario: (u) => post('/gestao/usuarios', u),
  atualizarUsuario: (id, campos) => put(`/gestao/usuarios/${id}`, campos),
  redefinirSenha: (id, senha) => put(`/gestao/usuarios/${id}/senha`, { senha }),
  guichesGestao: () => get('/gestao/guiches'),
  criarGuiche: (g) => post('/gestao/guiches', g),
  atualizarGuiche: (id, campos) => put(`/gestao/guiches/${id}`, campos),
  relatorio: (filtro) => get(`/gestao/relatorios?${new URLSearchParams(filtro)}`),
  simular: (parametros) => post('/gestao/simulacao', parametros),
  limparSimulacao: (data) => del(`/gestao/simulacao?data=${data}`),
  encerrarExpediente: () => post('/gestao/expediente/encerrar'),
};
