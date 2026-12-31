// Light, Dark or like the device: three small buttons in one glass pill.
import { motion } from 'motion/react';
import { look, setLook, type Look } from '../lib/theme';

const ICONS: Record<Look, React.ReactNode> = {
  light: <><circle cx="12" cy="12" r="4.200" fill="currentColor" /><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400" /></>,
  dark: <path fill="currentColor" d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" />,
  system: <><circle cx="12" cy="12" r="8.500" /><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor" /></>,
};
const NAMES: [Look, string][] = [['light', 'Light'], ['dark', 'Dark'], ['system', 'Like your device']];
export function ThemeMenu() {
  const now = look.use(), next = NAMES[(NAMES.findIndex(n => n[0] === now) + 1) % 3][0], pic = (l: Look) => <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[l]}</svg>;
  return <>
    <div className="theme glass" role="group" aria-label="Light or dark">{NAMES.map(([l, name]) => <button key={l} type="button" aria-pressed={l === now} aria-label={name} title={name} onClick={() => setLook(l)}>{l === now && <motion.i layoutId="theme" className="blob" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}{pic(l)}</button>)}</div>
    <button type="button" className="theme-one glass" aria-label={`${NAMES.find(n => n[0] === now)![1]}. Press to change`} onClick={() => setLook(next)}>{pic(now)}</button>
  </>;
}
