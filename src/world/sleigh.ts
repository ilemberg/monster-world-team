// The flying ski sleigh: it waits by the fountain, pulled by two winged snow monsters. Hop in,
// pick skis or a snowboard, and it flies over the roofs and the woods to the top of the ski hill.
// Its twin at the bottom of the hill flies back to the fountain. Nobody aboard? It flies home.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import type { Usable } from './interiors';
import type { Sparkles } from '../fx/sparkles';
import { Kit, signTex } from './kit';
import { noFlaps, type Plane } from './planeModel';
import { heightAt, inWild, SKI_TOP, LIFT_A } from './terrain';
import { RUN_LINE, RUN_TOP } from './pisteLine';
import { skisModel } from './rideModel';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type World = InstanceType<R['World']>;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), SNOW = 0xc4d2e6, FAST = 46;
/** where the sleigh waits in town, and at the foot of the hill */
export const SLEIGH_TOWN = V(-10.5, 0.02, 16), SLEIGH_HILL = V(-502.5, LIFT_A.y, -299);
const LAND_TOWN = V(10.5, 0.02, 16);

class Sled {
  readonly g = new THREE.Group(); private pull: { m: any; w: THREE.Group[]; x: number }[] = []; private driver: any; readonly home = V(0, 0, 0); homeYaw = 0;
  s = 0; v = 0; mode: 'wait' | 'go' | 'back' | 'stay' | 'mine' = 'wait'; /** the same sleigh to steer by hand */ plane!: Plane; t = 0; path!: THREE.CatmullRomCurve3; len = 0; yaw = 0; private bank = 0; private pitch = 0; hi = 0; idle = 0;
  constructor(parent: THREE.Object3D, color: number) {
    const g = this.g, k = new Kit(), gold = 0xe8b23a, dark = new THREE.Color(color).multiplyScalar(0.6).getHex(); parent.add(g);
    // the sled: a curly body on two gold runners, a padded bench at the back, one in front for the driver
    k.box(1.5, 0.16, 2.7, dark, 0, 0.62, 0).box(1.62, 0.7, 0.14, color, 0, 1.0, 1.3, { rx: -0.35 }).box(1.62, 1.15, 0.16, color, 0, 1.25, -1.35, { rx: -0.2 });
    for (const s of [-1, 1]) {
      k.box(0.13, 0.62, 2.7, color, s * 0.78, 0.98, 0).cyl(0.42, 0.42, 0.14, color, s * 0.78, 1.32, -1.05, { rz: Math.PI / 2 }, 20).cyl(0.2, 0.2, 0.16, gold, s * 0.78, 1.32, -1.05, { rz: Math.PI / 2 }, 16).cyl(0.075, 0.075, 2.76, gold, s * 0.78, 1.3, 0.1, { rx: Math.PI / 2 }, 10);
      k.box(0.12, 0.09, 3.3, gold, s * 0.7, 0.1, 0.05); for (const z of [-0.95, 0.95]) k.cyl(0.05, 0.05, 0.5, gold, s * 0.7, 0.36, z); k.add(new THREE.TorusGeometry(0.42, 0.055, 8, 16, 4.2), gold, s * 0.7, 0.5, 1.72, { ry: Math.PI / 2, rx: 0, rz: 0 });
      for (let i = 0; i < 5; i++) k.ball(0.07, [0xffe14d, 0xff7ab8, 0x5ce1e6][i % 3], s * 0.87, 1.05, -1 + i * 0.5);
    }
    k.box(1.3, 0.24, 0.7, 0xf0e2c4, 0, 0.98, -0.85).box(1.3, 0.72, 0.2, 0xf0e2c4, 0, 1.4, -1.2, { rx: -0.2 }).box(1.3, 0.24, 0.55, 0xf0e2c4, 0, 0.98, 0.55);
    k.ball(0.42, 0x8a5a36, 0, 0.95, -1.75, { sy: 0.9 }).box(0.5, 0.1, 0.5, gold, 0, 1.3, -1.75); k.mesh(g, { roughness: 0.45 });
    const sk = skisModel(0x22c9a0); sk.position.set(-0.35, 1.5, -1.85); sk.rotation.x = -Math.PI / 2 + 0.15; g.add(sk);
    const L = new Kit(); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) L.ball(0.055, [0xffd34d, 0xff6fb0, 0x6fe4ea, 0x9be15d][i % 4], s * 0.8, 1.42 + Math.abs(i - 3) * 0.02, -1.0 + i * 0.36); g.add(new THREE.Mesh(L.geo(), new THREE.MeshBasicMaterial({ vertexColors: true })));
    this.driver = makeMonster({ color: 0xa9bbd6, shape: 'pear', eyes: 2, top: 'none', acc: 'scarf', accColor: 0xff4d5e, teeth: 'under', size: 0.66, belly: 0xd2dcec }); this.driver.g.position.set(0, 1.0, 0.5); g.add(this.driver.g);
    { const h = new Kit(); h.cyl(0.5, 0.56, 0.2, 0xffffff, 0, 0, 0, {}, 20).ball(0.5, 0x3d8bff, 0, 0.08, 0, { sy: 0.9 }).ball(0.16, 0xffffff, 0, 0.56, 0); const q = h.mesh(this.driver.inner); q.position.y = this.driver.top - 0.14; }
    // two snow monsters with wings, side by side in front, on striped ropes
    for (const s of [-1, 1]) {
      const m = makeMonster({ color: s > 0 ? 0x7fb8ea : 0xa58ae6, shape: 'squat', eyes: s > 0 ? 1 : 2, top: 'none', tail: 'fluff', acc: 'scarf', accColor: s > 0 ? 0xff5ca8 : 0x22c9a0, teeth: 'grin', size: 0.72 }), w: THREE.Group[] = [];
      m.g.position.set(s * 0.95, 0.05, 3.35); g.add(m.g);
      const a = new Kit(); for (const e of [-1, 1]) for (const [x, y, x2, y2] of [[0.34, 0, 0.62, 0.62], [0.52, 0.4, 0.88, 0.5], [0.6, 0.58, 0.5, 0.98]]) { const l = Math.hypot(x2 - x, y2 - y); a.cyl(0.045, 0.07, l, 0xb98a58, e * (x + x2) / 2, (y + y2) / 2, 0, { rz: -e * Math.atan2(x2 - x, y2 - y) }, 8); } const am = a.mesh(m.inner); am.position.y = m.top - 0.16;
      if (s > 0) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff5a5a })); n.position.set(0, m.mouthY + 0.22, 1.1); m.inner.add(n); }
      for (const e of [-1, 1]) { const q = new THREE.Group(), f = new Kit(); for (let i = 0; i < 4; i++) f.ball(0.3, i % 2 ? 0xc6d4ea : 0xa9c0e2, e * (0.35 + i * 0.3), 0.06 * i, -0.08 * i, { sy: 0.16, sz: 1.1 - i * 0.14, sx: 0.95 }); f.mesh(q); q.position.set(e * 0.8, 1.25, -0.25); m.inner.add(q); w.push(q); }
      this.pull.push({ m, w, x: s });
      const r = new Kit(); r.cyl(0.03, 0.03, 1.75, 0xff4d5e, s * 0.86, 1.02, 2.15, { rx: Math.PI / 2, rz: 0 }, 6); r.mesh(g);
    }
  }
  route(pts: THREE.Vector3[]) { // never lower than 16 m over the hills on the way
    this.path = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); this.path.arcLengthDivisions = 400; this.len = this.path.getLength(); this.home.copy(pts[0]); this.homeYaw = this.head(6); this.yaw = this.homeYaw; this.place(0, 1);
    this.plane = { stats: { cruise: 25, turbo: 56, accel: 12, lift: 11, turn: 1.7, cam: 8, tall: 3.4, out: 2.6, nose: 4.6, tail: 2.2, wide: 1.1, tip: [1.2, 0.9, -1.4] }, spin: [], flames: [], g: this.g, prop: new THREE.Object3D(), seat: V(0, 1.32, -0.72), home: this.home.clone(), homeYaw: this.homeYaw, flying: true, name: 'flying sleigh', flaps: noFlaps(), host: { back: () => { this.mode = 'wait'; this.s = 0; this.v = 0; this.bank = this.pitch = 0; this.yaw = this.homeYaw; this.plane.flying = true; this.place(0, 1); } } };
  }
  private a = V(0, 0, 0); private b = V(0, 0, 0);
  private head(s: number) { const p = this.path.getPointAt(Math.min(1, s / this.len), this.a), q = this.path.getPointAt(Math.min(1, (s + 14) / this.len), this.b); return Math.atan2(q.x - p.x, q.z - p.z); }
  /** One moment of the flight. `dir` -1 flies the way back. */
  place(dt: number, dir: number) {
    const p = this.path.getPointAt(Math.max(0, Math.min(1, this.s / this.len)), this.a), q = this.path.getPointAt(Math.max(0, Math.min(1, (this.s + dir * 8) / this.len)), this.b), l = Math.hypot(q.x - p.x, q.z - p.z), up = q.y - p.y;
    if (l > 2.5 && dt > 0) { const want = Math.atan2(q.x - p.x, q.z - p.z), d = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)); this.yaw += d * Math.min(1, dt * 2.6); this.bank += (Math.max(-0.4, Math.min(0.4, -d * 0.9)) - this.bank) * Math.min(1, dt * 3); } else this.bank *= 1 - Math.min(1, dt * 3);
    const fl = Math.min(1, this.v / 14); this.pitch += (-Math.atan2(up, Math.max(6, l)) * 0.55 * fl - this.pitch) * Math.min(1, dt * 3);
    this.g.position.copy(p); this.g.position.y += Math.sin(this.t * 2.2) * 0.12 * fl; this.g.rotation.set(this.pitch, this.yaw, this.bank, 'YXZ');
  }
  /** Faster and faster, then gently down at the end. */
  fly(dt: number, dir: number) {
    const gone = dir > 0 ? this.s : this.len - this.s, left = this.len - gone; this.v = Math.min(FAST * (dir < 0 ? 1.25 : 1), 5 + gone * 0.55, 2.2 + left * 0.45); this.s = Math.max(0, Math.min(this.len, this.s + dir * this.v * dt)); this.place(dt, dir); return left < 0.25;
  }
  pose(dt: number, eye: number, kid: THREE.Vector3) {
    this.t += dt; if (eye > 150) return; const air = this.mode === 'go' || this.mode === 'back' || this.mode === 'mine' && this.plane.flying, by = !air && eye < 14;
    for (const { m, w, x } of this.pull) { const f = this.t * (air ? 11 : 2.4) + x; w.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * (air ? Math.sin(f) * 0.75 + 0.15 : 0.55 + Math.sin(f) * 0.12); }); poseMonster(m, this.t + x * 2, { emo: air ? 'brave' : 'happy', hop: air ? 0.1 + Math.sin(this.t * 5 + x) * 0.08 : Math.max(0, Math.sin(this.t * 3 + x * 2)) * 0.06, step: air ? this.t * 12 + x : 0, lean: air ? 0.3 : 0 }); }
    const y = this.g.rotation.y, a = Math.atan2(kid.x - this.g.position.x, kid.z - this.g.position.z) - y;
    poseMonster(this.driver, this.t, { emo: air ? 'laugh' : 'happy', waveR: by ? 0.5 + 0.5 * Math.sin(this.t * 6) : 0, cheer: air ? 0.35 + 0.3 * Math.sin(this.t * 2) : 0, twist: by ? Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(a), Math.cos(a)))) * 0.6 : 0 });
  }
  seat(out: THREE.Vector3) { return out.set(0, 1.32, -0.72).applyEuler(this.g.rotation).add(this.g.position); }
  get voice() { return monsterVoice(this.driver.seed, 0.8); }
}

