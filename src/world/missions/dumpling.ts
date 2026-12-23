// Dumpling, the giant baby of mission 7: one of the giants (isles/giant/folk.ts) with a body that can
// sit on the ground, crawl, stand on wobbly legs and lie on its back, hands that reach for a place in
// the world (`hands`), and a face for every mood. He is only one year old and as tall as a house.
import * as THREE from 'three';
import { decoMat } from '../year/deco';
import { Mold, PI, TAU, V } from '../tales/stage';
import { Giant, type GiantPose } from '../isles/giant/folk';
import type { VoiceStyle } from '../../audio/voice';

export type BabyMode = 'sit' | 'crawl' | 'stand' | 'back';
export const BABY_VOICE: VoiceStyle = { who: 'baby', pitch: 1.25, rate: 0.72 };
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), DOWN = V(0, -1, 0), MODES: BabyMode[] = ['sit', 'crawl', 'stand', 'back'];
type Rot = [number, number, number];
/** where every bone points in the poses of his own: x, y, z; the right side is the mirror of the left */
const POSE: Record<Exclude<BabyMode, 'stand'>, { hip: Rot; chest: Rot; head: Rot; leg: Rot; shin: Rot; foot: Rot; arm: Rot; fore: Rot; hand: Rot; y: number }> = {
  sit: { hip: [-0.06, 0, 0], chest: [0.12, 0, 0], head: [0.02, 0, 0], leg: [-1.62, 0, 0.5], shin: [0.42, 0, -0.25], foot: [0.1, 0, 0], arm: [-0.55, 0, 0.3], fore: [-0.75, 0, 0], hand: [0, 0, 0], y: 1.12 },
  crawl: { hip: [1.12, 0, 0], chest: [0.1, 0, 0], head: [-1.0, 0, 0], leg: [-1.12, 0, 0.16], shin: [1.5, 0, 0], foot: [1.0, 0, 0], arm: [-1.3, 0, 0.2], fore: [-0.5, 0, 0], hand: [-1.3, 0, 0], y: 2.0 },
  back: { hip: [-1.5, 0, 0], chest: [0.12, 0, 0], head: [0.24, 0, 0], leg: [-1.15, 0, 0.42], shin: [0.9, 0, 0], foot: [0.1, 0, 0], arm: [-0.9, 0, 0.6], fore: [-0.9, 0, 0], hand: [0, 0, 0], y: 1.5 },
};

