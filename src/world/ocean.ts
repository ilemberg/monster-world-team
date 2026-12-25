// The beach and the sea, south of the city: sand with umbrellas, palms and sunbathing
// monsters, a wooden dock with a boat to drive, fish monsters that leap out of the
// waves, and under the water a reef with coral, seaweed, fish schools, jellyfish,
// a big friendly whale and a treasure chest.
import { SUB_PIER, holeAt } from './deep/hole';
import * as THREE from 'three';
import { thin } from '../engine/thin';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { R } from '../engine/physics';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import type { Usable } from './interiors';
import { Yacht } from './yacht';
import { driveHull, castOff, freeWater, inPier, type Hull, type PierBox, type Waters } from './boatDrive';
import { makeSpeedBoat } from './boats';
import { MegaYacht, PIER, buildPier } from './megaYacht';
import { flame } from './planeModel';
import { Reef, seaLit, type Bare } from './reef';
import { BAY, bayAt } from './park/bay';
import { Kit } from './kit';
import { SeaLife } from './seaLife';
import { islandAt } from './islandShape';
import { isleAt } from './isles/shape';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
// @ts-ignore
import { waterMat } from './v2/water.js';
// @ts-ignore
import { RIVER } from './v2/geo.js';

type World = InstanceType<R['World']>;
export const OCEAN_Y = -1.25;
/** how high the water stands just now: OCEAN_Y, or far below it while the sea has run away (mission 9; see `Ocean.drain`) */
export const tide = { y: OCEAN_Y };
/** The sea floor mesh covers this; the water reaches further out to the horizon. */
export const SEA = { x0: -228, x1: 1920, z0: 390, z1: 1644 };
const CELL = 6;
const std = (color: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });

let seed = 98765;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a: number, b: number) => a + (b - a) * rnd();
const pick = <T,>(a: T[]) => a[(rnd() * a.length) | 0];
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const n2 = (x: number, z: number) => Math.sin(x * 0.07 + Math.sin(z * 0.05) * 2) * Math.cos(z * 0.06 + Math.sin(x * 0.04)) ;

// the river runs on past its last point into the sea
const RIV: [number, number][] = (() => { const a = RIVER[RIVER.length - 2], b = RIVER[RIVER.length - 1], out: [number, number][] = RIVER.slice(-30).map((p: number[]) => [p[0], p[1]] as [number, number]); for (let k = 1; k < 40; k++) out.push([b[0] + (b[0] - a[0]) * k * 2.5, b[1] + (b[1] - a[1]) * k * 2.5]); return out; })();
const riverD = (x: number, z: number) => { let d = 1e9; for (const p of RIV) d = Math.min(d, (p[0] - x) ** 2 + (p[1] - z) ** 2); return Math.sqrt(d); };

/** Height of the sand / sea floor. Dry sand near the city, a gentle wading slope, then deeper and deeper. */
function floorShape(x: number, z: number) {
  const t = z - SEA.z0;
  let y = t < 60 ? -0.27 - 1.5 * ss(0, 60, t) : t < 140 ? -1.77 - 5.5 * ss(60, 140, t) : t < 280 ? -7.3 - 9 * ss(140, 280, t) : -16.3 - 4 * ss(280, 600, t);
  y += n2(x, z) * Math.min(1, t / 80) * 0.6 + Math.sin(x * 0.9) * Math.sin(z * 0.7) * 0.05;
  // a reef: a ridge of rock and coral rising near the dock
  const reef = Math.exp(-(((x - 70) / 140) ** 2) - (((z - 660) / 60) ** 2));
  y += reef * 6;
  y += holeAt(x, z); // the way down to the bubble city
  // the river's channel into the sea
  if (z < 480) { const rd = riverD(x, z); if (rd < 16) y = Math.min(y, -2.85 + 1.4 * ss(8, 16, rd)); }
  // the coast bends inland at both ends so the sea floor meets the land
  const side = Math.max(ss(-110, -228, x), ss(1770, SEA.x1, x));
  return y + (-0.27 - y) * side;
}
let grid: Float32Array | null = null;
const NX = Math.round((SEA.x1 - SEA.x0) / CELL), NZ = Math.round((SEA.z1 - SEA.z0) / CELL);
function ensure() {
  if (grid) return grid;
  grid = new Float32Array((NX + 1) * (NZ + 1));
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) grid[j * (NX + 1) + i] = floorShape(SEA.x0 + i * CELL, SEA.z0 + j * CELL);
  return grid;
}
/** Sea floor (or sand) height; null outside the beach area. */
export function seaFloor(x: number, z: number): number | null {
  if (x < BAY.x1) return bayAt(x, z); // Scream Bay, the sea of the Fun Park
  if (x <= SEA.x0 || x >= SEA.x1 || z <= SEA.z0 || z >= SEA.z1) return null;
  const g = ensure(), fx = (x - SEA.x0) / CELL, fz = (z - SEA.z0) / CELL;
  const i = Math.min(NX - 1, Math.floor(fx)), j = Math.min(NZ - 1, Math.floor(fz)), u = fx - i, v = fz - j;
  const a = g[j * (NX + 1) + i], b = g[j * (NX + 1) + i + 1], c = g[(j + 1) * (NX + 1) + i], d = g[(j + 1) * (NX + 1) + i + 1];
  const y = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  const isl = islandAt(x, z) ?? isleAt(x, z); // the islands rise out of the sea
  return isl != null && isl > y ? isl : y;
}
/** Is there sea here (the floor under the surface)? */
export function oceanAt(x: number, z: number) { const f = seaFloor(x, z); return f != null && f < (x < BAY.x1 ? OCEAN_Y : tide.y) - 0.02; }

/** how high something lies that floats at `top` when the sea is there; `up` = its belly over the sand */
export function floats(x: number, z: number, top: number, up: number) { return tide.y > OCEAN_Y - 0.6 ? top : Math.max(tide.y, (seaFloor(x, z) ?? OCEAN_Y) + up); }

