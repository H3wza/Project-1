// The ideas you have saved from one room, shown in that room. The Saved ideas button leads here.
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import type { Want } from '../../shared/types';
import { DepthTitle } from '../components/DepthTitle';
import { Flip } from '../components/Flip';
import { IdeaCard } from '../components/IdeaCard';
import { go, route } from '../lib/nav';
import { asking, BUILDINGS } from '../lib/places';
import { session, setAnswers } from '../lib/session';
import { shelf, waitingOf } from '../lib/shelf';
import { cardsIn, useSize, useTurn } from '../lib/size';
import { denOf, roomOf } from '../rooms';

/** The first idea on the screen, for each room, so that coming back from a plan shows the same one. */
const kept: Partial<Record<Want, number>> = {};

export function Saved() {
  const [want] = useState(() => route.get().id as Want), here = denOf(want), items = waitingOf(shelf.use().items).filter(p => roomOf(p) === here), { ideas, waiting } = session.use();
  const per = cardsIn(useSize()), [at, setAt] = useState(kept[want] ?? 0), pages = Math.max(1, Math.ceil(items.length / per)), page = Math.min(pages - 1, Math.floor(at / per));
  const turn = (n: number) => { if (n >= 0 && n < pages) setAt(kept[want] = n * per); }, cards = useTurn<HTMLDivElement>(by => turn(page + by));
  return (
    <main className={`page ideas ${items.length ? '' : 'none'}`}>
      <div className="bar"><DepthTitle>Saved ideas</DepthTitle><Flip page={page} pages={pages} onPage={turn} what="ideas" /></div>
      <div ref={cards} className="cards" style={{ '--per': per } as React.CSSProperties}><AnimatePresence mode="popLayout">{items.slice(page * per, page * per + per).map((p, i) => <IdeaCard key={p.id} idea={p} place={i} slides />)}</AnimatePresence></div>
      <div className="under">
        {!items.length && <div className="status"><p role="status">Nothing saved from {here === 'lodge' ? 'the Lodge' : BUILDINGS.find(b => b.want === want)?.name} yet. Press Save on any idea you get here to keep it.</p></div>}
        <div className="more float">
          <button type="button" className="second" onClick={() => asking.set('saved')}>Other rooms</button>
          {(waiting > 0 || ideas.some(i => roomOf(i) === here)) && <button type="button" className="second" onClick={() => go('ideas')}>Last ideas</button>}
          <button type="button" className="second" aria-label="Get new ideas" onClick={() => { setAnswers({ want }); go('start'); }}><span className="long">Get new ideas</span><span className="brief">Get new</span></button>
        </div>
      </div>
    </main>
  );
}
