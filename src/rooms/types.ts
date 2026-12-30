// What each room is made of, apart from its 3D. One file per room says all of this, and the rest of the app reads it from there.
import type { Answers, Idea, Kind, Want } from '../../shared/types';
import type { Project } from '../lib/shelf';
import type { Env, World } from '../three/engine';
import type { RoomApi, RoomSpot, Tell } from '../three/room';

export const PARTS = 5;
export type RoomId = 'spark' | 'wood' | 'art' | 'ribbon';
/** A colour in light mode, and in dark mode. */
export type Two = [light: string, dark: string];
/** The colours of the buttons, panels and words while you are somewhere. tests/colours.test.ts checks that all of them are easy to read. */
export interface Palette {
  /** Behind text boxes, the panels themselves, the lower edge of a panel, and a soft box on a panel. */
  bg: Two; panel: Two; edge: Two; tint: Two;
  /** Words, quieter words, and thin lines. */
  ink: Two; soft: Two; line: Two;
  /** The big coloured words and links, which stand on a panel. */
  act: Two;
  /** The main button, the words on it, and its lower edge. */
  btn: Two; on: Two; press: Two;
  /** An answer that is chosen, and the words on it. */
  pick: Two; pickon: Two;
  /** What is always dark, in both modes: the shade behind the top bar, as "r g b", and the menu, from top to bottom. */
  night: string; bar1: string; bar2: string;
  /** Words on the top bar, and quieter ones in the menu. */
  cream: string; barink: string;
  /** The menu button of the page you are on, from top to bottom, and the words on it. */
  hot1: string; hot2: string; onhot: string;
  /** The big page titles, from top to bottom, and their sides. */
  title1: string; title2: string; deep: string;
  /** The ring and the light that follow the mouse. */
  ring: string;
}
/** The light in the doorway. It fills the screen while you go in or out: the middle, halfway, and the edges. `door` is the same light seen from the street, behind the open door: its middle and its edges. */
export interface Glow { light: [string, string, string]; dark: [string, string, string]; door: [string, string] }
/** The sounds a room can make. Everything is made in code. `late` is how many seconds to wait. */
export interface Synth {
  /** One soft note that slides from `hz` to `to`. */
  note(hz: number, to: number, size: number, len: number, late?: number): void;
  /** Soft noise: how high it is, how loud, and how long it takes to come up and to go. */
  brush(hz: number, size: number, up: number, down: number, late?: number): void;
  /** A small motor. */
  whir(len: number, hz: number, size: number): void;
}
export interface Room {
  id: RoomId; want: Want;
  /** While this is false, the building says "Opening soon" and its ideas are made in the lodge. */
  open: boolean;
  /** On its tag in the street: the name, and what you get there. `invite` is the line that a phone shows before you go in. */
  name: string; note: string; invite: string;
  colours: Palette; glow: Glow;
  /** What flies off the mouse. */
  sparks: [string, string, string];
  /** Does this finished project count here? */
  counts(p: Project): boolean;
  /** The line under the title. `n` goes up to 5. */
  line(n: number): string;
  /** What My projects says when a project adds a part. The last one is special. */
  cheer(last: boolean): string;
  /** The question that only this room asks, and where its answer is kept. */
  ask: { title: string; key: 'solder' | 'tools' | 'colour' | 'who'; options: Record<number, string>; first: number };
  /** Buttons for the keyboard, one for each thing that can be pressed: the name that poke() knows, and the words. */
  pokes: [string, string][];
  /** What it sounds like when the room tells that something moves. `time` is in seconds. */
  noises: Record<string, (s: Synth, time: number) => void>;
  /** A small sound that can be heard now and then while you are in the room. */
  murmur(s: Synth): void;
  /** The drawn inside, for devices without 3D: an <svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice">. The form covers the left half on wide screens. */
  drawn(parts: number): string;
  /** The drawn outside. `art` is svg that is put over the shop. In that drawing The Workshop is at x 716 to 882, The Ribbon Room at 318 to 484 (both stand on y 562), and The Art Studio at 132 to 310 (on y 584). */
  outside: { paint: string; wall: 'brick' | 'buff' | 'plaster'; art: string };
  /** Its 3D, which is only downloaded when it is needed. The Spark Shop is an older design, so it has none here. */
  build?: (env: Env, wake: () => void, tell: Tell, seen: (n: number) => void) => Promise<World<RoomSpot> & { room: RoomApi }>;
}

const kinds = (list: Kind[]) => (p: Idea) => !!p.kind && list.includes(p.kind);
/** Counts what was asked for in this room, and goes by the type when nobody said what they wanted. */
export const either = (want: Want, ...list: Kind[]) => (p: Idea) => p.want === want || ((!p.want || p.want === 'any') && kinds(list)(p));
export const line = (n: number, some: string, done: string) => (n >= PARTS ? done : `${n} of ${PARTS} ${some}`);
export type Key = Room['ask']['key'] & keyof Answers;
