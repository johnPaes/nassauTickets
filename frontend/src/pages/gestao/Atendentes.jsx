import { useCallback, useEffect, useState } from 'react';
import Aviso from '../../components/Aviso';
import Tabela from '../../components/Tabela';
import { api } from '../../services/api';
import { dataHora } from '../../utils/formatar';

const VAZIO = { nome: '', login: '', senha: '', perfil: 'ATENDENTE' };

/** Cadastro de atendentes (criar, editar, ativar/inativar e redefinir senha). */
export default function Atendentes({ usuarioLogado }) {
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(VAZIO);
  const [mensagem, setMensagem] = useState(null);

  const carregar = useCallback(() => api.usuarios().then(setLista).catch((e) => setMensagem({ tipo: 'erro', texto: e.message })), []);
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
    if (await acao(() => api.criarUsuario(form), `Atendente ${form.nome} cadastrado.`)) setForm(VAZIO);
  }

  function renomear(u) {
    const nome = window.prompt('Novo nome do atendente:', u.nome);
    if (nome && nome !== u.nome) acao(() => api.atualizarUsuario(u.id, { nome }), 'Nome atualizado.');
  }

  function novaSenha(u) {
    const senha = window.prompt(`Nova senha para ${u.login} (mínimo 6 caracteres):`);
    if (senha) acao(() => api.redefinirSenha(u.id, senha), `Senha de ${u.login} redefinida.`);
  }

  const colunas = [
    { campo: 'nome', titulo: 'Nome' },
    { campo: 'login', titulo: 'Login' },
    { campo: 'perfil', titulo: 'Perfil', render: (u) => (u.perfil === 'GESTOR' ? 'Atendente + Gestor' : 'Atendente') },
    { campo: 'ativo', titulo: 'Situação', render: (u) => <span className={`etiqueta ${u.ativo ? 'etiqueta--atendida' : 'etiqueta--nao_compareceu'}`}>{u.ativo ? 'Ativo' : 'Inativo'}</span> },
    { campo: 'criadoEm', titulo: 'Cadastro', render: (u) => dataHora(u.criadoEm) },
    {
      campo: 'acoes',
      titulo: 'Ações',
      render: (u) => (
        <div className="acoes-linha">
          <button type="button" className="botao botao--fantasma" onClick={() => renomear(u)}>Editar</button>
          <button type="button" className="botao botao--fantasma" onClick={() => novaSenha(u)}>Senha</button>
          {u.id !== usuarioLogado.id && (
            <button type="button" className="botao botao--fantasma"
              onClick={() => acao(() => api.atualizarUsuario(u.id, { ativo: !u.ativo }), u.ativo ? 'Atendente inativado.' : 'Atendente reativado.')}>
              {u.ativo ? 'Inativar' : 'Reativar'}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="grade-2 grade-2--larga">
      {mensagem && <div className="grade-2__inteira"><Aviso tipo={mensagem.tipo} aoFechar={() => setMensagem(null)}>{mensagem.texto}</Aviso></div>}
      <section className="cartao">
        <h2>Atendentes cadastrados</h2>
        <Tabela colunas={colunas} linhas={lista} />
        <p className="texto-suave">A especificação prevê um único atendente com perfil adicional de gestor.</p>
      </section>
      <section className="cartao">
        <h2>Novo atendente</h2>
        <form className="formulario" onSubmit={criar}>
          <label htmlFor="nome">Nome completo</label>
          <input id="nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required minLength={3} />
          <label htmlFor="novo-login">Login</label>
          <input id="novo-login" value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value.toLowerCase() })} required pattern="[a-z0-9._\-]{3,40}" />
          <label htmlFor="nova-senha">Senha inicial</label>
          <input id="nova-senha" type="password" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} required minLength={6} autoComplete="new-password" />
          <label htmlFor="perfil">Perfil</label>
          <select id="perfil" value={form.perfil} onChange={(e) => setForm({ ...form, perfil: e.target.value })}>
            <option value="ATENDENTE">Atendente</option>
            <option value="GESTOR">Atendente + Gestor</option>
          </select>
          <button type="submit" className="botao botao--primario">Cadastrar</button>
        </form>
      </section>
    </div>
  );
}
