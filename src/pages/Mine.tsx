// My projects is the museum. You can walk around the 3D room, look at a wall of frames, or turn a carousel. Saved ideas and the safe copy are further down.
import { animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { TIMES } from '../../shared/words';
import { Backup } from '../components/Backup';
import { Carousel } from '../components/Carousel';
import { Frames } from '../components/Frames';
import { Guide, type Stop } from '../components/Guide';
import { IdeaCard } from '../components/IdeaCard';
import { NextIcon, PrevIcon } from '../components/icons';
import { Picture } from '../components/Picture';
import { niceDay } from '../lib/days';
import { facing, hardest, onShow, started, WALK, way, type Way } from '../lib/museum';
import { go } from '../lib/nav';
import { party } from '../lib/party';
import { electronic, PARTS, partsOf } from '../lib/robot';
import { giftsBetween, HARD, RANKS, rankOf } from '../lib/points';
import { madeOf, shelf, totalOf, waitingOf, type Project } from '../lib/shelf';
import { play } from '../lib/sound';
import { cleared, look, pick, place, stage, tell, tellMuseum, turn } from '../lib/stage';

const WAYS: [Way, string][] = [['room', 'Room'], ['frames', 'Frames'], ['carousel', 'Carousel']];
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
function Level({ points, from = points }: { points: number; from?: number }) {
  const rank = rankOf(points), next = RANKS[rank + 1], part = (p: number) => (next ? Math.max(0, p - RANKS[rank].at) / (next.at - RANKS[rank].at) : 1);
  return (<>
    <p className="big">Level {rank + 1}: {RANKS[rank].name}</p>
    <p><b className="num"><Count from={from} to={points} /></b> point{points === 1 ? '' : 's'}</p>
    <div className="meter"><motion.b initial={{ width: `${part(from) * 100}%` }} animate={{ width: `${Math.round(part(points) * 100)}%` }} transition={{ duration: 1.4, ease: [0.2, 0.8, 0.2, 1] }} /></div>
    <p className="fine">{next ? `${next.at - points} more to unlock ${next.gift} for the lodge.` : 'You have unlocked everything for the lodge.'}</p>
  </>);
}

const Going = ({ item }: { item: Project }) => (
  <div className="going"><div><h2>{item.title}</h2><p className="facts">{item.ticks.length} of {item.steps.length} steps done</p></div><button type="button" className="main" onClick={() => go('plan-' + item.id)}>Continue</button></div>
);

export function Mine() {
  const { items } = shelf.use(), made = madeOf(items), todo = waitingOf(items), going = started(todo), points = totalOf(items), best = hardest(made), calm = useReducedMotion();
  const mode = stage.use(), picked = way.use(), near = facing.use(), [over, setOver] = useState('');
  const [fresh] = useState(() => made.find(p => p.id === party.get())), [seen, setSeen] = useState(false), [first, setFirst] = useState(!!fresh); // a finished project is always shown in the room first
  const view: Way = first ? 'room' : picked || (mode === 'flat' ? 'frames' : 'room');
  const shown = onShow(made), stops = WALK.flatMap((i): Stop[] => (i === 'work' ? (going.length ? [{ id: 'work', name: 'In progress' }] : []) : shown[i] ? [{ id: shown[i].id, name: shown[i].title, item: shown[i] }] : []));
  const n = stops.findIndex(s => s.id === near), at = n < 0 ? '' : near, one = stops[n]?.item, step = (d: number) => { if (stops.length) facing.set(stops[n < 0 ? (d > 0 ? 0 : stops.length - 1) : (n + d + stops.length) % stops.length].id); };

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
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || scrollY > innerHeight / 2 || (e.target as Element).matches?.('input,select,textarea')) return;
      if (e.key === 'Escape') facing.set(''); else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); walk.current(e.key === 'ArrowRight' ? 1 : -1); }
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, [view]);

  // Dragging turns your head in the middle of the room. In front of a project, a swipe goes to the next one.
  const hand = useRef({ x: 0, by: 0, was: 0, down: false, moved: false }), bare = (e: React.SyntheticEvent) => view === 'room' && e.target === e.currentTarget;
  useEffect(() => { hand.current.was = 0; }, [at]);
  const press = {
    onPointerDown(e: React.PointerEvent) { if (!bare(e) || e.button) return; hand.current = { ...hand.current, x: e.clientX, by: 0, down: true, moved: false }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ } },
    onPointerMove(e: React.PointerEvent) {
      const h = hand.current;
      if (h.down) { h.by = e.clientX - h.x; if (Math.abs(h.by) > 7) h.moved = true; if (h.moved && !at) turn(h.was + h.by * (e.pointerType === 'mouse' ? 0.0035 : 0.0055)); return; }
      if (e.pointerType === 'mouse') setOver(bare(e) ? pick(e.clientX, e.clientY) ?? '' : '');
    },
    onPointerUp(e: React.PointerEvent) { const h = hand.current; if (!h.down) return; h.down = false; if (!h.moved) return; if (!at) h.was = Math.max(-1.9, Math.min(1.9, h.was + h.by * (e.pointerType === 'mouse' ? 0.0035 : 0.0055))); else if (Math.abs(h.by) > 50) step(h.by < 0 ? 1 : -1); },
    onPointerCancel() { hand.current.down = false; if (!at) turn(hand.current.was); },
    onPointerLeave() { setOver(''); },
    onClick(e: React.MouseEvent) {
      if (!bare(e) || hand.current.moved) return; const id = pick(e.clientX, e.clientY); if (!id) return;
      if (id === 'cat') { tellMuseum(m => m.pet()); play('purr'); } else if (id === at && one) go('plan-' + id); else if (stops.some(s => s.id === id)) facing.set(id);
    },
  };
  const show = (to: Way) => { setFirst(false); facing.set(''); setOver(''); way.set(to); };
  const later = useRef<HTMLElement>(null), now = rankOf(points), was = rankOf(points - (fresh?.made?.points ?? 0));

  return (
    <main className="page mine">
      <section className={`hall by-${view} ${view === 'room' && at ? 'near' : ''}`} style={{ cursor: view !== 'room' ? undefined : over ? 'pointer' : at ? 'default' : 'grab' }} {...press}>
        <div className="hall-top">
          <button type="button" className="back" onClick={() => (view === 'room' && at ? facing.set('') : go('street'))}><PrevIcon /><span>{view === 'room' && at ? 'Whole room' : 'Street'}</span></button>
          <div className="hall-name"><h1 tabIndex={-1}>My projects</h1><p>Level {now + 1}, {points} point{points === 1 ? '' : 's'}</p></div>
          <div className="ways" role="group" aria-label="Ways to look">{WAYS.map(([id, name]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => show(id)}>{view === id && <motion.span layoutId="way" className="ember" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}<span>{name}</span></button>)}</div>
        </div>
        {view === 'room' ? <>
          <motion.div key={at || 'all'} className="card" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...quick, delay: at ? 0.35 : 0 }}>
            {one ? <div className="about">
              {one.id === best && <p className="best">Your hardest project</p>}
              {mode === 'flat' && <Picture idea={one} />}
              <h2>{one.title}</h2>
              {fresh?.id === one.id && seen ? <div className="cheer"><p><b>You earned {fresh.made!.points} points.</b>{now > was ? ` You unlocked ${giftsBetween(was, now)} for the lodge.` : ''}{electronic(fresh) && partsOf(made.filter(p => p.id !== fresh.id)) < PARTS ? ` The robot in The Spark Shop gets ${partsOf(made) === PARTS ? 'its last part, and wakes up' : 'a new part'}.` : ''}</p><Level points={points} from={points - fresh.made!.points} /></div>
                : <p className="facts">{niceDay(one.made!.on)}<br />{TIMES[one.made!.time]}, {HARD[one.made!.hard].toLowerCase()}, {one.made!.points} points</p>}
              <div className="more"><button type="button" className="main" onClick={() => go('plan-' + one.id)}>Open project</button>{stops.length > 1 && <><button type="button" className="round" aria-label="Previous" onClick={() => step(-1)}><PrevIcon /></button><button type="button" className="round" aria-label="Next" onClick={() => step(1)}><NextIcon /></button></>}</div>
            </div> : at === 'work' ? <div className="about"><p className="best">Currently in progress</p>{going.map(p => <Going key={p.id} item={p} />)}</div>
              : going.length ? <button type="button" className="pill" onClick={() => go('plan-' + going[0].id)}><span><b>{going[0].title}</b><small>{going[0].ticks.length} of {going[0].steps.length} steps done</small></span><i>Continue</i></button>
              : made.length ? null
              : <div className="about small"><h2>Your museum is ready</h2><p>Finish a project and it goes on the first stand.</p><div className="more"><button type="button" className="main" onClick={() => go('start')}>Get ideas</button></div></div>}
          </motion.div>
          {stops.length > 0 && <Guide stops={stops} at={at} over={over} onGo={id => facing.set(id)} />}
        </> : <motion.div key={view} className="hall-view" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={quick}>{view === 'frames' ? <Frames items={made} /> : <Carousel items={made} />}</motion.div>}
        {todo.length > 0 && <button type="button" className="down" onClick={() => later.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })}>Saved for later ({todo.length})</button>}
      </section>
      <section className="sheet later" ref={later}>
        <h2>Saved for later</h2>
        {todo.length ? <div className="cards">{todo.map((p, i) => <IdeaCard key={p.id} idea={p} place={i} />)}</div>
          : <p className="empty">Press Save on any idea to keep it here. <button type="button" className="link" onClick={() => go('start')}>Get ideas</button></p>}
      </section>
      <section className="sheet rank">
        <Level points={points} />
        {made.length > 1 && <dl className="records"><div><dt>Finished</dt><dd>{made.length} projects</dd></div><div><dt>Hardest</dt><dd>{made.find(p => p.id === best)!.title}</dd></div><div><dt>First one</dt><dd>{made.at(-1)!.title}</dd></div></dl>}
      </section>
      <Backup />
    </main>
  );
}
