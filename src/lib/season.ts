// The season outside, from today's date. It is an English town, so everyone gets the English seasons.
export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export const seasonOf = (day: Date): Season => (['winter', 'spring', 'summer', 'autumn'] as const)[Math.floor(((day.getMonth() + 1) % 12) / 3)];
/** How likely rain is each time the weather may change. In winter it snows instead. */
export const RAIN: Record<Season, number> = { winter: 0, spring: 0.4, summer: 0.2, autumn: 0.5 };

const ask = new URLSearchParams(globalThis.location?.search), named = ask.get('season') as Season;
/** To look at another season, add ?season=summer to the address. Add &weather=rain or &weather=dry to choose the weather. */
export const season: Season = named in RAIN ? named : seasonOf(new Date());
const fixed = ask.get('weather');
export const rainNow = () => season !== 'winter' && (fixed ? fixed === 'rain' : Math.random() < RAIN[season]);
