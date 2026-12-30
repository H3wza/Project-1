// "What do you want ideas for?" It comes up when Ideas is pressed on the street or in the museum, where no kind of idea has been picked yet.
// Every kind has the colour of its room, and picking one takes you there, to its questions.
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Want } from '../../shared/types';
import { calm, go, route } from '../lib/nav';
import { asking, BUILDINGS } from '../lib/places';
import { session, setAnswers } from '../lib/session';
import { denOf } from '../rooms';
import { COLOURS } from '../rooms/colours';
import { BoltIcon, BrushIcon, GiftIcon, HammerIcon, IconButton, SparkleIcon } from './icons';

const KINDS: { want: Want; name: string; Icon: () => React.ReactNode }[] = [
  { want: 'elec', name: 'Electronic', Icon: BoltIcon },
  { want: 'useful', name: 'Useful', Icon: HammerIcon },
  { want: 'decor', name: 'Decoration', Icon: BrushIcon },
  { want: 'gift', name: 'A gift', Icon: GiftIcon },
  { want: 'any', name: 'Anything', Icon: SparkleIcon },
];
const two = (c: readonly [string, string]) => `light-dark(${c[0]},${c[1]})`;
const small = matchMedia('(max-width:640px)');

const shade: Variants = { away: { opacity: 0, transition: { duration: 0.18 } }, here: { opacity: 1, transition: { duration: 0.25 } } };
/** It comes from the side where the menu is: the top, or the bottom on a phone. */
const panel: Variants = {
  away: () => ({ opacity: 0, y: small.matches ? 28 : -22, scale: 0.96, transition: { duration: 0.18, ease: 'easeIn' } }),
  here: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 340, damping: 30, delayChildren: 0.07, staggerChildren: 0.045 } },
};
const tile: Variants = { away: { opacity: 0, y: 14 }, here: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 380, damping: 26 } } };

function Panel({ leave }: { leave: (to?: 'start' | 'ideas') => void }) {
  const box = useRef<HTMLDialogElement>(null), wait = useRef(0), [picked, setPicked] = useState<Want | ''>(''), { ideas, waiting } = session.use();
  // Closing it before it goes gives the keyboard back to the button that opened it.
  useLayoutEffect(() => { const el = box.current!; el.showModal(); return () => { clearTimeout(wait.current); el.close(); }; }, []);
  const pick = (want: Want) => { if (picked) return; setPicked(want); wait.current = window.setTimeout(() => { setAnswers({ want }); leave('start'); }, calm.matches ? 0 : 300); };
  return (
    <motion.dialog ref={box} className="asker" aria-labelledby="asker-title" variants={shade} initial="away" animate="here" exit="away"
      onCancel={e => { e.preventDefault(); if (!picked) leave(); }} onKeyDown={e => e.stopPropagation()} onClick={e => { if (!picked && !(e.target as Element).closest('.asker-box')) leave(); }}>
      <motion.div className="asker-box" variants={panel}>
        <h2 id="asker-title">What do you want ideas for?</h2>
        <ul className={picked ? 'picked' : ''}>
          {KINDS.map(({ want, name, Icon }) => {
            const { btn, on } = COLOURS[denOf(want)];
            return (
              <motion.li key={want} variants={tile} className={picked === want ? 'on' : ''} style={{ '--c': two(btn), '--o': two(on) } as CSSProperties}>
                <IconButton icon={<span className="blob"><Icon /></span>} onClick={() => pick(want)}><b>{name}</b><small>{BUILDINGS.find(b => b.want === want)?.name}</small></IconButton>
              </motion.li>
            );
          })}
        </ul>
        {(ideas.length > 0 || waiting > 0) && <button type="button" className="link" disabled={!!picked} onClick={() => leave('ideas')}>{waiting ? 'See the ideas being made' : 'Back to your last ideas'}</button>}
        <button type="button" className="shut" aria-label="Close" disabled={!!picked} onClick={() => leave()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      </motion.div>
    </motion.dialog>
  );
}

export function Ask() {
  const open = asking.use(), { view, id } = route.use(), to = useRef<'start' | 'ideas' | undefined>(undefined);
  useEffect(() => { to.current = undefined; asking.set(false); }, [view, id]); // the Back button of the browser closes it too
  // The page changes after the panel has gone, so that the keyboard can go to the new page.
  return <AnimatePresence onExitComplete={() => { const next = to.current; to.current = undefined; if (next) go(next); }}>{open && <Panel key="ask" leave={next => { to.current = next; asking.set(false); }} />}</AnimatePresence>;
}
