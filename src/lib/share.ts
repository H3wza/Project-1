// The picture to share: a finished project in a frame, with its name, in the colours of the room it came from.
import { LINK, NAME } from '../../shared/brand';
import { roomOf } from '../rooms';
import { COLOURS } from '../rooms/colours';
import { BLANK, pictureUrl } from './art';
import { niceDay } from './days';
import { readPhoto } from './photos';
import { image } from './pictures';
import type { Project } from './shelf';
import { models } from './stage';

const W = 1080, H = 1350, FACE = '"Familjen Grotesk",Figtree,sans-serif';
async function art(p: Project): Promise<HTMLCanvasElement | HTMLImageElement | null> {
  const photo = p.made?.photo && await readPhoto(p.made.photo);
  if (photo) { const url = URL.createObjectURL(photo), i = await image(url); URL.revokeObjectURL(url); if (i) return i; }
  const c = document.createElement('canvas'); c.width = 1280; c.height = 832;
  return (await models())?.paint(c, { id: p.id, pic: p.pic || BLANK }) ? c : image(pictureUrl(p));
}
/** Breaks words into lines no wider than `max`. */
export function lines(text: string, max: number, wide: (s: string) => number): string[] {
  const out: string[] = []; let now = '';
  for (const word of text.split(/\s+/)) { const more = now ? `${now} ${word}` : word; if (now && wide(more) > max) { out.push(now); now = word; } else now = more; }
  return now ? [...out, now] : out;
}
export async function sharePicture(p: Project): Promise<Blob> {
  const from = await art(p), c = document.createElement('canvas'), g = c.getContext('2d')!, q = COLOURS[roomOf(p)]; c.width = W; c.height = H;
  await Promise.all([document.fonts?.load(`700 64px ${FACE}`), document.fonts?.load('500 34px Figtree')]).catch(() => {});
  g.fillStyle = q.btn[0]; g.fillRect(0, 0, W, H);
  g.fillStyle = q.panel[0]; g.beginPath(); g.roundRect(44, 44, W - 88, H - 88, 36); g.fill();
  // the name first, because a long one leaves less room for the picture
  let size = 76, title: string[] = []; do { g.font = `700 ${size}px ${FACE}`; title = lines(p.title, W - 220, s => g.measureText(s).width); size -= 6; } while (title.length > 2 && size > 40); size += 6;
  const foot = H - 130, top = foot - 120 - (title.length - 1) * size * 1.12 - 70, room = top - size - 120;
  // the frame is as big as fits, in the picture's own shape
  const iw = from?.width || 400, ih = from?.height || 260, k = Math.min((W - 88 - 150) / iw, (room - 60) / ih), w = iw * k, h = ih * k, x = (W - w) / 2, y = 104 + (room - 60 - h) / 2;
  g.save(); g.shadowColor = '#0006'; g.shadowBlur = 34; g.shadowOffsetY = 16; g.fillStyle = '#6b4428'; g.fillRect(x - 30, y - 30, w + 60, h + 60); g.restore();
  g.fillStyle = '#8a5b38'; g.fillRect(x - 30, y - 30, w + 60, 8); g.fillStyle = '#fbf6ea'; g.fillRect(x - 14, y - 14, w + 28, h + 28); if (from) g.drawImage(from, x, y, w, h);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = q.ink[0]; g.font = `700 ${size}px ${FACE}`; title.forEach((t, i) => g.fillText(t, W / 2, top + i * size * 1.12));
  g.fillStyle = q.soft[0]; g.font = '500 34px Figtree,sans-serif'; g.fillText(`Made by hand, ${niceDay(p.made!.on)}`, W / 2, foot - 122);
  g.font = `700 38px ${FACE}`; const name = g.measureText(NAME).width, left = (W - name - 50) / 2; g.fillStyle = q.act[0]; g.textAlign = 'left'; g.fillText(NAME, left + 50, foot);
  g.save(); g.translate(left + 18, foot + 3); g.scale(0.28, 0.28); g.fillStyle = '#f08a2c'; g.fill(new Path2D('M0 0C-46 0-58-34-44-66-36-84-30-92-30-112-14-100-8-84-8-72 0-92 2-118-6-146 26-128 50-88 48-46 47-18 30 0 0 0z')); g.fillStyle = '#ffd27a'; g.fill(new Path2D('M3 0C-18 0-26-18-18-36-12-48-8-54-8-66 6-58 8-46 8-38 14-50 16-60 14-74 30-58 34-38 32-22 30-8 20 0 3 0z')); g.restore();
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('blank'))), 'image/jpeg', 0.92));
}
export const shareText = (p: Project) => `I made this: ${p.title}. Find something to make with ${NAME}: ${LINK}`;
