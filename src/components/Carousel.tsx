// The museum's carousel. You stand inside a ring of frames, so the ones at the sides come towards you and turn to face you.
// Our own version of an idea from Skiper UI, skiper49 "Inverted perspective carousel" (https://skiper-ui.com). No code of theirs is used.
import { useEffect, useRef, useState } from 'react';
import { niceDay } from '../lib/days';
import { go } from '../lib/nav';
import { asking } from '../lib/places';
import type { Project } from '../lib/shelf';
import { EMPTY } from './Frames';
import { NextIcon, PrevIcon } from './icons';
import { Picture } from './Picture';

export function Carousel({ items }: { items: Project[] }) {
  const rail = useRef<HTMLUListElement>(null), [mid, setMid] = useState(0), many = items.length || EMPTY.length;
  useEffect(() => {
    const el = rail.current!;
    let frame = 0;
    const look = () => {
      frame = 0;
      const all = [...el.children] as HTMLElement[], centre = el.scrollLeft + el.clientWidth / 2, off = all.map(c => c.offsetLeft + c.offsetWidth / 2 - centre), gaps = off.map(Math.abs);
      all.forEach((c, i) => c.style.setProperty('--far', String(Math.max(-1.7, Math.min(1.7, off[i] / c.offsetWidth)))));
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
    <div className="ring" role="group" aria-label="Finished projects in a carousel">
      <ul ref={rail} onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); slide(mid + d); } }}>
        {items.length ? items.map((p, i) => (
          <li key={p.id} data-id={p.id} className={i === mid ? 'mid' : ''}>
            <button type="button" onClick={e => (i === mid ? go('plan-' + p.id, e.currentTarget.querySelector<HTMLElement>('.pic')) : slide(i))}>
              <span className="hung"><Picture idea={p} /></span>
              <span className="plaque"><b>{p.title}</b><span>{niceDay(p.made!.on)}</span></span>
            </button>
          </li>
        )) : EMPTY.map((name, i) => (
          <li key={name} className={i === mid ? 'mid' : ''}>
            <button type="button" onClick={() => (i === mid ? asking.set('new') : slide(i))}>
              <span className="hung"><span className="pic blank">{i ? '' : 'Get an idea to start'}</span></span>
              <span className="plaque"><b>{name}</b><span>goes here</span></span>
            </button>
          </li>
        ))}
      </ul>
      {many > 1 && (
        <div className="turns">
          <button type="button" className="round" onClick={() => slide(mid - 1)} disabled={mid === 0} aria-label="Previous project"><PrevIcon /></button>
          <span>{mid + 1} of {many}</span>
          <button type="button" className="round" onClick={() => slide(mid + 1)} disabled={mid === many - 1} aria-label="Next project"><NextIcon /></button>
        </div>
      )}
    </div>
  );
}
