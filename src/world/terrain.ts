// The wild lands west of the city: rolling jungle hills to the south-west and big
// snowy mountains to the north-west, with a valley the sky train runs along.
// One height grid drives the ground mesh, its collider and every "how high is the
// ground here?" question (animals, plants, the train's pillars).
import * as THREE from 'three';
import { groundTint } from './grass';
import { islandAt } from './islandShape';
import { isleAt } from './isles/shape';
import { inDrake, drakeAt } from './drake/shape';
import { RUN_TOP, carveRun, inRunBox, runHeight, runNear } from './pisteLine';
import { bayAt } from './park/bay';

/** The wild area (x0..x1, z0..z1; the sizes must divide by CELL, or the ground stops short of the city and leaves a hole). Outside it the flat land of the city carries on. */
export const WILD = { x0: -1398, x1: -228, z0: -1000, z1: 900 };
const CELL = 5;
const NX = Math.round((WILD.x1 - WILD.x0) / CELL), NZ = Math.round((WILD.z1 - WILD.z0) / CELL);
export const LAND_Y = -0.27;

/** Where the sky train goes once it leaves the city (in travel order), and its two wild stations. */
export const WILD_OUT: [number, number][] = [[-290, 129.6], [-330, 100], [-348, 20], [-342, -90], [-306, -210], [-244, -330], [-176, -420], [-134, -480], [-122, -530], [-136, -590], [-190, -628], [-270, -612], [-350, -540], [-410, -455], [-458, -375], [-486, -300], [-520, -258], [-572, -250], [-630, -254], [-720, -268], [-860, -292], [-1000, -318], [-1150, -330], [-1300, -334], [-1400, -336], [-1470, -336], [-1520, -326], [-1550, -298], [-1540, -262], [-1500, -244], [-1440, -248], [-1370, -282], [-1300, -304], [-1150, -312], [-1000, -300], [-880, -276], [-800, -244], [-766, -180], [-762, -40], [-742, 100], [-682, 222], [-560, 300], [-440, 292], [-362, 222], [-312, 162], [-290, 134.4]];
export const MOUNTAIN_STATION = new THREE.Vector3(-560, 0, -252);
export const JUNGLE_STATION = new THREE.Vector3(-610, 0, 276);
/** The theme park on the flat land past the mountains (world/park): its middle, how far it reaches, its gate, and its train stop. */
export const FUN = { x0: -2060, x1: -1600, z0: -590, z1: -30, x: -1760, z: -290 };
export const FUN_GATE = new THREE.Vector3(-1600, LAND_Y, -290), FUN_STATION = new THREE.Vector3(-1470, 0, -336), FUN_SIDE = new THREE.Vector3(-1470, 0, -290);
export const inFun = (x: number, z: number) => x > FUN.x0 && x < -1410 && z > FUN.z0 && z < FUN.z1;
/** The party desert north of the city, the middle of the party, and its train stop. */
export const DESERT = { x0: -225, x1: 225, z0: -1000, z1: -340 };
export const PARTY = new THREE.Vector3(-44, 0, -530);
export const DESERT_STATION = new THREE.Vector3(-122, 0, -530);
export const DESERT_SIDE = new THREE.Vector3(-60, 0, -530);
export const inDesert = (x: number, z: number) => x > DESERT.x0 && x < DESERT.x1 && z > DESERT.z0 && z < DESERT.z1;
/** the straight road from the city's north edge to the party gate */
export const PARTY_ROAD = { x: -44, z0: -224, z1: -482 };
/** Which side of the track each wild station's platform sits on (a point off to that side). */
export const MOUNTAIN_SIDE = new THREE.Vector3(-560, 0, -300);
export const JUNGLE_SIDE = new THREE.Vector3(-610, 0, 330);

export const inWild = (x: number, z: number) => x > WILD.x0 && x < WILD.x1 && z > WILD.z0 && z < WILD.z1;

