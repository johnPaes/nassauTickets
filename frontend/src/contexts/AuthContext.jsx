import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, sessao, registrarExpiracaoSessao } from '../services/api';
import { navegar } from '../hooks/useRota';

const CHAVE_USUARIO = 'nassau.usuario';
const AuthContext = createContext(null);

/** Guarda o atendente logado (token na sessionStorage: some ao fechar o navegador). */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const salvo = sessionStorage.getItem(CHAVE_USUARIO);
    return salvo && sessao.token() ? JSON.parse(salvo) : null;
  });

  const encerrarLocal = useCallback(() => {
    sessao.limpar();
    sessionStorage.removeItem(CHAVE_USUARIO);
    setUsuario(null);
  }, []);

  useEffect(() => {
    registrarExpiracaoSessao(() => {
      encerrarLocal();
      navegar('/login');
    });
  }, [encerrarLocal]);

  const entrar = useCallback(async (login, senha, guiche) => {
    const r = await api.login(login, senha, guiche);
    sessao.salvar(r.token);
    sessionStorage.setItem(CHAVE_USUARIO, JSON.stringify(r.usuario));
    setUsuario(r.usuario);
    return r.usuario;
  }, []);

  const sair = useCallback(async () => {
    try { await api.logout(); } catch { /* mesmo offline, encerra localmente */ }
    encerrarLocal();
    navegar('/');
  }, [encerrarLocal]);

  const valor = useMemo(() => ({
    usuario, entrar, sair, ehGestor: usuario?.perfil === 'GESTOR',
  }), [usuario, entrar, sair]);

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
