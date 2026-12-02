/**
 * Grafico de barras simples em CSS (sem bibliotecas).
 * dados: [{ rotulo, valores: { serie: numero } }], series: [{ chave, nome, cor }]
 */
export default function GraficoBarras({ titulo, dados, series }) {
  const maximo = Math.max(1, ...dados.flatMap((d) => series.map((s) => d.valores[s.chave] || 0)));
  return (
    <figure className="grafico">
      <figcaption>{titulo}</figcaption>
      <div className="grafico__legenda">
        {series.map((s) => <span key={s.chave}><i style={{ background: s.cor }} />{s.nome}</span>)}
      </div>
      <div className="grafico__area" role="img" aria-label={titulo}>
        {dados.map((d) => (
          <div className="grafico__grupo" key={d.rotulo}>
            <div className="grafico__barras">
              {series.map((s) => {
                const v = d.valores[s.chave] || 0;
                return (
                  <div
                    key={s.chave}
                    className="grafico__barra"
                    style={{ height: `${(v / maximo) * 100}%`, background: s.cor }}
                    title={`${s.nome}: ${v}`}
                  >
                    {v > 0 && <span>{v}</span>}
                  </div>
                );
              })}
            </div>
            <span className="grafico__rotulo">{d.rotulo}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}
