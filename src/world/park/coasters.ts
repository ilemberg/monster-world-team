// The four big track rides: SKY SCREAMER (climbs higher than anything and falls), LOOPY LIZARD
// (shot out of the station into loops and a twist), MOUNTAIN MINER (winds round a mountain and
// dives through its caves) and SPLASH LOGS (a boat ride with one huge splash at the end).
import { Run, together } from './together';
import * as THREE from 'three';
import { Kit, signTex } from '../kit';
import { Layout, RideTrack, type TrackSpec } from './track';
import { makeFire, tickFire, type Fire } from '../../fx/rocket';
import { SPACE } from './high';
import { Stars } from './stars';
import { LAND, PAVE, bulbs, shine, type Hands, type ParkRide, type ParkTools, type Riders, type Seat, type View } from './ride';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

// ---------- the mountain ----------
export const PEAK = { x: -1880, z: -160, r: 64, h: 72 };
/** how high the park's own mountain is at a spot (the flat land outside it) */
export function peakAt(x: number, z: number) {
  const dx = x - PEAK.x, dz = z - PEAK.z, d = Math.hypot(dx, dz) / PEAK.r; if (d >= 1) return LAND;
  const a = Math.atan2(dx, dz), k = 1 - d, rough = (Math.sin(a * 7 + d * 5) * 2.2 + Math.sin(a * 13 - d * 11) * 1.3 + Math.sin(a * 3 + 1) * 2.4) * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5) * Math.min(1, d * 4);
  return LAND + PEAK.h * Math.pow(k, 1.22) + rough;
}
const polar = (a: number, r: number, y: number): [number, number, number] => [PEAK.x + Math.sin(a) * r, y, PEAK.z + Math.cos(a) * r];

