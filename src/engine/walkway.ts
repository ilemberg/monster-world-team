// Finds a way on foot from one place to another: up stairs, over bridges, round fences, trees and rides.
// It asks the physics world, one step of 1.2 m (2 m for long ways) at a time, and only a little each
// frame, so the game never waits for it.
import type { World } from '@dimforge/rapier3d-compat';

import type { R } from './physics';
export interface P3 { x: number; y: number; z: number }
interface Node { i: number; j: number; y: number; g: number; f: number; /** how tiring this spot is */ dear: number; from: Node | null; done: boolean }

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
const MAX = 26000;

export class Walkway {
  /** corner points from start to end once it is ready */ path: P3[] = [];
  busy = false; /** it got all the way there */ found = false;
  private heap: Node[] = []; private all = new Map<number, Node | null>(); private a: P3 = { x: 0, y: 0, z: 0 }; private b: P3 = { x: 0, y: 0, z: 0 }; private cell = 1.2; private reach = 2; private high = 3.2; private best!: Node; private bestH = 0;
  private wide: InstanceType<R['Capsule']>; private slim: InstanceType<R['Capsule']>; private ray: InstanceType<R['Ray']>; private side: InstanceType<R['Ray']>; private rot = { x: 0, y: 0, z: 0, w: 1 }; private at = { x: 0, y: 0, z: 0 }; private flags: number;

