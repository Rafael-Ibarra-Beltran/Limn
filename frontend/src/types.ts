export type WordStatus = 0 | 1 | 2; // 0=nueva, 1=aprendiendo, 2=conocida

export type Token = {
  i: number;
  word: string;
  start: number;
  end: number;
  charStart: number;
  charEnd: number;
};

export type Timings = {
  voice: string;
  text: string;
  tokens: Token[];
};

export type LibraryEntry = {
  id: string;
  title: string;
  level: string;
  voice: string;
  audioFile: string;
  timingsFile: string;
  wordCount: number;
  source?: 'library' | 'user';
  keyWords?: string[];
};

export type QuizQuestion = {
  q: string;
  options: string[];   // siempre 4
  answer: number;      // índice 0-3 de la opción correcta
  explanation: string; // feedback breve
};

export type VoiceOption = {
  id: string;
  name: string;
};