// ---------- noise ----------
function hash(i: number, j: number) {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x: number, z: number) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, z: number, oct = 4) {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let o = 0; o < oct; o++) { s += vnoise(x * f + o * 17.3, z * f - o * 9.1) * a; n += a; a *= 0.5; f *= 2.03; }
  return s / n;
}
function ridged(x: number, z: number, oct = 5) {
  let s = 0, a = 0.5, f = 1, n = 0, w = 1;
  for (let o = 0; o < oct; o++) {
    let r = 1 - Math.abs(vnoise(x * f + o * 31.7, z * f + o * 11.9) * 2 - 1); r *= r; r *= w; w = Math.min(1, r * 1.6);
    s += r * a; n += a; a *= 0.5; f *= 2.1;
  }
  return s / n;
}
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- distance to the train's valley, on a coarse grid ----------
const DCELL = 10, DNX = Math.ceil((WILD.x1 - WILD.x0) / DCELL) + 1, DNZ = Math.ceil((WILD.z1 - WILD.z0) / DCELL) + 1;
let distGrid: Float32Array | null = null;
function routePoints() {
  const pts = [[-228, 129.6] as [number, number], ...WILD_OUT, [-228, 134.4] as [number, number]];
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  return curve.getSpacedPoints(Math.ceil(curve.getLength() / 6)).map((v) => [v.x, v.z]);
}
function buildDist() {
  const rp = routePoints();
  distGrid = new Float32Array(DNX * DNZ);
  for (let j = 0; j < DNZ; j++) for (let i = 0; i < DNX; i++) {
    const x = WILD.x0 + i * DCELL, z = WILD.z0 + j * DCELL;
    let d = 1e12; for (const p of rp) { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < d) d = q; }
    distGrid[j * DNX + i] = Math.sqrt(d);
  }
}
/** Distance (metres) to the train's line through the wild. */
export function routeDist(x: number, z: number) {
  if (!distGrid) buildDist();
  const fx = Math.max(0, Math.min(DNX - 1.001, (x - WILD.x0) / DCELL)), fz = Math.max(0, Math.min(DNZ - 1.001, (z - WILD.z0) / DCELL));
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = distGrid!;
  const a = g[j * DNX + i], b = g[j * DNX + i + 1], c = g[(j + 1) * DNX + i], d = g[(j + 1) * DNX + i + 1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** How wild the place is: 0 = jungle, 1 = mountains (in between, meadows). */
export function mountainness(x: number, z: number) { return ss(80, -200, z) * ss(80, 320, -228 - x); }

// ---------- the rescue mission's mountain trail ----------
/** The trail from the Mountains station up to the villain's den (in walking order). */
export const TRAIL: [number, number][] = [[-560, -296], [-568, -322], [-588, -340], [-602, -366], [-611, -405], [-619, -444], [-626, -472], [-634, -503], [-638, -524], [-648, -550], [-655, -580], [-660, -618], [-662, -640]];
const TRAIL_LEN: number[] = [0];
for (let i = 1; i < TRAIL.length; i++) TRAIL_LEN.push(TRAIL_LEN[i - 1] + Math.hypot(TRAIL[i][0] - TRAIL[i - 1][0], TRAIL[i][1] - TRAIL[i - 1][1]));
/** Distance from the trail, and how far along it (metres) the nearest point is. */
export function trailNear(x: number, z: number) {
  let d = 1e9, s = 0;
  for (let i = 1; i < TRAIL.length; i++) {
    const [ax, az] = TRAIL[i - 1], [bx, bz] = TRAIL[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    const q = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (q < d) { d = q; s = TRAIL_LEN[i - 1] + u * Math.sqrt(L2); }
  }
  return { d, s };
}
/** A point on the trail, s metres along. */
export function trailAt(s: number) {
  s = Math.max(0, Math.min(TRAIL_LEN[TRAIL_LEN.length - 1], s));
  let i = 1; while (i < TRAIL.length - 1 && TRAIL_LEN[i] < s) i++;
  const u = (s - TRAIL_LEN[i - 1]) / (TRAIL_LEN[i] - TRAIL_LEN[i - 1]);
  const x = TRAIL[i - 1][0] + (TRAIL[i][0] - TRAIL[i - 1][0]) * u, z = TRAIL[i - 1][1] + (TRAIL[i][1] - TRAIL[i - 1][1]) * u;
  return { x, z, dir: Math.atan2(TRAIL[i][0] - TRAIL[i - 1][0], TRAIL[i][1] - TRAIL[i - 1][1]) };
}
export const TRAIL_END = TRAIL_LEN[TRAIL_LEN.length - 1];
// ---------- the ski hill ----------
/** The ski run beside the mission trail: a winding groomed slope, from the top hut down to the ski hut: [x, z, height]. */
export const SKI: [number, number, number][] = [[-552, -534, 112], [-545, -518, 109], [-528, -492, 97], [-526, -470, 85], [-544, -448, 73], [-549, -428, 63], [-534, -404, 51], [-526, -386, 42], [-541, -362, 31], [-543, -346, 24], [-530, -326, 15], [-524, -310, 11]];
export const SKI_BASE = new THREE.Vector3(-524, 11 + LAND_Y, -304), SKI_TOP = new THREE.Vector3(-552, 112 + LAND_Y, -534);
/** The chair lift's two ends. */
export const LIFT_A = new THREE.Vector3(-508, 11 + LAND_Y, -306), LIFT_B = new THREE.Vector3(-536, 112 + LAND_Y, -536);
const smoothSki = new THREE.CatmullRomCurve3(SKI.map(([x, z, h]) => new THREE.Vector3(x, h, z)), false, 'centripetal').getSpacedPoints(70);
/** Is this the ski hill's part of the world: the old slope, the lift, the long run? */
export const inSki = (x: number, z: number) => x > -640 && x < -440 && z > -580 && z < -270 || onRun(x, z, 30);
/** The run's points in order, 0 (top) to 1 (bottom). */
export function skiAt(u: number, out = new THREE.Vector3()) { const f = Math.max(0, Math.min(69.999, u * 70)), i = Math.floor(f); return out.copy(smoothSki[i]).lerp(smoothSki[i + 1], f - i); }
/** How far from the middle of the run, its height there, and how far down it (0..1); null when nowhere near. */
export function skiNear(x: number, z: number) {
  if (x < -600 || x > -470 || z < -590 || z > -262) return null;
  let d = 1e9, h = 0, u = 0;
  for (let i = 0; i < 70; i++) {
    const a = smoothSki[i], b = smoothSki[i + 1], dx = b.x - a.x, dz = b.z - a.z, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))), q = Math.hypot(x - a.x - dx * k, z - a.z - dz * k);
    if (q < d) { d = q; h = a.y + (b.y - a.y) * k; u = (i + k) / 70; }
  }
  // round, flat places at both ends for the hut and the lift
  for (const [p, hh, uu] of [[SKI_BASE, 11, 1], [LIFT_A, 11, 1], [SKI_TOP, 112, 0], [LIFT_B, 112, 0]] as const) { const q = Math.max(0, Math.hypot(x - p.x, z - p.z) - 6); if (q < d) { d = q; h = hh; u = uu; } }
  return { d, h, u };
}
/** where the lift goes on to: the top of the long run (pisteLine.ts) */
export const LIFT_C = new THREE.Vector3(RUN_TOP.x, RUN_TOP.y, RUN_TOP.z);
/** Under the lift's cable (no trees there). */
const under = (A: THREE.Vector3, B: THREE.Vector3, x: number, z: number) => { const dx = B.x - A.x, dz = B.z - A.z, k = ((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz); return k > -0.05 && k < 1.05 && Math.hypot(x - A.x - dx * k, z - A.z - dz * k) < 6; };
const underLift = (x: number, z: number) => under(LIFT_A, LIFT_B, x, z);
/** On the long run, close beside it, on its top or under the upper lift. */
export const onRun = (x: number, z: number, more = 18) => { if (!inRunBox(x, z)) return false; const r = runNear(x, z); return !!r && r.d < more || Math.hypot(x - RUN_TOP.x, z - RUN_TOP.z) < more + 3 || under(LIFT_B, LIFT_C, x, z); };
// ---------- the horse ranch and its forest trail (world/horses) ----------
/** The ranch: a flat yard at the edge of the forest, right beside the city. */
export const RANCH = { x: -279, z: 214, hx: 31, hz: 27, y: 3 + LAND_Y };
/** how far outside the ranch's yard (0 inside) */
const ranchOut = (x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x - RANCH.x) - RANCH.hx), Math.max(0, Math.abs(z - RANCH.z) - RANCH.hz));
/** The horse trail: a loop from the ranch through the jungle, over the river, round behind the frogs' lake, back over the river and home over the hill. */
const HORSE_PTS: [number, number][] = [[-304, 250], [-322, 256], [-342, 270], [-364, 290], [-396, 308], [-430, 314], [-468, 320], [-508, 332], [-546, 360], [-568, 400], [-568, 442], [-556, 480], [-532, 512], [-494, 530], [-450, 534], [-418, 525], [-376, 504], [-350, 482], [-340, 450], [-352, 416], [-340, 382], [-314, 356], [-298, 320], [-292, 286], [-284, 262], [-292, 251]];
export const HORSE_TRAIL: { x: number; z: number }[] = (() => { const c = new THREE.CatmullRomCurve3(HORSE_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); c.arcLengthDivisions = 1200; const n = Math.round(c.getLength()); return c.getSpacedPoints(n).slice(0, n).map((p) => ({ x: p.x, z: p.z })); })();
/** Distance from the middle of the horse trail, and how far along it (metres; one point a metre). */
export function horseNear(x: number, z: number, reach = 30) {
  if (x < -572 - reach || x > -282 + reach || z < 248 - reach || z > 538 + reach) return null;
  let d = reach * reach, s = -1; const L = HORSE_TRAIL, n = L.length;
  for (let i = 0; i < n; i += 4) { const q = (L[i].x - x) ** 2 + (L[i].z - z) ** 2; if (q < d + 60) for (let k = i - 2; k <= i + 2; k++) { const j = (k + n) % n, e = (L[j].x - x) ** 2 + (L[j].z - z) ** 2; if (e < d) { d = e; s = j; } } }
  return s < 0 ? null : { d: Math.sqrt(d), s };
}
/** bare dirt or a floor on the ranch (ellipses u, v, a, b from its middle, then the two ways) and on the trail: nothing grows there */
const BARE = [[1, -5.5, 17.2, 7.4], [-19, -8, 9.2, 3.6], [3.5, -14, 5.6, 4.4], [19.5, -14.2, 6.4, 4], [15.5, 14.8, 8.7, 8.2], [-6, 15, 5.8, 5.8], [-19, -15, 9.5, 7], [19.5, -20, 6.5, 4.5], [3.5, -18.5, 5.4, 5.6]], WAYS = [[10, -4, 54, -3], [-10, -5, -17, 0], [-17, 0, -19, 10], [-19, 10, -19, 30], [-19, 30, -21, 40]];
export const onRanch = (x: number, z: number) => ranchOut(x, z) < 1.5 || !!horseNear(x, z, 5.5);
export function bare(x: number, z: number) { const u = x - RANCH.x, v = z - RANCH.z; if (horseNear(x, z, 3.7)) return true; if (Math.abs(u) > 56 || Math.abs(v) > 42) return false; return BARE.some(([a, b, p, q]) => ((u - a) / p) ** 2 + ((v - b) / q) ** 2 < 1) || WAYS.some(([a, b, c, d]) => { const t = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(u - a - t * (c - a), v - b - t * (d - b)) < 3; }); }
let horseH: Float32Array | null = null;
/** the trail's own height: the land's, with the bumps taken out */
function horseHeights() {
  const n = HORSE_TRAIL.length, raw = new Float32Array(n), out = new Float32Array(n), W = 26; horseH = null; for (let i = 0; i < n; i++) raw[i] = shape(HORSE_TRAIL[i].x, HORSE_TRAIL[i].z) - LAND_Y;
  for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let k = -W; k <= W; k++) { const w = 1 - Math.abs(k) / (W + 1); a += raw[(i + k + n) % n] * w; b += w; } out[i] = a / b; } return (horseH = out);
}
// ---------- flat clearings ----------
/** The child's cabin in the mountain woods, and the crop circle where the spaceship is parked. */
export const CABIN = new THREE.Vector3(-450, 18.2 + LAND_Y, -280);
export const UFO_SPOT = new THREE.Vector3(-1100, 13 + LAND_Y, 84);
/** Old Mossbeard lives here, all alone in the forest (mission2.ts). */
export const HERMIT = new THREE.Vector3(-760, 10, 340);
const PADS = [{ p: HERMIT, r: 13, out: 34 }, { p: CABIN, r: 11, out: 32 }, { p: UFO_SPOT, r: 19, out: 46 }];
/** Is this inside a clearing (no trees or animals)? */
/** the stone monster whose mouth is the way into the mountain caves (world/caves/mouth.ts) */
export const CAVE = { x: -748, z: -292.5, y: 6.1 };
export const atCave = (x: number, z: number, more = 0) => Math.abs(x - CAVE.x) < 6.4 + more && z > CAVE.z - 14 && z < CAVE.z + 9 + more;
export const inClearing = (x: number, z: number) => clearing(x, z) || onRun(x, z);
const clearing = (x: number, z: number) => ranchOut(x, z) < 5 || !!horseNear(x, z, 7.5) || byWater(x, z) || atCave(x, z, 4) || (skiNear(x, z)?.d ?? 99) < 13 || underLift(x, z) || PADS.some(({ p, r }) => Math.hypot(x - p.x, z - p.z) < r + 3);

