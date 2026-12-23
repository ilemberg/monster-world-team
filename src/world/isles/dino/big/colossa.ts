// COLOSSA, the biggest dinosaur in the world: eighty metres from nose to tail, with a little wood on her
// back where birds live. She stands in the water between the two footprints. A shell horn on either
// beach calls her: the ground shakes, she comes and lays her head on the sand. On her head the child
// steers her round the islands (Space = she stamps and makes a wave, F = she roars), and the way down is
// the longest slide there is: neck, back, tail, and a throw onto the beach.
import * as THREE from 'three';
import type { R } from '../../../../engine/physics';
import { monsterVoice, say } from '../../../../audio/voice';
import type { Hold } from '../../../beach/house';
import { Flock } from '../../../../actors/bake';
import { Kit, type RoboTools, type World, pick, rnd, rr, ss } from '../../robo/part';
import { Dino, backAt, dinoMat, type DinoPose } from '../dinos';
import { treeFern, umbrella } from '../land';
import { DINO, DPIER, coast } from '../plan';
import { BigPart, PI, SEA, TAU, V, clamp, ground, top, turn, type Who } from './base';
import { BIG, ROPE, bigCoast } from './plan';
import type { Valley } from './land';

const K = 4, WHO: Who = { name: 'COLOSSA', icon: '🦕', color: '#3a5fb0', v: { pitch: 0.12, rate: 0.72 } };
/** where she likes to stand, when nobody calls her */
const SPOTS: [number, number][] = [[1535, 640], [1522, 700], [1556, 612], [1580, 760]];
const FACTS = ['Look down there! The big ones look as small as ants.', 'I eat all day long. A thousand kilos of leaves, and then dessert!', 'Real dinosaurs like me were as long as three buses. I am as long as seven!', 'Dinosaurs lived for a very, very long time. Much longer than people!', 'Birds are the children of the children of the dinosaurs. Hello, little cousins!', 'My heart is as big as a car. Boom. Boom.', 'Nobody can creep up on me. I see everything from up here!', 'I walk slowly. When you are this big, you are never late.'];
const segD = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
/** how far her middle is from everything she must not step on: under 0 she stops */
export const room = (x: number, z: number) => Math.min(coast(x - DINO.x, z - DINO.z) - 9, bigCoast(x - BIG.x, z - BIG.z) - 9, segD(x, z, ROPE.x0, ROPE.z0, ROPE.x1, ROPE.z1) - 24, segD(x, z, DINO.x, DINO.z + DPIER.z0, DINO.x + 6, DINO.z + DPIER.z1) - 16, 330 - Math.hypot(x - 1550, z - 610), 1892 - x);

