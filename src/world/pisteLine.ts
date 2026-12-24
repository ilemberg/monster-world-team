// THE LONG RUN of the ski hill (ilya, 2026-12-24: "it should be way longer and funner to go down"):
// where it goes, metre by metre, how it leans in the bends, where it bumps and where it jumps. Only
// numbers here: terrain.ts lays the land under it, piste.ts builds it, skiRide.ts carries the child down.
// `s` = metres from the top, `u` = metres to the right of the middle (as the skier sees it).
import * as THREE from 'three';

const LAND = -0.27;
/** x, z and height: along the ridge, round the shoulder, a wide loop, bends over the meadow, through the gap in the rock, down to the lift */
const PTS: [number, number, number][] = [[-650, -814, 217], [-626, -790, 210], [-595, -758, 194], [-571, -722, 177], [-556, -688, 162], [-534, -658, 148], [-503, -645, 135], [-478, -665, 123], [-481, -712, 111], [-503, -762, 99], [-516, -810, 88], [-505, -856, 76], [-468, -882, 64], [-426, -872, 56], [-399, -838, 51], [-396, -796, 47], [-414, -754, 44], [-431, -716, 42], [-425, -678, 40.5], [-402, -646, 39], [-394, -606, 37], [-414, -566, 35], [-445, -532, 33], [-464, -489, 28], [-474, -446, 22], [-483, -404, 17], [-489, -362, 13], [-499, -328, 11.2], [-508, -309.5, 11]];
export interface RunPoint { x: number; y: number; z: number; /** the way down */ yaw: number; /** how much higher it is one metre to the right (the bends lean) */ tilt: number }
/** one point a metre */
export const RUN_LINE: RunPoint[] = (() => {
  const c = new THREE.CatmullRomCurve3(PTS.map(([x, z, h]) => new THREE.Vector3(x, h + LAND, z)), false, 'centripetal'); c.arcLengthDivisions = 1200;
  const even = (p: number[][]) => { const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])); const o: number[][] = [], n = Math.floor(l[l.length - 1]); let j = 0; for (let s = 0; s <= n; s++) { while (j < l.length - 2 && l[j + 1] < s) j++; const k = (s - l[j]) / (l[j + 1] - l[j] || 1); o.push([0, 1, 2].map((a) => p[j][a] + (p[j + 1][a] - p[j][a]) * k)); } return o; };
  // rounder bends and a softer slope: every point moves to the middle of the ones beside it
  const soft = (v: number[], r: number, times = 3) => { for (let q = 0; q < times; q++) { const w = v.slice(); for (let i = 1; i < v.length - 1; i++) { const m = Math.min(r, i, v.length - 1 - i); let a = 0; for (let k = -m; k <= m; k++) a += w[i + k]; v[i] = a / (2 * m + 1); } } return v; };
  let p = even(c.getSpacedPoints(1600).map((v) => [v.x, v.y, v.z])); const X = soft(p.map((q) => q[0]), 7), Y = soft(p.map((q) => q[1]), 11), Z = soft(p.map((q) => q[2]), 7); p = even(X.map((x, i) => [x, Y[i], Z[i]]));
  const n = p.length, yaw: number[] = []; for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; let y = Math.atan2(b[0] - a[0], b[2] - a[2]); if (i) y = yaw[i - 1] + Math.atan2(Math.sin(y - yaw[i - 1]), Math.cos(y - yaw[i - 1])); yaw.push(y); }
  const bend = soft(yaw.map((_, i) => (yaw[Math.min(n - 1, i + 3)] - yaw[Math.max(0, i - 3)]) / (Math.min(n - 1, i + 3) - Math.max(0, i - 3))), 9, 2);
  return p.map((q, i) => ({ x: q[0], y: q[1], z: q[2], yaw: yaw[i], tilt: Math.max(-0.4, Math.min(0.4, bend[i] * 15)) * ss(4, 34, i) * ss(8, 44, n - 1 - i) }));
})();
function ss(a: number, b: number, x: number) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
export const RUN_LEN = RUN_LINE.length - 1;
/** from here to the edge it goes up like a bath tub: nobody slides out */
export const HALF = 7, WIDE = 15;
/** Jumps over the whole width: the lip at `s`, `run` metres of ramp, `h` high, and how many seconds you fly. */
export const RUN_JUMPS: { s: number; run: number; h: number; air: number }[] = [{ s: 92, run: 10, h: 1.7, air: 1.25 }, { s: 338, run: 10, h: 1.8, air: 1.35 }, { s: 662, run: 10, h: 1.7, air: 1.25 }, { s: 876, run: 11, h: 1.9, air: 1.35 }, { s: 1022, run: 13, h: 2.6, air: 1.95 }];
/** Rows of humps: from, to, how long and how high each one is. */
export const RUN_HUMPS: { a: number; b: number; l: number; h: number }[] = [{ a: 172, b: 200, l: 14, h: 0.8 }, { a: 568, b: 628, l: 12, h: 0.95 }];
/** What stands on the run itself: ramps and humps. */
export function feature(s: number) {
  for (const j of RUN_JUMPS) if (s > j.s - j.run && s <= j.s) return j.h * Math.pow((s - j.s + j.run) / j.run, 1.75);
  for (const r of RUN_HUMPS) if (s > r.a && s < r.b) return r.h * (0.5 - 0.5 * Math.cos(((s - r.a) / r.l) * Math.PI * 2));
  return 0;
}
/** The shape from the middle to the edge: [metres, height]. Flat (or leaning), then the raised side, then down under the snow. */
export const PROFILE: [number, number][] = [[0, 0], [HALF, 0], [8.2, 0.3], [9.4, 0.95], [10.6, 1.4], [WIDE, -2.7]];
/** the sides are low where the run begins and ends */
export const sideAt = (s: number) => ss(6, 34, s) * ss(10, 46, RUN_LEN - s);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Exactly what the snow looks like there (metres down, metres to the right). */
export function runTop(s: number, u: number) {
  s = Math.max(0, Math.min(RUN_LEN, s)); const i = Math.min(RUN_LEN - 1, Math.floor(s)), k = s - i, a = RUN_LINE[i], b = RUN_LINE[i + 1], w = Math.min(WIDE, Math.abs(u)); let h = 0;
  for (let q = 1; q < PROFILE.length; q++) if (w <= PROFILE[q][0]) { const [x0, y0] = PROFILE[q - 1], [x1, y1] = PROFILE[q], e = sideAt(s), lo = q === PROFILE.length - 1 ? mix(-0.4, y1, e) : y1 * e; h = mix(y0 * e, lo, (w - x0) / (x1 - x0)); break; }
  return mix(a.y, b.y, k) + mix(a.tilt, b.tilt, k) * Math.max(-WIDE, Math.min(WIDE, u)) + h + feature(s);
}
/** A place on the run. */
export function runAt(s: number, u = 0, out = new THREE.Vector3()) {
  s = Math.max(0, Math.min(RUN_LEN, s)); const i = Math.min(RUN_LEN - 1, Math.floor(s)), k = s - i, a = RUN_LINE[i], b = RUN_LINE[i + 1], yaw = mix(a.yaw, b.yaw, k);
  return { p: out.set(mix(a.x, b.x, k) - Math.cos(yaw) * u, runTop(s, u), mix(a.z, b.z, k) + Math.sin(yaw) * u), yaw };
}

