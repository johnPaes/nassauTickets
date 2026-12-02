import Logo from '../components/Logo';
import { usePolling } from '../hooks/usePolling';
import { api } from '../services/api';

const MODULOS = [
  { rota: '/totem', titulo: 'Totem', texto: 'Cliente retira a senha: Prioritária, Geral ou Retirada de Exames.', icone: '🎫' },
  { rota: '/painel', titulo: 'Painel de chamadas', texto: 'TV da recepção com as 5 últimas senhas chamadas e áudio.', icone: '📺' },
  { rota: '/atendente', titulo: 'Atendente', texto: 'Guichê: chamar, chamar novamente, iniciar e finalizar atendimentos.', icone: '🧑‍⚕️' },
  { rota: '/gestao', titulo: 'Gestão', texto: 'Relatórios diário e mensal, desempenho, auditoria e cadastros.', icone: '📊' },
];

export default function Inicio() {
  const { dados: saude } = usePolling(api.saude, 10000);
  return (
    <main className="pagina inicio" id="conteudo">
      <section className="inicio__destaque">
        <Logo tamanho={72} />
        <h1>Sistema de Controle de Atendimento</h1>
        <p>Laboratório de Análises Clínicas · UNINASSAU</p>
        {saude && (
          <p className="inicio__status">
            <span className={`ponto ${saude.banco?.status === 'ok' ? 'ponto--ok' : 'ponto--erro'}`} aria-hidden="true" />
            API {saude.api} · Banco {saude.banco?.driver} ({saude.banco?.status}) ·
            Expediente {saude.expediente?.inicio}–{saude.expediente?.fim}
            {saude.expediente?.ignorado ? ' (modo demonstração: horário liberado)' : ''}
          </p>
        )}
      </section>
      <ul className="inicio__modulos">
        {MODULOS.map((m) => (
          <li key={m.rota}>
            <a className="modulo" href={`#${m.rota}`}>
              <span className="modulo__icone" aria-hidden="true">{m.icone}</span>
              <strong>{m.titulo}</strong>
              <span>{m.texto}</span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
