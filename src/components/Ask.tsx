// Asks which room. On the street and in the museum, Saved ideas asks whose saved ideas you want to see. Get ideas in the museum asks what new ideas are for.
// Every answer has the colour of its room, and picking one takes you there.
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue, type Variants } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Want } from '../../shared/types';
import { calm, go, route } from '../lib/nav';
import { asking, BUILDINGS } from '../lib/places';
import { session, setAnswers } from '../lib/session';
import { shelf, waitingOf } from '../lib/shelf';
import { denOf, roomOf } from '../rooms';
import { COLOURS } from '../rooms/colours';
import { BlurText } from './BlurText';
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

/** The icons grow as the mouse comes near, and their neighbours a little too. Adapted from React Bits, Dock by David Haz (https://reactbits.dev, MIT with Commons Clause). */
const REACH = 170;
function Swell({ mouse, off, children }: { mouse: MotionValue<number>; off: boolean; children: React.ReactNode }) {
  const el = useRef<HTMLSpanElement>(null), near = useTransform(mouse, x => { const r = el.current?.closest('li')?.getBoundingClientRect(); if (off || !r || !Number.isFinite(x)) return 1; const d = Math.min(1, Math.abs(x - r.left - r.width / 2) / REACH); return 1 + 0.26 * (0.5 + 0.5 * Math.cos(Math.PI * d)); });
  return <motion.span ref={el} className="swell" style={{ scale: useSpring(near, { mass: 0.1, stiffness: 170, damping: 13 }) }}>{children}</motion.span>;
}

function Panel({ leave }: { leave: (then?: () => void) => void }) {
  // While it fades away nothing is being asked any more, so it keeps what it asked last.
  const now = asking.use(), kept = useRef(now), mode = (kept.current = now || kept.current), saved = waitingOf(shelf.use().items), none = mode === 'saved' && !saved.length, mouse = useMotionValue(Infinity);
  const box = useRef<HTMLDialogElement>(null), wait = useRef(0), [picked, setPicked] = useState<Want | ''>(''), { ideas, waiting } = session.use();
  // Closing it before it goes gives the keyboard back to the button that opened it.
  useLayoutEffect(() => { const el = box.current!; el.showModal(); return () => { clearTimeout(wait.current); el.close(); }; }, []);
  const pick = (want: Want) => { if (picked) return; setPicked(want); wait.current = window.setTimeout(() => { leave(() => { setAnswers({ want }); go(mode === 'saved' ? `saved-${want}` : 'start'); }); }, calm.matches ? 0 : 300); };
  return (
    <motion.dialog ref={box} className="asker" aria-labelledby="asker-title" variants={shade} initial="away" animate="here" exit="away"
      onCancel={e => { e.preventDefault(); if (!picked) leave(); }} onKeyDown={e => e.stopPropagation()} onClick={e => { if (!picked && !(e.target as Element).closest('.asker-box')) leave(); }}>
      <motion.div className="asker-box" variants={panel}>
        <h2 id="asker-title"><BlurText>{none ? 'No saved ideas yet' : mode === 'saved' ? 'Which saved ideas?' : 'What do you want ideas for?'}</BlurText></h2>
        {none ? <><p>Press Save on any idea to keep it here.</p><button type="button" className="main" onClick={() => asking.set('new')}>Get new ideas</button></> : <ul className={picked ? 'picked' : ''} onPointerMove={e => { if (e.pointerType === 'mouse' && !small.matches && !calm.matches) mouse.set(e.clientX); }} onPointerLeave={() => mouse.set(Infinity)}>
          {KINDS.map(({ want, name, Icon }) => {
            const { btn, on } = COLOURS[denOf(want)], n = saved.filter(p => roomOf(p) === denOf(want)).length, room = BUILDINGS.find(b => b.want === want)?.name;
            return (
              <motion.li key={want} variants={tile} className={picked === want ? 'on' : ''} style={{ '--c': two(btn), '--o': two(on) } as CSSProperties}>
                <IconButton icon={<Swell mouse={mouse} off={mode === 'saved' && !n}><span className="blob"><Icon /></span></Swell>} disabled={mode === 'saved' && !n} onClick={() => pick(want)}><b>{mode === 'saved' ? room : name}</b><small>{mode === 'new' ? room : n ? `${n} saved` : 'None yet'}</small></IconButton>
              </motion.li>
            );
          })}
        </ul>}
        {!none && (ideas.length > 0 || waiting > 0) && <button type="button" className="link" disabled={!!picked} onClick={() => leave(() => go('ideas'))}>{waiting ? 'See the ideas being made' : 'Back to your last ideas'}</button>}
        <button type="button" className="shut" aria-label="Close" disabled={!!picked} onClick={() => leave()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      </motion.div>
    </motion.dialog>
  );
}

export function Ask() {
  const open = asking.use(), { view, id } = route.use(), then = useRef<(() => void) | undefined>(undefined);
  useEffect(() => { then.current = undefined; asking.set(''); }, [view, id]); // the Back button of the browser closes it too
  // The page changes after the panel has gone, so that the keyboard can go to the new page.
  return <AnimatePresence onExitComplete={() => { const next = then.current; then.current = undefined; next?.(); }}>{open && <Panel key="ask" leave={next => { then.current = next; asking.set(''); }} />}</AnimatePresence>;
}
