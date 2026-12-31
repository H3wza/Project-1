// One small button that goes from dark to light to like the device.
import { look, setLook, type Look } from '../lib/theme';
import { Tip } from './Tip';

const ICONS: Record<Look, React.ReactNode> = {
  light: <><circle cx="12" cy="12" r="4.200" fill="currentColor" /><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400" /></>,
  dark: <path fill="currentColor" d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" />,
  system: <><circle cx="12" cy="12" r="8.500" /><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor" /></>,
};
const NAMES: [Look, string][] = [['dark', 'Dark'], ['light', 'Light'], ['system', 'Like your device']];
export function ThemeMenu() {
  const now = look.use(), i = NAMES.findIndex(n => n[0] === now), text = `Colours: ${NAMES[i][1].toLowerCase()}. Click to change`;
  return <Tip text={text}><button type="button" className="sound" aria-label={text} onClick={() => setLook(NAMES[(i + 1) % 3][0])}><svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[now]}</svg></button></Tip>;
}
