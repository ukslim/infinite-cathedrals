/** The part of the dev server behind /review: hands out the questions, and writes answers to review/answers.json. */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

export interface Question { id: string; title: string; ask: string; about: string; view: string; /** Another page to show in place of the nave. */ page?: string; salts: string[]; kind?: 'order'; options?: string[]; clips?: [string, string][]; /** Answered and acted on: no longer asked. Kept so that its answer still means something, and its id is not used again. */ settled?: true }
/** `answer` is one of the options, or for an ordering, the numbers of items in TODO.md. `seen` is where the visitor stood, as a link into the building. */
export interface Answer { answer?: string | number[]; note?: string; seen?: string; at: string }
export interface Item { n: number; title: string; more: string; size: string; notes: string }

/** The things to choose from in TODO.md. */
export function itemsOf(todo: string): Item[] {
  const part = todo.split(/^## /m).find((s) => s.startsWith('To choose from')) ?? '';
  return [...part.matchAll(/^\| *(\d+) *\| *\*\*(.+?)\*\*(.*?) *\| *(.*?) *\| *(.*?) *\|$/gm)].map(([, n, title, more, size, notes]) => ({ n: Number(n), title, more: more.replace(/^[:,]? */, ''), size, notes }));
}
/** What the page shows: open questions, and in an ordering only things still to be built. */
export function asked(questions: Question[], items: Item[], answers: Record<string, Answer>) {
  const open = questions.filter((q) => !q.settled), still = (a: Answer): Answer => (Array.isArray(a.answer) ? { ...a, answer: a.answer.filter((n) => items.some((i) => i.n === n)) } : a);
  return { questions: open.map((q) => ({ ...q, options: q.options ?? OPINIONS })), items, answers: Object.fromEntries(open.filter((q) => answers[q.id]).map((q) => [q.id, still(answers[q.id])])) };
}
/** Checks an answer from the page. Throws if it is not one. */
export function answerOf(body: unknown, questions: Question[], items: Item[]): [string, Omit<Answer, 'at'>] {
  const { id, answer, note, seen } = (body ?? {}) as Record<string, unknown>, q = questions.find((x) => x.id === id && !x.settled), text = (x: unknown, most: number) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, most) : undefined);
  if (!q) throw new Error('No such question');
  const known = q.kind === 'order' ? Array.isArray(answer) && new Set(answer).size === answer.length && answer.every((n) => items.some((i) => i.n === n)) : typeof answer === 'string' && (q.options ?? OPINIONS).includes(answer);
  if (answer !== undefined && !known) throw new Error('Not one of the answers');
  return [q.id, { answer: Array.isArray(answer) && !answer.length ? undefined : (answer as Answer['answer']), note: text(note, 4000), seen: text(seen, 300) }];
}
export const OPINIONS = ['Love it', 'Like it', 'Could be better', 'Take it out'];

export function review(): Plugin {
  return {
    name: 'review', apply: 'serve',
    configureServer(server) {
      const at = (name: string) => resolve(server.config.root, name), json = (name: string) => JSON.parse(readFileSync(at(name), 'utf8')), file = 'review/answers.json', answers = (): Record<string, Answer> => (existsSync(at(file)) ? json(file) : {});
      const all = () => asked(json('review/questions.json'), itemsOf(readFileSync(at('TODO.md'), 'utf8')), answers());
      server.middlewares.use('/api/review', async (req, res) => {
        const reply = (status: number, body: unknown) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(body)); };
        try {
          if (req.method === 'GET') return reply(200, all());
          // Asking for JSON stops other web sites from posting here: a browser checks with us first, and Vite says no.
          if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) return reply(405, { error: 'Send JSON' });
          let text = ''; for await (const part of req) if ((text += part).length > 20000) return reply(413, { error: 'Too long' });
          const { questions, items } = all(), [id, given] = answerOf(JSON.parse(text), questions, items), kept = answers();
          if (given.answer === undefined && !given.note) delete kept[id]; else kept[id] = { ...given, at: new Date().toISOString() };
          writeFileSync(at(`${file}.new`), `${JSON.stringify(kept, null, 2)}\n`); renameSync(at(`${file}.new`), at(file)); // never half a file
          reply(200, { answer: kept[id] ?? null });
        } catch (e) { reply(400, { error: (e as Error).message }); }
      });
    },
  };
}
