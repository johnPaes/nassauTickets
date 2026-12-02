import { useCallback, useEffect, useState } from 'react';
import Aviso from '../../components/Aviso';
import Tabela from '../../components/Tabela';
import { api } from '../../services/api';

/** Cadastro de guiches. Qualquer guiche pode atender qualquer tipo de senha. */
export default function Guiches() {
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState({ numero: '', descricao: '' });
  const [mensagem, setMensagem] = useState(null);

  const carregar = useCallback(() => api.guichesGestao().then(setLista).catch((e) => setMensagem({ tipo: 'erro', texto: e.message })), []);
  useEffect(() => { carregar(); }, [carregar]);

  async function acao(fn, texto) {
    try {
      await fn();
      setMensagem({ tipo: 'sucesso', texto });
      await carregar();
      return true;
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: e.message });
      return false;
    }
  }

  async function criar(e) {
    e.preventDefault();
    if (await acao(() => api.criarGuiche({ numero: Number(form.numero), descricao: form.descricao }), `Guichê ${form.numero} cadastrado.`)) {
      setForm({ numero: '', descricao: '' });
    }
  }

  const colunas = [
    { campo: 'numero', titulo: 'Número', alinhar: 'center' },
    { campo: 'descricao', titulo: 'Descrição' },
    { campo: 'emUsoPor', titulo: 'Em uso por', render: (g) => g.emUsoPor || '—' },
    { campo: 'ativo', titulo: 'Situação', render: (g) => <span className={`etiqueta ${g.ativo ? 'etiqueta--atendida' : 'etiqueta--nao_compareceu'}`}>{g.ativo ? 'Ativo' : 'Inativo'}</span> },
    {
      campo: 'acoes',
      titulo: 'Ações',
      render: (g) => (
        <button type="button" className="botao botao--fantasma"
          onClick={() => acao(() => api.atualizarGuiche(g.id, { ativo: !g.ativo }), g.ativo ? `Guichê ${g.numero} inativado.` : `Guichê ${g.numero} reativado.`)}>
          {g.ativo ? 'Inativar' : 'Reativar'}
        </button>
      ),
    },
  ];

  return (
    <div className="grade-2 grade-2--larga">
      {mensagem && <div className="grade-2__inteira"><Aviso tipo={mensagem.tipo} aoFechar={() => setMensagem(null)}>{mensagem.texto}</Aviso></div>}
      <section className="cartao">
        <h2>Guichês</h2>
        <Tabela colunas={colunas} linhas={lista} />
      </section>
      <section className="cartao">
        <h2>Novo guichê</h2>
        <form className="formulario" onSubmit={criar}>
          <label htmlFor="numero">Número</label>
          <input id="numero" type="number" min="1" max="99" value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} required />
          <label htmlFor="descricao">Descrição (opcional)</label>
          <input id="descricao" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} maxLength={60} placeholder="Ex.: Coleta 2º andar" />
          <button type="submit" className="botao botao--primario">Cadastrar</button>
        </form>
      </section>
    </div>
  );
}
