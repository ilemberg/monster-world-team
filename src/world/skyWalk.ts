// Up over the streets: glass walkways from roof to roof in a ring round the plaza and on to the
// child's own roof, two bubble lifts, small places to play on the roofs, and the giant slide that
// winds down round a whole skyscraper (the tower at -66, -66) into a pit of balls.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { noClimb, thin } from '../engine/thin';
import type { Usable } from './interiors';
import type { FollowCam } from '../engine/camera';
import type { Player } from '../actors/player';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import type { LearnUi } from '../ui/learnUi';
import { bakeMonster, Flock } from '../actors/bake';
import { say, monsterVoice } from '../audio/voice';
import { Kit, signTex } from './kit';
import { bulbs, shine } from './park/ride';

type World = InstanceType<R['World']>;
type Body = { x0: number; z0: number; x1: number; z1: number; H: number };
export interface SkyTools {
  sp: Sparkles; fx: Particles; player: Player; cam: FollowCam; ui: LearnUi;
  /** the elevator inside the slide's tower: doors shut, up or down, doors open */ elevator(to: THREE.Vector3, facing: number, name: string): void;
  look(yaw: number): void; startle(at: THREE.Vector3, r: number): void; nightMats: [THREE.Material, number][];
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), lerp = THREE.MathUtils.lerp;
const RAINBOW = [0xff5d73, 0xff9f43, 0xffd84d, 0x5fd38a, 0x45b8f2, 0x9a7bff], TOWER = { x: -66, z: -66 };
/** half as wide as a walkway: wide and easy to walk (ilya, 2026-12-25) */ const WIDE = 2.5;
const OFF = 27.4;  // the ring's walkways run this far from the middle of the plaza
const LAPS = 4.12; // how often the slide goes round

