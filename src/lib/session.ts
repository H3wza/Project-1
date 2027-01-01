// The current answers and ideas, and the work of getting new ones. It carries on while the person moves between pages.
import { COLOURS, SOLDER, TIMES, TOOLS, WANTS, WHO } from '../../shared/words';
import { promptByHand } from '../../shared/prompts';
import type { AiError, Answers, Idea, Nudge } from '../../shared/types';
import { AskError, findClaude, inClaude } from './ai';
import { cleanArt } from './art';
import { cleanIdea, objectsIn, pastedIdeas } from './parse';
import { den } from './places';
import { denOf, told } from '../rooms';
import { shelf } from './shelf';
import { play } from './sound';
import { createStore, disk } from './store';

const text = (v: unknown) => (typeof v === 'string' ? v.slice(0, 300) : '');
function savedAnswers(): Answers {
  const a = disk.get<Partial<Answers>>('answers', {});
  return { want: a.want && a.want in WANTS ? a.want : 'any', time: a.time !== undefined && a.time in TIMES ? a.time : 2, stuff: text(a.stuff), about: text(a.about), solder: a.solder && a.solder in SOLDER ? a.solder : undefined, tools: a.tools && a.tools in TOOLS ? a.tools : undefined, colour: a.colour && a.colour in COLOURS ? a.colour : undefined, who: a.who && a.who in WHO ? a.who : undefined };
}

interface Session {
  answers: Answers;
  ideas: Idea[];
  /** null while we have not looked yet */
  live: boolean | null;
  /** How many ideas are still on their way. */
  waiting: number;
  since: number;
  /** How many ideas there were before this search, so the page can turn to the new ones. */
  from: number;
  writing: boolean;
  note: string;
  canRetry: boolean;
  drawing: string[];
}
export const session = createStore<Session>({
  answers: savedAnswers(), ideas: disk.get<Idea[]>('ideas', []), live: null,
  waiting: 0, since: 0, from: 0, writing: false, note: '', canRetry: false, drawing: [],
});
den.set(denOf(session.get().answers.want));
const { get, patch } = { get: session.get, patch: session.patch.bind(session) };

export function setAnswers(part: Partial<Answers>) {
  const answers = { ...get().answers, ...part };
  patch({ answers }); disk.set('answers', answers); den.set(denOf(answers.want));
}
function setIdeas(ideas: Idea[]) { patch({ ideas }); disk.set('ideas', ideas.slice(-12)); }

export const WHY: Record<AiError, string> = {
  no_key: 'Live AI is not switched on yet.',
  setup: 'Live AI is not set up correctly yet, so the site owner needs to check the key.',
  too_many: 'That is the limit for now. Please try again later.',
  busy: 'Claude is very busy right now. Please try again in a minute.',
  refused: 'Claude could not help with those answers. Try changing them.',
  slow: 'Claude took too long to answer. Please try again.',
  offline: 'The connection dropped. Check your internet and try again.',
  not_allowed: 'Claude was not allowed to run. If you are not signed in to Claude, sign in first. If you are, reload the page and choose allow when it asks.',
  sign_in: 'New ideas need a Claude sign-in. Sign in to Claude, then try again.',
  failed: 'Claude did not answer this time. Please try again.',
};
const codeOf = (e: unknown): AiError => (e instanceof AskError ? e.code : 'failed');

/** Stops waiting when nothing useful has happened for too long, so nobody is left watching a loader. */
function patience(stop: AbortController, first: number, later: number) {
  let timer = setTimeout(() => stop.abort('slow'), first);
  return { more() { clearTimeout(timer); timer = setTimeout(() => stop.abort('slow'), later); }, done() { clearTimeout(timer); } };
}

let run: AbortController | null = null;
let pen = new AbortController();
let last: Nudge = '';
export const stop = () => { run?.abort('stopped'); pen.abort(); pen = new AbortController(); };
export const retry = () => find(last);

/** Looks for Claude early, so the first page can say if a sign-in is needed. */
export const peek = () => void findClaude().then(ask => { if (!get().waiting) patch({ live: !!ask }); });

