// Our own expanding menu: every page is an icon, and the page you are on opens up to show its name.
import { motion } from 'motion/react';
import { go, route, type View } from '../lib/nav';
import { session } from '../lib/session';
import { BulbIcon, FlameIcon, FrameIcon } from './icons';
import { Tip } from './Tip';

const TABS = [
  { view: 'start', name: 'Start', Icon: FlameIcon },
  { view: 'ideas', name: 'Ideas', Icon: BulbIcon },
  { view: 'mine', name: 'My projects', Icon: FrameIcon },
] as const;
const spring = { type: 'spring', stiffness: 420, damping: 36 } as const;

export function Tabs() {
  const { view, from } = route.use(), { waiting } = session.use();
  const here: View = view === 'plan' ? from : view;
  return (
    <nav className="tabs" aria-label="Pages">
      {TABS.map(({ view: v, name, Icon }) => {
        const on = v === here;
        const tab = (
          <motion.button key={v} type="button" onClick={() => go(v)} aria-current={v === view ? 'page' : undefined} aria-label={name}
            initial="rest" animate={on ? 'play' : 'rest'} whileHover="play" className={on ? 'on' : ''}>
            {on && <motion.span layoutId="ember" className="ember" transition={spring} />}
            <span className="ico"><Icon />{v === 'ideas' && waiting > 0 && !on && <b className="dot" />}</span>
            <motion.span className="name" initial={false} animate={{ width: on ? 'auto' : 0, opacity: on ? 1 : 0 }} transition={spring} aria-hidden="true"><span>{name}</span></motion.span>
          </motion.button>
        );
        return on ? tab : <Tip key={v} text={name}>{tab}</Tip>;
      })}
    </nav>
  );
}
