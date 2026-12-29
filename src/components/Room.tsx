import { memo, useMemo } from 'react';
import { fireSvg, roomSvg } from '../lib/scene';
import { pictureUrl } from '../lib/art';
import { usePhotos } from '../lib/photos';
import { madeOf, shelf, totalOf } from '../lib/shelf';
import { rankOf } from '../lib/points';

/** The lodge. The fire and furniture grow with the points, and finished projects hang over the fireplace. */
export function Room({ box, className = '' }: { box: string; className?: string }) {
  const { items } = shelf.use(), made = madeOf(items).slice(0, 4), rank = rankOf(totalOf(items));
  const photos = usePhotos(made.map(p => p.made!.photo));
  const frames = made.map((p, i) => photos[i] || pictureUrl(p)).join('\n');
  const html = useMemo(() => ({ __html: roomSvg(rank, frames ? frames.split('\n') : [], box) }), [rank, frames, box]);
  return <div className={`room ${className}`} dangerouslySetInnerHTML={html} />;
}

/** A small fire that grows as ideas arrive. */
export const Fire = memo(({ size }: { size: number }) => {
  const html = useMemo(() => ({ __html: fireSvg() }), []);
  return <div className="loader-fire" style={{ '--size': size } as React.CSSProperties} dangerouslySetInnerHTML={html} />;
});
