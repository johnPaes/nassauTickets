import { useEffect, useMemo, useState } from 'react';

/**
 * Tabela generica com paginacao.
 * colunas: [{ campo, titulo, render?(linha), alinhar? }]
 */
export default function Tabela({ colunas, linhas, vazio = 'Nenhum registro.', porPagina = 15, legenda, chave = 'id' }) {
  const [pagina, setPagina] = useState(1);
  const [imprimindo, setImprimindo] = useState(false);

  // ao imprimir (ou salvar em PDF) mostra todas as linhas, sem paginacao
  useEffect(() => {
    const antes = () => setImprimindo(true);
    const depois = () => setImprimindo(false);
    window.addEventListener('beforeprint', antes);
    window.addEventListener('afterprint', depois);
    return () => {
      window.removeEventListener('beforeprint', antes);
      window.removeEventListener('afterprint', depois);
    };
  }, []);

  const total = Math.max(1, Math.ceil(linhas.length / porPagina));
  const atual = Math.min(pagina, total);
  const visiveis = useMemo(
    () => (imprimindo ? linhas : linhas.slice((atual - 1) * porPagina, atual * porPagina)),
    [linhas, atual, porPagina, imprimindo],
  );

  return (
    <div className="tabela">
      <div className="tabela__rolagem">
        <table>
          {legenda && <caption>{legenda}</caption>}
          <thead>
            <tr>{colunas.map((c) => <th key={c.campo || c.titulo} scope="col" style={{ textAlign: c.alinhar }}>{c.titulo}</th>)}</tr>
          </thead>
          <tbody>
            {visiveis.length === 0 ? (
              <tr><td colSpan={colunas.length} className="tabela__vazio">{vazio}</td></tr>
            ) : visiveis.map((linha, i) => (
              <tr key={linha[chave] ?? i}>
                {colunas.map((c) => (
                  <td key={c.campo || c.titulo} style={{ textAlign: c.alinhar }}>
                    {c.render ? c.render(linha) : linha[c.campo]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {total > 1 && (
        <div className="tabela__paginacao">
          <button type="button" className="botao botao--fantasma" onClick={() => setPagina(atual - 1)} disabled={atual === 1}>Anterior</button>
          <span>Página {atual} de {total} · {linhas.length} registros</span>
          <button type="button" className="botao botao--fantasma" onClick={() => setPagina(atual + 1)} disabled={atual === total}>Próxima</button>
        </div>
      )}
    </div>
  );
}
