// A beach house: it stands right on the beach, and the child walks in without a loading door. From
// outside it has walls and a roof; as soon as the child is in, the outside is gone and the camera
// looks in like into a doll's house. Its own frame: the middle of the floor is 0, the sea is +z.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { noClimb, thin } from '../../engine/thin';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { LearnUi } from '../../ui/learnUi';
import type { Learner } from '../../learn/engine';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';
import type { Usable } from '../interiors';
import { say, monsterVoice, type VoiceStyle } from '../../audio/voice';
import { Kit } from '../kit';
import { shine, type Riders } from '../park/ride';
import { board } from '../isles/planes';
import { HOUSE_Z, LAND } from './plan';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

type World = InstanceType<R['World']>;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2, INK = 0x23263a, WHITE = 0xf6efe0;
export const pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0];
export interface BeachTools {
  ui: LearnUi; sp: Sparkles; fx: Particles; player: Player; cam: FollowCam; learner(): Learner | null; pay(n: number): void; title(t: string): void;
  ask(title: string, icon: string, note: string): Promise<boolean | null>; startle(at: THREE.Vector3, r: number): void; look(yaw: number): void; pad(): boolean; night(): number;
}
/** what the camera follows while something holds the child: like a car (`h` = heading, `v` = speed, `far` = extra distance), or with `q` right behind like a coaster */
export interface View { p: THREE.Vector3; h: number; v: number; far: number; chase?: boolean; q?: THREE.Quaternion; fast?: number }
/** the child is held by something here: a game, a ride, a seat */
export interface Hold { /** every physics step; false when it is over (`fire` = F / △) */ step(dt: number, x: number, y: number, push: boolean, fire?: boolean): boolean; view?(): View | null; /** E, or Esc */ off(): void; /** a game the story waits for: Esc and ○ ask (go on, or later) and never just end it */ stay?: boolean; verb: string; shot?(): Film | null; how?: string; /** how high over the child the prompt floats */ lift?: number; /** or where, when it does not belong to the child */ tag?(): THREE.Vector3 }
export interface Film { eye: THREE.Vector3; at: THREE.Vector3; fov?: number; shake?: number; up?: THREE.Vector3; /** trees and plants this far beside the line of sight step aside */ wide?: number }
export interface Folk { m: any; g: THREE.Group; h: number; talk: number; v: VoiceStyle; lines: string[]; n: number; r: number; pose?: (t: number) => object }