// ---------- lakes, ponds and rivers ----------
/** Villages sit round these: water height `y`, water radius `r`, and `pad` metres of flat ground round it. */
export const LAKES: { id: string; x: number; z: number; r: number; y: number; deep: number; pad: number; out?: number }[] = [
  { id: 'frog', x: -470, z: 440, r: 26, y: 8, deep: 2.8, pad: 24 },
  { id: 'splash', x: -738, z: 562, r: 11, y: 11, deep: 2.0, pad: 6, out: 34 },
  { id: 'spring', x: -770, z: 585, r: 9, y: 22, deep: 1.0, pad: 3, out: 13 },
  { id: 'jungleEnd', x: -300, z: 640, r: 20, y: 6, deep: 2.6, pad: 8 },
  { id: 'meadow', x: -510, z: 110, r: 21, y: 12, deep: 2.4, pad: 22 },
  { id: 'hot', x: -880, z: -90, r: 8.5, y: 27, deep: 0.85, pad: 25 },
  { id: 'oasis', x: 110, z: -820, r: 18, y: 3, deep: 2.2, pad: 22 },
];
export const lake = (id: string) => LAKES.find((l) => l.id === id)!;
/** The jungle river: out of the spring, over the waterfall, past the frog village and on to the last lake. [x, z, water height] */
const RIVER_PTS: [number, number, number][] = [[-770, 585, 22], [-759, 577, 22], [-748, 569, 11], [-738, 562, 11], [-690, 536, 10.6], [-640, 492, 10], [-585, 500, 9.3], [-535, 458, 8.4], [-496, 448, 8], [-470, 440, 8], [-444, 452, 8], [-410, 490, 7.6], [-386, 540, 7.1], [-345, 580, 6.5], [-316, 622, 6], [-300, 640, 6]];
export const RIVER_HALF = 4.6;
/** the river as a string of points about 3 m apart */
export const RIVER_LINE: { x: number; z: number; y: number }[] = (() => {
  const c = new THREE.CatmullRomCurve3(RIVER_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), out: { x: number; z: number; y: number }[] = [], n = RIVER_PTS.length - 1;
  for (let i = 0; i < n; i++) { const a = RIVER_PTS[i], b = RIVER_PTS[i + 1], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let k = 0; k < m; k++) { const p = c.getPoint((i + k / m) / n); out.push({ x: p.x, z: p.z, y: a[2] + (b[2] - a[2]) * (k / m) }); } }
  out.push({ x: RIVER_PTS[n][0], z: RIVER_PTS[n][1], y: RIVER_PTS[n][2] }); return out;
})();
/** Distance to the middle of the jungle river, and its water height there. */
function riverNear(x: number, z: number) {
  if (x < -810 || x > -260 || z < 390 || z > 690) return null;
  let d = 1e9, y = 0; for (const p of RIVER_LINE) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; y = p.y; } }
  return { d: Math.sqrt(d), y };
}
/** Water height of the lake, pond or river at (x, z) out in nature, or null on dry land. */
export function wildWater(x: number, z: number): number | null {
  for (const l of LAKES) if (Math.abs(x - l.x) < l.r + 1 && Math.hypot(x - l.x, z - l.z) < l.r + 0.5) return l.y;
  const r = riverNear(x, z); return r && r.d < RIVER_HALF + 0.4 ? r.y : null;
}
/** Is this in the water, on its bank or in a village (no trees or animals)? */
export const byWater = (x: number, z: number) => LAKES.some((l) => Math.hypot(x - l.x, z - l.z) < l.r + l.pad) || (riverNear(x, z)?.d ?? 99) < RIVER_HALF + 3.5;
/** Dig the lakes and rivers into the land (heights relative to LAND_Y). */
function dig(x: number, z: number, h: number) {
  for (const l of LAKES) {
    const d = Math.hypot(x - l.x, z - l.z), edge = l.r + l.pad, out = l.out ?? 34; if (d > edge + out) continue;
    const y = l.y - LAND_Y, bank = y + 0.55;
    if (d > edge) h = bank + (h - bank) * ss(edge, edge + out, d);
    else h = d > l.r ? y - 0.1 + 0.65 * ss(l.r, l.r + 4, d) : y - 0.1 - l.deep * (1 - ss(l.r * 0.45, l.r, d));
  }
  const r = riverNear(x, z), wet = LAKES.some((l) => Math.hypot(x - l.x, z - l.z) < l.r + 1);
  if (r && r.d < RIVER_HALF + 26 && !(wet && r.d >= RIVER_HALF)) {
    const y = r.y - LAND_Y, w = RIVER_HALF;
    if (r.d < w) h = Math.min(h, y - 0.1 - 1.15 * (1 - (r.d / w) ** 2)); else { const b = y - 0.1 + 0.6 * ss(w, w + 3, r.d); h = b + (h - b) * ss(w + 1.5, w + 26, r.d); }
  }
  return h;
}

