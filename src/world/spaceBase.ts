// The secret space base east of the city, behind a tall fence. Two silly guards stand at the
// gate: the child tries a trick, answers their questions, and the gate opens (for good, saved
// per kid). On the pad stands the government's spaceship. Three small control puzzles start it,
// then it lifts off with a lot of smoke; space itself is another place (space.ts). Coming home
// it lands on the same pad. Everything here is static except the guards, the gate, the radar
// dish and the ship.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
import type { R } from '../engine/physics';
import type { Usable } from './interiors';
import type { FunTools } from './cityFun';
import { noClimb } from '../engine/thin';
import { say, monsterVoice, stopVoice } from '../audio/voice';
import { Kit, signTex } from './kit';
import { Smoke, bigText, makeFire, tickFire, whiteOut, type Shot } from '../fx/rocket';

type World = InstanceType<R['World']>;
/** the fence: x0..x1, z0..z1, with the gate in the middle of the west side */
export const BASE = { x0: 392, x1: 492, z0: 104, z1: 196, x: 442, z: 150 };
export const PAD = new THREE.Vector3(452, 0, 150);
const GATE = { x: BASE.x0, z: 150, half: 5 };
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** The spaceship: chubby, with a face, stub wings with a booster on each, a glass dome, standing on three legs. Its nose points to +z. */
export function shipModel() {
  const g = new THREE.Group(), q = new Kit(), W = 0xd4d8e4, B = 0x3d5fe0, Rd = 0xff5470, Y = 0xffc928, D = 0x555b70, G = 0x9aa3b8, X = Math.PI / 2;
  q.ball(2.1, W, 0, 2.7, 0, { sy: 0.86, sz: 1.75 }).ball(1.35, Rd, 0, 2.6, 2.75, { sz: 1.05, sy: 0.9 }).cyl(2.1, 2.1, 0.5, B, 0, 2.7, -0.2, { rx: X, sz: 0.88 }, 32).cyl(1.7, 1.7, 0.35, Y, 0, 2.7, -2.0, { rx: X, sz: 0.88 }, 32).cone(0.16, 0.9, G, 0, 2.62, 4.5, { rx: X }, 10).ball(0.13, Y, 0, 2.62, 4.95);
  for (const s of [-1, 1]) {
    q.box(3.2, 0.24, 1.9, B, s * 3.0, 2.3, -1.0, { rz: s * 0.16, ry: s * 0.32 }).box(3.0, 0.1, 0.3, Y, s * 3.05, 2.45, -0.15, { rz: s * 0.16, ry: s * 0.32 });
    q.ball(0.52, 0xffffff, s * 0.62, 3.15, 3.3, { sz: 0.6 }).ball(0.25, 0x1b1b2f, s * 0.6, 3.15, 3.62, { sz: 0.6 }).ball(0.08, 0xffffff, s * 0.66, 3.25, 3.76);
    // round windows with a gold ring, lines of rivets, a small fin at the back
    for (const z of [-1.15, 2.05]) q.cyl(0.3, 0.3, 0.12, Y, s * (z > 0 ? 1.62 : 1.92), 2.95, z, { rz: X }, 20).cyl(0.22, 0.22, 0.14, 0x1b2a5a, s * (z > 0 ? 1.63 : 1.93), 2.95, z, { rz: X }, 18);
    for (let i = 0; i < 7; i++) { const a = -0.5 + i * 0.28; q.ball(0.055, G, s * Math.cos(a) * 2.11, 2.7 + Math.sin(a) * 1.82, 0.14).ball(0.055, G, s * Math.cos(a) * 2.11, 2.7 + Math.sin(a) * 1.82, -0.54); }
    q.box(0.18, 1.3, 1.3, Rd, s * 1.25, 3.9, -2.55, { rx: -0.45, rz: -s * 0.55 });
  }
  q.box(1.1, 0.14, 0.2, 0x1b1b2f, 0, 2.3, 4.05).box(0.2, 0.2, 0.1, 0xffffff, -0.25, 2.24, 4.14).box(0.22, 1.9, 1.5, Rd, 0, 4.7, -2.5, { rx: -0.4 }).cyl(0.95, 1.25, 1.0, D, 0, 2.6, -3.6, { rx: X }, 24).add(new THREE.TorusGeometry(1.2, 0.09, 8, 28), Y, 0, 2.6, -4.05).cyl(0.7, 0.95, 0.5, 0x2a2e40, 0, 2.6, -3.95, { rx: X }, 20).cyl(1.05, 1.05, 0.2, B, 0, 4.18, 0.5, { sz: 1.15 }, 24).box(0.9, 0.3, 0.3, 0x2a3358, 0, 4.42, 1.35);
  q.mesh(g, { roughness: 0.35, metalness: 0.1 });
  // the three legs fold up into the belly
  const legs = new THREE.Group(); legs.position.y = 1.75; g.add(legs); { const l = new Kit(); for (const s of [-1, 1]) l.cyl(0.13, 0.13, 1.9, G, s * 1.5, -0.85, 0.9, { rz: s * 0.22 }).cyl(0.5, 0.56, 0.16, D, s * 1.72, -1.67, 0.9); l.cyl(0.13, 0.13, 1.9, G, 0, -0.85, -1.8).cyl(0.5, 0.56, 0.16, D, 0, -1.67, -1.8).mesh(legs, { roughness: 0.4, metalness: 0.2 }); }
  // a booster on each wing tip: they fall off high up
  const pods = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 4.5, 2.6, -1.4); g.add(p); new Kit().cyl(0.44, 0.44, 2.7, W, 0, 0, 0, { rx: X }, 22).cone(0.44, 1.0, Rd, 0, 0, 1.85, { rx: X }, 22).cyl(0.46, 0.46, 0.22, B, 0, 0, 0.7, { rx: X }, 22).cyl(0.46, 0.46, 0.22, Y, 0, 0, -0.6, { rx: X }, 22).cyl(0.4, 0.6, 0.6, D, 0, 0, -1.6, { rx: X }, 20).box(0.1, 0.9, 0.7, Rd, 0, 0.5, -1.0, { rx: -0.4 }).mesh(p, { roughness: 0.35, metalness: 0.1 }); return p; });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.24, roughness: 0.05, depthWrite: false })); dome.position.set(0, 4.15, 0.5); dome.scale.set(1, 1.35, 1.15); g.add(dome);
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), new THREE.MeshStandardMaterial({ map: signTex('SPACE 1', '#f4f5fa', '#3d5fe0', 384, 128), roughness: 0.5 })); for (const s of [-1, 1]) { const b = badge.clone(); b.position.set(s * 2.12, 2.55, 0.95); b.rotation.y = s * Math.PI / 2; g.add(b); }
  const main = makeFire(0.95, 7), side = pods.map((p) => { const f = makeFire(0.5, 4.2); f.g.position.set(0, 0, -1.85); p.add(f.g); return f; }); main.g.position.set(0, 2.6, -4.1); g.add(main.g);
  return { g, legs, pods, /** 0 the legs are out, 1 folded away */ fold(k: number) { legs.scale.y = Math.max(0.001, 1 - k); legs.visible = k < 0.98; }, /** how hard the engines burn */ burn(k: number, boosters = k) { main.set(k); for (const f of side) f.set(boosters); }, /** where the child sits */ seat: new THREE.Vector3(0, 4.02, 0.4) };
}
export type Ship = ReturnType<typeof shipModel>;

