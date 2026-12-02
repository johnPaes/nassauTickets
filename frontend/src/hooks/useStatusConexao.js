import { useSyncExternalStore } from 'react';
import { conexao } from '../services/api';

/** 'online' | 'banco_offline' | 'offline' */
export function useStatusConexao() {
  return useSyncExternalStore(conexao.assinar, conexao.obter);
}
