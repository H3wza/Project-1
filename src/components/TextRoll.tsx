// The letters of a word roll up from the middle when its button is pointed at or chosen, and a second copy rolls in.
// Adapted from Skiper UI, skiper58 "Text roll navigation" (free version, https://skiper-ui.com), by gxuri.
import { motion, type Variants } from 'motion/react';

const STEP = 0.022;
const roll = (from: string, to: string): Variants => ({ rest: (d: number) => ({ y: from, transition: { duration: 0.32, ease: 'easeInOut', delay: d } }), play: (d: number) => ({ y: to, transition: { duration: 0.32, ease: 'easeInOut', delay: d } }) });
const up = roll('0%', '-100%'), next = roll('100%', '0%');

/** Follows the "rest" and "play" of the button around it, like the icons do. */
export function TextRoll({ children: word }: { children: string }) {
  const line = (v: Variants) => [...word].map((c, i) => <motion.span key={i} custom={STEP * Math.abs(i - (word.length - 1) / 2)} variants={v}>{c === ' ' ? '\u00a0' : c}</motion.span>);
  return <span className="text-roll"><span className="sr">{word}</span><span aria-hidden="true">{line(up)}</span><span aria-hidden="true">{line(next)}</span></span>;
}
