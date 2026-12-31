// What Making mode needs besides the page: a timer that goes on when you leave, reading aloud, a screen that stays on, and help from Claude.
import type { Idea } from '../../shared/types';
import { findClaude } from './ai';
import { WHY } from './session';
import { ring } from './sound';
import { createStore, disk } from './store';

/** One timer at a time. `end` is a moment, so it is still right after a refresh. */
export interface Timer { id: string; title: string; end: number; done?: boolean }
export const timer = createStore<Timer | null>(disk.get<Timer | null>('timer', null));
let clock = 0;
const keep = (t: Timer | null) => { timer.set(t); disk.set('timer', t); clearTimeout(clock); if (t && !t.done) clock = window.setTimeout(check, Math.min(60_000, Math.max(0, t.end - Date.now()))); };
function check() { const t = timer.get(); if (!t || t.done) return; if (Date.now() < t.end) { keep(t); return; } keep({ ...t, done: true }); ring(); }
export const startTimer = (id: string, title: string, minutes: number) => keep({ id, title, end: Date.now() + minutes * 60_000 });
export const stopTimer = () => keep(null);
if (timer.get() && !timer.get()!.done) keep(timer.get());
document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
/** 65 seconds is "1:05". */
export const left = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
/** How long this step asks you to wait, in minutes, or 0. */
export function waitIn(text: string) { const m = /(\d+)(?:\s*(?:to|-|–)\s*(\d+))?\s*(minute|min|hour)s?\b/i.exec(text); return m ? Math.min(720, Number(m[2] ?? m[1]) * (/hour/i.test(m[3]) ? 60 : 1)) : 0; }

/** Reading aloud uses the voice of the device itself. */
export const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
export const speaking = createStore(false);
export function speak(text: string) { hush(); try { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = 0.95; u.onend = u.onerror = () => speaking.set(false); speaking.set(true); speechSynthesis.speak(u); } catch { speaking.set(false); } }
export function hush() { try { speechSynthesis.cancel(); } catch { /* no voice here */ } speaking.set(false); }

/** Keeps the screen on while you work, where the browser allows it. */
export function stayAwake() {
  let lock: { release(): Promise<void> } | null = null, over = false; const wake = (navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock;
  const hold = () => { if (!document.hidden && !over) void wake?.request('screen').then(l => { if (over) void l.release(); else lock = l; }).catch(() => {}); };
  hold(); document.addEventListener('visibilitychange', hold); return () => { over = true; document.removeEventListener('visibilitychange', hold); void lock?.release().catch(() => {}); };
}

/** Asks Claude about one step. The words come in one by one. */
export async function askHelp(idea: Idea, at: number, question: string, signal: AbortSignal, onText: (t: string) => void): Promise<void> {
  const ask = await findClaude(); if (!ask) throw new Error(WHY.sign_in);
  const late = AbortSignal.any([signal, AbortSignal.timeout(60_000)]), stopped = new Promise<never>((_, no) => late.addEventListener('abort', () => no(new Error(WHY.slow)), { once: true }));
  try { onText((await Promise.race([ask({ task: 'help', title: idea.title, step: idea.steps[at].do, before: idea.steps.slice(0, at).map(s => s.do), have: [...idea.gather, ...idea.buy, ...idea.tools], question }, { signal: late, onText: t => { if (!signal.aborted) onText(t); } }), stopped])).trim()); }
  catch (e) { const code = (e as { code?: string }).code; throw new Error(code && code in WHY ? WHY[code as 'busy'] : late.aborted ? WHY.slow : WHY.failed); }
}
