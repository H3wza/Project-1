// The museum's wall of frames. The one you point at opens wide. By touch, the first press opens a frame and the second goes to the project.
// Our own version of an idea from Skiper UI, skiper52 "Expand on hover" (https://skiper-ui.com). No code of theirs is used.
import { useState } from 'react';
import { niceDay } from '../lib/days';
import { go } from '../lib/nav';
import type { Project } from '../lib/shelf';
import { Picture } from './Picture';

export const EMPTY = ['Your first project', 'Your second project', 'Your third project'];

export function Frames({ items }: { items: Project[] }) {
  const [on, setOn] = useState(0), open = Math.min(on, (items.length || EMPTY.length) - 1);
  const point = (i: number) => ({ onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') setOn(i); }, onFocus: (e: React.FocusEvent) => { if (e.target.matches(':focus-visible')) setOn(i); } });
  return (
    <ul className="frames" aria-label="Finished projects as frames">
      {items.length ? items.map((p, i) => (
        <li key={p.id} data-id={p.id} className={i === open ? 'on' : ''}>
          <button type="button" aria-label={`${p.title}, ${niceDay(p.made!.on)}`} {...point(i)} onClick={e => (i === open ? go('plan-' + p.id, e.currentTarget.querySelector<HTMLElement>('.pic')) : setOn(i))}>
            <Picture idea={p} />
            <span className="what"><b>{p.title}</b><span>{niceDay(p.made!.on)}</span></span>
          </button>
        </li>
      )) : EMPTY.map((name, i) => (
        <li key={name} className={i === open ? 'on' : ''}>
          <button type="button" aria-label={i ? `${name} goes here` : `${name} goes here. Get an idea to start`} {...point(i)} onClick={() => (i === open ? go('start') : setOn(i))}>
            <span className="pic blank" /><span className="what"><b>{name} goes here</b><span>Press to get an idea</span></span>
          </button>
        </li>
      ))}
    </ul>
  );
}
