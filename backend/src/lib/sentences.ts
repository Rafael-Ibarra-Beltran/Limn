import type { Token } from '../types';

export type Sentence = {
  index: number;
  startToken: number;
  endToken: number;
  startTime: number;
};

// Agrupa tokens en oraciones cortando en puntuación final (. ? ! \n).
// DEBE producir el mismo split que frontend/src/lib/sentences.ts: el panel de
// traducción indexa por oración, así que ambos lados tienen que coincidir 1:1.
export function buildSentences(text: string, tokens: Token[]): Sentence[] {
  if (tokens.length === 0) return [];

  const sentences: Sentence[] = [];
  let sentStart = 0;
  let sentIdx = 0;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const nextStart = i + 1 < tokens.length ? tokens[i + 1].charStart : text.length;
    const between = text.slice(tok.charEnd, nextStart);

    const endsHere = /[.?!]/.test(between) || /\n/.test(between);

    if (endsHere || i === tokens.length - 1) {
      sentences.push({
        index: sentIdx++,
        startToken: sentStart,
        endToken: i,
        startTime: tokens[sentStart].start,
      });
      sentStart = i + 1;
    }
  }

  return sentences;
}

// Texto original de cada oración (desde el inicio de su primer token hasta el
// inicio del siguiente, para incluir la puntuación final).
export function sentenceStrings(text: string, tokens: Token[], sentences: Sentence[]): string[] {
  return sentences.map((s, idx) => {
    const start = tokens[s.startToken].charStart;
    const end = idx + 1 < sentences.length
      ? tokens[sentences[idx + 1].startToken].charStart
      : text.length;
    return text.slice(start, end).trim();
  });
}
