// Our own menu. Each button leads to a place, and its icon moves when you point at it.
import { motion, type MotionStyle } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { before } from '../lib/colours';
import { calm, go, route, spot, type Route, type View } from '../lib/nav';
import { asking } from '../lib/places';
import { wantOf } from '../rooms';
import { session } from '../lib/session';
import { lit } from '../lib/stage';
import { BulbIcon, FrameIcon, HouseIcon } from './icons';
import { TextRoll } from './TextRoll';

/** Where each button goes. */
const TABS = [
  { view: 'street', name: 'Town', Icon: HouseIcon },
  { view: 'saved', name: 'Saved ideas', Icon: BulbIcon },
  { view: 'mine', name: 'My projects', Icon: FrameIcon },
] as const;
const spring = { type: 'spring', stiffness: 420, damping: 36 } as const;

/** The menu in the colours of the last place. It lies over the real one, and is wiped away from left to right with a soft edge, so the new colours seem to flow in.
 * It waits until the light of the door begins to clear, because nobody would see it before that. */
function Old({ look, here, onEnd }: { look: CSSProperties; here: View | ''; onEnd: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let a: Animation | undefined, wait = 0;
    const run = () => { off(); wait = window.setTimeout(() => {
      a = calm.matches ? el.current?.animate({ opacity: [1, 0] }, { duration: 180, fill: 'forwards' }) : el.current?.animate({ maskPosition: ['100% 0', '0% 0'], webkitMaskPosition: ['100% 0', '0% 0'] } as PropertyIndexedKeyframes, { duration: 1200, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
      if (a) a.onfinish = onEnd; else onEnd();
    }, lights ? 750 : 60); }, lights = lit.get(), off = lit.follow(() => { if (!lit.get()) run(); });
    if (!lights) run(); return () => { off(); clearTimeout(wait); a?.cancel(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- it runs once for each change of place
  return <motion.div initial={false} animate="rest" ref={el} className="tabs-old" style={look as MotionStyle} aria-hidden="true">{TABS.map(({ view, name, Icon }) => <span key={view} className={`tab ${view === here ? 'on' : ''}`}>{view === here && <span className="ember" />}<span className="ico"><Icon /></span><span className="name"><TextRoll>{name}</TextRoll></span></span>)}</motion.div>;
}

/** The highlight behind the chosen button. It glides from one to the next. In a room none is chosen, so it lets go there, and comes back where it is needed. */
function Ember({ at }: { at: number }) {
  const el = useRef<HTMLSpanElement>(null), last = useRef(at), [box, setBox] = useState<{ x: number; width: number } | null>(null), was = useRef(-1);
  if (at >= 0) last.current = at;
  useLayoutEffect(() => {
    const nav = el.current!.parentElement!, put = () => { const b = nav.querySelectorAll<HTMLElement>(':scope>button')[last.current]; if (b) setBox(o => (o && o.x === b.offsetLeft && o.width === b.offsetWidth ? o : { x: b.offsetLeft, width: b.offsetWidth })); };
    put(); const o = new ResizeObserver(put); nav.querySelectorAll(':scope>button').forEach(b => o.observe(b)); return () => o.disconnect();
  }, [at]);
  const jump = was.current < 0; useEffect(() => { was.current = at; }, [at, box]);
  const place = jump ? { duration: 0 } : spring;
  return <motion.span ref={el} className="ember slide" aria-hidden="true" initial={false} animate={{ ...(box ?? { x: 0, width: 0 }), opacity: at >= 0 && box ? 1 : 0, scale: at >= 0 ? 1 : 0.72 }}
    transition={{ x: place, width: place, opacity: { duration: 0.28 }, scale: at >= 0 ? { type: 'spring', stiffness: 420, damping: 24 } : { duration: 0.28, ease: 'easeIn' } }} />;
}

/** The button that belongs to where you are. Inside a room there is none, because a room is neither the town nor the museum. */
const chosen = ({ view, from }: Route): View | '' => (view === 'plan' ? (from === 'mine' ? 'mine' : from === 'ideas' || from === 'street' ? '' : 'saved') : view === 'start' || view === 'ideas' ? '' : view);
/** Inside a room, Saved ideas shows what you have saved there. On the street and in the museum it asks first which room's ideas you want to see. */
const press = (v: View) => { const at = spot(route.get()); if (v !== 'saved') go(v); else if (at === 'street' || at === 'museum' || at === 'sky') asking.set('saved'); else go(`saved-${wantOf(at)}`); };

export function Tabs() {
  const at = route.use(), { waiting } = session.use(), here = asking.use() ? 'saved' : chosen(at);
  const old = before.use(), [gone, setGone] = useState(old?.n ?? 0);
  return (
    <nav className="tabs" aria-label="Pages">
      <Ember at={TABS.findIndex(t => t.view === here)} />
      {TABS.map(({ view: v, name, Icon }) => {
        const on = v === here;
        return (
          <motion.button key={v} type="button" onClick={() => press(v)} aria-current={v === at.view ? 'page' : undefined} initial="rest" animate={on ? 'play' : 'rest'} whileHover="play" className={on ? 'on' : ''}>
            <span className="ico"><Icon />{v === 'saved' && waiting > 0 && !on && <b className="dot" />}</span>
            <span className="name"><TextRoll>{name}</TextRoll></span>
          </motion.button>
        );
      })}
      {old && old.n > gone && <Old key={old.n} look={old.look} here={here} onEnd={() => setGone(old.n)} />}
    </nav>
  );
}
