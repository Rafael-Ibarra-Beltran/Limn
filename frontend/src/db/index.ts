import Dexie, { type Table } from 'dexie';
import type { WordStatus } from '../types';

export interface WordRecord {
  word: string; // PK, lowercase
  status: WordStatus;
  updatedAt: number;
}

export interface TextRecord {
  id: string; // PK
  title: string;
  text: string;
  level: string;
  voice: string;
  audioFile: string;
  timingsFile: string;
  wordCount: number;
  source: 'library' | 'user';
  createdAt: number;
  keyWords?: string[];
}

export interface StatsRecord {
  key: string; // PK
  value: number | string;
}

export interface AchievementRecord {
  id: string; // PK
  unlockedAt: number;
}

class LimnDB extends Dexie {
  words!: Table<WordRecord, string>;
  texts!: Table<TextRecord, string>;
  stats!: Table<StatsRecord, string>;
  achievements!: Table<AchievementRecord, string>;

  constructor() {
    super('limn');
    this.version(1).stores({
      words: 'word',
      texts: 'id',
      stats: 'key',
      achievements: 'id',
    });
    // v2: indexa source y createdAt para poder consultar/ordenar textos de usuario
    this.version(2).stores({
      words: 'word',
      texts: 'id, source, createdAt',
      stats: 'key',
      achievements: 'id',
    });
    // v3: reseteo de biblioteca (jun 2026) — los audios/timings viejos ya no
    // existen en disco, así que se limpian los textos guardados una sola vez.
    this.version(3).stores({
      words: 'word',
      texts: 'id, source, createdAt',
      stats: 'key',
      achievements: 'id',
    }).upgrade((tx) => tx.table('texts').clear());
  }
}

export const db = new LimnDB();
