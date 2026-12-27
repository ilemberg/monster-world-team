// Something to ride at every place outside the town (ilya, 2026-12-23): each place where the child
// arrives (a train stop, a pier, a gate) has a round sign with a wheel, and next to it what fits
// there: quad bikes and jeeps in the wild, on the sand and on the islands, snowmobiles on the snow,
// e-scooters where the paths are smooth. Every island's pier has a speedboat and a jet ski too.
// A new place: give it a line in SPOTS (and in WATER). Where exactly each thing stands is worked out
// when the game starts: the nearest flat, free piece of ground.
// Also here: racks for the big places that are rooms of their own (`rack`).
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { Kit } from './kit';
import { fuse } from './fuse';
import { dockModel } from './rideModel';
import { makeRide, type Parked, type Rides, type Stand } from './rides';
import { partsOf, type Car } from './cars';
import type { CarLook } from './carLook';
import { RUN_LINE, RUN_TOP } from './pisteLine';
import { PARTY, SKI_BASE, SKI_TOP, FUN_GATE } from './terrain';
import { RANCH } from './terrain';
import { ISLE } from './islandShape';
import { ROBO, LIBR } from './isles/shape';
import { BOX, RUN } from './isles/robo/plan';
import { RACE } from './isles/race/plan';
import { DINO } from './isles/dino/plan';
import { BIG, HUT } from './isles/dino/big/plan';
import { GIANT } from './isles/giant/plan';
import { ZOO } from './zoo/site';
import { BASE } from './spaceBase';
import { GREEN } from './drake/shape';
import { PLACES } from './year/sites';

type World = InstanceType<R['World']>;
/** 'dock' = a rack with three e-scooters */
type What = Stand | 'dock' | CarLook;
interface Spot { /** the middle of the row, where the sign stands */ x: number; z: number; /** which way they all face (0 = south) */ yaw: number; go: What[]; /** gone with its island */ gone?: 'volcano' }
const P = Math.PI;
const jeep = (o: Partial<CarLook> = {}): CarLook => ({ style: 'jeep', acc: 1, paint: 'green', ...o });

