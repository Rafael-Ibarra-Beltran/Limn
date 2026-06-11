import { useEffect, useRef, useState } from 'react';
import type { Token } from '../types';
import { findActiveToken, type PointerState } from '../lib/activeToken';

// Bucle rAF que lee audio.currentTime y localiza el token activo (lib/activeToken).
// NUNCA usa el evento timeupdate (se dispara ~4 veces/s → tirones visibles).
//
// Dos refinamientos para que el resaltado "pegue" mejor con la voz:
//
// 1. INTERPOLACIÓN: algunos navegadores (Firefox sobre todo) actualizan
//    currentTime a saltos gruesos. Si currentTime no cambió desde el frame
//    anterior y el audio está sonando, se estima la posición real con el reloj
//    de pared: t ≈ currentTime + (transcurrido × playbackRate). Funciona igual
//    a cualquier velocidad porque escala por playbackRate.
//
// 2. ADELANTO (lead): el cambio visual llega tarde por naturaleza — latencia de
//    salida de audio + transición CSS de ~140ms + percepción. Un adelanto fijo
//    pequeño hace que el resaltado caiga "encima" de la voz en vez de detrás.
//    Solo se aplica reproduciendo; en pausa/seek se usa el tiempo exacto para
//    que el clic-en-palabra resalte exactamente esa palabra.
const SYNC_LEAD_S = 0.07;

export function useSyncedHighlight(
  audioRef: React.RefObject<HTMLAudioElement>,
  tokens: Token[]
): number {
  const [activeIndex, setActiveIndex] = useState(-1);
  const rafRef = useRef<number>(0);
  const pointerRef = useRef<PointerState>({ ptr: 0 });
  const lastCtRef = useRef<number>(-1);
  const lastWallRef = useRef<number>(0);

  useEffect(() => {
    if (!tokens.length) return;
    pointerRef.current = { ptr: 0 };
    lastCtRef.current = -1;

    const tick = () => {
      const audio = audioRef.current;
      if (audio) {
        const now = performance.now();
        const ct = audio.currentTime;
        const playing = !audio.paused && !audio.ended;

        let t = ct;
        if (ct !== lastCtRef.current) {
          lastCtRef.current = ct;
          lastWallRef.current = now;
        } else if (playing && audio.readyState >= 3) {
          // currentTime "congelado" entre actualizaciones: interpola con reloj de pared.
          t = ct + ((now - lastWallRef.current) / 1000) * audio.playbackRate;
        }

        if (playing) t += SYNC_LEAD_S;

        setActiveIndex(findActiveToken(tokens, t, pointerRef.current));
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [audioRef, tokens]);

  return activeIndex;
}
