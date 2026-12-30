import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { answerOf, asked, itemsOf, type Question } from '../tools/review';

const items = itemsOf(readFileSync('TODO.md', 'utf8')), questions = JSON.parse(readFileSync('review/questions.json', 'utf8')) as Question[];
describe('review', () => {
  it('finds everything there is to choose from in TODO.md', () => {
    expect(items.length).toBeGreaterThan(0); expect(new Set(items.map((i) => i.n)).size).toBe(items.length);
    const rows = readFileSync('TODO.md', 'utf8').split('\n').filter((l) => /^\| \d+ \|/.test(l)); expect(items.length).toBe(rows.length);
    for (const i of items) expect(i.title && i.size, String(i.n)).toBeTruthy();
  });
  it('asks each question once, with somewhere to look', () => { expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length); for (const q of questions) expect(q.ask && (q.view || q.page) && q.salts.length, q.id).toBeTruthy(); });
  it('takes only answers that were offered', () => {
    const n = items[0].n, open: Question = { id: 'open', title: '', ask: '?', about: '', view: '', salts: ['a'] }, some = [open, { ...open, id: 'settled', settled: true as const }, ...questions];
    expect(answerOf({ id: 'open', answer: 'Love it', note: ' Lovely ' }, some, items)).toEqual(['open', { answer: 'Love it', note: 'Lovely', seen: undefined }]);
    expect(answerOf({ id: 'next-4', answer: [n] }, some, items)[1].answer).toEqual([n]);
    for (const bad of [{ id: 'nothing', answer: 'Love it' }, { id: 'settled', answer: 'Love it' }, { id: 'open', answer: 'Perhaps' }, { id: 'next-4', answer: [n, n] }, { id: 'next-4', answer: [9999] }, null]) expect(() => answerOf(bad, some, items)).toThrow();
  });
  it('drops what is settled, but keeps the list of what to build, without what is built', () => {
    const at = '2026-01-01', shown = asked(questions, items, { 'next-4': { answer: [items[1].n, 9999, items[0].n], at }, 'water-table': { answer: 'Love it', at } });
    expect(shown.questions.some((q) => q.settled)).toBe(false); expect(shown.questions.some((q) => q.kind === 'order')).toBe(true); expect(shown.answers).toEqual({ 'next-4': { answer: [items[1].n, items[0].n], at } });
  });
});
