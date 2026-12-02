import { useEffect, useState } from 'react';
import CartaoSenha from '../components/CartaoSenha';
import StatusConexao from '../components/StatusConexao';
import Aviso from '../components/Aviso';
import CartaoIndicador from '../components/CartaoIndicador';
import { useAuth } from '../contexts/AuthContext';
import { usePolling } from '../hooks/usePolling';
import { useRelogio } from '../hooks/useRelogio';
import { api } from '../services/api';
import { TIPOS, hora } from '../utils/formatar';

function cronometro(inicio, agora) {
  if (!inicio) return '';
  const [d, h] = inicio.split(' ');
  const [a, m, dia] = d.split('-').map(Number);
  const [hh, mm, ss] = h.split(':').map(Number);
  const seg = Math.max(0, Math.floor((agora - new Date(a, m - 1, dia, hh, mm, ss)) / 1000));
  return `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}`;
}

/** Tela do guiche: os botoes aparecem conforme o estado da senha (renderizacao condicional). */
export default function Atendente() {
  const { usuario } = useAuth();
  const { dados, recarregar } = usePolling(api.situacao, 2000, { ativo: Boolean(usuario?.guiche) });
  const [mensagem, setMensagem] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const agora = useRelogio();

  useEffect(() => {
    if (!mensagem) return undefined;
    const id = setTimeout(() => setMensagem(null), 6000);
    return () => clearTimeout(id);
  }, [mensagem]);

  if (!usuario) {
    return (
      <main className="pagina pagina--estreita" id="conteudo">
        <div className="cartao">
          <h1>Área do atendente</h1>
          <p>Faça login para atender no guichê.</p>
          <a className="botao botao--primario" href="#/login">Entrar</a>
        </div>
      </main>
    );
  }
  if (!usuario.guiche) {
    return (
      <main className="pagina pagina--estreita" id="conteudo">
        <div className="cartao">
          <h1>Sem guichê selecionado</h1>
          <p>Você entrou apenas para a gestão. Para atender, saia e entre novamente escolhendo um guichê.</p>
          <a className="botao botao--primario" href="#/gestao">Ir para a Gestão</a>
        </div>
      </main>
    );
  }

  async function executar(acao, sucesso) {
    setOcupado(true);
    try {
      const r = await acao();
      if (r.abandonada) {
        setMensagem({ tipo: 'info', texto: `Senha ${r.abandonada.numero} registrada como "não compareceu".` });
      }
      if (r.senha === null) setMensagem({ tipo: 'info', texto: r.mensagem });
      else if (sucesso) setMensagem({ tipo: 'sucesso', texto: sucesso(r.senha) });
      await recarregar();
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: e.message });
    } finally {
      setOcupado(false);
    }
  }

  const senha = dados?.senhaAtual;
  const estado = senha?.estado;
  const fila = dados?.fila || { SP: 0, SE: 0, SG: 0, total: 0 };

  return (
    <main className="pagina atendente" id="conteudo">
      <StatusConexao />
      <div className="atendente__titulo">
        <h1>Guichê {usuario.guiche}</h1>
        {dados?.expediente && !dados.expediente.aberto && (
          <span className="etiqueta etiqueta--nao_compareceu">Fora do expediente</span>
        )}
      </div>
      {mensagem && <Aviso tipo={mensagem.tipo} aoFechar={() => setMensagem(null)}>{mensagem.texto}</Aviso>}

      <div className="atendente__grade">
        <section className="cartao atendente__senha" aria-live="polite">
          <h2>Senha em atendimento</h2>
          {senha ? (
            <>
              <CartaoSenha senha={senha} mostrarEstado destaque={estado === 'EM_ATENDIMENTO'} />
              <dl className="atendente__tempos">
                <div><dt>1ª chamada</dt><dd>{hora(senha.chamada1Em) || '—'}</dd></div>
                <div><dt>2ª chamada</dt><dd>{hora(senha.chamada2Em) || '—'}</dd></div>
                <div><dt>Início</dt><dd>{hora(senha.inicioEm) || '—'}</dd></div>
                {estado === 'EM_ATENDIMENTO' && (
                  <div><dt>Duração</dt><dd className="atendente__cronometro">{cronometro(senha.inicioEm, agora)}</dd></div>
                )}
              </dl>
            </>
          ) : (
            <p className="texto-suave">Nenhuma senha no guichê. Clique em “Chamar próxima”.</p>
          )}

          <div className="atendente__acoes">
            {!senha && (
              <button type="button" className="botao botao--primario botao--grande" disabled={ocupado}
                onClick={() => executar(api.chamarProxima, (s) => `Senha ${s.numero} chamada no painel.`)}>
                Chamar próxima
              </button>
            )}
            {(estado === 'CHAMADA' || estado === 'CHAMADA_NOVAMENTE') && (
              <button type="button" className="botao botao--sucesso botao--grande" disabled={ocupado}
                onClick={() => executar(api.iniciar, (s) => `Atendimento da senha ${s.numero} iniciado.`)}>
                Iniciar atendimento
              </button>
            )}
            {estado === 'CHAMADA' && (
              <button type="button" className="botao botao--secundario botao--grande" disabled={ocupado}
                onClick={() => executar(api.chamarNovamente, (s) => `Senha ${s.numero} chamada novamente (última chamada).`)}>
                Chamar novamente
              </button>
            )}
            {estado === 'CHAMADA_NOVAMENTE' && (
              <button type="button" className="botao botao--perigo botao--grande" disabled={ocupado}
                onClick={() => executar(api.naoCompareceu, (s) => `Senha ${s.numero} registrada como "não compareceu".`)}>
                Não compareceu
              </button>
            )}
            {estado === 'EM_ATENDIMENTO' && (
              <button type="button" className="botao botao--primario botao--grande" disabled={ocupado}
                onClick={() => executar(api.finalizar, (s) => `Atendimento da senha ${s.numero} finalizado.`)}>
                Finalizar atendimento
              </button>
            )}
          </div>
        </section>

        <section className="cartao">
          <h2>Fila de espera</h2>
          <ul className="atendente__fila">
            {['SP', 'SE', 'SG'].map((t) => (
              <li key={t} style={{ '--cor-tipo': TIPOS[t].cor }}>
                <b>{t}</b><span>{TIPOS[t].nome}</span><strong>{fila[t]}</strong>
              </li>
            ))}
          </ul>
          <p className="texto-suave">Ordem de chamada: SP → SE → SG, alternando prioridade a cada atendimento.</p>
          <div className="indicadores indicadores--compacto">
            <CartaoIndicador titulo="Aguardando" valor={fila.total} />
            <CartaoIndicador titulo="Meus atendimentos hoje" valor={dados?.meusAtendimentosHoje ?? 0} cor="var(--cor-sucesso)" />
            <CartaoIndicador titulo="Não compareceram" valor={dados?.meusNaoComparecimentosHoje ?? 0} cor="var(--cor-perigo)" />
          </div>
        </section>
      </div>
    </main>
  );
}
