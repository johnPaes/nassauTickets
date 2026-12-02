/**
 * Operacoes do Agente Atendente no guiche:
 * chamar proxima, chamar novamente, iniciar, finalizar e "nao compareceu".
 */
const { repo } = require('../repositories');
const { agora } = require('../utils/relogio');
const { dataISO, dataHoraSQL } = require('../utils/datas');
const { erro } = require('../utils/erros');
const { mutexFila } = require('../utils/lock');
const { validarTransicao } = require('../models/estados');
const { senhaParaJSON } = require('../models/apresentacao');
const { ordemDePrioridade } = require('./filaService');
const expediente = require('./expedienteService');

const hoje = () => dataISO(agora());

function exigirGuiche(usuario) {
  if (!usuario || !usuario.guiche) {
    throw erro.requisicao('Entre no sistema informando um guichê para poder atender.', 'SEM_GUICHE');
  }
}

/** Aplica uma transicao da maquina de estados e grava o historico (auditoria). */
async function transitar(tx, senha, para, campos, usuario) {
  validarTransicao(senha.estado, para);
  await tx.atualizarSenha(senha.id, { estado: para, ...campos });
  await tx.inserirHistorico({
    senha_id: senha.id,
    estado_anterior: senha.estado,
    estado_novo: para,
    usuario_id: usuario ? usuario.id : null,
    guiche: usuario ? usuario.guiche : null,
    ocorrido_em: dataHoraSQL(agora()),
  });
  return { ...senha, estado: para, ...campos };
}

/** Executa uma operacao do guiche em fila (mutex) e dentro de transacao. */
async function operar(usuario, fn) {
  exigirGuiche(usuario);
  return mutexFila.executar(() => repo().transacao(async (tx) => {
    const atual = await tx.senhaEmAndamentoDoGuiche(usuario.guiche);
    return fn(tx, atual);
  }));
}

async function chamarProxima(usuario) {
  exigirGuiche(usuario);
  expediente.exigirAberto();
  return operar(usuario, async (tx, atual) => {
    let abandonada = null;
    if (atual) {
      if (atual.estado === 'EM_ATENDIMENTO') {
        throw erro.conflito(`Finalize o atendimento da senha ${atual.numero} antes de chamar a próxima.`, 'ATENDIMENTO_EM_ANDAMENTO');
      }
      if (atual.estado === 'CHAMADA') {
        throw erro.conflito(`A senha ${atual.numero} foi chamada apenas uma vez. Use "Chamar novamente" ou inicie o atendimento.`, 'CHAMADA_PENDENTE');
      }
      // CHAMADA_NOVAMENTE: chamada duas vezes e o cliente nao veio -> abandonada
      abandonada = await transitar(tx, atual, 'NAO_COMPARECEU', { motivo_encerramento: 'NAO_COMPARECEU' }, usuario);
    }

    const dataRef = hoje();
    const chaveUltimo = `ultimo_tipo:${dataRef}`;
    const ultimoTipo = await tx.obterControle(chaveUltimo);

    let proxima = null;
    for (const tipo of ordemDePrioridade(ultimoTipo)) {
      proxima = await tx.primeiraAguardando(dataRef, tipo);
      if (proxima) break;
    }
    if (!proxima) {
      return { senha: null, abandonada: senhaParaJSON(abandonada), mensagem: 'Não há senhas aguardando no momento.' };
    }

    const quando = dataHoraSQL(agora());
    const chamada = await transitar(tx, proxima, 'CHAMADA',
      { chamada1_em: quando, guiche: usuario.guiche, atendente_id: usuario.id }, usuario);
    await tx.inserirChamada({
      senha_id: proxima.id, numero: proxima.numero, tipo: proxima.tipo,
      guiche: usuario.guiche, ultima_chamada: 0, chamada_em: quando,
    });
    await tx.salvarControle(chaveUltimo, proxima.tipo);
    return { senha: senhaParaJSON(chamada), abandonada: senhaParaJSON(abandonada) };
  });
}

