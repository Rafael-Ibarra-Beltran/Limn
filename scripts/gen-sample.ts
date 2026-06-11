// Genera el texto+audio+timings de muestra y los escribe en data/library/.
// Uso: bun scripts/gen-sample.ts   (desde la raíz del monorepo)

import { EdgeTTS } from '@andresaya/edge-tts';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';

const OUT_DIR = path.resolve(import.meta.dir, '../data/library');

const SAMPLE = {
  id: 'sample-urban-trees',
  title: 'The Secret Life of Urban Trees',
  level: 'B1',
  voice: 'en-US-AriaNeural',
};

const TEXT = `Trees in cities do more than provide shade. They communicate with each other through underground networks of fungi that connect their roots. Scientists call this system the wood wide web. Through these fungal threads, trees share water, carbon, and nutrients. A healthy tree might support weaker neighbors by sending sugars through the network. When insects attack a tree, it releases chemicals into the air to warn nearby trees. The others then produce defensive substances in their leaves. Urban trees face many challenges including pollution, heat, and limited soil space. Despite this, a single mature tree can absorb around twenty kilograms of carbon dioxide each year and produce enough oxygen for several people. City planners are learning to see trees not as decoration but as essential infrastructure. Some cities now appoint official tree officers to protect and expand their urban forests. Every tree you pass on a city street is a small miracle of survival.`;

import { tokenize, type WordBoundary } from '../backend/src/lib/tokenize';

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  console.log(`Sintetizando "${SAMPLE.title}" con voz ${SAMPLE.voice}…`);
  const tts = new EdgeTTS();
  await tts.synthesize(TEXT, SAMPLE.voice);

  // toFile() añade la extensión automáticamente; pasamos la ruta base sin ella
  const audioBasePath = path.join(OUT_DIR, SAMPLE.id);
  const returnedPath = await tts.toFile(audioBasePath);
  const audioFile = path.basename(String(returnedPath || `${SAMPLE.id}.mp3`));
  console.log(`Audio guardado → ${audioFile}`);

  const boundaries = tts.getWordBoundaries() as WordBoundary[];
  console.log(`WordBoundaries recibidas: ${boundaries.length}`);

  const tokens = tokenize(TEXT, boundaries);
  console.log(`Tokens generados: ${tokens.length}`);

  if (tokens.length !== boundaries.length) {
    console.warn(`⚠ Desajuste: ${tokens.length} words vs ${boundaries.length} boundaries`);
  }

  const timingsFile = `${SAMPLE.id}.timings.json`;
  const timings = { voice: SAMPLE.voice, text: TEXT, tokens };
  writeFileSync(path.join(OUT_DIR, timingsFile), JSON.stringify(timings, null, 2));
  console.log(`Timings guardados → ${timingsFile}`);

  const entry = {
    id: SAMPLE.id,
    title: SAMPLE.title,
    level: SAMPLE.level,
    voice: SAMPLE.voice,
    audioFile,
    timingsFile,
    wordCount: tokens.length,
  };

  const indexPath = path.join(OUT_DIR, 'index.json');
  const existing: typeof entry[] = existsSync(indexPath)
    ? JSON.parse(readFileSync(indexPath, 'utf-8'))
    : [];

  const updated = [...existing.filter((e) => e.id !== entry.id), entry];
  writeFileSync(indexPath, JSON.stringify(updated, null, 2));
  console.log(`index.json actualizado (${updated.length} entradas)`);
  console.log('\n✓ Muestra lista. Arranca con: bun dev');
}

main().catch((e) => { console.error(e); process.exit(1); });
