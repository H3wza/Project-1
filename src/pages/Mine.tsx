// My projects is the museum. You can walk around the 3D room, or look at a wall of frames. Saved ideas, and the level with the safe copy, open in its place, so the page never scrolls.
import { animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { TIMES } from '../../shared/words';
import { Backup } from '../components/Backup';
import { Credits } from '../components/Credits';
import { Flip } from '../components/Flip';
import { Frames } from '../components/Frames';
import { Guide, type Stop } from '../components/Guide';
import { IdeaCard } from '../components/IdeaCard';
import { NextIcon, PrevIcon } from '../components/icons';
import { Leaves } from '../components/Leaves';
import { LookHint } from '../components/LookHint';
import { Picture } from '../components/Picture';
import { niceDay } from '../lib/days';
import { aside, facing, hardest, onShow, started, WALK, way, type Way } from '../lib/museum';
import { nudge } from '../lib/eggs';
import { go, route } from '../lib/nav';
import { asking } from '../lib/places';
import { party } from '../lib/party';
import { OPEN, PARTS, partsIn, ROOMS } from '../rooms';
import { giftsBetween, HARD, RANKS, rankOf } from '../lib/points';
import { madeOf, shelf, totalOf, waitingOf, type Project } from '../lib/shelf';
import { cardsIn, useSize, useTurn } from '../lib/size';
import { play } from '../lib/sound';
import { centre, cleared, look, pick, place, release, stage, tell, tellMuseum, turn } from '../lib/stage';

const WAYS: [Way, string][] = [['room', 'Room'], ['frames', 'Frames']];
const quick = { duration: 0.3, ease: [0.2, 0.8, 0.2, 1] } as const;

function Count({ from, to }: { from: number; to: number }) {
  const el = useRef<HTMLSpanElement>(null), calm = useReducedMotion();
  useEffect(() => {
    if (calm || from === to) { el.current!.textContent = String(to); return; }
    let shown = from, last = 0; el.current!.textContent = String(from);
    const a = animate(from, to, { duration: 1.5, ease: 'easeOut', onUpdate: v => { const n = Math.round(v); if (!el.current || n === shown) return; shown = n; el.current.textContent = String(n); if (performance.now() - last > 70) { last = performance.now(); play('count'); } } });
    return () => a.stop();
  }, [from, to, calm]);
  return <span ref={el}>{to}</span>;
}

/** The level and the bar towards the next one. `from` is the total to count up from. */
function Level({ points, from = points, brief }: { points: number; from?: number; /** Only the level and its bar. */ brief?: boolean }) {
  const rank = rankOf(points), next = RANKS[rank + 1], part = (p: number) => (next ? Math.max(0, p - RANKS[rank].at) / (next.at - RANKS[rank].at) : 1);
  return (<>
    <p className="big">Level {rank + 1}: {RANKS[rank].name}</p>
    {!brief && <p><b className="num"><Count from={from} to={points} /></b> point{points === 1 ? '' : 's'}</p>}
    <div className="meter"><motion.b initial={{ width: `${part(from) * 100}%` }} animate={{ width: `${Math.round(part(points) * 100)}%` }} transition={{ duration: 1.4, ease: [0.2, 0.8, 0.2, 1] }} /></div>
    {!brief && <p className="fine">{next ? `${next.at - points} more to unlock ${next.gift} for the lodge.` : 'You have unlocked everything for the lodge.'}</p>}
  </>);
}

/** Everything that has been started, two at a time. */
function Bench({ items }: { items: Project[] }) {
  const per = useSize().h < 700 ? 1 : 2, [at, setAt] = useState(0), pages = Math.ceil(items.length / per), page = Math.min(at, pages - 1);
  return <div className="about"><p className="best">Currently in progress</p>{items.slice(page * per, page * per + per).map(p => <Going key={p.id} item={p} />)}<Flip page={page} pages={pages} onPage={setAt} what="projects" /></div>;
}

/** The first saved idea on the screen, kept so that coming back from a plan shows the same one. */
let kept = 0;
function Saved({ items }: { items: Project[] }) {
  const per = cardsIn(useSize()), [at, setAt] = useState(kept), pages = Math.max(1, Math.ceil(items.length / per)), page = Math.min(pages - 1, Math.floor(at / per));
  const turn = (n: number) => { if (n >= 0 && n < pages) setAt(kept = n * per); }, cards = useTurn<HTMLDivElement>(by => turn(page + by));
  if (!items.length) return <div className="about"><h2>Nothing saved yet</h2><p>Press Save on any idea to keep it here.</p><button type="button" className="main" onClick={() => asking.set('new')}>Get ideas</button></div>;
  return <><div className="bar"><h2>Saved ideas</h2><Flip page={page} pages={pages} onPage={turn} what="ideas" /></div><div ref={cards} className="cards" style={{ '--per': per } as React.CSSProperties}>{items.slice(page * per, page * per + per).map((p, i) => <IdeaCard key={p.id} idea={p} place={i} />)}</div></>;
}

const Going = ({ item }: { item: Project }) => (
  <div className="going"><div><h2>{item.title}</h2><p className="facts">{item.ticks.length} of {item.steps.length} steps done</p></div><button type="button" className="main" onClick={() => go('plan-' + item.id)}>Continue</button></div>
);

export function Mine() {
  const { items } = shelf.use(), made = madeOf(items), todo = waitingOf(items), going = started(todo), points = totalOf(items), best = hardest(made), calm = useReducedMotion();
  const mode = stage.use(), picked = way.use(), near = facing.use(), [over, setOver] = useState('');
  const [fresh] = useState(() => made.find(p => p.id === party.get())), [seen, setSeen] = useState(false), [first, setFirst] = useState(!!fresh); // a finished project is always shown in the room first
  const extra = aside.use(), { w, h } = useSize(), roomy = w >= 900 && h >= 640, narrow = w <= 640, view = first ? 'room' : extra || picked || (mode === 'flat' ? 'frames' : 'room');
  const shown = onShow(made), stops = WALK.flatMap((i): Stop[] => (i === 'work' ? (going.length ? [{ id: 'work', name: 'In progress' }] : []) : shown[i] ? [{ id: shown[i].id, name: shown[i].title, item: shown[i] }] : []));
  const n = stops.findIndex(s => s.id === near), at = n < 0 ? '' : near, one = stops[n]?.item, arriving = narrow && mode === 'on' && first && !!fresh && !seen /* on a phone you first see it arrive, with nothing in front */, step = (d: number) => { if (stops.length) facing.set(stops[n < 0 ? (d > 0 ? 0 : stops.length - 1) : (n + d + stops.length) % stops.length].id); };

  // A finished project: you come in, walk to its stand, it comes down onto it, and the points count up.
  useEffect(() => {
    if (!fresh) return;
    let live = true, off = () => {}, timers: number[] = []; const later = (f: () => void, ms: number) => timers.push(window.setTimeout(f, calm ? 0 : ms));
    const done = () => { party.set(''); tell(r => r.rank(rankOf(points))); };
    const begin = async () => {
      if (place.get() !== 'museum' && stage.get() !== 'wait') return; off(); await cleared(); if (!live) return;
      later(() => facing.set(fresh.id), 500); later(() => { tellMuseum(m => m.cheer(fresh.id)); done(); play('roar'); }, 1900); later(() => { play('land'); setSeen(true); }, 2700);
    };
    off = place.follow(() => void begin()); void begin();
    return () => { live = false; off(); timers.forEach(clearTimeout); if (party.get()) { done(); tellMuseum(m => m.cheer(fresh.id)); } };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { look(view === 'room' ? over || at : ''); }, [view, over, at]);
  useEffect(() => () => look(''), []);
  const walk = useRef(step); walk.current = step;
  useEffect(() => {
    if (view !== 'room') return;
    const f = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).matches?.('input,select,textarea')) return;
      if (e.key === 'Escape') { facing.set(''); centre(); } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); walk.current(e.key === 'ArrowRight' ? 1 : -1); }
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, [view]);

  // Dragging looks around, wherever you stand. Pressing a project walks to it.
  const hand = useRef({ id: -1, x: 0, y: 0, moved: false }), [held, setHeld] = useState(false), live = view === 'room' && mode === 'on';
  const bare = (e: React.SyntheticEvent) => view === 'room' && (e.target as Element).matches('.mine,.hall'), drop = () => { hand.current.id = -1; setHeld(false); release(); };
  const press = {
    onPointerDown(e: React.PointerEvent) { if (!e.isPrimary || !bare(e) || e.button) return; hand.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } },
    onPointerMove(e: React.PointerEvent) {
      const h = hand.current;
      if (h.id === e.pointerId) {
        const x = e.clientX - h.x, y = e.clientY - h.y; if (!h.moved && Math.hypot(x, y) < 7) return;
        if (h.moved) turn(x, y); else { h.moved = true; setHeld(true); setOver(''); } h.x = e.clientX; h.y = e.clientY; return;
      }
      if (e.pointerType === 'mouse') setOver(bare(e) ? pick(e.clientX, e.clientY) ?? '' : '');
    },
    onPointerUp(e: React.PointerEvent) { if (hand.current.id === e.pointerId) drop(); },
    onPointerCancel(e: React.PointerEvent) { if (hand.current.id === e.pointerId) drop(); },
    onPointerLeave() { setOver(''); },
    onClick(e: React.MouseEvent) {
      if (!bare(e) || hand.current.moved) return; if (mode === 'flat') nudge('museum', 5); const id = pick(e.clientX, e.clientY); if (!id) return;
      if (id === 'cat') { tellMuseum(m => m.pet()); play('purr'); nudge('museum', 5); } else if (id === at && one) go('plan-' + id); else if (stops.some(s => s.id === id)) facing.set(id);
    },
  };
  useEffect(() => { if (view !== 'room') { hand.current.id = -1; setHeld(false); centre(); } }, [view]);
  const show = (to: Way) => { setFirst(false); facing.set(''); setOver(''); aside.set(''); way.set(to); };
  const [half, setHalf] = useState<'level' | 'copy'>('level'); // where there is no room for both at once
  const open = (to: 'saved' | 'care') => { setFirst(false); facing.set(''); setOver(''); aside.set(extra === to ? '' : to); };
  useEffect(() => () => { if (route.get().view !== 'plan') aside.set(''); }, []);
  const now = rankOf(points), was = rankOf(points - (fresh?.made?.points ?? 0));

  const level = <section className="rank"><Level points={points} />{made.length > 1 && <dl className="records"><div><dt>Finished</dt><dd>{made.length} projects</dd></div><div><dt>Hardest</dt><dd>{made.find(p => p.id === best)!.title}</dd></div><div><dt>First one</dt><dd>{made.at(-1)!.title}</dd></div></dl>}</section>;
  const credits = <div className="fine credits"><Credits /></div>, halves = <div className="parts" role="group" aria-label="Level and backup">{([['level', 'Your level'], ['copy', 'Backup']] as const).map(([id, name]) => <button key={id} type="button" aria-pressed={half === id} onClick={() => setHalf(id)}>{name}</button>)}</div>;
  return (
    <main className="page mine" data-view={view} style={{ cursor: view !== 'room' ? undefined : held ? 'grabbing' : over ? 'pointer' : live ? 'grab' : 'default' }} {...press}>
      <section className={`hall by-${view} ${view === 'room' && at ? 'near' : ''} ${arriving ? 'arriving' : ''}`}>
        <div className="hall-top">
          <button type="button" className="back" onClick={() => (view === 'room' && at ? facing.set('') : !first && extra ? aside.set('') : go('street'))}><PrevIcon /><span>{view === 'room' && at ? 'Whole room' : !first && extra ? 'My museum' : 'Street'}</span></button>
          <div className="hall-name"><h1 tabIndex={-1}>My museum</h1><p>Level {now + 1}, {points} point{points === 1 ? '' : 's'}</p></div>
          <div className="ways" role="group" aria-label="Ways to look">{WAYS.map(([id, name]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => show(id)}>{view === id && <motion.span layoutId="way" className="ember" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}<span>{name}</span></button>)}</div>
        </div>
        {view === 'room' ? <>
          {live && <LookHint projects={stops.length > 0} />}
          <motion.div key={at || 'all'} className="card" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...quick, delay: at ? 0.35 : 0 }}>
            {arriving ? null : one ? <div className="about">
              {one.id === best && <p className="best">Your hardest project</p>}
              {mode === 'flat' && <Picture idea={one} />}
              <h2>{one.title}</h2>
              {fresh?.id === one.id && seen ? <div className="cheer"><p><b>You earned {fresh.made!.points} points.</b>{now > was ? ` You unlocked ${giftsBetween(was, now)} for the lodge.` : ''}{!narrow && OPEN.filter(id => ROOMS[id].counts(fresh) && partsIn(id, made.filter(p => p.id !== fresh.id)) < PARTS).slice(0, 2).map(id => ' ' + ROOMS[id].cheer(partsIn(id, made) === PARTS)).join('')}</p><Level points={points} from={points - fresh.made!.points} brief={narrow} />{made.length === 1 && <p className="keep">It is kept in this browser only. <button type="button" className="link" onClick={() => { setHalf('copy'); open('care'); }}>Keep a copy</button></p>}</div>
                : <p className="facts">{niceDay(one.made!.on)}<br />{TIMES[one.made!.time]}, {HARD[one.made!.hard].toLowerCase()}, {one.made!.points} points</p>}
              <div className="more"><button type="button" className="main" onClick={() => go('plan-' + one.id)}>Open project</button>{stops.length > 1 && <><button type="button" className="round" aria-label="Previous" onClick={() => step(-1)}><PrevIcon /></button><button type="button" className="round" aria-label="Next" onClick={() => step(1)}><NextIcon /></button></>}</div>
            </div> : at === 'work' ? <Bench items={going} />
              : going.length ? <button type="button" className="pill" onClick={() => go('plan-' + going[0].id)}><span><b>{going[0].title}</b><small>{going[0].ticks.length} of {going[0].steps.length} steps done</small></span><i>Continue</i></button>
              : made.length ? null
              : <div className="about small"><h2>Your museum is ready</h2><p>Finish a project and it goes on the first stand.</p><div className="more"><button type="button" className="main" onClick={() => asking.set('new')}>Get ideas</button></div></div>}
          </motion.div>
          {stops.length > 0 && <Guide stops={stops} at={at} over={over} onGo={id => { facing.set(id); centre(); }} />}
        </> : <motion.div key={view} className="hall-view" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={quick}>{view === 'frames' ? <Frames items={made} /> : view === 'saved' ? <Saved items={todo} /> : <div className={`sheet care ${roomy ? '' : 'halved'}`}>{roomy ? <div className="two"><div>{level}</div><div><Backup />{credits}</div></div> : <>{halves}<Leaves key={half}>{half === 'level' ? <>{level}{credits}</> : <Backup />}</Leaves></>}</div>}</motion.div>}
        <div className="downs"><button type="button" className="down" aria-pressed={view === 'saved'} onClick={() => open('saved')}>Saved ideas{todo.length ? ` (${todo.length})` : ''}</button><button type="button" className="down" aria-pressed={view === 'care'} onClick={() => open('care')}>Level and backup</button></div>
      </section>
    </main>
  );
}
