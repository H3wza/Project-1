// Everything a person keeps: saved ideas, ticked steps, finished projects and points. It lives in this browser.
import type { Idea, Size } from '../../shared/types';
import { createStore, disk } from './store';
import { deletePhoto } from './photos';

export interface Made { on: string; at: number; time: Size; hard: Size; points: number; photo?: string }
export interface Project extends Idea { ticks: number[]; at: number; made?: Made }

const read = () => disk.get<Project[]>('projects', []).filter(p => p?.id && p.title && Array.isArray(p.steps));
const store = createStore<{ items: Project[]; kept: boolean }>({ items: read(), kept: true });
const write = (items: Project[]) => store.set({ items, kept: disk.set('projects', items) });

// Another tab changed something, so follow it.
addEventListener('storage', e => { if (e.key === 'hearthmade.projects') store.patch({ items: read() }); });

const dropped = new Map<string, Project>(); // so pressing Saved by mistake, then Save, brings the ticked steps back

export const shelf = {
  use: store.use,
  get: (id: string) => store.get().items.find(p => p.id === id),
  save(idea: Idea, change: Partial<Project> = {}): Project {
    const { items } = store.get(), old = items.find(p => p.id === idea.id);
    const next: Project = { ticks: [], at: Date.now(), ...idea, ...(old ?? dropped.get(idea.id)), ...change };
    write(old ? items.map(p => (p.id === idea.id ? next : p)) : [next, ...items]);
    return next;
  },
  remove(id: string) {
    const was = shelf.get(id), photo = was?.made?.photo;
    if (was && !was.made) dropped.set(id, was);
    write(store.get().items.filter(p => p.id !== id));
    if (photo) void deletePhoto(photo);
  },
};

export const madeOf = (items: Project[]) => items.filter(p => p.made).sort((a, b) => b.made!.at - a.made!.at);
export const waitingOf = (items: Project[]) => items.filter(p => !p.made).sort((a, b) => b.at - a.at);
export const totalOf = (items: Project[]) => items.reduce((n, p) => n + (p.made?.points ?? 0), 0);
