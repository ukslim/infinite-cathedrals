import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { answerOf, itemsOf, type Question } from '../tools/review';

const items = itemsOf(readFileSync('TODO.md', 'utf8')), questions = JSON.parse(readFileSync('review/questions.json', 'utf8')) as Question[];
describe('review', () => {
  it('finds everything there is to choose from in TODO.md', () => {
    expect(items.length).toBeGreaterThan(0); expect(new Set(items.map((i) => i.n)).size).toBe(items.length);
    const rows = readFileSync('TODO.md', 'utf8').split('\n').filter((l) => /^\| \d+ \|/.test(l)); expect(items.length).toBe(rows.length);
    for (const i of items) expect(i.title && i.size, String(i.n)).toBeTruthy();
  });
  it('asks each question once, with somewhere to look', () => { expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length); for (const q of questions) expect(q.ask && q.view && q.salts.length, q.id).toBeTruthy(); });
  it('takes only answers that were offered', () => {
    const n = items[0].n;
    expect(answerOf({ id: 'water-table', answer: 'Love it', note: ' Lovely ' }, questions, items)).toEqual(['water-table', { answer: 'Love it', note: 'Lovely', seen: undefined }]);
    expect(answerOf({ id: 'next-2', answer: [n] }, questions, items)[1].answer).toEqual([n]);
    for (const bad of [{ id: 'nothing', answer: 'Love it' }, { id: 'water-table', answer: 'Perhaps' }, { id: 'next-2', answer: [n, n] }, { id: 'next-2', answer: [9999] }, null]) expect(() => answerOf(bad, questions, items)).toThrow();
  });
});
