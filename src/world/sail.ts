// The way across the sea for a boat: round the docks, the islands and the shallows, never straight through them.
// The sea is laid out in squares; what is in a square is looked at once, the first time a way goes past it.
import type RAPIERT from '@dimforge/rapier3d-compat';
import type { World } from '@dimforge/rapier3d-compat';
import { OCEAN_Y, SEA, seaFloor } from './ocean';

type R = typeof RAPIERT;
type P2 = { x: number; z: number };
const C = 9, NX = Math.ceil((SEA.x1 - SEA.x0) / C), NZ = Math.ceil((SEA.z1 - SEA.z0) / C);
const cx = (i: number) => SEA.x0 + ((i % NX) + 0.5) * C, cz = (i: number) => SEA.z0 + (((i / NX) | 0) + 0.5) * C;

export class Sail {
  /** per square: 0 = not looked at yet, 1 = free, 2 = something is there */
  private map = new Uint8Array(NX * NZ); private shape: InstanceType<R['Cylinder']>; private flags: number;
  constructor(RAPIER: R, private world: World, /** big boats are solid too, but they move */ private boat: (body: number) => boolean, /** how near the next parked one is */ private gap: (x: number, z: number) => number) {
    this.shape = new RAPIER.Cylinder(1.3, 5.2); this.flags = RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
  }
  private look(i: number) {
    const x = cx(i), z = cz(i); for (const [u, v] of [[0, 0], [4, 4], [-4, 4], [4, -4], [-4, -4]]) { const f = seaFloor(x + u, z + v); if (f === null || f > OCEAN_Y - 1.1) return 2; }
    return this.world.intersectionWithShape({ x, y: OCEAN_Y + 1, z }, { x: 0, y: 0, z: 0, w: 1 }, this.shape, this.flags, undefined, undefined, undefined, (c) => !this.boat(c.parent()?.handle ?? -1)) ? 2 : 1;
  }
  private open(i: number) { return (this.map[i] ||= this.look(i)) !== 2 && this.gap(cx(i), cz(i)) > 5; }
  /** the free square nearest to a point */
  private near(p: P2, reach = 26) {
    const X = Math.max(0, Math.min(NX - 1, Math.floor((p.x - SEA.x0) / C))), Z = Math.max(0, Math.min(NZ - 1, Math.floor((p.z - SEA.z0) / C)));
    for (let r = 0; r < reach; r++) { let b = -1, n = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += Math.abs(j) === r ? 1 : 2 * r || 1) { const x = X + i, z = Z + j; if (x < 0 || z < 0 || x >= NX || z >= NZ) continue; const k = z * NX + x, d = Math.hypot(cx(k) - p.x, cz(k) - p.z); if (d < n && this.open(k)) { n = d; b = k; } } if (b >= 0) return b; }
    return -1;
  }
  private clear(a: P2, b: P2) { const d = Math.hypot(a.x - b.x, a.z - b.z), n = Math.ceil(d / 4); for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n, i = Math.floor((x - SEA.x0) / C), j = Math.floor((z - SEA.z0) / C); if (i < 0 || j < 0 || i >= NX || j >= NZ || !this.open(j * NX + i)) return false; } return true; }
  /** Corners to sail by, from a to b (b itself is the last one). */
  way(a: P2, b: P2): P2[] {
    const s = this.near(a), e = this.near(b); if (s < 0 || e < 0 || s === e) return [b];
    const A = { x: cx(s), z: cz(s) }, B = { x: cx(e), z: cz(e) }; if (this.clear(a, B)) return Math.hypot(B.x - b.x, B.z - b.z) < 14 ? [b] : [B, b];
    // A*: squares in eight directions
    const cost = new Map<number, number>([[s, 0]]), from = new Map<number, number>(), done = new Set<number>(), heap: [number, number][] = [[0, s]], h = (i: number) => Math.hypot(cx(i) - B.x, cz(i) - B.z) * 1.02;
    const push = (f: number, i: number) => { let k = heap.length; heap.push([f, i]); while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= f) break; heap[k] = heap[p]; k = p; } heap[k] = [f, i]; };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[k] = heap[c]; k = c; } heap[k] = last; } return top[1]; };
    let found = false; while (heap.length) {
      const i = pop(); if (done.has(i)) continue; done.add(i); if (i === e) { found = true; break; } const X = i % NX, Z = (i / NX) | 0;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const x = X + u, z = Z + v; if ((!u && !v) || x < 0 || z < 0 || x >= NX || z >= NZ) continue; const k = z * NX + x; if (done.has(k) || !this.open(k) || (u && v && (!this.open(Z * NX + x) || !this.open(z * NX + X)))) continue; const g = cost.get(i)! + Math.hypot(u, v) * C; if (g < (cost.get(k) ?? 1e9)) { cost.set(k, g); from.set(k, i); push(g + h(k), k); } }
    }
    if (!found) return [b]; const line: P2[] = [B]; for (let i = e; i !== s; ) { i = from.get(i)!; line.unshift({ x: cx(i), z: cz(i) }); } line[0] = a;
    // straight wherever nothing is in the way
    const out: P2[] = []; for (let i = 0; i < line.length - 1; ) { let k = line.length - 1; while (k > i + 1 && !this.clear(line[i], line[k])) k--; out.push(line[k]); i = k; }
    if (Math.hypot(B.x - b.x, B.z - b.z) < 14) out[out.length - 1] = b; else out.push(b); return out;
  }
}
