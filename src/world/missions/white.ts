// Mission 12: the world without colours (fx/paper.ts does the picture). `white` makes everything paper for
// one act and gives back what an act needs: the spot of colour that goes along with somebody, spots that
// stay, rings that run over the whole world, and how far red, yellow and blue are back.
import * as THREE from 'three';
import type { Paper } from '../../fx/paper';
import { V, type Actor, type Stage } from '../tales/stage';
import { friendAt } from './both';
import { mix } from './ghostkit';
import type { Saga } from './saga';

export type Mixed = [number, number, number];
export class White {
  readonly P: Paper; /** how big the spot of colour round the child (and round the friend) is (0 = the child is white, too) */ bubble = 0; /** colour that nobody walks on goes away in so many seconds (0 = it stays) */ fades = 0;
  /** those who carry colour with them */ readonly with = new Map<Actor, number>(); /** spots that stay */ readonly spots: { x: number; z: number; r: number; to: number }[] = [];
  private want: Mixed; private t = 0;
  constructor(private S: Stage, M: Saga, have: Mixed) {
    const P = this.P = M.T.paper; this.want = [...have]; const p = S.k.where(); if (!P.on) { P.start(); P.look(p.x, p.z, 120); } P.k = 1; P.have.set(...have); P.outside = P.sky = 0; P.ring.way = 0; S.every((dt) => this.update(dt));
  }
  private update(dt: number) {
    const P = this.P, p = this.S.k.where(), h = P.have, k = Math.min(1, dt * 1.6); this.t += dt; P.follow(p.x, p.z); h.set(mix(h.x, this.want[0], k), mix(h.y, this.want[1], k), mix(h.z, this.want[2], k)); for (const c of ['x', 'y', 'z'] as const) if (Math.abs(h[c] - Math.round(h[c])) < 0.01) h[c] = Math.round(h[c]);
    if (this.fades) P.fade(dt, this.fades); for (const s of this.spots) { s.r += (s.to - s.r) * Math.min(1, dt * 5); if (s.r > 0.05) P.paint(s.x, s.z, s.r); } if (this.bubble > 0.05) P.paint(p.x, p.z, this.bubble); if (this.bubble > 0.05) { const f = friendAt(this.S); if (f) P.paint(f.x, f.z, this.bubble); } for (const [a, r] of this.with) if (a.g.visible) P.paint(a.at.x, a.at.z, r);
  }
  /** red, yellow and blue come back (1) or go (0), slowly */ mix(r: number, y: number, b: number) { this.want = [r, y, b]; }
  /** a splash that stays */ splash(x: number, z: number, r: number, n = 50, c?: number[]) { const s = { x, z, r: 0.3, to: r }; this.spots.push(s); this.S.sparkle(V(x, this.S.k.ground(x, z) + 1, z), n, c ?? [0xff3b3b, 0xffd21f, 0x2f6bff, 0x5fc84e, 0xff8a1f, 0x8a3fd6], 6); return s; }
  /** A ring from here runs over the whole world: `way` -1 leaves white behind, 1 leaves colour. `fast` 1 = five seconds. */
  async ring(x: number, z: number, way: 1 | -1, fast = 1, on?: (r: number) => void) { const R = this.P.ring; R.x = x; R.z = z; R.r = 0; R.way = way; let t = 0; await this.S.until((dt) => { t += dt * fast; R.r = 2 * (Math.exp(t * 1.5) - 1); on?.(R.r); return R.r > 3200; }); if (way > 0) { this.P.outside = 1; this.P.wipe(1); this.P.sky = 1; } R.way = 0; }
}
/** the world is paper in this act; red, yellow and blue are back as far as `have` says */
export const white = (S: Stage, M: Saga, have: Mixed) => new White(S, M, have);
export { THREE };
