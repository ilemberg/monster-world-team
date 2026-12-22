// Fun all over the town, not only at the fountain: a skate park, a bouncy park and a splash
// park on the three empty lots, and small street toys on corners in every part of the city:
// trampolines, bubble machines that float you up to the roofs, light-up hopscotch, and cannons
// that shoot you over the houses.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { Kit, signTex } from './kit';
import type { Usable } from './interiors';
import type { Player } from '../actors/player';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import type { FollowCam } from '../engine/camera';
import type { Learner } from '../learn/engine';
import type { LearnUi } from '../ui/learnUi';
import { say, monsterVoice } from '../audio/voice';

type World = InstanceType<R['World']>;
type ToyKind = 'tramp' | 'bubble' | 'hop' | 'cannon';
const hw = (k: number) => (k === 0 ? 5 : 4);
/** street toys: [kind, block column, block row] on that block's first free corner */
export const TOYS: [ToyKind, number, number][] = [
  ['tramp', -2, -3], ['tramp', -4, 1], ['tramp', 3, 2], ['tramp', -3, -5], ['tramp', 4, -4],
  ['bubble', -3, 0], ['bubble', 0, -4], ['bubble', 3, -2], ['bubble', -2, 3],
  ['hop', -1, 1], ['hop', -5, -2], ['hop', 2, 0], ['hop', 4, 3],
  ['cannon', -4, -4], ['cannon', -3, 4], ['cannon', 3, -5], ['cannon', 0, 3],
];
export const SKATE = new THREE.Vector3(110, 0, 110), BOUNCY = new THREE.Vector3(112, 0, -152), SPLASH = new THREE.Vector3(105, 0, 203);

export interface FunTools { sp: Sparkles; fx: Particles; player: Player; cam: FollowCam; ui: LearnUi; learner: () => Learner | null; onCoins: () => void; groundAt: (x: number, z: number) => number | null; startle: (at: THREE.Vector3, r: number) => void }
interface Toy { kind: ToyKind; g: THREE.Group; p: THREE.Vector3; i: number; j: number; ready: boolean; tries: number; t: number; aim: number; tiles?: THREE.InstancedMesh; lit?: boolean[]; along?: THREE.Vector3; u: Usable }
interface Pad { x: number; z: number; r: number; v: number; y: number; m: THREE.Object3D; t: number }

const ON = new THREE.Color(), PAL = [0xff5ca8, 0xffc928, 0x5cffb0, 0x5ce1e6, 0xb388ff, 0xff8a3c, 0x3d8bff];

export class CityFun {
  group = new THREE.Group();
  /** busy with a toy: in the bubble or flying from the cannon */
  busy = false;
  private toys: Toy[] = [];
  private pads: Pad[] = [];
  private jets: { x: number; z: number; ph: number; m: THREE.Mesh; up: number }[] = [];
  private bubble: THREE.Mesh; private inBubble = 0; private popY = 0;
  private shot = 0; private t = 0; private wet = 0;

