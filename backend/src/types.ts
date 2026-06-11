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

export type QuizQuestion = {
  q: string;
  options: string[];   // siempre 4
  answer: number;      // índice 0-3 de la opción correcta
  explanation: string; // feedback breve
};

export type LibraryEntry = {
  id: string;
  title: string;
  level: string;
  voice: string;
  audioFile: string;
  timingsFile: string;
  wordCount: number;
};
