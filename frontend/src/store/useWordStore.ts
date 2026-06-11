import { create } from 'zustand';
import type { WordStatus } from '../types';
import { db } from '../db';
import { useGameStore } from './useGameStore';

interface WordStore {
  statuses: Map<string, WordStatus>;
  loaded: boolean;
  load: () => Promise<void>;
  getStatus: (word: string) => WordStatus;
  setStatus: (word: string, status: WordStatus) => Promise<void>;
}

export const useWordStore = create<WordStore>((set, get) => ({
  statuses: new Map(),
  loaded: false,

  async load() {
    const records = await db.words.toArray();
    const map = new Map<string, WordStatus>(records.map((r) => [r.word, r.status]));
    set({ statuses: map, loaded: true });
  },

  getStatus(word: string): WordStatus {
    return get().statuses.get(word.toLowerCase()) ?? 0;
  },

  async setStatus(word: string, status: WordStatus) {
    const key = word.toLowerCase();
    const prev = get().statuses.get(key) ?? 0;
    await db.words.put({ word: key, status, updatedAt: Date.now() });
    set((s) => {
      const next = new Map(s.statuses);
      next.set(key, status);
      return { statuses: next };
    });
    // Marcar una palabra cuenta como actividad del día (racha).
    if (status !== prev) {
      useGameStore.getState().touch();
    }
  },
}));
