// A few quick questions, one at a time, next to the bubble you picked.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { COMMON, TIMES } from '../../shared/words';
import { areaOf } from '../areas';
import { Choice } from '../components/Choice';
import { NextIcon, PrevIcon } from '../components/icons';
import { SmoothInput } from '../components/SmoothInput';
import { Orb } from '../components/World';
import { inClaude } from '../lib/ai';
import { go } from '../lib/nav';
import { find, session, setAnswers } from '../lib/session';

export function Start() {
  const { answers: q, live, waiting, ideas } = session.use(), area = areaOf(q.want), ask = area.ask, [step, setStep] = useState(0), [way, setWay] = useState(1), box = useRef<HTMLDivElement>(null), moved = useRef(false);
  const parts = q.stuff.split(',').map(s => s.trim()).filter(Boolean);
  // Finds a material anywhere in the text, because people do not always type commas.
  const spot = (t: string) => new RegExp(`(^|[^\\p{L}])${t}(?![\\p{L}])`, 'iu'), has = (t: string) => spot(t).test(q.stuff);
  const toggle = (t: string) => { const stuff = has(t) ? q.stuff.replace(spot(t), '$1').split(',').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean).join(', ') : [...parts, t].join(', '); if (stuff.length <= 300) setAnswers({ stuff }); };
  const questions = [
    <div key="stuff"><label className="ask-title" htmlFor="stuff">What materials do you have?</label><SmoothInput id="stuff" maxLength={300} autoComplete="off" placeholder="Example: cardboard, glue, jars" value={q.stuff} onChange={e => setAnswers({ stuff: e.target.value })} /><div className="pick small">{COMMON.map(t => <button key={t} type="button" aria-pressed={has(t)} onClick={() => toggle(t)}>{t}</button>)}</div></div>,
    <Choice key="time" title="How much time do you have?" options={TIMES} value={q.time} onPick={time => setAnswers({ time })} />,
    ask && <Choice key="own" title={ask.title} options={ask.options} value={q[ask.key] ?? ask.first} onPick={k => setAnswers({ [ask.key]: k })} />,
    (live !== false || q.about) && <div key="about"><label className="ask-title" htmlFor="about">Anything else we should know?</label><SmoothInput id="about" maxLength={300} autoComplete="off" placeholder="Example: it’s for my sister" value={q.about} onChange={e => setAnswers({ about: e.target.value })} /></div>,
  ].filter(x => !!x), last = questions.length - 1, n = Math.min(step, last), end = n === last;
  const to = (i: number) => { moved.current = true; setWay(i > n ? 1 : -1); setStep(i); };
  useEffect(() => { if (moved.current) box.current?.focus({ preventScroll: true }); }, [n]);
  return (
    <main className="page split start">
      <Orb id={'area-' + q.want} className="hero" turns inside={{ thing: q.want }} name={area.name} />
      <section className="glass sheet">
        <button type="button" className="back" onClick={() => go('home')}><PrevIcon />Home</button>
        <h1 tabIndex={-1}>{area.name}</h1>
        <div className="marks-row" role="img" aria-label={`Question ${n + 1} of ${last + 1}`}>{questions.map((_, i) => <i key={i} className={i < n ? 'on' : i === n ? 'now' : ''} />)}</div>
        <form onSubmit={e => { e.preventDefault(); if (!end) { to(n + 1); return; } void find('', true); go('ideas'); }}>
          <div className="asked"><AnimatePresence mode="popLayout" initial={false} custom={way}><motion.div key={n} ref={box} tabIndex={-1} custom={way} variants={{ in: (w: number) => ({ opacity: 0, x: w * 50 }), on: { opacity: 1, x: 0 }, out: (w: number) => ({ opacity: 0, x: w * -50 }) }} initial="in" animate="on" exit="out" transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>{questions[n]}{end && live === false && inClaude() && <p className="fine">Sign in to Claude to get ideas made for you. Without it, you get ready-made examples.</p>}</motion.div></AnimatePresence></div>
          <div className="acts">{n > 0 && <button type="button" className="second" onClick={() => to(n - 1)}>Back</button>}<button type="submit" className="main" disabled={end && waiting > 0}>{end ? 'Get 3 ideas' : 'Next'}<NextIcon /></button>{n === 0 && (ideas.length > 0 || waiting > 0) && <button type="button" className="second" onClick={() => go('ideas')}>Last ideas</button>}</div>
        </form>
      </section>
    </main>
  );
}
