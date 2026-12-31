// The solid frame round the 3D world. The world is one big window in it, with two corners cut in where a page puts [data-notch=tr] or [data-notch=bl].
import { useEffect, useRef } from 'react';
import { calm, route } from '../lib/nav';

/** The outline of the window: its four sides, and the width and height of both cut-in corners. */
function outline(l: number, t: number, r: number, b: number, [tw, th, bw, bh]: number[]) {
  const R = Math.min(34, (b - t) / 8), p: string[] = [`M${l + R} ${t}`], a = (q: number, way: number, x: number, y: number) => p.push(`A${q} ${q} 0 0 ${way} ${x} ${y}`), to = (x: number, y: number) => p.push(`L${x} ${y}`);
  if (tw > 1 && th > 1) { const q = Math.min(R, th / 2, tw / 2); to(r - tw - q, t); a(q, 1, r - tw, t + q); to(r - tw, t + th - q); a(q, 0, r - tw + q, t + th); to(r - R, t + th); a(R, 1, r, t + th + R); } else { to(r - R, t); a(R, 1, r, t + R); }
  to(r, b - R); a(R, 1, r - R, b);
  if (bw > 1 && bh > 1) { const q = Math.min(R, bh / 2, bw / 2); to(l + bw + q, b); a(q, 1, l + bw, b - q); to(l + bw, b - bh + q); a(q, 0, l + bw - q, b - bh); to(l + R, b - bh); a(R, 1, l, b - bh - R); } else { to(l + R, b); a(R, 1, l, b - R); }
  to(l, t + R); a(R, 1, l + R, t); return p.join('') + 'Z';
}

export function Frame() {
  const path = useRef<SVGPathElement>(null), box = useRef<HTMLDivElement>(null), now = useRef<number[] | null>(null), { view } = route.use();
  useEffect(() => {
    let raf = 0, still = 0, before = 0; const seen = new Set<Element>();
    /** The four sides of the window, and how wide and high each cut-in corner is. */
    const want = () => {
      const w = box.current!.getBoundingClientRect(), cut = ['tr', 'bl'].flatMap(k => { const e = document.querySelector<HTMLElement>(`[data-notch=${k}]`); if (!e || getComputedStyle(e).getPropertyValue('--notch').trim() !== '1') return [0, 0]; if (!seen.has(e)) { seen.add(e); watch.observe(e); } const b = e.getBoundingClientRect(); return k === 'tr' ? [w.right - b.left, b.bottom - w.top] : [b.right - w.left, w.bottom - b.top]; });
      return [w.left, w.top, w.right, w.bottom, ...cut];
    };
    const draw = (ms: number) => {
      const part = 1 - Math.exp(-Math.min(200, before ? ms - before : 16) * 0.008); before = ms;
      const goal = want(), at = now.current; let gap = 0;
      now.current = !at || calm.matches ? goal : at.map((v, i) => { const d = goal[i] - v; gap += Math.abs(d); return Math.abs(d) < 0.4 ? goal[i] : v + d * part; }); const [l, t, r, b, ...cut] = now.current;
      path.current?.setAttribute('d', `M-200 -200H${innerWidth + 200}V${innerHeight + 200}H-200Z` + outline(l, t, r, b, cut)); still = gap < 1 ? still + 1 : 0; raf = still < 20 ? requestAnimationFrame(draw) : 0;
    }, wake = () => { still = 0; if (!raf) before = 0; if (!raf) raf = requestAnimationFrame(draw); }, watch = new ResizeObserver(wake);
    watch.observe(document.documentElement); wake(); addEventListener('resize', wake); return () => { cancelAnimationFrame(raf); watch.disconnect(); removeEventListener('resize', wake); };
  }, [view]);
  return <div className="frame" aria-hidden="true"><div ref={box} className="window" /><svg><path ref={path} fillRule="evenodd" /></svg></div>;
}
