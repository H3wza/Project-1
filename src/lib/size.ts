// How big the window is. After the intro every page fills the window exactly, so a page asks here how much it can show at once.
import { useEffect, useRef } from 'react';
import { createStore } from './store';

const now = () => ({ w: innerWidth, h: innerHeight });
const size = createStore(now());
addEventListener('resize', () => { const n = now(), was = size.get(); if (n.w !== was.w || n.h !== was.h) size.set(n); });
export const useSize = size.use;

/** How many idea cards fit next to each other. */
export const cardsIn = ({ w, h }: { w: number; h: number }) => (h < 480 ? (w >= 1000 ? 2 : 1) : w >= 1000 ? 3 : w >= 680 ? 2 : 1);

/** Lets a swipe, or the wheel of the mouse, turn to the next or the last page of something. */
export function useTurn<T extends HTMLElement>(step: (by: 1 | -1) => void) {
  const el = useRef<T>(null), go = useRef(step); go.current = step;
  useEffect(() => {
    const box = el.current; if (!box) return;
    let x = 0, y = 0, one = false, last = 0;
    const down = (e: TouchEvent) => { one = e.touches.length === 1 && !(e.target as Element).closest('input,.big .model'); x = e.touches[0].clientX; y = e.touches[0].clientY; };
    const up = (e: TouchEvent) => { if (!one) return; one = false; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) go.current(dx < 0 ? 1 : -1); };
    const wheel = (e: WheelEvent) => { const by = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (e.ctrlKey || Math.abs(by) < 12) return; const quiet = e.timeStamp - last > 260; last = e.timeStamp; if (quiet) go.current(by > 0 ? 1 : -1); }; // one push of the wheel is one page, however long it rolls on
    box.addEventListener('touchstart', down, { passive: true }); box.addEventListener('touchend', up, { passive: true }); box.addEventListener('wheel', wheel, { passive: true });
    return () => { box.removeEventListener('touchstart', down); box.removeEventListener('touchend', up); box.removeEventListener('wheel', wheel); };
  }, []);
  return el;
}
