// Home: the gold ball bursts and becomes an object for each of the five kinds, while examples float past in a drop of glass.
import { useEffect, useRef, useState } from 'react';
import type { Idea, Want } from '../../shared/types';
import { AREAS } from '../areas';
import { BoltIcon, BrushIcon, DiceIcon, GiftIcon, HammerIcon, IconButton, PrevIcon, SparkleIcon } from '../components/icons';
import { Facts } from '../components/IdeaCard';
import { Orb } from '../components/World';
import { surprise } from '../lib/capsules';
import { calm, go } from '../lib/nav';
import { picked } from '../lib/picked';
import { roll } from '../lib/roll';
import { setAnswers } from '../lib/session';
import { shelf, waitingOf } from '../lib/shelf';
import { play } from '../lib/sound';

const ICONS = { elec: <BoltIcon />, useful: <HammerIcon />, any: <SparkleIcon />, decor: <BrushIcon />, gift: <GiftIcon /> };
const MORE: Record<Want, string> = { elec: 'Lights, sound and small machines, from parts you can find or buy.', useful: 'Things that help at home, at your desk or outside.', any: 'No plan needed. Tell us what you have and see what comes out.', decor: 'Something nice to look at, in the colours you like.', gift: 'Something made by hand for someone you know.' };
const SHOW = ['m-kaleido', 'm-lantern', 'm-guitar', 'm-racer', 'm-marble', 'm-birds', 'm-theatre'];
export const begin = () => { setAnswers({ want: picked.get() || 'any' }); play('swell'); go('start'); };

export function Home() {
  const found = surprise.use(), now = picked.use(), area = AREAS.find(a => a.want === now), touched = useRef(0), going = waitingOf(shelf.use().items).find(p => p.ticks.length), [show, setShow] = useState<Idea[]>([]), [n, setN] = useState(0);
  useEffect(() => { void import('../lib/examples').then(({ ALL }) => setShow(SHOW.map(id => ALL.find(i => i.id === id)!).filter(Boolean))); }, []);
  // Until you choose one yourself, the big object goes through all of them. The glass drop changes in between.
  useEffect(() => { if (calm.matches || found) return; let k = 0; const all = ['' as const, ...AREAS.map(a => a.want)], t = setInterval(() => { if (document.hidden) return; if (++k % 2) setN(x => x + 1); else if (Date.now() - touched.current > 12000) picked.set(all[(all.indexOf(picked.get()) + 1) % all.length]); }, 3000); return () => clearInterval(t); }, [found]);
  const pick = (w: Want) => { touched.current = Date.now(); if (picked.get() !== w) { picked.set(w); play('pop'); } };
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
      <div className="say">
        <h1 tabIndex={-1} className="deep" aria-label="What will you make?">What<br />will you<br />make<i>?</i></h1><p>Say what you have at home and how much time there is. You get three ideas, with every step to build them.</p>
        <button type="button" className="badge" onClick={() => go('')} aria-label="See how it works"><svg viewBox="0 0 100 100" aria-hidden="true"><path id="round" d="M50 50m-36 0a36 36 0 1 1 72 0a36 36 0 1 1-72 0" /><text><textPath href="#round" textLength="222">HOW IT WORKS • HOW IT WORKS •</textPath></text></svg><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 7v12H7" /></svg></button>
      </div>
      <Orb id="hero" className="star" turns inside={{ thing: now || 'ball' }} name={area ? `3D object for ${area.name}` : 'A gold ball'} />
      {show.length > 0 && <Orb id="drop" className="drop" inside={{ idea: show[n % show.length] }} />}
      <section className="what glass clear" aria-live="off"><h2>{area?.name ?? 'What do you like?'}</h2><p>{now ? MORE[now] : 'Five kinds of projects, each with its own questions and its own ideas.'}</p></section>
      <section className="row glass clear"><div role="group" aria-label="Kind of project">{AREAS.map(a => <button key={a.want} type="button" aria-pressed={a.want === now} aria-label={a.name} title={a.name} onClick={() => (a.want === now ? begin() : pick(a.want))} onPointerEnter={e => { if (e.pointerType === 'mouse') pick(a.want); }}>{ICONS[a.want]}</button>)}</div><button type="button" className="off" onClick={begin}><span>Start</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M7 5h12v12" /></svg></button></section>
      <div className="phone"><button type="button" className="line" onClick={() => void roll()}><DiceIcon />Surprise me</button>{going && <button type="button" className="line" onClick={() => go('plan-' + going.id)}><span className="cut">Continue: {going.title}</span><small>{going.ticks.length}/{going.steps.length}</small></button>}</div>
    </main>
  );
}
