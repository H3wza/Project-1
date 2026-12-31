import type { Size, Time } from '../../shared/types';

// Time taken sets the base, difficulty adds to it, and a photo adds a little extra.
const TIME_POINTS: Record<Time, number> = { 0: 10, 1: 20, 2: 50, 3: 120 };
const HARD_EXTRA: Record<Size, number> = { 1: 0, 2: 0.5, 3: 1 };
export const PHOTO_POINTS = 10;
export const HARD: Record<Size, string> = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };

export function pointsFor(time: Time, hard: Size, photo: boolean) {
  const base = TIME_POINTS[time], extra = Math.round(base * HARD_EXTRA[hard]), pic = photo ? PHOTO_POINTS : 0;
  return { base, extra, pic, total: base + extra + pic };
}

/** Each rank makes the fire bigger and adds its gift to the lodge drawing in scene.ts. */
export const RANKS = [
  { at: 0, name: 'Glowing embers', gift: '' },
  { at: 20, name: 'First flame', gift: 'a hanging lantern' },
  { at: 100, name: 'Steady fire', gift: 'a woven rug' },
  { at: 250, name: 'Warm hearth', gift: 'a potted fir' },
  { at: 500, name: 'Bright blaze', gift: 'string lights' },
  { at: 1000, name: 'Roaring fire', gift: 'a sleeping cat' },
];
/** "a hanging lantern and a woven rug", for everything unlocked between two ranks. */
export const giftsBetween = (from: number, to: number) => RANKS.slice(from + 1, to + 1).map(r => r.gift).join(', ').replace(/, ([^,]*)$/, ' and $1');
export const rankOf = (points: number) => RANKS.reduce((n, r, i) => (points >= r.at ? i : n), 0);
