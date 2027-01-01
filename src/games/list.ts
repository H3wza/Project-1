// Every game in the secret arcade, in the order they stand along the walls. The games themselves are only downloaded when someone comes in.
import type { Game } from './kit';

export type Wall = 'classic' | 'modern' | 'ours';
export interface Info { id: string; wall: Wall; name: string; /** What to do, in one line. */ goal: string; /** With a keyboard or mouse, and by touch. */ keys: string; touch: string }
export const WALLS: { id: Wall; name: string; note: string }[] = [{ id: 'classic', name: 'Classic', note: 'The ones everybody knows.' }, { id: 'modern', name: 'Modern', note: 'The ones people play on the bus.' }, { id: 'ours', name: 'Originals', note: 'Made for this room.' }];
const all = (wall: Wall, list: [string, string, string, string, string][]): Info[] => list.map(([id, name, goal, keys, touch]) => ({ id, wall, name, goal, keys, touch }));
export const GAMES: Info[] = [
  ...all('classic', [
    ['snake', 'Snake', 'Eat, grow, and do not bite yourself.', 'Arrow keys', 'Swipe to turn'],
    ['blocks', 'Falling Blocks', 'Fill whole rows to clear them.', 'Arrows move and turn, space drops', 'Drag to move, tap to turn, swipe down to drop'],
    ['bricks', 'Brick Breaker', 'Keep the ball up and break every brick.', 'Mouse or arrow keys', 'Slide your finger'],
    ['duel', 'Paddle Duel', 'Get the ball past the robot.', 'Mouse or arrow keys', 'Slide your finger'],
    ['raiders', 'Star Raiders', 'Stop the raiders before they land.', 'Mouse or arrow keys. It shoots by itself', 'Slide your finger. It shoots by itself'],
    ['munch', 'Maze Munch', 'Eat every bolt and stay away from the magnets.', 'Arrow keys', 'Swipe to turn'],
    ['mines', 'Mine Finder', 'A number says how many mines touch it.', 'Click opens. Right click or F puts a flag', 'Tap opens, hold puts a flag'],
    ['pairs', 'Memory Pairs', 'Turn two cards that are the same.', 'Click, or arrows and space', 'Tap a card'],
    ['four', 'Four in a Row', 'Get four in a line before the robot does.', 'Click a column, or arrows and space', 'Tap a column'],
    ['copycat', 'Copycat Lights', 'Repeat the lights in the same order.', 'Click, or arrows and space', 'Tap the lights'],
  ]),
  ...all('modern', [
    ['tiles', '2048', 'Slide equal numbers into each other.', 'Arrow keys', 'Swipe'],
    ['flappy', 'Flappy Robin', 'Fly through the gaps.', 'Space or click', 'Tap to flap'],
    ['words', 'Word Guess', 'Find the word in six tries. Green is right, yellow is in the wrong place.', 'Type, then press Enter', 'Tap the letters'],
    ['stack', 'Stack Up', 'Drop each floor right on top of the last.', 'Space or click', 'Tap to drop'],
    ['hop', 'Sky Hop', 'Jump as high as you can.', 'Mouse or arrow keys', 'Slide your finger'],
    ['road', 'Road Hopper', 'Cross the roads and the rivers.', 'Arrow keys', 'Tap to hop, swipe to turn'],
    ['planets', 'Planet Drop', 'Two of the same planet become a bigger one.', 'Move the mouse and click, or arrows and space', 'Drag, then let go'],
    ['notes', 'Note Rush', 'Hit the dark tiles in order and play the song.', 'D F J K, or click', 'Tap the lowest dark tile'],
    ['slash', 'Fruit Slash', 'Slice the fruit, but never a bomb.', 'Drag the mouse, or hold space with the arrows', 'Swipe through the fruit'],
    ['tubes', 'Colour Tubes', 'Pour until every tube has one colour.', 'Click, or arrows and space', 'Tap a tube, then another'],
  ]),
  ...all('ours', [
    ['cut', 'Perfect Cut', 'Saw off exactly the part it asks for.', 'Drag a line, or hold space with the arrows', 'Draw a line across'],
    ['selves', 'Past Me', 'Every star wakes a copy of you that walks where you walked. Do not touch it.', 'Mouse or arrow keys', 'Slide your finger'],
    ['echo', 'Echo Cave', 'It is dark. Send out a sound to see the walls, and find the star.', 'Arrows walk, space calls', 'Swipe to walk, tap to call'],
    ['cat', 'Sneaky Cat', 'Tiptoe to the biscuits, and stand still when the cat looks.', 'Hold space or the mouse', 'Hold to walk'],
    ['sorter', 'Shop Sorter', 'Send each thing to the shop where it belongs.', 'Arrow keys', 'Swipe to a shop'],
    ['paint', 'Paint Mixer', 'Mix the same colour from drops of paint.', 'Click, or arrows and space', 'Tap the paints'],
    ['pour', 'Just Enough', 'Pour up to the line, and not a drop more.', 'Hold space or the mouse', 'Hold to pour'],
    ['ear', 'By Ear', 'Listen to the bell, then find the same note.', 'Left and right, up to listen, space to ring', 'Slide to find the note'],
    ['orbit', 'Orbit Hop', 'Let go at the right moment and reach the next planet.', 'Space or click', 'Tap to let go'],
    ['wires', 'Wake the Robot', 'Turn the wires until the power reaches every robot.', 'Click, or arrows and space', 'Tap a wire to turn it'],
  ]),
];
export const infoOf = (id: string) => GAMES.find(g => g.id === id);
const LOAD: Record<Wall, () => Promise<Record<string, Game>>> = { classic: () => import('./classic'), modern: () => import('./modern'), ours: () => import('./ours') };
export const load = async (id: string): Promise<Game> => (await LOAD[infoOf(id)!.wall]())[id];
