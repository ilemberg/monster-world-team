// The secret space base east of the city, behind a tall fence. Two silly guards stand at the
// gate: the child tries a trick, answers their questions, and the gate opens (for good, saved
// per kid). On the pad stands the government's spaceship. Three small control puzzles start it,
// then comes the big launch: BIG BOOMER, the giant rocket, rises out of the ground, the ship is
// put on his head, the control room and the child say GO, the engines are lit one by one, and
// up they go (space/launchSite.ts, space/boomer.ts). Space itself is another place (space.ts).
// Coming home the ship lands on the same pad. Everything here is static except the guards, the
// gate, the radar dish and what the launch shows.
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
import { blaze } from './groundFx';
import { TOP } from './space/boomer';
import { LaunchSite, CROWD, ROOM } from './space/launchSite';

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
  return { g, legs, pods, dome, /** 0 the legs are out, 1 folded away */ fold(k: number) { legs.scale.y = Math.max(0.001, 1 - k); legs.visible = k < 0.98; }, /** how hard the engines burn */ burn(k: number, boosters = k) { main.set(k); for (const f of side) f.set(boosters); }, /** where the child sits */ seat: new THREE.Vector3(0, 4.24, 0.4) };
}
export type Ship = ReturnType<typeof shipModel>;

interface BaseTools extends FunTools { ask(title: string, icon: string, note: string): Promise<boolean | null>; reading(): boolean; /** build space while the screen is dark, so the change on the way up never stalls */ prepare(): void; onSpace(): void; fade(on: boolean): void; suit(on: boolean): void; hidePets(on: boolean): void; usingPad(): boolean }

