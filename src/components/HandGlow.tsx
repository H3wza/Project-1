// A warm light that trails behind the mouse. Adapted from Skiper UI, skiper61 "Mouse follow" (free version, https://skiper-ui.com). Computers only.
import { motion, useReducedMotion, useSpring } from 'motion/react';
import { useEffect } from 'react';

const mouse = matchMedia('(any-hover:hover)').matches;
export function HandGlow() {
  const calm = useReducedMotion(), soft = { stiffness: 110, damping: 20, mass: 0.6 }, x = useSpring(-400, soft), y = useSpring(-400, soft), on = useSpring(0, soft);
  useEffect(() => {
    if (calm) return;
    const f = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; if (x.get() === -400) { x.jump(e.clientX); y.jump(e.clientY); } x.set(e.clientX); y.set(e.clientY); on.set(1); }, off = () => on.set(0);
    addEventListener('pointermove', f, { passive: true }); document.documentElement.addEventListener('pointerleave', off);
    return () => { removeEventListener('pointermove', f); document.documentElement.removeEventListener('pointerleave', off); };
  }, [calm, x, y, on]);
  if (!mouse) return null;
  return <motion.div className="hand-glow" aria-hidden="true" style={{ x, y, opacity: on }} />;
}
