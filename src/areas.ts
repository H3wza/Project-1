// The five kinds of things you can make. Each has its own colours, its own question and its own object in the 3D world.
import type { Answers, Idea, Want } from '../shared/types';
import { COLOURS, SOLDER, TOOLS, WHO } from '../shared/words';

/** Light, then dark. */
export type Two = readonly [string, string];
export interface Tint { /** The page behind the glass. */ ground: Two; /** Two soft lights that move through it. */ glow: Two; warm: Two; /** Buttons and marks, and the words on them. */ act: Two; on: Two }
export interface Area { want: Want; name: string; note: string; tint: Tint; ask?: { key: 'solder' | 'tools' | 'colour' | 'who'; title: string; options: Record<number, string>; first: number } }

/** Home, saved ideas and the menus. */
export const PLAIN: Tint = { ground: ['#e6eaee', '#0b0e12'], glow: ['#ffffff', '#27303a'], warm: ['#cbd5df', '#161c23'], act: ['#14191f', '#f1f4f7'], on: ['#ffffff', '#11151a'] };
/** My projects. */
export const HALL: Tint = { ground: ['#dfe4f3', '#0a0d1c'], glow: ['#ffffff', '#2a3568'], warm: ['#b9c4ea', '#141a38'], act: ['#35458f', '#b7c4ff'], on: ['#ffffff', '#0d1230'] };

export const AREAS: Area[] = [
  { want: 'elec', name: 'Electronics', note: 'Lights, sound and small machines', tint: { ground: ['#d6e6f5', '#051220'], glow: ['#ffffff', '#0f4a80'], warm: ['#9cc9f2', '#0a2540'], act: ['#0a57ae', '#86c5ff'], on: ['#ffffff', '#04182b'] }, ask: { key: 'solder', title: 'Have you used a soldering iron before?', options: SOLDER, first: 1 } },
  { want: 'useful', name: 'Useful things', note: 'For the home, the desk or outside', tint: { ground: ['#f4e3d4', '#190c05'], glow: ['#fffaf4', '#713310'], warm: ['#f0bd93', '#35190a'], act: ['#9a420b', '#ffb37a'], on: ['#ffffff', '#2a1003'] }, ask: { key: 'tools', title: 'Which tools do you have?', options: TOOLS, first: 1 } },
  { want: 'any', name: 'Anything', note: 'Surprise yourself', tint: { ground: ['#ece9e2', '#0f0e0d'], glow: ['#fffefa', '#453c2b'], warm: ['#dfd2b4', '#211d17'], act: ['#7d4e00', '#ffd978'], on: ['#ffffff', '#221b02'] } },
  { want: 'decor', name: 'Decorations', note: 'Something nice to look at', tint: { ground: ['#f6dde5', '#1a060e'], glow: ['#fff6f9', '#7a1c40'], warm: ['#f2acc2', '#3a0d1f'], act: ['#a81f53', '#ff9fbc'], on: ['#ffffff', '#2f0615'] }, ask: { key: 'colour', title: 'Which colours do you like?', options: COLOURS, first: 4 } },
  { want: 'gift', name: 'Gifts', note: 'Made for someone you know', tint: { ground: ['#d5ece6', '#03150f'], glow: ['#f7fffc', '#0d5a48'], warm: ['#93d3c2', '#082e25'], act: ['#07695a', '#7de3cb'], on: ['#ffffff', '#022019'] }, ask: { key: 'who', title: 'Who is it for?', options: WHO, first: 1 } },
];
export const areaOf = (want?: Want) => AREAS.find(a => a.want === want) ?? AREAS.find(a => a.want === 'any')!;
/** Only the question of the chosen kind is sent, and a missing answer becomes the most careful one. */
export const told = ({ solder, tools, colour, who, ...q }: Answers): Answers => { const ask = areaOf(q.want).ask; return ask ? { ...q, [ask.key]: { solder, tools, colour, who }[ask.key] ?? ask.first } : q; };

const DECOR = ['decor', 'art'], ELECTRIC = /\b(LED|batter|solder|motor|wire|USB|switch|circuit)/i;
/** The kind an idea belongs to. One that was saved before ideas knew this goes by what it is. */
export const wantOf = (i: Idea): Want => i.want ?? (/\bgift\b/i.test(i.title) ? 'gift' : i.kind === 'gadget' || [...i.gather, ...i.buy].some(x => ELECTRIC.test(x)) ? 'elec' : i.kind && DECOR.includes(i.kind) ? 'decor' : i.kind && i.kind !== 'toy' ? 'useful' : 'any');
