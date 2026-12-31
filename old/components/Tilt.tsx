// The card leans towards the mouse and a soft light slides over it.
// Adapted from React Bits, TiltedCard by David Haz (https://reactbits.dev, MIT with Commons Clause).
import { motion, useMotionTemplate, useReducedMotion, useSpring, type HTMLMotionProps } from 'motion/react';

const soft = { stiffness: 180, damping: 22, mass: 0.7 };
export function Tilt({ children, lean = 9, ...rest }: HTMLMotionProps<'article'> & { lean?: number; children: React.ReactNode }) {
  const calm = useReducedMotion(), x = useSpring(0, soft), y = useSpring(0, soft), gx = useSpring(50, soft), gy = useSpring(0, soft), on = useSpring(0, soft);
  const light = useMotionTemplate`radial-gradient(420px circle at ${gx}% ${gy}%,rgb(255 226 170/.34),transparent 65%)`;
  return (
    <motion.article {...rest} style={{ rotateX: x, rotateY: y, transformPerspective: 1000 }}
      onPointerMove={e => { if (calm || e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(), a = (e.clientX - r.left) / r.width, b = (e.clientY - r.top) / r.height; y.set((a - 0.5) * lean * 2); x.set((0.5 - b) * lean * 1.5); gx.set(a * 100); gy.set(b * 100); on.set(1); }}
      onPointerLeave={() => { x.set(0); y.set(0); on.set(0); }}>
      {children}
      <motion.span className="glare" aria-hidden="true" style={{ background: light, opacity: on }} />
    </motion.article>
  );
}