// ---------- the layouts ----------
/** Shot out of the station and straight up, through the clouds, once round the moon at the edge of space, and all the way down. */
export function screamer() {
  const l = new Layout(), z = -440, z2 = -560, D = Math.PI / 180, H = 584;
  l.mark('home').go([-1664, 0.95, z], [-1676, 0.95, z], [-1690, 0.95, z], [-1704, 0.95, z]).mark('lift').go([-1716, 0.95, z], [-1760, 0.95, z], [-1810, 0.95, z], [-1860, 0.98, z], [-1894, 1.4, z]);
  for (let a = 15; a <= 75; a += 15) l.go([-1895 - 65 * Math.sin(a * D), 1.6 + 65 * (1 - Math.cos(a * D)), z]);
  l.mark('up'); for (const y of [68, 110, 160, 210, 260, 310, 360, 410]) l.go([-1960, y, z]); l.mark('coast'); for (const y of [460, 510, H - 31]) l.go([-1960, y, z]);
  for (let a = 22; a <= 90; a += 22.6) l.go([-1990 + 30 * Math.cos(a * D), H - 30 + 30 * Math.sin(a * D), z]);
  l.mark('top').go([-2005, H + 1, z], [-2025, H + 4, z]); for (let a = 0; a <= 180; a += 22.5) l.go([SPACE.x - 60 * Math.sin(a * D), H + 5 + 7 * Math.sin(a * D * 2), -500 + 60 * Math.cos(a * D)]);
  l.go([-2028, H + 3, z2]).mark('edge').go([-2020, H + 2, z2]); for (let a = 18; a <= 90; a += 18) { if (a === 54) l.mark('tip'); l.go([-2016 + 21 * Math.sin(a * D), H - 19 + 21 * Math.cos(a * D), z2]); }
  l.mark('dive').go([-1995, 530, z2], [-1995, 500, z2]).mark('spin').go([-1995, 470, z2], [-1995, 430, z2], [-1995, 390, z2]).mark('spin1').go([-1995, 350, z2], [-1995, 300, z2], [-1995, 250, z2], [-1995, 200, z2], [-1995, 150, z2], [-1995, 112, z2]).mark('pull').go([-1995, 84, z2]);
  for (let a = 15; a <= 90; a += 15) l.go([-1915 - 80 * Math.cos(a * D), 83.2 - 80 * Math.sin(a * D), z2]);
  l.mark('low').go([-1900, 3.0, z2], [-1880, 3.0, z2]).mark('dry').go([-1862, 3.2, z2], [-1846, 4.4, z2 + 1], [-1832, 10, z2 + 2], [-1818, 26, z2 + 3], [-1804, 41, z2 + 4]).mark('hill').go([-1792, 46, z2 + 5], [-1780, 40, z2 + 5], [-1768, 25, z2 + 6], [-1757, 11, z2 + 7]).loop('loop', -1738, 6, z2 + 8, Math.PI / 2, 21, -7)
    .go([-1712, 7, z - 104], [-1688, 12, z - 101], [-1664, 20, z - 92], [-1650, 26, z - 72], [-1654, 27, z - 50], [-1674, 23, z - 36], [-1700, 19, z - 32]).mark('roll').go([-1722, 19, z - 34], [-1748, 22, z - 38], [-1772, 22, z - 42]).mark('roll1').go([-1795, 20, z - 47], [-1811, 17.5, z - 62], [-1804, 15, z - 80], [-1780, 13, z - 87], [-1750, 11, z - 83], [-1722, 9, z - 73], [-1694, 8, z - 66]).mark('mid')
    .go([-1668, 7, z - 60], [-1644, 6, z - 48], [-1630, 5, z - 28], [-1630, 3.4, z - 10]).mark('brake').go([-1638, 1.6, z - 1.5], [-1650, 0.95, z]);
  return l;
}
/** Shot out into a loop, swallowed by a giant lizard, tooted out of its tail over a tower, round the back over hills and through two more loops and a twist. */
export function lizard() {
  const l = new Layout(), z = -402, X = -2036, D = Math.PI / 180;
  l.mark('home').go([-1848, 0.95, z], [-1860, 0.95, z], [-1874, 0.95, z]).mark('go').go([-1888, 0.95, z], [-1912, 1.4, z], [-1938, 2.4, z]).mark('gone').loop('loop', -1960, 3, z, -Math.PI / 2, 16, 7)
    .go([-1981, 4, z + 7], [-2001, 10, z + 10], [-2021, 19, z + 19], [-2034, 24, z + 35], [-2039, 20, z + 54], [-2038, 12, z + 69]).mark('maw').go([-2036, 7, z + 83], [-2031, 5, z + 97], [-2036, 5, z + 112], [-2041, 5.4, z + 126], [-2037, 5.6, z + 138]).mark('tail').go([X, 5, z + 149], [X, 4.2, z + 161], [X, 4, z + 170]);
  for (let a = 20; a <= 90; a += 23.3) l.go([X, 4 + 20 * (1 - Math.cos(a * D)), -232 + 20 * Math.sin(a * D)]); l.mark('hat').go([X, 32, -212], [X, 48, -212]);
  for (let a = 30; a <= 150; a += 30) l.go([X, 54 + 15 * Math.sin(a * D), -197 - 15 * Math.cos(a * D)]); l.mark('hat1').go([X, 50, -182], [X, 38, -182], [X, 26, -182]); for (let a = 20; a <= 90; a += 23.3) l.go([X, 26 - 22 * Math.sin(a * D), -160 - 22 * Math.cos(a * D)]);
  l.mark('flat').go([X, 4.4, -152]).mark('roll2').go([X, 7, -139], [X, 9.5, -122], [X, 9, -104]).mark('roll21').go([-2034, 9, -93], [-2025, 13, -80], [-2010, 15, -75], [-1995, 13, -82], [-1988, 9, -97]).mark('hills').go([-1987, 5, -116], [-1987, 17, -141], [-1987, 5, -166], [-1987, 15, -189], [-1987, 5.6, -212]).loop('loop3', -1987, 6, -228, Math.PI, 12.5, -7)
    .go([-1980, 6.5, -246], [-1981, 10, -264], [-1983, 13, -283], [-1984, 11, -302], [-1981, 8, -318], [-1973, 7, -330]).loop('loop2', -1960, 6.5, z + 66, Math.PI / 2, 11, -6)
    .go([-1945, 7, z + 71], [-1932, 10, z + 70]).mark('roll').go([-1918, 14, z + 65], [-1900, 16, z + 59], [-1884, 16, z + 54]).mark('roll1').go([-1868, 15, z + 51], [-1851, 14, z + 43], [-1842, 13, z + 29], [-1846, 11, z + 15], [-1860, 10, z + 8], [-1878, 11, z + 9], [-1894, 11, z + 18], [-1901, 10, z + 31], [-1891, 8, z + 42], [-1872, 6.5, z + 42], [-1852, 5, z + 35])
    .go([-1834, 4, z + 24]).mark('brake').go([-1825, 2.8, z + 11], [-1828, 1.4, z + 2], [-1838, 0.95, z]);
  return l;
}
/** Blown out of the station, round and round up the mountain, down through a cave of jewels, and home past falling rocks and over a bridge with a piece missing. */
export function miner() {
  const l = new Layout(), A = Math.PI / 2; // the station is on the east side, heading north, so the train goes round to the left: smaller to bigger angle
  l.mark('home').go([-1806, 0.95, -146], [-1806, 0.95, -158], [-1806, 0.95, -170]).mark('lift').go([-1807, 1.4, -184], [-1814, 4.5, -202]);
  const from = A + 0.62, N = 15, turns = 1.18; let y = 6;
  for (let i = 1; i <= N; i++) { const t = i / N, a = from + t * turns * TAU, r = 74 - 49 * t; let m = -9; for (let q = -3; q <= 3; q++) m = Math.max(m, peakAt(PEAK.x + Math.sin(a) * (r + q), PEAK.z + Math.cos(a) * (r + q))); y = Math.max(y + 1.5, m + 3.2); l.go(polar(a, r, y)); }
  l.mark('top'); const a1 = from + turns * TAU; l.go(polar(a1 + 0.62, 24, y + 2), polar(a1 + 1.25, 27.5, y - 1.5)); // over the shoulder, then into the mountain
  const d = a1 + 2.0; l.go(polar(d - 0.12, 33, y - 11)); l.mark('cave'); // the cave: one and a half times round inside the rock, deeper and deeper, and out the far side
  for (const [t, r, h] of [[0.42, 29, 16.5], [1.0, 22, 19], [1.8, 17.5, 21], [2.7, 16.5, 23], [3.6, 16.5, 25], [4.5, 16.5, 27], [5.4, 16.5, 29], [6.3, 16.5, 31], [7.2, 17, 32.6], [8.0, 19, 33.6], [8.65, 24, 34.4], [9.1, 31, 35]]) l.go(polar(d + t, r, y - h));
  l.mark('out'); const b = d + Math.PI * 3; let end = A - 0.62; while (end < b + 4) end += TAU; // down round the foot of the mountain to the station again
  l.go(polar(b - 0.02, 40, y - 35.5), polar(b + 0.12, 49, y - 36));
  for (const [t, r, h] of [[0.06, 57, 10.5], [0.16, 57, 13], [0.28, 57, 10], [0.4, 61, 5.6], [0.47, 66, 4.2], [0.52, 69, 6.6], [0.555, 70, 10.6], [0.575, 70.3, 12.8]] as const) { const a = b + t * (end - b), m = Math.max(...[-3, 0, 3].map((q) => peakAt(PEAK.x + Math.sin(a) * (r + q), PEAK.z + Math.cos(a) * (r + q)))); l.go(polar(a, r, Math.max(m + 2.6, h))); }
  l.mark('gap'); for (const [t, r, h] of [[0.6, 70.8, 14.3], [0.625, 71.2, 14.5]]) l.go(polar(b + t * (end - b), r, h)); l.mark('gap1'); for (const [t, r, h] of [[0.65, 71.6, 13], [0.68, 72.3, 9.6], [0.72, 73, 5.6], [0.76, 74, 4], [0.82, 75, 7.4], [0.9, 77, 4.6]]) l.go(polar(b + t * (end - b), r, h));
  l.mark('brake').go(polar(end, 79, 2.6), [-1808.5, 1.3, -127], [-1806, 0.95, -137]);
  return l;
}
export function logs() {
  const l = new Layout(), X = -5, w = 0.35, go = (...p: [number, number, number][]) => l.go(...p.map(([x, y, z]) => [x + X, y, z] as [number, number, number]));
  l.mark('home'); go([-1742, w, -146], [-1742, w, -158], [-1742, w, -170], [-1742, w + 0.1, -183], [-1739, 0.7, -194], [-1730, 1.4, -201]); l.mark('lift'); go([-1718, 4, -204], [-1700, 12, -205], [-1684, 17.6, -204]); l.mark('high'); go([-1672, 18.6, -200], [-1662, 18.3, -191], [-1662, 18, -180], [-1673, 17.7, -172], [-1688, 17.4, -168], [-1698, 17.1, -158], [-1695, 16.8, -146], [-1683, 16.3, -140]);
  l.mark('dip'); go([-1672, 12.5, -138], [-1662, 7, -136], [-1650, 5.2, -134]); l.mark('mid'); go([-1639, 5, -136], [-1632, 4.9, -144]); l.mark('lift2'); go([-1630, 6.5, -154], [-1630, 16, -170], [-1630, 26.5, -186], [-1628, 31.4, -197]); l.mark('top'); go([-1621, 31.8, -204], [-1612, 31.6, -203], [-1607, 31.3, -195], [-1606, 29.6, -185]);
  l.mark('drop'); go([-1606, 19.5, -169], [-1606, 7.6, -152], [-1606, 1.6, -139]); l.mark('splash'); go([-1606, 0.7, -124], [-1607, 0.7, -110]); l.mark('calm'); go([-1615, 0.65, -99], [-1632, 0.6, -95], [-1660, 0.55, -95], [-1690, 0.5, -97], [-1716, 0.45, -101], [-1734, 0.4, -112], [-1742, w, -128]);
  return l;
}

