// Says that the timer of a project has gone off, on whatever page you are.
import { AnimatePresence, motion } from 'motion/react';
import { stopTimer, timer } from '../lib/making';
import { go, route } from '../lib/nav';

export function TimerAlert() {
  const t = timer.use(), at = route.use(), show = t?.done && !(at.view === 'plan' && document.querySelector('.workbench'));
  return <div role="alert"><AnimatePresence>{show && <motion.div className="time-up" initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}><p><b>Time’s up</b><span>{t.title}</span></p>{!(at.view === 'plan' && at.id === t.id) && <button type="button" className="second" onClick={() => { go('plan-' + t.id); stopTimer(); }}>Open</button>}<button type="button" className="second" onClick={stopTimer}>OK</button></motion.div>}</AnimatePresence></div>;
}
