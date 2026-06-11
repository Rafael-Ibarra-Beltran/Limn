// Rutas de configuración del proveedor de IA.
// La API key se guarda en data/ai-config.json y nunca se devuelve completa.

import { Hono } from 'hono';
import {
  PROVIDER_PRESETS,
  loadStoredConfig,
  resolveConfig,
  saveStoredConfig,
  maskKey,
  type AiConfig,
  type AiProvider,
} from '../services/aiConfig';
import { chat } from '../services/textGen';

const app = new Hono();

app.get('/api/ai-config', (c) => {
  const stored = loadStoredConfig();
  const effective = resolveConfig();
  return c.json({
    configured: effective !== null,
    // Si no hay archivo pero sí env vars, mostramos la config efectiva como referencia.
    source: stored ? 'app' : effective ? 'env' : 'none',
    provider: effective?.provider ?? 'ollama',
    baseUrl: effective?.baseUrl ?? PROVIDER_PRESETS.ollama.baseUrl,
    model: effective?.model ?? '',
    apiKeyMasked: maskKey(effective?.apiKey ?? ''),
    presets: PROVIDER_PRESETS,
  });
});

app.post('/api/ai-config', async (c) => {
  const body = await c.req.json() as Partial<AiConfig>;
  const provider = body.provider as AiProvider;
  if (!provider || !(provider in PROVIDER_PRESETS)) return c.json({ error: 'Invalid provider' }, 400);
  if (!body.model?.trim()) return c.json({ error: 'Model name is required' }, 400);

  const preset = PROVIDER_PRESETS[provider];
  // Key vacía: conserva la guardada (permite editar modelo sin reescribir la key).
  const prev = loadStoredConfig();
  const apiKey = body.apiKey?.trim() || (prev?.provider === provider ? prev.apiKey : '');
  if (preset.needsKey && provider !== 'custom' && !apiKey) {
    return c.json({ error: 'API key is required for this provider' }, 400);
  }

  const config: AiConfig = {
    provider,
    baseUrl: body.baseUrl?.trim() || preset.baseUrl,
    model: body.model.trim(),
    apiKey,
  };
  if (config.provider !== 'gemini' && !config.baseUrl) {
    return c.json({ error: 'Base URL is required' }, 400);
  }
  saveStoredConfig(config);
  return c.json({ ok: true, apiKeyMasked: maskKey(config.apiKey) });
});

app.post('/api/ai-config/test', async (c) => {
  const config = resolveConfig();
  if (!config) return c.json({ ok: false, error: 'No AI provider configured' });
  try {
    const reply = await chat(config, 'Reply with the single word: ok', 16);
    return c.json({ ok: true, model: config.model, reply: reply.slice(0, 80) });
  } catch (e) {
    return c.json({ ok: false, error: String(e instanceof Error ? e.message : e) });
  }
});

// Proxy de modelos locales de Ollama para poblar el selector en la app.
app.get('/api/ai-config/ollama-models', async (c) => {
  try {
    const res = await fetch('http://localhost:11434/api/tags', { signal: AbortSignal.timeout(2000) });
    if (!res.ok) return c.json({ ok: false, models: [] });
    const data = await res.json() as { models?: { name: string }[] };
    return c.json({ ok: true, models: (data.models ?? []).map((m) => m.name) });
  } catch {
    return c.json({ ok: false, models: [] });
  }
});

export default app;
