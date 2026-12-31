// Small messages that show on whatever page you are: a timer that has gone off, and a saved idea you can bring back.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { stopTimer, timer } from '../lib/making';
import { go, route } from '../lib/nav';
import { gone, shelf } from '../lib/shelf';

const MOVE = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 12 }, transition: { duration: 0.22 } };

export function Notices() {
  const t = timer.use(), at = route.use(), lost = gone.use(), here = at.view === 'plan' && at.id === t?.id;
  useEffect(() => { if (!lost) return; const wait = setTimeout(() => gone.set(null), 8000); return () => clearTimeout(wait); }, [lost]);
  return <>
    <div role="alert"><AnimatePresence>{t?.done && <motion.div className="notice high" {...MOVE}><p><b>Time’s up</b><span>{t.title}</span></p>{!here && <button type="button" className="second" onClick={() => { go('plan-' + t.id); stopTimer(); }}>Open</button>}<button type="button" className="second" onClick={stopTimer}>OK</button></motion.div>}</AnimatePresence></div>
    <div role="status"><AnimatePresence>{lost && <motion.div className="notice" {...MOVE}><p><b>Removed</b><span>{lost.title}</span></p><button type="button" className="second" onClick={() => { shelf.save(lost); gone.set(null); }}>Undo</button></motion.div>}</AnimatePresence></div>
  </>;
}
