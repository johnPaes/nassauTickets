import { useState } from 'react';
import Abas from '../components/Abas';
import StatusConexao from '../components/StatusConexao';
import { useAuth } from '../contexts/AuthContext';
import Operacao from './gestao/Operacao';
import Relatorios from './gestao/Relatorios';
import Atendentes from './gestao/Atendentes';
import Guiches from './gestao/Guiches';

const ABAS = [
  { id: 'relatorios', rotulo: 'Relatórios e desempenho' },
  { id: 'operacao', rotulo: 'Operação' },
  { id: 'atendentes', rotulo: 'Atendentes' },
  { id: 'guiches', rotulo: 'Guichês' },
];

/** Area do gestor: cadastros e relatorios. */
export default function Gestao() {
  const { usuario, ehGestor } = useAuth();
  const [aba, setAba] = useState('relatorios');

  if (!usuario || !ehGestor) {
    return (
      <main className="pagina pagina--estreita" id="conteudo">
        <div className="cartao">
          <h1>Acesso restrito</h1>
          <p>Esta área é exclusiva do atendente com perfil de <strong>gestor</strong>.</p>
          <a className="botao botao--primario" href="#/login">Entrar como gestor</a>
        </div>
      </main>
    );
  }

  return (
    <main className="pagina gestao" id="conteudo">
      <StatusConexao />
      <h1>Gestão</h1>
      <Abas abas={ABAS} ativa={aba} aoTrocar={setAba} />
      <div role="tabpanel">
        {aba === 'relatorios' && <Relatorios />}
        {aba === 'operacao' && <Operacao />}
        {aba === 'atendentes' && <Atendentes usuarioLogado={usuario} />}
        {aba === 'guiches' && <Guiches />}
      </div>
    </main>
  );
}
