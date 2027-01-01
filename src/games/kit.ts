// What every game in the secret arcade is made with. A game is one function: it gets this kit, and gives back what it does each moment and how it looks.
// Every game is drawn on a screen of 360 by 480, which is then made as big as fits. The runner (runner.ts) looks after keys, fingers, sparks and shaking.
import { ART, PAINT } from './art';
import type { Sounds } from './sounds';

export const W = 360, H = 480;
export type Ctx = CanvasRenderingContext2D;
export type Dir = 'left' | 'right' | 'up' | 'down';
export type Game = (k: Kit) => Play;

export interface Kit {
  s: Sounds;
  /** What is held down now: left, right, up, down, go. */
  keys: Set<string>;
  /** Where the finger, the mouse or the keyboard's own pointer is. */
  at: { x: number; y: number; down: boolean };
  /** More points. With a place, the number floats up from there. */
  add(points: number, x?: number, y?: number): void;
  points(): number;
  /** The game has ended. `note` is one short line about how. */
  over(note?: string): void;
  burst(x: number, y: number, colour: string, many?: number): void;
  shake(size?: number): void;
  say(words: string, x: number, y: number, colour?: string): void;
}
export interface Play {
  /** `dt` is in seconds, and never more than 1/30. */
  step?(dt: number): void;
  draw(g: Ctx): void;
  /** An arrow key, or a swipe. A swipe that goes on gives one more for every finger's width. */
  dir?(d: Dir, touch: boolean): void;
  /** The space bar. Without `press`, a finger or the mouse does this too. */
  go?(): void;
  /** The space bar is let go. Without `lift`, a finger or the mouse does this too. */
  letgo?(): void;
  press?(x: number, y: number): void;
  move?(x: number, y: number, down: boolean): void;
  lift?(x: number, y: number): void;
  /** A short press that was not a swipe. */
  tap?(x: number, y: number): void;
  /** Any key, before the others see it. True when the game used it. */
  type?(key: string): boolean;
  /** The middle of everything that can be pressed. The arrow keys then walk from one to the next, and the space bar presses it. */
  spots?(): [number, number][];
  /** The arrow keys move a pointer, and the space bar presses with it. */
  aim?: boolean;
}

export const C = { bg: '#130c26', deep: '#0c0719', cell: '#21163d', line: '#3b2a66', dim: '#8d7fb5', white: '#f8f3ff', pink: '#ff5fa8', cyan: '#4fe0ff', yellow: '#ffd84a', green: '#5fe08a', orange: '#ff9a4a', purple: '#a07bff', red: '#ff5560', blue: '#5b8cff', brown: '#a8714a' };
export const RAINBOW = [C.red, C.orange, C.yellow, C.green, C.cyan, C.blue, C.purple, C.pink];
export const STEP: Record<Dir, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
export const DIRS: Dir[] = ['up', 'right', 'down', 'left'];
export const back = (d: Dir): Dir => DIRS[(DIRS.indexOf(d) + 2) % 4];

export const rnd = (n: number) => Math.floor(Math.random() * n);
export const between = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(list: readonly T[]): T => list[rnd(list.length)];
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function shuffle<T>(list: T[]): T[] { for (let i = list.length; i-- > 1;) { const j = rnd(i + 1); [list[i], list[j]] = [list[j], list[i]]; } return list; }
export const grid = <T>(rows: number, cols: number, of: (r: number, c: number) => T): T[][] => Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => of(r, c)));

export function box(g: Ctx, x: number, y: number, w: number, h: number, r: number, colour: string) { g.fillStyle = colour; g.beginPath(); g.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); g.fill(); }
export function dot(g: Ctx, x: number, y: number, r: number, colour: string) { g.fillStyle = colour; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); }
export function ring(g: Ctx, x: number, y: number, r: number, colour: string, w = 2) { g.strokeStyle = colour; g.lineWidth = w; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.stroke(); }
export function line(g: Ctx, points: number[][], colour: string, w = 3) { g.strokeStyle = colour; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
export function shape(g: Ctx, points: number[][], colour: string) { g.fillStyle = colour; g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
export function text(g: Ctx, words: string | number, x: number, y: number, size: number, colour = C.white, align: CanvasTextAlign = 'center') { g.font = `700 ${size}px "Familjen Grotesk",Figtree,sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = colour; g.fillText(String(words), x, y); }
/** A small pixel picture from art.ts, with its middle here. */
export function art(g: Ctx, id: string, x: number, y: number, size: number) {
  const rows = ART[id]; if (!rows) return; const n = rows.length, p = size / n;
  rows.forEach((row, r) => { for (let c = 0; c < n;) { const q = row[c]; let to = c + 1; while (to < n && row[to] === q) to++; if (PAINT[q]) { g.fillStyle = PAINT[q]; g.fillRect(x - size / 2 + c * p, y - size / 2 + r * p, (to - c) * p + 0.3, p + 0.3); } c = to; } });
}
/** Small hearts at the top right, for the tries that are left. */
export function hearts(g: Ctx, n: number, x = W - 16, y = 16) { for (let i = 0; i < n; i++) art(g, 'heart', x - i * 21, y, 16); }
/** A button inside the screen. */
export function button(g: Ctx, words: string, x: number, y: number, w: number, h: number, on = true) { box(g, x - w / 2, y - h / 2, w, h, 10, on ? C.line : C.cell); text(g, words, x, y + 1, 16, on ? C.white : C.dim); }
export const inside = (px: number, py: number, x: number, y: number, w: number, h: number) => Math.abs(px - x) <= w / 2 && Math.abs(py - y) <= h / 2;
/** How much time is left, as a bar along the top. */
export function timer(g: Ctx, share: number, y = 4) { box(g, 8, y, W - 16, 6, 3, C.cell); box(g, 8, y, (W - 16) * clamp(share, 0, 1), 6, 3, share < 0.25 ? C.red : C.cyan); }