export const SPOTS: Spot[] = [
  // the wild lands: train stops, the mountain cave, the lake, the ranch
  { x: -551, z: -266, yaw: P, go: ['quad', jeep({ paint: 'orange', top: 'horns' }), 'quad'] },
  { x: -604, z: 292, yaw: 0, go: ['quad', jeep({ pattern: 'zebra', paint: 'yellow' }), 'quad'] },
  { x: -728, z: -284, yaw: -P / 2, go: ['quad', 'quad'] }, { x: -447, z: 392, yaw: 0, go: ['quad', 'bike'] },
  { x: RANCH.x + 41, z: RANCH.z + 19, yaw: P / 2, go: [{ style: 'pickup', acc: 0, paint: 'red', horn: 'moo' }, 'quad'] },
  // the ski hill, below and on top
  { x: SKI_BASE.x + 2, z: SKI_BASE.z + 15, yaw: P, go: ['sled', 'sled', 'sled'] }, { x: SKI_TOP.x - 8, z: SKI_TOP.z - 1, yaw: 0, go: ['sled', 'sled'] }, { x: RUN_TOP.x - 8, z: RUN_TOP.z + 6, yaw: RUN_LINE[0].yaw, go: ['sled', 'sled'] },
  // the fun park is big: at the stop, at the gate and at the ends of its streets
  { x: -1479, z: -321, yaw: P / 2, go: ['dock', 'ebike'] }, { x: FUN_GATE.x + 17, z: FUN_GATE.z - 14, yaw: P, go: ['dock', 'bike'] }, { x: -1752, z: -272, yaw: P / 2, go: ['dock'] }, { x: -1754, z: -428, yaw: -P / 2, go: ['dock'] }, { x: -1752, z: -172, yaw: -P / 2, go: ['dock'] },
  // the desert: train stop, and the party's gate
  { x: -108, z: -520, yaw: P / 2, go: ['quad', { style: 'monster', acc: 1, paint: 'orange', pattern: 'flames' }, 'quad'] }, { x: PARTY.x + 16, z: PARTY.z + 62, yaw: P, go: ['quad', 'quad'] },
  // east of the town: airport, space base, zoo, dragon land
  { x: 272, z: -206, yaw: P / 2, go: ['dock', { style: 'van', acc: 2, paint: 'sky', pattern: 'stars' }] }, { x: 346, z: -238, yaw: P / 2, go: ['dock', 'quad'] },
  { x: BASE.x0 - 10, z: BASE.z + 13, yaw: -P / 2, go: ['moto', { style: 'sports', acc: 0, paint: 'chrome', pattern: 'galaxy', glow: 'blue', wings: 'wings', horn: 'beep' }] },
  { x: ZOO.x - 122, z: ZOO.z + 16, yaw: P / 2, go: ['dock', jeep({ pattern: 'zebra', paint: 'white', horn: 'roar' }), 'quad'] },
  { x: 592, z: -520, yaw: 2.2, go: ['quad', { style: 'jeep', acc: 2, paint: 'purple', pattern: 'scales', top: 'spikes', wings: 'wings', horn: 'roar' }, 'quad'] }, { x: GREEN.x - 22, z: GREEN.z + 20, yaw: 2.2, go: ['quad', 'quad'] },
  // the Ball Park
  { x: 247, z: 95.5, yaw: P, go: ['dock', 'bike', 'bike'] },
  // the beach
  { x: -78, z: 397, yaw: 0, go: ['quad', 'quad'] }, { x: 62, z: 394, yaw: 0, go: [jeep({ paint: 'pink', pattern: 'hearts', top: '' }), 'quad'] }, { x: 208, z: 394, yaw: 0, go: ['quad', 'quad'] }, { x: -176, z: 397, yaw: 0, go: ['quad', 'ebike'] },
  // the islands, where the piers end
  { x: ROBO.x - 13, z: ROBO.z - 101, yaw: 0, go: ['dock', 'ebike'] }, { x: ROBO.x + 14, z: ROBO.z - 99, yaw: 0, go: ['quad', { style: 'sports', acc: 1, paint: 'chrome', pattern: 'bolt', glow: 'blue', horn: 'beep' }] },
  { x: BOX.x + 50.4, z: BOX.z - 24.4, yaw: 0.8, go: ['dock', 'ebike'] }, { x: RUN.x - 28.8, z: RUN.z - 21.6, yaw: -2.5, go: ['dock', 'bike'] },
  { x: LIBR.x + 11, z: LIBR.z + 63, yaw: P, go: ['dock', 'bike', 'bike'] },
  { x: RACE.x - 14, z: RACE.z - 194, yaw: 0, go: ['moto', 'moto', 'quad'] },
  { x: DINO.x - 11, z: DINO.z + 103, yaw: P, go: ['quad', 'quad'] }, { x: DINO.x + 12, z: DINO.z + 103, yaw: P, go: [jeep({ pattern: 'zebra', top: 'spikes', horn: 'roar' }), jeep({ paint: 'yellow', pattern: 'scales', horn: 'roar' })] },
  { x: GIANT.x - 7, z: GIANT.z - 96, yaw: 0, go: ['quad', 'quad'] }, { x: GIANT.x + 14, z: GIANT.z - 95, yaw: 0, go: [jeep({ paint: 'mint', pattern: 'dots' }), 'ebike'] }, { x: GIANT.x + 80, z: GIANT.z + 20, yaw: 1.4, go: ['dock'] },
  { x: BIG.x + HUT.x + 14.5, z: BIG.z + HUT.z + 8.5, yaw: 1.2, go: ['quad', jeep({ pattern: 'zebra', paint: 'yellow', horn: 'roar' }), 'quad'] },
  { x: ISLE.x - 9, z: ISLE.z - 141, yaw: 0, go: ['quad', jeep({ paint: 'red', pattern: 'flames' }), 'quad'], gone: 'volcano' },
];
/** a speedboat and a jet ski beside each island's pier: [boat x, z, which way] [ski x, z], colours */
export const WATER: { boat: [number, number, number]; ski: [number, number]; c: [number, number]; gone?: 'volcano' }[] = [
  { boat: [76.2, 957, P], ski: [75.4, 967], c: [0x2b3350, 0x7af2ff] }, { boat: [1015.8, 693, 0], ski: [1015, 683], c: [0xa8323a, 0xffe9b0] },
  { boat: [1221.2, 834, P], ski: [1220.4, 844], c: [0x23242e, 0xffd23f] }, { boat: [1390.8, 700, 0], ski: [1390, 689], c: [0x1f6f78, 0xffd98a] },
  { boat: [570.2, 1296, P], ski: [569.6, 1286], c: [0x5a3fa8, 0xffe27a] },
  { boat: [624.8, 817, P], ski: [624.2, 826], c: [0xff5ca8, 0xffc928], gone: 'volcano' },
];

