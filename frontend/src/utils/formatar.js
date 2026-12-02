/** Funcoes de formatacao reutilizadas pelas telas. */
export const TIPOS = {
  SP: { nome: 'Prioritária', descricao: 'Idosos, gestantes, PcD e lactantes', cor: 'var(--cor-sp)', falado: 'prioritária' },
  SE: { nome: 'Retirada de Exames', descricao: 'Buscar resultados de exames', cor: 'var(--cor-se)', falado: 'retirada de exames' },
  SG: { nome: 'Geral', descricao: 'Coleta e demais serviços', cor: 'var(--cor-sg)', falado: 'geral' },
};

export const ESTADOS = {
  EMITIDA: 'Emitida',
  AGUARDANDO: 'Aguardando',
  CHAMADA: 'Chamada',
  CHAMADA_NOVAMENTE: 'Chamada novamente',
  EM_ATENDIMENTO: 'Em atendimento',
  ATENDIDA: 'Atendida',
  NAO_COMPARECEU: 'Não compareceu',
};

const dois = (n) => String(n).padStart(2, '0');

/** 'AAAA-MM-DD HH:MM:SS' -> 'DD/MM/AAAA HH:MM' */
export function dataHora(valor, { segundos = false } = {}) {
  if (!valor) return '';
  const [d, h = ''] = String(valor).split(' ');
  const [a, m, dia] = d.split('-');
  return `${dia}/${m}/${a} ${segundos ? h : h.slice(0, 5)}`.trim();
}

export function hora(valor) {
  if (!valor) return '';
  return String(valor).split(' ')[1]?.slice(0, 5) || '';
}

export function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

export function mesAtual() {
  return hojeISO().slice(0, 7);
}

export function minutos(v) {
  return v === null || v === undefined ? '—' : `${String(v).replace('.', ',')} min`;
}

/** "261202-SP001" -> { prefixo: "261202", tipo: "SP", sequencia: "001" } */
export function partesSenha(numero = '') {
  const [prefixo, resto = ''] = numero.split('-');
  return { prefixo, tipo: resto.slice(0, 2), sequencia: resto.slice(2) };
}

/** Texto falado no painel: "Senha prioritária, S P 0 0 1. Guichê 2." */
export function textoChamada({ numero, tipo, guiche, ultimaChamada }) {
  const { sequencia } = partesSenha(numero);
  const letras = tipo.split('').join(' ');
  const digitos = sequencia.split('').join(' ');
  const inicio = ultimaChamada ? 'Última chamada! ' : '';
  return `${inicio}Senha ${TIPOS[tipo]?.falado || ''}, ${letras}, ${digitos}. Dirija-se ao guichê ${guiche}.`;
}

/** Gera e baixa um arquivo CSV (abre corretamente no Excel em portugues). */
export function baixarCSV(nomeArquivo, colunas, linhas) {
  const escapar = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const conteudo = [
    colunas.map((c) => escapar(c.titulo)).join(';'),
    ...linhas.map((l) => colunas.map((c) => escapar(c.csv ? c.csv(l) : l[c.campo])).join(';')),
  ].join('\r\n');
  const blob = new Blob([`\ufeff${conteudo}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  URL.revokeObjectURL(url);
}
