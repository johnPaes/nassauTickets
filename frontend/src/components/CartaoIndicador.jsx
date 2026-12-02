export default function CartaoIndicador({ titulo, valor, detalhe, cor }) {
  return (
    <div className="indicador" style={{ '--cor-indicador': cor }}>
      <span className="indicador__titulo">{titulo}</span>
      <strong className="indicador__valor">{valor ?? '—'}</strong>
      {detalhe && <small className="indicador__detalhe">{detalhe}</small>}
    </div>
  );
}
