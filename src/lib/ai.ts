// Three ways to reach Claude, tried in this order:
//   1. Inside Claude (a published artifact), the page asks through the visitor's own Claude account.
//   2. On our own website, the page asks our server, api/claude.ts, which holds the secret key.
//   3. Without that key, a visitor of our website can sign in to Puter, lib/puter.ts, and their own account pays.
// With none of them, the app shows written examples.
import type { AiError, Line, Task } from '../../shared/types';
import { promptFor } from '../../shared/prompts';
import { askPuter, signedIn } from './puter';

export class AskError extends Error { constructor(public code: AiError) { super(code); } }
type Listen = { signal: AbortSignal; onText(all: string): void };
type Ask = (task: Task, listen: Listen) => Promise<string>;
type Sample = ((prompt: string, options: object) => Promise<{ text: string }>) & { limits?(): Promise<{ images?: object }> };
declare global { interface Window { claude?: { use?(name: string): Promise<unknown> } } }

const HOST_CODES: Record<string, AiError> = { not_granted: 'not_allowed', rate_limited: 'too_many', session_expired: 'sign_in', refused: 'refused' };

const insideClaude = (sample: Sample): Ask => async (task, { signal, onText }) => {
  try { return (await sample(promptFor(task), { cache: false, effort: 'low', ...(task.task === 'photo' && { images: new Blob([Uint8Array.from(atob(task.image), c => c.charCodeAt(0))], { type: 'image/jpeg' }) }), signal, onText: (u: { text: string }) => onText(u.text) })).text; }
  catch (e) { throw new AskError(HOST_CODES[(e as { code?: string })?.code ?? ''] ?? 'failed'); }
};

const throughServer: Ask = async (task, { signal, onText }) => {
  let reply: Response;
  try { reply = await fetch('/api/claude', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(task), signal }); }
  catch { throw new AskError('offline'); }
  if (!reply.ok || !reply.body) throw new AskError(((await reply.json().catch(() => null)) as { error?: AiError } | null)?.error ?? 'failed');
  const reader = reply.body.pipeThrough(new TextDecoderStream()).getReader();
  let all = '', rest = '';
  for (;;) {
    const { done, value } = await reader.read().catch(() => { throw new AskError('offline'); });
    if (done) throw new AskError('offline'); // the reply must end with its own "done" line
    const lines = (rest + value).split('\n'); rest = lines.pop()!;
    for (const line of lines.filter(Boolean)) {
      const l = JSON.parse(line) as Line;
      if ('t' in l) onText((all += l.t));
      if ('error' in l) throw new AskError(l.error);
      if ('done' in l) return all;
    }
  }
};

const throughPuter: Ask = (task, listen) => askPuter(task, listen).catch((why: AiError) => { throw new AskError(why); });

/** True when the page is open inside Claude, where asking needs the visitor's own sign-in. */
export const inClaude = () => !!window.claude?.use;
let asked: Promise<Sample | null> | undefined;

async function connect(): Promise<Ask | null> {
  if (window.claude?.use) {
    // Without a sign-in the answer can take a minute to come, so stop waiting after 12 seconds. A late yes still counts next time.
    asked ??= window.claude.use('sample').catch(() => null) as Promise<Sample | null>;
    const sample = await Promise.race([asked, new Promise<null>(no => setTimeout(no, 12_000, null))]);
    return sample ? insideClaude(sample) : null;
  }
  try {
    const r = await fetch('/api/claude', { signal: AbortSignal.timeout(8000) });
    if (r.ok && ((await r.json()) as { ready?: boolean }).ready) return throughServer;
  } catch { /* no server here */ }
  return (await signedIn()) ? throughPuter : null;
}
let found: Promise<Ask | null> | null = null;
/** Finds a way to reach Claude. A failed search is tried again next time. */
export async function findClaude(): Promise<Ask | null> {
  const ask = await (found ??= connect());
  if (!ask) found = null;
  return ask;
}
/** Can Claude look at a photo here? Inside Claude that depends on what the page has declared and on who is looking. */
export async function canSee(): Promise<boolean> {
  if (!(await findClaude())) return false; if (!inClaude()) return true;
  try { return !!(await (await asked)?.limits?.())?.images; } catch { return false; }
}