/** a pole with a round picture of a wheel, seen from far away, shining at night */
let signG: THREE.BufferGeometry[] | null = null; const signM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), glowM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
function sign() {
  if (!signG) {
    const k = new Kit(), l = new Kit(); k.cyl(0.07, 0.09, 3.0, 0x6d7690, 0, 1.5, 0).cyl(0.62, 0.62, 0.1, 0x2ec4b6, 0, 3.3, 0, { rx: P / 2 }, 30).cyl(0.24, 0.3, 0.12, 0x3a2f55, 0, 0.06, 0);
    l.add(new THREE.TorusGeometry(0.62, 0.05, 8, 34), 0x5cffb0, 0, 3.3, 0);
    for (const s of [-1, 1]) { k.add(new THREE.TorusGeometry(0.35, 0.1, 8, 26), 0x23202c, 0, 3.3, s * 0.07); l.cyl(0.12, 0.12, 0.03, 0xffe14d, 0, 3.3, s * 0.075, { rx: P / 2 }, 16); for (let i = 0; i < 3; i++) l.box(0.05, 0.56, 0.02, 0xffe14d, 0, 3.3, s * 0.07, { rz: (i / 3) * P }); }
    signG = [k.geo(), l.geo()];
  }
  const g = new THREE.Group(), a = new THREE.Mesh(signG[0], signM); a.castShadow = true; g.add(a, new THREE.Mesh(signG[1], glowM)); return g;
}

export interface GetaboutTools {
  RAPIER: R; world: World; rides: Rides;
  groundAt(x: number, z: number): number | null; /** water of any kind here? */ wet(x: number, z: number): boolean;
  newCar(look: CarLook, x: number, y: number, z: number, ry: number): Car; settle(c: Car): void;
  boats: { addBoat(x: number, z: number, yaw: number, color: number, trim: number): { g: THREE.Group; pos: THREE.Vector3; home: THREE.Vector3; driven: boolean }; addSki(x: number, z: number, yaw: number, color: number, trim: number): { g: THREE.Group; pos: THREE.Vector3; home: THREE.Vector3; driven: boolean } };
  /** the volcano island sank */ sunk(): boolean;
}
/** one thing of a row: how wide and how long (halves), and how to put it somewhere or take it away */
interface Piece { w: number; l: number; put(x: number, y: number, z: number, yaw: number): void; hide(): void }
const DEEP = -60;

