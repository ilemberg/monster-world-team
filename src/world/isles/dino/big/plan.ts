// The second footprint of Dinosaur Island, bigger than the first, on the other side of a rope bridge:
// THUNDER VALLEY. A plain with a watering hole where the great herd runs its rounds, a road all the
// way round for the jeep, the nest of Mama Rex on the middle toe, and on the right toe BIG BOOMER, a
// volcano with a river of lava that winds down round it into the sea. Only the ground's plan is here.
const SEA_Y = -1.25, TAU = Math.PI * 2;
const cl = (v: number) => Math.max(0, Math.min(1, v)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export interface P2 { x: number; z: number }
/** the middle of the valley; everything below counts from here: x to the east, z to the south */
export const BIG = { x: 1690, z: 612, top: 3.2, reach: 186 };
/** the volcano, and its river of lava: it starts at the rim and winds down `turns` times */
export const BOOM = { x: 76, z: -46, r: 50, h: 52, rim: 9.5 };
export const FLOW = { a0: 1.85 - 2.1 * TAU, turns: 2.1, r0: 11, r1: 54, wide: 3.3 };
export const LAKE = { x: -4, z: 50, r: 15 };
/** the herd's round: an ellipse round the watering hole */
export const HERD = { x: -4, z: 50, a: 36, b: 40 };
export const MAMA = { x: 4, z: -98, r: 9.5 };
/** the ranger's hut with the jeep, the shell horn that calls Colossa, the hot spring that shoots you up the volcano */
export const HUT = { x: -80, z: -26 }, HORN = { x: -76, z: 26 }, HORN1 = { x: 57, z: 34 }, GEYSER = { x: 46, z: 24 };
/** the rope bridge in world places: from the right toe of the first island to the left toe of this one */
export const ROPE = { x0: 1481, z0: 519, x1: 1564, z1: 532, y: 9.2, sag: 2.1, /** half as wide as it is */ half: 3.6, /** how long the ramps at both ends are */ ramp: 14 };
const TOES: [number, number, number, number, number, number][] = [[-30, -10, -110, -80, 48, 27], [2, -24, 6, -118, 44, 27]];
const seg = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const dx = bx - ax, dz = bz - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - ax - dx * t, z - az - dz * t), t]; };
const join = (a: number, b: number, k: number) => { const h = cl(0.5 + (b - a) / (2 * k)); return b + (a - b) * h - k * h * (1 - h); };
/** how far from the coast: under 0 is on the island */
export function bigCoast(x: number, z: number) {
  let d = Math.hypot(x, z - 18) - 80; const hx = x / 68, hz = (z - 84) / 56, l = Math.hypot(hx, hz); d = join(d, l < 0.01 ? -56 : (l - 1) * 58, 16);
  for (const [ax, az, bx, bz, r0, r1] of TOES) { const [q, t] = seg(x, z, ax, az, bx, bz); d = join(d, q - (r0 + (r1 - r0) * t), 12); } d = join(d, Math.hypot(x - BOOM.x, z - BOOM.z) - 57, 10);
  return d + Math.sin(x * 0.17 + 2) * Math.cos(z * 0.15) * 1.5;
}
/** a closed line through points, one place a metre */
export class Loop {
  readonly p: P2[] = []; readonly len: number;
  constructor(pts: [number, number][]) {
    const n = pts.length, raw: P2[] = []; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n]; for (let q = 0; q < 40; q++) { const t = q / 40, f = (o: number) => 0.5 * (2 * b[o] + (c[o] - a[o]) * t + (2 * a[o] - 5 * b[o] + 4 * c[o] - d[o]) * t * t + (3 * b[o] - a[o] - 3 * c[o] + d[o]) * t * t * t); raw.push({ x: f(0), z: f(1) }); } }
    let L = 0; const N = raw.length, at = [0]; for (let i = 0; i < N; i++) { const a = raw[i], b = raw[(i + 1) % N]; L += Math.hypot(b.x - a.x, b.z - a.z); at.push(L); } const m = Math.round(L); this.len = m; let j = 0; for (let i = 0; i < m; i++) { const s = (i / m) * L; while (at[j + 1] < s) j++; const u = (s - at[j]) / (at[j + 1] - at[j] || 1), a = raw[j % N], b = raw[(j + 1) % N]; this.p.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }); }
  }
  /** a place at this metre, `u` metres to the right; `yaw` = the way it goes there */
  at(s: number, u = 0): { x: number; z: number; yaw: number } { const n = this.len, w = ((s % n) + n) % n, i = Math.floor(w), f = w - i, a = this.p[i], b = this.p[(i + 1) % n], o = this.p[(i + n - 2) % n], q = this.p[(i + 3) % n], dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1; return { x: a.x + (b.x - a.x) * f - (dz / l) * u, z: a.z + (b.z - a.z) * f + (dx / l) * u, yaw: Math.atan2(dx, dz) }; }
  near(x: number, z: number): [number, number] { let d = 1e9, s = 0; for (let i = 0; i < this.len; i += 2) { const p = this.p[i], q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; s = i; } } return [Math.sqrt(d), s]; }
}
/** the jeep's road: from the hut round the nest, along the foot of the volcano, down the east side, round the heel and back */
export const ROAD = new Loop([[-62, -14], [-38, -38], [-20, -66], [-15, -94], [-8, -116], [9, -120], [21, -104], [20, -78], [19, -48], [24, -16], [44, 4], [60, 26], [57, 60], [48, 94], [26, 120], [-4, 126], [-33, 119], [-52, 92], [-59, 56], [-64, 20]]);
export const RUN = new Loop(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU; return [HERD.x + Math.sin(a) * HERD.a, HERD.z - Math.cos(a) * HERD.b] as [number, number]; }));
/** footpaths */
export const WALKS: [number, number][][] = [[[-104, -72], [-88, -52], [-76, -34]], [[-72, -28], [-60, -2], [-46, 18]], [[-66, 14], [-76, 26]], [[28, 16], [44, 24]], [[-6, -44], [2, -70], [4, -86]]];
export const walkAt = (x: number, z: number) => { let d = 1e9; for (const w of WALKS) for (let i = 0; i < w.length - 1; i++) d = Math.min(d, seg(x, z, ...w[i], ...w[i + 1])[0]); return d; };