  constructor(scene: THREE.Scene, RAPIER: R, world: World, private k: FunTools) {
    scene.add(this.group); this.group.name = 'cityFun';
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    /** a ramp or a deck you can ride on: the same shape is drawn and solid */
    const solid = (g: THREE.BufferGeometry) => { const p = g.attributes.position.array as Float32Array, n = p.length / 3; world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(p), Uint32Array.from({ length: n }, (_, i) => i))!, body); };
    /** the empty lots lie a little low: their new floors are solid at street height */
    const slab = (at: THREE.Vector3, w: number, d: number) => { world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, 0.2, d / 2).setTranslation(at.x, -0.163, at.z), body); };
    slab(SKATE, 29, 29); slab(BOUNCY, 23, 26); slab(SPLASH, 17, 17);
    const wedge = (w: number, h: number, d: number, curve = 0) => { // rises towards +z
      const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 1; i <= 10; i++) { const u = i / 10; s.lineTo(u * d, h * (curve ? 1 - Math.sqrt(Math.max(0, 1 - u * u)) * curve - (1 - curve) * (1 - u) : u)); } s.lineTo(d, 0); s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(w / 2, 0, -d / 2);
    };
    const sign = (text: string, x: number, z: number, ry: number, bg: string) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; this.group.add(g);
      const k2 = new Kit(); for (const s of [-1, 1]) k2.cyl(0.14, 0.16, 4.6, 0xfff3dc, s * 3.6, 2.3, 0).ball(0.28, 0xffe14d, s * 3.6, 4.75, 0); k2.box(7.6, 1.5, 0.16, 0x2b3350, 0, 4, 0); k2.mesh(g);
      for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 1.3), new THREE.MeshBasicMaterial({ map: signTex(text, bg, '#fff', 768, 128), toneMapped: false })); m.position.set(0, 4, s * 0.09); m.rotation.y = s > 0 ? 0 : Math.PI; g.add(m); }
    };

    // ---------- the skate park ----------
    {
      const { x, z } = SKATE, floor = new Kit(), ramps = new Kit();
      floor.box(29, 0.05, 29, 0x6f7aa8, x, 0.012, z);
      const blob = (bx: number, bz: number, r: number, c: number) => floor.cyl(r, r, 0.05, c, x + bx, 0.02, z + bz, {}, 28);
      blob(-7, 6, 4, 0xff5ca8); blob(-5, 8, 2.5, 0xffc928); blob(8, -6, 4.4, 0x5ce1e6); blob(10, -3, 2.2, 0x9be15d); blob(0, 0, 3.4, 0xb388ff); blob(0.8, 0.6, 1.8, 0xffffff);
      // two curved walls facing each other, a jump and a landing in the middle, a flat box and rails
      const c1 = 0xff8a3c, c2 = 0x22c9a0, c3 = 0xffc928;
      ramps.add(wedge(20, 2.6, 4.5, 0.72), c1, x, 0, z + 12.2).box(20, 2.6, 1.6, c1, x, 1.3, z + 15.2).add(wedge(20, 2.6, 4.5, 0.72), c1, x, 0, z - 12.2, { ry: Math.PI }).box(20, 2.6, 1.6, c1, x, 1.3, z - 15.2);
      ramps.add(wedge(4.5, 1.5, 4.2), c2, x - 5, 0, z - 3.6).add(wedge(4.5, 1.5, 4.2), c2, x - 5, 0, z + 4.4, { ry: Math.PI });
      ramps.add(wedge(3.2, 0.9, 2.4), c3, x + 6, 0, z - 4.2).box(3.2, 0.9, 6, c3, x + 6, 0.45, z).add(wedge(3.2, 0.9, 2.4), c3, x + 6, 0, z + 4.2, { ry: Math.PI });
      for (const q of [-8, 8]) ramps.add(wedge(3, 1.1, 2.8), 0xff5ca8, x + q * 1.35, 0, z + q * 0.4, { ry: q > 0 ? 0 : Math.PI });
      const deco = new Kit(); for (const s of [-1, 1]) { for (let i = -5; i <= 5; i++) deco.cyl(0.05, 0.05, 1, 0xffffff, x + i * 1.95, 3.1, z + s * 15.8); deco.box(19.6, 0.08, 0.08, 0xffffff, x, 3.6, z + s * 15.8); deco.cyl(0.07, 0.07, 20, 0xffe14d, x, 2.62, z + s * 14.42, { rz: Math.PI / 2 }); }
      floor.mesh(this.group, { roughness: 0.7 }).castShadow = false; const rm = ramps.mesh(this.group, { roughness: 0.55, side: THREE.DoubleSide }); solid(rm.geometry); deco.mesh(this.group);
      sign('SKATE PARK', x - 14.6, z, Math.PI / 2, '#7a5cff');
    }
    // ---------- the bouncy park: big trampolines and jelly hills ----------
    {
      const { x, z } = BOUNCY, k2 = new Kit(); k2.box(23, 0.05, 26, 0x8fd672, x, 0.012, z); for (let i = 0; i < 26; i++) k2.cyl(0.5 + (i % 3) * 0.3, 0.6, 0.05, [0xffffff, 0xffe14d, 0xff9ecb][i % 3], x - 10 + ((i * 7.7) % 20), 0.02, z - 11 + ((i * 11.3) % 22), {}, 12); k2.mesh(this.group).castShadow = false;
      [[-6, -7, 2.8, 15], [1.5, -8, 2.2, 17], [7, -3, 2.8, 19], [-2, 0, 3.2, 22], [-8, 4, 2.2, 16], [5.5, 6, 3, 18], [-2, 9, 2.4, 15]].forEach(([a, b, r, v], i) => this.pad(x + a, z + b, r, v, PAL[i], true));
      sign('BOUNCY PARK', x, z + 14.2, 0, '#ff5ca8');
    }
    // ---------- the splash park: jets that shoot up out of the ground ----------
    {
      const { x, z } = SPLASH, k2 = new Kit(); k2.cyl(10.5, 10.5, 0.05, 0x5ac8ea, x, 0.012, z, {}, 40).cyl(7.6, 7.6, 0.05, 0xbdeefb, x, 0.02, z, {}, 40).cyl(4.4, 4.4, 0.05, 0x3aa8dd, x, 0.028, z, {}, 40);
      const jetG = new THREE.CylinderGeometry(0.16, 0.34, 1, 10, 1, true).translate(0, 0.5, 0), jetM = new THREE.MeshBasicMaterial({ color: 0x86c8e6, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
      for (let i = 0; i < 13; i++) { const r = i === 0 ? 0 : i < 5 ? 3.2 : 7, a = i < 5 ? (i / 4) * 6.283 : ((i - 5) / 8) * 6.283, jx = x + Math.cos(a) * r, jz = z + Math.sin(a) * r; k2.cyl(0.42, 0.5, 0.08, PAL[i % 7], jx, 0.05, jz, {}, 16); const m = new THREE.Mesh(jetG, jetM); m.position.set(jx, 0.06, jz); m.scale.y = 0.01; this.group.add(m); this.jets.push({ x: jx, z: jz, ph: i === 0 ? 0 : i < 5 ? i * 0.8 : 3 + (i - 5) * 0.5, m, up: 0 }); }
      k2.mesh(this.group, { roughness: 0.9 }).castShadow = false; sign('SPLASH PARK', x, z + 12, 0, '#2ea8dd');
    }

    // ---------- street toys ----------
    TOYS.forEach(([kind, i, j], n) => {
      const g = new THREE.Group(); g.visible = false; this.group.add(g); const c = PAL[n % 7], q = new Kit();
      const toy: Toy = { kind, g, p: new THREE.Vector3(), i, j, ready: false, tries: 0, t: n, aim: 0, u: { p: new THREE.Vector3(), reach: 2.3, verb: () => '', use: () => {} } };
      if (kind === 'bubble') {
        q.cyl(0.75, 0.9, 0.3, c, 0, 0.15, 0, {}, 20).cyl(0.55, 0.55, 0.05, 0xd9f7ff, 0, 0.32, 0, {}, 20).add(new THREE.TorusGeometry(0.62, 0.07, 8, 26), 0xffffff, 0, 0.33, 0, { rx: Math.PI / 2 });
        q.cyl(0.05, 0.05, 1.5, 0xffffff, 0.95, 0.75, 0).add(new THREE.TorusGeometry(0.32, 0.05, 8, 22), 0xffe14d, 0.95, 1.8, 0); q.mesh(g, { roughness: 0.3 });
        toy.u.verb = () => 'Hop in a bubble'; toy.u.use = () => this.hopIn(toy);
      } else if (kind === 'cannon') {
        q.cyl(0.95, 1.05, 0.25, 0x5b6480, 0, 0.12, 0, {}, 22); for (const s of [-1, 1]) q.box(0.16, 0.9, 0.9, 0x8a5a2b, s * 0.6, 0.6, 0).cyl(0.42, 0.42, 0.14, 0xffc928, s * 0.72, 0.55, 0, { rz: Math.PI / 2 }, 16);
        q.cyl(0.5, 0.42, 1.9, c, 0, 1.25, 0.35, { rx: 0.6 }, 18).add(new THREE.TorusGeometry(0.5, 0.09, 8, 22), 0xffe14d, 0, 2.02, 0.87, { rx: Math.PI / 2 + 0.6 }).ball(0.44, c, 0, 0.46, -0.18).cyl(0.4, 0.4, 0.04, 0x15121f, 0, 2.05, 0.9, { rx: 0.6 });
        for (const s of [-1, 1]) q.ball(0.13, 0xffffff, s * 0.2, 1.5, 0.98).ball(0.07, 0x15121f, s * 0.2, 1.5, 1.09); q.mesh(g, { roughness: 0.35 });
        toy.u.verb = () => 'Climb in the cannon'; toy.u.use = () => this.fire(toy);
      }
      this.toys.push(toy);
    });
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.25, 28, 20), new THREE.MeshPhysicalMaterial({ color: 0xd9f2ff, transparent: true, opacity: 0.28, roughness: 0.02, clearcoat: 1, iridescence: 1, depthWrite: false })); this.bubble.visible = false; this.group.add(this.bubble);
  }

  private pad(x: number, z: number, r: number, v: number, c: number, big = false) {
    const g = new THREE.Group(); g.position.set(x, 0, z); this.group.add(g);
    new Kit().add(new THREE.TorusGeometry(r, 0.17, 8, 32), c, 0, 0.32, 0, { rx: Math.PI / 2 }).add(new THREE.TorusGeometry(r * 0.45, 0.05, 6, 24), 0xffffff, 0, 0.3, 0, { rx: Math.PI / 2 }).mesh(g);
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 30), new THREE.MeshStandardMaterial({ color: 0x2b2f55, roughness: 0.6 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.27; m.receiveShadow = true; g.add(m);
    void big; this.pads.push({ x, z, r, v, y: 0, m, t: 0 });
  }

  /** Find a free corner of the toy's block (the lamps, trees and stations are only there once the world runs). */
  private settle(q: Toy) {
    const x0 = q.i * 44 + hw(q.i) + 2.1, x1 = (q.i + 1) * 44 - hw(q.i + 1) - 2.1, z0 = q.j * 44 + hw(q.j) + 2.1, z1 = (q.j + 1) * 44 - hw(q.j + 1) - 2.1, long = q.kind === 'hop';
    const n = q.tries++, corner = n % 4, off = Math.floor(n / 4) * 1.6; if (n > 60) { q.ready = true; q.p.set(0, -99, 0); return; }
    const cx = corner % 2 ? x1 : x0, cz = corner > 1 ? z1 : z0, sx = corner % 2 ? -1 : 1, sz = corner > 1 ? -1 : 1;
    const x = cx + sx * off, z = cz, free = (a: number, b: number) => { const y = this.k.groundAt(a, b); return y != null && Math.abs(y) < 0.3; };
    const r = long ? 0.5 : 1.15;
    const spots: [number, number][] = long ? Array.from({ length: 8 }, (_, i) => [cx + sx * (off + i * 1.25), cz] as [number, number]) : [[x, z]];
    if (!spots.every(([a, b]) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]].every(([dx, dz]) => free(a + dx, b + dz)))) return;
    q.ready = true; q.p.set(x, this.k.groundAt(x, z)!, z); q.g.position.copy(q.p); q.g.visible = true; q.u.p.copy(q.p).add(new THREE.Vector3(0, q.kind === 'cannon' ? 3 : 2.5, 0));
    if (q.kind === 'tramp') { q.g.visible = false; this.pad(x, z, 1.25, 15.5, PAL[(q.i + q.j + 10) % 7]); }
    // cannons and hopscotch point along the street, into the city
    if (q.kind === 'cannon') { q.aim = Math.atan2(-Math.sign(x) * 0.9, -Math.sign(z) * 1.1); q.g.rotation.y = q.aim; }
    if (long) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.06, 1.1), new THREE.MeshBasicMaterial({ toneMapped: false }), 8), m4 = new THREE.Matrix4(); im.receiveShadow = false;
      spots.forEach(([a, b], i) => { im.setMatrixAt(i, m4.makeTranslation(a - x, 0.035, b - z)); im.setColorAt(i, ON.set(PAL[i % 7]).multiplyScalar(0.35)); }); q.g.add(im); q.tiles = im; q.lit = spots.map(() => false); q.along = new THREE.Vector3(sx, 0, 0);
    }
  }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.busy) return null;
    for (const q of this.toys) { if (!q.ready || (q.kind !== 'bubble' && q.kind !== 'cannon') || Math.abs(q.p.y - p.y) > 2) continue; const d = Math.hypot(q.p.x - p.x, q.p.z - p.z); if (d < q.u.reach) return { u: q.u, d }; }
    return null;
  }
  private hopIn(q: Toy) {
    const P = this.k.player; this.busy = true; this.inBubble = 0.001; this.popY = 26; P.teleport(q.p.x, q.p.y + 0.4, q.p.z); P.floatV = 3.6; this.bubble.visible = true;
    say('Wheee! Up, up, up!', monsterVoice(71, 0.5)); this.k.ui.toast('🫧 Steer the bubble! Jump to pop it.', 3);
  }
  private pop() { const P = this.k.player; P.floatV = null; this.busy = false; this.inBubble = 0; this.bubble.visible = false; this.k.sp.burst(this.bubble.position.clone(), 40, [0xd9f2ff, 0xffffff, 0xff9ecb], 4, 0.1, -3); }
  private fire(q: Toy) {
    const P = this.k.player; this.busy = true; this.shot = 1.3; this.from = q;
    P.teleport(q.p.x, q.p.y + 1.1, q.p.z, q.aim); P.seat = { x: q.p.x, y: q.p.y + 1.7, z: q.p.z, facing: q.aim }; say('Three, two, one...', monsterVoice(71, 0.5));
  }
  private from: Toy | null = null;

  update(dt: number, kid: THREE.Vector3, out: boolean, jump: boolean) {
    this.t += dt; const P = this.k.player, { sp, fx, cam } = this.k;
    for (const q of this.toys) if (!q.ready && Math.abs(kid.x) < 260 && Math.abs(kid.z) < 260) this.settle(q);
    // the bubble rises with the child inside and pops at the top, on a jump or when it touches a roof
    if (this.inBubble) {
      this.inBubble += dt; this.bubble.position.set(kid.x, kid.y + 0.85, kid.z); const w = 1 + Math.sin(this.t * 5) * 0.03; this.bubble.scale.set(w, 2 - w, w);
      if (!out || P.floatV == null || kid.y > this.popY || (jump && this.inBubble > 0.6) || (P.grounded && this.inBubble > 1)) this.pop();
    }
    if (this.shot > 0) {
      this.shot -= dt; const q = this.from!; q.g.scale.set(1 + (1.3 - this.shot) * 0.08, 1 - (1.3 - this.shot) * 0.1, 1 + (1.3 - this.shot) * 0.08);
      if (this.shot <= 0) {
        q.g.scale.setScalar(1); P.seat = null; P.teleport(q.p.x + Math.sin(q.aim) * 1.4, q.p.y + 2.4, q.p.z + Math.cos(q.aim) * 1.4, q.aim); P.vel.set(Math.sin(q.aim) * 25, 27, Math.cos(q.aim) * 25); P.flung = true; P.grounded = false; this.busy = false;
        const at = q.p.clone().add(new THREE.Vector3(Math.sin(q.aim), 2.4, Math.cos(q.aim))); fx.dust(at, 1.4, 0xffffff); sp.burst(at, 60, undefined, 7, 0.14, -3); cam.kick(0.12, 0.4); this.k.startle(q.p, 14); say('BOOM!', monsterVoice(71, 0.5));
      }
    }
    if (P.flung && Math.random() < dt * 30) sp.burst(kid.clone().add(new THREE.Vector3(0, 0.8, 0)), 2, undefined, 0.6, 0.12, 0);
    if (!out) return;
    for (const p of this.pads) {
      p.t = Math.max(0, p.t - dt); p.m.position.y = 0.27 - Math.sin(p.t * 18) * p.t * 0.5;
      if (P.grounded && kid.y < 1 && Math.hypot(kid.x - p.x, kid.z - p.z) < p.r - 0.1) { P.bounce(p.v); p.t = 0.5; sp.burst(new THREE.Vector3(kid.x, 0.5, kid.z), 10, undefined, 2.5, 0.08, -3); }
    }
    if (Math.hypot(kid.x - SPLASH.x, kid.z - SPLASH.z) < 90) {
      this.wet -= dt;
      for (const j of this.jets) {
        const u = (this.t * 0.8 + j.ph) % 6; j.up += ((u < 1.6 ? 1 : 0) - j.up) * Math.min(1, dt * 7); j.m.scale.set(1, Math.max(0.01, j.up * (4.4 + Math.sin(this.t * 20 + j.ph) * 0.25)), 1); j.m.visible = j.up > 0.02;
        if (j.up > 0.5 && Math.random() < dt * 8) fx.splash(new THREE.Vector3(j.x, 0.1, j.z), 0.1, 0.35);
        if (j.up > 0.4 && P.grounded && this.wet <= 0 && Math.hypot(kid.x - j.x, kid.z - j.z) < 0.8) { this.wet = 0.4; P.bounce(13); fx.splash(kid, 0.2, 1); }
      }
    }
    for (const q of this.toys) if (q.ready && Math.hypot(q.p.x - kid.x, q.p.z - kid.z) < 60) {
      q.t -= dt;
      if (q.kind === 'bubble' && q.t <= 0) { q.t = 0.7; sp.burst(q.p.clone().add(new THREE.Vector3(0.95, 1.8, 0)), 1, [0xd9f2ff, 0xffd9f2], 0.5, 0.2, 1.2); }
      if (q.tiles) {
        // light every tile and the whole row dances
        const a = q.along!.x, i = Math.round(((kid.x - q.p.x) * a) / 1.25);
        if (P.grounded && kid.y < 0.6 && Math.abs(kid.z - q.p.z) < 0.7 && i >= 0 && i < 8 && !q.lit![i] && q.aim <= 0) { q.lit![i] = true; q.tiles.setColorAt(i, ON.set(PAL[i % 7]).multiplyScalar(1.5)); q.tiles.instanceColor!.needsUpdate = true; sp.burst(new THREE.Vector3(kid.x, 0.3, kid.z), 8, [PAL[i % 7], 0xffffff], 2.2, 0.08, -2); if (q.lit!.every(Boolean)) { q.aim = 5; sp.firework(q.p.clone().add(new THREE.Vector3(a * 4, 8, 0))); const L = this.k.learner(); if (L) { L.addCoins(1); this.k.onCoins(); } this.k.ui.toast('🌈 You lit them all! 🪙 +1', 2.2); } }
        if (q.aim > 0) { q.aim -= dt; for (let c = 0; c < 8; c++) q.tiles.setColorAt(c, ON.set(PAL[(c + Math.floor(this.t * 8)) % 7]).multiplyScalar(q.aim > 0 ? 1.4 : 0.35)); q.tiles.instanceColor!.needsUpdate = true; if (q.aim <= 0) q.lit!.fill(false); }
      }
    }
  }
}