export class Getabout {
  readonly group = new THREE.Group();
  private rows: { s: Spot; pieces: Piece[]; on: boolean }[] = []; private boats: { b: { g: THREE.Group; pos: THREE.Vector3; home: THREE.Vector3; driven: boolean }; gone?: 'volcano'; away: boolean }[] = [];
  private done = false; private sunk = false; /** round things that are not solid: first the stands of the holidays */ private taken: [number, number, number][] = Object.values(PLACES).map(([x, z, s = 1]) => [x, z, 5.4 * s]);
  /** where everything ended up (for tests) */ readonly placed: { what: string; x: number; y: number; z: number; off: number }[] = []; readonly failed: string[] = [];
  constructor(scene: THREE.Scene, private T: GetaboutTools) {
    this.group.name = 'getabout'; scene.add(this.group); let n = 0;
    for (const s of SPOTS) {
      const pieces: Piece[] = [], sg = sign(); sg.position.y = DEEP; this.group.add(sg); this.movers.push(sg);
      pieces.push({ w: 0.6, l: 0.6, put: (x, y, z, yaw) => { sg.position.set(x, y, z); sg.rotation.y = yaw; }, hide: () => { sg.position.y = DEEP; } });
      for (const g of s.go) {
        n++;
        if (typeof g === 'object') { const c = T.newCar(g, s.x, DEEP, s.z, s.yaw), h = partsOf(c).half; pieces.push({ w: h.x + 0.35, l: h.z + 0.3, put: (x, y, z, yaw) => { Object.assign(c.home, { x, y: y + 0.03, z, ry: yaw }); c.g.position.set(x, y + 0.03, z); c.g.rotation.set(0, yaw, 0); T.settle(c); }, hide: () => { if (!c.moved) { c.g.position.y = DEEP; T.settle(c); } } }); continue; }
        if (g === 'dock') {
          const d = dockModel(3); d.position.y = DEEP; this.group.add(d); this.movers.push(d); const q = [0, 1, 2].map((i) => this.ride('scooter', n + i, s));
          pieces.push({ w: 1.75, l: 1.0, put: (x, y, z, yaw) => { d.position.set(x, y + 0.02, z); d.rotation.y = yaw; q.forEach((p, i) => { const o = (i - 1) * 0.95; T.rides.settle(p, x + Math.cos(yaw) * o, y + 0.05, z - Math.sin(yaw) * o, yaw); }); }, hide: () => { d.position.y = DEEP; q.forEach((p) => T.rides.hide(p)); } }); continue;
        }
        const p = this.ride(g, n, s), big = g === 'quad' || g === 'sled'; pieces.push({ w: big ? 0.95 : 0.6, l: big ? 1.35 : 1.0, put: (x, y, z, yaw) => T.rides.settle(p, x, y, z, yaw), hide: () => T.rides.hide(p) });
      }
      this.rows.push({ s, pieces, on: false });
    }
    for (const w of WATER) { this.boats.push({ b: T.boats.addBoat(...w.boat, ...w.c), gone: w.gone, away: false }, { b: T.boats.addSki(...w.ski, w.boat[2], w.c[1], w.c[0]), gone: w.gone, away: false }); }
  }
  /** for the culler: the signs and racks (cars and rides are known already) */ readonly movers: THREE.Object3D[] = [];
  private ride(kind: Stand, n: number, s: Spot): Parked { const p = this.T.rides.add(kind, n, new THREE.Vector3(s.x, DEEP, s.z), s.yaw); p.spot = true; return p; }

