// Tokenización y alineación texto ↔ WordBoundary de edge-tts.
// Módulo ÚNICO: lo importan el backend (edgeTts.ts) y los scripts de seed.
//
// edge-tts devuelve un WordBoundary por palabra HABLADA, que no siempre casa 1:1
// con las palabras del texto: "1958" se habla como varios boundaries
// ("nineteen", "fifty", "eight"), "Dr." como "doctor", etc. El emparejamiento
// por índice puro deja tokens con start=0 a partir del primer desajuste y rompe
// el resaltado. Aquí se alinea por TEXTO con resincronización, y los huecos que
// queden se interpolan entre vecinos.

import type { Token } from '../types';

export type WordBoundary = {
  type: 'WordBoundary';
  offset: number;   // ticks de 100 ns
  duration: number; // ticks de 100 ns
  text: string;
};

const TICKS_PER_SECOND = 1e7;

type WordPos = { word: string; charStart: number; charEnd: number };

export function extractWordPositions(text: string): WordPos[] {
  // Letras Unicode (café, cà phê) y apóstrofe recto O tipográfico (don't / don’t).
  const wordRegex = /[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu;
  const positions: WordPos[] = [];
  let match: RegExpExecArray | null;
  while ((match = wordRegex.exec(text)) !== null) {
    positions.push({
      word: match[0],
      charStart: match.index,
      charEnd: match.index + match[0].length,
    });
  }
  return positions;
}

// Normaliza para comparar texto ↔ boundary: minúsculas, sin diacríticos
// (café → cafe), sin apóstrofes ni puntuación. Así "Ethiopia’s" casa con
// el boundary "Ethiopia's" y "sữa" con "sua".
function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

type Span = { start: number; end: number } | null;

// Alinea cada palabra del texto con su(s) boundary(s). Devuelve spans en segundos
// (null cuando no se pudo asignar; se rellena después por interpolación).
function alignSpans(words: WordPos[], boundaries: WordBoundary[]): Span[] {
  const spans: Span[] = new Array(words.length).fill(null);
  const bNorm = boundaries.map((b) => norm(b.text));
  let j = 0;

  const toSec = (ticks: number) => ticks / TICKS_PER_SECOND;
  const spanOf = (from: number, to: number): Span => ({
    start: toSec(boundaries[from].offset),
    end: toSec(boundaries[to].offset + boundaries[to].duration),
  });

  for (let i = 0; i < words.length && j < boundaries.length; i++) {
    const w = norm(words[i].word);

    // Caso normal: coincidencia directa.
    if (bNorm[j] === w) {
      spans[i] = spanOf(j, j);
      j++;
      continue;
    }

    // Resincronización: ¿la palabra aparece unos boundaries más adelante?
    // (boundary extra emitido por el TTS)
    let found = -1;
    for (let k = j + 1; k < Math.min(j + 4, boundaries.length); k++) {
      if (bNorm[k] === w) { found = k; break; }
    }
    if (found >= 0) {
      spans[i] = spanOf(found, found);
      j = found + 1;
      continue;
    }

    // Compuesto: un boundary cubre varias palabras del texto ("drip-filter"
    // es un solo boundary pero el tokenizador da "drip" y "filter").
    const bw = bNorm[j];
    if (bw && bw.length > w.length && bw.startsWith(w)) {
      let acc = w;
      let k = i;
      while (acc.length < bw.length && k + 1 < words.length) {
        acc += norm(words[k + 1].word);
        k++;
      }
      if (acc === bw) {
        for (let m = i; m <= k; m++) spans[m] = spanOf(j, j);
        i = k;
        j++;
        continue;
      }
    }

    // Expansión: la palabra se habla como varios boundaries ("1958", "Dr").
    // Consumir boundaries hasta encontrar el que casa con la SIGUIENTE palabra.
    if (i + 1 < words.length) {
      const next = norm(words[i + 1].word);
      let resync = -1;
      for (let m = j + 1; m < Math.min(j + 8, boundaries.length); m++) {
        if (bNorm[m] === next) { resync = m; break; }
      }
      if (resync > j) {
        spans[i] = spanOf(j, resync - 1);
        j = resync;
        continue;
      }
    }

    // Sin pista: asignar el boundary actual y seguir.
    spans[i] = spanOf(j, j);
    j++;
  }

  return spans;
}

// Rellena spans nulos interpolando entre los vecinos con tiempo conocido.
function fillGaps(spans: Span[]): { start: number; end: number }[] {
  const out = spans.map((s) => (s ? { ...s } : null));
  for (let i = 0; i < out.length; i++) {
    if (out[i]) continue;
    // Bloque de nulos [i, j)
    let j = i;
    while (j < out.length && !out[j]) j++;
    const prevEnd = i > 0 ? out[i - 1]!.end : 0;
    const nextStart = j < out.length ? out[j]!.start : prevEnd;
    const step = (Math.max(nextStart, prevEnd) - prevEnd) / (j - i);
    for (let k = i; k < j; k++) {
      const start = prevEnd + step * (k - i);
      out[k] = { start, end: start + step };
    }
    i = j - 1;
  }
  return out as { start: number; end: number }[];
}

export function tokenize(text: string, boundaries: WordBoundary[]): Token[] {
  const positions = extractWordPositions(text);

  if (positions.length !== boundaries.length) {
    console.warn(
      `⚠ Desajuste palabras/boundaries: ${positions.length} vs ${boundaries.length} — alineando por texto`
    );
  }

  const spans = fillGaps(alignSpans(positions, boundaries));

  return positions.map((p, i) => ({
    i,
    word: p.word,
    start: spans[i]?.start ?? 0,
    end: spans[i]?.end ?? 0,
    charStart: p.charStart,
    charEnd: p.charEnd,
  }));
}