export class SkyWalk {
  readonly group = new THREE.Group(); readonly near = new THREE.Group(); readonly usables: Usable[] = [];
  /** on the slide, or in one of the lifts */ ride: 'slide' | 'lift' | null = null;
  hands = { x: 0, y: 0, push: false };
  private body: InstanceType<R['RigidBody']>; private t = 0;
  // the slide, one point a metre
  private P: THREE.Vector3[] = []; private T: THREE.Vector3[] = []; private S: THREE.Vector3[] = []; private U: THREE.Vector3[] = []; private s = 0; private v = 0; private a = 0; private av = 0; private said = 0;
  readonly q = new THREE.Quaternion(); /** how the camera leans: only a little */ readonly eye = new THREE.Quaternion(); readonly seat = V(0, 0, 0); private pit = V(0, 0, 0);
  private lifts: { g: THREE.Group; p: THREE.Vector3; top: number; y: number; to: number; out: THREE.Vector3; busy: boolean }[] = [];
  private pads: { p: THREE.Vector3; r: number; m: THREE.Mesh; t: number }[] = [];
  private flock: Flock[] = []; private folk: { path: number; u: number; v: number; side: number; look: number; wait: number }[] = []; private paths: { a: THREE.Vector3; b: THREE.Vector3; rise: number }[] = [];
  /** the museum's roof */ museumY = 0;
  private wheels: THREE.InstancedMesh; private spots: THREE.Vector3[] = [];

  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, private k: SkyTools, tiers: Body[], roofs: Body[]) {
    scene.add(this.group); this.group.add(this.near); this.group.name = 'skywalk';
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const roof = (x: number, z: number) => { const b = roofs.find((q) => Math.abs((q.x0 + q.x1) / 2 - x) < 1 && Math.abs((q.z0 + q.z1) / 2 - z) < 1)!; return { ...b, y: b.H + 1.16 }; };
    const NW = roof(-30.5, -30.5), NE = roof(30.5, -30.5), SE = roof(30.5, 30.5), SW = roof(-30.5, 30.5), MU = roof(-66, -22.5), SC = roof(-58.1, 22.5), HO = roof(-66, 66), [t1, t2, t3] = tiers.map((b) => ({ ...b, y: b.H + 1.16 }));
    this.museumY = MU.y; const k1 = new Kit(), glass = new Kit(), bd = new Kit(true), small = new Kit();

    // ---------- the walkways ----------
    const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, rise: number) => this.bridge(k1, glass, bd, V(x0, y0, z0), V(x1, y1, z1), rise);
    B(NW.x1, NW.y, -OFF, NE.x0, NE.y, -OFF, 1.3); B(OFF, NE.y, NE.z1, OFF, SE.y, SE.z0, 1.6); B(SE.x0, SE.y, OFF, SW.x1, SW.y, OFF, 1.3); B(-OFF, SW.y, SW.z0, -OFF, NW.y, NW.z1, 1.6);
    B(MU.x1, MU.y, -OFF, NW.x0, NW.y, -OFF, 0.2); B(-58, MU.y, MU.z0, -58, t1.y, t1.z1, 0.4); B(-58, SC.y, SC.z0, -58, MU.y, MU.z1, 0.4); B(SW.x0, SW.y, OFF, SC.x1, SC.y, OFF, 0.2); B(-57, SC.y, SC.z1, -57, HO.y, HO.z0 + 0.3, 0.2);

    // ---------- floors, railings and what there is to do on each roof ----------
    type Gap = [number, number]; // a gap in a railing: middle and half width
    const fence = (b: Body & { y: number }, g: { n?: Gap[]; s?: Gap[]; w?: Gap[]; e?: Gap[] }, c: number, inset = 0.35) => {
      const x0 = b.x0 + inset, x1 = b.x1 - inset, z0 = b.z0 + inset, z1 = b.z1 - inset;
      const side = (gaps: Gap[] | undefined, from: number, to: number, put: (a: number, e: number) => void) => { let at = from; for (const [m, h] of (gaps ?? []).slice().sort((p, q) => p[0] - q[0])) { if (m - h > at + 0.2) put(at, m - h); at = m + h; } if (to > at + 0.2) put(at, to); };
      side(g.n, x0, x1, (a, e) => this.rail(k1, glass, V(a, b.y, z0), V(e, b.y, z0), c)); side(g.s, x0, x1, (a, e) => this.rail(k1, glass, V(a, b.y, z1), V(e, b.y, z1), c));
      side(g.w, z0, z1, (a, e) => this.rail(k1, glass, V(x0, b.y, a), V(x0, b.y, e), c)); side(g.e, z0, z1, (a, e) => this.rail(k1, glass, V(x1, b.y, a), V(x1, b.y, e), c));
    };
    const G = WIDE + 0.1, floor = (b: Body & { y: number }, c: number, c2: number, step = 2.2) => { const nx = Math.round((b.x1 - b.x0 - 1) / step), nz = Math.round((b.z1 - b.z0 - 1) / step), w = (b.x1 - b.x0 - 1) / nx, d = (b.z1 - b.z0 - 1) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k1.box(w - 0.04, 0.05, d - 0.04, (i + j) % 2 ? c : c2, b.x0 + 0.5 + (i + 0.5) * w, b.y, b.z0 + 0.5 + (j + 0.5) * d); };
    const bench = (x: number, y: number, z: number, ry: number, c: number) => { small.origin(x, y, z, ry).box(1.9, 0.1, 0.5, c, 0, 0.5, 0).box(1.9, 0.5, 0.1, c, 0, 0.85, -0.24, { rx: -0.12 }); for (const s of [-1, 1]) small.box(0.1, 0.5, 0.45, 0x5b6480, s * 0.8, 0.25, 0); small.origin(0, 0, 0); this.box(x, y + 0.4, z, 0.95, 0.4, 0.3, ry); };
    const tub = (x: number, y: number, z: number, w: number, d: number, n: number) => { small.box(w, 0.6, d, 0xc98a5a, x, y + 0.3, z).box(w - 0.15, 0.06, d - 0.15, 0x5a3d28, x, y + 0.6, z); for (let i = 0; i < n; i++) { const a = x + ((i * 0.618) % 1 - 0.5) * (w - 0.5), c = z + ((i * 0.377) % 1 - 0.5) * (d - 0.4), h = 0.25 + (i % 3) * 0.14; small.cyl(0.02, 0.03, h, 0x3f9e4f, a, y + 0.62 + h / 2, c, {}, 5).ball(0.13, RAINBOW[i % 6], a, y + 0.66 + h, c, { sy: 0.7 }).ball(0.2, i % 2 ? 0x4fae6a : 0x6cc26a, a + 0.12, y + 0.66, c + 0.08, { sy: 0.7 }); } this.box(x, y + 0.35, z, w / 2, 0.35, d / 2); };
    // north west: a garden over the plaza
    floor(NW, 0x8fd08a, 0x7cc47c); fence(NW, { e: [[-OFF, G]], s: [[-OFF, G]], w: [[-OFF, G]] }, 0xf3b6b0);
    tub(-34.6, NW.y, -34.9, 3.2, 1.1, 13); tub(-29.6, NW.y, -34.9, 3.6, 1.1, 14); tub(-35.6, NW.y, -30.6, 1.1, 3.4, 12); bench(-31.4, NW.y, -32.4, 0, 0xff9f43);
    // north east: a lookout with a big telescope, and the bubble lift
    floor(NE, 0xa9c6f0, 0x93b4e8); fence(NE, { w: [[-OFF, G]], s: [[OFF, G]] }, 0x9fd6c8);
    { const x = 33.4, z = -33.2, y = NE.y; small.cyl(1.5, 1.6, 0.25, 0x5b6fd8, x, y + 0.12, z, {}, 24).cyl(0.14, 0.22, 1.2, 0xc9ced8, x, y + 0.8, z).cyl(0.26, 0.36, 2.1, 0xffc928, x, y + 1.75, z, { rx: 1.2, ry: 0 }, 16).cyl(0.38, 0.38, 0.12, 0x2b2f55, x, y + 2.12, z + 1.0, { rx: 1.2 }, 16).ball(0.3, 0xff5d73, x, y + 1.4, z); this.box(x, y + 0.7, z, 0.4, 0.7, 0.4);
      this.usables.push({ p: V(x, y + 2.9, z), reach: 2.6, verb: () => 'Look through the telescope', use: () => this.k.look(Math.atan2(-x, -z)) }); } tub(28, NE.y, -35.2, 3, 0.9, 11); bench(34.8, NE.y, -28.4, -Math.PI / 2, 0xff5d9a);
    // south east: trampolines in the sky
    floor(SE, 0xffd9a8, 0xffc98a); fence(SE, { w: [[OFF, G]], n: [[OFF, G]] }, 0xffd84d); for (const [x, z, r, c] of [[33.4, 33.2, 2.1, 0], [28.6, 33.8, 1.7, 3], [33.8, 28.2, 1.7, 4]]) this.pad(V(x, SE.y, z), r, RAINBOW[c]);
    // south west: tables under umbrellas, and the other lift
    floor(SW, 0xf5c6d8, 0xf0b0c8); fence(SW, { e: [[OFF, G]], n: [[-OFF, G]], w: [[OFF, G]] }, 0xff8fc7);
    for (const [x, z, c] of [[-34.2, 34.2, 0xff5d73], [-28.6, 34.4, 0x45b8f2], [-34.4, 30, 0xffd84d]]) { const y = SW.y; small.cyl(0.75, 0.75, 0.08, 0xf2e4c8, x, y + 0.78, z, {}, 18).cyl(0.07, 0.07, 2.6, 0xc9ced8, x, y + 1.3, z).cone(1.6, 0.7, c, x, y + 2.75, z, {}, 10).cyl(0.13, 0.09, 0.26, 0xff9f43, x + 0.35, y + 0.95, z).cyl(0.13, 0.09, 0.26, 0x9a7bff, x - 0.3, y + 0.95, z + 0.2); for (const s of [-1, 1]) small.cyl(0.28, 0.32, 0.45, c, x + s * 1.15, y + 0.22, z); this.box(x, y + 0.42, z, 0.6, 0.42, 0.6); this.spots.push(V(x + 1.15, y + 0.32, z), V(x - 1.15, y + 0.32, z)); }
    // the museum's roof: a great big dinosaur skeleton looks over the edge at the street
    floor(MU, 0xd8cdb8, 0xcabda4, 4.2); fence(MU, { e: [[-OFF, G]], n: [[-58, G]], s: [[-58, G]] }, 0xe3d0b0); this.bones(small, V(-69.5, MU.y, -20.5));
    bench(-62.4, MU.y, -33.4, 0, 0x9a7bff); bench(-55.4, MU.y, -17, -Math.PI / 2, 0x45b8f2); tub(-53.2, MU.y, -13, 2.6, 2.6, 18);
    // over the street: a field of giant pinwheels
    floor(SC, 0xb9e6f2, 0xa3dbec); fence(SC, { n: [[-58, G]], e: [[OFF, G]], s: [[-57, G]] }, 0x45b8f2);
    const pins: THREE.Vector3[] = []; for (let i = 0; i < 9; i++) { const x = -62.9 + (i % 3) * 1.4 + (i > 5 ? 6.2 : 0), z = 11.6 + (i * 5.3) % 13, h = 2 + (i % 3) * 0.8; if (Math.abs(x + 58) < WIDE + 0.4) continue; small.cyl(0.05, 0.07, h, 0xffffff, x, SC.y + h / 2, z, {}, 7); pins.push(V(x, SC.y + h, z + 0.12)); }
    { const q = new Kit(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; q.add(new THREE.ConeGeometry(0.3, 0.95, 4), RAINBOW[i], Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0, { rz: a - Math.PI / 2 + 0.35, sz: 0.25 }); } q.ball(0.14, 0xffffff, 0, 0, 0.08); this.wheels = new THREE.InstancedMesh(q.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), pins.length); shine(this.wheels, 0.5); this.wheels.userData.pins = pins; this.wheels.frustumCulled = false; this.near.add(this.wheels); }
    for (const [x, z, c] of [[-62.4, 32.6, 0xff9f43], [-62.2, 29.4, 0x5fd38a]]) { for (const s of [-1, 1]) small.cyl(0.08, 0.1, 1.7, 0x8a5a36, x + s * 1.5, SC.y + 0.85, z); small.cyl(0.55, 0.55, 2.5, c, x, SC.y + 0.95, z, { rz: Math.PI / 2, sy: 1, sz: 0.5, sx: 0.35 }, 12); this.box(x, SC.y + 0.5, z, 1.4, 0.5, 0.45); this.spots.push(V(x, SC.y + 0.86, z)); }

    // ---------- the tower with the slide ----------
    fence(t1, { s: [[-58, G]] }, 0x9a7bff); { const y = t1.y; for (let i = 0; i < 40; i++) { const h = (t1.x1 - t1.x0) / 2 - 1.7, a = i / 40 * 4, e = Math.floor(a), f = (a - e) * 2 - 1, [x, z] = e === 0 ? [f, 1] : e === 1 ? [1, -f] : e === 2 ? [-f, -1] : [-1, f]; k1.box(e % 2 ? 2.4 : 2.56, 0.05, e % 2 ? 2.56 : 2.4, RAINBOW[i % 6], TOWER.x + x * h, y + (i % 2) * 0.004, TOWER.z + z * h); } }
    floor(t3, 0xffe29a, 0xffd46a); this.slideTrack(t1, t2, t3); fence(t3, { e: [[this.start.z, 1.5]] }, 0xff5d73);
    // elevator doors at the street, on the walkway's level and on the very top
    const doors: [THREE.Vector3, number, string][] = [[V(-59.4, 0, t1.z1), 0, 'street'], [V(-63.6, t1.y, t2.z1), 0, 'walk'], [V(TOWER.x - 2.6, t3.y, TOWER.z - 3.2), 0, 'top']];
    doors.forEach(([p, , n], i) => {
      k1.box(2.5, 3.3, 0.5, 0x5b3fd0, p.x, p.y + 1.65, p.z + (n === 'top' ? 0 : 0.1)).box(0.92, 2.5, 0.12, 0xcfd6e4, p.x - 0.48, p.y + 1.27, p.z + 0.36).box(0.92, 2.5, 0.12, 0xcfd6e4, p.x + 0.48, p.y + 1.27, p.z + 0.36).ball(0.42, 0xf0ecff, p.x, p.y + 3.55, p.z + 0.1).ball(0.2, 0x15162e, p.x, p.y + 3.55, p.z + 0.44).cone(0.2, 0.6, 0xffc928, p.x - 0.75, p.y + 3.6, p.z, { rz: 0.3 }).cone(0.2, 0.6, 0xffc928, p.x + 0.75, p.y + 3.6, p.z, { rz: -0.3 });
      if (n === 'top') k1.box(2.5, 3.3, 1.6, 0x6d50e0, p.x, p.y + 1.65, p.z - 0.8), this.box(p.x, p.y + 1.7, p.z - 0.6, 1.25, 1.7, 0.95); else this.box(p.x, p.y + 1.7, p.z + 0.1, 1.25, 1.7, 0.3);
      const go = (j: number) => { const [q] = doors[j]; this.k.elevator(V(q.x, q.y + 0.05, q.z + 1.7), 0, ['', 'Sky walk', 'The very top'][j]); };
      if (i === 0) this.usables.push(this.slideUp = { p: V(p.x - 0.7, p.y + 2.9, p.z + 1.1), reach: 1.7, verb: () => 'Ride up to the giant slide', use: () => go(2) }, { p: V(p.x + 1.3, p.y + 2.9, p.z + 1.1), reach: 1.7, verb: () => 'Ride up to the sky walk', use: () => go(1) });
      if (i === 1) this.usables.push({ p: V(p.x - 0.7, p.y + 2.9, p.z + 1.1), reach: 1.7, verb: () => 'Ride up to the giant slide', use: () => go(2) }, { p: V(p.x + 1.3, p.y + 2.9, p.z + 1.1), reach: 1.7, verb: () => 'Ride down to the street', use: () => go(0) });
      if (i === 2) this.usables.push({ p: V(p.x, p.y + 2.9, p.z + 1.1), reach: 1.9, verb: () => 'Ride down', use: () => go(1) });
    });
    this.usables.push({ p: V(this.start.x - 1.6, t3.y + 2.6, this.start.z), reach: 2.2, verb: () => (this.ride ? '' : 'Slide down'), name: 'the giant slide', use: () => this.whee() });
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.35), this.glow(signTex('GIANT SLIDE', '#ff3d6e', '#fff6d8', 1024, 256))); m.position.set(-59.4, 5.3, t1.z1 + 0.5); this.group.add(m); k1.box(5.8, 1.7, 0.25, 0xffc928, -59.4, 5.3, t1.z1 + 0.3); }

    // ---------- the bubble lifts ----------
    this.lift(k1, V(22.6, 0, -22.6), NE.y, V(25.6, NE.y, -25.6)); this.lift(k1, V(-22.6, 0, 22.6), SW.y, V(-25.6, SW.y, 25.6));

    const m1 = k1.mesh(this.group, { roughness: 0.6 }); shine(m1, 0.22); shine(small.mesh(this.near, { roughness: 0.65 }), 0.22); const bm = bd.mesh(this.group); bm.material = bulbs.m; bm.castShadow = false;
    const gm = new THREE.Mesh(glass.geo(), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.26, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })); this.group.add(gm);
    this.crowd(); for (let i = 0; i < this.body.numColliders(); i++) noClimb.add(this.body.collider(i).handle); this.group.traverse((o) => { o.userData.noCollide = true; });
  }
  private glow(map: THREE.Texture) { const m = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0, roughness: 0.5 }); this.k.nightMats.push([m, 1.1]); return m; }
  private box(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0) { return this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }), this.body); }
  /** a solid beam from a to b */
  private beam(a: THREE.Vector3, b: THREE.Vector3, hw: number, hh: number, see = false) {
    const d = b.clone().sub(a), l = d.length(), q = new THREE.Quaternion().setFromRotationMatrix(this.frame(d.normalize())), m = a.clone().lerp(b, 0.5), c = this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hw, hh, l / 2 + 0.03).setTranslation(m.x, m.y, m.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }), this.body); if (see) thin.add(c.handle);
  }
  private frame(T: THREE.Vector3) { const S = new THREE.Vector3().crossVectors(UP, T).normalize(), U = new THREE.Vector3().crossVectors(T, S); return new THREE.Matrix4().makeBasis(S, U, T); }
  /** a glass railing */
  private rail(k: Kit, glass: Kit, a: THREE.Vector3, b: THREE.Vector3, c: number) {
    const d = b.clone().sub(a), l = d.length(), n = Math.max(1, Math.round(l / 2.2)), m = this.frame(d.clone().normalize()).setPosition(a.clone().lerp(b, 0.5)); k.at.copy(m); glass.at.copy(m);
    k.box(0.12, 0.1, l + 0.1, c, 0, 1.14, 0); glass.box(0.04, 0.92, l, 0xffffff, 0, 0.6, 0); for (let i = 0; i <= n; i++) k.box(0.1, 1.14, 0.1, 0xe4e8f2, 0, 0.57, (i / n - 0.5) * l);
    k.origin(0, 0, 0); glass.origin(0, 0, 0); this.beam(a.clone().setY(a.y + 0.75), b.clone().setY(b.y + 0.75), 0.07, 0.75, true);
  }
  private bridge(k: Kit, glass: Kit, bd: Kit, a: THREE.Vector3, b: THREE.Vector3, rise: number) {
    const len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.round(len / 2), at = (u: number) => a.clone().lerp(b, u).setY(lerp(a.y, b.y, u) + rise * 4 * u * (1 - u)), side = V(-(b.z - a.z) / len, 0, (b.x - a.x) / len), W = WIDE, id = this.paths.length;
    this.paths.push({ a, b, rise });
    for (let i = 0; i < n; i++) {
      const p = at(i / n), q = at((i + 1) / n), l = p.distanceTo(q), d = q.clone().sub(p).normalize(), m = this.frame(d).setPosition(p.clone().lerp(q, 0.5)); k.at.copy(m); glass.at.copy(m);
      k.box(W * 2 - 0.5, 0.12, l * 0.94, RAINBOW[(i + id) % 6], 0, -0.06, 0).box(0.3, 0.34, l + 0.04, 0xf1ecff, -W, -0.1, 0).box(0.3, 0.34, l + 0.04, 0xf1ecff, W, -0.1, 0).box(W * 2, 0.1, 0.2, 0xb9aee6, 0, -0.2, 0);
      for (const s of [-1, 1]) { k.box(0.1, 0.09, l + 0.04, 0xffffff, s * W, 1.14, 0).box(0.09, 1.1, 0.09, 0xe4e8f2, s * W, 0.57, -l / 2); glass.box(0.04, 0.9, l, 0xffffff, s * W, 0.6, 0); }
      if (i % 2 === 0) for (const s of [-1, 1]) bd.at.copy(m), bd.ball(0.09, RAINBOW[(i / 2) % 6], s * W, 1.27, 0);
    }
    // hoops to walk through, all colours, with bulbs on them, and a keel like a smile underneath
    const hoops = Math.max(1, Math.round(len / 8)); for (let i = 0; i < hoops; i++) { const u = (i + 0.5) / hoops, p = at(u), h = Math.atan2(b.x - a.x, b.z - a.z); k.origin(p.x, p.y, p.z, h).add(new THREE.TorusGeometry(W + 0.12, 0.11, 7, 22, Math.PI), RAINBOW[(i + id) % 6], 0, 1.1, 0, { sy: 1.25 }); for (const s of [-1, 1]) k.cyl(0.11, 0.11, 1.2, RAINBOW[(i + id) % 6], s * (W + 0.12), 0.5, 0, {}, 7); bd.origin(p.x, p.y, p.z, h); for (let j = 1; j < 9; j++) { const g = (j / 9) * Math.PI; bd.ball(0.1, RAINBOW[j % 6], Math.cos(g) * (W + 0.12), 1.1 + Math.sin(g) * (W + 0.12) * 1.25 + 0.12, 0); } }
    k.origin(0, 0, 0); if (len > 30) { const pts = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return at(u).add(V(0, -0.35 - Math.sin(u * Math.PI) * 2.6, 0)); }); for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3(pts.map((p) => p.clone().addScaledVector(side, s * 1.7))); k.add(new THREE.TubeGeometry(c, 40, 0.16, 6), 0x9a7bff); } for (let i = 1; i < 12; i++) { const p = at(i / 12), q = pts[i]; k.cyl(0.06, 0.06, p.y - q.y, 0xcfc6f2, p.x + side.x * 1.7, (p.y + q.y) / 2, p.z + side.z * 1.7, {}, 6).cyl(0.06, 0.06, p.y - q.y, 0xcfc6f2, p.x - side.x * 1.7, (p.y + q.y) / 2, p.z - side.z * 1.7, {}, 6); } }
    const c = Math.max(1, Math.round(len / 4)); for (let i = 0; i < c; i++) { const p = at(i / c), q = at((i + 1) / c); if (!i) p.addScaledVector(q.clone().sub(p).normalize(), -0.5); if (i === c - 1) q.addScaledVector(q.clone().sub(at(i / c)).normalize(), 0.5); const dn = V(0, -0.2, 0); this.beam(p.clone().add(dn), q.clone().add(dn), W + 0.1, 0.2); for (const s of [-1, 1]) this.beam(p.clone().addScaledVector(side, s * (W + 0.05)).add(V(0, 0.75, 0)), q.clone().addScaledVector(side, s * (W + 0.05)).add(V(0, 0.75, 0)), 0.07, 0.75, true); }
  }
  private pad(p: THREE.Vector3, r: number, c: number) {
    const g = new THREE.Group(); g.position.copy(p); this.near.add(g); new Kit().add(new THREE.TorusGeometry(r, 0.16, 8, 30), c, 0, 0.3, 0, { rx: Math.PI / 2 }).cyl(r, r, 0.24, 0xffffff, 0, 0.12, 0, {}, 26).mesh(g);
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 26), new THREE.MeshStandardMaterial({ color: 0x2b2f55, roughness: 0.6 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.26; g.add(m); this.pads.push({ p, r, m, t: 0 });
  }
  /** a long-necked dinosaur made of bones, 17 m from nose to tail */
  private bones(k: Kit, p: THREE.Vector3) {
    const C = 0xe9dfc4, D = 0xcfc09a, spine = new THREE.CatmullRomCurve3([[-9.5, 1.1, 1.4], [-6, 2.6, 0.6], [-3, 4.0, 0], [0, 4.5, 0], [2.6, 4.2, 0.2], [4.4, 5.4, 1.4], [5.4, 7.4, 3.6], [6.0, 8.8, 6.4]].map((q) => V(q[0], q[1], q[2])));
    k.origin(p.x, p.y, p.z).add(new THREE.TubeGeometry(spine, 60, 0.13, 6), D); for (let i = 0; i <= 44; i++) { const q = spine.getPoint(i / 44), w = 0.2 + Math.sin((i / 44) * Math.PI) * 0.22; k.ball(w, C, q.x, q.y, q.z, { sy: 0.8 }).cone(w * 0.4, w * 1.6, C, q.x, q.y + w * 1.1, q.z, {}, 5); }
    for (let i = 0; i < 8; i++) { const x = -2.6 + i * 0.66, y = spine.getPoint(0.36 + i * 0.035).y, r = 1.35 + Math.sin((i / 7) * Math.PI) * 0.5; for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(r, 0.09, 6, 14, Math.PI * 0.86), C, x, y - r * 0.95, 0, { ry: Math.PI / 2, rz: 0, sx: s }); }
    for (const [x, z] of [[-2.7, 1.1], [-2.7, -1.1], [2.2, 1.0], [2.2, -1.0]]) { k.cyl(0.14, 0.18, 2.0, C, x, 3.1, z, { rx: z > 0 ? 0.14 : -0.14 }, 8).ball(0.32, C, x, 2.1, z * 1.1).cyl(0.12, 0.15, 1.9, C, x, 1.1, z * 1.12, {}, 8).box(0.8, 0.24, 0.6, C, x + 0.15, 0.14, z * 1.12); this.box(p.x + x, p.y + 1.4, p.z + z * 1.1, 0.35, 1.4, 0.35); }
    // the head, grinning at the street below
    k.origin(p.x + 6.1, p.y + 9.0, p.z + 7.0, 0.1).ball(0.75, C, 0, 0.1, 0, { sz: 1.5, sy: 0.8 }).box(0.9, 0.26, 1.5, C, 0, -0.55, 0.45, { rx: 0.2 }); for (const s of [-1, 1]) { k.ball(0.26, 0x2a2233, s * 0.5, 0.28, 0.4).ball(0.1, 0xffd84d, s * 0.62, 0.3, 0.52); for (let i = 0; i < 5; i++) k.cone(0.07, 0.24, 0xfffdf2, s * 0.32, -0.3, 0.2 + i * 0.2, { rx: Math.PI }, 5).cone(0.07, 0.2, 0xfffdf2, s * 0.34, -0.36, 0.1 + i * 0.2, {}, 5); } k.origin(0, 0, 0);
  }

  // ---------- the slide ----------
  private start = V(0, 0, 0);
  private slideTrack(t1: Body & { y: number }, t2: Body & { y: number }, t3: Body & { y: number }) {
    /** a point on a square with round corners: u goes once round, from the south east corner to the west */
    const sq = (u: number, h: number, r: number): [number, number] => {
      const st = 2 * (h - r), q = (Math.PI / 2) * r, side = st + q; let d = (((u % 1) + 1) % 1) * side * 4; const e = Math.floor(d / side), c = Math.cos(e * Math.PI / 2), s = Math.sin(e * Math.PI / 2); d -= e * side; d -= q / 2; let x: number, z: number;
      if (d < 0) { const g = d / r; x = h - r + Math.sin(-g) * r; z = h - r + Math.cos(-g) * r; } else if (d < st) { x = h - r - d; z = h; } else { const g = (d - st) / r; x = -(h - r) - Math.sin(g) * r; z = h - r + Math.cos(g) * r; }
      return [x * c - z * s, x * s + z * c];
    };
    const h1 = (t1.x1 - t1.x0) / 2 + 2.7, h2 = (t2.x1 - t2.x0) / 2 + 2.5, h3 = (t3.x1 - t3.x0) / 2 + 2.3, ss = (a: number, b: number, x: number) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const pts: THREE.Vector3[] = [], N = 150, yTop = t3.y + 0.35, L0 = 1.02, L1 = 2.55; // the laps where it moves out to the next tier
    // how high at each lap: gentle round the top, faster and faster to the ground
    const ys: [number, number][] = [[0, yTop], [0.12, yTop - 1.1], [L0, t2.y + 3.0], [L1, t1.y + 4.4], [LAPS - 0.16, 1.75], [LAPS, 0.85]], yAt = (l: number) => { let i = 0; while (i < ys.length - 2 && l > ys[i + 1][0]) i++; const f = (l - ys[i][0]) / (ys[i + 1][0] - ys[i][0]); return lerp(ys[i][1], ys[i + 1][1], f); };
    for (let i = 0; i <= N; i++) { const l = (i / N) * LAPS, h = h3 + (h2 - h3) * ss(L0 - 0.12, L0 + 0.1, l) + (h1 - h2) * ss(L1 - 0.1, L1 + 0.1, l), [x, z] = sq(l - LAPS + 0.985, h, 4.6); let y = 0; for (let j = -3; j <= 3; j++) y += yAt(Math.max(0, Math.min(LAPS, l + j * 0.035))); pts.push(V(TOWER.x + x, y / 7, TOWER.z + z)); }
    const p0 = pts[0], p1 = pts[1], run = p1.clone().sub(p0).setY(0).normalize(); void run;
    pts.splice(0, 3); const f = pts[0]; this.start.set(t3.x1 - 1.0, t3.y, f.z - 4.2); pts.unshift(V(t3.x1 - 1.2, yTop + 0.25, f.z - 4.2), V(t3.x1 + 0.6, yTop, f.z - 3.6));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 3000; const L = Math.round(curve.getLength());
    for (let i = 0; i <= L; i++) { this.P.push(curve.getPointAt(i / L)); this.T.push(curve.getTangentAt(i / L).normalize()); }
    for (let i = 0; i <= L; i++) { const a = this.T[Math.max(0, i - 4)], b = this.T[Math.min(L, i + 4)], turn = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / 8, T = this.T[i], S = new THREE.Vector3().crossVectors(UP, T).normalize(), lean = THREE.MathUtils.clamp(turn * 2.4, -0.5, 0.5); S.applyAxisAngle(T, lean); this.S.push(S); this.U.push(new THREE.Vector3().crossVectors(T, S)); }
    const end = this.P[L]; this.pit.set(end.x, 0, end.z + 2.6);
    // the channel: a round half pipe in rainbow stripes, thick enough to see from outside
    const K = 12, RI = 1.0, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), ring: [number, number][] = []; for (let j = 0; j <= K; j++) { const g = Math.PI * (1 + j / K); ring.push([Math.cos(g) * RI, Math.sin(g) * RI + 0.1]); } for (let j = K; j >= 0; j--) { const g = Math.PI * (1 + j / K); ring.push([Math.cos(g) * (RI + 0.12), Math.sin(g) * (RI + 0.12) + 0.1]); } const M = ring.length;
    for (let i = 0; i <= L; i++) { const p = this.P[i], S = this.S[i], U = this.U[i]; ring.forEach(([x, y], j) => { pos.push(p.x + S.x * x + U.x * y, p.y + S.y * x + U.y * y + RI, p.z + S.z * x + U.z * y); c.set(j > K ? 0x7b5cf0 : RAINBOW[Math.floor(j / (K + 1) * 6)]); if (j <= K && Math.floor(i / 3) % 6 === 0) c.lerp(new THREE.Color(0xffffff), 0.45); col.push(c.r, c.g, c.b); }); }
    for (let i = 0; i < L; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, b, a + M, b, b + M, a + M); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; shine(m, 0.55); this.group.add(m);
    // hoops over it, and arms that hold it to the wall
    const k = new Kit(), bd = new Kit(true); for (let i = 14, n = 0; i < L - 14; i += 13, n++) { const p = this.P[i], at = new THREE.Matrix4().makeBasis(this.S[i], this.U[i], this.T[i]).setPosition(p.x, p.y + RI, p.z); k.at.copy(at); bd.at.copy(at); k.add(new THREE.TorusGeometry(1.22, 0.1, 6, 20, Math.PI), RAINBOW[n % 6], 0, 0.1, 0, { sy: 1.25 }); for (let j = 1; j < 8; j++) { const q = (j / 8) * Math.PI; bd.ball(0.1, RAINBOW[(n + j) % 6], Math.cos(q) * 1.22, 0.1 + Math.sin(q) * 1.52 + 0.1, 0); } }
    k.at.identity(); for (let i = 8; i < L - 6; i += 7) { const p = this.P[i], b = p.y > t2.y + 1 ? t3 : p.y > t1.y + 1.2 ? t2 : t1, hw = (b.x1 - b.x0) / 2, dx = p.x - TOWER.x, dz = p.z - TOWER.z, wx = THREE.MathUtils.clamp(dx, -hw, hw), wz = THREE.MathUtils.clamp(dz, -hw, hw), a = V(TOWER.x + wx, p.y - 1.5, TOWER.z + wz), e = V(p.x, p.y - 0.05, p.z), d = e.clone().sub(a), l = d.length(); if (a.y < (b === t1 ? 0.4 : b === t2 ? t1.y : t2.y) + 0.3 || l > 6) continue; const mid = a.clone().lerp(e, 0.5), q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), eu = new THREE.Euler().setFromQuaternion(q); k.cyl(0.13, 0.17, l, 0xcfc6f2, mid.x, mid.y, mid.z, { rx: eu.x, ry: eu.y, rz: eu.z }, 7).box(0.7, 0.7, 0.7, 0x7b5cf0, a.x, a.y, a.z); }
    // the ball pit at the bottom
    const P = this.pit; k.origin(P.x, 0, P.z); for (const s of [-1, 1]) k.box(0.4, 0.75, 5.6, 0xff5ca8, s * 2.6, 0.37, 0).box(5.6, 0.75, 0.4, s > 0 ? 0xffd84d : 0x45b8f2, 0, s > 0 ? 0.37 : 0.3, s * 2.6, { sy: s > 0 ? 1 : 0.7 }); k.box(5.2, 0.1, 5.2, 0x5b3fd0, 0, 0.06, 0); k.origin(0, 0, 0);
    shine(k.mesh(this.group, { roughness: 0.5 }), 0.4); const bm = bd.mesh(this.group); bm.material = bulbs.m; bm.castShadow = false;
    const n = 620, balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.35 }), n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { balls.setMatrixAt(i, m4.makeTranslation(P.x + ((i * 0.6180339) % 1 - 0.5) * 4.8, 0.22 + (i % 3) * 0.13 + Math.sin(i * 1.7) * 0.05, P.z + ((i * 0.7548777) % 1 - 0.5) * 4.8)); balls.setColorAt(i, c.set(RAINBOW[(i + Math.floor(i / 3)) % 6])); } balls.receiveShadow = true; balls.frustumCulled = false; this.near.add(balls);
  }
  private whee() {
    const P = this.k.player; this.ride = 'slide'; this.s = 0.5; this.v = 3; this.a = this.av = 0; this.said = 0; P.setSolid(false); this.sit(); this.k.cam.pitch = 0.3; say('Three, two, one, wheeeee!', monsterVoice(71, 0.5));
  }
  private sit() {
    const i = Math.min(this.P.length - 2, Math.floor(this.s)), f = this.s - i, p = this.P[i].clone().lerp(this.P[i + 1], f), T = this.T[i].clone().lerp(this.T[i + 1], f).normalize(), S = this.S[i].clone().lerp(this.S[i + 1], f).normalize(), U = new THREE.Vector3().crossVectors(T, S).normalize();
    // swinging up the sides of the channel
    const r = 0.72, s = Math.sin(this.a), c = Math.cos(this.a), at = p.clone().addScaledVector(UP, 1.1).addScaledVector(S, -s * r).addScaledVector(U, -c * r + 0.05), u2 = U.clone().multiplyScalar(c).addScaledVector(S, s), s2 = new THREE.Vector3().crossVectors(u2, T); this.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(s2, u2, T));
    { const g = this.a * 0.3 - Math.asin(THREE.MathUtils.clamp(S.y, -1, 1)) * 0.6, S0 = new THREE.Vector3().crossVectors(UP, T).normalize(), U0 = new THREE.Vector3().crossVectors(T, S0).applyAxisAngle(T, -g); this.eye.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(U0, T), U0, T)); }
    this.seat.copy(at).addScaledVector(u2, 0.55); this.k.player.seat = { x: this.seat.x, y: this.seat.y, z: this.seat.z, facing: Math.atan2(T.x, T.z), legsOut: true }; this.k.player.orient = this.q;
  }

  // ---------- the lifts ----------
  private lift(k: Kit, p: THREE.Vector3, top: number, out: THREE.Vector3) {
    const h = Math.atan2(out.x - p.x, out.z - p.z), g = new THREE.Group(); g.position.copy(p); this.group.add(g);
    // a striped mast against the building's corner, a landing at the top
    k.origin(p.x, 0, p.z, h); for (let y = 0; y < top + 3; y += 1.5) k.cyl(0.24, 0.24, 1.5, RAINBOW[Math.round(y / 1.5) % 6], 0.95, y + 0.75, 1.15, {}, 9).cyl(0.24, 0.24, 1.5, RAINBOW[Math.round(y / 1.5 + 3) % 6], -0.95, y + 0.75, 1.15, {}, 9); k.box(2.3, 0.3, 0.5, 0x7b5cf0, 0, top + 3.1, 1.15).ball(0.5, 0xf0ecff, 0, top + 3.7, 1.15).ball(0.24, 0x15162e, 0, top + 3.7, 0.74).cyl(1.55, 1.7, 0.14, 0x7b5cf0, 0, 0.08, 0, {}, 26).cyl(1.3, 1.3, 0.05, 0xffd84d, 0, 0.17, 0, {}, 26);
    k.box(1.9, 0.2, 3.2, 0xffd84d, 0, top - 0.09, 2.6); k.origin(0, 0, 0); { const a = V(p.x, top - 0.1, p.z).addScaledVector(V(Math.sin(h), 0, Math.cos(h)), 1.2), b = V(out.x, top - 0.1, out.z); this.beam(a, b, 0.95, 0.12); } for (const s of [-1, 1]) this.box(p.x + Math.cos(h) * s * 0.95 + Math.sin(h) * 1.15, top / 2, p.z - Math.sin(h) * s * 0.95 + Math.cos(h) * 1.15, 0.24, top / 2 + 1.5, 0.24);
    const cab = new Kit().cyl(1.05, 0.8, 0.22, 0x7b5cf0, 0, 0.02, 0, {}, 24).cyl(1.0, 1.0, 0.05, 0xffd84d, 0, 0.15, 0, {}, 24).add(new THREE.TorusGeometry(1.24, 0.07, 7, 30), 0xff5ca8, 0, 1.15, 0, { rx: Math.PI / 2 }).cone(0.3, 0.5, 0xffc928, 0, 2.55, 0).mesh(g, { roughness: 0.4 }); shine(cab, 0.5);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.3, 28, 20), new THREE.MeshPhysicalMaterial({ color: 0xd9f2ff, transparent: true, opacity: 0.24, roughness: 0.02, clearcoat: 1, iridescence: 1, depthWrite: false })); m.position.y = 1.15; m.scale.y = 1.05; g.add(m);
    const L = { g, p: p.clone(), top, y: 0, to: 0, out: out.clone(), busy: false }; this.lifts.push(L);
    this.usables.push({ p: V(p.x, 2.9, p.z), reach: 2.6, verb: () => (this.ride ? '' : 'Ride the bubble up'), use: () => this.go(L, 1) }, { p: V(p.x + Math.sin(h) * 1.7, top + 2.6, p.z + Math.cos(h) * 1.7), reach: 2.2, verb: () => (this.ride ? '' : 'Ride the bubble down'), use: () => this.go(L, 0) });
  }
  private in: SkyWalk['lifts'][number] | null = null;
  private go(L: SkyWalk['lifts'][number], to: number) { this.in = L; this.ride = 'lift'; L.busy = true; L.to = to ? L.top : 0; L.y = to ? 0 : L.top; this.k.player.setSolid(false); this.k.sp.burst(V(L.p.x, L.y + 1, L.p.z), 26, [0xd9f2ff, 0xffffff, 0xff9ecb], 3, 0.1, -1); if (to) say(['Up, up, up!', 'Hold on to your hat!', 'Bloop! Here we go!'][(Math.random() * 3) | 0], monsterVoice(71, 0.5)); }

  /** 60 times a second */
  step(dt: number) {
    const P = this.k.player;
    for (const L of this.lifts) if (!L.busy) { const near = Math.hypot(P.position.x - L.p.x, P.position.z - L.p.z) < 40; if (near) L.to = P.position.y > L.top - 4 ? L.top : 0; L.y += THREE.MathUtils.clamp(L.to - L.y, -14 * dt, 14 * dt); }
    if (this.ride === 'lift') {
      const L = this.in!, left = Math.abs(L.to - L.y), gone = Math.abs(L.y - (L.to ? 0 : L.top)), v = Math.min(8.5, 1.4 + gone * 2.2, 0.7 + left * 2); L.y += Math.sign(L.to - L.y) * Math.min(left, v * dt);
      const f = Math.atan2(-L.out.x + L.p.x, -L.out.z + L.p.z); P.carry = { x: L.p.x, y: L.y + 0.18, z: L.p.z, facing: f };
      if (left < 0.01) { this.ride = null; L.busy = false; P.carry = null; P.setSolid(true); const q = L.to ? L.out : V(L.p.x - (L.out.x - L.p.x) * 0.62, 0.1, L.p.z - (L.out.z - L.p.z) * 0.62); P.teleport(L.p.x, L.y + 0.25, L.p.z, L.to ? f + Math.PI : f); P.walkTo(q.x, q.z, 3); }
      return;
    }
    if (this.ride !== 'slide') return;
    const i = Math.min(this.P.length - 2, Math.floor(this.s)), T = this.T[i], n = this.P.length - 1, b = this.T[Math.min(n, i + 5)], a = this.T[Math.max(0, i - 5)], turn = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / 10;
    this.v += (-T.y * 9.81 * 1.25 - 0.0042 * this.v * this.v - 0.15 + (this.hands.push ? 1.6 : 0)) * dt; this.v = THREE.MathUtils.clamp(this.v, 5, 21); if (n - this.s < 12) this.v = Math.max(8, this.v - 14 * dt); this.s += this.v * dt;
    this.av += (-Math.sin(this.a) * 9.81 * 1.3 + this.v * this.v * turn * 0.42 + this.hands.x * 13 - this.av * 1.7) * dt; this.a = THREE.MathUtils.clamp(this.a + this.av * dt, -1.35, 1.35); if (Math.abs(this.a) >= 1.35) this.av *= -0.2;
    P.act = { emo: 'laugh', cheer: Math.sin(this.t * 2.2) > 0 ? 1 : 0.3 };
    if (this.s > n * (0.22 + this.said * 0.26) && this.said < 3) { say(['Wheeeeeee!', 'Round and round and round we go!', 'Faster! Faster! Ha ha ha!'][this.said++], monsterVoice(71, 0.5)); }
    if (this.s >= n - 0.5) { // splash into the balls
      this.ride = null; P.seat = null; P.orient = null; P.act = null; P.setSolid(true); P.teleport(this.pit.x, 0.9, this.pit.z - 0.8, 0); P.vel.set(0, 6, 0); P.grounded = false; this.k.sp.burst(this.pit.clone().setY(0.8), 130, RAINBOW, 8, 0.24, -9); this.k.cam.kick(0.12, 0.4); this.k.startle(this.pit, 14); say('Sploosh! Again! Again!', monsterVoice(71, 0.5)); return;
    }
    this.sit();
  }
  get speed() { return THREE.MathUtils.clamp((this.v - 6) / 16, 0, 1); }
  bail() { if (this.ride !== 'slide') return; this.s = this.P.length - 1.2; }

  // ---------- monsters out for a walk up here ----------
  private crowd() {
    const looks: Record<string, unknown>[] = [{ color: 0xff8a5c, shape: 'round', eyes: 1, top: 'horns', teeth: 'grin' }, { color: 0x58c8b8, shape: 'pear', eyes: 3, top: 'stalks', teeth: 'fang' }, { color: 0xc08cff, shape: 'egg', eyes: 2, top: 'ears', teeth: 'grin' }, { color: 0xffc44d, shape: 'bean', eyes: 2, top: 'antenna', teeth: 'grin' }];
    looks.forEach((l, i) => this.flock.push(new Flock(bakeMonster({ ...l, size: 0.8, seed: 520 + i }, { emo: 'happy', waveR: i % 2 ? 0.7 : 0 }), 6, this.near).light()));
    for (let i = 0; i < 16; i++) this.folk.push({ path: i % 9, u: (i * 0.37) % 1, v: (0.9 + (i % 4) * 0.25) * (i % 2 ? 1 : -1), side: i % 2 ? 1.3 : -1.3, look: i % 4, wait: 0 });
  }
  /** once a frame: `kid` is where the child is, `out` they are on foot outside */
  update(dt: number, kid: THREE.Vector3, out: boolean) {
    this.t += dt; for (const L of this.lifts) L.g.position.y = L.y + (this.in === L && this.ride ? 0 : Math.sin(this.t * 1.6) * 0.03);
    const far = Math.hypot(Math.max(0, Math.abs(kid.x + 20) - 60), Math.max(0, Math.abs(kid.z) - 70)); this.near.visible = far < 170; if (!this.near.visible) return;
    const pins = this.wheels.userData.pins as THREE.Vector3[], m = new THREE.Matrix4(); pins.forEach((p, i) => this.wheels.setMatrixAt(i, m.makeRotationZ(this.t * (1.2 + (i % 3) * 0.7) + i).setPosition(p))); this.wheels.instanceMatrix.needsUpdate = true;
    const n = this.flock.map(() => 0);
    this.folk.forEach((w, i) => {
      const { a, b, rise } = this.paths[w.path], len = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, u = w.u, x = lerp(a.x, b.x, u) - uz * w.side, z = lerp(a.z, b.z, u) + ux * w.side, y = lerp(a.y, b.y, u) + rise * 4 * u * (1 - u), near = Math.hypot(x - kid.x, z - kid.z) < 2.2 && Math.abs(y - kid.y) < 2; let h = Math.atan2(ux * Math.sign(w.v), uz * Math.sign(w.v)), hop = Math.abs(Math.sin(this.t * 6 + i)) * 0.1;
      if (near) { h = Math.atan2(kid.x - x, kid.z - z); hop = Math.abs(Math.sin(this.t * 8)) * 0.22; } else if (w.wait > 0) { w.wait -= dt; h = Math.atan2(uz, -ux) + (w.side > 0 ? Math.PI : 0); hop = 0; } else { w.u += (w.v * dt) / len; if (w.u > 0.97 || w.u < 0.03) { w.u = THREE.MathUtils.clamp(w.u, 0.03, 0.97); w.v *= -1; w.side *= -1; } else if (Math.random() < dt * 0.05) w.wait = 3 + Math.random() * 4; }
      this.flock[w.look].set(n[w.look]++, x, y + hop, z, 0, h, near || w.wait > 0 ? 0 : Math.sin(this.t * 6 + i) * 0.06);
    });
    this.spots.forEach((p, i) => { const l = i % 4; if (n[l] < 6) this.flock[l].set(n[l]++, p.x, p.y, p.z, i > 5 ? -1.2 : 0, i > 5 ? Math.PI / 2 : i % 2 ? Math.PI / 2 : -Math.PI / 2, 0, 0.85, Math.sin(this.t * 2 + i) * 0.03); });
    this.flock.forEach((f, i) => f.done(n[i]));
    for (const p of this.pads) { p.t = Math.max(0, p.t - dt); p.m.position.y = 0.26 - Math.sin(p.t * 18) * p.t * 0.4; const P = this.k.player; if (out && P.grounded && Math.abs(kid.y - p.p.y) < 0.9 && Math.hypot(kid.x - p.p.x, kid.z - p.p.z) < p.r) { P.bounce(14); p.t = 0.5; this.k.sp.burst(V(kid.x, p.p.y + 0.5, kid.z), 10, undefined, 2.5, 0.08, -3); } }
  }
  /** where the slide's elevator is on the street, and the nearest way up to the walkways */
  readonly door = V(-59.4, 0, -51.4); readonly bubble = V(21.6, 0, -21.6);
  /** where the giant slide starts, up on the roof */ get top() { return this.start; } /** the ball pit where it ends */ get end() { return this.pit; }
  /** a place on the slide, so many metres in front of the child who is on it */ ahead(m: number) { return this.P[Math.min(this.P.length - 1, Math.floor(this.s + m))]; }
  /** up on a roof or a walkway of this place */
  up(p: THREE.Vector3) { return p.y > 20 && p.x > -82 && p.x < 40 && p.z > -82 && p.z < 52; }
  /** the street elevator's button up to the giant slide, for a child at its doors */
  toSlide(p: THREE.Vector3): Usable | null { return !this.ride && p.y < 3 && Math.hypot(p.x - this.door.x, p.z - this.door.z - 1.1) < 3 ? this.slideUp : null; } private slideUp!: Usable;
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.ride) return null; let b: { u: Usable; d: number } | null = null; for (const u of this.usables) { if (p.y > u.p.y || u.p.y - p.y > 4) continue; const d = Math.hypot(u.p.x - p.x, u.p.z - p.z); if (d < u.reach && (!b || d < b.d) && u.verb()) b = { u, d }; } return b;
  }
  /** lights for the night */
  lights(put: (kind: 'post' | 'stud', x: number, y: number, z: number, c: number, s?: number) => void) { for (const { a, b, rise } of this.paths) { const n = Math.max(1, Math.round(a.distanceTo(b) / 12)); for (let i = 0; i <= n; i++) { const u = i / n; put('stud', lerp(a.x, b.x, u), lerp(a.y, b.y, u) + rise * 4 * u * (1 - u) + 0.03, lerp(a.z, b.z, u), RAINBOW[i % 6], 1.1); } } }
}
