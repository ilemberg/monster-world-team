// The shape of the mountain caves: chambers and narrow ways in the dark. Like the Underground's
// plan (under/shape.ts): `cave(x, z)` says how far a spot is from the rock (below 0 is open), how
// high the floor lies and how high the roof hangs. All places are local to the caves; the way in
// is at 0, 0 and the caves lie towards -z.
import * as THREE from 'three';
import { noise, type Cell, type Spot } from '../under/shape';

export const CELLS: Cell[] = [
  { name: 'mouth', x: 0, z: 0, r: 9.5, y: 0, c: 11, rock: 0x9c8466, glow: 0x4a2c10 },
  { name: 'paint', x: 0, z: -38, r: 14, y: -1, c: 13, rock: 0xb88a58, glow: 0x5a3010 },
  { name: 'gems', x: -34, z: -27, r: 7.5, y: -0.5, c: 9, rock: 0x6a4a86, glow: 0xd06aff },
  { name: 'bones', x: 38, z: -24, r: 12, y: 0, c: 13, rock: 0xb8a078, glow: 0x3a3020 },
  { name: 'fork', x: 0, z: -80, r: 9, y: -3, c: 12, rock: 0x8a7468, glow: 0x4a2c10 },
  { name: 'bats', x: -45, z: -72, r: 18, y: -3, c: 25, rock: 0x64507e, glow: 0x5a2a9a },
  { name: 'ice', x: 44, z: -70, r: 20, y: -2, c: 19, rock: 0xa8cce2, glow: 0x2a9ad0 },
  { name: 'dark', x: 0, z: -122, r: 18, y: -5, c: 18, rock: 0x4a5268, glow: 0x101c3a },
  { name: 'den', x: 0, z: -166, r: 20, y: -6, c: 21, rock: 0x98a0b8, glow: 0x2a3a6a },
  { name: 'geyser', x: 33, z: -178, r: 8, y: -6, c: 32, rock: 0x7f9490, glow: 0x1a8a7a },
  { name: 'stars', x: -112, z: -84, r: 31, y: -5, c: 24, rock: 0x2c3a5c, glow: 0x0a2440 },
  { name: 'crystal', x: 96, z: -38, r: 25, y: -5, c: 42, rock: 0x7a6a9c, glow: 0xb08aff },
  { name: 'abyss', x: 0, z: -226, r: 27, y: -6, c: 36, rock: 0x4a4a7a, glow: 0x10183c },
  { name: 'vale', x: 0, z: -314, r: 54, y: -15, c: 64, rock: 0x86b45a, glow: 0x0a1406 },
];
export const cell = (n: string) => CELLS.find((c) => c.name === n)!;
const WAYS: { a: string; b: string; via: [number, number][]; w: number }[] = [
  { a: 'mouth', b: 'paint', via: [[2, -12], [-1.5, -20]], w: 3.4 }, { a: 'paint', b: 'gems', via: [[-18, -33], [-26, -30]], w: 2.7 }, { a: 'paint', b: 'bones', via: [[20, -35], [28, -29]], w: 3.2 },
  { a: 'paint', b: 'fork', via: [[0, -54], [0, -66]], w: 3.2 }, { a: 'fork', b: 'bats', via: [[-16, -80], [-26, -76]], w: 3.4 }, { a: 'fork', b: 'ice', via: [[15, -80], [25, -75]], w: 3.4 },
  { a: 'fork', b: 'dark', via: [[-1, -92], [0, -100]], w: 3.4 }, { a: 'bats', b: 'dark', via: [[-46, -94], [-32, -110], [-20, -112]], w: 3.1 }, { a: 'dark', b: 'den', via: [[1, -140], [0, -144]], w: 3.4 },
  { a: 'den', b: 'geyser', via: [[18, -176], [25, -178]], w: 3 },
  { a: 'bats', b: 'stars', via: [[-66, -74], [-77, -79]], w: 3.4 }, { a: 'bones', b: 'crystal', via: [[56, -27], [66, -32]], w: 3.3 }, { a: 'ice', b: 'crystal', via: [[68, -70], [78, -60]], w: 3 },
  { a: 'den', b: 'abyss', via: [[14, -176], [10, -190], [1, -202]], w: 4 }, { a: 'abyss', b: 'vale', via: [[0, -256]], w: 11 },
];
/** the stone door across the way between the paintings and the fork */
export const DOOR = { x: 0, z: -58 };
/** the crack in the ground with the hanging bridge over it: from where to where along z, and how deep */
export const CRACK = { z0: -127, z1: -115, deep: 15, bridge: 1.5 };
/** the black lake under the stars (y = the water), and how deep it goes: deep enough for the stars to shine back from below */
export const LAKE = { x: -112, z: -84, r: 24.5, y: -5.7, deep: 28 };
/** the great deep: from wall to wall, crossed only by the bridge of light */
export const PIT = { z0: -247, z1: -205, deep: 60 };
/** the green valley: its floor, the hole to the sky, the pool under the waterfall, and the ledge that runs down along the wall */
export const VALE = { x: 0, z: -314, r: 54, y: -15 }, HOLE = { x: 7, z: -324, r: 15 }, POOL = { x: 9, z: -337, r: 18, y: -16.3 };
/** where on the ledge: 0 at the lookout by the way in, 1 down in the valley */
export const ledge = (u: number, r = 48.5) => { const a = -0.25 - u * 1.75; return new THREE.Vector3(VALE.x + Math.sin(a) * r, -6 - 9 * u, VALE.z + Math.cos(a) * r); };
interface Seg { ax: number; az: number; bx: number; bz: number; ya: number; yb: number; w: number; a: Cell; b: Cell; ta: number; tb: number; x0: number; x1: number; z0: number; z1: number }
const SEGS: Seg[] = [];
for (const w of WAYS) {
  const a = cell(w.a), b = cell(w.b), p: [number, number][] = [[a.x, a.z], ...w.via, [b.x, b.z]], L = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), T = L.reduce((s, l) => s + l, 0), u0 = a.r / T, u1 = 1 - b.r / T; let s = 0;
  const y = (t: number) => a.y + (b.y - a.y) * THREE.MathUtils.smoothstep((t - u0) / (u1 - u0), 0, 1);
  L.forEach((l, i) => { SEGS.push({ ax: p[i][0], az: p[i][1], bx: p[i + 1][0], bz: p[i + 1][1], ya: y(s / T), yb: y((s + l) / T), w: w.w, a, b, ta: s / T, tb: (s + l) / T, x0: Math.min(p[i][0], p[i + 1][0]) - w.w - 10, x1: Math.max(p[i][0], p[i + 1][0]) + w.w + 10, z0: Math.min(p[i][1], p[i + 1][1]) - w.w - 10, z1: Math.max(p[i][1], p[i + 1][1]) + w.w + 10 }); s += l; });
}
const S: Spot = { d: 0, y: 0, c: 0, path: 0 }, W = new Float32Array(CELLS.length), ss = THREE.MathUtils.smoothstep;
export function cave(x: number, z: number, out: Spot = S): Spot {
  let d = 1e9, sw = 0, y = 0, c = 0, road = 1e9; W.fill(0);
  for (let i = 0; i < CELLS.length; i++) { const q = CELLS[i], e = Math.hypot(x - q.x, z - q.z) - q.r; if (e > 26) continue; if (e < d) d = e; const w = Math.exp(-Math.max(-7, e) * 0.8); sw += w; y += q.y * w; c += q.c * w; W[i] += w; }
  for (const s of SEGS) {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
    const dx = s.bx - s.ax, dz = s.bz - s.az, t = THREE.MathUtils.clamp(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz), 0, 1), e0 = Math.hypot(x - s.ax - dx * t, z - s.az - dz * t), e = e0 - s.w; if (e0 < road) road = e0; if (e > 20) continue; if (e < d) d = e;
    const w = Math.exp(-Math.max(-7, e) * 0.8) * 0.8, u = s.ta + (s.tb - s.ta) * t; sw += w; y += (s.ya + (s.yb - s.ya) * t) * w; c += (s.a.c * (1 - u) + s.b.c * u) * 0.5 * w; W[CELLS.indexOf(s.a)] += w * (1 - u); W[CELLS.indexOf(s.b)] += w * u;
  }
  if (!sw || d > 7) { out.d = d; out.y = -4; out.c = 10; out.path = 0; return out; }
  out.path = ss(2.4 - road, 0, 1.4); const calm = Math.max(ss(3 - Math.hypot(x - DOOR.x, z - DOOR.z), 0, 2), ss(9 - Math.abs(x) - Math.abs(z - 5), 0, 3)); // straight walls by the stone door and the way in
  d += (noise(x * 0.17 + 9, z * 0.17) * 1.2 + noise(x * 0.45, z * 0.45, 3) * 0.55) * (1 - calm);
  const ice = 1 - ss(Math.hypot(x - 44, z + 70), 14, 19);
  y = y / sw + (noise(x * 0.2, z * 0.2, 7) * 0.45 + noise(x * 0.6, z * 0.6, 9) * 0.12) * (1 - out.path * 0.8) * (1 - calm) * (1 - ice) + ss(d, -3, 0.6) * 0.5; c /= sw;
  // the crack: straight down, with raised lips where the bridge is tied
  if (x > -24 && x < 24) { const m = (CRACK.z0 + CRACK.z1) / 2, h = (CRACK.z1 - CRACK.z0) / 2, w = h + noise(x * 0.3, 4) * 0.9 * ss(Math.abs(x), 3.4, 6), e = Math.abs(z - m) - w; if (z < -104 && z > -140) y -= CRACK.deep * (1 - ss(e, -1.1, 0.1)); }
  if (x < -78) y -= LAKE.deep * (1 - ss(Math.hypot(x - LAKE.x, z - LAKE.z) - LAKE.r - noise(x * 0.18, z * 0.18, 5) * 2.2, -1.5, 0.1));
  if (z < -194 && z > -258) { const m = (PIT.z0 + PIT.z1) / 2, e = Math.abs(z - m) - (PIT.z1 - PIT.z0) / 2 - noise(x * 0.22, 8) * 1.6 * ss(Math.abs(x), 5.5, 9); y -= PIT.deep * (1 - ss(e, -1.4, 0.1)); }
  if (z < -244) {
    const dx = x - VALE.x, dz = z - VALE.z, r = Math.hypot(dx, dz), a = Math.atan2(dx, dz), t = THREE.MathUtils.clamp((-a - 0.25) / 1.75, 0, 1), lip = 43.4 - 6.5 * (1 - ss(Math.abs(a), 0.1, 0.3)) + noise(x * 0.3, z * 0.3, 4) * 0.7;
    y += ss(56 - r, 0, 9) * noise(x * 0.055, z * 0.055, 31) * 2.4 - 4.6 * (1 - ss(Math.hypot(x - POOL.x, z - POOL.z) - POOL.r - noise(x * 0.15, z * 0.15, 6) * 2.5, -6, 0.6));
    const m = ss(r, lip - 0.5, lip + 0.7) * ss(a, -2.12, -2) * (1 - ss(a, 0.44, 0.5)) * (1 - ss(z, -249.2, -247.6)); if (r < 60) out.path = m * (1 - ss(Math.abs(r - 48.5), 1.2, 2.6)); y += (-6 - 9 * t + ss(d, -3, 0.6) * 0.5 - y) * m;
  }
  out.d = d; out.y = y; out.c = c; return out;
}
/** the hole in the valley's roof: one sees the sky */
const open = (x: number, z: number) => z < -298 && Math.hypot(x - HOLE.x, z - HOLE.z) < HOLE.r + noise(x * 0.3, z * 0.3, 12) * 1.8;
const domed = (s: Spot, x: number, z: number) => Math.max(s.y, -9) + s.c * (0.58 + 0.42 * ss(-s.d, 0, 8)) + noise(x * 0.22, z * 0.22, 21) * 1.2 + noise(x * 0.6, z * 0.6, 23) * 0.5;
export const roofAt = (x: number, z: number) => domed(cave(x, z), x, z);
/** bare rock shows between the moss of the valley's walls and roof */
const STONE = new THREE.Color(0xa09080), bare = (c: THREE.Color, x: number, y: number, z: number) => (z < -262 ? c.lerp(STONE, ss(noise(x * 0.07, y * 0.11, z * 0.07) + noise(x * 0.24, y * 0.2, z * 0.24) * 0.5, -0.12, 0.3) * 0.88) : c);
const ca = new THREE.Color(), cb = new THREE.Color(), ROCK = CELLS.map((c) => new THREE.Color(c.rock)), GLOW = CELLS.map((c) => new THREE.Color(c.glow));
/** colours mixed from the chambers near by (call after `cave`) */
export function tint() { let s = 0; ca.setRGB(0, 0, 0); cb.setRGB(0, 0, 0); for (let i = 0; i < CELLS.length; i++) if (W[i]) { s += W[i]; ca.r += ROCK[i].r * W[i]; ca.g += ROCK[i].g * W[i]; ca.b += ROCK[i].b * W[i]; cb.r += GLOW[i].r * W[i]; cb.g += GLOW[i].g * W[i]; cb.b += GLOW[i].b * W[i]; } ca.multiplyScalar(1 / (s || 1)); cb.multiplyScalar(1 / (s || 1)); return { rock: ca, glow: cb }; }

