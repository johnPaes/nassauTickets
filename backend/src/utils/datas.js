/** Funcoes auxiliares de data/hora (sempre no horario local do servidor). */
const dois = (n) => String(n).padStart(2, '0');

/** 'YYYY-MM-DD' */
function dataISO(d) {
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** 'YYYY-MM-DD HH:MM:SS' (formato DATETIME do MySQL) */
function dataHoraSQL(d) {
  if (!d) return null;
  return `${dataISO(d)} ${dois(d.getHours())}:${dois(d.getMinutes())}:${dois(d.getSeconds())}`;
}

/** Converte 'YYYY-MM-DD HH:MM:SS' (ou Date) em Date local. */
function paraData(v) {
  if (v === null || v === undefined || v === '') return null;
  if (v instanceof Date) return v;
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) return new Date(v);
  return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
}

/** Prefixo YYMMDD usado na numeracao das senhas. */
function prefixoSenha(d) {
  return `${String(d.getFullYear()).slice(-2)}${dois(d.getMonth() + 1)}${dois(d.getDate())}`;
}

/** 'HH:MM' -> minutos desde a meia-noite */
function minutosDoDia(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
}

function diferencaMinutos(inicio, fim) {
  const a = paraData(inicio);
  const b = paraData(fim);
  if (!a || !b) return null;
  return (b.getTime() - a.getTime()) / 60000;
}

/** Primeiro e ultimo dia ('YYYY-MM-DD') de um mes 'YYYY-MM'. */
function limitesDoMes(mes) {
  const [ano, m] = mes.split('-').map(Number);
  const ultimo = new Date(ano, m, 0).getDate();
  return { inicio: `${ano}-${dois(m)}-01`, fim: `${ano}-${dois(m)}-${dois(ultimo)}` };
}

function validarDataISO(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !Number.isNaN(paraData(s).getTime());
}

function validarMes(s) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s || ''));
}

module.exports = {
  dataISO, dataHoraSQL, paraData, prefixoSenha, minutosDoDia,
  diferencaMinutos, limitesDoMes, validarDataISO, validarMes,
};
