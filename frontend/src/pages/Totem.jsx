import { useEffect, useState } from 'react';
import Logo from '../components/Logo';
import BotaoTipoSenha from '../components/BotaoTipoSenha';
import CartaoSenha from '../components/CartaoSenha';
import StatusConexao from '../components/StatusConexao';
import Aviso from '../components/Aviso';
import { usePolling } from '../hooks/usePolling';
import { useStatusConexao } from '../hooks/useStatusConexao';
import { api } from '../services/api';
import { TIPOS } from '../utils/formatar';

const TEMPO_EXIBICAO_S = 10;

/** Totem de autoatendimento: o Agente Cliente emite a senha de forma anonima. */
export default function Totem() {
  const [senha, setSenha] = useState(null);
  const [emitindo, setEmitindo] = useState(false);
  const [erro, setErro] = useState('');
  const [segundos, setSegundos] = useState(TEMPO_EXIBICAO_S);
  const { dados: expediente } = usePolling(api.expediente, 15000);
  const conexao = useStatusConexao();

  // volta para a tela inicial do totem depois de alguns segundos
  useEffect(() => {
    if (!senha) return undefined;
    setSegundos(TEMPO_EXIBICAO_S);
    const id = setInterval(() => setSegundos((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [senha]);

  useEffect(() => {
    if (senha && segundos <= 0) setSenha(null);
  }, [senha, segundos]);

  async function emitir(tipo) {
    setEmitindo(true);
    setErro('');
    try {
      setSenha(await api.emitirSenha(tipo));
    } catch (e) {
      setErro(e.message);
    } finally {
      setEmitindo(false);
    }
  }

  const fechado = expediente && !expediente.aberto;
  const indisponivel = conexao !== 'online';

  return (
    <main className="totem" id="conteudo">
      <header className="totem__topo">
        <a href="#/" aria-label="Voltar ao início"><Logo claro /></a>
        <span>Bem-vindo(a)! Toque no tipo de atendimento.</span>
      </header>
      <StatusConexao />

      {senha ? (
        <section className="totem__resultado" aria-live="assertive">
          <h1>Sua senha</h1>
          <CartaoSenha senha={senha} tamanho="grande" />
          <p className="totem__instrucao">
            Aguarde ser chamado(a) no painel. Senhas do tipo {TIPOS[senha.tipo].nome} aguardando: <strong>{senha.aguardandoMesmoTipo}</strong>
          </p>
          <div className="totem__acoes">
            <button type="button" className="botao botao--secundario" onClick={() => window.print()}>Imprimir</button>
            <button type="button" className="botao botao--primario" onClick={() => setSenha(null)}>Concluir ({segundos}s)</button>
          </div>
        </section>
      ) : (
        <section className="totem__opcoes" aria-label="Tipos de senha">
          {fechado && (
            <Aviso tipo="info">
              Atendimento encerrado. Horário de funcionamento: {expediente.inicio} às {expediente.fim}.
            </Aviso>
          )}
          {indisponivel && (
            <Aviso tipo="erro">Totem temporariamente indisponível. Por favor, dirija-se à recepção.</Aviso>
          )}
          <Aviso tipo="erro" aoFechar={() => setErro('')}>{erro}</Aviso>
          {['SP', 'SE', 'SG'].map((tipo) => (
            <BotaoTipoSenha
              key={tipo}
              tipo={tipo}
              titulo={TIPOS[tipo].nome}
              descricao={TIPOS[tipo].descricao}
              cor={TIPOS[tipo].cor}
              aoClicar={emitir}
              desabilitado={emitindo || fechado || indisponivel}
            />
          ))}
          <p className="totem__lgpd">
            Nenhum dado pessoal é solicitado para emitir a senha (LGPD).
          </p>
        </section>
      )}
    </main>
  );
}