export async function find(nudge: Nudge, fresh = false) {
  if (get().waiting) return;
  const mine = (run = new AbortController());
  const before = get().ideas, seen = before.map(i => i.title), start = fresh ? [] : before;
  if (fresh) { pen.abort(); pen = new AbortController(); }
  last = nudge;
  patch({ ideas: start, waiting: 3, since: Date.now(), from: start.length, writing: false, canRetry: false, note: 'Thinking of 3 ideas for you…' });

  const ask = await findClaude();
  patch({ live: !!ask });
  const answers = told(get().answers), got: Idea[] = [];
  let note = '', canRetry = false;

  if (!ask) {
    const { pickExamples } = await import('./examples');
    got.push(...pickExamples(answers, before.map(i => i.id), nudge).map(i => ({ ...i, want: answers.want })));
    note = got.length ? (inClaude() ? 'These are ready-made examples. Sign in to Claude and open this page again to get your own.' : 'Live AI is off here, so these are ready-made examples.') : 'That is every example we have for those answers. Try changing them.';
  } else {
    if (!mine.signal.aborted) patch({ note: window.claude ? 'Thinking of 3 ideas for you… If Claude asks for permission, choose allow.' : 'Thinking of 3 ideas for you…' });
    const wait = patience(mine, 150_000, 60_000), stamp = Date.now().toString(36);
    let read = 0;
    const take = (all: string) => {
      if (mine.signal.aborted) return;
      if (all && !get().writing) patch({ writing: true, note: 'Writing your first idea…' });
      if (all) wait.more();
      for (const raw of objectsIn(all).slice(read)) {
        read++;
        const idea = got.length < 3 ? cleanIdea(raw, answers, `ai-${stamp}-${got.length}`) : null;
        if (!idea) continue;
        got.push(idea);
        const left = 3 - got.length;
        patch({ ideas: [...get().ideas, idea], waiting: Math.max(1, left), note: left ? `${got.length} of 3 ready.` : 'Almost done.' });
        play('idea'); void draw(idea);
      }
    };
    try {
      mine.signal.throwIfAborted();
      // Racing the stop signal means the button always works, even if the request itself hangs.
      const stopped = new Promise<never>((_, no) => mine.signal.addEventListener('abort', () => no(new AskError('failed')), { once: true }));
      take(await Promise.race([ask({ task: 'ideas', answers, seen, nudge }, { signal: mine.signal, onText: take }), stopped]));
      if (!got.length) throw new AskError('failed');
      if (got.length < 3) note = 'Claude sent fewer ideas than usual this time.';
    } catch (e) {
      const why = mine.signal.aborted ? mine.signal.reason : codeOf(e);
      if (why === 'stopped') note = 'Stopped.';
      else if (got.length) note = 'Claude stopped early, so there are fewer ideas this time.';
      else { note = WHY[why as AiError] ?? WHY.failed; canRetry = why !== 'not_allowed'; }
    } finally { wait.done(); }
  }

  let ideas = ask ? get().ideas : [...start, ...got];
  if (!got.length && !ideas.length && before.length) { ideas = before; note += ' Your last ideas are still here.'; }
  patch({ waiting: 0, writing: false, note, canRetry });
  setIdeas(ideas);
}

/** The question to paste into a Claude chat, for someone who has no live ideas here. */
export const question = () => promptByHand({ task: 'ideas', answers: told(get().answers), seen: get().ideas.map(i => i.title), nudge: '' });
/** Adds the ideas from the answer that came back. False when there are none in it. */
export function takeAnswer(text: string): boolean {
  const got = pastedIdeas(text.slice(0, 200_000), told(get().answers), `ai-${Date.now().toString(36)}`), before = get().ideas; if (!got.length || get().waiting) return false;
  patch({ from: before.length, since: Date.now(), canRetry: false, note: `${got.length === 1 ? 'Your idea is' : `Your ${got.length} ideas are`} here.` });
  setIdeas([...before, ...got]); play('idea'); return true;
}

/** Draws one picture. If it fails, the idea keeps its plain parcel and the plan page offers another try. */
export async function draw(idea: Idea) {
  if (get().drawing.includes(idea.id)) return;
  patch({ drawing: [...get().drawing, idea.id] });
  const mine = new AbortController(), cancel = () => mine.abort();
  pen.signal.addEventListener('abort', cancel, { once: true });
  const wait = patience(mine, 120_000, 60_000);
  try {
    const ask = await findClaude();
    if (!ask) return;
    const stopped = new Promise<never>((_, no) => mine.signal.addEventListener('abort', () => no(new AskError('failed')), { once: true }));
    const all = await Promise.race([
      ask({ task: 'picture', title: idea.title, pitch: idea.pitch, materials: [...idea.gather, ...idea.buy] }, { signal: mine.signal, onText: t => { if (t) wait.more(); } }), stopped]);
    const pic = cleanArt((objectsIn(all).find(Boolean) as { svg?: unknown } | undefined)?.svg);
    if (!pic) return;
    setIdeas(get().ideas.map(i => (i.id === idea.id ? { ...i, pic } : i)));
    const kept = shelf.get(idea.id);
    if (kept) shelf.save(kept, { pic });
  } catch { /* the parcel stays */ } finally {
    wait.done(); pen.signal.removeEventListener('abort', cancel);
    patch({ drawing: get().drawing.filter(id => id !== idea.id) });
  }
}

void findClaude().then(ask => patch({ live: !!ask }));

// Examples that were kept before they had pictures get theirs now.
const bare = (i: Idea) => i.id.startsWith('m-') && !i.pic;
if (get().ideas.some(bare) || shelf.all().some(bare)) void import('./examples').then(({ pictureOf }) => {
  for (const p of shelf.all().filter(bare)) { const pic = pictureOf(p.id); if (pic) shelf.save(p, { pic }); }
  if (get().ideas.some(bare)) setIdeas(get().ideas.map(i => (bare(i) ? { ...i, pic: pictureOf(i.id) } : i)));
}).catch(() => {});
