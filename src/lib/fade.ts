// The scroll-with-fade effect from Skiper UI's skiper87, driven by a scroll listener so it also works in browsers without CSS scroll timelines.
import { useEffect, useRef } from 'react';

/** Fades the top and bottom of a scrolling box while there is more to see in that direction. */
export function useScrollFade<T extends HTMLElement>(size = 44) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current!;
    const set = () => {
      el.style.setProperty('--ft', Math.max(0, Math.min(size, el.scrollTop)) + 'px');
      el.style.setProperty('--fb', Math.max(0, Math.min(size, el.scrollHeight - el.clientHeight - el.scrollTop)) + 'px');
    };
    set(); el.addEventListener('scroll', set, { passive: true });
    const watch = new ResizeObserver(set); watch.observe(el); for (const c of el.children) watch.observe(c);
    return () => { el.removeEventListener('scroll', set); watch.disconnect(); };
  }, [size]);
  return ref;
}
