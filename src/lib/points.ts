import type { Size } from '../../shared/types';

// Time taken sets the base, difficulty adds to it, and a photo adds a little extra.
const TIME_POINTS: Record<Size, number> = { 1: 20, 2: 50, 3: 120 };
const HARD_EXTRA: Record<Size, number> = { 1: 0, 2: 0.5, 3: 1 };
export const PHOTO_POINTS = 10;
export const HARD: Record<Size, string> = { 1: 'Easier than I thought', 2: 'About right', 3: 'Really hard' };

export function pointsFor(time: Size, hard: Size, photo: boolean) {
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
export const rankOf = (points: number) => RANKS.reduce((n, r, i) => (points >= r.at ? i : n), 0);
