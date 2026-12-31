// My projects: everything you have finished turns past in bubbles. What you are working on, your level and the backup are next to it.
import { animate } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { TIMES } from '../../shared/words';
import { Backup } from '../components/Backup';
import { Credits } from '../components/Credits';
import { Flip } from '../components/Flip';
import { IdeaCard } from '../components/IdeaCard';
import { NextIcon, PrevIcon } from '../components/icons';
import { Leaves } from '../components/Leaves';
import { Orb } from '../components/World';
import { niceDay } from '../lib/days';
import { calm, go } from '../lib/nav';
import { party } from '../lib/party';
import { usePhotos } from '../lib/photos';
import { HARD, RANKS, rankOf } from '../lib/points';
import { madeOf, shelf, totalOf, waitingOf } from '../lib/shelf';
import { cardsIn, useSize, useTurn } from '../lib/size';
import { play } from '../lib/sound';

type Part = 'done' | 'going' | 'level';
const last: { part: Part; at: number } = { part: 'done', at: 0 };

function Count({ from, to }: { from: number; to: number }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (calm.matches || from === to) { el.current!.textContent = String(to); return; } let seen = from; const a = animate(from, to, { duration: 1.4, ease: 'easeOut', onUpdate: v => { const n = Math.round(v); if (n === seen || !el.current) return; seen = n; el.current.textContent = String(n); if (n % 3 === 0) play('count'); } }); return () => a.stop(); }, [from, to]);
  return <span ref={el}>{from}</span>;
}

export function Mine() {
  const { items } = shelf.use(), made = madeOf(items), going = waitingOf(items).filter(p => p.ticks.length), points = totalOf(items), rank = rankOf(points), next = RANKS[rank + 1], { w, h } = useSize(), roomy = w >= 900 && h >= 560, per = cardsIn({ w, h });
  const [fresh] = useState(() => made.find(p => p.id === party.get())), [part, setPart] = useState<Part>(fresh ? 'done' : last.part), [at, setAt] = useState(fresh ? made.indexOf(fresh) : last.at), [cheer, setCheer] = useState(0), [page, setPage] = useState(0), now = Math.max(0, Math.min(at, made.length - 1)), one = made[now];
  const near = [-2, -1, 0, 1, 2].map(d => ({ d, p: made[now + d] })).filter(x => x.p), urls = usePhotos(near.map(x => x.p.made!.photo));
  const step = (by: number) => { const n = now + by; if (n >= 0 && n < made.length) setAt(last.at = n); }, turn = useTurn<HTMLDivElement>(step), choose = (p: Part) => { setPart(last.part = p); }, pages = Math.ceil(going.length / per);
  useEffect(() => { if (!fresh) return; party.set(''); const t = setTimeout(() => { setCheer(1); play('ready'); }, 900); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const walk = useRef(step); walk.current = step; useEffect(() => { const f = (e: KeyboardEvent) => { if (part !== 'done' || e.defaultPrevented || (e.target as Element).matches?.('input')) return; if (e.key === 'ArrowRight') walk.current(1); if (e.key === 'ArrowLeft') walk.current(-1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [part]);
  const level = <section className="rank"><h2>Level {rank + 1}: {RANKS[rank].name}</h2><p><b className="num">{points}</b> point{points === 1 ? '' : 's'}</p><div className="progress"><i style={{ width: `${next ? ((points - RANKS[rank].at) / (next.at - RANKS[rank].at)) * 100 : 100}%` }} /></div><p className="fine">{next ? `${next.at - points} more to become ${/^[AE]/.test(next.name) ? 'an' : 'a'} ${next.name.toLowerCase()}.` : 'You have reached the highest level.'}</p></section>;
  const empty = (title: string, text: string) => <div className="nothing"><Orb id="area-any" inside={{ thing: 'any' }} /><h2>{title}</h2><p>{text}</p><button type="button" className="main" onClick={() => go('home')}>Find an idea</button></div>;
  return (
    <main className="page mine">
      <div className="bar"><div><h1 tabIndex={-1}>My projects</h1><p>Level {rank + 1}, {fresh ? <Count from={points - fresh.made!.points} to={points} /> : points} points</p></div>
        <div className="switch glass" role="group" aria-label="Show">{([['done', 'Finished'], ['going', 'In progress'], ['level', w < 700 ? 'Level' : 'Level and backup']] as const).map(([p, name]) => <button key={p} type="button" aria-pressed={p === part} onClick={() => choose(p)}>{name}</button>)}</div></div>
      {part === 'done' && (one ? <div className="ring-room" ref={turn}>
        <div className="ring">{near.map(({ d, p }, i) => <button key={p.id} type="button" className={`bead d${Math.abs(d)}`} style={{ '--d': d } as React.CSSProperties} aria-label={d ? p.title : `Open ${p.title}`} onClick={() => (d ? step(d) : go('plan-' + p.id))}><Orb id={'idea-' + p.id} cheer={p === one && p.id === fresh?.id ? cheer : 0} inside={{ idea: p, photo: urls[i] || undefined }} /></button>)}</div>
        <div className="caption glass" role="status">
          <button type="button" className="round" aria-label="Previous project" disabled={!now} onClick={() => step(-1)}><PrevIcon /></button>
          <div key={one.id}><h2>{one.title}</h2><p>{one.id === fresh?.id ? <b>You earned {one.made!.points} points. </b> : null}{niceDay(one.made!.on)}<span className="long">, {TIMES[one.made!.time].toLowerCase()}, {HARD[one.made!.hard].toLowerCase()}{one.id === fresh?.id ? '' : `, ${one.made!.points} points`}</span></p></div>
          <button type="button" className="round" aria-label="Next project" disabled={now >= made.length - 1} onClick={() => step(1)}><NextIcon /></button>
        </div></div> : empty('Nothing finished yet', 'Finish a project and it floats here.'))}
      {part === 'going' && (going.length ? <><div className="cards" style={{ '--per': per } as React.CSSProperties}>{going.slice(Math.min(page, pages - 1) * per, Math.min(page, pages - 1) * per + per).map(p => <IdeaCard key={p.id} idea={p} kept />)}</div><div className="quick"><Flip page={Math.min(page, pages - 1)} pages={pages} onPage={setPage} what="projects" /></div></> : empty('Nothing in progress', 'Start a project and carry on with it here.'))}
      {part === 'level' && (roomy ? <div className="two"><div className="glass sheet">{level}</div><div className="glass sheet"><Backup /><div className="fine"><Credits /></div></div></div> : <div className="glass sheet"><Leaves>{level}<Backup /><div className="fine"><Credits /></div></Leaves></div>)}
    </main>
  );
}
