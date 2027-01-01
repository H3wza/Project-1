import type { Kind, Size, Time, Want } from './types.js';
export const WANTS: Record<Want, string> = { any: 'Anything', useful: 'Something useful', decor: 'A decoration', elec: 'Something electronic', gift: 'A gift' };
/** The label on every idea. Claude picks one, using the hint to choose, and people see the hint after the words "This type". Add or rename labels here. */
export const KINDS: Record<Kind, { label: string; hint: string }> = {
  useful: { label: 'Useful item', hint: 'solves an everyday problem' },
  storage: { label: 'Storage', hint: 'holds or tidies things' },
  decor: { label: 'Decor piece', hint: 'makes a room look nicer' },
  art: { label: 'Art piece', hint: 'is made mainly to be looked at, like a picture or sculpture' },
  light: { label: 'Lamp or light', hint: 'gives light' },
  gadget: { label: 'Gadget', hint: 'uses a battery, or moving parts that do a job' },
  furniture: { label: 'Furniture', hint: 'is a stool, shelf or small table' },
  kitchen: { label: 'Kitchen item', hint: 'is for cooking, eating or drinking' },
  garden: { label: 'Plants and garden', hint: 'is for plants, a balcony or outdoors' },
  toy: { label: 'Toy or game', hint: 'is for playing with' },
  wear: { label: 'Wear or carry', hint: 'is something you wear or carry, like jewellery or a bag' },
  music: { label: 'Music and sound', hint: 'makes sound or makes it louder' },
  paper: { label: 'Paper and desk', hint: 'covers cards, notebooks and desk things' },
};
export const TIMES: Record<Time, string> = { 0: 'About an\u00a0hour', 1: 'An afternoon', 2: 'A weekend', 3: 'A few weeks' };
export const SOLDER: Record<Size, string> = { 1: 'No', 2: 'A little', 3: 'Yes' };
export const TOOLS: Record<Size, string> = { 1: 'Scissors and glue', 2: 'Hand tools', 3: 'Power tools too' };
export const COLOURS: Record<1 | 2 | 3 | 4, string> = { 1: 'Warm', 2: 'Cool', 3: 'Natural', 4: 'Bright' };
export const WHO: Record<1 | 2 | 3 | 4, string> = { 1: 'A friend', 2: 'Family', 3: 'A partner', 4: 'A child' };
export const MENDS: Record<1 | 2, string> = { 1: 'Make something', 2: 'Mend something' };
export const LEVELS: Record<Size, string> = { 1: 'Easy', 2: 'Medium', 3: 'Advanced' };
export const COSTS = ['Free', 'Low cost', 'Medium cost', 'Higher cost'] as const;
export const COMMON = ['Cardboard', 'Glass jars', 'Old clothes', 'Wood scraps', 'Plastic bottles'];
