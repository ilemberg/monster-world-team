// The shapes of the islands out at sea: Robot Island (a giant gear), Library Island,
// Race Island, Dinosaur Island and Giants' Island. Only the ground's plan lives here and nothing else is needed for it, so the sea floor and the "how high
// is the ground?" question can both use it. (The volcano island has its own file, islandShape.ts.)
import { RACE, groundAt } from './race/plan';
import { DINO, dinoGround } from './dino/plan';
import { BIG, bigGround } from './dino/big/plan';
import { GIANT, giantGround } from './giant/plan';
import { BOX, RUN, coast, type Gear } from './robo/plan';
const SEA_Y = -1.25;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Robot Island: the middle, the plaza, the giant, the factory, the landing strip, the spring towers, where the pier starts. */
export const ROBO = { x: 70, z: 1090, r: 118, top: 2.5 };
export const RPLAZA = { x: 70, z: 1078, r: 27 }, RGIANT = { x: 70, z: 1146 }, RFACTORY = { x: 2, z: 1072 }, RSTRIP = { x: 143, z0: 1030, z1: 1160, half: 7 }, RTOWERS = { x: 12, z: 1136 }, RPIER = { x: 70, z: 978 }, RPOWER = { x: 112, z: 1022 };

/** An island as a grid of heights: `at` answers exactly what the drawn mesh shows. */
export class IsleShape {
  readonly n: number; readonly x0: number; readonly z0: number; private g: Float32Array | null = null;
  constructor(readonly x: number, readonly z: number, readonly reach: number, readonly cell: number, private f: (x: number, z: number) => number) { this.n = Math.ceil((reach * 2) / cell); this.x0 = x - (this.n * cell) / 2; this.z0 = z - (this.n * cell) / 2; }
  private grid() { if (!this.g) { const w = this.n + 1; this.g = new Float32Array(w * w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) this.g[j * w + i] = this.f(this.x0 + i * this.cell, this.z0 + j * this.cell); } return this.g; }
  /** ground (above or under the water), or null away from here */
  at(x: number, z: number): number | null {
    if (Math.abs(x - this.x) >= this.reach || Math.abs(z - this.z) >= this.reach) return null;
    const g = this.grid(), w = this.n + 1, fx = (x - this.x0) / this.cell, fz = (z - this.z0) / this.cell, i = Math.min(this.n - 1, Math.floor(fx)), j = Math.min(this.n - 1, Math.floor(fz)), u = fx - i, v = fz - j;
    const a = g[j * w + i], b = g[j * w + i + 1], c = g[(j + 1) * w + i], d = g[(j + 1) * w + i + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  /** the points and triangles, for drawing and for the collider */
  mesh() {
    const g = this.grid(), w = this.n + 1, pos = new Float32Array(w * w * 3), idx = new Uint32Array(this.n * this.n * 6); let q = 0;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) pos.set([this.x0 + i * this.cell, g[j * w + i], this.z0 + j * this.cell], (j * w + i) * 3);
    for (let j = 0; j < this.n; j++) for (let i = 0; i < this.n; i++) { const a = j * w + i; idx.set([a, a + w, a + 1, a + 1, a + w, a + w + 1], q); q += 6; }
    return { pos, idx };
  }
}

/** under the water it falls away quickly, so boats can come close */
const deep = (out: number) => SEA_Y - 20 * ss(0, 62, out) - out * 0.02;
/** Robot Island's coast: a gear with ten teeth */
export const gear = (a: number) => ROBO.r + 7.5 * Math.max(-1, Math.min(1, Math.sin(a * 10) * 2.2));
export const roboIsle = new IsleShape(ROBO.x, ROBO.z, 178, 3.5, (x, z) => {
  const d = Math.hypot(x - ROBO.x, z - ROBO.z), R = gear(Math.atan2(z - ROBO.z, x - ROBO.x));
  return d > R ? deep(d - R) : SEA_Y + (ROBO.top - SEA_Y) * ss(0, 15, R - d);
});

/** its two smaller gears: Box City and Robo Run (robo/plan.ts) */
const small = (g: Gear, reach: number) => new IsleShape(g.x, g.z, reach, 3.5, (x, z) => { const d = Math.hypot(x - g.x, z - g.z), R = coast(g, Math.atan2(z - g.z, x - g.x)); return d > R ? deep(d - R) : SEA_Y + (g.top - SEA_Y) * ss(0, 13, R - d); });
export const boxIsle = small(BOX, 138), runIsle = small(RUN, 122);

/** Library Island is an open book that lies in the sea: the middle, half the width and depth of its pages, and how high
 *  the fold is, where a red ribbon runs from the pier to the library. */
export const LIBR = { x: 1010, z: 600, hw: 94.5, hd: 70, top: 2.4 };
export const LHOUSE = { x: 1010, z: 552, front: 572 }, LPIER = { x: 1010, z0: 666, z1: 703, y: 0.95 };
export const libraryIsle = new IsleShape(LIBR.x, LIBR.z, 140, 3.5, (x, z) => {
  const a = Math.abs(x - LIBR.x), dz = z - LIBR.z, o = Math.max(a - LIBR.hw, Math.abs(dz) - LIBR.hd); if (o > 7.1) return deep(o - 7) - 0.4; if (o > 0.1) return -0.65;
  const flat = (1 - ss(36, 50, a)) * (1 - ss(-22, -10, dz)); return LIBR.top + (2.2 * ss(3.6, 19, a) - 1.3 * ss(26, 94, a)) * (1 - flat);
});

/** Race Island's plan (the road, the eight worlds) is in race/plan.ts */
export const raceIsle = new IsleShape(RACE.x, RACE.z, 262, 3.5, groundAt);

/** Dinosaur Island's plan is in dino/plan.ts */
export const dinoIsle = new IsleShape(DINO.x, DINO.z, DINO.reach, 2.6, dinoGround);

/** Thunder Valley, its second footprint (dino/big/plan.ts) */
export const bigIsle = new IsleShape(BIG.x, BIG.z, BIG.reach, 2.6, bigGround);

/** Giants' Island's plan is in giant/plan.ts */
export const giantIsle = new IsleShape(GIANT.x, GIANT.z, GIANT.reach, 2.6, giantGround);

export const ISLES = [roboIsle, boxIsle, runIsle, libraryIsle, raceIsle, dinoIsle, bigIsle, giantIsle];
/** Ground of any of these islands at (x, z), or null away from them. Where two reach the same water the higher one counts. */
export function isleAt(x: number, z: number): number | null { let h: number | null = null; for (const s of ISLES) { const y = s.at(x, z); if (y != null && (h == null || y > h)) h = y; } return h; }
