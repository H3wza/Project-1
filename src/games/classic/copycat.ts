// Copycat Lights. The song gets one note longer every time, and a little faster.
import { C, H, W, art, dot, rnd, text, type Game } from '../kit';
const PADS = [[C.green, 329.6], [C.red, 392], [C.yellow, 523.3], [C.blue, 659.3]] as const, CX = W / 2, CY = 262, R = 158;
export const copycat: Game = k => {
  const song = [rnd(4)]; let at = 0, showing = true, clock = -0.7, lit = -1, glow = 0, end = 0; const long = () => Math.max(0.24, 0.56 - song.length * 0.022), mid = (i: number): [number, number] => [CX + (i % 2 ? 78 : -78), CY + (i > 1 ? 78 : -78)];
  const play = (i: number, len: number) => { lit = i; glow = len * 0.75; k.s.note(PADS[i][1], len + 0.15); };
  return {
    spots: () => [0, 1, 2, 3].map(mid),
    press(x, y) {
      if (showing || end || Math.hypot(x - CX, y - CY) > R + 12) return; const i = (x > CX ? 1 : 0) + (y > CY ? 2 : 0), [a, b] = mid(i);
      if (i !== song[at]) { end = 1; lit = song[at]; glow = 1; k.s.wrong(); k.shake(12); return; } play(i, 0.3); k.burst(a, b, PADS[i][0], 6); if (++at < song.length) return; k.add(10 * song.length, CX, CY); song.push(rnd(4)); at = 0; showing = true; clock = -0.95; if (song.length % 5 === 0) { k.s.level(); k.say(`${song.length} notes`, W / 2, 70, C.cyan); }
    },
    step(dt) { glow -= dt; if (glow < 0 && !end) lit = -1; if (end && (end -= dt) <= 0) { k.over(`${song.length - 1} notes`); return; } if (!showing || (clock += dt) < 0) return; clock -= long(); if (at < song.length) play(song[at++], long()); else { showing = false; at = 0; } },
    draw(g) {
      text(g, showing ? 'Watch and listen' : 'Your turn', W / 2, 40, 24, showing ? C.dim : C.yellow); text(g, `${song.length} notes`, W / 2, 68, 15, C.dim);
      PADS.forEach(([c], i) => { const on = lit === i, a = [Math.PI, 1.5 * Math.PI, 0.5 * Math.PI, 0][i]; g.globalAlpha = on ? 1 : 0.38; g.fillStyle = c; g.beginPath(); g.arc(CX + (i % 2 ? 5 : -5), CY + (i > 1 ? 5 : -5), R, a, a + Math.PI / 2); g.lineTo(CX + (i % 2 ? 5 : -5), CY + (i > 1 ? 5 : -5)); g.fill(); if (on) { g.globalAlpha = 0.5; dot(g, ...mid(i), 34, C.white); } g.globalAlpha = 1; });
      dot(g, CX, CY, 52, C.bg); art(g, 'cat', CX, CY - 2, 54); for (let i = 0; i < Math.min(16, song.length); i++) dot(g, W / 2 + (i - (Math.min(16, song.length) - 1) / 2) * 17, H - 26, 5, !showing && i < at ? C.green : C.line);
    },
  };
};