export class Dumpling {
  readonly m: Giant; readonly g: THREE.Group; readonly at = V(); yaw = 0; mode: BabyMode = 'sit'; speed = 5.5; path: THREE.Vector3[] = [];
  /** where his hands reach to, in the world; null: they do what they like */ readonly hands: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null];
  /** what he looks at */ see: THREE.Vector3 | null = null;
  /** 0..1 each */ cry = 0; happy = 0; wow = 0; sleep = 0; cover = 0; clap = 0; /** he babbles for so many seconds */ talk = 0; /** he sucks on something: the mouth stays shut */ suck = 0; open = 0; roll = 0; /** he bends forward to reach something on the ground */ lean = 0; private leanK = 0;
  /** his dummy is in his mouth */ readonly dummy: THREE.Mesh; readonly curl: THREE.Mesh; readonly nappy: THREE.Mesh; /** the ground under him */ floor: (x: number, z: number) => number = () => 0; /** in deep water, or in somebody's arms: how high he floats */ swim: number | null = null; /** he paddles while he floats */ paddle = true; /** the cradle rocks him from side to side, round a point so high above him */ tilt: { a: number; up: number } | null = null;
  private w: Record<BabyMode, number> = { sit: 1, crawl: 0, stand: 0, back: 0 }; private step = 0; private ik = [0, 0]; private go = 0; private was: [THREE.Vector3, THREE.Vector3] = [V(), V()]; private t = 0; private look = [0, 0]; private went: (() => void) | null = null; private mood = { cry: 0, happy: 0, wow: 0, cover: 0, sleep: 0, clap: 0 };
  constructor() {
    const L = { skin: 0xf6bd94, shirt: 0x8fd6f2, shirt2: 0xfdf6df, pattern: 'dots' as const, pants: 0x8fd6f2, shoe: 0xf6bd94, hair: 0xe87a2c, eye: 0x3f8f4a, size: 1, fat: 1.3, do: 'none' as const, bib: true, shorts: true, bare: true, freckles: true, kid: true, eyes: 1.3 };
    this.m = new Giant(L); this.g = this.m.g; const B = this.m.bones; B.head.scale.setScalar(1.26); const put = (b: THREE.Object3D, q: Mold, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(q.geo(), decoMat()); o.position.set(x, y, z); o.castShadow = true; o.userData.noCollide = o.userData.noHide = true; b.add(o); return o; };
    // the one curl he has, and a bow of soft baby hair round it
    { const q = new Mold(), p: [number, number, number][] = []; for (let i = 0; i <= 26; i++) { const u = i / 26, a = u * TAU * 1.35, r = 0.62 * (1 - u * 0.72); p.push([Math.sin(a) * r * 0.95, 0.1 + u * 0.5 + (1 - Math.cos(a)) * r * 0.55, 0.25 + u * 0.28]); } q.tube(p, 0.17, 0xe87a2c, { n: 40, seg: 9 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; q.ball(0.24, i % 2 ? 0xe87a2c : 0xd66a20, Math.sin(a) * 0.3, 0.02, Math.cos(a) * 0.3 + 0.1, { sy: 0.7, seg: 12 }); } this.curl = put(B.flop, q, 0, 0.1, 0.1); }
    // nappy with a safety pin
    { const q = new Mold(); q.ball(2.16, 0xd4d6d0, 0, -0.22, 0.02, { sy: 0.56, sz: 0.93, seg: 40 }).tor(2.0, 0.17, 0xbfc4c0, 0, 0.42, 0.03, { rx: PI / 2, n: 50, seg: 9 }).tube([[-0.5, 0, 0], [0, 0.12, 0.08], [0.5, 0, 0]], 0.06, 0xffc93a, { n: 12, seg: 7 }); this.nappy = put(B.hip, q); const pin = new Mold(); pin.tube([[-0.5, 0.02, 0], [0, 0.1, 0.1], [0.5, 0.02, 0]], 0.06, 0xffc93a, { n: 14, seg: 7 }).tube([[-0.5, -0.12, 0], [0, -0.06, 0.1], [0.5, -0.12, 0]], 0.05, 0xc9ced8, { n: 14, seg: 7 }).ball(0.17, 0xff6a8a, 0.52, -0.05, 0).ball(0.11, 0xffc93a, -0.52, -0.05, 0); put(B.hip, pin, 0, -0.2, 2.06); }
    // the dummy
    { const q = new Mold(); q.cyl(0.62, 0.62, 0.12, 0xff6fa8, 0, 0, 0, { rx: PI / 2, seg: 30 }).tor(0.62, 0.07, 0xffa8cc, 0, 0, 0, { n: 34 }).cyl(0.26, 0.26, 0.2, 0xffd23f, 0, 0, 0.12, { rx: PI / 2, seg: 22 }).tor(0.34, 0.075, 0xffd23f, 0, -0.26, 0.26, { n: 26, rx: 0.25 }); this.dummy = put(B.head, q, 0, -0.62, 1.66); this.dummy.rotation.x = 0.16; }
    this.g.traverse((o) => { o.userData.noCollide = o.userData.noHide = true; o.frustumCulled = false; }); this.g.visible = false;
  }
  /** nothing in his hands, nothing on his mind */ calm() { this.hands[0] = this.hands[1] = this.see = this.swim = this.tilt = null; this.paddle = true; this.path = []; this.went = null; this.cry = this.happy = this.wow = this.sleep = this.cover = this.clap = this.talk = this.suck = this.open = this.roll = this.lean = 0; this.dummy.visible = true; return this; }
  put(x: number, y: number, z: number, yaw: number, mode?: BabyMode) { this.at.set(x, y, z); this.yaw = yaw; this.path = []; this.go = 0; if (mode) { this.mode = mode; for (const q of MODES) this.w[q] = q === mode ? 1 : 0; } this.g.visible = true; this.update(0.0001); return this; }
  /** crawls there; true when he is there */
  to(pts: THREE.Vector3[], speed = 5.5) { this.path = pts.map((q) => q.clone()); this.speed = speed; if (this.mode === 'sit' || this.mode === 'back') this.mode = 'crawl'; return new Promise<void>((r) => { this.went = r; }); }
  get moving() { return this.go > 0.4; }
  /** the top of the head, where somebody small can sit */ crown(o = V()) { return this.m.on('head', 0, 1.78, -0.12, o); }
  /** just in front of the mouth */ mouth(o = V()) { return this.m.on('head', 0, -0.55, 2.2, o); } nose(o = V()) { return this.m.on('head', 0, -0.05, 1.95, o); } eye(s: number, o = V()) { return this.m.on('head', s * 0.62, 0.2, 1.62, o); }
  palm(i: 0 | 1, o = V()) { return this.m.hand(i, o); }
  /** how far something is from the middle of his body */ near(p: THREE.Vector3) { return Math.hypot(p.x - this.at.x, p.z - this.at.z); }

  update(dt: number) {
    if (!this.g.visible) return; this.t += dt; const t = this.t, B = this.m.bones, M = this.mood, e = (r: number) => Math.min(1, dt * r); for (const k of ['cry', 'happy', 'wow', 'cover', 'sleep', 'clap'] as const) M[k] += (this[k] - M[k]) * e(7); this.talk = Math.max(0, this.talk - dt); this.leanK += (this.lean - this.leanK) * e(6);
    // on his way
    let v = 0; if (this.path.length) { const q = this.path[0], dx = q.x - this.at.x, dz = q.z - this.at.z, d = Math.hypot(dx, dz), o = Math.atan2(Math.sin(Math.atan2(dx, dz) - this.yaw), Math.cos(Math.atan2(dx, dz) - this.yaw)); this.yaw += o * e(3.4); v = this.speed * Math.max(0.12, Math.cos(o)); const s = Math.min(d, v * dt); this.at.x += dx / (d || 1) * s; this.at.z += dz / (d || 1) * s; if (d < 0.35 + v * dt) { this.path.shift(); if (!this.path.length) { const w = this.went; this.went = null; w?.(); } } }
    this.go += (v - this.go) * e(6); if (this.swim == null) this.at.y += (this.floor(this.at.x, this.at.z) - this.at.y) * Math.min(1, dt * 9 + (dt < 0.001 ? 1 : 0)); else this.at.y = this.swim;
    let sum = 0; for (const q of MODES) { this.w[q] += ((q === this.mode ? 1 : 0) - this.w[q]) * e(4.2); sum += this.w[q]; } this.step += dt * this.go * (this.mode === 'stand' ? 1.05 : 0.78);
    this.g.position.copy(this.at); this.g.rotation.set(0, this.yaw, 0); if (this.tilt) { const { a, up } = this.tilt; this.g.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a)); this.g.position.add(V(0, -up, 0).applyQuaternion(this.g.quaternion)).add(V(0, up, 0)); }
    // where to look: worked out from the last frame's head
    let ly = Math.sin(t * 0.5) * 0.22, lp = Math.sin(t * 0.37) * 0.06; if (this.see) { const h = B.head.getWorldPosition(V()), dx = this.see.x - h.x, dz = this.see.z - h.z; ly = cl(Math.atan2(Math.sin(Math.atan2(dx, dz) - this.yaw), Math.cos(Math.atan2(dx, dz) - this.yaw)), -1.2, 1.2); lp = cl(-Math.atan2(this.see.y - h.y, Math.hypot(dx, dz)), -0.75, 0.75); } this.look[0] += (ly - this.look[0]) * e(5); this.look[1] += (lp - this.look[1]) * e(5);
    const p: GiantPose = { walk: this.mode === 'stand' ? this.go * 0.62 : 0, talk: this.talk > 0, happy: Math.max(M.happy, M.clap), wow: Math.max(M.wow, M.cry * 1.1) > 0.05 ? Math.max(M.wow, M.cry * 1.1) : 0, sleep: M.sleep > 0.5 ? 1 : 0, pitch: 0 }; this.m.pose(dt, p);
    // the poses of his own over it
    const q = new THREE.Quaternion(), ev = new THREE.Euler(0, 0, 0, 'YXZ'); let y = B.hip.position.y * this.w.stand, k = this.w.stand / sum; const own = (['sit', 'crawl', 'back'] as const).map((n) => [POSE[n], this.w[n] / sum, n] as const), all: [THREE.Bone, 'hip' | 'chest' | 'head' | 'leg' | 'shin' | 'foot' | 'arm' | 'fore' | 'hand', number][] = [[B.hip, 'hip', 0], [B.chest, 'chest', 0], [B.head, 'head', 0]]; for (const i of [0, 1]) for (const n of ['leg', 'shin', 'foot', 'arm', 'fore', 'hand'] as const) all.push([B[`${n}${i as 0 | 1}`], n, i ? 1 : -1]);
    for (const [P, w] of own) y += P.y * w * sum; B.hip.position.y = y / sum + (this.swim != null && this.paddle ? Math.sin(t * 5) * 0.12 : 0) - Math.abs(Math.sin(t * 6)) * 0 + M.clap * Math.abs(Math.sin(t * 7)) * 0.18;
    const a = this.step, amt = cl(this.go / 3), br = Math.sin(t * 1.4) * 0.03; for (const [b, n, s] of all) {
      let x = b.rotation.x * k, yy = b.rotation.y * k, z = b.rotation.z * k; for (const [P, w, mode] of own) { if (w < 0.001) continue; const r = P[n]; let rx = r[0], ry = s ? r[1] * s : r[1], rz = s ? r[2] * s : r[2]; const i = s > 0 ? 1 : 0, ph = a + i * PI;
        if (mode === 'crawl') { if (n === 'leg') rx += Math.sin(ph) * 0.42 * amt; if (n === 'hip') { rz += Math.sin(a) * 0.07 * amt; ry += Math.sin(a) * 0.09 * amt; } if (this.swim != null) { if (n === 'leg') rx = -0.35 + Math.sin(t * 9 + i * PI) * 0.4; if (n === 'shin') rx = 0.5 + Math.sin(t * 9 + i * PI + 1) * 0.3; } }
        if (mode === 'sit' && n === 'leg') rx += Math.sin(t * 5 + i * 2) * 0.13 * Math.max(M.happy, M.cry); if (mode === 'sit' && n === 'chest') { rx += br; rz += Math.sin(t * 1.3) * 0.03; } if (mode === 'back') { if (n === 'leg') rx += Math.sin(t * 2.6 + i * 2.2) * 0.3 * (1 - M.sleep); if (n === 'arm') rx += Math.sin(t * 2.1 + i * 2.6) * 0.3 * (1 - M.sleep); if (n === 'chest') rx += br * 1.6; }
        x += rx * w; yy += ry * w; z += rz * w; }
      if (n === 'head') { const hw = 1 - this.w.back / sum; yy += this.look[0] * 0.8 * hw; x += this.look[1] * hw + M.cry * -0.28; z += this.roll + Math.sin(t * 8) * 0.05 * M.cry; } if (n === 'chest') { yy += this.look[0] * 0.18; x += this.leanK * 0.55; } if (n === 'hip') x += this.leanK * 0.22;
      if (n === 'arm' && this.mode === 'stand') { z += s * 0.55; x -= 0.35; } // arms out: he is new to this
      b.rotation.set(x, yy, z); }
    if (this.mode === 'stand') { B.hip.rotation.z += Math.sin(this.step) * 0.12 * amt; B.hip.rotation.x += 0.08 * Math.sin(t * 2.2); }
    B.leg0.scale.setScalar(0.94); B.leg1.scale.setScalar(0.94);
    // ---- the hands: to a place in the world, together in front (clap), over the eyes, or on the ground while he crawls
    B.hip.updateWorldMatrix(true, false); B.chest.updateWorldMatrix(false, false); const inv = B.chest.matrixWorld.clone().invert(), la = this.m.R.arm0.y - this.m.R.fore0.y, lf = this.m.R.fore0.y - this.m.R.hand0.y + 0.72;
    for (const i of [0, 1] as const) {
      const s = i ? 1 : -1; let T: THREE.Vector3 | null = this.hands[i], want = T ? 1 : 0, local = false; const c = V();
      if (!T && M.cover > 0.05) { this.m.on('head', s * 0.5, 0.18, 2.0, c); T = c; want = M.cover; }
      else if (!T && M.clap > 0.05) { const f = Math.abs(Math.sin(t * 7)) * 0.9 + 0.1; this.m.on('chest', s * f, 1.1, 3.1, c); T = c; want = M.clap; }
      else if (!T && this.w.crawl > 0.3) { const ph = a + (1 - i) * PI, f = this.swim != null ? t * 7 + i * PI : ph; c.set(s * 1.75, this.swim != null ? 0.6 + Math.cos(f) * 0.7 : 0.38 + Math.max(0, Math.cos(f)) * 0.75 * amt, 3.35 + Math.sin(f) * (this.swim != null ? 1.1 : 1.15 * amt)); this.g.localToWorld(c); T = c; want = this.w.crawl; local = true; }
      this.ik[i] += (want - this.ik[i]) * e(local ? 14 : 6); const o = this.was[i]; if (T) { if (this.ik[i] < 0.06 && !local) this.palm(i, o); const l = local || dt < 0.001 ? 1 : e(16); o.lerp(T, l); } if (this.ik[i] < 0.02) continue;
      const arm = B[`arm${i}`], fore = B[`fore${i}`], d = o.clone().applyMatrix4(inv).sub(arm.position), len = cl(d.length(), 1.0, la + lf - 0.02), cos = cl((len * len - la * la - lf * lf) / (2 * la * lf), -1, 1), be = Math.acos(cos), ga = Math.atan2(lf * Math.sin(be), la + lf * Math.cos(be)); d.normalize(); q.setFromUnitVectors(DOWN, d); q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), ga)); arm.quaternion.slerp(q, this.ik[i]); q.setFromEuler(ev.set(-be, 0, 0)); fore.quaternion.slerp(q, this.ik[i]);
    }
    // ---- the face
    const Mo = B.mouth, frown = M.cry > 0.3 ? 1 : 0; Mo.rotation.z = frown * PI; Mo.position.y = this.m.R.mouth.y - this.m.R.head.y - frown * 0.22; if (this.suck || this.dummy.visible && !this.talk && M.cry < 0.1) Mo.scale.y = 0.05; if (this.open) Mo.scale.y += (this.open * 1.25 - Mo.scale.y) * 1; if (M.cry > 0.1) Mo.scale.set(1.12, 0.75 + 0.45 * Math.abs(Math.sin(t * 6)), 1);
    if (M.cry > 0.3) { B.lids.rotation.x = -1.05 + 1.05; B.brow.position.y -= 0.14; } this.dummy.position.z = 1.66 + (this.dummy.visible ? Math.sin(t * 9) * 0.05 * (1 - M.sleep * 0.6) : 0); this.curl.rotation.z = Math.sin(t * 3.1) * 0.05 - this.look[0] * 0.1 + Math.sin(a) * 0.12 * amt; this.curl.rotation.x = Math.sin(t * 2.3) * 0.05;
  }
}
