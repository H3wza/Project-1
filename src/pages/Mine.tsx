import { animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Backup } from '../components/Backup';
import { IdeaCard } from '../components/IdeaCard';
import { DepthTitle } from '../components/DepthTitle';
import { Showcase } from '../components/Showcase';
import { go } from '../lib/nav';
import { party } from '../lib/party';
import { giftsBetween, RANKS, rankOf } from '../lib/points';
import { madeOf, shelf, totalOf, waitingOf } from '../lib/shelf';
import { play } from '../lib/sound';
import { tell } from '../lib/stage';

function Count({ from, to }: { from: number; to: number }) {
  const el = useRef<HTMLSpanElement>(null), calm = useReducedMotion();
  useEffect(() => {
    if (calm || from === to) { el.current!.textContent = String(to); return; }
    let shown = from, last = 0; el.current!.textContent = String(from);
    const a = animate(from, to, { delay: 0.5, duration: 1.5, ease: 'easeOut', onUpdate: v => { const n = Math.round(v); if (!el.current || n === shown) return; shown = n; el.current.textContent = String(n); if (performance.now() - last > 70) { last = performance.now(); play('count'); } } });
    return () => a.stop();
  }, [from, to, calm]);
  return <span ref={el}>{to}</span>;
}

export function Mine() {
  const { items } = shelf.use(), made = madeOf(items), todo = waitingOf(items), going = todo.find(p => p.ticks.length), points = totalOf(items), calm = useReducedMotion();
  const [fresh] = useState(() => made.find(p => p.id === party.get()));
  const now = rankOf(points), before = points - (fresh?.made?.points ?? 0), was = rankOf(before), won = !!fresh && was < now;
  // A finished project plays out in order: the fire flares, the points count up, then the new things come down into the room.
  const [arrived, setArrived] = useState(!won || !!calm), rank = arrived ? now : was, next = RANKS[rank + 1];
  const share = !arrived ? 1 : next ? (points - RANKS[rank].at) / (next.at - RANKS[rank].at) : 1;
  const first = RANKS[was + 1] ? (before - RANKS[was].at) / (RANKS[was + 1].at - RANKS[was].at) : 1;
  useEffect(() => {
    party.set('');
    if (!fresh) return;
    tell(r => r.cheer()); play('roar');
    if (!won || calm) { tell(r => r.rank(now)); return; }
    let live = true, landed = false;
    const land = () => { if (live && !landed) { landed = true; play('land'); setArrived(true); } };
    const start = setTimeout(() => tell(r => r.unlock(was, now, land)), 2100), late = setTimeout(land, 6500); // in case there is no 3D room to answer
    return () => { live = false; clearTimeout(start); clearTimeout(late); tell(r => r.rank(now)); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <main className="page mine">
      <DepthTitle>My projects</DepthTitle>
      {going && !fresh && <section className="sheet going"><div><h2>{going.title}</h2><p className="facts">{going.ticks.length} of {going.steps.length} steps done</p></div><button type="button" className="main" onClick={() => go('plan-' + going.id)}>Continue</button></section>}
      <section className="hearth">
        <div className="rank">
          {fresh?.made && <motion.div className="cheer" role="status" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}>
            <b>You earned {fresh.made.points} points for “{fresh.title}”.</b>
            {arrived && <motion.p initial={won ? { opacity: 0, height: 0 } : false} animate={{ opacity: 1, height: 'auto' }} transition={{ duration: 0.4 }}>{won ? `Your fire got bigger and you unlocked ${giftsBetween(was, now)}.` : 'You can see it below.'}</motion.p>}</motion.div>}
          <motion.p key={rank} className="big" initial={won && arrived ? { opacity: 0, y: 12 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>Level {rank + 1}: {RANKS[rank].name}</motion.p>
          <p><b className="num"><Count from={before} to={points} /></b> point{points === 1 ? '' : 's'} from {made.length} finished project{made.length === 1 ? '' : 's'}</p>
          <div className="meter"><motion.b key={String(arrived)} initial={{ width: !fresh || (won && arrived) ? 0 : `${first * 100}%` }} animate={{ width: `${Math.round(share * 100)}%` }} transition={{ delay: arrived && won ? 0 : 0.5, duration: 1.4, ease: [0.2, 0.8, 0.2, 1] }} /></div>
          <p className="fine">{!arrived ? 'Something new is on its way.' : next ? `Earn ${next.at - points} more points to unlock ${next.gift} for this room. You get points for each project you finish, and more if it was long or hard.` : 'You have unlocked everything for this room.'}</p>
        </div>
      </section>
      <section className="sheet">
        <h2>Finished</h2>
        {!made.length && <p className="hint">These frames are waiting for you. Finish a project and its picture goes in the first one.</p>}
        <Showcase items={made} />
      </section>
      <section className="sheet">
        <h2>Saved for later</h2>
        {todo.length ? <div className="cards">{todo.map((p, n) => <IdeaCard key={p.id} idea={p} place={n} />)}</div>
          : <p className="empty">Press Save on any idea to keep it here. <button type="button" className="link" onClick={() => go('start')}>Get ideas</button></p>}
      </section>
      <Backup />
    </main>
  );
}
