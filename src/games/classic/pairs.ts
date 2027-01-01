// Memory Pairs. Each round deals new cards, and leaves less time to find them.
import { C, H, W, art, box, shuffle, text, timer, type Game } from '../kit';
import { GAMES } from '../list';
const N = 4, SX = 84, SY = 86, X = 12, Y = 36;
export const pairs: Game = k => {
  let round = 0, cards: { id: string; up: number; to: number; gone: boolean }[] = [], open: number[] = [], wait = 0, time = 0, all = 0, chain = 0; const mid = (i: number): [number, number] => [X + (i % N) * SX + SX / 2, Y + Math.floor(i / N) * SY + SY / 2];
  const deal = () => { const ids = shuffle(GAMES.map(g => g.id)).slice(0, 10); cards = shuffle([...ids, ...ids]).map(id => ({ id, up: 0, to: 0, gone: false })); all = time = Math.max(38, 75 - round * 8); open = []; k.s.slide(); }; deal();
  return {
    spots: () => cards.flatMap((c, i) => (c.gone ? [] : [mid(i)])),
    press(x, y) { const i = cards.findIndex((c, j) => { const [a, b] = mid(j); return !c.gone && !c.to && Math.abs(x - a) < SX / 2 && Math.abs(y - b) < SY / 2; }); if (i < 0 || open.length > 1) return; cards[i].to = 1; open.push(i); k.s.flip(); if (open.length > 1) wait = cards[open[0]].id === cards[i].id ? 0.32 : 0.8; },
    step(dt) {
      for (const c of cards) c.up += Math.sign(c.to - c.up) * Math.min(Math.abs(c.to - c.up), dt * 6); time -= dt; if (time < 10 && Math.floor(time) !== Math.floor(time + dt)) k.s.tick(); if (time < 0) { k.s.wrong(); k.over(`Round ${round + 1}`); return; }
      if (open.length < 2 || (wait -= dt) > 0) return; const [a, b] = open.map(i => cards[i]); open.forEach(i => { if (a.id === b.id) { const [x, y] = mid(i); k.burst(x, y, C.yellow, 10); } });
      if (a.id === b.id) { a.gone = b.gone = true; chain++; const [x, y] = mid(open[1]); k.add(20 + chain * 10, x, y); k.s.match(); k.s.good(chain); } else { a.to = b.to = 0; chain = 0; k.s.no(); } open = [];
      if (cards.every(c => c.gone)) { k.add(Math.ceil(time) * 5); round++; k.s.level(); k.say(`Round ${round + 1}`, W / 2, H / 2, C.cyan); deal(); }
    },
    draw(g) {
      timer(g, time / all, 10); cards.forEach((c, i) => { if (c.gone) return; const [x, y] = mid(i), w = Math.max(4, (SX - 10) * Math.abs(1 - 2 * c.up)), front = c.up > 0.5; box(g, x - w / 2, y - SY / 2 + 5, w, SY - 10, 9, front ? '#2c1f52' : C.purple); if (front) { g.save(); g.translate(x, y); g.scale(w / (SX - 10), 1); art(g, c.id, 0, 0, 50); g.restore(); } else if (w > 30) text(g, '?', x, y + 2, 34, '#ffffff66'); });
    },
  };
};
