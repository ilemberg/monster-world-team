// Monsters who travel: two island hoppers fly between the airport and the secret island, and the
// WOBBLE FERRY (a boat with a face at both ends) sails between the dock and the island. At every
// stop monsters with suitcases climb out and others climb in. They run on their own, all day long.
import * as THREE from 'three';
import { Kit, signTex } from './kit';
import { makeHopper } from './bigPlanes';
import { lightM, eye, flame, type Plane } from './planeModel';
import { floats, type Boat } from './ocean';
import type { Particles } from '../fx/particles';
import type { R } from '../engine/physics';
import { monsterVoice, say } from '../audio/voice';
import type { Usable } from './interiors';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type World = InstanceType<R['World']>;
type V4 = [number, number, number, number];
const G = -0.27, STRIP_Y = 1.92, PI = Math.PI;
/** x, height, z, speed. From the stand at the airport, round to the runway's far end, off over the beach, to the island's strip. */
const OUT: V4[] = [[437, G, -312, 1], [437, G, -370, 8], [436, G, -412, 7], [428, G, -433, 5], [415, G, -436, 5], [406, G, -424, 6], [405, G, -400, 10], [405, G, -340, 28], [405, G, -250, 44], [405, G, -185, 50], [405, 9, -110, 52], [405, 34, 0, 54], [408, 62, 150, 56], [425, 78, 330, 56],
  [450, 80, 520, 56], [468, 66, 690, 52], [480, 40, 800, 46], [505, 20, 872, 40], [545, 8, 893, 36], [580, STRIP_Y, 893, 32], [640, STRIP_Y, 893, 22], [690, STRIP_Y, 896, 9], [716, STRIP_Y, 900, 5], [729, STRIP_Y, 894, 4], [721, STRIP_Y, 886, 4], [708, STRIP_Y, 886.5, 3], [698, STRIP_Y, 889, 1]];
const BACK: V4[] = [[698, STRIP_Y, 889, 1], [680, STRIP_Y, 892, 9], [640, STRIP_Y, 893, 28], [600, STRIP_Y, 893, 42], [570, STRIP_Y, 893, 47], [520, 12, 893, 50], [440, 34, 868, 52], [368, 58, 790, 55], [328, 78, 660, 56], [330, 80, 480, 56], [360, 66, 300, 54], [390, 44, 160, 48], [404, 23, 50, 42], [405, 8, -30, 38], [405, G, -92, 34], [405, G, -180, 22], [405, G, -245, 10], [409, G, -272, 6], [424, G, -287, 5], [435, G, -297, 3], [437, G, -312, 1]];
/** Once the island is gone: a trip out over the sea and back. */
const TOUR: V4[] = [...OUT.slice(0, 15), [448, 84, 660, 56], [400, 86, 740, 56], [348, 84, 670, 56], ...BACK.slice(9)];
const FERRY: V4[] = [[27, 0, 556, 0.6], [27, 0, 575, 4], [40, 0, 640, 11], [120, 0, 706, 13], [300, 0, 755, 13], [430, 0, 772, 13], [520, 0, 782, 12], [588, 0, 792, 7], [612, 0, 804, 4], [615.2, 0, 815, 2.5], [615.2, 0, 824, 0.6]];

