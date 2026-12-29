// A warm light and a small ring that trail behind the mouse on every page. Adapted from Skiper UI, skiper61 "Mouse follow" (free version, https://skiper-ui.com). Computers only.
import { motion, useReducedMotion, useSpring } from 'motion/react';
import { useEffect } from 'react';

const mouse = matchMedia('(any-hover:hover)').matches;
export function HandGlow() {
  const calm = useReducedMotion(), soft = { stiffness: 110, damping: 20, mass: 0.6 }, quick = { stiffness: 420, damping: 34, mass: 0.5 };
  const x = useSpring(-400, soft), y = useSpring(-400, soft), rx = useSpring(-400, quick), ry = useSpring(-400, quick), on = useSpring(0, soft), size = useSpring(1, { stiffness: 380, damping: 26 }), ink = useSpring(1, soft);
  useEffect(() => {
    if (calm || !mouse) return;
    const f = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return; if (x.get() === -400) for (const [s, v] of [[x, e.clientX], [y, e.clientY], [rx, e.clientX], [ry, e.clientY]] as const) s.jump(v);
      x.set(e.clientX); y.set(e.clientY); rx.set(e.clientX); ry.set(e.clientY); on.set(1);
      const at = (e.target as Element).closest?.('button,a,label,input,.over-building'); size.set(at?.matches('input') ? 0 : at ? 1.7 : 1); ink.set(at ? 0.5 : 1); // it opens up over things you can press, and gets out of the way of typing
    }, off = () => { on.set(0); ink.set(0); }, down = () => size.set(0.7), up = () => size.set(1);
    addEventListener('pointermove', f, { passive: true }); addEventListener('pointerdown', down); addEventListener('pointerup', up); document.documentElement.addEventListener('pointerleave', off);
    return () => { removeEventListener('pointermove', f); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); document.documentElement.removeEventListener('pointerleave', off); };
  }, [calm, x, y, rx, ry, on, size, ink]);
  if (!mouse || calm) return null;
  return <><motion.div className="hand-glow" aria-hidden="true" style={{ x, y, opacity: on }} /><motion.div className="hand-ring" aria-hidden="true" style={{ x: rx, y: ry, opacity: ink, scale: size }} /></>;
}
