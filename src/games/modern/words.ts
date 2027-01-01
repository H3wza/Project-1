// Word Guess. Any five letters count as a try, so nobody is told that a real word does not exist.
import { C, W, box, inside, shuffle, text, type Game } from '../kit';
export const LIST = 'apple beach bench berry blade blaze board brain brave bread brick brush build cabin candy chain chair chalk charm chest clean clock cloud coast craft crane cream crown curve dance dream drill earth eagle ember fence field flame flash floor flour flute frame fresh frost fruit ghost giant glass globe glove grain grape grass green guide happy heart honey horse house ideas ivory jelly jewel juice knife kneel laser latch lemon light linen magic maple medal metal minor model money moose motor mouse movie music night noise north ocean olive orbit paint paper party pearl phone photo piano pilot plane plank plant plate point power prize puppy queen quick quilt radio raven river robin robot rocky ruler sauce scale scarf scene scout screw shape shark sheep shelf shine shirt shore skirt sleep slide smile smoke snake solar sound space spark spice spoon sport squad stage stamp stand steam steel stick stone storm straw sugar swing table teddy tiger toast tooth torch towel tower track train treat truck tulip twist uncle vault video violet wagon watch water whale wheat wheel white width world wrist yacht young zebra'.split(' ').filter(w => w.length === 5);
/** 2: the right place. 1: somewhere else in the word. 0: not in it. */
export function judge(guess: string, word: string) { const out = Array(5).fill(0), left = [...word]; for (let i = 0; i < 5; i++) if (guess[i] === word[i]) { out[i] = 2; left[i] = ''; } for (let i = 0; i < 5; i++) if (!out[i]) { const j = left.indexOf(guess[i]); if (j >= 0) { out[i] = 1; left[j] = ''; } } return out as number[]; }
const KEYS = ['qwertyuiop', 'asdfghjkl', '<zxcvbnm>'], TINT = ['#4a4069', '#c9971f', '#2f9d5c'], S = 46, KH = 43;
export const words: Game = k => {
  const deck = shuffle([...LIST]); let word = deck.pop()!, tries: string[] = [], marks: number[][] = [], now = '', show = 1, wait = 0, solved = 0, shiver = 0; const known: Record<string, number> = {};
  const keys = KEYS.flatMap((row, r) => { const all = [...row], wide = (c: string) => (c === '<' || c === '>' ? 50 : 33), sum = all.reduce((a, c) => a + wide(c) + 2, -2); let x = (W - sum) / 2; return all.map(c => { const w = wide(c), o = { c, x: x + w / 2, y: 346 + r * (KH + 3), w }; x += w + 2; return o; }); });
  const send = (c: string) => {
    if (wait || show < 1) return; if (c === '<') { if (now) { now = now.slice(0, -1); k.s.move(); } return; } if (c !== '>') { if (now.length < 5) { now += c; k.s.tap(); } return; } if (now.length < 5) { shiver = 0.3; k.s.no(); return; }
    const m = judge(now, word); tries.push(now); marks.push(m); show = 0; [...now].forEach((q, i) => { known[q] = Math.max(known[q] ?? 0, m[i]); }); now = '';
  };
  return {
    press(x, y) { const o = keys.find(q => inside(x, y, q.x, q.y, q.w + 2, KH + 3)); if (o) send(o.c); },
    type(key) { const c = key.toLowerCase(); if (key === 'Enter') send('>'); else if (key === 'Backspace') send('<'); else if (/^[a-z]$/.test(c)) send(c); else return false; return true; },
    step(dt) {
      shiver -= dt; if (wait > 0) { if ((wait -= dt) > 0) return; wait = 0; if (tries.at(-1) !== word) { k.over(`The word was ${word.toUpperCase()}`); return; } solved++; word = deck.pop() ?? 'spark'; tries = []; marks = []; for (const q of Object.keys(known)) delete known[q]; return; }
      if (show >= 1) return; const was = Math.floor(show * 5); show = Math.min(1, show + dt * 1.1); const i = Math.floor(show * 5); if (i !== was && i <= 5) [k.s.no, k.s.pop, k.s.good][marks.at(-1)![i - 1]]?.(i); if (show < 1) return;
      if (tries.at(-1) === word) { const p = (7 - tries.length) * 20; k.add(p, W / 2, 24 + tries.length * S); k.s.level(); k.burst(W / 2, tries.length * S, C.green, 30); wait = 1.4; } else if (tries.length > 5) { k.s.wrong(); wait = 1.2; }
    },
    draw(g) {
      for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) { const last = r === tries.length - 1 && show < 1, k2 = last ? show * 5 - c : 1, open = r < tries.length && k2 > 0.5, x = W / 2 + (c - 2) * (S + 4) + (r === tries.length && shiver > 0 ? Math.sin(shiver * 60) * 4 : 0), y = 32 + r * (S + 3), h = last && k2 > 0 && k2 < 1 ? Math.abs(1 - 2 * k2) * S : S, q = r < tries.length ? tries[r][c] : r === tries.length ? now[c] ?? '' : ''; box(g, x - S / 2, y - h / 2, S, h, 7, open ? TINT[marks[r][c]] : C.cell); if (!open) { g.strokeStyle = q ? C.dim : C.line; g.lineWidth = 2; g.strokeRect(x - S / 2 + 1, y - h / 2 + 1, S - 2, h - 2); } if (q && h > 20) text(g, q.toUpperCase(), x, y + 2, 27); }
      for (const o of keys) { const v = show < 1 && tries.at(-1)?.includes(o.c) ? undefined : known[o.c]; box(g, o.x - o.w / 2, o.y - KH / 2, o.w, KH, 6, v === undefined ? C.line : v ? TINT[v] : '#1d1433'); text(g, o.c === '<' ? '⌫' : o.c === '>' ? 'Enter' : o.c.toUpperCase(), o.x, o.y + 1, o.c === '>' ? 14 : 18, v === 0 ? C.dim : C.white); }
      if (solved) text(g, solved, 22, 24, 18, C.dim);
    },
  };
};
