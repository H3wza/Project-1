// Small messages on whatever page you are: a saved idea was removed and can come back, a question about when you will make it, and a note when that day has come.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { niceWhen } from '../lib/days';
import { go, route } from '../lib/nav';
import { aside } from '../lib/museum';
import { askDay, daysFrom, dueIn, planFor } from '../lib/plans';
import { gone, shelf } from '../lib/shelf';

const Shut = ({ onClick }: { onClick(): void }) => <button type="button" className="shut" aria-label="Close" onClick={onClick}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>;
const from = (y: number) => ({ initial: { opacity: 0, y, x: '-50%' }, animate: { opacity: 1, y: 0, x: '-50%' }, exit: { opacity: 0, y: y * 0.6, x: '-50%' }, transition: { duration: 0.22 } });
/** Runs once after a while, unless it is pointed at or being used. */
function useLater(on: unknown, ms: number, then: () => void) {
  const [held, hold] = useState(false);
  useEffect(() => { if (!on || held) return; const wait = setTimeout(then, ms); return () => clearTimeout(wait); }, [on, held]); // eslint-disable-line react-hooks/exhaustive-deps
  return { onPointerEnter: () => hold(true), onPointerLeave: () => hold(false), onFocus: () => hold(true), onBlur: () => hold(false) };
}

function Lost() {
  const lost = gone.use(), held = useLater(lost, 8000, () => gone.set(null));
  return <AnimatePresence>{lost && (
    <motion.div key={lost.id} className="notice" {...held} {...from(20)}>
      <p><b>Removed</b><span>{lost.title}</span></p><button type="button" className="second" onClick={() => shelf.save(lost)}>Undo</button>
    </motion.div>
  )}</AnimatePresence>;
}

function When() {
  const { items, kept } = shelf.use(), id = askDay.use(), { view } = route.use(), p = items.find(x => kept && x.id === id && !x.made), [said, setSaid] = useState('');
  // The day of a project is looked up once, when the app opens. What is planned after that waits for the next visit.
  const [dueId, setDue] = useState(() => dueIn(shelf.all())?.id ?? ''), due = view === 'intro' || id ? undefined : items.find(x => x.id === dueId && !x.made && x.due);
  const end = () => { askDay.set(''); setSaid(''); }, asked = useLater(p && !said && id, 14_000, end), told = useLater(said, 3500, end), came = useLater(due, 20_000, () => setDue(''));
  useEffect(() => setSaid(''), [id]);
  return <AnimatePresence mode="wait">
    {p ? <motion.div key={said ? 'said' : p.id} className="notice day" {...(said ? told : asked)} {...from(-20)}>
      {said ? <p><b>{said}</b><span>A note here will remind you.</span></p> : <>
        <p><b>When will you make it?</b></p><Shut onClick={end} />
        <div className="more">{daysFrom().map(d => <button key={d.day} type="button" className="second" aria-pressed={p.due === d.day} onClick={() => { planFor(p, d.day); setSaid(`Planned for ${d.name === 'Saturday' ? d.name : d.name.toLowerCase()}`); }}>{d.name}</button>)}</div></>}
    </motion.div> : due ? <motion.div key={'due' + due.id} className="notice day came" {...came} {...from(-20)}>
      <p><b>{due.title}</b><span>You planned to make this {niceWhen(due.due!)}.</span></p><Shut onClick={() => { planFor(due); setDue(''); }} />
      <div className="more"><button type="button" className="main" onClick={() => { planFor(due); setDue(''); go('plan-' + due.id); }}>{due.ticks.length ? 'Keep making' : 'Open it'}</button></div>
    </motion.div> : null}
  </AnimatePresence>;
}

/** The browser refused to keep a project. Once per visit. */
function Unkept() {
  const { kept } = shelf.use(), [seen, setSeen] = useState(false);
  return <AnimatePresence>{!kept && !seen && (
    <motion.div className="notice day" {...from(-20)}>
      <p><b>This browser keeps nothing</b><span>Its storage is blocked or full, so your projects are lost when you close the page.</span></p><Shut onClick={() => setSeen(true)} />
      <div className="more"><button type="button" className="main" onClick={() => { setSeen(true); aside.set('care'); go('mine'); }}>Save a copy</button></div>
    </motion.div>
  )}</AnimatePresence>;
}

export function Notices() { return <div role="status"><Lost /><When /><Unkept /></div>; }
