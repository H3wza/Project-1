// Live ideas for visitors of our own website, for free: each visitor signs in to Puter (puter.com), and their own account pays for the AI.
// Nothing of Puter is loaded before someone opens the window about it (components/SignIn.tsx) or has signed in on an earlier visit, and never inside Claude.
import type { AiError, Task } from '../../shared/types';
import { promptFor } from '../../shared/prompts';
import { createStore, disk } from './store';

type Chunk = { type?: string; text?: string; stopReason?: string; message?: string; code?: string };
interface Puter {
  setAuthToken(token: string): void;
  auth: {
    isSignedIn(): boolean;
    signOut(): void;
    getMonthlyUsage(): Promise<{ allowanceInfo?: { monthUsageAllowance?: number; remaining?: number } }>;
  };
  ai: { chat(messages: string, options: object): Promise<AsyncIterable<Chunk>>; chat(prompt: string, image: string, options: object): Promise<AsyncIterable<Chunk>> };
}
declare global { interface Window { puter?: Puter } }

export const MODELS = { quick: 'claude-haiku-5-5', best: 'claude-sonnet-5-6' };
// The most an answer may cost, in tokens, so that a runaway answer cannot eat a visitor's free amount.
const ROOM: Record<Task['task'], number> = { ideas: 12_000, picture: 8000, help: 4000, photo: 4000 };

/** `ready`: the visitor can sign in. `down`: Puter could not be reached, and the visitor has been told. `model` and `cost` are only for the test line, which shows when the address has ?test in it. */
export const puter = createStore({ ready: false, down: false, model: 'quick' as keyof typeof MODELS, cost: null as Cost | null });
/** In dollars. */
export interface Cost { last: number; left: number; all: number }
export const TESTING = typeof location !== 'undefined' && new URLSearchParams(location.search).has('test');

let loading: Promise<Puter | null> | null = null;
/** Fetches Puter's own script, once. Null when it cannot be reached, and then the next call tries again. */
export function loadPuter(): Promise<Puter | null> {
  return (loading ??= new Promise<Puter | null>(done => {
    const tag = document.createElement('script'), end = (p: Puter | null) => { clearTimeout(timer); if (!p) { loading = null; tag.remove(); } puter.patch({ ready: !!p }); done(p); };
    const timer = setTimeout(() => end(null), 10_000);
    tag.src = 'https://js.puter.com/v2/'; tag.async = true;
    tag.onload = () => end(window.puter ?? null); tag.onerror = () => end(null);
    document.head.append(tag);
  }));
}

const PUTER = 'https://puter.com';
/** Puter's sign-in page, for a normal link that opens a new tab. Puter's own `signIn()` opens a small window from code instead, and some browsers and pop-up blockers swallow that one without telling anyone. The link must have rel="opener", because the page answers the tab it came from. */
export const signInPage = (id: string) => `${PUTER}/action/sign-in?embedded_in_popup=true&msg_id=${id}`;
/** Waits for the answer of the sign-in page that was opened with this id. Returns how to stop waiting. */
export function onSignIn(id: string, done: (ok: boolean) => void): () => void {
  const hear = (e: MessageEvent) => {
    const d = e.data as { msg?: string; msg_id?: string; success?: boolean; token?: unknown } | null;
    if (e.origin !== PUTER || d?.msg !== 'puter.token' || d.msg_id !== id) return;
    const ok = !!d.success && typeof d.token === 'string' && !!window.puter;
    if (ok) { window.puter!.setAuthToken(d.token as string); disk.set('puter', true); }
    done(ok);
  };
  addEventListener('message', hear); return () => removeEventListener('message', hear);
}
/** The visitor signed in on this device, now or on an earlier visit. */
export async function signedIn(): Promise<boolean> { return disk.get('puter', false) && !!(await loadPuter())?.auth.isSignedIn(); }

/** Ends it on this device: the sign-in is forgotten and everything that Puter keeps in this browser is removed. The account at Puter itself stays. Load the page again after this, so that Puter's script is gone too. */
export function leavePuter() {
  try { window.puter?.auth.signOut(); } catch { /* the keys go anyway */ }
  disk.drop('puter'); disk.clear(k => /^puter\b/.test(k));
}

/** What went wrong, from any of the shapes in which Puter reports it. */
export function whyPuter(e: unknown): AiError {
  const x = (e ?? {}) as { code?: unknown; status?: unknown; message?: unknown; error?: unknown; metadata?: { usage_limited?: unknown } }, inner = (x.error && typeof x.error === 'object' ? x.error : {}) as typeof x;
  const codes = [x.code, inner.code, x.error], states = [x.status, inner.status], has = (...c: unknown[]) => c.some(v => codes.includes(v) || states.includes(v));
  if (has('insufficient_funds', 'subscription_required', 402) || x.metadata?.usage_limited === true) return 'used_up';
  if (has('auth_canceled', 'reauth_required', 'token_auth_failed', 401)) return 'sign_in';
  if (has('network_error')) return 'offline';
  if (has('request_timeout')) return 'slow';
  if (has('upstream_rate_limited', 'upstream_provider_unavailable', 429, 503)) return 'busy';
  return 'failed';
}

// A free account may ask only a few things at the same moment, so the rest wait here for their turn.
const AT_ONCE = 2;
let busy = 0, used = false;
const queue: (() => void)[] = [];
const turn = () => new Promise<void>(go => { if (busy < AT_ONCE) { busy++; go(); } else queue.push(go); });
const next = () => { const go = queue.shift(); if (go) go(); else busy--; };

/** Asks the AI through the visitor's own Puter account. Fails with an AiError. */
export async function askPuter(task: Task, { signal, onText }: { signal: AbortSignal; onText(all: string): void }): Promise<string> {
  // Once the free amount is gone, do not ask for drawings: each one would open Puter's "upgrade" window again.
  if (used && task.task === 'picture') throw 'used_up' satisfies AiError;
  await turn();
  try {
    signal.throwIfAborted();
    const before = TESTING && task.task === 'ideas' ? await left() : null;
    const options = { model: MODELS[puter.get().model], stream: true, max_tokens: ROOM[task.task], signal };
    const reply = task.task === 'photo' ? await window.puter!.ai.chat(promptFor(task), `data:image/jpeg;base64,${task.image}`, options) : await window.puter!.ai.chat(promptFor(task), options);
    let all = '';
    for await (const c of reply) {
      signal.throwIfAborted();
      if (c.type === 'error') throw c;
      if (c.stopReason === 'refusal') throw 'refused' satisfies AiError;
      if (c.type === 'text' && c.text) onText((all += c.text));
    }
    used = false;
    if (before) void left().then(now => { if (now) puter.patch({ cost: { ...now, last: before.left - now.left } }); });
    return all;
  } catch (e) {
    const why = e === 'refused' ? e : whyPuter(e); if (why === 'used_up') used = true;
    throw why;
  } finally { next(); }
}

/** What is left of this month's free amount. Puter counts in millionths of a cent. */
async function left(): Promise<{ left: number; all: number } | null> {
  const a = (await Promise.race([window.puter!.auth.getMonthlyUsage().catch(() => null), new Promise<null>(no => setTimeout(no, 4000, null))]))?.allowanceInfo;
  return typeof a?.remaining === 'number' && typeof a.monthUsageAllowance === 'number' ? { left: a.remaining / 1e8, all: a.monthUsageAllowance / 1e8 } : null;
}
