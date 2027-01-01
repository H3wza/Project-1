export type Want = 'any' | 'useful' | 'decor' | 'elec' | 'gift';
export type Kind = 'useful' | 'storage' | 'decor' | 'art' | 'light' | 'gadget' | 'furniture' | 'kitchen' | 'garden' | 'toy' | 'wear' | 'music' | 'paper';
export type Size = 1 | 2 | 3;
/** How long something takes, from about an hour to a few weeks. */
export type Time = 0 | Size;
export type Nudge = '' | 'easier' | 'cheaper';

export interface Answers { want: Want; time: Time; stuff: string; about: string; /** The question of each room: soldering for electronics, tools for useful things, colours for decorations, and who a gift is for. */ solder?: Size; tools?: Size; colour?: 1 | 2 | 3 | 4; who?: 1 | 2 | 3 | 4; /** Only in the lodge: make something new, or mend something they own. */ mend?: 1 | 2 }

/** One step. `warn` repeats a danger right where it happens. */
export interface Step { when: string; do: string; warn?: string }

export interface Idea {
  id: string; ai: boolean; title: string; why: string;
  /** One short line that says what the thing is. */
  pitch: string;
  /** What sort of thing it is. Ideas saved by the first version have none. */
  kind?: Kind;
  /** What the person asked for when they got it. Older ideas have none. */
  want?: Want;
  level: Size; time: Time; cost: 0 | 1 | 2 | 3;
  gather: string[]; buy: string[]; tools: string[];
  steps: Step[];
  stuck: string; safety: string;
  /** Plain SVG shapes drawn by Claude, already cleaned. */
  pic?: string;
}

/** The four things the app asks Claude to do. The browser sends one of these, never a prompt of its own. */
export type Task =
  | { task: 'ideas'; answers: Answers; seen: string[]; nudge: Nudge }
  | { task: 'picture'; title: string; pitch: string; materials: string[] }
  | { task: 'help'; title: string; step: string; before: string[]; have: string[]; question: string }
  /** `image` is a small JPEG, as base64. */
  | { task: 'photo'; image: string };

export type AiError = 'no_key' | 'setup' | 'too_many' | 'busy' | 'refused' | 'slow' | 'offline' | 'not_allowed' | 'sign_in' | 'used_up' | 'failed';

/** One line of the server's streamed reply. */
export type Line = { t: string } | { wait: true } | { done: true } | { error: AiError };