export class SpaceBase {
  group = new THREE.Group();
  ship: Ship = shipModel();
  /** going up or coming down: the child sits in the ship */
  fly: 'up' | 'down' | null = null;
  /** the player's hands during the launch: steer, and hold for full power */
  hands = { x: 0, y: 0, push: false };
  private smoke: Smoke; site: LaunchSite; private beacons: THREE.Mesh; private glow: THREE.Mesh;
  private stage: 'sit' | 'rise' | 'poll' | 'go' | 'engines' | 'count' | 'fire' | 'lift' | 'drop' | 'tip' = 'sit'; private said = 0; private h = 0; private vel = 0; private tilt = 0; private roll = 0; private power = 0; private push = 0; private shake = 0; private sway = new THREE.Vector2(); private orient = new THREE.Quaternion();
  /** the ship stands on the big rocket, whose feet are this high */ private by = -60; private lit = 0; private litAt = -9; private was = false; private lines: [string, string, number][] = []; private mood = 0; private talkT = 0;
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
    { const x = PAD.x, z = PAD.z - 10.5; for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) q.box(0.3, 15, 0.3, 0xff5470, x + a, 7.2, z + b - 3); for (let y = 1; y < 15; y += 2.2) q.box(3.1, 0.2, 3.1, y % 4 < 2 ? 0xffffff : 0xff5470, x, y, z - 3); solid(x, 7, z - 3, 1.5, 8, 1.5); }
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
    this.site = new LaunchSite(this.group, PAD);
    { const b = new Kit(); for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.26; b.ball(0.34, 0xff3040, PAD.x + Math.cos(a) * 12.4, 0.35, PAD.z + Math.sin(a) * 12.4); } this.beacons = new THREE.Mesh(b.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); this.group.add(this.beacons); }
    { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, '#fff0c0'); g.addColorStop(0.35, '#ff9a3a99'); g.addColorStop(1, '#ff6a1a00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); this.glow = new THREE.Mesh(new THREE.PlaneGeometry(34, 34).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.glow.position.set(PAD.x, 0.36, PAD.z); this.glow.visible = false; this.group.add(this.glow); }
    this.smoke = new Smoke(scene, 420, 0xf4f5fa, 0.08, 3, -0.2);
    // the two guards
    ([{ color: 0x5b7fd8, shape: 'pear', eyes: 1, iris: 0x2f9e44, top: 'horns', teeth: 'fang', brows: true, acc: 'cap', accColor: 0x23305a, size: 1.25 }, { color: 0xe08a4a, shape: 'bean', eyes: 3, iris: 0x7048e8, top: 'stalks', teeth: 'one', brows: true, acc: 'cap', accColor: 0x23305a, size: 1.05 }] as any[]).forEach((spec, i) => {
      const gm = makeMonster(spec); gm.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); this.group.add(gm.g); const p = new THREE.Vector3(x0 - 2.4, Y + 0.16, GATE.z + (i ? 2.4 : -2.4)); gm.g.position.copy(p);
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
    if (this.quiz || !this.k.learner()) return; this.quiz = true; let go = false;
    // into the seat: the screen is dark for a moment, and space is made ready
    this.k.fade(true); await wait(0.42); this.fly = 'up'; this.go('sit'); this.k.hidePets(true); this.k.player.setSolid(false); this.k.player.wheels = null; this.k.suit(true); this.k.prepare(); this.seat(); await wait(0.1); this.k.fade(false); await wait(0.5);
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
      go = true; this.launch();
    } finally { this.quiz = false; if (!go && this.fly) this.climbOut(); }
  }
  // ---------- the big launch ----------
  /** The start: the ship is lifted up, the ground opens, BIG BOOMER comes out, and so on (`step`). */
  launch() {
    const P = this.k.player; this.fly = 'up'; this.h = this.vel = this.tilt = this.roll = this.power = this.push = this.shake = this.lit = this.mood = 0; this.by = -60; this.litAt = -9; this.was = true; this.sway.set(0, 0); this.k.hidePets(true); P.setSolid(false); P.wheels = null; this.site.open(true); this.go('rise'); this.seat(); say('Hold on tight! Here we go!', { rate: 1, pitch: 0.9 });
    const L: [string, string][] = [['Engines?', 'GO!'], ['Snacks?', 'Munch munch. GO!'], ['Potty?', 'One minute... GO!'], ['Weather?', 'Sunny and tickly! GO!'], ['Space socks?', 'They smell! GO!'], ['Rocket fuel?', 'I drank it. I mean GO!'], ['Teddy bear?', 'On board! GO!'], ['Windows?', 'I licked them clean! GO!']];
    const first = (this.k.learner()?.p.space?.trips ?? 0) === 0, l = first ? L.slice(0, 3) : shuffle([...L]).slice(0, 2), who = shuffle([0, 1, 2, 3]); this.lines = l.map(([a, b], i) => [a, b, who[i]]);
  }
  private go(stage: SpaceBase['stage']) { this.stage = stage; this.ft = 0; this.said = 0; }
  /** the child changed their mind before the start */
  private climbOut() { this.reset(); this.k.suit(false); const P = this.k.player; P.seat = null; P.orient = null; P.act = null; P.hopTo(new THREE.Vector3(PAD.x - 6.5, 0.4, PAD.z + 2), 0.8, 1.6); setTimeout(() => P.setSolid(true), 900); this.k.hidePets(false); this.k.cam.yaw = Math.PI * 0.75; this.k.cam.pitch = 0.3; }
  /** Back from space: the ship comes down on its tail with the child in it, then lies down on its legs. */
  land() { this.fly = 'down'; this.site.open(true); this.site.joy = 1; this.go('drop'); this.tilt = 1; this.roll = 0; this.h = 280; this.by = -60; this.power = 0.5; this.sway.set(0, 0); this.smoke.clear(); this.k.player.setSolid(false); this.seat(); say('Coming in to land!', monsterVoice(71, 0.5)); }
  /** Esc or Options: straight on to space, or straight down to the ground. */
  skip() { if (this.quiz) return; if (this.fly === 'up') this.away(); else if (this.fly === 'down') this.down(); }
  private away() { bigText(''); whiteOut(1); this.reset(); this.k.onSpace(); }
  private down() { this.reset(); const P = this.k.player; P.seat = null; P.orient = null; P.hopTo(new THREE.Vector3(PAD.x - 6.5, 0.4, PAD.z), 0.8, 1.6); setTimeout(() => P.setSolid(true), 900); this.k.hidePets(false); this.k.sp.burst(new THREE.Vector3(PAD.x, 5, PAD.z), 80, undefined, 7, 0.16, -2); this.k.cam.yaw = Math.PI * 0.75; this.k.cam.pitch = 0.3; this.voice(0, 'You went to SPACE? What spaceship? I saw nothing!', 4); }
  private reset() { bigText(''); this.fly = null; this.h = this.tilt = this.roll = this.power = this.push = this.shake = 0; this.by = -60; this.sway.set(0, 0); this.site.open(false); this.pose(); this.ship.burn(0); this.ship.dome.visible = true; this.glow.visible = false; blaze.value.w = 0; }

  private TAIL = new THREE.Vector3(0, 2.6, -3.6); private qa = new THREE.Quaternion(); private va = new THREE.Vector3();
  /** Put the ship where `tilt` (0 lying, 1 nose up), `h`, `roll` and `sway` say. It turns about its tail. */
  private pose() {
    const g = this.ship.g, k = this.tilt; g.rotation.set(-k * Math.PI / 2, -Math.PI / 2, 0, 'YXZ'); g.rotateZ(this.roll);
    const tail = this.va.copy(this.TAIL).applyQuaternion(this.qa.copy(g.quaternion)), x = PAD.x + 3.6 * (1 - k), y = 0.3 + 2.6 * (1 - k) + 2.4 * k + Math.sin(k * Math.PI) * 0.5, j = (n: number) => (Math.random() - 0.5) * this.shake * n, jx = j(1), jy = j(0.5), jz = j(1);
    g.position.set(x - tail.x + this.sway.y + jx, y - tail.y + this.h + jy, PAD.z - tail.z + this.sway.x + jz); this.ship.fold(Math.min(1, k * 3)); g.updateMatrixWorld(true);
    // the big rocket under it, his face to the crowd
    if (this.fly === 'up' && this.site.on) { const b = this.site.boomer.g; b.position.set(PAD.x + this.sway.y + jx, this.by + jy, PAD.z + this.sway.x + jz); b.rotation.set(0, 1.12 + this.roll, 0); }
  }
  private seat() { this.pose(); const g = this.ship.g, P = this.k.player, q = this.ship.seat.clone().applyMatrix4(g.matrixWorld); this.orient.copy(g.quaternion); P.seat = { x: q.x, y: q.y, z: q.z, facing: -Math.PI / 2 }; P.orient = this.orient; }
  private once(at: number, id: number, f: () => void) { if (this.ft >= at && this.said < id) { this.said = id; f(); } }
  /** Fat smoke that rolls away over the ground on all sides. */
  private billow(n: number, hot: number, fast = 1) { const p = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (11 + Math.random() * 17) * fast, r = 3 + Math.random() * 3; p.set(PAD.x + Math.cos(a) * r, 0.9 + Math.random() * 1.2, PAD.z + Math.sin(a) * r); v.set(Math.cos(a) * s, 0.8 + Math.random() * 3.4, Math.sin(a) * s); this.smoke.add(p, v, 2.6 + Math.random() * 3, 4.6 + Math.random() * 2.6, hot, 0.8); } }
  private chance(n: number, dt: number) { const x = n * dt; return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); }
  private boom(text: string, secs = 2.2, show = true) { say(text, { pitch: 0.35, rate: 0.95 }); if (show) this.k.ui.toast(text, secs); this.talkT = secs * 0.8; }
  private press(what: string) { return (this.k.usingPad() ? '✕ ' : 'Space: ') + what; }

  step(dt: number) {
    if (!this.fly) return; this.ft += dt; this.talkT -= dt; const t = this.ft, ease = (u: number) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, P = this.k.player, H = this.hands, S = this.site, tap = H.push && !this.was; this.was = H.push;
    const emo = (e: string, cheer = 0) => { P.act = { ...(P.act ?? {}), emo: e, cheer }; }, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), R = Math.random, idle = [0, 0, 0, 0];
    if (this.stage === 'sit') { emo('happy'); this.seat(); return; }
    if (this.stage === 'rise') {
      // up goes the ship, the ground opens, and out comes the giant
      const n = t, UP = 28.4, ON = TOP + 0.6 - 2.7; emo(t > 5.4 ? 'laugh' : 'wow', t > 10.4 ? 1 : 0); this.tilt = ease((n - 0.7) / 2.1); this.h = ease((n - 1.9) / 3.5) * UP - ease((n - 9.3) / 1.0) * (UP - ON); this.by = n < 4.4 ? -60 : -35 + 35.6 * ease((n - 4.6) / 4.2);
      S.hold[1] = (n - 0.1) / 1.0; S.claw = 8.8 + Math.max(0, this.h + 2.7 + 5.4 - 8.8) * ease((n - 1.9) / 1.2); S.doors = (n - 2.4) / 1.7; S.tower = (n - 1.9) / 4.6; S.hold[0] = (n - 8.6) / 1.2; S.joy = 0.35 + 0.65 * ease((n - 5) / 3);
      if (n > 2.5 && n < 9.4) for (let i = this.chance(n > 6.2 ? 14 : n > 4.6 ? 30 : 16, dt); i--;) { const a = R() * 6.28, r = 7.6 + R() * 1.4; this.smoke.add(V(PAD.x + Math.cos(a) * r, 0.5, PAD.z + Math.sin(a) * r), V(Math.cos(a) * (3 + R() * 4), 2.5 + R() * 4, Math.sin(a) * (3 + R() * 4)), 1.5 + R() * 1.5, 1.7, 0, 1.4); }
      this.mood = n < 7.3 ? -2 : n < 10.2 ? 0 : 1; this.once(2.4, 1, () => this.k.cam.kick(0.1, 0.4)); this.once(7.5, 2, () => this.boom(pick(['Good morning! I am BIG BOOMER!', 'Yaaawn! Is it rocket time?', 'Hello up there! BOOMER is awake!']))); this.once(10.25, 3, () => { this.k.cam.kick(0.25, 0.4); this.k.sp.burst(V(PAD.x, TOP + 1, PAD.z), 60, [0xffd23f, 0xffffff], 5, 0.14, -4); this.boom(pick(['Hee hee! That tickles!', 'A tiny hat! I love it!', 'You are so light!'])); for (let i = 0; i < 12; i++) { const a = R() * 6.28; this.smoke.add(V(PAD.x + Math.cos(a) * 2.4, TOP + 0.6, PAD.z + Math.sin(a) * 2.4), V(Math.cos(a) * 5, 0.4, Math.sin(a) * 5), 0.8, 1, 0, 2); } });
      if (t > 13.2 || (tap && t > 1)) { this.tilt = 1; this.h = ON; this.by = 0.6; S.doors = S.tower = S.hold[0] = S.hold[1] = 1; S.claw = 8.8 + this.h + 2.7 + 5.4 - 8.8; S.joy = 1; this.go('poll'); }
    } else if (this.stage === 'poll') {
      // the control room: is everybody ready?
      const each = 2.7, i = Math.floor((t - 1.0) / each), u = (t - 1.0) - i * each; S.room.visible = true; emo('happy');
      if (t > 1.0 && i < this.lines.length) { const [a, b, w] = this.lines[i]; if (this.said < i * 2 + 1) { this.said = i * 2 + 1; this.k.ui.toast(a, 1.1); say(a, { pitch: 0.7, rate: 1.05 }); } else if (u > 1.05 && this.said < i * 2 + 2) { this.said = i * 2 + 2; const m = S.speak(w, 1.4); this.k.ui.toast(b, 1.5); say(b, monsterVoice(m.seed, m.size)); } }
      if (t > 1.2 + this.lines.length * each || (tap && t > 0.5)) { S.room.visible = false; this.go('go'); this.k.ui.toast('', 0); }
    } else if (this.stage === 'go') {
      emo(t < 0.5 ? 'wow' : 'happy'); this.once(0.15, 1, () => say(`Captain ${this.k.learner()?.p.name ?? ''}?`, { pitch: 0.7, rate: 1 })); this.once(0.9, 2, () => bigText(this.press('GO!')));
      if ((tap && t > 0.5) || t > 7) { bigText('GO!'); say('GO!', { pitch: 1.5, rate: 1.1 }); this.k.cam.kick(0.08, 0.3); this.go('engines'); this.lit = 0; this.litAt = -9; this.boom('', 0, false); }
    } else if (this.stage === 'engines') {
      // one press lights the little ones, one more the other two, the third one BOOMER himself
      const since = t - this.litAt; emo(since < 1.6 ? 'laugh' : 'happy', since < 1.6 ? 1 : 0); this.once(0.7, 1, () => bigText(this.press('engine 1')));
      if (since > 1.9 && this.said >= 1 && this.said < 1 + this.lit) { this.said = 1 + this.lit; if (this.lit < 3) bigText(this.press(`engine ${this.lit + 1}`)); }
      if (this.lit === 3 && since > 1.9) { this.go('count'); } else if (this.lit < 3 && since > (this.lit ? 1.9 : 0.7) && t > 0.7 && (tap || since > 7 && t > 6)) {
        this.lit++; this.litAt = t; bigText(''); const k = this.lit; this.k.cam.kick(0.12, 0.4); this.boom(k === 1 ? 'Pip! Pop! Wake up!' : k === 2 ? 'Bip! Bop! Hee hee!' : 'And now ME! BUUURP!', 1.6);
        for (const j of k === 1 ? [0, 1] : k === 2 ? [2, 3] : [4]) { const b = S.boomer, q = V(0, 0, 0).applyMatrix4((j < 4 ? b.kids[j].g : b.g).matrixWorld); for (let i = 0; i < 26; i++) { const a = R() * 6.28, s = 5 + R() * 9; this.smoke.add(V(q.x, 0.8, q.z), V(Math.cos(a) * s, 0.6 + R() * 2, Math.sin(a) * s), 1.6 + R() * 1.6, 2.6, 0.9, 1.3); } }
      }
      this.shake = this.lit * 0.012 + (since < 0.8 ? 0.05 : 0); this.mood = since < 1.2 && this.lit ? 1 : 0;
    } else if (this.stage === 'count') {
      const N = ['5', '4', '3', '2', '1'], W = ['Five!', 'Four!', 'Three!', 'Two!', 'One!']; emo(t < 3 ? 'happy' : 'wow', t > 3.4 ? 0.7 : 0); this.shake = 0.036 + t * 0.006; this.mood = t > 2 ? 1 : 0;
      for (let i = 0; i < 5; i++) this.once(0.1 + i * 1.05, i + 1, () => { bigText(N[i]); say(W[i], { rate: 1.05, pitch: 0.95 }); }); if (t > 5.3) { this.go('fire'); this.power = 0.2; bigText(this.k.usingPad() ? 'HOLD ✕!' : 'HOLD Space!'); this.boom('', 0, false); }
    } else if (this.stage === 'fire') {
      // all engines: the longer the button is held, the harder they push, until the clamps let go
      this.power = Math.min(1, this.power + dt * (H.push ? 0.42 : 0.17)); this.shake = 0.05 + this.power * 0.09; emo('wow', 1); this.mood = -1; S.joy = 1.2; this.billow(this.chance(20 + this.power * 62, dt), 0.95, 0.6 + this.power * 0.5);
      this.once(0.7, 1, () => { if (H.push) bigText(''); }); if (this.power >= 1) { this.go('lift'); this.vel = 0; bigText('BLAST OFF!'); say('Blast off!', { rate: 0.9, pitch: 0.8 }); this.k.cam.kick(0.3, 0.6); }
    } else if (this.stage === 'lift') {
      this.push += ((H.push ? 1 : 0) - this.push) * Math.min(1, dt * 4); this.power = 1 + this.push * 0.35; this.shake = 0.06 + this.push * 0.05; emo('laugh', 1); this.mood = t < 2 ? -1 : 1; this.once(1.8, 1, () => bigText('')); this.once(3.2, 2, () => this.boom('WAAAHOOOO!', 1.8)); this.once(7.6, 3, () => this.k.ui.toast(this.k.usingPad() ? '🔥 Hold ✕ for full power!' : '🔥 Hold Space for full power!', 3));
      S.hold = [1 - ease(t / 0.7), 1 - ease((t - 0.1) / 0.8)]; this.vel = Math.min(62 + this.push * 40, this.vel + (1.6 + Math.min(1, t / 6) * 6 + (t > 2.4 ? this.push * 9 : this.push * 1.5)) * dt); this.h += this.vel * dt; this.by += this.vel * dt; if (t > 5) this.roll += H.x * dt * 2;
      const y = this.by; if (y < 60) this.billow(this.chance(84 * (1 - y / 60), dt), 0.9 * (1 - y / 60), 1.1); for (let i = this.chance(Math.min(60, 26 + this.vel), dt); i--;) this.smoke.add(V(PAD.x + this.sway.y + (R() - 0.5) * 6, Math.max(1.2, y - 9 - R() * 6), PAD.z + this.sway.x + (R() - 0.5) * 6), V((R() - 0.5) * 5, -12, (R() - 0.5) * 5), 3.6 + R() * 2.4, 6.5, 0.9, 0.9);
      if (y > 250) for (let i = this.chance(26, dt); i--;) { const a = R() * 6.28, d = 12 + R() * 42; this.smoke.add(V(PAD.x + Math.cos(a) * d, y + 80 + R() * 50, PAD.z + Math.sin(a) * d), V(0, 0, 0), 9 + R() * 9, 5, 0); }
      whiteOut((y - 380) / 60); if (y > 442) { this.away(); return; }
    } else if (this.stage === 'drop') {
      const u = Math.min(1, t / 6.2); this.h = Math.pow(1 - u, 2.1) * 280; this.power = 0.55 + 0.4 * Math.sin(u * Math.PI); this.shake = 0.03 + u * 0.05; emo('happy'); if (this.h < 26) this.billow(this.chance(20, dt), 0.8, 0.4); if (u >= 1) { this.go('tip'); this.k.cam.kick(0.2, 0.4); }
    } else { this.power = Math.max(0, 0.5 - t * 0.3); this.shake = 0; this.tilt = 1 - ease((t - 0.3) / 2.0); emo('laugh', t > 2 ? 1 : 0); if (t > 3.1) { this.down(); return; } }
    this.seat();
    // the fire: the little ones first, then all
    if (this.fly === 'up') { const f = () => 0.94 + R() * 0.12, i0 = this.stage === 'engines' || this.stage === 'count' ? 0.2 : 0; idle.forEach((_, i) => { idle[i] = this.power > 0.21 || this.stage === 'fire' || this.stage === 'lift' ? this.power * f() : this.lit > i >> 1 ? i0 * f() + (this.stage === 'engines' && t - this.litAt < 0.5 && this.lit === (i >> 1) + 1 ? 0.5 : 0) : 0; }); const core = this.stage === 'fire' || this.stage === 'lift' ? this.power * f() : this.lit === 3 ? i0 * f() + (this.stage === 'engines' && t - this.litAt < 0.6 ? 0.45 : 0) : 0; S.boomer.burn(core, idle); this.heat = Math.max(core, idle[0] * 0.7); if ((this.stage === 'engines' || this.stage === 'count') && this.lit) for (let i = this.chance(5 + this.lit * 6, dt); i--;) { const a = R() * 6.28, s = 4 + R() * 7; this.smoke.add(V(PAD.x + Math.cos(a) * 4, 0.9, PAD.z + Math.sin(a) * 4), V(Math.cos(a) * s, 0.5 + R() * 1.6, Math.sin(a) * s), 1.8 + R() * 1.6, 3.4, 0.5, 1.1); } S.boomer.pose(dt, Math.sin(this.t * 0.9) * 0.5, this.stage === 'rise' && t > 9 ? 0.8 : this.stage === 'lift' ? 0.7 : -0.15, this.talkT > 0 ? Math.abs(Math.sin(this.t * 11)) : 0, this.mood); }
    S.update(dt, this.h > 30 ? this.h : 0);
  }
  private heat = 0;

  /** The film camera of the launch and the landing. */
  shot(): Shot {
    const g = this.ship.g, L = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld), X = PAD.x, Z = PAD.z, t = this.ft, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), mid = L(0, 2.7, 0), M = V(X + this.sway.y, this.by + 14, Z + this.sway.x), up = V(0, 1, 0).applyQuaternion(g.quaternion);
    // the child's face, from the instruments; low by the engines; from behind the crowd
    const seat = (a: number): Shot => ({ eye: L(0.75 - a * 0.1, 5.25, 2.02 - a * 0.05), at: L(0, 5.16, 0.35), up, fov: 60, shake: this.shake * 0.5 }), low = (a: number): Shot => ({ eye: V(X + 15.5 - a * 0.5, 1.7, Z + 11.5 + a * 0.4), at: V(X, 5.4, Z), fov: 58, shake: 0.02 + this.heat * 0.1 }), crowd = (a: number, y: number): Shot => ({ eye: V(CROWD.x + 13 - a * 0.4, 3.6 + a * 0.1, CROWD.z + 6), at: V(X, y, Z), fov: 56, shake: this.heat * 0.05 });
    switch (this.stage) {
      case 'sit': return { eye: L(0.8 + Math.sin(this.t * 0.4) * 0.06, 5.3, 2.05), at: L(0, 4.95, 0.35), up, fov: 58 };
      case 'rise':
        if (t < 2.3) return { eye: V(X + 17 - t, 2.6 + t * 0.3, Z + 10), at: V(X, 3.6 + this.h * 0.8, Z), fov: 54 };
        if (t < 4.5) return { eye: V(X + 15, 25 - (t - 2.3) * 1.2, Z + 17), at: V(X, 1 + this.h * 0.32, Z), fov: 56, shake: 0.03 };
        if (t < 8.8) { const k = (t - 4.5) / 4.3; return { eye: V(X + 17.5 + k * 3, 1.6 + k * 0.6, Z + 9.5 + k), at: V(X, 2 + Math.max(0, this.by + 24) * 0.62, Z), fov: 60 + k * 5, shake: 0.05 }; }
        if (t < 10.9) return { eye: V(X + 11.5, TOP + 6.2 - (t - 8.8) * 0.5, Z + 10), at: V(X, TOP + 2.6, Z), fov: 52 };
        return crowd(t - 10.9, 18);
      case 'poll': { const r = ROOM, each = 2.7, i = Math.floor((t - 1.0) / each), l = this.lines[i], x = l && t - 1.0 - i * each > 0.95 ? [-5.6, -1.9, 1.9, 5.6][l[2]] : null; return x == null ? { eye: V(r.x + 2.6 - t * 0.15, r.y + 4.3, r.z + 6.6), at: V(r.x - 0.6, r.y + 2.7, r.z - 2), fov: 60 } : { eye: V(r.x + x + 0.8, r.y + 3.3, r.z + 4.6), at: V(r.x + x, r.y + 2.35, r.z), fov: 50 }; }
      case 'go': return seat(t * 0.3);
      case 'engines': return t - this.litAt < 1.7 ? (this.lit === 3 && t - this.litAt < 1.3 ? { eye: V(X + 17, 8.5, Z + 9.5), at: V(X, 13.5, Z), fov: 52, shake: 0.09 } : low(t - this.litAt)) : seat(0.6);
      case 'count': { const i = Math.min(4, Math.floor((t - 0.05) / 1.05)), u = t - 0.05 - i * 1.05; if (i === 0) return crowd(u, 17); if (i === 1) return low(u); if (i === 2) return { eye: V(X + 13.5 - u * 0.6, 15.2, Z + 7), at: V(X, 15.4, Z), fov: 50, shake: this.shake }; if (i === 3) return seat(u); return { eye: V(X + 7, TOP + 14, Z + 5.5), at: V(X, 2, Z), fov: 58, shake: this.shake }; }
      case 'fire': return t < 1.5 ? low(t) : t < 3 && this.power < 0.8 ? { eye: V(X + 14, 15, Z + 7.5), at: V(X, 14.6, Z), fov: 52, shake: this.power * 0.14 } : { eye: V(X + 27, 5, Z + 21), at: V(X, 13, Z), fov: 56, shake: this.power * 0.12 };
      case 'lift': {
        if (t < 2.4) return { eye: V(X + 16.5, 1.9 + t * 0.3, Z + 12.5), at: V(X, 4.5 + this.by * 0.9, Z), fov: 60, shake: 0.13 };
        if (t < 5.4) return { eye: V(CROWD.x + 15, 4.2, CROWD.z + 7), at: V(X, 13 + this.by * 0.62, Z), fov: 66, shake: 0.07 };
        if (this.by < 74) return { eye: V(X + 19, 82, Z + 15), at: M, fov: 58, shake: 0.05 + Math.max(0, 1 - Math.abs(this.by + 14 - 82) / 40) * 0.16 };
        // up over the nose: the whole world gets small under the flames; then beside him into the clouds
        const u = Math.min(1, (this.by - 74) / 170), k = u * u * (3 - 2 * u), a = 0.75 + (t - 5.4) * 0.07, d = 25 + k * 9; return { eye: V(M.x + Math.cos(a) * d, M.y + 24 - k * 8, M.z + Math.sin(a) * d), at: V(M.x, M.y - 7 + k * 5, M.z), fov: 60 + this.push * 12, shake: 0.05 + this.push * 0.07 };
      }
      case 'drop': return { eye: V(X + 23, 11.5, Z + 22), at: mid, fov: this.h > 60 ? 34 : 34 + (1 - this.h / 60) * 12, shake: this.h < 40 ? 0.05 : 0 };
      default: return { eye: V(X + 23 - t * 1.6, 11.5 - t * 0.7, Z + 22 - t * 1.6), at: V(X, 5.5 - this.ft * 0.4, Z), fov: 46 };
    }
  }

  /** fire, its light on everything around, the beacons, once a frame */
  private effects(dt: number) {
    tickFire(dt); const since = this.ft - this.litAt; this.ship.dome.visible = !(this.stage === 'sit' || this.stage === 'go' || this.stage === 'engines' && since >= 1.7 || this.stage === 'count' && this.ft > 3.2 && this.ft < 4.25); const down = this.fly === 'down'; if (down) { this.heat = this.power; this.ship.burn(this.power * (0.94 + Math.random() * 0.12)); } const y = down ? this.h : this.by, m = this.glow.material as THREE.MeshBasicMaterial, hot = this.stage === 'sit' ? 0 : this.heat; m.opacity = Math.min(1, hot) * Math.max(0, 1 - y / 55) * (0.8 + Math.random() * 0.2); this.glow.visible = m.opacity > 0.01; this.glow.scale.setScalar(down ? 1 : 1.7);
    blaze.value.set(PAD.x + this.sway.y, Math.max(2.2, y - 3), PAD.z + this.sway.x, hot * (down ? 1.3 : 1.5) * (0.88 + Math.random() * 0.24));
    const on = this.stage !== 'lift' && this.stage !== 'tip' && this.stage !== 'sit' ? 0.35 + 1.4 * Math.max(0, Math.sin(this.t * 9)) : 0.5; (this.beacons.material as THREE.MeshBasicMaterial).color.setScalar(on);
  }
  /** Get the graphics card ready for fire and smoke while the world loads, so the launch never stalls. */
  warm() { const v = [this.glow.visible, this.smoke.mesh.visible]; this.ship.burn(0.02); this.site.boomer.burn(0.02); this.glow.visible = this.smoke.mesh.visible = true; return () => { this.ship.burn(0); this.site.boomer.burn(0); this.glow.visible = v[0]; this.smoke.mesh.visible = v[1]; }; }

  update(dt: number, kid: THREE.Vector3, onFoot: boolean) {
    this.t += dt; this.smoke.update(dt, 0.6); if (this.fly) this.effects(dt); const d = Math.hypot(kid.x - BASE.x, kid.z - BASE.z); this.group.visible = d < 620 || !!this.fly; if (!this.group.visible) return; this.talk -= dt; this.spin -= dt;
    this.dish.rotation.y += dt * 0.5; const want = this.allowed ? 1 : 0; this.open += Math.sign(want - this.open) * Math.min(Math.abs(want - this.open), dt * 0.8); this.bar.rotation.x = -this.open * 1.45;
    if (d < 160) this.guards.forEach((g, i) => { const near = !this.fly && Math.hypot(kid.x - g.p.x, kid.z - g.p.z) < 13, watch = this.fly && this.stage !== 'sit'; const side = this.allowed ? 1.6 : 0; g.p.z = g.home.z + (i ? 1 : -1) * side * this.open; const f = this.spin > 0 ? this.t * 9 : near ? Math.atan2(kid.x - g.p.x, kid.z - g.p.z) : watch ? Math.PI / 2 : -Math.PI / 2; g.m.g.rotation.y += Math.atan2(Math.sin(f - g.m.g.rotation.y), Math.cos(f - g.m.g.rotation.y)) * Math.min(1, dt * 6); g.m.g.position.copy(g.p); g.m.g.scale.setScalar(g.m.size * 0.8);
      poseMonster(g.m, this.t + i * 2, { emo: this.spin > 0 || watch ? 'wow' : this.allowed ? 'happy' : 'brave', talk: this.talk > 0 ? Math.abs(Math.sin(this.t * 12)) * 0.7 : 0, waveR: this.allowed && near ? Math.max(0, Math.sin(this.t * 4)) : 0, hop: this.spin > 0 ? Math.abs(Math.sin(this.t * 9)) * 0.2 : 0, cheer: watch ? 0.6 : 0, lookAt: watch ? [PAD.x, 12 + this.h, PAD.z] : near ? [kid.x, kid.y + 1.2, kid.z] : undefined }); });
    // no way round the guards: over the fence bounces you back out
    this.outT -= dt; if (!this.allowed && !this.busy && kid.x > BASE.x0 + 0.6 && kid.x < BASE.x1 && kid.z > BASE.z0 && kid.z < BASE.z1 && kid.y < 45 && onFoot) { const P = this.k.player; P.teleport(BASE.x0 - 8, 0.2, GATE.z, Math.PI / 2); P.bounce(6); if (this.outT <= 0) { this.outT = 3; this.voice(0, 'Hey! No sneaking! Come and talk to us first!', 3); } }
  }
}
