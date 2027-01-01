// Every game in the secret arcade, in the order they stand along the walls. The games themselves are only downloaded when someone comes in.
import type { Game } from './kit';

export type Wall = 'classic' | 'modern' | 'ours';
export interface Info { id: string; wall: Wall; name: string; /** What to do, in one line. */ goal: string; /** With a keyboard or mouse, and by touch. */ keys: string; touch: string }
export const WALLS: { id: Wall; name: string; note: string }[] = [{ id: 'classic', name: 'Classic', note: 'The ones everybody knows.' }, { id: 'modern', name: 'Modern', note: 'The ones people play on the bus.' }, { id: 'ours', name: 'Originals', note: 'Made for this room.' }];
const all = (wall: Wall, list: [string, string, string, string, string][]): Info[] => list.map(([id, name, goal, keys, touch]) => ({ id, wall, name, goal, keys, touch }));
export const GAMES: Info[] = [
  ...all('classic', [
    ['snake', 'Snake', 'Eat, grow, and do not bite yourself.', 'Arrow keys', 'Swipe to turn'],
    ['blocks', 'Scrap Quilt', 'Fill a whole row with patches to sew it into your quilt.', 'Arrows move and turn, space drops', 'Drag to move, tap to turn, swipe down to drop'],
    ['bricks', 'Brick Breaker', 'Keep the ball up and break every brick.', 'Mouse or arrow keys', 'Slide your finger'],
    ['munch', 'Fresh Paint', 'Paint the whole floor, and keep away from the wet sponges. Buckets splash them.', 'Arrow keys', 'Swipe to turn'],
    ['mines', 'Mine Finder', 'A number says how many mines touch it.', 'Click opens. Right click or F puts a flag', 'Tap opens, hold puts a flag'],
  ]),
  ...all('modern', [
    ['tiles', '2048', 'Slide equal numbers into each other.', 'Arrow keys', 'Swipe'],
    ['flappy', 'Flappy Robin', 'Fly through the gaps.', 'Space or click', 'Tap to flap'],
    ['words', 'Word Guess', 'Find the word in six tries. Green is right, yellow is in the wrong place.', 'Type, then press Enter', 'Tap the letters'],
    ['road', 'Road Hopper', 'Cross the roads and the rivers.', 'Arrow keys', 'Tap to hop, swipe to turn'],
    ['planets', 'Planet Drop', 'Two of the same planet become a bigger one.', 'Move the mouse and click, or arrows and space', 'Drag, then let go'],
  ]),
  ...all('ours', [
    ['cut', 'Perfect Cut', 'Saw off exactly the part it asks for.', 'Drag a line, or hold space with the arrows', 'Draw a line across'],
    ['selves', 'Past Me', 'Every star wakes a copy of you that walks where you walked. Do not touch it.', 'Mouse or arrow keys', 'Slide your finger'],
    ['echo', 'Echo Cave', 'It is dark. Send out a sound to see the walls, and find the star.', 'Arrows walk, space calls', 'Swipe to walk, tap to call'],
    ['cat', 'Sneaky Cat', 'Tiptoe to the biscuits, and stand still when the cat looks.', 'Hold space or the mouse', 'Hold to walk'],
    ['wires', 'Wake the Robot', 'Turn the wires until the power reaches every robot.', 'Click, or arrows and space', 'Tap a wire to turn it'],
  ]),
];
export const infoOf = (id: string) => GAMES.find(g => g.id === id);
const LOAD: Record<Wall, () => Promise<Record<string, Game>>> = { classic: () => import('./classic'), modern: () => import('./modern'), ours: () => import('./ours') };
export const load = async (id: string): Promise<Game> => (await LOAD[infoOf(id)!.wall]())[id];