// ---------- little builders ----------
function eyes(parent: THREE.Object3D, y: number, z: number, r: number, gap: number) {
  const w = std(0xffffff, { roughness: 0.2 }), p = std(0x1b1b2f, { roughness: 0.2 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), w); e.position.set(s * gap, y, z); parent.add(e); const pp = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 10, 8), p); pp.position.set(s * gap, y, z + r * 0.62); parent.add(pp); }
}
function makeFish(color: number, size: number) {
  const g = new THREE.Group(), m = std(color, { roughness: 0.35 }), fin = std(new THREE.Color(color).offsetHSL(0.08, 0, 0.1).getHex(), { roughness: 0.4, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), m); body.scale.set(0.7, 0.85, 1.2); g.add(body);
  const tail = new THREE.Group(); tail.position.z = -0.55; g.add(tail);
  const t = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 3), fin); t.rotation.x = Math.PI / 2; t.scale.set(0.2, 1, 1.2); t.position.z = -0.2; t.rotation.z = Math.PI / 2; tail.add(t);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 3), fin); top.position.set(0, 0.45, -0.05); top.scale.z = 0.3; g.add(top);
  eyes(g, 0.15, 0.42, 0.16, 0.2);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 10, Math.PI), std(0x3a1f3a)); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.12, 0.58); g.add(mouth);
  g.scale.setScalar(size);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return { g, tail };
}
function makeWhale() {
  const g = new THREE.Group(), blue = std(0x4a7fd8, { roughness: 0.5 }), belly = std(0xdfe9ff, { roughness: 0.6 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 20), blue); b.scale.set(1, 0.85, 2.3); g.add(b);
  const be = new THREE.Mesh(new THREE.SphereGeometry(2.6, 28, 16), belly); be.scale.set(0.95, 0.6, 2.1); be.position.y = -0.9; g.add(be);
  const tail = new THREE.Group(); tail.position.z = -6.4; g.add(tail);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 8), blue); f.scale.set(1.3, 0.18, 0.7); f.position.set(s * 1.4, 0, -0.8); f.rotation.y = s * 0.5; tail.add(f); }
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), blue); f.scale.set(1.6, 0.15, 0.7); f.position.set(s * 2.9, -1.2, 1.8); f.rotation.z = s * 0.4; g.add(f); }
  eyes(g, 0.6, 5.6, 0.45, 1.3);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.12, 8, 24, Math.PI), std(0x1b1b2f)); smile.rotation.z = Math.PI; smile.position.set(0, -0.3, 6.1); smile.rotation.x = -0.3; g.add(smile);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return { g, tail };
}
function makeBoat() {
  const g = new THREE.Group(), hullM = std(0xff7a59, { roughness: 0.4 }), white = std(0xfffbef), wood = std(0xb07a4a, { roughness: 0.8 }), dark = std(0x2a2440);
  // a hull: a squashed half-capsule, a white rim, benches, a motor at the back
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), hullM); hull.scale.set(1.5, 0.9, 3.4); hull.position.y = 0.55; g.add(hull);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 40), white); rim.rotation.x = Math.PI / 2; rim.scale.set(1.5, 3.4, 1); rim.position.y = 0.58; g.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 28), wood); floor.rotation.x = -Math.PI / 2; floor.scale.set(1.3, 3.1, 1); floor.position.y = 0.12; g.add(floor);
  for (const z of [-1.2, 0.6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.5), wood); b.position.set(0, 0.42, z); g.add(b); }
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.5), dark); motor.position.set(0, 0.8, -3.3); g.add(motor);
  const prop = new THREE.Group(); prop.position.set(0, -0.2, -3.4); g.add(prop);
  for (const a of [0, 2.1, 4.2]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.05), dark); bl.position.y = 0.18; bl.rotation.z = a; const h = new THREE.Group(); h.rotation.z = a; h.add(bl); prop.add(h); }
  eyes(g, 0.85, 3.25, 0.22, 0.42);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return { g, prop, seat: new THREE.Vector3(0, 0.55, -1.2) };
}

/** A jet ski with a grin: a pointed hull, a seat, handlebars, a stripe. */
function makeJetSki(color: number, trim: number) {
  const g = new THREE.Group(), k = new Kit(), D = 0x2a2440;
  k.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), D, 0, 0.35, 0, { sx: 0.62, sy: 0.5, sz: 1.55 }).ball(1, color, 0, 0.38, 0.1, { sx: 0.62, sy: 0.24, sz: 1.5 }).ball(1, color, 0, 0.55, 0.75, { sx: 0.4, sy: 0.32, sz: 0.75 });
  k.ball(1, D, 0, 0.72, -0.45, { sx: 0.25, sy: 0.17, sz: 0.72 }).box(0.5, 0.12, 0.5, trim, 0, 0.55, -1.2).cyl(0.05, 0.05, 0.5, 0xaeb7c6, 0, 0.98, 0.42, { rx: -0.5 }).cyl(0.035, 0.035, 0.95, D, 0, 1.18, 0.32, { rz: Math.PI / 2 });
  for (const s of [-1, 1]) k.cyl(0.05, 0.05, 0.2, trim, s * 0.42, 1.18, 0.32, { rz: Math.PI / 2 }).box(0.05, 0.1, 1.7, trim, s * 0.55, 0.42, 0.1, { ry: s * -0.08 }).ball(0.17, 0xffffff, s * 0.2, 0.82, 1.18).ball(0.085, 0x1b1b2f, s * 0.21, 0.83, 1.32).cyl(0.12, 0.15, 0.3, 0x6b7283, s * 0.2, 0.3, -1.5, { rx: Math.PI / 2 });
  k.mesh(g, { roughness: 0.3 });
  return { g, prop: new THREE.Object3D(), seat: new THREE.Vector3(0, 0.98, -0.38), flames: [-0.2, 0.2].map((x) => flame(g, x, 0.3, -1.6, 0.14, 2)) };
}
/** Where the jet skis wait: along the dock and off the beach (the islands' own are in getabout.ts). */
const SKIS: [number, number, number, number, number][] = [[34.5, 500, -1.57, 0xff5ca8, 0xffe14d], [34.5, 512, -1.57, 0x22c9a0, 0xff8a3c], [34.5, 524, -1.57, 0x7a5cff, 0x5ce1e6], [-60, 448, 0, 0xff8a3c, 0x5ce1e6]];
export interface Boat { /** drives itself (a submarine): one step, gives the seat */ pilot?: (dt: number, a: { moveX: number; moveY: number; turbo: boolean; hold?: boolean; fire?: boolean; boost?: boolean }, hit: (from: THREE.Vector3, dir: THREE.Vector3, len: number) => boolean) => THREE.Vector3; g: THREE.Group; prop: THREE.Object3D; seat: THREE.Vector3; yaw: number; pos: THREE.Vector3; speed: number; driven: boolean; /** turbo: how fast, and its fire */ turbo: number; flames: THREE.Object3D[]; len: number; max: number; turn: number; draft: number; half: number; cast?: Hull['cast']; stuck?: number; float?: Hull['float']; /** E was pressed while it moved: it comes to a stop first */ anchor?: boolean; /** where it waits, and goes back to when it is left alone */ home?: THREE.Vector3; homeYaw?: number; away?: number; /** what the prompt calls it */ called?: string }

