import { create } from 'zustand';
import { db } from '../db';

// Store reducido: solo racha de días. El resto de gamificación (XP, niveles, logros) se quitó.
// Las palabras aprendidas se cuentan directamente de los estados en useWordStore.

export interface GameStore {
  streak: number;
  lastActiveDate: string; // 'YYYY-MM-DD'
  loaded: boolean;

  load: () => Promise<void>;
  touch: () => Promise<void>; // marca actividad de hoy y actualiza la racha
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}

export const useGameStore = create<GameStore>((set, get) => ({
  streak: 0,
  lastActiveDate: '',
  loaded: false,

  async load() {
    const rows = await db.stats.toArray();
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    set({
      streak: Number(map.streak ?? 0),
      lastActiveDate: String(map.lastActiveDate ?? ''),
      loaded: true,
    });
  },

  async touch() {
    const s = get();
    const todayStr = today();
    if (s.lastActiveDate === todayStr) return;
    const diff = s.lastActiveDate ? daysBetween(s.lastActiveDate, todayStr) : 0;
    const streak = diff === 1 ? s.streak + 1 : 1;
    await db.stats.bulkPut([
      { key: 'streak', value: streak },
      { key: 'lastActiveDate', value: todayStr },
    ]);
    set({ streak, lastActiveDate: todayStr });
  },
}));
