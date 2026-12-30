/** Asks about things in the building while showing them. Questions come from review/questions.json and TODO.md; answers go to review/answers.json. See tools/review.ts. */
import type { Answer, Item, Question } from '../tools/review';

type Asked = Question & { options: string[] };
type Hall = Window & { visit?: (query: string, salt: string) => void; where?: () => string };
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, frame = $<HTMLIFrameElement>('frame'), clip = $<HTMLVideoElement>('clip'), note = $<HTMLTextAreaElement>('note');
const button = (text: string, on: () => void, pressed?: boolean) => { const b = document.createElement('button'); b.textContent = text; b.onclick = on; if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed)); return b; };
const say = (text: string, bad = false) => { $('state').textContent = text; $('state').classList.toggle('bad', bad); };

let questions: Asked[] = [], items: Item[] = [], answers: Record<string, Answer> = {}, now = 0, salt = '', timer = 0, saving: Promise<unknown> = Promise.resolve();
const hall = () => frame.contentWindow as Hall | null;

/** Show a question's subject in a building, or one of its clips. */
function look(s: string, film?: string) {
  const q = questions[now];
  salt = film ?? s; clip.hidden = !film; frame.style.visibility = film ? 'hidden' : 'visible';
  if (film) { clip.src = film; clip.play().catch(() => {}); } else {
    clip.pause();
    if (q.page) frame.src = `./${q.page}?${q.view}#${encodeURIComponent(s)}`; else if (hall()?.visit) hall()!.visit!(q.view, s); else frame.src = `./?quiet&${q.view}#${encodeURIComponent(s)}`;
  }
  drawPlaces();
}
function drawPlaces() {
  const q = questions[now];
  $('which').hidden = $('salts').hidden = q.salts.length < 2 && !q.clips;
  $('which').textContent = q.clips ? 'Look at' : 'Building'; // clicking the one that is chosen goes back to where it started
  $('salts').replaceChildren(...q.salts.map((s) => button(q.clips ? 'Live' : s, () => look(s), salt === s)), ...(q.clips ?? []).map(([name, src]) => button(name, () => look(q.salts[0], src), salt === src)));
}
/** `text` is what the answer to a question looks like in the list. */
const text = (q: Asked) => { const a = answers[q.id]; return !a ? '' : Array.isArray(a.answer) ? a.answer.map((n) => `#${n}`).join(', ') : (a.answer ?? 'Note only'); };
function drawAnswers() {
  const q = questions[now], a = answers[q.id]?.answer, box = $('answers');
  const held = [...box.children].indexOf(document.activeElement!); // drawing afresh must not lose the keyboard's place
  if (q.kind === 'order') {
    const picked = Array.isArray(a) ? a : [];
    box.className = 'order';
    box.replaceChildren(...items.map((i) => {
      const place = picked.indexOf(i.n), b = button('', () => save({ answer: place < 0 ? [...picked, i.n] : picked.filter((n) => n !== i.n) }), place >= 0), part = (tag: string, s: string) => { const e = document.createElement(tag); e.textContent = s; return e; };
      b.append(part('b', place < 0 ? '' : ['1st', '2nd', '3rd'][place] ?? `${place + 1}th`), part('span', `#${i.n} ${i.title}`), part('span', i.size), part('small', [i.more && `${i.more[0].toUpperCase()}${i.more.slice(1)}.`, i.notes].join(' ').trim()));
      return b;
    }));
  } else { box.className = q.options.length === 4 ? 'pair' : 'row'; box.replaceChildren(...q.options.map((o) => button(o, () => save({ answer: a === o ? undefined : o }), a === o))); }
  if (held >= 0) (box.children[held] as HTMLElement | undefined)?.focus();
  $('count').textContent = `${questions.filter((x) => answers[x.id]).length} of ${questions.length} answered`;
  $('all').replaceChildren(...questions.map((x, i) => {
    const li = document.createElement('li'), b = button('', () => go(i)); b.setAttribute('aria-current', String(i === now));
    for (const s of [x.title, text(x)]) { const e = document.createElement('span'); e.textContent = s; b.append(e); }
    li.append(b); return li;
  }));
}
/** Keeps an answer here at once, and in the file as soon as the ones before it are there. */
function save(change: Partial<Answer>) {
  const q = questions[now], a = (answers[q.id] = { ...answers[q.id], ...change, seen: hall()?.where?.() ?? answers[q.id]?.seen, at: '' });
  if ((a.answer === undefined || (Array.isArray(a.answer) && !a.answer.length)) && !a.note) delete answers[q.id];
  drawAnswers(); say('Saving…');
  const body = JSON.stringify({ id: q.id, answer: a.answer, note: a.note, seen: a.seen });
  saving = saving.then(async () => {
    const r = await fetch('./api/review', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true });
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? r.statusText);
    say('Saved');
  }).catch((e) => say(`"${q.title}" was not saved: ${(e as Error).message}. Is the dev server running?`, true));
}
const saveNote = () => { clearTimeout(timer); timer = 0; save({ note: note.value.trim() || undefined }); };
note.oninput = () => { clearTimeout(timer); say(''); timer = window.setTimeout(saveNote, 700); };
const finish = () => { if (timer) saveNote(); };
addEventListener('pagehide', finish);

function go(i: number) {
  finish();
  now = Math.min(questions.length - 1, Math.max(0, i));
  const q = questions[now];
  history.replaceState(null, '', `#${q.id}`);
  $('ask').textContent = q.ask; $('about').textContent = q.about; note.value = answers[q.id]?.note ?? ''; say('');
  $<HTMLButtonElement>('back').disabled = !now; $<HTMLButtonElement>('next').disabled = now === questions.length - 1;
  document.querySelector('aside')!.scrollTop = 0;
  look(q.salts[0]); drawAnswers();
}
$('back').onclick = () => go(now - 1); $('next').onclick = () => go(now + 1);
const fromHash = () => questions.findIndex((q) => q.id === location.hash.slice(1));
addEventListener('hashchange', () => { const i = fromHash(); if (i >= 0 && i !== now) go(i); });

try {
  const r = await fetch('./api/review');
  if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? r.statusText);
  ({ questions, items, answers } = await r.json());
  // Start at the question in the address, or else the first without an answer.
  const asked = fromHash(), open = questions.findIndex((q) => !answers[q.id]);
  go(asked >= 0 ? asked : Math.max(0, open));
} catch (e) { $('ask').textContent = 'The questions could not be loaded'; $('about').textContent = `${(e as Error).message}. This page needs the dev server: npm run dev.`; }
