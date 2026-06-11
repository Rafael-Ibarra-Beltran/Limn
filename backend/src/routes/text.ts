import { Hono } from 'hono';
import { generateText } from '../services/textGen';

const app = new Hono();

const LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const MAX_TOPIC_LEN = 200;
const MIN_WORDS = 10;
const MAX_WORDS = 1000;

app.post('/api/generate-text', async (c) => {
  const body = await c.req.json<{ topic: string; level: string; words: number }>().catch(() => null);
  const { topic, level, words } = body ?? {};

  if (typeof topic !== 'string' || !topic.trim() || topic.length > MAX_TOPIC_LEN) {
    return c.json({ error: `topic must be a non-empty string of at most ${MAX_TOPIC_LEN} characters` }, 400);
  }
  if (typeof level !== 'string' || !LEVELS.has(level)) {
    return c.json({ error: `level must be one of: ${[...LEVELS].join(', ')}` }, 400);
  }
  if (typeof words !== 'number' || !Number.isFinite(words) || words < MIN_WORDS || words > MAX_WORDS) {
    return c.json({ error: `words must be a number between ${MIN_WORDS} and ${MAX_WORDS}` }, 400);
  }

  try {
    const result = await generateText(topic, level, words);
    return c.json(result);
  } catch (e) {
    console.error('generate-text error:', e);
    return c.json({ error: String(e) }, 500);
  }
});

export default app;
