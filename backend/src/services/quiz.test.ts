import { describe, expect, test } from 'bun:test';
import { parseQuiz } from './quiz';

const valid = {
  questions: [
    { q: '¿Q1?', options: ['a', 'b', 'c', 'd'], answer: 2, explanation: 'porque sí' },
    { q: '¿Q2?', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: '' },
  ],
};

describe('parseQuiz', () => {
  test('parsea JSON limpio', () => {
    const qs = parseQuiz(JSON.stringify(valid));
    expect(qs.length).toBe(2);
    expect(qs[0].answer).toBe(2);
  });

  test('tolera fences de markdown', () => {
    const qs = parseQuiz('```json\n' + JSON.stringify(valid) + '\n```');
    expect(qs.length).toBe(2);
  });

  test('descarta preguntas inválidas (opciones != 4, answer fuera de rango)', () => {
    const mixed = {
      questions: [
        valid.questions[0],
        { q: 'mala', options: ['a', 'b'], answer: 0, explanation: '' },
        { q: 'mala2', options: ['a', 'b', 'c', 'd'], answer: 7, explanation: '' },
      ],
    };
    const qs = parseQuiz(JSON.stringify(mixed));
    expect(qs.length).toBe(1);
  });

  test('respuesta sin questions devuelve vacío', () => {
    expect(parseQuiz('{"foo": 1}')).toEqual([]);
  });
});
