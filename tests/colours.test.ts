import { describe, expect, it } from 'vitest';
import { BAD, COLOURS, OFF, WARN } from '../src/rooms/colours';

const lum = (c: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** Below this, words are hard to read for many people. */
const READ = 4.5;

describe.each(Object.entries(COLOURS))('the colours of %s', (_, p) => {
  it.each([['light', 0], ['dark', 1]] as const)('are easy to read in %s mode', (_mode, m) => {
    const pairs: [string, string, string][] = [
      ['words on a panel', p.ink[m], p.panel[m]], ['quiet words on a panel', p.soft[m], p.panel[m]], ['words on a soft box', p.ink[m], p.tint[m]], ['quiet words on a soft box', p.soft[m], p.tint[m]], ['words in a text box', p.ink[m], p.bg[m]], ['a hint in a text box', p.soft[m], p.bg[m]],
      ['big words and links on a panel', p.act[m], p.panel[m]], ['the main button', p.on[m], p.btn[m]], ['a chosen answer', p.pickon[m], p.pick[m]], ['a pressed button with an outline', p.pick[m], p.panel[m]], ['a warning on a panel', BAD[m], p.panel[m]], ['the badge on an example', OFF[m], p.panel[m]], ['a safety note on a panel', WARN[m], p.panel[m]], ['a safety note on a soft box', WARN[m], p.tint[m]],
    ];
    expect(pairs.filter(([, a, b]) => ratio(a, b) < READ).map(([what, a, b]) => `${what}: ${a} on ${b} is ${ratio(a, b).toFixed(2)}`)).toEqual([]);
  });
  it('are easy to read on the dark bars', () => {
    const night = '#' + p.night.split(' ').map(n => Number(n).toString(16).padStart(2, '0')).join('');
    const pairs: [string, string, string][] = [['the menu', p.barink, p.bar1], ['the menu, lower half', p.barink, p.bar2], ['the page you are on', p.onhot, p.hot1], ['the page you are on, lower half', p.onhot, p.hot2], ['the top bar', p.cream, night], ['a hint', p.onhot, p.cream], ['a link at the bottom', p.ring, p.bar2], ['a big title', p.title2, night], ['quiet words on a dark box', p.barink, night]];
    expect(pairs.filter(([, a, b]) => ratio(a, b) < READ).map(([what, a, b]) => `${what}: ${a} on ${b} is ${ratio(a, b).toFixed(2)}`)).toEqual([]);
  });
});
