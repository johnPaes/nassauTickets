/**
 * Emissao de senhas pelo totem (Agente Cliente, anonimo).
 * Numeracao: YYMMDD-PPSQ  ->  ex.: 261202-SP001
 */
const { repo } = require('../repositories');
const { agora } = require('../utils/relogio');
const { dataISO, dataHoraSQL, prefixoSenha } = require('../utils/datas');
const { erro } = require('../utils/erros');
const { mutexFila } = require('../utils/lock');
const { tipoValido, TIPOS } = require('../models/tiposSenha');
const { validarTransicao } = require('../models/estados');
const { senhaParaJSON } = require('../models/apresentacao');
const expediente = require('./expedienteService');

function montarNumero(data, tipo, sequencia) {
  return `${prefixoSenha(data)}-${tipo}${String(sequencia).padStart(3, '0')}`;
}

async function emitir(tipo) {
  if (!tipoValido(tipo)) {
    throw erro.requisicao('Tipo de senha inválido. Use SP (Prioritária), SG (Geral) ou SE (Exames).');
  }
  expediente.exigirAberto();

  return mutexFila.executar(() => repo().transacao(async (tx) => {
    const d = agora();
    const dataRef = dataISO(d);
    const quando = dataHoraSQL(d);

    const sequencia = await tx.proximaSequencia(dataRef, tipo);
    if (sequencia > 999) {
      throw erro.conflito(`Limite diário de 999 senhas do tipo ${tipo} atingido.`, 'LIMITE_DIARIO');
    }
    const numero = montarNumero(d, tipo, sequencia);

    const id = await tx.inserirSenha({
      numero, tipo, sequencia, data_ref: dataRef, estado: 'EMITIDA', emitida_em: quando, simulada: 0,
    });
    await tx.inserirHistorico({
      senha_id: id, estado_anterior: null, estado_novo: 'EMITIDA', ocorrido_em: quando,
    });

    // a senha entra imediatamente na fila
    validarTransicao('EMITIDA', 'AGUARDANDO');
    await tx.atualizarSenha(id, { estado: 'AGUARDANDO' });
    await tx.inserirHistorico({
      senha_id: id, estado_anterior: 'EMITIDA', estado_novo: 'AGUARDANDO', ocorrido_em: quando,
    });

    const fila = await tx.contarFila(dataRef);
    const senha = senhaParaJSON(await tx.obterSenha(id));
    return { ...senha, tipoNome: TIPOS[tipo].nome, aguardandoMesmoTipo: fila[tipo] };
  }));
}

async function historico(id) {
  const s = await repo().obterSenha(id);
  if (!s) throw erro.naoEncontrado('Senha não encontrada.');
  return { senha: senhaParaJSON(s), historico: await repo().listarHistorico(id) };
}

module.exports = { emitir, montarNumero, historico };
