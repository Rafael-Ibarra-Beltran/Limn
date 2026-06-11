// Genera textos+audio+timings para la biblioteca semilla.
// Uso: bun run seed   (desde la raíz del monorepo)

import { EdgeTTS } from '@andresaya/edge-tts';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';

// Carga .env raíz
const envPath = path.resolve(import.meta.dir, '../.env');
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
    const [k, ...v] = line.split('=');
    if (k?.trim() && !process.env[k.trim()]) process.env[k.trim()] = v.join('=').trim();
  }
}

// Reusa el proveedor configurado en la app (data/ai-config.json) o las env vars.
import { resolveConfig } from '../backend/src/services/aiConfig';
import { generateText } from '../backend/src/services/textGen';
import { translateSentences } from '../backend/src/services/translate';
import { buildSentences, sentenceStrings } from '../backend/src/lib/sentences';

const OUT_DIR = path.resolve(import.meta.dir, '../data/library');

import { tokenize, type WordBoundary } from '../backend/src/lib/tokenize';
import type { Token } from '../backend/src/types';

type Seed = { id: string; topic: string; level: string; words: number; voice: string };

const SEEDS: Seed[] = [
  { id: 'lib-coffee-a2', topic: 'how coffee is grown and prepared around the world',    level: 'A2', words: 200, voice: 'en-US-JennyNeural' },
  { id: 'lib-tokyo-b1',  topic: 'a day exploring Tokyo as a first-time visitor',        level: 'B1', words: 300, voice: 'en-GB-SoniaNeural' },
  { id: 'lib-mars-b2',   topic: 'human missions to Mars: challenges and possibilities', level: 'B2', words: 350, voice: 'en-US-GuyNeural' },
];

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

async function synthesize(text: string, voice: string, basePath: string): Promise<{ audioFile: string; tokens: Token[] }> {
  const tts = new EdgeTTS();
  await tts.synthesize(text, voice);
  const returned = await tts.toFile(basePath);
  const audioFile = path.basename(String(returned || `${basePath}.mp3`));
  const boundaries = tts.getWordBoundaries() as WordBoundary[];
  return { audioFile, tokens: tokenize(text, boundaries) };
}

async function processOne(seed: Seed, index: object): Promise<void> {
  const existing = (index as Record<string, unknown>[])[0];
  void existing; // índice se gestiona abajo

  const timingsPath = path.join(OUT_DIR, `${seed.id}.timings.json`);
  if (existsSync(timingsPath)) {
    console.log(`  ⏩ Ya existe ${seed.id}, saltando`);
    return;
  }

  console.log(`\n[${seed.level}] ${seed.topic}`);
  console.log(`  📝 Generando texto con ${resolveConfig()?.model}…`);
  const { title, text, keyWords } = await generateText(seed.topic, seed.level, seed.words);
  console.log(`  ✓ "${title}" (${text.split(/\s+/).length} palabras)`);

  console.log('  🔊 Sintetizando voz con edge-tts…');
  const basePath = path.join(OUT_DIR, seed.id);
  const { audioFile, tokens } = await synthesize(text, seed.voice, basePath);
  console.log(`  ✓ ${audioFile} — ${tokens.length} tokens`);

  const timings = { voice: seed.voice, text, tokens };
  writeFileSync(timingsPath, JSON.stringify(timings));

  // Pre-genera la traducción ES por oración para que el panel abra al instante.
  try {
    console.log('  🌐 Traduciendo oraciones al español…');
    const sentences = buildSentences(text, tokens);
    const translations = await translateSentences(sentenceStrings(text, tokens, sentences));
    writeFileSync(path.join(OUT_DIR, `${seed.id}.es.json`), JSON.stringify({ translations }));
    console.log(`  ✓ ${translations.length} oraciones traducidas`);
  } catch (e) {
    console.warn('  ⚠ Traducción fallida (se generará bajo demanda):', String(e));
  }

  // Actualizar index.json
  const indexPath = path.join(OUT_DIR, 'index.json');
  const idx: object[] = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf-8')) : [];
  const entry = { id: seed.id, title, level: seed.level, voice: seed.voice, audioFile, timingsFile: `${seed.id}.timings.json`, wordCount: tokens.length, keyWords };
  const updated = [...idx.filter((e: unknown) => (e as { id: string }).id !== seed.id), entry];
  writeFileSync(indexPath, JSON.stringify(updated, null, 2));
  console.log('  ✓ index.json actualizado');
}

async function main() {
  const config = resolveConfig();
  if (!config) {
    console.error('❌ No hay IA configurada. Configúrala desde la app (⚙️ Ajustes de IA) o agrega al .env:\n  OPENCODE_API_KEY + OPENCODE_BASE_URL  (cualquier API OpenAI-compatible)\n  o GEMINI_API_KEY');
    process.exit(1);
  }
  console.log(`Usando: ${config.model} (${config.provider})`);
  mkdirSync(OUT_DIR, { recursive: true });
  console.log(`Sembrando ${SEEDS.length} textos en ${OUT_DIR}…`);

  for (let i = 0; i < SEEDS.length; i++) {
    const seed = SEEDS[i];
    try {
      await processOne(seed, {});
      // Pausa entre textos para no saturar RPM del free tier
      if (i < SEEDS.length - 1) {
        console.log('  ⏸ Pausa 6s entre textos…');
        await sleep(6000);
      }
    } catch (e) {
      console.error(`  ❌ Error en ${seed.id}:`, e);
    }
  }

  console.log('\n✅ Biblioteca sembrada. Arranca con: bun dev');
}

main().catch((e) => { console.error(e); process.exit(1); });
