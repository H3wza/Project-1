// Quiet sounds, all made in code: the fire, soft wooden clicks, and the moment a project is finished.
import { fireLoop } from './noise';
import { route } from './nav';
import { place as where, raining } from './stage';
import { createStore, disk } from './store';

export const sound = createStore<boolean>(disk.get('sound', true));
type Name = 'tap' | 'tick' | 'idea' | 'roar' | 'count' | 'land' | 'dive' | 'purr';

let ctx: AudioContext | null = null, all: GainNode, hearth: GainNode, wet: GainNode, wind: GainNode, air: BiquadFilterNode, hush: AudioBuffer, rest = 0;

/** How close the fire is on each page. Out on the street you barely hear it, and up in the sky not at all. */
const NEAR = { intro: [0, 400], street: [0.07, 700], start: [0.5, 7000], mine: [0.03, 700], ideas: [0.24, 1900], plan: [0.17, 1500] } as const;

function build() {
  ctx = new AudioContext({ latencyHint: 'interactive' });
  // On iPhones this lets the person's own music keep playing, and follows the silent switch.
  const phone = (navigator as Navigator & { audioSession?: { type: string } }).audioSession; if (phone) phone.type = 'ambient';
  all = ctx.createGain(); all.gain.value = 0; all.connect(ctx.destination);
  hearth = ctx.createGain(); air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.connect(hearth).connect(all);
  const rate = 22050;
  // Two loops of different lengths, so the crackle does not repeat in a way you would notice.
  [[7.3, 11], [10.9, 77]].forEach(([len, seed]) => { const data = fireLoop(rate, len, seed), b = ctx!.createBuffer(1, data.length, rate), s = ctx!.createBufferSource(); b.copyToChannel(data, 0); s.buffer = b; s.loop = true; s.connect(air); s.start(); });
  hush = ctx.createBuffer(1, rate * 2, rate); const h = hush.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  wet = ctx.createGain(); wet.gain.value = 0; const drops = ctx.createBufferSource(), soft = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(); drops.buffer = hush; drops.loop = true; soft.type = 'lowpass'; soft.frequency.value = 2600; low.type = 'highpass'; low.frequency.value = 500; drops.connect(soft).connect(low).connect(wet).connect(all); drops.start();
  wind = ctx.createGain(); wind.gain.value = 0; const gust = ctx.createBufferSource(), dull = ctx.createBiquadFilter(); gust.buffer = hush; gust.loop = true; dull.type = 'lowpass'; dull.frequency.value = 320; gust.connect(dull).connect(wind).connect(all); gust.start();
  place(0.01);
}
function place(ease = 0.6) {
  if (!ctx) return; const r = route.get(), [loud, clear] = NEAR[r.view === 'plan' && r.from === 'mine' ? 'mine' : r.view], t = ctx.currentTime;
  hearth.gain.setTargetAtTime(loud, t, ease); air.frequency.setTargetAtTime(clear, t, ease);
  wind.gain.setTargetAtTime(route.get().view === 'intro' ? 0.11 : 0, t, Math.max(ease, 0.9)); // a soft breeze among the clouds
  wet.gain.setTargetAtTime(raining.get() && where.get() === 'street' ? 0.1 : 0, t, Math.max(ease, 0.9)); // soft rain, only outside
}
/** Sound may only begin after a press, so this runs on every press until it has. */
function wake() {
  if (!sound.get() || document.hidden) return;
  try { if (!ctx) build(); } catch { return; }
  clearTimeout(rest);
  if (ctx!.state !== 'running') void ctx!.resume().catch(() => {});
  all.gain.setTargetAtTime(0.55, ctx!.currentTime, 0.5);
}
function sleep(ease: number) {
  if (!ctx) return; clearTimeout(rest);
  all.gain.setTargetAtTime(0, ctx.currentTime, ease); rest = window.setTimeout(() => void ctx?.suspend().catch(() => {}), ease * 5000);
}
export function setSound(on: boolean) { sound.set(on); disk.set('sound', on); if (on) { wake(); play('tap'); } else sleep(0.08); }

function note(hz: number, to: number, size: number, len: number, late = 0) {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + late;
  o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(size, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(all); o.start(t); o.stop(t + len + 0.02);
}
function brush(hz: number, size: number, up: number, down: number, late = 0) {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(), t = ctx!.currentTime + late;
  s.buffer = hush; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(hz * 0.5, t); f.frequency.linearRampToValueAtTime(hz, t + up); f.frequency.exponentialRampToValueAtTime(hz * 0.3, t + up + down);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(size, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + up + down);
  s.connect(f).connect(g).connect(all); s.start(t, Math.random()); s.stop(t + up + down + 0.05);
}
export function play(name: Name) {
  if (!sound.get() || !ctx || document.hidden) return;
  if (name === 'tap') { note(420, 190, 0.09, 0.055); brush(1800, 0.035, 0.002, 0.02); }
  if (name === 'tick') { note(620, 330, 0.08, 0.05); note(830, 520, 0.06, 0.06, 0.07); }
  if (name === 'idea') { note(300, 150, 0.13, 0.11); brush(900, 0.05, 0.004, 0.06); }
  if (name === 'count') note(500 + Math.random() * 60, 320, 0.035, 0.03);
  if (name === 'dive') brush(620, 0.2, 0.9, 1.5);
  if (name === 'purr') for (let i = 0; i < 14; i++) brush(170, 0.5, 0.02, 0.05, i * 0.075);
  if (name === 'roar') brush(850, 0.5, 0.45, 2);
  if (name === 'land') { note(150, 62, 0.4, 0.2); brush(700, 0.16, 0.003, 0.09); note(392, 390, 0.045, 1.3, 0.1); note(587.3, 585, 0.035, 1.6, 0.22); }
}

export function startSound() {
  for (const e of ['pointerup', 'keydown', 'click']) addEventListener(e, () => { if (ctx?.state !== 'running') wake(); }, { capture: true, passive: true });
  let last = 0;
  document.addEventListener('click', e => {
    const at = (e.target as Element).closest?.('button,a,label'); if (!at || at.matches(':disabled,.sound') || e.timeStamp - last < 80) return;
    last = e.timeStamp; play(at.querySelector('input[type=checkbox]') ? 'tick' : 'tap');
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(0.05); else if (ctx) wake(); });
  addEventListener('pagehide', () => sleep(0.01));
  route.follow(() => place()); where.follow(() => place()); raining.follow(() => place());
}
