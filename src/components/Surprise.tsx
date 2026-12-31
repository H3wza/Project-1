// The Surprise Machine: for people who do not know what to make. Turning the handle in the 3D street gives one ready-made idea in a capsule.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Idea } from '../../shared/types';
import { openCapsule, surprise } from '../lib/capsules';
import { go } from '../lib/nav';
import { den, looking } from '../lib/places';
import { capsule } from '../lib/stage';
import { shelf } from '../lib/shelf';
import { createStore } from '../lib/store';
import { roomOf } from '../rooms';
import { Facts } from './IdeaCard';
import { BookmarkIcon, IconButton } from './icons';
import { Picture } from './Picture';

/** True while the handle turns, until the capsule is open. */
export const turning = createStore(false);
export async function turnHandle() {
  if (turning.get()) return; turning.set(true); surprise.set(null);
  const [idea] = await Promise.all([openCapsule(), capsule()]);
  turning.set(false); if (looking.get() === 'machine') surprise.set(idea);
}
const spring = { type: 'spring', stiffness: 240, damping: 24 } as const;

function Found({ idea }: { idea: Idea }) {
  const saved = shelf.use().items.find(p => p.id === idea.id), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus({ preventScroll: true }); }, []);
  const open = (e: React.MouseEvent) => { den.set(roomOf(idea)); go('plan-' + idea.id, (e.currentTarget.closest('.capsule') as HTMLElement).querySelector<HTMLElement>('.pic')); };
  return (
    <motion.div className="capsule found" initial={{ opacity: 0, scale: 0.3, x: -120, rotate: -7 }} animate={{ opacity: 1, scale: 1, x: 0, rotate: 0 }} exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.16 } }} transition={spring}>
      <Picture idea={idea} />
      <div className="told"><h2 ref={head} tabIndex={-1}>{idea.title}</h2><p>{idea.pitch}</p><Facts idea={idea} /></div>
      <div className="more">
        <button type="button" className="main" onClick={open}>{saved?.made ? 'Look at it again' : 'How to make it'}</button>
        <button type="button" className="second" onClick={() => void turnHandle()}>Try again</button>
        {!saved?.made && <IconButton icon={<BookmarkIcon on={!!saved} />} className="second" aria-pressed={!!saved} onClick={() => (saved ? shelf.remove(idea.id) : shelf.save(idea))}>{saved ? 'Saved' : 'Save'}</IconButton>}
      </div>
    </motion.div>
  );
}

export function Surprise() {
  const busy = turning.use(), idea = surprise.use(), [met, setMet] = useState(false), start = useRef<HTMLButtonElement>(null);
  useEffect(() => { start.current?.focus({ preventScroll: true }); return () => { turning.set(false); surprise.set(null); }; }, []);
  return (
    <div className="surprise">
      <button type="button" className="back" onClick={() => looking.set('')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6" /></svg>Back to the street</button>
      <p className="sr" role="status">{busy ? 'The handle is turning.' : ''}</p>
      <AnimatePresence mode="wait">
        {idea ? <Found key={idea.id} idea={idea} /> : !busy && !met && (
          <motion.div key="ask" className="capsule" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.35, duration: 0.4 } }} exit={{ opacity: 0, y: 10, transition: { duration: 0.2 } }}>
            <div className="told"><h2>No idea what to make?</h2><p>Turn the handle and see what comes out.</p></div>
            <div className="more"><button ref={start} type="button" className="main" onClick={() => { setMet(true); void turnHandle(); }}>Turn the handle</button></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
