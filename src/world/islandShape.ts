// The shape of the secret island out at sea: sandy beaches, a grass strip long enough for a
// plane, a jungle, a temple clearing and a tall volcano with a bowl of lava on top. No other
// module is needed here, so the sea floor and the "how high is the ground?" question can both use it.
export const ISLE = { x: 640, z: 990, r: 150, reach: 225 };
/** the middle of the volcano, the lava's height, the temple with the treasure, the landing strip, and where boats come in */
export const VOLCANO = { x: 655, z: 1020, r: 92, h: 104, lava: 88, rim: 17 };
export const TEMPLE = { x: 560, z: 1010 };
export const STRIP = { x0: 565, x1: 740, z: 893, half: 13 };
export const LANDING = { x: 620, z: 838 };
/** After the big bang the island is gone; only the sea is left. */
export const isle = { gone: false };
const CELL = 3.5, N = Math.ceil((ISLE.reach * 2) / CELL), X0 = ISLE.x - (N * CELL) / 2, Z0 = ISLE.z - (N * CELL) / 2;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** how far the coast is from the middle in this direction */
export const coast = (a: number) => ISLE.r + 13 * Math.sin(3 * a + 1) + 8 * Math.sin(5 * a + 2.2) + 4 * Math.sin(9 * a);
function shape(x: number, z: number) {
  const dx = x - ISLE.x, dz = z - ISLE.z, d = Math.hypot(dx, dz), R = coast(Math.atan2(dz, dx)), sea = -1.25;
  let h = d > R ? sea - 22 * ss(0, 70, d - R) - (d - R) * 0.02 : sea + 3.4 * ss(0, 26, R - d) + 5 * ss(24, 60, R - d) + (Math.sin(x * 0.07) * Math.cos(z * 0.06) + Math.sin(x * 0.15 + z * 0.11) * 0.5) * 1.3 * ss(20, 60, R - d);
  // the volcano: steep, ribbed sides, a rim, and a bowl
  const v = Math.hypot(x - VOLCANO.x, z - VOLCANO.z), va = Math.atan2(z - VOLCANO.z, x - VOLCANO.x);
  if (v < VOLCANO.r) { const u = 1 - v / VOLCANO.r, ribs = 1 + 0.07 * Math.sin(va * 9 + u * 3) * (1 - u) * 1.6; let c = VOLCANO.h * Math.pow(u, 1.45) * ribs * 1.28; if (v < VOLCANO.rim) c = Math.min(c, mix(VOLCANO.lava - 13, 92, ss(6, VOLCANO.rim, v))); h += Math.min(c, 92) * ss(0, 0.1, u); }
  // flat places
  const t = Math.hypot(x - TEMPLE.x, z - TEMPLE.z); if (t < 40) h = mix(6.2, h, ss(17, 40, t));
  const sx = Math.max(STRIP.x0 - x, x - STRIP.x1, 0), sd = Math.hypot(sx, Math.max(0, Math.abs(z - STRIP.z) - STRIP.half)); if (sd < 26 && d < R + 10) h = mix(1.9, h, ss(0, 26, sd));
  return h;
}
let grid: Float32Array | null = null;
const ensure = () => { if (!grid) { grid = new Float32Array((N + 1) * (N + 1)); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) grid[j * (N + 1) + i] = shape(X0 + i * CELL, Z0 + j * CELL); } return grid; };
/** Island ground (above or under the water) at (x, z), or null away from it or once it is gone. Matches the mesh exactly. */
export function islandAt(x: number, z: number): number | null {
  if (isle.gone || Math.abs(x - ISLE.x) >= ISLE.reach || Math.abs(z - ISLE.z) >= ISLE.reach) return null;
  const g = ensure(), fx = (x - X0) / CELL, fz = (z - Z0) / CELL, i = Math.min(N - 1, Math.floor(fx)), j = Math.min(N - 1, Math.floor(fz)), u = fx - i, v = fz - j;
  const a = g[j * (N + 1) + i], b = g[j * (N + 1) + i + 1], c = g[(j + 1) * (N + 1) + i], d = g[(j + 1) * (N + 1) + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** The mesh's points and triangles, for drawing and for the collider. */
export function islandMesh() {
  const g = ensure(), w = N + 1, pos = new Float32Array(w * w * 3), idx = new Uint32Array(N * N * 6); let q = 0;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.set([X0 + i * CELL, g[j * w + i], Z0 + j * CELL], (j * w + i) * 3);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * w + i; idx.set([a, a + w, a + 1, a + 1, a + w, a + w + 1], q); q += 6; }
  return { pos, idx };
}
/** The nearest dry spot to a point in the water by the island. */
export function shoreFrom(x: number, z: number) {
  const dx = ISLE.x - x, dz = ISLE.z - z, l = Math.hypot(dx, dz) || 1;
  for (let s = 0; s < 120; s += 1.5) { const px = x + (dx / l) * s, pz = z + (dz / l) * s, y = islandAt(px, pz); if (y != null && y > -0.9) return { x: px, y, z: pz, d: s }; }
  return null;
}
