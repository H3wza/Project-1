// Quiet sounds, all made in code: glass, bubbles and soft air.
import { createStore, disk } from './store';

export const sound = createStore<boolean>(disk.get('sound', true));
type Name = 'tap' | 'tick' | 'idea' | 'count' | 'pop' | 'swell' | 'build' | 'ready';
let ctx: AudioContext | null = null, all: GainNode, room: DelayNode, air: AudioBuffer, rest = 0;

function build() {
  ctx = new AudioContext({ latencyHint: 'interactive' });
  const phone = (navigator as Navigator & { audioSession?: { type: string } }).audioSession; if (phone) phone.type = 'ambient'; // the person's own music keeps playing
  all = ctx.createGain(); all.gain.value = 0; all.connect(ctx.destination);
  // A short, soft echo, so everything sounds as if it is in one large clean room.
  room = ctx.createDelay(0.5); room.delayTime.value = 0.13; const back = ctx.createGain(), dull = ctx.createBiquadFilter(), wet = ctx.createGain(); back.gain.value = 0.32; dull.type = 'lowpass'; dull.frequency.value = 2400; wet.gain.value = 0.28; room.connect(dull).connect(back).connect(room); dull.connect(wet).connect(all);
  air = ctx.createBuffer(1, 44100, 44100); const d = air.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function wake() {
  if (!sound.get() || document.hidden) return; try { if (!ctx) build(); } catch { return; }
  clearTimeout(rest); if (ctx!.state !== 'running') void ctx!.resume().catch(() => {}); all.gain.setTargetAtTime(0.6, ctx!.currentTime, 0.1);
}
function sleep(ease: number) { if (!ctx) return; clearTimeout(rest); all.gain.setTargetAtTime(0, ctx.currentTime, ease); rest = window.setTimeout(() => void ctx?.suspend().catch(() => {}), ease * 5000); }
export function setSound(on: boolean) { sound.set(on); disk.set('sound', on); if (on) { wake(); play('tap'); } else sleep(0.08); }

function note(hz: number, to: number, size: number, len: number, late = 0, type: OscillatorType = 'sine') {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + late; o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(to, t + len * 0.7);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(size, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(all); g.connect(room); o.start(t); o.stop(t + len + 0.02);
}
function breath(hz: number, size: number, up: number, down: number) {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(), t = ctx!.currentTime; s.buffer = air; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(hz * 0.4, t); f.frequency.linearRampToValueAtTime(hz, t + up); f.frequency.linearRampToValueAtTime(hz * 0.35, t + up + down);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(size, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + up + down); s.connect(f).connect(g).connect(all); s.start(t); s.stop(t + up + down + 0.05);
}
/** A struck glass: one clear note with the thin tones that glass has above it. */
const glass = (hz: number, size: number, len: number, late = 0) => { note(hz, hz * 0.999, size, len, late); note(hz * 2.76, hz * 2.75, size * 0.22, len * 0.5, late); note(hz * 5.4, hz * 5.38, size * 0.07, len * 0.25, late); };
/** A bubble under water rises in pitch as it lets go. */
const bubble = (hz: number, size: number, late = 0) => note(hz, hz * 2.1, size, 0.11, late);
export function play(name: Name) {
  if (!sound.get() || !ctx || document.hidden) return;
  if (name === 'tap') bubble(430 + Math.random() * 90, 0.09);
  if (name === 'tick') { bubble(620, 0.08); glass(1318, 0.03, 0.5, 0.05); }
  if (name === 'idea') { bubble(300, 0.1); glass(784, 0.05, 0.9, 0.06); }
  if (name === 'count') glass(900 + Math.random() * 90, 0.018, 0.12);
  if (name === 'pop') { bubble(260, 0.16); for (let i = 0; i < 5; i++) bubble(420 + Math.random() * 500, 0.035, 0.05 + i * 0.05 + Math.random() * 0.03); }
  if (name === 'swell') breath(900, 0.05, 0.28, 0.6);
  if (name === 'build') { bubble(240, 0.12); [523.3, 784].forEach((hz, i) => glass(hz, 0.055, 1.1, 0.1 + i * 0.1)); }
  if (name === 'ready') [392, 523.3, 659.3, 784, 1046.5].forEach((hz, i) => glass(hz, 0.07, 2, i * 0.11));
}
/** The timer goes off. */
export const ring = () => { if (!sound.get() || !ctx || document.hidden) return; for (let j = 0; j < 3; j++) [784, 987.8, 1174.7].forEach((hz, i) => glass(hz, 0.1, 0.9, j * 0.9 + i * 0.14)); };

export function startSound() {
  for (const e of ['pointerup', 'keydown', 'click']) addEventListener(e, () => { if (ctx?.state !== 'running') wake(); }, { capture: true, passive: true });
  let last = 0;
  document.addEventListener('click', e => { const at = (e.target as Element).closest?.('button,a,label'); if (!at || at.matches(':disabled,.sound') || e.timeStamp - last < 80) return; last = e.timeStamp; play(at.querySelector('input[type=checkbox]') ? 'tick' : 'tap'); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(0.05); else if (ctx) wake(); });
  addEventListener('pagehide', () => sleep(0.01));
}
