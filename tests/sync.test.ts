import { describe, expect, it } from 'vitest';
import { lastOf, mergeOne, reconcile, same, type Kept, type Last } from '../src/lib/merge';
import type { Made, Project } from '../src/lib/shelf';

const idea = (id: string, more: Partial<Project> = {}): Project => ({ id, ai: true, title: id, why: '', pitch: 'x', level: 1, time: 1, cost: 1, gather: ['a'], buy: [], tools: [], steps: [1, 2, 3, 4].map(n => ({ when: `${n}`, do: 'x' })), stuck: '', safety: '', ticks: [], at: 5, ...more });
const made = (at: number, photo?: string): Made => ({ on: '2027-01-01', at, time: 1, hard: 1, points: 20, ...(photo && { photo }) });

/** A phone or computer, and what it does to its own list. */
class Device {
  shelf: Project[] = []; last: Record<string, Last> = {}; removed: string[] = [];
  constructor(public account: Map<string, Kept>) {}
  sync() { const p = reconcile(this.shelf, this.account, this.last, this.removed, 1); if (p.shelf) this.shelf = p.shelf; for (const k of p.push) this.account.set(k.id, k); this.last = p.last; this.removed = this.removed.filter(x => !p.settled.includes(x)); return p; }
  put(p: Project) { this.removed = this.removed.filter(x => x !== p.id); this.shelf = this.get(p.id) ? this.shelf.map(x => (x.id === p.id ? p : x)) : [p, ...this.shelf]; }
  drop(id: string) { if (!this.get(id)) return; this.shelf = this.shelf.filter(p => p.id !== id); this.removed.push(id); }
  get = (id: string) => this.shelf.find(p => p.id === id);
}
const two = () => { const account = new Map<string, Kept>(); return [new Device(account), new Device(account)] as const; };

describe('the same projects on two devices', () => {
  it('joins what was already on both, and loses nothing', () => {
    const [phone, desk] = two(); phone.put(idea('a', { ticks: [0, 1] })); phone.put(idea('m', { made: made(3, 'p') })); desk.put(idea('a', { ticks: [2] })); desk.put(idea('b', { made: made(2) })); desk.put(idea('m', { ticks: [1] }));
    phone.sync(); desk.sync(); phone.sync();
    for (const d of [phone, desk]) { expect(d.shelf.map(p => p.id).sort()).toEqual(['a', 'b', 'm']); expect(d.get('a')!.ticks).toEqual([0, 1, 2]); expect(d.get('m')!.made!.photo).toBe('p'); expect(d.get('b')!.made).toBeTruthy(); }
    expect(phone.sync()).toMatchObject({ push: [], shelf: null }); expect(desk.sync()).toMatchObject({ push: [], shelf: null });
  });
  it('carries over ticks, unticking, finishing, taking back and removing', () => {
    const [phone, desk] = two(); phone.put(idea('a', { ticks: [0, 1] })); phone.put(idea('b')); phone.sync(); desk.sync();
    desk.put({ ...desk.get('a')!, ticks: [0] }); phone.put({ ...phone.get('a')!, ticks: [0, 1, 3] }); desk.sync(); phone.sync(); desk.sync(); expect(desk.get('a')!.ticks).toEqual([0, 3]); expect(phone.get('a')!.ticks).toEqual([0, 3]);
    desk.put({ ...desk.get('a')!, made: made(9) }); desk.sync(); phone.sync(); expect(phone.get('a')!.made!.at).toBe(9);
    phone.put({ ...phone.get('a')!, made: undefined }); phone.sync(); desk.sync(); expect(desk.get('a')!.made).toBeUndefined();
    phone.drop('b'); phone.sync(); desk.sync(); expect(desk.get('b')).toBeUndefined(); desk.put(idea('b')); desk.sync(); phone.sync(); expect(phone.get('b')).toBeTruthy(); // and saved again
  });
  it('keeps a project that one device removed while the other went on with it', () => {
    const [phone, desk] = two(); phone.put(idea('a')); phone.sync(); desk.sync(); phone.drop('a'); desk.put({ ...desk.get('a')!, made: made(4) }); phone.sync(); desk.sync(); phone.sync(); expect(phone.get('a')!.made).toBeTruthy(); expect(desk.get('a')!.made).toBeTruthy();
  });
  it('never empties a device when the account is empty, or the account when a browser was cleared', () => {
    const [phone, desk] = two(); phone.put(idea('a')); phone.sync(); phone.account.clear(); phone.sync(); expect(phone.get('a')).toBeTruthy(); expect(phone.account.has('a')).toBe(true);
    phone.shelf = []; phone.last = {}; phone.sync(); expect(phone.get('a')).toBeTruthy(); desk.sync(); expect(desk.get('a')).toBeTruthy();
    phone.shelf = []; phone.sync(); expect(phone.get('a')).toBeTruthy(); // only the list was damaged
  });
  it('fills in a picture that only one of them has', () => expect(mergeOne(idea('a'), idea('a', { pic: '<g/>' }), lastOf(idea('a'))).pic).toBe('<g/>'));
  it('agrees after any mix of changes, and never loses a finished project', () => {
    let seed = 7; const any = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let round = 0; round < 300; round++) {
      const [phone, desk] = two(), all = [phone, desk]; let t = 10; const undone = new Set<string>(), finished = new Set<string>();
      for (let k = 0; k < 30; k++) {
        const d = all[any(2)], id = 'abc'[any(3)], p = d.get(id);
        switch (any(7)) {
          case 0: if (!p) d.put(idea(id)); break;
          case 1: case 2: if (p) { const n = any(4); d.put({ ...p, ticks: p.ticks.includes(n) ? p.ticks.filter(x => x !== n) : [...p.ticks, n] }); } break;
          case 3: if (p && !p.made) { d.put({ ...p, made: made(t++) }); finished.add(id); } break;
          case 4: if (p?.made) { d.put({ ...p, made: undefined }); undone.add(id); } break;
          case 5: if (p && !p.made) d.drop(id); break;
          default: d.sync();
        }
      }
      phone.sync(); desk.sync(); phone.sync(); desk.sync(); const sort = (d: Device) => [...d.shelf].sort((a, b) => (a.id < b.id ? -1 : 1)).map(p => ({ ...p, ticks: [...p.ticks].sort() }));
      expect(same(sort(phone), sort(desk))).toBe(true); expect(phone.sync().push).toEqual([]);
      for (const id of finished) if (!undone.has(id)) expect(phone.get(id)?.made, `${round} ${id}`).toBeTruthy();
    }
  });
  it('moves a planned day, and takes it away again', () => {
    const [a, b] = two(); a.put(idea('x', { due: '2027-01-09' })); a.sync(); b.sync(); expect(b.get('x')!.due).toBe('2027-01-09');
    b.put({ ...b.get('x')!, due: undefined }); b.sync(); a.sync(); b.sync(); expect([a.get('x')!.due, b.get('x')!.due]).toEqual([undefined, undefined]);
  });
});
