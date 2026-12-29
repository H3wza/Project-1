import { useEffect, useRef } from 'react';
import { BLANK, pictureUrl } from '../lib/art';
import { route } from '../lib/nav';
import { party } from '../lib/party';
import { usePhotos } from '../lib/photos';
import { rankOf } from '../lib/points';
import { session } from '../lib/session';
import { madeOf, shelf, totalOf } from '../lib/shelf';
import { aim, models, raise, stage, tell } from '../lib/stage';
import { look } from '../lib/theme';
import { Room } from './Room';

const night = matchMedia('(prefers-color-scheme:dark)');
const image = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

/** The lodge behind every page. It stays in place while pages change, and its camera moves instead. */
export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null), mode = stage.use(), { view } = route.use(), { waiting } = session.use(), { items } = shelf.use(), shade = look.use();
  const made = madeOf(items).slice(0, 7), photos = usePhotos(made.map(p => p.made!.photo)), rank = rankOf(totalOf(items));
  useEffect(() => { void raise(canvas.current!); }, []);
  useEffect(() => { document.body.dataset.stage = mode; }, [mode]);

  useEffect(() => { // where the camera goes, from the page and how far down it you are
    const place = () => {
      if (view !== 'start') { aim(view); tell(r => r.drift(Math.min(1, scrollY / 1100))); return; }
      const [one, two] = document.querySelectorAll('.walk'), far = (el: Element | undefined) => (el ? Math.max(0, Math.min(1, (innerHeight * 0.92 - el.getBoundingClientRect().top) / (innerHeight * 0.85))) : 0), a = far(one), b = far(two);
      tell(r => r.drift(0)); if (b > 0) aim('bench', 'wall', b); else aim('start', 'bench', a);
    };
    place(); addEventListener('scroll', place, { passive: true }); addEventListener('resize', place);
    return () => { removeEventListener('scroll', place); removeEventListener('resize', place); };
  }, [view]);
  useEffect(() => { const f = () => tell(r => r.dark(shade === 'dark' || (shade === 'system' && night.matches))); f(); night.addEventListener('change', f); return () => night.removeEventListener('change', f); }, [shade]);
  useEffect(() => { tell(r => r.rank(rank)); }, [rank]);
  useEffect(() => { tell(r => r.thinking(view === 'ideas' ? waiting : 0)); }, [waiting, view]);
  useEffect(() => { if (view === 'mine' && party.get()) tell(r => r.cheer()); }, [view]);

  const key = made.map((p, i) => p.id + (p.pic?.length ?? 0) + (p.made!.photo ? photos[i] || 'wait' : '')).join('|');
  useEffect(() => { // finished projects hang on the walls
    let live = true;
    void (async () => {
      const m = await models();
      const all = await Promise.all(made.map(async (p, i) => {
        if (photos[i]) return image(photos[i]);
        const c = document.createElement('canvas'); c.width = 640; c.height = 416;
        return m?.paint(c, { id: p.id, pic: p.pic || BLANK }) ? c : image(pictureUrl(p));
      }));
      if (live) tell(r => r.frames(all.filter(x => x !== null)));
    })();
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="stage" aria-hidden="true">
      {mode === 'flat' ? <Room box={view === 'mine' ? '500 0 700 700' : '0 0 1200 700'} /> : <canvas ref={canvas} className={mode} />}
    </div>
  );
}
