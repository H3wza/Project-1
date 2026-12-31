// The main menu. A drop of glass glides behind the page you are on.
import { motion } from 'motion/react';
import { go, route, type View } from '../lib/nav';
import { session } from '../lib/session';
import { BookmarkIcon, BulbIcon, FrameIcon, HouseIcon } from './icons';

const TABS = [{ view: 'home', name: 'Home', icon: <HouseIcon /> }, { view: 'saved', name: 'Saved ideas', icon: <BookmarkIcon on={false} /> }, { view: 'mine', name: 'My projects', icon: <FrameIcon /> }, { view: 'intro', name: 'How it works', icon: <BulbIcon /> }] as const;
export function Tabs() {
  const { view, from } = route.use(), { waiting } = session.use(), here: View = view === 'plan' ? (from === 'ideas' ? 'home' : from) : view === 'start' || view === 'ideas' ? 'home' : view;
  return (
    <nav className="tabs glass clear" aria-label="Pages">
      {TABS.map(t => <motion.button key={t.view} type="button" onClick={() => go(t.view === 'intro' ? '' : t.view)} aria-current={t.view === view ? 'page' : undefined} className={t.view === here ? 'on' : ''} initial="rest" animate={t.view === here ? 'play' : 'rest'} whileHover="play">
        {t.view === here && <motion.i layoutId="tab" className="blob" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}<span className="ico">{t.icon}{t.view === 'home' && waiting > 0 && view !== 'ideas' && <b className="dot" />}</span><span>{t.name}</span>
      </motion.button>)}
    </nav>
  );
}
