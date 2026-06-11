import { describe, expect, test } from 'bun:test';
import { tokenize, type WordBoundary } from './tokenize';

// Helper: boundary en ticks de 100 ns
function b(text: string, startSec: number, durSec = 0.2): WordBoundary {
  return { type: 'WordBoundary', offset: startSec * 1e7, duration: durSec * 1e7, text };
}

describe('tokenize', () => {
  test('caso 1:1 — convierte ticks a segundos y conserva offsets de texto', () => {
    const text = 'Hello brave world.';
    const tokens = tokenize(text, [b('Hello', 0), b('brave', 0.3), b('world', 0.6)]);

    expect(tokens.length).toBe(3);
    expect(tokens[0]).toMatchObject({ word: 'Hello', start: 0, end: 0.2, charStart: 0, charEnd: 5 });
    expect(tokens[1].start).toBeCloseTo(0.3);
    expect(tokens[2].word).toBe('world');
    expect(tokens[2].charStart).toBe(text.indexOf('world'));
  });

  test('contracciones se tratan como una sola palabra', () => {
    const text = "Don't stop.";
    const tokens = tokenize(text, [b("Don't", 0), b('stop', 0.4)]);
    expect(tokens.map((t) => t.word)).toEqual(["Don't", 'stop']);
  });

  test('apóstrofe tipográfico (’) cuenta como contracción y casa con el boundary', () => {
    const text = 'Ethiopia’s coffee culture.';
    const tokens = tokenize(text, [b("Ethiopia's", 0), b('coffee', 0.5), b('culture', 0.9)]);
    expect(tokens.map((t) => t.word)).toEqual(['Ethiopia’s', 'coffee', 'culture']);
    expect(tokens[1].start).toBeCloseTo(0.5);
  });

  test('palabras con diacríticos no se fragmentan y casan con su boundary', () => {
    const text = 'They drink cà phê sữa đá daily.';
    const tokens = tokenize(text, [
      b('They', 0), b('drink', 0.3), b('cà', 0.6), b('phê', 0.9),
      b('sữa', 1.2), b('đá', 1.5), b('daily', 1.8),
    ]);
    expect(tokens.map((t) => t.word)).toEqual(['They', 'drink', 'cà', 'phê', 'sữa', 'đá', 'daily']);
    expect(tokens[5].start).toBeCloseTo(1.5);
    expect(tokens[6].start).toBeCloseTo(1.8);
  });

  test('compuesto con guion: un boundary cubre dos palabras del texto', () => {
    const text = 'A drip-filter machine works.';
    const tokens = tokenize(text, [b('A', 0), b('drip-filter', 0.2, 0.5), b('machine', 0.8), b('works', 1.2)]);
    expect(tokens.map((t) => t.word)).toEqual(['A', 'drip', 'filter', 'machine', 'works']);
    expect(tokens[1].start).toBeCloseTo(0.2);
    expect(tokens[2].start).toBeCloseTo(0.2); // comparte el span del boundary
    expect(tokens[3].start).toBeCloseTo(0.8); // y NO desfasa lo que sigue
    expect(tokens[4].start).toBeCloseTo(1.2);
  });

  test('boundary con puntuación pegada casa igual (normalización)', () => {
    const text = 'Hello, world!';
    const tokens = tokenize(text, [b('Hello,', 0), b('world!', 0.5)]);
    expect(tokens[0].start).toBe(0);
    expect(tokens[1].start).toBeCloseTo(0.5);
  });

  test('expansión: una palabra hablada como varios boundaries abarca su rango', () => {
    // "1958" se habla como tres boundaries; "was" resincroniza.
    const text = 'In 1958 was born.';
    const tokens = tokenize(text, [
      b('In', 0),
      b('nineteen', 0.3), b('fifty', 0.6), b('eight', 0.9),
      b('was', 1.2), b('born', 1.5),
    ]);
    const t1958 = tokens.find((t) => t.word === '1958')!;
    expect(t1958.start).toBeCloseTo(0.3);
    expect(t1958.end).toBeCloseTo(1.1); // fin del último boundary consumido
    expect(tokens.find((t) => t.word === 'was')!.start).toBeCloseTo(1.2);
  });

  test('boundary extra: se salta y resincroniza sin desfasar el resto', () => {
    const text = 'Good morning friends.';
    const tokens = tokenize(text, [
      b('Good', 0), b('uh', 0.2), b('morning', 0.4), b('friends', 0.8),
    ]);
    expect(tokens.find((t) => t.word === 'morning')!.start).toBeCloseTo(0.4);
    expect(tokens.find((t) => t.word === 'friends')!.start).toBeCloseTo(0.8);
  });

  test('faltan boundaries al final: interpola en vez de dejar start=0', () => {
    const text = 'One two three four.';
    const tokens = tokenize(text, [b('One', 0), b('two', 0.5)]);
    // "three" y "four" no tienen boundary: tiempos crecientes desde el último conocido.
    expect(tokens[2].start).toBeGreaterThanOrEqual(tokens[1].end);
    expect(tokens[3].start).toBeGreaterThanOrEqual(tokens[2].start);
    // Nunca start=0 (lo que rompía el resaltado).
    expect(tokens[2].start).toBeGreaterThan(0);
  });

  test('texto sin palabras devuelve lista vacía', () => {
    expect(tokenize('… ¡!', [])).toEqual([]);
  });
});