// ---------- the trains ----------
const car = (k: Kit, o: THREE.MeshStandardMaterialParameters = {}) => { const g = new THREE.Group(); shine(k.mesh(g, { roughness: 0.4, metalness: 0.1, ...o }), 0.4); return g; };
function benches(k: Kit, col: number, rows: number[]) { for (const z of rows) k.box(1.7, 0.14, 0.6, col, 0, 0.62, z).box(1.7, 0.75, 0.14, col, 0, 1.0, z - 0.36).cyl(0.05, 0.05, 1.7, 0xffe14d, 0, 0.98, z + 0.42, { rz: Math.PI / 2 }, 6); }
const rocket = (i: number, last: number) => { const k = new Kit(), c = i % 2 ? 0x5b2bd6 : 0xff3d6e; k.box(1.9, 0.5, 3, c, 0, 0.32, 0).box(0.14, 0.62, 3, 0xffc928, -0.98, 0.72, 0).box(0.14, 0.62, 3, 0xffc928, 0.98, 0.72, 0); benches(k, 0x2a1f4a, [0.55, -0.85]);
  if (!i) { k.ball(0.98, 0xff3d6e, 0, 0.5, 1.6, { sy: 0.66, sz: 1.7 }).cone(0.3, 0.9, 0xffc928, 0, 0.5, 3.5, { rx: Math.PI / 2 }); for (const s of [-1, 1]) k.ball(0.34, 0xffffff, s * 0.45, 0.98, 2.2).ball(0.16, 0x1b1b2f, s * 0.45, 1.0, 2.5).cone(0.18, 0.7, 0xffc928, s * 0.6, 1.35, 1.6, { rz: -s * 0.4 }); for (let q = -2; q <= 2; q++) k.cone(0.11, 0.3, 0xffffff, q * 0.24, 0.18, 2.95 - Math.abs(q) * 0.12, { rx: Math.PI }); for (const s of [-1, 1]) k.cyl(0.3, 0.3, 1.7, 0xe8ecff, s * 1.38, 0.5, 0.1, { rx: Math.PI / 2 }, 14).cone(0.3, 0.7, 0xffc928, s * 1.38, 0.5, 1.3, { rx: Math.PI / 2 }, 14).cyl(0.24, 0.36, 0.4, 0x5b6480, s * 1.38, 0.5, -0.9, { rx: Math.PI / 2 }, 14); }
  if (i === last) for (const s of [-1, 0, 1]) k.cone(0.34, 1.2, s ? 0xffc928 : 0xff8a3c, s * 0.55, 0.5, -2.0, { rx: -Math.PI / 2 }); return car(k); };
