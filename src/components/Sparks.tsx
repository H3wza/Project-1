// Embers jump from wherever you click. Adapted from React Bits, ClickSpark by David Haz (https://reactbits.dev, MIT with Commons Clause).
import { useEffect, useRef } from 'react';
import { calm } from '../lib/nav';

const COLOURS = ['#ffd27a', '#ff9a3d', '#ff6a1f'];
export function Sparks() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!, g = el.getContext('2d')!; let raf = 0, all: { x: number; y: number; a: number; r: number; s: number; life: number; c: string }[] = [];
    const frame = (now: number) => {
      raf = 0; g.clearRect(0, 0, el.width, el.height); all = all.filter(p => now - p.s < p.life);
      for (const p of all) { const t = Math.max(0, (now - p.s) / p.life), at = (q: number) => { const e = 1 - (1 - Math.max(0, q)) ** 3; return [p.x + Math.cos(p.a) * p.r * e, p.y + Math.sin(p.a) * p.r * e + 46 * q * q] as const; }, [x, y] = at(t), [u, v] = at(t - 0.16); g.globalAlpha = 1 - t ** 3; g.strokeStyle = p.c; g.lineWidth = 2.6 * (1 - t) + 0.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(u, v); g.lineTo(x, y); g.stroke(); }
      if (all.length) raf = requestAnimationFrame(frame); else el.style.display = 'none'; // no empty layer over the page
    };
    const fit = () => { const k = Math.min(devicePixelRatio || 1, 2); el.width = innerWidth * k; el.height = innerHeight * k; g.setTransform(k, 0, 0, k, 0, 0); };
    const hit = (e: MouseEvent) => { if (calm.matches || !e.detail || !(e.target as Element).closest?.('button,a,label')) return; const now = performance.now(); for (let i = 0; i < 11; i++) all.push({ x: e.clientX, y: e.clientY, a: (i / 11) * 6.283 + Math.random() * 0.5, r: 26 + Math.random() * 34, s: now, life: 420 + Math.random() * 260, c: COLOURS[i % 3] }); el.style.display = ''; raf ||= requestAnimationFrame(frame); };
    fit(); el.style.display = 'none'; addEventListener('resize', fit); addEventListener('click', hit); return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit); removeEventListener('click', hit); };
  }, []);
  return <canvas ref={ref} className="sparks" aria-hidden="true" />;
}
