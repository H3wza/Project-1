// All the rooms that belong to one kind of idea. To open a room, finish its three files (src/rooms, src/three and src/three/fronts) and set `open` to true.
import type { Answers, Idea, Want } from '../../shared/types';
import type { Project } from '../lib/shelf';
import { art } from './art';
import { ribbon } from './ribbon';
import { spark } from './spark';
import { PARTS, type Room, type RoomId } from './types';
import { wood } from './wood';

export * from './types';
export type Den = 'lodge' | RoomId;
export const ROOMS: Record<RoomId, Room> = { spark, wood, art, ribbon };
export const ROOM_IDS = Object.keys(ROOMS) as RoomId[];
/** The rooms that you can go into. */
export const OPEN = ROOM_IDS.filter(id => ROOMS[id].open);
/** The room for this kind of idea, even when it is still closed. */
export const roomFor = (want?: Want) => ROOM_IDS.find(id => ROOMS[id].want === want);
/** The room where you answer the questions and read your ideas. Ideas of any kind are made in the lodge, and so are those of a room that is still closed. */
export const denOf = (want?: Want): Den => { const id = roomFor(want); return id && ROOMS[id].open ? id : 'lodge'; };
export const partsIn = (id: RoomId, made: Project[]) => Math.min(PARTS, made.filter(ROOMS[id].counts).length);
/** What is sent when someone asks for ideas: of the questions that only one room asks, only the one they were shown. */
export const told = ({ solder, tools, colour, who, mend, ...q }: Answers): Answers => { const id = denOf(q.want); return id === 'lodge' ? { ...q, ...(mend && { mend }) } : { ...q, [ROOMS[id].ask.key]: answerOf(id, { ...q, solder, tools, colour, who }) }; };
export const answerOf = (id: RoomId, q: Answers) => q[ROOMS[id].ask.key] ?? ROOMS[id].ask.first;
/** The room an idea came from. Every idea belongs to one room. One that was saved before ideas knew this goes by what it is, and else to the lodge. */
export const roomOf = (p: Idea): Den => (p.want ? denOf(p.want) : OPEN.find(id => ROOMS[id].counts(p as Project)) ?? 'lodge');
/** The kind of idea you get in a room. */
export const wantOf = (id: Den): Want => (id === 'lodge' ? 'any' : ROOMS[id].want);
