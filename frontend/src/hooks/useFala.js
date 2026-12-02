import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Audio das chamadas usando a Web Speech API do navegador (pt-BR).
 * Os navegadores so liberam audio depois de um clique do usuario,
 * por isso o painel possui o botao "Ativar som".
 */
export function useFala() {
  const suportado = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [ativo, setAtivo] = useState(false);
  const voz = useRef(null);

  useEffect(() => {
    if (!suportado) return undefined;
    const escolher = () => {
      const vozes = window.speechSynthesis.getVoices();
      voz.current = vozes.find((v) => v.lang === 'pt-BR') || vozes.find((v) => v.lang.startsWith('pt')) || null;
    };
    escolher();
    window.speechSynthesis.addEventListener('voiceschanged', escolher);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', escolher);
  }, [suportado]);

  const tocarAviso = useCallback(() => {
    try {
      const Contexto = window.AudioContext || window.webkitAudioContext;
      const ctx = new Contexto();
      [0, 0.25].forEach((atraso, i) => {
        const osc = ctx.createOscillator();
        const ganho = ctx.createGain();
        osc.frequency.value = i ? 660 : 880;
        ganho.gain.setValueAtTime(0.25, ctx.currentTime + atraso);
        ganho.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + atraso + 0.22);
        osc.connect(ganho).connect(ctx.destination);
        osc.start(ctx.currentTime + atraso);
        osc.stop(ctx.currentTime + atraso + 0.25);
      });
    } catch { /* sem audio */ }
  }, []);

  const falar = useCallback((texto) => {
    if (!suportado || !ativo) return;
    tocarAviso();
    const frase = new SpeechSynthesisUtterance(texto);
    frase.lang = 'pt-BR';
    frase.rate = 0.95;
    if (voz.current) frase.voice = voz.current;
    setTimeout(() => window.speechSynthesis.speak(frase), 600);
  }, [suportado, ativo, tocarAviso]);

  const ativar = useCallback(() => {
    setAtivo(true);
    if (suportado) {
      const teste = new SpeechSynthesisUtterance('Som ativado');
      teste.lang = 'pt-BR';
      window.speechSynthesis.speak(teste);
    }
  }, [suportado]);

  return { suportado, ativo, ativar, desativar: () => setAtivo(false), falar };
}
