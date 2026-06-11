import { describe, expect, test } from 'bun:test';
import { findActiveToken, type PointerState } from './activeToken';
import type { Token } from '../types';

// Tokens cada 0.5s con duración 0.4s (hueco de 0.1s entre palabras, como edge-tts)
function makeTokens(n: number): Token[] {
  return Array.from({ length: n }, (_, i) => ({
    i,
    word: `w${i}`,
    start: i * 0.5,
    end: i * 0.5 + 0.4,
    charStart: i * 3,
    charEnd: i * 3 + 2,
  }));
}

describe('findActiveToken', () => {
  test('antes del primer token devuelve -1', () => {
    const tokens = makeTokens(5);
    tokens[0].start = 1.0; // audio con silencio inicial
    const st: PointerState = { ptr: 0 };
    expect(findActiveToken(tokens, 0.5, st)).toBe(-1);
  });

  test('avance hacia adelante con puntero', () => {
    const tokens = makeTokens(10);
    const st: PointerState = { ptr: 0 };
    expect(findActiveToken(tokens, 0.0, st)).toBe(0);
    expect(findActiveToken(tokens, 1.1, st)).toBe(2);
    expect(findActiveToken(tokens, 1.2, st)).toBe(2);
    expect(findActiveToken(tokens, 4.6, st)).toBe(9);
  });

  test('durante el hueco entre palabras se mantiene la palabra anterior', () => {
    const tokens = makeTokens(5);
    const st: PointerState = { ptr: 0 };
    // t=0.45 está después del end de w0 (0.4) pero antes del start de w1 (0.5)
    expect(findActiveToken(tokens, 0.45, st)).toBe(0);
  });

  test('seek hacia atrás resincroniza con búsqueda binaria', () => {
    const tokens = makeTokens(20);
    const st: PointerState = { ptr: 0 };
    expect(findActiveToken(tokens, 8.0, st)).toBe(16);
    expect(findActiveToken(tokens, 1.0, st)).toBe(2);
    expect(st.ptr).toBe(2);
  });

  test('seek exacto al start de un token lo selecciona', () => {
    const tokens = makeTokens(10);
    const st: PointerState = { ptr: 9 };
    expect(findActiveToken(tokens, tokens[4].start, st)).toBe(4);
  });

  test('después del último token devuelve el último', () => {
    const tokens = makeTokens(5);
    const st: PointerState = { ptr: 0 };
    expect(findActiveToken(tokens, 999, st)).toBe(4);
  });

  test('lista vacía devuelve -1', () => {
    expect(findActiveToken([], 1, { ptr: 0 })).toBe(-1);
  });
});
