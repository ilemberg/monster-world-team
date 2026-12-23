// Inky the octopus and everything those eight arms do with the child: an arm comes out of the water, winds
// round the child and lifts it up; a hug with four arms wrapped round and round; a high forty (eight slaps
// of five); being juggled from arm to arm; and a slide down an arm that winds round Inky from the hat to
// the sea. All places in here count from Inky's middle, with Inky looking along +z (`L` = local).
import * as THREE from 'three';
import { ARM, RAIN, octopus } from './bodies';
import { fur } from '../zoo/rig';
import type { Film } from '../beach/house';
import type { Player } from '../../actors/player';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2, cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near0 = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a: number, b: number, u: number) => a + (b - a) * u;
export type Trick = 'hug' | 'forty' | 'juggle' | 'slide';
type Mode = 'idle' | 'grab' | 'hold' | 'down' | Trick;
/** what an arm does instead of waving about: its end winds round a spot, or reaches for one */
interface Pose { kind: 'coil' | 'reach'; c: THREE.Vector3; /** coil: how wide inside, how often round, from which height to which, which way */ r: number; turns: number; y0: number; y1: number; dir: number; /** reach: which way the tip points */ n: THREE.Vector3; /** how thin the arm is (1 = thin enough to hold a child) */ thin: number; /** how high it comes over */ up: number }
export interface InkyTools { player: Player; sp: Sparkles; fx: Particles; top: number; title: (t: string) => void; kick: (amount: number, secs: number) => void }

/** where the child is held while the two talk, and where Inky's cheek is */
const HOLD = V(0, 0.1, 11), CHEEK = V(4.0, -1.35, 3.75), HAT = V(0.75, 11.55, -0.6), CATCH = [V(5.6, -0.2, 9.4), V(-5.6, -0.2, 9.4)], G = 15;
/** Inky's arms in the order they slap; arm 1 holds the child */
const SLAPS = [0, 7, 2, 6, 3, 5, 4];
const thinAt = (u: number) => 0.13 + 1.85 * (1 - u) ** 5, thickAt = (u: number) => 1.45 * (1 - u) ** 0.8 + 0.26, slideAt = (u: number) => (u < 0.12 ? mix(1.6, 0.95, u / 0.12) : mix(0.95, 0.5, (u - 0.12) / 0.88));

