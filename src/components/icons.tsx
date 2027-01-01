// Our own small icons. They move once when their button is hovered or chosen.
import { motion, useAnimationControls, type HTMLMotionProps, type Variants } from 'motion/react';
import { Tip } from './Tip';
import type { Idea } from '../../shared/types';
import { KINDS } from '../../shared/words';

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const open: Variants = { rest: { scaleX: 1 }, play: { scaleX: [1, 0.35, 0.35, 1], transition: { duration: 0.8 } } };
const rays: Variants = { rest: { opacity: 1, scale: 1 }, play: { opacity: [0, 1], scale: [0.6, 1.1, 1], transition: { duration: 0.5 } } };
const swing: Variants = { rest: { rotate: 0 }, play: { rotate: [0, -9, 7, -4, 0], transition: { duration: 0.8 } } };

const hop: Variants = { rest: { y: 0, scaleY: 1 }, play: { y: [0, -5, 0, -2, 0], scaleY: [1, 1.08, 0.9, 1, 1], transition: { duration: 0.6 } } };
const knock: Variants = { rest: { rotate: 0 }, play: { rotate: [0, -38, 12, -22, 8, 0], transition: { duration: 0.8 } } };
const tumble: Variants = { rest: { rotate: 0 }, play: { rotate: [0, 200, 180, 360], transition: { duration: 0.8 } } };
const lift: Variants = { rest: { y: 0, rotate: 0 }, play: { y: [0, -3, -3, 0], rotate: [0, -14, -14, 0], transition: { duration: 0.6 } } };
const slip: Variants = { rest: { x: 0, y: 0 }, play: { x: [0, 3, 0], y: [0, 3, 0], transition: { duration: 0.5 } } };
const snap: Variants = { rest: { scale: 1 }, play: { scale: [1, 0.55, 1.15, 1], transition: { duration: 0.5 } } };
const flash: Variants = { rest: { pathLength: 1, opacity: 1 }, play: { pathLength: [0, 1], opacity: [0.4, 1], transition: { duration: 0.55 } } };

/** A button whose icon moves when you point at it, tap it, or first scroll to it. The last one is for phones, which have no pointer. */
export function IconButton({ icon, children, onClick, ...rest }: Omit<HTMLMotionProps<'button'>, 'children'> & { icon: React.ReactNode; children: React.ReactNode }) {
  const move = useAnimationControls();
  const play = () => { move.set('rest'); void move.start('play'); };
  return (
    <motion.button type="button" {...rest} initial="rest" animate={move} onHoverStart={play} viewport={{ once: true, amount: 1 }} onViewportEnter={play} onClick={e => { play(); onClick?.(e); }}>
      {icon}<span>{children}</span>
    </motion.button>
  );
}
export const HammerIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><motion.g variants={knock} style={{ transformOrigin: '5px 20px', transformBox: 'view-box' }}><g transform="rotate(40 12 12)"><path d="M12 9v12.500M7 3h8l3.500 3L15 9H7z" /></g></motion.g></svg>
);
export const DiceIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><motion.g variants={tumble} style={{ transformOrigin: '12px 12px', transformBox: 'view-box' }}><rect x="4" y="4" width="16" height="16" rx="4" /><path strokeWidth={3} d="M8.500 8.500v0M15.500 15.500v0M12 12v0" /></motion.g></svg>
);
export const BookmarkIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><motion.path variants={hop} style={{ transformOrigin: '12px 21px', transformBox: 'view-box' }} fill={on ? 'currentColor' : 'none'} d="M6.500 3.500h11v17L12 16.500l-5.500 4z" /></svg>
);
export const BinIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><path d="M6 8.500 7 20.500h10l1-12M10 12v5M14 12v5" /><motion.path variants={lift} style={{ transformOrigin: '5px 6px', transformBox: 'view-box' }} d="M4 6h16M9.500 6V3.500h5V6" /></svg>
);
export const CopyIcon = ({ done }: { done: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}>{done ? <motion.path d="m5 12.500 4.500 4.500L19 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35 }} /> : <><rect x="4" y="4" width="11" height="11" rx="2" /><motion.path variants={slip} d="M18.500 9H20v11H9v-1.500" /></>}</svg>
);
export const CheckIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><circle cx="12" cy="12" r="9" /><motion.path variants={snap} style={{ transformOrigin: '12px 12px', transformBox: 'view-box' }} d="m8 12.500 2.800 2.800 5.200-6" /></svg>
);

