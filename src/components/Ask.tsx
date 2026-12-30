// Asks which room. On the street and in the museum, Saved ideas asks whose saved ideas you want to see. Get ideas in the museum asks what new ideas are for.
// Every answer has the colour of its room, and picking one takes you there.
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue, type Variants } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Want } from '../../shared/types';
import { calm, go, route } from '../lib/nav';
import { asking, BUILDINGS } from '../lib/places';
import { setRest } from '../lib/stage';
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

/** The dark behind the glass. It is a layer of its own, because glass cannot see through something that is fading itself. */
const shade: Variants = { away: { opacity: 0, transition: { duration: 0.24 } }, here: { opacity: 1, transition: { duration: 0.3 } } };
/** The glass swells out of the side where the menu is, the top, or the bottom on a phone, like a drop that settles. */
const panel: Variants = {
  away: () => ({ opacity: 0, y: small.matches ? 90 : -110, scale: 0.72, borderRadius: 110, transition: { duration: 0.24, ease: [0.5, 0, 0.8, 0.5] } }),
  here: { opacity: 1, y: 0, scale: 1, borderRadius: 30, transition: { type: 'spring', stiffness: 260, damping: 23, opacity: { duration: 0.18 }, delayChildren: 0.1, staggerChildren: 0.05 } },
};
const tile: Variants = { away: { opacity: 0, y: 26, scale: 0.8 }, here: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 340, damping: 20 } } };

/** The icons grow as the mouse comes near, and their neighbours a little too. Adapted from React Bits, Dock by David Haz (https://reactbits.dev, MIT with Commons Clause). */
const REACH = 170;
function Swell({ mouse, off, children }: { mouse: MotionValue<number>; off: boolean; children: React.ReactNode }) {
  const el = useRef<HTMLSpanElement>(null), near = useTransform(mouse, x => { const r = el.current?.closest('li')?.getBoundingClientRect(); if (off || !r || !Number.isFinite(x)) return 1; const d = Math.min(1, Math.abs(x - r.left - r.width / 2) / REACH); return 1 + 0.26 * (0.5 + 0.5 * Math.cos(Math.PI * d)); });
  return <motion.span ref={el} className="swell" style={{ scale: useSpring(near, { mass: 0.1, stiffness: 170, damping: 13 }) }}>{children}</motion.span>;
}

/** The coloured drop. It keeps its last place while it fades, and starts in the new place when it was gone. */
function Liquid({ drop, full }: { drop: Drop | null; full: boolean }) {
  const last = useRef(drop), was = useRef(!!drop); if (drop) last.current = drop; const at = last.current, jump = !was.current; useEffect(() => { was.current = !!drop; }, [drop]);
  if (!at) return null; const { c, ...box } = at, move = jump ? { duration: 0 } : full ? { duration: 0.42, ease: [0.3, 0, 0.2, 1] as const } : { type: 'spring', stiffness: 300, damping: 19, mass: 0.7 } as const;
  return <motion.li aria-hidden="true" role="presentation" className="drop" style={{ '--c': c } as CSSProperties} initial={{ ...box, opacity: 0, scale: 0.6 }} animate={{ ...box, opacity: drop ? (full ? 1 : 0.34) : 0, scale: drop ? 1 : 0.7 }} transition={{ default: move, opacity: { duration: full ? 0.3 : 0.2 }, scale: { type: 'spring', stiffness: 320, damping: 18 } }} />;
}
interface Drop { x: number; y: number; width: number; height: number; c: string }