export class Ocean {
  readonly group = new THREE.Group();
  readonly dockBase = new THREE.Vector3(40, 0, 405);
  /** the dock's deck: x, z extents and height */
  readonly deck = { x0: 38, x1: 42, z0: 400, z1: 560, y: 0.55, tx0: 30, tx1: 50, tz0: 548, tz1: 566 };
  /** the little boat and the yacht; `boat` is the one being driven (or driven last) */
  readonly small: Boat;
  readonly yacht: Yacht;
  readonly mid: Yacht;
  /** THE GOLDEN GULP at the golden marina */
  readonly mega: MegaYacht;
  /** the boats you walk about on */
  readonly bigs: (Yacht | MegaYacht)[];
  readonly skis: (Boat & { home: THREE.Vector3; homeYaw: number })[];
  /** the little boats: the one at the dock, and the speedboats by the golden pier and at every island */
  readonly littles: (Boat & { home: THREE.Vector3; homeYaw: number })[] = [];
  /** every pier and dock: boats keep out of them, swimmers climb onto them (main adds the islands' own) */
  readonly piers: PierBox[] = [{ x0: 38, x1: 42, z0: 400, z1: 548, y: 0.55 }, { x0: 30, x1: 50, z0: 548, z1: 566, y: 0.55 }, { x0: PIER.x - PIER.half, x1: PIER.x + PIER.half, z0: PIER.z0, z1: PIER.z1, y: PIER.y }, { x0: SUB_PIER.x - 2, x1: SUB_PIER.x + 2, z0: SUB_PIER.z0, z1: SUB_PIER.z1, y: SUB_PIER.y }];
  /** the jet ski from the child's backpack: only to be seen while the child rides it */
  readonly mine: Boat;
  /** monsters out on jet skis of their own */
  private racers: { g: THREE.Group; m: any; a: number; r: number; cx: number; cz: number; sp: number }[] = [];
  /** the sand and the bottom of the sea */ readonly floor: THREE.Mesh;
  readonly reef: Reef;
  readonly life: SeaLife;
  boat: Boat;
  private jumpers: { g: THREE.Group; tail: THREE.Object3D; t: number; dur: number; a: THREE.Vector3; b: THREE.Vector3; h: number; on: boolean }[] = [];
  private whale: ReturnType<typeof makeWhale>;
  private jellies: { g: THREE.Group; base: THREE.Vector3; ph: number }[] = [];
  private chest: { lid: THREE.Object3D; p: THREE.Vector3; open: number; t: number };
  private balls: { body: InstanceType<R['RigidBody']>; m: THREE.Mesh }[] = [];
  private sunbathers: { m: any; ph: number; p: THREE.Vector3 }[] = [];
  private t = 0;
  private jumpT = 2;
  private voiceCool = 0;
  readonly underside: THREE.Mesh;
  readonly water: THREE.Mesh;
  private sway = { value: 0 };