const reptile = (i: number, last: number) => { const k = new Kit(), c = 0x58c86a, d = 0x2f9e55; k.ball(1.12, i % 2 ? c : 0x6fdc7c, 0, 0.3, 0, { sy: 0.52, sz: 1.42 }); benches(k, 0xffc928, [0.5, -0.75]); for (const s of [-1, 1]) for (const z of [0.8, -0.8]) k.cyl(0.14, 0.2, 0.6, d, s * 1.12, 0, z, { rz: s * 0.7 }).ball(0.2, d, s * 1.35, -0.2, z + 0.1, { sy: 0.5 });
  for (const s of [-1, 1]) for (let q = 0; q < 4; q++) k.cone(0.13, 0.34, 0xff8a3c, s * 0.98, 0.9, -1 + q * 0.6);
  if (!i) { k.ball(0.95, c, 0, 0.55, 2.0, { sy: 0.7, sz: 1.35 }).ball(0.8, 0x9be15d, 0, 0.3, 2.35, { sy: 0.45, sz: 1.3 }).box(0.16, 0.05, 1.1, 0xff4d6d, 0, 0.28, 3.6).box(0.34, 0.05, 0.3, 0xff4d6d, 0, 0.28, 4.15); for (const s of [-1, 1]) k.ball(0.36, 0xffffff, s * 0.55, 1.18, 2.05).ball(0.17, 0x1b1b2f, s * 0.6, 1.22, 2.36).ball(0.38, d, s * 0.55, 1.28, 1.96, { sy: 0.8 }).ball(0.07, d, s * 0.2, 0.75, 3.2); }
  if (i === last) for (let q = 0; q < 6; q++) k.ball(0.62 - q * 0.09, q % 2 ? c : d, Math.sin(q * 0.8) * 0.3, 0.32 + q * 0.07, -1.7 - q * 0.6); return car(k); };
export const cart = (i: number) => { const k = new Kit(), w = 0x8a5a33, m = 0x5b6480; k.box(1.9, 0.16, 2.7, w, 0, 0.2, 0); for (const s of [-1, 1]) { k.box(0.12, 0.95, 2.7, i % 2 ? 0xa56a3c : w, s * 0.98, 0.68, 0, { rz: -s * 0.12 }).box(0.16, 0.1, 2.76, m, s * 1.04, 1.14, 0); for (const z of [0.85, -0.85]) k.cyl(0.36, 0.36, 0.14, m, s * 0.78, -0.05, z, { rz: Math.PI / 2 }, 14).cyl(0.1, 0.1, 0.18, 0xffc928, s * 0.8, -0.05, z, { rz: Math.PI / 2 }, 8); } k.box(2.06, 0.95, 0.12, w, 0, 0.68, -1.35).box(2.06, 0.7, 0.12, w, 0, 0.56, 1.35).box(2.2, 0.1, 0.16, m, 0, 0.94, 1.37); benches(k, 0xb3402f, [0.45, -0.75]);
  if (!i) { k.cyl(0.26, 0.32, 0.44, 0xffc928, 0, 0.95, 1.55, { rx: Math.PI / 2 }).ball(0.24, 0xfff2b0, 0, 0.95, 1.78); for (const s of [-1, 1]) k.ball(0.2, 0x7fe3ff, s * 0.7, 1.05, 1.36).cone(0.14, 0.5, 0xb388ff, s * 0.42, 1.2, 1.36, { rz: -s * 0.3 }); } return car(k); };
