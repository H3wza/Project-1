// What you see of an easter egg: a few words, and sometimes a visitor that crosses the screen. Everything here lets presses through. The eggs themselves are in lib/eggs.ts.
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { egg, hatch, nudge, type Visitor } from '../lib/eggs';
import { route } from '../lib/nav';
import { look } from '../lib/theme';
import { Pixels } from './Cabinet';

const teddy = (x: number, s: number) => <g key={x} transform={`translate(${x} ${96 - 96 * s}) scale(${s})`}><g className="sway"><g fill="#a8714a"><circle cx="22" cy="14" r="11" /><circle cx="58" cy="14" r="11" /><circle cx="40" cy="28" r="23" /><ellipse cx="40" cy="66" rx="24" ry="25" /><ellipse cx="25" cy="90" rx="10" ry="6" /><ellipse cx="55" cy="90" rx="10" ry="6" /><ellipse cx="15" cy="60" rx="7" ry="13" transform="rotate(24 15 60)" /><ellipse cx="65" cy="60" rx="7" ry="13" transform="rotate(-24 65 60)" /></g><ellipse cx="40" cy="36" rx="11" ry="9" fill="#e8c9a0" /><ellipse cx="40" cy="68" rx="14" ry="16" fill="#e8c9a0" /><path d="M30 25h.1M50 25h.1M40 32h.1" stroke="#33202f" strokeWidth="6" strokeLinecap="round" /><path d="M28 50l12 5 12-5v12l-12-5-12 5z" fill="#c0392f" /></g></g>;
/** Each visitor: how wide it is, where it goes, how long it takes, and its drawing. All of them go to the right. */
const VISITORS: Record<Exclude<Visitor, 'party'>, { w: number; h: number; top?: string; time: number; art: React.ReactNode }> = {
  whale: { w: 260, h: 130, top: '50%', time: 11, art: <><path d="M14 20q16-4 26 14Q52 18 70 24q-4 22-28 26 20 30 62 20l30-34q44-30 92-4 30 18 26 50-4 40-64 42H118Q38 120 34 52 14 44 14 20z" fill="#5f86ad" /><path d="M96 118q70 12 132-24 14-8 24-14-2 42-64 44h-70q-12 0-22-6z" fill="#dfeaf2" /><path d="M150 96q6 24-14 32-12-16-8-32z" fill="#4c7096" /><circle cx="216" cy="62" r="5" fill="#16212d" /><path d="M206 86q16 4 30-8" fill="none" stroke="#4c7096" strokeWidth="4" strokeLinecap="round" /><path className="spout" d="M176 14q-2-14-14-12M176 14q2-14 14-12M176 20V8" fill="none" stroke="#cfe6f5" strokeWidth="5" strokeLinecap="round" /></> },
  duck: { w: 96, h: 80, time: 9, art: <><path d="M6 40q6 6 18 2 12-4 24 0 6-10 4-18a17 17 0 1 1 30 8q-4 8 0 16 4 24-26 24H34Q8 72 6 40z" fill="#ffd23f" /><path d="M28 48q14-6 26 2-6 14-18 12-8-2-8-14z" fill="#e8b21e" /><path d="M83 18l13 5-12 6z" fill="#f08a2c" /><circle cx="73" cy="18" r="3.400" fill="#33202f" /><path d="M36 72v6h9M54 72v6h9" fill="none" stroke="#f08a2c" strokeWidth="4" strokeLinecap="round" /></> },
  teddies: { w: 400, h: 96, time: 12, art: <>{[[0, 0.7], [70, 1], [160, 0.8], [236, 1], [326, 0.62]].map(([x, s]) => teddy(x, s))}</> },
  ghost: { w: 110, h: 130, top: '34%', time: 9, art: <><path d="M12 62a43 43 0 0 1 86 0v56q-7 10-14 0t-14 0-15 0-15 0-14 0-14 0z" fill="#f4f6ff" opacity=".86" /><path d="M42 56h.1M68 56h.1" stroke="#20243a" strokeWidth="11" strokeLinecap="round" /><ellipse cx="55" cy="76" rx="7" ry="9" fill="#20243a" /><path d="M30 24q25-16 50 0l-4-16H34z" fill="#26394f" /><path d="M24 25q31-13 62 0" fill="none" stroke="#16212d" strokeWidth="6" strokeLinecap="round" /></> },
  bat: { w: 120, h: 70, top: '32%', time: 5, art: <g className="flutter"><path d="M60 26q-20-22-56-16 16 10 14 30 12-8 20 4 8-8 14 2l8 12 8-12q6-10 14-2 8-12 20-4-2-20 14-30-36-6-56 16z" fill="#3a3048" /><path d="M52 22l-2-14 9 8h3l9-8-2 14z" fill="#3a3048" /><path d="M55 26h.1M66 26h.1" stroke="#ffd23f" strokeWidth="5" strokeLinecap="round" /></g> },
  letter: { w: 90, h: 62, top: '30%', time: 6, art: <><path d="M4 4h82v54H4z" fill="#fbf3e2" stroke="#cbb894" strokeWidth="3" /><path d="M5 5l40 30L85 5" fill="none" stroke="#cbb894" strokeWidth="3" /><circle cx="45" cy="36" r="9" fill="#b3261e" /></> },
};
const CODE = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right'].join();