  constructor(scene: THREE.Scene, RAPIER: R, world: World, private sp: Sparkles, private fx: Particles) {
    scene.add(this.group);
    const g = ensure();
    // ---------- sand and sea floor ----------
    {
      const n = (NX + 1) * (NZ + 1), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      const dry = new THREE.Color(0xf6e3ae), wet = new THREE.Color(0xd8bd85), under = new THREE.Color(0xf0d592), deep = new THREE.Color(0xd9c07c), hole = new THREE.Color(0x1b5c8c), grass = new THREE.Color(0x86c96c), c = new THREE.Color();
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
        const k = j * (NX + 1) + i, x = SEA.x0 + i * CELL, z = SEA.z0 + j * CELL, y = g[k];
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = x / 4; uv[k * 2 + 1] = z / 4;
        c.copy(dry).lerp(grass, ss(16, 0, z - SEA.z0)).lerp(wet, ss(-0.9, -1.3, y)).lerp(under, ss(-1.3, -2.5, y)).lerp(deep, ss(-6, -18, y)).lerp(hole, holeAt(x, z) < -0.5 ? ss(-13, -30, y) : 0);
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      }
      const idx = new Uint32Array(NX * NZ * 6); let q = 0;
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c2 = a + NX + 1, d = c2 + 1; idx[q++] = a; idx[q++] = c2; idx[q++] = b; idx[q++] = b; idx[q++] = c2; idx[q++] = d; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, seaLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { glow: 0.05 })); m.receiveShadow = true; this.group.add(m); this.floor = m; (m.material as THREE.Material).userData.ground = 2;
      world.createCollider(RAPIER.ColliderDesc.trimesh(pos, idx)!);
    }
    // ---------- the sea: see-through near you, a mirror far away; and its underside seen from below ----------
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4200, 2400, 1, 1), waterMat({ worldUv: true, uvScale: [0.045, 0.045], flow: [0.006, 0.014], bump: 0.55, deep: 0x074a86, shallow: 0x18a6c6, alpha: 0.72 }));
    water.rotation.x = -Math.PI / 2; water.position.set(700, OCEAN_Y, SEA.z0 + 1200 - 22); water.renderOrder = 2; this.group.add(water); this.water = water;
    this.underside = new THREE.Mesh(new THREE.PlaneGeometry(4200, 2400), new THREE.MeshBasicMaterial({ color: 0x8fe0ff, transparent: true, opacity: 0.6, side: THREE.BackSide, depthWrite: false, fog: true }));
    this.underside.rotation.x = -Math.PI / 2; this.underside.position.copy(water.position); this.underside.position.y -= 0.01; this.group.add(this.underside);

    this.beach(RAPIER, world);
    this.dock(RAPIER, world);
    const b = makeBoat();
    this.boat = this.small = Object.assign(b, { yaw: Math.PI / 2, pos: new THREE.Vector3(47, OCEAN_Y, 538), home: new THREE.Vector3(47, OCEAN_Y, 538), homeYaw: Math.PI / 2, speed: 0, driven: false, turbo: 27, flames: [-0.45, 0.45].map((x) => flame(b.g, x, 0.35, -2.5, 0.24, 2.6)), len: 3.4, max: 10, turn: 1.5, draft: 0.4, half: 0, called: 'boat' });
    this.littles.push(this.small as Ocean['littles'][0]); this.addBoat(143.6, 470, 0, 0xff5ca8, 0xffc928);
    this.skis = SKIS.map(([x, z, yaw, c, t]) => { const s = makeJetSki(c, t); this.group.add(s.g); return Object.assign(s, { yaw, pos: new THREE.Vector3(x, OCEAN_Y, z), home: new THREE.Vector3(x, OCEAN_Y, z), homeYaw: yaw, speed: 0, driven: false, turbo: 40, len: 1.5, max: 15.5, turn: 2.1, draft: 0.3, half: 0 }); });
    { const s = makeJetSki(0xffc928, 0xff5ca8); s.g.visible = false; s.g.userData.noHide = true; this.group.add(s.g); this.mine = Object.assign(s, { yaw: 0, pos: new THREE.Vector3(0, OCEAN_Y, 0), speed: 0, driven: false, turbo: 40, len: 1.5, max: 15.5, turn: 2.1, draft: 0.3, half: 0 }); }
    [[0x9be15d, 'round', 262, 545, 46, 13], [0xffc44d, 'pear', -70, 560, 60, -11]].forEach(([c, shape, cx, cz, r, sp], i) => { const s = makeJetSki(i ? 0xff4d5e : 0x5ce1e6, 0xffe14d), m = makeMonster({ color: c, shape, eyes: 2 - i, top: i ? 'antenna' : 'horns', acc: 'cap', accColor: 0xff4d5e, teeth: 'grin', size: 0.7 }); m.g.position.set(0, 0.62, -0.4); s.g.add(m.g); this.group.add(s.g); this.racers.push({ g: s.g, m, a: i * 2, r: r as number, cx: cx as number, cz: cz as number, sp: sp as number }); });
    this.yacht = new Yacht(this.group, RAPIER, world, OCEAN_Y, 53.35, 558, 0); buildPier(this.group, RAPIER, world); this.mega = new MegaYacht(this.group, RAPIER, world, OCEAN_Y);
    // the medium yacht, next to the golden one
    this.mid = new Yacht(this.group, RAPIER, world, OCEAN_Y, PIER.x - PIER.half - 3.35, 489, 0, { name: 'JELLY BEAN', navy: 0x0f7f86, pink: 0xffc928, cushion: 0xff5ca8, captain: 0xff7ab8, guest: 0x9be15d }); this.bigs = [this.yacht, this.mid, this.mega];
    this.group.add(b.g);
    this.reef = new Reef(this.group, RAPIER, world, seaFloor, OCEAN_Y, sp); this.jelly();
    this.life = new SeaLife(scene, seaFloor, OCEAN_Y, fx);
    this.whale = makeWhale(); this.group.add(this.whale.g);
    // treasure on the reef
    {
      const cg = new THREE.Group(), wood = std(0x8a5a2b, { roughness: 0.8 }), gold = std(0xffc928, { metalness: 0.8, roughness: 0.3 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.0), wood); box.position.y = 0.45; cg.add(box);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.15, 1.05), gold); band.position.y = 0.6; cg.add(band);
      const lid = new THREE.Group(); lid.position.set(0, 0.9, -0.5); cg.add(lid);
      const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.6, 16, 1, false, 0, Math.PI), wood); lm.rotation.z = Math.PI / 2; lm.position.z = 0.5; lid.add(lm);
      const coins = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), std(0xffd23f, { metalness: 0.9, roughness: 0.2, emissive: 0x6a4a00 })); coins.scale.set(1.1, 0.35, 0.7); coins.position.y = 0.85; cg.add(coins);
      const p = new THREE.Vector3(10, 0, 640); p.y = seaFloor(p.x, p.z)!; cg.position.copy(p); cg.rotation.y = 0.4; this.group.add(cg);
      this.chest = { lid, p, open: 0, t: 0 };
    }
    // fish that leap out of the waves
    for (let k = 0; k < 6; k++) { const f = makeFish(pick([0xff7a59, 0xffc928, 0x5ce1e6, 0xff5ca8, 0x9be15d, 0xb388ff]), rr(0.9, 1.5)); f.g.visible = false; this.group.add(f.g); this.jumpers.push({ g: f.g, tail: f.tail, t: 0, dur: 1, a: new THREE.Vector3(), b: new THREE.Vector3(), h: 4, on: false }); }
  }

  private beach(RAPIER: R, world: World) {
    const sandY = (x: number, z: number) => seaFloor(x, z) ?? -0.27;
    // palm trees: a leaning trunk and a crown of fronds
    const trunkG = new THREE.CylinderGeometry(0.22, 0.38, 7, 8, 6); { const p = trunkG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 3.5; p.setX(i, p.getX(i) + (y / 7) ** 2 * 1.4); p.setY(i, y); } trunkG.computeVertexNormals(); }
    const frond = (a: number) => { const f = new THREE.PlaneGeometry(0.9, 3.6, 1, 6); f.translate(0, 1.8, 0); const p = f.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 3.6; p.setZ(i, -v * v * 1.6); p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, v * 1.1 + 0.05))); } f.rotateX(-1.25); f.rotateY(a); f.translate(1.4, 7, 0); return f; };
    const crown = mergeGeometries([0, 1, 2, 3, 4, 5, 6].map((k) => frond(k * 0.9)));
    const nuts = mergeGeometries([0, 2, 4].map((k) => new THREE.SphereGeometry(0.22, 8, 6).translate(1.4 + Math.cos(k) * 0.3, 6.7, Math.sin(k) * 0.3)));
    const palms: THREE.Matrix4[] = [];
    for (let k = 0; k < 70; k++) {
      const x = rr(-100, 700), z = rr(SEA.z0 + 4, SEA.z0 + 30);
      if (Math.abs(x - 40) < 8 || riverD(x, z) < 22) continue;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, sandY(x, z) - 0.2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0)), new THREE.Vector3().setScalar(rr(0.9, 1.3)));
      if (Math.abs(x - PIER.x) < 6 || Math.abs(x + 88) < 9 || Math.abs(x - SUB_PIER.x + 2) < 9 || /* Captain Barnacle digs here */ Math.abs(x - 175) < 13) continue; // the piers
      palms.push(m); thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(2, 0.4).setTranslation(x, sandY(x, z) + 2, z)).handle);
    }
    const frondM = std(0x3fae4a, { side: THREE.DoubleSide, roughness: 0.7 });
    frondM.onBeforeCompile = (sh) => { sh.uniforms.uSway = this.sway; sh.vertexShader = 'uniform float uSway;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float h = max(0.0, position.y - 6.5); float ph = instanceMatrix[3][0] * 0.3 + instanceMatrix[3][2] * 0.2; transformed.x += sin(uSway * 1.4 + ph) * 0.08 * h * h; transformed.z += cos(uSway * 1.1 + ph) * 0.05 * h * h; }'); };
    for (const [geo, mat] of [[trunkG, std(0x9a7650, { roughness: 0.95 })], [crown, frondM], [nuts, std(0x6a4a2a)]] as const) {
      const im = new THREE.InstancedMesh(geo, mat, palms.length); palms.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.computeBoundingSphere(); this.group.add(im);
    }
    // umbrellas, towels, a sandcastle, a lifeguard tower
    const cols = [0xff5ca8, 0xffc928, 0x5ce1e6, 0x9be15d, 0xff7a59, 0xb388ff];
    for (let k = 0; k < 14; k++) {
      const x0 = -60 + k * 34 + rr(-6, 6), x = Math.abs(x0 - PIER.x) < 7 ? x0 - 12 : x0, z = SEA.z0 + rr(10, 26), y = sandY(x, z), c = pick(cols);
      if (Math.abs(x - 40) < 8 || riverD(x, z) < 22 || Math.abs(x - SUB_PIER.x + 2) < 9) continue;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), std(0xffffff)); pole.position.set(x, y + 1.3, z); this.group.add(pole);
      const top = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.7, 12, 1, true), std(c, { side: THREE.DoubleSide, roughness: 0.6 })); top.position.set(x, y + 2.6, z); top.castShadow = true; this.group.add(top);
      const towel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 2.0), std(pick(cols), { roughness: 0.9 })); towel.position.set(x + 1.2, y + 0.04, z + 0.5); towel.rotation.y = rr(-0.3, 0.3); this.group.add(towel);
      if (k % 2 === 0) {
        const m = makeMonster({ color: pick(cols), shape: pick(['round', 'pear', 'egg', 'bean']), eyes: 1 + (k % 3), top: pick(['horns', 'antenna', 'ears', 'tuft']), size: 0.7 });
        m.g.position.set(x + 1.2, y + 0.3, z + 0.5); m.g.rotation.set(-1.35, towel.rotation.y + Math.PI, 0, 'YXZ'); this.group.add(m.g);
        this.sunbathers.push({ m, ph: k, p: m.g.position.clone() });
      }
    }
    const sand = std(0xf0d89a, { roughness: 1 });
    { const x = 0, z = SEA.z0 + 34, y = sandY(x, z); const c = new THREE.Group(); c.position.set(x, y, z); this.group.add(c);
      for (const [px, pz, r, h] of [[0, 0, 1.2, 1.6], [-1.6, -1.6, 0.6, 2.2], [1.6, -1.6, 0.6, 2.2], [-1.6, 1.6, 0.6, 2.2], [1.6, 1.6, 0.6, 2.2]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 12), sand); t.position.set(px, h / 2, pz); c.add(t); const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 1.15, r * 1.3, 12), sand); cap.position.set(px, h + r * 0.65, pz); c.add(cap); }
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), std(0xff5ca8, { side: THREE.DoubleSide })); flag.position.set(0.3, 3.1, 0); c.add(flag); }
    { const x = 120, z = SEA.z0 + 18, y = sandY(x, z), w = std(0xffffff), r = std(0xff4d6d);
      for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.5, 0.2), w); l.position.set(x + px, y + 1.75, z + pz); this.group.add(l); }
      const hut = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2.6), r); hut.position.set(x, y + 4.4, z); hut.castShadow = true; this.group.add(hut);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.1, 4), w); roof.rotation.y = Math.PI / 4; roof.position.set(x, y + 5.9, z); this.group.add(roof);
      world.createCollider(RAPIER.ColliderDesc.cuboid(1.3, 2.6, 1.3).setTranslation(x, y + 2.6, z)); }
    // beach balls you can kick about
    for (let k = 0; k < 3; k++) {
      const x = -20 + k * 30, z = SEA.z0 + 22, y = sandY(x, z) + 1;
      const c = document.createElement('canvas'); c.width = 256; c.height = 64; const cx = c.getContext('2d')!; ['#ff5ca8', '#ffffff', '#ffc928', '#ffffff', '#5ce1e6', '#ffffff'].forEach((s, i) => { cx.fillStyle = s; cx.fillRect(i * 43, 0, 43, 64); });
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), std(0xffffff, { map: tx, roughness: 0.35 })); m.castShadow = true; this.group.add(m);
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinearDamping(0.3).setAngularDamping(0.3));
      world.createCollider(RAPIER.ColliderDesc.ball(0.55).setRestitution(0.75).setDensity(0.08), body);
      this.balls.push({ body, m });
    }
  }

  private dock(RAPIER: R, world: World) {
    const d = this.deck, wood = std(0xb07a4a, { roughness: 0.85 }), post = std(0x7a5236, { roughness: 0.9 });
    const plank = (x0: number, x1: number, z0: number, z1: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.25, z1 - z0), wood); m.position.set((x0 + x1) / 2, d.y - 0.125, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; this.group.add(m);
      world.createCollider(RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, 0.125, (z1 - z0) / 2).setTranslation((x0 + x1) / 2, d.y - 0.125, (z0 + z1) / 2));
    };
    plank(d.x0, d.x1, d.z0, d.tz0); plank(d.tx0, d.tx1, d.tz0, d.tz1);
    // a ramp up from the sand
    { const L = 5.6, t = 0.17, x = (d.x0 + d.x1) / 2, y = d.y - 0.125 - Math.sin(t) * L / 2, z = d.z0 + 0.06 - Math.cos(t) * L / 2, m = new THREE.Mesh(new THREE.BoxGeometry(d.x1 - d.x0, 0.25, L), wood); m.position.set(x, y, z); m.rotation.x = -t; m.receiveShadow = true; this.group.add(m); world.createCollider(RAPIER.ColliderDesc.cuboid((d.x1 - d.x0) / 2, 0.125, L / 2).setTranslation(x, y, z).setRotation({ x: Math.sin(-t / 2), y: 0, z: 0, w: Math.cos(t / 2) })); for (let k = 0.45; k < L; k += 0.9) { const l = new THREE.Mesh(new THREE.BoxGeometry(d.x1 - d.x0, 0.02, 0.05), post); l.position.set(0, 0.13, k - L / 2); m.add(l); } }
    // planks lines
    for (let z = d.z0; z < d.tz0; z += 0.9) { const l = new THREE.Mesh(new THREE.BoxGeometry(4, 0.02, 0.05), post); l.position.set(40, d.y + 0.005, z); this.group.add(l); }
    const pg = new THREE.CylinderGeometry(0.16, 0.18, 1, 8);
    const addPost = (x: number, z: number, rail = true) => {
      const fy = seaFloor(x, z) ?? -0.27, h = d.y + (rail ? 1.0 : 0) - fy;
      const p = new THREE.Mesh(pg, post); p.scale.y = h; p.position.set(x, fy + h / 2, z); p.castShadow = true; this.group.add(p);
      if (rail) world.createCollider(RAPIER.ColliderDesc.cylinder(0.5, 0.18).setTranslation(x, d.y + 0.5, z));
    };
    for (let z = d.z0 + 2; z < d.tz0; z += 6) { addPost(d.x0, z); addPost(d.x1, z); }
    for (let x = d.tx0; x <= d.tx1; x += 5) { addPost(x, d.tz1); }
    addPost(d.tx0, d.tz0); addPost(d.tx1, d.tz0);
    // rope rails along the walkway (solid, so you don't fall off by accident; the end is open for diving)
    const rope = std(0xe8d9b0);
    for (const x of [d.x0, d.x1]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, d.tz0 - d.z0 - 2, 6), rope); r.rotation.x = Math.PI / 2; r.position.set(x, d.y + 0.9, (d.z0 + 2 + d.tz0) / 2); this.group.add(r);
      world.createCollider(RAPIER.ColliderDesc.cuboid(0.06, 0.5, (d.tz0 - d.z0 - 2) / 2).setTranslation(x, d.y + 0.5, (d.z0 + 2 + d.tz0) / 2));
    }
    const sign = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#23305a'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#ffc928'; x.font = '700 64px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⚓ MONSTER DOCK', 256, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false })); })();
    sign.position.set(40, 3.2, d.z0 + 1); sign.rotation.y = Math.PI; this.group.add(sign);
    for (const x of [d.x0, d.x1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 8), post); p.position.set(x, 1.6 + (seaFloor(x, d.z0 + 1) ?? 0) * 0, d.z0 + 1); this.group.add(p); }
  }

  /** a few glowing jellyfish drifting between the reef and the surface */
  private jelly() {
    const jm = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xff5cd0, emissiveIntensity: 0.55, transparent: true, opacity: 0.75, roughness: 0.2 });
    for (let k = 0; k < 16; k++) {
      const x = rr(-20, 150), z = rr(585, 730), fl = seaFloor(x, z) ?? -10; if (fl > OCEAN_Y - 4) continue;
      const kit = new Kit(), c = pick([0xff9ee8, 0x9ee8ff, 0xc8a0ff]); kit.add(new THREE.SphereGeometry(0.6, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), c); kit.add(new THREE.SphereGeometry(0.45, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xffffff, 0, 0.02, 0);
      for (let t = 0; t < 7; t++) { const a = t * 0.9; for (let j = 0; j < 4; j++) kit.cyl(0.035 - j * 0.006, 0.04 - j * 0.006, 0.42, c, Math.cos(a) * (0.36 - j * 0.03) + Math.sin(j * 2 + t) * 0.05, -0.2 - j * 0.4, Math.sin(a) * (0.36 - j * 0.03), {}, 5); }
      for (const s of [-1, 1]) { kit.ball(0.12, 0xffffff, s * 0.2, 0.22, 0.52); kit.ball(0.06, 0x1b1b2f, s * 0.2, 0.22, 0.62); }
      const g = new THREE.Group(), m = new THREE.Mesh(kit.geo(), jm); g.add(m);
      const base = new THREE.Vector3(x, rr(fl + 2.5, OCEAN_Y - 2), z); g.position.copy(base); this.group.add(g); this.jellies.push({ g, base, ph: rnd() * 6 });
    }
  }

  // ---------- talking ----------
  private speak(text: string, seed: number, size: number) { if (this.voiceCool > 0) return; this.voiceCool = 2.5; say(text, monsterVoice(seed, size)); }

  /** E under the water and on the beach: open the treasure, say hi to the whale. */
  private uChest: Usable = { p: new THREE.Vector3(), reach: 2.6, verb: () => 'Open', name: 'Treasure chest', use: () => this.openChest() };
  private uWhale: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Say hi', name: 'Blubbo the whale', use: () => { this.speak('Hellooo, little friend! Want to swim with me?', 3, 3); this.sp.burst(this.whale.g.position.clone().add(new THREE.Vector3(0, 3, 0)), 30, [0x9fe0ff, 0xffffff], 2, 0.12, 1); } };
  private uSun: Usable = { p: new THREE.Vector3(), reach: 2.4, verb: () => 'Say hi', use: () => {} };
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (p.z < SEA.z0 - 30) return null;
    let best: { u: Usable; d: number } | null = this.yacht.best(p) ?? this.mid.best(p) ?? this.mega.best(p) ?? this.reef.best(p);
    const consider = (u: Usable, d: number) => { if (d < u.reach && (!best || d < best.d)) best = { u, d }; };
    const c = this.chest.p; consider(this.uChest, Math.hypot(c.x - p.x, c.z - p.z) + Math.max(0, Math.abs(p.y - c.y) - 2));
    const w = this.whale.g.position; if (Math.hypot(w.x - p.x, w.z - p.z, w.y - p.y) < 12) { this.uWhale.p.copy(w).add(new THREE.Vector3(0, 4, 0)); consider(this.uWhale, Math.hypot(w.x - p.x, w.z - p.z, w.y - p.y) - 5); }
    this.uChest.p.copy(c).add(new THREE.Vector3(0, 2, 0));
    for (const s of this.sunbathers) { const d = Math.hypot(s.p.x - p.x, s.p.z - p.z); if (d < 2.4 && (!best || d < best.d)) { this.uSun.p.copy(s.p).add(new THREE.Vector3(0, 1.6, 0)); this.uSun.use = () => { this.speak(pick(['Ahh, so sunny!', 'Want to build a sandcastle?', 'The water is warm today!', 'I love the beach!']), s.ph * 5, 0.7); s.ph += 0.01; }; best = { u: this.uSun, d }; } }
    return best;
  }
  private openChest() {
    const c = this.chest; if (c.open > 0.5) return;
    c.t = 20;
    this.sp.burst(c.p.clone().add(new THREE.Vector3(0, 1.2, 0)), 60, [0xffd23f, 0xffc928, 0xffffff], 4, 0.14, 1.5);
    this.speak('Treasure! Shiny gold!', 11, 0.8);
  }

  /** who is in or by the sea right now, for the binoculars */
  *out(): Generator<[string, THREE.Vector3, number, string?]> {
    yield ['whale', this.whale.g.position, 5];
    for (const j of this.jumpers) if (j.on) yield ['jumper', j.g.position, 0.6];
    for (const j of this.jellies) yield ['jelly', j.g.position, 0.6];
    for (const s of this.sunbathers) yield ['townie', s.p, 0.8, 'Sunny'];
    yield* this.reef.out();
  }

  /** Launch a fish out of the water near a point (it arcs over and splashes back in). */
  private leap(near: THREE.Vector3) {
    const j = this.jumpers.find((x) => !x.on); if (!j) return;
    for (let k = 0; k < 8; k++) {
      const a = rnd() * 6.28, r = rr(6, 18), x = near.x + Math.cos(a) * r, z = near.z + Math.sin(a) * r, f = seaFloor(x, z);
      if (f == null || f > OCEAN_Y - 1.8) continue;
      const d = rr(4, 8), b = rnd() * 6.28;
      j.a.set(x, OCEAN_Y - 0.4, z); j.b.set(x + Math.cos(b) * d, OCEAN_Y - 0.4, z + Math.sin(b) * d);
      j.h = rr(2.5, 4.5); j.dur = rr(1.0, 1.5); j.t = 0; j.on = true; j.g.visible = true;
      this.fx.splash(j.a, OCEAN_Y, 0.7);
      if (rnd() < 0.35) this.speak(pick(['Wheee!', 'Splash!', 'Hi there!', 'Boing!']), 21 + k, 0.5);
      return;
    }
  }

  /** the sea has run away: boats lie on the sand, fish and swimmers are gone */
  get low() { return tide.y < OCEAN_Y - 0.6; }
  /** how high the water stands */ get level() { return tide.y; }
  /** Let the water sink to this height, or come back (no number). The water, everything that lives in it and the light on its floor follow. */
  drain(y = OCEAN_Y) {
    tide.y = y; this.water.position.y = y; this.underside.position.y = y - 0.01; const low = this.low; this.reef.dry(y, low); this.life.dry = low; this.whale.g.visible = !low; for (const j of this.jellies) j.g.visible = !low; for (const r of this.racers) r.g.visible = !low;
    if (low) for (const j of this.jumpers) { j.on = false; j.g.visible = false; }
    for (const b of this.bigs) if (!b.driven) { b.sea = low ? Math.max(y, (seaFloor(b.pos.x, b.pos.z) ?? y) + (b === this.mega ? 2.2 : 1.1)) : OCEAN_Y; b.place(); }
  }
  /** nothing grows in these circles while a mission needs the room */
  bare(l: readonly Bare[]) { this.reef.bare(l); this.life.bare(l); }
  /** while the sea is away a boat lies on its side on the sand */
  private lies(s: Boat) { const f = Math.max(tide.y, (seaFloor(s.pos.x, s.pos.z) ?? OCEAN_Y) + (s.len < 2 ? 0.12 : 0.3)); s.g.position.set(s.pos.x, f, s.pos.z); if (f > tide.y + 0.05) s.g.rotation.set(0.04, s.yaw, s.home!.x % 2 > 1 ? 0.34 : -0.34, 'YXZ'); else s.g.rotation.set(0, s.yaw, 0, 'YXZ'); }
  /** Each frame. focus = the child (or the boat). */
  private placed = false;
  update(dt: number, focus: THREE.Vector3) {
    { const b = this.boat.driven ? this.boat : null; this.life.update(dt, focus, b ? b.yaw : 0, b ? Math.abs(b.speed) : 0); }
    this.t += dt; this.voiceCool -= dt; this.sway.value = this.t;
    for (const y of this.bigs) this.sailHome(y, dt, focus);
    if (focus.z < SEA.z0 - 120 && this.placed) return;
    this.placed = true; // the first time everything is put in its place, even with the child far away
    // fish leap now and then when you are in or by the sea
    this.jumpT -= dt;
    if (this.jumpT <= 0 && !this.low && focus.z > SEA.z0 + 40) { this.leap(focus); this.jumpT = rr(1.2, 3.5); }
    for (const j of this.jumpers) {
      if (!j.on) continue;
      j.t += dt; const u = Math.min(1, j.t / j.dur), p = new THREE.Vector3().lerpVectors(j.a, j.b, u); p.y += 4 * j.h * u * (1 - u);
      const v = new THREE.Vector3(j.b.x - j.a.x, 4 * j.h * (1 - 2 * u) * 1, j.b.z - j.a.z);
      j.g.position.copy(p); j.g.lookAt(p.clone().add(v)); j.tail.rotation.y = Math.sin(this.t * 20) * 0.5;
      if (u >= 1) { j.on = false; j.g.visible = false; this.fx.splash(j.b, OCEAN_Y, 0.8); }
    }
    // the whale cruises round the reef
    { const a = this.t * 0.05, w = this.whale.g; w.position.set(90 + Math.cos(a) * 70, -9 + Math.sin(this.t * 0.3) * 1.2, 700 + Math.sin(a) * 45); w.rotation.y = -a + Math.PI; this.whale.tail.rotation.x = Math.sin(this.t * 1.5) * 0.35; }
    for (const j of this.jellies) { j.g.position.set(j.base.x + Math.sin(this.t * 0.2 + j.ph) * 2, j.base.y + Math.sin(this.t * 0.9 + j.ph) * 0.8, j.base.z + Math.cos(this.t * 0.17 + j.ph) * 2); j.g.scale.set(1 + Math.sin(this.t * 3 + j.ph) * 0.1, 1 - Math.sin(this.t * 3 + j.ph) * 0.1, 1 + Math.sin(this.t * 3 + j.ph) * 0.1); }
    // the treasure chest opens, sparkles, then closes up for next time
    const c = this.chest; c.t = Math.max(0, c.t - dt); const want = c.t > 0 ? 1 : 0; c.open += (want - c.open) * Math.min(1, dt * 3); c.lid.rotation.x = -c.open * 1.9;
    if (c.t > 0 && Math.random() < dt * 6) this.sp.burst(c.p.clone().add(new THREE.Vector3(0, 1.0, 0)), 3, [0xffd23f, 0xffffff], 1, 0.1, 1.2);
    for (const s of this.sunbathers) poseMonster(s.m, this.t + s.ph, { emo: 'happy', eyesClosed: Math.sin(this.t * 0.3 + s.ph) > -0.3 });
    for (const b of this.balls) { const t = b.body.translation(), r = b.body.rotation(); b.m.position.set(t.x, t.y, t.z); b.m.quaternion.set(r.x, r.y, r.z, r.w); if (t.y < -30) { b.body.setTranslation({ x: 0, y: 2, z: SEA.z0 + 22 }, true); b.body.setLinvel({ x: 0, y: 0, z: 0 }, true); } }
    // the boat bobs when nobody drives it
    for (const y of [this.yacht, this.mid]) y.update(dt, Math.hypot(y.pos.x - focus.x, y.pos.z - focus.z) < 90);
    this.mega.update(dt, Math.hypot(this.mega.pos.x - focus.x, this.mega.pos.z - focus.z));
    for (const s of this.littles) {
      if (s.driven) continue; this.drift(s, focus); if (this.low) { this.lies(s); continue; } const ph = s.home.x;
      s.g.position.set(s.pos.x, OCEAN_Y + Math.sin(this.t * 1.3 + ph) * 0.08, s.pos.z); s.g.rotation.set(Math.sin(this.t * 1.1 + ph) * 0.03, s.yaw, Math.sin(this.t * 0.9 + ph) * 0.04, 'YXZ');
    }
    for (const y of this.bigs) if (!y.driven) this.berth(y, dt);
    for (const s of this.skis) {
      if (s.driven) continue;
      this.drift(s, focus); if (this.low) { this.lies(s); continue; }
      s.g.position.set(s.pos.x, OCEAN_Y - 0.12 + Math.sin(this.t * 1.5 + s.home.x) * 0.07, s.pos.z); s.g.rotation.set(Math.sin(this.t * 1.2 + s.home.z) * 0.04, s.yaw, Math.sin(this.t + s.home.z) * 0.06, 'YXZ');
    }
    if (!this.low) for (const r of this.racers) {
      r.a += (r.sp / r.r) * dt; const w = r.r * (1 + 0.25 * Math.sin(r.a * 3)), x = r.cx + Math.cos(r.a) * w, z = r.cz + Math.sin(r.a) * w * 0.5, near = Math.hypot(x - focus.x, z - focus.z) < 110;
      const ya = Math.atan2(x - r.g.position.x, z - r.g.position.z); r.g.position.set(x, OCEAN_Y + Math.abs(Math.sin(r.a * 9)) * 0.35, z); r.g.rotation.set(-0.12, ya, -Math.sign(r.sp) * 0.25, 'YXZ');
      if (near) { poseMonster(r.m, this.t, { emo: 'laugh', cheer: Math.max(0, Math.sin(this.t * 0.7 + r.r)), lean: 0.1 }); if (Math.random() < dt * 12) this.fx.splash(new THREE.Vector3(x, OCEAN_Y, z), OCEAN_Y, 0.4); }
    }
  }

  /** One more speedboat, waiting here for the child. */
  addBoat(x: number, z: number, yaw: number, color: number, trim: number) {
    const s = makeSpeedBoat(color, trim); this.group.add(s.g); const b = Object.assign(s, { yaw, pos: new THREE.Vector3(x, OCEAN_Y, z), home: new THREE.Vector3(x, OCEAN_Y, z), homeYaw: yaw, speed: 0, driven: false, turbo: 38, len: 3.7, max: 14, turn: 1.6, draft: 0.5, half: 0, called: 'speedboat' }); this.littles.push(b); return b;
  }
  /** One more jet ski, waiting here. */
  addSki(x: number, z: number, yaw: number, color: number, trim: number) { const s = makeJetSki(color, trim); this.group.add(s.g); const b = Object.assign(s, { yaw, pos: new THREE.Vector3(x, OCEAN_Y, z), home: new THREE.Vector3(x, OCEAN_Y, z), homeYaw: yaw, speed: 0, driven: false, turbo: 40, len: 1.5, max: 15.5, turn: 2.1, draft: 0.3, half: 0 }); this.skis.push(b); return b; }
  /** Left far away: it is back home when nobody looks. */
  private drift(s: Boat, focus: THREE.Vector3) { const h = s.home!, far = s === this.boat ? 420 : 160; if (s.pos.distanceToSquared(h) > 100 && Math.hypot(s.pos.x - focus.x, s.pos.z - focus.z) > far && Math.hypot(h.x - focus.x, h.z - focus.z) > 60) { s.pos.copy(h); s.yaw = s.homeYaw!; } }
  private awayT = new Map<object, number>();
  /** A yacht left far out at sea: after a minute its captain sails it home. */
  private sailHome(y: Yacht | MegaYacht, dt: number, focus: THREE.Vector3) {
    if (y.driven || Math.hypot(y.pos.x - focus.x, y.pos.z - focus.z) < 420 || Math.hypot(y.pos.x - y.home.x, y.pos.z - y.home.z) < 3) { this.awayT.set(y, 0); return; }
    const t = (this.awayT.get(y) ?? 0) + dt; this.awayT.set(y, t); if (t > 60) { y.pos.set(y.home.x, OCEAN_Y, y.home.z); y.yaw = 0; y.mooring = false; y.place(); }
  }
  /** A yacht the child stepped off near its place slides back into it. */
  private berth(y: Yacht | MegaYacht, dt: number) {
    if (!y.mooring) return; const h = y.home, k = 1 - Math.exp(-dt * 1.8); y.pos.x += (h.x - y.pos.x) * k; y.pos.z += (h.z - y.pos.z) * k; const d = Math.atan2(Math.sin(-y.yaw), Math.cos(-y.yaw)); y.yaw += d * k;
    if (Math.hypot(h.x - y.pos.x, h.z - y.pos.z) < 0.04 && Math.abs(d) < 0.004) { y.pos.x = h.x; y.pos.z = h.z; y.yaw = 0; y.mooring = false; } y.place();
  }
  /** Free water for this boat close to where it lies (or null). */
  freeSpot(b: Boat, ray: Waters['ray']) { return freeWater(b, this.waters(ray)); }

  private lean = 0;
  private readonly free: Waters = { floor: seaFloor, top: OCEAN_Y, piers: [], ray: () => false };
  /** what the boats must know about the sea: how deep, the piers, what is solid */
  waters(ray: Waters['ray']) { this.free.piers = this.piers; this.free.ray = ray; return this.free; }
  /** The child takes the wheel: clear of the pier it goes. */
  takeWheel(ray: Waters['ray']) { this.boat.anchor = false; castOff(this.boat, this.waters(ray)); }
  /** Drive the boat one step: up goes, left/right steers; it stops at the shore and at posts. */
  driveBoat(dt: number, a: { moveX: number; moveY: number; turbo: boolean }, blocked: (from: THREE.Vector3, dir: THREE.Vector3, len: number) => boolean) {
    const b = this.boat; if (b.pilot) return b.pilot(dt, a, blocked);
    const big = this.bigs.find((q) => q === b), ski = b.len < 2, on = a.turbo && !b.anchor; for (const f of b.flames) { f.visible = on; f.scale.set(1, 1, 0.75 + Math.random() * 0.5); }
    driveHull(b, dt, { moveX: a.moveX, moveY: a.moveY, turbo: a.turbo, anchor: b.anchor }, this.waters(blocked)); const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
    const sp = Math.abs(b.speed), t = this.t, k = big ? 0.4 : ski ? 0.7 : 1; this.lean += (a.moveX * Math.min(1, sp / 12) - this.lean) * Math.min(1, dt * 5);
    b.g.position.set(b.pos.x, OCEAN_Y + Math.sin(t * 1.6) * 0.06 + sp * 0.012, b.pos.z);
    b.g.rotation.set((-sp * 0.012 + Math.sin(t * 1.3) * 0.02) * k, b.yaw, ski ? this.lean * 0.5 : a.moveX * Math.min(sp, 12) * 0.012 * k, 'YXZ');
    if (ski) { b.g.position.y += -0.12 + Math.abs(Math.sin(t * 5.5)) * Math.max(0, sp - 15) * 0.022; b.g.rotation.x = -0.05 - Math.min(0.16, sp * 0.006) + Math.sin(t * 5.5) * Math.max(0, sp - 15) * 0.004; }
    else b.g.rotation.x = Math.max(b.g.rotation.x, -0.2);
    b.prop.rotation.z += dt * b.speed * 6;
    if (sp > 3 && Math.random() < dt * (big ? 26 : on || ski ? 30 : 12)) { const side = b.half + 0.4, s = big ? rr(-side + 0.6, side - 0.6) : 0, back = big && Math.random() < 0.4 ? -b.len * 0.72 : b.len; this.fx.splash(new THREE.Vector3(b.pos.x - fx * back + fz * (back < 0 ? Math.sign(s) * side : s), OCEAN_Y, b.pos.z - fz * back - fx * (back < 0 ? Math.sign(s) * side : s)), OCEAN_Y, (big ? 0.5 : 0.25) + sp / 40); }
    big?.place();
    b.g.updateMatrixWorld(true);
    return b.seat.clone().applyMatrix4(b.g.matrixWorld);
  }
  /** Closest point on a pier to a spot, and how far it is. */
  nearDeck(p: THREE.Vector3) {
    let best = { p: new THREE.Vector3(), d: 1e9 };
    for (const q of this.piers) { if (q.gone?.() || p.x < q.x0 - 60 || p.x > q.x1 + 60 || p.z < q.z0 - 60 || p.z > q.z1 + 60) continue; const x = Math.max(q.x0 + 0.6, Math.min(q.x1 - 0.6, p.x)), z = Math.max(q.z0 + 0.6, Math.min(q.z1 - 0.6, p.z)), d = Math.hypot(x - p.x, z - p.z); if (d < best.d) best = { p: new THREE.Vector3(x, q.y, z), d }; }
    return best;
  }
  /** is this under (or on) a pier? */
  underPier(x: number, z: number) { return inPier(this.piers, x, z); }
}
