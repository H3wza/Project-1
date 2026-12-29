// Our own gallery of finished projects: framed pictures you slide along a log wall. The one in the middle steps forward.
import { useEffect, useRef, useState } from 'react';
import { go } from '../lib/nav';
import type { Project } from '../lib/shelf';
import { niceDay } from '../lib/days';
import { Picture } from './Picture';

export function Showcase({ items }: { items: Project[] }) {
  const rail = useRef<HTMLUListElement>(null);
  const [mid, setMid] = useState(0);
  useEffect(() => {
    const el = rail.current!;
    let frame = 0;
    const look = () => {
      frame = 0;
      const centre = el.scrollLeft + el.clientWidth / 2;
      const gaps = [...el.children].map(c => Math.abs((c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth / 2 - centre));
      setMid(gaps.indexOf(Math.min(...gaps)));
    };
    const soon = () => { frame ||= requestAnimationFrame(look); };
    look(); el.addEventListener('scroll', soon, { passive: true });
    const size = new ResizeObserver(soon); size.observe(el);
    return () => { el.removeEventListener('scroll', soon); size.disconnect(); cancelAnimationFrame(frame); };
  }, [items.length]);
  const slide = (to: number) => {
    const el = rail.current!, item = el.children[to] as HTMLElement | undefined;
    if (item) el.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - el.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
  return (
    <div className="wall" role="group" aria-label="Finished projects">
      <ul ref={rail} onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); slide(mid + d); } }}>
        {items.map((p, i) => (
          <li key={p.id} data-id={p.id} className={i === mid ? 'mid' : ''}>
            <button type="button" onClick={e => go('plan-' + p.id, e.currentTarget.querySelector<HTMLElement>('.pic'))}>
              <span className="nail" /><span className="hung"><Picture idea={p} /></span>
              <span className="plaque"><b>{p.title}</b><span>{p.made!.points} points, {niceDay(p.made!.on)}</span></span>
            </button>
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <div className="wall-nav">
          <button type="button" onClick={() => slide(mid - 1)} disabled={mid === 0} aria-label="Previous project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
          <span>{mid + 1} of {items.length}</span>
          <button type="button" onClick={() => slide(mid + 1)} disabled={mid === items.length - 1} aria-label="Next project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button>
        </div>
      )}
    </div>
  );
}
