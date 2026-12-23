// Giants' Island seen from above is a giant's open hand that lies in the sea: the pier is on the tip of
// the middle finger, every finger has something else on it, and the giants live in the palm. Only the
// ground's plan is here; it needs no other module, so the sea floor and "how high is the ground?" can
// both use it.
const SEA_Y = -1.25;
const cl = (v: number) => Math.max(0, Math.min(1, v)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** the middle of the island and how high it lies */
export const GIANT = { x: 560, z: 1420, top: 3.4, reach: 168 };
/** how big the child gets */
export const BIG = 6;
/** everything below counts from the middle of the island: x to the east, z to the south */
export const GPIER = { x: 4, z0: -150, z1: -114, y: 0.95 };
/** Gramma's kitchen under the open sky, her house behind it */
export const KITCHEN = { x: 0, z: 12, r: 17 }, HOUSE = { x: 0, z: 47, w: 30, d: 17 };
/** flat and free: for games with a lot of room and for the missions */
export const FAIR = { x: -40, z: 14, r: 15 };
export const LANE = { x0: 34, z0: -16, x1: 50.5, z1: -86, half: 4.6 };
/** where his feet are; he lies on his back, his head points to the tip of the finger */
export const MOE = { x: -36.6, z: -40, yaw: 0.216 };
export const SWING = { x: -89, z: -41, yaw: Math.atan2(50, 56) };
export const GARDEN = { x: -46, z: 62 }, BEDS: [number, number][] = [[-62, 50], [-50, 74], [-29, 63]];
export const POND = { x: 0, z: 108, r: 17 };
export const TOWN = { x: 101, z: 13, r: 21 }, HARBOUR = { x: 129, z: -30 }, WRECK = { x: 90, z: -21 }, PEN = { x: 84, z: 34 }, TOWER = { x: 98.5, z: 1 }, STATUE = { x: 96, z: 20 };
/** hills to hide behind: x, z, how wide, how high */
export const HILLS: [number, number, number, number][] = [[43, 72, 15, 12], [66, 58, 11, 7.5], [28, 88, 11, 8.5], [-72, 34, 10, 6]];
/** fingers and thumb: from, to, how thick at both ends */
const FINGERS: [number, number, number, number, number, number][] = [[0, -10, 4, -104, 20, 15.5], [32, -4, 52, -90, 19, 14.5], [-32, -4, -46, -92, 19, 15], [-60, 12, -96, -52, 17, 13.5], [58, 48, 122, -4, 24, 18.5], [0, 70, 0, 100, 46, 40]];
export const seg = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const dx = bx - ax, dz = bz - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - ax - dx * t, z - az - dz * t), t]; };
const join = (a: number, b: number, k: number) => { const h = cl(0.5 + (b - a) / (2 * k)); return b + (a - b) * h - k * h * (1 - h); };
/** how far from the coast: under 0 is on the island */
export function coast(x: number, z: number) {
  const hx = x / 76, hz = (z - 40) / 62, l = Math.hypot(hx, hz); let d = l < 0.01 ? -62 : (l - 1) * 66;
  for (const [ax, az, bx, bz, r0, r1] of FINGERS) { const [q, t] = seg(x, z, ax, az, bx, bz); d = join(d, q - (r0 + (r1 - r0) * t), 8); }
  return d + Math.sin(x * 0.19 + 1) * Math.cos(z * 0.16) * 1.1;
}
/** the paths, beaten flat by giant feet */
export const TRAILS: [number, number][][] = [
  [[4, -116], [3, -84], [-3, -56], [1, -30], [0, -8], [0, 4]], [[1, -26], [18, -16], [34, -14]], [[0, -22], [-20, -20], [-34, -22], [-37, -38]], [[-20, -20], [-40, 0], [-62, -2], [-78, -26], [-86, -36]],
  [[-14, 14], [-26, 30], [-40, 44], [-46, 58]], [[15, 14], [34, 22], [52, 30], [72, 28], [88, 20], [100, 12]], [[24, 18], [27, 40], [22, 62], [8, 82], [2, 88]], [[-40, 44], [-26, 62], [-12, 82], [2, 88]], [[100, 12], [116, 0], [124, -12]],
];
export function trail(x: number, z: number) { let d = 1e9; for (const t of TRAILS) for (let i = 0; i < t.length - 1; i++) { const q = seg(x, z, t[i][0], t[i][1], t[i + 1][0], t[i + 1][1])[0]; if (q < d) d = q; } return d; }
/** how far from the middle of the bowling lane, and how far along (0..1) */
export const lane = (x: number, z: number) => seg(x, z, LANE.x0, LANE.z0, LANE.x1, LANE.z1);
export function giantGround(wx: number, wz: number) {
  const x = wx - GIANT.x, z = wz - GIANT.z, d = coast(x, z); if (d > 0) return SEA_Y - 20 * ss(0, 62, d) - d * 0.02;
  const H = Math.hypot; let y = SEA_Y + (GIANT.top - SEA_Y) * ss(0, 10, -d);
  // soft bumps, but flat where somebody lives or plays
  let calm = ss(13, 22, -d); for (const [px, pz, r] of [[KITCHEN.x, KITCHEN.z, 18], [HOUSE.x, HOUSE.z, 18], [FAIR.x, FAIR.z, 15], [TOWN.x, TOWN.z, 22], [GARDEN.x, GARDEN.z, 20], [-40, -58, 16]]) calm *= ss(r, r + 9, H(x - px, z - pz)); calm *= ss(6, 12, lane(x, z)[0]); y += calm * (Math.sin(x * 0.11 + 2) * Math.cos(z * 0.13) * 0.55 + 0.15);
  for (const [hx, hz, r, h] of HILLS) { const q = H(x - hx, z - hz) / r; if (q < 1.25) y += h * Math.pow(ss(1.25, 0, q), 1.25); }
  const p = H(x - POND.x, z - POND.z); y += (0.3 - y) * ss(POND.r + 13, POND.r + 1, p) * (y > 0.3 ? 1 : 0); y += (-6.4 - y) * ss(POND.r + 1.5, POND.r - 9, p);
  // Moe has slept here for so long that the ground has got a dent
  y -= 0.5 * ss(9, 4, seg(x, z, -37, -34, -46, -82)[0]);
  return y;
}