const X0 = -152, X1 = 130, Z0 = -376, Z1 = 14, nx = X1 - X0 + 1, nz = Z1 - Z0 + 1;
let Y: Float32Array | null = null; const D = new Float32Array(nx * nz), R = new Float32Array(nx * nz), path = new Float32Array(nx * nz), col = new Float32Array(nx * nz * 3), glo = new Float32Array(nx * nz * 3);
/** everything about every square metre, worked out once: the floor's height, how far the rock is, the roof, the path, the colours */
const heights = () => { if (!Y) { Y = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = X0 + i, z = Z0 + j, s = cave(x, z); Y[k] = s.y; D[k] = s.d; if (s.d > 6) continue; R[k] = domed(s, x, z); path[k] = s.path; const t = tint(); t.rock.toArray(col, k * 3); t.glow.toArray(glo, k * 3); } } return Y; };
/** how high the floor is, exactly as it is drawn */
export function floorAt(x: number, z: number) {
  const g = heights(), fx = THREE.MathUtils.clamp(x - X0, 0, nx - 1.001), fz = THREE.MathUtils.clamp(z - Z0, 0, nz - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = g[j * nx + i], b = g[j * nx + i + 1], c = g[(j + 1) * nx + i], e = g[(j + 1) * nx + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : e + (c - e) * (1 - u) + (b - e) * (1 - v);
}
export interface Shell { floor: THREE.BufferGeometry; walls: THREE.BufferGeometry; roof: THREE.BufferGeometry; hard: { v: Float32Array; i: Uint32Array } }
let kept: Shell | null = null; const PATH = new THREE.Color(0xb89a78);
/** Build everything once and keep it for the next visit. */
export function shell(): Shell {
  if (kept) return kept;
  const h0 = heights(), c = new THREE.Color();
  const grid = (h: Float32Array, up: boolean, lim: number) => {
    const map = new Int32Array(nx * nz).fill(-1), pos: number[] = [], nor: number[] = [], cs: number[] = [], gs: number[] = [], ix: number[] = [], n = new THREE.Vector3();
    const put = (k: number) => { if (map[k] >= 0) return map[k]; const i = k % nx, j = (k / nx) | 0, a = Math.max(0, i - 1), b = Math.min(nx - 1, i + 1), e = Math.max(0, j - 1), f = Math.min(nz - 1, j + 1); n.set(-(h[j * nx + b] - h[j * nx + a]) / 2, 1, -(h[f * nx + i] - h[e * nx + i]) / 2).normalize().multiplyScalar(up ? 1 : -1);
      pos.push(X0 + i, h[k], Z0 + j); nor.push(n.x, n.y, n.z); c.fromArray(col, k * 3); if (up) c.lerp(PATH, path[k] * 0.4); else bare(c, X0 + i, h[k], Z0 + j).multiplyScalar(0.7); cs.push(c.r, c.g, c.b); const g = up ? 1 - path[k] * 0.9 : 0.8; gs.push(glo[k * 3] * g, glo[k * 3 + 1] * g, glo[k * 3 + 2] * g); return (map[k] = pos.length / 3 - 1); };
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, q = [k, k + 1, k + nx, k + nx + 1]; if (Math.min(...q.map((o) => D[o])) > lim || !up && open(X0 + i + 0.5, Z0 + j + 0.5)) continue; const [a, b, e, f] = q.map(put); if (up) ix.push(a, e, b, b, e, f); else ix.push(a, b, e, b, f, e); }
    return make(pos, nor, cs, gs, ix);
  };
  const floor = grid(h0, true, 0.9), roof = grid(R, false, 1.6);
  const segs: [number, number, number, number][] = [], E = 0.35;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i, v = [D[k] - E, D[k + 1] - E, D[k + nx + 1] - E, D[k + nx] - E], P: [number, number][] = [[X0 + i, Z0 + j], [X0 + i + 1, Z0 + j], [X0 + i + 1, Z0 + j + 1], [X0 + i, Z0 + j + 1]], cut: [number, number][] = [], enter: boolean[] = [];
    for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if (a < 0 === b < 0) continue; const t = a / (a - b), p = P[e], q = P[(e + 1) % 4]; cut.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); enter.push(a < 0); }
    for (let e = 0; e + 1 < cut.length; e += 2) { const [p, q] = enter[e] ? [cut[e], cut[e + 1]] : [cut[e + 1], cut[e]]; segs.push([p[0], p[1], q[0], q[1]]); }
  }
  const pos: number[] = [], nor: number[] = [], cs: number[] = [], gs: number[] = [], ix: number[] = [], hv: number[] = [], hi: number[] = [], N = 9, a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3();
  const out = (x: number, z: number): [number, number] => { const e = 0.8, gx = cave(x + e, z).d - cave(x - e, z).d, gz = cave(x, z + e).d - cave(x, z - e).d, l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; };
  const at = (x: number, z: number, u: number, y0: number, y1: number, o: [number, number], v: THREE.Vector3) => { const y = y0 + (y1 - y0) * u, q = (Math.sin(u * Math.PI) * 0.45 + noise(x * 0.32 + 50, y * 0.36, z * 0.32) * 0.7 + noise(x * 0.95, y * 0.95, z * 0.95) * 0.24) * Math.min(1, u * 7); return v.set(x + o[0] * q, y, z + o[1] * q); };
  const edge = new Map<string, { o: [number, number]; y0: number; y1: number; c: THREE.Color; g: THREE.Color; at: number }>(); const info = (x: number, z: number) => { const key = `${x.toFixed(3)},${z.toFixed(3)}`; let e = edge.get(key); if (!e) { const o = out(x, z), s = cave(x, z), y0 = s.y - 0.6, y1 = domed(s, x, z) + 0.7, t = tint(); e = { o, y0, y1, c: t.rock.clone(), g: t.glow.clone(), at: -1 }; edge.set(key, e); } return e; };
  for (const [x0, z0, x1, z1] of segs) {
    const A = info(x0, z0), B = info(x1, z1);
    for (const [x, z, e] of [[x0, z0, A], [x1, z1, B]] as [number, number, typeof A][]) if (e.at < 0) { e.at = pos.length / 3; for (let k = 0; k <= N; k++) {
      const u = k / N; at(x, z, u, e.y0, e.y1, e.o, a); pos.push(a.x, a.y, a.z);
      const tx = -e.o[1], tz = e.o[0], h = 0.35; at(x, z, Math.min(1, u + 0.05), e.y0, e.y1, e.o, b); up.copy(b).sub(at(x, z, Math.max(0, u - 0.05), e.y0, e.y1, e.o, n)); at(x + tx * h, z + tz * h, u, e.y0, e.y1, e.o, b); side.copy(b).sub(at(x - tx * h, z - tz * h, u, e.y0, e.y1, e.o, n)); n.crossVectors(up, side).normalize(); if (n.x * e.o[0] + n.z * e.o[1] > 0) n.negate(); nor.push(n.x, n.y, n.z);
      const f = 0.75 + 0.25 * Math.min(1, u * 2.5) - 0.3 * Math.max(0, u - 0.55); bare(cb.copy(e.c), a.x, a.y, a.z); cs.push(cb.r * f, cb.g * f, cb.b * f); gs.push(e.g.r, e.g.g, e.g.b);
    } }
    for (let k = 0; k < N; k++) { const p = A.at + k, q = B.at + k; ix.push(p, p + 1, q, q, p + 1, q + 1); }
    const h = hv.length / 3; hv.push(x0, A.y0 - 1, z0, x1, B.y0 - 1, z1, x0, A.y0 + 30, z0, x1, B.y0 + 30, z1); hi.push(h, h + 1, h + 2, h + 1, h + 3, h + 2);
  }
  { const p0 = new THREE.Vector3().fromArray(pos, ix[0] * 3), p1 = new THREE.Vector3().fromArray(pos, ix[1] * 3), p2 = new THREE.Vector3().fromArray(pos, ix[2] * 3), f = p1.sub(p0).cross(p2.sub(p0)); if (f.dot(new THREE.Vector3().fromArray(nor, ix[0] * 3)) < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  const walls = make(pos, nor, cs, gs, ix), fp = floor.attributes.position.array as Float32Array, fi = floor.index!.array, base = hv.length / 3, v = new Float32Array(hv.length + fp.length), I = new Uint32Array(hi.length + fi.length); v.set(hv); v.set(fp, hv.length); I.set(hi); for (let i = 0; i < fi.length; i++) I[hi.length + i] = fi[i] + base;
  return (kept = { floor, walls, roof, hard: { v, i: I } });
}
function make(pos: number[], nor: number[], cs: number[], gs: number[], ix: number[]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(gs, 3)); g.setIndex(ix); g.computeBoundingSphere(); return g; }
