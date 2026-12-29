import type { Idea } from '../../shared/types';
import { pictureUrl } from '../lib/art';
import { usePhotos } from '../lib/photos';
import { session } from '../lib/session';
import type { Project } from '../lib/shelf';

export function Picture({ idea, big }: { idea: Idea | Project; big?: boolean }) {
  const photo = 'made' in idea ? idea.made?.photo : undefined;
  const [url] = usePhotos([photo]);
  const drawing = session.use().drawing.includes(idea.id) && !url && !idea.pic;
  const src = url || pictureUrl(idea);
  return (
    <div className="pic" style={big ? { viewTransitionName: 'pic' } : undefined}>
      <img key={src.length} src={src} alt={`${url ? 'Photo' : 'Drawing'} of ${idea.title}`} />
      {drawing && <span className="pic-wait">Claude is drawing this</span>}
    </div>
  );
}