/** The trail's own height: a gentle climb from the station up to the high meadow, then level to the den. */
const trailH = (s: number) => 3 + 54 * ss(10, 130, s) + 4 * ss(200, 280, s);

/** The shape of the land (before it is put on the grid). */
function shape(x: number, z: number) {
  const w = WILD.x1 - x;
  const edge = ss(0, 80, w) * ss(0, 160, x - WILD.x0) * ss(0, 180, z - WILD.z0) * ss(0, 180, WILD.z1 - z);
  const hills = 3 + 13 * fbm(x / 120, z / 120) + 4 * fbm(x / 35, z / 35, 3);
  const m = mountainness(x, z);
  const peaks = m * (230 * Math.pow(ridged(x / 300, z / 300), 1.5) + 40 * fbm(x / 60, z / 60, 3));
  let h = hills + peaks;
  // the valley the train runs along: low and gentle near the line, rising to the peaks
  const low = 2 + 6 * fbm(x / 90, z / 90, 2);
  const k = ss(16, 130, routeDist(x, z));
  if (h > low) h = low + (h - low) * k;
  // flat ground round the stations
  for (const st of [MOUNTAIN_STATION, JUNGLE_STATION]) {
    const d = Math.hypot(x - st.x, z - st.z), f = ss(22, 55, d);
    h = 3 + (h - 3) * f;
  }
  for (const { p, r, out } of PADS) h = (p.y - LAND_Y) + (h - p.y + LAND_Y) * ss(r, out, Math.hypot(x - p.x, z - p.z));
  // the trail is cut into the hillside: flat across, gently sloped along
  const t = trailNear(x, z);
  if (t.d < 26) { const k2 = ss(5, 26, t.d); h = trailH(t.s) + (h - trailH(t.s)) * k2; }
  const sk = skiNear(x, z); if (sk && sk.d < 30) h = sk.h + (h - sk.h) * ss(8, 30, sk.d);
  h *= edge;
  if (horseH) { const q = horseNear(x, z, 27); if (q) { const y = horseH[q.s]; h = y + (h - y) * ss(6.5, 27, q.d); } }
  const ro = ranchOut(x, z); if (ro < 22) h = RANCH.y - LAND_Y + (h - RANCH.y + LAND_Y) * ss(2, 22, ro);
  return LAND_Y + dig(x, z, h);
}

