/**
 * Cenarios de teste das regras de negocio.
 * Sao executados contra o repositorio em memoria (regras.test.js) e,
 * opcionalmente, contra um MySQL real (mysql.test.js).
 */
const { describe, it, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');

const config = require('../src/config/env');
const repositorios = require('../src/repositories');
const { popular } = require('../src/services/seedService');
const { definirAgora } = require('../src/utils/relogio');
const { ordemDePrioridade, escolherProxima } = require('../src/services/filaService');
const { podeTransitar, validarTransicao } = require('../src/models/estados');
const { sortearTM, geradorComSemente } = require('../src/utils/aleatorio');
const senhaService = require('../src/services/senhaService');
const atendimento = require('../src/services/atendimentoService');
const expediente = require('../src/services/expedienteService');
const authService = require('../src/services/authService');
const usuarioService = require('../src/services/usuarioService');
const relatorioService = require('../src/services/relatorioService');
const simulacao = require('../src/services/simulacaoService');

// atendentes "logados" (o objeto usuario e o mesmo que o middleware monta a partir do token)
const ana = { id: 1, nome: 'Ana Souza', perfil: 'GESTOR', guiche: 1 };
const bruno = { id: 2, nome: 'Bruno Lima', perfil: 'ATENDENTE', guiche: 2 };
const carla = { id: 3, nome: 'Carla Mendes', perfil: 'ATENDENTE', guiche: 3 };

async function bancoLimpo(driver) {
  await repositorios.encerrar();
  if (driver === 'mysql') {
    // apaga as tabelas para cada cenario comecar do zero
    const r = await repositorios.iniciar({ driver });
    for (const t of ['chamadas', 'historico_estados', 'senhas', 'sequencias', 'controle', 'guiches', 'usuarios']) {
      await r.q(`DELETE FROM ${t}`);
      await r.q(`ALTER TABLE ${t} AUTO_INCREMENT = 1`).catch(() => {}); // MySQL
    }
    await r.q('DELETE FROM sqlite_sequence').catch(() => {}); // simulador usado no desenvolvimento
    await repositorios.encerrar();
  }
  await repositorios.iniciar({ driver, aoConectar: popular });
  authService._limpar();
}

async function esperarErro(promessa, status, codigo) {
  await assert.rejects(promessa, (e) => {
    assert.equal(e.status, status, `status esperado ${status}, recebido ${e.status} (${e.message})`);
    if (codigo) assert.equal(e.codigo, codigo);
    return true;
  });
}

function executar(driver) {
  before(() => { config.expediente.ignorar = true; });
  after(async () => { definirAgora(null); await repositorios.encerrar(); });

  describe(`Regras de negocio [${driver}]`, () => {
    beforeEach(async () => {
      config.expediente.ignorar = true;
      definirAgora(new Date(2026, 11, 2, 9, 0, 0)); // 02/12/2026 09:00
      await bancoLimpo(driver);
    });

    it('1. ordem de prioridade: SP -> SE|SG -> SP', () => {
      assert.deepEqual(ordemDePrioridade(null), ['SP', 'SE', 'SG']);
      assert.deepEqual(ordemDePrioridade('SP'), ['SE', 'SG', 'SP']);
      assert.deepEqual(ordemDePrioridade('SE'), ['SP', 'SE', 'SG']);
      assert.deepEqual(ordemDePrioridade('SG'), ['SP', 'SE', 'SG']);
      const fila = [{ tipo: 'SG', n: 1 }, { tipo: 'SG', n: 2 }, { tipo: 'SP', n: 3 }];
      assert.equal(escolherProxima(fila, 'SP').n, 1, 'apos SP sem SE, vem a SG mais antiga');
    });

    it('2. numeracao YYMMDD-PPSQ com sequencia por tipo e reinicio diario', async () => {
      const a = await senhaService.emitir('SP');
      const b = await senhaService.emitir('SP');
      const c = await senhaService.emitir('SG');
      assert.equal(a.numero, '261202-SP001');
      assert.equal(b.numero, '261202-SP002');
      assert.equal(c.numero, '261202-SG001');
      assert.match(a.numero, /^\d{6}-(SP|SG|SE)\d{3}$/);
      definirAgora(new Date(2026, 11, 3, 8, 0, 0));
      const d = await senhaService.emitir('SP');
      assert.equal(d.numero, '261203-SP001', 'a sequencia reinicia no dia seguinte');
    });

    it('3. tipo de senha invalido e recusado', async () => {
      await esperarErro(senhaService.emitir('XX'), 400);
    });

    it('4. senha emitida entra na fila (EMITIDA -> AGUARDANDO) com historico', async () => {
      const s = await senhaService.emitir('SE');
      assert.equal(s.estado, 'AGUARDANDO');
      const h = await senhaService.historico(s.id);
      assert.deepEqual(h.historico.map((x) => x.estado_novo), ['EMITIDA', 'AGUARDANDO']);
    });

    it('5. alternancia de prioridade SP -> SE -> SP -> SG -> SG', async () => {
      for (const t of ['SG', 'SG', 'SE', 'SP', 'SP']) await senhaService.emitir(t);
      const chamados = [];
      for (let i = 0; i < 5; i += 1) {
        const r = await atendimento.chamarProxima(ana);
        chamados.push(r.senha.tipo);
        await atendimento.iniciar(ana);
        await atendimento.finalizar(ana);
      }
      assert.deepEqual(chamados, ['SP', 'SE', 'SP', 'SG', 'SG']);
    });

    it('6. sem SP na fila, SE e chamada antes de SG', async () => {
      await senhaService.emitir('SG');
      await senhaService.emitir('SE');
      const r = await atendimento.chamarProxima(bruno);
      assert.equal(r.senha.tipo, 'SE');
    });

    it('7. chamar novamente: CHAMADA -> CHAMADA_NOVAMENTE (maximo 2 chamadas)', async () => {
      await senhaService.emitir('SG');
      await atendimento.chamarProxima(ana);
      const r = await atendimento.chamarNovamente(ana);
      assert.equal(r.senha.estado, 'CHAMADA_NOVAMENTE');
      assert.ok(r.senha.chamada2Em);
      await esperarErro(atendimento.chamarNovamente(ana), 409, 'LIMITE_CHAMADAS');
      const painel = await atendimento.painel();
      assert.equal(painel.chamadas[0].ultimaChamada, true, 'painel recebe "Ultima chamada"');
    });

    it('8. "nao compareceu" so e aceito apos duas chamadas', async () => {
      await senhaService.emitir('SG');
      await atendimento.chamarProxima(ana);
      await esperarErro(atendimento.naoCompareceu(ana), 409, 'CHAMADA_PENDENTE');
      await atendimento.chamarNovamente(ana);
      const r = await atendimento.naoCompareceu(ana);
      assert.equal(r.senha.estado, 'NAO_COMPARECEU');
    });

    it('9. chamar a proxima apos 2 chamadas sem comparecimento abandona a senha', async () => {
      await senhaService.emitir('SG');
      await senhaService.emitir('SG');
      const primeira = await atendimento.chamarProxima(ana);
      await atendimento.chamarNovamente(ana);
      const r = await atendimento.chamarProxima(ana);
      assert.equal(r.abandonada.numero, primeira.senha.numero);
      assert.equal(r.abandonada.estado, 'NAO_COMPARECEU');
      assert.equal(r.senha.numero, '261202-SG002');
    });

    it('10. nao chama outra senha com atendimento em andamento', async () => {
      await senhaService.emitir('SG');
      await senhaService.emitir('SG');
      await atendimento.chamarProxima(ana);
      await atendimento.iniciar(ana);
      await esperarErro(atendimento.chamarProxima(ana), 409, 'ATENDIMENTO_EM_ANDAMENTO');
    });

    it('11. iniciar e finalizar registram horarios e estado ATENDIDA', async () => {
      await senhaService.emitir('SP');
      await atendimento.chamarProxima(bruno);
      definirAgora(new Date(2026, 11, 2, 9, 1, 0));
      const i = await atendimento.iniciar(bruno);
      assert.equal(i.senha.estado, 'EM_ATENDIMENTO');
      definirAgora(new Date(2026, 11, 2, 9, 16, 0));
      const f = await atendimento.finalizar(bruno);
      assert.equal(f.senha.estado, 'ATENDIDA');
      assert.equal(f.senha.inicioEm, '2026-12-02 09:01:00');
      assert.equal(f.senha.fimEm, '2026-12-02 09:16:00');
      const s = await atendimento.situacao(bruno);
      assert.equal(s.meusAtendimentosHoje, 1);
    });

    it('12. concorrencia: guiches chamando ao mesmo tempo recebem senhas diferentes', async () => {
      for (let i = 0; i < 6; i += 1) await senhaService.emitir(i % 2 ? 'SG' : 'SP');
      const extra = { id: 1, nome: 'Ana', perfil: 'GESTOR', guiche: 4 };
      const resultados = await Promise.all([ana, bruno, carla, extra].map((u) => atendimento.chamarProxima(u)));
      const numeros = resultados.map((r) => r.senha.numero);
      assert.equal(new Set(numeros).size, 4, `senhas repetidas: ${numeros}`);
      assert.deepEqual(resultados.map((r) => r.senha.guiche), [1, 2, 3, 4]);
    });

    it('13. painel mostra apenas as 5 ultimas chamadas e nunca a proxima senha', async () => {
      for (let i = 0; i < 8; i += 1) await senhaService.emitir('SG');
      for (let i = 0; i < 7; i += 1) {
        await atendimento.chamarProxima(ana);
        await atendimento.iniciar(ana);
        await atendimento.finalizar(ana);
      }
      const p = await atendimento.painel();
      assert.equal(p.chamadas.length, 5);
      assert.equal(p.chamadas[0].numero, '261202-SG007', 'a mais recente vem primeiro');
      assert.ok(!p.chamadas.some((c) => c.numero === '261202-SG008'), 'a proxima da fila nao aparece');
    });

    it('14. expediente 07h-17h: fora do horario nao emite nem chama', async () => {
      config.expediente.ignorar = false;
      definirAgora(new Date(2026, 11, 2, 6, 59, 0));
      await esperarErro(senhaService.emitir('SG'), 409, 'FORA_EXPEDIENTE');
      definirAgora(new Date(2026, 11, 2, 7, 0, 0));
      await senhaService.emitir('SG');
      definirAgora(new Date(2026, 11, 2, 17, 0, 0));
      await esperarErro(atendimento.chamarProxima(ana), 409, 'FORA_EXPEDIENTE');
      config.expediente.ignorar = true;
    });

    it('15. fim do expediente descarta a fila e preserva atendimento em andamento', async () => {
      for (const t of ['SG', 'SG', 'SE']) await senhaService.emitir(t);
      await atendimento.chamarProxima(ana);
      await atendimento.iniciar(ana);
      const r = await expediente.encerrar('2026-12-02');
      assert.equal(r.descartadas, 2);
      const sit = await atendimento.situacao(ana);
      assert.equal(sit.senhaAtual.estado, 'EM_ATENDIMENTO');
      assert.equal(sit.fila.total, 0);
      const f = await atendimento.finalizar(ana);
      assert.equal(f.senha.estado, 'ATENDIDA');
    });

    it('16. maquina de estados bloqueia transicoes invalidas', () => {
      assert.ok(podeTransitar('AGUARDANDO', 'CHAMADA'));
      assert.ok(podeTransitar('CHAMADA', 'EM_ATENDIMENTO'));
      assert.ok(!podeTransitar('AGUARDANDO', 'ATENDIDA'));
      assert.ok(!podeTransitar('ATENDIDA', 'CHAMADA'));
      assert.ok(!podeTransitar('CHAMADA', 'NAO_COMPARECEU'));
      assert.throws(() => validarTransicao('EMITIDA', 'ATENDIDA'), (e) => e.status === 409);
    });

    it('17. TM aleatorio respeita as faixas da especificacao', () => {
      const rnd = geradorComSemente(42);
      for (let i = 0; i < 2000; i += 1) {
        const sp = sortearTM('SP', rnd);
        const sg = sortearTM('SG', rnd);
        assert.ok(sp >= 10 && sp <= 20);
        assert.ok(sg >= 2 && sg <= 8);
      }
      const se = Array.from({ length: 10000 }, () => sortearTM('SE', rnd));
      assert.ok(se.every((v) => v === 1 || v === 5));
      const pct5 = se.filter((v) => v === 5).length / se.length;
      assert.ok(pct5 > 0.035 && pct5 < 0.065, `SE de 5 min deveria ser ~5%, foi ${pct5}`);
    });

    it('18. relatorio diario: quantitativos, detalhado, TM e auditoria', async () => {
      await senhaService.emitir('SP');
      await senhaService.emitir('SG');
      await senhaService.emitir('SE');
      await atendimento.chamarProxima(ana); // SP
      definirAgora(new Date(2026, 11, 2, 9, 2, 0));
      await atendimento.chamarNovamente(ana);
      await atendimento.iniciar(ana);
      definirAgora(new Date(2026, 11, 2, 9, 12, 0));
      await atendimento.finalizar(ana);
      await atendimento.chamarProxima(bruno); // SE
      await atendimento.chamarNovamente(bruno);
      await atendimento.naoCompareceu(bruno);

      const r = await relatorioService.gerar({ tipo: 'diario', data: '2026-12-02' });
      assert.equal(r.totais.emitidas, 3);
      assert.equal(r.totais.atendidas, 1);
      assert.equal(r.totais.naoCompareceu, 1);
      const sp = r.porTipo.find((t) => t.tipo === 'SP');
      assert.equal(sp.emitidas, 1);
      assert.equal(sp.atendidas, 1);
      assert.equal(sp.tmAtendimento, 10);
      const naoAtendida = r.detalhado.find((d) => d.tipo === 'SE');
      assert.equal(naoAtendida.atendimentoEm, '');
      assert.equal(naoAtendida.guiche, '');
      const aud = r.auditoria.find((x) => x.tipo === 'SP');
      assert.equal(aud.atendente, 'Ana Souza');
      assert.equal(aud.guiche, 1);
      assert.equal(aud.chamada1Em, '2026-12-02 09:00:00');
      assert.equal(aud.chamada2Em, '2026-12-02 09:02:00');
      assert.equal(aud.fimEm, '2026-12-02 09:12:00');
      assert.ok(r.desempenho.atendentes.length >= 1);
    });

    it('19. relatorio mensal agrega os dias e valida parametros', async () => {
      await senhaService.emitir('SG');
      definirAgora(new Date(2026, 11, 15, 10, 0, 0));
      await senhaService.emitir('SG');
      const r = await relatorioService.gerar({ tipo: 'mensal', mes: '2026-12' });
      assert.equal(r.totais.emitidas, 2);
      assert.equal(r.desempenho.porDia.length, 2);
      await esperarErro(relatorioService.gerar({ tipo: 'mensal', mes: '12-2026' }), 400);
      await esperarErro(relatorioService.gerar({ tipo: 'diario', data: 'ontem' }), 400);
    });

    it('20. simulacao de um dia: ~5% nao comparecem e as regras sao respeitadas', async () => {
      // estatistica do motor de simulacao (varios dias simulados)
      let chamadas = 0;
      let ausentes = 0;
      for (let semente = 1; semente <= 30; semente += 1) {
        const dia = simulacao.simularDia({
          data: '2026-12-01', guiches: [1, 2, 3, 4].map((numero) => ({ numero })), quantidade: 300,
          rnd: geradorComSemente(semente * 7919),
        });
        chamadas += dia.filter((s) => s.chamada1).length;
        ausentes += dia.filter((s) => s.motivo === 'NAO_COMPARECEU').length;
      }
      const pct = ausentes / chamadas;
      assert.ok(pct > 0.04 && pct < 0.06, `nao comparecimento ${pct}`);

      // simulacao gravada no banco
      const r = await simulacao.simular({ data: '2026-12-01', guiches: 4, quantidade: 300, semente: 7 });
      assert.equal(r.geradas, 300);
      const rel = await relatorioService.gerar({ tipo: 'diario', data: '2026-12-01' });
      assert.equal(rel.totais.emitidas, 300);
      assert.equal(rel.totais.atendidas + rel.totais.naoAtendidas, 300);
      const tmSP = rel.porTipo.find((t) => t.tipo === 'SP').tmAtendimento;
      assert.ok(tmSP > 12 && tmSP < 18, `TM SP ${tmSP}`);
      const tmSG = rel.porTipo.find((t) => t.tipo === 'SG').tmAtendimento;
      assert.ok(tmSG > 4 && tmSG < 6, `TM SG ${tmSG}`);
      const painel = await atendimento.painel();
      assert.equal(painel.chamadas.length, 0, 'simulacao nao aparece no painel');
      const limpo = await simulacao.limpar('2026-12-01');
      assert.equal(limpo.removidas, 300);
    });

    it('21. login: senha errada, bloqueio, guiche ocupado e gestor sem guiche', async () => {
      await esperarErro(authService.login({ login: 'bruno', senha: 'errada', guiche: 2 }), 401);
      const ok = await authService.login({ login: 'bruno', senha: 'senha123', guiche: 2 });
      assert.ok(ok.token);
      assert.equal(ok.usuario.guiche, 2);
      assert.equal(ok.usuario.senha_hash, undefined, 'hash nunca sai da API');
      await esperarErro(authService.login({ login: 'carla', senha: 'senha123', guiche: 2 }), 409, 'GUICHE_OCUPADO');
      await esperarErro(authService.login({ login: 'carla', senha: 'senha123' }), 400);
      const gestor = await authService.login({ login: 'ana', senha: 'senha123' });
      assert.equal(gestor.usuario.perfil, 'GESTOR');
      assert.equal(authService.autenticarToken(gestor.token).perfil, 'GESTOR');
      assert.equal(authService.autenticarToken(`${gestor.token}x`), null, 'token adulterado e recusado');
      for (let i = 0; i < 5; i += 1) await authService.login({ login: 'carla', senha: 'x', guiche: 3 }).catch(() => {});
      await esperarErro(authService.login({ login: 'carla', senha: 'senha123', guiche: 3 }), 429);
    });

    it('22. cadastro: gestor unico, login duplicado e inativacao', async () => {
      await esperarErro(usuarioService.criar({ nome: 'Outro Gestor', login: 'gestor2', senha: '123456', perfil: 'GESTOR' }), 409, 'GESTOR_UNICO');
      await esperarErro(usuarioService.criar({ nome: 'Bruno 2', login: 'bruno', senha: '123456' }), 409, 'LOGIN_DUPLICADO');
      const novo = await usuarioService.criar({ nome: 'Diego Alves', login: 'diego', senha: '123456' });
      assert.equal(novo.perfil, 'ATENDENTE');
      await usuarioService.atualizar(novo.id, { ativo: false }, ana);
      await esperarErro(authService.login({ login: 'diego', senha: '123456', guiche: 4 }), 401);
      await esperarErro(usuarioService.atualizar(1, { ativo: false }, ana), 409, 'AUTO_INATIVACAO');
    });

    it('23. limite diario de 999 senhas por tipo', async () => {
      for (let i = 0; i < 999; i += 1) await repositorios.repo().proximaSequencia('2026-12-02', 'SE');
      await esperarErro(senhaService.emitir('SE'), 409, 'LIMITE_DIARIO');
      const sg = await senhaService.emitir('SG');
      assert.equal(sg.numero, '261202-SG001', 'o rollback nao afeta outros tipos');
    });
  });
}

module.exports = { executar, bancoLimpo, esperarErro };
