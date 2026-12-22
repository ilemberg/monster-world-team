// The plan of Race Island: where the race track runs, metre by metre, and how high the ground is.
// The track is one big loop through eight worlds: the stadium, a desert with a canyon to jump, a
// jungle, up and over a volcano, a rainbow road through space with a loop, an ice mountain and its
// frozen lake, candy land, and a glass tunnel under the sea. Everything else on the island (the
// ground, the road, the races, the map) reads this file, and it needs nothing but three.js.
import * as THREE from 'three';

export const RACE = { x: 1215, z: 1060, r: 205, top: 3 };
/** half the road's width; its edge is a little wider */
export const HALF = 6.5, EDGE = 7.3;
const SEA_Y = -1.25, PI = Math.PI, ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export type Zone = 'stadium' | 'desert' | 'jungle' | 'lava' | 'space' | 'ice' | 'candy' | 'sea';
/** the middle of the volcano, its crater and lava; the ice mountain; the pier, the runway, the pits, all measured from the middle of the island */
export const VOLC = { x: 8, z: 112, rim: 17, top: 43, lava: 35.5 }, ICE = { x: -84, z: 62 }, RPIER2 = { x: 0, z0: -199, z1: -236, y: 0.95 }, RUNWAY = { x0: 62, x1: 208, z: -190, half: 7, y: 3.1 }, PITS = { z: -171, n: 6, gap: 11.5 };

type P3 = [number, number, number];
const pts: P3[] = [], marks: Record<string, number> = {}; const mark = (n: string) => { marks[n] = pts.length; }, go = (...p: P3[]) => { pts.push(...p); };
// ---- the stadium: the start is at x 0, everybody drives east
mark('stadium'); go([-92, 3.1, -152], [-46, 3.1, -150], [0, 3.1, -150], [48, 3.1, -150], [92, 3.4, -144]);
// ---- the desert: over the dunes, then a jump over the canyon
mark('desert'); go([126, 5.4, -124], [148, 9.6, -96], [158, 6.6, -68], [165, 11, -42]); mark('canyon0'); go([168.5, 14.2, -24], [170, 15.2, -10], [169.5, 13.2, 6]); mark('canyon1'); go([167, 10, 20], [157, 6.6, 40]);
// ---- the jungle: a bridge and tight bends between the giant trees
mark('jungle'); go([140, 5.4, 56], [124, 5.8, 74], [119, 7.2, 96], [125, 9, 118], [125, 9.4, 139], [108, 8, 156], [80, 6.2, 164]);
// ---- the volcano: round it and up, and over the hot crater
mark('lava'); go([50, 5, 168], [18, 5, 171]); const ring = (deg: number, r: number, y: number): P3 => [VOLC.x + Math.cos((deg * PI) / 180) * r, y, VOLC.z + Math.sin((deg * PI) / 180) * r];
go(ring(114, 53, 7.4), ring(152, 46, 12), ring(196, 42, 18), ring(240, 39, 24), ring(284, 36, 30), ring(326, 32, 35)); go([36.8, 39, 116], [32.6, 41.6, 128.3], [22, 43.6, 133], [11.4, 45.2, 128.3]); mark('crater0'); go([7, 47.2, 115], [4.4, 48.6, 100]);
// ---- space: a rainbow road high over the moon garden, a roll, and a loop
go([-1, 48.8, 86]); mark('crater1'); mark('space'); go([-14, 50, 68], [-32, 52, 52], [-45, 54.4, 30], [-38, 56.6, 8]); mark('roll'); go([-12, 58, -4], [16, 58.4, -14]); mark('roll1'); go([40, 57.6, -26]); go([46, 56, -46], [32, 54, -74], [4, 53, -88], [-14, 52.4, -90]);
mark('loop'); { const r = 12.5, x0 = -24, y0 = 52, z0 = -90; for (let k = 0; k <= 12; k++) { const a = (k / 12) * PI * 2; pts.push([x0 - Math.sin(a) * r * (0.92 - 0.1 * Math.cos(a)), y0 + r * (1 - Math.cos(a)) * 1.08, z0 + (17 * k) / 12]); } } marks.loop1 = pts.length - 1;
go([-44, 51, -72], [-78, 48, -62], [-106, 43, -36], [-116, 37, -4]);
// ---- ice: down from the mountain top, through a cave of crystals, and over the frozen lake
mark('ice'); go([-112, 31.5, 26], [-100, 27, 50], [-86, 21.5, 74], [-84, 15.6, 100], [-96, 9.4, 124], [-118, 4.2, 142], [-146, 3.3, 142], [-168, 3.3, 124]);
// ---- candy land
mark('candy'); go([-179, 4, 98], [-172, 6, 72], [-154, 8.6, 50], [-148, 9.4, 24], [-160, 7, 0], [-177, 4.6, -20]);
// ---- under the sea and back up to the stadium
mark('sea'); go([-191, 2.4, -44], [-204, -2.6, -68], [-214, -8.4, -94], [-214, -12, -120], [-200, -13.4, -144], [-176, -13, -162], [-150, -9.4, -168], [-120, -2.4, -160]);

