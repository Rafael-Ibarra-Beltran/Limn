import type { Token } from '../types';
import type { Sentence } from './sentences';

export type Page = {
  index: number;
  startToken: number; // índice de token (global) inclusivo
  endToken: number;   // inclusivo
};

// Agrupa oraciones en páginas acumulando ~targetWords palabras, cortando
// siempre en límite de oración para que ninguna página parta una frase.
export function buildPages(
  tokens: Token[],
  sentences: Sentence[],
  targetWords = 150
): Page[] {
  if (tokens.length === 0) return [];
  if (sentences.length === 0) {
    return [{ index: 0, startToken: 0, endToken: tokens.length - 1 }];
  }

  const pages: Page[] = [];
  let pageStart = sentences[0].startToken;
  let wordsInPage = 0;
  let pageIdx = 0;

  for (let i = 0; i < sentences.length; i++) {
    const s = sentences[i];
    const sentenceWords = s.endToken - s.startToken + 1;
    wordsInPage += sentenceWords;

    const isLast = i === sentences.length - 1;
    if (wordsInPage >= targetWords || isLast) {
      pages.push({ index: pageIdx++, startToken: pageStart, endToken: s.endToken });
      if (!isLast) {
        pageStart = sentences[i + 1].startToken;
        wordsInPage = 0;
      }
    }
  }

  return pages;
}

export function pageOfToken(pages: Page[], tokenIndex: number): number {
  if (tokenIndex < 0) return 0;
  const idx = pages.findIndex((p) => tokenIndex >= p.startToken && tokenIndex <= p.endToken);
  return idx >= 0 ? idx : 0;
}
