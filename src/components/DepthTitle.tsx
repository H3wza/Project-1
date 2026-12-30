// A page title with real thickness that turns a little towards the mouse.
// Adapted from React Bits, DepthText by David Haz (https://reactbits.dev, MIT with Commons Clause).
import { motion, useReducedMotion, useSpring } from 'motion/react';
import { useEffect } from 'react';

const LAYERS = Array.from({ length: 12 }, (_, i) => 12 - i);
export function DepthTitle({ children }: { children: string }) {
  const calm = useReducedMotion(), x = useSpring(-6, { stiffness: 70, damping: 16 }), y = useSpring(9, { stiffness: 70, damping: 16 });
  useEffect(() => {
    if (calm) return;
    const f = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; y.set((e.clientX / innerWidth - 0.4) * 26); x.set((e.clientY / innerHeight - 0.25) * -20); };
    addEventListener('pointermove', f, { passive: true }); return () => removeEventListener('pointermove', f);
  }, [calm, x, y]);
  return (
    <h1 tabIndex={-1} aria-label={children} className="deep">
      <motion.span aria-hidden="true" className="deep-in" style={{ rotateX: x, rotateY: y, willChange: 'transform' }} initial={calm ? false : { scale: 0.8, y: 24 }} animate={{ scale: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} key={children}>
        {LAYERS.map(n => <span key={n} style={{ transform: `translateZ(${-n * 1.7}px)`, color: `color-mix(in srgb,var(--deep) ${100 - n * 5}%,rgb(var(--night)))` }}>{children}</span>)}
        <span className="deep-face">{children}</span>
      </motion.span>
    </h1>
  );
}
