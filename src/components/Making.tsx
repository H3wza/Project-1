// Making mode: one step at a time in big words, while the 3D model builds itself. Made to be read from the other side of a table, with glue on your fingers.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Idea } from '../../shared/types';
import { BLANK } from '../lib/art';
import { askHelp, canSpeak, hush, speak, speaking, startTimer, stayAwake, stopTimer, timer } from '../lib/making';
import { calm } from '../lib/nav';
import { safetyOf } from '../lib/safety';
import { session } from '../lib/session';
import { useSize } from '../lib/size';
import { play } from '../lib/sound';
import { models, setRest } from '../lib/stage';
import { fixFor, inStep, swapFor } from '../lib/tips';
import { left, spell, waitIn } from '../lib/waits';
import { CheckIcon, IconButton, NextIcon, PrevIcon, Tick } from './icons';
import { Leaves } from './Leaves';
import { Picture } from './Picture';

/** The model with only the finished pieces on it. New ones fly in, and at the end it turns round once to show itself. */
function Build({ idea, grown, proud }: { idea: Idea; grown: number; proud: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), [flat, setFlat] = useState(false), goal = useRef({ grown, proud }); goal.current = { grown, proud };
  useEffect(() => {
    const el = ref.current; if (!el) return; let live = true, raf = 0, m: Awaited<ReturnType<typeof models>> = null, now = goal.current.grown, last = 0, spin = 0, aimX = 0, aimY = 0, x = 0, y = 0, held = false; const pic = idea.pic || BLANK;
    const frame = (ms: number) => {
      if (!live || !m) return; raf = requestAnimationFrame(frame); if (document.hidden || ms - last < 14) return; const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
      const { grown: to, proud: turn } = goal.current; now = calm.matches ? to : now + Math.sign(to - now) * Math.min(Math.abs(to - now), dt * (to < now ? 1.6 : 0.24)); // pieces come in one after another
      spin = turn && now >= 1 ? Math.min(1, spin + dt / 2.8) : 0; const e = spin * spin * (3 - 2 * spin), k = 1 - Math.exp(-dt * 6); x += (aimX - x) * k; y += (aimY - y) * k; if (!held) { aimX *= 1 - dt * 0.6; aimY *= 1 - dt * 0.6; }
      const sway = calm.matches ? 0.22 : Math.sin(ms / 3400) * 0.3, w = Math.round(el.clientWidth * Math.min(devicePixelRatio || 1, 1.75)), h = Math.round(el.clientHeight * Math.min(devicePixelRatio || 1, 1.75)); if (!w || !h) return; if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      if (!m.paint(el, { id: idea.id, pic }, sway + Math.sin(e * Math.PI * 2) * 0.75 + x, 0.1 + y + Math.sin(e * Math.PI) * 0.16, Math.min(1.08, (w / h) / 1.32) + Math.sin(e * Math.PI) * 0.08, now)) { live = false; setFlat(true); return; } el.classList.add('drawn');
      if (calm.matches) { cancelAnimationFrame(raf); raf = 0; setTimeout(() => { if (live && !raf) raf = requestAnimationFrame(frame); }, 300); }
    };
    void models().then(all => { if (!live) return; m = all; if (!m) setFlat(true); else raf = requestAnimationFrame(frame); });
    let px = 0, py = 0; const down = (e: PointerEvent) => { held = true; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId); }, move = (e: PointerEvent) => { if (!held) return; aimX = Math.max(-0.9, Math.min(0.9, aimX - (e.clientX - px) * 0.007)); aimY = Math.max(-0.1, Math.min(0.55, aimY + (e.clientY - py) * 0.005)); px = e.clientX; py = e.clientY; }, up = () => { held = false; };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return () => { live = false; cancelAnimationFrame(raf); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
  }, [idea.id, idea.pic]); // eslint-disable-line react-hooks/exhaustive-deps -- how much is built is read while drawing
  return flat ? <Picture idea={idea} /> : <canvas ref={ref} role="img" aria-label={grown >= 1 ? `The finished ${idea.title}` : `${idea.title}, ${Math.round(grown * 100)} percent built`} />;
}

