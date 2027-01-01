// Photos of finished projects. They stay in this browser. Only lib/sync.ts copies them, to the person's own private place in their account.
import { useEffect, useState } from 'react';

let opening: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  return (opening ??= new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open('hearthmade', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }).catch(e => { opening = null; throw e; }));
}
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await open()).transaction('photos', mode);
  return new Promise((ok, no) => {
    const r = work(tx.objectStore('photos'));
    tx.oncomplete = () => ok(r.result);
    tx.onabort = tx.onerror = () => no(tx.error);
  });
}

const urls = new Map<string, Promise<string>>();
export async function savePhoto(photo: Blob): Promise<string> {
  const id = crypto.randomUUID();
  await run('readwrite', s => s.put(photo, id));
  return id;
}
/** Keeps a photo that came from another device, under the name it already has. */
export async function putPhoto(id: string, photo: Blob) { await run('readwrite', s => s.put(photo, id)); urls.delete(id); }
/** The photo itself, or nothing if it is not there. */
export const readPhoto = (id: string) => run<Blob | undefined>('readonly', s => s.get(id)).catch(() => undefined);
export async function deletePhoto(id: string) {
  const url = urls.get(id); urls.delete(id);
  void url?.then(u => u && URL.revokeObjectURL(u));
  await run('readwrite', s => s.delete(id)).catch(() => {});
}
/** Throws every photo away. */
export const clearPhotos = () => run('readwrite', s => s.clear()).catch(() => undefined);
function photoUrl(id: string): Promise<string> {
  if (!urls.has(id)) urls.set(id, run<Blob | undefined>('readonly', s => s.get(id)).then(b => (b ? URL.createObjectURL(b) : '')).catch(() => ''));
  return urls.get(id)!;
}

/** Addresses for a list of photo ids. An empty string means not loaded, or not there. */
export const usePhotos = (ids: (string | undefined)[]) => useAlbum(ids).urls;
/** The same, with `ready` once every photo has been looked up. */
export function useAlbum(ids: (string | undefined)[]): { urls: string[]; ready: boolean } {
  const key = ids.join(' ');
  const [found, setFound] = useState<{ key: string; urls: string[] }>({ key: '', urls: [] });
  useEffect(() => {
    let live = true;
    void Promise.all(key.split(' ').map(id => (id ? photoUrl(id) : ''))).then(u => { if (live) setFound({ key, urls: u }); });
    return () => { live = false; };
  }, [key]);
  return found.key === key ? { urls: found.urls, ready: true } : { urls: ids.map(() => ''), ready: !ids.some(Boolean) };
}

/** Shrinks a photo before it is kept, and turns it the right way up. */
export async function shrinkPhoto(file: Blob, most = 1400, quality = 0.85): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, most / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('blank'))), 'image/jpeg', quality));
}
