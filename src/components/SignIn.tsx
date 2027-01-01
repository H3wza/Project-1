// On our own website: the free sign-in that turns on live ideas (lib/puter.ts). Shows nothing where it is not needed or cannot work.
import { useEffect, useState } from 'react';
import { inClaude } from '../lib/ai';
import { loadPuter, MODELS, puter, signIn, TESTING } from '../lib/puter';
import { peek, session } from '../lib/session';

/** True when this visitor has no live ideas yet and could sign in for them. */
export function useSignIn(): boolean {
  const { live } = session.use(), { ready } = puter.use(), wanted = live === false && !inClaude();
  useEffect(() => { if (wanted) void loadPuter(); }, [wanted]);
  return wanted && ready;
}

/** `line` is a sentence with a link in it. Without it there is only the button. */
export function SignIn({ line, onDone }: { line?: boolean; onDone?(): void }) {
  const can = useSignIn(), [state, setState] = useState<'' | 'busy' | 'bad'>('');
  if (!can) return null;
  const start = () => { setState('busy'); void signIn().then(async yes => { if (!yes) { setState('bad'); return; } await peek(); setState(''); onDone?.(); }); };
  const button = <button type="button" className={line ? 'link' : 'main'} disabled={state === 'busy'} onClick={start}>{state === 'busy' ? 'Signing in…' : state === 'bad' ? 'Try signing in again' : line ? 'Sign in free with Puter' : 'Sign in for live ideas'}</button>;
  return line ? <p className="fine" role="status">{state === 'bad' ? 'The sign-in did not finish. Ready-made ideas still work.' : 'Want ideas made just for you?'} {button}</p> : button;
}

const money = (n: number) => `$${n.toFixed(n < 0.1 ? 4 : 2)}`;
/** Only with ?test in the address: which AI answers, and what one set of ideas costs of the free amount. */
export function TestLine() {
  const { model, cost } = puter.use(), { live } = session.use(); if (!TESTING) return null;
  return <p className="test-line"><button type="button" className="link" onClick={() => puter.patch({ model: model === 'quick' ? 'best' : 'quick' })}>AI: {MODELS[model].replace(/^claude-/, '')}</button>{' '}
    {cost ? `3 ideas cost ${money(cost.last)}. Left ${money(cost.left)} of ${money(cost.all)}${cost.last > 0 ? `, so about ${Math.max(0, Math.floor(cost.left / cost.last))} more` : ''}.` : live ? 'Signed in.' : 'Not signed in.'}</p>;
}
