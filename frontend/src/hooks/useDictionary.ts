import { useState, useCallback } from 'react';

export type Phonetic = {
  text?: string;
  audio?: string;
};

export type Definition = {
  definition: string;
  example?: string;
};

export type Meaning = {
  partOfSpeech: string;
  definitions: Definition[];
};

export type DictionaryResult = {
  word: string;
  phonetic?: string;
  phonetics: Phonetic[];
  meanings: Meaning[];
};

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; data: DictionaryResult }
  | { status: 'error'; message: string };

const cache = new Map<string, DictionaryResult | null>();

export function useDictionary() {
  const [state, setState] = useState<State>({ status: 'idle' });

  const lookup = useCallback(async (word: string) => {
    const key = word.toLowerCase();
    setState({ status: 'loading' });

    if (cache.has(key)) {
      const cached = cache.get(key);
      if (cached) setState({ status: 'ok', data: cached });
      else setState({ status: 'error', message: 'No definition found' });
      return;
    }

    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(key)}`);
      if (res.status === 404) {
        cache.set(key, null);
        setState({ status: 'error', message: 'No definition found' });
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json() as DictionaryResult[];
      const data = json[0];
      cache.set(key, data);
      setState({ status: 'ok', data });
    } catch (e) {
      setState({ status: 'error', message: String(e) });
    }
  }, []);

  const reset = useCallback(() => setState({ status: 'idle' }), []);

  return { state, lookup, reset };
}
