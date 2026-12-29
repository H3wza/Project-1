// Below the form, scrolling walks you through the lodge: to the workbench, then to the wall of finished projects.
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef } from 'react';

const STEPS = ['Tell us what you have.', 'Pick one of 3 ideas.', 'Follow the steps.', 'Make it with your hands.'];
const PROMISE = 'Every project you finish goes up on this wall, and the room gets warmer.'.split(' ');

function Word({ children, at, move }: { children: string; at: number; move: MotionValue<number> }) {
  const x = useTransform(move, [at, at + 0.3], [260, 0]), opacity = useTransform(move, [at, at + 0.22], [0, 1]);
  return <motion.span style={{ x, opacity }}>{children}&nbsp;</motion.span>;
}

export function Walk({ again, onStart }: { again: boolean; onStart(): void }) {
  const calm = useReducedMotion(), one = useRef<HTMLElement>(null), two = useRef<HTMLElement>(null);
  const a = useScroll({ target: one, offset: ['start end', 'end start'] }).scrollYProgress, b = useScroll({ target: two, offset: ['start end', 'end end'] }).scrollYProgress;
  const y = useTransform(a, [0.1, 0.9], ['62%', '-58%']);
  return (
    <>
      {/* Text lying back in space. Adapted from Skiper UI, skiper28 "3D perspective text" (free version, https://skiper-ui.com). */}
      <section ref={one} className="walk floor-text" aria-label="How it works"><div><motion.ol style={calm ? undefined : { y, rotateX: 46 }}>{STEPS.map(s => <li key={s}>{s}</li>)}</motion.ol></div></section>
      {/* Our own sideways reveal: each word slides in from the right as you scroll. */}
      <section ref={two} className="walk side-text"><div><p aria-label={PROMISE.join(' ')}><span aria-hidden="true">{calm ? PROMISE.join(' ') : PROMISE.map((w, i) => <Word key={i} at={0.3 + i * 0.03} move={b}>{w}</Word>)}</span></p><button type="button" className="main" onClick={onStart}>{again ? 'Find your next project' : 'Start your first project'}</button></div></section>
    </>
  );
}
