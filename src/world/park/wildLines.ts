// The lines of the three wild coasters over Scream Bay, points only: MANTA DIVE (lying on your belly
// under the track, down into the sea), VOLCANO BLAST (hanging under the track, up the inside of a
// volcano and out of its top) and BAT FLIP (out on the wings of a bat, over a piece of track that tips).
// Three of their loops were never built anywhere: the heart, the loop made of loops and the knot.
import * as THREE from 'three';
import { Layout } from './track';
import { BAY_Y, BOOM, SKULL } from './bay';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0);
type Pt = [number, number, number];
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A loop pulled along by a formula: `f(u)` gives [forward, up, to the left], u 0..1; it starts and ends at the bottom. */
function shape(l: Layout, name: string, at: Pt, h: number, n: number, f: (u: number) => [number, number, number]) {
  const fx = Math.sin(h), fz = Math.cos(h); l.mark(name); for (let k = 0; k <= n; k++) { const [a, y, b] = f(k / n); l.go([at[0] + fx * a + fz * b, at[1] + y, at[2] + fz * a - fx * b]); } l.marks[name + '1'] = l.pts.length - 1; return l;
}

// ---------- MANTA DIVE ----------
export function manta() {
  const l = new Layout(), z = -58, X = -1664, D = Math.PI / 180;
  l.mark('home').go([-1628, 3.3, z], [-1636, 3.3, z], [-1646, 3.3, z], [-1656, 3.3, z]).mark('lift').go([X, 3.6, z], [X - 9, 5, z + 2.5], [X - 17, 9, z + 9], [X - 21, 15, z + 20], [X - 21, 23, z + 33], [X - 18, 32, z + 47], [X - 13, 42, z + 61], [X - 7, 51, z + 76]).mark('top').go([X - 2, 57, z + 92], [X, 59.5, z + 108], [X, 60, z + 120]);
  // the pretzel: a loop that goes down instead of up, on your back at the bottom of it
  shape(l, 'pretzel', [X, 60, z + 130], 0, 14, (u) => { const a = u * TAU; return [25 * Math.sin(a) * (1 + 0.12 * Math.cos(a)), -27 * (1 - Math.cos(a)), 11 * u]; });
  const x = X + 11; l.go([x, 60, z + 142], [x, 57, z + 154]).mark('fall').go([x, 48, z + 166], [x, 35, z + 175], [x, 20, z + 183], [x, 7, z + 192]).mark('splash').go([x, -4, z + 203], [x + 1, -11, z + 217], [x + 5, -14.5, z + 233])
    // under the sea: over the reef, through the wreck, a roll past the shark, through the arms of the octopus
    .go([x + 14, -15.5, z + 249], [x + 29, -15.5, z + 260]).mark('wreck').go([x + 47, -15, z + 264], [x + 66, -14.5, z + 260]).mark('wreck1').go([x + 80, -14, z + 249], [x + 88, -13.5, z + 233]).mark('roll').go([x + 91, -13, z + 214], [x + 92, -13, z + 195]).mark('roll1').go([x + 92, -13.5, z + 180]).mark('arms').go([x + 91, -13.5, z + 164], [x + 88, -11, z + 148]).mark('arms1').go([x + 84, -5, z + 134]).mark('out').go([x + 80, 6, z + 122], [x + 77, 20, z + 112], [x + 75, 29, z + 102], [x + 74, 31, z + 92], [x + 74, 26, z + 82], [x + 74, 15, z + 73], [x + 74, 8, z + 63]);
  // a loop shaped like a heart: over one hump, down into the dip on your back, over the other
  shape(l, 'heart', [x + 74, 6.5, z + 50], Math.PI, 20, (u) => { const a = u * TAU, c = Math.cos(a), w = (1 - c) / 2; return [24 * Math.sin(a) * (0.62 + 0.5 * w), 23 * (1 - c) - 15 * Math.exp(-(((a - Math.PI) / 0.8) ** 2)), 13 * u]; });
  l.go([x + 61, 7.5, z + 38]).mark('back').go([x + 60, 12, z + 26], [x + 58, 15, z + 13], [x + 53, 13.5, z + 1], [x + 43, 9.5, z - 5.5]).mark('brake').go([x + 33, 5.5, z - 4.5], [x + 26, 3.9, z - 1.2]);
  return l;
}

