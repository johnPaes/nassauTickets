import Logo from './Logo';
import { useAuth } from '../contexts/AuthContext';

const LINKS = [
  { rota: '/totem', rotulo: 'Totem' },
  { rota: '/painel', rotulo: 'Painel' },
  { rota: '/atendente', rotulo: 'Atendente' },
  { rota: '/gestao', rotulo: 'Gestão', somenteGestor: true },
];

export default function Cabecalho({ rotaAtual }) {
  const { usuario, sair, ehGestor } = useAuth();
  return (
    <header className="cabecalho">
      <a href="#/" className="cabecalho__marca" aria-label="Página inicial do nassauTickets">
        <Logo />
      </a>
      <nav aria-label="Navegação principal">
        <ul className="cabecalho__menu">
          {LINKS.filter((l) => !l.somenteGestor || ehGestor).map((l) => (
            <li key={l.rota}>
              <a href={`#${l.rota}`} aria-current={rotaAtual.startsWith(l.rota) ? 'page' : undefined}>{l.rotulo}</a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="cabecalho__usuario">
        {usuario ? (
          <>
            <span>
              <strong>{usuario.nome}</strong>
              <small>{usuario.guiche ? `Guichê ${usuario.guiche}` : 'Sem guichê'} · {usuario.perfil === 'GESTOR' ? 'Gestor' : 'Atendente'}</small>
            </span>
            <button type="button" className="botao botao--fantasma" onClick={sair}>Sair</button>
          </>
        ) : (
          <a className="botao botao--primario" href="#/login">Entrar</a>
        )}
      </div>
    </header>
  );
}
