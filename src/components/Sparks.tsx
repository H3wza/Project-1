// Small things that come off the mouse. Sparks jump from wherever you press, and moving leaves a light trail that suits the place:
// embers in the lodge, blue sparks in The Spark Shop, something of its own in every other room, and snowflakes, petals, fireflies or leaves outside. The press effect is adapted from React Bits, ClickSpark by David Haz (https://reactbits.dev, MIT with Commons Clause).
import { useEffect, useRef } from 'react';
import { calm } from '../lib/nav';
import { ROOMS } from '../rooms';
import { season } from '../lib/season';
import { place } from '../lib/stage';

const EMBER = ['#ffd27a', '#ff9a3d', '#ff6a1f'];
/** Outside, a press gives plain white sparks. */
const PRESS = ['#ffffff', '#dfe6ec', '#aeb8c2'];
const TRAIL = { winter: ['#ffffff', '#e3edf8'], spring: ['#f5b9c9', '#fbe3e9'], summer: ['#ffe48a', '#fff2bf'], autumn: ['#d9742a', '#e0a63a', '#b0452a'] }[season];
/** Every room has its own. */
const INSIDE: Partial<Record<string, string[]>> = { lodge: EMBER, arcade: ['#ff8cc6', '#7fe6ff', '#ffe27a'], museum: ['#fbf0cf', '#ecd08a', '#cfa74f'], ...Object.fromEntries(Object.entries(ROOMS).map(([id, r]) => [id, r.sparks])) };
interface Bit { x: number; y: number; vx: number; vy: number; s: number; life: number; c: string; size: number; spin: number }
export function Sparks() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!, g = el.getContext('2d')!; let raf = 0, all: { x: number; y: number; a: number; r: number; s: number; life: number; c: string }[] = [], bits: Bit[] = [], px = -1, py = -1, gone = 0;
    const leaf = season === 'spring' || season === 'autumn';
    const frame = (now: number) => {
      raf = 0; g.clearRect(0, 0, el.width, el.height); all = all.filter(p => now - p.s < p.life); bits = bits.filter(p => now - p.s < p.life);
      for (const p of all) { const t = Math.max(0, (now - p.s) / p.life), at = (q: number) => { const e = 1 - (1 - Math.max(0, q)) ** 3; return [p.x + Math.cos(p.a) * p.r * e, p.y + Math.sin(p.a) * p.r * e + 46 * q * q] as const; }, [x, y] = at(t), [u, v] = at(t - 0.16); g.globalAlpha = 1 - t ** 3; g.strokeStyle = p.c; g.lineWidth = 2.6 * (1 - t) + 0.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(u, v); g.lineTo(x, y); g.stroke(); }
      for (const p of bits) { const t = Math.max(0, (now - p.s) / p.life), q = t * p.life / 1000; g.globalAlpha = 0.85 * Math.min(1, t * 8) * (1 - t); g.fillStyle = p.c; g.beginPath(); const x = p.x + p.vx * q + Math.sin(q * 3 + p.spin) * 6, y = p.y + p.vy * q; if (p.spin > 9) g.ellipse(x, y, p.size * 1.7, p.size * 0.8, p.spin + q * 3, 0, 7); else g.arc(x, y, p.size * (1 - t * 0.4), 0, 7); g.fill(); }
      if (all.length || bits.length) raf = requestAnimationFrame(frame); else el.style.display = 'none'; // no empty layer over the page
    };
    const start = () => { el.style.display = ''; raf ||= requestAnimationFrame(frame); };
    const fit = () => { const k = Math.min(devicePixelRatio || 1, 2); el.width = innerWidth * k; el.height = innerHeight * k; g.setTransform(k, 0, 0, k, 0, 0); };
    const hit = (e: MouseEvent) => { if (calm.matches || !e.detail || !(e.target as Element).closest?.('button,a,label')) return; const now = performance.now(); for (let i = 0; i < 11; i++) all.push({ x: e.clientX, y: e.clientY, a: (i / 11) * 6.283 + Math.random() * 0.5, r: 26 + Math.random() * 34, s: now, life: 420 + Math.random() * 260, c: (INSIDE[place.get()] ?? PRESS)[i % 3] }); start(); };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || calm.matches) return; if (px < 0) { px = e.clientX; py = e.clientY; }
      gone += Math.hypot(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; if (gone < 34) return; gone = 0;
      if (bits.length > 26 || (e.target as Element).closest?.('.sheet,.ask,.card,dialog,[role=dialog],input')) return; // nothing drifts over words you are reading
      const own = INSIDE[place.get()], out = !own, set = own ?? TRAIL;
      bits.push({ x: px + (Math.random() - 0.5) * 14, y: py + 8, vx: (Math.random() - 0.5) * 26, vy: out && season !== 'summer' ? 26 + Math.random() * 26 : -(16 + Math.random() * 26), s: performance.now(), life: 900 + Math.random() * 700, c: set[Math.floor(Math.random() * set.length)], size: (out ? 2.1 : 1.3) + Math.random() * 1.3, spin: out && leaf ? 10 + Math.random() * 6 : Math.random() * 6 }); start();
    };
    fit(); el.style.display = 'none'; addEventListener('resize', fit); addEventListener('click', hit); addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit); removeEventListener('click', hit); removeEventListener('pointermove', move); };
  }, []);
  return <canvas ref={ref} className="sparks" aria-hidden="true" />;
}
