// Turning your head by dragging. The room sticks to the hand while it drags, glides on a little when it lets go, and turns back gently when you walk on.

/** How far you can turn, in radians: to each side, and up or down. */
export const SIDE = 1.9, UP = 0.45;
const within = (v: number, most: number) => Math.max(-most, Math.min(most, v));

export function createGaze() {
  let toYaw = 0, toPitch = 0, speed = 0, tilt = 0, rate = 7;
  const g = {
    /** How far the head is turned now: to the left, and up. */
    yaw: 0, pitch: 0, held: false,
    /** Turns by this much, in radians. */
    turn(yaw: number, pitch: number) { toYaw = within(toYaw + yaw, SIDE); toPitch = within(toPitch + pitch, UP); },
    hold(on: boolean) {
      if (on === g.held) return; g.held = on; rate = on ? 24 : 7;
      if (on) { toYaw = g.yaw; toPitch = g.pitch; } else g.turn(within(speed * 0.14, 0.5), within(tilt * 0.14, 0.2)); // a quick swing glides on
      speed = tilt = 0;
    },
    /** Looks straight ahead again. */
    centre() { toYaw = toPitch = speed = tilt = 0; g.held = false; rate = 3; },
    /** The next picture. With less than zero seconds it is there at once. */
    step(dt: number) {
      const k = dt < 0 ? 1 : 1 - Math.exp(-dt * rate), y = (toYaw - g.yaw) * k, p = (toPitch - g.pitch) * k; g.yaw += y; g.pitch += p;
      if (g.held && dt > 0) { const s = Math.min(1, dt * 14); speed += (y / dt - speed) * s; tilt += (p / dt - tilt) * s; }
      if (!g.held && Math.abs(toYaw - g.yaw) + Math.abs(toPitch - g.pitch) < 0.0005) { g.yaw = toYaw; g.pitch = toPitch; }
    },
    /** Straight ahead at once, for coming into a place. */
    reset() { g.centre(); g.yaw = g.pitch = 0; },
  };
  return g;
}
