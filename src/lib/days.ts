/** Today on the person's own calendar, as 2026-12-29. */
export const today = () => dayOf(new Date());
export function dayOf(t: Date): string {
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}
export function niceDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}
/** "today", "tomorrow", "yesterday" or "on Saturday", and the whole date when it is further away. */
export function niceWhen(day: string, now = new Date()): string {
  const [y, m, d] = day.split('-').map(Number), far = Math.round((new Date(y, m - 1, d).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86_400_000);
  return far === 0 ? 'today' : far === 1 ? 'tomorrow' : far === -1 ? 'yesterday' : 'on ' + (Math.abs(far) < 7 ? new Date(y, m - 1, d).toLocaleDateString('en', { weekday: 'long' }) : niceDay(day));
}
