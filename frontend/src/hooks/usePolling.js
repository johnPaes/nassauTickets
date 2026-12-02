import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Executa uma funcao assincrona periodicamente (useEffect + setInterval)
 * e guarda o ultimo resultado no estado (useState).
 * Se a requisicao falhar, mantem os ultimos dados validos na tela.
 */
export function usePolling(buscar, intervaloMs = 2000, { ativo = true } = {}) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const funcao = useRef(buscar);
  funcao.current = buscar;

  const recarregar = useCallback(async () => {
    try {
      const resultado = await funcao.current();
      setDados(resultado);
      setErro(null);
      return resultado;
    } catch (e) {
      setErro(e);
      return null;
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (!ativo) return undefined;
    recarregar();
    const id = setInterval(recarregar, intervaloMs);
    return () => clearInterval(id);
  }, [recarregar, intervaloMs, ativo]);

  return { dados, erro, carregando, recarregar };
}
