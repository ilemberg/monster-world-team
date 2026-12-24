// The robot copies of mission 11. Each looks like the child does right now: the same hair, the same clothes,
// the same hat. Only the arms are of metal, there is a light on the head, a screen on the chest, and in the
// back, where the backpack should be, a golden key turns. `copyRig` is one who can act, `copyShape` one in a
// fixed pose, for the crowds. Coppy, the machine who makes them, is here too.
import * as THREE from 'three';
import { bakeObject, Flock } from '../../actors/bake';
import { dressKid, undress, type Wear } from '../../actors/look';
import { decoMat } from '../year/deco';
import { Mold } from '../year/shapes';
import type { Pose, Rig } from '../tales/stage';
// @ts-ignore preview code is plain JS
import { poseKid } from '../v2/actors.js';

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, clamp = THREE.MathUtils.clamp;
/** what the child wears now (saga.ts says it) */ let source: () => Wear = () => ({}); export const copyOf = (f: () => Wear) => { source = f; };
export const wearNow = () => source();
export const CYAN = 0x4fe3ff, METAL = 0x9aa6bc, GOLD = 0xffc928;
const metal = new THREE.MeshStandardMaterial({ color: 0x8f9bb2, roughness: 0.38, metalness: 0.35 });
const geos = new Map<string, THREE.BufferGeometry>(), once = (k: string, f: () => Mold) => { let g = geos.get(k); if (!g) geos.set(k, g = f().geo()); return g; };
const put = (g: THREE.BufferGeometry, p: THREE.Object3D, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, decoMat()); m.position.set(x, y, z); m.castShadow = true; m.userData.noCollide = true; p.add(m); return m; };

/** the key in the back: a round golden handle on a stick, like on a wind-up toy */
export const keyShape = (g = 0.25) => { const q = new Mold(), c = GOLD; q.cyl(0.055, 0.055, 0.34, 0xb98a1c, 0, 0, -0.14, { rx: PI / 2, seg: 12, g }).cyl(0.1, 0.12, 0.08, METAL, 0, 0, 0.02, { rx: PI / 2, seg: 14 }); for (const s of [-1, 1]) q.tor(0.16, 0.06, c, s * 0.2, 0, -0.33, { n: 22, g }); q.ball(0.09, c, 0, 0, -0.33, { seg: 12, g }); return q; };
const antenna = () => { const q = new Mold(); q.cyl(0.1, 0.14, 0.08, METAL, 0, 0, 0, { seg: 14 }); q.tube(Array.from({ length: 14 }, (_, i) => [sin(i * 1.5) * 0.045, 0.04 + i * 0.022, cos(i * 1.5) * 0.045]), 0.014, 0xc3ccdb, { n: 40, seg: 5 }); return q; };
const ears = () => { const q = new Mold(); for (const s of [-1, 1]) q.cyl(0.13, 0.15, 0.1, METAL, s * 0.49, -0.03, 0, { rz: PI / 2, seg: 16 }).cyl(0.075, 0.075, 0.14, CYAN, s * 0.5, -0.03, 0, { rz: PI / 2, seg: 12, g: 0.9 }); return q; };
const chest = () => { const q = new Mold(); q.box(0.34, 0.27, 0.06, METAL, 0, 0, 0).box(0.27, 0.2, 0.03, 0x10283c, 0, 0, 0.026).box(0.2, 0.03, 0.02, CYAN, 0, -0.055, 0.042, { g: 1.1 }); for (const s of [-1, 1]) q.box(0.045, 0.06, 0.02, CYAN, s * 0.055, 0.03, 0.042, { g: 1.1 }).ball(0.022, GOLD, s * 0.145, 0.108, 0.034, { seg: 7 }).ball(0.022, GOLD, s * 0.145, -0.108, 0.034, { seg: 7 }); return q; };

