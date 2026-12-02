import { TIPOS, ESTADOS, partesSenha, dataHora } from '../utils/formatar';

/**
 * Componente reutilizado no Totem, no Painel e na tela do Atendente.
 * props: senha {numero, tipo, estado...}, guiche, tamanho ('normal'|'grande'), mostrarEstado, destaque
 */
export default function CartaoSenha({ senha, guiche, tamanho = 'normal', mostrarEstado = false, destaque = false, rotulo }) {
  if (!senha) return null;
  const { tipo, sequencia } = partesSenha(senha.numero);
  const info = TIPOS[senha.tipo || tipo];
  return (
    <article
      className={`cartao-senha cartao-senha--${tamanho} ${destaque ? 'cartao-senha--destaque' : ''}`}
      style={{ '--cor-tipo': info?.cor }}
      aria-label={`Senha ${senha.numero}, ${info?.nome}${guiche ? `, guichê ${guiche}` : ''}`}
    >
      {rotulo && <span className="cartao-senha__rotulo">{rotulo}</span>}
      <span className="cartao-senha__tipo">{info?.nome}</span>
      <span className="cartao-senha__numero">
        <span className="cartao-senha__sigla">{tipo}</span>
        {sequencia}
      </span>
      <span className="cartao-senha__completo">{senha.numero}</span>
      {guiche && <span className="cartao-senha__guiche">Guichê <strong>{guiche}</strong></span>}
      {mostrarEstado && senha.estado && (
        <span className={`etiqueta etiqueta--${senha.estado.toLowerCase()}`}>{ESTADOS[senha.estado]}</span>
      )}
      {senha.emitidaEm && tamanho !== 'grande' && (
        <small className="cartao-senha__data">Emitida em {dataHora(senha.emitidaEm)}</small>
      )}
    </article>
  );
}
