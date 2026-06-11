import { Hono } from 'hono';
import { mkdirSync, writeFileSync, readFileSync } from 'fs';
import path from 'path';
import { synthesize, listVoices } from '../services/edgeTts';
import { getHash, getCacheDir, isCached, cachedFiles } from '../services/cache';

const app = new Hono();

app.get('/api/voices', (c) => {
  return c.json(listVoices());
});

app.post('/api/generate-audio', async (c) => {
  const body = await c.req.json<{ text: string; voice: string }>();
  const { text, voice } = body ?? {};

  if (!text || !voice) {
    return c.json({ error: 'text, voice required' }, 400);
  }

  try {
    const hash = getHash(text, voice);
    const cacheDir = getCacheDir();
    mkdirSync(cacheDir, { recursive: true });

    if (isCached(hash)) {
      const files = cachedFiles(hash);
      const timings = JSON.parse(
        readFileSync(path.join(cacheDir, files.timingsFile), 'utf-8')
      );
      return c.json({ audioFile: files.audioFile, timingsFile: files.timingsFile, timings });
    }

    const { audioFile, timings } = await synthesize(text, voice, cacheDir, hash);
    const timingsFile = `${hash}.timings.json`;
    writeFileSync(path.join(cacheDir, timingsFile), JSON.stringify(timings));

    return c.json({ audioFile, timingsFile, timings });
  } catch (e) {
    console.error('generate-audio error:', e);
    return c.json({ error: String(e) }, 500);
  }
});

export default app;
