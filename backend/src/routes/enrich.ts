// Rutas de enriquecimiento bajo demanda: traducción por oración y quiz.
// Ambas se cachean en disco junto al timings (mismo directorio, sufijo distinto).

import { Hono } from 'hono';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import type { Timings } from '../types';
import { buildSentences, sentenceStrings } from '../lib/sentences';
import { translateSentences } from '../services/translate';
import { generateQuiz } from '../services/quiz';

const LIBRARY_DIR = path.resolve(import.meta.dir, '../../../data/library');
const CACHE_DIR = path.resolve(import.meta.dir, '../../../data/cache');

const app = new Hono();

// Localiza el timings en library/ o cache/ y devuelve su dir + nombre base.
function resolveTimings(timingsFile: string): { dir: string; base: string; timings: Timings } | null {
  if (!/^[\w\-.]+\.timings\.json$/.test(timingsFile)) return null;
  for (const dir of [LIBRARY_DIR, CACHE_DIR]) {
    const full = path.join(dir, timingsFile);
    if (existsSync(full)) {
      const timings = JSON.parse(readFileSync(full, 'utf-8')) as Timings;
      return { dir, base: timingsFile.replace(/\.timings\.json$/, ''), timings };
    }
  }
  return null;
}

app.post('/api/translate', async (c) => {
  const body = await c.req.json<{ timingsFile: string }>();
  const located = body?.timingsFile ? resolveTimings(body.timingsFile) : null;
  if (!located) return c.json({ error: 'timings not found' }, 404);

  const sidecar = path.join(located.dir, `${located.base}.es.json`);
  try {
    if (existsSync(sidecar)) {
      return c.json(JSON.parse(readFileSync(sidecar, 'utf-8')));
    }
    const { text, tokens } = located.timings;
    const sentences = buildSentences(text, tokens);
    const translations = await translateSentences(sentenceStrings(text, tokens, sentences));
    const payload = { translations };
    writeFileSync(sidecar, JSON.stringify(payload));
    return c.json(payload);
  } catch (e) {
    console.error('translate error:', e);
    return c.json({ error: String(e) }, 500);
  }
});

app.post('/api/generate-quiz', async (c) => {
  const body = await c.req.json<{ timingsFile: string; level?: string }>();
  const located = body?.timingsFile ? resolveTimings(body.timingsFile) : null;
  if (!located) return c.json({ error: 'timings not found' }, 404);

  const sidecar = path.join(located.dir, `${located.base}.quiz.json`);
  try {
    if (existsSync(sidecar)) {
      return c.json(JSON.parse(readFileSync(sidecar, 'utf-8')));
    }
    const questions = await generateQuiz(located.timings.text, body.level ?? 'B1');
    const payload = { questions };
    writeFileSync(sidecar, JSON.stringify(payload));
    return c.json(payload);
  } catch (e) {
    console.error('generate-quiz error:', e);
    return c.json({ error: String(e) }, 500);
  }
});

export default app;