const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x + RACE.x, y, z + RACE.z)), true, 'centripetal'); curve.arcLengthDivisions = 6000;
const lens = curve.getLengths();
/** the track's length in metres; every list below has one entry a metre */
export const LAP = Math.round(curve.getLength());
export const P: THREE.Vector3[] = [], T: THREE.Vector3[] = [], U: THREE.Vector3[] = [], S: THREE.Vector3[] = [];
for (let i = 0; i < LAP; i++) { P.push(curve.getPointAt(i / LAP)); T.push(curve.getTangentAt(i / LAP).normalize()); }
export const wrap = (s: number) => ((s % LAP) + LAP) % LAP;
/** which metre a marked point is at */
const metre = (i: number) => Math.round((lens[Math.round((i / pts.length) * 6000)] / lens[6000]) * LAP) % LAP;
export const AT: Record<string, number> = {}; for (const k of Object.keys(marks)) AT[k] = metre(marks[k]);
/** the start line */ export const START = metre(marks.stadium + 2);
/** what holds the road up here: the ground, nothing (in the sky), the glass tunnel, or there is no road at all (a jump) */
export type Bed = 'ground' | 'sky' | 'sea' | 'gap';
const between = (i: number, a: number, b: number) => (a <= b ? i >= a && i < b : i >= a || i < b);
export const ZONES: Zone[] = ['stadium', 'desert', 'jungle', 'lava', 'space', 'ice', 'candy', 'sea'];
export const zoneAt = (s: number): Zone => { const i = wrap(Math.floor(s)); for (let k = 0; k < ZONES.length; k++) if (between(i, AT[ZONES[k]], AT[ZONES[(k + 1) % ZONES.length]])) return ZONES[k]; return 'stadium'; };
export const bedAt = (s: number): Bed => { const i = wrap(Math.floor(s)); if (between(i, AT.canyon0, AT.canyon1) || between(i, AT.crater0, AT.crater1)) return 'gap'; const z = zoneAt(i); if (z === 'space') return 'sky'; if (z === 'ice' && P[i].y > 30) return 'sky'; if (z === 'sea' && P[i].y < 0.9) return 'sea'; return 'ground'; };

{ // which way is up at every metre: it leans into the bends, goes over the top in the loop and rolls once
  const up = new THREE.Vector3(0, 1, 0), lean: number[] = [];
  for (let i = 0; i < LAP; i++) { const a = T[wrap(i - 7)], b = T[wrap(i + 7)], turn = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / 14, bed = bedAt(i), most = bed === 'sky' ? 0.62 : bed === 'sea' ? 0.34 : 0.13; lean.push(Math.hypot(a.x, a.z) < 0.4 || Math.hypot(b.x, b.z) < 0.4 ? 0 : THREE.MathUtils.clamp(turn * 16, -most, most)); }
  const soft = (i: number) => { let k = 0; for (let j = -14; j <= 14; j++) k += lean[wrap(i + j)]; return k / 29; }; const base: THREE.Vector3[] = []; let u = up.clone(), side = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = -40; i < LAP; i++) { const q = wrap(i), t = T[q]; u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); const flat = 1 - Math.abs(t.y); if (!(q > AT.loop - 2 && q < AT.loop1 + 2) && flat > 0.12) { side = new THREE.Vector3().crossVectors(up, t).normalize(); w = new THREE.Vector3().crossVectors(t, side).applyAxisAngle(t, soft(q)); u.lerp(w, 0.12 * Math.min(1, flat * 2)).addScaledVector(t, -u.dot(t)).normalize(); } if (i >= 0) base.push(u); }
  for (let i = 0; i < LAP; i++) { const k = (i - AT.roll) / (AT.roll1 - AT.roll), a = k > 0 && k < 1 ? k * k * (3 - 2 * k) * PI * 2 : 0; const v = a ? base[i].clone().applyAxisAngle(T[i], a) : base[i]; U.push(v); S.push(new THREE.Vector3().crossVectors(v, T[i])); }
}
/** The road at metre s (any number): the place, and the directions along, up and to the left. */
export interface Frame { p: THREE.Vector3; t: THREE.Vector3; u: THREE.Vector3; s: THREE.Vector3 }
export const frame = (): Frame => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), u: new THREE.Vector3(), s: new THREE.Vector3() });
export function at(m: number, f: Frame): Frame { const i = Math.floor(m), k = m - i, a = wrap(i), b = wrap(i + 1); f.p.lerpVectors(P[a], P[b], k); f.t.lerpVectors(T[a], T[b], k).normalize(); f.u.lerpVectors(U[a], U[b], k).normalize(); f.s.crossVectors(f.u, f.t).normalize(); f.u.crossVectors(f.t, f.s); return f; }