async function chamarNovamente(usuario) {
  return operar(usuario, async (tx, atual) => {
    if (!atual) throw erro.conflito('Nenhuma senha chamada neste guichê.', 'SEM_SENHA');
    if (atual.estado === 'CHAMADA_NOVAMENTE') {
      throw erro.conflito(`A senha ${atual.numero} já foi chamada duas vezes. Inicie o atendimento ou marque "Não compareceu".`, 'LIMITE_CHAMADAS');
    }
    if (atual.estado !== 'CHAMADA') {
      throw erro.conflito('Só é possível chamar novamente uma senha que ainda não iniciou atendimento.', 'TRANSICAO_INVALIDA');
    }
    const quando = dataHoraSQL(agora());
    const s = await transitar(tx, atual, 'CHAMADA_NOVAMENTE', { chamada2_em: quando }, usuario);
    await tx.inserirChamada({
      senha_id: atual.id, numero: atual.numero, tipo: atual.tipo,
      guiche: usuario.guiche, ultima_chamada: 1, chamada_em: quando,
    });
    return { senha: senhaParaJSON(s) };
  });
}

async function iniciar(usuario) {
  return operar(usuario, async (tx, atual) => {
    if (!atual || !['CHAMADA', 'CHAMADA_NOVAMENTE'].includes(atual.estado)) {
      throw erro.conflito('Chame uma senha antes de iniciar o atendimento.', 'SEM_SENHA');
    }
    const s = await transitar(tx, atual, 'EM_ATENDIMENTO', { inicio_em: dataHoraSQL(agora()) }, usuario);
    return { senha: senhaParaJSON(s) };
  });
}

async function finalizar(usuario) {
  return operar(usuario, async (tx, atual) => {
    if (!atual || atual.estado !== 'EM_ATENDIMENTO') {
      throw erro.conflito('Não há atendimento em andamento neste guichê.', 'SEM_ATENDIMENTO');
    }
    const s = await transitar(tx, atual, 'ATENDIDA', { fim_em: dataHoraSQL(agora()) }, usuario);
    return { senha: senhaParaJSON(s) };
  });
}

async function naoCompareceu(usuario) {
  return operar(usuario, async (tx, atual) => {
    if (!atual) throw erro.conflito('Nenhuma senha chamada neste guichê.', 'SEM_SENHA');
    if (atual.estado === 'CHAMADA') {
      throw erro.conflito('A senha precisa ser chamada duas vezes antes de ser considerada abandonada. Use "Chamar novamente".', 'CHAMADA_PENDENTE');
    }
    if (atual.estado !== 'CHAMADA_NOVAMENTE') {
      throw erro.conflito('O atendimento já foi iniciado; finalize-o.', 'TRANSICAO_INVALIDA');
    }
    const s = await transitar(tx, atual, 'NAO_COMPARECEU', { motivo_encerramento: 'NAO_COMPARECEU' }, usuario);
    return { senha: senhaParaJSON(s) };
  });
}

/** Situacao do guiche do usuario logado (tela do atendente). */
async function situacao(usuario) {
  const r = repo();
  const dataRef = hoje();
  const atual = usuario.guiche ? await r.senhaEmAndamentoDoGuiche(usuario.guiche) : null;
  const fila = await r.contarFila(dataRef);
  const doDia = await r.listarSenhasPeriodo(dataRef, dataRef);
  const meus = doDia.filter((s) => s.atendente_id === usuario.id && !s.simulada);
  return {
    guiche: usuario.guiche,
    senhaAtual: senhaParaJSON(atual),
    fila: { ...fila, total: fila.SP + fila.SE + fila.SG },
    meusAtendimentosHoje: meus.filter((s) => s.estado === 'ATENDIDA').length,
    meusNaoComparecimentosHoje: meus.filter((s) => s.motivo_encerramento === 'NAO_COMPARECEU').length,
    expediente: expediente.status(),
  };
}

/** Dados do painel: somente as 5 ultimas chamadas (nunca a proxima senha). */
async function painel() {
  const ultimas = await repo().ultimasChamadas(5);
  return {
    chamadas: ultimas.map((c) => ({
      id: c.id,
      numero: c.numero,
      tipo: c.tipo,
      guiche: Number(c.guiche),
      ultimaChamada: Boolean(Number(c.ultima_chamada)),
      chamadaEm: c.chamada_em,
    })),
    expediente: expediente.status(),
    atualizadoEm: dataHoraSQL(agora()),
  };
}

module.exports = { chamarProxima, chamarNovamente, iniciar, finalizar, naoCompareceu, situacao, painel };
