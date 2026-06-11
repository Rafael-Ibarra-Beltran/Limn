import { describe, expect, test } from 'bun:test';
import { buildSentences } from './sentences';
import { buildPages, pageOfToken } from './pagination';
import type { Token } from '../types';

// Construye tokens reales a partir de un texto (mismo regex que el backend)
function tokensFrom(text: string): Token[] {
  const re = /[a-zA-Z0-9]+(?:'[a-zA-Z]+)*/g;
  const out: Token[] = [];
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text)) !== null) {
    out.push({ i, word: m[0], start: i * 0.5, end: i * 0.5 + 0.4, charStart: m.index, charEnd: m.index + m[0].length });
    i++;
  }
  return out;
}

describe('buildSentences', () => {
  test('corta en . ? ! y newline', () => {
    const text = 'One two. Three four? Five\nSix seven!';
    const s = buildSentences(text, tokensFrom(text));
    expect(s.length).toBe(4);
    expect(s[0]).toMatchObject({ startToken: 0, endToken: 1 });
    expect(s[1]).toMatchObject({ startToken: 2, endToken: 3 });
    expect(s[2]).toMatchObject({ startToken: 4, endToken: 4 });
    expect(s[3]).toMatchObject({ startToken: 5, endToken: 6 });
  });

  test('texto sin terminador: una sola oración hasta el final', () => {
    const text = 'just some words without ending';
    const s = buildSentences(text, tokensFrom(text));
    expect(s.length).toBe(1);
    expect(s[0].endToken).toBe(4);
  });

  test('startTime es el start del primer token de la oración', () => {
    const text = 'One two. Three.';
    const s = buildSentences(text, tokensFrom(text));
    expect(s[1].startTime).toBeCloseTo(1.0);
  });

  test('texto vacío devuelve []', () => {
    expect(buildSentences('', [])).toEqual([]);
  });
});

describe('buildPages', () => {
  test('nunca parte una oración entre páginas', () => {
    // 30 oraciones de 10 palabras, target 25 → cada página termina en límite de oración
    const text = Array.from({ length: 30 }, () => 'a b c d e f g h i j.').join(' ');
    const tokens = tokensFrom(text);
    const sentences = buildSentences(text, tokens);
    const pages = buildPages(tokens, sentences, 25);

    expect(pages.length).toBeGreaterThan(1);
    const sentenceStarts = new Set(sentences.map((s) => s.startToken));
    const sentenceEnds = new Set(sentences.map((s) => s.endToken));
    for (const p of pages) {
      expect(sentenceStarts.has(p.startToken)).toBe(true);
      expect(sentenceEnds.has(p.endToken)).toBe(true);
    }
    // Cobertura completa y sin huecos
    expect(pages[0].startToken).toBe(0);
    expect(pages[pages.length - 1].endToken).toBe(tokens.length - 1);
    for (let i = 1; i < pages.length; i++) {
      expect(pages[i].startToken).toBe(pages[i - 1].endToken + 1);
    }
  });

  test('texto corto cabe en una página', () => {
    const text = 'Short text. Very short.';
    const tokens = tokensFrom(text);
    const pages = buildPages(tokens, buildSentences(text, tokens), 150);
    expect(pages.length).toBe(1);
  });
});

describe('pageOfToken', () => {
  test('localiza la página correcta y tolera índices fuera de rango', () => {
    const text = Array.from({ length: 20 }, () => 'a b c d e f g h i j.').join(' ');
    const tokens = tokensFrom(text);
    const pages = buildPages(tokens, buildSentences(text, tokens), 30);
    const last = pages[pages.length - 1];
    expect(pageOfToken(pages, last.startToken)).toBe(last.index);
    expect(pageOfToken(pages, -1)).toBe(0);
    expect(pageOfToken(pages, 99999)).toBe(0); // fuera de rango → fallback 0
  });
});
