// The ski hill in the mountains: a hut that lends snowboards and skis (they go in the backpack for
// good), a chair lift to the top, a winding run with gates to race through and two jumps, and
// monsters who ski down and ride the chairs back up.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import type { Player } from '../actors/player';
import type { FollowCam } from '../engine/camera';
import type { Usable } from './interiors';
import type { LearnUi } from '../ui/learnUi';
import type { Learner } from '../learn/engine';
import type { Sparkles } from '../fx/sparkles';
import type { Rides, Gear } from './rides';
import { Kit, signTex } from './kit';
import { noClimb, thin } from '../engine/thin';
import { heightAt, skiAt, skiNear, SKI_BASE, SKI_TOP, LIFT_A, LIFT_B } from './terrain';
import { skisModel, snowboardModel } from './rideModel';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type World = InstanceType<R['World']>;
export interface SkiTools { sp: Sparkles; player: Player; cam: FollowCam; ui: LearnUi; learner: () => Learner | null; onCoins(): void; rides: Rides }
const WOOD = 0x8a5a36, SNOW = 0xc4d2e6, STEEL = 0x8d96a8, CHAIRS = 14, UP = 9.5, OFF = 1.7;
interface Skier { m: any; g: THREE.Object3D; board: boolean; u: number; lift: number; v: number; ph: number; yaw: number; hi: number }

export class SkiHill {
  readonly group = new THREE.Group();
  /** the child sits in a chair going up */
  riding = false;
  private k0 = 0; private t = 0; private back: Gear | null = null;
  private cable: THREE.CatmullRomCurve3; private len: number;
  private chairs: THREE.InstancedMesh; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private one = new THREE.Vector3(1, 1, 1); private e = new THREE.Euler();
  private skiers: Skier[] = [];
  private gates: { p: THREE.Vector3; nx: number; nz: number; hit: boolean }[] = []; private racing = false; private last = 0;
  private u: Usable = { p: new THREE.Vector3(), reach: 3, verb: () => '', use: () => {} };