// ---------- the volcano ----------
const cone = (r: number) => (r > BOOM.r ? 0 : r > BOOM.rim ? BOOM.h * Math.pow((BOOM.r - r) / (BOOM.r - BOOM.rim), 1.18) : BOOM.h - 10 * ss(BOOM.rim, 3, r));
/** the river of lava: `t` 0 at the rim, 1 where it jumps into the sea */
export function flowAt(t: number, u = 0) { const a = FLOW.a0 + t * FLOW.turns * TAU, r = FLOW.r0 + (FLOW.r1 - FLOW.r0) * t + u; return { x: BOOM.x + Math.sin(a) * r, z: BOOM.z + Math.cos(a) * r, y: BIG.top + bed(t), a }; }
/** how high its bed is over the plain */
const bed = (t: number) => { const r = FLOW.r0 + (FLOW.r1 - FLOW.r0) * t; return Math.max(-0.4, cone(Math.min(BOOM.r, r)) - 0.6); };
/** nearest arm of the river: how far to the side, and which t */
export function flowNear(x: number, z: number): [number, number] {
  const dx = x - BOOM.x, dz = z - BOOM.z, r = Math.hypot(dx, dz), a = Math.atan2(dx, dz); let best: [number, number] = [1e9, 0]; const k0 = Math.floor((FLOW.a0 - a) / TAU);
  for (let k = k0; k < k0 + 5; k++) { const t = (a + k * TAU - FLOW.a0) / (FLOW.turns * TAU); if (t < -0.02 || t > 1.02) continue; const d = r - (FLOW.r0 + (FLOW.r1 - FLOW.r0) * cl(t)); if (Math.abs(d) < Math.abs(best[0])) best = [d, cl(t)]; } return best;
}
export const inBoom = (x: number, z: number) => Math.hypot(x - BOOM.x, z - BOOM.z) < BOOM.r + 4;

/** the ground, for world places */
export function bigGround(wx: number, wz: number) {
  const x = wx - BIG.x, z = wz - BIG.z, d = bigCoast(x, z); if (d > 0) return SEA_Y - 20 * ss(0, 60, d) - d * 0.02;
  let y = SEA_Y + (BIG.top - SEA_Y) * ss(0, 14, -d); const flat = Math.min(ss(5, 12, ROAD.near(x, z)[0]), ss(8, 15, RUN.near(x, z)[0]), ss(3, 9, walkAt(x, z))), inner = ss(12, 26, -d);
  y += inner * flat * (Math.sin(x * 0.075 + 2) * Math.cos(z * 0.09) * 0.9 + 0.5);
  const r = Math.hypot(x - BOOM.x, z - BOOM.z); if (r < BOOM.r + 8) { const c = cone(r), ripple = r > 12 && r < 48 ? Math.sin(Math.atan2(z - BOOM.z, x - BOOM.x) * 11 + Math.sin(r * 0.3) * 2) * 0.05 : 0; let v = c * (1 + ripple); const [q, t] = flowNear(x, z), w = Math.abs(q); if (w < 9 && r > BOOM.rim) { const b = bed(t); v += (b + 0.7 - v) * ss(7.5, 4.2, w); v += (b - v) * ss(FLOW.wide + 0.6, FLOW.wide - 0.4, w); } y = Math.max(y * ss(BOOM.r - 6, BOOM.r + 6, r), r < BOOM.r + 4 ? BIG.top * ss(0, 6, -d) : -9) + v; }
  const l = Math.hypot(x - LAKE.x, z - LAKE.z); y += (0.9 - y) * ss(LAKE.r + 9, LAKE.r + 1, l) * (y > 0.9 ? 1 : 0); y += (-4.4 - y) * ss(LAKE.r + 1, LAKE.r - 8, l);
  const m = Math.hypot(x - MAMA.x, z - MAMA.z); y += 0.9 * ss(MAMA.r + 2.5, MAMA.r, m);
  return y;
}
/** how high the rope bridge hangs at a place, or null beside it */
export function ropeAt(wx: number, wz: number): number | null { const dx = ROPE.x1 - ROPE.x0, dz = ROPE.z1 - ROPE.z0, L = Math.hypot(dx, dz), t = ((wx - ROPE.x0) * dx + (wz - ROPE.z0) * dz) / (L * L), u = Math.abs((wx - ROPE.x0) * dz - (wz - ROPE.z0) * dx) / L; if (u > ROPE.half + 0.4 || t < 0 || t > 1) return null; return ROPE.y - ROPE.sag * 4 * t * (1 - t); }
/** nothing may grow or stand here */
export function bigKeep(x: number, z: number, r = 0) { return bigCoast(x, z) > -8 - r || inBoom(x, z) || ROAD.near(x, z)[0] < 5.6 + r || RUN.near(x, z)[0] < 9 + r || walkAt(x, z) < 2.4 + r || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 4 + r || Math.hypot(x - MAMA.x, z - MAMA.z) < MAMA.r + 5 + r || Math.hypot(x - HUT.x, z - HUT.z) < 11 + r || Math.hypot(x - HORN.x, z - HORN.z) < 8 + r || Math.hypot(x - GEYSER.x, z - GEYSER.z) < 6 + r; }

