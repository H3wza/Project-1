// Adapted from Skiper UI, skiper26 "Theme toggle btn" (free version, https://skiper-ui.com).
// Changed from two states to three (System, Light, Dark), with the choice written next to the dial.
import { motion } from 'motion/react';
import { LOOKS, look, setLook, type Look } from '../lib/theme';
import { Tip } from './Tip';

const WORD: Record<Look, string> = { system: 'System', light: 'Light', dark: 'Dark' };
const TURN: Record<Look, number> = { system: 90, light: 0, dark: 180 };

export function ThemeToggle() {
  const now = look.use(), next = LOOKS[(LOOKS.indexOf(now) + 1) % LOOKS.length];
  return (
    <Tip text={now === 'system' ? 'Following your device. Press for Light' : `Press for ${WORD[next]}`}>
      <button type="button" className="look" onClick={() => setLook(next)} aria-label={`Theme: ${WORD[now]}. Switch to ${WORD[next]}`}>
        <svg viewBox="0 0 240 240" aria-hidden="true">
          <motion.g initial={false} animate={{ rotate: -TURN[now] }} transition={{ ease: 'easeInOut', duration: 0.5 }} style={{ transformOrigin: '120px 120px', transformBox: 'view-box' }}>
            <path d="M120 67.5C149.25 67.5 172.5 90.75 172.5 120C172.5 149.25 149.25 172.5 120 172.5" fill="currentColor" />
          </motion.g>
          <motion.path initial={false} animate={{ rotate: TURN[now] }} transition={{ ease: 'easeInOut', duration: 0.5 }} style={{ transformOrigin: '120px 120px', transformBox: 'view-box' }}
            d="M120 3.75C55.5 3.75 3.75 55.5 3.75 120C3.75 184.5 55.5 236.25 120 236.25C184.5 236.25 236.25 184.5 236.25 120C236.25 55.5 184.5 3.75 120 3.75ZM120 214.5V172.5C90.75 172.5 67.5 149.25 67.5 120C67.5 90.75 90.75 67.5 120 67.5V25.5C172.5 25.5 214.5 67.5 214.5 120C214.5 172.5 172.5 214.5 120 214.5Z" fill="currentColor" />
        </svg>
        <span aria-hidden="true">{WORD[now]}</span>
      </button>
    </Tip>
  );
}
