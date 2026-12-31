import type { Size } from '../../shared/types';

// Time taken sets the base, difficulty adds to it, and a photo adds a little extra.
const TIME_POINTS: Record<Size, number> = { 1: 20, 2: 50, 3: 120 };
const HARD_EXTRA: Record<Size, number> = { 1: 0, 2: 0.5, 3: 1 };
export const PHOTO_POINTS = 10;
export const HARD: Record<Size, string> = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };

export function pointsFor(time: Size, hard: Size, photo: boolean) {
  const base = TIME_POINTS[time], extra = Math.round(base * HARD_EXTRA[hard]), pic = photo ? PHOTO_POINTS : 0;
  return { base, extra, pic, total: base + extra + pic };
}

export const RANKS = [{ at: 0, name: 'Beginner' }, { at: 20, name: 'Maker' }, { at: 100, name: 'Skilled maker' }, { at: 250, name: 'Craftsperson' }, { at: 500, name: 'Expert' }, { at: 1000, name: 'Master' }];
export const rankOf = (points: number) => RANKS.reduce((n, r, i) => (points >= r.at ? i : n), 0);
