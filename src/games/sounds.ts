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
    level: () => { tune('square', [523, 659, 784, 1047], 0.08, 0.045, 0.16); tone('triangle', 262, 523, 0.12, 0.34); }, power: () => { tone('sawtooth', 220, 880, 0.035, 0.32); tone('square', 440, 1760, 0.02, 0.32); }, pop: (n = 0) => tone('sine', step(n) * 0.8, step(n) * 1.9, 0.13, 0.07), 
    // bad things
    wrong: () => { tone('sawtooth', 160, 110, 0.05, 0.22); tone('sawtooth', 169, 113, 0.05, 0.22); }, hurt: () => { tone('square', 340, 70, 0.06, 0.28); air(1200, 200, 0.1, 0.2, 0, 'lowpass'); }, boom: () => { air(1400, 60, 0.3, 0.5, 0, 'lowpass'); tone('sine', 130, 34, 0.3, 0.4); }, pow: () => { air(2200, 200, 0.12, 0.18, 0, 'lowpass'); tone('square', 260, 60, 0.04, 0.16); },
    // blocks, balls and bricks
    land: () => { tone('sine', 150, 60, 0.22, 0.09); air(500, 200, 0.06, 0.05, 0, 'lowpass'); }, slam: () => { tone('sine', 210, 45, 0.3, 0.13); air(900, 150, 0.12, 0.09, 0, 'lowpass'); }, lines: (n: number) => { for (let i = 0; i < 3 + n * 2; i++) tone('square', 330 * up(i * 3), 330 * up(i * 3 + 1), 0.035, 0.09, i * 0.04); if (n > 3) air(800, 5000, 0.08, 0.5); }, paddle: () => tone('square', 290, 290, 0.045, 0.06), wall: () => tone('square', 196, 196, 0.03, 0.05), brick: (n = 0) => { tone('square', step(n), step(n) * 0.8, 0.04, 0.07); air(3000, 1500, 0.025, 0.03); }, flip: () => air(1200, 3400, 0.04, 0.09), slide: () => air(500, 1500, 0.05, 0.1), merge: (n: number) => { tone('triangle', 150 * up(n * 2), 220 * up(n * 2), 0.15, 0.13); tone('sine', 300 * up(n * 2), 440 * up(n * 2), 0.06, 0.18, 0.03); },
    // cloth and paint
    sew: (n: number) => { for (let i = 0; i < 9; i++) { tone('square', 190, 150, 0.03, 0.025, i * 0.045); air(2600, 1800, 0.03, 0.02, i * 0.045); } tune('triangle', [392, 494, 587, 784].slice(0, n + 1), 0.08, 0.11, 0.2); }, roll: (n = 0) => { air(500 + n * 60, 900 + n * 60, 0.05, 0.08); tone('sine', step(n, 262), step(n, 262), 0.025, 0.07); }, wipe: () => air(1900, 900, 0.03, 0.12),
    // flying and the road
    flap: () => { air(700, 1700, 0.09, 0.09); tone('sine', 380, 560, 0.05, 0.08); }, whoosh: () => air(400, 2600, 0.1, 0.22), hop: () => tone('triangle', 330, 520, 0.12, 0.07), horn: () => { tone('sawtooth', 370, 365, 0.022, 0.24); tone('sawtooth', 466, 460, 0.022, 0.24); }, splash: () => { air(1800, 300, 0.2, 0.45); tone('sine', 420, 110, 0.12, 0.2); },
    // cutting and making
    saw: () => { for (let i = 0; i < 5; i++) air(i % 2 ? 1500 : 2300, i % 2 ? 2300 : 1400, 0.09, 0.09, i * 0.08); }, clunk: () => { tone('triangle', 240, 120, 0.18, 0.12); tone('triangle', 190, 95, 0.16, 0.14, 0.09); }, 
    // the cat, the cave, the robot
    meow: () => { tone('sawtooth', 520, 880, 0.035, 0.16); tone('sawtooth', 880, 430, 0.035, 0.36, 0.15); }, purr: () => { for (let i = 0; i < 6; i++) air(170, 120, 0.16, 0.05, i * 0.06, 'lowpass'); }, stir: () => tone('sawtooth', 300, 420, 0.03, 0.22), ping: () => { tone('sine', 1180, 1150, 0.11, 0.5); tone('sine', 1180, 1150, 0.04, 0.6, 0.26); tone('sine', 1180, 1150, 0.015, 0.6, 0.52); }, answer: (late: number) => tone('sine', 1760, 1740, 0.06, 0.5, late), bump: () => { tone('sine', 110, 70, 0.26, 0.1); }, zap: () => { for (let i = 0; i < 4; i++) tone('sawtooth', 900 + Math.random() * 1600, 200, 0.022, 0.05, i * 0.035); }, robot: () => { for (let i = 0; i < 6; i++) { const hz = 500 * up(Math.floor(Math.random() * 14)); tone('square', hz, hz, 0.028, 0.07, i * 0.075); } }, caught: (n = 0) => { tone('sine', step(n), step(n), 0.13, 0.4); tone('sine', step(n) * 2.01, step(n) * 2, 0.04, 0.5); },
    // the easter eggs around the app
    rap: () => { tone('sine', 170, 90, 0.22, 0.09); air(700, 300, 0.07, 0.04); }, creak: () => { for (let i = 0; i < 7; i++) tone('sawtooth', 170 + i * 22, 150 + i * 24, 0.022, 0.07, i * 0.075); }, burp: () => { tone('sawtooth', 130, 62, 0.09, 0.5); tone('square', 88, 48, 0.05, 0.45); }, sneeze: () => { air(900, 2200, 0.05, 0.32); air(5200, 900, 0.2, 0.26, 0.4); tone('sine', 720, 240, 0.08, 0.16, 0.4); }, grumble: () => { tone('sawtooth', 120, 92, 0.05, 0.4); tone('sawtooth', 150, 84, 0.05, 0.4, 0.45); }, squeak: () => { for (const t of [0, 0.15, 0.36]) tone('sine', 1400, 2100, 0.05, 0.1, t); }, quack: () => { for (const t of [0, 0.22]) { tone('sawtooth', 620, 360, 0.06, 0.15, t); tone('square', 310, 190, 0.03, 0.15, t); } }, ghost: () => { tone('sine', 420, 700, 0.09, 0.8); tone('sine', 700, 330, 0.09, 1.1, 0.75); }, whale: () => { tone('sine', 140, 330, 0.16, 1.2); tone('sine', 330, 110, 0.16, 1.6, 1.1); tone('triangle', 280, 560, 0.05, 1, 1.9); },
    party: () => { tune('square', [523, 659, 784, 659, 880, 784, 659, 523, 587, 740, 880, 740, 1047, 988, 880, 784], 0.14, 0.03, 0.13); tune('triangle', [131, 0, 196, 0, 131, 0, 196, 0, 147, 0, 220, 0, 131, 0, 196, 262], 0.14, 0.13, 0.12); for (let i = 0; i < 16; i++) air(6000, 3000, 0.02, 0.04, i * 0.14); },
  };
}
export type Sounds = ReturnType<typeof makeSounds>;
