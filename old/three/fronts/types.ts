// What makes the outside of a shop its own. The street builds the plain shop, and then the room's own file dresses it.
import type * as T from 'three';
import type { Season } from '../../lib/season';
import type { kit, Mat } from '../kit';

export interface FrontTools extends ReturnType<typeof kit> {
  /** The shop. Its middle is on the ground in front of the wall, and it looks along +z, towards the street. Add everything to this. */
  g: T.Group;
  /** The width of the front (about 3.4 m), the middle of the window (1.95 wide, 1.6 high, at y 1.45) and of the door, and how high the wall goes. The name board is at y 2.86, from z 0.12. */
  w: number; wx: number; dx: number; up: number;
  /** Materials that the street uses already. Your own are fine too, but use few. */
  m: Record<'white' | 'iron' | 'brass' | 'sill' | 'pale' | 'oak' | 'planks' | 'stone' | 'snow' | 'lamp' | 'glass' | 'post' | 'render', T.Material>; front: Mat;
  std(o: T.MeshStandardMaterialParameters): Mat;
  /** A flat picture that faces the street and casts no shadow. */
  plane(w: number, h: number, mat: T.Material, x: number, y: number, z: number, to: T.Object3D): T.Mesh;
  /** A layer of snow, but only in winter. */
  cap(w: number, h: number, d: number, x: number, y: number, z: number, to: T.Object3D): void;
  /** Say which groups move. Everything else is joined into one shape with its light worked out beforehand, and cannot move any more. */
  moves(...o: T.Object3D[]): void;
  /** A soft light that is only bright in the evening. */
  halo(size: number, colour: string, x: number, y: number, z: number, strength: number): void;
  season: Season; snowy: boolean; small: boolean;
}
export interface Dressed {
  /** The colours of things that shine by themselves. `open` goes from 0 to 1 while someone points at the shop. */
  paint?(night: number, open: number): void;
  /** Moves things, many times a second. `open` goes from 0 to 1 while someone points at the shop. When nothing may move, `still` is true and everything should stand where it ends. */
  step?(dt: number, time: number, night: number, open: number, still: boolean): void;
}
export interface Front {
  paint: string; wall: 'red' | 'buff' | 'render' | 'white';
  /** False leaves the name board empty, so that you can make your own at y 2.86. */
  board?: boolean;
  /** False leaves out the two windows upstairs, so that you can make your own. Give the wall behind them something to do. */
  upstairs?: boolean;
  dress(k: FrontTools): Dressed;
}