interface BaseTools extends FunTools { ask(title: string, icon: string, note: string): Promise<boolean | null>; reading(): boolean; onSpace(): void; hidePets(on: boolean): void; usingPad(): boolean }

export class SpaceBase {
  group = new THREE.Group();
  ship: Ship = shipModel();
  /** going up or coming down: the child sits in the ship */
  fly: 'up' | 'down' | null = null;
  /** the player's hands during the launch: steer, and hold for full power */
  hands = { x: 0, y: 0, push: false };
  private smoke: Smoke; private bed = new THREE.Group(); private rod: THREE.Mesh; private arms: THREE.Group[] = []; private beacons: THREE.Mesh; private glow: THREE.Mesh;
  private stage: 'raise' | 'count' | 'ready' | 'fire' | 'lift' | 'drop' | 'tip' = 'raise'; private said = 0; private h = 0; private vel = 0; private tilt = 0; private roll = 0; private power = 0; private push = 0; private shake = 0; private sway = new THREE.Vector2(); private orient = new THREE.Quaternion();
  private ft = 0; private t = 0; private quiz = false; private outT = 0; private talk = 0;
  private guards: { m: any; p: THREE.Vector3; home: THREE.Vector3; u: Usable }[] = [];
  private bar: THREE.Group; private barCol: any; private open = 0; private dish: THREE.Group; private lamps: THREE.Mesh;
  private uShip: Usable = { p: new THREE.Vector3(PAD.x, 7.2, PAD.z), reach: 6.5, verb: () => 'Climb into the spaceship', use: () => { void this.start(); } };
  get busy() { return this.fly != null || this.quiz; }
  private get allowed() { return !!this.k.learner()?.p.space?.in; }

