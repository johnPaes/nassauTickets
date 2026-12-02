/**
 * Expediente de trabalho: chamadas das 07:00 as 17:00.
 * Ao final do expediente as senhas que ainda estao AGUARDANDO sao descartadas
 * (estado NAO_COMPARECEU, motivo DESCARTADA_FIM_EXPEDIENTE). Atendimentos ja
 * iniciados continuam ate o atendente finaliza-los.
 */
const config = require('../config/env');
const { repo } = require('../repositories');
const { agora } = require('../utils/relogio');
const { dataISO, dataHoraSQL, minutosDoDia } = require('../utils/datas');
const { erro } = require('../utils/erros');
const { mutexFila } = require('../utils/lock');
const { validarTransicao } = require('../models/estados');

function status(d = agora()) {
  const minutos = d.getHours() * 60 + d.getMinutes();
  const dentroDoHorario = minutos >= minutosDoDia(config.expediente.inicio)
    && minutos < minutosDoDia(config.expediente.fim);
  return {
    aberto: config.expediente.ignorar || dentroDoHorario,
    dentroDoHorario,
    ignorado: config.expediente.ignorar,
    inicio: config.expediente.inicio,
    fim: config.expediente.fim,
    agora: dataHoraSQL(d),
  };
}

function exigirAberto() {
  if (!status().aberto) {
    throw erro.conflito(
      `Fora do expediente. O atendimento funciona das ${config.expediente.inicio} às ${config.expediente.fim}.`,
      'FORA_EXPEDIENTE',
    );
  }
}

/** Descarta as senhas AGUARDANDO com data_ref <= dataRef. */
async function encerrar(dataRef = dataISO(agora()), usuarioId = null) {
  return mutexFila.executar(() => repo().transacao(async (tx) => {
    const quando = dataHoraSQL(agora());
    const pendentes = await tx.listarAguardandoAte(dataRef);
    for (const s of pendentes) {
      validarTransicao(s.estado, 'NAO_COMPARECEU');
      await tx.atualizarSenha(s.id, { estado: 'NAO_COMPARECEU', motivo_encerramento: 'DESCARTADA_FIM_EXPEDIENTE' });
      await tx.inserirHistorico({
        senha_id: s.id, estado_anterior: s.estado, estado_novo: 'NAO_COMPARECEU',
        usuario_id: usuarioId, guiche: null, ocorrido_em: quando,
      });
    }
    await tx.salvarControle(`expediente_encerrado:${dataRef}`, quando);
    return { data: dataRef, descartadas: pendentes.length };
  }));
}

/** Descarta sobras de dias anteriores (ex.: servidor desligado as 17h). */
async function descartarDiasAnteriores() {
  const ontem = agora();
  ontem.setDate(ontem.getDate() - 1);
  return encerrar(dataISO(ontem));
}

let agendador = null;

/** Verifica a cada 30s se chegou o fim do expediente. */
function iniciarAgendador() {
  const verificar = async () => {
    try {
      const d = agora();
      const hoje = dataISO(d);
      const minutos = d.getHours() * 60 + d.getMinutes();
      if (config.expediente.ignorar || minutos < minutosDoDia(config.expediente.fim)) return;
      if (await repo().obterControle(`expediente_encerrado:${hoje}`)) return;
      const r = await encerrar(hoje);
      console.log(`[expediente] Encerrado ${hoje}: ${r.descartadas} senha(s) descartada(s).`);
    } catch (e) {
      if (e.status !== 503) console.error('[expediente]', e.message);
    }
  };
  agendador = setInterval(verificar, 30000);
  agendador.unref();
  return verificar;
}

function pararAgendador() {
  if (agendador) clearInterval(agendador);
}

module.exports = { status, exigirAberto, encerrar, descartarDiasAnteriores, iniciarAgendador, pararAgendador };