  /** Flat, dry and nothing in the way? Gives the height of the ground. */
  private free(x: number, z: number, w: number, l: number, yaw: number, row: { x: number; z: number; w: number; l: number }[]): number | null {
    const T = this.T, c = Math.cos(yaw), s = Math.sin(yaw); let lo = 1e9, hi = -1e9;
    for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const px = x + c * a * w + s * b * l, pz = z - s * a * w + c * b * l, y = T.wet(px, pz) ? null : T.groundAt(px, pz); if (y == null || y < -0.9) return null;
      lo = Math.min(lo, y); hi = Math.max(hi, y); if (hi - lo > 0.2 + l * 0.22) return null;
    }
    if (this.taken.some(([tx, tz, r]) => Math.hypot(tx - x, tz - z) < r + Math.max(w, l * 0.8)) || row.some((o) => { const dx = o.x - x, dz = o.z - z; return Math.abs(dx * c - dz * s) < o.w + w + 0.25 && Math.abs(dx * s + dz * c) < o.l + l + 0.25; })) return null;
    const hit = T.world.intersectionWithShape({ x, y: hi + 1.05, z }, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, new T.RAPIER.Cuboid(w + 0.15, 0.85, l + 0.15));
    return hit ? null : (lo + hi) / 2;
  }
  private lay(r: { s: Spot; pieces: Piece[]; on: boolean }) {
    const { s, pieces } = r, c = Math.cos(s.yaw), q = Math.sin(s.yaw), total = pieces.reduce((a, p) => a + p.w * 2 + 1, -1), row: { x: number; z: number; w: number; l: number }[] = []; let at = -total / 2;
    pieces.forEach((p, i) => {
      const o = at + p.w; at += p.w * 2 + 1; const x0 = s.x + c * o, z0 = s.z - q * o; let ok = false;
      search: for (let ring = 0; ring < 14; ring++) for (let k = 0; k < (ring ? 8 + ring * 2 : 1); k++) {
        const a = (k / (8 + ring * 2)) * P * 2, x = x0 + Math.cos(a) * ring * 1.3, z = z0 + Math.sin(a) * ring * 1.3, y = this.free(x, z, p.w, p.l, s.yaw, row); if (y == null) continue;
        p.put(x, y, z, s.yaw); row.push({ x, z, w: p.w, l: p.l }); this.placed.push({ what: i ? (typeof s.go[i - 1] === 'object' ? (s.go[i - 1] as CarLook).style : s.go[i - 1] as string) : 'sign', x, y, z, off: ring * 1.3 }); ok = true; break search;
      }
      if (!ok) { p.hide(); this.failed.push(`${i ? JSON.stringify(s.go[i - 1]) : 'sign'} ${s.x},${s.z}`); }
    });
    for (const p of row) this.taken.push([p.x, p.z, Math.max(p.w, p.l * 0.8)]);
    r.on = true;
  }
  /** Once, as soon as the ground can be asked; after that only the volcano island can still sink (or be back after Start over). */
  update() {
    const sunk = this.T.sunk(); if (this.done && sunk === this.sunk) return; if (!this.done && this.T.groundAt(PARTY.x, PARTY.z + 40) == null) return;
    this.done = true; this.sunk = sunk;
    for (const r of this.rows) { const want = !(r.s.gone && sunk); if (want && !r.on) this.lay(r); else if (!want && r.on) { r.pieces.forEach((p) => p.hide()); r.on = false; } }
    for (const b of this.boats) { const want = !(b.gone && sunk); if (want === b.away && !b.b.driven) { b.away = !want; const y = want ? b.b.home.y + 80 : b.b.home.y - 80; b.b.home.y = y; b.b.pos.copy(b.b.home); } }
  }
}

/** A rack in a big place that is a room of its own (the underground, the bubble city, the moon): take one,
 *  and when the child gets off it is back on the rack. */
export function rack(root: THREE.Object3D, x: number, y: number, z: number, yaw: number, kinds: [Stand, number][], use: (at: THREE.Vector3, verb: string, go: () => void) => void, lend: (kind: Stand, color: number) => void) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; root.add(g); const wide = kinds.some(([k]) => k === 'quad') ? 2.1 : 0.95;
  if (wide < 1) g.add(dockModel(kinds.length)); else { const s = sign(); s.position.x = -kinds.length * wide * 0.5 - 0.6; g.add(s); }
  kinds.forEach(([k, c], i) => { const o = (i - (kinds.length - 1) / 2) * wide, m = makeRide(k, c); m.position.x = o; if (wide < 1) m.position.y = 0.05; g.add(m); use(new THREE.Vector3(x + Math.cos(yaw) * o, y, z - Math.sin(yaw) * o), k === 'quad' ? 'Ride the moon buggy' : 'Ride the e-scooter', () => lend(k, c)); });
  fuse(g); g.traverse((o) => { o.userData.noCollide = true; }); return g;
}
