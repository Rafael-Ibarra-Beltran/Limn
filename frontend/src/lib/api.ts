import type { Timings, LibraryEntry, VoiceOption, QuizQuestion } from '../types';

const BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:3000';

export async function fetchLibraryIndex(): Promise<LibraryEntry[]> {
  const res = await fetch(`${BASE}/api/library`);
  if (!res.ok) throw new Error('Failed to fetch library index');
  return res.json();
}

export async function fetchTimings(filename: string): Promise<Timings> {
  const res = await fetch(`${BASE}/audio/${filename}`);
  if (!res.ok) throw new Error(`Failed to fetch timings: ${filename}`);
  return res.json();
}

export function audioUrl(filename: string): string {
  return `${BASE}/audio/${filename}`;
}

export async function fetchVoices(): Promise<VoiceOption[]> {
  const res = await fetch(`${BASE}/api/voices`);
  if (!res.ok) throw new Error('Failed to fetch voices');
  return res.json();
}

export async function deleteLibraryEntry(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/library/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`Failed to delete library entry: ${id}`);
}

export async function deleteCacheFiles(filenames: string[]): Promise<void> {
  await Promise.all(
    filenames.map((f) =>
      fetch(`${BASE}/api/cache-file/${f}`, { method: 'DELETE' }).catch((e) => console.warn('deleteCacheFiles:', f, e))
    )
  );
}

export async function generateText(
  topic: string,
  level: string,
  words: number
): Promise<{ title: string; text: string; keyWords: string[] }> {
  const res = await fetch(`${BASE}/api/generate-text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, level, words }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText })) as { error: string };
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}

// Traducción ES por oración (cacheada en el backend por texto).
export async function fetchTranslations(timingsFile: string): Promise<string[]> {
  const res = await fetch(`${BASE}/api/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ timingsFile }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText })) as { error: string };
    throw new Error(err.error ?? res.statusText);
  }
  const data = await res.json() as { translations: string[] };
  return data.translations;
}

// Quiz de comprensión (cacheado en el backend por texto).
export async function fetchQuiz(timingsFile: string, level: string): Promise<QuizQuestion[]> {
  const res = await fetch(`${BASE}/api/generate-quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ timingsFile, level }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText })) as { error: string };
    throw new Error(err.error ?? res.statusText);
  }
  const data = await res.json() as { questions: QuizQuestion[] };
  return data.questions;
}

// ── Configuración de IA ──────────────────────────────────────────

export type AiProvider = 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'groq' | 'ollama' | 'custom';

export type AiConfigInfo = {
  configured: boolean;
  source: 'app' | 'env' | 'none';
  provider: AiProvider;
  baseUrl: string;
  model: string;
  apiKeyMasked: string;
  presets: Record<AiProvider, { label: string; baseUrl: string; needsKey: boolean }>;
};

export async function getAiConfig(): Promise<AiConfigInfo> {
  const res = await fetch(`${BASE}/api/ai-config`);
  if (!res.ok) throw new Error('Failed to fetch AI config');
  return res.json();
}

export async function saveAiConfig(config: {
  provider: AiProvider; baseUrl: string; model: string; apiKey: string;
}): Promise<void> {
  const res = await fetch(`${BASE}/api/ai-config`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText })) as { error: string };
    throw new Error(err.error ?? res.statusText);
  }
}

export async function testAiConfig(): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(`${BASE}/api/ai-config/test`, { method: 'POST' });
  return res.json();
}

export async function fetchOllamaModels(): Promise<string[]> {
  try {
    const res = await fetch(`${BASE}/api/ai-config/ollama-models`);
    const data = await res.json() as { models: string[] };
    return data.models ?? [];
  } catch {
    return [];
  }
}

export async function generateAudio(
  text: string,
  voice: string
): Promise<{ audioFile: string; timingsFile: string; timings: Timings }> {
  const res = await fetch(`${BASE}/api/generate-audio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voice }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText })) as { error: string };
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}
