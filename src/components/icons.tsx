// Our own small icons. They move once when their button is hovered or chosen.
import { motion, type Variants } from 'motion/react';
import type { Idea } from '../../shared/types';
import { KINDS } from '../../shared/words';

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const flicker: Variants = { rest: { scaleY: 1, scaleX: 1 }, play: { scaleY: [1, 1.16, 0.94, 1.06, 1], scaleX: [1, 0.92, 1.05, 0.98, 1], transition: { duration: 0.7 } } };
const rays: Variants = { rest: { opacity: 1, scale: 1 }, play: { opacity: [0, 1], scale: [0.6, 1.1, 1], transition: { duration: 0.5 } } };
const swing: Variants = { rest: { rotate: 0 }, play: { rotate: [0, -9, 7, -4, 0], transition: { duration: 0.8 } } };

export const FlameIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}>
    <motion.g variants={flicker} style={{ transformOrigin: '12px 21px', transformBox: 'view-box' }}>
      <path d="M12 21c-4.500 0-7-2.800-7-6.500C5 11 7.500 9.500 8 6c1.800.9 2.800 2.300 3 4 1.500-1.800 1.900-4 1.300-7C16.500 5 19 9 19 14c0 4.200-2.800 7-7 7z" />
      <path d="M12 21c-1.700 0-2.700-1.200-2.700-2.700 0-1.600 1.200-2.400 1.900-3.800 1.700.7 3.400 2 3.400 3.900 0 1.500-1 2.600-2.600 2.600z" />
    </motion.g>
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
/** The tick draws itself when a step is done. */
export const Tick = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line} strokeWidth={3} className="tick">
    <motion.path d="m5.500 12.500 4.200 4.200 8.800-9.400" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ duration: 0.28, ease: 'easeOut' }} />
  </svg>
);
/** The strip above every idea: who made it, and what sort of thing it is. */
export const Marks = ({ idea }: { idea: Idea }) => (
  <div className="marks">{idea.ai && <AiMark />}{idea.kind && <p className="kind">{KINDS[idea.kind]?.label}</p>}</div>
);
const AiMark = () => (
  <p className="made"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="var(--ai)" /><path d="M12 4.500l1.900 5.600 5.600 1.900-5.600 1.900L12 19.500l-1.900-5.600L4.500 12l5.600-1.900z" fill="var(--aion)" /></svg>Made by AI</p>
);
