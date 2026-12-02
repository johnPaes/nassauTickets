import { useEffect, useState } from 'react';
import Aviso from '../components/Aviso';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { navegar } from '../hooks/useRota';

/** Login do Agente Atendente (formulario controlado com useState). */
export default function Login() {
  const { entrar } = useAuth();
  const [form, setForm] = useState({ login: '', senha: '', guiche: '' });
  const [guiches, setGuiches] = useState([]);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api.guiches().then(setGuiches).catch((e) => setErro(e.message));
  }, []);

  const alterar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const usuario = await entrar(form.login.trim(), form.senha, form.guiche ? Number(form.guiche) : null);
      navegar(usuario.guiche ? '/atendente' : '/gestao');
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="pagina pagina--estreita" id="conteudo">
      <form className="cartao formulario" onSubmit={enviar} noValidate>
        <h1>Entrar no guichê</h1>
        <p className="texto-suave">Acesso restrito aos atendentes do laboratório.</p>
        <Aviso tipo="erro">{erro}</Aviso>

        <label htmlFor="login">Usuário</label>
        <input id="login" name="login" autoComplete="username" required value={form.login} onChange={alterar} autoFocus />

        <label htmlFor="senha">Senha</label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" required value={form.senha} onChange={alterar} />

        <label htmlFor="guiche">Guichê</label>
        <select id="guiche" name="guiche" value={form.guiche} onChange={alterar}>
          <option value="">Sem guichê (somente gestão)</option>
          {guiches.map((g) => (
            <option key={g.id} value={g.numero} disabled={Boolean(g.emUsoPor)}>
              Guichê {g.numero}{g.descricao && g.descricao !== `Guichê ${g.numero}` ? ` – ${g.descricao}` : ''}
              {g.emUsoPor ? ` (em uso por ${g.emUsoPor})` : ''}
            </option>
          ))}
        </select>

        <button type="submit" className="botao botao--primario botao--largo" disabled={enviando || !form.login || !form.senha}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
        <details className="dica">
          <summary>Usuários de demonstração</summary>
          <p><code>ana</code> (gestora), <code>bruno</code> e <code>carla</code> — senha <code>senha123</code>.</p>
        </details>
      </form>
    </main>
  );
}
