// Our own menu. Each button leads to a place, and its icon moves when you point at it.
import { motion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { before } from '../lib/colours';
import { calm, go, route, spot, type View } from '../lib/nav';
import { asking } from '../lib/places';
import { session } from '../lib/session';
import { lit } from '../lib/stage';
import { BulbIcon, FrameIcon, HouseIcon } from './icons';

/** Where each button goes. When Ideas and My projects get a place of their own, only `view` changes here. */
const TABS = [
  { view: 'street', name: 'Town', Icon: HouseIcon },
  { view: 'ideas', name: 'Ideas', Icon: BulbIcon },
  { view: 'mine', name: 'My projects', Icon: FrameIcon },
] as const;
const spring = { type: 'spring', stiffness: 420, damping: 36 } as const;

/** The menu in the colours of the last place. It lies over the real one, and is wiped away from left to right with a soft edge, so the new colours seem to flow in.
 * It waits until the light of the door begins to clear, because nobody would see it before that. */
function Old({ look, here, onEnd }: { look: CSSProperties; here: View; onEnd: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let a: Animation | undefined, wait = 0;
    const run = () => { off(); wait = window.setTimeout(() => {
      a = calm.matches ? el.current?.animate({ opacity: [1, 0] }, { duration: 180, fill: 'forwards' }) : el.current?.animate({ maskPosition: ['100% 0', '0% 0'], webkitMaskPosition: ['100% 0', '0% 0'] } as PropertyIndexedKeyframes, { duration: 1200, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
      if (a) a.onfinish = onEnd; else onEnd();
    }, lights ? 750 : 60); }, lights = lit.get(), off = lit.follow(() => { if (!lit.get()) run(); });
    if (!lights) run(); return () => { off(); clearTimeout(wait); a?.cancel(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- it runs once for each change of place
  return <div ref={el} className="tabs-old" style={look} aria-hidden="true">{TABS.map(({ view, name, Icon }) => <span key={view} className={`tab ${view === here ? 'on' : ''}`}>{view === here && <span className="ember" />}<span className="ico"><Icon /></span><span className="name">{name}</span></span>)}</div>;
}

/** On the street and in the museum nobody has said yet what kind of ideas they want, so Ideas asks that first. */
const press = (v: View) => { const at = spot(route.get()); if (v === 'ideas' && (at === 'street' || at === 'museum')) asking.set(true); else go(v); };

export function Tabs() {
  const { view, from } = route.use(), { waiting } = session.use(), ask = asking.use(), here: View = ask ? 'ideas' : view === 'plan' ? from : view === 'start' ? 'street' : view;
  const old = before.use(), [gone, setGone] = useState(old?.n ?? 0);
  return (
    <nav className="tabs" aria-label="Pages">
      {TABS.map(({ view: v, name, Icon }) => {
        const on = v === here;
        return (
          <motion.button key={v} type="button" onClick={() => press(v)} aria-current={v === view ? 'page' : undefined} initial="rest" animate={on ? 'play' : 'rest'} whileHover="play" className={on ? 'on' : ''}>
            {on && <motion.span layoutId="ember" className="ember" transition={spring} />}
            <span className="ico"><Icon />{v === 'ideas' && waiting > 0 && !on && <b className="dot" />}</span>
            <span className="name">{name}</span>
          </motion.button>
        );
      })}
      {old && old.n > gone && <Old key={old.n} look={old.look} here={here} onEnd={() => setGone(old.n)} />}
    </nav>
  );
}