export interface SleighTools { player: { seat: any; setSolid(on: boolean): void; position: THREE.Vector3; mesh: THREE.Object3D; teleport(x: number, y: number, z: number, f?: number): void }; cam: { snap(p: THREE.Vector3, y: number): void; manualT: number; yaw: number }; sp: Sparkles; ask(): Promise<'skis' | 'snowboard' | null>; /** a mission waits on top of the old slope */ oldTop(): boolean; stopRides(): void; top(gear: 'skis' | 'snowboard'): void; town(): void }

export class Sleighs {
  readonly group = new THREE.Group();
  readonly town: Sled; readonly hill: Sled; on: Sled | null = null; /** the town sleigh's two ways: to the old slope's top and to the very top */ private low!: { path: THREE.CatmullRomCurve3; len: number }; private high!: { path: THREE.CatmullRomCurve3; len: number }; private gear: 'skis' | 'snowboard' = 'skis'; private asking = false; private p = V(0, 0, 0);
  private u: Usable = { p: V(0, 0, 0), reach: 4, verb: () => '', use: () => {} };
  constructor(scene: THREE.Scene, RAPIER: R, world: World, private k: SleighTools) {
    scene.add(this.group); this.group.name = 'ski sleighs';
    this.town = new Sled(this.group, 0xd9383f); this.hill = new Sled(this.group, 0x2f6fd0);
    const lift = (a: number[][]) => a.map(([x, y, z], i) => V(x, i > 1 && i < a.length - 2 && inWild(x, z) ? Math.max(y, heightAt(x, z) + 22) : y, z)), T = SLEIGH_TOWN, H = SLEIGH_HILL, L = LAND_TOWN;
    const town = [[T.x, T.y, T.z], [T.x - 0.6, 5, T.z - 0.5], [T.x - 3, 15, T.z - 3], [-38, 27, 2], [-110, 44, 0], [-205, 60, 0], [-250, 74, -40], [-330, 96, -150], [-428, 128, -290], [-486, 150, -400]], dx = Math.sin(RUN_LINE[0].yaw), dz = Math.cos(RUN_LINE[0].yaw), C = V(RUN_TOP.x + dz * 8.5 + dx * 6, RUN_TOP.y + 0.15, RUN_TOP.z - dx * 8.5 + dz * 6); // beside the lift, on the very top
    this.town.route(lift([...town, [-520, 158, -480], [-548, 146, -548], [-575, 130, -560], [-572, 119, -545], [SKI_TOP.x - 11, SKI_TOP.y + 3, SKI_TOP.z + 1], [SKI_TOP.x - 6, SKI_TOP.y + 0.1, SKI_TOP.z + 3]])); this.low = { path: this.town.path, len: this.town.len };
    this.town.route(lift([...town, [-548, 178, -520], [-600, 214, -640], [-655, 238, -740], [-692, 240, -800], [-690, 230, -842], [C.x - dx * 14, C.y + 5, C.z - dz * 14], [C.x, C.y, C.z]])); this.high = { path: this.town.path, len: this.town.len };
    this.hill.route(lift([[H.x, H.y, H.z], [H.x + 0.6, H.y + 5, H.z + 0.6], [H.x + 8, H.y + 16, H.z + 7], [-450, 52, -240], [-340, 72, -130], [-250, 66, -40], [-205, 56, 0], [-110, 42, 0], [-42, 27, 2], [-12, 19, 6], [6, 11, 10], [L.x, 4, L.z - 1], [L.x, L.y, L.z]]));
    // where they wait: a patch of snow, a signpost with skis on it
    for (const [s, dx, dz] of [[this.town, -2.6, 2.4], [this.hill, 2.8, 1.5]] as [Sled, number, number][]) {
      const k = new Kit(), p = s.home; k.cyl(3.3, 3.5, 0.1, SNOW, p.x, p.y - 0.03, p.z, {}, 28); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; k.ball(0.32 + (i % 3) * 0.12, SNOW, p.x + Math.sin(a) * 3.2, p.y + 0.02, p.z + Math.cos(a) * 3.2, { sy: 0.55 }); }
      const x = p.x + dx, z = p.z + dz, y = p.y; k.cyl(0.09, 0.11, 3.1, 0xd9383f, x, y + 1.55, z); for (let i = 0; i < 5; i++) k.cyl(0.115, 0.115, 0.18, 0xffffff, x, y + 0.4 + i * 0.55, z); k.ball(0.17, 0xffe14d, x, y + 3.2, z); k.mesh(this.group, { roughness: 0.8 });
      const ry = s === this.town ? Math.atan2(0 - x, 6 - z) : -0.9, b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 0.09), [0, 1, 2, 3, 4, 5].map((f) => new THREE.MeshStandardMaterial(f > 3 ? { map: signTex(s === this.town ? 'SKI HILL' : 'TO TOWN', '#2f6fd0', '#ffffff', 256, 114), roughness: 0.5 } : { color: 0x2a5cae }))); b.position.set(x, y + 2.55, z); b.rotation.y = ry; b.castShadow = true; this.group.add(b);
      world.createCollider(RAPIER.ColliderDesc.cylinder(1.5, 0.12).setTranslation(x, y + 1.5, z));
    }
  }
  get actors() { return [this.town.g, this.hill.g]; }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.on || this.asking) return null;
    for (const s of [this.town, this.hill]) { if (s.mode !== 'wait') continue; const d = Math.hypot(p.x - s.home.x, p.z - s.home.z); if (d > 4 || Math.abs(p.y - s.home.y) > 3) continue; const u = this.u; u.p.copy(s.home).add(V(0, 3, 0)); u.verb = () => (s === this.town ? 'Fly to the ski hill' : 'Fly back to town'); u.use = () => void this.hop(s); return { u, d: Math.max(0, d - 2.2) }; }
    return null;
  }
  private async hop(s: Sled) {
    if (s === this.town) { this.asking = true; const g = await this.k.ask(); this.asking = false; if (!g) return; this.gear = g; const w = this.k.oldTop() ? this.low : this.high; s.path = w.path; s.len = w.len; }
    this.k.stopRides(); this.on = s; s.mode = 'go'; s.s = 0; s.v = 0; this.k.player.setSolid(false); this.k.cam.manualT = 0; this.sit();
    say(s === this.town ? 'Hold on tight! To the snow!' : 'Back to town we go! Wheee!', s.voice);
  }
  private sit() { const s = this.on!, q = s.seat(this.p); this.k.player.seat = { x: q.x, y: q.y, z: q.z, facing: s.yaw }; }
  step(dt: number) {
    const s = this.on;
    if (s) { const there = s.fly(dt, 1); this.sit(); if (there) { this.on = null; s.mode = 'stay'; s.idle = 0; const p = this.k.player; p.seat = null; p.setSolid(true); if (s === this.town) this.k.top(this.gear); else { p.teleport(LAND_TOWN.x - 2.4, 0.3, LAND_TOWN.z - 1, -2.4); this.k.cam.snap(p.position, -2.4 + Math.PI); this.k.town(); } } }
    for (const q of [this.town, this.hill]) { if (q.mode === 'stay' && (q.idle += dt) > 5) q.mode = 'back'; if (q.mode === 'back' && q.fly(dt, -1)) { q.mode = 'wait'; q.s = 0; q.v = 0; q.yaw = q.homeYaw; q.place(0, 1); } }
  }
  /** The child takes the reins: the ride is off, now they steer. */
  take() { const s = this.on; if (!s || s.v < 9) return null; this.on = null; s.mode = 'mine'; return { plane: s.plane, yaw: s.yaw, v: s.v }; }
  get planes() { return [this.town.plane, this.hill.plane]; }
  view() { const s = this.on!; return { p: this.k.player.mesh.position, h: s.yaw, v: s.v, far: 5.5 }; }
  update(dt: number, kid: THREE.Vector3) {
    for (const s of [this.town, this.hill]) {
      const d = s.g.position.distanceTo(kid); if (s.mode === 'mine') s.yaw = s.g.rotation.y; s.pose(dt, s === this.on ? 0 : d, kid);
      if ((s.mode === 'go' || s.mode === 'back' || s.mode === 'mine' && s.plane.flying) && d < 160 && Math.random() < dt * 40) this.k.sp.burst(s.g.position.clone().add(V(0, 0.3, 0).addScaledVector(V(Math.sin(s.yaw), 0, Math.cos(s.yaw)), -2)), 2, [0xffffff, 0xbfe3ff, 0xffe9a8], 1.4, 0.13, -1.5);
      s.hi -= dt; if (s === this.town && s.mode === 'wait' && d < 8 && s.hi <= 0) { s.hi = 90; say('Ding ding! Who wants to ski?', s.voice); }
    }
  }
}