  constructor(scene: THREE.Scene, RAPIER: R, world: World, private k: SkiTools) {
    scene.add(this.group); this.group.name = 'ski hill';
    const kit = new Kit(), Y = SKI_BASE.y, solid = (hx: number, hy: number, hz: number, x: number, y: number, z: number, rx = 0, ry = 0) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')); return world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation(q)); };
    // ---- the hut, open at the front, with the boards and skis standing in it
    const hx = SKI_BASE.x - 9, hz = SKI_BASE.z + 5; this.hut.set(hx, Y, hz);
    kit.box(7, 0.3, 5, WOOD, hx, Y + 0.05, hz); for (let i = 0; i < 9; i++) kit.cyl(0.19, 0.19, 7, i % 2 ? WOOD : 0x9a6840, hx, Y + 0.35 + i * 0.36, hz + 2.3, { rz: Math.PI / 2 }, 8);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) kit.cyl(0.19, 0.19, 4.6, i % 2 ? 0x9a6840 : WOOD, hx + s * 3.3, Y + 0.35 + i * 0.36, hz, { rx: Math.PI / 2 }, 8);
    for (const s of [-1, 1]) { kit.box(8.2, 0.22, 3.6, 0xd9484f, hx, Y + 4.25, hz + s * 1.5, { rx: s * 0.5 }); kit.box(8.4, 0.3, 3.5, SNOW, hx, Y + 4.5, hz + s * 1.5, { rx: s * 0.5 }); }
    for (let i = 0; i < 12; i++) kit.cone(0.09, 0.5 + (i % 3) * 0.2, 0xb9dcf2, hx - 3.9 + i * 0.7, Y + 3.2, hz - 3.05, { rx: Math.PI });
    kit.box(4.2, 0.12, 0.3, 0x5a3a26, hx + 0.6, Y + 1.5, hz + 1.8); kit.box(6, 0.5, 0.6, 0x5a3a26, hx, Y + 0.4, hz + 1.6);
    [0x22c9a0, 0xff8a3c, 0x7a5cff].forEach((c, i) => { const b = snowboardModel(c); b.position.set(hx - 2.3 + i * 0.75, Y + 1.5, hz + 1.65); b.rotation.x = -Math.PI / 2 + 0.12; this.group.add(b); });
    [0xff4d5e, 0x3d8bff, 0xffc928].forEach((c, i) => { const b = skisModel(c); b.position.set(hx + 0.7 + i * 0.75, Y + 1.55, hz + 1.65); b.rotation.x = -Math.PI / 2 + 0.12; this.group.add(b); });
    solid(3.5, 1.9, 0.3, hx, Y + 1.7, hz + 2.3); for (const s of [-1, 1]) solid(0.25, 1.9, 2.4, hx + s * 3.3, Y + 1.7, hz); solid(4.1, 0.3, 3, hx, Y + 4.3, hz);
    const board = (text: string, w: number, h: number, bg: string, x: number, y: number, z: number, ry = Math.PI) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, bg, '#ffffff', Math.round(w * 110), Math.round(h * 110)), toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; this.group.add(m); };
    board('SNOWBOARDS & SKIS', 5.2, 0.8, '#2f6fd0', hx, Y + 3.45, hz - 3.12);
    // ---- the lift: towers, the cable, a wheel at each end
    const pts: THREE.Vector3[] = []; const n = 7, side = new THREE.Vector3(LIFT_B.z - LIFT_A.z, 0, -(LIFT_B.x - LIFT_A.x)).normalize(), yaw = Math.atan2(LIFT_B.x - LIFT_A.x, LIFT_B.z - LIFT_A.z);
    for (let i = 0; i <= n; i++) {
      const p = LIFT_A.clone().lerp(LIFT_B, i / n); let gy = i === 0 ? LIFT_A.y : i === n ? LIFT_B.y : -99; if (gy < 0) for (const f of [-6, 0, 6]) gy = Math.max(gy, heightAt(p.x + Math.sin(yaw) * f, p.z + Math.cos(yaw) * f));
      const top = gy + (i === 0 || i === n ? 3.3 : 7.5), foot = heightAt(p.x, p.z); pts.push(new THREE.Vector3(p.x, top, p.z));
      kit.cyl(0.28, 0.4, top - foot + 0.8, STEEL, p.x, (top + foot) / 2 - 0.2, p.z, {}, 10); kit.box(OFF * 2 + 0.6, 0.25, 0.3, 0xffc928, p.x, top + 0.3, p.z, { ry: yaw }); kit.cone(0.55, 0.4, SNOW, p.x, top + 0.75, p.z);
      for (const s of [-1, 1]) kit.cyl(0.22, 0.22, 0.12, 0x2b2440, p.x + side.x * OFF * s, top + 0.12, p.z + side.z * OFF * s, { rz: Math.PI / 2, ry: yaw }, 12);
      const c = world.createCollider(RAPIER.ColliderDesc.cylinder((top - foot) / 2, 0.4).setTranslation(p.x, (top + foot) / 2, p.z)); thin.add(c.handle); noClimb.add(c.handle);
      if (i === 0 || i === n) { kit.cyl(OFF, OFF, 0.22, 0xff5ca8, p.x, top + 0.02, p.z, {}, 28); kit.cyl(OFF * 0.35, OFF * 0.35, 0.3, 0xffc928, p.x, top + 0.02, p.z, {}, 16); }
    }
    // the cable hangs a little between the towers but never down to the ground
    this.cable = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); this.len = this.cable.getLength();
    for (const s of [-1, 1]) { const line = new THREE.CatmullRomCurve3(this.cable.getSpacedPoints(60).map((p) => p.addScaledVector(side, OFF * s))); const m = new THREE.Mesh(new THREE.TubeGeometry(line, 60, 0.045, 5), new THREE.MeshStandardMaterial({ color: 0x3a3f50 })); this.group.add(m); }
    this.side = side; this.yaw = yaw;
    kit.box(4.4, 0.25, 4, WOOD, LIFT_A.x + side.x * OFF, Y + 0.02, LIFT_A.z + side.z * OFF, { ry: yaw });
    board('SKI LIFT', 2.6, 0.7, '#ff5ca8', LIFT_A.x, Y + 4.4, LIFT_A.z + 0.5, 0);
    // chairs: a bench for two with a bar over it, all in one instanced mesh
    const ck = new Kit(); ck.cyl(0.04, 0.04, 2.0, STEEL, 0, -1.0, 0).box(1.5, 0.09, 0.55, 0xff8a3c, 0, -2.35, 0.08).box(1.5, 0.6, 0.08, 0xff8a3c, 0, -2.02, -0.2, { rx: -0.15 }); for (const s of [-1, 1]) ck.cyl(0.035, 0.035, 0.95, STEEL, s * 0.72, -1.95, -0.05).cyl(0.03, 0.03, 0.75, STEEL, s * 0.38, -1.7, -0.05, { rz: s * 1.05 }); ck.box(1.46, 0.05, 0.05, 0xffe14d, 0, -1.9, 0.42);
    this.chairs = new THREE.InstancedMesh(ck.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), CHAIRS); this.chairs.castShadow = true; this.chairs.frustumCulled = false; this.group.add(this.chairs);
    // ---- the run: gates (left red, right blue), two jumps, a banner at both ends
    const dir = (u: number) => skiAt(Math.min(1, u + 0.01)).sub(skiAt(Math.max(0, u - 0.01)));
    for (let i = 0; i < 9; i++) {
      const u = 0.1 + i * 0.095, p = skiAt(u), d = dir(u), l = Math.hypot(d.x, d.z), nx = d.x / l, nz = d.z / l, off = (i % 2 ? 1 : -1) * 2.2; p.x += nz * off; p.z -= nx * off;
      this.gates.push({ p, nx, nz, hit: false });
      for (const s of [-1, 1]) { const gx = p.x + nz * 2.3 * s, gz = p.z - nx * 2.3 * s, gy = heightAt(gx, gz), c = i % 2 ? 0x3d8bff : 0xff4d5e; kit.cyl(0.05, 0.05, 1.7, c, gx, gy + 0.8, gz).box(0.55, 0.42, 0.04, c, gx + nz * 0.3 * s, gy + 1.4, gz - nx * 0.3 * s, { ry: Math.atan2(nx, nz) }); }
    }
    for (const u of [0.37, 0.72]) {
      const p = skiAt(u), d = dir(u), l = Math.hypot(d.x, d.z), ry = Math.atan2(d.x, d.z), slope = -Math.atan2(d.y, l), rx = slope - 0.42, w = 5, L = 5.5; p.x += (d.z / l) * 3.6; p.z -= (d.x / l) * 3.6;
      const y = heightAt(p.x, p.z) + 0.45; kit.box(w, 0.5, L, SNOW, p.x, y, p.z, { rx, ry }); for (const s of [-1, 1]) kit.box(0.14, 0.54, L, 0xff5ca8, p.x + (d.z / l) * s * w / 2, y, p.z - (d.x / l) * s * w / 2, { rx, ry });
      solid(w / 2, 0.25, L / 2, p.x, y, p.z, rx, ry);
    }
    for (const [u, text, bg] of [[0.045, 'GO!', '#22b07d'], [0.975, 'FINISH', '#ff5ca8']] as const) {
      const p = skiAt(u), d = dir(u), l = Math.hypot(d.x, d.z), nx = d.x / l, nz = d.z / l, y = heightAt(p.x, p.z);
      for (const s of [-1, 1]) { const x = p.x + nz * 6 * s, z = p.z - nx * 6 * s; kit.cyl(0.14, 0.14, 5, 0xffc928, x, heightAt(x, z) + 2.4, z); }
      board(text, 12, 1.3, bg, p.x, y + 4.6, p.z, Math.atan2(-nx, -nz)); board(text, 12, 1.3, bg, p.x + nx * 0.05, y + 4.6, p.z + nz * 0.05, Math.atan2(nx, nz));
    }
    // snowmen by the hut
    for (const [x, z, s] of [[SKI_BASE.x + 5, SKI_BASE.z + 7, 1], [hx - 5.5, hz - 3, 1.25]]) { const y = heightAt(x, z); kit.ball(0.75 * s, SNOW, x, y + 0.6 * s, z).ball(0.52 * s, SNOW, x, y + 1.55 * s, z).ball(0.36 * s, SNOW, x, y + 2.25 * s, z).cone(0.07 * s, 0.4 * s, 0xff8a3c, x, y + 2.25 * s, z - 0.5 * s, { rx: -Math.PI / 2 }).cyl(0.26 * s, 0.26 * s, 0.35 * s, 0x2b2440, x, y + 2.7 * s, z).cyl(0.42 * s, 0.42 * s, 0.05, 0x2b2440, x, y + 2.54 * s, z); for (const q of [-1, 1]) kit.ball(0.05 * s, 0x1b1b2f, x + q * 0.13 * s, y + 2.36 * s, z - 0.32 * s); }
    kit.mesh(this.group, { roughness: 0.75 });
    // ---- monsters who come here every day
    ([[0x7fd8ff, 'egg', 'tuft', true], [0xffc44d, 'round', 'horns', false], [0xff9ecb, 'bean', 'ears', false]] as [number, string, string, boolean][]).forEach(([color, shape, top, b], i) => {
      const m = makeMonster({ color, shape, eyes: 1 + i, top, acc: 'scarf', accColor: [0xff4d5e, 0x3d8bff, 0x7a5cff][i], teeth: 'grin', size: 0.72 }), g = new THREE.Group(), gear = b ? snowboardModel(0xff5ca8) : skisModel([0, 0x22c9a0, 0xffc928][i]); g.add(m.g, gear); if (b) { m.g.rotation.y = 1.1; } m.g.position.y = 0.1; this.group.add(g);
      this.skiers.push({ m, g, board: b, u: i * 0.33, lift: -1, v: 9 + i * 1.5, ph: i * 2, yaw: 0, hi: 0 });
    });
  }
  private hut = new THREE.Vector3(); private side: THREE.Vector3; private yaw: number;
  get actors() { return this.skiers.map((s) => s.g); }
  get box() { return new THREE.Box3(new THREE.Vector3(-570, 0, -545), new THREE.Vector3(-495, 130, -290)); }
  /** A chair's hook on the cable: k 0..1 goes up, 1..2 comes down. */
  private hook(k: number, out = new THREE.Vector3()) { k = ((k % 2) + 2) % 2; const up = k < 1; return this.cable.getPointAt(up ? k : 2 - k, out).addScaledVector(this.side, up ? OFF : -OFF); }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.riding || !this.k.learner() || p.x > -480 || p.x < -580 || p.z > -280 || p.z < -560) return null;
    const u = this.u, a = this.board0, d = Math.hypot(a.x - p.x, a.z - p.z);
    if (d < 3.2 && Math.abs(p.y - a.y) < 2.5) { u.p.copy(a).add(new THREE.Vector3(0, 2.6, 0)); u.verb = () => 'Ride the ski lift'; u.use = () => this.sit(); return { u, d: d - 1 }; }
    if (this.k.rides.on || Math.abs(p.y - this.hut.y) > 3) return null;
    for (const [g, x] of [['snowboard', -1.6], ['skis', 1.5]] as [Gear, number][]) {
      const q = Math.hypot(this.hut.x + x - p.x, this.hut.z + 0.8 - p.z); if (q > 1.9) continue;
      u.p.set(this.hut.x + x, this.hut.y + 2.6, this.hut.z + 1.2); u.verb = () => (g === 'skis' ? 'Take the skis' : 'Take a snowboard'); u.use = () => this.take(g); return { u, d: q };
    }
    return null;
  }
  private get board0() { return new THREE.Vector3(LIFT_A.x + this.side.x * OFF, LIFT_A.y, LIFT_A.z + this.side.z * OFF); }
  private take(g: Gear) { const r = this.k.rides, has = this.k.learner()?.p.gear?.includes(g); if (!has) r.give(g); r.wear(g); if (has) this.k.ui.toast('Take the ski lift up, then race down through the flags!', 3.5); }
  private sit() {
    const r = this.k.rides; this.back = r.on === 'snowboard' || r.on === 'skis' ? r.on : null; r.stop();
    this.riding = true; this.k0 = 0.012; this.k.player.setSolid(false); this.racing = false; this.k.cam.manualT = 0;
  }
  /** One fixed step while riding: the child's seat follows the chair. */
  step(dt: number) {
    if (!this.riding) return;
    this.k0 += (UP * dt) / this.len; const h = this.hook(this.k0);
    this.k.player.seat = { x: h.x, y: h.y - 2.3, z: h.z, facing: this.yaw };
    if (this.k0 > 0.982) {
      this.riding = false; const p = this.k.player; p.seat = null; p.setSolid(true); p.teleport(SKI_TOP.x + 4, SKI_TOP.y + 0.3, SKI_TOP.z + 1, -0.6);
      if (this.back) this.k.rides.wear(this.back); this.k.cam.snap(p.position, 0); this.k.cam.yaw = Math.PI - 0.35;
    }
  }
  view() { return { p: this.k.player.mesh.position, h: this.yaw }; }

  update(dt: number, kid: THREE.Vector3) {
    this.t += dt; if (Math.hypot(kid.x + 535, kid.z + 420) > 420) return;
    const v = (UP * dt) / this.len; this.last += v;
    for (let i = 0; i < CHAIRS; i++) {
      // the child's own chair is number 0 while it rides
      const k = i === 0 && this.riding ? this.k0 : this.last + (i * 2) / CHAIRS; if (i === 0 && this.riding) this.last = this.k0;
      const h = this.hook(k), up = ((k % 2) + 2) % 2 < 1; this.q.setFromEuler(this.e.set(Math.sin(this.t * 1.3 + i) * 0.04, this.yaw + (up ? 0 : Math.PI), 0)); this.chairs.setMatrixAt(i, this.m4.compose(h, this.q, this.one));
    }
    this.chairs.instanceMatrix.needsUpdate = true;
    for (const s of this.skiers) this.ski(s, dt, kid, v);
    this.race(kid);
  }
  private ski(s: Skier, dt: number, kid: THREE.Vector3, v: number) {
    const near = s.g.position.distanceToSquared(kid) < 120 * 120; s.hi -= dt;
    if (s.lift >= 0) {
      s.lift += v; const h = this.hook(s.lift); s.g.position.set(h.x, h.y - 2.35, h.z); s.g.rotation.set(0, this.yaw, 0);
      if (s.lift > 0.98) { s.lift = -1; s.u = 0.02; }
      if (near) poseMonster(s.m, this.t + s.ph, { emo: 'happy', waveR: 0.5 + 0.5 * Math.sin(this.t * 5) }); return;
    }
    s.u += (s.v * dt) / 330; if (s.u >= 1) { s.lift = 0.01; return; }
    const w = Math.sin(s.u * 40 + s.ph) * 3.4, p = skiAt(s.u), q = skiAt(Math.min(1, s.u + 0.012)), d = q.clone().sub(p), l = Math.hypot(d.x, d.z) || 1;
    const x = p.x + (d.z / l) * w, z = p.z - (d.x / l) * w, y = heightAt(x, z), turn = Math.cos(s.u * 40 + s.ph) * 0.55;
    s.g.position.set(x, y, z); s.g.rotation.set(-Math.atan2(d.y, l) * 0.9, Math.atan2(d.x, d.z) + turn, Math.sin(s.u * 40 + s.ph) * 0.28, 'YXZ');
    if (!near) return;
    poseMonster(s.m, this.t + s.ph, { emo: 'laugh', cheer: Math.max(0, Math.sin(this.t * 0.8 + s.ph)) * 0.8, lean: 0.15 });
    if (Math.random() < dt * 14) this.k.sp.burst(new THREE.Vector3(x, y + 0.1, z), 2, [0xdfe9f8, 0xc4d4ea], 1.5, 0.12, -4);
    if (s.hi <= 0 && s.g.position.distanceTo(kid) < 7) { s.hi = 25; say(['Wheeee!', 'Race you to the bottom!', 'Snow in my toes!'][(Math.random() * 3) | 0], monsterVoice(s.m.seed, s.m.size)); }
  }
  /** Through the flags on the way down: a sparkle for each, coins at the finish. */
  private race(kid: THREE.Vector3) {
    const on = this.k.rides.on; if (on !== 'snowboard' && on !== 'skis') { this.racing = false; return; }
    const r = skiNear(kid.x, kid.z); if (!r || r.d > 14) return;
    if (r.u < 0.06) { this.racing = true; for (const g of this.gates) g.hit = false; }
    if (!this.racing) return;
    for (const g of this.gates) { if (g.hit) continue; const x = kid.x - g.p.x, z = kid.z - g.p.z; if (Math.abs(x * g.nx + z * g.nz) < 1.1 && Math.abs(x * g.nz - z * g.nx) < 2.6 && Math.abs(kid.y - heightAt(g.p.x, g.p.z)) < 6) { g.hit = true; this.k.sp.burst(kid.clone().add(new THREE.Vector3(0, 1, 0)), 26, [0xffd23f, 0x5ce1e6, 0xffffff], 4, 0.12, -2); } }
    if (r.u > 0.965) {
      this.racing = false; const n = this.gates.filter((g) => g.hit).length, c = n >= 9 ? 5 : n >= 5 ? 3 : n ? 1 : 0, L = this.k.learner();
      if (c && L) { L.addCoins(c); this.k.onCoins(); } this.k.sp.burst(kid.clone().add(new THREE.Vector3(0, 2, 0)), 70, undefined, 6, 0.14, -2);
      this.k.ui.toast(`🏁 ${n} of 9 flags!${c ? ` +${c} ${c > 1 ? 'coins' : 'coin'}` : ' Go through the flags next time!'}`, 3.5);
    }
  }
}
