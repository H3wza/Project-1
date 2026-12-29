// Our own expanding menu: every page is an icon, and it opens up to show its name when you point at it or are on it.
import { motion } from 'motion/react';
import { go, route, type View } from '../lib/nav';
import { session } from '../lib/session';
import { BulbIcon, FlameIcon, FrameIcon } from './icons';
import { useState } from 'react';

const TABS = [
  { view: 'street', name: 'Home', Icon: FlameIcon },
  { view: 'ideas', name: 'Ideas', Icon: BulbIcon },
  { view: 'mine', name: 'My projects', Icon: FrameIcon },
] as const;
const spring = { type: 'spring', stiffness: 420, damping: 36 } as const;

export function Tabs() {
  const { view, from } = route.use(), { waiting } = session.use();
  const [over, setOver] = useState<View | null>(null);
  const here: View = view === 'plan' ? from : view === 'start' ? 'street' : view;
  return (
    <nav className="tabs" aria-label="Pages" onPointerLeave={() => setOver(null)}>
      {TABS.map(({ view: v, name, Icon }) => {
        const on = v === here, open = v === (over ?? here);
        return (
          <motion.button key={v} type="button" onClick={() => { setOver(null); go(v); }} onPointerEnter={e => { if (e.pointerType === 'mouse') setOver(v); }} aria-current={v === view ? 'page' : undefined} aria-label={name}
            initial="rest" animate={on ? 'play' : 'rest'} whileHover="play" className={on ? 'on' : open ? 'open' : ''}>
            {on && <motion.span layoutId="ember" className="ember" transition={spring} />}
            <span className="ico"><Icon />{v === 'ideas' && waiting > 0 && !open && <b className="dot" />}</span>
            <motion.span className="name" initial={false} animate={{ width: open ? 'auto' : 0, opacity: open ? 1 : 0 }} transition={spring} aria-hidden="true"><span>{name}</span></motion.span>
          </motion.button>
        );
      })}
    </nav>
  );
}