/** A path with a speed at every point of it. */
class Leg {
  readonly c: THREE.CatmullRomCurve3; readonly len: number; private at: number[];
  constructor(private pts: V4[]) { const n = (pts.length - 1) * 24; this.c = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal'); this.c.arcLengthDivisions = n; const l = this.c.getLengths(n); this.len = l[n]; this.at = pts.map((_, i) => l[i * 24]); }
  speed(s: number) { let i = 1; while (i < this.at.length - 1 && s > this.at[i]) i++; const u = (s - this.at[i - 1]) / (this.at[i] - this.at[i - 1]); return this.pts[i - 1][3] + (this.pts[i][3] - this.pts[i - 1][3]) * Math.max(0, Math.min(1, u)); }
  pos(s: number, out: THREE.Vector3) { return this.c.getPointAt(Math.max(0, Math.min(1, s / this.len)), out); }
  dir(s: number, out: THREE.Vector3) { return this.c.getTangentAt(Math.max(0, Math.min(1, s / this.len)), out); }
}

/** A monster on holiday: sun hat, suitcase, in a hurry. */
class Tourist {
  readonly g = new THREE.Group(); readonly m: any; private bag: THREE.Mesh; ph: number;
  constructor(color: number, shape: string, eyes: number, top: string, hat: number, bag: number, i: number) {
    this.m = makeMonster({ color, shape, eyes, top, teeth: 'grin', size: 0.58 }); this.g.add(this.m.g); this.ph = i * 1.7;
    const h = new Kit(); h.cyl(0.62, 0.66, 0.05, hat, 0, 0, 0, {}, 22).ball(0.34, hat, 0, 0.02, 0, { sy: 0.75 }).cyl(0.36, 0.37, 0.09, 0xff5ca8, 0, 0.06, 0, {}, 20); const hm = h.mesh(this.m.inner); hm.position.y = (this.m.top ?? 1.6) - 0.12; hm.rotation.z = 0.12;
    const b = new Kit(); b.box(0.26, 0.5, 0.7, bag, 0, 0.27, 0).box(0.28, 0.08, 0.72, 0xffe14d, 0, 0.27, 0).add(new THREE.TorusGeometry(0.12, 0.03, 6, 12, PI), 0x2a2440, 0, 0.52, 0, { ry: PI / 2 }).cyl(0.07, 0.07, 0.03, 0xffffff, 0.14, 0.36, 0.18, { rz: PI / 2 }); this.bag = b.mesh(this.g); this.bag.position.set(0.72, 0.12, 0);
    this.g.visible = false;
  }
  walk(a: THREE.Vector3, b: THREE.Vector3, u: number, t: number, hop = 0) { this.g.visible = true; this.g.position.lerpVectors(a, b, u); this.g.position.y += Math.sin(Math.min(1, u * 3) * PI) * hop; this.g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); const T = t * 7 + this.ph; this.bag.rotation.x = Math.sin(T) * 0.25; poseMonster(this.m, t + this.ph, { hop: Math.abs(Math.sin(T)) * 0.13, step: T, tilt: Math.sin(T) * 0.12, emo: 'happy' }); }
}

/** One plane or ferry that goes to and fro. */
interface Trip { legs: Leg[]; leg: number; s: number; v: number; wait: number; dwell: number }
/** the way monsters walk at a stop: from the door to the ground, then to where they are going */
interface Stop { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3 }

interface Hopper extends Trip { g: THREE.Group; props: THREE.Object3D[]; hatch: THREE.Group; door: THREE.Vector3; body: InstanceType<R['RigidBody']>; bank: number; folk: Tourist[]; open: number; /** the child may take it and fly it (planeModel.ts) */ plane: Plane; /** left far away: it joins the timetable again when the other one is half a round ahead */ due?: boolean }

const STAND = 19, HELLO = ['We are going on holiday!', 'I packed nine toothbrushes!', 'The island has a volcano! Yay!', 'Is it lunch time yet?', 'I brought sand to the beach!', 'Wobble wobble!'];

export class Travel {
  readonly group = new THREE.Group();
  readonly planes: Hopper[] = [];
  private readonly tour = [new Leg(TOUR)];
  /** the ferry as a boat to drive: the captain moves over and the child sits up on the roof */
  readonly ferryBoat: Boat & { mine: boolean; idle: number };
  readonly ferry: Trip & { g: THREE.Group; back: boolean; folk: Tourist[]; crew: { m: any; ph: number }[] };
  private t = 0; private p = new THREE.Vector3(); private d = new THREE.Vector3(); private wasShut = false; private talk = 0; private puffs: THREE.InstancedMesh; private puffM = new THREE.Matrix4();
  private u: Usable = { p: new THREE.Vector3(), reach: 2.2, verb: () => 'Say hi', use: () => {} };

