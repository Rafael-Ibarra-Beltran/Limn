// Re-sintetiza los textos de la biblioteca SIN regenerar el texto: vuelve a
// pedir audio+boundaries a edge-tts y re-tokeniza con el alineador actual.
// Útil cuando se mejora tokenize.ts y hay que re-alinear timings existentes.
// Uso: bun scripts/resync-library.ts

import { EdgeTTS } from '@andresaya/edge-tts';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';

import { tokenize, type WordBoundary } from '../backend/src/lib/tokenize';
import { buildSentences, sentenceStrings } from '../backend/src/lib/sentences';
import { translateSentences } from '../backend/src/services/translate';
import type { Timings, LibraryEntry } from '../backend/src/types';

const OUT_DIR = path.resolve(import.meta.dir, '../data/library');

async function main() {
  const indexPath = path.join(OUT_DIR, 'index.json');
  const entries = JSON.parse(readFileSync(indexPath, 'utf-8')) as LibraryEntry[];

  for (const entry of entries) {
    const timingsPath = path.join(OUT_DIR, entry.timingsFile);
    const old = JSON.parse(readFileSync(timingsPath, 'utf-8')) as Timings;
    console.log(`\n${entry.id} (${entry.voice})`);

    console.log('  🔊 Re-sintetizando…');
    const tts = new EdgeTTS();
    await tts.synthesize(old.text, entry.voice);
    await tts.toFile(path.join(OUT_DIR, entry.id));
    const boundaries = tts.getWordBoundaries() as WordBoundary[];
    const tokens = tokenize(old.text, boundaries);

    const zeroDur = tokens.filter((t) => t.end - t.start < 0.005).length;
    console.log(`  ✓ ${tokens.length} tokens (antes ${old.tokens.length}), duración~0: ${zeroDur}`);

    writeFileSync(timingsPath, JSON.stringify({ voice: entry.voice, text: old.text, tokens }));

    // Si cambió el número de oraciones (la tokenización afecta al split),
    // la traducción cacheada queda desalineada: regenerarla.
    const esPath = path.join(OUT_DIR, `${entry.id}.es.json`);
    const sentences = buildSentences(old.text, tokens);
    const cached = existsSync(esPath)
      ? (JSON.parse(readFileSync(esPath, 'utf-8')) as { translations: string[] }).translations.length
      : -1;
    if (cached !== sentences.length) {
      console.log(`  🌐 Oraciones ${cached} → ${sentences.length}: re-traduciendo…`);
      const translations = await translateSentences(sentenceStrings(old.text, tokens, sentences));
      writeFileSync(esPath, JSON.stringify({ translations }));
      console.log(`  ✓ ${translations.length} oraciones traducidas`);
    } else {
      console.log(`  ✓ Traducción vigente (${cached} oraciones)`);
    }

    // wordCount del índice puede cambiar con la nueva tokenización
    entry.wordCount = tokens.length;
  }

  writeFileSync(indexPath, JSON.stringify(entries, null, 2));
  console.log('\n✅ Biblioteca re-sincronizada.');
}

main().catch((e) => { console.error(e); process.exit(1); });
