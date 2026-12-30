export type Want = 'any' | 'useful' | 'decor' | 'elec' | 'gift';
export type Kind = 'useful' | 'storage' | 'decor' | 'art' | 'light' | 'gadget' | 'furniture' | 'kitchen' | 'garden' | 'toy' | 'wear' | 'music' | 'paper';
export type Size = 1 | 2 | 3;
export type Nudge = '' | 'easier' | 'cheaper';

export interface Answers { want: Want; time: Size; stuff: string; about: string; /** Have they used a soldering iron? Only asked for electronics. */ solder?: Size }

/** One step. `warn` repeats a danger right where it happens. */
export interface Step { when: string; do: string; warn?: string }

export interface Idea {
  id: string; ai: boolean; title: string; why: string;
  /** One short line that says what the thing is. */
  pitch: string;
  /** What sort of thing it is. Ideas saved by the first version have none. */
  kind?: Kind;
  level: Size; time: Size; cost: 0 | 1 | 2 | 3;
  gather: string[]; buy: string[]; tools: string[];
  steps: Step[];
  stuck: string; safety: string;
  /** Plain SVG shapes drawn by Claude, already cleaned. */
  pic?: string;
}

/** The two things the app asks Claude to do. The browser sends one of these, never a prompt of its own. */
export type Task =
  | { task: 'ideas'; answers: Answers; seen: string[]; nudge: Nudge }
  | { task: 'picture'; title: string; pitch: string; materials: string[] };

export type AiError = 'no_key' | 'setup' | 'too_many' | 'busy' | 'refused' | 'slow' | 'offline' | 'not_allowed' | 'sign_in' | 'failed';

/** One line of the server's streamed reply. */
export type Line = { t: string } | { wait: true } | { done: true } | { error: AiError };
