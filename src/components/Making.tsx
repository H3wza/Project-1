// Making mode: one step at a time in big words, while the model in the bubble builds itself. Made to be read from the other side of a table, with glue on your fingers.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Idea } from '../../shared/types';
import { askHelp, canSpeak, hush, speak, speaking, startTimer, stayAwake, stopTimer, timer } from '../lib/making';
import { safetyOf } from '../lib/safety';
import { session } from '../lib/session';
import { useSize } from '../lib/size';
import { play } from '../lib/sound';
import { left, waitIn } from '../lib/waits';
import { CheckIcon, IconButton, NextIcon, PrevIcon, Tick } from './icons';
import { Leaves } from './Leaves';
import { Orb } from './World';

function Clock({ idea, minutes }: { idea: Idea; minutes: number }) {
  const now = timer.use(), [open, setOpen] = useState(false), [, again] = useState(0), mine = now?.id === idea.id;
  useEffect(() => { if (!now || now.done) return; const t = setInterval(() => again(n => n + 1), 500); return () => clearInterval(t); }, [now]);
  if (now && mine) return <button type="button" className={`tool ${now.done ? 'rings' : 'on'}`} onClick={stopTimer} aria-label={now.done ? 'Time is up. Press to stop the timer' : 'Stop the timer'}><Watch /><b>{now.done ? 'Time’s up' : left(now.end - Date.now())}</b></button>;
  if (open) return <span className="tool-row" role="group" aria-label="Set a timer">{[...new Set([minutes, 5, 15, 30, 60].filter(Boolean))].slice(0, 4).sort((a, b) => a - b).map(m => <button key={m} type="button" className="tool" onClick={() => { startTimer(idea.id, idea.title, m); setOpen(false); }}>{m >= 60 && m % 60 === 0 ? `${m / 60} h` : `${m} min`}</button>)}<button type="button" className="tool" onClick={() => setOpen(false)}>Cancel</button></span>;
  return <button type="button" className="tool" onClick={() => (minutes ? startTimer(idea.id, idea.title, minutes) : setOpen(true))}><Watch />{minutes ? `Time ${minutes >= 60 && minutes % 60 === 0 ? `${minutes / 60} h` : `${minutes} min`}` : 'Timer'}</button>;
}
const Watch = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.500" r="7.500" /><path d="M12 9.500v4l2.500 2M9.500 3h5M12 3v3" /></svg>;
const Voice = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /></svg>;
const Hand = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.500 9.500a2.500 2.500 0 1 1 3.600 2.200c-.8.4-1.100.9-1.100 1.800M12 16.800v0" /></svg>;

/** Help with one step: the tip that came with the idea, and an answer from Claude for people who are signed in. */
function Help({ idea, at, onClose }: { idea: Idea; at: number; onClose(): void }) {
  const { live } = session.use(), [q, setQ] = useState(''), [said, setSaid] = useState(''), [state, setState] = useState<'' | 'busy' | 'done' | 'bad'>(''), stop = useRef<AbortController | null>(null), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus({ preventScroll: true }); return () => stop.current?.abort(); }, []);
  async function ask(e: React.FormEvent) { e.preventDefault(); if (state === 'busy') return; const c = (stop.current = new AbortController()); setState('busy'); setSaid(''); try { await askHelp(idea, at, q.trim(), c.signal, setSaid); if (!c.signal.aborted) setState('done'); } catch (x) { if (!c.signal.aborted) { setSaid((x as Error).message); setState('bad'); } } }
  return (
    <motion.div className="help" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.22 }}>
      <h2 ref={head} tabIndex={-1}>Stuck on this step?</h2>
      {state === '' || (state === 'busy' && !said) ? idea.stuck && <p>{idea.stuck}</p> : <p role="status" className={state === 'bad' ? 'bad' : 'answer'}>{said}</p>}
      {live ? <form onSubmit={e => void ask(e)}><input value={q} maxLength={300} aria-label="What is going wrong?" placeholder="What is going wrong?" onChange={e => setQ(e.target.value)} /><button className="main" disabled={state === 'busy'}>{state === 'busy' ? 'Thinking…' : 'Ask Claude'}</button></form> : <p className="fine">Sign in to Claude to ask your own question here.</p>}
      <button type="button" className="shut" aria-label="Close help" onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
    </motion.div>
  );
}

