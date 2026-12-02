/**
 * Simulacao de um dia de atendimento (07h-17h) usando as MESMAS regras
 * do sistema real: prioridade SP -> SE|SG, TM aleatorio por tipo,
 * 5% de nao comparecimento e descarte das sobras no fim do expediente.
 *
 * As senhas geradas ficam marcadas como "simuladas", nao aparecem no
 * painel e podem ser removidas a qualquer momento pela tela de Gestao.
 */
const { repo } = require('../repositories');
const { erro } = require('../utils/erros');
const { agora } = require('../utils/relogio');
const { dataISO, dataHoraSQL, paraData, validarDataISO, minutosDoDia } = require('../utils/datas');
const { mutexFila } = require('../utils/lock');
const { sortearTM, geradorComSemente } = require('../utils/aleatorio');
const { escolherProxima } = require('./filaService');
const { montarNumero } = require('./senhaService');
const config = require('../config/env');

const MIN = 60000;
const PROB_NAO_COMPARECER = 0.05;
const DISTRIBUICAO_TIPOS = [['SG', 0.55], ['SE', 0.25], ['SP', 0.2]];

function sortearTipo(rnd) {
  const r = rnd();
  let acumulado = 0;
  for (const [tipo, p] of DISTRIBUICAO_TIPOS) {
    acumulado += p;
    if (r < acumulado) return tipo;
  }
  return 'SG';
}

/** Motor da simulacao (puro, sem banco) - tambem usado nos testes. */
function simularDia({ data, guiches, quantidade, rnd }) {
  const inicio = paraData(`${data} ${config.expediente.inicio}:00`).getTime();
  const fim = paraData(`${data} ${config.expediente.fim}:00`).getTime();
  const ultimaChegada = fim - 30 * MIN;

  const senhas = Array.from({ length: quantidade }, () => ({
    tipo: sortearTipo(rnd),
    emitida: inicio + rnd() * (ultimaChegada - inicio),
  })).sort((a, b) => a.emitida - b.emitida);

  const livreEm = guiches.map((g) => ({ ...g, livre: inicio }));
  const aguardando = [];
  let proximaChegada = 0;
  let ultimoTipo = null;

  for (;;) {
    livreEm.sort((a, b) => a.livre - b.livre || a.numero - b.numero);
    const guiche = livreEm[0];
    let t = guiche.livre;
    if (t >= fim) break;

    while (proximaChegada < senhas.length && senhas[proximaChegada].emitida <= t) {
      aguardando.push(senhas[proximaChegada]);
      proximaChegada += 1;
    }
    if (!aguardando.length) {
      if (proximaChegada >= senhas.length) break;
      guiche.livre = senhas[proximaChegada].emitida; // guiche ocioso ate a proxima chegada
      continue;
    }

    const s = escolherProxima(aguardando, ultimoTipo);
    aguardando.splice(aguardando.indexOf(s), 1);
    ultimoTipo = s.tipo;
    s.guiche = guiche.numero;
    s.atendente_id = guiche.atendenteId;
    s.chamada1 = t;

    if (rnd() < PROB_NAO_COMPARECER) {
      s.chamada2 = t + 1 * MIN;
      s.estado = 'NAO_COMPARECEU';
      s.motivo = 'NAO_COMPARECEU';
      t += 2 * MIN;
    } else {
      s.inicio = t + 0.5 * MIN; // deslocamento ate o guiche
      s.fim = s.inicio + sortearTM(s.tipo, rnd) * MIN;
      s.estado = 'ATENDIDA';
      t = s.fim;
    }
    guiche.livre = t;
  }
  // o que sobrou na fila no fim do expediente e descartado
  for (const s of senhas) {
    if (!s.estado) {
      s.estado = 'NAO_COMPARECEU';
      s.motivo = 'DESCARTADA_FIM_EXPEDIENTE';
    }
  }
  return senhas;
}

async function simular({ data = dataISO(agora()), guiches = 3, quantidade = 150, semente } = {}) {
  if (!validarDataISO(data)) throw erro.requisicao('Data inválida (use AAAA-MM-DD).');
  if (data > dataISO(agora())) throw erro.requisicao('Não é possível simular datas futuras.');
  const nGuiches = Number(guiches);
  const qtd = Number(quantidade);
  if (!Number.isInteger(nGuiches) || nGuiches < 1 || nGuiches > 10) throw erro.requisicao('Guichês: informe de 1 a 10.');
  if (!Number.isInteger(qtd) || qtd < 1 || qtd > 900) throw erro.requisicao('Quantidade: informe de 1 a 900 senhas.');
  if (minutosDoDia(config.expediente.fim) <= minutosDoDia(config.expediente.inicio)) {
    throw erro.requisicao('Expediente configurado de forma inválida.');
  }

  const usuarios = (await repo().listarUsuarios()).filter((u) => Number(u.ativo));
  const cadastrados = (await repo().listarGuiches()).filter((g) => Number(g.ativo)).map((g) => Number(g.numero));
  const numeros = cadastrados.length >= nGuiches
    ? cadastrados.slice(0, nGuiches)
    : Array.from({ length: nGuiches }, (_, i) => i + 1);
  const mesas = numeros.map((numero, i) => ({
    numero,
    atendenteId: usuarios.length ? usuarios[i % usuarios.length].id : null,
  }));

  const rnd = geradorComSemente(semente !== undefined ? Number(semente) : Date.now());
  const resultado = simularDia({ data, guiches: mesas, quantidade: qtd, rnd });
  const dia = paraData(data);
  const h = (ms) => (ms ? dataHoraSQL(new Date(Math.round(ms / 1000) * 1000)) : null);

  return mutexFila.executar(() => repo().transacao(async (tx) => {
    let geradas = 0;
    for (const s of resultado) {
      const sequencia = await tx.proximaSequencia(data, s.tipo);
      if (sequencia > 999) continue;
      await tx.inserirSenha({
        numero: montarNumero(dia, s.tipo, sequencia),
        tipo: s.tipo,
        sequencia,
        data_ref: data,
        estado: s.estado,
        emitida_em: h(s.emitida),
        chamada1_em: h(s.chamada1),
        chamada2_em: h(s.chamada2),
        inicio_em: h(s.inicio),
        fim_em: h(s.fim),
        guiche: s.guiche || null,
        atendente_id: s.atendente_id || null,
        motivo_encerramento: s.motivo || null,
        simulada: 1,
      });
      geradas += 1;
    }
    return {
      data,
      guiches: mesas.map((m) => m.numero),
      geradas,
      atendidas: resultado.filter((s) => s.estado === 'ATENDIDA').length,
      naoCompareceu: resultado.filter((s) => s.motivo === 'NAO_COMPARECEU').length,
      descartadas: resultado.filter((s) => s.motivo === 'DESCARTADA_FIM_EXPEDIENTE').length,
    };
  }));
}

async function limpar(data) {
  if (!validarDataISO(data)) throw erro.requisicao('Data inválida (use AAAA-MM-DD).');
  const removidas = await mutexFila.executar(() => repo().transacao((tx) => tx.removerSimuladas(data)));
  return { data, removidas };
}

module.exports = { simular, limpar, simularDia, sortearTipo };
