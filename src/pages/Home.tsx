// Home: one big object, and the five kinds of things you can make. Point at a kind, and the object bursts into pieces and comes back as that kind.
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { AREAS, areaOf } from '../areas';
import { DiceIcon, IconButton, NextIcon, PrevIcon } from '../components/icons';
import { Facts } from '../components/IdeaCard';
import { Orb } from '../components/World';
import { surprise, surpriseMe } from '../lib/capsules';
import { calm, go } from '../lib/nav';
import { burst } from '../lib/orbs';
import { picked } from '../lib/picked';
import { setAnswers } from '../lib/session';
import { shelf, waitingOf } from '../lib/shelf';
import { play } from '../lib/sound';
import type { Want } from '../../shared/types';

export function Home() {
  const found = surprise.use(), now = picked.use(), going = waitingOf(shelf.use().items).find(p => p.ticks.length), [busy, setBusy] = useState(false), touched = useRef(0);
  const roll = async () => { if (busy) return; setBusy(true); play('pop'); burst(innerWidth / 2, innerHeight / 2, 10, 1.8); surprise.set(await surpriseMe()); setBusy(false); };
  // Until you point at one yourself, the object goes through all five.
  useEffect(() => { if (calm.matches || found) return; const t = setInterval(() => { if (!document.hidden && Date.now() - touched.current > 9000) picked.set(AREAS[(AREAS.findIndex(a => a.want === picked.get()) + 1) % AREAS.length].want); }, 5200); return () => clearInterval(t); }, [found]);
  const show = (w: Want) => { touched.current = Date.now(); if (picked.get() !== w) picked.set(w); };
  if (found) return (
    <main className="page split surprise">
      <Orb key={found.id} id={'idea-' + found.id} className="hero" turns inside={{ idea: found }} name={`3D model of ${found.title}`} />
      <section className="glass sheet">
        <button type="button" className="back" onClick={() => surprise.set(null)}><PrevIcon />Back</button>
        <div className="told" key={found.id}><p className="over">How about this?</p><h1 tabIndex={-1}>{found.title}</h1><p className="lead">{found.pitch}</p><Facts idea={found} /></div>
        <div className="acts"><button type="button" className="main" onClick={() => go('plan-' + found.id)}>How to make it</button><IconButton icon={<DiceIcon />} className="second" onClick={() => void roll()}>Another one</IconButton></div>
      </section>
    </main>
  );
  return (
    <main className="page home">
      <div className="say"><h1 tabIndex={-1} className="deep">What do you want to make?</h1><p>Choose a kind of project to begin.</p></div>
      <Orb id="hero" className="star" turns inside={{ thing: now }} name={`3D object for ${areaOf(now).name}`} />
      <div className="kinds glass">{AREAS.map(a => <button key={a.want} type="button" className={a.want === now ? 'on' : ''} onPointerEnter={e => { if (e.pointerType === 'mouse') show(a.want); }} onFocus={() => show(a.want)} onClick={() => { picked.set(a.want); setAnswers({ want: a.want }); play('swell'); go('start'); }}>
        {a.want === now && <motion.i layoutId="kind" className="blob" transition={{ type: 'spring', stiffness: 300, damping: 30 }} />}<span><b>{a.name}</b><small>{a.note}</small></span><NextIcon /></button>)}</div>
      <div className="quick" data-notch="bl">
        <IconButton icon={<DiceIcon />} className="line" onClick={() => void roll()}>Surprise me</IconButton>
        {going && <button type="button" className="line" onClick={() => go('plan-' + going.id)}><span className="cut">Continue: {going.title}</span><small>{going.ticks.length}/{going.steps.length}</small></button>}
      </div>
    </main>
  );
}