export class Colossa extends BigPart {
  readonly d: Dino; readonly p = V(SPOTS[0][0], 0, SPOTS[0][1]); yaw = 2.2; v = 0; mode: 'rest' | 'come' | 'wait' | 'ride' | 'slide' = 'rest'; private low = 0; private wantLow = 0; private horn = 0; private idle = 12; private goal: [number, number] | null = null; private rear = 0; private roarT = 0; private joy = 0; private stepWas = 0; private beat = 0; private said = 0; private waitT = 0; readonly head = V(); private lows: [number, number, number][] = []; private birds: Flock[]; private pts: THREE.Vector3[] = [];
  constructor(scene: THREE.Scene, R1: R, world: World, k: RoboTools, private land: Valley, birds: THREE.BufferGeometry[]) {
    super(scene, R1, world, k, 'colossa'); this.d = new Dino({ kind: 'long', body: 0x5f86c9, belly: 0xf2e7c4, mark: 0x3a5aa0, accent: 0xffb35c, eye: 0x8a4a1f, size: K, pattern: 'spots', cute: 1.3, fine: 1.5 }); this.g.add(this.d.g); this.garden(); this.birds = birds.map((g) => { const f = new Flock(g, 12, this.g, dinoMat()); f.mesh.castShadow = false; f.mesh.count = 0; f.mesh.userData.noHide = true; return f; });
    // how far in front of her and how high her head is, for every step on the way down
    for (let i = 0; i <= 10; i++) { this.d.pose(0, { low: i / 10 }); this.d.g.updateMatrixWorld(true); const h = V().setFromMatrixPosition(this.d.head.matrixWorld); this.lows.push([i / 10, Math.hypot(h.x, h.z), h.y]); } this.d.pose(0, {}); this.pts = Array.from({ length: this.d.bones.length + 2 }, () => V()); this.place(0, {}); this.g.traverse((o) => { o.userData.noCollide = true; });
  }
  /** moss, ferns and trees on her back, and a nest with eggs */
  private garden() {
    const S = 1 / K, moss = new Kit(), at = (z: number, a: number): [number, number, number] => { const q = this.d.spec.thick; let i = 0; while (i < q.length - 2 && z > q[i + 1][0]) i++; const u = (z - q[i][0]) / (q[i + 1][0] - q[i][0]), w = q[i][1] + (q[i + 1][1] - q[i][1]) * u, h = q[i][2] + (q[i + 1][2] - q[i][2]) * u; return [Math.sin(a) * w, Math.cos(a) * h, z]; };
    for (let i = 0; i < 46; i++) { const z = rr(-2.6, 1.7), a = rr(-0.62, 0.62), [x, y, w] = at(z, a), r = rr(0.18, 0.46); moss.ball(r, [0x4f9a3f, 0x6fb84a, 0x3f8a45][i % 3], x, y - r * 0.12, w, { sy: 0.32, rz: -a }); } for (let i = 0; i < 16; i++) { const [x, y, z] = at(rr(-2.4, 1.6), rr(-0.7, 0.7)); moss.ball(0.05, [0xff8fbd, 0xffd23f, 0xffffff][i % 3], x, y + 0.1, z); }
    const nest = new Kit(); for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; nest.cyl(0.025, 0.035, 0.34, [0x9a6f42, 0x7f5832, 0xb58a55][i % 3], Math.sin(a) * 0.3, 0.05 + (i % 3) * 0.045, Math.cos(a) * 0.3, { rx: PI / 2, ry: 0, rz: a }, 6); } for (let i = 0; i < 3; i++) nest.ball(0.1, [0xbfe6ff, 0xffe0b0, 0xffc2dc][i], Math.sin(i * 2.1) * 0.13, 0.13, Math.cos(i * 2.1) * 0.13, { sy: 1.25 });
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, s: number, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(0, rnd() * 6, 0); o.rotation.z = rz; o.castShadow = o.receiveShadow = true; this.d.hip.add(o); }; add(moss.geo(), dinoMat(), 0, 0, 0, 1); this.d.hip.children[this.d.hip.children.length - 1].rotation.set(0, 0, 0); { const [x, y, z] = at(-1.35, 0.1); add(nest.geo(), dinoMat(), x, y + 0.02, z, 1); }
    const um = umbrella(), tf = treeFern(), leaf = this.land.leafMat; for (const [z, a, s] of [[0.9, -0.3, 0.62], [0.1, 0.36, 0.8], [-0.7, -0.34, 0.7], [-1.9, 0.18, 0.55]] as const) { const [x, y, w] = at(z, a); add(um, leaf, x, y - 0.06, w, s * S, -a * 0.35); } for (const [z, a, s] of [[1.4, 0.2, 0.8], [0.6, 0.55, 0.7], [-0.25, -0.62, 0.8], [-1.2, 0.6, 0.75], [-2.3, -0.2, 0.6]] as const) { const [x, y, w] = at(z, a); add(tf, leaf, x, y - 0.05, w, s * S, -a * 0.4); }
  }
  /** the beach a horn stands on: where her middle comes, how she stands, how low her head has to go */
  private berth(i: number) { const h = this.land.horns[i], ang = i ? Math.atan2(1, 0.12) : Math.atan2(-1, 0.1); let low = 0.8, d = 34; for (const [l, f, y] of this.lows) { const mx = h.x + Math.sin(ang) * (f + 3), mz = h.z + Math.cos(ang) * (f + 3), foot = this.deep(mx, mz); if (y + foot < h.y + 3.6) { low = l; d = f + 3; break; } low = l; d = f + 3; } return { x: h.x + Math.sin(ang) * d, z: h.z + Math.cos(ang) * d, yaw: ang + PI, low, h }; }
  /** her feet: on the bottom, but never deeper than this */ private deep(x: number, z: number) { return Math.max(-9.5, ground(x, z)); }
  private place(dt: number, q: DinoPose) { const g = this.d.g; g.position.set(this.p.x, this.p.y, this.p.z); g.rotation.set(-this.rear * 0.3, this.yaw, 0, 'YXZ'); this.d.pose(dt, q); g.updateMatrixWorld(true); this.head.set(0, 0.55 * 1, 0.1).applyMatrix4(this.d.head.matrixWorld); }

  // ---------- the horn ----------
  call(i: number) { this.horn = i; this.k.title('HOOOOO!'); this.k.sp.burst(this.land.horns[i].clone().setY(this.land.horns[i].y + 2.6), 40, [0xffc2a0, 0xff9ad0, 0xffffff], 6, 0.16); const b = this.berth(i); if (Math.hypot(b.x - this.p.x, b.z - this.p.z) < 4 && this.mode === 'wait') { this.waitT = 0; return; } this.mode = 'come'; this.wantLow = 0; setTimeout(() => this.tell(WHO, pick(['I hear you, little one! I am coming!', 'Who calls Colossa? Wait for me!']), 3), 900); }
  best(p: THREE.Vector3) {
    this.fresh(); if (this.k.S.hold || this.near > 420) return null; this.land.horns.forEach((h, i) => { const d = Math.hypot(h.x - p.x, h.z - p.z); if (d < 3.6 && Math.abs(p.y - h.y) < 3 && !(this.mode === 'wait' && this.horn === i) && !(this.mode === 'come' && this.horn === i)) this.set(h.x, h.y + 2.4, h.z, d, 'Blow the horn', () => this.call(i), 'shell horn'); });
    if (this.mode === 'wait') { const d = Math.hypot(this.head.x - p.x, this.head.z - p.z); if (d < 9 && p.y < this.head.y + 2) this.set(this.head.x + (p.x - this.head.x) * 0.5, Math.min(this.head.y, p.y + 2.4), this.head.z + (p.z - this.head.z) * 0.5, d * 0.3, 'Climb on Colossa', () => this.climb(), 'Colossa'); } return this.offer;
  }

  // ---------- riding on her head ----------
  climb() {
    const P = this.k.player, from = P.position.clone(); let t = 0, was = true, wasF = true; this.mode = 'ride'; P.setSolid(false); this.said = 9; const first = this.find('colossa'); if (first) this.k.pay(5); this.tell(WHO, first ? 'Hello, little one. Hold on to my horns. Up we go! You can steer me!' : pick(['Up we go! Where do you want to go?', 'Hold on tight, little one!']), 4); const self = this;
    const hold: Hold = { get verb() { return t > 4 && self.v < 0.6 && self.v > -0.6 ? 'Slide down!' : ''; }, how: 'colossa', lift: 3.2, off: () => this.down(), step: (dt, x, y, push, fire) => {
      t += dt; const tap = push && !was, roar = !!fire && !wasF; was = push; wasF = !!fire; this.wantLow = t < 0.9 ? this.low : 0; const h = this.head, u = ss(0, 0.8, t); if (u < 1) { P.seat = { x: from.x + (h.x - from.x) * u, y: from.y + (h.y - from.y) * u + Math.sin(u * PI) * 1.8, z: from.z + (h.z - from.z) * u, facing: this.yaw }; return true; }
      P.seat = { x: h.x, y: h.y, z: h.z, facing: this.yaw }; P.act = { emo: this.roarT > 0 || this.rear > 0 ? 'laugh' : 'happy', cheer: this.roarT > 0 || t < 4 ? 0.8 : 0 }; if (t < 3) return true;
      const go = clamp(y, -0.35, 1); this.v += (go * 12 - this.v) * Math.min(1, dt * 0.9); this.yaw -= x * dt * (0.5 + 0.1 * Math.abs(go)); this.move(dt); if (tap && this.rear <= 0 && this.rearT <= 0) this.rearT = 1.5; if (roar && this.roarT <= 0) this.roar(); this.said -= dt; if (this.said < 0) { this.said = 15; this.tell(WHO, FACTS[this.nFact++ % FACTS.length], 5); } return true;
    }, view: () => ({ p: self.head, h: self.yaw, v: 9, far: 3.4, chase: true }) }; this.k.S.hold = hold;
  }
  private nFact = 0; private rearT = 0;
  roar() { this.roarT = 1.9; say('ROOOAAAR!', { pitch: 0.1, rate: 0.6 }); this.k.title('ROOOAR!'); this.k.cam.kick(0.25, 1.2); this.land.erupt(5); }
  /** a step in her own direction; the shore turns her aside */
  private move(dt: number) { const nx = this.p.x + Math.sin(this.yaw) * this.v * dt, nz = this.p.z + Math.cos(this.yaw) * this.v * dt, r = room(nx, nz); if (r > 0 || r > room(this.p.x, this.p.z)) { this.p.x = nx; this.p.z = nz; } else { const e = 2, gx = room(nx + e, nz) - room(nx - e, nz), gz = room(nx, nz + e) - room(nx, nz - e), l = Math.hypot(gx, gz) || 1, a = Math.atan2(gx / l, gz / l), off = Math.atan2(Math.sin(this.yaw - a), Math.cos(this.yaw - a)); this.p.x += (gx / l) * dt * 3; this.p.z += (gz / l) * dt * 3; this.v *= 1 - dt * 1.2; if (this.v > 0.5) this.yaw += -Math.sign(off || 1) * dt * 0.55; } }

  // ---------- the longest slide in the world ----------
  /** her back from the nose to the tip of her tail, as it lies right now */
  private spine() { const d = this.d, n = d.spec.bones.length, P = this.pts; P[0].set(0, 0.5, 0.25).applyMatrix4(d.head.matrixWorld); for (let i = 0; i < n; i++) { const j = n - 1 - i; P[i + 1].set(0, backAt('long', d.spec.bones[j]) + 0.03, 0).applyMatrix4(d.bones[j].matrixWorld); } P[n + 1].set(0, 0.1, -1.5).applyMatrix4(d.bones[0].matrixWorld); let L = 0; for (let i = 0; i <= n; i++) L += P[i].distanceTo(P[i + 1]); return L; }
  private along(x: number, o: THREE.Vector3) { const P = this.pts, n = P.length - 2; let i = 0; while (i < n && x > P[i].distanceTo(P[i + 1])) { x -= P[i].distanceTo(P[i + 1]); i++; } const u = Math.min(1, x / P[i].distanceTo(P[i + 1])), a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], f = (k: 'x' | 'y' | 'z') => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * u * u * u); return o.set(f('x'), f('y'), f('z')); }
  down() {
    const P = this.k.player, p = V(), q = V(), dir = V(0, 0, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), eye = V(), at = V(); let s = 0, v = 3, t = 0, first = true, done = 0; this.mode = 'slide'; this.v = 0; this.k.S.hold = null; P.setSolid(false); say('Wheeeeeee!', monsterVoice(8, 0.9)); this.tell(WHO, 'Down my neck, over my back, and off my tail!', 3);
    this.k.S.hold = { verb: '', how: 'colslide', off: () => { this.mode = 'rest'; this.idle = 8; this.free(); }, step: (dt) => { t += dt; const L = this.spine(); done = s / L; this.along(s, p); this.along(Math.min(L, s + 0.8), q); dir.copy(q).sub(p).normalize(); v = clamp(v + (-dir.y * 15 + 3) * dt, 5, 24); s += v * dt; if (s >= L - 0.6) { this.toss(); return true; } M.lookAt(dir, V(), V(0, 1, 0)); Q.setFromRotationMatrix(M); q.set(0, 1, 0).applyQuaternion(Q); P.seat = { x: p.x + q.x * 0.35, y: p.y + q.y * 0.35, z: p.z + q.z * 0.35, facing: this.yaw + PI }; P.orient = Q; P.act = { emo: 'laugh', cheer: 1 }; if (Math.random() < dt * 26) this.k.sp.burst(p, 2, undefined, 2, 0.13, -2); return true; },
      shot: () => { at.copy(p).addScaledVector(dir, 3); const o = ss(0.24, 0.42, done) * (1 - ss(0.72, 0.86, done)), l = 2.6 + o * 13, w = p.clone().addScaledVector(dir, -6.2 + o * 4).add(V(Math.cos(this.yaw) * l, 3.8 + o * 2.4, -Math.sin(this.yaw) * l)); /* past the trees on her back it flies along beside her */ eye.lerp(w, first ? 1 : 0.16); first = false; eye.y = Math.max(eye.y, SEA + 1.5); return { eye, at, fov: 68 }; } };
  }
  private free() { const P = this.k.player; P.seat = null; P.orient = null; P.act = null; P.setSolid(true); }
  /** the end of the tail throws the child onto the nearest beach, or into the sea when there is none */
  private toss() {
    const P = this.k.player, a = P.mesh.position, f = this.yaw + PI; let best: THREE.Vector3 | null = null, d = 150; for (const h of this.land.horns) { const q = h.clone().add(V(0, 0.4, 0)); q.x += (h.x > 1550 ? 6 : -6); q.y = top(q.x, q.z) + 0.3; const e = Math.hypot(q.x - a.x, q.z - a.z); if (e < d) { d = e; best = q; } } const to = best ?? V(a.x + Math.sin(f) * 26, SEA - 0.8, a.z + Math.cos(f) * 26); this.joy = 3; this.mode = 'rest'; this.idle = 9; this.k.title('WHEEEE!'); this.k.cam.kick(0.08, 0.4); P.seat = null; P.orient = null;
    this.fling(to, best ? 9 + d * 0.13 : 9, best ? 1.6 + d * 0.012 : 1.7, best ? 3 : 2, () => { if (!best) this.splash(to.x, to.z, 1.3); else this.k.fx.dust(to, 1.2); if (this.find('colslide')) { this.k.pay(5); this.k.ui.toast('🦕 The longest slide in the world! +5 coins', 4); } return null; });
  }

  // ---------- every frame ----------
  /** she walks to a place by herself; true when she is there */
  private walkTo(x: number, z: number, yaw: number | null, fast: number, dt: number) {
    const dx = x - this.p.x, dz = z - this.p.z, d = Math.hypot(dx, dz); if (d < 2.5) { this.v += (0 - this.v) * Math.min(1, dt * 2); if (d > 0.05) { this.p.x += dx * Math.min(1, dt * 1.5); this.p.z += dz * Math.min(1, dt * 1.5); } if (yaw == null) return true; this.yaw = turn(this.yaw, yaw, dt * 1.1); return Math.abs(Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw))) < 0.06; }
    // the coast in between: feel a way round it
    const want = Math.atan2(dx, dz); let a = want; for (let i = 0; i < 12; i++) { const o = Math.ceil(i / 2) * 0.28 * (i % 2 ? 1 : -1) * this.side; if ([10, 24, 40].every((m) => m > d || room(this.p.x + Math.sin(want + o) * m, this.p.z + Math.cos(want + o) * m) > 0)) { a = want + o; if (o) this.side = Math.sign(i % 2 ? 1 : -1) * this.side; break; } } this.yaw = turn(this.yaw, a, dt * 0.9); this.v += (fast * (Math.abs(Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw))) > 0.8 ? 0.35 : 1) - this.v) * Math.min(1, dt); this.p.x += Math.sin(this.yaw) * this.v * dt; this.p.z += Math.cos(this.yaw) * this.v * dt; return false;
  }
  private side = 1;
  update(dt: number, kid: THREE.Vector3) {
    this.near = Math.hypot(kid.x - this.p.x, kid.z - this.p.z); if (this.near > 700) return; this.t += dt; const t = this.t; this.roarT = Math.max(0, this.roarT - dt); this.joy = Math.max(0, this.joy - dt);
    if (this.mode === 'come') { const b = this.berth(this.horn), far = Math.hypot(b.x - this.p.x, b.z - this.p.z); if (this.walkTo(b.x, b.z, b.yaw, far > 60 ? 26 : 13, dt)) { this.mode = 'wait'; this.waitT = 0; this.wantLow = b.low; } }
    else if (this.mode === 'wait') { this.v = 0; this.waitT += dt; if (this.waitT > 45 || Math.hypot(kid.x - this.land.horns[this.horn].x, kid.z - this.land.horns[this.horn].z) > 90) { this.mode = 'rest'; this.wantLow = 0; this.idle = 6; } }
    else if (this.mode === 'rest') { this.wantLow = 0; if (this.goal) { if (this.walkTo(this.goal[0], this.goal[1], null, 6, dt)) { this.goal = null; this.idle = 25 + Math.random() * 25; } } else { this.v += (0 - this.v) * Math.min(1, dt); this.idle -= dt; if (this.idle < 0) this.goal = pick(SPOTS); } }
    if (this.rearT > 0) { const was = this.rearT; this.rearT = Math.max(0, was - dt); const u = 1.5 - this.rearT; this.rear = u < 0.9 ? ss(0, 0.9, u) : Math.max(0, 1 - ((u - 0.9) / 0.24) ** 2); if (was > 0.36 && this.rearT <= 0.36) this.stamp(); } else this.rear = 0;
    this.low += clamp(this.wantLow - this.low, -dt * 0.34, dt * 0.34); const y = this.deep(this.p.x, this.p.z); this.p.y += (y - this.p.y) * Math.min(1, dt * 1.5); const w = Math.abs(this.v) / 24; this.beat += w * dt; const look = this.mode === 'rest' && this.near < 200 ? clamp(Math.atan2(Math.sin(Math.atan2(kid.x - this.p.x, kid.z - this.p.z) - this.yaw), Math.cos(Math.atan2(kid.x - this.p.x, kid.z - this.p.z) - this.yaw)), -1, 1) : 0;
    this.place(dt, { walk: w, low: this.low, yaw: look, up: this.mode === 'rest' ? -0.3 + Math.sin(t * 0.3) * 0.3 : this.roarT > 0 ? 0.5 : 0, mouth: this.roarT > 0 ? 1 : 0, roar: this.roarT > 0 ? 1 : 0, happy: this.joy > 0 ? 0.25 : 0 });
    // every foot that comes down shakes the ground and throws up water
    const s = Math.floor(this.beat * 2); if (s !== this.stepWas && w > 0.12) { this.stepWas = s; const q = s % 2 ? 1 : -1, x = this.p.x + Math.sin(this.yaw) * 7 + Math.cos(this.yaw) * q * 4.4, z = this.p.z + Math.cos(this.yaw) * 7 - Math.sin(this.yaw) * q * 4.4; if (this.near < 260) { this.splash(x, z, 1.5); const f = this.mode === 'ride' ? 0.05 : 0.16 * clamp(1 - this.near / 170, 0, 1); if (f > 0.01) this.k.cam.kick(f, 0.35); } }
    if (this.p.y + 17 > SEA && this.near < 200 && w > 0.1 && Math.random() < dt * 30) { const a = Math.random() * TAU; this.k.sp.burst(this.a.set(this.p.x + Math.sin(a) * 9, SEA + 0.2, this.p.z + Math.cos(a) * 9), 3, [0xffffff, 0xd8f4ff], 2.5, 0.2, -6); }
    // little flyers circle round her
    const n = this.birds.map(() => 0); for (let i = 0; i < 10; i++) { const a = t * (0.3 + (i % 3) * 0.06) + i * 0.7, r = 13 + (i % 4) * 5, k = Math.floor(t * 5 + i * 1.3) % this.birds.length, bx = this.p.x + Math.sin(this.yaw) * 8 + Math.sin(a) * r, bz = this.p.z + Math.cos(this.yaw) * 8 + Math.cos(a) * r; this.birds[k].set(n[k]++, bx, this.p.y + 31 + (i % 4) * 3 + Math.sin(t * 0.7 + i) * 2, bz, 0, a + PI / 2, -0.35); } this.birds.forEach((f, i) => { f.mesh.count = n[i]; f.done(); });
  }
  /** a wave runs out from her feet */
  private stamp() { this.k.title('BOOM!'); this.k.cam.kick(0.35, 0.8); const fx = this.p.x + Math.sin(this.yaw) * 9, fz = this.p.z + Math.cos(this.yaw) * 9; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; this.splash(fx + Math.sin(a) * 9, fz + Math.cos(a) * 9, 1.2); } for (let i = 0; i < 5; i++) this.k.sp.firework(this.a.set(fx + rr(-16, 16), SEA + 14 + i * 2, fz + rr(-16, 16))); if (this.near < 60 && this.mode === 'ride') say(pick(['Ha! That felt good!', 'Boom! Hello, fishes!']), WHO.v); }
}
