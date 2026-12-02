import { useStatusConexao } from '../hooks/useStatusConexao';

/** Faixa de aviso exibida quando o backend ou o banco de dados falham. */
export default function StatusConexao({ detalhe }) {
  const status = useStatusConexao();
  if (status === 'online') return null;
  const texto = status === 'offline'
    ? 'Sem conexão com o servidor. Os dados exibidos podem estar desatualizados; o sistema tenta reconectar automaticamente.'
    : 'Banco de dados indisponível. As operações estão temporariamente suspensas; o sistema tenta reconectar automaticamente.';
  return (
    <div className={`status-conexao status-conexao--${status}`} role="alert">
      <span className="status-conexao__ponto" aria-hidden="true" />
      <span>{texto}{detalhe ? ` ${detalhe}` : ''}</span>
    </div>
  );
}
