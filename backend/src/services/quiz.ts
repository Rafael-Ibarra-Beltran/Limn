// Quiz de comprensión lectora: 3-5 preguntas de opción múltiple generadas
// bajo demanda con el proveedor de IA configurado. Cacheado en disco.

import { resolveConfig } from './aiConfig';
import { chat, extractJson, repairJson } from './textGen';
import type { QuizQuestion } from '../types';

export async function generateQuiz(text: string, level: string): Promise<QuizQuestion[]> {
  const config = resolveConfig();
  if (!config) {
    throw new Error('No AI provider configured. Open Settings in the app or set env vars.');
  }

  const prompt = `Create 4 simple multiple-choice reading-comprehension questions about the passage below, for a CEFR ${level} English learner. Questions should check understanding of the main ideas, not obscure details. Each question has exactly 4 options and exactly one correct answer, plus a one-sentence explanation of why that answer is correct.

PASSAGE:
${text}

Return JSON only:
{ "questions": [ { "q": "...", "options": ["...","...","...","..."], "answer": 0, "explanation": "..." } ] }
"answer" is the 0-based index of the correct option. No markdown, no extra prose.
The JSON must be strictly valid: escape double quotes as \\" inside strings.`;

  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const raw = await chat(config, prompt, undefined, true);
    try {
      const questions = parseQuiz(raw);
      if (questions.length >= 3) return questions.slice(0, 5);
      throw new Error(`Only ${questions.length} valid questions`);
    } catch (e) {
      lastError = e;
      console.warn(`quiz: respuesta no válida (intento ${attempt}/2):`, String(e));
    }
  }
  throw new Error(`Quiz generation failed after 2 attempts (${String(lastError)})`);
}

// Parsea y filtra: solo preguntas con 4 opciones y answer 0-3.
export function parseQuiz(raw: string): QuizQuestion[] {
  const s = extractJson(raw);
  let parsed: { questions?: unknown };
  try {
    parsed = JSON.parse(s);
  } catch {
    parsed = JSON.parse(repairJson(s));
  }
  if (!Array.isArray(parsed.questions)) return [];

  const out: QuizQuestion[] = [];
  for (const q of parsed.questions as Record<string, unknown>[]) {
    const options = Array.isArray(q.options) ? q.options.map(String) : [];
    const answer = Number(q.answer);
    if (
      typeof q.q === 'string' && q.q.trim() &&
      options.length === 4 &&
      Number.isInteger(answer) && answer >= 0 && answer <= 3
    ) {
      out.push({
        q: q.q.trim(),
        options,
        answer,
        explanation: typeof q.explanation === 'string' ? q.explanation.trim() : '',
      });
    }
  }
  return out;
}