// ---------- which part of the run is near ----------
const CELL = 5, MORE = 30, X0 = Math.min(...RUN_LINE.map((p) => p.x)) - MORE, X1 = Math.max(...RUN_LINE.map((p) => p.x)) + MORE, Z0 = Math.min(...RUN_LINE.map((p) => p.z)) - MORE, Z1 = Math.max(...RUN_LINE.map((p) => p.z)) + MORE, NX = Math.ceil((X1 - X0) / CELL), NZ = Math.ceil((Z1 - Z0) / CELL);
let cells: Int16Array | null = null;
function build() {
  cells = new Int16Array(NX * NZ).fill(-1);
  const best = new Float32Array(NX * NZ).fill((MORE - 2) ** 2), R = Math.ceil(MORE / CELL);
  for (let s = 0; s <= RUN_LEN; s += 2) { const p = RUN_LINE[s], ci = Math.floor((p.x - X0) / CELL), cj = Math.floor((p.z - Z0) / CELL); for (let j = Math.max(0, cj - R); j <= Math.min(NZ - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(NX - 1, ci + R); i++) { const d = (X0 + (i + 0.5) * CELL - p.x) ** 2 + (Z0 + (j + 0.5) * CELL - p.z) ** 2, k = j * NX + i; if (d < best[k]) { best[k] = d; cells[k] = s; } } }
  return cells;
}
/** The nearest place on the run (up to some 25 metres away), or null. Quick: asked thousands of times. */
export function runNear(x: number, z: number): { s: number; u: number; d: number } | null {
  if (x < X0 || x >= X1 || z < Z0 || z >= Z1) return null;
  const m = (cells ?? build())[Math.floor((z - Z0) / CELL) * NX + Math.floor((x - X0) / CELL)]; if (m < 0) return null;
  let b = m, bd = 1e9; for (let i = Math.max(0, m - 7); i <= Math.min(RUN_LEN, m + 7); i++) { const p = RUN_LINE[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } }
  const p = RUN_LINE[b], sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), dx = x - p.x, dz = z - p.z, al = dx * sn + dz * cs, u = -dx * cs + dz * sn, s = Math.max(0, Math.min(RUN_LEN, b + Math.max(-1, Math.min(1, al)))), off = Math.max(0, Math.abs(al) - 1);
  return { s, u, d: Math.hypot(u, off) };
}
/** The snow of the run at this spot, or null beside it. */
export function runHeight(x: number, z: number): number | null { const r = runNear(x, z); return r && r.d < WIDE && (r.s > 0 || r.d - Math.abs(r.u) < 0.01) && (r.s < RUN_LEN || r.d - Math.abs(r.u) < 0.01) ? runTop(r.s, r.u) : null; }