// ---------- VOLCANO BLAST ----------
/** the ring that the loop of loops winds round: where its lowest point is, how big, which way, how thick the coil */
export const RING = { x: -1794, y: 14, z: 416, h: Math.PI / 2, R: 27, r: 7, n: 5, off: 20 };
const ringAt = (a: number) => { const { h, R, off } = RING, f = R * Math.sin(a), s = -off * a / TAU; return V(RING.x + Math.sin(h) * f + Math.cos(h) * s, RING.y + R * (1 - Math.cos(a)), RING.z + Math.cos(h) * f - Math.sin(h) * s); };
export const ringPoint = ringAt;
export function volcano() {
  const l = new Layout(), z = -58, X = -1868, C = { x: BOOM.x - 14, z: BOOM.z + 14 }, D = Math.PI / 180;
  l.mark('home').go([-1796, 4.4, z], [-1806, 4.4, z], [-1817, 4.4, z], [-1828, 4.4, z]).mark('lift').go([-1839, 4.8, z + 0.5], [-1851, 6.5, z + 5], [-1861, 9.5, z + 14], [-1866.5, 12, z + 27], [X, 12.5, z + 42]).mark('go').go([X, 11, z + 58], [X, 7, z + 74], [X, 4, z + 90], [X, 3.1, z + 108], [X, 3.1, z + 130], [X, 3.1, z + 152], [X, 3.1, z + 172], [X, 4, z + 190]).mark('mouth').go([X, 5.5, z + 206], [X, 6.6, z + 226], [X, 7.2, z + 250], [X, 7.6, z + 274], [X, 7.8, z + 296]);
  // round and round over the lava, then straight up through the shaft
  l.mark('hall'); for (let a = 18; a <= 540; a += 24) l.go([C.x - 14 * Math.cos(a * D), 8 + 15 * a / 540, C.z + 14 * Math.sin(a * D)]);
  l.mark('up'); for (let a = 12; a <= 90; a += 19.5) l.go([BOOM.x, 23 + 16 * (1 - Math.cos(a * D)), BOOM.z + 14 - 14 * Math.sin(a * D)]);
  l.mark('blast').go([BOOM.x, 48, BOOM.z], [BOOM.x, 58, BOOM.z], [BOOM.x, 68, BOOM.z], [BOOM.x, 80, BOOM.z], [BOOM.x, 92, BOOM.z]).mark('sky').go([BOOM.x, 104, BOOM.z], [BOOM.x, 116, BOOM.z], [BOOM.x, 126, BOOM.z]).mark('sky1');
  for (let a = 20; a <= 160; a += 23.4) l.go([BOOM.x, 128 + 17 * Math.sin(a * D), BOOM.z + 24 - 24 * Math.cos(a * D)]);
  l.mark('dive').go([BOOM.x, 122, BOOM.z + 51], [BOOM.x, 105, BOOM.z + 58], [BOOM.x, 84, BOOM.z + 67], [BOOM.x, 62, BOOM.z + 77], [BOOM.x, 40, BOOM.z + 88], [BOOM.x, 22, BOOM.z + 100], [BOOM.x - 1, 10, BOOM.z + 114]).mark('low').go([BOOM.x, 5, BOOM.z + 130], [BOOM.x + 4, 5, BOOM.z + 147], [BOOM.x + 13.5, 7, BOOM.z + 159.5], [BOOM.x + 27, 10.5, BOOM.z + 165.5], [RING.x - 8, 13.2, RING.z]);
  // the loop made of loops: the track winds round a big standing ring while it goes round it
  const n = 90; l.mark('coil'); for (let k = 1; k < n; k++) { const a = (k / n) * TAU, u = coilUp(a), r = RING.r * coilAmp(a); l.go(ringAt(a).addScaledVector(u, -r).toArray() as Pt); } l.marks.coil1 = l.pts.length - 1;
  const e = ringAt(TAU); l.go([e.x + 9, 13, e.z + 2]);
  // in at the skull's mouth, up behind its face and out of its eye
  l.mark('skull').go([SKULL.x - 58, 10, SKULL.z - 26], [SKULL.x - 42, 9, SKULL.z - 10], [SKULL.x - 25, 8.5, SKULL.z - 2], [SKULL.x - 8, 9, SKULL.z], [SKULL.x + 7, 12, SKULL.z - 2], [SKULL.x + 15, 18, SKULL.z - 9]).mark('eye').go([SKULL.x + 14, 25, SKULL.z - 20], [SKULL.x + 8, 29, SKULL.z - 34], [SKULL.x + 1, 28, SKULL.z - 50], [SKULL.x - 5, 21, SKULL.z - 66], [SKULL.x - 9, 12, SKULL.z - 82]).mark('home2');
  l.go([-1723, 7, 378], [-1724, 8, 362], [-1725, 15, 346], [-1726, 22, 330], [-1727, 23, 316]).mark('roll').go([-1728, 21, 300], [-1729, 19, 280], [-1730, 19, 258]).mark('roll1').go([-1731, 16, 240], [-1732, 9, 222], [-1733, 5, 204], [-1735, 6, 187], [-1737, 14, 170], [-1740, 19, 154], [-1744, 15, 138], [-1748, 7, 122], [-1752, 5, 106]).mark('roll2').go([-1756, 8, 88], [-1760, 11, 68], [-1763, 12, 48]).mark('roll21').go([-1765, 12, 30], [-1766, 12.5, 12], [-1766, 12, -6], [-1766, 10.5, -22]).mark('brake').go([-1767.5, 8.5, -36], [-1773, 6.2, -49], [-1783, 4.8, -56.5]);
  return l;
}
const coilAmp = (a: number) => ss(0.05, 0.9, a) * ss(0.05, 0.9, TAU - a);
/** which way is up for the train at angle `a` of the big ring: towards the ring it winds round */
export function coilUp(a: number) {
  const inn = V(-Math.sin(RING.h) * Math.sin(a), Math.cos(a), -Math.cos(RING.h) * Math.sin(a)), side = V(Math.cos(RING.h), 0, -Math.sin(RING.h)), g = coilTurn(a); return inn.multiplyScalar(Math.cos(g)).addScaledVector(side, Math.sin(g)).normalize();
}
/** the small loops run evenly in the middle and start and stop softly */
const coilTurn = (a: number) => { const w = a / TAU, k = w - Math.sin(w * TAU) / TAU * 0.55; return k * TAU * RING.n; };

