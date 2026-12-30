// Our own menu. Each button leads to a place, and its icon moves when you point at it.
import { motion } from 'motion/react';
import { go, route, type View } from '../lib/nav';
import { session } from '../lib/session';
import { BulbIcon, FrameIcon, HouseIcon } from './icons';

/** Where each button goes. When Ideas and My projects get a place of their own, only `view` changes here. */
const TABS = [
  { view: 'street', name: 'Town', Icon: HouseIcon },
  { view: 'ideas', name: 'Ideas', Icon: BulbIcon },
  { view: 'mine', name: 'My projects', Icon: FrameIcon },
] as const;
const spring = { type: 'spring', stiffness: 420, damping: 36 } as const;

export function Tabs() {
  const { view, from } = route.use(), { waiting } = session.use(), here: View = view === 'plan' ? from : view === 'start' ? 'street' : view;
  return (
    <nav className="tabs" aria-label="Pages">
      {TABS.map(({ view: v, name, Icon }) => {
        const on = v === here;
        return (
          <motion.button key={v} type="button" onClick={() => go(v)} aria-current={v === view ? 'page' : undefined} initial="rest" animate={on ? 'play' : 'rest'} whileHover="play" className={on ? 'on' : ''}>
            {on && <motion.span layoutId="ember" className="ember" transition={spring} />}
            <span className="ico"><Icon />{v === 'ideas' && waiting > 0 && !on && <b className="dot" />}</span>
            <span className="name">{name}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}
