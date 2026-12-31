// A line whose words come into focus one after another.
// Adapted from React Bits, BlurText by David Haz (https://reactbits.dev, MIT with Commons Clause).
import { motion, useReducedMotion } from 'motion/react';

export function BlurText({ children: line }: { children: string }) {
  const calm = useReducedMotion(); if (calm) return line;
  return <><span className="sr">{line}</span><span aria-hidden="true" key={line}>{line.split(' ').map((w, i) => <motion.span key={i} className="blur-word" initial={{ filter: 'blur(8px)', opacity: 0, y: -14 }} animate={{ filter: ['blur(8px)', 'blur(3px)', 'blur(0px)'], opacity: [0, 0.6, 1], y: [-14, 2, 0] }} transition={{ duration: 0.5, times: [0, 0.5, 1], delay: 0.06 + i * 0.06 }}>{w}{' '}</motion.span>)}</span></>;
}
