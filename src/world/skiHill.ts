// The ski hill in the mountains: a hut that lends snowboards and skis (they go in the backpack for
// good), a chair lift to the very top, the long run down (piste.ts, skiRide.ts), a race against three
// monsters, and a flying sleigh that brings the child here from the fountain. The monsters who ski are
// in skiers.ts, the sleigh in sleigh.ts. The lift passes over the old short slope (SKI in terrain.ts):
// the ski class is there, and the missions that play on it get off at its top.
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
import { heightAt, SKI_BASE, SKI_TOP, LIFT_A, LIFT_B, LIFT_C } from './terrain';
import { RUN_LEN, runAt } from './pisteLine';
import { FINISH, Piste } from './piste';
import { SkiRide, type RideEnd } from './skiRide';
import type { Hold } from './beach/house';
import { skisModel, snowboardModel } from './rideModel';
import { say } from '../audio/voice';
import { SkiCrowd, LINE_UP } from './skiers';
import { Sleighs } from './sleigh';
import { bigText } from '../fx/rocket';

type World = InstanceType<R['World']>;
export interface SkiTools { sp: Sparkles; player: Player; cam: FollowCam; ui: LearnUi; learner: () => Learner | null; onCoins(): void; rides: Rides; usingPad: () => boolean; /** Shift or R2 is held */ turbo(): boolean; hold(h: Hold | null): void; held(): boolean; /** no story, card or game wants the child */ free(): boolean; title(t: string): void; /** a mission waits on top of the old short slope */ oldTop(): boolean; bump: THREE.Texture | null }
const WOOD = 0x8a5a36, SNOW = 0xc4d2e6, STEEL = 0x8d96a8, CHAIRS = 40, UP = 9.5, OFF = 1.7, HURRY = 2.7;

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
  private last = 0; private fast = 1; /** how far up the old top is, 0 to 1 */ private mid = 0.4; private yaws: [number, number] = [0, 0];
  readonly piste: Piste; readonly ride: SkiRide;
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
    const pts: THREE.Vector3[] = [], way = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(b.x - a.x, b.z - a.z), yaw = way(LIFT_A, LIFT_B), up = way(LIFT_B, LIFT_C), side = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); this.yaws = [yaw, up];
    const feet: { p: THREE.Vector3; yaw: number; top: number; end: boolean }[] = []; for (let i = 0; i <= 15; i++) { const p = i <= 7 ? LIFT_A.clone().lerp(LIFT_B, i / 7) : LIFT_B.clone().lerp(LIFT_C, (i - 7) / 8), y = i < 7 ? yaw : i > 7 ? up : (yaw + up) / 2, end = i === 0 || i === 15; let gy = end ? p.y : -99; if (!end) for (const f of [-6, 0, 6]) gy = Math.max(gy, heightAt(p.x + Math.sin(y) * f, p.z + Math.cos(y) * f)); feet.push({ p, yaw: y, top: gy + (end ? 3.3 : 7.5), end }); }
    // no hill between two towers comes up to the feet of those who ride
    for (let q = 0; q < 3; q++) for (let i = 1; i < feet.length; i++) { const a = feet[i - 1], b = feet[i]; let need = 0; for (let k = 0.12; k < 0.9; k += 0.08) { const x = a.p.x + (b.p.x - a.p.x) * k, z = a.p.z + (b.p.z - a.p.z) * k; need = Math.max(need, heightAt(x, z) + 6 - (a.top + (b.top - a.top) * k)); } if (need > 0) { if (!a.end) a.top += need * (b.end ? 1.6 : 1); if (!b.end) b.top += need * (a.end ? 1.6 : 1); } }
    for (const { p, yaw: y, top, end } of feet) {
      const foot = heightAt(p.x, p.z), sx = Math.cos(y), sz = -Math.sin(y); pts.push(new THREE.Vector3(p.x, top, p.z));
      kit.cyl(0.28, 0.4, top - foot + 0.8, STEEL, p.x, (top + foot) / 2 - 0.2, p.z, {}, 10); kit.box(OFF * 2 + 0.6, 0.25, 0.3, 0xffc928, p.x, top + 0.3, p.z, { ry: y }); kit.cone(0.55, 0.4, SNOW, p.x, top + 0.75, p.z);
      for (const s of [-1, 1]) kit.cyl(0.22, 0.22, 0.12, 0x2b2440, p.x + sx * OFF * s, top + 0.12, p.z + sz * OFF * s, { rz: Math.PI / 2, ry: y }, 12);
      const c = world.createCollider(RAPIER.ColliderDesc.cylinder((top - foot) / 2, 0.4).setTranslation(p.x, (top + foot) / 2, p.z)); thin.add(c.handle); noClimb.add(c.handle);
      if (end) { kit.cyl(OFF, OFF, 0.22, 0xff5ca8, p.x, top + 0.02, p.z, {}, 28); kit.cyl(OFF * 0.35, OFF * 0.35, 0.3, 0xffc928, p.x, top + 0.02, p.z, {}, 16); }
    }
    // the cable hangs a little between the towers but never down to the ground
    this.cable = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); this.cable.arcLengthDivisions = 600; this.len = this.cable.getLength(); { let d = 9e9; const q = new THREE.Vector3(); for (let i = 0; i <= 600; i++) { this.cable.getPointAt(i / 600, q); const e = Math.hypot(q.x - LIFT_B.x, q.z - LIFT_B.z); if (e < d) { d = e; this.mid = i / 600; } } }
    for (const s of [-1, 1]) { const line = new THREE.CatmullRomCurve3(Array.from({ length: 121 }, (_, i) => this.hook(s > 0 ? i / 120 : 2 - i / 120))); const m = new THREE.Mesh(new THREE.TubeGeometry(line, 160, 0.045, 5), new THREE.MeshStandardMaterial({ color: 0x3a3f50 })); this.group.add(m); }
    this.side = side;
    kit.box(4.4, 0.25, 4, WOOD, LIFT_A.x + side.x * OFF, Y + 0.02, LIFT_A.z + side.z * OFF, { ry: yaw });
    board('SKI LIFT', 2.6, 0.7, '#ff5ca8', LIFT_A.x, Y + 4.4, LIFT_A.z + 0.5, 0);
    // chairs: a bench for two with a bar over it, all in one instanced mesh
    const ck = new Kit(); ck.cyl(0.04, 0.04, 2.0, STEEL, 0, -1.0, 0).box(1.5, 0.09, 0.55, 0xff8a3c, 0, -2.35, 0.08).box(1.5, 0.6, 0.08, 0xff8a3c, 0, -2.02, -0.2, { rx: -0.15 }); for (const s of [-1, 1]) ck.cyl(0.035, 0.035, 0.95, STEEL, s * 0.72, -1.95, -0.05).cyl(0.03, 0.03, 0.75, STEEL, s * 0.38, -1.7, -0.05, { rz: s * 1.05 }); ck.box(1.46, 0.05, 0.05, 0xffe14d, 0, -1.9, 0.42);
    this.chairs = new THREE.InstancedMesh(ck.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), CHAIRS); this.chairs.castShadow = true; this.chairs.frustumCulled = false; this.group.add(this.chairs);
    // snowmen by the hut
    for (const [x, z, s] of [[SKI_BASE.x + 5, SKI_BASE.z + 7, 1], [hx - 5.5, hz - 3, 1.25]]) { const y = heightAt(x, z); kit.ball(0.75 * s, SNOW, x, y + 0.6 * s, z).ball(0.52 * s, SNOW, x, y + 1.55 * s, z).ball(0.36 * s, SNOW, x, y + 2.25 * s, z).cone(0.07 * s, 0.4 * s, 0xff8a3c, x, y + 2.25 * s, z - 0.5 * s, { rx: -Math.PI / 2 }).cyl(0.26 * s, 0.26 * s, 0.35 * s, 0x2b2440, x, y + 2.7 * s, z).cyl(0.42 * s, 0.42 * s, 0.05, 0x2b2440, x, y + 2.54 * s, z); for (const q of [-1, 1]) kit.ball(0.05 * s, 0x1b1b2f, x + q * 0.13 * s, y + 2.36 * s, z - 0.32 * s); }
    kit.mesh(this.group, { roughness: 0.75 });
    this.balloon(scene);
    this.piste = new Piste(scene, RAPIER, world, k.sp, k.bump);
    this.ride = new SkiRide({ player: k.player, cam: k.cam, sp: k.sp, piste: this.piste, turbo: k.turbo, hold: k.hold, held: k.held, free: () => k.free() && !this.riding && !this.duel.on, title: k.title, end: (e) => this.end(e) });
    this.crowd = new SkiCrowd(this.group, { hook: (q, out) => this.hook(q, out), at: (i) => (this.last + (i * 2) / CHAIRS) % 2, n: CHAIRS, yaw: (q) => this.yawAt(q), from: this.board0, to: LIFT_C, taken: (i) => i === this.chair || this.calling }, k.sp);
    const { player, cam } = k;
    this.sleigh = new Sleighs(scene, RAPIER, world, {
      player, cam, sp: k.sp, oldTop: k.oldTop, stopRides: () => k.rides.stop(), town: () => k.ui.toast('Back in town!', 2.5),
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
  private start(g: Gear) { this.stand(this.k.oldTop()); this.k.rides.give(g); this.k.rides.wear(g); }
  /** On top, looking down the way: the long run, or the old slope when a mission waits there. */
  private stand(old: boolean) {
    const p = this.k.player, a = old ? { p: new THREE.Vector3(SKI_TOP.x + 4, SKI_TOP.y + 0.1, SKI_TOP.z + 1), yaw: -0.6 } : runAt(1, 0.6); p.seat = null; this.ride.cool = 0; p.setSolid(true); p.teleport(a.p.x, a.p.y + 0.2, a.p.z, a.yaw); this.k.cam.snap(p.position, a.yaw + Math.PI); this.k.cam.pitch = 0.3;
  }
  // ---------- the race ----------
  private line(g: Gear) {
    this.stand(false); this.k.rides.give(g); this.k.rides.wear(g); this.k.ui.toast('', 0.01); this.crowd.lineUp(); this.duel = { on: true, count: 3.99, u: 0, t: 0, place: 0 }; this.ride.go(true, LINE_UP, 0.6, 0); this.ride.wait = true;
  }
  private runRace(dt: number) {
    const D = this.duel, p = this.k.player, R = this.ride; if (!D.on) { if (this.over > 0 && (this.over -= dt) <= 0) bigText(''); return; }
    if (!R.long) { D.on = false; bigText(''); return; } // the child let go
    if (D.count > 0) { const n = Math.ceil(D.count - 1); D.count -= dt; const m = Math.ceil(D.count - 1); if (D.t === 0 || m !== n) { bigText(m > 0 ? `${m}` : 'GO!'); say(m > 0 ? `${m}` : 'Go!'); } D.t = 0.001; if (D.count <= 1) { D.count = 0; D.t = 0; this.crowd.go(); this.over = 0; R.wait = false; R.v = 5; } return; }
    D.t += dt; if (D.t > 1 && D.t < 1.2) bigText('');
    D.u = R.far;
    if (R.s > FINISH) {
      D.place = 1 + this.crowd.racers.filter((s) => s.fin).length; D.on = false; const c = [6, 4, 3, 2][D.place - 1]; this.won = c; this.k.learner()?.addCoins(c);
      bigText(['1st! YOU WIN!', '2nd place!', '3rd place!', 'You made it!'][D.place - 1]); say(['You win! You are the fastest!', 'Second place! So fast!', 'Third place! Great race!', 'What a race! Try again!'][D.place - 1]); this.over = 3.2; this.crowd.party = 8;
      this.k.sp.burst(p.position.clone().add(new THREE.Vector3(0, 2, 0)), 110, undefined, 7, 0.15, -2);
    }
  }
  /** Down at the bottom: what they caught on the way, coins, and the best run so far. */
  private end(e: RideEnd) {
    if (!e.long) return; const k = this.k, L = k.learner(), points = e.stars + e.flags * 2 + e.men + e.flips * 3, c = Math.min(6, 1 + Math.floor(points / 30)), raced = this.won; this.won = 0; if (!L) return;
    const sc = (L.p.scores ??= {}), best = points > (sc.skirun ?? 0), first = !sc.skirun; if (best) sc.skirun = points; L.addCoins(c); L.save(); k.onCoins(); this.crowd.party = 8; k.sp.burst(k.player.position.add(new THREE.Vector3(0, 2, 0)), 80, undefined, 6, 0.14, -2);
    k.ui.toast(`🏁 ⭐ ${e.stars}\u2003🚩 ${e.flags}\u2003⛄ ${e.men}\u2003🤸 ${e.flips}\u2003+${c + raced} coins!${best && !first ? ' Your best run!' : ''}`, 5.5); if (!raced) say(best && !first ? 'Your best run ever! Go again?' : 'You made it all the way down! Again?');
  }
  readonly hut = new THREE.Vector3(); private side: THREE.Vector3;
  get actors() { return this.crowd.actors; }
  get box() { return new THREE.Box3(new THREE.Vector3(-672, 0, -836), new THREE.Vector3(-495, 235, -290)); }
  /** A chair's hook on the cable: k 0..1 goes up, 1..2 comes down. */
  private hook(k: number, out = new THREE.Vector3()) { k = ((k % 2) + 2) % 2; const up = k < 1; const y = this.yawAt(k), o = up ? OFF : -OFF; this.cable.getPointAt(up ? k : 2 - k, out); out.x += Math.cos(y) * o; out.z -= Math.sin(y) * o; return out; }
  /** which way the lift goes up at that place */
  private yawAt(k: number) { k = ((k % 2) + 2) % 2; const h = Math.max(0, Math.min(1, ((k < 1 ? k : 2 - k) - this.mid) / 0.03 + 0.5)); return this.yaws[0] + (this.yaws[1] - this.yaws[0]) * h * h * (3 - 2 * h); }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.riding || this.duel.on || this.ride.way || !this.k.learner()) return null;
    const sl = this.sleigh.best(p); if (sl) return sl;
    if (Math.hypot(p.x - LIFT_A.x, p.z - LIFT_A.z) > 60 && Math.hypot(p.x - LIFT_C.x, p.z - LIFT_C.z) > 45) return null;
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
  private take(g: Gear) { const r = this.k.rides, has = this.k.learner()?.p.gear?.includes(g); if (!has) r.give(g); r.wear(g); if (has) this.k.ui.toast('Take the ski lift up to the very top!', 3.5); }
  /** One fixed step: the chairs go round, and the child's seat follows its chair. The lift hurries when the child waits for it. */
  step(dt: number) {
    this.sleigh.step(dt); if (!this.near) return;
    const pl = this.k.player, was = this.last; this.fast += ((this.chair >= 0 || this.calling ? HURRY : 1) - this.fast) * Math.min(1, dt * 1.4); this.last = (this.last + (UP * dt * this.fast) / this.len) % 2; this.ride.look4(dt);
    if (this.calling) {
      if (Math.hypot(this.board0.x - pl.position.x, this.board0.z - pl.position.z) > 4.5) this.calling = false;
      else for (let i = 0; i < CHAIRS; i++) { const o = (i * 2) / CHAIRS, a = (was + o) % 2, b = (this.last + o) % 2; if (a < 0.006 && b >= 0.006 && this.crowd.empty(i)) { const r = this.k.rides; this.back = r.on === 'snowboard' || r.on === 'skis' ? r.on : null; r.stop(); this.calling = false; this.chair = i; pl.setSolid(false); this.k.cam.manualT = 0; break; } }
    }
    if (this.chair < 0) return;
    const k0 = (this.last + (this.chair * 2) / CHAIRS) % 2, h = this.hook(k0);
    pl.seat = { x: h.x, y: h.y - 2.3, z: h.z, facing: this.yawAt(k0) };
    const old = this.k.oldTop() && k0 < this.mid + 0.01 && k0 > this.mid - 0.006;
    if (k0 > 0.985 || old) { this.chair = -1; this.stand(old); if (this.back) this.k.rides.wear(this.back); else if (!old && !this.k.rides.on) this.k.rides.wear('skis'); }
  }
  view() { return this.sleigh.on ? this.sleigh.view() : { p: this.k.player.mesh.position, h: this.yawAt((this.last + (this.chair * 2) / CHAIRS) % 2), v: UP, far: 1.5 }; }

  update(dt: number, kid: THREE.Vector3) {
    this.t += dt; this.sleigh.update(dt, this.sleigh.on ? this.k.player.mesh.position : kid);
    this.air.rotation.y = Math.sin(this.t * 0.12) * 0.5; this.air.position.x = SKI_BASE.x - 22 + Math.sin(this.t * 0.4) * 0.8;
    this.near = Math.hypot(kid.x + 540, kid.z + 590) < 540; if (this.near !== this.shown) { this.shown = this.near; this.group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh && !o.frustumCulled) o.visible = this.near; }); } if (!this.near) return; // from far away the skiers are specks
    for (let i = 0; i < CHAIRS; i++) {
      const k = (this.last + (i * 2) / CHAIRS) % 2, h = this.hook(k); this.q.setFromEuler(this.e.set(Math.sin(this.t * 1.3 + i) * 0.04, this.yawAt(k) + (k < 1 ? 0 : Math.PI), 0)); this.chairs.setMatrixAt(i, this.m4.compose(h, this.q, this.one));
    }
    this.chairs.instanceMatrix.needsUpdate = true;
    this.piste.update(dt, kid, this.ride.long ? this.ride.s : null);
    this.crowd.clear = !!this.ride.way; this.crowd.update(dt, kid, { on: this.duel.on, u: this.duel.u }, (o) => { const p = this.k.player; if (this.riding) return false; if (this.ride.way) this.ride.bump((o.p.x - p.mesh.position.x) * Math.cos(p.facing) - (o.p.z - p.mesh.position.z) * Math.sin(p.facing) > 0 ? 1 : -1); else p.knock(Math.cos(p.facing) * 2.5, -Math.sin(p.facing) * 2.5); return true; });
    this.runRace(dt);
  }
}