export interface Robot { kid: any; key: THREE.Mesh; bulb: THREE.Mesh; /** the hand that comes off */ hand: THREE.Object3D }
/** The child as a robot, dressed in `w`. */
export function robotKid(w: Wear = source()): Robot {
  const kid = dressKid(w), skin = (kid.head.children[0] as THREE.Mesh).material; kid.g.scale.setScalar(1); kid.pack.visible = false;
  for (const p of kid.arms) (p as THREE.Object3D).traverse((o: THREE.Object3D) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === skin) m.material = metal; });
  for (const c of kid.torso.children) { const m = c as THREE.Mesh; if (m.isMesh && m.geometry.type === 'TorusGeometry' && abs(m.position.x) > 0.1) m.visible = false; } // the straps of the backpack
  const key = put(once('key', () => keyShape()), kid.torso, 0, 0.36, -0.25), bulb = put(once('bulb', () => new Mold().ball(0.085, 0xff5c7a, 0, 0, 0, { seg: 14, g: 1.3 })), kid.head, 0, 0.9, 0); key.scale.setScalar(1.25); put(once('ant', antenna), kid.head, 0, 0.49, 0); put(once('ears', ears), kid.head); put(once('chest', chest), kid.torso, 0, 0.36, 0.225);
  return { kid, key, bulb, hand: kid.elbows[1] };
}
/** give back what `robotKid` took; what the copies share stays */
export function scrap(r: Robot) { r.kid.g.removeFromParent(); const l: THREE.Object3D[] = []; r.kid.g.traverse((o: THREE.Object3D) => { const m = o as THREE.Mesh; if (m.isMesh && [...geos.values()].includes(m.geometry)) l.push(m); }); for (const m of l) m.removeFromParent(); undress(r.kid); }

/** How a copy stands: the words a monster knows (`cheer`, `talk`, `walk`), and `duck`, `arms` = [left, right] from 0 (down) to 1 (straight up), `out` = arms to the sides, `side` = a step to the left (-1) or right (1), `off` = one hand is missing. */
export function poseCopy(r: Robot, t: number, p: Pose) {
  const k = r.kid, tick = Math.round(t * 7) / 7, w = p.walk ? 1 : 0, duck = (p.duck as number) ?? 0, arms = p.arms as number[] | undefined, out = (p.out as number) ?? 0, side = (p.side as number) ?? 0, c = p.cheer ?? 0;
  poseKid(k, t, { walk: w, phase: (p.step ?? 0) * 1.35, hop: (p.hop ?? 0) + c * abs(sin(t * 7)) * 0.3, cheer: c, emo: p.emo ?? 'happy', talk: p.talk ?? 0, tilt: (p.tilt ?? 0) - side * 0.14 });
  k.head.rotation.y = sin(tick * 1.1 + 1) * 0.28 * (1 - Math.min(1, duck + c + abs(side) + w)) + side * 0.35; k.head.rotation.z = (Math.round(sin(t * 0.9 + 2) * 2) / 2) * 0.09 + ((p.nod as number) ?? 0); // the head moves in small steps, like a clock
  if (duck) { for (let i = 0; i < 2; i++) { k.legs[i].rotation.x = -1.25 * duck; k.knees[i].rotation.x = 2.1 * duck; k.legs[i].rotation.z = (i ? 1 : -1) * 0.25 * duck; } k.inner.position.y -= 0.46 * duck; k.torso.rotation.x += 0.35 * duck; }
  if (arms) for (let i = 0; i < 2; i++) { const a = arms[i]; k.arms[i].rotation.set(0, 0, (i ? 1 : -1) * (0.15 + a * 2.75)); k.elbows[i].rotation.set(0, 0, (i ? 1 : -1) * a * 0.12); }
  if (out) for (let i = 0; i < 2; i++) { k.arms[i].rotation.set(0, 0, (i ? 1 : -1) * (0.15 + out * 1.4)); k.elbows[i].rotation.set(0, 0, 0); }
  if (p.push) { k.torso.rotation.x += 0.28; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; k.arms[i].rotation.set(-1.75, 0, -s * 0.05); k.elbows[i].rotation.set(0, 0, 0); k.legs[i].rotation.x = i ? 0.5 : -0.35; k.knees[i].rotation.x = i ? 0.1 : 0.5; } }
  if (p.sit) { for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; k.legs[i].rotation.set(-1.45, 0, s * 0.1); k.knees[i].rotation.x = 0.25; k.arms[i].rotation.set(-1.15 - c * 1.6, 0, s * (c ? 0.4 : -0.12)); k.elbows[i].rotation.set(-0.35, 0, 0); } k.inner.position.y -= 0.87; }
  if (side) { const i = side > 0 ? 1 : 0; k.arms[i].rotation.set(0, 0, (i ? 1 : -1) * (0.15 + abs(side) * 1.5)); k.elbows[i].rotation.set(0, 0, 0); k.legs[i].rotation.z = (i ? 1 : -1) * 0.5 * abs(side); k.inner.position.x = side * 0.18; }
  if (p.point) { k.arms[1].rotation.set(-1.5 * p.point, 0, 0.1); k.elbows[1].rotation.set(0, 0, 0); } if (p.waveR) { k.arms[1].rotation.set(0, 0, 0.15 + p.waveR * 2.5); k.elbows[1].rotation.set(0, 0, sin(t * 10) * 0.5 * p.waveR); }
  r.hand.visible = !p.off; r.key.rotation.z = p.stop ? 0.5 : -t * (w ? 5 : 2.2); r.bulb.position.set(sin(t * 6) * 0.02 * (1 + w * 2), 0.88 + sin(t * 9) * 0.012, 0);
}
/** The child itself, bent like a copy: `duck` 0..1, `side` -1..1 (its own left is -1). */
export function bendKid(k: any, duck: number, side: number) {
  if (duck) { for (let i = 0; i < 2; i++) { k.legs[i].rotation.x = -1.25 * duck; k.knees[i].rotation.x = 2.1 * duck; k.legs[i].rotation.z = (i ? 1 : -1) * 0.25 * duck; } k.inner.position.y -= 0.46 * duck; k.torso.rotation.x += 0.35 * duck; }
  if (side) { const i = side > 0 ? 1 : 0; k.arms[i].rotation.set(0, 0, (i ? 1 : -1) * (0.15 + abs(side) * 1.5)); k.elbows[i].rotation.set(0, 0, 0); k.legs[i].rotation.z = (i ? 1 : -1) * 0.5 * abs(side); }
}
/** One copy who can act. It changes its clothes when the child does; `own` = it has clothes of its own. */
export interface CopyRig extends Rig { robot(): Robot; own: Wear | null; /** things a story puts on it: they turn and hop with the body */ extra: THREE.Group }
export function copyRig(seed = 1): CopyRig {
  const g = new THREE.Group(), extra = new THREE.Group(); let r: Robot | null = null, last: Wear | null = null;
  const o: CopyRig = { g, top: 1.95, size: 0.5, seed, own: null, extra, robot: () => r!, pose(t, p) { const w = o.own ?? source(); if (w !== last) { last = w; if (r) { extra.removeFromParent(); scrap(r); } r = robotKid(w); r.kid.g.traverse((q: THREE.Object3D) => { q.userData.noCollide = true; }); g.add(r.kid.g); r.kid.inner.add(extra); } poseCopy(r!, t + seed * 0.7, p); const s = p.squash ?? 0; r!.kid.g.scale.set(1 + s * 0.4, 1 - s * 0.6, 1 + s * 0.4); } };
  return o;
}
/** Two as the child made it: `code` is a shirt, a hat and a name, or nothing yet */
export function dressTwo(a: { name: string; rig: Rig }, code?: string) { const [shirt, hat, name] = (code ?? '').split('|'), r = a.rig as CopyRig; a.name = name || 'Two'; r.own = shirt || hat ? { ...source(), suit: undefined, glasses: undefined, back: undefined, shirt: shirt || undefined, hat: hat || undefined } : null; }
/** A copy in one pose as a single shape, for a crowd. */
export function copyShape(p: Pose = {}, w: Wear = source()) { const r = robotKid(w); poseCopy(r, 0.4, p); const g = bakeObject(r.kid.g); scrap(r); return g; }

