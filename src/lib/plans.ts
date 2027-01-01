// "When will you make it?" Someone who picks a day is more likely to begin. On that day, or the first visit after it, a small note says so once.
import { dayOf, niceWhen } from './days';
import { shelf, type Project } from './shelf';
import { createStore } from './store';

/** The id of the idea that is being asked about. */
export const askDay = createStore('');

const plus = (from: Date, n: number) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + n);
/** Three days to choose from: today, tomorrow, and the weekend, or next week when the weekend is already here. */
export function daysFrom(now = new Date()): { name: string; day: string }[] {
  const week = now.getDay(), far = week >= 5 ? 7 : 6 - week;
  return [{ name: 'Today', day: dayOf(now) }, { name: 'Tomorrow', day: dayOf(plus(now, 1)) }, { name: week >= 5 ? 'Next week' : 'Saturday', day: dayOf(plus(now, far)) }];
}
/** The project whose day has come. A day that is long gone is left alone. */
export function dueIn(items: Project[], now = new Date()): Project | undefined {
  const today = dayOf(now), old = dayOf(plus(now, -21));
  return items.filter(p => !p.made && p.due && p.due <= today && p.due >= old).sort((a, b) => (a.due! < b.due! ? 1 : -1))[0];
}
export const planFor = (p: Project, due?: string) => void shelf.save(p, { due });
export const plannedLine = (p: Project) => (p.due && p.due >= dayOf(new Date()) ? `You plan to make this ${niceWhen(p.due)}.` : '');
