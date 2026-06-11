import type { Token } from '../types';

export type Sentence = {
  index: number;
  startToken: number;
  endToken: number;
  startTime: number;
};

// Agrupa tokens en oraciones cortando en puntuación final (. ? ! \n).
// Usa charEnd del token + texto original para detectar si le sigue un terminador.
export function buildSentences(text: string, tokens: Token[]): Sentence[] {
  if (tokens.length === 0) return [];

  const sentences: Sentence[] = [];
  let sentStart = 0;
  let sentIdx = 0;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    // Texto entre el fin de este token y el inicio del siguiente (o el fin del texto)
    const nextStart = i + 1 < tokens.length ? tokens[i + 1].charStart : text.length;
    const between = text.slice(tok.charEnd, nextStart);

    // Hay fin de oración si el segmento entre tokens contiene . ? ! (o solo espacios+newline)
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
