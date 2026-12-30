// The strip of small pictures under the museum room. It is in the same order as the walls, so it works as a map, as a list and with the keyboard.
import { useEffect, useRef } from 'react';
import { usePhotos } from '../lib/photos';
import { picture } from '../lib/pictures';
import type { Project } from '../lib/shelf';
import { calm } from '../lib/nav';
import { HammerIcon, HouseIcon } from './icons';

/** The picture from the wall, small. */
function Thumb({ item }: { item: Project }) {
  const el = useRef<HTMLCanvasElement>(null), id = item.made?.photo, [url] = usePhotos([id]);
  useEffect(() => {
    if (id && !url) return; let live = true;
    void picture(item, url).then(from => { if (!live || !from) return; const w = from.width || 400, h = from.height || 260, k = Math.max(156 / w, 100 / h); el.current!.getContext('2d')!.drawImage(from, (156 - w * k) / 2, (100 - h * k) / 2, w * k, h * k); });
    return () => { live = false; };
  }, [item.id, item.pic, id, url]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={el} width={156} height={100} aria-hidden="true" />;
}

export interface Stop { id: string; name: string; item?: Project }
export function Guide({ stops, at, over, onGo }: { stops: Stop[]; at: string; over: string; onGo(id: string): void }) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { // keeps the chosen one in view, without moving the page
    const el = list.current!, one = el.querySelector<HTMLElement>('[aria-current=true]')?.parentElement; if (one) el.scrollTo({ left: one.offsetLeft + one.offsetWidth / 2 - el.clientWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  }, [at]);
  return (
    <nav className="guide" aria-label="In this room">
      <ul ref={list}>
        <li><button type="button" aria-current={!at} onClick={() => onGo('')}><span className="mini"><HouseIcon /></span><span className="cap">Whole room</span></button></li>
        {stops.map(s => <li key={s.id} data-id={s.id}><button type="button" aria-current={s.id === at} className={s.id === over ? 'over' : ''} onClick={() => onGo(s.id)}><span className="mini">{s.item ? <Thumb item={s.item} /> : <HammerIcon />}</span><span className="cap">{s.name}</span></button></li>)}
      </ul>
    </nav>
  );
}