function Panel({ leave }: { leave: (then?: () => void) => void }) {
  // While it fades away nothing is being asked any more, so it keeps what it asked last.
  const now = asking.use(), kept = useRef(now), mode = (kept.current = now || kept.current), saved = waitingOf(shelf.use().items), none = mode === 'saved' && !saved.length, mouse = useMotionValue(Infinity);
  const box = useRef<HTMLDialogElement>(null), wait = useRef(0), [picked, setPicked] = useState<Want | ''>(''), { ideas, waiting } = session.use();
  // Closing it before it goes gives the keyboard back to the button that opened it.
  useLayoutEffect(() => { const el = box.current!; el.showModal(); return () => { clearTimeout(wait.current); el.close(); }; }, []);
  // A coloured drop inside the glass glides to the answer you point at. When you pick one, it fills the whole panel.
  const list = useRef<HTMLUListElement>(null), [drop, setDrop] = useState<Drop | null>(null);
  const over = (e: React.SyntheticEvent) => { const b = (e.target as Element).closest('button:enabled'), li = b?.closest('li'); if (picked || !li) return; setDrop({ x: li.offsetLeft, y: li.offsetTop, width: li.offsetWidth, height: li.offsetHeight, c: li.style.getPropertyValue('--c') }); };
  const fill = (e: Element) => { const ul = list.current!, pane = ul.parentElement!; const li = e.closest('li')!; setDrop({ x: -ul.offsetLeft - 20, y: -ul.offsetTop - 20, width: pane.offsetWidth + 40, height: pane.offsetHeight + 40, c: li.style.getPropertyValue('--c') }); };
  /** The light on the glass follows the mouse. */
  const shine = (e: React.PointerEvent<HTMLElement>) => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`); };
  useEffect(() => { setRest(true); return () => setRest(false); }, []);
  const pick = (want: Want, el: Element) => { if (picked) return; setPicked(want); fill(el); wait.current = window.setTimeout(() => { leave(() => { setAnswers({ want }); go(mode === 'saved' ? `saved-${want}` : 'start'); }); }, calm.matches ? 0 : 430); };
  return (
    <motion.dialog ref={box} className="asker" aria-labelledby="asker-title" initial="away" animate="here" exit="away"
      onCancel={e => { e.preventDefault(); if (!picked) leave(); }} onKeyDown={e => e.stopPropagation()} onClick={e => { if (!picked && !(e.target as Element).closest('.asker-box')) leave(); }}>
      <motion.div className="asker-shade" variants={shade} />
      <motion.div className={`asker-box ${picked ? 'full' : ''}`} variants={panel} onPointerMove={shine} style={{ '--hue': drop?.c ?? '#fff' } as CSSProperties}>
        <h2 id="asker-title"><BlurText>{none ? 'No saved ideas yet' : mode === 'saved' ? 'Which saved ideas?' : 'What do you want ideas for?'}</BlurText></h2>
        {none ? <><p>Press Save on any idea to keep it here.</p><button type="button" className="main" onClick={() => asking.set('new')}>Get new ideas</button></> : <ul ref={list} className={picked ? 'picked' : ''} onPointerOver={over} onFocus={e => { if (e.target.matches(':focus-visible')) over(e); }} onBlur={() => { if (!picked) setDrop(null); }} onPointerMove={e => { if (e.pointerType === 'mouse' && !small.matches && !calm.matches) mouse.set(e.clientX); }} onPointerLeave={() => { mouse.set(Infinity); if (!picked) setDrop(null); }}>
          <Liquid drop={drop} full={!!picked} />
          {KINDS.map(({ want, name, Icon }) => {
            const { btn, on } = COLOURS[denOf(want)], n = saved.filter(p => roomOf(p) === denOf(want)).length, room = BUILDINGS.find(b => b.want === want)?.name;
            return (
              <motion.li key={want} variants={tile} className={picked === want ? 'on' : ''} style={{ '--c': two(btn), '--o': two(on) } as CSSProperties}>
                <IconButton icon={<Swell mouse={mouse} off={mode === 'saved' && !n}><span className="blob"><Icon /></span></Swell>} disabled={mode === 'saved' && !n} onClick={e => pick(want, e.currentTarget)}><b>{mode === 'saved' ? room : name}</b><small>{mode === 'new' ? room : n ? `${n} saved` : 'None yet'}</small></IconButton>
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
