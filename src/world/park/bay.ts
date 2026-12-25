// Scream Bay, the sea behind the Fun Park where the three wild coasters go: only the shape of it,
// so that the land, the swimming and the map can all ask how deep it is. No other module is needed.
export const BAY = { x0: -2092, x1: -1432, z0: -16, z1: 590 };
/** the hollow volcano: its middle, how far its foot reaches; the shaft in the middle goes right through the top */
export const BOOM = { x: -1840, z: 250, r: 100, top: 93 };
/** the island behind it, with the giant skull */
export const SKULL = { x: -1712, z: 474, r: 50 };
/** the train shoots into the volcano along this line (x) */ export const CANAL = -1868;
/** how high the water stands */
export const BAY_Y = -1.25;
const LAND = -0.27, CELL = 6, NX = Math.round((BAY.x1 - BAY.x0) / CELL), NZ = Math.round((BAY.z1 - BAY.z0) / CELL);
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function shape(x: number, z: number) {
  const edge = Math.min(x - BAY.x0, BAY.x1 - x, z - BAY.z0, BAY.z1 - z), wave = 5 * Math.sin(x * 0.045 + 1) + 5 * Math.sin(z * 0.05 + x * 0.013), d = Math.max(0, edge + Math.min(1, edge / 14) * wave);
  let y = LAND - 1.5 * ss(3, 18, d) - 22 * ss(14, 74, d) + (Math.sin(x * 0.07 + Math.sin(z * 0.05) * 2) * Math.cos(z * 0.06) * 1.2 + Math.sin(x * 0.16 + z * 0.12) * 0.4) * ss(30, 80, d);
  const v = Math.hypot(x - BOOM.x, z - BOOM.z); if (v < 150) y = Math.max(y, y + (1.4 - y) * (1 - ss(BOOM.r + 2, 148, v)));
  const s = Math.hypot(x - SKULL.x, z - SKULL.z) + 4 * Math.sin(Math.atan2(z - SKULL.z, x - SKULL.x) * 3 + 1); if (s < 104) y = Math.max(y, y + (1.7 + Math.sin(x * 0.2) * Math.cos(z * 0.17) * 0.3 - y) * (1 - ss(SKULL.r - 4, 104, s)));
  if (z > 60 && z < 216) y = Math.min(y, y + (-4 - y) * (1 - ss(7, 15, Math.abs(x - CANAL))) * ss(60, 90, z) * (1 - ss(204, 215, z))); // the water runs into the volcano, and the train over it
  return y;
}
let grid: Float32Array | null = null;
const ensure = () => { if (!grid) { grid = new Float32Array((NX + 1) * (NZ + 1)); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) grid[j * (NX + 1) + i] = shape(BAY.x0 + i * CELL, BAY.z0 + j * CELL); } return grid; };
export const inBay = (x: number, z: number, more = 0) => x > BAY.x0 - more && x < BAY.x1 + more && z > BAY.z0 - more && z < BAY.z1 + more;
/** The floor of the bay (or the ground of its islands) at (x, z), null outside it. Matches the mesh exactly. */
export function bayAt(x: number, z: number): number | null {
  if (!inBay(x, z)) return null; const g = ensure(), fx = (x - BAY.x0) / CELL, fz = (z - BAY.z0) / CELL, i = Math.min(NX - 1, Math.floor(fx)), j = Math.min(NZ - 1, Math.floor(fz)), u = fx - i, v = fz - j, w = NX + 1;
  const a = g[j * w + i], b = g[j * w + i + 1], c = g[(j + 1) * w + i], d = g[(j + 1) * w + i + 1]; return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** The mesh's points and triangles, for drawing and for the collider. */
export function bayMesh() {
  const g = ensure(), w = NX + 1, pos = new Float32Array(w * (NZ + 1) * 3), idx = new Uint32Array(NX * NZ * 6); let q = 0;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) pos.set([BAY.x0 + i * CELL, g[j * w + i], BAY.z0 + j * CELL], (j * w + i) * 3);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; idx.set([a, c, b, b, c, d], q); q += 6; }
  return { pos, idx };
}
/** The volcano's walls as [how far from the middle, how high], from the foot over the rim; and the hall inside, from the rim down. */
export const BOOM_OUT: [number, number][] = [[102, -1], [96, 3], [84, 13], [66, 31], [48, 52], [33, 71], [22, 86], [17, 93]];
export const BOOM_IN: [number, number][] = [[17, 93], [13.5, 89], [12.6, 76], [13.5, 64], [18, 50], [30, 35], [41, 20], [46, 9], [47, 1]];
/** inside the hollow volcano: no weather in there */
export const inVolcano = (p: { x: number; y: number; z: number }) => p.y < BOOM.top && Math.hypot(p.x - BOOM.x, p.z - BOOM.z) < 48;