// ---------- the arrows on the ground ----------
/** where the ramps of the rope bridge meet the ground: on the first island, and here (world places) */
export const FEET = (() => { const dx = ROPE.x1 - ROPE.x0, dz = ROPE.z1 - ROPE.z0, L = Math.hypot(dx, dz), k = (ROPE.ramp + 1.5) / L; return [{ x: ROPE.x0 - dx * k, z: ROPE.z0 - dz * k }, { x: ROPE.x1 + dx * k, z: ROPE.z1 + dz * k }] as const; })();
/** round the volcano or the watering hole, for the valley's own places */
function round(a: P2, b: P2, c: { x: number; z: number }, R: number, safe: number): P2[] | null {
  if (seg(c.x, c.z, a.x, a.z, b.x, b.z)[0] > safe) return null; const A = Math.atan2(a.x - c.x, a.z - c.z), B = Math.atan2(b.x - c.x, b.z - c.z), d = Math.atan2(Math.sin(B - A), Math.cos(B - A));
  const go = (w: number) => { const n = Math.max(1, Math.ceil(Math.abs(w) / 0.35)), l: P2[] = []; for (let i = 0; i <= n; i++) { const q = A + (w * i) / n; l.push({ x: c.x + Math.sin(q) * R, z: c.z + Math.cos(q) * R }); } return l; };
  let l = go(d); if (l.slice(1, -1).some((p) => bigCoast(p.x, p.z) > -2.5)) l = go(d - Math.sign(d || 1) * TAU); while (l.length > 1 && seg(c.x, c.z, a.x, a.z, l[1].x, l[1].z)[0] > safe) l.shift(); while (l.length > 1 && seg(c.x, c.z, l[l.length - 2].x, l[l.length - 2].z, b.x, b.z)[0] > safe) l.pop(); if (Math.hypot(l[0].x - a.x, l[0].z - a.z) < 5) l.shift(); return l;
}
const here = (p: P2) => Math.hypot(p.x - BIG.x, p.z - BIG.z) < BIG.reach && p.x > ROPE.x1;
/** The way between two world places when at least one is in the valley: over the rope bridge, round the volcano and round the
 * watering hole. `first` = the way on the first island. null = none of our business, or just go straight. */
export function bigWay(a: P2, b: P2, first: (a: P2, b: P2) => P2[] | null, onFirst: (p: P2) => boolean): P2[] | null {
  const A = here(a), B = here(b); if (!A && !B) return null; const inside = (p: P2, q: P2): P2[] => { const u = { x: p.x - BIG.x, z: p.z - BIG.z }, v = { x: q.x - BIG.x, z: q.z - BIG.z }, l = round(u, v, BOOM, BOOM.r + 5.5, BOOM.r + 2) ?? round(u, v, LAKE, LAKE.r + 5, LAKE.r + 2) ?? []; return [...l.map((w) => ({ x: w.x + BIG.x, z: w.z + BIG.z })), { x: q.x, z: q.z }]; };
  if (A && B) return inside(a, b); const over = (t: number) => ({ x: ROPE.x0 + (ROPE.x1 - ROPE.x0) * t, z: ROPE.z0 + (ROPE.z1 - ROPE.z0) * t }), deck = [0.02, 0.35, 0.65, 0.98].map(over), on = (p: P2) => ropeAt(p.x, p.z) !== null;
  if (B && (onFirst(a) || on(a))) { if (on(a)) return [...deck.filter((p) => p.x > a.x + 2), FEET[1], ...inside(FEET[1], b)]; return [...(first(a, FEET[0]) ?? [FEET[0]]), ...deck, FEET[1], ...inside(FEET[1], b)]; }
  if (A && onFirst(b)) return [...inside(a, FEET[1]), ...deck.reverse(), FEET[0], ...(first(FEET[0], b) ?? [{ x: b.x, z: b.z }])]; return null;
}
