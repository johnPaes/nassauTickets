import { useState } from 'react';
import Aviso from '../../components/Aviso';
import { usePolling } from '../../hooks/usePolling';
import { api } from '../../services/api';
import { hojeISO } from '../../utils/formatar';

/** Expediente e simulacao de um dia de atendimento. */
export default function Operacao() {
  const { dados: expediente } = usePolling(api.expediente, 10000);
  const [sim, setSim] = useState({ data: hojeISO(), guiches: 3, quantidade: 150 });
  const [mensagem, setMensagem] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  async function executar(acao, texto) {
    setOcupado(true);
    setMensagem(null);
    try {
      const r = await acao();
      setMensagem({ tipo: 'sucesso', texto: texto(r) });
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: e.message });
    } finally {
      setOcupado(false);
    }
  }

  const alterar = (e) => setSim({ ...sim, [e.target.name]: e.target.value });

  return (
    <div className="grade-2">
      {mensagem && <div className="grade-2__inteira"><Aviso tipo={mensagem.tipo} aoFechar={() => setMensagem(null)}>{mensagem.texto}</Aviso></div>}

      <section className="cartao">
        <h2>Expediente</h2>
        {expediente && (
          <ul className="lista-simples">
            <li>Horário: <strong>{expediente.inicio} às {expediente.fim}</strong></li>
            <li>Situação: <strong>{expediente.dentroDoHorario ? 'dentro do horário' : 'fora do horário'}</strong></li>
            <li>Emissão/chamada: <strong>{expediente.aberto ? 'liberadas' : 'bloqueadas'}</strong>
              {expediente.ignorado && ' (IGNORAR_EXPEDIENTE=true no .env)'}</li>
          </ul>
        )}
        <p className="texto-suave">
          Às {expediente?.fim || '17:00'} o sistema descarta automaticamente as senhas que ainda aguardam.
          Atendimentos já iniciados devem ser finalizados pelo atendente.
        </p>
        <button type="button" className="botao botao--perigo" disabled={ocupado}
          onClick={() => window.confirm('Descartar todas as senhas que ainda estão aguardando?')
            && executar(api.encerrarExpediente, (r) => `Expediente encerrado: ${r.descartadas} senha(s) descartada(s).`)}>
          Encerrar expediente agora
        </button>
      </section>

      <section className="cartao">
        <h2>Simular um dia de atendimento</h2>
        <p className="texto-suave">
          Gera senhas fictícias (marcadas como simuladas) aplicando as mesmas regras: prioridade SP → SE|SG,
          TM aleatório por tipo e 5% de não comparecimento. Útil para testar relatórios e desempenho.
        </p>
        <form className="formulario formulario--linha"
          onSubmit={(e) => {
            e.preventDefault();
            executar(() => api.simular({ ...sim, guiches: Number(sim.guiches), quantidade: Number(sim.quantidade) }),
              (r) => `Simulação de ${r.data}: ${r.geradas} senhas, ${r.atendidas} atendidas, ${r.naoCompareceu} não compareceram, ${r.descartadas} descartadas.`);
          }}>
          <label>Data<input type="date" name="data" value={sim.data} max={hojeISO()} onChange={alterar} required /></label>
          <label>Guichês<input type="number" name="guiches" min="1" max="10" value={sim.guiches} onChange={alterar} required /></label>
          <label>Senhas<input type="number" name="quantidade" min="1" max="900" value={sim.quantidade} onChange={alterar} required /></label>
          <button type="submit" className="botao botao--primario" disabled={ocupado}>Simular</button>
          <button type="button" className="botao botao--secundario" disabled={ocupado}
            onClick={() => executar(() => api.limparSimulacao(sim.data), (r) => `${r.removidas} senha(s) simulada(s) removida(s) de ${r.data}.`)}>
            Limpar simulação da data
          </button>
        </form>
      </section>
    </div>
  );
}
