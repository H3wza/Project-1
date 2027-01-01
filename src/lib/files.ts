// Ways to hand something to the person: as a file, or as text they can paste somewhere else. Inside Claude either one can be blocked, so each says honestly if it worked.
import { inClaude } from './ai';

type Downloads = { save(f: { filename: string; data: Blob }): Promise<unknown> };
/** `absent` means that files cannot be saved in this place at all. */
export async function saveFile(data: Blob, filename: string): Promise<'saved' | 'declined' | 'absent' | 'failed'> {
  if (inClaude()) {
    const d = await Promise.race([window.claude!.use!('downloads').catch(() => null), new Promise<null>(no => setTimeout(no, 12_000, null))]) as Downloads | null;
    if (!d) return 'absent';
    try { await d.save({ filename, data }); return 'saved'; } catch (e) { return (e as { code?: string })?.code === 'declined' ? 'declined' : 'failed'; }
  }
  const url = URL.createObjectURL(data), a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'saved';
}

/** Copies text. Where the new way is blocked it tries the old one, which needs no permission. */
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* blocked here, so try the old way */ }
  const box = document.createElement('textarea'), was = document.activeElement as HTMLElement | null;
  box.value = text; box.readOnly = true; box.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  (document.querySelector('dialog[open]') ?? document.body).append(box); // everything outside an open dialog is out of reach
  box.focus({ preventScroll: true }); box.select(); box.setSelectionRange(0, text.length);
  let done = false; try { done = document.execCommand('copy'); } catch { /* blocked too */ }
  box.remove(); was?.focus({ preventScroll: true }); return done;
}
