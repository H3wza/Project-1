// Minutes and seconds for the timer in making mode.
/** 65 seconds is "1:05". */
export const left = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
/** How long this step asks you to wait, in minutes, or 0. Of "2 to 3 hours" it takes the longer one. */
export function waitIn(text: string) {
  if (/\bovernight\b/i.test(text)) return 600; if (/\bhalf an hour\b/i.test(text)) return 30;
  const m = /\b(\d+|an?|one|two)(?:\s*(?:to|or|-|–)\s*(\d+))?\s*(minute|min|hour|day)s?\b/i.exec(text); if (!m) return 0;
  const n = Number(m[2] ?? m[1]) || (/two/i.test(m[1]) ? 2 : 1); return Math.min(2880, n * (/hour/i.test(m[3]) ? 60 : /day/i.test(m[3]) ? 1440 : 1));
}
/** "15 min", "2 h" or "1 h 30". */
export const spell = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`);