  /** land: how high the ground (or the water) is where there is nothing to stand on for the physics; null = nothing there. wet: more tiring to go through */
  constructor(RAPIER: R, private world: World, private land: (x: number, z: number, y: number) => number | null, private wet: (x: number, z: number, y: number) => boolean) {
    this.wide = new RAPIER.Capsule(0.3, 0.85); this.slim = new RAPIER.Capsule(0.36, 0.34); this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); this.side = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
    this.flags = RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
  }

  /** something movable stands here (a parked car): go round it */ full: ((x: number, z: number) => boolean) | null = null;
  private taken(x: number, z: number) { return !!this.full && this.full(x, z) && Math.hypot(x - this.a.x, z - this.a.z) > 2.4 && Math.hypot(x - this.b.x, z - this.b.z) > 3; }
  /** loose: how high b lies is not known for sure */
  begin(a: P3, b: P3, reach = 2, loose = false) {
    this.a = { ...a }; this.b = { ...b }; this.reach = reach; this.high = loose ? 9 : 3.2; this.all.clear(); this.heap.length = 0; this.found = false; this.busy = true; this.raw = [];
    const d = Math.hypot(a.x - b.x, a.z - b.z); this.cell = d > 70 ? 2 : 1.2;
    const n: Node = { i: 0, j: 0, y: this.floor(a.x, a.y, a.z) ?? a.y, g: 0, f: d, dear: 1, from: null, done: false }; this.all.set(this.key(0, 0, n.y), n); this.heap.push(n); this.best = n; this.bestH = d;
  }
  stop() { this.busy = false; this.raw = []; this.heap.length = 0; this.all.clear(); }

  /** Look on for some milliseconds. True when there is an answer in `path`. */
  step(ms: number): boolean {
    if (!this.busy) return false; const end = performance.now() + ms, c = this.cell; if (this.raw.length) return this.pull(end);
    for (let k = 0; ; k++) {
      if ((k & 7) === 7 && performance.now() > end) return false;
      const n = this.pop(); if (!n || this.all.size > MAX) { this.finish(this.best); return this.pull(end); }
      if (n.done) continue; n.done = true;
      const x = this.a.x + n.i * c, z = this.a.z + n.j * c, h = Math.hypot(x - this.b.x, z - this.b.z), hy = Math.abs(n.y - this.b.y);
      if (h < Math.max(this.reach, c) && hy < this.high) { this.found = true; this.finish(n); return this.pull(end); }
      if (h + hy * 2 < this.bestH) { this.bestH = h + hy * 2; this.best = n; }
      for (const [di, dj, len] of DIRS) {
        const i = n.i + di, j = n.j + dj, X = this.a.x + i * c, Z = this.a.z + j * c, k0 = this.key(i, j, n.y), seen = this.all.get(k0); if (seen === null || seen?.done) continue;
        let y: number, dear: number;
        if (seen) { y = seen.y; dear = seen.dear; }
        else { const f = this.taken(X, Z) ? null : this.floor(X, n.y, Z); if (f === null) { this.all.set(k0, null); continue; } dear = this.free(X, f, Z); if (!dear) { this.all.set(k0, null); continue; } y = f; if (this.wet(X, Z, y)) dear *= 2.5; }
        const up = y - n.y; if (up > c * 0.95 || up < -2.4 || (up > 0.4 && this.kerb(this.a.x + n.i * c, n.y, this.a.z + n.j * c, X, y, Z))) continue; if (!seen && this.blocked(this.a.x + n.i * c, n.y, this.a.z + n.j * c, X, y, Z)) continue; const g = n.g + len * c * dear + Math.max(0, up) * 1.5 + Math.max(0, -up - 0.8) * 3;
        if (seen) { if (g >= seen.g) continue; seen.g = g; seen.from = n; this.push(seen, g + this.guess(X, y, Z)); continue; }
        const q = this.key(i, j, y), other = this.all.get(q); if (other === null || other && (other.done || other.g <= g)) continue;
        const m: Node = { i, j, y, g, f: 0, dear, from: n, done: false }; this.all.set(q, m); this.push(m, g + this.guess(X, y, Z));
      }
    }
  }
  private guess(x: number, y: number, z: number) { return Math.hypot(x - this.b.x, z - this.b.z) * 1.25 + Math.abs(y - this.b.y) * 1.2; }
  private key(i: number, j: number, y: number) { return ((i + 1024) * 2048 + (j + 1024)) * 256 + Math.max(0, Math.min(255, Math.round((y - this.a.y) / 2.2) + 128)); }
  private floor(x: number, y: number, z: number): number | null {
    const o = this.ray.origin; o.x = x; o.y = y + 1.7; o.z = z; const h = this.world.castRay(this.ray, 4.8, true, this.flags); if (h && h.timeOfImpact > 0.02) return o.y - h.timeOfImpact; if (h) return null;
    const g = this.land(x, z, y); return g !== null && Math.abs(g - y) < 3.5 ? g : null;
  }
  /** a thin thing (a railing, a pane of glass) between two spots */
  private blocked(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) { const r = this.side, d = Math.hypot(x1 - x0, y1 - y0, z1 - z0) || 1; r.origin.x = x0; r.origin.y = y0 + 0.62; r.origin.z = z0; r.dir.x = (x1 - x0) / d; r.dir.y = (y1 - y0) / d; r.dir.z = (z1 - z0) / d; return !!this.world.castRay(r, d, true, this.flags); }
  /** a sharp edge between two spots, too high to step on (a slope or stairs are fine) */
  private kerb(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) { const m = this.floor((x0 + x1) / 2, y0, (z0 + z1) / 2); return m === null || Math.abs(m - (y0 + y1) / 2) > (y1 - y0) * 0.3; }
  /** 0 = something is in the way, 1 = plenty of room, more = tight */
  private free(x: number, y: number, z: number) {
    const p = this.at; p.x = x; p.z = z; p.y = y + 1.75; if (!this.world.intersectionWithShape(p, this.rot, this.wide, this.flags)) return 1;
    p.y = y + 1.15; return this.world.intersectionWithShape(p, this.rot, this.slim, this.flags) ? 0 : 1.7;
  }
  private push(n: Node, f: number) { n.f = f; const h = this.heap; let i = h.length; h.push(n); while (i > 0) { const p = (i - 1) >> 1; if (h[p].f <= h[i].f) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }
  private pop(): Node | null {
    const h = this.heap, top = h[0]; if (!top) return null; const l = h.pop()!; if (h.length) { h[0] = l; let i = 0; for (;;) { const a = i * 2 + 1, b = a + 1; let m = i; if (a < h.length && h[a].f < h[m].f) m = a; if (b < h.length && h[b].f < h[m].f) m = b; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } } return top;
  }

  private raw: P3[] = []; private out: P3[] = []; private i = 0;
  private finish(end: Node) {
    const c = this.cell, pts = this.raw = [] as P3[]; for (let n: Node | null = end; n; n = n.from) pts.push({ x: this.a.x + n.i * c, y: n.y, z: this.a.z + n.j * c }); pts.reverse(); if (this.found) pts.push({ ...this.b, y: end.y });
    this.heap.length = 0; this.all.clear(); this.out = [pts[0]]; this.i = 0;
  }
  /** pull the way straight wherever nothing is in between */
  private pull(end: number) {
    const pts = this.raw; while (this.i < pts.length - 1) { if (performance.now() > end) return false; const i = this.i; let j = Math.min(pts.length - 1, i + 16); while (j > i + 1 && !this.straight(pts[i], pts[j])) j = j - i > 6 ? j - 4 : j - 1; this.out.push(pts[j]); this.i = j; }
    this.path = this.out; this.raw = []; this.busy = false; return true;
  }
  private straight(a: P3, b: P3) { const d = Math.hypot(a.x - b.x, a.z - b.z), n = Math.ceil(d / 0.9); let y = a.y; for (let k = 1; k <= n; k++) { const u = k / n, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, f = this.floor(x, y, z); if (f === null || f - y > 0.9 || f - y < -1.6 || (f - y > 0.4 && this.kerb(a.x + (b.x - a.x) * (k - 1) / n, y, a.z + (b.z - a.z) * (k - 1) / n, x, f, z)) || this.blocked(a.x + (b.x - a.x) * (k - 1) / n, y, a.z + (b.z - a.z) * (k - 1) / n, x, f, z) || this.free(x, f, z) !== 1 || this.wet(x, z, f) || this.taken(x, z)) return false; y = f; } return Math.abs(y - b.y) < 2; }
}
