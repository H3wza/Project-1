// A small message on whatever page you are: a saved idea was removed, and you can bring it back.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { gone, shelf } from '../lib/shelf';

export function Notices() {
  const lost = gone.use();
  useEffect(() => { if (!lost) return; const wait = setTimeout(() => gone.set(null), 8000); return () => clearTimeout(wait); }, [lost]);
  return (
    <div role="status"><AnimatePresence>{lost && (
      <motion.div key={lost.id} className="notice" initial={{ opacity: 0, y: 20, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 12, x: '-50%' }} transition={{ duration: 0.22 }}>
        <p><b>Removed</b><span>{lost.title}</span></p><button type="button" className="second" onClick={() => shelf.save(lost)}>Undo</button>
      </motion.div>
    )}</AnimatePresence></div>
  );
}