/** Many copies who all know the same few poses: `begin`, `set(pose, ...)` for each one, then `done`, every frame. One draw
 *  call for each pose. A pose is made when its turn comes, one in a frame, so that nothing stops for them; `all()` = now (in the dark). */
export class Copies {
  readonly flocks: (Flock | null)[]; private n: number[];
  constructor(readonly parent: THREE.Object3D, private poses: Pose[], private most: number, private light = 20, private wear?: Wear) { this.flocks = poses.map(() => null); this.n = poses.map(() => 0); }
  private make(i: number, light = true) { const f = this.flocks[i] = new Flock(copyShape(this.poses[i], this.wear), this.most, this.parent); f.mesh.userData.noCollide = f.mesh.userData.noHide = true; if (light) f.light(this.light, 0.075); else this.plain = i; f.done(0); }
  /** the one whose simple shape for far away is still to be made (the frame after) */ private plain = -1;
  all() { this.flocks.forEach((f, i) => { if (!f) this.make(i); }); return this; }
  begin() { this.n.fill(0); if (this.plain >= 0) { this.flocks[this.plain]!.light(this.light, 0.075); this.plain = -1; return; } const i = this.flocks.indexOf(null); if (i >= 0) this.make(i, false); }
  set(pose: number, x: number, y: number, z: number, yaw: number, size = 1, squash = 0, pitch = 0, roll = 0) { const f = this.flocks[pose], i = this.n[pose]; if (!f || i >= f.n) return; f.set(i, x, y, z, pitch, yaw, roll, size, squash); this.n[pose]++; }
  /** the same, turned any way at all: on a loop, on the side of a wall */
  put(pose: number, p: THREE.Vector3, q: THREE.Quaternion, size = 1) { const f = this.flocks[pose], i = this.n[pose]; if (!f || i >= f.n) return; f.put(i, p, q, size); this.n[pose]++; }
  done() { this.flocks.forEach((f, i) => f?.done(this.n[i])); }
  free() { for (const f of this.flocks) f?.free(); }
}

