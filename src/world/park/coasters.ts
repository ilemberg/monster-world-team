// The four big track rides: SKY SCREAMER (climbs higher than anything and falls), LOOPY LIZARD
// (shot out of the station into loops and a twist), MOUNTAIN MINER (winds round a mountain and
// dives through its caves) and SPLASH LOGS (a boat ride with one huge splash at the end).
import * as THREE from 'three';
import { Kit, signTex } from '../kit';
import { Layout, RideTrack, type TrackSpec } from './track';
import { LAND, PAVE, bulbs, shine, type ParkRide, type ParkTools, type Riders, type Seat, type View } from './ride';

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
export function screamer() {
  const l = new Layout(), z = -440;
  l.mark('home').go([-1664, 0.95, z], [-1676, 0.95, z], [-1690, 0.95, z], [-1704, 0.95, z]).mark('lift').go([-1716, 1.8, z], [-1734, 13, z], [-1760, 42, z], [-1790, 80, z], [-1818, 118, z], [-1838, 146, z - 1], [-1849, 158, z - 2]).mark('top').go([-1858, 163, z - 3], [-1866, 163.5, z - 4])
    .mark('drop').go([-1873, 157, z - 5], [-1877, 142, z - 6], [-1879, 112, z - 7], [-1881, 76, z - 8], [-1885, 44, z - 10], [-1895, 20, z - 13], [-1912, 7, z - 17]).mark('low').go([-1934, 4, z - 24], [-1960, 11, z - 35], [-1984, 27, z - 54], [-1994, 42, z - 80], [-1982, 52, z - 106], [-1954, 50, z - 121], [-1922, 36, z - 124], [-1892, 18, z - 122])
    .go([-1862, 12, z - 119], [-1834, 28, z - 117], [-1806, 38, z - 116], [-1780, 27, z - 115], [-1758, 10, z - 114]).loop('loop', -1736, 6, z - 112, Math.PI / 2, 21, -7)
    .go([-1712, 7, z - 104], [-1688, 12, z - 101], [-1664, 20, z - 92], [-1650, 26, z - 72], [-1654, 27, z - 50], [-1674, 23, z - 36], [-1700, 19, z - 32]).mark('roll').go([-1722, 19, z - 34], [-1748, 22, z - 38], [-1772, 22, z - 42]).mark('roll1').go([-1795, 20, z - 47], [-1811, 17.5, z - 62], [-1804, 15, z - 80], [-1780, 13, z - 87], [-1750, 11, z - 83], [-1722, 9, z - 73], [-1694, 8, z - 66]).mark('mid')
    .go([-1668, 7, z - 60], [-1644, 6, z - 48], [-1630, 5, z - 28], [-1630, 3.4, z - 10]).mark('brake').go([-1638, 1.6, z - 1.5], [-1650, 0.95, z]);
  return l;
}
export function lizard() {
  const l = new Layout(), z = -402;
  l.mark('home').go([-1848, 0.95, z], [-1860, 0.95, z], [-1874, 0.95, z]).mark('go').go([-1888, 0.95, z], [-1912, 1.4, z], [-1938, 2.4, z]).mark('gone').loop('loop', -1960, 3, z, -Math.PI / 2, 14, 7)
    .go([-1980, 4, z + 7], [-2000, 10, z + 10], [-2020, 19, z + 19], [-2032, 26, z + 37], [-2026, 28, z + 56], [-2006, 22, z + 65], [-1986, 12, z + 66]).loop('loop2', -1967, 6.5, z + 66, Math.PI / 2, 11, -6)
    .go([-1950, 7, z + 71], [-1934, 10, z + 70]).mark('roll').go([-1918, 14, z + 65], [-1900, 16, z + 59], [-1884, 16, z + 54]).mark('roll1').go([-1868, 15, z + 51], [-1851, 14, z + 43], [-1842, 13, z + 29], [-1846, 11, z + 15], [-1860, 10, z + 8], [-1878, 11, z + 9], [-1894, 11, z + 18], [-1901, 10, z + 31], [-1891, 8, z + 42], [-1872, 6.5, z + 42], [-1852, 5, z + 35])
    .go([-1834, 4, z + 24]).mark('brake').go([-1825, 2.8, z + 11], [-1828, 1.4, z + 2], [-1838, 0.95, z]);
  return l;
}
export function miner() {
  const l = new Layout(), A = Math.PI / 2; // the station is on the east side, heading north, so the train goes round to the left: smaller to bigger angle
  l.mark('home').go([-1806, 0.95, -146], [-1806, 0.95, -158], [-1806, 0.95, -170]).mark('lift').go([-1807, 1.4, -184], [-1814, 4.5, -202]);
  const from = A + 0.62, N = 15, turns = 1.18; let y = 6;
  for (let i = 1; i <= N; i++) { const t = i / N, a = from + t * turns * TAU, r = 74 - 49 * t; let m = -9; for (let q = -3; q <= 3; q++) m = Math.max(m, peakAt(PEAK.x + Math.sin(a) * (r + q), PEAK.z + Math.cos(a) * (r + q))); y = Math.max(y + 1.5, m + 3.2); l.go(polar(a, r, y)); }
  l.mark('top'); const a1 = from + turns * TAU; l.go(polar(a1 + 0.62, 24, y + 2), polar(a1 + 1.25, 27.5, y - 1.5)); // over the shoulder, then into the mountain
  const d = a1 + 2.0, ix = Math.sin(d), iz = Math.cos(d); l.go(polar(d - 0.12, 33, y - 11));
  const px = -iz, pz = ix, s0 = V(PEAK.x + ix * 31, y - 19, PEAK.z + iz * 31); // the first cave: swinging round inside the rock and out the far side
  l.mark('cave').go([s0.x + px * -7, s0.y, s0.z + pz * -7], [PEAK.x + ix * 14 - px * 10, y - 24, PEAK.z + iz * 14 - pz * 10], [PEAK.x - ix * 8 - px * 9, y - 29, PEAK.z - iz * 8 - pz * 9], [PEAK.x - ix * 31 - px * 4, y - 33, PEAK.z - iz * 31 - pz * 4]).mark('out');
  const b = d + Math.PI; let end = A - 0.62; while (end < b + 4) end += TAU; // down round the foot of the mountain, over little hills, to the station again
  l.go(polar(b + 0.02, 47, y - 35));
  for (const [t, r, h] of [[0.05, 57, 10.5], [0.16, 57, 13], [0.28, 57, 10], [0.4, 61, 5.6], [0.5, 68, 4.6], [0.6, 71, 9.5], [0.7, 73, 4], [0.8, 75, 8], [0.9, 77, 4.6]]) { const a = b + t * (end - b), m = Math.max(...[-3, 0, 3].map((q) => peakAt(PEAK.x + Math.sin(a) * (r + q), PEAK.z + Math.cos(a) * (r + q)))); l.go(polar(a, r, Math.max(m + 2.6, h))); }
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
  if (!i) { k.ball(0.98, 0xff3d6e, 0, 0.5, 1.6, { sy: 0.66, sz: 1.7 }).cone(0.3, 0.9, 0xffc928, 0, 0.5, 3.5, { rx: Math.PI / 2 }); for (const s of [-1, 1]) k.ball(0.34, 0xffffff, s * 0.45, 0.98, 2.2).ball(0.16, 0x1b1b2f, s * 0.45, 1.0, 2.5).cone(0.18, 0.7, 0xffc928, s * 0.6, 1.35, 1.6, { rz: -s * 0.4 }); for (let q = -2; q <= 2; q++) k.cone(0.11, 0.3, 0xffffff, q * 0.24, 0.18, 2.95 - Math.abs(q) * 0.12, { rx: Math.PI }); }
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
export class TrackRide implements ParkRide {
  done = false; readonly track: RideTrack; readonly group = new THREE.Group(); private p = new THREE.Vector3(); fast = 14; /** hears the big moments: 'top', 'drop', 'splash' */ onMoment: (m: string) => void = () => {};
  constructor(parent: THREE.Object3D, public name: string, public verb: string, public at: THREE.Vector3, public out: THREE.Vector3, private o: TrackSpec, private rows: number[], private look: number) { parent.add(this.group); this.track = new RideTrack(this.group, o); this.track.onHome = () => { if (this.track.kid) this.done = true; }; }
  moment(name: string, m = name) { this.track.events.push({ i: this.track.at(name), f: () => { if (this.track.kid) this.onMoment(m); } }); return this; }
  ready() { this.track.call(); return this.track.home; }
  begin() { this.done = false; this.track.kid = true; this.track.start(); }
  seat(o: Seat) { o.p.copy(this.track.seat); o.h = this.track.facing; o.q = this.track.q; }
  view(): View { return { p: this.track.seat, h: this.track.facing, v: this.track.speed, far: 0, q: this.track.q, fast: THREE.MathUtils.clamp((this.track.speed - this.fast) / 42, 0, 1) }; }
  step(dt: number, on: boolean) { this.track.kid = on; this.track.step(dt, !on); if (this.track.water) this.track.water.offset.y -= dt * 0.55; }
  draw(_dt: number, r: Riders) { this.o.cars.forEach((c, i) => this.rows.forEach((z, j) => { for (const s of [-0.42, 0.42]) { if (!i && !j && s < 0) continue; r.ride(this.look + i * 3 + j * 2 + (s > 0 ? 1 : 0), this.p.set(s, 0.62, z).applyQuaternion(c.quaternion).add(c.position), c.quaternion, 0.78); } })); }
}

/** A little station: a roof on posts over the track, gates, and a sign with the ride's name. `face`: the way the crowd comes from. */
function station(parent: THREE.Object3D, k: ParkTools, x: number, z: number, alongX: boolean, side: number, len: number, text: string, bg: string, fg: string, roof: number) {
  const f = new Kit(), b = new Kit(true), ry = alongX ? 0 : Math.PI / 2; f.origin(x, PAVE, z, ry); b.origin(x, PAVE, z, ry);
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) f.cyl(0.18, 0.22, 5.4, 0xe2d3b4, i * len * 0.45, 2.7, s * 2.6, {}, 10); f.box(len + 1.5, 0.3, 6.6, roof, 0, 5.5, 0); for (const s of [-1, 1]) { f.box(len + 1.9, 0.6, 0.25, 0xffc928, 0, 5.4, s * 3.4); for (let i = 0; i <= len; i++) b.ball(0.18, [0xff5ca8, 0xffc928, 0x5ce1e6, 0x5cffb0][i % 4], i - len / 2, 5.05, s * 3.45); }
  for (let i = 0; i < 9; i++) f.cone(0.9, 1.5, i % 2 ? 0xe2d3b4 : roof, -len / 2 + (i + 0.5) * (len / 9), 6.3, 0, {}, 4); for (const s of [-1, 1]) f.box(len, 0.1, 0.1, 0xffc928, 0, 1.0, s * 1.75).box(len, 0.1, 0.1, 0xffc928, 0, 0.55, s * 1.75); f.box(len + 3, 0.08, 9, 0xd8cff0, 0, 0.02, 0); shine(f.mesh(parent, { roughness: 0.6 }), 0.5); b.mesh(parent).material = bulbs.m;
  const t = signTex(text, bg, fg, 1024, 200), sg = new THREE.Mesh(new THREE.BoxGeometry(11, 2.2, 0.3), [0, 0, 0, 0, 1, 1].map((i) => i ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }) : new THREE.MeshStandardMaterial({ color: 0xffc928 }))); sg.position.set(x + (alongX ? 0 : side * 3.5), PAVE + 8, z + (alongX ? side * 3.5 : 0)); sg.rotation.y = ry; sg.castShadow = true; parent.add(sg);
  k.solid(x, 0.7, z, len / 2, 0.7, 1.3, ry); return (sg.material as THREE.MeshStandardMaterial[]).slice(4);
}

