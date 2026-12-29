import { useEffect, useRef, useState } from 'react';
import type { Idea } from '../../shared/types';
import { BLANK, pictureUrl } from '../lib/art';
import { calm } from '../lib/nav';
import { usePhotos } from '../lib/photos';
import { session } from '../lib/session';
import type { Project } from '../lib/shelf';
import { models } from '../lib/stage';

const dirty = new Set<() => void>(); let raf = 0;
const later = (f: () => void) => { dirty.add(f); raf ||= requestAnimationFrame(() => { raf = 0; const all = [...dirty]; dirty.clear(); all.forEach(g => g()); }); };
const clamp = (n: number, m: number) => Math.max(-m, Math.min(m, n));

/** The project as a solid 3D model. It turns with the mouse, with the page as it scrolls, or by dragging when `big`. */
function Model({ idea, big, onFlat }: { idea: Idea | Project; big?: boolean; onFlat(): void }) {
  const ref = useRef<HTMLCanvasElement>(null), pic = idea.pic || BLANK;
  useEffect(() => {
    const el = ref.current!, home = el.closest<HTMLElement>('article,.hung') ?? el, now = { yaw: 0, pitch: 0 }, want = { yaw: 0, pitch: 0 };
    let live = true, seen = false, held = false, touched = false, from = { x: 0, y: 0 }, m: Awaited<ReturnType<typeof models>> = null;
    const draw = () => {
      if (!live || !m || !seen) return;
      now.yaw += (want.yaw - now.yaw) * 0.2; now.pitch += (want.pitch - now.pitch) * 0.2;
      const k = Math.min(devicePixelRatio || 1, big ? 2 : 1.5), w = Math.round(el.clientWidth * k), h = Math.round(el.clientHeight * k); if (!w || !h) return;
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      if (!m.paint(el, { id: idea.id, pic }, now.yaw, now.pitch, big ? 1.04 : 1)) { live = false; onFlat(); return; }
      el.classList.add('drawn');
      if (Math.abs(want.yaw - now.yaw) + Math.abs(want.pitch - now.pitch) > 0.004) later(draw); else if (big && !touched && !calm.matches) idle();
    };
    let timer = 0; const idle = () => { clearTimeout(timer); timer = window.setTimeout(() => { want.yaw = want.yaw > 0 ? -0.32 : 0.32; later(slow); }, 500); };
    const slow = () => { if (!live || touched || !seen || !m) return; const s = Math.sign(want.yaw - now.yaw); now.yaw += s * 0.0042; if (Math.abs(want.yaw - now.yaw) < 0.01) { idle(); return; } m.paint(el, { id: idea.id, pic }, now.yaw, now.pitch, 1.04); later(slow); };
    const scroll = () => { if (big || !seen || calm.matches || held) return; const r = el.getBoundingClientRect(); want.pitch = clamp(((r.top + r.height / 2) / innerHeight - 0.5) * 0.36, 0.17); want.yaw = clamp(((r.left + r.width / 2) / innerWidth - 0.5) * -0.5 + ((r.top + r.height / 2) / innerHeight - 0.5) * 0.3, 0.32); later(draw); };
    const over = (e: PointerEvent) => { if (big || e.pointerType !== 'mouse' || calm.matches) return; held = true; const r = home.getBoundingClientRect(); want.yaw = ((e.clientX - r.left) / r.width - 0.5) * -0.95; want.pitch = ((e.clientY - r.top) / r.height - 0.5) * 0.4 + 0.06; later(draw); }, off = () => { if (!big) { held = false; scroll(); } };
    const down = (e: PointerEvent) => { if (!big) return; held = touched = true; from = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); }, drag = (e: PointerEvent) => { if (!big || !held) return; want.yaw = clamp(want.yaw - (e.clientX - from.x) * 0.008, 1.05); want.pitch = Math.max(-0.02, Math.min(0.7, want.pitch + (e.clientY - from.y) * 0.006)); from = { x: e.clientX, y: e.clientY }; later(draw); }, up = () => { if (big) held = false; };
    const key = (e: KeyboardEvent) => { const d = { ArrowLeft: 0.2, ArrowRight: -0.2 }[e.key]; if (big && d) { e.preventDefault(); touched = true; want.yaw = clamp(want.yaw + d, 1.05); later(draw); } };
    const eye = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen) { scroll(); later(draw); } }, { rootMargin: '80px' }); eye.observe(el);
    const size = new ResizeObserver(() => later(draw)); size.observe(el);
    home.addEventListener('pointermove', over); home.addEventListener('pointerleave', off); addEventListener('scroll', scroll, { passive: true });
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', drag); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('keydown', key);
    void models().then(x => { if (!live) return; m = x; if (!m) onFlat(); else later(draw); });
    return () => { live = false; clearTimeout(timer); eye.disconnect(); size.disconnect(); home.removeEventListener('pointermove', over); home.removeEventListener('pointerleave', off); removeEventListener('scroll', scroll); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', drag); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('keydown', key); };
  }, [idea.id, pic, big]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} className="model" role="img" aria-label={`3D model of ${idea.title}${big ? '. Use the left and right arrow keys to turn it' : ''}`} tabIndex={big ? 0 : undefined} />;
}

export function Picture({ idea, big }: { idea: Idea | Project; big?: boolean }) {
  const photoId = 'made' in idea ? idea.made?.photo : undefined;
  const [url] = usePhotos([photoId]), [flat, setFlat] = useState(''), pic = idea.pic || BLANK;
  const drawing = session.use().drawing.includes(idea.id) && !url && !idea.pic;
  const src = url || pictureUrl(idea), solid = !photoId && flat !== pic;
  return (
    <div className={big ? 'pic big' : 'pic'} style={big ? { viewTransitionName: 'pic' } : undefined}>
      <img key={src.length} src={src} alt={solid ? '' : `${url ? 'Photo' : 'Drawing'} of ${idea.title}`} />
      {solid && <Model key={pic.length} idea={idea} big={big} onFlat={() => setFlat(pic)} />}
      {drawing && <span className="pic-wait">Claude is drawing this</span>}
      {big && solid && !drawing && <span className="turn" aria-hidden="true">Drag to turn it</span>}
    </div>
  );
}
