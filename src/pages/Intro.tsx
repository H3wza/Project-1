// The intro: the only page that scrolls. One bubble follows you down while its contents change.
import { useEffect, useRef, useState } from 'react';
import type { Idea } from '../../shared/types';
import { AREAS } from '../areas';
import { Credits } from '../components/Credits';
import { NextIcon } from '../components/icons';
import { Orb } from '../components/World';
import { calm, go } from '../lib/nav';
import { picked } from '../lib/picked';
import { play } from '../lib/sound';

export function Intro() {
  const thing = picked.use(), [three, setThree] = useState<Idea[]>([]), build = useRef<HTMLElement>(null), [grown, setGrown] = useState(0), begin = () => { play('swell'); go('home'); };
  useEffect(() => { history.scrollRestoration = 'manual'; void import('../lib/examples').then(({ ALL }) => setThree(['m-kaleido', 'm-marble', 'm-guitar', 'm-theatre'].map(id => ALL.find(i => i.id === id)!).filter(Boolean))); return () => { history.scrollRestoration = 'auto'; }; }, []);
  useEffect(() => { if (calm.matches) return; const t = setInterval(() => { if (!document.hidden && scrollY < innerHeight * 0.7) picked.set(AREAS[(AREAS.findIndex(a => a.want === picked.get()) + 1) % AREAS.length].want); }, 4600); return () => clearInterval(t); }, []);
  useEffect(() => { const f = () => { const b = build.current?.getBoundingClientRect(); if (b) setGrown(Math.max(0, Math.min(1, Math.round(((innerHeight * 0.55 - b.top) / (b.height * 0.75)) * 24) / 24))); }; f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  return (
    <main className="intro">
      <section className="split first"><div className="words"><h1 tabIndex={-1} className="deep">Make something from what you already have.</h1><p>Say what is lying around and how long you have. You get three things you can build with your own hands.</p><button type="button" className="main big" onClick={begin}>Start<NextIcon /></button></div><Orb id="hero" className="hero" turns inside={{ thing }} name="A 3D object that changes shape" /></section>
      <section className="trio"><h2 className="deep">Three ideas, made for your shelf of odds and ends.</h2><div>{three.slice(0, 3).map(i => <figure key={i.id}><Orb id={'idea-' + i.id} inside={{ idea: i }} /><figcaption><b>{i.title}</b><span>{i.pitch}</span></figcaption></figure>)}</div></section>
      <section ref={build} className="tall"><div className="split"><div className="words"><h2 className="deep">Then build it, one step at a time.</h2><p>The model comes together as you do. There is a timer, it can read aloud, and help is there when you get stuck.</p></div>{three[3] && <Orb id="build" className="hero" inside={{ idea: three[3], grown }} />}</div></section>
      <section className="end"><h2 className="deep">What will you make first?</h2><p>Everything you finish is kept for you, on this device.</p><button type="button" className="main big" onClick={begin}>Start<NextIcon /></button><footer className="fine"><Credits /></footer></section>
    </main>
  );
}