export function buildCoasters(parent: THREE.Object3D, k: ParkTools, glow: (m: THREE.MeshStandardMaterial, v: number) => void) {
  const sign = (l: THREE.MeshStandardMaterial[]) => l.forEach((m) => glow(m, 1.3)), street = (x: number, z: number) => Math.abs(x + 1760) < 8 && z > -430 && z < -140 || Math.abs(z + 290) < 9;
  const A = new TrackRide(parent, 'SKY SCREAMER', 'Ride SKY SCREAMER', V(-1690, PAVE, -436.2), V(-1690, PAVE, -433.5), { lay: screamer(), look: { rail: 0xff3d6e, spine: 0x5b2bd6, post: 0xcfcbe2, tie: 0xffc928 }, ground: () => LAND, loops: ['loop'], rolls: [['roll', 1]], pulls: [['home', 'lift', 6], ['lift', 'top', 24, 6], ['top', 'drop', 5, 14], ['roll1', 'mid', 21, 9]], every: 20, clear: (x, z) => Math.abs(z + 440) > 4 || x < -1712, cars: [0, 1, 2, 3].map((i) => rocket(i, 3)), gap: 3.6, seat: V(-0.42, 1.12, 0.55), drag: 0.00042, low: 11, top: 62 }, [0.55, -0.85], 0)
    .moment('top').moment('drop').moment('low').moment('loop').moment('roll');
  sign(station(parent, k, -1687, -440, true, 1, 24, 'SKY SCREAMER', '#5b2bd6', '#ffe14d', 0xff3d6e));
  const B = new TrackRide(parent, 'LOOPY LIZARD', 'Ride LOOPY LIZARD', V(-1861, PAVE, -398.2), V(-1861, PAVE, -395.4), { lay: lizard(), look: { rail: 0xffc928, spine: 0x2f9e55, post: 0x9be15d, tie: 0xff8a3c }, ground: () => LAND, loops: ['loop', 'loop2'], rolls: [['roll', 1]], pulls: [['home', 'go', 6], ['go', 'gone', 31, 17], ['roll1', 'brake', 15, 3]], every: 15, cars: [0, 1, 2].map((i) => reptile(i, 2)), gap: 3.3, seat: V(-0.42, 1.12, 0.5), drag: 0.0005, low: 12, top: 40 }, [0.5, -0.75], 7)
    .moment('go').moment('loop').moment('loop2').moment('roll');
  sign(station(parent, k, -1861, -402, true, 1, 20, 'LOOPY LIZARD', '#2f9e55', '#ffe14d', 0x58c86a));
  const C = new TrackRide(parent, 'MOUNTAIN MINER', 'Ride MOUNTAIN MINER', V(-1802, PAVE, -158), V(-1799.6, PAVE, -158), { lay: miner(), look: { rail: 0x9aa3bd, spine: 0x8a5a33, post: 0x8a5a33, tie: 0x6b4526 }, ground: peakAt, pulls: [['home', 'lift', 6], ['lift', 'top', 20, 6]], every: 9, clear: (x, z) => !street(x, z), cars: [0, 1, 2, 3].map(cart), gap: 3.1, seat: V(-0.42, 1.12, 0.45), drag: 0.0009, low: 11, top: 30 }, [0.45, -0.75], 3)
    .moment('top').moment('cave').moment('out');
  sign(station(parent, k, -1806, -158, false, 1, 20, 'MOUNTAIN MINER', '#6b4526', '#ffe14d', 0xb07a4a));
  const D = new TrackRide(parent, 'SPLASH LOGS', 'Ride SPLASH LOGS', V(-1751, PAVE, -158), V(-1753.4, PAVE, -158), { lay: logs(), look: { rail: 0xb07a4a, spine: 0x8a5a33, post: 0xa56a3c, tie: 0x8a5a33, flume: true }, ground: () => LAND, pulls: [['home', 'lift', 4.5, 4], ['lift', 'high', 9, 6], ['lift2', 'top', 9, 6], ['splash', 'calm', 6, 13], ['calm', 'end', 7, 6]], every: 9, cars: [log()], gap: 6, seat: V(-0.36, 1.2, 0.7), drag: 0.002, low: 6.5, top: 26 }, [0.7, -0.9], 5)
    .moment('high').moment('dip').moment('mid', 'plop').moment('top').moment('drop').moment('splash');
  sign(station(parent, k, -1747, -158, false, -1, 20, 'SPLASH LOGS', '#2a7fc9', '#ffffff', 0x3d9be0));
  for (const r of [A, B, C, D]) for (const m of r.track.neon) glow(m, 1.1);
  return { screamer: A, lizard: B, miner: C, logs: D };
}
