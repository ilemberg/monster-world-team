// The shape of the caves: round chambers joined by winding ways. `cave(x, z)` says how far a spot
// is from the rock (below 0 is open), how high the floor lies there and how high the roof hangs.
// From that come the floor, the roof and the walls (which follow the edge as one smooth ribbon),
// and what is solid. All places here are local to the cave.
import * as THREE from 'three';
import { railDist, railTop } from './rails';

export interface Cell { name: string; x: number; z: number; r: number; /** floor */ y: number; /** how high the roof is above it */ c: number; rock: number; glow: number }
export const CELLS: Cell[] = [
  { name: 'root', x: 0, z: 0, r: 11, y: 0, c: 19, rock: 0x7a5a44, glow: 0xffb060 },
  { name: 'hub', x: 0, z: -62, r: 29, y: -4, c: 30, rock: 0x55588f, glow: 0x6a86ff },
  { name: 'shroom', x: -66, z: -44, r: 21, y: -1, c: 26, rock: 0x6d4478, glow: 0xff5ad0 },
  { name: 'village', x: 66, z: -42, r: 21, y: -3, c: 20, rock: 0x8a6642, glow: 0xffb347 },
  { name: 'lake', x: -52, z: -116, r: 23, y: -5, c: 22, rock: 0x35677a, glow: 0x3affe0 },
  { name: 'giant', x: 4, z: -134, r: 21, y: -3, c: 28, rock: 0x5a6e64, glow: 0x7dffb0 },
  { name: 'worm', x: 62, z: -112, r: 23, y: -4, c: 23, rock: 0x6b5a3c, glow: 0xb6ff4a },
  { name: 'vault', x: 44, z: -77, r: 6.5, y: -4, c: 9, rock: 0x8a7038, glow: 0xffd23f },
];
export const cell = (n: string) => CELLS.find((c) => c.name === n)!;
/** the ways between them: the bends, and half their width */
const WAYS: { a: string; b: string; via: [number, number][]; w: number }[] = [
  { a: 'root', b: 'hub', via: [[2, -14], [-2, -26]], w: 4 }, { a: 'hub', b: 'shroom', via: [[-34, -54], [-42, -51]], w: 4.2 }, { a: 'hub', b: 'village', via: [[34, -52], [42, -49]], w: 4.2 },
  { a: 'shroom', b: 'lake', via: [[-68, -72], [-62, -86]], w: 4.2 }, { a: 'hub', b: 'lake', via: [[-24, -86], [-34, -96]], w: 4 }, { a: 'lake', b: 'giant', via: [[-26, -122], [-18, -130]], w: 4.2 },
  { a: 'hub', b: 'giant', via: [[-2, -96], [4, -108]], w: 4 }, { a: 'giant', b: 'worm', via: [[30, -130], [38, -122]], w: 4.2 }, { a: 'worm', b: 'village', via: [[69, -84], [72, -72]], w: 4.2 },
  { a: 'hub', b: 'worm', via: [[24, -84], [36, -98]], w: 4.4 }, { a: 'hub', b: 'vault', via: [[32, -67], [37, -72]], w: 2.6 },
];
interface Seg { ax: number; az: number; bx: number; bz: number; ya: number; yb: number; w: number; a: Cell; b: Cell; ta: number; tb: number }
const SEGS: Seg[] = [];
for (const w of WAYS) {
  const a = cell(w.a), b = cell(w.b), p: [number, number][] = [[a.x, a.z], ...w.via, [b.x, b.z]], L = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), T = L.reduce((s, l) => s + l, 0), u0 = a.r / T, u1 = 1 - b.r / T; let s = 0;
  const y = (t: number) => { const k = THREE.MathUtils.smoothstep((t - u0) / (u1 - u0), 0, 1); return a.y + (b.y - a.y) * k; };
  L.forEach((l, i) => { SEGS.push({ ax: p[i][0], az: p[i][1], bx: p[i + 1][0], bz: p[i + 1][1], ya: y(s / T), yb: y((s + l) / T), w: w.w, a, b, ta: s / T, tb: (s + l) / T }); s += l; });
}
/** the way to walk from one chamber to another: the points of each road in turn */
export function route(from: string, to: string): [number, number][] {
  const prev = new Map<string, { n: string; via: [number, number][] }>(), Q = [from], seen = new Set([from]);
  while (Q.length) { const q = Q.shift()!; if (q === to) break; for (const w of WAYS) for (const [a, b, v] of [[w.a, w.b, w.via], [w.b, w.a, [...w.via].reverse()]] as [string, string, [number, number][]][]) if (a === q && !seen.has(b)) { seen.add(b); prev.set(b, { n: q, via: v }); Q.push(b); } }
  const out: [number, number][] = []; for (let n = to; n !== from;) { const p = prev.get(n); if (!p) return []; const c = cell(n); out.unshift(...p.via, [c.x, c.z]); n = p.n; } return out;
}