  /** `shut`: nobody travels to the island now (it is blowing up, or gone). */
  constructor(scene: THREE.Scene, RAPIER: R, world: World, private sea: number, private k: { shut: () => boolean; gone: () => boolean; fx: Particles }) {
    const g = this.group; g.name = 'travel'; scene.add(g);
    const colors = [0xff8a3c, 0x9be15d, 0x5ce1e6, 0xff7ab8, 0xffd23f, 0xb388ff, 0x4fd07a, 0xff5d5d], shapes = ['round', 'pear', 'bean', 'egg', 'squat', 'drop'], tops = ['horns', 'ears', 'tuft', 'antenna', 'floppy', 'spikes'];
    const tourist = (i: number) => { const t = new Tourist(colors[i % 8], shapes[(i * 2) % 6], 1 + (i % 3), tops[(i * 5) % 6], [0xf0d48a, 0xffffff, 0xe8b0d8][i % 3], [0x3d8bff, 0xff5d73, 0x7a5cff, 0x22c9a0][i % 4], i); g.add(t.g); return t; };
    const out = new Leg(OUT), back = new Leg(BACK);
    [[0x22b8c9, 0xff7ab8], [0xff8a3c, 0xffe14d]].forEach(([c, trim], i) => {
      const h = makeHopper(c, trim, i ? [...colors].reverse() : colors); g.add(h.g);
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); world.createCollider(RAPIER.ColliderDesc.cuboid(1.6, 1.4, 7.4).setTranslation(0, 2.7, -0.7), body);
      this.planes.push({ ...h, legs: [out, back], leg: i ? 0 : 1, s: i ? out.len : back.len, v: 0, wait: 5 + i * 1.5, dwell: STAND, body, bank: 0, folk: [0, 1, 2].map((q) => tourist(i * 3 + q)), open: 0 });
      const q = this.planes[i], P = q.plane; P.home.set(437, G, -312); P.homeYaw = PI; P.flying = true;
      P.host = { taken: () => { q.open = 0; q.hatch.rotation.z = 0; for (const f of q.folk) f.g.visible = false; }, back: () => { q.due = true; P.flying = true; } };
    });
    this.shelter(world, RAPIER); this.ferry = this.makeFerry(tourist); g.add(this.ferry.g);
    { const f = this.ferry.g; this.ferryBoat = { g: f, prop: new THREE.Object3D(), seat: new THREE.Vector3(0, 4.62, -2.42), yaw: 0, pos: new THREE.Vector3(), speed: 0, driven: false, turbo: 27, flames: [-1, 1].map((s) => flame(f, s * 1.1, 0.1, -7.5, 0.4, 4)), len: 7.7, max: 11, turn: 0.95, draft: 0.9, half: 2.5, called: 'ferry', mine: false, idle: 0 }; }
    this.puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.8 }), 7); this.puffs.frustumCulled = false; g.add(this.puffs);
    for (const q of this.planes) this.setPlane(q, 1 / 60); this.setFerry(0, 1e9);
  }
  /** things that move about, for the far-away check */
  get actors(): [THREE.Object3D, number][] { return [...this.planes.map((p) => [p.g, 620] as [THREE.Object3D, number]), [this.ferry.g, 420], ...[...this.planes.flatMap((p) => p.folk), ...this.ferry.folk].map((f) => [f.g, 120] as [THREE.Object3D, number])]; }

  /** A little waiting place on the tarmac by the hoppers' stand. */
  private shelter(world: World, RAPIER: R) {
    const k = new Kit(), L = new Kit(), x = 458, z = -316; for (const [a, b] of [[-3, -6], [3, -6], [-3, 6], [3, 6]]) k.cyl(0.14, 0.16, 3.4, 0xc9c3b6, x + a, G + 1.7, z + b); for (let i = 0; i < 8; i++) k.box(7.4, 0.18, 1.75, i % 2 ? 0xd4d0c6 : 0x22b8c9, x, G + 3.5, z - 6.1 + i * 1.75, { rz: 0.06 });
    for (const s of [-3.4, 0, 3.4]) { k.box(0.9, 0.16, 2.8, 0xff7ab8, x + 1.6, G + 0.55, z + s).box(0.16, 0.8, 2.8, 0xff7ab8, x + 2.05, G + 1.0, z + s).box(0.6, 0.5, 0.16, 0x6b7283, x + 1.6, G + 0.27, z + s - 1).box(0.6, 0.5, 0.16, 0x6b7283, x + 1.6, G + 0.27, z + s + 1); }
    for (let i = 0; i < 10; i++) L.ball(0.1, [0xffe14d, 0xff7ab8, 0x5ce1e6][i % 3], x - 3.6, G + 3.35, z - 6 + i * 1.33); k.mesh(this.group); this.group.add(new THREE.Mesh(L.geo(), lightM));
    const t = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.1), new THREE.MeshStandardMaterial({ map: signTex('ISLAND HOPPERS', '#0f6f86', '#ffe14d', 1024, 160), roughness: 0.6 })); t.position.set(x - 3.75, G + 4.2, z); t.rotation.y = -PI / 2; this.group.add(t); world.createCollider(RAPIER.ColliderDesc.cuboid(0.5, 0.6, 5).setTranslation(x + 1.7, G + 0.6, z));
  }
  private makeFerry(tourist: (i: number) => Tourist) {
    const g = new THREE.Group(), k = new Kit(), L = new Kit(), C = 0x22b8a0, T = 0xffc928, D = 0xb98a58, P = 0xd4d0c6;
    const stad = (hw: number, hl: number, d: number) => { const s = new THREE.Shape(); s.moveTo(hw, -hl + hw); s.lineTo(hw, hl - hw); s.absarc(0, hl - hw, hw, 0, PI, false); s.lineTo(-hw, -hl + hw); s.absarc(0, -hl + hw, hw, PI, PI * 2, false); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 }).rotateX(-PI / 2); };
    k.add(stad(2.45, 7.6, 1.3), C, 0, -0.45, 0).add(stad(2.2, 7.2, 0.6), 0x14806e, 0, -0.95, 0).add(stad(2.62, 7.8, 0.22), T, 0, 0.72, 0).add(stad(2.35, 7.5, 0.06), D, 0, 0.9, 0);
    // a face at both ends
    for (const e of [-1, 1]) { const q = new Kit(); q.origin(0, 0, 0, e > 0 ? 0 : PI); for (const s of [-1, 1]) { eye(q, s * 0.95, 0.75, 7.15, 0.55); q.ball(0.3, 0xff8fb0, s * 1.6, 0.1, 6.75, { sz: 0.5 }); } for (let i = 0; i <= 14; i++) { const a = (i / 14 - 0.5) * 1.5; q.ball(0.085, 0x23263a, Math.sin(a) * 2.5, 0.12 - Math.cos(a * 1.6) * 0.3, 5.15 + Math.cos(a) * 2.5); } const m = q.mesh(g); m.castShadow = false; }
    // railings, benches down both sides, a striped roof on posts, a wheel in the middle
    for (const s of [-1, 1]) { k.box(0.08, 0.08, 9.4, T, s * 2.3, 1.85, 0); for (let i = 0; i <= 6; i++) if (!(i === 3)) k.cyl(0.05, 0.05, 0.95, P, s * 2.3, 1.4, -4.7 + i * 1.57); k.box(0.75, 0.14, 3.2, 0xff7ab8, s * 1.75, 1.4, -2.9).box(0.75, 0.14, 3.2, 0xff7ab8, s * 1.75, 1.4, 2.9); for (const z of [-4.2, -1.6, 1.6, 4.2]) k.box(0.5, 0.45, 0.14, P, s * 1.75, 1.15, z); for (const z of [-4.8, 0, 4.8]) k.cyl(0.08, 0.08, 2.7, P, s * 2.25, 2.3, z); }
    for (let i = 0; i < 12; i++) k.box(5.2, 0.14, 0.92, i % 2 ? P : 0xff5d73, 0, 3.7, -5.06 + i * 0.92); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { k.cone(0.4, 0.5, i % 2 ? P : 0xff5d73, s * 2.6, 3.5, -5.06 + i * 0.92, { rx: PI, sx: 0.2 }, 8); L.ball(0.09, [0xffe14d, 0xff7ab8, 0x5ce1e6][i % 3], s * 2.62, 3.75, -5.06 + i * 0.92); }
    k.cyl(0.5, 0.62, 0.7, C, 0, 1.3, 0, {}, 18).cyl(0.08, 0.1, 0.9, T, 0, 2.0, 0).add(new THREE.TorusGeometry(0.42, 0.06, 8, 22), 0x8a5a30, 0, 2.4, 0, { rx: PI / 2 - 0.3 }); k.cyl(0.42, 0.5, 1.9, T, 0, 4.6, 0, {}, 18).cyl(0.5, 0.5, 0.3, 0x23263a, 0, 5.4, 0, {}, 18);
    // the captain's chair on the roof, with a wheel of its own: from up there the child drives it
    k.cyl(0.16, 0.24, 0.5, P, 0, 4.0, -2.5, {}, 12).box(0.86, 0.16, 0.74, 0xff7ab8, 0, 4.3, -2.5).box(0.86, 0.72, 0.14, 0xff7ab8, 0, 4.72, -2.9, { rx: -0.12 }).cyl(0.07, 0.1, 1.05, T, 0, 4.25, -1.62).add(new THREE.TorusGeometry(0.36, 0.055, 8, 20), 0x8a5a30, 0, 4.82, -1.66, { rx: PI / 2 - 0.75 }); for (let i = 0; i < 3; i++) k.box(0.68, 0.04, 0.05, 0x8a5a30, 0, 4.82, -1.66, { ry: (i / 3) * PI, rx: 0 });
    k.mesh(g); g.add(new THREE.Mesh(L.geo(), lightM)); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.72), new THREE.MeshStandardMaterial({ map: signTex('WOBBLE FERRY', '#ff5d73', '#ffffff', 1024, 136), roughness: 0.6 })); m.position.set(s * 2.72, 4.12, 0); m.rotation.y = s * PI / 2; g.add(m); }
    const crew: { m: any; ph: number }[] = []; const sit = (o: any, x: number, y: number, z: number, ry: number) => { const m = makeMonster({ teeth: 'grin', ...o }); m.g.position.set(x, y, z); m.g.rotation.y = ry; g.add(m.g); crew.push({ m, ph: crew.length * 2.1 }); return m; };
    { const m = sit({ color: 0x3d8bff, shape: 'pear', eyes: 1, top: 'none', size: 0.66 }, 0, 0.96, -0.95, 0), h = new Kit(); h.cyl(0.52, 0.44, 0.26, 0xffffff, 0, 0.16, 0, {}, 20).cyl(0.45, 0.47, 0.12, 0x23263a, 0, 0, 0, {}, 20).box(0.6, 0.05, 0.36, 0x23263a, 0, -0.02, 0.44).ball(0.1, T, 0, 0.12, 0.5); const q = h.mesh(m.inner); q.position.y = (m.top ?? 1.6) - 0.06; }
    sit({ color: 0xff7ab8, shape: 'round', eyes: 2, top: 'ears', size: 0.6, acc: 'shades', accColor: 0x23263a }, 1.7, 1.45, 2.4, -PI / 2); sit({ color: 0xffd23f, shape: 'egg', eyes: 3, top: 'spikes', size: 0.55 }, -1.7, 1.45, 3.3, PI / 2); sit({ color: 0x9be15d, shape: 'squat', eyes: 2, top: 'floppy', size: 0.6 }, -1.7, 1.45, -2.6, PI / 2);
    return { g, legs: [new Leg(FERRY)], leg: 0, s: 0, v: 0, wait: 12, dwell: 14, back: false, folk: [0, 1, 2, 3].map((i) => tourist(6 + i)), crew };
  }

  private setPlane(q: Hopper, dt: number) {
    const L = q.legs[q.leg], p = L.pos(q.s, this.p), d = L.dir(q.s, this.d), yaw = Math.atan2(d.x, d.z), was = q.g.rotation.y, turn = Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)) / Math.max(dt, 1e-3), air = q.v > 30 && p.y > 4;
    q.bank += ((air ? Math.max(-0.55, Math.min(0.55, -turn * 1.5)) : 0) - q.bank) * Math.min(1, dt * 1.6);
    q.g.position.set(p.x, p.y + (air ? Math.sin(this.t * 0.9 + q.dwell + q.leg) * 0.25 : 0), p.z); q.g.rotation.set(-Math.asin(Math.max(-1, Math.min(1, d.y))), yaw, q.bank, 'YXZ');
  }
  private setFerry(dt: number, eye: number) {
    const f = this.ferry, L = f.legs[0], p = L.pos(f.s, this.p), d = L.dir(f.s, this.d), t = this.t; f.g.position.set(p.x, floats(p.x, p.z, this.sea, 0.7) + 0.12 + Math.sin(t * 1.4) * 0.07, p.z); f.g.rotation.set(Math.sin(t * 1.1) * 0.02, Math.atan2(d.x, d.z), Math.sin(t * 1.7) * 0.05, 'YXZ');
    if (dt && f.v > 3 && eye < 160 && Math.random() < dt * 14) { const s = f.back ? -1 : 1; this.k.fx.splash(new THREE.Vector3(p.x + d.x * 7 * s + d.z * (Math.random() - 0.5) * 3, this.sea, p.z + d.z * 7 * s - d.x * (Math.random() - 0.5) * 3), this.sea, 0.5); }
    this.smoke(eye);
  }
  /** bubbles from the chimney */
  private smoke(eye: number) {
    const f = this.ferry, t = this.t;
    if (eye < 260) { f.g.updateMatrixWorld(true); for (let i = 0; i < 7; i++) { const u = (t * 0.35 + i / 7) % 1, q = new THREE.Vector3(Math.sin(i * 2.4 + t) * 0.4 * u, 5.6 + u * 3.4, 0).applyMatrix4(f.g.matrixWorld); this.puffs.setMatrixAt(i, this.puffM.makeScale(1, 1, 1).multiplyScalar(0.4 + u * 1.3 * (1 - u * 0.5)).setPosition(q)); } this.puffs.instanceMatrix.needsUpdate = true; } this.puffs.visible = eye < 260;
  }
  /** The monsters who get off, then the ones who get on. `at`: seconds since it stopped. */
  private passengers(folk: Tourist[], stop: Stop, at: number, dwell: number, n: number) {
    for (let i = 0; i < folk.length; i++) {
      const off = folk.length > n ? i < n : true, on = folk.length > n ? i >= n : true, j = i % n, t0 = 1.4 + j * 1.1, t1 = dwell / 2 + 0.6 + j * 1.0, D = dwell / 2 - 1.6 - j * 0.3; let q = -1, home = false;
      if (off && at > t0 && at < t0 + D) q = (at - t0) / D; else if (on && at > t1 && at < Math.min(dwell - 1, t1 + D)) { q = 1 - (at - t1) / D; home = true; }
      if (q < 0) { folk[i].g.visible = false; continue; }
      const u = 0.28, [a, b, k] = q < u ? [stop.a, stop.b, q / u] : [stop.b, stop.c, (q - u) / (1 - u)]; if (home) folk[i].walk(b, a, 1 - k, this.t, q < u ? 0.5 : 0); else folk[i].walk(a, b, k, this.t, q < u ? 0.5 : 0);
    }
  }
  private go(q: Trip, dt: number, stop: boolean, end: number) { const L = q.legs[q.leg], want = stop ? 0 : L.speed(q.s); q.v += Math.max(-26 * dt, Math.min(12 * dt, want - q.v)); if (!stop) q.v = Math.max(q.v, Math.min(want, 0.5)); q.s = Math.min(end, q.s + q.v * dt); }

  /** Is the way free? They swap stands at the same moment, so they never meet at one. */
  private clear(q: Hopper, kid: THREE.Vector3) { const o = this.planes.find((r) => r !== q)!; if (o.plane.mine || o.due) return true; if (this.k.gone()) return o.s > 250; return o.leg !== (q.leg + 1) % 2 || o.s >= o.legs[o.leg].len - 0.05 && o.wait >= o.dwell && (o.wait > 240 || Math.hypot(o.g.position.x - kid.x, o.g.position.z - kid.z) > 22); }
  /** A hopper the child left somewhere: it starts its round again where nobody looks, half a round behind the other one. */
  private rejoin(q: Hopper, kid: THREE.Vector3) {
    const o = this.planes.find((r) => r !== q)!, solo = o.plane.mine || o.due; if (this.k.gone()) q.legs = this.tour;
    const leg = q.legs.length > 1 ? (solo ? 1 : 1 - o.leg) : 0, at = q.legs[leg].pos(0, this.p); if (Math.hypot(at.x - kid.x, at.z - kid.z) < 320 || Math.hypot(q.g.position.x - kid.x, q.g.position.z - kid.z) < 250) return;
    if (!solo && (q.legs.length > 1 ? o.s > 60 && o.s < o.legs[o.leg].len - 5 : o.s < o.legs[0].len * 0.4 || o.s > o.legs[0].len * 0.6)) return;
    q.due = false; q.leg = leg; q.s = 0; q.v = 0; q.wait = 0; q.bank = 0;
  }
  /** what the ferry does while it is the child's: true when it has nothing else to do */
  private ferryHand(dt: number, eye: THREE.Vector3, kid: THREE.Vector3) {
    const B = this.ferryBoat, f = this.ferry, g = f.g; if (B.driven && !B.mine) { B.mine = true; for (const q of f.folk) q.g.visible = false; }
    if (!B.mine) { B.pos.set(g.position.x, this.sea, g.position.z); B.yaw = g.rotation.y; B.speed = 0; return false; }
    const near = g.position.distanceTo(eye), t = this.t; this.smoke(near); if (near < 90) for (const c of f.crew) poseMonster(c.m, t + c.ph, { emo: B.speed > 6 ? 'wow' : 'happy', waveR: Math.max(0, Math.sin(t * 0.6 + c.ph)), tilt: Math.sin(t * 1.7) * 0.06 });
    if (B.driven) { B.idle = 0; return true; }
    g.position.set(B.pos.x, this.sea + 0.06 + Math.sin(t * 1.4) * 0.07, B.pos.z); g.rotation.set(Math.sin(t * 1.1) * 0.02, B.yaw, Math.sin(t * 1.7) * 0.04, 'YXZ');
    // left far away: back to its round, starting at the dock
    B.idle = Math.hypot(B.pos.x - kid.x, B.pos.z - kid.z) > 380 && Math.hypot(27 - kid.x, 556 - kid.z) > 130 ? B.idle + dt : 0; if (B.idle > 45) { B.mine = false; f.s = 0; f.v = 0; f.back = false; f.wait = 0; }
    return true;
  }

  /** `kid`: the child or what they ride in, which a plane on the ground always stops for. */
  update(dt: number, eye: THREE.Vector3, kid: THREE.Vector3) {
    this.t += dt; this.talk -= dt; const shut = this.k.shut(), gone = this.k.gone();
    if (shut && !this.wasShut) { this.planes.forEach((q, i) => { if (q.plane.mine) return; q.leg = q.legs.length - 1; q.s = q.legs[q.leg].len; q.v = 0; q.wait = 4 + i * 45; }); const f = this.ferry; f.s = 0; f.v = 0; f.back = false; f.wait = 0; } this.wasShut = shut;
    for (const q of this.planes) {
      if (q.plane.mine) { q.v = 0; continue; } if (q.due) { this.rejoin(q, kid); if (q.due) continue; }
      const L = q.legs[q.leg], near = q.g.position.distanceTo(eye), by = near < 200 ? Math.hypot(q.g.position.x - kid.x, q.g.position.z - kid.z) : 999; q.plane.flying = q.s < L.len - 0.05;
      if (q.s >= L.len - 0.05) { // standing: monsters out, monsters in, and off again
        q.v = 0; q.wait += dt; q.open += ((q.wait > 0.7 && q.wait < q.dwell - 1.6 ? 1 : 0) - q.open) * Math.min(1, dt * 4); q.body.setEnabled(true);
        if (near < 150) { q.g.updateMatrixWorld(true); const w = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(q.g.matrixWorld); this.passengers(q.folk, { a: w(-1.7, 1.5, 2.68), b: w(-3.9, 0.02, 2.68), c: w(-13.5, 0.02, 5) }, q.wait, q.dwell, 3); } else for (const f of q.folk) f.g.visible = false;
        /* it waits while the child stands by it */ if (q.wait > q.dwell + (q.leg === 0 && !gone ? 28 : 0) /* the one on the island leaves later: the runway is free when it lands */ && (by > 22 || q.wait > 240) && (!shut || gone) && this.clear(q, kid)) { if (gone) q.legs = this.tour; q.leg = (q.leg + 1) % q.legs.length; q.s = 0; q.wait = 0; for (const f of q.folk) f.g.visible = false; }
      } else {
        q.body.setEnabled(false); q.open = 0; const p = q.g.position, low = this.p.copy(p), ahead = kid.clone().sub(low), f = L.dir(q.s, this.d), a = ahead.dot(f), side = Math.hypot(ahead.x - f.x * a, ahead.z - f.z * a), ground = p.y < 2.2;
        const o = this.planes.find((r) => r !== q)!.g.position, e = L.pos(L.len, this.p), full = q.s > L.len - 62 && Math.hypot(o.x - e.x, o.z - e.z) < 17; // somebody still stands there: wait your turn on the taxi way
        this.go(q, dt, full || ground && a > -2 && a < 13 + q.v * 1.1 && side < 5.5 && Math.abs(ahead.y) < 5, L.len);
      }
      if (near < 900) { this.setPlane(q, dt); q.hatch.rotation.z = q.open * 2.2; for (const r of q.props) r.rotation.z += dt * (q.s >= L.len - 0.05 && q.wait > 1 && q.wait < q.dwell - 3 ? 1.5 : 26); } else q.legs[q.leg].pos(q.s, q.g.position);
      if (q.s >= L.len - 0.05) { const a = q.g.rotation.y / 2; q.body.setTranslation(q.g.position, false); q.body.setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, false); }
    }
    // the ferry goes to and fro without ever turning round: it has a front at both ends
    if (this.ferryHand(dt, eye, kid)) return;
    const f = this.ferry, L = f.legs[0], near = f.g.position.distanceTo(eye), far = gone ? L.len * 0.62 : L.len, end = f.back ? 0 : far;
    if (Math.abs(f.s - end) < 0.05 || (!f.back && f.s > far)) {
      f.v = 0; f.wait += dt; const land = f.s < 1 || (!gone && f.s > L.len - 1);
      if (near < 130 && land) { f.g.updateMatrixWorld(true); const isle = f.s > 1, x = isle ? 619.6 : 31.2, y = isle ? 0.47 : 0.57, w = new THREE.Vector3(isle ? 1.5 : 1.5, 0.98, 0).applyMatrix4(f.g.matrixWorld), z = f.g.position.z; this.passengers(f.folk, { a: w, b: new THREE.Vector3(x, y, z), c: isle ? new THREE.Vector3(620.2, y, 843) : new THREE.Vector3(40, y, 541) }, f.wait, f.dwell, 2); } else for (const q of f.folk) q.g.visible = false;
      if (f.wait > f.dwell && !(shut && !gone) && (f.wait > 240 || Math.hypot(f.g.position.x - kid.x, f.g.position.z - kid.z) > 16)) { f.back = f.s > 1; f.wait = 0; for (const q of f.folk) q.g.visible = false; if (f.back) f.folk.push(...f.folk.splice(0, 2)); }
    } else {
      const want = L.speed(f.s), dist = Math.abs(end - f.s); f.v += Math.max(-4 * dt, Math.min(2 * dt, Math.min(want, 0.6 + dist * 0.5) - f.v)); f.v = Math.max(0.4, f.v); f.s += (f.back ? -1 : 1) * f.v * dt; f.s = f.back ? Math.max(0, f.s) : Math.min(end, f.s);
    }
    if (near < 700) this.setFerry(dt, near); else L.pos(f.s, f.g.position);
    if (near < 90) for (const c of f.crew) poseMonster(c.m, this.t + c.ph, { emo: this.talk > 0 ? 'laugh' : 'happy', talk: this.talk > 0 ? 1 : 0, waveR: Math.max(0, Math.sin(this.t * 0.6 + c.ph)), tilt: Math.sin(this.t * 1.7) * 0.06 });
  }
  /** E by a traveller: they tell you where they are off to. */
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    let b: { u: Usable; d: number } | null = null; const hi = (at: THREE.Vector3, up: number, seed: number, d: number) => { if (d > this.u.reach || (b && d > b.d)) return; this.u.p.copy(at); this.u.p.y += up; this.u.use = () => { if (this.talk > 0) return; this.talk = 2.6; say(HELLO[Math.floor(this.t * 3) % HELLO.length], monsterVoice(seed, 0.6)); }; b = { u: this.u, d }; };
    for (const q of this.planes) for (const f of q.folk) if (f.g.visible) hi(f.g.position, 1.7, f.ph * 7, f.g.position.distanceTo(p));
    for (const f of this.ferry.folk) if (f.g.visible) hi(f.g.position, 1.7, f.ph * 7, f.g.position.distanceTo(p));
    return b;
  }
}
