import { useEffect, useState } from 'react';
import { Flip } from '../components/Flip';
import { IdeaCard } from '../components/IdeaCard';
import { DiceIcon, IconButton } from '../components/icons';
import { Orb } from '../components/World';
import { go } from '../lib/nav';
import { find, retry, session, stop } from '../lib/session';
import { cardsIn, useSize, useTurn } from '../lib/size';
import { createStore } from '../lib/store';

/** Shows that time is passing, because Claude can think for a while before it writes anything. */
function Clock({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((now - since) / 1000)); return <span aria-hidden="true"> {s} s{s >= 90 ? '. Slower than usual, so you can stop and try again.' : ''}</span>;
}
/** The first idea on the screen, and the last search it turned to, so coming back from a plan shows the same idea. */
const shown = createStore({ at: 0, search: 0 });

export function Ideas() {
  const { answers, ideas, waiting, note, canRetry, since, from } = session.use(), { at, search } = shown.use(), per = cardsIn(useSize());
  const all = [...ideas, ...Array.from({ length: waiting }, (_, i) => i)], pages = Math.ceil(all.length / per), page = Math.max(0, Math.min(pages - 1, Math.floor(at / per)));
  const turn = (n: number) => { if (n >= 0 && n < pages) shown.patch({ at: n * per }); }, cards = useTurn<HTMLDivElement>(by => turn(page + by));
  useEffect(() => { if (since !== search && (ideas.length > from || waiting)) shown.set({ at: from, search: since }); }, [since, search, ideas.length, from, waiting]);
  return (
    <main className="page ideas">
      <div className="bar"><div><h1 tabIndex={-1}>{all.length ? 'Your ideas' : 'No ideas yet'}</h1><p role="status">{note || (all.length ? '' : 'Answer a few quick questions to get three.')}{waiting > 0 && <Clock since={since} />}</p></div><Flip page={page} pages={pages} onPage={turn} what="ideas" /></div>
      <div ref={cards} className="cards" style={{ '--per': per } as React.CSSProperties}>{all.slice(page * per, page * per + per).map(i => typeof i === 'number' ? <article key={'wait' + i} className="idea blank"><Orb id={`wait-${i}`} inside={{ thing: answers.want }} /><div className="card glass"><i /><i /><i /></div></article> : <IdeaCard key={i.id} idea={i} />)}</div>
      <div className="quick">
        {waiting > 0 ? <button type="button" className="pill glass" onClick={stop}>Stop</button> : <>
          {canRetry && <button type="button" className="main" onClick={() => void retry()}>Try again</button>}
          {ideas.length > 0 && <><IconButton icon={<DiceIcon />} className="pill glass" onClick={() => void find('')}>3 more</IconButton><button type="button" className="pill glass" onClick={() => void find('easier')}>Easier</button><button type="button" className="pill glass" onClick={() => void find('cheaper')}>Cheaper</button></>}
          <button type="button" className="pill glass" onClick={() => go('start')}>{ideas.length ? <><span className="long">Change answers</span><span className="brief">Answers</span></> : 'Answer the questions'}</button></>}
      </div>
    </main>
  );
}