/** keep only the faces that look into the room: from outside a wall is not there */
function inside(g: THREE.BufferGeometry, n: THREE.Vector3, least = 0.3) {
  const p = g.attributes.position, m = g.attributes.normal, c = g.attributes.color, keep: number[] = []; for (let i = 0; i < p.count; i += 3) if (m.getX(i) * n.x + m.getY(i) * n.y + m.getZ(i) * n.z > least) keep.push(i, i + 1, i + 2);
  const q = new THREE.BufferGeometry(); for (const [name, a] of [['position', p], ['normal', m], ['color', c]] as const) { const f = new Float32Array(keep.length * 3); keep.forEach((i, j) => { f[j * 3] = a.getX(i); f[j * 3 + 1] = a.getY(i); f[j * 3 + 2] = a.getZ(i); }); q.setAttribute(name, new THREE.BufferAttribute(f, 3)); } g.dispose(); return q;
}
export interface HouseLook { wall: number; trim: number; inner: number; panel: number; floor: number; floor2: number; deck: number }
export class House {
  readonly g = new THREE.Group(); /** walls and roof, gone while the child is in */ readonly shell = new THREE.Group(); /** small things in and around it, only drawn from near by */ readonly inn = new THREE.Group();
  readonly out = new Kit(); readonly base = new Kit(); readonly k = new Kit(); readonly lit = new Kit(); readonly usables: Usable[] = []; readonly steps: ((dt: number, t: number, me: THREE.Vector3, near: boolean) => void)[] = []; readonly folk: Folk[] = [];
  readonly me = V(); in = false; readonly body: InstanceType<R['RigidBody']>; private walls: { k: Kit; n: THREE.Vector3 }[] = []; private litM: THREE.MeshStandardMaterial | null = null;
  constructor(readonly RAPIER: R, readonly world: World, readonly T: BeachTools, readonly id: string, readonly name: string, readonly x: number, /** floor height over the sand */ readonly up: number, readonly W: number, readonly D: number, readonly H: number, readonly look: HouseLook, readonly riders: Riders, readonly z = HOUSE_Z) {
    this.g.position.set(x, LAND + up, z); this.g.name = `beach ${id}`; this.g.add(this.shell, this.inn); this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, LAND + up, z));
  }
  get floorY() { return LAND + this.up; }
  /** from here to the world */ w(x: number, y: number, z: number) { return V(this.x + x, this.floorY + y, this.z + z); }
  solid(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0, see = true, rx = 0) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), c = this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }), this.body); if (see) thin.add(c.handle); noClimb.add(c.handle); return c; }
  round(x: number, y: number, z: number, r: number, hh: number) { const c = this.world.createCollider(this.RAPIER.ColliderDesc.cylinder(hh, r).setTranslation(x, y, z), this.body); thin.add(c.handle); noClimb.add(c.handle); return c; }
  /** the floor on its stilts, the deck in front, the stairs down to the boardwalk */
  platform(o: { deck?: number; stairs?: number; stilts?: boolean; rail?: boolean } = {}) {
    const { W, D, up, base: b, look: L } = this, d = o.deck ?? 3, sw = o.stairs ?? 3, z1 = D / 2 + d, run = Math.max(1.8, up * 1.75), n = Math.max(3, Math.round(up / 0.24));
    for (let i = 0; i < Math.round(W / 0.8); i++) { const q = Math.round(W / 0.8), w = W / q; b.box(w - 0.03, 0.2, D, i % 2 ? L.floor : L.floor2, -W / 2 + (i + 0.5) * w, -0.1, 0); } for (let i = 0; i < Math.round(d / 0.5); i++) b.box(W + 0.6, 0.2, 0.46, i % 2 ? L.deck : new THREE.Color(L.deck).multiplyScalar(0.92).getHex(), 0, -0.12, D / 2 + (i + 0.5) * (d / Math.round(d / 0.5)));
    b.box(W + 0.8, 0.28, 0.2, L.trim, 0, -0.16, z1 + 0.05); for (const s of [-1, 1]) b.box(0.2, 0.28, D + d + 0.2, L.trim, s * (W / 2 + 0.35), -0.16, d / 2);
    if (o.stilts !== false) for (const px of [-W / 2 + 0.3, 0, W / 2 - 0.3]) for (const pz of [-D / 2 + 0.4, 0, z1 - 0.3]) b.cyl(0.16, 0.2, up + 0.2, L.trim, px, -up / 2 - 0.2, pz, {}, 9);
    this.solid(0, -0.3, d / 2, W / 2 + 0.3, 0.3, (D + d) / 2, 0, false);
    for (let i = 0; i < n; i++) { const y = -(i + 1) * up / (n + 1); b.box(sw, 0.12, run / n + 0.1, i % 2 ? L.floor : L.floor2, 0, y, z1 + (i + 0.5) * run / n); } for (const s of [-1, 1]) b.box(0.14, 0.3, Math.hypot(run, up), L.trim, s * (sw / 2 + 0.05), -up / 2 - 0.12, z1 + run / 2, { rx: Math.atan2(up, run) });
    this.solid(0, -up / 2 - 0.13, z1 + run / 2 - 0.05, sw / 2 + 0.1, 0.12, Math.hypot(run, up) / 2 + 0.12, 0, false, Math.atan2(up, run));
    if (o.rail !== false) { const post = (x: number, z: number) => b.cyl(0.06, 0.06, 0.95, L.trim, x, 0.45, z, {}, 7), rail = (ax: number, az: number, bx: number, bz: number) => { const l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / 1)); for (let i = 0; i <= m; i++) post(ax + (bx - ax) * i / m, az + (bz - az) * i / m); b.box(Math.abs(bx - ax) + 0.12, 0.1, Math.abs(bz - az) + 0.12, WHITE, (ax + bx) / 2, 0.94, (az + bz) / 2).box(Math.abs(bx - ax) + 0.05, 0.05, Math.abs(bz - az) + 0.05, WHITE, (ax + bx) / 2, 0.5, (az + bz) / 2); this.solid((ax + bx) / 2, 0.55, (az + bz) / 2, Math.abs(bx - ax) / 2 + 0.06, 0.55, Math.abs(bz - az) / 2 + 0.06); };
      for (const s of [-1, 1]) { rail(s * (sw / 2 + 0.15), z1 - 0.1, s * (W / 2 + 0.2), z1 - 0.1); rail(s * (W / 2 + 0.2), D / 2 + 0.1, s * (W / 2 + 0.2), z1 - 0.1); } }
  }
  /** a wall to decorate from inside. Local: x along the wall, z = 0 at its face, +z into the room */
  wall(side: 'n' | 's' | 'e' | 'w') { const { W, D } = this, a = { n: [0, -D / 2 + 0.12, 0], s: [0, D / 2 - 0.12, PI], w: [-W / 2 + 0.12, 0, PI / 2], e: [W / 2 - 0.12, 0, -PI / 2] }[side], k = new Kit().origin(a[0], 0, a[1], a[2]); this.walls.push({ k, n: V(Math.sin(a[2]), 0, Math.cos(a[2])) }); return k; }
  /** the four walls: an open doorway to the sea, windows on both sides of it and in the side walls */
  rooms(o: { door?: number; solid?: boolean; windows?: boolean } = {}) {
    const { W, D, H, look: L } = this, dw = o.door ?? 2.4, dh = Math.min(2.7, H - 0.3), side = (W - dw) / 2, glass = 0xaee3f5;
    // from outside
    const k = this.out; k.box(W, H, 0.2, L.wall, 0, H / 2, -D / 2); for (const s of [-1, 1]) { k.box(0.2, H, D, L.wall, s * W / 2, H / 2, 0).box(side, H, 0.2, L.wall, s * (W - side) / 2, H / 2, D / 2); if (o.windows !== false) { const w = Math.min(1.9, side - 0.7); this.pane(k, s * (W - side) / 2, H * 0.52, D / 2 + 0.1, w, H * 0.4, 0, glass); this.pane(k, s * (W / 2 + 0.1), H * 0.52, -D * 0.1, 2.4, H * 0.4, PI / 2, glass); } }
    k.box(dw, H - dh, 0.2, L.wall, 0, (H + dh) / 2, D / 2).box(dw + 0.5, 0.25, 0.34, L.trim, 0, dh + 0.1, D / 2); for (const s of [-1, 1]) k.box(0.25, dh, 0.34, L.trim, s * (dw / 2 + 0.12), dh / 2, D / 2); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.34, H, 0.34, L.trim, a * W / 2, H / 2, b * D / 2);
    if (o.windows !== false) this.pane(k, 0, H * 0.52, -D / 2 - 0.1, 3.2, H * 0.4, 0, glass);
    // from inside
    for (const s of ['n', 's', 'e', 'w'] as const) { const q = this.wall(s), l = s === 'n' || s === 's' ? W : D, bit = (a: number, b: number, lo: number, hi: number) => q.box(b - a, hi - lo, 0.04, L.inner, (a + b) / 2, (lo + hi) / 2, -0.02).box(b - a, Math.min(hi, 0.9) - lo, 0.04, L.panel, (a + b) / 2, (lo + Math.min(hi, 0.9)) / 2, 0.01).box(b - a, 0.08, 0.1, L.trim, (a + b) / 2, 0.92, 0.03); if (s === 's') { bit(-l / 2, -dw / 2, 0, H); bit(dw / 2, l / 2, 0, H); q.box(dw, H - dh, 0.04, L.inner, 0, (H + dh) / 2, -0.02); } else bit(-l / 2, l / 2, 0, H); q.box(l, 0.2, 0.14, L.trim, 0, H - 0.1, 0.05); }
    if (o.solid !== false) { this.solid(0, H / 2, -D / 2, W / 2, H / 2, 0.12); for (const s of [-1, 1]) { this.solid(s * W / 2, H / 2, 0, 0.12, H / 2, D / 2); this.solid(s * (W - side) / 2, H / 2, D / 2, side / 2, H / 2, 0.12); } this.solid(0, (H + dh) / 2, D / 2, dw / 2, (H - dh) / 2, 0.12); }
  }
  /** a window with a frame, painted on a wall */
  pane(k: Kit, x: number, y: number, z: number, w: number, h: number, ry: number, c: number) { const m = k.at.clone(), t = this.look.trim; k.at.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); k.box(w, h, 0.06, c, 0, 0, 0).box(w + 0.3, 0.14, 0.14, t, 0, h / 2, 0).box(w + 0.4, 0.16, 0.24, t, 0, -h / 2, 0).box(0.14, h, 0.14, t, -w / 2, 0, 0).box(0.14, h, 0.14, t, w / 2, 0, 0).box(0.08, h, 0.1, t, 0, 0, 0).box(w, 0.08, 0.1, t, 0, 0, 0); k.at.copy(m); this.glows.push([x, y, z, w, h, ry]); }
  private glows: number[][] = [];
  sign(text: string, bg: string, fg: string, w: number, h: number, x: number, y: number, z: number, ry = 0, parent: THREE.Object3D = this.g) { const b = board(text, bg, fg, w, h); b.position.set(x, y, z); b.rotation.y = ry; parent.add(b); return b; }
  use(x: number, y: number, z: number, reach: number, verb: string | (() => string), fn: () => void, name = '') { const u: Usable = { p: this.w(x, y, z), reach, name, verb: typeof verb === 'string' ? () => verb : verb, use: fn }; this.usables.push(u); return u; }
  /** somebody who lives here; E talks, unless `quiet` */
  person(spec: object, x: number, y: number, z: number, h: number, lines: string[], o: { r?: number; name?: string; quiet?: boolean; pose?: (t: number) => object; voice?: VoiceStyle } = {}) {
    const m = makeMonster(spec); m.g.position.set(x, y, z); m.g.rotation.y = h; this.inn.add(m.g); const f: Folk = { m, g: m.g, h, talk: 0, v: o.voice ?? monsterVoice(m.seed, m.size), lines, n: 0, r: o.r ?? 5, pose: o.pose }; this.folk.push(f); if (!o.quiet) this.use(x, y + 2.2, z, 2.4, () => `Talk to ${o.name ?? 'the monster'}`, () => this.talk(f)); return f;
  }
  talk(f: Folk, text?: string) { const s = text ?? f.lines[f.n++ % f.lines.length]; f.talk = Math.min(6, 1 + s.length * 0.055); this.T.ui.toast(`💬 ${s}`, Math.min(7, 2.4 + s.length / 16)); void say(s, f.v); }
  part(q: Kit, parent: THREE.Object3D = this.inn, o: THREE.MeshStandardMaterialParameters = {}) { const m = new THREE.Mesh(q.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o })); m.castShadow = m.receiveShadow = true; shine(m, 0.34); parent.add(m); return m; }
  finish(parent: THREE.Object3D) {
    if (!this.out.empty) this.part(this.out, this.shell); this.part(this.base, this.g, { roughness: 0.75 }); if (!this.k.empty) this.part(this.k); for (const w of this.walls) { const m = new THREE.Mesh(inside(w.k.geo(), w.n, w.n.z > 0.5 ? -0.3 : 0.3), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); m.receiveShadow = true; shine(m, 0.38); this.inn.add(m); }
    // warm windows after dark
    if (this.glows.length) { const q = new Kit(); for (const [x, y, z, w, h, ry] of this.glows) q.box(ry ? 0.03 : w, h, ry ? w : 0.03, 0xffc46a, x + (ry ? Math.sign(x) * 0.05 : 0), y, z + (ry ? 0 : Math.sign(z) * 0.05)); this.warm = q.mesh(this.shell, { emissive: 0xffa640, emissiveIntensity: 0.9 }); this.warm.castShadow = false; this.warm.visible = false; }
    if (!this.lit.empty) { const m = this.lit.mesh(this.inn, { roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.55 }), q = m.material as THREE.MeshStandardMaterial; q.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); }; q.customProgramCacheKey = () => 'lot-lit'; m.castShadow = false; this.litM = q; }
    this.g.traverse((o) => { o.userData.noCollide = true; }); this.inn.traverse((o) => o.layers.set(2)); parent.add(this.g); this.g.updateMatrixWorld(true);
  }
  private warm: THREE.Mesh | null = null;
  /** is this spot in the house? */ within(p: { x: number; y: number; z: number }, pad = 0) { return Math.abs(p.x - this.x) < this.W / 2 + pad && Math.abs(p.z - this.z) < this.D / 2 + pad && p.y > this.floorY - 0.6 && p.y < this.floorY + this.H; }
  update(dt: number, t: number, p: THREE.Vector3, night: number) {
    this.me.set(p.x - this.x, p.y - this.floorY, p.z - this.z); const d = Math.hypot(this.me.x, this.me.z), near = d < 55; this.in = this.within(p, this.in ? 0.25 : -0.15); this.shell.visible = !this.in; this.inn.visible = near; if (this.warm) this.warm.visible = night > 0.35; if (this.litM) this.litM.emissiveIntensity = 0.45 + night * 0.8;
    for (const f of this.steps) f(dt, t, this.me, near); if (!near) return;
    for (const f of this.folk) { const dx = this.me.x - f.g.position.x, dz = this.me.z - f.g.position.z, close = Math.hypot(dx, dz) < f.r, to = close ? Math.atan2(dx, dz) : f.h; f.g.rotation.y += Math.atan2(Math.sin(to - f.g.rotation.y), Math.cos(to - f.g.rotation.y)) * Math.min(1, dt * 4); f.talk = Math.max(0, f.talk - dt); poseMonster(f.m, t + f.m.seed, { emo: f.talk > 0 ? 'happy' : close ? 'laugh' : 'happy', talk: f.talk > 0 ? 1 : 0, waveR: close && f.talk <= 0 ? 0.8 : 0, ...(f.pose?.(t) ?? {}) }); }
  }
}
export { say, monsterVoice };
