// Our own gallery of finished projects: framed pictures you slide along a log wall. The one in the middle steps forward.
// Pointing at a name in the list slides the wall to it. Empty frames show where the first projects will go.
import { useEffect, useRef, useState } from 'react';
import { go } from '../lib/nav';
import type { Project } from '../lib/shelf';
import { niceDay } from '../lib/days';
import { Picture } from './Picture';

const EMPTY = ['Your first project', 'Your second project', 'Your third project'];

export function Showcase({ items }: { items: Project[] }) {
  const rail = useRef<HTMLUListElement>(null);
  const [mid, setMid] = useState(0);
  useEffect(() => {
    const el = rail.current!;
    let frame = 0;
    const look = () => {
      frame = 0;
      const centre = el.scrollLeft + el.clientWidth / 2;
      const off = [...el.children].map(c => (c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth / 2 - centre), gaps = off.map(Math.abs);
      [...el.children].forEach((c, i) => (c as HTMLElement).style.setProperty('--far', String(Math.max(-1.6, Math.min(1.6, off[i] / (c as HTMLElement).offsetWidth)))));
      setMid(gaps.indexOf(Math.min(...gaps)));
    };
    const soon = () => { frame ||= requestAnimationFrame(look); };
    look(); el.addEventListener('scroll', soon, { passive: true });
    const size = new ResizeObserver(soon); size.observe(el);
    return () => { el.removeEventListener('scroll', soon); size.disconnect(); cancelAnimationFrame(frame); };
  }, [items.length]);
  const names = items.length ? items.map(p => p.title) : EMPTY;
  const slide = (to: number) => {
    const el = rail.current!, item = el.children[to] as HTMLElement | undefined;
    if (item) el.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - el.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  };
  return (
    <div className={`show ${names.length > 1 ? '' : 'one'}`}>
    <div className="wall" role="group" aria-label="Finished projects">
      <ul ref={rail} onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); slide(mid + d); } }}>
        {!items.length && EMPTY.map((name, i) => (
          <li key={name} className={i === mid ? 'mid' : ''}>
            <button type="button" onClick={() => (i === mid ? go('start') : slide(i))}>
              <span className="nail" /><span className="hung"><span className="pic blank">{i ? '' : 'Get an idea to start'}</span></span>
              <span className="plaque"><b>{name}</b></span>
            </button>
          </li>
        ))}
        {items.map((p, i) => (
          <li key={p.id} data-id={p.id} className={i === mid ? 'mid' : ''}>
            <button type="button" onClick={e => go('plan-' + p.id, e.currentTarget.querySelector<HTMLElement>('.pic'))}>
              <span className="nail" /><span className="hung"><Picture idea={p} /></span>
              <span className="plaque"><b>{p.title}</b><span>{p.made!.points} points, {niceDay(p.made!.on)}</span></span>
            </button>
          </li>
        ))}
      </ul>
      {names.length > 1 && (
        <div className="wall-nav">
          <button type="button" onClick={() => slide(mid - 1)} disabled={mid === 0} aria-label="Previous project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
          <span>{mid + 1} of {names.length}</span>
          <button type="button" onClick={() => slide(mid + 1)} disabled={mid === names.length - 1} aria-label="Next project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button>
        </div>
      )}
    </div>
    {names.length > 1 && <ol className="names">
      {names.map((name, i) => <li key={i}><button type="button" aria-current={i === mid} onPointerEnter={e => { if (e.pointerType === 'mouse') slide(i); }} onClick={() => slide(i)}>{name}</button></li>)}
    </ol>}
    </div>
  );
}
