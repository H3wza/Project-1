import { useState } from 'react';
import { AREAS, wantOf } from '../areas';
import type { Want } from '../../shared/types';
import { Flip } from '../components/Flip';
import { IdeaCard } from '../components/IdeaCard';
import { Orb } from '../components/World';
import { go } from '../lib/nav';
import { shelf, waitingOf } from '../lib/shelf';
import { cardsIn, useSize, useTurn } from '../lib/size';

/** Kept while the app is open, so that coming back from a plan shows the same ideas. */
const last: { kind: Want | ''; at: number } = { kind: '', at: 0 };
export function Saved() {
  const items = waitingOf(shelf.use().items), kinds = AREAS.filter(a => items.some(i => wantOf(i) === a.want)), [kind, setKind] = useState(last.kind), [at, setAt] = useState(last.at), only = kinds.some(k => k.want === kind) ? kind : '';
  const list = only ? items.filter(i => wantOf(i) === only) : items, per = cardsIn(useSize()), pages = Math.max(1, Math.ceil(list.length / per)), page = Math.min(pages - 1, Math.floor(at / per));
  const turn = (n: number) => { if (n >= 0 && n < pages) setAt(last.at = n * per); }, cards = useTurn<HTMLDivElement>(by => turn(page + by)), pick = (k: Want | '') => { setKind(last.kind = k); setAt(last.at = 0); };
  if (!items.length) return <main className="page split empty"><Orb id="area-any" className="hero" inside={{ thing: 'any' }} /><section className="glass sheet"><h1 tabIndex={-1}>Nothing saved yet</h1><p className="lead">Press the bookmark on any idea to keep it here.</p><div className="acts"><button type="button" className="main" onClick={() => go('home')}>Find an idea</button></div></section></main>;
  return (
    <main className="page ideas saved">
      <div className="bar"><div><h1 tabIndex={-1}>Saved ideas</h1><p>{items.length} to choose from</p></div><Flip page={page} pages={pages} onPage={turn} what="ideas" /></div>
      <div ref={cards} className="cards" style={{ '--per': per } as React.CSSProperties}>{list.slice(page * per, page * per + per).map(p => <IdeaCard key={p.id} idea={p} kept />)}</div>
      <div className="quick">{kinds.length > 1 && <div className="switch glass" role="group" aria-label="Show">{[{ want: '' as const, name: 'All' }, ...kinds].map(k => <button key={k.want} type="button" aria-pressed={k.want === only} onClick={() => pick(k.want)}>{k.name.replace(' things', '')}</button>)}</div>}</div>
    </main>
  );
}
