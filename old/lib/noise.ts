// The sound of a wood fire, made from numbers instead of a recording, so there is nothing to download or license.
/** One loop of fire: a low breath of air, a little hiss, and random crackles and pops. */
export function fireLoop(rate: number, seconds: number, seed: number): Float32Array<ArrayBuffer> {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const n = Math.floor(rate * seconds), seam = Math.floor(rate * 0.6), all = new Float32Array(n + seam);
  const pole = (hz: number) => 1 - Math.exp((-2 * Math.PI * hz) / rate), low = pole(150), mid = pole(900), high = pole(3600);
  let a = 0, b = 0, c = 0, d = 0;
  for (let i = 0; i < all.length; i++) {
    const white = rnd() * 2 - 1, t = i / rate, sway = 0.75 + 0.25 * Math.sin(t * 1.9 + seed) * Math.sin(t * 0.7);
    a += (white - a) * low; b += (a - b) * low; c += (white - c) * mid; d += (white - d) * high;
    all[i] = b * 1.5 * sway + (d - c) * 0.012 * sway;
  }
  const snap = (at: number, size: number, ms: number, hz: number) => {
    const len = Math.floor((rate * ms * 6) / 1000), k = pole(hz); let soft = 0;
    for (let i = 0; i < len && at + i < all.length; i++) { const e = Math.exp((-i * 1000) / (rate * ms)); soft += ((rnd() * 2 - 1) - soft) * k; all[at + i] += soft * e * size * Math.min(1, i / 6); }
  };
  for (let t = 0.05; t < seconds + 0.5; t += -Math.log(1 - rnd() * 0.98) * 0.17) snap(Math.floor(t * rate), 0.03 + 0.2 * rnd() ** 4, 1.5 + rnd() * 4, 1800 + rnd() * 3200);
  for (let t = 0.6; t < seconds; t += 0.7 + rnd() * 2.2) snap(Math.floor(t * rate), 0.22 + rnd() * 0.25, 5 + rnd() * 9, 700 + rnd() * 900);
  // The end melts into the start, so the loop has no gap.
  const out = all.slice(0, n);
  for (let i = 0; i < seam; i++) { const k = i / seam; out[i] = all[i] * Math.sin((k * Math.PI) / 2) + all[n + i] * Math.cos((k * Math.PI) / 2); }
  return out;
}
