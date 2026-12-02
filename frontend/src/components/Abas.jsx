/** Abas acessiveis (role="tablist"). */
export default function Abas({ abas, ativa, aoTrocar }) {
  return (
    <div className="abas" role="tablist">
      {abas.map((a) => (
        <button
          key={a.id}
          type="button"
          role="tab"
          aria-selected={ativa === a.id}
          className={`abas__item ${ativa === a.id ? 'abas__item--ativa' : ''}`}
          onClick={() => aoTrocar(a.id)}
        >
          {a.rotulo}
        </button>
      ))}
    </div>
  );
}
