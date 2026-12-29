import { useLayoutEffect, useMemo, useRef } from 'react';
import { calm } from '../lib/nav';
import { roomSvg } from '../lib/scene';
import { pictureUrl } from '../lib/art';
import { usePhotos } from '../lib/photos';
import { madeOf, shelf, totalOf } from '../lib/shelf';
import { rankOf } from '../lib/points';

/** The lodge. The fire and furniture grow with the points, and finished projects hang over the fireplace. */
export function Room({ box, className = '' }: { box: string; className?: string }) {
  const { items } = shelf.use(), made = madeOf(items).slice(0, 4), rank = rankOf(totalOf(items));
  const photos = usePhotos(made.map(p => p.made!.photo));
  const frames = made.map((p, i) => photos[i] || pictureUrl(p)).join('\n');
  const html = useMemo(() => ({ __html: roomSvg(rank, frames ? frames.split('\n') : [], '0 0 1200 700') }), [rank, frames]);
  const el = useRef<HTMLDivElement>(null), now = useRef(box.split(' ').map(Number));
  useLayoutEffect(() => { // glides to the part of the room that belongs to this page
    const svg = el.current!.querySelector('svg')!, from = [...now.current], to = box.split(' ').map(Number), start = performance.now(); let raf = 0;
    const step = () => { const k = calm.matches ? 1 : Math.min(1, (performance.now() - start) / 800), e = 1 - (1 - k) ** 3; now.current = from.map((v, i) => v + (to[i] - v) * e); svg.setAttribute('viewBox', now.current.join(' ')); if (k < 1) raf = requestAnimationFrame(step); };
    step(); return () => cancelAnimationFrame(raf);
  }, [html, box]);
  return <div ref={el} className={`room ${className}`} dangerouslySetInnerHTML={html} />;
}
