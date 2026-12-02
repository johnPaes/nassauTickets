/** Testes da API REST (HTTP de ponta a ponta, com Express). */
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const config = require('../src/config/env');
const repositorios = require('../src/repositories');
const { popular } = require('../src/services/seedService');
const { criarApp } = require('../src/app');
const authService = require('../src/services/authService');

let servidor;
let base;

async function chamar(metodo, rota, { corpo, token, bruto } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const resp = await fetch(`${base}${rota}`, {
    method: metodo, headers, body: bruto !== undefined ? bruto : (corpo ? JSON.stringify(corpo) : undefined),
  });
  const texto = await resp.text();
  return { status: resp.status, dados: texto ? JSON.parse(texto) : null };
}

describe('API REST', () => {
  before(async () => {
    config.expediente.ignorar = true;
    authService._limpar();
    await repositorios.iniciar({ driver: 'memoria', aoConectar: popular });
    servidor = criarApp().listen(0);
    await new Promise((r) => servidor.on('listening', r));
    base = `http://127.0.0.1:${servidor.address().port}/api`;
  });
  after(async () => { servidor.close(); await repositorios.encerrar(); });

  let tokenBruno;
  let tokenAna;

  it('25. GET /saude informa API e banco', async () => {
    const r = await chamar('GET', '/saude');
    assert.equal(r.status, 200);
    assert.equal(r.dados.banco.status, 'ok');
  });

  it('26. totem emite senha (POST /senhas) e valida o tipo', async () => {
    const r = await chamar('POST', '/senhas', { corpo: { tipo: 'sp' } });
    assert.equal(r.status, 201);
    assert.match(r.dados.numero, /^\d{6}-SP001$/);
    const inv = await chamar('POST', '/senhas', { corpo: { tipo: 'ZZ' } });
    assert.equal(inv.status, 400);
    assert.ok(inv.dados.erro);
    const json = await chamar('POST', '/senhas', { bruto: '{tipo:' });
    assert.equal(json.status, 400);
  });

  it('27. login e rotas protegidas (401 sem token, 403 sem perfil gestor)', async () => {
    assert.equal((await chamar('POST', '/atendimento/chamar-proxima')).status, 401);
    const errado = await chamar('POST', '/auth/login', { corpo: { login: 'bruno', senha: 'x', guiche: 2 } });
    assert.equal(errado.status, 401);
    const ok = await chamar('POST', '/auth/login', { corpo: { login: 'bruno', senha: 'senha123', guiche: 2 } });
    assert.equal(ok.status, 200);
    tokenBruno = ok.dados.token;
    assert.equal((await chamar('GET', '/gestao/usuarios', { token: tokenBruno })).status, 403);
    const gestor = await chamar('POST', '/auth/login', { corpo: { login: 'ana', senha: 'senha123', guiche: 1 } });
    tokenAna = gestor.dados.token;
    assert.equal((await chamar('GET', '/gestao/usuarios', { token: tokenAna })).status, 200);
  });

  it('28. fluxo do guiche: chamar, chamar novamente, iniciar, finalizar e painel', async () => {
    const c = await chamar('POST', '/atendimento/chamar-proxima', { token: tokenBruno });
    assert.equal(c.status, 200);
    assert.equal(c.dados.senha.estado, 'CHAMADA');
    assert.equal((await chamar('POST', '/atendimento/chamar-novamente', { token: tokenBruno })).dados.senha.estado, 'CHAMADA_NOVAMENTE');
    assert.equal((await chamar('POST', '/atendimento/iniciar', { token: tokenBruno })).dados.senha.estado, 'EM_ATENDIMENTO');
    assert.equal((await chamar('POST', '/atendimento/finalizar', { token: tokenBruno })).dados.senha.estado, 'ATENDIDA');
    const p = await chamar('GET', '/painel');
    assert.equal(p.dados.chamadas.length, 2);
    assert.equal(p.dados.chamadas[0].ultimaChamada, true);
    const vazio = await chamar('POST', '/atendimento/chamar-proxima', { token: tokenBruno });
    assert.equal(vazio.dados.senha, null);
  });

  it('29. gestor gera relatorio, simula dia e cadastra guiche', async () => {
    const hoje = new Date();
    const data = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
    const sim = await chamar('POST', '/gestao/simulacao', { token: tokenAna, corpo: { data, quantidade: 50, guiches: 2 } });
    assert.equal(sim.status, 201);
    const rel = await chamar('GET', `/gestao/relatorios?tipo=diario&data=${data}`, { token: tokenAna });
    assert.equal(rel.status, 200);
    assert.equal(rel.dados.totais.emitidas, 51);
    const g = await chamar('POST', '/gestao/guiches', { token: tokenAna, corpo: { numero: 9, descricao: 'Coleta' } });
    assert.equal(g.status, 201);
    assert.equal((await chamar('POST', '/gestao/guiches', { token: tokenAna, corpo: { numero: 9 } })).status, 409);
  });

  it('30. banco fora do ar: API continua respondendo com 503 e mensagem clara', async () => {
    await repositorios.encerrar();
    const r = await chamar('POST', '/senhas', { corpo: { tipo: 'SG' } });
    assert.equal(r.status, 503);
    assert.equal(r.dados.codigo, 'BANCO_INDISPONIVEL');
    const s = await chamar('GET', '/saude');
    assert.equal(s.status, 503);
    assert.equal(s.dados.api, 'ok');
  });

  it('31. rota inexistente devolve 404 em JSON', async () => {
    const r = await chamar('GET', '/nao-existe');
    assert.equal(r.status, 404);
  });
});
