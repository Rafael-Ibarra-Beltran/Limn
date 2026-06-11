import { create } from 'zustand';
import type { LibraryEntry } from '../types';
import { db, type TextRecord } from '../db';
import { deleteCacheFiles } from '../lib/api';

interface TextStore {
  userTexts: LibraryEntry[];
  loaded: boolean;
  load: () => Promise<void>;
  save: (entry: LibraryEntry, text: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

function toEntry(r: TextRecord): LibraryEntry {
  return {
    id: r.id,
    title: r.title,
    level: r.level,
    voice: r.voice,
    audioFile: r.audioFile,
    timingsFile: r.timingsFile,
    wordCount: r.wordCount,
    source: r.source,
    keyWords: r.keyWords,
  };
}

export const useTextStore = create<TextStore>((set) => ({
  userTexts: [],
  loaded: false,

  async load() {
    const records = await db.texts.where('source').equals('user').reverse().sortBy('createdAt');
    set({ userTexts: records.map(toEntry), loaded: true });
  },

  async save(entry: LibraryEntry, text: string) {
    const record: TextRecord = {
      id: entry.id,
      title: entry.title,
      text,
      level: entry.level,
      voice: entry.voice,
      audioFile: entry.audioFile,
      timingsFile: entry.timingsFile,
      wordCount: entry.wordCount,
      source: 'user',
      createdAt: Date.now(),
      keyWords: entry.keyWords,
    };
    await db.texts.put(record);
    set((s) => ({ userTexts: [entry, ...s.userTexts.filter((t) => t.id !== entry.id)] }));
  },

  async remove(id: string) {
    const rec = await db.texts.get(id);
    await db.texts.delete(id);
    if (rec) await deleteCacheFiles([rec.audioFile, rec.timingsFile].filter(Boolean));
    set((s) => ({ userTexts: s.userTexts.filter((t) => t.id !== id) }));
  },
}));