// ---------- noise ----------
const H = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x: number, y: number, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), l = THREE.MathUtils.lerp;
  return l(l(l(H(X, Y, Z), H(X + 1, Y, Z), u), l(H(X, Y + 1, Z), H(X + 1, Y + 1, Z), u), v), l(l(H(X, Y, Z + 1), H(X + 1, Y, Z + 1), u), l(H(X, Y + 1, Z + 1), H(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1;
}

export interface Spot { /** metres to the rock: below 0 is open */ d: number; y: number; c: number; /** 1 in the middle of a road */ path: number }
const S: Spot = { d: 0, y: 0, c: 0, path: 0 }; const W = new Float32Array(CELLS.length);
/** the lake's bed goes down in a ring round its island */
export const LAKE = { x: -52, z: -116, r: 16.5, y: -5.35, isle: 4.2 };
export function cave(x: number, z: number, out: Spot = S): Spot {
  let d = 1e9, sw = 0, y = 0, c = 0, road = 1e9; W.fill(0);
  for (let i = 0; i < CELLS.length; i++) { const q = CELLS[i], e = Math.hypot(x - q.x, z - q.z) - q.r; if (e > 30) continue; if (e < d) d = e; const w = Math.exp(-Math.max(-7, e) * 0.7); sw += w; y += q.y * w; c += q.c * w; W[i] += w; }
  for (const s of SEGS) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, t = THREE.MathUtils.clamp(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz), 0, 1), e0 = Math.hypot(x - s.ax - dx * t, z - s.az - dz * t), e = e0 - s.w; if (e0 < road) road = e0; if (e > 24) continue; if (e < d) d = e;
    const w = Math.exp(-Math.max(-7, e) * 0.7) * 0.8, u = s.ta + (s.tb - s.ta) * t; sw += w; y += (s.ya + (s.yb - s.ya) * t) * w; c += (s.a.c * (1 - u) + s.b.c * u) * 0.52 * w; W[CELLS.indexOf(s.a)] += w * (1 - u); W[CELLS.indexOf(s.b)] += w * u;
  }
  if (d > -6 && d < 8) d = Math.min(d, Math.max(railDist(x, z) - 4.2, -3.2)); // room beside the rails
  if (!sw) { out.d = d; out.y = -4; out.c = 12; out.path = 0; return out; }
  out.path = THREE.MathUtils.smoothstep(2.6 - road, 0, 1.4);
  d += noise(x * 0.16, z * 0.16) * 1.3 + noise(x * 0.42, z * 0.42, 3) * 0.5;
  y = y / sw + (noise(x * 0.17, z * 0.17, 7) * 0.5 + noise(x * 0.5, z * 0.5, 9) * 0.13) * (1 - out.path * 0.8) + THREE.MathUtils.smoothstep(d, -3, 0.6) * 0.55; c /= sw;
  const l = Math.hypot(x - LAKE.x, z - LAKE.z); if (l < LAKE.r + 3) { const e = (l - LAKE.isle) / (LAKE.r - LAKE.isle), ring = e < 0 ? 0 : Math.sin(Math.min(1, Math.max(0, e)) * Math.PI); y = THREE.MathUtils.lerp(y, -5 - 1.55 * Math.min(1, ring * 1.5) + (e < 0.12 ? 0.35 * (1 - Math.max(0, e) / 0.12) : 0), 1 - THREE.MathUtils.smoothstep(l, LAKE.r - 1, LAKE.r + 3)); }
  out.d = d; out.y = y; out.c = c; return out;
}
/** the roof: a dome that comes down at the edges */
const domed = (s: Spot, x: number, z: number) => Math.max(railTop(x, z), s.y + s.c * (0.56 + 0.44 * THREE.MathUtils.smoothstep(-s.d, 0, 9)) + noise(x * 0.2, z * 0.2, 21) * 1.3 + noise(x * 0.55, z * 0.55, 23) * 0.5 + 6 * THREE.MathUtils.smoothstep(9 - Math.hypot(x, z - 10), 0, 6)); // room above the balcony
export const floorAt = (x: number, z: number) => cave(x, z).y;
export const roofAt = (x: number, z: number) => domed(cave(x, z), x, z);
/** colours mixed from the chambers near by (call after `cave`) */
const ca = new THREE.Color(), cb = new THREE.Color(), ROCK = CELLS.map((c) => new THREE.Color(c.rock)), GLOW = CELLS.map((c) => new THREE.Color(c.glow));
export function tint() { let s = 0; ca.setRGB(0, 0, 0); cb.setRGB(0, 0, 0); for (let i = 0; i < CELLS.length; i++) if (W[i]) { s += W[i]; ca.r += ROCK[i].r * W[i]; ca.g += ROCK[i].g * W[i]; ca.b += ROCK[i].b * W[i]; cb.r += GLOW[i].r * W[i]; cb.g += GLOW[i].g * W[i]; cb.b += GLOW[i].b * W[i]; } ca.multiplyScalar(1 / (s || 1)); cb.multiplyScalar(1 / (s || 1)); return { rock: ca, glow: cb }; }

const X0 = -92, X1 = 94, Z0 = -162, Z1 = 16;
export interface Shell { floor: THREE.BufferGeometry; walls: THREE.BufferGeometry; roof: THREE.BufferGeometry; /** what is solid: corners and triangles */ hard: { v: Float32Array; i: Uint32Array } }
/** Build everything once (it takes about a tenth of a second) and keep it for the next visit. */
let kept: Shell | null = null;
export function shell(): Shell {
  if (kept) return kept;
  const nx = X1 - X0 + 1, nz = Z1 - Z0 + 1, D = new Float32Array(nx * nz), Y = new Float32Array(nx * nz), R = new Float32Array(nx * nz), col = new Float32Array(nx * nz * 3), glo = new Float32Array(nx * nz * 3), path = new Float32Array(nx * nz), c = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = X0 + i, z = Z0 + j, s = cave(x, z); D[k] = s.d; Y[k] = s.y; R[k] = domed(s, x, z); path[k] = s.path; if (s.d < 6) { const t = tint(); t.rock.toArray(col, k * 3); t.glow.toArray(glo, k * 3); } }
  // floor and roof: every square that is open, or just behind the wall
  const grid = (h: Float32Array, up: boolean, lim: number) => {
    const map = new Int32Array(nx * nz).fill(-1), pos: number[] = [], nor: number[] = [], cs: number[] = [], gs: number[] = [], ix: number[] = [];
    const put = (k: number) => { if (map[k] >= 0) return map[k]; const i = k % nx, j = (k / nx) | 0, a = Math.max(0, i - 1), b = Math.min(nx - 1, i + 1), e = Math.max(0, j - 1), f = Math.min(nz - 1, j + 1), n = new THREE.Vector3(-(h[j * nx + b] - h[j * nx + a]) / 2, 1, -(h[f * nx + i] - h[e * nx + i]) / 2).normalize().multiplyScalar(up ? 1 : -1);
      pos.push(X0 + i, h[k], Z0 + j); nor.push(n.x, n.y, n.z); c.fromArray(col, k * 3); if (up) c.lerp(PATH, path[k] * 0.42); else c.multiplyScalar(0.62); cs.push(c.r, c.g, c.b); const g = up ? 1 - path[k] * 0.9 : 0.8; gs.push(glo[k * 3] * g, glo[k * 3 + 1] * g, glo[k * 3 + 2] * g); return (map[k] = pos.length / 3 - 1); };
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, q = [k, k + 1, k + nx, k + nx + 1]; if (Math.min(...q.map((o) => D[o])) > lim) continue; const [a, b, e, f] = q.map(put); if (up) ix.push(a, e, b, b, e, f); else ix.push(a, b, e, b, f, e); }
    return make(pos, nor, cs, gs, ix);
  };
  const floor = grid(Y, true, 0.9), roof = grid(R, false, 1.6);
  // the walls: follow the line where the rock starts, and pull it up to the roof
  const segs: [number, number, number, number][] = [], E = 0.35;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i, v = [D[k] - E, D[k + 1] - E, D[k + nx + 1] - E, D[k + nx] - E], P: [number, number][] = [[X0 + i, Z0 + j], [X0 + i + 1, Z0 + j], [X0 + i + 1, Z0 + j + 1], [X0 + i, Z0 + j + 1]], cut: [number, number][] = [], enter: boolean[] = [];
    for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if (a < 0 === b < 0) continue; const t = a / (a - b), p = P[e], q = P[(e + 1) % 4]; cut.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); enter.push(a < 0); }
    for (let e = 0; e + 1 < cut.length; e += 2) { const [p, q] = enter[e] ? [cut[e], cut[e + 1]] : [cut[e + 1], cut[e]]; segs.push([p[0], p[1], q[0], q[1]]); }
  }
  const pos: number[] = [], nor: number[] = [], cs: number[] = [], gs: number[] = [], ix: number[] = [], hv: number[] = [], hi: number[] = [], N = 9, a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  const out = (x: number, z: number): [number, number] => { const e = 0.8, gx = cave(x + e, z).d - cave(x - e, z).d, gz = cave(x, z + e).d - cave(x, z - e).d, l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; };
  const at = (x: number, z: number, u: number, y0: number, y1: number, o: [number, number], v: THREE.Vector3) => { const y = y0 + (y1 - y0) * u, b2 = (Math.sin(u * Math.PI) * 0.5 + noise(x * 0.3 + 50, y * 0.34, z * 0.3) * 0.75 + noise(x * 0.9, y * 0.9, z * 0.9) * 0.22) * Math.min(1, u * 7); return v.set(x + o[0] * b2, y, z + o[1] * b2); };
  const edge = new Map<string, { o: [number, number]; y0: number; y1: number; c: THREE.Color; g: THREE.Color }>(); const info = (x: number, z: number) => { const key = `${x.toFixed(3)},${z.toFixed(3)}`; let e = edge.get(key); if (!e) { const o = out(x, z), s = cave(x, z), y0 = s.y - 0.6, y1 = domed(s, x, z) + 0.7, t = tint(); e = { o, y0, y1, c: t.rock.clone(), g: t.glow.clone() }; edge.set(key, e); } return e; };
  for (const [x0, z0, x1, z1] of segs) {
    const A = info(x0, z0), B = info(x1, z1), base = pos.length / 3;
    for (const [x, z, e] of [[x0, z0, A], [x1, z1, B]] as [number, number, typeof A][]) for (let k = 0; k <= N; k++) {
      const u = k / N; at(x, z, u, e.y0, e.y1, e.o, a); pos.push(a.x, a.y, a.z);
      // the slope of the rock, worked out from its shape so both sides of every seam agree
      const tx = -e.o[1], tz = e.o[0], h = 0.35; at(x, z, Math.min(1, u + 0.05), e.y0, e.y1, e.o, b); const up = b.clone().sub(at(x, z, Math.max(0, u - 0.05), e.y0, e.y1, e.o, n)); at(x + tx * h, z + tz * h, u, e.y0, e.y1, e.o, b); const side = b.clone().sub(at(x - tx * h, z - tz * h, u, e.y0, e.y1, e.o, n)); n.crossVectors(up, side).normalize(); if (n.x * e.o[0] + n.z * e.o[1] > 0) n.negate(); nor.push(n.x, n.y, n.z);
      const f = 0.72 + 0.28 * Math.min(1, u * 2.5) - 0.35 * Math.max(0, u - 0.55); cs.push(e.c.r * f, e.c.g * f, e.c.b * f); gs.push(e.g.r, e.g.g, e.g.b);
    }
    for (let k = 0; k < N; k++) { const p = base + k, q = base + N + 1 + k; ix.push(p, p + 1, q, q, p + 1, q + 1); }
    const h = hv.length / 3; hv.push(x0, A.y0 - 1, z0, x1, B.y0 - 1, z1, x0, A.y0 + 22, z0, x1, B.y0 + 22, z1); hi.push(h, h + 1, h + 2, h + 1, h + 3, h + 2);
  }
  // both windings have to face the open side
  { const p0 = new THREE.Vector3().fromArray(pos, ix[0] * 3), p1 = new THREE.Vector3().fromArray(pos, ix[1] * 3), p2 = new THREE.Vector3().fromArray(pos, ix[2] * 3), f = p1.sub(p0).cross(p2.sub(p0)); if (f.dot(new THREE.Vector3().fromArray(nor, ix[0] * 3)) < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  const walls = make(pos, nor, cs, gs, ix), fp = floor.attributes.position.array as Float32Array, fi = floor.index!.array, base = hv.length / 3, v = new Float32Array(hv.length + fp.length), I = new Uint32Array(hi.length + fi.length); v.set(hv); v.set(fp, hv.length); I.set(hi); for (let i = 0; i < fi.length; i++) I[hi.length + i] = fi[i] + base;
  return (kept = { floor, walls, roof, hard: { v, i: I } });
}
const PATH = new THREE.Color(0xc2a784);
function make(pos: number[], nor: number[], cs: number[], gs: number[], ix: number[]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(gs, 3)); g.setIndex(ix); g.computeBoundingSphere(); return g; }
