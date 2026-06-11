import { Hono } from 'hono';
import { cors } from 'hono/cors';
import path from 'path';
import { existsSync, readFileSync } from 'fs';
import textRoutes from './routes/text';
import audioRoutes from './routes/audio';
import manageRoutes from './routes/manage';
import settingsRoutes from './routes/settings';
import enrichRoutes from './routes/enrich';

// Carga .env desde la raíz del monorepo si la key no está en el entorno
const rootEnv = path.resolve(import.meta.dir, '../../.env');
if (existsSync(rootEnv) && !process.env.GEMINI_API_KEY) {
  for (const line of readFileSync(rootEnv, 'utf-8').split('\n')) {
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim();
    if (k && !process.env[k]) process.env[k] = v;
  }
}

const LIBRARY_DIR = path.resolve(import.meta.dir, '../../data/library');
const CACHE_DIR = path.resolve(import.meta.dir, '../../data/cache');

const app = new Hono();

app.use(
  '*',
  cors({
    origin: 'http://localhost:5173',
    allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type'],
  })
);

app.route('/', textRoutes);
app.route('/', audioRoutes);
app.route('/', manageRoutes);
app.route('/', settingsRoutes);
app.route('/', enrichRoutes);

// Sirve audio y timings desde data/library/ y data/cache/.
// Soporta peticiones Range: sin esto el navegador deja el rango `seekable`
// vacío y cualquier asignación a currentTime se recorta a 0 (seek roto).
app.get('/audio/:filename', async (c) => {
  const filename = c.req.param('filename');
  if (!/^[\w\-.]+$/.test(filename)) return c.json({ error: 'Invalid filename' }, 400);

  for (const dir of [LIBRARY_DIR, CACHE_DIR]) {
    const file = Bun.file(path.join(dir, filename));
    if (!(await file.exists())) continue;

    const size = file.size;
    const range = c.req.header('range');
    const m = range ? /^bytes=(\d*)-(\d*)$/.exec(range) : null;
    if (m && (m[1] || m[2])) {
      const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
      const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      if (start >= size || start > end) {
        return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
      }
      return new Response(file.slice(start, end + 1), {
        status: 206,
        headers: {
          'Content-Range': `bytes ${start}-${end}/${size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(end - start + 1),
        },
      });
    }
    return new Response(file, { headers: { 'Accept-Ranges': 'bytes' } });
  }
  return c.json({ error: 'Not found' }, 404);
});

app.get('/api/library', async (c) => {
  const file = Bun.file(path.join(LIBRARY_DIR, 'index.json'));
  if (!(await file.exists())) return c.json([]);
  return c.json(await file.json());
});

app.get('/health', (c) => c.json({ ok: true }));

const port = Number(Bun.env.PORT ?? 3000);
const server = Bun.serve({ port, fetch: app.fetch });
console.log(`Backend running at http://localhost:${server.port}`);
