// Puts the 3D world behind the pages, in the colours of the place you are in. The 3D code is large, so it loads after the page can be used.
import { useEffect, useRef, useState } from 'react';
import { areaOf, HALL, HOME, PLAIN, SOFT, wantOf, type Tint } from '../areas';
import { BoltIcon, BrushIcon, GiftIcon, HammerIcon, SparkleIcon } from './icons';
import { burst, orbs, stage, type Inside, type Orb as Bubble } from '../lib/orbs';
import { calm, route } from '../lib/nav';
import { ideaOf, session } from '../lib/session';
import { shelf } from '../lib/shelf';
import { look } from '../lib/theme';
import { pictureUrl } from '../lib/art';
import type { World as Real } from '../world/world';

const ICONS = { elec: <BoltIcon />, useful: <HammerIcon />, any: <SparkleIcon />, decor: <BrushIcon />, gift: <GiftIcon />, ball: <SparkleIcon />, core: <SparkleIcon /> };
const night = matchMedia('(prefers-color-scheme:dark)');
let real: Real | null = null;

function useTint(): Tint {
  const { view, id, from } = route.use(), { answers } = session.use(); shelf.use();
  if (view === 'mine') return HALL; if (view === 'start' || view === 'ideas') return areaOf(answers.want).tint;
  if (view === 'plan') { const i = ideaOf(id); return from === 'mine' ? HALL : i ? areaOf(wantOf(i)).tint : PLAIN; }
  return view === 'saved' ? PLAIN : view === 'intro' ? SOFT : HOME;
}

export function World() {
  const canvas = useRef<HTMLCanvasElement>(null), [tries, setTries] = useState(0), mode = stage.use(), tint = useTint(), shade = look.use(), now = useRef(() => {}), [isDark, setDark] = useState(night.matches), dark = shade === 'dark' || (shade === 'system' && isDark);
  now.current = () => real?.colours(tint, dark, stage.get() !== 'on');
  useEffect(() => { const f = () => setDark(night.matches); night.addEventListener('change', f); return () => night.removeEventListener('change', f); }, []);
  useEffect(() => { const s = document.documentElement.style; for (const [k, v] of Object.entries(tint)) s.setProperty(`--${k}`, `light-dark(${v[0]},${v[1]})`); now.current(); }, [tint, dark]);
  useEffect(() => { document.body.dataset.stage = mode; }, [mode]);
  useEffect(() => {
    let over = false; const flat = () => { if (over) return; real?.end(); real = null; stage.set('flat'); };
    // A phone can take the graphics memory back. Then the plain version shows, and the 3D is tried once more a moment later.
    const lost = () => { flat(); if (tries < 2) setTimeout(() => { if (!over) setTries(tries + 1); }, 1500); };
    void import('../world/world').then(async m => { await new Promise(ok => setTimeout(ok, 60)); if (over) return; try { real = m.createWorld(canvas.current!, calm.matches, lost, flat); now.current(); requestAnimationFrame(() => requestAnimationFrame(() => { if (!over && real) stage.set('on'); })); } catch { flat(); } }, flat);
    return () => { over = true; real?.end(); real = null; };
  }, [tries]);
  useEffect(() => { const f = (e: PointerEvent) => { if ((e.target as Element).closest?.('button,label,a')) burst(e.clientX, e.clientY, 5, 0.8); }; addEventListener('pointerdown', f, { passive: true }); return () => removeEventListener('pointerdown', f); }, []);
  return <div className="world" aria-hidden="true"><canvas key={tries} ref={canvas} /></div>;
}

/** A box on the page where a glass bubble floats. With \`turns\` you can drag what is inside round. */
export function Orb({ id, inside, turns, cheer = 0, name, className = '' }: { id: string; inside: Inside; turns?: boolean; cheer?: number; /** What it shows, for people who cannot see it. */ name?: string; className?: string }) {
  const el = useRef<HTMLDivElement>(null), me = useRef<Bubble | null>(null), flat = stage.use() === 'flat';
  useEffect(() => {
    const o: Bubble = { key: id, el: el.current!, inside, yaw: 0, pitch: 0, held: false, over: false, cheer }; me.current = o; orbs.set(id, o);
    const box = el.current!, home = box.closest<HTMLElement>('button,article') ?? box; let x = 0, y = 0;
    const down = (e: PointerEvent) => { o.held = true; x = e.clientX; y = e.clientY; box.setPointerCapture(e.pointerId); }, move = (e: PointerEvent) => { if (!o.held) return; o.yaw = Math.max(-1.2, Math.min(1.2, o.yaw + (e.clientX - x) * 0.009)); o.pitch = Math.max(-0.4, Math.min(0.7, o.pitch + (e.clientY - y) * 0.006)); x = e.clientX; y = e.clientY; }, up = () => { o.held = false; };
    const key = (e: KeyboardEvent) => { const d = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); o.yaw = Math.max(-1.2, Math.min(1.2, o.yaw + d)); } }, over = (e: PointerEvent) => { if (e.pointerType === 'mouse') o.over = true; }, off = () => { o.over = false; };
    if (turns) { box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move); box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); box.addEventListener('keydown', key); } home.addEventListener('pointerenter', over); home.addEventListener('pointerleave', off);
    return () => { if (orbs.get(id) === o) orbs.delete(id); home.removeEventListener('pointerenter', over); home.removeEventListener('pointerleave', off); box.removeEventListener('pointerdown', down); box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up); box.removeEventListener('keydown', key); };
  }, [id, turns]); // eslint-disable-line react-hooks/exhaustive-deps -- what is inside is updated below
  useEffect(() => { if (me.current) { me.current.inside = inside; me.current.cheer = cheer; } });
  const src = 'thing' in inside ? '' : inside.photo || pictureUrl(inside.idea);
  return <div ref={el} className={`orb ${turns ? 'turns' : ''} ${className}`} role={name ? 'img' : undefined} aria-label={name ? `${name}${turns ? '. Use the left and right arrow keys to turn it' : ''}` : undefined} aria-hidden={name ? undefined : true} tabIndex={turns && name ? 0 : undefined}>{flat && (src ? <img src={src} alt="" /> : ICONS['thing' in inside ? inside.thing : 'any'])}</div>;
}