const log = () => { const k = new Kit(), b = 0x9a6236, d = 0x7a4a26, n = 0xe8c08a; for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI, c = Math.cos(a), s = Math.sin(a); k.box(0.42, 0.14, 4.4, i % 2 ? b : d, -c * 1.05, 0.82 - s * 0.72, 0, { rz: a - Math.PI / 2 }); } k.cyl(1.05, 1.05, 0.2, n, 0, 0.78, -2.2, { rx: Math.PI / 2, sz: 0.76 }, 20).cyl(0.62, 0.62, 0.22, d, 0, 0.78, -2.22, { rx: Math.PI / 2, sz: 0.76 }, 18).ball(1.02, b, 0, 0.72, 2.2, { sy: 0.72, sz: 0.7 }).cyl(0.18, 0.22, 0.8, b, 0.7, 1.35, 1.7, { rz: -0.6 }).ball(0.24, 0x7ed957, 1.05, 1.66, 1.7);
  for (const s of [-1, 1]) k.ball(0.26, 0xffffff, s * 0.4, 1.02, 2.72).ball(0.12, 0x1b1b2f, s * 0.4, 1.03, 2.94); k.ball(0.18, n, 0, 0.72, 2.95).box(1.6, 0.12, 0.6, n, 0, 0.72, 0.7).box(1.6, 0.12, 0.6, n, 0, 0.72, -0.9).box(1.5, 0.6, 0.12, n, 0, 1, 0.36).box(1.5, 0.6, 0.12, n, 0, 1, -1.24); return car(k, { roughness: 0.8, metalness: 0 }); };

