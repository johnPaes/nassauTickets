import Cabecalho from './components/Cabecalho';
import Inicio from './pages/Inicio';
import Totem from './pages/Totem';
import Painel from './pages/Painel';
import Login from './pages/Login';
import Atendente from './pages/Atendente';
import Gestao from './pages/Gestao';
import NaoEncontrada from './pages/NaoEncontrada';
import { useRota } from './hooks/useRota';

const ROTAS = {
  '/': Inicio,
  '/totem': Totem,
  '/painel': Painel,
  '/login': Login,
  '/atendente': Atendente,
  '/gestao': Gestao,
};

// Totem e Painel sao telas de "quiosque": ocupam a tela inteira, sem menu
const TELA_CHEIA = ['/totem', '/painel'];

export default function App() {
  const rota = useRota();
  const Pagina = ROTAS[rota] || NaoEncontrada;
  const telaCheia = TELA_CHEIA.includes(rota);

  return (
    <>
      <a className="pular-conteudo" href="#conteudo" onClick={(e) => {
          e.preventDefault();
          const alvo = document.getElementById('conteudo');
          if (alvo) { alvo.setAttribute('tabindex', '-1'); alvo.focus(); }
        }}>
        Pular para o conteúdo
      </a>
      {!telaCheia && <Cabecalho rotaAtual={rota} />}
      <Pagina />
      {!telaCheia && (
        <footer className="rodape">
          nassauTickets · Sistema de Controle de Atendimento · UNINASSAU · Licença MIT
        </footer>
      )}
    </>
  );
}
