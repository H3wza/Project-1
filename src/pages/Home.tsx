// Home: five bubbles, one for each kind of thing you can make.
import { useState } from 'react';
import { AREAS } from '../areas';
import { DiceIcon, IconButton, PrevIcon } from '../components/icons';
import { Facts } from '../components/IdeaCard';
import { Orb } from '../components/World';
import { surprise, surpriseMe } from '../lib/capsules';
import { go } from '../lib/nav';
import { burst } from '../lib/orbs';
import { setAnswers } from '../lib/session';
import { shelf, waitingOf } from '../lib/shelf';
import { play } from '../lib/sound';

export function Home() {
  const found = surprise.use(), going = waitingOf(shelf.use().items).find(p => p.ticks.length), [busy, setBusy] = useState(false);
  const roll = async () => { if (busy) return; setBusy(true); play('pop'); burst(innerWidth / 2, innerHeight / 2, 10, 1.8); surprise.set(await surpriseMe()); setBusy(false); };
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
      <div className="say"><h1 tabIndex={-1}>What do you want to make?</h1><p>Choose a kind of project to begin.</p></div>
      <div className="five">{AREAS.map(a => <button key={a.want} type="button" className="kind-of" onClick={() => { setAnswers({ want: a.want }); play('swell'); go('start'); }}><Orb id={'area-' + a.want} inside={{ thing: a.want }} /><b>{a.name}</b><span>{a.note}</span></button>)}</div>
      <div className="quick">
        <IconButton icon={<DiceIcon />} className="pill glass" onClick={() => void roll()}>Surprise me</IconButton>
        {going && <button type="button" className="pill glass" onClick={() => go('plan-' + going.id)}><span className="cut">Continue: {going.title}</span><small>{going.ticks.length}/{going.steps.length}</small></button>}
      </div>
    </main>
  );
}