// ---------- BAT FLIP ----------
export const TOWER = { x: -1996, y: 96, z: 150 };
export const KNOT = { x: -2013, y: 6, z: 352, R: 18, r: 8, off: 22 };
export function bat() {
  const l = new Layout(), z = -58, X = TOWER.x, H = TOWER.y;
  l.mark('home').go([-1936, 0.95, z], [-1946, 0.95, z], [-1956, 0.95, z], [-1966, 0.95, z]).mark('lift').go([-1977, 1.2, z + 0.5], [-1987, 2.4, z + 5], [-1993.5, 5, z + 14], [X, 9, z + 26], [X, 16, z + 40], [X, 26, z + 54], [X, 38, z + 69], [X, 51, z + 85], [X, 64, z + 101], [X, 77, z + 117], [X, 88, z + 131], [X, 94, z + 144]).mark('top').go([X, H, z + 158], [X, H, z + 168], [X, H, z + 178]);
  for (let k = 26; k > 0; k -= 4) l.go([X, H, TOWER.z - k]); l.mark('hinge').go([X, H, TOWER.z]); for (const k of [2, 6, 12, 20, 30, 42, 54, 64]) l.go([X, H - k, TOWER.z]);
  l.mark('pull'); const D = Math.PI / 180, R = 34, by = 24; for (let a = 0; a <= 88; a += 11) { if (a === 44) l.mark('splash'); l.go([X, by - R * Math.sin(a * D), TOWER.z + R - R * Math.cos(a * D)]); }
  l.go([X, -9.5, TOWER.z + 44], [X, -7, TOWER.z + 56]).mark('out').go([X, -1, TOWER.z + 68], [X, 6, TOWER.z + 78]);
  // half a loop up, shot back over the water upside down, and half a loop down again
  l.mark('flip'); for (let a = 30; a <= 180; a += 25) l.go([X - 4 * a / 180, 8 + 15.5 * (1 - Math.cos(a * D)), TOWER.z + 86 + 15 * Math.sin(a * D)]);
  l.mark('back').go([X - 5, 39.5, TOWER.z + 74], [X - 6, 39.5, TOWER.z + 58], [X - 7, 39.5, TOWER.z + 42], [X - 9, 39.5, TOWER.z + 26], [X - 11, 39, TOWER.z + 12]).mark('back1'); for (let a = 25; a <= 180; a += 25.8) l.go([X - 12 - 5 * a / 180, 22 + 17 * Math.cos(a * D), TOWER.z + 6 - 17 * Math.sin(a * D)]);
  l.mark('flip1').go([X - 17.5, 5, TOWER.z + 20], [X - 18, 5.5, TOWER.z + 40]).mark('shot').go([X - 18, 5.5, TOWER.z + 70], [X - 17, 5.5, TOWER.z + 100], [X - 14, 5.5, TOWER.z + 130], [X - 10, 5.6, TOWER.z + 156]).mark('shot1').go([X - 7, 5.8, KNOT.z - 28]);
  // the knot: twice round, in and out of itself
  const K = 44; l.mark('knot'); for (let k = 0; k <= K; k++) l.go(knotAt(k / K).toArray() as Pt); l.marks.knot1 = l.pts.length - 1;
  l.go([X - 24, 6, KNOT.z + 18], [X - 16, 6.5, KNOT.z + 36], [X, 8, KNOT.z + 48], [X + 20, 11, KNOT.z + 51], [X + 40, 14, KNOT.z + 44], [X + 53, 16, KNOT.z + 30]).mark('hills').go([X + 58, 15, KNOT.z + 14], [X + 54, 9, KNOT.z - 4], [X + 48, 4.6, KNOT.z - 22], [X + 44, 8, KNOT.z - 40], [X + 42, 16, KNOT.z - 58], [X + 41, 19, KNOT.z - 74], [X + 40, 15, KNOT.z - 90], [X + 39, 6.5, KNOT.z - 108], [X + 38, 4.6, KNOT.z - 124], [X + 38, 9, KNOT.z - 142], [X + 40, 15, KNOT.z - 160], [X + 44, 16, KNOT.z - 176], [X + 50, 11, KNOT.z - 194], [X + 56, 5, KNOT.z - 212]).mark('roll').go([X + 63, 6, KNOT.z - 232], [X + 70, 9, KNOT.z - 252], [X + 77, 10, KNOT.z - 272]).mark('roll1').go([X + 83, 10, KNOT.z - 292], [X + 87, 10.5, KNOT.z - 312], [X + 89, 11, KNOT.z - 332], [X + 89.5, 10, KNOT.z - 350], [X + 89, 8.5, KNOT.z - 366]).mark('brake').go([X + 87, 6.5, KNOT.z - 382], [X + 81, 3.8, KNOT.z - 397], [X + 72, 1.8, KNOT.z - 407]);
  return l;
}
function knotAt(u: number) { const { R, r, off } = KNOT, t = u * TAU, q = 2 * t, e = R + r * Math.cos(3 * t); return V(KNOT.x + off / 2 * (1 - ss(0, 0.17, u) - ss(0.83, 1, u)) + r * Math.sin(3 * t) * ss(0, 0.12, u) * ss(0, 0.12, 1 - u), KNOT.y + R + r - e * Math.cos(q), KNOT.z + e * Math.sin(q)); }
export const knotUp = (p: THREE.Vector3) => V(0, KNOT.y + KNOT.R + KNOT.r - p.y, KNOT.z - p.z);

export { UP, BAY_Y };
