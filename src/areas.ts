// The five kinds of things you can make. Each has its own colours, its own question and its own object in the 3D world.
import type { Answers, Idea, Want } from '../shared/types';
import { COLOURS, SOLDER, TOOLS, WHO } from '../shared/words';

/** Light, then dark. */
export type Two = readonly [string, string];
export interface Tint { /** The page behind the glass. */ ground: Two; /** Two soft lights that move through it. */ glow: Two; warm: Two; /** Buttons and marks, and the words on them. */ act: Two; on: Two }
export interface Area { want: Want; name: string; note: string; tint: Tint; ask?: { key: 'solder' | 'tools' | 'colour' | 'who'; title: string; options: Record<number, string>; first: number } }

/** Home and the menus: slate green with a lime ribbon. */
export const HOME: Tint = { ground: ['#c6d8cf', '#38564b'], glow: ['#eef6f1', '#4d7062'], warm: ['#b4c876', '#a4ab66'], act: ['#17623d', '#9ff3b4'], on: ['#ffffff', '#0c2618'] };
/** The intro: soft grey, with one warm light. */
export const SOFT: Tint = { ground: ['#c3c6cd', '#50545d'], glow: ['#eceef1', '#858994'], warm: ['#dcbcb8', '#84656a'], act: ['#863704', '#ffbf85'], on: ['#ffffff', '#2a1403'] };
/** Saved ideas. */
export const PLAIN: Tint = { ground: ['#d3d8dd', '#363c43'], glow: ['#f5f7f9', '#525a63'], warm: ['#aab6c2', '#93a0ae'], act: ['#14191f', '#eef2f6'], on: ['#ffffff', '#11151a'] };
/** My projects. */
export const HALL: Tint = { ground: ['#d0d5ec', '#30345a'], glow: ['#f3f5fd', '#494f82'], warm: ['#98a4e0', '#8e97e6'], act: ['#35458f', '#c2ccff'], on: ['#ffffff', '#0d1230'] };

export const AREAS: Area[] = [
  { want: 'elec', name: 'Electronics', note: 'Lights, sound and small machines', tint: { ground: ['#c8d9ea', '#2a4460'], glow: ['#f1f7fd', '#3f6184'], warm: ['#7fb2e2', '#6fabe2'], act: ['#0a57ae', '#a3d4ff'], on: ['#ffffff', '#04182b'] }, ask: { key: 'solder', title: 'Have you used a soldering iron before?', options: SOLDER, first: 1 } },
  { want: 'useful', name: 'Useful things', note: 'For the home, the desk or outside', tint: { ground: ['#ead7c6', '#573c2b'], glow: ['#fbf3ec', '#7a583f'], warm: ['#e0a26b', '#dd9d5b'], act: ['#8a3808', '#ffc694'], on: ['#ffffff', '#2a1003'] }, ask: { key: 'tools', title: 'Which tools do you have?', options: TOOLS, first: 1 } },
  { want: 'any', name: 'Anything', note: 'Surprise yourself', tint: { ground: ['#e0dccf', '#46423a'], glow: ['#f9f7f0', '#625c50'], warm: ['#d8bf6f', '#d0b354'], act: ['#6f4500', '#ffe08f'], on: ['#ffffff', '#221b02'] } },
  { want: 'decor', name: 'Decorations', note: 'Something nice to look at', tint: { ground: ['#ecd2da', '#553542'], glow: ['#fcf1f5', '#784e5f'], warm: ['#e58ba8', '#e08aa6'], act: ['#9a1a4a', '#ffbfd2'], on: ['#ffffff', '#2f0615'] }, ask: { key: 'colour', title: 'Which colours do you like?', options: COLOURS, first: 4 } },
  { want: 'gift', name: 'Gifts', note: 'Made for someone you know', tint: { ground: ['#c6e0db', '#234b49'], glow: ['#eff9f7', '#376b67'], warm: ['#6cc3b2', '#62bfae'], act: ['#07594d', '#97f0de'], on: ['#ffffff', '#022019'] }, ask: { key: 'who', title: 'Who is it for?', options: WHO, first: 1 } },
];
export const areaOf = (want?: Want) => AREAS.find(a => a.want === want) ?? AREAS.find(a => a.want === 'any')!;
/** Only the question of the chosen kind is sent, and a missing answer becomes the most careful one. */
export const told = ({ solder, tools, colour, who, ...q }: Answers): Answers => { const ask = areaOf(q.want).ask; return ask ? { ...q, [ask.key]: { solder, tools, colour, who }[ask.key] ?? ask.first } : q; };

const DECOR = ['decor', 'art'], ELECTRIC = /\b(LED|batter|solder|motor|wire|USB|switch|circuit)/i;
/** The kind an idea belongs to. One that was saved before ideas knew this goes by what it is. */
export const wantOf = (i: Idea): Want => i.want ?? (/\bgift\b/i.test(i.title) ? 'gift' : i.kind === 'gadget' || [...i.gather, ...i.buy].some(x => ELECTRIC.test(x)) ? 'elec' : i.kind && DECOR.includes(i.kind) ? 'decor' : i.kind && i.kind !== 'toy' ? 'useful' : 'any');