  constructor(scene: THREE.Scene, RAPIER: R, world: World, private k: BaseTools) {
    scene.add(this.group); this.group.name = 'spacebase'; const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), q = new Kit();
    const solid = (x: number, y: number, z: number, hx: number, hy: number, hz: number) => { const c = world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z), body); noClimb.add(c.handle); return c; };
    const { x0, x1, z0, z1 } = BASE, Y = -0.3;
    // concrete, a road from the city to the gate and on to the pad, painted lines
    q.box(x1 - x0, 0.3, z1 - z0, 0x868b9f, BASE.x, Y + 0.12, BASE.z); solid(BASE.x, Y + 0.02, BASE.z, (x1 - x0) / 2, 0.25, (z1 - z0) / 2);
    q.box(x0 - 226, 0.14, 8, 0x5a5f74, (x0 + 226) / 2, Y + 0.1, GATE.z); for (let x = 232; x < x0 - 4; x += 8) q.box(3.4, 0.03, 0.3, 0xffe08a, x, Y + 0.19, GATE.z);
    q.box(44, 0.04, 8, 0x5a5f74, x0 + 22, Y + 0.29, GATE.z);
    q.cyl(13, 13.6, 0.5, 0x7d8296, PAD.x, Y + 0.3, PAD.z, {}, 40).cyl(11.4, 11.4, 0.04, 0xffc928, PAD.x, Y + 0.57, PAD.z, {}, 40).cyl(10.7, 10.7, 0.05, 0x7d8296, PAD.x, Y + 0.58, PAD.z, {}, 40); for (let i = 0; i < 12; i++) { const a = i * 0.5236; q.cyl(0.3, 0.35, 0.5, i % 2 ? 0xff5470 : 0xffffff, PAD.x + Math.cos(a) * 12.4, Y + 0.7, PAD.z + Math.sin(a) * 12.4); }
    { const c = world.createCollider(RAPIER.ColliderDesc.cylinder(0.27, 13.2).setTranslation(PAD.x, Y + 0.3, PAD.z), body); void c; }
    // the fence: posts, wires and a stripe on top
    const run = (ax: number, az: number, bx: number, bz: number) => { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 5), ry = Math.atan2(bx - ax, bz - az) - Math.PI / 2, mx = (ax + bx) / 2, mz = (az + bz) / 2; for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; q.cyl(0.13, 0.15, 5.2, 0x4a5068, x, 2.4, z, {}, 8).ball(0.24, i % 2 ? 0xff5470 : 0xffc928, x, 5.1, z); } for (const y of [0.9, 1.7, 2.5, 3.3, 4.1]) q.box(L, 0.05, 0.05, 0x8d94ad, mx, y, mz, { ry }); q.box(L, 0.32, 0.12, 0xffc928, mx, 4.75, mz, { ry }); solid(mx, 3, mz, Math.abs(bx - ax) / 2 + 0.2, 6, Math.abs(bz - az) / 2 + 0.2); };
    run(x0, z0, x1, z0); run(x0, z1, x1, z1); run(x1, z0, x1, z1); run(x0, z0, x0, GATE.z - GATE.half); run(x0, GATE.z + GATE.half, x0, z1);
    // gate towers, a guard hut, the hangar, lamp masts, fuel tanks
    for (const s of [-1, 1]) q.box(1.6, 6.4, 1.6, 0x4a5068, x0, 3, GATE.z + s * (GATE.half + 0.6)).box(2.0, 0.5, 2.0, 0xffc928, x0, 6.4, GATE.z + s * (GATE.half + 0.6)).ball(0.5, 0xff5470, x0, 7.0, GATE.z + s * (GATE.half + 0.6)); solid(x0, 3, GATE.z - 5.6, 0.8, 4, 0.8); solid(x0, 3, GATE.z + 5.6, 0.8, 4, 0.8);
    q.box(4, 3.2, 4, 0x6f8fe0, x0 + 6, 1.4, GATE.z + 10).box(4.6, 0.4, 4.6, 0xffffff, x0 + 6, 3.2, GATE.z + 10).box(2.4, 1.1, 0.1, 0x1b2a5a, x0 + 6, 1.9, GATE.z + 7.98); solid(x0 + 6, 1.4, GATE.z + 10, 2, 1.8, 2);
    { const hx = 440, hz = 181; q.box(34, 7, 18, 0xb4bacb, hx, 3.2, hz).add(new THREE.CylinderGeometry(9.4, 9.4, 34, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(0), 0x7f9bf0, hx, 6.4, hz, { rx: -Math.PI / 2 + Math.PI / 2, sy: 0.55 }).box(16, 6, 0.2, 0x3b4468, hx, 2.9, hz - 9.05); for (let i = 0; i < 5; i++) q.box(15.6, 0.12, 0.1, 0x59648f, hx, 0.8 + i * 1.15, hz - 9.18); for (const e of [-1, 1]) q.box(1.2, 6.6, 0.4, 0xffc928, hx + e * 8.7, 3.1, hz - 9.1); solid(hx, 5, hz, 17, 6, 9); }
    for (let i = 0; i < 3; i++) { q.cyl(2.2, 2.2, 6, i === 1 ? 0xff8a3c : 0xc4c9d8, 478, 2.9, 118 + i * 6, {}, 20).ball(2.2, i === 1 ? 0xff8a3c : 0xc4c9d8, 478, 5.9, 118 + i * 6, { sy: 0.6 }).cyl(2.25, 2.25, 0.5, 0x3d5fe0, 478, 3.6, 118 + i * 6, {}, 20); solid(478, 3, 118 + i * 6, 2, 4, 2); }
    for (const [x, z] of [[404, 114], [404, 186], [480, 186], [470, 110]]) { q.cyl(0.2, 0.3, 11, 0x4a5068, x, 5.2, z).box(2.6, 1.2, 0.5, 0x4a5068, x, 10.8, z); solid(x, 5, z, 0.3, 6, 0.3); }
    // the launch tower beside the pad
    { const x = PAD.x, z = PAD.z - 10.5; for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) q.box(0.3, 15, 0.3, 0xff5470, x + a, 7.2, z + b - 3); for (let y = 1; y < 15; y += 2.2) q.box(3.1, 0.2, 3.1, y % 4 < 2 ? 0xffffff : 0xff5470, x, y, z - 3); q.cone(2.2, 2.4, 0xffc928, x, 16, z - 3, {}, 4); solid(x, 7, z - 3, 1.5, 8, 1.5); }
    // the radar's foot
    q.cyl(1.4, 2, 4, 0xb4bacb, 412, 1.8, 120).cyl(0.7, 0.7, 1.4, 0x4a5068, 412, 4.4, 120); solid(412, 2, 120, 1.6, 3, 1.6);
    const m = q.mesh(this.group, { roughness: 0.7 }); m.userData.noCollide = true;
    this.dish = new THREE.Group(); this.dish.position.set(412, 5.4, 120); this.group.add(this.dish); { const d = new Kit().add(new THREE.SphereGeometry(4, 24, 10, 0, Math.PI * 2, 0, 0.95), 0xffffff, 0, 0, -3.2, { rx: Math.PI / 2 + Math.PI, sy: 1 }).cyl(0.08, 0.08, 3.4, 0x4a5068, 0, 0.4, 1.2, { rx: Math.PI / 2 }).ball(0.4, 0xff5470, 0, 0.4, 2.9); const dm = d.mesh(this.dish, { side: THREE.DoubleSide }); dm.rotation.x = -0.5; dm.position.y = 1.4; }
    this.lamps = new THREE.Mesh(new Kit().box(2.2, 0.8, 0.1, 0xffffff, 404, 10.8, 114.3).box(2.2, 0.8, 0.1, 0xffffff, 404, 10.8, 185.7).box(2.2, 0.8, 0.1, 0xffffff, 480, 10.8, 185.7).box(2.2, 0.8, 0.1, 0xffffff, 470, 10.8, 110.3).geo(), new THREE.MeshBasicMaterial({ color: 0xe8e2c0 })); this.group.add(this.lamps);
    const sign = (t: string, bg: string, fg: string, w: number, h: number, x: number, y: number, z: number, ry: number) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTex(t, bg, fg), roughness: 0.6 })); s.position.set(x, y, z); s.rotation.y = ry; this.group.add(s); };
    sign('TOP SECRET', '#c92a2a', '#ffffff', 6, 1.5, x0 - 0.3, 3, 132, -Math.PI / 2); sign('NO PEEKING!', '#ffc928', '#23305a', 6, 1.5, x0 - 0.3, 3, 168, -Math.PI / 2); sign('NOT A SPACESHIP', '#23305a', '#ffd23f', 11, 2.0, 440, 7.0, 171.7, Math.PI); { const b = new Kit().box(0.3, 1.8, 11, 0x3d5fe0, x0, 7.6, GATE.z); b.mesh(this.group); } sign('SPACE BASE', '#3d5fe0', '#ffffff', 9, 1.4, x0 - 0.2, 7.6, GATE.z, -Math.PI / 2);
    // the striped bar that lifts
    this.bar = new THREE.Group(); this.bar.position.set(x0, 1.4, GATE.z - GATE.half); this.group.add(this.bar); { const b = new Kit(); for (let i = 0; i < 10; i++) b.box(0.3, 0.34, 1.0, i % 2 ? 0xff5470 : 0xffffff, 0, 0, 0.5 + i); for (let i = 0; i < 9; i++) b.box(0.1, 1.3, 0.12, 0xffffff, 0, -0.7, 0.9 + i); b.mesh(this.bar); }
    this.barCol = solid(x0, 3, GATE.z, 0.4, 5, GATE.half);
    // the ship on its pad
    this.ship.g.position.set(PAD.x, Y + 0.6, PAD.z); this.ship.g.rotation.y = -Math.PI / 2; this.group.add(this.ship.g); solid(PAD.x, 3.0, PAD.z, 3.6, 1.6, 2.0);
    // the bed the ship lies on (it stands the ship up and then lets go), two arms on the tower, red beacons
    this.bed.position.set(PAD.x + 3.4, 0.36, PAD.z); this.group.add(this.bed); { const b = new Kit(); for (const e of [-0.55, 0.55]) b.box(0.24, 0.26, 7.4, 0x4a5068, e, 0, 3.7); for (let i = 0; i < 6; i++) b.box(1.3, 0.14, 0.24, i % 2 ? 0xffc928 : 0x2a2e40, 0, 0.02, 0.5 + i * 1.28); b.cyl(0.24, 0.24, 1.7, 0xff5470, 0, 0, 0, { rz: Math.PI / 2 }, 14).box(1.7, 0.5, 0.5, 0x7d8296, 0, 0.3, 6.6); b.mesh(this.bed, { roughness: 0.5, metalness: 0.3 }).rotation.y = -Math.PI / 2; }
    this.rod = new Kit().cyl(0.16, 0.16, 1, 0xc4c9d8, 0, 0.5, 0, {}, 12).mesh(this.group, { roughness: 0.25, metalness: 0.8 }); this.rod.visible = false;
    for (const y of [4.6, 8.8]) { const a = new THREE.Group(); a.position.set(PAD.x + 1.1, y, PAD.z - 12); a.rotation.y = 1.75; this.group.add(a); const b = new Kit().box(0.7, 0.5, 6.2, 0xff5470, 0, 0, 3.1).box(0.74, 0.12, 6.2, 0xffffff, 0, 0.3, 3.1).box(1.5, 0.7, 0.5, 0x4a5068, 0, 0, 6.3); for (const e of [-0.6, 0.6]) b.box(0.24, 0.5, 0.9, 0x4a5068, e, 0, 6.8); b.mesh(a, { roughness: 0.6 }); this.arms.push(a); }
    { const b = new Kit(); for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.26; b.ball(0.34, 0xff3040, PAD.x + Math.cos(a) * 12.4, 0.35, PAD.z + Math.sin(a) * 12.4); } b.ball(0.4, 0xff3040, PAD.x, 17.3, PAD.z - 13.5); this.beacons = new THREE.Mesh(b.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); this.group.add(this.beacons); }
    { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, '#fff0c0'); g.addColorStop(0.35, '#ff9a3a99'); g.addColorStop(1, '#ff6a1a00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); this.glow = new THREE.Mesh(new THREE.PlaneGeometry(34, 34).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.glow.position.set(PAD.x, 0.36, PAD.z); this.glow.visible = false; this.group.add(this.glow); }
    this.smoke = new Smoke(scene, 300);
    // the two guards
    ([{ color: 0x5b7fd8, shape: 'pear', eyes: 1, iris: 0x2f9e44, top: 'horns', teeth: 'fang', brows: true, acc: 'cap', accColor: 0x23305a, size: 1.25 }, { color: 0xe08a4a, shape: 'bean', eyes: 3, iris: 0x7048e8, top: 'stalks', teeth: 'one', brows: true, acc: 'cap', accColor: 0x23305a, size: 1.05 }] as any[]).forEach((spec, i) => {
      const gm = makeMonster(spec); gm.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); this.group.add(gm.g); const p = new THREE.Vector3(x0 - 2.4, Y + 0.16, GATE.z + (i ? 2.4 : -2.4));
      this.guards.push({ m: gm, p, home: p.clone(), u: { p: new THREE.Vector3(), reach: 4.2, verb: () => 'Talk to the guards', name: 'guards', use: () => { void this.halt(); } } });
    });
  }

  /** The kid changed: is the gate open for this one? */
  load() { this.open = this.allowed ? 1 : 0; this.barCol.setEnabled(!this.allowed); }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.busy || Math.abs(p.x - BASE.x) > 70 || Math.abs(p.z - BASE.z) > 60) return null;
    for (const g of this.guards) { const d = Math.hypot(g.p.x - p.x, g.p.z - p.z) - 0.8; if (d < g.u.reach) { g.u.p.copy(g.p).add(new THREE.Vector3(0, 3.1 * g.m.size, 0)); return { u: g.u, d }; } }
    const d = Math.hypot(PAD.x - p.x, PAD.z - p.z); return d < this.uShip.reach && p.y < 4 ? { u: this.uShip, d: d - 3 } : null;
  }
  private card(pic: string, text: string, opts: string[], spoken = text) { return this.k.ui.story(pic, `<p style="font-size:27px;font-weight:700;margin:6px 0">${text}</p>`, opts.map((t) => ({ text: t })), spoken.replace(/<[^>]+>/g, ' ')); }
  private voice(i: number, text: string, secs = 3) { const m = this.guards[i].m; say(text, monsterVoice(m.seed, m.size)); this.k.ui.toast(text, secs); this.talk = secs; }

  // ---------- the guards ----------
  private async halt() {
    if (this.quiz) return;
    if (this.allowed) { this.voice((Math.random() * 2) | 0, pick(['Go right in, Captain!', 'Nice weather for a rocket. I mean, there is no rocket!', 'Bring me back a moon rock!', 'I still think you are a pizza person.'])); return; }
    this.quiz = true;
    try {
      const i = await this.card('💂', '"HALT! Nobody gets in! There is NO spaceship here!" What is your trick?', ['🍕 "Pizza for the guards!"', '🥸 "I am the space inspector."', '🐔 "Look! A giant chicken!"']);
      const L = this.k.learner(); if (!L) return;
      if (i === 0) { this.voice(0, 'Pizza? Is it the cheesy kind?', 2.6); await wait(2.7); this.voice(1, 'I love pizza! But real pizza people are very clever.', 3); }
      else if (i === 1) { this.voice(1, 'Oh no! The inspector! Hide the sandwich!', 2.6); await wait(2.7); this.voice(0, 'Wait. Real inspectors are very clever. Prove it!', 3); }
      else { this.spin = 2.6; this.voice(0, 'WHERE? Where is the chicken?', 2.6); await wait(2.7); this.voice(1, 'Hey! That was a trick! Only clever people do tricks.', 3); }
      await wait(2.9); let right = 0, note = 'Guard question 1 of 3';
      while (right < 3) { const r = await this.k.ask('The guards ask', '💂', note); if (r === null) { this.voice(0, 'Come back when you are ready!', 2.5); return; } if (r) { right++; note = `Guard question ${right + 1} of 3`; } else note = 'Hmm! Try this one!'; }
      stopVoice(); L.p.space = { ...(L.p.space ?? { trips: 0 }), in: true }; L.save(); this.k.sp.burst(new THREE.Vector3(GATE.x, 3, GATE.z), 70, undefined, 6, 0.15, -2); this.barCol.setEnabled(false);
      this.voice(0, 'So clever! Okay, go in. But do NOT touch the spaceship!', 4); await wait(2.2); this.voice(1, 'You said there was no spaceship!', 2.6);
    } finally { this.quiz = false; }
  }
  private spin = 0;

  // ---------- how do you fly this thing? ----------
  private async start() {
    if (this.quiz || !this.k.learner()) return; this.quiz = true;
    try {
      const reading = this.k.reading(), oops = ['Bzzt! The windshield wipers go swish swish.', 'Honk! That was the horn.', 'Pffft! The ship burped.', 'Splat! That button makes ketchup.'];
      const step = async (pic: string, clue: string, opts: string[], ok: number, yes: string) => {
        for (;;) { const i = await this.card(pic, clue, [...opts, '🚪 Climb out']); if (i === opts.length) return false; if (i === ok) { this.k.sp.burst(this.ship.g.position.clone().add(new THREE.Vector3(0, 5, 0)), 30, [0x7bff9b, 0xffffff], 3, 0.12, -1); this.k.ui.toast(yes, 2); say(yes); await wait(1.3); return true; } const o = pick(oops); this.k.ui.toast(o, 2); say(o, monsterVoice(71, 0.5)); this.k.cam.kick(0.06, 0.3); await wait(1.8); }
      };
      // 1: find the start button from two clues
      const cols = shuffle([['🔴', 'red', 'round'], ['🟥', 'red', 'square'], ['🔵', 'blue', 'round'], ['🟦', 'blue', 'square'], ['🟢', 'green', 'round'], ['🟩', 'green', 'square']]).slice(0, 4), c = cols[0], opts = shuffle(cols.map((x) => x[0]));
      if (!await step('📖', `The book says: "Press the start button. It is ${c[2]}. It is ${c[1]}."`, opts.map((o) => `<span style="font-size:44px">${o}</span>`), opts.indexOf(c[0]), 'Hummmm! The engine is on!')) return;
      // 2: the fuel dial (a pattern for math, a first sound for reading)
      if (reading) { const [w, ok, a, b] = pick([['rocket', 'rain', 'moon', 'sun'], ['moon', 'milk', 'star', 'red'], ['star', 'stop', 'moon', 'bug'], ['ship', 'shop', 'top', 'cat'], ['planet', 'plug', 'fish', 'dog']]), o = shuffle([ok, a, b]); if (!await step('⛽', `The fuel tank opens with a word that starts like <b>${w}</b>.`, o, o.indexOf(ok), 'Glug glug glug! The tank is full!')) return; }
      else { const s = pick([[3, 6, 12, 24], [5, 10, 20, 40], [100, 90, 80, 70], [4, 9, 14, 19], [2, 6, 18, 54], [81, 27, 9, 3]]), a = s[3], o = shuffle([a, a + (a > 30 ? 10 : 2), Math.max(1, a - (a > 30 ? 6 : 1))].filter((v, i, z) => z.indexOf(v) === i)); if (!await step('⛽', `The fuel dial shows a pattern: <b>${s[0]}, ${s[1]}, ${s[2]}, ?</b> What comes next?`, o.map(String), o.indexOf(a), 'Glug glug glug! The tank is full!')) return; }
      // 3: remember the lights
      const L3 = ['🔴', '🟡', '🟢', '🔵'], seq = shuffle([...L3]).slice(0, reading ? 3 : 4), mix = () => { for (;;) { const m = shuffle([...seq]); if (m.join() !== seq.join()) return m; } }, w1 = mix(); let w2 = mix(); if (seq.length > 2) while (w2.join() === w1.join()) w2 = mix(); const os = shuffle([seq, w1, w2]);
      this.k.ui.toast(seq.join('  '), 4); say('Remember the lights!'); await wait(4.4);
      if (!await step('🚦', 'Which lights did you see?', os.map((x) => `<span style="font-size:34px">${x.join('')}</span>`), os.indexOf(seq), 'All systems go!')) return;
      this.launch();
    } finally { this.quiz = false; }
  }
  /** Up: the bed stands the ship on its tail, the countdown, the big red button, fire and smoke, and off through the clouds. */
  private launch() { const P = this.k.player; this.fly = 'up'; this.go('raise'); this.h = this.vel = this.tilt = this.roll = this.power = this.push = this.shake = 0; this.sway.set(0, 0); this.k.hidePets(true); P.setSolid(false); P.wheels = null; this.seat(); say('Hold on tight! Here we go up!', { rate: 1, pitch: 0.9 }); }
  private go(stage: SpaceBase['stage']) { this.stage = stage; this.ft = 0; this.said = 0; }
  /** Back from space: the ship comes down on its tail with the child in it, then lies down on its legs. */
  land() { this.fly = 'down'; this.go('drop'); this.tilt = 1; this.roll = 0; this.h = 280; this.power = 0.5; this.sway.set(0, 0); this.smoke.clear(); this.k.player.setSolid(false); this.seat(); say('Coming in to land!', monsterVoice(71, 0.5)); }
  /** Esc or Options: straight on to space, or straight down to the ground. */
  skip() { if (this.fly === 'up') this.away(); else if (this.fly === 'down') this.down(); }
  private away() { bigText(''); whiteOut(1); this.reset(); this.k.onSpace(); }
  private down() { this.reset(); const P = this.k.player; P.seat = null; P.orient = null; P.hopTo(new THREE.Vector3(PAD.x - 6.5, 0.4, PAD.z), 0.8, 1.6); setTimeout(() => P.setSolid(true), 900); this.k.hidePets(false); this.k.sp.burst(new THREE.Vector3(PAD.x, 5, PAD.z), 80, undefined, 7, 0.16, -2); this.k.cam.yaw = Math.PI * 0.75; this.k.cam.pitch = 0.3; this.voice(0, 'You went to SPACE? What spaceship? I saw nothing!', 4); }
  private reset() { this.fly = null; this.h = this.tilt = this.roll = this.power = this.push = 0; this.sway.set(0, 0); this.pose(); this.ship.burn(0); this.glow.visible = false; this.lay(0); this.rod.visible = false; for (const a of this.arms) a.rotation.y = 1.75; }

  private TAIL = new THREE.Vector3(0, 2.6, -3.6); private qa = new THREE.Quaternion(); private va = new THREE.Vector3();
  /** Put the ship where `tilt` (0 lying, 1 nose up), `h`, `roll` and `sway` say. It turns about its tail. */
  private pose() {
    const g = this.ship.g, k = this.tilt; g.rotation.set(-k * Math.PI / 2, -Math.PI / 2, 0, 'YXZ'); g.rotateZ(this.roll); if (this.sway.x) g.rotateY(this.sway.x * 0.12);
    // the roll turns about the middle of the body, not about the legs
    const tail = this.va.copy(this.TAIL).applyQuaternion(this.qa.copy(g.quaternion)), x = PAD.x + 3.6 * (1 - k), y = 0.3 + 2.6 * (1 - k) + 2.4 * k + Math.sin(k * Math.PI) * 0.5; g.position.set(x - tail.x + this.sway.y, y - tail.y + this.h, PAD.z - tail.z + this.sway.x * 4);
    if (this.shake) g.position.add(new THREE.Vector3((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake * 0.5, (Math.random() - 0.5) * this.shake)); this.ship.fold(Math.min(1, k * 3)); g.updateMatrixWorld(true);
  }
  private seat() { this.pose(); const g = this.ship.g, P = this.k.player, q = this.ship.seat.clone().applyMatrix4(g.matrixWorld); this.orient.copy(g.quaternion); P.seat = { x: q.x, y: q.y, z: q.z, facing: -Math.PI / 2 }; P.orient = this.orient; }
  /** The bed runs on a rail: under the ship when it lies, behind it when it stands. `a`: 0 flat, 1 upright. */
  private lay(a: number, x = a) { this.bed.rotation.z = (-a * Math.PI) / 2; this.bed.position.x = PAD.x + 3.4 - 5.9 * x; }
  private once(at: number, id: number, f: () => void) { if (this.ft >= at && this.said < id) { this.said = id; f(); } }
  /** Fat smoke that rolls away over the ground on all sides. */
  private billow(n: number, hot: number) { const p = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 9 + Math.random() * 13; p.set(PAD.x + Math.cos(a) * 2, 0.9 + Math.random(), PAD.z + Math.sin(a) * 2); v.set(Math.cos(a) * s, 0.8 + Math.random() * 2.6, Math.sin(a) * s); this.smoke.add(p, v, 1.5 + Math.random() * 1.6, 4.2 + Math.random() * 2, hot, 0.85); } }

  step(dt: number) {
    if (!this.fly) return; this.ft += dt; const t = this.ft, ease = (u: number) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, P = this.k.player, H = this.hands;
    const emo = (e: string, cheer = 0) => { P.act = { ...(P.act ?? {}), emo: e, cheer }; };
    if (this.stage === 'raise') {
      emo('wow'); this.tilt = ease((t - 0.7) / 3); this.lay(this.tilt); this.arms.forEach((a, i) => { a.rotation.y = 1.75 - 1.75 * ease((t - 2.2 - i * 0.3) / 1.4); });
      this.once(0.05, 1, () => this.k.ui.toast('🚀 Nose up!', 2)); if (Math.random() < dt * 9) this.smoke.add(new THREE.Vector3(PAD.x + 3, 0.8, PAD.z + (Math.random() - 0.5) * 3), new THREE.Vector3(2, 1.5, (Math.random() - 0.5) * 3), 0.7, 1.4);
      if (t > 4.3) this.go('count');
    } else if (this.stage === 'count') {
      const N = ['5', '4', '3', '2', '1'], W = ['Five!', 'Four!', 'Three!', 'Two!', 'One!']; emo(t < 2 ? 'happy' : 'wow', t > 3 ? 0.6 : 0);
      for (let i = 0; i < 5; i++) this.once(0.2 + i, i + 1, () => { bigText(N[i]); say(W[i], { rate: 1.05, pitch: 0.95 }); });
      if (Math.random() < dt * (10 + t * 6)) { const s = Math.random() < 0.5 ? -1 : 1; this.smoke.add(new THREE.Vector3(PAD.x, 1.6 + Math.random() * 3, PAD.z + s * 1.6), new THREE.Vector3((Math.random() - 0.5) * 2, 0.4, s * (3 + Math.random() * 3)), 0.9, 1.5); }
      if (t > 5.3) { this.go('ready'); bigText(this.k.usingPad() ? 'Press ✕!' : 'Press Space!'); H.push = false; }
    } else if (this.stage === 'ready') { emo('laugh', 1); this.shake = 0.03; if ((H.push && t > 0.15) || t > 5) { this.go('fire'); bigText(''); } }
    else if (this.stage === 'fire') {
      this.power = ease(t / 1.4) * 0.8; this.shake = 0.04 + this.power * 0.1; emo('wow', 1); this.once(0.1, 1, () => say('Blast off!', { rate: 0.9, pitch: 0.8 })); this.once(1.2, 2, () => bigText('BLAST OFF!'));
      this.arms.forEach((a, i) => { a.rotation.y = 1.9 * ease((t - 0.5 - i * 0.2) / 1.1); }); this.lay(1 - 0.5 * ease((t - 0.6) / 1.5), 1); this.billow(Math.random() < dt * 60 * this.power ? 2 : 0, 0.9);
      if (t > 2.5) { this.go('lift'); this.vel = 0; }
    } else if (this.stage === 'lift') {
      this.push += ((H.push ? 1 : 0) - this.push) * Math.min(1, dt * 4); this.power = 0.85 + this.push * 0.55; this.shake = 0.05 + this.push * 0.05; emo('laugh', 1); this.once(1.3, 1, () => bigText(''));
      this.once(2.4, 2, () => this.k.ui.toast(this.k.usingPad() ? '🔥 Hold ✕ for full power! The stick spins the ship.' : '🔥 Hold Space for full power! Left and right spin the ship.', 4)); this.once(3.4, 3, () => say('Hold it for full power!', { rate: 1, pitch: 1 }));
      this.vel += (3.2 + Math.min(1, t / 3) * 4 + this.push * 13) * dt; this.vel = Math.min(this.vel, 58 + this.push * 45); this.h += this.vel * dt; this.sway.x += (H.x * 1 - this.sway.x) * Math.min(1, dt * 1.6); this.roll += H.x * dt * 2.4;
      const tail = this.TAIL.clone().applyMatrix4(this.ship.g.matrixWorld); if (this.h < 40) this.billow(Math.random() < dt * 55 ? 2 : 0, 0.8 * (1 - this.h / 40));
      if (Math.random() < dt * Math.min(46, 18 + this.vel)) this.smoke.add(tail.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.6, -5 - Math.random() * 3, (Math.random() - 0.5) * 1.6)), new THREE.Vector3((Math.random() - 0.5) * 3, -9, (Math.random() - 0.5) * 3), 2.6 + Math.random() * 1.6, 4.5, 1);
      // the clouds we fly into
      if (this.h > 250 && Math.random() < dt * 55) { const a = Math.random() * 6.28, d = 7 + Math.random() * 26; this.smoke.add(new THREE.Vector3(PAD.x + Math.cos(a) * d, this.h + 60 + Math.random() * 40, PAD.z + Math.sin(a) * d), new THREE.Vector3(), 4.5 + Math.random() * 5, 5, 0); }
      whiteOut((this.h - 400) / 60); if (this.h > 462) { this.away(); return; }
    } else if (this.stage === 'drop') {
      const u = Math.min(1, t / 6.2); this.h = Math.pow(1 - u, 2.1) * 280; this.power = 0.55 + 0.4 * Math.sin(u * Math.PI); this.shake = 0.03 + u * 0.05; this.lay(0.5, 1); emo('happy'); if (this.h < 26) this.billow(Math.random() < dt * 34 ? 2 : 0, 0.8); if (u >= 1) { this.go('tip'); this.k.cam.kick(0.2, 0.4); }
    } else { this.power = Math.max(0, 0.5 - t * 1.6); this.shake = 0; this.tilt = 1 - ease((t - 0.5) / 2.2); this.lay(t < 0.5 ? 0.5 + t : this.tilt, t < 0.5 ? 1 : this.tilt); emo('laugh', t > 2 ? 1 : 0); if (t > 3.1) { this.down(); return; } }
    this.seat();
  }

  /** The film camera of the launch and the landing. */
  shot(): Shot {
    const g = this.ship.g, L = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld), X = PAD.x, Z = PAD.z, t = this.ft, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), mid = L(0, 2.7, 0);
    switch (this.stage) {
      case 'raise': return { eye: V(X + 13 - t * 1.4, 1.9 + t * 0.35, Z + 15 - t * 0.4), at: V(X, 3 + this.tilt * 2.6, Z), fov: 50 };
      case 'count': case 'ready': { const u = this.stage === 'ready' ? 5.3 : t; return { eye: L(2.3 - u * 0.36, 6.9 - u * 0.12, 5.4 - u * 0.34), at: L(0, 5.0, 0.45), up: V(1, 0, 0), fov: 44, shake: this.shake }; }
      case 'fire': return t < 1.45 ? { eye: V(X + 8.5, 1.5, Z + 9), at: V(X, 2.6 + t * 0.6, Z), fov: 56, shake: this.power * 0.13 } : { eye: V(X + 31, 8.5, Z + 24), at: V(X, 7, Z), fov: 40, shake: 0.09 };
      case 'lift': {
        if (t < 2.7) return { eye: V(X + 15, 11 + t * 1.5, Z + 9), at: mid, fov: 58, shake: 0.1 };
        // first beside the fire, then up over the nose: the whole world gets small under the flames
        const u = Math.min(1, (t - 2.7) / 5), k = u * u * (3 - 2 * u), a = 0.7 + (t - 2.7) * 0.1, d = 15 + k * 3; return { eye: mid.clone().add(V(Math.cos(a) * d, -5 + k * 21, Math.sin(a) * d)), at: mid.clone().add(V(0, 1 - k * 7, 0)), fov: 56 + this.push * 14, shake: 0.04 + this.push * 0.07 };
      }
      case 'drop': return { eye: V(X + 23, 11.5, Z + 22), at: mid, fov: this.h > 60 ? 34 : 34 + (1 - this.h / 60) * 12, shake: this.h < 40 ? 0.05 : 0 };
      default: return { eye: V(X + 23 - t * 1.6, 11.5 - t * 0.7, Z + 22 - t * 1.6), at: V(X, 5.5 - this.ft * 0.4, Z), fov: 46 };
    }
  }

  /** fire, the glow on the ground, the beacons and the lifting rod, once a frame */
  private effects(dt: number) {
    tickFire(dt); this.ship.burn(this.power * (0.94 + Math.random() * 0.12)); const m = this.glow.material as THREE.MeshBasicMaterial; m.opacity = this.power * Math.max(0, 1 - this.h / 45) * (0.8 + Math.random() * 0.2); this.glow.visible = m.opacity > 0.01;
    const on = this.stage !== 'lift' && this.stage !== 'tip' ? 0.35 + 1.4 * Math.max(0, Math.sin(this.t * 9)) : 0.5; (this.beacons.material as THREE.MeshBasicMaterial).color.setScalar(on);
    const top = new THREE.Vector3(-4.2, 0.1, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), this.bed.rotation.z).add(this.bed.position), foot = new THREE.Vector3(PAD.x - 6.8, 0.4, PAD.z), d = top.clone().sub(foot); this.rod.visible = d.length() > 1.5; this.rod.position.copy(foot); this.rod.scale.y = d.length(); this.rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }
  /** Get the graphics card ready for fire and smoke while the world loads, so the launch never stalls. */
  warm() { const g = this.ship.g, v = [this.glow.visible, this.smoke.mesh.visible]; this.ship.burn(0.02); this.glow.visible = this.smoke.mesh.visible = true; void g; return () => { this.ship.burn(0); this.glow.visible = v[0]; this.smoke.mesh.visible = v[1]; }; }

  update(dt: number, kid: THREE.Vector3, onFoot: boolean) {
    this.t += dt; this.smoke.update(dt, 0.6, this.k.cam.camera.position); if (this.fly) this.effects(dt); const d = Math.hypot(kid.x - BASE.x, kid.z - BASE.z); this.group.visible = d < 620 || !!this.fly; if (!this.group.visible) return; this.talk -= dt; this.spin -= dt;
    this.dish.rotation.y += dt * 0.5; const want = this.allowed ? 1 : 0; this.open += Math.sign(want - this.open) * Math.min(Math.abs(want - this.open), dt * 0.8); this.bar.rotation.x = -this.open * 1.45;
    if (d < 160) this.guards.forEach((g, i) => { const near = Math.hypot(kid.x - g.p.x, kid.z - g.p.z) < 13; const side = this.allowed ? 1.6 : 0; g.p.z = g.home.z + (i ? 1 : -1) * side * this.open; const f = this.spin > 0 ? this.t * 9 : near ? Math.atan2(kid.x - g.p.x, kid.z - g.p.z) : -Math.PI / 2; g.m.g.rotation.y += Math.atan2(Math.sin(f - g.m.g.rotation.y), Math.cos(f - g.m.g.rotation.y)) * Math.min(1, dt * 6); g.m.g.position.copy(g.p); g.m.g.scale.setScalar(g.m.size * 0.8);
      poseMonster(g.m, this.t + i * 2, { emo: this.spin > 0 ? 'wow' : this.allowed ? 'happy' : 'brave', talk: this.talk > 0 ? Math.abs(Math.sin(this.t * 12)) * 0.7 : 0, waveR: this.allowed && near ? Math.max(0, Math.sin(this.t * 4)) : 0, hop: this.spin > 0 ? Math.abs(Math.sin(this.t * 9)) * 0.2 : 0, lookAt: near ? [kid.x, kid.y + 1.2, kid.z] : undefined }); });
    // no way round the guards: over the fence bounces you back out
    this.outT -= dt; if (!this.allowed && !this.busy && kid.x > BASE.x0 + 0.6 && kid.x < BASE.x1 && kid.z > BASE.z0 && kid.z < BASE.z1 && kid.y < 45 && onFoot) { const P = this.k.player; P.teleport(BASE.x0 - 8, 0.2, GATE.z, Math.PI / 2); P.bounce(6); if (this.outT <= 0) { this.outT = 3; this.voice(0, 'Hey! No sneaking! Come and talk to us first!', 3); } }
  }
}
