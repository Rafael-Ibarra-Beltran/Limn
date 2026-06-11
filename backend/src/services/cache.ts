import { createHash } from 'crypto';
import { existsSync } from 'fs';
import path from 'path';

const CACHE_DIR = path.resolve(import.meta.dir, '../../../data/cache');

export function getCacheDir(): string {
  return CACHE_DIR;
}

export function getHash(text: string, voice: string): string {
  return createHash('sha256').update(`${voice}:${text}`).digest('hex').slice(0, 16);
}

export function isCached(hash: string): boolean {
  return (
    existsSync(path.join(CACHE_DIR, `${hash}.mp3`)) &&
    existsSync(path.join(CACHE_DIR, `${hash}.timings.json`))
  );
}

export function cachedFiles(hash: string): { audioFile: string; timingsFile: string } {
  return {
    audioFile: `${hash}.mp3`,
    timingsFile: `${hash}.timings.json`,
  };
}
