import { useState, useCallback } from 'react';

// Traducción EN→ES con MyMemory (gratis, sin key). Caché en memoria por palabra.

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; translation: string }
  | { status: 'error' };

const cache = new Map<string, string | null>();

export function useTranslation() {
  const [state, setState] = useState<State>({ status: 'idle' });

  const translate = useCallback(async (word: string) => {
    const key = word.toLowerCase();
    if (cache.has(key)) {
      const cached = cache.get(key);
      setState(cached ? { status: 'ok', translation: cached } : { status: 'error' });
      return;
    }
    setState({ status: 'loading' });
    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(key)}&langpair=en|es`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json() as { responseData?: { translatedText?: string } };
      const translation = json.responseData?.translatedText?.trim() ?? '';
      // MyMemory devuelve a veces la misma palabra o mensajes de error en mayúsculas.
      const valid = translation && !/^[A-Z\s]{20,}$/.test(translation);
      cache.set(key, valid ? translation : null);
      setState(valid ? { status: 'ok', translation } : { status: 'error' });
    } catch {
      setState({ status: 'error' });
    }
  }, []);

  const reset = useCallback(() => setState({ status: 'idle' }), []);

  return { state, translate, reset };
}