// ---------- a ride on a track ----------
/** Sitting differently: lying, hanging, or in seats that turn over by themselves. */
const X = new THREE.Vector3(1, 0, 0);
export interface Sit {
  /** where the seats are to the side (the child has the first one of the front car), and how far under the hips a monster's feet are */ xs: number[]; feet: number;
  /** how far the body is tipped forward at metre s, in radians (lying: a quarter turn) */ turn: (s: number) => number; /** parts of the cars that turn along */ flips?: THREE.Object3D[];
  /** arms and legs; `up` = hands in the air, 0..1 */ pose: (kid: any, t: number, up: number) => void;
  /** the camera: how high over the rails, how far to the side, how far it looks down, and how far back it may go */ y: number; x: number; tip: number; look: number; far: number; /** the child has the front car alone */ alone?: boolean;
}
export class TrackRide implements ParkRide {
  done = false; readonly track: RideTrack; readonly group = new THREE.Group(); private p = new THREE.Vector3(); fast = 14; /** hears the big moments: 'top', 'drop', 'splash' */ onMoment: (m: string) => void = () => {};
  /** leaning, -1 left .. 1 right, and hands in the air 0..1 */ lean = 0; up = 0; stars: Stars | null = null; private fires: Fire[] = []; private q = new THREE.Quaternion(); private roll = new THREE.Quaternion(); private S = new THREE.Vector3();
  constructor(parent: THREE.Object3D, public name: string, public verb: string, public at: THREE.Vector3, public out: THREE.Vector3, private o: TrackSpec, private rows: number[], private look: number, private sit: Sit | null = null) { parent.add(this.group); this.track = new RideTrack(this.group, o); this.track.onHome = () => { if (this.track.kid) this.done = true; };
    this.run = new Run(name.toLowerCase().replace(/ /g, '-'), name, this.track, together); this.run.at.copy(at); this.run.where = (n, q) => { this.seatOf(n, q); return this.seen; }; }
  moment(name: string, m = name, off = 0) { this.track.events.push({ i: this.track.at(name) + off, f: () => { if (this.track.kid) this.onMoment(m); } }); return this; }
  /** rockets that burn while the train is shot off: where they sit on a car (0 is the front one), how wide, how long */
  burners(l: [number, number, number, number, number, number][]) { for (const [c, x, y, z, r, len] of l) { const f = makeFire(r, len, true); f.g.position.set(x, y, z); this.o.cars[c].add(f.g); this.fires.push(f); } return this; }
  // ---------- seats: 0 is the front car's own, 1 is beside it (or the car behind, where the front one has one seat only) ----------
  readonly run: Run; private get back() { const o = this.o; return this.run.seat === 1 && this.sit?.alone ? o.gap + (o.lead ?? 0) : 0; } private get side() { return this.run.seat === 1 && !this.sit?.alone ? -1 : 1; }
  ready() {
    const T = this.track, r = this.run; if (T.home) { if (!T.held) r.change(() => T.call()); return true; }
    if (!T.called) r.change(() => { if (r.friend) T.called = true; else T.call(); }); return false;
  }
  begin() { this.done = false; this.gone = false; this.lean = this.up = 0; this.stars?.reset(); if (this.stars) this.stars.flip = this.side; this.track.kid = true; }
  private gone = false;
  /** where seat n is, without leaning */
  seatOf(n: number, o: { p: THREE.Vector3; h: number; q: THREE.Quaternion | null }) {
    const T = this.track, w = this.sit, s = this.o.seat, k = n && w?.alone ? 1 : 0, q = (o.q ??= new THREE.Quaternion()); if (k) T.spot({ p: o.p, q }, w!.xs[0], s.y, this.rows[0], 1); else T.spot({ p: o.p, q }, n ? -s.x : s.x, s.y, s.z);
    o.h = T.facing; if (w) q.multiply(this.turned.setFromAxisAngle(X, w.turn(T.s - (k ? this.o.gap + (this.o.lead ?? 0) : 0))));
  }
  private turned = new THREE.Quaternion(); private own = { p: new THREE.Vector3(), h: 0, q: new THREE.Quaternion() as THREE.Quaternion | null };
  seat(o: Seat) {
    const w = this.sit, c = this.own; this.seatOf(Math.max(0, this.run.seat), c); o.p.copy(c.p); o.h = c.h; o.q = this.q.copy(c.q!); if (w) o.pose = this.pose; if (!this.stars || !this.track.running) return;
    const car = this.o.cars[this.back ? 1 : 0].quaternion; o.p.add(this.S.set(-this.lean * 0.5, this.up * 0.34 - Math.abs(this.lean) * 0.06, 0).applyQuaternion(car));
    this.q.copy(car).multiply(this.roll.setFromAxisAngle(this.S.set(0, 0, 1), this.lean * 0.5)); if (w) this.q.multiply(this.roll.setFromAxisAngle(X, w.turn(this.track.s - this.back)));
  }
  view(): View { const T = this.track, w = this.sit, k = this.back ? 1 : 0, n = this.run.seat === 1; if (n) { this.seatOf(1, this.own); this.vq.copy(this.o.cars[k].quaternion); } return { p: n ? this.own.p : T.seat, h: T.facing, v: T.speed, far: 0, q: n ? this.vq : T.q, fast: THREE.MathUtils.clamp((T.speed - this.fast) / 42, 0, 1), rail: this.rail, tip: w?.tip, turn: w ? w.look * this.side : undefined }; }
  private seen = true; private vq = new THREE.Quaternion();
  private rail = (b: number) => { const w = this.sit; return w ? this.track.behind(Math.min(b, w.far) + this.back, w.y, w.x * this.side) : this.track.behind(b); }; private pose = (kid: any, t: number) => this.sit!.pose(kid, t, this.up);
  step(dt: number, on: boolean, hands: Hands, near = true) {
    const T = this.track, r = this.run, was = T.s, going = T.running; T.kid = on; const e = Math.min(1, dt * 11); this.lean += ((on && hands ? THREE.MathUtils.clamp(hands.x * 1.3, -1, 1) : 0) - this.lean) * e; this.up += ((on && hands?.push ? 1 : 0) - this.up) * e;
    this.seen = near; r.step(!near); if (near) T.place(); if (T.water) T.water.offset.y -= dt * 0.55; if (!on) return;
    if (T.running) this.gone = true; else if (this.gone) this.done = true; else if (!T.held) r.change(() => T.call()); else if (r.leave(hands.push)) r.change(() => T.start());
    if (T.running) { const n = Math.max(0, r.seat), push = hands.push ? 1 : 0; r.press(T.push[n] === push, () => { T.push[n] = push; }); if (this.stars && going) this.stars.pass(was, T.s, this.lean, this.up); }
  }
  /** the child gets out: nobody holds the button any more */ leftBy(n: number) { const T = this.track; if (T.push[n]) this.run.change(() => { T.push[n] = 0; }); if (T.held && !this.run.coming) this.run.change(() => T.free()); }
  draw(dt: number, r: Riders) {
    const kid = [this.run.sits(0), this.run.sits(1)];
    if (this.sit) { const w = this.sit, o = this.o, Q = this.dq; o.cars.forEach((c, i) => { const a = w.turn(this.track.s - i * o.gap - (i ? o.lead ?? 0 : 0)); if (w.flips) w.flips[i].rotation.x = a; Q.copy(c.quaternion).multiply(this.roll.setFromAxisAngle(this.S.set(1, 0, 0), a)); this.rows.forEach((z, j) => w.xs.forEach((x, n) => { if (w.alone ? !i || i === 1 && !j && !n && kid[1] : !i && !j && kid[n]) return; r.ride(this.look + i * 3 + j * 2 + n, this.p.set(0, -w.feet, 0).applyQuaternion(Q).add(this.S.set(x, o.seat.y, z).applyQuaternion(c.quaternion)).add(c.position), Q, 0.78); })); }); } else
    this.o.cars.forEach((c, i) => this.rows.forEach((z, j) => { for (const s of [-0.42, 0.42]) { if (!i && !j && (s < 0 || kid[1])) continue; r.ride(this.look + i * 3 + j * 2 + (s > 0 ? 1 : 0), this.p.set(s, 0.62, z).applyQuaternion(c.quaternion).add(c.position), c.quaternion, 0.78); } }));
    if (this.stars) { this.stars.seat = this.run.seat === 1 ? this.own.p : null; this.stars.draw(dt, this.track.kid && this.track.running); } if (this.fires.length) { this.heat += ((this.track.burning ? 0.8 + this.track.boost * 0.5 : 0) - this.heat) * Math.min(1, dt * 7); if (this.heat < 0.01) this.heat = 0; if (this.heat) tickFire(dt); for (const f of this.fires) f.set(this.heat); }
  }
  private dq = new THREE.Quaternion();
  private heat = 0;
}

