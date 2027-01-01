import type { Idea } from '../../shared/types';

const ROUND = /\b(coin|button)[- ](cell|batter)|\b(CR|LR)\d{2,4}\b|(^|[^\w-])SR\d{2,4}\b/i; // HC-SR501 is a sensor, not a battery
/** What the "Stay safe" box says. If a project uses a small round battery, that danger is always named, whoever wrote the project. */
export function safetyOf(idea: Pick<Idea, 'gather' | 'buy' | 'steps' | 'safety'>): string {
  const all = [...idea.gather, ...idea.buy, ...idea.steps.map(s => s.do)].join(' ');
  return [idea.safety, ROUND.test(all) && 'Small round batteries can badly burn a child’s throat within two hours if swallowed. Use a holder that closes with a screw, and keep spare ones locked away.'].filter(Boolean).join(' ');
}