// ---------- Coppy ----------
/** The copy machine: a warm grey box on two short legs, with a lid for a forehead, two big eyes, buttons for
 *  freckles and a drawer for a mouth, where the pictures come out. `lid` 0..1 = how far it is open (light comes out),
 *  `paper` 0..1 = a picture comes out of the mouth, `shy` = the lid is pulled down over the eyes. */
export function coppyRig(): Rig {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const part = (q: Mold, x = 0, y = 0, z = 0, p: THREE.Object3D = b) => put(q.geo(), p, x, y, z), W = 0xc9cfd6, D = 0x8792a8, M = 0x4fb7c9;
  const q = new Mold(); q.slab([[-0.78, 0], [0.78, 0], [0.84, 0.1], [0.84, 0.98], [0.72, 1.12], [-0.72, 1.12], [-0.84, 0.98], [-0.84, 0.1]], 1.15, W, 0, 0.36, 0, { bevel: 0.08 }).box(1.72, 0.16, 1.24, M, 0, 0.66, 0).box(1.2, 0.05, 0.05, D, 0, 0.92, 0.66); for (let i = 0; i < 4; i++) q.cyl(0.055, 0.055, 0.06, [0xff5c7a, 0xffc928, 0x7be36a, 0x5ab0ff][i], 0.46 + (i % 2) * 0.17, 1.12 - (i >> 1) * 0.15, 0.68, { rx: PI / 2, seg: 12, g: 0.5 }); for (const s of [-1, 1]) q.ball(0.11, 0xff9ec4, s * 0.62, 0.88, 0.62, { sz: 0.4, sy: 0.7, seg: 12, g: 0.25 }); part(q);
  part(new Mold().box(1.32, 0.03, 0.86, 0xd9fbff, 0, 0, 0, { g: 1.5 }), 0, 1.53, -0.02);
  const lid = new THREE.Group(); lid.position.set(0, 1.55, -0.56); b.add(lid); part(new Mold().slab([[-0.82, 0], [0.82, 0], [0.8, 0.16], [0.6, 0.24], [-0.6, 0.24], [-0.8, 0.16]], 1.1, M, 0, 0, 0.54, { bevel: 0.05 }).box(0.5, 0.07, 0.09, D, 0, 0.1, 1.14).ball(0.09, GOLD, 0, 0.34, 0.5, { seg: 12, g: 0.4 }), 0, 0, 0, lid);
  const face = new THREE.Group(); face.position.set(0, 1.24, 0.66); b.add(face); const f = new Mold(); for (const s of [-1, 1]) f.ball(0.2, 0xe9edf2, s * 0.26, 0, 0, { sz: 0.55, seg: 20, g: 0.25 }).ball(0.115, 0x1d2b52, s * 0.24, -0.01, 0.075, { sz: 0.5, seg: 16 }).ball(0.04, 0xffffff, s * 0.24 + 0.045, 0.045, 0.125, { seg: 8, g: 1 }).ball(0.022, 0xffffff, s * 0.24 - 0.035, -0.045, 0.125, { seg: 7, g: 1 }); part(f, 0, 0, 0, face); const lids = part((() => { const l = new Mold(); for (const s of [-1, 1]) l.ball(0.212, M, s * 0.26, 0, 0, { sz: 0.62, seg: 18 }); return l; })(), 0, 0, 0, face), brows = part((() => { const l = new Mold(); for (const s of [-1, 1]) l.box(0.24, 0.045, 0.05, D, s * 0.26, 0.26, 0.06, { rz: -s * 0.28 }); return l; })(), 0, 0, 0, face);
  const jaw = part(new Mold().box(0.86, 0.1, 0.5, D, 0, 0, 0).box(0.78, 0.05, 0.44, 0xff8fb0, 0, 0.05, 0, { g: 0.2 }), 0, 0.76, 0.5), paper = part(new Mold().box(0.6, 0.018, 0.5, 0xe9e6da, 0, 0, 0, { g: 0.25 }).box(0.42, 0.022, 0.32, 0x8fd8ff, 0, 0, 0, { g: 0.2 }).ball(0.09, 0xffd3b0, 0, 0.004, 0.02, { sy: 0.12, seg: 12 }), 0, 0.82, 0.5), tear = part(new Mold().ball(0.05, 0x7ccdf5, 0, 0, 0, { sy: 1.5, seg: 10, g: 0.5 }));
  const leg = (s: number) => part(new Mold().cyl(0.09, 0.09, 0.3, D, 0, -0.14, 0, { seg: 12 }).ball(0.17, 0xff7a4a, 0, -0.3, 0.07, { sy: 0.6, sz: 1.5, seg: 14 }), s * 0.42, 0.38, 0), ll = leg(-1), lr = leg(1), arm = (s: number) => part(new Mold().tube([[0, 0, 0], [s * 0.2, -0.12, 0.04], [s * 0.26, -0.36, 0.12]], 0.045, D, { n: 12, seg: 8 }).ball(0.12, 0xff7a4a, s * 0.27, -0.44, 0.14, { seg: 12 }), s * 0.86, 1.08, 0.1), al = arm(-1), ar = arm(1);
  return { g, top: 1.95, size: 0.95, seed: 1111, pose(t, p) {
    const w = p.walk ? 1 : 0, s = (p.step ?? 0) * 1.5, c = p.cheer ?? 0, shy = (p.shy as number) ?? 0, sad = p.emo === 'sad' ? 1 : 0, open = (p.lid as number) ?? 0, sh = ((p.shiver as number) ?? 0) * sin(t * 48) * 0.035; b.position.set(sh, w * abs(sin(s)) * 0.1 + c * abs(sin(t * 7)) * 0.35, 0); b.rotation.set((p.lean ?? 0) + sad * 0.06, p.twist ?? 0, w * sin(s) * 0.09 + (p.tilt ?? 0) + c * sin(t * 7) * 0.06); const br = 1 + sin(t * 2.3) * 0.012, sq = p.squash ?? 0; b.scale.set((2 - br) * (1 + sq * 0.2), br * (1 - sq * 0.3), 2 - br);
    lid.rotation.x = -open * 1.05 - (p.talk ?? 0) * 0.05 * abs(sin(t * 13)) + shy * 0.02; lid.position.y = 1.55 - shy * 0.12; const k = p.eyesClosed || (t + 0.4) % 3.7 < 0.13; lids.visible = !!k || shy > 0.05 || sad > 0; lids.scale.set(1, k ? 1 : 0.5 + shy * 0.4, 1); lids.position.y = k ? 0 : 0.12 - shy * 0.05; brows.rotation.z = 0; brows.position.y = c * 0.06 + (p.emo === 'wow' ? 0.08 : 0);
    const talk = (p.talk ?? 0) * (0.4 + 0.6 * abs(sin(t * 12))), pa = (p.paper as number) ?? 0; jaw.position.set(0, 0.76 - talk * 0.05, 0.5 + talk * 0.16 + Math.min(1, pa * 3) * 0.2 + c * 0.1); paper.visible = pa > 0.01; paper.position.set(0, 0.83, 0.46 + pa * 0.62); ll.rotation.x = w * sin(s) * 0.7; lr.rotation.x = -w * sin(s) * 0.7;
    al.rotation.set(-w * sin(s) * 0.5 - shy * 1.4, shy * 0.7, -c * 2.1 - (p.waveL ?? 0) * 2 - sin(t * 2) * 0.05); ar.rotation.set(w * sin(s) * 0.5 - shy * 1.4, -shy * 0.7, c * 2.1 + (p.waveR ?? 0) * (2 + sin(t * 10) * 0.35) + sin(t * 2 + 1) * 0.05); const u = (t * 0.6) % 1; tear.visible = sad > 0 && !p.dry; tear.position.set(0.42, 1.12 - u * 0.6, 0.72); tear.scale.setScalar(clamp(u * 5, 0.01, 1));
  } };
}
export { TAU as TURN };