export function Making({ idea, ticks, onTick, onClose }: { idea: Idea; ticks: number[]; onTick(next: number[]): void; /** True when everything is made. */ onClose(done: boolean): void }) {
  const n = idea.steps.length, firstOpen = idea.steps.findIndex((_, i) => !ticks.includes(i));
  /** -1 is getting ready, and `n` is the end. */
  const [cheer, setCheer] = useState(0), [at, setAt] = useState(ticks.length ? (firstOpen < 0 ? n : firstOpen) : -1), [way, setWay] = useState(1), [help, setHelp] = useState(false), [got, setGot] = useState<string[]>([]), talks = speaking.use(), { h } = useSize(), words = useRef<HTMLDivElement>(null);
  const step = idea.steps[at], safety = safetyOf(idea), things = [...idea.gather, ...idea.buy, ...idea.tools], grown = at >= n ? 1 : ticks.length / n;
  const to = (i: number) => { hush(); setHelp(false); setWay(i > at ? 1 : -1); setAt(Math.max(-1, Math.min(n, i))); };
  const next = () => {
    if (at < 0) { play('tick'); to(ticks.length ? Math.max(0, firstOpen) : 0); return; } if (at >= n) { onClose(true); return; }
    const all = ticks.includes(at) ? ticks : [...ticks, at]; if (all !== ticks) { onTick(all); play('build'); } const open = idea.steps.findIndex((_, i) => i > at && !all.includes(i)), missed = idea.steps.findIndex((_, i) => !all.includes(i)); to(open >= 0 ? open : missed >= 0 ? missed : n); if (all.length === n) { play('ready'); setCheer(c => c + 1); }
  };
  useEffect(() => { const awake = stayAwake(); return () => { hush(); awake(); }; }, []);
  useEffect(() => { const t = setTimeout(() => words.current?.focus({ preventScroll: true }), 60); return () => clearTimeout(t); }, [at]);
  const press = useRef((_: KeyboardEvent) => {}); press.current = e => { if (e.defaultPrevented || (e.target as Element).matches?.('input')) return; if (e.key === 'ArrowRight' && at < n) { e.preventDefault(); next(); } if (e.key === 'ArrowLeft' && at > -1) { e.preventDefault(); to(at - 1); } if (e.key === 'Escape') { if (help) setHelp(false); else onClose(false); } };
  useEffect(() => { const f = (e: KeyboardEvent) => press.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  return (
    <main className="page split bench" aria-label={`Making: ${idea.title}`}>
      <Orb id={'idea-' + idea.id} className="hero" turns cheer={cheer} inside={{ idea, grown }} name={grown >= 1 ? `The finished ${idea.title}` : `${idea.title}, ${Math.round(grown * 100)} percent built`} />
      <div className="bench-side glass">
        <div className="bench-top"><p>{idea.title}</p><button type="button" className="second" onClick={() => onClose(false)}>Close</button></div>
        <div className="marks-row" role="img" aria-label={`${ticks.length} of ${n} steps done`}>{idea.steps.map((_, i) => <i key={i} className={`${ticks.includes(i) ? 'on' : ''} ${i === at ? 'now' : ''}`} />)}</div>
        <div className="bench-words">
          <AnimatePresence mode="popLayout" initial={false} custom={way}>
            <motion.div key={at} ref={words} tabIndex={-1} className="bench-page" custom={way} variants={{ in: (w: number) => ({ opacity: 0, x: w * 60 }), on: { opacity: 1, x: 0 }, out: (w: number) => ({ opacity: 0, x: w * -60 }) }} initial="in" animate="on" exit="out" transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}>
              {at < 0 ? <Leaves what="parts" key={h}>
                <h1 tabIndex={-1}>Get everything ready</h1>
                {safety && <p className="bench-warn"><b>Stay safe:</b> {safety}</p>}
                <ul className="ready">{things.map(x => <li key={x}><label><input type="checkbox" checked={got.includes(x)} onChange={() => setGot(got.includes(x) ? got.filter(y => y !== x) : [...got, x])} /><Tick on={got.includes(x)} /><span>{x}</span></label></li>)}</ul>
              </Leaves> : at >= n ? <div className="bench-end"><h1>You made it!</h1><p className="bench-do">That is every step. Give it a proper look before you add it to your projects.</p></div>
              : <Leaves what="parts" className={step.do.length > 150 ? 'long' : ''}><p className="bench-when">Step {at + 1} of {n}<span>{step.when}</span></p><p className="bench-do">{step.do}</p>{step.warn && <p className="bench-warn"><b>Careful:</b> {step.warn}</p>}</Leaves>}
            </motion.div>
          </AnimatePresence>
          <AnimatePresence>{help && step && <Help key="help" idea={idea} at={at} onClose={() => setHelp(false)} />}</AnimatePresence>
        </div>
        {step && <div className="tools">{canSpeak() && <button type="button" className={`tool ${talks ? 'on' : ''}`} aria-pressed={talks} onClick={() => (talks ? hush() : speak(`${step.do} ${step.warn ? `Careful. ${step.warn}` : ''}`))}><Voice />{talks ? 'Stop' : 'Read aloud'}</button>}<Clock key={at} idea={idea} minutes={waitIn(step.do)} /><button type="button" className="tool" aria-expanded={help} onClick={() => setHelp(!help)}><Hand />I’m stuck</button></div>}
        <div className="bench-foot">
          {at > -1 && <button type="button" className="second" aria-label="Back one step" onClick={() => to(at - 1)}><PrevIcon /><span>Back</span></button>}
          {at < 0 ? <button type="button" className="main" onClick={next}>I’m ready</button> : at >= n ? <IconButton icon={<CheckIcon />} className="main" onClick={next}>Mark as done</IconButton> : <button type="button" className="main" onClick={next}>{ticks.includes(at) ? 'Next step' : ticks.length === n - 1 ? 'Done, that was the last one' : 'Done, next step'}<NextIcon /></button>}
        </div>
      </div>
    </main>
  );
}
