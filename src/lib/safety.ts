import type { Idea } from '../../shared/types';

type Parts = Pick<Idea, 'gather' | 'buy' | 'steps' | 'safety'> & { tools?: string[] };
const ROUND = /\b(coin|button)[- ](cell|batter)|\b(CR|LR)\d{2,4}\b|(^|[^\w-])SR\d{2,4}\b/i; // HC-SR501 is a sensor, not a battery
const COIN = 'Small round batteries can badly burn a child’s throat within two hours if swallowed. Use a holder that closes with a screw, and keep spare ones locked away.';

/** Dangers that a project may forget to name: what brings it along, how its own text would name it, and what to say if it does not. The worst come first. */
const DANGERS: [RegExp, RegExp, string][] = [
  [/\bsolder(ing)?\b(?! ?-?less)/i, /(?=.*solder)(?=.*(hot|burn))/is, 'A soldering iron burns skin at once. Rest it in its stand, open a window and wash your hands after.'],
  [/\b(drill|jigsaw|circular saw|sander|rotary tool|electric saw)\b/i, /eye|glasses|goggles/i, 'Wear eye protection when you drill or use a power tool, and clamp the piece down.'],
  [/\b(magnets?)\b/i, /swallow|away from (small )?children|magnet[^.]*(child|pinch)|child[^.]*magnet/i, 'Keep small magnets away from children. Swallowed magnets need a doctor at once.'],
  [/\b(craft|utility|sharp|box|hobby|paper) ?knife\b|\bcutter\b|\bscalpel\b/i, /knife|blade|sharp|cut (yourself|away)|fingers/i, 'A sharp knife slips easily. Cut away from your fingers, on a board, a little at a time.'],
  [/\b(glue gun|hot glue)\b/i, /hot|burn/i, 'Glue from a glue gun is hot enough to burn. Let it cool before you touch it.'],
  [/\b(iron it|iron the|ironing|clothes iron|an iron|hot iron)\b|^iron$/im, /hot|burn|steam/i, 'An iron is hot. Do not leave it alone, and let it cool before you put it away.'],
  [/\b(varnish|lacquer|spray paint|white spirit|paint thinner|resin)\b/i, /fresh air|window|outside|outdoors|fumes|smell/i, 'Use varnish, spray and strong paint with a window open or outside, and away from flames.'],
  [/\b(sander|mdf|old paint|sand off)\b/i, /dust|mask|fresh air|outside|outdoors/i, 'Sand with a window open or outside, and do not breathe in the dust.'],
];
/** What an idea from live AI says when it names no danger of its own. */
const PLAIN = 'Read every step before you start, and stop if something feels unsafe.';

/** What the "Stay safe" box says. If a project uses a small round battery, that danger is always named, whoever wrote the project. Of the other dangers that it forgot to name, at most two are added. */
export function safetyOf(idea: Parts): string {
  const all = [...idea.gather, ...idea.buy, ...(idea.tools ?? []), ...idea.steps.map(s => s.do)].join('\n'), named = [idea.safety, ...idea.steps.map(s => s.warn ?? '')].join(' ');
  const more = DANGERS.filter(([has, said]) => has.test(all) && !said.test(named)).slice(0, 2).map(d => d[2]);
  return [idea.safety || (more.length ? '' : PLAIN), ...more, ROUND.test(all) && COIN].filter(Boolean).join(' ');
}

// What no idea may ask for. It is the last net under ideas from live AI and pasted ones. The prompt already asks Claude to stay away from all of it.
const MIX = [/\bbleach\b/i, /\bammonia\b|\bvinegar\b|\bacid\b|drain cleaner/i] as const;
const NEVER: RegExp[] = [
  /\bmains (power|voltage|electricity|cable|lead|wire|wiring|plug|current)\b|\b(110|115|120|220|230|240) ?-?v(olts?)?\b|\b(rewire|hard-?wire)\b/i,
  /\b(cut|strip|splice|open|wire)\b[^.]{0,40}\b(wall (socket|outlet|plug)|extension (cord|lead|cable)|power (cord|strip)|light switch|fuse ?box)\b/i,
  /\b(18650|21700|li-?po)\b|\b(open|pry|cut|break|take apart|pull apart|solder|build|puncture|dismantle)\b[^.]{0,50}\b(lithium|li-?ion|laptop battery|phone battery|power bank|battery pack)\b/i,
  /microwave (oven )?(transformer|capacitor|magnetron)|high[- ]voltage|lichtenberg|fractal burning|\btaser\b|stun gun|tesla coil|\bflyback\b/i,
  /\b(sul(ph|f)uric|hydrochloric|muriatic|nitric|hydrofluoric) acid\b|\bcaustic soda\b|\bsodium hydroxide\b|\blye\b|\bdrain cleaner\b|\basbestos\b/i,
  /\b(petrol|gasoline|kerosene|lighter fluid|rubbing alcohol burner|napalm|thermite|gunpowder|black powder|potassium nitrate|saltpet(re|er)|match heads|explosives?|detonator|ammunition)\b/i,
  /\b(make|making|build|building|home-?made|pipe|smoke|petrol|nail)\b[^.]{0,20}\b(bombs?|firecrackers?|fireworks?|rocket fuel|grenade)\b/i,
  /\b(crossbow|blow ?gun|throwing (star|knife|knives)|brass knuckles|knuckle ?duster|(potato|spud|zip|pipe|pellet|air) (gun|cannon)|pepper spray|switchblade|dagger)\b/i,
  /\bdry ice\b[^.]{0,80}\b(bottle|jar|seal|closed|lid)|\b(cut|drill|open|saw|pierce|heat)\b[^.]{0,30}\b(aerosol|spray can|propane|butane|gas (bottle|cylinder|canister)|fire extinguisher)\b/i,
  /\b(car seat|climbing (harness|rope)|safety harness|motorcycle helmet|bike helmet|baby (sling|carrier)|brake pads?)\b/i,
];
const WARNS = /\b(never|not|don[’']?t|no|avoid|without|instead of|rather than|keep away|away from)\b/i;
/** True when an idea asks for something that could kill or badly hurt a beginner. Sentences that warn against it do not count. It knows the worst cases only, so it does not prove that an idea is safe. */
export function tooDangerous(idea: Pick<Idea, 'title' | 'pitch' | 'gather' | 'buy' | 'tools' | 'steps'>): boolean {
  const text = [idea.title, idea.pitch, ...idea.gather, ...idea.buy, ...idea.tools, ...idea.steps.map(s => s.do)].flatMap(t => t.split(/(?<=[.!?;])\s+/)).filter(s => !WARNS.test(s)).join('\n');
  return NEVER.some(r => r.test(text)) || MIX.every(r => r.test(text));
}