/** Paper that falls once, when everything is ready. */
function Paper() { return <div className="paper" aria-hidden="true">{Array.from({ length: 46 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 12) * 0.09}s`, animationDuration: `${2.6 + (i % 7) * 0.32}s`, background: ['#c8402f', '#e8a93a', '#3f8a86', '#f1ede4', '#3c5f8c', '#d9734a'][i % 6], '--by': `${((i * 53) % 90) - 45}px`, '--spin': `${360 + (i % 5) * 180}deg` } as React.CSSProperties} />)}</div>; }

function Clock({ idea, minutes }: { idea: Idea; minutes: number }) {
  const now = timer.use(), [open, setOpen] = useState(false), [, again] = useState(0), mine = now?.id === idea.id;
  useEffect(() => { if (!now || now.done) return; const t = setInterval(() => again(n => n + 1), 500); return () => clearInterval(t); }, [now]);
  if (now && mine) return <button type="button" className={`tool ${now.done ? 'rings' : 'on'}`} onClick={stopTimer} aria-label={now.done ? 'Time is up. Press to stop the timer' : 'Stop the timer'}><Watch /><b>{now.done ? 'Time’s up' : left(now.end - Date.now())}</b></button>;
  if (open) return <span className="tool-row" role="group" aria-label="Set a timer">{[...new Set([minutes, 5, 15, 30, 60].filter(Boolean))].slice(0, 4).sort((a, b) => a - b).map(m => <button key={m} type="button" className="tool" onClick={() => { startTimer(idea.id, idea.title, m); setOpen(false); }}>{spell(m)}</button>)}</span>;
  return <button type="button" className="tool" onClick={() => (minutes ? startTimer(idea.id, idea.title, minutes) : setOpen(true))}><Watch />{minutes ? `Time ${spell(minutes)}` : 'Timer'}</button>;
}
const Watch = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.500" r="7.500" /><path d="M12 9.500v4l2.500 2M9.500 3h5M12 3v3" /></svg>;
const Voice = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /></svg>;
const Hand = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.500 9.500a2.500 2.500 0 1 1 3.600 2.200c-.8.4-1.100.9-1.100 1.800M12 16.800v0" /></svg>;

type Need = 'stuck' | 'swap';
/** Help with one step. The tips are there for everyone, and whoever has Claude can also ask. */
function Help({ idea, at, start, onClose }: { idea: Idea; /** -1 is before the first step. */ at: number; start: Need; onClose(): void }) {
  const { live } = session.use(), step = idea.steps[at]?.do ?? '', [need, setNeed] = useState<Need>(start), [q, setQ] = useState(''), [thing, setThing] = useState(''), [said, setSaid] = useState(''), [state, setState] = useState<'' | 'busy' | 'done' | 'bad'>(''), stop = useRef<AbortController | null>(null), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus({ preventScroll: true }); return () => stop.current?.abort(); }, []);
  const clear = () => { stop.current?.abort(); setSaid(''); setState(''); };
  async function ask(question: string) {
    stop.current?.abort(); const c = (stop.current = new AbortController()); setState('busy'); setSaid('');
    try { await askHelp(idea, Math.max(0, at), question, c.signal, setSaid); if (!c.signal.aborted) setState('done'); } catch (x) { if (!c.signal.aborted) { setSaid((x as Error).message); setState('bad'); } }
  }
  const without = (t: string) => `I do not have this: ${t}. What can I use instead?`, pickThing = (t: string) => { clear(); setThing(t); if (live && !swapFor(t)) void ask(without(t)); };
  const answer = state === 'busy' && !said ? <p role="status" className="asking">Claude is thinking…</p> : said && <><p role="status" className={state === 'bad' ? 'bad' : 'answer'}>{said}</p>{state === 'done' && <p className="fine">Claude is an AI and can be wrong. Stop if something feels unsafe.</p>}</>;
  const fix = fixFor(step), things = inStep([...idea.gather, ...idea.buy, ...idea.tools], step);
  return (
    <motion.div className="help" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.22 }}>
      <h2 ref={head} tabIndex={-1}>{need === 'stuck' ? 'Stuck on this step?' : thing ? 'Without this' : 'What is missing?'}</h2>
      <button type="button" className="shut" aria-label="Close help" onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      {at >= 0 && <div className="parts" role="group" aria-label="What kind of help"><button type="button" aria-pressed={need === 'stuck'} onClick={() => { clear(); setNeed('stuck'); }}>I’m stuck</button><button type="button" aria-pressed={need === 'swap'} onClick={() => { clear(); setThing(''); setNeed('swap'); }}>I don’t have this</button></div>}
      {need === 'stuck' ? <>
        <Leaves key={'stuck' + state} what="tips">{answer || <>{fix && <p>{fix}</p>}{idea.stuck && <p><b>For this project:</b> {idea.stuck}</p>}</>}</Leaves>
        {live && <form onSubmit={e => { e.preventDefault(); if (state !== 'busy') void ask(q.trim()); }}><input value={q} maxLength={300} aria-label="What is going wrong?" placeholder="What is going wrong?" onChange={e => setQ(e.target.value)} /><button className="main" disabled={state === 'busy'}>Ask Claude</button></form>}
      </> : thing ? <>
        <Leaves key={thing + state} what="tips"><p className="missing">{thing}</p>{answer || <p>{swapFor(thing) || 'We know no good swap for this one, so it is best to get it before you start.'}</p>}</Leaves>
        <div className="more"><button type="button" className="second" onClick={() => { clear(); setThing(''); }}>Something else</button>{live && swapFor(thing) && state === '' && <button type="button" className="second" onClick={() => void ask(without(thing))}>Ask Claude</button>}</div>
      </> : <Leaves key="things" what="things" className="add">{things.map(t => <button key={t} type="button" onClick={() => pickThing(t)}>{t}</button>)}</Leaves>}
    </motion.div>
  );
}

export function Making({ idea, ticks, onTick, onClose }: { idea: Idea; ticks: number[]; onTick(next: number[]): void; /** True when everything is made. */ onClose(done: boolean): void }) {
  const n = idea.steps.length, box = useRef<HTMLDialogElement>(null), firstOpen = idea.steps.findIndex((_, i) => !ticks.includes(i));
  /** -1 is getting ready, and `n` is the end. */
  const [at, setAt] = useState(ticks.length ? (firstOpen < 0 ? n : firstOpen) : -1), [way, setWay] = useState(1), [help, setHelp] = useState(false), [got, setGot] = useState<string[]>([]), talks = speaking.use(), { h } = useSize(), words = useRef<HTMLDivElement>(null);
  const step = idea.steps[at], safety = safetyOf(idea), things = [...idea.gather, ...idea.buy, ...idea.tools], grown = at >= n ? 1 : ticks.length / n;
  const to = (i: number) => { hush(); setHelp(false); setWay(i > at ? 1 : -1); setAt(Math.max(-1, Math.min(n, i))); };
  const next = () => {
    if (at < 0) { play('tick'); to(ticks.length ? Math.max(0, firstOpen) : 0); return; } if (at >= n) { onClose(true); return; }
    const all = ticks.includes(at) ? ticks : [...ticks, at]; if (all !== ticks) { onTick(all); play('build'); } const open = idea.steps.findIndex((_, i) => i > at && !all.includes(i)), missed = idea.steps.findIndex((_, i) => !all.includes(i)); to(open >= 0 ? open : missed >= 0 ? missed : n); if (all.length === n) play('ready');
  };
  useEffect(() => { box.current!.showModal(); setRest(true); const awake = stayAwake(); return () => { setRest(false); hush(); awake(); }; }, []);
  useEffect(() => { const t = setTimeout(() => words.current?.focus({ preventScroll: true }), 60); return () => clearTimeout(t); }, [at]);
  const key = (e: React.KeyboardEvent) => { if ((e.target as Element).matches('input:not([type=checkbox])')) return; if (e.key === 'ArrowRight' && at < n) { e.preventDefault(); next(); } if (e.key === 'ArrowLeft' && at > -1) { e.preventDefault(); to(at - 1); } };
  return (
    <dialog ref={box} className="workbench" aria-label={`Making: ${idea.title}`} onCancel={e => { e.preventDefault(); if (help) setHelp(false); else onClose(false); }} onKeyDown={key}>
      <div className="bench-view"><Build idea={idea} grown={grown} proud={at >= n} />{at >= n && <Paper />}</div>
      <div className="bench-side">
        <div className="bench-top"><p>{idea.title}</p><button type="button" className="second" onClick={() => onClose(false)}>Close</button></div>
        <div className="marks-row" role="img" aria-label={`${ticks.length} of ${n} steps done`}>{idea.steps.map((_, i) => <i key={i} className={`${ticks.includes(i) ? 'on' : ''} ${i === at ? 'now' : ''}`} />)}</div>
        <div className="bench-words">
          <AnimatePresence mode="popLayout" initial={false} custom={way}>
            <motion.div key={at} ref={words} tabIndex={-1} className="bench-page" custom={way} variants={{ in: (w: number) => ({ opacity: 0, x: w * 60 }), on: { opacity: 1, x: 0 }, out: (w: number) => ({ opacity: 0, x: w * -60 }) }} initial="in" animate="on" exit="out" transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}>
              {at < 0 ? <Leaves what="parts" key={h}>
                <h1>Get everything ready</h1>
                {safety && <p className="bench-warn"><b>Stay safe:</b> {safety}</p>}
                <ul className="ready">{things.map(x => <li key={x}><label><input type="checkbox" checked={got.includes(x)} onChange={() => setGot(got.includes(x) ? got.filter(y => y !== x) : [...got, x])} /><Tick on={got.includes(x)} /><span>{x}</span></label></li>)}</ul>
              </Leaves> : at >= n ? <div className="bench-end"><h1>You made it!</h1><p className="bench-do">That is every step. Give it a proper look before you put it in your museum.</p></div>
              : <Leaves what="parts" className={step.do.length > 150 ? 'wordy' : ''}><p className="bench-when">Step {at + 1} of {n}<span>{step.when}</span></p><p className="bench-do">{step.do}</p>{step.warn && <p className="bench-warn"><b>Careful:</b> {step.warn}</p>}</Leaves>}
            </motion.div>
          </AnimatePresence>
          <AnimatePresence>{help && at < n && <Help key="help" idea={idea} at={at} start={step ? 'stuck' : 'swap'} onClose={() => setHelp(false)} />}</AnimatePresence>
        </div>
        {at < n && <div className="tools">
          {step && canSpeak() && <button type="button" className={`tool ${talks ? 'on' : ''}`} aria-pressed={talks} onClick={() => (talks ? hush() : speak(`${step.do} ${step.warn ? `Careful. ${step.warn}` : ''}`))}><Voice />{talks ? 'Stop' : 'Read aloud'}</button>}
          {step && <Clock key={at} idea={idea} minutes={waitIn(step.do)} />}
          <button type="button" className={`tool ${help ? 'on' : ''}`} aria-expanded={help} onClick={() => setHelp(!help)}><Hand />{step ? 'Help' : 'I don’t have something'}</button>
        </div>}
        <div className="bench-foot">
          {at > -1 && <button type="button" className="second" aria-label="Back one step" onClick={() => to(at - 1)}><PrevIcon /><span>Back</span></button>}
          {at < 0 ? <button type="button" className="main" onClick={next}>I’m ready</button> : at >= n ? <IconButton icon={<CheckIcon />} className="main" onClick={next}>Mark as done</IconButton> : <button type="button" className="main" onClick={next}>{ticks.includes(at) ? 'Next step' : ticks.length === n - 1 ? 'Done, that was the last one' : 'Done, next step'}<NextIcon /></button>}
        </div>
      </div>
    </dialog>
  );
}
