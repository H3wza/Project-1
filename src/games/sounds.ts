// All the sounds of the secret arcade. Every one is made in code from a few notes and some noise, so there are no sound files.
export type Voice = { ctx: AudioContext; out: AudioNode; hush: AudioBuffer };
type Wave = OscillatorType;

export function makeSounds(voice: () => Voice | null) {
  /** One note that slides from `hz` to `to`. */
  const tone = (wave: Wave, hz: number, to: number, size: number, len: number, late = 0) => {
    const v = voice(); if (!v) return; const o = v.ctx.createOscillator(), g = v.ctx.createGain(), t = v.ctx.currentTime + late; o.type = wave;
    o.frequency.setValueAtTime(Math.max(20, hz), t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(size, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(v.out); o.start(t); o.stop(t + len + 0.02);
  };
  /** A rush of air: what it is filtered to at the start and at the end. */
  const air = (hz: number, to: number, size: number, len: number, late = 0, kind: BiquadFilterType = 'bandpass') => {
    const v = voice(); if (!v) return; const n = v.ctx.createBufferSource(), f = v.ctx.createBiquadFilter(), g = v.ctx.createGain(), t = v.ctx.currentTime + late; n.buffer = v.hush; n.loop = true; f.type = kind; f.Q.value = 0.8;
    f.frequency.setValueAtTime(hz, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(size, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len); n.connect(f).connect(g).connect(v.out); n.start(t, Math.random()); n.stop(t + len + 0.02);
  };
  /** Several notes, one after another. */
  const tune = (wave: Wave, notes: number[], each: number, size: number, len = each * 1.4) => notes.forEach((n, i) => { if (n) tone(wave, n, n, size, len, i * each); });
  const up = (n: number) => 2 ** (n / 12), SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], step = (n: number, base = 392) => base * up(SCALE[Math.min(SCALE.length - 1, Math.max(0, Math.round(n)))]);
  return {
    // the arcade itself
    coin: () => { tone('square', 988, 988, 0.05, 0.08); tone('square', 1319, 1319, 0.05, 0.4, 0.08); }, start: () => tune('square', [392, 523, 659, 784], 0.075, 0.045), hover: () => tone('square', 660, 700, 0.012, 0.03), chosen: () => { tone('square', 440, 660, 0.04, 0.09); },
    lose: () => { tune('triangle', [392, 370, 349, 262], 0.15, 0.16, 0.26); air(500, 90, 0.08, 0.6, 0.4, 'lowpass'); }, best: () => { tune('square', [523, 659, 784, 1047, 784, 1047, 1319], 0.09, 0.05, 0.18); tune('triangle', [262, 330, 392, 523], 0.16, 0.12); },
    pause: () => tune('triangle', [523, 392], 0.08, 0.1), resume: () => tune('triangle', [392, 523], 0.08, 0.1), unlock: () => { tune('sine', [330, 415, 494, 659, 831, 988], 0.09, 0.07, 0.5); air(2400, 6000, 0.02, 0.8); }, knock: () => { for (const t of [0, 0.16, 0.42]) { tone('sine', 170, 90, 0.2, 0.08, t); air(700, 300, 0.06, 0.04, t); } },
    /** Far away in the room, someone else seems to be playing. */
    far: (n: number) => { const base = 520 + n * 60; if (n % 3 === 0) tune('square', [base, base * 1.25, base * 1.5], 0.09, 0.006); else if (n % 3 === 1) tone('sawtooth', base * 1.6, base * 0.4, 0.006, 0.3); else tune('triangle', [base, base, 0, base * 1.33], 0.11, 0.014); },
    // small ones
    tick: () => tone('square', 900, 700, 0.018, 0.025), tap: () => tone('triangle', 520, 340, 0.09, 0.05), move: () => tone('square', 230, 210, 0.022, 0.03), turn: () => tone('square', 420, 560, 0.028, 0.045), no: () => tone('square', 150, 120, 0.05, 0.13), step: () => air(420, 200, 0.05, 0.05, 0, 'lowpass'),
    // good things. `n` makes it higher
    eat: (n = 0) => { tone('square', step(n) * 0.75, step(n) * 1.5, 0.045, 0.08); air(1500, 700, 0.03, 0.04); }, gold: () => tune('square', [784, 988, 1319, 1568], 0.05, 0.04, 0.14), good: (n = 0) => { tone('triangle', step(n), step(n), 0.13, 0.16); tone('triangle', step(n) * 1.5, step(n) * 1.5, 0.09, 0.24, 0.06); }, perfect: (n = 0) => { [1, 1.25, 1.5, 2].forEach((m, i) => tone('sine', step(n) * m, step(n) * m, 0.07, 0.5, i * 0.045)); },
    level: () => { tune('square', [523, 659, 784, 1047], 0.08, 0.045, 0.16); tone('triangle', 262, 523, 0.12, 0.34); }, power: () => { tone('sawtooth', 220, 880, 0.035, 0.32); tone('square', 440, 1760, 0.02, 0.32); }, pop: (n = 0) => tone('sine', step(n) * 0.8, step(n) * 1.9, 0.13, 0.07), match: () => tune('triangle', [659, 880], 0.08, 0.12, 0.22),
    // bad things
    wrong: () => { tone('sawtooth', 160, 110, 0.05, 0.22); tone('sawtooth', 169, 113, 0.05, 0.22); }, hurt: () => { tone('square', 340, 70, 0.06, 0.28); air(1200, 200, 0.1, 0.2, 0, 'lowpass'); }, boom: () => { air(1400, 60, 0.3, 0.5, 0, 'lowpass'); tone('sine', 130, 34, 0.3, 0.4); }, pow: () => { air(2200, 200, 0.12, 0.18, 0, 'lowpass'); tone('square', 260, 60, 0.04, 0.16); },
    // blocks, balls and bricks
    land: () => { tone('sine', 150, 60, 0.22, 0.09); air(500, 200, 0.06, 0.05, 0, 'lowpass'); }, slam: () => { tone('sine', 210, 45, 0.3, 0.13); air(900, 150, 0.12, 0.09, 0, 'lowpass'); }, lines: (n: number) => { for (let i = 0; i < 3 + n * 2; i++) tone('square', 330 * up(i * 3), 330 * up(i * 3 + 1), 0.035, 0.09, i * 0.04); if (n > 3) air(800, 5000, 0.08, 0.5); }, paddle: () => tone('square', 290, 290, 0.045, 0.06), wall: () => tone('square', 196, 196, 0.03, 0.05), brick: (n = 0) => { tone('square', step(n), step(n) * 0.8, 0.04, 0.07); air(3000, 1500, 0.025, 0.03); }, flip: () => air(1200, 3400, 0.04, 0.09), slide: () => air(500, 1500, 0.05, 0.1), merge: (n: number) => { tone('triangle', 150 * up(n * 2), 220 * up(n * 2), 0.15, 0.13); tone('sine', 300 * up(n * 2), 440 * up(n * 2), 0.06, 0.18, 0.03); },
    // flying and jumping
    shoot: () => { tone('square', 1250, 260, 0.022, 0.11); }, enemy: () => tone('sawtooth', 420, 130, 0.022, 0.16), march: (n: number) => tone('square', [98, 87, 82, 78][n % 4], 60, 0.06, 0.09), flap: () => { air(700, 1700, 0.09, 0.09); tone('sine', 380, 560, 0.05, 0.08); }, jump: () => tone('square', 260, 620, 0.032, 0.13), spring: () => { for (let i = 0; i < 4; i++) tone('triangle', 300 * up(i * 5), 500 * up(i * 5), 0.09, 0.08, i * 0.045); }, crack: () => { air(3200, 700, 0.1, 0.12); tone('square', 180, 80, 0.03, 0.1); }, whoosh: () => air(400, 2600, 0.1, 0.22), hop: () => tone('triangle', 330, 520, 0.12, 0.07), horn: () => { tone('sawtooth', 370, 365, 0.022, 0.24); tone('sawtooth', 466, 460, 0.022, 0.24); }, splash: () => { air(1800, 300, 0.2, 0.45); tone('sine', 420, 110, 0.12, 0.2); },
    // cutting, pouring and making
    slice: () => { air(5200, 1600, 0.13, 0.1); tone('sine', 1500, 500, 0.03, 0.07); }, splat: () => { air(900, 200, 0.18, 0.12, 0, 'lowpass'); tone('sine', 260, 90, 0.12, 0.1); }, saw: () => { for (let i = 0; i < 5; i++) air(i % 2 ? 1500 : 2300, i % 2 ? 2300 : 1400, 0.09, 0.09, i * 0.08); }, clunk: () => { tone('triangle', 240, 120, 0.18, 0.12); tone('triangle', 190, 95, 0.16, 0.14, 0.09); }, drip: (n = 0) => tone('sine', 480 * up(n * 2), 1000 * up(n * 2), 0.12, 0.07), /** Water in a jar sounds higher as it fills. */ pour: (full: number) => { air(700 + full * 1800, 900 + full * 2300, 0.035, 0.1); tone('sine', 240 + full * 620 + Math.random() * 90, 330 + full * 820, 0.05, 0.08); }, glug: (n: number) => { for (let i = 0; i < n; i++) tone('sine', 240 + i * 50, 420 + i * 60, 0.12, 0.09, i * 0.09); }, clink: () => { tone('sine', 2100, 2080, 0.05, 0.35); tone('sine', 3170, 3150, 0.025, 0.25); },
    // the cat, the cave, the robot
    meow: () => { tone('sawtooth', 520, 880, 0.035, 0.16); tone('sawtooth', 880, 430, 0.035, 0.36, 0.15); }, purr: () => { for (let i = 0; i < 6; i++) air(170, 120, 0.16, 0.05, i * 0.06, 'lowpass'); }, stir: () => tone('sawtooth', 300, 420, 0.03, 0.22), ping: () => { tone('sine', 1180, 1150, 0.11, 0.5); tone('sine', 1180, 1150, 0.04, 0.6, 0.26); tone('sine', 1180, 1150, 0.015, 0.6, 0.52); }, answer: (late: number) => tone('sine', 1760, 1740, 0.06, 0.5, late), bump: () => { tone('sine', 110, 70, 0.26, 0.1); }, zap: () => { for (let i = 0; i < 4; i++) tone('sawtooth', 900 + Math.random() * 1600, 200, 0.022, 0.05, i * 0.035); }, robot: () => { for (let i = 0; i < 6; i++) { const hz = 500 * up(Math.floor(Math.random() * 14)); tone('square', hz, hz, 0.028, 0.07, i * 0.075); } }, launch: () => { tone('sine', 260, 1100, 0.1, 0.25); air(500, 3000, 0.05, 0.25); }, caught: (n = 0) => { tone('sine', step(n), step(n), 0.13, 0.4); tone('sine', step(n) * 2.01, step(n) * 2, 0.04, 0.5); },
    // notes, for the games that are music
    note: (hz: number, len = 0.45, size = 0.14) => { tone('triangle', hz, hz, size, len); tone('sine', hz * 2, hz * 2, size * 0.35, len * 0.6); }, bell: (hz: number) => { tone('sine', hz, hz, 0.16, 1.3); tone('sine', hz * 2.76, hz * 2.75, 0.03, 0.7); tone('sine', hz * 5.4, hz * 5.38, 0.012, 0.35); }, hum: (hz: number) => tone('triangle', hz, hz, 0.09, 0.2),
  };
}
export type Sounds = ReturnType<typeof makeSounds>;
