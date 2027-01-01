// One game of the secret arcade on the screen: it starts, pauses and ends here. The games themselves are in src/games.
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ART, PAINT } from '../games/art';
import { H, W, type Game } from '../games/kit';
import { GAMES, load, type Info } from '../games/list';
import { run, type Runner } from '../games/runner';
import { makeSounds } from '../games/sounds';
import { record, records, sfx } from '../lib/arcade';
import { calm, go } from '../lib/nav';
import { setHold } from '../lib/stage';
import { look } from '../lib/theme';
import { PrevIcon } from './icons';

const mute = makeSounds(() => null), touchy = matchMedia('(pointer:coarse)'), pop = { initial: { opacity: 0, scale: 0.96 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0 }, transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] } } as const;
type Phase = 'wait' | 'lost' | 'ready' | 'play' | 'pause' | 'over';

/** The small pixel picture of a game. */
export function Pixels({ id }: { id: string }) { return <svg className="pixels" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">{ART[id].flatMap((row, y) => [...row].map((c, x) => PAINT[c] && <rect key={x + y * 10} x={x} y={y} width="1.02" height="1.02" fill={PAINT[c]} />))}</svg>; }
/** Any other game. */
export const another = (not = '') => { const all = GAMES.filter(g => g.id !== not); return all[Math.floor(Math.random() * all.length)].id; };
/** The games count in plurals. */
const one = (note: string) => note.replace(/^1 copies/, '1 copy').replace(/^1 (\w+)s\b/, '1 $1');

export function Cabinet({ info }: { info: Info }) {
  const { id } = info, [phase, setPhase] = useState<Phase>('wait'), [score, setScore] = useState(0), [end, setEnd] = useState({ note: '', best: false }), [rested, setRested] = useState(false), best = records.use().best[id] ?? 0, shade = look.use();
  const canvas = useRef<HTMLCanvasElement>(null), game = useRef<Game | null>(null), play = useRef<Runner | null>(null), now = useRef<Phase>('wait'); now.current = phase;
  const paint = useCallback(() => { const c = canvas.current, g = c?.getContext('2d'); if (!c || !g || !play.current) return; g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); play.current.draw(g); }, []);

  const fetch = useCallback(() => { setPhase('wait'); load(id).then(g => { game.current = g; play.current = run(g, mute, { score() {}, over() {} }, true); setPhase('ready'); paint(); }, () => setPhase('lost')); }, [id, paint]);
  useEffect(fetch, [fetch]);
  const start = () => {
    if (!game.current) return; sfx.coin(); setTimeout(sfx.start, 260); setScore(0); setRested(false);
    play.current = run(game.current, sfx, { score: n => setScore(n), over: (n, note) => { const top = record(id, n); setScore(n); setEnd({ note: one(note), best: top }); setPhase('over'); setTimeout(top ? sfx.best : sfx.lose, 180); setTimeout(() => setRested(true), 650); } }, calm.matches);
    setPhase('play'); canvas.current?.focus({ preventScroll: true });
  };
  const pause = useCallback(() => { if (now.current !== 'play') return; play.current?.rest(); if (now.current === 'play') { sfx.pause(); setPhase('pause'); } }, []);
  const carryOn = () => { sfx.resume(); setPhase('play'); canvas.current?.focus({ preventScroll: true }); };
  const leave = () => { sfx.chosen(); go('arcade'); };

  // The screen is as sharp as the device allows, up to two dots for each point.
  useEffect(() => { const c = canvas.current!, fit = () => { const k = Math.min(2, devicePixelRatio || 1); c.width = Math.max(1, Math.round(c.clientWidth * k)); c.height = Math.max(1, Math.round(c.clientHeight * k)); paint(); }, o = new ResizeObserver(fit); o.observe(c); return () => o.disconnect(); }, [paint]);
  useEffect(() => { // the game runs, and after the end it keeps going for a moment, so that the last sparks can fall
    if (phase !== 'play' && phase !== 'over') return; let raf = 0, last = performance.now(); const until = phase === 'over' ? last + 1400 : Infinity;
    const tick = (t: number) => { const dt = Math.min(0.1, Math.max(0, (t - last) / 1000)), n = Math.max(1, Math.ceil(dt * 60 - 0.2)); last = t; for (let i = 0; i < n; i++) play.current!.step(dt / n); paint(); if (t < until) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [phase, paint]);
  useEffect(() => { const hide = () => { if (document.hidden) pause(); }; document.addEventListener('visibilitychange', hide); addEventListener('blur', pause); return () => { document.removeEventListener('visibilitychange', hide); removeEventListener('blur', pause); }; }, [pause]);
  // The room behind the game stands still, once the camera has arrived. When the window or the colours change, it may move for a moment to catch up.
  useEffect(() => { let t = setTimeout(() => setHold(true), 1800); const again = () => { setHold(false); clearTimeout(t); t = setTimeout(() => setHold(true), 1500); }; addEventListener('resize', again); return () => { removeEventListener('resize', again); clearTimeout(t); setHold(false); }; }, [shade]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.theme-menu')) return; const p = now.current, button = (e.target as Element).closest?.('button,a');
      if (e.code === 'Escape') { if (p === 'play') pause(); else if (p === 'pause') carryOn(); else leave(); return; }
      if (button) return;
      if (p === 'play') { if (play.current!.key(e.code, e.key, e.repeat)) e.preventDefault(); else if (e.code === 'KeyP') pause(); return; }
      if (e.repeat || (e.code !== 'Space' && e.code !== 'Enter' && !(p === 'pause' && e.code === 'KeyP'))) return;
      e.preventDefault(); if (p === 'pause') carryOn(); else if (p === 'ready' || (p === 'over' && rested)) start();
    }, up = (e: KeyboardEvent) => play.current?.keyup(e.code);
    addEventListener('keydown', down); addEventListener('keyup', up); return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); };
  });

  /** Where a finger is, in the game's own measure. */
  const at = (e: React.PointerEvent): [number, number] => { const r = canvas.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const mine = (e: React.PointerEvent) => phase === 'play' && (e.isPrimary || id === 'notes');
  const how = <p className="how-to"><span className="by-key">{info.keys}</span><span className="by-hand">{info.touch}</span></p>;
  return (
    <div className="cab">
      <button type="button" className="back" onClick={leave}><PrevIcon /><span>All games</span></button>
      <div className="cab-name"><h1 tabIndex={-1}>{info.name}</h1><p>{info.goal}</p>{how}</div>
      <div className="cab-info"><dl><div><dt>Score</dt><dd>{score}</dd></div><div><dt>Best</dt><dd>{best}</dd></div></dl>
        <button type="button" className="round" disabled={phase !== 'play' && phase !== 'pause'} aria-label={phase === 'pause' ? 'Carry on' : 'Pause'} onClick={phase === 'pause' ? carryOn : pause}><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">{phase === 'pause' ? <path d="M8 5l11 7-11 7z" /> : <path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" />}</svg></button></div>
      <div className="cab-fit"><div className="cab-screen">
        <canvas ref={canvas} tabIndex={-1} role="img" aria-label={`${info.name}. ${info.goal}`}
          onPointerDown={e => { if (!mine(e) || e.button) return; e.currentTarget.setPointerCapture(e.pointerId); play.current!.down(...at(e)); }}
          onPointerMove={e => { if (mine(e)) play.current!.move(...at(e)); }} onPointerUp={e => { if (mine(e) && !e.button) play.current!.up(...at(e)); }} onPointerCancel={e => { if (mine(e)) play.current!.rest(); }}
          onContextMenu={e => { e.preventDefault(); if (phase === 'play' && !touchy.matches) play.current!.key('', 'ContextMenu'); }} />
        <AnimatePresence>
          {phase === 'ready' && <motion.div key="ready" className="cab-note" {...pop}><Pixels id={id} /><h2>{info.name}</h2><p>{info.goal}</p>{how}<button type="button" className="main" onClick={start}>Play</button></motion.div>}
          {phase === 'lost' && <motion.div key="lost" className="cab-note" role="alert" {...pop}><h2>This game did not load</h2><p>Check your connection and try again.</p><button type="button" className="main" onClick={fetch}>Try again</button></motion.div>}
          {phase === 'pause' && <motion.div key="pause" className="cab-note" {...pop}><h2>Paused</h2><button type="button" className="main" onClick={carryOn}>Carry on</button><button type="button" className="second" onClick={start}>Start again</button></motion.div>}
          {phase === 'over' && <motion.div key="over" className="cab-note" role="status" {...pop}><h2>{end.best ? 'New best!' : 'Game over'}</h2><p className="cab-score">{score}</p><p>{end.note}</p><button type="button" className="main" disabled={!rested} onClick={start}>Play again</button><button type="button" className="second" disabled={!rested} onClick={() => { sfx.chosen(); go(`arcade-${another(id)}`); }}>Another game</button></motion.div>}
        </AnimatePresence>
      </div></div>
    </div>
  );
}
