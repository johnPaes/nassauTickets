/** Botao grande do totem. props: tipo, titulo, descricao, cor, aoClicar, desabilitado */
export default function BotaoTipoSenha({ tipo, titulo, descricao, cor, aoClicar, desabilitado }) {
  return (
    <button
      type="button"
      className="botao-tipo"
      style={{ '--cor-tipo': cor }}
      onClick={() => aoClicar(tipo)}
      disabled={desabilitado}
    >
      <span className="botao-tipo__sigla" aria-hidden="true">{tipo}</span>
      <span className="botao-tipo__texto">
        <strong>{titulo}</strong>
        <small>{descricao}</small>
      </span>
    </button>
  );
}
