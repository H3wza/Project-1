// The intro. It opens on one calm screen: the name in front of a bulb made of wire (three/idea.ts). Scrolling takes you through the clouds, high above the town. No building is shown here, because the button reveals the street.
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useEffect, useRef } from 'react';
import { NAME } from '../../shared/brand';
import { go } from '../lib/nav';
import { play } from '../lib/sound';

const STEPS = ['Tell us what you have.', 'Pick one of 3 ideas.', 'Follow the steps.', 'Make it with your hands.'];
const PROMISE = 'Every project you finish earns points and is kept for you.'.split(' ');

function Word({ children, at, move }: { children: string; at: number; move: MotionValue<number> }) {
  const x = useTransform(move, [at, at + 0.3], [260, 0]), opacity = useTransform(move, [at, at + 0.22], [0, 1]);
  return <motion.span style={{ x, opacity }}>{children}&nbsp;</motion.span>;
}

const land = () => { play('dive'); go('street'); };
export function Intro() {
  const calm = useReducedMotion(), one = useRef<HTMLElement>(null), two = useRef<HTMLElement>(null);
  const a = useScroll({ target: one, offset: ['start end', 'end start'] }).scrollYProgress, b = useScroll({ target: two, offset: ['start end', 'end end'] }).scrollYProgress;
  const y = useTransform(a, [0.1, 0.9], ['62%', '-58%']), seen = useTransform(a, [0.7, 0.84], [1, 0]), down = useScroll().scrollY, skip = useTransform([down, b], ([d, e]: number[]) => Math.min(Math.max(0, Math.min(1, (d - innerHeight * 0.35) / (innerHeight * 0.3))), Math.max(0, Math.min(1, (0.75 - e) / 0.2)))), press = useTransform(skip, v => (v < 0.1 ? 'none' : 'auto'));
  useEffect(() => { // a second visit starts from the beginning
    history.scrollRestoration = 'manual'; return () => { history.scrollRestoration = 'auto'; };
  }, []);
  return (
    <main className="intro">
      <motion.button type="button" className="skip" style={{ opacity: skip, pointerEvents: press }} onClick={land}>Skip</motion.button>
      <div className="door">
        <h1 tabIndex={-1} aria-label={NAME}>{NAME.split(/(\d)/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}</h1>
        <p>Ideas you can make from what you already have.</p>
        <div className="base"><span className="hint-down">Scroll to see how<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15m-6-6 6 6 6-6" /></svg></span><button type="button" className="main" onClick={land}>Start making</button><span className="slow">Take your time.</span></div>
      </div>
      {/* Text lying back in space. Adapted from Skiper UI, skiper28 "3D perspective text" (free version, https://skiper-ui.com). */}
      <section ref={one} className="walk floor-text" aria-label="How it works"><div><motion.ol style={calm ? undefined : { y, rotateX: 46, opacity: seen }}>{STEPS.map(s => <li key={s}>{s}</li>)}</motion.ol></div></section>
      {/* Our own sideways reveal: each word slides in from the right as you scroll. */}
      <section ref={two} className="walk side-text"><div><p aria-label={PROMISE.join(' ')}><span aria-hidden="true">{calm ? PROMISE.join(' ') : PROMISE.map((w, i) => <Word key={i} at={0.3 + i * 0.03} move={b}>{w}</Word>)}</span></p><button type="button" className="main" onClick={land}>Start making</button></div></section>
    </main>
  );
}