/** A little station: a roof on posts over the track, gates, and a sign with the ride's name. `face`: the way the crowd comes from. */
export function station(parent: THREE.Object3D, k: ParkTools, x: number, z: number, alongX: boolean, side: number, len: number, text: string, bg: string, fg: string, roof: number, big = { half: 2.6, roof: 5.5 }) {
  const w = big.half, H = big.roof, top = H - 5.5;
  const f = new Kit(), b = new Kit(true), ry = alongX ? 0 : Math.PI / 2; f.origin(x, PAVE, z, ry); b.origin(x, PAVE, z, ry);
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) f.cyl(0.18, 0.22, H - 0.1, 0xe2d3b4, i * len * 0.45, H / 2 - 0.05, s * w, {}, 10); f.box(len + 1.5, 0.3, w * 2 + 1.4, roof, 0, H, 0); for (const s of [-1, 1]) { f.box(len + 1.9, 0.6, 0.25, 0xffc928, 0, H - 0.1, s * (w + 0.8)); for (let i = 0; i <= len; i++) b.ball(0.18, [0xff5ca8, 0xffc928, 0x5ce1e6, 0x5cffb0][i % 4], i - len / 2, H - 0.45, s * (w + 0.85)); }
  for (let i = 0; i < 9; i++) f.cone(0.9, 1.5, i % 2 ? 0xe2d3b4 : roof, -len / 2 + (i + 0.5) * (len / 9), H + 0.8, 0, {}, 4); for (const s of [-1, 1]) f.box(len, 0.1, 0.1, 0xffc928, 0, 1.0, s * (w - 0.85)).box(len, 0.1, 0.1, 0xffc928, 0, 0.55, s * (w - 0.85)); f.box(len + 3, 0.08, w * 2 + 3.8, 0xd8cff0, 0, 0.02, 0); shine(f.mesh(parent, { roughness: 0.6 }), 0.5); b.mesh(parent).material = bulbs.m;
  const t = signTex(text, bg, fg, 1024, 200), sg = new THREE.Mesh(new THREE.BoxGeometry(11, 2.2, 0.3), [0, 0, 0, 0, 1, 1].map((i) => i ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }) : new THREE.MeshStandardMaterial({ color: 0xffc928 }))); sg.position.set(x + (alongX ? 0 : side * (w + 0.9)), PAVE + 8 + top, z + (alongX ? side * (w + 0.9) : 0)); sg.rotation.y = ry; sg.castShadow = true; parent.add(sg);
  k.solid(x, 0.7, z, len / 2, 0.7, 1.3, ry); return (sg.material as THREE.MeshStandardMaterial[]).slice(4);
}

