import { describe, expect, test } from 'bun:test';
import { extractJson, parseGeneration, repairJson } from './textGen';

describe('extractJson', () => {
  test('quita fences de markdown', () => {
    expect(extractJson('```json\n{"a":1}\n```')).toBe('{"a":1}');
  });

  test('quita razonamiento <think> y texto alrededor', () => {
    const raw = '<think>hmm</think>Sure! Here it is: {"a":1} hope it helps';
    expect(extractJson(raw)).toBe('{"a":1}');
  });
});

describe('repairJson', () => {
  test('escapa saltos de línea literales dentro de strings', () => {
    const broken = '{"text":"line one\nline two"}';
    expect(() => JSON.parse(repairJson(broken))).not.toThrow();
    expect(JSON.parse(repairJson(broken)).text).toBe('line one\nline two');
  });

  test('elimina comas colgantes', () => {
    expect(JSON.parse(repairJson('{"a":1,}'))).toEqual({ a: 1 });
    expect(JSON.parse(repairJson('{"a":[1,2,],}'))).toEqual({ a: [1, 2] });
  });
});

describe('parseGeneration', () => {
  test('JSON válido directo', () => {
    const out = parseGeneration('{"title":"T","text":"Body.","keyWords":["Word","other "]}');
    expect(out.title).toBe('T');
    expect(out.keyWords).toEqual(['word', 'other']); // lowercase + trim
  });

  test('JSON con fences y saltos de línea sin escapar (camino de reparación)', () => {
    const raw = '```json\n{"title":"T","text":"a\nb","keyWords":[]}\n```';
    expect(parseGeneration(raw).text).toBe('a\nb');
  });

  test('JSON irreparable: extracción por regex', () => {
    // Estructura rota (llave sin cerrar) pero con campos reconocibles.
    const raw = '{"title":"My Title","text":"Some text here","keyWords":["alpha","beta"] oops';
    const out = parseGeneration(raw);
    expect(out.title).toBe('My Title');
    expect(out.text).toBe('Some text here');
    expect(out.keyWords).toEqual(['alpha', 'beta']);
  });

  test('salida imposible lanza error', () => {
    expect(() => parseGeneration('the model refused to answer')).toThrow();
  });

  test('keyWords ausente devuelve array vacío', () => {
    expect(parseGeneration('{"title":"T","text":"B"}').keyWords).toEqual([]);
  });
});
