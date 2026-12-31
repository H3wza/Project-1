// The intro: the only page that scrolls. Four big scenes, each with its own object, that open, build and burst as you scroll.
import { useEffect, useRef, useState } from 'react';
import type { Idea } from '../../shared/types';
import { Credits } from '../components/Credits';
import { Orb } from '../components/World';
import { calm, go } from '../lib/nav';
import { play } from '../lib/sound';

const step = (n: number) => Math.max(0, Math.min(1, Math.round(n * 50) / 50));
const Go = ({ children }: { children: string }) => <button type="button" className="white" onClick={() => { play('swell'); go('home'); }}>{children}<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10" /></svg></i></button>;
export function Intro() {
  const [three, setThree] = useState<Idea[]>([]), box = useRef<HTMLElement>(null), [s, setS] = useState({ open: 0, grown: 0, last: 1, at: 0 });
  useEffect(() => { history.scrollRestoration = 'manual'; void import('../lib/examples').then(({ ALL }) => setThree(['m-kaleido', 'm-marble', 'm-guitar', 'm-theatre'].map(id => ALL.find(i => i.id === id)!).filter(Boolean))); return () => { history.scrollRestoration = 'auto'; }; }, []);
  useEffect(() => { const f = () => { const H = innerHeight, [, , build, end] = [...box.current!.children].map(e => e.getBoundingClientRect()); setS({ open: calm.matches ? 0 : step((scrollY / H - 0.12) / 0.8), grown: step((H * 0.55 - build.top) / (build.height * 0.72)), last: calm.matches ? 0 : step(end.top / H), at: end.top < H * 0.5 ? 3 : build.top < H * 0.5 ? 2 : scrollY > H * 0.5 ? 1 : 0 }); }; f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); return () => { removeEventListener('scroll', f); removeEventListener('resize', f); }; }, []);
  const to = (i: number) => (box.current!.children[i] as HTMLElement).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
  return <>
    <nav className="dots" aria-label="Parts of the intro">{['Start', 'Ideas', 'Build', 'Go'].map((t, i) => <button key={t} type="button" aria-current={i === s.at ? 'true' : undefined} onClick={() => to(i)}>{t}</button>)}</nav>
    <main className="intro" ref={box}>
      <section className="scene"><div className="words"><p className="chip">Project ideas</p><h1 tabIndex={-1}>Make something from what you <em>already have.</em></h1><p>Say what is lying around and how long you have. You get three things to build with your own hands.</p><Go>Start making</Go></div>
        <Orb id="hero" className="huge" turns inside={{ thing: 'core', open: s.open }} name="A ball of soft ridges with a glowing middle" />
        <ul className="side"><li>Electronics</li><li>Useful things</li><li>Decorations</li><li>Gifts</li></ul></section>
      <section className="scene trio"><div className="words"><p className="chip">Ideas</p><h2>Three ideas for your shelf of <em>odds and ends.</em></h2></div><div className="three">{three.slice(0, 3).map(i => <figure key={i.id}><Orb id={'idea-' + i.id} inside={{ idea: i }} /><figcaption><b>{i.title}</b><span>{i.pitch}</span></figcaption></figure>)}</div></section>
      <section className="scene tall"><div className="stick"><div className="words"><p className="chip">Build</p><h2>Then build it, <em>one step at a time.</em></h2><p>The model comes together as you do.</p></div>{three[3] && <Orb id="build" className="huge" inside={{ idea: three[3], grown: s.grown }} />}<ul className="side"><li>A timer for each step</li><li>Reads the steps aloud</li><li>Help when you are stuck</li></ul></div></section>
      <section className="scene last"><div className="words"><p className="chip">Go</p><h2>What will you <em>make first?</em></h2><p>Everything you finish is kept for you, on this device.</p><Go>Start making</Go></div><Orb id="last" className="huge" turns inside={{ thing: 'any', open: s.last }} name="A flower of soft rods with glowing rings" /><footer className="fine"><Credits /></footer></section>
    </main>
  </>;
}