export function Eggs() {
  const now = egg.use(), still = useReducedMotion(), [read, setRead] = useState(0);
  useEffect(() => { if (!now) return; const words = setTimeout(() => setRead(now.n), 5500), all = setTimeout(() => egg.set(null), !now.visitor ? 6000 : now.visitor === 'party' ? 7000 : VISITORS[now.visitor].time * 1000); return () => { clearTimeout(words); clearTimeout(all); }; }, [now]);
  useEffect(() => {
    let moves: string[] = [], from: [number, number] | null = null;
    /** The old code: up, up, down, down, left, right, left, right. With arrow keys, or by swiping. */
    const went = (to: string) => { if (document.querySelector('.playing')) { moves = []; return; } moves = [...moves, to].slice(-8); if (moves.join() === CODE) { moves = []; hatch('party'); } };
    const key = (e: KeyboardEvent) => { if ((e.target as Element).matches?.('input,textarea')) return; if (/^Arrow/.test(e.key)) went(e.key.slice(5).toLowerCase()); else moves = []; };
    const down = (e: TouchEvent) => { const t = e.touches[0]; from = e.touches.length === 1 ? [t.clientX, t.clientY] : null; }, up = (e: TouchEvent) => { if (!from) return; const t = e.changedTouches[0], x = t.clientX - from[0], y = t.clientY - from[1]; from = null; if (Math.max(Math.abs(x), Math.abs(y)) > 36) went(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down'); };
    const press = (e: MouseEvent) => { if (route.get().view === 'intro' && !(e.target as Element).closest('button,a,.top,.foot')) nudge('sky', 5); };
    const off = look.follow(() => nudge('lamp', 5, 6000));
    // A tab that waits too long says so.
    let title = '', wait = 0; const hide = () => { clearTimeout(wait); if (document.hidden) wait = window.setTimeout(() => { title = document.title; document.title = 'The glue is drying…'; }, 20000); else if (title) { document.title = title; title = ''; } };
    addEventListener('keydown', key); addEventListener('touchstart', down, { passive: true }); addEventListener('touchend', up, { passive: true }); addEventListener('click', press); document.addEventListener('visibilitychange', hide);
    return () => { off(); clearTimeout(wait); removeEventListener('keydown', key); removeEventListener('touchstart', down); removeEventListener('touchend', up); removeEventListener('click', press); document.removeEventListener('visibilitychange', hide); };
  }, []);
  const who = now?.visitor && !still ? now.visitor : undefined, one = who && who !== 'party' ? VISITORS[who] : undefined;
  return (<>
    <div className="eggs" aria-hidden="true">
      {one && <div key={now!.n} className={`visitor ${one.top ? '' : 'walks'}`} style={{ width: one.w, top: one.top, animationDuration: `${one.time}s`, '--w': `${one.w}px` } as React.CSSProperties}><svg viewBox={`0 0 ${one.w} ${one.h}`}>{one.art}</svg></div>}
      <AnimatePresence>{who === 'party' && <motion.div key="party" className="party" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}><i /><i /><i />{Array.from({ length: 26 }, (_, i) => <b key={i} style={{ left: `${(i * 37) % 100}%`, background: ['#ff5fa8', '#ffd84a', '#4fe0ff', '#5fe08a'][i % 4], animationDelay: `${-(i * 0.43) % 4}s` }} />)}</motion.div>}</AnimatePresence>
    </div>
    <div role="status"><AnimatePresence mode="wait">{now && now.n !== read && <motion.div key={now.n} className="notice egg" initial={{ opacity: 0, y: -16, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: -10, x: '-50%' }} transition={{ duration: 0.22 }}>{now.id === 'key' && <Pixels id="key" />}<p><b>{now.say}</b>{now.nth > 0 && <span>{now.nth === 1 ? 'Your first easter egg' : `Easter egg ${now.nth}`}</span>}</p></motion.div>}</AnimatePresence></div>
  </>);
}
