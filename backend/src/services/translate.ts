// Traducción al español por oración (estilo Beelinguapp) con el proveedor
// de IA configurado. El resultado se cachea en disco junto a los timings.

import { resolveConfig } from './aiConfig';
import { chat, extractJson, repairJson } from './textGen';

// Traduce las oraciones en orden y devuelve exactamente una traducción por oración.
export async function translateSentences(sentences: string[]): Promise<string[]> {
  const config = resolveConfig();
  if (!config) {
    throw new Error('No AI provider configured. Open Settings in the app or set env vars.');
  }

  const numbered = sentences.map((s, i) => `${i + 1}. ${s}`).join('\n');
  const prompt = `Translate the following ${sentences.length} English sentences into natural Spanish, one by one, keeping the same order and the same number of items. Do not merge or split sentences.
${numbered}

Return JSON only: { "translations": ["...", "..."] } with exactly ${sentences.length} strings (no numbering inside the strings). No markdown, no extra prose.
The JSON must be strictly valid: escape double quotes as \\" inside strings.`;

  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const raw = await chat(config, prompt, undefined, true);
    try {
      const s = extractJson(raw);
      let parsed: { translations?: unknown };
      try {
        parsed = JSON.parse(s);
      } catch {
        parsed = JSON.parse(repairJson(s));
      }
      const translations = Array.isArray(parsed.translations)
        ? parsed.translations.map((t) => String(t).trim())
        : [];
      if (translations.length !== sentences.length) {
        throw new Error(`Expected ${sentences.length} translations, got ${translations.length}`);
      }
      return translations;
    } catch (e) {
      lastError = e;
      console.warn(`translate: respuesta no válida (intento ${attempt}/2):`, String(e));
    }
  }
  throw new Error(`Translation failed after 2 attempts (${String(lastError)})`);
}
