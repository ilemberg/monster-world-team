// The ski hill in the mountains: a hut that lends snowboards and skis (they go in the backpack for
// good), a chair lift to the top, a winding run with gates to race through and two jumps, a race
// against three monsters, and a flying sleigh that brings the child here from the fountain.
// The monsters who ski are in skiers.ts, the sleigh in sleigh.ts.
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
import { say } from '../audio/voice';
import { SkiCrowd, RUN, across } from './skiers';
import { Sleighs } from './sleigh';
import { bigText } from '../fx/rocket';

type World = InstanceType<R['World']>;
export interface SkiTools { sp: Sparkles; player: Player; cam: FollowCam; ui: LearnUi; learner: () => Learner | null; onCoins(): void; rides: Rides; usingPad: () => boolean }
const WOOD = 0x8a5a36, SNOW = 0xc4d2e6, STEEL = 0x8d96a8, CHAIRS = 18, UP = 9.5, OFF = 1.7;

export class SkiHill {
  readonly group = new THREE.Group();
  /** the child sits in a chair going up */
  get riding() { return this.chair >= 0 || !!this.sleigh.on; }
  readonly sleigh: Sleighs; readonly crowd: SkiCrowd;
  /** the child's chair, and the wait for the next free one */
  private chair = -1; private calling = false; private near = false; private shown = true;
  private t = 0; private back: Gear | null = null;
  /** the race against the three monsters at the top: counting down, on, and where the child is on the run */
  private duel = { on: false, count: 0, u: 0, t: 0, place: 0 }; private over = 0; private won = 0;
  private cable: THREE.CatmullRomCurve3; private len: number;
  private chairs: THREE.InstancedMesh; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private one = new THREE.Vector3(1, 1, 1); private e = new THREE.Euler();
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
    this.balloon(scene);
    this.crowd = new SkiCrowd(this.group, { hook: (q, out) => this.hook(q, out), at: (i) => (this.last + (i * 2) / CHAIRS) % 2, n: CHAIRS, yaw, from: this.board0, to: LIFT_B, taken: (i) => i === this.chair || this.calling }, k.sp);
    const { player, cam } = k;
    this.sleigh = new Sleighs(scene, RAPIER, world, {
      player, cam, sp: k.sp, stopRides: () => k.rides.stop(), town: () => k.ui.toast('Back in town!', 2.5),
      ask: async () => { const i = await k.ui.story('', '<p style="font-size:34px;font-weight:700">What do you want to ride?</p>', [{ text: 'Skis', face: '⛷️', color: '#7fd8ff' }, { text: 'Snowboard', face: '🏂', color: '#ff9ecb' }, { text: 'Not now', face: '👋', color: '#e6e0d4' }], 'What do you want to ride?'); return i === 0 ? 'skis' : i === 1 ? 'snowboard' : null; },
      top: (g) => { this.start(g); k.ui.toast(k.usingPad() ? 'Point downhill and GO! Or press □ by the monsters to race them!' : 'Point downhill and GO! Or press E by the monsters to race them!', 4.5); },
    });
  }
  /** A big striped balloon high over the hill, so it can be seen from far away. */
  private balloon(scene: THREE.Scene) {
    const g = new THREE.Group(), k = new Kit(), n = 12; g.name = 'ski balloon'; g.position.set(SKI_BASE.x - 22, SKI_BASE.y + 46, SKI_BASE.z - 6); scene.add(g); this.air = g;
    for (let i = 0; i < n; i++) k.add(new THREE.SphereGeometry(8, 3, 18, (i / n) * Math.PI * 2, Math.PI * 2 / n), i % 2 ? 0x2f6fd0 : 0xd8e2f0, 0, 0, 0, { sy: 1.12 }); k.cone(3.2, 4.4, 0x2f6fd0, 0, -9.2, 0, { rx: Math.PI }, 14).box(2, 1.5, 2, WOOD, 0, -13.4, 0).box(2.2, 0.2, 2.2, 0xffc928, 0, -12.6, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(0.05, 0.05, 2.6, 0x5a4a3a, a * 0.9, -11.6, b * 0.9); k.cyl(0.06, 0.06, 34, 0x4a4a58, 0, -30, 0); k.mesh(g, { roughness: 0.6 });
    for (const ry of [0.75, 0.75 + Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 4.2), new THREE.MeshBasicMaterial({ map: signTex('SKI!', '#d9383f', '#ffffff', 512, 226), toneMapped: false })); m.position.set(Math.sin(ry) * 8.7, 0, Math.cos(ry) * 8.7); m.rotation.y = ry; g.add(m); }
    g.traverse((o) => { o.castShadow = false; });
  }
  private air!: THREE.Group;
  /** Skis or board on, standing at the top. */
  private start(g: Gear) {
    const p = this.k.player, a = across(0.004, -1); p.seat = null; p.setSolid(true); p.teleport(a.p.x, a.p.y + 0.3, a.p.z, a.yaw); this.k.rides.give(g); this.k.rides.wear(g); this.k.cam.snap(p.position, a.yaw + Math.PI);
  }
  // ---------- the race ----------
  private line(g: Gear) {
    this.start(g); const a = across(0.012, -1.2); this.k.player.teleport(a.p.x, a.p.y + 0.2, a.p.z, a.yaw); this.k.cam.snap(this.k.player.position, a.yaw + Math.PI);
    this.k.ui.toast('', 0.01); this.crowd.lineUp(); this.duel = { on: true, count: 3.99, u: 0, t: 0, place: 0 }; for (const q of this.gates) q.hit = false; this.racing = true;
  }
  private runRace(dt: number) {
    const D = this.duel, p = this.k.player; if (!D.on) { if (this.over > 0 && (this.over -= dt) <= 0) { bigText(''); this.k.ui.toast(`🏁 +${this.won} coins!`, 3); } return; }
    if (D.count > 0) { const n = Math.ceil(D.count - 1); D.count -= dt; const m = Math.ceil(D.count - 1); if (D.t === 0 || m !== n) { bigText(m > 0 ? `${m}` : 'GO!'); say(m > 0 ? `${m}` : 'Go!'); } D.t = 0.001; if (D.count <= 1) { D.count = 0; D.t = 0; this.crowd.go(); this.over = 0; } return; }
    D.t += dt; if (D.t > 1 && D.t < 1.2) bigText('');
    const r = skiNear(p.position.x, p.position.z), on = this.k.rides.on; if (r && r.d < 40) D.u = Math.max(D.u, r.u);
    if ((on !== 'skis' && on !== 'snowboard') || !r || r.d > 60 || D.t > 90) { D.on = false; bigText(''); return; }
    if (D.u > 0.965) {
      D.place = 1 + this.crowd.racers.filter((s) => s.fin).length; D.on = false; this.racing = false; const c = [6, 4, 3, 2][D.place - 1], L = this.k.learner(); this.won = c; if (L) { L.addCoins(c); this.k.onCoins(); }
      bigText(['1st! YOU WIN!', '2nd place!', '3rd place!', 'You made it!'][D.place - 1]); say(['You win! You are the fastest!', 'Second place! So fast!', 'Third place! Great race!', 'What a race! Try again!'][D.place - 1]); this.over = 3.2; this.crowd.party = 8;
      this.k.sp.burst(p.position.clone().add(new THREE.Vector3(0, 2, 0)), 110, undefined, 7, 0.15, -2);
    }
  }
  /** While the monsters count down the child waits at the line. */
  get counting() { return this.duel.on && this.duel.count > 0; }
  readonly hut = new THREE.Vector3(); private side: THREE.Vector3; private yaw: number;
  get actors() { return this.crowd.actors; }
  get box() { return new THREE.Box3(new THREE.Vector3(-570, 0, -545), new THREE.Vector3(-495, 130, -290)); }
  /** A chair's hook on the cable: k 0..1 goes up, 1..2 comes down. */
  private hook(k: number, out = new THREE.Vector3()) { k = ((k % 2) + 2) % 2; const up = k < 1; return this.cable.getPointAt(up ? k : 2 - k, out).addScaledVector(this.side, up ? OFF : -OFF); }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.riding || this.duel.on || !this.k.learner()) return null;
    const sl = this.sleigh.best(p); if (sl) return sl;
    if (p.x > -480 || p.x < -580 || p.z > -280 || p.z < -560) return null;
    const u = this.u, a = this.board0, d = Math.hypot(a.x - p.x, a.z - p.z);
    if (d < 3.2 && Math.abs(p.y - a.y) < 2.5) { u.p.copy(a).add(new THREE.Vector3(0, 2.6, 0)); u.verb = () => 'Ride the ski lift'; u.use = () => { this.calling = true; }; return { u, d: d - 1 }; }
    for (const s of this.crowd.racers) { if (s.mode !== 'wait' || s.p.distanceToSquared(p) > 14) continue; u.p.copy(s.p).add(new THREE.Vector3(0, 2.4, 0)); u.verb = () => 'Race the ski monsters'; u.use = () => { const r = this.k.rides.on; this.line(r === 'snowboard' || r === 'skis' ? r : 'skis'); }; return { u, d: 0.5 }; }
    if (this.k.rides.on || Math.abs(p.y - this.hut.y) > 3) return null;
    for (const [g, x] of [['snowboard', -1.6], ['skis', 1.5]] as [Gear, number][]) {
      const q = Math.hypot(this.hut.x + x - p.x, this.hut.z + 0.8 - p.z); if (q > 1.9) continue;
      u.p.set(this.hut.x + x, this.hut.y + 2.6, this.hut.z + 1.2); u.verb = () => (g === 'skis' ? 'Take the skis' : 'Take a snowboard'); u.use = () => this.take(g); return { u, d: q };
    }
    return null;
  }
  private get board0() { return new THREE.Vector3(LIFT_A.x + this.side.x * OFF, LIFT_A.y, LIFT_A.z + this.side.z * OFF); }
  private take(g: Gear) { const r = this.k.rides, has = this.k.learner()?.p.gear?.includes(g); if (!has) r.give(g); r.wear(g); if (has) this.k.ui.toast('Take the ski lift up, then race down through the flags!', 3.5); }
  /** One fixed step: the chairs go round, and the child's seat follows its chair. The lift hurries when the child waits for it. */
  step(dt: number) {
    this.sleigh.step(dt); if (!this.near) return;
    const pl = this.k.player, was = this.last; this.last = (this.last + (UP * dt * (this.calling ? 2.6 : 1)) / this.len) % 2;
    if (this.calling) {
      if (Math.hypot(this.board0.x - pl.position.x, this.board0.z - pl.position.z) > 4.5) this.calling = false;
      else for (let i = 0; i < CHAIRS; i++) { const o = (i * 2) / CHAIRS, a = (was + o) % 2, b = (this.last + o) % 2; if (a < 0.012 && b >= 0.012 && this.crowd.empty(i)) { const r = this.k.rides; this.back = r.on === 'snowboard' || r.on === 'skis' ? r.on : null; r.stop(); this.calling = false; this.chair = i; pl.setSolid(false); this.racing = false; this.k.cam.manualT = 0; break; } }
    }
    if (this.counting) { pl.vel.set(0, 0, 0); pl.roll = 0; }
    if (this.chair < 0) return;
    const k0 = (this.last + (this.chair * 2) / CHAIRS) % 2, h = this.hook(k0);
    pl.seat = { x: h.x, y: h.y - 2.3, z: h.z, facing: this.yaw };
    if (k0 > 0.982) {
      this.chair = -1; pl.seat = null; pl.setSolid(true); pl.teleport(SKI_TOP.x + 4, SKI_TOP.y + 0.3, SKI_TOP.z + 1, -0.6);
      if (this.back) this.k.rides.wear(this.back); this.k.cam.snap(pl.position, 0); this.k.cam.yaw = Math.PI - 0.35;
    }
  }
  view() { return this.sleigh.on ? this.sleigh.view() : { p: this.k.player.mesh.position, h: this.yaw, v: UP, far: 1.5 }; }

  update(dt: number, kid: THREE.Vector3) {
    this.t += dt; this.sleigh.update(dt, this.sleigh.on ? this.k.player.mesh.position : kid);
    this.air.rotation.y = Math.sin(this.t * 0.12) * 0.5; this.air.position.x = SKI_BASE.x - 22 + Math.sin(this.t * 0.4) * 0.8;
    this.near = Math.hypot(kid.x + 535, kid.z + 420) < 420; if (this.near !== this.shown) { this.shown = this.near; this.group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh && !o.frustumCulled) o.visible = this.near; }); } if (!this.near) return; // from far away the skiers are specks
    for (let i = 0; i < CHAIRS; i++) {
      const k = (this.last + (i * 2) / CHAIRS) % 2, h = this.hook(k); this.q.setFromEuler(this.e.set(Math.sin(this.t * 1.3 + i) * 0.04, this.yaw + (k < 1 ? 0 : Math.PI), 0)); this.chairs.setMatrixAt(i, this.m4.compose(h, this.q, this.one));
    }
    this.chairs.instanceMatrix.needsUpdate = true;
    this.crowd.update(dt, kid, { on: this.duel.on, u: this.duel.u }, () => { const p = this.k.player; if (this.riding) return false; p.knock(Math.cos(p.facing) * 2.5, -Math.sin(p.facing) * 2.5); return true; });
    this.runRace(dt); this.race(kid);
  }
  /** Through the flags on the way down: a sparkle for each, coins at the finish. */
  private race(kid: THREE.Vector3) {
    const on = this.k.rides.on; if (on !== 'snowboard' && on !== 'skis') { this.racing = false; return; }
    const r = skiNear(kid.x, kid.z); if (!r || r.d > 14) return;
    if (r.u < 0.06) { this.racing = true; for (const g of this.gates) g.hit = false; }
    if (!this.racing || this.counting) return;
    for (const g of this.gates) { if (g.hit) continue; const x = kid.x - g.p.x, z = kid.z - g.p.z; if (Math.abs(x * g.nx + z * g.nz) < 1.1 && Math.abs(x * g.nz - z * g.nx) < 2.6 && Math.abs(kid.y - heightAt(g.p.x, g.p.z)) < 6) { g.hit = true; this.k.sp.burst(kid.clone().add(new THREE.Vector3(0, 1, 0)), 26, [0xffd23f, 0x5ce1e6, 0xffffff], 4, 0.12, -2); } }
    if (r.u > 0.965 && !this.duel.on) {
      this.racing = false; const n = this.gates.filter((g) => g.hit).length, c = n >= 9 ? 5 : n >= 5 ? 3 : n ? 1 : 0, L = this.k.learner();
      if (c && L) { L.addCoins(c); this.k.onCoins(); } this.k.sp.burst(kid.clone().add(new THREE.Vector3(0, 2, 0)), 70, undefined, 6, 0.14, -2);
      this.k.ui.toast(`🏁 ${n} of 9 flags!${c ? ` +${c} ${c > 1 ? 'coins' : 'coin'}` : ' Go through the flags next time!'}`, 3.5);
    }
  }
}
