// Quiet sounds, all made in code: the fire, soft wooden clicks, and the moment a project is finished.
import { fireLoop } from './noise';
import { route } from './nav';
import { den } from './places';
import { ROOM_IDS, ROOMS, type RoomId, type Synth } from '../rooms';
import { heard, outside, place as where, raining } from './stage';
import { createStore, disk } from './store';

export const sound = createStore<boolean>(disk.get('sound', true));
type Name = 'tap' | 'tick' | 'idea' | 'roar' | 'count' | 'land' | 'dive' | 'purr' | 'build' | 'ready';

let ctx: AudioContext | null = null, all: GainNode, hearth: GainNode, wet: GainNode, wind: GainNode, shop: GainNode, air: BiquadFilterNode, hush: AudioBuffer, rest = 0;

/** How close the fire is on each page. Out on the street you barely hear it, and up in the sky not at all. */
const NEAR = { intro: [0, 400], street: [0.07, 700], start: [0.5, 7000], mine: [0.03, 700], ideas: [0.24, 1900], saved: [0.24, 1900], plan: [0.17, 1500] } as const;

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
  // The Spark Shop has a very quiet electric hum instead of a fire.
  shop = ctx.createGain(); shop.gain.value = 0; const dim = ctx.createBiquadFilter(); dim.type = 'lowpass'; dim.frequency.value = 260; dim.connect(shop).connect(all);
  for (const [hz, size] of [[60, 0.5], [120.4, 0.32], [180.9, 0.1]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz; g.gain.value = size; o.connect(g).connect(dim); o.start(); }
  place(0.01);
}
/** The shop you are standing in. Only the lodge has a fire. */
const shopNow = () => { const p = where.get() as RoomId; return ROOM_IDS.includes(p) ? p : null; };
function place(ease = 0.6) {
  if (!ctx) return; const r = route.get(), [loud, clear] = NEAR[r.view === 'plan' && r.from === 'mine' ? 'mine' : r.view], t = ctx.currentTime, away = shopNow() !== null || (where.get() !== 'street' && den.get() !== 'lodge' && r.view !== 'intro' && r.view !== 'street' && r.view !== 'mine');
  hearth.gain.setTargetAtTime(away ? 0 : loud, t, ease); shop.gain.setTargetAtTime(where.get() === 'spark' ? (r.view === 'start' ? 0.05 : 0.025) : 0, t, Math.max(ease, 0.8)); chatter(); air.frequency.setTargetAtTime(clear, t, ease);
  wind.gain.setTargetAtTime(route.get().view === 'intro' ? 0.11 : 0, t, Math.max(ease, 0.9)); // a soft breeze among the clouds
  wet.gain.setTargetAtTime(raining.get() && where.get() === 'street' ? 0.1 : 0, t, Math.max(ease, 0.9)); // soft rain, only outside
}
/** Now and then something small can be heard in a room. */
let soon = 0; const chatter = () => { clearTimeout(soon); if (shopNow()) soon = window.setTimeout(() => { const p = shopNow(); if (p && sound.get() && ctx?.state === 'running' && !document.hidden) ROOMS[p].murmur(synth); chatter(); }, 9000 + Math.random() * 12000); };
/** A small electric motor: it speeds up, runs, and slows down again. */
function whir(len: number, hz: number, size: number) {
  const t = ctx!.currentTime, o = ctx!.createOscillator(), p = ctx!.createOscillator(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(), end = t + len; o.type = 'sawtooth'; p.type = 'triangle'; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.value = hz * 3.2;
  for (const [x, k] of [[o, 1], [p, 2.02]] as const) { x.frequency.setValueAtTime(hz * k * 0.55, t); x.frequency.linearRampToValueAtTime(hz * k, t + Math.min(0.4, len * 0.3)); x.frequency.setValueAtTime(hz * k, end - Math.min(0.4, len * 0.35)); x.frequency.linearRampToValueAtTime(hz * k * 0.6, end); x.connect(f); x.start(t); x.stop(end + 0.05); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(size, t + Math.min(0.15, len * 0.3)); g.gain.setValueAtTime(size, end - Math.min(0.3, len * 0.4)); g.gain.linearRampToValueAtTime(0, end); f.connect(g).connect(all);
}
const synth: Synth = { note: (...a) => note(...a), brush: (...a) => brush(...a), whir };
/** What a room sounds like when something in it moves. Each room makes its own sounds. */
function inRoom() {
  const now = heard.get(), p = shopNow(); if (now && p && sound.get() && ctx?.state === 'running' && !document.hidden) ROOMS[p].noises[now[0]]?.(synth, now[1] ?? 1);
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
  if (name === 'build') { note(262, 130, 0.12, 0.09); [392, 523.3, 659.3].forEach((hz, i) => note(hz, hz * 0.999, 0.05, 0.6, 0.12 + i * 0.09)); }
  if (name === 'ready') [392, 523.3, 659.3, 784, 1046.5, 1318.5].forEach((hz, i) => { note(hz, hz * 0.998, 0.075, 1.4, i * 0.1); note(hz / 2, hz / 2, 0.04, 1.2, i * 0.1); });
  if (name === 'purr') for (let i = 0; i < 14; i++) brush(170, 0.5, 0.02, 0.05, i * 0.075);
  if (name === 'roar') brush(850, 0.5, 0.45, 2);
  if (name === 'land') { note(150, 62, 0.4, 0.2); brush(700, 0.16, 0.003, 0.09); note(392, 390, 0.045, 1.3, 0.1); note(587.3, 585, 0.035, 1.6, 0.22); }
}

/** A kitchen timer that goes off. */
export const ring = () => { if (!sound.get() || !ctx || document.hidden) return; for (let j = 0; j < 3; j++) [784, 987.8, 1174.7].forEach((hz, i) => note(hz, hz * 0.998, 0.11, 0.7, j * 0.85 + i * 0.14)); };
/** The sounds of the street. `k` is how strong it is, or how far the handle has come. */
const TOWN: Record<string, (k: number) => void> = {
  crank: () => { brush(900, 0.05, 0.05, 0.8); whir(0.85, 74, 0.014); },
  tick: k => { note(340 + k * 34, 250 + k * 30, 0.07, 0.045); brush(2600, 0.02, 0.002, 0.03); },
  drop: () => { [0, 0.16, 0.27, 0.34].forEach((t, i) => note(300 - i * 14, 150, 0.12 / (i + 1), 0.07, t)); },
  fly: () => { brush(1500, 0.06, 0.3, 0.5); note(260, 640, 0.03, 0.7); },
  shake: () => { for (let i = 0; i < 7; i++) note(520 + (i % 2) * 90, 380, 0.045 + i * 0.006, 0.05, i * 0.085); },
  pop: () => { note(190, 720, 0.16, 0.07); brush(3200, 0.16, 0.002, 0.16); [523.3, 659.3, 784, 1046.5, 1318.5].forEach((hz, i) => note(hz, hz * 0.998, 0.05, 0.9, 0.05 + i * 0.065)); },
  rocket: () => brush(1900, 0.035, 0.5, 0.5),
  boom: k => { note(92, 34, 0.32 * k, 0.55); brush(480, 0.3 * k, 0.004, 0.8); for (let i = 0; i < 9; i++) brush(3400, 0.028 * k, 0.002, 0.03, 0.35 + Math.random() * 0.8); },
  balloon: () => { note(430, 620, 0.05, 0.12); note(560, 780, 0.035, 0.12, 0.09); },
  paper: () => { brush(2400, 0.07, 0.03, 0.14); brush(1100, 0.05, 0.5, 1.5, 0.2); },
  boing: () => { note(170, 420, 0.12, 0.16); note(210, 520, 0.1, 0.16, 0.5); brush(700, 0.07, 0.004, 0.09, 0.46); },
  purr: () => { note(620, 880, 0.03, 0.12); note(880, 560, 0.03, 0.2, 0.11); for (let i = 0; i < 18; i++) brush(170, 0.4, 0.02, 0.05, 0.4 + i * 0.075); },
};
function inTown() { const now = outside.get(); if (now && sound.get() && ctx?.state === 'running' && !document.hidden) TOWN[now[0]]?.(now[1]); }

export function startSound() {
  for (const e of ['pointerup', 'keydown', 'click']) addEventListener(e, () => { if (ctx?.state !== 'running') wake(); }, { capture: true, passive: true });
  let last = 0;
  document.addEventListener('click', e => {
    const at = (e.target as Element).closest?.('button,a,label'); if (!at || at.matches(':disabled,.sound') || e.timeStamp - last < 80) return;
    last = e.timeStamp; play(at.querySelector('input[type=checkbox]') ? 'tick' : 'tap');
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(0.05); else if (ctx) wake(); });
  addEventListener('pagehide', () => sleep(0.01));
  route.follow(() => place()); where.follow(() => place()); raining.follow(() => place()); den.follow(() => place()); heard.follow(inRoom); outside.follow(inTown);
}
