import type { Token } from '../types';

// Localiza el token activo para un tiempo t. Función pura para poder testearla
// sin React: el estado del puntero se pasa por referencia (mutable) y avanza
// entre llamadas; en seeks hacia atrás se resincroniza con búsqueda binaria.

export type PointerState = { ptr: number };

export function findActiveToken(tokens: Token[], t: number, state: PointerState): number {
  const len = tokens.length;
  if (len === 0 || t < tokens[0].start) {
    state.ptr = 0;
    return -1;
  }

  let ptr = Math.min(Math.max(state.ptr, 0), len - 1);

  // Seek hacia atrás detectado — búsqueda binaria del último start <= t
  if (ptr > 0 && tokens[ptr].start > t + 0.05) {
    let lo = 0, hi = len - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (tokens[mid].start <= t) lo = mid;
      else hi = mid - 1;
    }
    ptr = lo;
  } else {
    // Avance normal hacia adelante
    while (ptr < len - 1 && tokens[ptr + 1].start <= t) ptr++;
  }

  state.ptr = ptr;
  return tokens[ptr].start <= t ? ptr : -1;
}
