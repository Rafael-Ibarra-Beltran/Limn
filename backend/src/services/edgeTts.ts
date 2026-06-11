import { EdgeTTS } from '@andresaya/edge-tts';
import { mkdirSync } from 'fs';
import path from 'path';
import type { Timings } from '../types';
import { tokenize, type WordBoundary } from '../lib/tokenize';

export { tokenize };

export async function synthesize(
  text: string,
  voice: string,
  outDir: string,
  baseName: string
): Promise<{ audioFile: string; timings: Timings }> {
  mkdirSync(outDir, { recursive: true });

  const tts = new EdgeTTS();
  await tts.synthesize(text, voice);

  const returnedPath = await tts.toFile(path.join(outDir, baseName));
  const audioFile = path.basename(String(returnedPath || `${baseName}.mp3`));

  const boundaries = tts.getWordBoundaries() as WordBoundary[];
  const tokens = tokenize(text, boundaries);
  const timings: Timings = { voice, text, tokens };

  return { audioFile, timings };
}

export function listVoices(): { id: string; name: string }[] {
  return [
    { id: 'en-US-AriaNeural', name: 'Aria (US, Female)' },
    { id: 'en-US-GuyNeural', name: 'Guy (US, Male)' },
    { id: 'en-US-JennyNeural', name: 'Jenny (US, Female)' },
    { id: 'en-US-AndrewNeural', name: 'Andrew (US, Male)' },
    { id: 'en-GB-SoniaNeural', name: 'Sonia (UK, Female)' },
    { id: 'en-GB-RyanNeural', name: 'Ryan (UK, Male)' },
    { id: 'en-AU-NatashaNeural', name: 'Natasha (AU, Female)' },
    { id: 'en-AU-WilliamNeural', name: 'William (AU, Male)' },
    { id: 'en-IN-NeerjaNeural', name: 'Neerja (IN, Female)' },
  ];
}
