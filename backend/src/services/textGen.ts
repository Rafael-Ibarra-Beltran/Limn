// Generación de texto con el proveedor configurado en la app (data/ai-config.json)
// o, como respaldo, con las variables de entorno (OPENCODE_* / GEMINI_API_KEY).
// Todos los proveedores usan el endpoint OpenAI-compatible salvo Gemini (API nativa).

import { resolveConfig, type AiConfig } from './aiConfig';

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

async function callOpenAICompat(
  config: AiConfig,
  prompt: string,
  maxTokens?: number,
  jsonMode = false,
  attempt = 1
): Promise<string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;

  const res = await fetch(`${config.baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers,
    // Los modelos locales pueden tardar varios minutos (el default de fetch es 5 min).
    signal: AbortSignal.timeout(15 * 60 * 1000),
    body: JSON.stringify({
      model: config.model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.9,
      ...(maxTokens ? { max_tokens: maxTokens } : {}),
      // Modo JSON: Ollama lo soporta y obliga al modelo a emitir JSON válido.
      // No se envía a otros proveedores porque algunos lo rechazan.
      ...(jsonMode && config.provider === 'ollama'
        ? { response_format: { type: 'json_object' } }
        : {}),
    }),
  });

  if (res.status === 429 && attempt <= 4) {
    const delaySec = attempt * 10;
    console.log(`Rate-limit, esperando ${delaySec}s…`);
    await sleep(delaySec * 1000);
    return callOpenAICompat(config, prompt, maxTokens, jsonMode, attempt + 1);
  }

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`textGen ${res.status}: ${err}`);
  }

  const data = await res.json() as {
    choices: { message: { content: string } }[];
  };
  return data.choices[0]?.message?.content?.trim() ?? '';
}

async function callGemini(config: AiConfig, prompt: string, attempt = 1): Promise<string> {
  if (!config.apiKey) throw new Error('Gemini API key not set');

  const model = config.model || 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.9 },
    }),
  });

  if (res.status === 429 && attempt <= 4) {
    const body = await res.json().catch(() => ({})) as { error?: { details?: { retryDelay?: string }[] } };
    const delayStr = body?.error?.details?.find((d: { retryDelay?: string }) => d.retryDelay)?.retryDelay ?? '';
    const delaySec = parseInt(delayStr) || Math.min(10 * attempt, 60);
    await sleep(delaySec * 1000);
    return callGemini(config, prompt, attempt + 1);
  }

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini ${res.status}: ${err}`);
  }

  const data = await res.json() as {
    candidates: { content: { parts: { text: string }[] } }[];
  };
  return data.candidates[0]?.content?.parts[0]?.text?.trim() ?? '';
}

// Llamada genérica de chat con la config dada (usada también por el test de conexión).
export async function chat(
  config: AiConfig,
  prompt: string,
  maxTokens?: number,
  jsonMode = false
): Promise<string> {
  if (config.provider === 'gemini') return callGemini(config, prompt);
  return callOpenAICompat(config, prompt, maxTokens, jsonMode);
}

// Extrae el primer objeto JSON de una respuesta de LLM, tolerando fences,
// razonamiento previo o texto alrededor (los modelos locales son menos disciplinados).
export function extractJson(raw: string): string {
  let s = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  if (s.startsWith('{')) return s;
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start >= 0 && end > start) return s.slice(start, end + 1);
  return s;
}

export async function generateText(
  topic: string,
  level: string,
  words: number
): Promise<{ title: string; text: string; keyWords: string[] }> {
  const config = resolveConfig();
  if (!config) {
    throw new Error('No AI provider configured. Open Settings in the app or set env vars.');
  }

  const prompt = `Write an original English reading passage for a language learner.
CEFR level: ${level}. Topic: ${topic}.
Length: ${words} words. This is important — write close to ${words} words (at least ${Math.round(words * 0.85)}).
Natural, idiomatic English (not translated-sounding). Coherent paragraphs.
Also pick 8-15 key vocabulary words from the passage that a learner at this level should
study (lowercase base forms, words that actually appear in the text).
Return JSON only: { "title": "...", "text": "...", "keyWords": ["...", "..."] }. No markdown, no extra prose.
The JSON must be strictly valid: escape newlines as \\n and double quotes as \\" inside strings.`;

  // Los modelos locales a veces emiten JSON inválido (saltos de línea sin escapar
  // en diálogos, texto truncado). Se intenta parsear con reparación y, si aun así
  // falla, se pide de nuevo (hasta 2 intentos).
  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const raw = await chat(config, prompt, undefined, true);
    try {
      const parsed = parseGeneration(raw);
      if (parsed.title && parsed.text) return parsed;
      throw new Error('Missing title or text in model response');
    } catch (e) {
      lastError = e;
      console.warn(`generate-text: respuesta no parseable (intento ${attempt}/2)`);
    }
  }
  throw new Error(`The model did not return valid JSON after 2 attempts (${String(lastError)}). Try again or use a larger model.`);
}

// Parsea la respuesta del modelo con tolerancia: directo → reparado → por regex.
export function parseGeneration(raw: string): { title: string; text: string; keyWords: string[] } {
  const s = extractJson(raw);

  let parsed: { title?: string; text?: string; keyWords?: unknown } | null = null;
  try {
    parsed = JSON.parse(s);
  } catch {
    try {
      parsed = JSON.parse(repairJson(s));
    } catch {
      // Último recurso: extraer los campos por regex (acepta texto multilínea).
      const title = /"title"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(s)?.[1];
      const text = /"text"\s*:\s*"([\s\S]*?)"\s*,\s*"keyWords"/.exec(s)?.[1]
        ?? /"text"\s*:\s*"([\s\S]*?)"\s*}?\s*$/.exec(s)?.[1];
      if (!title || !text) throw new Error('Unparseable model output');
      const kwMatch = /"keyWords"\s*:\s*\[([\s\S]*?)\]/.exec(s)?.[1] ?? '';
      const keyWords = [...kwMatch.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
      parsed = {
        title: title.replace(/\\n/g, '\n').replace(/\\"/g, '"'),
        text: text.replace(/\\n/g, '\n').replace(/\\"/g, '"'),
        keyWords,
      };
    }
  }

  const keyWords = Array.isArray(parsed?.keyWords)
    ? parsed.keyWords.map((w) => String(w).toLowerCase().trim()).filter(Boolean)
    : [];
  return { title: String(parsed?.title ?? ''), text: String(parsed?.text ?? ''), keyWords };
}

// Repara los fallos más comunes: saltos de línea/tabs literales dentro de strings
// y comas colgantes antes de } o ].
export function repairJson(s: string): string {
  let out = '';
  let inString = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inString) {
      if (ch === '\\') { out += ch + (s[i + 1] ?? ''); i++; continue; }
      if (ch === '"') { inString = false; out += ch; continue; }
      if (ch === '\n') { out += '\\n'; continue; }
      if (ch === '\r') { continue; }
      if (ch === '\t') { out += '\\t'; continue; }
      out += ch;
    } else {
      if (ch === '"') inString = true;
      out += ch;
    }
  }
  return out.replace(/,\s*([}\]])/g, '$1');
}
