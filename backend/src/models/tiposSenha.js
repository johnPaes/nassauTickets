/** Tipos de senha do laboratorio. */
const TIPOS = {
  SP: { codigo: 'SP', nome: 'Prioritária', descricao: 'Senha Prioritária', falado: 'prioritária' },
  SE: { codigo: 'SE', nome: 'Exames', descricao: 'Retirada de Exames', falado: 'retirada de exames' },
  SG: { codigo: 'SG', nome: 'Geral', descricao: 'Senha Geral', falado: 'geral' },
};

const CODIGOS = Object.keys(TIPOS);

function tipoValido(tipo) {
  return CODIGOS.includes(tipo);
}

module.exports = { TIPOS, CODIGOS, tipoValido };