/** A small town house, whose door opens. */
export const HouseIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}>
    <path d="M3 11.500 12 3.500l9 8M5.500 9.500v11h13v-11M16 7.500V4h2.500v5.500" />
    <motion.path variants={open} style={{ transformOrigin: '9.500px 20.500px', transformBox: 'view-box' }} d="M9.500 20.500v-6.500h5v6.500" />
  </svg>
);
/** The museum in small, with light coming out of its open door. */
export const MuseumIcon = () => (
  <svg className="tiny-museum" viewBox="0 0 48 44" aria-hidden="true">
    <path className="beam" d="M20 38h8l10 6H10z" /><path d="M24 3 4 14.500V17h40v-2.500zM7 19h5v17H7zM15 19h4v17h-4zM29 19h4v17h-4zM36 19h5v17h-5zM4 37.500h15.500v3H4zM28.500 37.500H44v3H28.500z" /><path className="door" d="M20.500 38V24.500a3.500 3.500 0 0 1 7 0V38z" />
  </svg>
);
export const BulbIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}>
    <path d="M9.500 18.500h5M10.500 21.500h3M9.500 15.500c-1.500-1-2.500-2.600-2.500-4.500a5 5 0 0 1 10 0c0 1.900-1 3.500-2.500 4.500z" />
    <motion.path variants={rays} style={{ transformOrigin: '12px 11px', transformBox: 'view-box' }} d="M12 3V1.500M4 11H2.500M21.500 11H20M6.300 5.300l-1-1M17.700 5.300l1-1" />
  </svg>
);
export const FrameIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}>
    <motion.g variants={swing} style={{ transformOrigin: '12px 2.5px', transformBox: 'view-box' }}>
      <path d="M12 2.500 7 7.500M12 2.500l5 5M3.500 7.500h17v13h-17z" />
      <path d="m6.500 17.500 3.500-4 2.500 2.500 2-2 3 3.500" />
    </motion.g>
  </svg>
);
export const BoltIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><motion.path variants={flash} d="M13.500 2.500 5 13.500h6l-1 8 8.500-11.500h-6z" /></svg>
);
export const BrushIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><motion.path variants={swing} style={{ transformOrigin: '5px 20px', transformBox: 'view-box' }} d="M10 13.500 18.500 4a1.800 1.800 0 0 1 2.500 2.500L11.500 15M10 13.500c-2.500-.5-4.500 1-4.500 3.500 0 1.500-.8 2.500-2.500 3 4 1.500 8.500.5 8.500-5z" /></svg>
);
/** Its lid lifts. */
export const GiftIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><path d="M5 12v8.500h14V12M12 12v8.500" /><motion.path variants={lift} style={{ transformOrigin: '3.500px 12px', transformBox: 'view-box' }} d="M3.500 8h17v4h-17zM12 8c-1-3.500-3-5-4.500-4.500C5.500 4.200 6.500 7.500 12 8c5.500-.5 6.500-3.800 4.500-4.500C15 3 13 4.500 12 8z" /></svg>
);
export const SparkleIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><motion.path variants={rays} style={{ transformOrigin: '10px 13px', transformBox: 'view-box' }} d="M10 5.500c.8 4.700 2.800 6.700 7.500 7.500-4.700.8-6.700 2.800-7.500 7.500-.8-4.700-2.800-6.700-7.500-7.500 4.700-.8 6.700-2.800 7.500-7.500z" /><path d="M18.500 3v5M16 5.500h5" /></svg>
);
/** The tick draws itself when a step is done. */
export const Tick = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line} strokeWidth={3} className="tick">
    <motion.path d="m5.500 12.500 4.200 4.200 8.800-9.400" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ duration: 0.28, ease: 'easeOut' }} />
  </svg>
);
/** The strip above every idea: who made it, and what sort of thing it is. */
export const Marks = ({ idea }: { idea: Idea }) => (
  <div className="marks">{idea.ai ? <AiMark /> : idea.ai === false && <ExampleMark />}{idea.kind && KINDS[idea.kind] && <span className="kind">{KINDS[idea.kind].label}</span>}</div>
);
/** On the ready-made examples, which show when live AI cannot be reached. */
const ExampleMark = () => (
  <Tip tap text="This is a ready-made idea. It was written ahead of time with the help of AI, not live for you."><button type="button" className="made off"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="var(--off)" /><path d="m7.8 7.8 8.4 8.4m0-8.4-8.4 8.4" fill="none" stroke="var(--offon)" strokeWidth="2.6" strokeLinecap="round" /></svg>Not live AI</button></Tip>
);
const AiMark = () => (
  <Tip tap text="Claude, an AI, wrote this idea and draws its picture. Check anything that looks unsafe."><button type="button" className="made"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="var(--ai)" /><path d="M12 4.500l1.900 5.600 5.600 1.900-5.600 1.900L12 19.500l-1.900-5.600L4.500 12l5.600-1.900z" fill="var(--aion)" /></svg>Made by AI</button></Tip>
);
export const PrevIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><path d="m15 5-7 7 7 7" /></svg>;
export const NextIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" {...line}><path d="m9 5 7 7-7 7" /></svg>;
