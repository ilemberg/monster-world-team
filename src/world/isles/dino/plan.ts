// Dinosaur Island seen from above is one giant dinosaur footprint: a round heel in the south where the
// pier is, three toes to the north, and a smoking volcano in the middle. Only the ground's plan is
// here; it needs no other module, so the sea floor and "how high is the ground?" can both use it.
const SEA_Y = -1.25;
const cl = (v: number) => Math.max(0, Math.min(1, v)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** the middle of the island and how high it lies */
export const DINO = { x: 1385, z: 566, top: 3.2, reach: 166 };
/** everything below counts from the middle of the island: x to the east, z to the south */
export const VOLC = { x: 0, z: 6, r: 31, h: 33, rim: 8.6, lava: 27.4 };
export const LAGOON = { x: -66, z: -44, r: 17.5 };
export const DPIER = { x: 0, z0: 112, z1: 146, y: 0.95 };
/** the ring path round the volcano */
export const RING = 44;
export const KING = { x: 3, z: -92, /** where his land starts */ z0: -42 };
export const NEST = { x: -30, z: 76 }, MEADOW = { x: -50, z: 30, r: 15 }, SCHOOL = { x: 48, z: 26 }, SLING = { x: 40, z: 62 }, CLIFF = { x: 88, z: -63 }, PERCH = { x: 61, z: -36 }, GEYSERS: [number, number][] = [[38, -26], [50, -19], [74, -50]];
/** the lava runs from the volcano down to the sea between two toes */
export const RIVER: [number, number][] = [[-16, -12], [-23, -24], [-28, -37], [-34, -50], [-37, -66], [-39, -84]];
const TOES: [number, number, number, number, number, number][] = [[-26, -8, -93, -69, 40, 23], [0, -20, 3, -96, 36, 23], [26, -8, 93, -69, 38, 23]];
const seg = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const dx = bx - ax, dz = bz - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - ax - dx * t, z - az - dz * t), t]; };
const join = (a: number, b: number, k: number) => { const h = cl(0.5 + (b - a) / (2 * k)); return b + (a - b) * h - k * h * (1 - h); };
/** how far from the coast: under 0 is on the island */
export function coast(x: number, z: number) {
  let d = Math.hypot(x, z - 20) - 62; const hx = x / 52, hz = (z - 70) / 46, l = Math.hypot(hx, hz); d = join(d, l < 0.01 ? -46 : (l - 1) * 48, 14);
  for (const [ax, az, bx, bz, r0, r1] of TOES) { const [q, t] = seg(x, z, ax, az, bx, bz); d = join(d, q - (r0 + (r1 - r0) * t), 10); }
  return d + Math.sin(x * 0.21) * Math.cos(z * 0.17) * 1.3;
}
/** distance to the lava, and how far down the river (0..1) */
export function river(x: number, z: number): [number, number] { let b: [number, number] = [1e9, 0]; for (let i = 0; i < RIVER.length - 1; i++) { const [d, t] = seg(x, z, ...RIVER[i], ...RIVER[i + 1]); if (d < b[0]) b = [d, (i + t) / (RIVER.length - 1)]; } return b; }
/** the way from a to b on the island (world places): round the volcano, never through it or over the lava; null = just go straight */
export function dinoWay(a: { x: number; z: number }, b: { x: number; z: number }): { x: number; z: number }[] | null {
  const ax = a.x - DINO.x, az = a.z - DINO.z, bx = b.x - DINO.x, bz = b.z - DINO.z; if (Math.hypot(ax, az) > DINO.reach || Math.hypot(bx, bz) > DINO.reach) return null;
  if (seg(VOLC.x, VOLC.z, ax, az, bx, bz)[0] > VOLC.r + 5) return null;
  const turn = (q: number) => Math.atan2(Math.sin(q), Math.cos(q)), A = Math.atan2(ax - VOLC.x, az - VOLC.z), B = Math.atan2(bx - VOLC.x, bz - VOLC.z), ring = (q: number) => ({ x: VOLC.x + Math.sin(q) * RING, z: VOLC.z + Math.cos(q) * RING });
  const go = (d: number) => { const n = Math.max(1, Math.ceil(Math.abs(d) / 0.4)), l: { x: number; z: number }[] = []; for (let i = 0; i <= n; i++) l.push(ring(A + (d * i) / n)); return l; }, d = turn(B - A);
  let l = go(d); if (l.some((p) => river(p.x, p.z)[0] < 5)) l = go(d - Math.sign(d || 1) * TAU2);
  // corners already behind the child, or not needed, are left out
  while (l.length > 1 && seg(VOLC.x, VOLC.z, ax, az, l[1].x, l[1].z)[0] > VOLC.r + 3) l.shift(); while (l.length > 1 && seg(VOLC.x, VOLC.z, l[l.length - 2].x, l[l.length - 2].z, bx, bz)[0] > VOLC.r + 3) l.pop(); if (Math.hypot(l[0].x - ax, l[0].z - az) < 6) l.shift();
  return [...l.map((p) => ({ x: p.x + DINO.x, z: p.z + DINO.z })), { x: b.x, z: b.z }];
}
const TAU2 = Math.PI * 2;
const volcano = (r: number) => (r > VOLC.r ? 0 : r > VOLC.rim ? VOLC.h * Math.pow((VOLC.r - r) / (VOLC.r - VOLC.rim), 1.45) : VOLC.h - 12 * ss(VOLC.rim, 2.4, r));
export function dinoGround(wx: number, wz: number) {
  const x = wx - DINO.x, z = wz - DINO.z, d = coast(x, z); if (d > 0) return SEA_Y - 20 * ss(0, 60, d) - d * 0.02;
  let y = SEA_Y + (DINO.top - SEA_Y) * ss(0, 15, -d); const inner = ss(12, 26, -d); y += inner * (Math.sin(x * 0.09 + 1) * Math.cos(z * 0.11) * 0.5);
  // the three claws are rocks that stick up at the end of the toes
  const r = Math.hypot(x - VOLC.x, z - VOLC.z); y += volcano(r) * (1 + (r > 9 && r < 30 ? Math.sin(Math.atan2(z - VOLC.z, x) * 9 + Math.sin(r * 0.4)) * 0.05 : 0));
  const l = Math.hypot(x - LAGOON.x, z - LAGOON.z); y += (0.5 - y) * ss(33, LAGOON.r + 1, l) * (y > 0.5 ? 1 : 0); y += (-6.2 - y) * ss(LAGOON.r + 1.5, LAGOON.r - 9, l);
  const [q, t] = river(x, z); if (r > 12) y -= 1.15 * ss(4.4, 1.6, q) * ss(0, 0.12, t) * ss(0.6, 3, y);
  const k = Math.hypot(x - KING.x, z - KING.z); y += 1.5 * ss(10.5, 8, k);
  const c = Math.hypot(x - CLIFF.x, z - CLIFF.z); y += 17 * ss(9.6, 6, c);
  return y;
}
