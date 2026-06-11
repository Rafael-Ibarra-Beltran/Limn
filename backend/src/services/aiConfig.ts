// Configuración del proveedor de IA, persistida en data/ai-config.json.
// Prioridad al resolver: archivo guardado desde la app > variables de entorno.

import path from 'path';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';

export type AiProvider = 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'groq' | 'ollama' | 'custom';

export type AiConfig = {
  provider: AiProvider;
  baseUrl: string;   // vacío para gemini (usa endpoint nativo)
  model: string;
  apiKey: string;    // vacío para ollama
};

// baseUrl por defecto de cada proveedor (todas OpenAI-compatibles salvo gemini)
export const PROVIDER_PRESETS: Record<AiProvider, { label: string; baseUrl: string; needsKey: boolean }> = {
  openai:    { label: 'OpenAI',          baseUrl: 'https://api.openai.com/v1',        needsKey: true },
  anthropic: { label: 'Anthropic',       baseUrl: 'https://api.anthropic.com/v1',     needsKey: true },
  gemini:    { label: 'Google Gemini',   baseUrl: '',                                  needsKey: true },
  deepseek:  { label: 'DeepSeek',        baseUrl: 'https://api.deepseek.com/v1',      needsKey: true },
  groq:      { label: 'Groq',            baseUrl: 'https://api.groq.com/openai/v1',   needsKey: true },
  ollama:    { label: 'Ollama (local)',  baseUrl: 'http://localhost:11434/v1',        needsKey: false },
  custom:    { label: 'Personalizado',   baseUrl: '',                                  needsKey: true },
};

const CONFIG_FILE = path.resolve(import.meta.dir, '../../../data/ai-config.json');

export function loadStoredConfig(): AiConfig | null {
  if (!existsSync(CONFIG_FILE)) return null;
  try {
    const raw = JSON.parse(readFileSync(CONFIG_FILE, 'utf-8')) as Partial<AiConfig>;
    if (!raw.provider || !raw.model) return null;
    return {
      provider: raw.provider,
      baseUrl: raw.baseUrl ?? PROVIDER_PRESETS[raw.provider]?.baseUrl ?? '',
      model: raw.model,
      apiKey: raw.apiKey ?? '',
    };
  } catch {
    return null;
  }
}

export function saveStoredConfig(config: AiConfig): void {
  mkdirSync(path.dirname(CONFIG_FILE), { recursive: true });
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

// Resuelve la config efectiva: ai-config.json manda; si no existe, cae a env vars
// (OPENCODE_* como OpenAI-compat, o GEMINI_API_KEY como Gemini nativo).
export function resolveConfig(): AiConfig | null {
  const stored = loadStoredConfig();
  if (stored) return stored;

  if (process.env.OPENCODE_API_KEY && process.env.OPENCODE_BASE_URL) {
    return {
      provider: 'custom',
      baseUrl: process.env.OPENCODE_BASE_URL,
      model: process.env.OPENCODE_MODEL ?? 'deepseek-v4-flash',
      apiKey: process.env.OPENCODE_API_KEY,
    };
  }
  if (process.env.GEMINI_API_KEY) {
    return { provider: 'gemini', baseUrl: '', model: 'gemini-1.5-flash', apiKey: process.env.GEMINI_API_KEY };
  }
  return null;
}

// Versión segura para el frontend: nunca expone la key completa.
export function maskKey(key: string): string {
  if (!key) return '';
  if (key.length <= 8) return '••••';
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}
