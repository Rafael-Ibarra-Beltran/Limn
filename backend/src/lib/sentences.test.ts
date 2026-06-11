import { describe, expect, test } from 'bun:test';
import { buildSentences, sentenceStrings } from './sentences';
import type { Token } from '../types';

// Tokeniza un texto de prueba como lo haría tokenize(): palabras con charStart/charEnd.
function fakeTokens(text: string): Token[] {
  const tokens: Token[] = [];
  const re = /[a-zA-Z0-9]+(?:'[a-zA-Z]+)*/g;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    tokens.push({ i, word: m[0], start: i, end: i + 1, charStart: m.index, charEnd: m.index + m[0].length });
    i++;
  }
  return tokens;
}

describe('buildSentences (backend)', () => {
  test('corta por . ? ! y newline', () => {
    const text = 'Hello world. How are you? Fine!\nNew paragraph here';
    const tokens = fakeTokens(text);
    const sentences = buildSentences(text, tokens);
    expect(sentences.length).toBe(4);
    expect(sentences[0].startToken).toBe(0);
    expect(sentences[0].endToken).toBe(1);
  });

  test('sentenceStrings devuelve el texto original con puntuación', () => {
    const text = 'Hello world. How are you?';
    const tokens = fakeTokens(text);
    const sentences = buildSentences(text, tokens);
    const strs = sentenceStrings(text, tokens, sentences);
    expect(strs).toEqual(['Hello world.', 'How are you?']);
  });

  test('texto sin puntuación final = una oración', () => {
    const text = 'just some words';
    const tokens = fakeTokens(text);
    expect(buildSentences(text, tokens).length).toBe(1);
  });
});
