// On our own website: the free sign-in that turns on live ideas (lib/puter.ts). Shows nothing where it is not needed or cannot work.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NAME } from '../../shared/brand';
import { inClaude } from '../lib/ai';
import { loadPuter, MODELS, puter, signIn, TESTING } from '../lib/puter';
import { peek, session } from '../lib/session';
import { Popup } from './Popup';

/** True when this visitor has no live ideas yet and could sign in for them. Puter itself is only loaded once the window below is open. */
export function useSignIn(): boolean {
  const { live } = session.use(), { down } = puter.use();
  return live === false && !inClaude() && !down;
}

/** `line` is a sentence with a link in it. Without it there is only the button. Either one opens a window that first says what Puter is, what it gets and who pays. */
export function SignIn({ line, onDone }: { line?: boolean; onDone?(): void }) {
  const can = useSignIn(), [open, setOpen] = useState(false);
  if (!can && !open) return null;
  const button = <button type="button" className={line ? 'link' : 'main'} onClick={() => setOpen(true)}>{line ? 'Live ideas with Puter' : 'Get live ideas'}</button>;
  return <>{line ? <p className="fine">Want ideas made just for you? {button}</p> : button}{open && <PuterAsk onClose={yes => { setOpen(false); if (yes) onDone?.(); }} />}</>;
}

/** Nothing goes to Puter before its button is pressed. The button needs the script to be there already, or the browser blocks Puter's own window. */
function PuterAsk({ onClose }: { onClose(signedIn: boolean): void }) {
  const { ready } = puter.use(), [state, setState] = useState<'' | 'busy' | 'wait' | 'bad' | 'blocked'>(''), tries = useRef(0), [down, setDown] = useState(false), leave = () => { if (down) puter.patch({ down }); onClose(false); };
  useEffect(() => { void loadPuter().then(p => setDown(!p)); }, []);
  // Puter's window can end up behind this one, and then nothing tells us. So after a moment it can be opened again. An older window that fails late changes nothing, but it may still succeed.
  useEffect(() => { if (state !== 'busy') return; const t = setTimeout(() => setState('wait'), 3000); return () => clearTimeout(t); }, [state]);
  const start = () => { const n = ++tries.current; setState('busy'); void signIn().then(async how => { if (how === 'yes') { await peek(); if (session.get().live) { onClose(true); return; } } if (n === tries.current) setState(how === 'blocked' ? 'blocked' : 'bad'); }); };
  const to = (page: string, name: string) => <a href={`https://puter.com/${page}`} target="_blank" rel="noreferrer">{name}</a>;
  // Outside the form that the question stands in, so that no button here can send the answers.
  return createPortal(<Popup title="Live ideas with Puter" className="puter-ask" onClose={leave}>
    <ul>
      <li><b>What it is.</b> Claude, an AI, writes ideas for you. You reach it through Puter, another company.</li>
      <li><b>Cost.</b> {NAME} takes no money. Puter gives a free amount each month, but does not say how much. After that it may offer a paid plan, which you never have to buy.</li>
      <li><b>What is sent.</b> Your answers, questions and photos of your things. Write nothing private.</li>
      <li><b>Account.</b> Puter needs one, and may make a temporary one for you. You must be 13 or older. Under 18, ask a parent first.</li>
    </ul>
    <p className="fine">Read Puter’s {to('terms', 'terms')} and {to('privacy', 'privacy policy')}.{state || down ? '' : ' Ready-made ideas need none of this.'}</p>
    <div className="more"><button type="button" className="main" disabled={!ready || state === 'busy'} onClick={start}>{state === 'busy' ? 'Signing in…' : down ? 'Not reachable' : !ready ? 'Loading…' : state === 'wait' ? 'Open it again' : state ? 'Try again' : 'Agree and continue'}</button><button type="button" className="second" onClick={leave}>Not now</button></div>
    <p role="status" className="said">{down ? 'Puter cannot be reached right now. Ready-made ideas still work.' : state === 'blocked' ? 'Your browser blocked Puter’s window. Allow pop-ups here and try again.' : state === 'bad' ? 'The sign-in did not finish. Ready-made ideas still work.' : state ? 'Finish in Puter’s window. If you cannot see it, look behind this one.' : ''}</p>
  </Popup>, document.body);
}

const money = (n: number) => `$${n.toFixed(n < 0.1 ? 4 : 2)}`;
/** Only with ?test in the address: which AI answers, and what one set of ideas costs of the free amount. */
export function TestLine() {
  const { model, cost } = puter.use(), { live } = session.use(); if (!TESTING) return null;
  return <p className="test-line"><button type="button" className="link" onClick={() => puter.patch({ model: model === 'quick' ? 'best' : 'quick' })}>AI: {MODELS[model].replace(/^claude-/, '')}</button>{' '}
    {cost ? `3 ideas cost ${money(cost.last)}. Left ${money(cost.left)} of ${money(cost.all)}${cost.last > 0 ? `, so about ${Math.max(0, Math.floor(cost.left / cost.last))} more` : ''}.` : live ? 'Signed in.' : 'Not signed in.'}</p>;
}
