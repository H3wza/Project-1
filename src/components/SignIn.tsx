// On our own website: the free sign-in that turns on live ideas (lib/puter.ts). Shows nothing where it is not needed or cannot work.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NAME } from '../../shared/brand';
import { inClaude } from '../lib/ai';
import { loadPuter, MODELS, onSignIn, puter, signInPage, TESTING } from '../lib/puter';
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

/** Nothing goes to Puter before its button is pressed. That button is a link to Puter's sign-in page, in a new tab. */
function PuterAsk({ onClose }: { onClose(signedIn: boolean): void }) {
  const { ready } = puter.use(), [state, setState] = useState<'' | 'wait' | 'bad'>(''), [id] = useState(() => crypto.randomUUID()), [down, setDown] = useState(false), leave = () => { if (down) puter.patch({ down }); onClose(false); };
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => { void loadPuter().then(p => setDown(!p)); }, []);
  useEffect(() => onSignIn(id, async ok => { if (ok) { await peek(); if (session.get().live) { close.current(true); return; } } setState('bad'); }), [id]);
  const to = (page: string, name: string) => <a href={`https://puter.com/${page}`} target="_blank" rel="noreferrer">{name}</a>;
  // Outside the form that the question stands in, so that no button here can send the answers.
  return createPortal(<Popup title="Live ideas with Puter" className="puter-ask" onClose={leave}>
    <ul>
      <li><b>What it is.</b> Claude, an AI, writes ideas for you. You reach it through Puter, another company.</li>
      <li><b>Cost.</b> {NAME} takes no money. Puter gives a free amount each month, but does not say how much. After that it may offer a paid plan, which you never have to buy.</li>
      <li><b>What is sent.</b> Your answers, questions and photos of your things. Write nothing private.</li>
      <li><b>Account.</b> Puter needs one. You log in or sign up in its own window. You must be 13 or older. Under 18, ask a parent first.</li>
    </ul>
    <p className="fine">Read Puter’s {to('terms', 'terms')} and {to('privacy', 'privacy policy')}.{state || down ? '' : ' Ready-made ideas need none of this.'}</p>
    <div className="more">{ready && !down ? <a className="main" href={signInPage(id)} target="_blank" rel="opener" onClick={() => setState('wait')}>{state === 'wait' ? 'Open it again' : state ? 'Try again' : 'Agree and continue'}</a> : <button type="button" className="main" disabled>{down ? 'Not reachable' : 'Loading…'}</button>}<button type="button" className="second" onClick={leave}>Not now</button></div>
    <p role="status" className="said">{down ? 'Puter cannot be reached right now. Ready-made ideas still work.' : state === 'bad' ? 'The sign-in did not finish. Ready-made ideas still work.' : state ? 'Log in on the new tab, then come back. No tab? Try another browser.' : ''}</p>
  </Popup>, document.body);
}

const money = (n: number) => `$${n.toFixed(n < 0.1 ? 4 : 2)}`;
/** Only with ?test in the address: which AI answers, and what one set of ideas costs of the free amount. */
export function TestLine() {
  const { model, cost } = puter.use(), { live } = session.use(); if (!TESTING) return null;
  return <p className="test-line"><button type="button" className="link" onClick={() => puter.patch({ model: model === 'quick' ? 'best' : 'quick' })}>AI: {MODELS[model].replace(/^claude-/, '')}</button>{' '}
    {cost ? `3 ideas cost ${money(cost.last)}. Left ${money(cost.left)} of ${money(cost.all)}${cost.last > 0 ? `, so about ${Math.max(0, Math.floor(cost.left / cost.last))} more` : ''}.` : live ? 'Signed in.' : 'Not signed in.'}</p>;
}