export function buildCoasters(parent: THREE.Object3D, k: ParkTools, glow: (m: THREE.MeshStandardMaterial, v: number) => void) {
  const sign = (l: THREE.MeshStandardMaterial[]) => l.forEach((m) => glow(m, 1.3)), street = (x: number, z: number) => Math.abs(x + 1760) < 8 && z > -430 && z < -140 || Math.abs(z + 290) < 9;
  const A = new TrackRide(parent, 'SKY SCREAMER', 'Ride SKY SCREAMER', V(-1690, PAVE, -436.2), V(-1690, PAVE, -433.5), { lay: screamer(), look: { rail: 0xff3d6e, spine: 0x5b2bd6, post: 0xcfcbe2, tie: 0xffc928 }, ground: () => LAND, loops: ['loop'], rolls: [['spin', 1], ['roll', 1]], pulls: [['home', 'lift', 6], ['lift', 'coast', 66, 15], ['top', 'edge', 17, 12], ['edge', 'tip', 4.5, 16], ['low', 'dry', 43, 26], ['roll1', 'mid', 21, 9]], every: 20, tall: 90, clear: (x, z) => Math.abs(z + 440) > 4 || x < -1712, cars: [0, 1, 2, 3].map((i) => rocket(i, 3)), gap: 3.6, seat: V(-0.42, 1.12, 0.55), drag: 0.00036, low: 11, top: 98 }, [0.55, -0.85], 0)
    .moment('lift', '3', -19).moment('lift', '2', -13).moment('lift', '1', -7).moment('lift', 'go').moment('up', 'sky', 170).moment('top', 'top', 24).moment('edge').moment('dive', 'drop', -14).moment('low').moment('loop').moment('roll').burners([[0, 1.38, 0.5, -1.1, 0.46, 5.4], [0, -1.38, 0.5, -1.1, 0.46, 5.4], [3, 0, 0.5, -2.4, 0.9, 8]]);
  { const T = A.track, t = T.at; A.stars = new Stars(A.group, T, [[0, t('lift') + 60], [t('edge') - 12, t('dive') + 40], [t('pull') + 40, t('dry') + 6], [t('brake') - 10, T.length]]); }
  sign(station(parent, k, -1687, -440, true, 1, 24, 'SKY SCREAMER', '#5b2bd6', '#ffe14d', 0xff3d6e));
  const B = new TrackRide(parent, 'LOOPY LIZARD', 'Ride LOOPY LIZARD', V(-1861, PAVE, -398.2), V(-1861, PAVE, -395.4), { lay: lizard(), look: { rail: 0xffc928, spine: 0x2f9e55, post: 0x9be15d, tie: 0xff8a3c }, ground: () => LAND, loops: ['loop', 'loop2', 'loop3'], rolls: [['roll', 1], ['roll2', 1]], pulls: [['home', 'go', 6], ['go', 'gone', 36, 20], ['maw', 'tail', 17, 13], ['tail', 'hat', 43, 34], ['flat', 'hills', 31, 17], ['roll1', 'brake', 17, 4]], every: 15, cars: [0, 1, 2].map((i) => reptile(i, 2)), gap: 3.3, seat: V(-0.42, 1.12, 0.5), drag: 0.0005, low: 12, top: 48 }, [0.5, -0.75], 7)
    .moment('go', '3', -19).moment('go', '2', -13).moment('go', '1', -7).moment('go').moment('loop').moment('maw', 'yum', -14).moment('tail', 'toot', -2).moment('hat1', 'over').moment('roll2').moment('hills', 'wee').moment('loop3').moment('loop2').moment('roll');
  B.stars = new Stars(B.group, B.track, [[0, B.track.at('go') + 40], [B.track.at('tail') - 16, B.track.at('hat')], [B.track.at('brake') - 14, B.track.length]]);
  sign(station(parent, k, -1861, -402, true, 1, 20, 'LOOPY LIZARD', '#2f9e55', '#ffe14d', 0x58c86a));
  const C = new TrackRide(parent, 'MOUNTAIN MINER', 'Ride MOUNTAIN MINER', V(-1802, PAVE, -158), V(-1799.6, PAVE, -158), { lay: miner(), look: { rail: 0x9aa3bd, spine: 0x8a5a33, post: 0x8a5a33, tie: 0x6b4526 }, ground: peakAt, gaps: [['gap', 'gap1']], pulls: [['home', 'lift', 6], ['lift', 'top', 27, 13], ['cave', 'out', 23, 4]], every: 9, clear: (x, z) => !street(x, z), cars: [0, 1, 2, 3].map(cart), gap: 3.1, seat: V(-0.42, 1.12, 0.45), drag: 0.0009, low: 13, top: 34 }, [0.45, -0.75], 3)
    .moment('lift', '3', -13.5).moment('lift', '2', -9).moment('lift', '1', -4.5).moment('lift', 'boom').moment('top').moment('cave').moment('out').moment('gap', 'uhoh', -26).moment('gap', 'jump', -1).moment('gap1', 'landed', 3);
  C.stars = new Stars(C.group, C.track, [[0, C.track.at('lift') + 40], [C.track.at('cave') - 16, C.track.at('cave') + 8], [C.track.at('out') - 6, C.track.at('out') + 14], [C.track.at('gap') - 8, C.track.at('gap1') + 8], [C.track.at('brake') - 14, C.track.length]]);
  sign(station(parent, k, -1806, -158, false, 1, 20, 'MOUNTAIN MINER', '#6b4526', '#ffe14d', 0xb07a4a));
  const D = new TrackRide(parent, 'SPLASH LOGS', 'Ride SPLASH LOGS', V(-1751, PAVE, -158), V(-1753.4, PAVE, -158), { lay: logs(), look: { rail: 0xb07a4a, spine: 0x8a5a33, post: 0xa56a3c, tie: 0x8a5a33, flume: true }, ground: () => LAND, pulls: [['home', 'lift', 4.5, 4], ['lift', 'high', 9, 6], ['lift2', 'top', 9, 6], ['splash', 'calm', 6, 13], ['calm', 'end', 7, 6]], every: 9, cars: [log()], gap: 6, seat: V(-0.36, 1.2, 0.7), drag: 0.002, low: 6.5, top: 26 }, [0.7, -0.9], 5)
    .moment('high').moment('dip').moment('mid', 'plop').moment('top').moment('drop').moment('splash');
  sign(station(parent, k, -1747, -158, false, -1, 20, 'SPLASH LOGS', '#2a7fc9', '#ffffff', 0x3d9be0));
  for (const r of [A, B, C, D]) for (const m of r.track.neon) glow(m, 1.1);
  return { screamer: A, lizard: B, miner: C, logs: D };
}
