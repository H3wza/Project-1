// Minutes and seconds for the timer in Making mode.
/** 65 seconds is "1:05". */
export const left = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, two = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
/** How long this step asks you to wait, in minutes, or 0. */
export function waitIn(text: string) { const m = /(\d+)(?:\s*(?:to|-|–)\s*(\d+))?\s*(minute|min|hour)s?\b/i.exec(text); return m ? Math.min(720, Number(m[2] ?? m[1]) * (/hour/i.test(m[3]) ? 60 : 1)) : 0; }
