import { useEffect, useState } from 'react';
import { AskYourself } from '../components/AskYourself';
import { DepthTitle } from '../components/DepthTitle';
import { Flip } from '../components/Flip';
import { IdeaCard } from '../components/IdeaCard';
import { DiceIcon, IconButton } from '../components/icons';
import { go } from '../lib/nav';
import { SignIn, TestLine, useSignIn } from '../components/SignIn';
import { drawShown, find, READY, readyMade, retry, session, stop } from '../lib/session';
import { cardsIn, useSize, useTurn } from '../lib/size';
import { createStore } from '../lib/store';

/** Shows that time is passing, because Claude can think for a while before it writes anything. */
function Clock({ since, writing }: { since: number; writing: boolean }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((now - since) / 1000));
  return <p className="fine" aria-hidden="true">{s} second{s === 1 ? '' : 's'}{writing ? '' : s >= 90 ? '. This is slower than usual. You can stop and try again.' : '. Usually under a minute.'}</p>;
}

/** The first idea on the screen, and the last search it turned to. Kept here, so coming back from a plan shows the same idea. */
const shown = createStore({ at: 0, search: 0 });

export function Ideas() {
  const { ideas, waiting, note, canRetry, offer, live, since, writing, from } = session.use(), [byHand, setByHand] = useState(false), canSign = useSignIn(), { at, search } = shown.use(), per = cardsIn(useSize());
  const empty = !ideas.length && !waiting, pages = Math.ceil(ideas.length / per), page = Math.max(0, Math.min(pages - 1, Math.floor(at / per)));
  const turn = (n: number) => { if (n >= 0 && n < pages) shown.patch({ at: n * per }); }, cards = useTurn<HTMLDivElement>(by => turn(page + by));
  useEffect(() => { if (since !== search && ideas.length > from) shown.set({ at: from, search: since }); }, [since, search, ideas.length, from]); // turns to the new ideas once, when the first one is there
  // A picture is drawn only for a card that you can see, and not while you are quickly turning past it.
  const here = ideas.slice(page * per, page * per + per), bare = here.filter(i => i.ai && !i.pic).map(i => i.id).join();
  useEffect(() => { if (!live || !bare) return; const t = setTimeout(() => here.forEach(drawShown), 700); return () => clearTimeout(t); }, [live, bare]); // eslint-disable-line react-hooks/exhaustive-deps -- `bare` says which cards these are
  return (
    <main className={`page ideas ${ideas.length ? '' : 'blank'} ${waiting ? 'busy' : ''}`}>
      <div className="bar"><DepthTitle>{empty ? 'No ideas yet' : 'Your ideas'}</DepthTitle><Flip page={page} pages={pages} onPage={turn} what="ideas" /></div>
      <div ref={cards} className="cards" style={{ '--per': per } as React.CSSProperties}>{here.map((i, n) => <IdeaCard key={i.id} idea={i} place={n} />)}</div>
      <div className="under">
        <div className="more float">
          {!waiting && ideas.length > 0 && <>
            <IconButton icon={<DiceIcon />} className="second" aria-label="3 more ideas" onClick={() => void find('')}>3 more<span className="long"> ideas</span></IconButton>
            <button type="button" className="second" aria-label="3 easier ideas" onClick={() => void find('easier')}><span className="long">3 </span>easier<span className="long"> ideas</span></button>
            <button type="button" className="second" aria-label="3 cheaper ideas" onClick={() => void find('cheaper')}><span className="long">3 </span>cheaper<span className="long"> ideas</span></button>
          </>}
          <button type="button" className="second" onClick={() => go('start')}>{empty ? 'Answer the questions' : <><span className="long">Change my answers</span><span className="brief">Change answers</span></>}</button>
        </div>
        <div className="status">
          <div><p role="status">{note === READY ? <><span className="long">{canSign ? 'These are ready-made ideas. Sign in for free with Puter to get ones made for you.' : READY}</span><span className="brief">These are ready-made ideas.</span></> : note || (empty ? 'Answer a few quick questions to get your first 3 ideas.' : live === false ? <><span className="long">Want ideas made for you?</span><span className="brief">Want your own ideas?</span></> : '')}</p>{waiting > 0 && <Clock since={since} writing={writing} />}</div>
          {waiting > 0 && <button type="button" className="second" onClick={stop}>Stop</button>}
          {waiting > 0 && <i className="loading" aria-hidden="true" />}
          {canRetry && <button type="button" className="main" onClick={() => void retry()}>Try again</button>}
          {offer && !waiting && <button type="button" className={canRetry ? 'second' : 'main'} onClick={() => void readyMade()}>Show ready-made ideas</button>}
          {!waiting && canSign && <SignIn onDone={() => void find('')} />}
          {!waiting && !canSign && (canRetry || offer || (live === false && !empty)) && <button type="button" className="second" onClick={() => setByHand(true)}>Ask Claude yourself</button>}
        </div>
      </div>
      <TestLine />
      {byHand && <AskYourself onClose={() => setByHand(false)} />}
    </main>
  );
}
