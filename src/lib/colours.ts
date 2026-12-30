// The colours of the buttons, panels and words change with the place you are in. What they are is in src/rooms/colours.ts.
// They change while the light of a doorway fills the screen, so nothing jumps. Warnings and safety notes keep one colour everywhere.
import { COLOURS } from '../rooms/colours';
import type { Palette, Two } from '../rooms';
import { calm, route, spot } from './nav';
import { around, stage } from './stage';

const css = (p: Palette) => Object.entries(p).map(([k, v]: [string, string | Two]) => [`--${k}`, typeof v === 'string' ? v : `light-dark(${v[0]},${v[1]})`] as const);
let worn: Palette | null = null, timer = 0;
/** Puts on the colours of the place on screen. Before there is one, it is the place that the page belongs to. */
export function dress() {
  const at = around.get() || (stage.get() === 'wait' ? spot(route.get()) : 'street'), next = COLOURS[at], root = document.documentElement; if (next === worn) return;
  // Under the light of a door nobody sees the change. Anywhere else the colours melt into each other.
  if (worn && !calm.matches) { root.dataset.fading = ''; clearTimeout(timer); timer = window.setTimeout(() => { delete root.dataset.fading; }, 700); }
  worn = next; for (const [k, v] of css(next)) root.style.setProperty(k, v);
}
export function startColours() { dress(); around.follow(dress); route.follow(dress); }