export class Inky {
  readonly b; readonly g: THREE.Group; readonly at: THREE.Vector3; readonly face = V(); yaw = PI; mode: Mode = 'idle'; /** which buttons to show */ how: string | null = null;
  private o = octopus(); private tips = Array.from({ length: ARM.n }, () => V()); private pose: (Pose | null)[] = Array(ARM.n).fill(null); private last: (Pose | null)[] = Array(ARM.n).fill(null); private w = new Float32Array(ARM.n); private slidK = 0; private flat = 0; private halo = 0; private happy = 0;
  private m = 0; private done: (() => void) | null = null; /** the child: where its feet are, which way it looks */ private kp = V(); private kf = PI; private from = V(); private start = V(); private was = false; private step = 0; private sub = 0; private count = 0; private ang = 0; private spin = 0; private s = 0; private v = 0; private boat: (() => THREE.Vector3 | null) | null = null; private math = true;
  private q = V(); private a = V(); private c = V(); private dir = V(); private S = V(); private T = V(); private R = V(); private B1 = V(); private B2 = V(); private eul = new THREE.Euler(0, 0, 0, 'YXZ'); private quat = new THREE.Quaternion(); private mat = new THREE.Matrix4(); private hearts: THREE.InstancedMesh; private beat: { p: THREE.Vector3; v: THREE.Vector3; t: number; s: number }[] = []; private film: Film = { eye: V(), at: V() }; private filming = false; private slide: THREE.Vector3[] = [];
  constructor(parent: THREE.Object3D, private k: InkyTools) {
    this.b = this.o.b; this.g = this.b.g; this.g.position.set(-66, k.top, 862); this.at = this.g.position; this.g.add(this.o.arms.mesh); for (let i = 0; i < 140; i++) this.slide.push(this.spiral(i / 139, V()));
    const h = new THREE.Shape(); h.moveTo(0, -0.9); h.bezierCurveTo(-1.5, 0.2, -0.9, 1.1, 0, 0.45); h.bezierCurveTo(0.9, 1.1, 1.5, 0.2, 0, -0.9); const geo = new THREE.ExtrudeGeometry(h, { depth: 0.25, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.12), col = new Float32Array(geo.attributes.position.count * 3), c = new THREE.Color(0xff4f86); for (let i = 0; i < col.length; i += 3) c.toArray(col, i); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.hearts = new THREE.InstancedMesh(geo, fur, 40); this.hearts.count = 0; this.hearts.frustumCulled = false; this.hearts.userData.noHide = this.hearts.userData.noCollide = true; parent.add(this.hearts);
  }

  // ---------- places ----------
  private toW(p: THREE.Vector3, out = V()) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), g = this.g.position; return out.set(g.x + p.x * c + p.z * s, g.y + p.y, g.z - p.x * s + p.z * c); }
  private toL(p: THREE.Vector3, out = V()) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), g = this.g.position, x = p.x - g.x, z = p.z - g.z; return out.set(x * c - z * s, p.y - g.y, x * s + z * c); }
  /** the slide: 0 = the hat, 1 = in the sea */
  private spiral(u: number, out: THREE.Vector3) {
    const y = u < 0.06 ? 11.0 : mix(11.0, -1.0, Math.pow((u - 0.06) / 0.94, 0.92)), e = 1 - ((y - 3.4) / 6.9) ** 2, body = 5.45 * Math.sqrt(Math.max(0.05, e)), out1 = ss(0.86, 1, u), r = Math.max(mix(1.9, 3.4, ss(0, 0.1, u)), body + 0.75) + out1 * 5.5, a = 1.15 - u * 5.9 + out1 * 0.35;
    return out.set(Math.sin(a) * r + 0.6 * (1 - ss(0, 0.2, u)), y - out1 * 0.9 + 0.8 * ss(0.94, 1, u), Math.cos(a) * r - 0.4 * (1 - u));
  }
  private slideP(u: number, out: THREE.Vector3) { const n = this.slide.length - 1, q = cl(u) * n, i = Math.min(n - 1, Math.floor(q)); return out.lerpVectors(this.slide[i], this.slide[i + 1], q - i); }

  // ---------- the arms ----------
  private root(k: number, out: THREE.Vector3) { const a = ((k + 0.5) / ARM.n) * TAU; return out.set(Math.sin(a) * 3.6, -2.6, Math.cos(a) * 3.6); }
  /** bends arm `k` towards what it is doing, `w` = how much */
  private lay(k: number, o: Pose, w: number) {
    const P = this.o.arms.pts, n = this.o.arms.rings, coil = o.kind === 'coil', nb = coil ? 16 : n, R = this.root(k, this.R), S = this.S, T = this.T, out = this.a.set(R.x, 0, R.z).normalize(), u0 = nb / (n - 1), wide = (u: number) => o.r + mix(thickAt(u), thinAt(u), o.thin), far = Math.atan2(o.c.x - R.x, o.c.z - R.z), a0 = far - o.dir * PI / 2;
    if (coil) { const q = wide(u0); S.set(o.c.x + Math.sin(a0) * q, o.c.y + o.y0, o.c.z + Math.cos(a0) * q); T.set(Math.cos(a0) * o.dir, 0, -Math.sin(a0) * o.dir); } else { S.copy(o.c); T.copy(o.n); }
    const len = S.distanceTo(R) * 0.45; this.B1.copy(R).addScaledVector(out, len).setY(R.y + o.up); this.B2.copy(S).addScaledVector(T, -len);
    for (let i = 0; i < n; i++) {
      if (i < nb) { const u = i / (coil ? nb : nb - 1), v = 1 - u; this.q.set(0, 0, 0).addScaledVector(R, v * v * v).addScaledVector(this.B1, 3 * v * v * u).addScaledVector(this.B2, 3 * v * u * u).addScaledVector(S, u * u * u); }
      else { const v = (i - nb) / (n - 1 - nb), a = a0 + o.dir * o.turns * TAU * v, q = wide(i / (n - 1)); this.q.set(o.c.x + Math.sin(a) * q, o.c.y + mix(o.y0, o.y1, v), o.c.z + Math.cos(a) * q); }
      P[i].lerp(this.q, w);
    }
  }
  /** arm 2 as a slide: out of the sea next to Inky, then up and round to the hat */
  private laySlide(w: number) {
    const P = this.o.arms.pts, n = this.o.arms.rings, R = this.root(2, this.R), end = this.slideP(1, this.S), nb = 7;
    for (let i = 0; i < n; i++) { if (i < nb) { const u = i / nb, v = 1 - u; this.q.set(0, 0, 0).addScaledVector(R, v * v).addScaledVector(this.B1.set((R.x + end.x) * 0.55, -4.6, (R.z + end.z) * 0.55), 2 * v * u).addScaledVector(end, u * u); } else this.slideP(1 - (i - nb) / (n - 1 - nb), this.q); P[i].lerp(this.q, w); }
  }
  private coil(k: number, c: THREE.Vector3, r: number, turns: number, y0: number, y1: number, dir: number, up = 1.5) { const o = (this.last[k] ??= { kind: 'coil', c: V(), r: 0, turns: 0, y0: 0, y1: 0, dir: 1, n: V(), thin: 1, up: 0 }); o.kind = 'coil'; o.c.copy(c); o.r = r; o.turns = turns; o.y0 = y0; o.y1 = y1; o.dir = dir; o.up = up; o.thin = 1; this.pose[k] = o; }
  private reach(k: number, c: THREE.Vector3, n: THREE.Vector3, up = 3) { const o = (this.last[k] ??= { kind: 'reach', c: V(), r: 0, turns: 0, y0: 0, y1: 0, dir: 1, n: V(), thin: 1, up: 0 }); o.kind = 'reach'; o.c.copy(c); o.n.copy(n).normalize(); o.up = up; o.thin = 0.75; this.pose[k] = o; }

  /** without water: how much each arm sticks flat to the sand (0 = free) */ readonly stuck = new Float32Array(ARM.n);
  update(dt: number, t: number, p: THREE.Vector3, d: number) {
    const { arms, cup, brolly, brush, balls, joy } = this.o, g = this.g, T = this.k.top, idle = this.mode === 'idle'; const want = idle ? (d < 90 ? Math.atan2(p.x - g.position.x, p.z - g.position.z) : PI) : this.mode === 'grab' ? Math.atan2(this.start.x - g.position.x, this.start.z - g.position.z) : this.yaw;
    this.yaw += near0(want - this.yaw) * Math.min(1, dt * (idle ? 0.8 : 2.6)); g.rotation.y = this.yaw; g.position.y = T + 2.1 + Math.sin(t * 0.8) * 0.35; this.toW(this.a.set(0, 2.4, 2), this.face);
    const hug = this.mode === 'hug', sq = hug ? this.sub : 0, H = this.b.head!; this.happy += ((hug && this.m > 1 ? 1 : 0) - this.happy) * Math.min(1, dt * 6); H.scale.set(1 + Math.sin(t * 1.6) * 0.012 + sq * 0.05, 1 + Math.sin(t * 1.6 + 1) * 0.018 - sq * 0.06, 1 + sq * 0.03); joy.visible = this.happy > 0.5; this.b.turn = hug || this.mode === 'slide' ? 0 : 0.5; this.b.roll += ((hug ? -0.13 - sq * 0.05 : this.mode === 'juggle' ? Math.sin(t * 3) * 0.06 : 0) - this.b.roll) * Math.min(1, dt * 4);
    this.flat += ((this.mode === 'slide' ? 1 : 0) - this.flat) * Math.min(1, dt * 2); this.slidK += ((this.mode === 'slide' && this.step < 3 ? 1 : 0) - this.slidK) * Math.min(1, dt * 2.6); this.halo += ((idle || this.mode === 'juggle' ? 0 : 1) - this.halo) * Math.min(1, dt * 2.4);
    const len = 25 / (arms.rings - 1), merry = hug || this.mode === 'forty' ? 1.6 : 1;
    for (let k = 0; k < ARM.n; k++) {
      const a0 = ((k + 0.5) / ARM.n) * TAU, front = Math.cos(a0) > 0.8, juggle = front ? 1 : 0, wide = front ? (Math.sin(a0) > 0 ? 0.5 : -0.5) : 0, a = a0 + wide, w = t * merry * (0.8 + (k % 3) * 0.13) + k * 1.9; let x = Math.sin(a0) * 3.6, y = -2.6, z = Math.cos(a0) * 3.6;
      for (let i = 0; i < arms.rings; i++) { const u = i / (arms.rings - 1), th = mix(-0.55 + 2.15 * ss(0.12, 0.5, u) - 0.12 * juggle + (juggle ? -0.5 * ss(0.55, 1, u) + Math.sin(t * 5.4 + (k ? PI : 0)) * 0.16 * u : 4.4 * ss(0.68, 1, u)) + Math.sin(w - u * 4) * 0.17 * (0.4 + u), 0.12 * (1 - u) + Math.sin(w - u * 5) * 0.12, this.flat), sw = Math.sin(w * 0.8 - u * 3) * 0.3 * u; arms.pts[i].set(x, y, z); const c = Math.cos(th); this.dir.set(Math.sin(a + sw) * c, Math.sin(th), Math.cos(a + sw) * c); x += this.dir.x * len; y += this.dir.y * len; z += this.dir.z * len; }
      const on = this.pose[k]; this.w[k] += ((on ? 1 : 0) - this.w[k]) * Math.min(1, dt * (on ? (on.kind === 'reach' ? 11 : 6) : 3.2)); const o = on ?? this.last[k], e = this.w[k]; if (o && e > 0.002) this.lay(k, o, e); const sl = k === 2 ? this.slidK : 0; if (sl > 0.002) this.laySlide(sl);
      if (this.stuck[k] > 0.002) for (let i = 0; i < arms.rings; i++) { const u = i / (arms.rings - 1), r = 3.4 + u * 15.5, b = a0 + Math.sin(u * 5 + k * 2.2) * 0.16 * u; arms.pts[i].lerp(this.q.set(Math.sin(b) * r, -2.6 - 0.35 * ss(0, 0.3, u) + Math.max(0, 0.25 - u) * 3, Math.cos(b) * r), this.stuck[k]); }
      this.tips[k].copy(arms.pts[arms.rings - 1]); const thin = (o?.thin ?? 0) * e; arms.skin(k, (u) => mix(mix(thickAt(u), thinAt(u), thin), slideAt(u), sl) * (u > 0.95 ? Math.sqrt(Math.max(0.002, 1 - ((u - 0.95) / 0.05) ** 2)) : 1), this.a.set(-Math.sin(a0) * 0.8, 1, -Math.cos(a0) * 0.8), (_u, i, j) => (j === 0 || j === 1 || j === arms.sides - 1 ? (i % 2 ? 1.16 : 1.0) : 1));
    }
    arms.done();
    const put = (q: THREE.Object3D, k: number, dy: number) => { q.position.copy(this.tips[k]); q.position.y += dy; q.scale.setScalar(Math.max(0.001, 1 - this.w[k] * 1.2)); }; // put away while the arm is busy put(cup, 5, -0.4); cup.rotation.z = Math.sin(t * 0.9) * 0.1; put(brolly, 6, 0.1); brolly.rotation.z = Math.sin(t * 0.7) * 0.12; brolly.rotation.y = t * 0.4; put(brush, 3, -0.6); brush.rotation.z = 0.3 + Math.sin(t * 2.2) * 0.35;
    // the balls: from arm to arm, or in a ring over the hat while the arms are busy
    const A = this.tips[0], B = this.tips[ARM.n - 1]; balls.forEach((q, i) => { const u = ((t * 0.62 + i / 5) % 1) * 2, go = u < 1, f = go ? u : u - 1, a = t * 1.6 + (i / 5) * TAU; q.position.set(go ? A.x + (B.x - A.x) * f : B.x + (A.x - B.x) * f, (go ? A.y : B.y) + 0.9 + 4 * (go ? 7.5 : 3.6) * f * (1 - f), A.z + (B.z - A.z) * f + (go ? 0.6 : -0.4)); if (this.halo > 0.001) q.position.lerp(this.a.set(Math.sin(a) * 4.4, 14.2 + Math.sin(t * 3 + i * 2) * 0.6, Math.cos(a) * 4.4), ss(0, 1, this.halo)); q.rotation.set(t * 3 + i, t * 2, 0); });
    if (d < 120 && Math.random() < dt * 2) { const k = Math.floor(Math.random() * ARM.n), a = this.yaw + ((k + 0.5) / ARM.n) * TAU; this.k.fx.splash(V(g.position.x + Math.sin(a) * 10, T, g.position.z + Math.cos(a) * 10), T, 0.35); }
    // hearts float up
    let n = 0; for (let i = this.beat.length - 1; i >= 0; i--) { const h = this.beat[i]; h.t += dt; if (h.t > 2.4) { this.beat.splice(i, 1); continue; } h.p.addScaledVector(h.v, dt); h.v.multiplyScalar(1 - dt * 0.8); if (n < 40) this.hearts.setMatrixAt(n++, this.mat.compose(this.a.set(h.p.x + Math.sin(h.t * 3 + i) * 0.15, h.p.y, h.p.z), this.quat.setFromEuler(this.eul.set(0, Math.atan2(this.film.eye.x - h.p.x, this.film.eye.z - h.p.z) + Math.sin(h.t * 2 + i) * 0.4, 0)), this.c.setScalar(h.s * Math.min(1, h.t * 6) * Math.min(1, (2.4 - h.t) * 2)))); } this.hearts.count = n; if (n) this.hearts.instanceMatrix.needsUpdate = true;
  }
  private love(at: THREE.Vector3, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = 1.4 + Math.random() * 2; this.beat.push({ p: at.clone().add(V(Math.sin(a) * 1.1, 0.5, Math.cos(a) * 1.1)), v: V(Math.sin(a) * s, 1 + Math.random() * 2.4, Math.cos(a) * s), t: 0, s: 0.14 + Math.random() * 0.2 }); } }

  // ---------- what happens with the child ----------
  /** An arm fetches the child from where it swims (or out of its boat). */
  grab(math: boolean, boat: (() => THREE.Vector3 | null) | null) { this.math = math; this.boat = boat; this.start.copy(this.k.player.position); this.filming = false; return this.go('grab'); }
  /** Do one of the tricks; done when the child is back in front of Inky's face. */
  play(t: Trick) { this.from.copy(this.kp); return this.go(t); }
  /** Back into the water, or into the boat. */
  letGo() { this.from.copy(this.kp); return this.go('down'); }
  private go(m: Mode) { this.mode = m; this.m = 0; this.step = this.sub = this.count = this.s = this.v = this.ang = this.spin = 0; this.how = null; return new Promise<void>((res) => { this.done = res; }); }
  private finish(m: Mode) { this.mode = m; this.m = 0; this.how = null; this.pose.fill(null); const f = this.done; this.done = null; f?.(); }
  /** Everything stops at once. */
  stop() { this.done = null; if (this.mode === 'idle') return; this.mode = 'idle'; this.how = null; this.pose.fill(null); this.free(); this.b.roll = 0; }
  private free() { const P = this.k.player; P.carry = null; P.orient = null; P.armsSeated = false; P.act = null; if (P.arms === this.wheee) P.arms = null; P.seat = null; }
  private wheee = (kid: { arms: THREE.Object3D[]; elbows: THREE.Object3D[] }, t: number) => { for (let i = 0; i < 2; i++) { kid.arms[i].rotation.set(-2.7 + Math.sin(t * 9 + i * 2) * 0.2, 0, (i ? 1 : -1) * 0.35); kid.elbows[i].rotation.set(-0.15, 0, 0); } };
  /** the child stands (is held) at `kp`, looks along `kf` */
  private stand(emo: string, cheer = 0, hop = 0) { const P = this.k.player, w = this.toW(this.kp, this.a); P.orient = null; P.armsSeated = false; P.seat = null; P.act = { emo, cheer, hop }; P.carry = { x: w.x, y: w.y, z: w.z, facing: this.yaw + this.kf }; }
  /** the child tumbles through the air (or sits on the slide): `q` = how it is turned, in the world */
  private tumble(q: THREE.Quaternion, lift = 0.82) { const P = this.k.player, w = this.toW(this.kp, this.a); P.act = null; P.carry = null; P.arms = this.wheee; P.armsSeated = true; P.orient = this.turned.copy(q); P.seat = { x: w.x, y: w.y + lift, z: w.z, facing: this.yaw + this.kf }; } private turned = new THREE.Quaternion();
  private here(y = 0.9) { return this.toW(this.kp).add(this.c.set(0, y, 0)); }

  /** the middle of the child */ kid() { return this.here(); }
  /** one step of the game; false when nothing holds the child */
  carry(dt: number, push: boolean): boolean {
    if (this.mode === 'idle') return false; this.m += dt; const m = this.m, press = push && !this.was, K = this.k, P = K.player; this.was = push; this.pose.fill(null);
    if (this.mode === 'grab') {
      // out of the water, round and round the child, and up
      const a = this.toL(this.start, V()), u = ss(1.05, 2.5, m); this.kp.lerpVectors(a, HOLD, u); this.kp.y += Math.sin(u * PI) * 1.6; this.kf = Math.atan2(-this.kp.x, -this.kp.z); if (m - dt < 0.25 && m >= 0.25) { K.fx.splash(this.toW(a).setY(K.top), K.top, 0.9); K.sp.burst(this.here(), 24, [0xffffff, 0xbfeeff], 3, 0.13, -5); } if (m - dt < 1.05 && m >= 1.05) { K.fx.splash(this.toW(a).setY(K.top), K.top, 1.3); K.kick(0.05, 0.3); }
      this.coil(1, this.kp, 0.34 + 1.9 * (1 - ss(0.35, 1.0, m)), 0.1 + 2.1 * ss(0.1, 0.95, m), 0.34, 0.8, 1, 0.5 - u * 1.1); this.stand(m < 1 ? 'wow' : 'laugh', u > 0.1 && u < 0.95 ? 1 : 0); if (m > 2.7) this.finish('hold');
    } else if (this.mode === 'hold') { this.toHold(dt); this.coil(1, this.kp, 0.3, 2.2, 0.34, 0.8, 1, -0.6); this.stand('happy'); }
    else if (this.mode === 'down') {
      const b = this.boat?.() ?? null, to = b ? this.toL(this.a.set(b.x, b.y + 0.4, b.z), V()) : this.toL(this.toW(V(0, 0, 13.5)).setY(K.top - 1.2), V()), u = ss(0, 1.3, m); this.kp.lerpVectors(this.from, to, u); this.kp.y += Math.sin(u * PI) * 1.2; this.coil(1, this.kp, 0.34 + 1.6 * ss(1.2, 1.8, m), 1.85 - 1.7 * ss(1.2, 1.9, m), 0.32, 0.86, 1, 3); this.stand('laugh', 1); if (m - dt < 1.25 && m >= 1.25) K.fx.splash(this.here(0).setY(K.top), K.top, 0.9);
      if (m > 1.8) { this.free(); this.finish('idle'); }
    } else if (this.mode === 'hug') this.hugging(dt, m); else if (this.mode === 'forty') this.slapping(dt, press); else if (this.mode === 'juggle') this.juggling(dt, press); else this.sliding(dt, m, push);
    void P; return true;
  }
  private toHold(dt: number) { this.kp.lerp(this.a.copy(HOLD).add(this.c.set(Math.sin(this.m * 1.1) * 0.35, Math.sin(this.m * 1.7) * 0.18, 0)), Math.min(1, dt * 3)); this.kf = Math.atan2(-this.kp.x, 2 - this.kp.z); }

  // ---------- the hug ----------
  private hugging(dt: number, m: number) {
    const K = this.k, u = ss(0, 1.1, m), back = ss(6.1, 7.1, m), at = u * (1 - back), on = ss(0.5, 1.6, m) * (1 - ss(5.7, 6.5, m)), beat = (s: number) => ss(s, s + 0.22, m) * (1 - ss(s + 0.5, s + 0.85, m)); this.sub = Math.max(beat(1.7), beat(2.75), beat(3.8) * 1.25, ss(4.6, 5, m) * (1 - ss(5.5, 5.9, m)) * 0.6);
    this.kp.lerpVectors(back > 0 ? HOLD : this.from, CHEEK, at); this.kp.y += Math.sin(at * PI) * 0.8 + this.sub * 0.05; this.kp.x -= this.sub * 0.1; this.kf = mix(PI, 0.62, at) + Math.sin(m * 2.2) * 0.05 * at;
    const r = 0.27 - this.sub * 0.07; this.coil(1, this.kp, r + 0.02, 2.1, 0.4, 0.62, 1, 0.4); if (on > 0.01) { const loose = (1 - on) * 1.7; this.coil(0, this.kp, r + loose, 0.1 + 1.7 * on, 0.72, 0.86, -1, -0.8); this.coil(2, this.kp, r + loose, 0.1 + 1.9 * on, 0.06, 0.28, 1, 0.2); }
    for (const s of [1.7, 2.75, 3.8]) if (m - dt < s + 0.16 && m >= s + 0.16) { K.player.squash = 0.45; K.kick(0.05, 0.25); this.love(this.here(1.3), s > 3 ? 14 : 8); K.sp.burst(this.here(1.1), 30, [0xff7ac8, 0xffffff, 0xb06af5], 3.4, 0.12, -1); }
    if (this.sub > 0.3) K.player.squash = Math.max(K.player.squash, this.sub * 0.4); this.stand('laugh', 0.55 * on); if (m > 7.3) this.finish('hold');
  }

  // ---------- high forty ----------
  private slapping(dt: number, press: boolean) {
    const K = this.k; this.toHold(dt); this.coil(1, this.kp, 0.3, 2.2, 0.34, 0.8, 1, -0.6); this.how = this.step < 8 ? 'inkyslap' : null; this.sub += dt; const all = this.step === 7, hand = V(this.kp.x, this.kp.y + 1.75, this.kp.z - 0.75);
    if (this.step < 8) {
      const ready = this.s === 0; if (ready && this.sub > (all ? 1.0 : 0.42) && (press || this.sub > 2.1)) this.s = 0.0001; if (this.s > 0) this.s += dt; const hit = ss(0, 0.13, this.s), off = (1 - hit) * (ready ? 1 + Math.sin(this.m * 9) * 0.1 : 1);
      for (let i = 0; i < SLAPS.length; i++) { if (!all && i !== this.step) continue; const k = SLAPS[i], a0 = ((k + 0.5) / ARM.n) * TAU, sx = Math.sin(a0) >= 0 ? 1 : -1, f = all ? (i / 6 - 0.5) * 2.6 : sx * 0.9, ex = Math.sin(f), ez = -Math.cos(f); this.reach(k, this.a.set(hand.x + ex * (0.35 + off * 2.6), hand.y + off * 1.5, hand.z + ez * (0.35 + off * 2.4)), this.dir.set(-ex, 0.5, -ez), 5); }
      if (this.s >= 0.13 && this.count === this.step) { this.count++; const n = this.math ? this.count * 5 : this.count, w = this.toW(hand); K.title(all ? `${n}! HIGH FORTY!` : `${n}`); this.said(n, all); K.sp.burst(w, all ? 160 : 46, all ? undefined : [RAIN[this.step % 7], 0xffffff], all ? 8 : 4.5, all ? 0.18 : 0.14, -3); K.kick(all ? 0.14 : 0.05, all ? 0.5 : 0.2); K.player.squash = Math.max(K.player.squash, all ? 1 : 0.6); if (all) this.love(w, 16); }
      if (this.s > (all ? 0.55 : 0.36)) { this.step++; this.s = this.sub = 0; }
    } else if (this.sub > 1.5) this.finish('hold'); this.stand('laugh', 1, this.s > 0.13 ? 0.1 : 0);
  }
  /** the counting, out loud */ said: (n: number, last: boolean) => void = () => {};

  // ---------- juggled ----------
  private arc: { a: THREE.Vector3; b: THREE.Vector3; h: number; T: number; to: number } | null = null; /** extra flips, by pressing jump in the air */ flips = 0;
  private toss(b: THREE.Vector3, h: number, to: number, flips: number) { const a = this.kp.clone(); this.arc = { a, b: b.clone(), h, T: 2 * Math.sqrt((2 * h) / G), to }; this.s = 0; this.ang = 0; this.spin = (flips * TAU) / this.arc.T; this.k.sp.burst(this.here(0.2), 24, [0xffffff, 0xd9a6ff], 3.5, 0.13, -4); this.k.kick(0.03, 0.15); }
  private juggling(dt: number, press: boolean) {
    const K = this.k, PLAN: [number, number, number][] = [[0, 5, 1], [1, 6.5, 1], [0, 8, 2], [1, 9.5, 2], [0, 11, 3], [2, 15, 4]]; if (!this.step) { if (this.m < 0.35) { this.toHold(dt); this.kp.y -= dt * 2; this.coil(1, this.kp, 0.3, 2.2, 0.34, 0.8, 1, -0.6); this.stand('wow', 1); return; } this.flips = 0; this.step = 1; this.toss(CATCH[0], PLAN[0][1], 0, 1); } const A = this.arc!;
    // both catching arms: a round nest at the end, dipping under the child when it lands
    for (let i = 0; i < 2; i++) { const k = i ? 7 : 0, dip = !A.h && A.to === i ? Math.sin(cl(this.s / 0.3) * PI) * 1.3 : 0, w = A.h && A.to === i ? 1 : 0.6; this.coil(k, this.a.set(CATCH[i].x, CATCH[i].y - 0.12 - dip, CATCH[i].z), 0.06, 1.5, -0.12, 0.02, i ? 1 : -1, 2 * w); }
    if (A.h) {
      this.s += dt; const u = cl(this.s / A.T); this.kp.lerpVectors(A.a, A.b, u); this.kp.y += 4 * A.h * u * (1 - u); if (press && A.T - this.s > 0.45) { this.flips++; this.spin += TAU / (A.T - this.s); K.sp.burst(this.here(), 40, RAIN, 5, 0.15, -1); K.title(this.flips > 1 ? `FLIP! ×${this.flips}` : 'FLIP!'); }
      this.ang += this.spin * dt; if (A.to === 2 && u > 0.72) this.coil(1, HOLD, 0.34 + 1.6 * (1 - ss(0.72, 1, u)), 1.85 * ss(0.72, 1, u), 0.32, 0.86, 1, 4); this.kf = Math.atan2(A.b.x - A.a.x, 0.001); if (A.to === 2) this.kf = PI;
      const side = this.dir.set(1, 0, 0), q = this.quat.setFromEuler(this.eul.set(0, this.yaw + this.kf, 0)); q.multiply(new THREE.Quaternion().setFromAxisAngle(side, this.ang)); this.tumble(q);
      if (u >= 1) { if (A.to === 2) { this.love(this.here(), 10); K.sp.burst(this.here(), 120, undefined, 7, 0.17, -3); K.kick(0.08, 0.3); this.arc = null; this.finish('hold'); this.stand('laugh', 1); return; } A.h = 0; this.s = 0; K.kick(0.04, 0.2); K.sp.burst(this.here(0), 30, [0xffc93a, 0xffffff], 4, 0.13, -5); }
    } else {
      this.s += dt; const i = A.to; this.kp.copy(CATCH[i]).setY(CATCH[i].y - Math.sin(cl(this.s / 0.3) * PI) * 1.3); this.quat.setFromEuler(this.eul.set(0, this.yaw + PI, 0)); this.kf = PI; this.tumble(this.quat); if (this.s >= 0.3) { const n = PLAN[this.step++]; this.toss(n[0] === 2 ? HOLD : CATCH[n[0]], n[1], n[0], n[2]); }
    } this.how = 'inkyflip';
  }

  // ---------- the slide ----------
  private sliding(dt: number, m: number, push: boolean) {
    const K = this.k;
    if (this.step === 0) { // up to the hat, past the face
      const u = ss(0, 2.2, m), via = V(7.5, 7, 7.5); this.kp.copy(this.from).multiplyScalar((1 - u) ** 2).addScaledVector(via, 2 * u * (1 - u)).addScaledVector(HAT, u * u); this.kf = mix(PI, 0.4, u); this.coil(1, this.kp, 0.34 + ss(2.3, 2.9, m) * 1.4, 1.85 - ss(2.3, 2.95, m) * 1.7, 0.32, 0.86, 1, 5 + u * 6); this.stand('wow', u > 0.9 ? 1 : 0); if (m > 3) { this.step = 1; this.s = 0; this.v = 3; }
    } else if (this.step === 1) {
      this.how = 'inkyslide'; const L = 47, u = this.s / L; this.v += (4.6 + (push ? 7 : 0) - this.v * 0.18) * dt; this.v = Math.min(push ? 24 : 17, this.v); this.s += this.v * dt; const a = this.slideP(u, V()), b = this.slideP(Math.min(1, u + 0.02), V()), t = b.sub(a).normalize(), out = V(a.x, 0, a.z).normalize(), n = V(0, 1, 0).addScaledVector(out, -0.32 * ss(0, 0.15, u)); n.addScaledVector(t, -n.dot(t)).normalize(); const r = slideAt(1 - u * 0.86); this.kp.copy(a).addScaledVector(n, r + 0.12); this.kf = Math.atan2(t.x, t.z);
      const m4 = this.mat.makeBasis(this.dir.crossVectors(n, t), n, t), q = this.quat.setFromRotationMatrix(m4).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), this.yaw)); this.tumble(q, 0); if (Math.random() < dt * 30) K.sp.burst(this.here(0), 2, RAIN, 2, 0.13, -2);
      if (u >= 1) { this.step = 2; this.arcV.set(t.x, 0, t.z).normalize().multiplyScalar(Math.min(13, this.v * 0.75)).setY(7.5); this.ang = 0; }
    } else if (this.step === 2) { // off the end, one somersault, splash
      this.arcV.y -= 13 * dt; this.kp.addScaledVector(this.arcV, dt); this.ang += dt * 6; const q = this.quat.setFromEuler(this.eul.set(0, this.yaw + this.kf, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), this.ang)); this.tumble(q);
      if (this.toW(this.kp, this.c).y < K.top - 0.9) { const w = this.toW(this.kp).setY(K.top); K.fx.splash(w, K.top, 2.2); K.sp.burst(w, 90, [0xffffff, 0xbfeeff, 0x8fd4f5], 7, 0.17, -8); K.kick(0.1, 0.35); this.step = 3; this.sub = 0; this.from.copy(this.kp); }
    } else { // and an arm picks the child out of the water again
      this.sub += dt; const s = this.sub, u = ss(1.0, 2.4, s); this.kp.lerpVectors(this.from, HOLD, u); this.kp.y += Math.sin(u * PI) * 1.4 - 0.5 * (1 - ss(0.2, 0.9, s)) * (1 - u); this.kf = Math.atan2(-this.kp.x, -this.kp.z); this.coil(1, this.kp, 0.34 + 1.9 * (1 - ss(0.3, 0.95, s)), 0.1 + 1.75 * ss(0.1, 0.9, s), 0.32, 0.86, 1, 2 + u * 2); this.stand('laugh', 1); if (s > 2.5) this.finish('hold');
    }
  }
  private arcV = V();

  // ---------- the camera ----------
  shot(): Film | null {
    if (this.mode === 'idle') return null; const F = this.film, y = this.kp.y, eye = this.eye, at = this.look; let fov = 50, k = 0.09; const slip = (d: number) => { const v = at.clone().sub(eye).setY(0).normalize(), far = eye.distanceTo(at); at.x -= v.z * far * d; at.z += v.x * far * d; };
    if (this.mode === 'hug') { const u = ss(0.3, 4, this.m), b = ss(6.0, 7.2, this.m); eye.set(mix(mix(6.6, 7.2, u), 3.6, b), mix(mix(1.9, 0.3, u), 1.2, b), mix(mix(16, 10.4, u), 20, b)); at.set(mix(mix(1.7, 2.7, u), 0, b), mix(mix(0.6, 0.0, u), 1, b), mix(3.6, 6, b)); fov = 42; k = 0.09; }
    else if (this.mode === 'forty') { eye.set(5.4, 2.1, 16.2); at.set(-0.3, 1.5, 8); fov = 46; }
    else if (this.mode === 'juggle') { eye.set(this.kp.x * 0.25, 2.6 + Math.max(0, y) * 0.5, 23.5); at.set(this.kp.x * 0.4, 2.2 + Math.max(0, y) * 0.62, 7); fov = 50; k = 0.12; }
    else if (this.mode === 'slide' && this.step > 0) { if (this.step === 1) { const o = V(this.kp.x, 0, this.kp.z).normalize(), t = V(Math.sin(this.kf), 0, Math.cos(this.kf)); eye.copy(this.kp).addScaledVector(o, 6.4).addScaledVector(t, -4.6); eye.y += 2.9; at.copy(this.kp).addScaledVector(t, 1.4); at.y += 0.4; fov = 60; k = 0.13; } else { at.copy(this.kp); at.y += 1; const o = V(this.kp.x, 0, this.kp.z).normalize(); eye.copy(o).multiplyScalar(Math.hypot(this.kp.x, this.kp.z) + 11); eye.x += 3; eye.y = Math.max(1.4, y + 1.5); k = 0.05; } }
    else if (this.mode === 'slide') { const u = ss(0.4, 2.6, this.m); eye.set(mix(3.6, 9, u), mix(1, 12.5, u), mix(20, 17, u)); at.set(0.4, mix(1.5, 7.2, u), mix(6, 1, u)); }
    else { eye.set(3.7, y + 1.6, this.kp.z + 8.8); if (this.mode === 'grab') { const l = Math.hypot(this.kp.x, this.kp.z) || 1; eye.set((this.kp.x / l) * (l + 8.8) + 3.7, Math.max(y, -2) + 2.2, (this.kp.z / l) * (l + 8.8)); } at.lerpVectors(this.kp, this.c.set(0, 2.6, 2), 0.55); at.y += 0.4; if (this.mode === 'hold') slip(0.24); else if (this.mode === 'grab') slip(0.24 * ss(1.4, 2.6, this.m)); }
    const e = this.toW(eye), a = this.toW(at); if (e.y < this.k.top + 0.5) e.y = this.k.top + 0.5; if (!this.filming) { F.eye.copy(e); F.at.copy(a); F.fov = fov; this.filming = true; } else { F.eye.lerp(e, k); F.at.lerp(a, k * 1.2); F.fov = mix(F.fov ?? fov, fov, k); } return F;
  }
  private eye = V(); private look = V();
}