// ---------- the ground ----------
const BIN = 12, bins = new Map<number, number[]>(), key = (x: number, z: number) => Math.floor(x / BIN) * 4096 + Math.floor(z / BIN);
for (let i = 0; i < LAP; i++) { const b = bedAt(i); if (b === 'sky' || b === 'gap') continue; const k = key(P[i].x, P[i].z); (bins.get(k) ?? bins.set(k, []).get(k)!).push(i); }
/** The nearest bit of road that lies on the ground or the sea floor: which metre, and how far away; null when more than about 24 m off. */
export function roadNear(x: number, z: number): { i: number; d: number } | null { let bi = -1, bd = 1e9; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const i of bins.get(key(x + a * BIN, z + b * BIN)) ?? []) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi < 0 ? null : { i: bi, d: Math.sqrt(bd) }; }
const coast = (a: number) => RACE.r + 5 * Math.sin(3 * a + 0.6) + 3 * Math.sin(7 * a + 1);
const blob = (u: number, v: number, x: number, z: number, a: number, b: number) => 1 - ss(a, b, Math.hypot(u - x, v - z));
/** the canyon's middle line */ const canyon = (u: number) => -9 + 5 * Math.sin(u * 0.06);
/** the craters of the moon garden: x, z, how big */ export const CRATERS: P3[] = [[-24, 40, 11], [34, 34, 9], [18, -46, 12], [-62, -14, 10], [62, -8, 8]];
export function groundAt(x: number, z: number): number {
  const u = x - RACE.x, v = z - RACE.z, d = Math.hypot(u, v), R = coast(Math.atan2(v, u)); let h: number;
  if (d > R) h = SEA_Y - 20 * ss(0, 62, d - R) - (d - R) * 0.02;
  else {
    h = SEA_Y + 4.2 * ss(0, 22, R - d); const inland = ss(8, 34, R - d);
    const des = blob(u, v, 150, -60, 52, 100) * inland; h += des * (1.6 + 1.7 * Math.sin(u * 0.085 + v * 0.05) + 1.1 * Math.sin(v * 0.11 - u * 0.04)) + 8.6 * blob(u, v, 168, -12, 20, 48) * ss(2, 22, R - d);
    if (u > 112) h = mix(h, 0.2, (1 - ss(7, 15, Math.abs(v - canyon(u)))) * ss(112, 138, u));
    h += blob(u, v, 118, 112, 36, 78) * inland * (4.2 + 1.8 * Math.sin(u * 0.1) * Math.cos(v * 0.09));
    h += blob(u, v, -166, 30, 40, 84) * inland * (2.6 + 1.9 * Math.sin(u * 0.12 + 1) * Math.sin(v * 0.1));
    { const r = Math.hypot(u - VOLC.x, v - VOLC.z), a = Math.atan2(v - VOLC.z, u - VOLC.x); if (r < 62) h = r < VOLC.rim ? VOLC.lava - 2 + (VOLC.top - VOLC.lava + 2) * ss(9, VOLC.rim, r) : Math.max(h, VOLC.top - (r - VOLC.rim) * 0.98 + 0.9 * Math.sin(a * 13) * ss(18, 30, r)); }
    { const r = Math.hypot(u - ICE.x, (v - ICE.z) * 0.82), a = Math.atan2(v - ICE.z, u - ICE.x); h = Math.max(h, 41 - Math.max(0, r - 7) * (0.92 + 0.1 * Math.sin(a * 5)) + 1.4 * Math.sin(u * 0.33) * Math.sin(v * 0.29)); }
    for (const [cx, cz, r] of CRATERS) { const q = Math.hypot(u - cx, v - cz); if (q < r * 1.5) h += q < r ? -2.0 * (1 - ss(r * 0.35, r, q)) + 0.9 * ss(r * 0.5, r, q) : 0.9 * (1 - ss(r, r * 1.5, q)); }
  }
  const n = roadNear(x, z); if (n) {
    // the road leans: the ground follows its low side, so it never comes through; under a jump there is nothing
    const q = P[n.i], w = S[n.i], side = ((x - q.x) * w.x + (z - q.z) * w.z) / (w.x * w.x + w.z * w.z), y = q.y + w.y * Math.max(-EDGE - 2, Math.min(EDGE + 2, side)), b = bedAt(n.i);
    if (b === 'sea') { if (n.d < 13) h = Math.min(h, q.y - 5.4 + 3 * ss(8, 13, n.d)); }
    else if (b !== 'gap') { const t = T[n.i], past = Math.abs((x - q.x) * t.x + (z - q.z) * t.z); h = mix(y - 0.45, h, Math.max(ss(1.2, 4, past), ss(EDGE + 0.8, EDGE + (h > y ? 9 : 14), n.d))); } // past the end of the road it is over at once
  }
  return h;
}
