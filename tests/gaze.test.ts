import { describe, expect, it } from 'vitest';
import { createGaze, SIDE, UP } from '../src/three/gaze';

const run = (g: ReturnType<typeof createGaze>, s: number) => { for (let i = 0; i < s * 60; i++) g.step(1 / 60); };

describe('looking around by dragging', () => {
  it('follows the hand almost at once', () => { const g = createGaze(); g.hold(true); g.turn(0.5, 0.1); run(g, 0.2); expect(g.yaw).toBeCloseTo(0.5, 1); expect(g.pitch).toBeCloseTo(0.1, 1); });
  it('stops at the edge, and comes back from it without a dead stretch', () => { const g = createGaze(); g.hold(true); g.turn(9, 9); run(g, 1); expect(g.yaw).toBeCloseTo(SIDE, 2); expect(g.pitch).toBeCloseTo(UP, 2); g.turn(-0.3, 0); run(g, 1); expect(g.yaw).toBeCloseTo(SIDE - 0.3, 2); });
  it('stays where it was let go when the hand was still', () => { const g = createGaze(); g.hold(true); g.turn(0.4, 0); run(g, 1); g.hold(false); run(g, 2); expect(g.yaw).toBeCloseTo(0.4, 2); });
  it('glides on a little after a quick swing', () => { const g = createGaze(); g.hold(true); for (let i = 0; i < 12; i++) { g.turn(0.04, 0); g.step(1 / 60); } const at = g.yaw; g.hold(false); run(g, 2); expect(g.yaw).toBeGreaterThan(at + 0.05); expect(g.yaw).toBeLessThan(at + 0.51); });
  it('looks straight ahead again', () => { const g = createGaze(); g.hold(true); g.turn(1, 0.2); run(g, 1); g.centre(); run(g, 5); expect([g.yaw, g.pitch]).toEqual([0, 0]); });
  it('is there at once when nothing may move', () => { const g = createGaze(); g.hold(true); g.turn(1, 0); g.step(-1); expect(g.yaw).toBe(1); });
});
