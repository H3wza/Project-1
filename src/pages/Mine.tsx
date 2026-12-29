import { animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { IdeaCard } from '../components/IdeaCard';
import { PageFade } from '../components/PageFade';
import { RollTitle } from '../components/RollingText';
import { Room } from '../components/Room';
import { Showcase } from '../components/Showcase';
import { go } from '../lib/nav';
import { party } from '../lib/party';
import { RANKS, rankOf } from '../lib/points';
import { madeOf, shelf, totalOf, waitingOf } from '../lib/shelf';

function Count({ from, to }: { from: number; to: number }) {
  const el = useRef<HTMLSpanElement>(null), calm = useReducedMotion();
  useEffect(() => {
    if (calm || from === to) { el.current!.textContent = String(to); return; }
    const a = animate(from, to, { duration: 1.3, ease: 'easeOut', onUpdate: v => { if (el.current) el.current.textContent = String(Math.round(v)); } });
    return () => a.stop();
  }, [from, to, calm]);
  return <span ref={el}>{to}</span>;
}

export function Mine() {
  const { items, kept } = shelf.use(), made = madeOf(items), todo = waitingOf(items), points = totalOf(items);
  const [fresh] = useState(() => made.find(p => p.id === party.get()));
  useEffect(() => { party.set(''); }, []);
  const rank = rankOf(points), next = RANKS[rank + 1], before = points - (fresh?.made?.points ?? 0), won = fresh && rankOf(before) < rank;
  const share = next ? (points - RANKS[rank].at) / (next.at - RANKS[rank].at) : 1;
  return (
    <main className="page mine">
      <PageFade />
      <RollTitle>My projects</RollTitle>
      <section className="hearth">
        <Room box="500 0 700 700" className={fresh ? 'flare' : ''} />
        <div className="rank">
          {fresh?.made && <motion.p className="cheer" role="status" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.5 }}>
            <b>You earned {fresh.made.points} points for “{fresh.title}”.</b> {won ? `Your fire got bigger and you unlocked ${RANKS[rank].gift}.` : 'You can see it below.'}</motion.p>}
          <p className="big">Level {rank + 1}: {RANKS[rank].name}</p>
          <p><b className="num"><Count from={before} to={points} /></b> point{points === 1 ? '' : 's'} from {made.length} finished project{made.length === 1 ? '' : 's'}</p>
          <div className="meter"><motion.b initial={{ width: 0 }} animate={{ width: `${Math.round(share * 100)}%` }} transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }} /></div>
          <p className="fine">{next ? `Earn ${next.at - points} more points to unlock ${next.gift} for this room. You get points for each project you finish, and more if it was long or hard.` : 'You have unlocked everything for this room.'}</p>
        </div>
      </section>
      <section>
        <h2>Finished</h2>
        {!made.length && <p className="hint">These frames are waiting for you. Finish a project and its picture goes in the first one.</p>}
        <Showcase items={made} />
      </section>
      <section>
        <h2>Saved for later</h2>
        {todo.length ? <div className="cards">{todo.map((p, n) => <IdeaCard key={p.id} idea={p} place={n} />)}</div>
          : <p className="empty">Press Save on any idea to keep it here. <button type="button" className="link" onClick={() => go('start')}>Get ideas</button></p>}
      </section>
      <p className="fine">{kept ? 'Your projects are saved in this browser, on this device only.' : 'This browser is blocking storage, so your projects will be lost when you close the page.'}</p>
    </main>
  );
}
