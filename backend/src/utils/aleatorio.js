/**
 * Geracao do Tempo Medio (TM) de atendimento conforme a especificacao:
 *  - SG: 5 min, variando 3 min para baixo ou para cima (distribuicao uniforme)
 *  - SP: 15 min, variando 5 min para baixo ou para cima (distribuicao uniforme)
 *  - SE: 1 min em 95% dos atendimentos e 5 min em 5% dos atendimentos
 */
const TM_REFERENCIA = { SP: 15, SG: 5, SE: 1.2 };

function uniforme(min, max, rnd = Math.random) {
  return min + (max - min) * rnd();
}

function sortearTM(tipo, rnd = Math.random) {
  switch (tipo) {
    case 'SP': return uniforme(10, 20, rnd);
    case 'SG': return uniforme(2, 8, rnd);
    case 'SE': return rnd() < 0.95 ? 1 : 5;
    default: throw new Error(`Tipo de senha inválido: ${tipo}`);
  }
}

/** Gerador pseudoaleatorio com semente (para simulacoes reproduziveis). */
function geradorComSemente(semente = Date.now()) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

module.exports = { TM_REFERENCIA, sortearTM, uniforme, geradorComSemente };
