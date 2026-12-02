import { useEffect, useState } from 'react';

/** Roteamento simples por hash (#/totem, #/painel...), sem bibliotecas externas. */
function rotaAtual() {
  return window.location.hash.replace(/^#/, '') || '/';
}

export function useRota() {
  const [rota, setRota] = useState(rotaAtual);
  useEffect(() => {
    const aoMudar = () => { setRota(rotaAtual()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);
  return rota;
}

export function navegar(rota) {
  window.location.hash = rota;
}