// ---------- the height grid ----------
let grid: Float32Array | null = null;
function ensureGrid() {
  if (grid) return grid;
  grid = new Float32Array((NX + 1) * (NZ + 1)); horseHeights();
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = WILD.x0 + i * CELL, z = WILD.z0 + j * CELL, h = shape(x, z), y = grid[j * (NX + 1) + i] = carveRun(x, z, h); if (y !== h) changed.set(j * (NX + 1) + i, h); }
  return grid;
}
/** what the mountain was like before the long run was laid into it: the trees and animals are still dealt out by that, so that all the others stay where they always were (wild.ts) */
const changed = new Map<number, number>(); let old = false;
export const before = { height: (x: number, z: number) => { if (!inRunBox(x, z)) return heightAt(x, z); old = true; const y = heightAt(x, z); old = false; return y; }, slope: (x: number, z: number) => { if (!inRunBox(x, z)) return slopeAt(x, z); old = true; const y = slopeAt(x, z); old = false; return y; }, clearing };
/** Ground height at (x, z): the terrain in the wild, the flat land elsewhere (0 in the city). Matches the mesh exactly. */
export function heightAt(x: number, z: number) {
  if (inDesert(x, z)) return duneAt(x, z);
  if (inDrake(x, z)) return drakeAt(x, z);
  if (!inWild(x, z)) { const i = islandAt(x, z) ?? isleAt(x, z) ?? bayAt(x, z); if (i != null && i > LAND_Y) return i; }
  if (!inWild(x, z)) return x > -232 && x < 232 && z > -232 && z < 232 ? 0 : LAND_Y;
  const g = ensureGrid();
  const fx = (x - WILD.x0) / CELL, fz = (z - WILD.z0) / CELL;
  const i = Math.min(NX - 1, Math.floor(fx)), j = Math.min(NZ - 1, Math.floor(fz)), u = fx - i, v = fz - j;
  const q = j * (NX + 1) + i; let a = g[q], b = g[q + 1], c = g[q + NX + 1], d = g[q + NX + 2]; if (old) { a = changed.get(q) ?? a; b = changed.get(q + 1) ?? b; c = changed.get(q + NX + 1) ?? c; d = changed.get(q + NX + 2) ?? d; }
  // two triangles per cell, split from b to c (same as the mesh)
  const y = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  if (!old && inRunBox(x, z)) { const r = runHeight(x, z); if (r != null && r > y) return r; } // the ski run lies on top of it (piste.ts)
  return y;
}
// ---------- the desert's dunes, on their own grid ----------
const DNX2 = (DESERT.x1 - DESERT.x0) / CELL, DNZ2 = (DESERT.z1 - DESERT.z0) / CELL;
let dunes: Float32Array | null = null;
/** 0 at the desert's rim, 1 well inside */
const sandy = (x: number, z: number) => ss(0, 45, x - DESERT.x0) * ss(0, 45, DESERT.x1 - x) * ss(0, 60, z - DESERT.z0) * ss(0, 45, DESERT.z1 - z);
function dune(x: number, z: number) {
  const big = Math.pow(ridged((x + z * 0.35) / 150, (z - x * 0.2) / 85, 2), 1.3) * 17, small = fbm(x / 26, z / 26, 2) * 1.6;
  const flat = ss(66, 125, Math.hypot(x - PARTY.x, z - PARTY.z)) * ss(9, 34, z > PARTY_ROAD.z1 ? Math.abs(x - PARTY_ROAD.x) : 99) * ss(10, 40, desertTrain(x, z)) * ss(60, 110, Math.hypot(x - 150, z + 322));
  return LAND_Y + dig(x, z, 0.1 + (big + small) * flat * sandy(x, z));
}
/** distance to the train's line where it crosses the desert */
function desertTrain(x: number, z: number) { let d = 1e9; for (let i = 1; i < WILD_OUT.length; i++) { const [ax, az] = WILD_OUT[i - 1], [bx, bz] = WILD_OUT[i]; if (ax < -300 && bx < -300) continue; const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * u, z - az - dz * u)); } return d; }
function duneGrid() {
  if (dunes) return dunes;
  dunes = new Float32Array((DNX2 + 1) * (DNZ2 + 1));
  for (let j = 0; j <= DNZ2; j++) for (let i = 0; i <= DNX2; i++) dunes[j * (DNX2 + 1) + i] = dune(DESERT.x0 + i * CELL, DESERT.z0 + j * CELL);
  return dunes;
}
function duneAt(x: number, z: number) {
  const g = duneGrid(), w = DNX2 + 1, fx = (x - DESERT.x0) / CELL, fz = (z - DESERT.z0) / CELL, i = Math.min(DNX2 - 1, Math.floor(fx)), j = Math.min(DNZ2 - 1, Math.floor(fz)), u = fx - i, v = fz - j;
  const a = g[j * w + i], b = g[j * w + i + 1], c = g[(j + 1) * w + i], d = g[(j + 1) * w + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** The desert's ground: golden sand with darker hollows, fading into the grass at its rim. */
export function desertMesh(bump: THREE.Texture | null) {
  const g = duneGrid(), w = DNX2 + 1, n = w * (DNZ2 + 1), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const sand = new THREE.Color(0xd8a95f), deep = new THREE.Color(0xb97f45), pale = new THREE.Color(0xe6c283), grass = new THREE.Color(0x86c96c), c = new THREE.Color();
  for (let j = 0; j <= DNZ2; j++) for (let i = 0; i <= DNX2; i++) {
    const k = j * w + i, x = DESERT.x0 + i * CELL, z = DESERT.z0 + j * CELL, y = g[k];
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = x / 7; uv[k * 2 + 1] = z / 7;
    const nz = fbm(x / 18, z / 18, 2);
    c.copy(sand).lerp(pale, ss(2, 13, y) * 0.8).lerp(deep, ss(0.45, 0.8, nz) * 0.35);
    { const o = lake('oasis'), d = Math.hypot(x - o.x, z - o.z); c.lerp(grass, (1 - ss(o.r + 3, o.r + 13, d + (nz - 0.5) * 8)) * 0.85); }
    c.lerp(grass, 1 - ss(0, 1, Math.min(1, sandy(x, z) * 1.5 + (nz - 0.5) * 0.7 * (1 - sandy(x, z)))));
    col.set([c.r, c.g, c.b], k * 3);
  }
  const idx = new Uint32Array(DNX2 * DNZ2 * 6); let q = 0;
  for (let j = 0; j < DNZ2; j++) for (let i = 0; i < DNX2; i++) { const a = j * w + i, b = a + 1, c2 = a + w, d = c2 + 1; idx.set([a, c2, b, b, c2, d], q); q += 6; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, bumpMap: bump ?? undefined, bumpScale: 1.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  mesh.receiveShadow = true; mesh.userData.noCollide = true; mesh.material.userData.ground = 2;
  return { mesh, verts: pos, idx };
}
/** Steepness: 0 flat, 1 a cliff. */
export function slopeAt(x: number, z: number) {
  const e = 2, dx = heightAt(x + e, z) - heightAt(x - e, z), dz = heightAt(x, z + e) - heightAt(x, z - e);
  const ny = 1 / Math.hypot(dx / (2 * e), 1, dz / (2 * e));
  return 1 - ny;
}

/** How snowy the ground is, 0 to 1: the mountains from half way up, and the dell round the cabin. */
export function snowAt(x: number, z: number, y = heightAt(x, z), s = slopeAt(x, z), nz = fbm(x / 20, z / 20, 2)) {
  const sk = skiNear(x, z), lr = inRunBox(x, z) ? runNear(x, z) : null, run = Math.max(sk ? 1 - ss(11, 20, sk.d + nz * 6) : 0, lr ? 1 - ss(15, 25, lr.d + nz * 7) : 0, 1 - ss(16, 28, Math.hypot(x - RUN_TOP.x, z - RUN_TOP.z)));
  return Math.max(run, ss(46, 72, y + nz * 26 - s * 34), 1 - ss(20, 55, Math.hypot(x - CABIN.x, z - CABIN.z) + nz * 14), 1 - ss(30, 58, Math.hypot(x + 880, z + 90) + nz * 14));
}

/** The ground mesh with vertex colours (jungle green, meadow, rock, snow) and its triangles for the collider. */
export function terrainMesh(bump: THREE.Texture | null) {
  const g = ensureGrid();
  const n = (NX + 1) * (NZ + 1);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const jungle = new THREE.Color(0x3f9a45), meadow = new THREE.Color(0x86c96c), dirt = new THREE.Color(0x9a8a62), rock = new THREE.Color(0x8c88a6), snow = new THREE.Color(0xbccae2), wet = new THREE.Color(0xc2a878), c = new THREE.Color();
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const k = j * (NX + 1) + i, x = WILD.x0 + i * CELL, z = WILD.z0 + j * CELL, y = g[k];
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    uv[k * 2] = x / 6; uv[k * 2 + 1] = z / 6;
    const s = slopeAt(x, z), m = mountainness(x, z), nz = fbm(x / 20, z / 20, 2);
    c.copy(jungle).lerp(meadow, Math.min(1, m * 1.6 + (nz - 0.5) * 0.6));
    c.lerp(dirt, ss(0.25, 0.4, s) * 0.6);
    c.lerp(rock, Math.max(ss(0.32, 0.5, s), ss(60, 95, y + nz * 20)));
    c.lerp(snow, snowAt(x, z, y, s, nz));
    { const wy = wildWater(x, z); if (wy != null || wildWater(x + 3, z) != null || wildWater(x - 3, z) != null || wildWater(x, z + 3) != null || wildWater(x, z - 3) != null) c.lerp(wet, wy != null ? 0.85 : 0.4); }
    { const t = trailNear(x, z); if (t.d < 6) c.lerp(dirt, (1 - ss(2.5, 6, t.d)) * 0.85); }
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  const idx = new Uint32Array(NX * NZ * 6);
  let q = 0;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c2 = a + NX + 1, d = c2 + 1;
    idx[q++] = a; idx[q++] = c2; idx[q++] = b; idx[q++] = b; idx[q++] = c2; idx[q++] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals(); groundTint({ x0: WILD.x0, z0: WILD.z0, cell: CELL, nx: NX, nz: NZ, col });
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, bumpMap: bump ?? undefined, bumpScale: 0.6 }); mat.userData.plant = 1; mat.userData.ground = 1;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.castShadow = false;
  mesh.userData.noCollide = true; // it gets its own collider (built straight from these arrays)
  return { mesh, verts: pos, idx };
}
