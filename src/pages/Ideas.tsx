import { useEffect, useState } from 'react';
import { IdeaCard } from '../components/IdeaCard';
import { DiceIcon, IconButton } from '../components/icons';
import { DepthTitle } from '../components/DepthTitle';
import { Fire } from '../components/Room';
import { go } from '../lib/nav';
import { stage } from '../lib/stage';
import { find, retry, session, stop } from '../lib/session';

/** Shows that time is passing, because Claude can think for a while before it writes anything. */
function Clock({ since, writing }: { since: number; writing: boolean }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((now - since) / 1000));
  return <p className="fine" aria-hidden="true">{s} second{s === 1 ? '' : 's'}{writing ? '' : s >= 90 ? '. This is slower than usual. You can stop and try again.' : '. The first idea usually takes under a minute.'}</p>;
}

export function Ideas() {
  const { ideas, waiting, note, canRetry, since, writing } = session.use();
  const flat = stage.use() === 'flat', empty = !ideas.length && !waiting;
  return (
    <main className={`page ideas ${ideas.length ? '' : 'blank'} ${waiting ? 'busy' : ''}`}>
      <div className="bar"><DepthTitle>{empty ? 'No ideas yet' : 'Your ideas'}</DepthTitle><button type="button" className="second" onClick={() => go('start')}>{empty ? 'Answer the questions' : 'Change my answers'}</button></div>
      {ideas.length > 0 && <div className="cards">{ideas.map((i, n) => <IdeaCard key={i.id} idea={i} place={n} />)}</div>}
      <div className="status">
        {waiting > 0 && (flat || ideas.length > 0) && <Fire size={0.6 + 0.2 * (3 - waiting)} />}
        <div><p role="status">{note || (empty ? 'Answer 4 quick questions to get your first 3 ideas.' : '')}</p>{waiting > 0 && <Clock since={since} writing={writing} />}</div>
        {waiting > 0 && <button type="button" className="second" onClick={stop}>Stop</button>}
        {canRetry && <button type="button" className="main" onClick={() => void retry()}>Try again</button>}
      </div>
      {!waiting && ideas.length > 0 && (
        <div className="more float">
          <IconButton icon={<DiceIcon />} className="second" onClick={() => void find('')}>3 more ideas</IconButton>
          <button type="button" className="second" onClick={() => void find('easier')}>3 easier ideas</button>
          <button type="button" className="second" onClick={() => void find('cheaper')}>3 cheaper ideas</button>
        </div>
      )}
    </main>
  );
}
