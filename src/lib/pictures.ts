// Pictures of finished projects, for the walls of the lodge and the museum and for the small strip under the museum room.
import { BLANK, pictureUrl } from './art';
import type { Project } from './shelf';
import { models } from './stage';

export const image = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export type Paper = HTMLCanvasElement | HTMLImageElement | null;
const drawn = new Map<string, Promise<Paper>>();
/** One finished project as a picture: the person's photo if there is one, or else the drawing as a model. The lodge and the museum share them. */
export function picture(p: Project, photo: string): Promise<Paper> {
  const key = `${p.id} ${p.pic?.length ?? 0} ${photo}`, had = drawn.get(key); if (had) return had;
  const work = (async () => {
    const m = await models(), c = document.createElement('canvas'); c.width = 640; c.height = 416;
    if (photo) { const from = await image(photo); if (!from) return null; c.height = Math.round(640 * from.height / from.width); c.getContext('2d')!.drawImage(from, 0, 0, 640, c.height); return c; }
    return m?.paint(c, { id: p.id, pic: p.pic || BLANK }) ? c : image(pictureUrl(p));
  })();
  drawn.set(key, work); if (drawn.size > 24) drawn.delete(drawn.keys().next().value!); return work;
}
/** One at a time with a short rest between them, so the place on screen keeps moving. */
export async function pictures(made: Project[], photos: string[], wanted: () => boolean) {
  const all: Paper[] = []; for (const [i, p] of made.entries()) { if (!wanted()) break; all.push(await picture(p, photos[i])); await new Promise(ok => setTimeout(ok, 16)); } return all;
}
