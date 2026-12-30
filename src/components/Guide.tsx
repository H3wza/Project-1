// The strip of small pictures under the museum room. It is in the same order as the walls, so it works as a map, as a list and with the keyboard.
import { useEffect, useRef, useState } from 'react';
import { usePhotos } from '../lib/photos';
import { picture } from '../lib/pictures';
import type { Project } from '../lib/shelf';
import { useSize, useTurn } from '../lib/size';
import { HammerIcon, HouseIcon, NextIcon, PrevIcon } from './icons';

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
  const { w } = useSize(), each = w > 760 ? 94 : 80, space = Math.min(1160, w - 32) - 12, whole = stops.length + 1, fits = Math.floor(space / each), per = fits >= whole ? whole : Math.max(2, Math.floor((space - 88) / each));
  const all = [null, ...stops], pages = Math.ceil(whole / per), [turned, setPage] = useState(0), page = Math.min(turned, pages - 1), now = Math.max(0, all.findIndex(s => s?.id === at));
  useEffect(() => setPage(Math.floor(now / per)), [now, per]); // keeps the chosen one in view
  const strip = useTurn<HTMLUListElement>(by => setPage(Math.max(0, Math.min(pages - 1, page + by))));
  const arrow = (by: 1 | -1) => pages > 1 && <button type="button" className="along" aria-label={by < 0 ? 'Earlier in this room' : 'Further in this room'} disabled={by < 0 ? page === 0 : page === pages - 1} onClick={() => setPage(page + by)}>{by < 0 ? <PrevIcon /> : <NextIcon />}</button>;
  return (
    <nav className="guide" aria-label="In this room">
      {arrow(-1)}
      <ul ref={strip}>
        {all.slice(page * per, page * per + per).map(s => s ? <li key={s.id} data-id={s.id}><button type="button" aria-current={s.id === at} className={s.id === over ? 'over' : ''} onClick={() => onGo(s.id)}><span className="mini">{s.item ? <Thumb item={s.item} /> : <HammerIcon />}</span><span className="cap">{s.name}</span></button></li>
          : <li key="all"><button type="button" aria-current={!at} onClick={() => onGo('')}><span className="mini"><HouseIcon /></span><span className="cap">Whole room</span></button></li>)}
      </ul>
      {arrow(1)}
    </nav>
  );
}
