import { Hono } from 'hono';
import { existsSync, readFileSync, writeFileSync, rmSync } from 'fs';
import path from 'path';
import { getCacheDir } from '../services/cache';

const LIBRARY_DIR = path.resolve(import.meta.dir, '../../../data/library');

const app = new Hono();

const SAFE = /^[\w\-.]+$/;

// Borra un texto de la biblioteca semilla: lo quita de index.json y borra sus archivos.
app.delete('/api/library/:id', async (c) => {
  const id = c.req.param('id');
  if (!SAFE.test(id)) return c.json({ error: 'Invalid id' }, 400);

  const indexPath = path.join(LIBRARY_DIR, 'index.json');
  if (!existsSync(indexPath)) return c.json({ error: 'No library' }, 404);

  const entries = JSON.parse(readFileSync(indexPath, 'utf-8')) as {
    id: string; audioFile: string; timingsFile: string;
  }[];
  const entry = entries.find((e) => e.id === id);
  if (!entry) return c.json({ error: 'Not found' }, 404);

  // Borra archivos (tolerante si ya no existen)
  for (const f of [entry.audioFile, entry.timingsFile]) {
    if (f && SAFE.test(f)) {
      const p = path.join(LIBRARY_DIR, f);
      if (existsSync(p)) rmSync(p);
    }
  }

  const updated = entries.filter((e) => e.id !== id);
  writeFileSync(indexPath, JSON.stringify(updated, null, 2));
  return c.json({ ok: true });
});

// Borra un archivo de la caché (audio o timings de un texto de usuario).
app.delete('/api/cache-file/:filename', async (c) => {
  const filename = c.req.param('filename');
  if (!SAFE.test(filename)) return c.json({ error: 'Invalid filename' }, 400);

  const p = path.join(getCacheDir(), filename);
  if (existsSync(p)) rmSync(p);
  return c.json({ ok: true });
});

export default app;
