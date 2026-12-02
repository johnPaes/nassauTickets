/**
 * Relatorios diario e mensal:
 *  - quantitativo geral de senhas emitidas e atendidas;
 *  - quantitativo de emitidas e atendidas por prioridade;
 *  - relatorio detalhado das senhas;
 *  - relatorio do TM (tempo medio de atendimento) por tipo;
 *  - relatorio de auditoria (atendente, guiche, 1a/2a chamada, inicio, fim);
 *  - indicadores de desempenho por atendente, guiche, hora e dia.
 */
const { repo } = require('../repositories');
const { erro } = require('../utils/erros');
const { agora } = require('../utils/relogio');
const {
  dataHoraSQL, diferencaMinutos, limitesDoMes, validarDataISO, validarMes, paraData,
} = require('../utils/datas');
const { TIPOS, CODIGOS } = require('../models/tiposSenha');
const { TM_REFERENCIA } = require('../utils/aleatorio');

const arred = (v) => (v === null || Number.isNaN(v) ? null : Math.round(v * 10) / 10);

function media(valores) {
  const v = valores.filter((x) => x !== null && x >= 0);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

const tmAtendimento = (s) => (s.inicio_em && s.fim_em ? diferencaMinutos(s.inicio_em, s.fim_em) : null);
const tmEspera = (s) => (s.chamada1_em ? diferencaMinutos(s.emitida_em, s.chamada1_em) : null);

function periodoDe({ tipo, data, mes }) {
  if (tipo === 'mensal') {
    if (!validarMes(mes)) throw erro.requisicao('Informe o mês no formato AAAA-MM.');
    const { inicio, fim } = limitesDoMes(mes);
    const [a, m] = mes.split('-');
    return { tipo, inicio, fim, rotulo: `${m}/${a}` };
  }
  if (!validarDataISO(data)) throw erro.requisicao('Informe a data no formato AAAA-MM-DD.');
  const [a, m, d] = data.split('-');
  return { tipo: 'diario', inicio: data, fim: data, rotulo: `${d}/${m}/${a}` };
}

function resumoPorTipo(senhas) {
  return CODIGOS.map((tipo) => {
    const doTipo = senhas.filter((s) => s.tipo === tipo);
    const atendidas = doTipo.filter((s) => s.estado === 'ATENDIDA');
    return {
      tipo,
      descricao: TIPOS[tipo].descricao,
      emitidas: doTipo.length,
      atendidas: atendidas.length,
      naoCompareceu: doTipo.filter((s) => s.motivo_encerramento === 'NAO_COMPARECEU').length,
      descartadas: doTipo.filter((s) => s.motivo_encerramento === 'DESCARTADA_FIM_EXPEDIENTE').length,
      tmAtendimento: arred(media(atendidas.map(tmAtendimento))),
      tmEspera: arred(media(doTipo.map(tmEspera))),
      tmReferencia: TM_REFERENCIA[tipo],
    };
  });
}

function desempenho(senhas, usuarios, periodo) {
  const nomes = new Map(usuarios.map((u) => [u.id, u.nome]));
  const chamadas = senhas.filter((s) => s.atendente_id);

  const porAtendente = new Map();
  for (const s of chamadas) {
    const id = s.atendente_id;
    if (!porAtendente.has(id)) porAtendente.set(id, []);
    porAtendente.get(id).push(s);
  }
  const atendentes = [...porAtendente.entries()].map(([id, lista]) => {
    const atendidas = lista.filter((s) => s.estado === 'ATENDIDA');
    const tempos = atendidas.map(tmAtendimento);
    const dentroMeta = atendidas.filter((s) => tmAtendimento(s) <= TM_REFERENCIA[s.tipo] * 1.2).length;
    return {
      id,
      nome: nomes.get(id) || `#${id}`,
      chamadas: lista.length,
      atendidas: atendidas.length,
      naoCompareceu: lista.filter((s) => s.motivo_encerramento === 'NAO_COMPARECEU').length,
      tmAtendimento: arred(media(tempos)),
      tempoTotalMin: arred(tempos.reduce((a, b) => a + (b || 0), 0)),
      pctDentroMeta: atendidas.length ? Math.round((dentroMeta / atendidas.length) * 100) : null,
    };
  }).sort((a, b) => b.atendidas - a.atendidas);

  const porGuiche = new Map();
  for (const s of chamadas) {
    if (!porGuiche.has(s.guiche)) porGuiche.set(s.guiche, []);
    porGuiche.get(s.guiche).push(s);
  }
  const guiches = [...porGuiche.entries()].map(([guiche, lista]) => {
    const atendidas = lista.filter((s) => s.estado === 'ATENDIDA');
    return {
      guiche: Number(guiche),
      atendidas: atendidas.length,
      naoCompareceu: lista.filter((s) => s.motivo_encerramento === 'NAO_COMPARECEU').length,
      tmAtendimento: arred(media(atendidas.map(tmAtendimento))),
    };
  }).sort((a, b) => a.guiche - b.guiche);

  const porHora = [];
  for (let h = 7; h <= 17; h += 1) {
    const hh = String(h).padStart(2, '0');
    porHora.push({
      hora: `${hh}h`,
      emitidas: senhas.filter((s) => paraData(s.emitida_em).getHours() === h).length,
      atendidas: senhas.filter((s) => s.fim_em && s.estado === 'ATENDIDA' && paraData(s.fim_em).getHours() === h).length,
    });
  }

  let porDia = [];
  if (periodo.tipo === 'mensal') {
    const dias = new Map();
    for (const s of senhas) {
      const d = String(s.data_ref).slice(0, 10);
      if (!dias.has(d)) dias.set(d, { dia: d, emitidas: 0, atendidas: 0 });
      dias.get(d).emitidas += 1;
      if (s.estado === 'ATENDIDA') dias.get(d).atendidas += 1;
    }
    porDia = [...dias.values()].sort((a, b) => a.dia.localeCompare(b.dia));
  }

  const atendidas = senhas.filter((s) => s.estado === 'ATENDIDA');
  const dentroMeta = atendidas.filter((s) => tmAtendimento(s) <= TM_REFERENCIA[s.tipo] * 1.2).length;
  const horasComAtendimento = porHora.filter((h) => h.atendidas > 0).length || 1;
  const finalizadas = senhas.filter((s) => s.motivo_encerramento || s.estado === 'ATENDIDA').length;

  return {
    atendentes,
    guiches,
    porHora,
    porDia,
    indicadores: {
      tmEsperaGeral: arred(media(senhas.map(tmEspera))),
      tmAtendimentoGeral: arred(media(atendidas.map(tmAtendimento))),
      pctDentroMetaTM: atendidas.length ? Math.round((dentroMeta / atendidas.length) * 100) : null,
      atendimentosPorHora: periodo.tipo === 'diario' ? arred(atendidas.length / horasComAtendimento) : null,
      taxaNaoComparecimento: finalizadas
        ? Math.round((senhas.filter((s) => s.motivo_encerramento === 'NAO_COMPARECEU').length / finalizadas) * 100)
        : null,
    },
  };
}

async function gerar({ tipo = 'diario', data, mes } = {}) {
  const periodo = periodoDe({ tipo, data, mes });
  const senhas = await repo().listarSenhasPeriodo(periodo.inicio, periodo.fim);
  const usuarios = await repo().listarUsuarios();
  const nomes = new Map(usuarios.map((u) => [u.id, u.nome]));

  const atendidas = senhas.filter((s) => s.estado === 'ATENDIDA');

  const detalhado = senhas.map((s) => {
    const foiAtendida = Boolean(s.inicio_em);
    return {
      numero: s.numero,
      tipo: s.tipo,
      emitidaEm: s.emitida_em,
      // para senhas nao atendidas os campos de atendimento ficam em branco
      atendimentoEm: foiAtendida ? s.inicio_em : '',
      finalizadaEm: foiAtendida ? (s.fim_em || '') : '',
      guiche: foiAtendida ? s.guiche : '',
      estado: s.estado,
      simulada: Boolean(Number(s.simulada)),
    };
  });

  const auditoria = senhas
    .filter((s) => s.chamada1_em)
    .map((s) => ({
      atendente: nomes.get(s.atendente_id) || '',
      guiche: s.guiche,
      numero: s.numero,
      tipo: s.tipo,
      chamada1Em: s.chamada1_em,
      chamada2Em: s.chamada2_em || '',
      inicioEm: s.inicio_em || '',
      fimEm: s.fim_em || '',
      estado: s.estado,
    }));

  const naoCompareceu = senhas.filter((s) => s.motivo_encerramento === 'NAO_COMPARECEU').length;
  const descartadas = senhas.filter((s) => s.motivo_encerramento === 'DESCARTADA_FIM_EXPEDIENTE').length;

  return {
    periodo,
    geradoEm: dataHoraSQL(agora()),
    totais: {
      emitidas: senhas.length,
      atendidas: atendidas.length,
      naoAtendidas: naoCompareceu + descartadas,
      naoCompareceu,
      descartadas,
      aguardando: senhas.filter((s) => s.estado === 'AGUARDANDO').length,
      emAndamento: senhas.filter((s) => ['CHAMADA', 'CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'].includes(s.estado)).length,
      tmAtendimentoGeral: arred(media(atendidas.map(tmAtendimento))),
    },
    porTipo: resumoPorTipo(senhas),
    detalhado,
    auditoria,
    desempenho: desempenho(senhas, usuarios, periodo),
  };
}

module.exports = { gerar, tmAtendimento, tmEspera };
