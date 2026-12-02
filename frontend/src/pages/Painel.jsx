import { useEffect, useRef, useState } from 'react';
import Logo from '../components/Logo';
import CartaoSenha from '../components/CartaoSenha';
import StatusConexao from '../components/StatusConexao';
import { usePolling } from '../hooks/usePolling';
import { useFala } from '../hooks/useFala';
import { useRelogio } from '../hooks/useRelogio';
import { api } from '../services/api';
import { TIPOS, hora, textoChamada } from '../utils/formatar';

const CHAVE_CACHE = 'nassau.painel';

function lerCache() {
  try { return JSON.parse(localStorage.getItem(CHAVE_CACHE)); } catch { return null; }
}

/**
 * Painel de chamadas (TV da recepcao).
 * Exibe as 5 ultimas senhas chamadas - nunca a proxima da fila.
 * Se o backend cair, continua mostrando o ultimo estado conhecido (cache local).
 */
export default function Painel() {
  const { dados, erro } = usePolling(api.painel, 2000);
  const [cache, setCache] = useState(lerCache);
  const [piscar, setPiscar] = useState(false);
  const ultimoAnunciado = useRef(null);
  const fala = useFala();
  const agora = useRelogio();

  const painel = dados || cache;
  const chamadas = painel?.chamadas || [];
  const atual = chamadas[0];

  useEffect(() => {
    if (!dados) return;
    localStorage.setItem(CHAVE_CACHE, JSON.stringify(dados));
    setCache(dados);
  }, [dados]);

  const { falar } = fala;

  // anuncia (audio + destaque) cada nova chamada, inclusive o "Chamar novamente"
  useEffect(() => {
    if (!dados || !atual) return;
    if (ultimoAnunciado.current === null) {
      ultimoAnunciado.current = atual.id; // nao repete chamadas antigas ao abrir o painel
      return;
    }
    if (atual.id === ultimoAnunciado.current) return;
    ultimoAnunciado.current = atual.id;
    falar(textoChamada(atual));
    setPiscar(true);
  }, [dados, atual, falar]);

  useEffect(() => {
    if (!piscar) return undefined;
    const id = setTimeout(() => setPiscar(false), 4000);
    return () => clearTimeout(id);
  }, [piscar]);

  function telaCheia() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  }

  return (
    <main className="painel" id="conteudo">
      <header className="painel__topo">
        <a href="#/" aria-label="Voltar ao início"><Logo claro /></a>
        <span className="painel__titulo">Painel de Chamadas</span>
        <time className="painel__relogio" dateTime={agora.toISOString()}>
          {agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </time>
      </header>
      <StatusConexao detalhe={erro && cache ? `Última atualização: ${hora(cache.atualizadoEm)}.` : ''} />

      <section className="painel__conteudo">
        <div className={`painel__atual ${piscar ? 'painel__atual--nova' : ''}`} aria-live="assertive" aria-atomic="true">
          {atual ? (
            <>
              {atual.ultimaChamada && <span className="painel__ultima">ÚLTIMA CHAMADA</span>}
              <CartaoSenha senha={atual} guiche={atual.guiche} tamanho="grande" rotulo="Senha chamada" />
            </>
          ) : (
            <p className="painel__vazio">Aguardando a primeira chamada do dia...</p>
          )}
        </div>

        <aside className="painel__historico" aria-label="Últimas senhas chamadas">
          <h2>Últimas chamadas</h2>
          <ol>
            {chamadas.map((c, i) => (
              <li key={c.id} className={i === 0 ? 'painel__item--atual' : ''} style={{ '--cor-tipo': TIPOS[c.tipo]?.cor }}>
                <span className="painel__item-senha">{c.numero.split('-')[1]}</span>
                <span className="painel__item-guiche">Guichê {c.guiche}</span>
                <span className="painel__item-hora">{hora(c.chamadaEm)}{c.ultimaChamada ? ' · 2ª' : ''}</span>
              </li>
            ))}
          </ol>
        </aside>
      </section>

      <footer className="painel__rodape">
        <ul className="painel__legenda">
          {Object.entries(TIPOS).map(([sigla, t]) => (
            <li key={sigla} style={{ '--cor-tipo': t.cor }}><b>{sigla}</b> {t.nome}</li>
          ))}
        </ul>
        <div className="painel__controles">
          {fala.suportado && (
            fala.ativo
              ? <button type="button" className="botao botao--fantasma-claro" onClick={fala.desativar}>🔊 Som ativo</button>
              : <button type="button" className="botao botao--primario" onClick={fala.ativar}>🔈 Ativar som</button>
          )}
          <button type="button" className="botao botao--fantasma-claro" onClick={telaCheia}>⛶ Tela cheia</button>
        </div>
      </footer>
    </main>
  );
}
