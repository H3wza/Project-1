import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '../shared/types';
import { askPuter, whyPuter } from '../src/lib/puter';

const help: Task = { task: 'help', title: 'a', step: 'b', before: [], have: [], question: '' }, picture: Task = { task: 'picture', title: 'a', pitch: 'b', materials: [] };
/** Puter, answering with these pieces, or failing. */
const answer = (pieces: object[], fail?: unknown) => { const chat = vi.fn(async () => { if (fail) throw fail; return (async function* () { yield* pieces; })(); }); vi.stubGlobal('window', { puter: { ai: { chat } } }); return chat; };
const ask = (task: Parameters<typeof askPuter>[0], onText = () => {}) => askPuter(task, { signal: new AbortController().signal, onText });
afterEach(() => vi.unstubAllGlobals());

describe('live ideas through a visitor’s own Puter account', () => {
  it('knows what went wrong, in every shape it is reported in', () => {
    expect(whyPuter({ code: 'insufficient_funds' })).toBe('used_up'); expect(whyPuter({ error: { status: 402 } })).toBe('used_up'); expect(whyPuter({ metadata: { usage_limited: true } })).toBe('used_up');
    expect(whyPuter({ error: { code: 'auth_canceled' } })).toBe('sign_in'); expect(whyPuter({ status: 429 })).toBe('busy'); expect(whyPuter({ code: 'network_error' })).toBe('offline'); expect(whyPuter(undefined)).toBe('failed');
  });
  it('joins the text and leaves the thinking out', async () => {
    answer([{ type: 'reasoning', reasoning: 'hm' }, { type: 'text', text: 'Glue ' }, { type: 'text', text: 'it.' }]);
    const heard: string[] = []; expect(await askPuter(help, { signal: new AbortController().signal, onText: t => heard.push(t) })).toBe('Glue it.'); expect(heard).toEqual(['Glue ', 'Glue it.']);
  });
  it('fails on an error or a refusal inside the answer', async () => {
    answer([{ type: 'text', text: 'x' }, { type: 'error', message: 'no' }]); await expect(ask(help)).rejects.toBe('failed');
    answer([{ stopReason: 'refusal' }]); await expect(ask(help)).rejects.toBe('refused');
  });
  it('asks for no more drawings once the free amount is gone, until something works again', async () => {
    answer([], { code: 'insufficient_funds' }); await expect(ask(help)).rejects.toBe('used_up');
    const chat = answer([{ type: 'text', text: 'ok' }]); await expect(ask(picture)).rejects.toBe('used_up'); expect(chat).not.toHaveBeenCalled();
    await ask(help); await ask(picture); expect(chat).toHaveBeenCalledTimes(2);
  });
});
