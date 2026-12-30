import { describe, expect, it } from 'vitest';
import { ROOMS } from '../src/rooms';
import type { Synth } from '../src/rooms';

describe('The Workshop', () => {
  const { wood } = ROOMS;
  it('makes only sounds that a browser can play', () => {
    const heard: number[][] = [], s: Synth = { note: (...a) => { heard.push(a.map(Number)); }, brush: (...a) => { heard.push(a.map(Number)); }, whir: (...a) => { heard.push(a); } };
    for (const [name, make] of Object.entries(wood.noises)) { const n = heard.length; make(s, 2.3); expect(heard.length, name).toBeGreaterThan(n); }
    for (let i = 0; i < 20; i++) wood.murmur(s);
    for (const [hz, , , , late = 0] of heard) { expect(hz).toBeGreaterThan(0); expect(late).toBeGreaterThanOrEqual(0); }
    expect(heard.flat().every(Number.isFinite)).toBe(true);
  });
  it('draws the birdhouse piece by piece, for devices without 3D', () => {
    const pictures = [0, 1, 2, 3, 4, 5].map(wood.drawn); expect(new Set(pictures).size).toBe(6);
    expect(pictures.every(p => p.startsWith('<svg') && !p.includes('undefined') && !p.includes('NaN'))).toBe(true); expect(wood.outside.art).not.toContain('NaN');
  });
});