// ---------- the land under it ----------
/** The flat round place at the very top, behind the start, where the lift ends. */
export const RUN_TOP = (() => { const a = RUN_LINE[0]; return new THREE.Vector3(a.x - Math.sin(a.yaw) * 14, a.y - 0.12, a.z - Math.cos(a.yaw) * 14); })();
const TOP_R = 16, BOX = { x0: X0 - 50, x1: X1 + 50, z0: Z0 - 50, z1: Z1 + 50 };
export const inRunBox = (x: number, z: number) => x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1;
/** Lay the land under the run: just below it, then gently back to what was there (`was`). */
export function carveRun(x: number, z: number, was: number) {
  if (!inRunBox(x, z)) return was;
  // the height of all the run round here, near parts counting most, so that two parts beside each other never make a step
  let W = 0, H = 0, bd = 1e9, b = 0; for (let i = 0; i <= RUN_LEN; i += 3) { const p = RUN_LINE[i], d = (p.x - x) ** 2 + (p.z - z) ** 2, w = 1 / (d * d + 1); W += w; H += w * (p.y - 1.3); if (d < bd) { bd = d; b = i; } }
  if (bd > 95 * 95) return was;
  const dt = Math.hypot(x - RUN_TOP.x, z - RUN_TOP.z), wt = 6 / (Math.max(1, dt - 8) ** 4 + 1); W += wt; H += wt * RUN_TOP.y;
  for (let i = Math.max(0, b - 3); i <= Math.min(RUN_LEN, b + 3); i++) { const p = RUN_LINE[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } }
  const p = RUN_LINE[b], d = Math.sqrt(bd), u = -(x - p.x) * Math.cos(p.yaw) + (z - p.z) * Math.sin(p.yaw), sink = mix(0.14, 1.3, ss(8, 24, b) * ss(8, 24, RUN_LEN - b)), pad = dt - TOP_R < d - 14;
  const near = pad ? RUN_TOP.y : p.y + p.tilt * Math.max(-13, Math.min(13, u)) - sink, out = Math.max(0, Math.min(d - 14, dt - TOP_R)), y = mix(near, H / W, ss(0, 12, out));
  return y + (was - y) * ss(0, Math.max(12, Math.min(48, Math.abs(was - y) * (was > y ? 0.55 : 1.3))), out);
}
