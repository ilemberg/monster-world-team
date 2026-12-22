// The shape of Dragon Land, out past the airport in the north-east: misty purple hills round a
// green meadow, a stone path in from the gate, tall pillars of rock, and Cloud Mountain at the
// back, a mountain of steps with the dragon king's flat top. Like the secret island this needs
// no other module, so "how high is the ground?" can use it everywhere.
const GROUND = -0.27;
/** the piece of land (the sizes divide by CELL) */
export const DRAKE = { x0: 490, x1: 1040, z0: -950, z1: -390, x: 765, z: -672 };
/** the gate, the middle of the meadow, and the mountain: its middle, how wide, and how high the king's top is */
export const DGATE = { x: 560, z: -478 };
export const GREEN = { x: 745, z: -640, r: 52, y: 4 + GROUND };
export const CLOUD_MT = { x: 830, z: -835, r: 118, top: 17, h: 66 + GROUND };
/** the path from the gate to the meadow and on to the foot of the mountain */
export const DPATH: [number, number][] = [[536, -454], [560, -478], [606, -512], [640, -560], [690, -598], [745, -640], [778, -690], [800, -735]];
/** pillars of rock with a flat top: x, z, how wide the top is, how high. Each has a torch on it. */
export const PILLARS: [number, number, number, number][] = [[640, -640, 4.2, 26], [690, -720, 4.6, 34], [640, -790, 4.4, 40], [730, -790, 3.8, 48], [905, -690, 4.6, 36], [865, -600, 4.2, 28], [955, -775, 4.4, 44], [790, -545, 4.0, 24], [690, -515, 4.0, 20], [930, -560, 4.2, 32]];
/** rocks that float in the air: x, height of the grass, z, how wide */
export const FLOATS: { id: 'nest' | 'zapp' | 'view'; x: number; y: number; z: number; r: number }[] = [
  { id: 'nest', x: 812, y: 25, z: -618, r: 15 }, { id: 'zapp', x: 700, y: 38, z: -664, r: 12 }, { id: 'view', x: 772, y: 54, z: -728, r: 11 },
];

/** where no grass grows: Ember's straw, the ice pond, the bubble bath */
export const NESTS: [number, number, number][] = [[722, -662, 6], [868, -676, 7.4], [676, -548, 5.6]];
/** flat places: the dragons' homes, the giant marshmallow, the cloud lift, where Puff lands (x, z, how wide, how high) */
const FLAT: [number, number, number, number][] = [[722, -662, 9, 4], [864, -670, 15, 5], [683, -554, 13, 4.6], [764, -604, 5, 4], [801, -604, 5, 4], [583, -506, 10, 2.2]];

const CELL = 5, NX = (DRAKE.x1 - DRAKE.x0) / CELL, NZ = (DRAKE.z1 - DRAKE.z0) / CELL;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const hash = (i: number, j: number) => { let h = (i * 374761393 + j * 668265263 + 977) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const noise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = ss(0, 1, x - i), v = ss(0, 1, z - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const rough = (x: number, z: number) => (noise(x, z) + noise(x * 2.1 + 9, z * 2.1 - 4) * 0.5 + noise(x * 4.3 - 7, z * 4.3 + 11) * 0.25) / 1.75;
/** how far from the path */
export function pathDist(x: number, z: number) {
  let d = 1e9; for (let i = 1; i < DPATH.length; i++) { const [ax, az] = DPATH[i - 1], [bx, bz] = DPATH[i], dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * u, z - az - dz * u)); }
  return d;
}
/** 0 at the rim, 1 well inside */
const inside = (x: number, z: number) => ss(0, 70, x - DRAKE.x0) * ss(0, 70, DRAKE.x1 - x) * ss(0, 70, z - DRAKE.z0) * ss(0, 60, DRAKE.z1 - z);
function shape(x: number, z: number) {
  let h = 1.5 + 13 * rough(x / 70, z / 70) + 3 * rough(x / 19, z / 19);
  // Cloud Mountain: six big steps up, each a ledge to rest on, then the king's flat top
  const c = CLOUD_MT, a = Math.atan2(z - c.z, x - c.x), d = Math.hypot(x - c.x, z - c.z) + (rough(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + 5) - 0.5) * 22;
  if (d < c.r) { const u = 1 - Math.max(0, d - c.top) / (c.r - c.top), n = 6, k = u * n, s = Math.floor(Math.min(n - 1e-4, k)), up = (s + ss(0.45, 1, k - s)) / n; h = mix(h, 4 + (c.h - GROUND - 4) * up, ss(0, 0.12, u)); }
  // flat: the meadow, the path and round the gate
  const g = Math.hypot(x - GREEN.x, z - GREEN.z); h = mix(GREEN.y - GROUND, h, ss(GREEN.r - 8, GREEN.r + 34, g));
  for (const [fx, fz, r, y] of FLAT) h = mix(y, h, ss(r, r + 16, Math.hypot(x - fx, z - fz)));
  const p = pathDist(x, z); h = mix(mix(1.2, 4, ss(560, 690, x)), h, ss(4.5, 24, p));
  // right at the rim it dives under the plain land around it
  const e = Math.min(x - DRAKE.x0, DRAKE.x1 - x, z - DRAKE.z0, DRAKE.z1 - z);
  return GROUND - 0.5 * (1 - ss(0, 14, e)) + h * inside(x, z);
}
let grid: Float32Array | null = null;
const ensure = () => { if (!grid) { grid = new Float32Array((NX + 1) * (NZ + 1)); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) grid[j * (NX + 1) + i] = shape(DRAKE.x0 + i * CELL, DRAKE.z0 + j * CELL); } return grid; };
export const inDrake = (x: number, z: number) => x > DRAKE.x0 && x < DRAKE.x1 && z > DRAKE.z0 && z < DRAKE.z1;
/** Ground height in Dragon Land (call it only inside the land). Matches the mesh exactly. */
export function drakeAt(x: number, z: number) {
  const g = ensure(), w = NX + 1, fx = (x - DRAKE.x0) / CELL, fz = (z - DRAKE.z0) / CELL, i = Math.min(NX - 1, Math.floor(fx)), j = Math.min(NZ - 1, Math.floor(fz)), u = fx - i, v = fz - j;
  const a = g[j * w + i], b = g[j * w + i + 1], c = g[(j + 1) * w + i], d = g[(j + 1) * w + i + 1];
  return Math.max(GROUND, u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v));
}
/** The mesh's points and triangles, for drawing and for the collider. */
export function drakeMesh() {
  const g = ensure(), w = NX + 1, pos = new Float32Array(w * (NZ + 1) * 3), idx = new Uint32Array(NX * NZ * 6); let q = 0;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) pos.set([DRAKE.x0 + i * CELL, g[j * w + i], DRAKE.z0 + j * CELL], (j * w + i) * 3);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * w + i; idx.set([a, a + w, a + 1, a + 1, a + w, a + w + 1], q); q += 6; }
  return { pos, idx };
}
/** How deep in the clouds a place is: 0 outside, 1 in Dragon Land. High up it clears. */
export const cloudy = (x: number, y: number, z: number) => (1 - ss(225, 320, Math.hypot(x - DRAKE.x, (z - DRAKE.z) * 1.0))) * (1 - ss(130, 190, y));
