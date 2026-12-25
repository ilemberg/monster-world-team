// Fishing: from the piers, from the decks of the yachts, and out of a stopped boat. Shadows swim in
// the water (a big shadow is a big fish); the child throws the line near one, waits until the float
// goes under, pulls, and winds the fish in while the line is calm. The fish says something silly and
// goes into the bucket (market.ts buys it) or back into the sea, and it stays in the fish book. Grandpa Gill on the dock knows what is missing.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
import { Kit } from '../kit';
import { FISH, TOTAL, fishById, fishGeometry, fishPic, worth, type FishKind } from './kinds';
import { monsterVoice, say } from '../../audio/voice';
import type { LearnUi } from '../../ui/learnUi';
import type { Learner } from '../../learn/engine';
import type { Player } from '../../actors/player';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';
import type { Usable } from '../interiors';
import { sfx } from '../../audio/sfx';

type Phase = 'aim' | 'cast' | 'wait' | 'bite' | 'reel' | 'land' | 'show' | 'keep' | 'back' | 'ask';
/** so many fish fit in the bucket */ const FULL = 24;
interface Spot { /** where the child stands, and which way they look */ p: THREE.Vector3; yaw: number; /** a deck that moves: work it out now (null = not possible now) */ now?: () => { p: THREE.Vector3; yaw: number } | null }
interface Shadow { m: THREE.Mesh; k: FishKind; len: number; u: number; v: number; a: number; tu: number; tv: number; sp: number; s: number; st: 'roam' | 'come' | 'nibble' | 'flee'; t: number }
export interface FishTools {
  ui: LearnUi; sp: Sparkles; fx: Particles; player: Player; learner: () => Learner | null; onCoins: () => void; title: (t: string) => void;
  floor: (x: number, z: number) => number | null; top: number; camera: THREE.PerspectiveCamera; env: () => { night: number; rain: number; snow: number };
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rr = (a: number, b: number) => a + Math.random() * (b - a), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** how long a fish looks in the world, in metres */
const big = (inches: number) => clamp(0.42 + inches * 0.024, 0.5, 3.4);
const N = 5, SEG = 0.44, LINE = 14;
/** where Grandpa Gill has his chair, on the end of the dock */
const GILL = V(33.4, 0.55, 551.4);
export const GIFTS = { hat: 6, rod: 14 };

export class Fishing {
  readonly group = new THREE.Group();
  on = false; phase: Phase = 'aim'; yaw = 0;
  /** the stick and the jump button, set each frame */
  hands = { x: 0, y: 0, hold: false };
  readonly gill: ReturnType<typeof makeMonster>;
  readonly spots: Spot[] = [];
  /** the fish on the hook (for tests) */
  fish: { k: FishKind; len: number } | null = null;
  private at = V(); private boat = false; private place: 'pier' | 'sea' = 'pier';
  private t = 0; private pt = 0; private u = 0; private v = 9; private bob = V(); private bobV = 0; private dist = 0; private side = 0; private strain = 0; private mad = 0; private calm = 0; private reelT = 0; private nibbles = 0; private catches = 0; private told = 0; private asking = false;
  private sh: Shadow[] = []; private comer: Shadow | null = null;
  private rod = new THREE.Group(); private segs: THREE.Group[] = []; private rodM: THREE.MeshStandardMaterial; private tip = V(); private up = 0.7; private bend = 0; private gold = false;
  private line: THREE.InstancedMesh; private lineM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  /** a calm, deep-looking patch in front of the child, so that the shadows are easy to see */
  private pool: THREE.Mesh; private poolM: THREE.MeshBasicMaterial;
  private floatM: THREE.Mesh; private ring: THREE.Mesh; private body: THREE.Mesh; private bodyA = V(); private bodyB = V();
  private eye = V(); private look = V(); private shownFor = 0; private high = false;
  private spotU: Usable = { p: V(), reach: 2.4, name: 'fishing', verb: () => 'Go fishing', use: () => { const s = this.near; if (s) this.start(s.p, s.yaw); } };
  private gillU: Usable = { p: V(GILL.x, GILL.y + 3.1, GILL.z), reach: 3, name: 'Grandpa Gill', verb: () => (this.gift() ? 'Get a present from Grandpa Gill' : 'Talk to Grandpa Gill'), use: () => { void this.talk(); } };
  private doU: Usable = { p: V(), reach: 99, verb: () => ({ aim: 'Throw the line', wait: 'Pull the line in', bite: 'Pull!', show: this.chest ? 'Say bye bye' : this.room ? 'Put it in your bucket' : 'Let it go' } as Record<string, string>)[this.phase] ?? '', use: () => this.press() };
  private near: { p: THREE.Vector3; yaw: number } | null = null; private pail: THREE.Mesh;
  private get chest() { return this.fish?.k.id === 'chest'; } private get room() { return (this.L?.p.bucket?.length ?? 0) < FULL; }

  constructor(scene: THREE.Object3D, private k: FishTools) {
    scene.add(this.group); this.group.name = 'fishing';
    // the rod: five pieces, so that it can bend
    this.rodM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }); let up: THREE.Object3D = this.rod; const piece = (i: number) => { const q = new Kit(); q.cyl(0.02 - i * 0.0034, 0.0235 - i * 0.0034, SEG, i % 2 ? 0xe8493a : 0xfff4d6, 0, SEG / 2, 0, {}, 8); if (!i) q.cyl(0.034, 0.034, 0.34, 0x6b4a2a, 0, 0.0, 0, {}, 10).cyl(0.075, 0.075, 0.07, 0x3a4668, 0.03, 0.2, 0.05, { rz: Math.PI / 2 }, 14).box(0.03, 0.12, 0.02, 0xc7ccd6, 0.09, 0.23, 0.05); return q.geo(); };
    for (let i = 0; i < N; i++) { const g = new THREE.Group(), m = new THREE.Mesh(piece(i), this.rodM); m.castShadow = true; m.userData.noCollide = true; g.add(m); if (i) g.position.y = SEG; up.add(g); up = g; this.segs.push(g); } this.rod.visible = false; this.group.add(this.rod);
    this.line = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 5), this.lineM, LINE); this.line.frustumCulled = false; this.line.userData.noCollide = this.line.userData.noHide = true; this.line.visible = false; this.group.add(this.line);
    const f = new Kit(); f.ball(0.13, 0xf24a3c, 0, 0.03, 0).ball(0.128, 0xffffff, 0, -0.012, 0).cyl(0.02, 0.02, 0.16, 0x2b3350, 0, 0.2, 0).ball(0.035, 0xffe14d, 0, 0.29, 0); this.floatM = f.mesh(this.group, { roughness: 0.3 }); this.floatM.visible = false; this.floatM.userData.noCollide = true;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.68, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.85, depthWrite: false })); this.ring.renderOrder = 5; this.ring.visible = false; this.ring.userData.noCollide = true; this.group.add(this.ring);
    this.body = new THREE.Mesh(fishGeometry(FISH[0]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 })); this.body.castShadow = true; this.body.visible = false; this.body.userData.noCollide = true; this.group.add(this.body);
    { const rings = 7, pos: number[] = [0, 0, 0], col: number[] = [1, 1, 1, 1], idx: number[] = []; for (let j = 1; j <= rings; j++) for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, q = j / rings; pos.push(Math.sin(a) * q, 0, Math.cos(a) * q); col.push(1, 1, 1, 1 - THREE.MathUtils.smoothstep(q, 0.55, 1)); const o = 1 + (j - 1) * 40, n = (i + 1) % 40; if (j === 1) idx.push(0, 1 + i, 1 + n); else idx.push(o - 40 + i, o + i, o + n, o - 40 + i, o + n, o - 40 + n); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); this.poolM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false }); this.pool = new THREE.Mesh(g, this.poolM); this.pool.renderOrder = 3; this.pool.scale.set(9.5, 1, 6.6); this.pool.visible = false; this.pool.userData.noCollide = true; this.group.add(this.pool); }
    // the bucket for the fish to sell
    { const b = new Kit(); b.cyl(0.33, 0.26, 0.42, 0xff8a3c, 0, 0.21, 0, {}, 20).cyl(0.345, 0.345, 0.05, 0xffc928, 0, 0.41, 0, {}, 20).cyl(0.3, 0.3, 0.02, 0x2f9fd8, 0, 0.432, 0, {}, 18); for (const q of [-1, 1]) b.ball(0.07, 0xffffff, q * 0.1, 0.25, 0.28, { sz: 0.5 }).ball(0.035, 0x15121f, q * 0.1, 0.25, 0.32, { sz: 0.4 }); this.pail = b.mesh(this.group, { roughness: 0.4 }); this.pail.visible = false; this.pail.userData.noCollide = true; }
    // the shadows in the water
    const s = new THREE.Shape(); s.moveTo(0, 0.5); s.bezierCurveTo(0.24, 0.38, 0.2, -0.05, 0.03, -0.3); s.lineTo(0.17, -0.5); s.lineTo(0, -0.42); s.lineTo(-0.17, -0.5); s.lineTo(-0.03, -0.3); s.bezierCurveTo(-0.2, -0.05, -0.24, 0.38, 0, 0.5);
    const sg = new THREE.ShapeGeometry(s, 10); sg.rotateX(-Math.PI / 2); sg.rotateY(Math.PI); const sm = new THREE.MeshBasicMaterial({ color: 0x03182b, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < N; i++) { const m = new THREE.Mesh(sg, sm); m.renderOrder = 4; m.visible = false; m.userData.noCollide = true; this.group.add(m); this.sh.push({ m, k: FISH[0], len: 8, u: 0, v: 9, a: 0, tu: 0, tv: 9, sp: 0.6, s: 1, st: 'roam', t: 0 }); }
    // Grandpa Gill in his chair, his bucket and his boat full of old stories
    const g = new Kit(); g.origin(GILL.x, GILL.y, GILL.z, Math.PI / 2); g.box(1.5, 0.12, 1.2, 0x9a6a3c, 0, 0.42, 0).box(1.5, 1.0, 0.1, 0x9a6a3c, 0, 0.95, -0.6, { rx: -0.16 }).box(0.12, 0.42, 0.12, 0x6b4a2a, -0.66, 0.2, 0.5).box(0.12, 0.42, 0.12, 0x6b4a2a, 0.66, 0.2, 0.5).box(0.12, 0.42, 0.12, 0x6b4a2a, -0.66, 0.2, -0.5).box(0.12, 0.42, 0.12, 0x6b4a2a, 0.66, 0.2, -0.5);
    g.cyl(0.34, 0.27, 0.5, 0x4aa8ff, 1.35, 0.25, 0.5, {}, 18).cyl(0.3, 0.3, 0.03, 0x1d6fa8, 1.35, 0.46, 0.5, {}, 18).box(0.9, 0.55, 0.6, 0xd8402f, -1.5, 0.28, 0.1).box(0.94, 0.1, 0.64, 0xb22f22, -1.5, 0.58, 0.1).box(0.18, 0.1, 0.05, 0xffd75a, -1.5, 0.48, 0.42);
    for (let i = 0; i < 3; i++) g.ball(0.1, [0xff8a3c, 0x9be15d, 0xff5ca8][i], 1.27 + i * 0.09, 0.5 + i * 0.03, 0.42 + (i % 2) * 0.16, { sy: 1.6, sx: 0.5 });
    // a sign with a fish on it, and no words
    g.cyl(0.07, 0.08, 2.6, 0x6b4a2a, -2.5, 1.3, -0.3).box(1.5, 0.9, 0.1, 0xfff4d6, -2.5, 2.5, -0.24).box(1.6, 0.08, 0.14, 0x9a6a3c, -2.5, 2.98, -0.24).box(1.6, 0.08, 0.14, 0x9a6a3c, -2.5, 2.02, -0.24).ball(0.34, 0x3d9be0, -2.55, 2.5, -0.18, { sz: 0.16, sy: 0.62 }).add(new THREE.CircleGeometry(0.24, 3), 0x3d9be0, -2.08, 2.5, -0.16, { rz: Math.PI }).ball(0.07, 0xffffff, -2.72, 2.56, -0.12, { sz: 0.4 }).ball(0.035, 0x15121f, -2.73, 2.56, -0.09, { sz: 0.4 });
    g.mesh(this.group, { roughness: 0.8 });
    this.gill = makeMonster({ color: 0x7fa8b8, belly: 0xe8f2ee, shape: 'pear', eyes: 2, top: 'fin', acc: 'cap', accColor: 0xf2c14a, teeth: 'gap', size: 1 }); this.gill.g.position.copy(GILL).add(V(0.1, 0.1, 0)); this.gill.g.rotation.y = Math.PI / 2; this.group.add(this.gill.g);
    { const b = new Kit(); for (let i = 0; i < 9; i++) { const a = -1.15 + i * 0.29; b.ball(0.13, 0xf6f6f2, Math.sin(a) * 0.36, -0.08 - Math.cos(a) * 0.2, 0.05, { sy: 1.5, sz: 0.7 }); } b.ball(0.1, 0xf6f6f2, -0.12, 0.1, 0.12, { sx: 1.6, sy: 0.6, rz: 0.2 }).ball(0.1, 0xf6f6f2, 0.12, 0.1, 0.12, { sx: 1.6, sy: 0.6, rz: -0.2 }); const m = b.mesh(this.gill.g, { roughness: 0.9 }); m.position.set(0, this.gill.top * 0.44, 0.52); }
  }
  /** A place to stand and fish, with a stool, a bucket and a rod waiting there. */
  addSpot(x: number, y: number, z: number, yaw: number, props = true) {
    this.spots.push({ p: V(x, y, z), yaw }); if (!props) return;
    const k = new Kit(); k.origin(x, y, z, yaw); k.cyl(0.24, 0.24, 0.07, 0xffc928, 1.05, 0.44, -0.35).cyl(0.03, 0.05, 0.42, 0x6b4a2a, 1.05, 0.21, -0.35).cyl(0.2, 0.16, 0.32, 0x58c46a, -1.0, 0.16, -0.1, {}, 16).cyl(0.18, 0.18, 0.02, 0x1d6fa8, -1.0, 0.3, -0.1, {}, 16).cyl(0.05, 0.05, 0.6, 0x3a4668, 1.05, 0.3, 0.18, { rx: 0.35 }).cyl(0.012, 0.026, 2.1, 0xe8493a, 1.05, 1.25, 0.53, { rx: 0.35 }, 8); k.mesh(this.group, { roughness: 0.7 });
  }
  private get L() { return this.k.learner(); }
  private get book(): Record<string, number> { const p = this.L?.p; return p ? (p.fish ??= {}) : {}; }
  private get found() { return (this.L!.p.found ??= []); }
  get kinds() { return Object.keys(this.book).length; }
  private has(id: string) { return !!this.L?.p.found?.includes(`fish:${id}`); }

  // ---------- starting and stopping ----------
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.on || !this.L) return null; let d = Infinity, u: Usable | null = null; this.near = null;
    const g = Math.hypot(p.x - GILL.x - 1, p.z - GILL.z); if (g < this.gillU.reach && Math.abs(p.y - GILL.y) < 2) { d = g; u = this.gillU; }
    for (const s of this.spots) { const q = s.now ? s.now() : s; if (!q || Math.abs(q.p.y - p.y) > 1.3) continue; const e = Math.hypot(q.p.x - p.x, q.p.z - p.z); if (e < this.spotU.reach && e < d) { d = e; u = this.spotU; this.near = q; this.spotU.p.copy(q.p).add(V(0, 2.2, 0)); } }
    return u ? { u, d } : null;
  }
  private wet(yaw: number, at: THREE.Vector3) { let n = 0; for (const v of [6, 9, 12]) for (const u of [-3, 0, 3]) { const f = this.k.floor(at.x + Math.sin(yaw) * v + Math.cos(yaw) * u, at.z + Math.cos(yaw) * v - Math.sin(yaw) * u); if (f != null && f < this.k.top - 1.2) n++; } return n; }
  /** Sit still in a boat and fish over whichever side has the most water. */
  startBoat(at: THREE.Vector3, yaw: number, nearPier: boolean) {
    const o = [0, Math.PI / 2, -Math.PI / 2, Math.PI].map((a) => ({ y: yaw + a, n: this.wet(yaw + a, at) })).sort((a, b) => b.n - a.n)[0]; if (o.n < 6) { this.k.ui.toast('🎣 It is not deep enough here. Go out a little more!', 3); return; }
    this.boat = true; this.begin(at, o.y, nearPier ? 'pier' : 'sea');
  }
  start(p: THREE.Vector3, yaw: number) { this.boat = false; this.k.player.teleport(p.x, p.y + 0.05, p.z, yaw); this.begin(p, yaw, 'pier'); }
  private begin(at: THREE.Vector3, yaw: number, place: 'pier' | 'sea') {
    if (this.on || !this.L) return; const P = this.k.player; this.on = true; this.at.copy(at); this.yaw = yaw; this.place = place; this.u = 0; this.v = 7.5; this.gold = this.has('rod');
    this.eye.copy(this.k.camera.position); this.look.copy(at).add(this.dir(4)); P.mesh.add(this.rod); this.rod.visible = true; this.rodM.color.set(this.gold ? 0xffc21f : 0xffffff); this.rodM.metalness = this.gold ? 0.55 : 0;
    P.arms = this.arms; P.armsSeated = true; P.act = { emo: 'happy' }; this.go('aim'); for (const s of this.sh) this.fresh(s, true); for (const s of this.sh) s.m.visible = true; this.pail.visible = true; this.pail.position.copy(at).add(this.dir(0.35, -1.05)); this.pail.rotation.y = yaw + 0.5; this.pool.visible = true; this.pool.position.copy(this.sea(0, 8)).setY(this.k.top + 0.08); this.pool.rotation.y = yaw;
    if (!this.told++) this.k.ui.toast('🎣 See the shadows? A big shadow is a BIG fish!', 4);
  }
  stop() {
    if (!this.on || this.asking) return; const P = this.k.player; this.on = false; this.rod.visible = this.line.visible = this.floatM.visible = this.ring.visible = this.body.visible = this.pool.visible = this.pail.visible = false; this.group.add(this.rod); for (const s of this.sh) s.m.visible = false; this.fish = null; this.comer = null; if (P.arms === this.arms) P.arms = null; P.armsSeated = false; P.act = null;
  }
  private go(p: Phase) { if (p === 'cast') sfx('cast', { wait: 0.35 }); else if (p === 'bite') sfx('bite'); else if (p === 'land') sfx('splash2'); this.phase = p; this.pt = 0; }
  private dir(v: number, u = 0, y = 0) { return V(Math.sin(this.yaw) * v - Math.cos(this.yaw) * u, y, Math.cos(this.yaw) * v + Math.sin(this.yaw) * u); }
  /** a spot on the water: u to the child's right, v ahead */
  private sea(u: number, v: number) { const q = this.dir(v, u); return q.set(this.at.x + q.x, this.k.top, this.at.z + q.z); }

  // ---------- who is swimming here ----------
  private pickKind(): FishKind {
    const e = this.k.env(), n = this.kinds, b = this.book, list = FISH.filter((f) => (f.where === 'any' || f.where === this.place) && (!f.when || f.when === 'night' && e.night > 0.5 || f.when === 'rain' && e.rain > 0.25 || f.when === 'snow' && e.snow > 0.2 || f.when === 'legend' && n >= 12 && this.place === 'sea') && !this.sh.some((s) => s.k === f && s.m.visible && f.rare > 1));
    const w = list.map((f) => [0, 10, 6, 3, 1.1][f.rare] * (b[f.id] ? 1 : f.when ? 3 : 2)); let r = Math.random() * w.reduce((a, c) => a + c, 0); for (let i = 0; i < list.length; i++) if ((r -= w[i]) <= 0) return list[i]; return list[0];
  }
  private fresh(s: Shadow, now = false) { s.k = this.pickKind(); s.len = Math.round(rr(s.k.len[0], s.k.len[1])); s.s = 0.55 + big(s.len) * 1.35; s.u = now ? rr(-6, 6) : (Math.random() < 0.5 ? -1 : 1) * 10; s.v = rr(4.5, 12); s.a = Math.random() * 6.28; s.sp = rr(0.5, 1); s.st = 'roam'; this.aimless(s); }
  private aimless(s: Shadow) { s.tu = rr(-6, 6); s.tv = rr(4.5, 12); }

  // ---------- the action button ----------
  usable(): Usable | null { if (this.asking || this.k.ui.open || !this.doU.verb()) return null; const q = this.phase === 'aim' ? this.sea(this.u, this.v) : this.phase === 'show' ? this.at : this.bob; this.doU.p.copy(q).add(V(0, this.phase === 'show' ? -0.1 : 1.1, 0)); return this.phase === 'show' && this.pt < 0.9 ? null : this.doU; }
  press() {
    if (this.asking) return;
    if (this.phase === 'aim') { this.go('cast'); this.k.player.act = { emo: 'happy' }; }
    else if (this.phase === 'wait') { if (this.pt < 0.5) return; if (this.comer) { this.comer.st = 'flee'; this.comer.t = 2; this.comer = null; this.k.ui.toast('🐟 Too soon! Wait until the red ball goes under.', 2.6); } this.go('aim'); }
    else if (this.phase === 'bite') this.hooked();
    else if (this.phase === 'reel') this.dist = Math.max(0, this.dist - (this.mad > 0 ? 0 : 0.35));
    else if (this.phase === 'show' && this.pt > 0.9) this.keep();
  }
  back() { if (this.asking) return; if (this.phase === 'aim' || this.phase === 'cast') this.stop(); else if (this.phase === 'show') this.letGo(); else { this.comer = null; this.body.visible = false; this.fish = null; for (const s of this.sh) if (s.st !== 'roam') { s.st = 'roam'; this.aimless(s); } this.go('aim'); } }
  private hooked() {
    const s = this.comer; if (!s) { this.go('aim'); return; } this.fish = { k: s.k, len: s.len }; this.dist = Math.hypot(s.u, s.v); this.side = Math.atan2(s.u, s.v); this.strain = 0; this.mad = 0; this.calm = rr(1.5, 2.4); this.reelT = 0; this.k.title(['Got it!', 'You have one!', 'Hold on!'][this.catches % 3]); this.k.fx.splash(this.bob, this.k.top, 1.2); this.go('reel');
  }

  /** the arms on the rod, or round the fish */
  private arms = (kid: any) => {
    if (this.phase === 'show' || this.phase === 'land' && this.pt > 0.5) { for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; kid.arms[i].rotation.set(this.high ? -2.75 : -1.35, 0, q * (this.high ? -0.12 : -0.05)); kid.elbows[i].rotation.set(this.high ? -0.2 : -0.25, 0, 0); } return; }
    const w = this.phase === 'reel' && this.hands.hold ? Math.sin(this.t * 16) * 0.12 : 0, l = (this.up - 0.7) * 0.5; kid.arms[0].rotation.set(-1.0 - l, 0, 0.32); kid.elbows[0].rotation.set(-0.35, 0, 0); kid.arms[1].rotation.set(-1.18 - l + w, 0, -0.36); kid.elbows[1].rotation.set(-0.3 - w, 0, 0);
  };

  // ---------- every frame ----------
  update(dt: number, near: THREE.Vector3, hidden = false) {
    this.t += dt; const dG = Math.hypot(near.x - GILL.x, near.z - GILL.z); this.gill.g.visible = !hidden && dG < 120;
    if (this.gill.g.visible) { const look = dG < 9 ? clamp(Math.atan2(near.x - GILL.x, near.z - GILL.z) - Math.PI / 2, -0.9, 0.9) : Math.sin(this.t * 0.3) * 0.3; poseMonster(this.gill, this.t, { talk: this.talkT > 0 ? 0.6 + Math.sin(this.t * 11) * 0.4 : 0, waveR: this.talkT > 0 || this.gift() && dG < 14 ? 0.6 + Math.sin(this.t * 6) * 0.3 : 0, look, emo: this.talkT > 0 ? 'happy' : dG < 12 ? 'neutral' : 'sleepy' }); this.talkT -= dt; }
    if (!this.on) return; this.pt += dt; const P = this.k.player, T = this.k.top, h = this.hands;
    if (this.k.ui.open && !this.asking) return;
    this.swim(dt); this.poolM.color.setRGB(0.09, 0.47, 0.6).multiplyScalar(1 - this.k.env().night * 0.8);
    // ---- what is going on ----
    const wob = Math.sin(this.t * 2.3) * 0.03; let up = 0.72, bend = 0.12, red = 0;
    if (this.phase === 'aim') { this.u = clamp(this.u + h.x * 6.5 * dt, -6.5, 6.5); this.v = clamp(this.v + h.y * 6.5 * dt, 4, 12.5); this.bob.copy(this.tip).add(V(0, -0.75 + Math.sin(this.t * 2) * 0.03, 0)); this.ring.position.copy(this.sea(this.u, this.v)).setY(T + 0.16); this.ring.scale.setScalar(1 + Math.sin(this.t * 5) * 0.09); }
    else if (this.phase === 'cast') {
      const a = Math.min(1, this.pt / 0.38), b = clamp((this.pt - 0.38) / 0.16, 0, 1), f = clamp((this.pt - 0.44) / 0.62, 0, 1); up = 0.72 + a * 1.35 * (1 - b) - b * 0.3; bend = a * (1 - b) * -0.5 + b * (1 - f) * 0.7; const to = this.sea(this.u, this.v);
      if (f <= 0) this.bob.copy(this.tip).add(V(0, -0.55, 0)); else { this.bob.lerpVectors(this.bodyA, to, f); this.bob.y += Math.sin(f * Math.PI) * 2.6; } if (f <= 0) this.bodyA.copy(this.bob);
      if (f >= 1) { this.bob.copy(to); this.k.fx.splash(to, T, 0.7); this.nibbles = 0; this.comer = null; this.go('wait'); }
    } else if (this.phase === 'wait') {
      if (Math.abs(h.x) + Math.abs(h.y) > 0.2) { this.u = clamp(this.u + h.x * 1.3 * dt, -6.5, 6.5); this.v = clamp(this.v + h.y * 1.3 * dt, 4, 12.5); } const q = this.sea(this.u, this.v); this.bobV += (wob - this.bob.y + T) * 60 * dt; this.bobV *= Math.exp(-5 * dt); this.bob.set(q.x, this.bob.y + this.bobV * dt, q.z); this.lure();
    } else if (this.phase === 'bite') {
      const q = this.sea(this.u, this.v); this.bob.set(q.x + Math.sin(this.t * 31) * 0.05, T - 0.32 + Math.sin(this.t * 17) * 0.09, q.z + Math.cos(this.t * 27) * 0.05); up = 0.6; bend = 0.55; if (Math.random() < dt * 9) this.k.fx.splash(this.bob, T, 0.35);
      if (this.pt > 3) { const s = this.comer; if (s) { s.st = 'flee'; s.t = 2.5; } this.comer = null; this.k.ui.toast('😝 Hee hee! It ate the worm and swam away. Try again!', 2.8); this.go('wait'); }
    } else if (this.phase === 'reel') ({ up, bend, red } = this.reel(dt));
    else if (this.phase === 'land') { const f = Math.min(1, this.pt / 0.95); this.body.position.lerpVectors(this.bodyA, this.hold(), f); this.body.position.y += Math.sin(f * Math.PI) * 2.2; this.body.rotation.set(f * 6.28, this.yaw + Math.PI / 2, 0); this.bob.copy(this.body.position); up = 1.3; bend = 0.2; if (f >= 1) this.show(); }
    else if (this.phase === 'show') { const w = Math.sin(this.t * 14) * Math.max(0.06, 0.35 - this.pt * 0.16); this.body.position.copy(this.hold()); this.body.position.y += Math.abs(Math.sin(this.t * 7)) * 0.03; this.body.rotation.set(0, this.yaw + Math.PI / 2 + w * 0.35 + 0.35, w * 0.3, 'YXZ'); if (this.pt > this.shownFor) this.keep(); }
    else if (this.phase === 'keep') { const f = Math.min(1, this.pt / 0.8); this.bodyB.copy(this.pail.position).setY(this.pail.position.y + 0.5); this.body.position.lerpVectors(this.bodyA, this.bodyB, f); this.body.position.y += Math.sin(f * Math.PI) * 1.1; this.body.rotation.set(f * 7.5, this.yaw + 1.2, 0); this.body.scale.setScalar(Math.max(0.3, big(this.fish?.len ?? 9) * (1 - f * 0.75))); if (f >= 1) { this.k.fx.splash(this.bodyB, this.bodyB.y - 0.1, 0.5); this.body.visible = false; this.kept(); void this.after(); } }
    else if (this.phase === 'back') { const f = Math.min(1, this.pt / 0.9); this.body.position.lerpVectors(this.bodyA, this.bodyB, f); this.body.position.y += Math.sin(f * Math.PI) * 2.4; this.body.rotation.set(-f * 7, this.yaw, 0); if (f >= 1) { this.k.fx.splash(this.bodyB, T, 1.4); this.body.visible = false; void this.after(); } }
    // ---- the rod, the line and the float ----
    this.up += (up - this.up) * Math.min(1, dt * (this.phase === 'cast' ? 26 : 9)); this.bend += (bend - this.bend) * Math.min(1, dt * 9); const show = this.phase === 'show' || this.phase === 'keep' || this.phase === 'back' || this.phase === 'ask' || this.phase === 'land' && this.pt > 0.5;
    this.rod.visible = !show; this.rod.position.set(-0.1, 0.92, 0.36); this.rod.rotation.set(Math.PI / 2 - this.up, 0, 0); this.segs.forEach((g, i) => { if (i) g.rotation.x = this.bend * (0.1 + i * 0.09); });
    P.mesh.updateMatrixWorld(true); this.tip.set(0, SEG, 0).applyMatrix4(this.segs[N - 1].matrixWorld); this.ring.visible = this.phase === 'aim'; this.floatM.visible = !show && this.phase !== 'land' && this.phase !== 'reel'; this.floatM.position.copy(this.bob); this.floatM.rotation.set(Math.sin(this.t * 2) * 0.12, 0, Math.cos(this.t * 1.7) * 0.12);
    this.line.visible = !show; if (!show) { this.lineM.color.setRGB(1, 1 - red * 0.8, 1 - red * 0.85); this.string(this.tip, this.bob, this.phase === 'reel' ? 0.05 : this.phase === 'aim' ? 0 : 0.75, 0.008 + red * 0.012); }
    if (!this.boat) P.facing = this.yaw; if (P.act) P.act.emo = this.phase === 'reel' ? (red > 0.5 ? 'wow' : 'happy') : this.phase === 'bite' ? 'wow' : this.phase === 'show' ? 'laugh' : 'happy';
    // ---- the camera ----
    const s = this.fish ? big(this.fish.len) : 1, front = this.phase === 'show' || this.phase === 'keep' || this.phase === 'land' && this.pt > 0.35, c = this.boat ? 1.3 : 1; let e: THREE.Vector3, l: THREE.Vector3;
    if (front) { e = this.dir(3.7 + s * 1.15, 0.7, this.high ? 2.0 : 1.7); l = this.dir(0.3, 0, this.high ? 2.35 : 1.75); } else { e = this.dir(-3.1 * c, 1.9, 4.7 * c); l = this.dir(5.6, 0.9, -1.0); }
    const kk = 1 - Math.exp(-(front ? 5.5 : 3.6) * dt); this.eye.lerp(e.add(this.base()), kk); this.look.lerp(l.add(this.base()), kk);
  }
  private base() { return this.boat ? this.at : this.at; }
  /** which buttons to show: the first few times only */
  how() { return this.phase === 'show' && this.catches < 5 && this.room && !this.chest ? 'fishshow' : this.catches > 2 || this.phase === 'show' || this.phase === 'keep' ? null : this.phase === 'aim' || this.phase === 'cast' ? 'fishaim' : this.phase === 'reel' ? 'fishreel' : this.phase === 'wait' || this.phase === 'bite' ? 'fishwait' : null; }
  shot() { return this.on ? { eye: this.eye, at: this.look } : null; }
  /** where the fish is held: in the arms, or over the head when it is huge */
  private hold() { const s = this.fish ? big(this.fish.len) : 1; this.high = s > 1.35; const y = this.k.player.mesh.position.y; return this.dir(this.high ? 0.15 : 0.62 + s * 0.1, 0).setY(this.high ? y + 1.98 + s * 0.31 : y + 0.98).add(V(this.at.x, 0, this.at.z)); }
  private string(a: THREE.Vector3, b: THREE.Vector3, sag: number, r: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), p = V(), o = V(), d = V(), s = V(), pt = (t: number, v: THREE.Vector3) => { v.lerpVectors(a, b, t); v.y -= Math.sin(t * Math.PI) * sag; return v; };
    pt(0, o); for (let i = 0; i < LINE; i++) { pt((i + 1) / LINE, p); d.subVectors(p, o); const l = d.length() || 0.001; q.setFromUnitVectors(up, d.divideScalar(l)); this.line.setMatrixAt(i, m.compose(s.lerpVectors(o, p, 0.5), q, d.set(r, l, r))); o.copy(p); } this.line.instanceMatrix.needsUpdate = true;
  }
  private swim(dt: number) {
    for (const s of this.sh) {
      s.t -= dt; const held = this.phase === 'reel' && this.fish?.k === s.k && this.comer === s; if (held || (this.phase === 'land' || this.phase === 'show') && this.comer === s) { s.m.visible = false; continue; } s.m.visible = true;
      if (s.st === 'roam') { if (Math.hypot(s.tu - s.u, s.tv - s.v) < 0.7) this.aimless(s); } else if (s.st === 'flee') { s.tu = s.u > 0 ? 14 : -14; if (s.t < 0) this.fresh(s); } else if (s.st === 'come' || s.st === 'nibble') { s.tu = this.u; s.tv = this.v; }
      const want = Math.atan2(s.tu - s.u, s.tv - s.v), d = Math.hypot(s.tu - s.u, s.tv - s.v); let q = want - s.a; q = Math.atan2(Math.sin(q), Math.cos(q)); s.a += q * Math.min(1, dt * (s.st === 'roam' ? 1.3 : 4)); const stop = 0.3 + s.s * 0.5, v = s.st === 'flee' ? 5.5 : s.st === 'come' ? (d < stop ? 0 : 2.2) : s.st === 'nibble' ? 0 : s.sp;
      s.u += Math.sin(s.a) * v * dt; s.v += Math.cos(s.a) * v * dt; const w = this.sea(s.u, s.v); s.m.position.set(w.x, this.k.top + 0.12, w.z); s.m.rotation.y = this.yaw - s.a + Math.sin(this.t * (3 + v * 2) + s.s * 9) * 0.16; s.m.scale.set(s.s * (1 + Math.sin(this.t * 5 + s.len) * 0.05), 1, s.s);
    }
  }
  private lure() {
    if (!this.comer) { if (this.pt < 0.7) return; let b: Shadow | null = null, bd = this.pt > 4 ? 99 : 2.6 + this.pt * 1.1; for (const s of this.sh) { if (s.st !== 'roam') continue; const d = Math.hypot(s.u - this.u, s.v - this.v); if (d < bd) { bd = d; b = s; } } if (b) { this.comer = b; b.st = 'come'; this.nibbles = 1 + ((Math.random() * 2.4) | 0); } return; }
    const s = this.comer; if (s.st === 'come' && Math.hypot(s.u - this.u, s.v - this.v) < 0.45 + s.s * 0.5) { s.st = 'nibble'; s.t = rr(0.5, 0.9); }
    if (s.st === 'nibble' && s.t < 0) { if (this.nibbles-- > 0) { this.bobV = -1.5; this.k.fx.ripple(this.bob.x, this.k.top + 0.02, this.bob.z, 0.8); s.t = rr(0.6, 1.25); } else { this.k.fx.splash(this.bob, this.k.top, 0.8); this.k.title('NOW!'); this.go('bite'); } }
  }
  private reel(dt: number) {
    const f = this.fish!, T = this.k.top, s = big(f.len), hold = this.hands.hold; this.reelT += dt; const tired = this.reelT > 22;
    if (this.mad > 0) { this.mad -= dt; if (hold) { this.strain += dt; if (this.strain > 0.9) { this.strain = 0; this.dist = Math.min(14, this.dist + 3.2); this.mad = 0; this.calm = rr(1.4, 2.2); this.k.ui.toast('💦 Whoa! It pulled hard! Let go when the line is RED.', 2.6); } } else { this.strain = Math.max(0, this.strain - dt); this.dist = Math.min(14, this.dist + dt * 0.25); } if (this.mad <= 0) this.calm = rr(1.5, 2.6); if (Math.random() < dt * 11) this.k.fx.splash(this.bob, T, 0.8); }
    else { this.calm -= dt; this.strain = Math.max(0, this.strain - dt * 2); if (hold) this.dist -= dt * (this.gold ? 4.4 : 2.7) * (s > 2 ? 0.75 : 1); if (this.calm <= 0 && !tired && this.dist > 3) this.mad = rr(0.9, 1.4) + (f.k.rare > 2 ? 0.4 : 0); }
    const red = clamp(this.mad > 0 ? 1 : 0, 0, 1); this.side += Math.sin(this.t * (this.mad > 0 ? 4.2 : 1.5)) * dt * (this.mad > 0 ? 0.55 : 0.16); this.side = clamp(this.side, -0.6, 0.6); const v = Math.max(1.4, this.dist), q = this.sea(Math.sin(this.side) * v, Math.cos(this.side) * v); this.bob.set(q.x, T + 0.05, q.z);
    // the fish: half out of the water, fighting
    const m = this.body; if (!m.visible) { m.geometry = fishGeometry(f.k); m.visible = true; } m.scale.setScalar(s); const j = this.mad > 0 ? Math.abs(Math.sin(this.t * 6)) * 0.55 : 0; m.position.set(q.x, T - s * 0.16 + j, q.z); m.rotation.set(this.mad > 0 ? -0.5 + j * 0.9 : -0.12, this.yaw + Math.PI + Math.sin(this.t * (this.mad > 0 ? 15 : 7)) * 0.3, 0, 'YXZ');
    if (this.dist < 2) { this.bodyA.copy(m.position); this.k.fx.splash(m.position, T, 1.5); this.go('land'); }
    return { up: this.mad > 0 ? 0.62 : hold ? 0.95 : 0.8, bend: this.mad > 0 ? 1.3 + Math.sin(this.t * 22) * 0.12 : hold ? 0.95 : 0.6, red };
  }
  private show() {
    const f = this.fish!, L = this.L!, b = this.book, was = b[f.k.id], fresh = was == null; this.go('show'); this.catches++; this.shownFor = 11; b[f.k.id] = Math.max(was ?? 0, f.len); if (fresh && !this.has(f.k.id)) this.found.push(`fish:${f.k.id}`);
    this.last = { was: was ?? 0 }; const n = (fresh ? 3 : 0) + (this.chest ? f.k.coins : 0), w = worth(f.k, f.len); if (n) L.addCoins(n); L.save(); this.k.onCoins(); const P = this.k.player; P.act = { emo: 'laugh' };
    this.k.title(f.k.name); this.k.ui.toast(`${fresh ? '🌟 NEW! ' : !f.k.odd && f.len > was! ? '📏 Your longest one! ' : ''}${f.k.odd ? '' : `${f.len} inches long! `}${n ? `+${n} coins! ` : ''}${this.chest ? '' : `The market pays ${w} coin${w > 1 ? 's' : ''}.`}\n“${f.k.say}”`, 6); setTimeout(() => say(f.k.say, monsterVoice(f.k.id.charCodeAt(0) * 3 + f.k.id.length, clamp(big(f.len) * 0.7, 0.45, 1.7))), 500);
    this.k.sp.burst(this.hold().add(V(0, 0.4, 0)), fresh ? 70 : 30, fresh ? undefined : [0xbff0ff, 0xffffff, 0xffe14d], fresh ? 5 : 3, 0.12, -2.5); if (f.k.rare === 4) { this.k.sp.rain(this.hold(), 90, 4); this.k.sp.firework(this.hold().add(V(0, 4, 0))); }
    if (this.gift()) setTimeout(() => this.k.ui.toast('🎁 Grandpa Gill has a present for you at the dock!', 4), 6500);
  }
  private last = { was: 0 };
  /** into the bucket, to sell it at the fish market */
  private keep() { if (this.chest || !this.room) { if (!this.chest) this.k.ui.toast('🪣 Your bucket is full! Go and sell your fish!', 4); this.letGo(); return; } this.bodyA.copy(this.body.position); this.k.player.act = { emo: 'happy' }; this.go('keep'); }
  private kept() { const f = this.fish, L = this.L; if (!f || !L) return; const b = (L.p.bucket ??= []); b.push([f.k.id, f.len]); L.save(); this.k.ui.toast(`🪣 ${b.length} fish in your bucket!${b.length === 1 || b.length % 5 === 0 ? ' Pelly at the fish market on the dock buys them.' : ''}`, 3.4); }
  private letGo() { if (!this.chest && this.fish && this.L) { const n = this.fish.k.coins; this.L.addCoins(n); this.L.save(); this.k.onCoins(); this.k.ui.toast(`🌊 “Thank you! Here, I found ${n > 1 ? `${n} coins` : 'a coin'} on the sea floor!”`, 3.2); } this.bodyA.copy(this.body.position); this.bodyB.copy(this.sea(rr(-1.5, 1.5), 5)); if (this.fish?.k.id === 'chest') { this.k.sp.burst(this.bodyA, 60, [0xffd23f, 0xffea8a, 0xffffff], 5, 0.12, -4); this.body.visible = false; void this.after(); return; } this.k.player.act = { emo: 'happy' }; this.go('back'); }
  /** the fish is gone: now and then a quick question about it, for the coins again */
  private async after() {
    const f = this.fish, c = this.comer; this.go('ask'); this.fish = null; this.comer = null; if (c) this.fresh(c);
    if (f && !f.k.odd && this.catches % 2 === 0 && this.L) { this.asking = true; try { await this.question(f, this.last.was); } finally { this.asking = false; } }
    if (this.on) this.go('aim');
  }

  // ---------- how long was it? what was it called? ----------
  private async question(f: { k: FishKind; len: number }, was: number) {
    const L = this.L!, ui = this.k.ui; let html = '', speak = '', opts: string[] = [], right = '', tell = '';
    const mix = (r: string, w: string[]) => { right = r; opts = [r, ...[...new Set(w)].filter((q) => q !== r).slice(0, 2)].sort(() => Math.random() - 0.5); };
    if (L.track === 'reading') {
      const odd = [...FISH].filter((q) => q !== f.k && !q.odd).sort(() => Math.random() - 0.5);
      if (L.p.level >= 3 && this.catches % 4 === 0) { speak = 'Read. Which one is true?'; mix(f.k.fact, odd.map((q) => q.fact)); tell = f.k.fact; }
      else { speak = 'What is my name? Read the words.'; mix(f.k.name, [...odd.filter((q) => q.name[0] === f.k.name[0]), ...odd].map((q) => q.name)); tell = `This is the ${f.k.name}.`; }
      html = `${fishPic(f.k.id, 230)}<p style="font-size:26px;font-weight:700;margin:4px 0 10px">${speak}</p>`;
    } else {
      const n = f.len, kind = was && was < n && this.catches % 4 === 0 ? 'more' : n > 36 || n >= 24 && Math.random() < 0.6 ? 'feet' : 'ruler', num = (v: number, u: string) => `${v} ${v === 1 ? u : u === 'foot' ? 'feet' : `${u}es`}`;
      if (kind === 'more') { const d = n - was; speak = `Your longest ${f.k.name} was ${was} inches. This one is ${n} inches. How much longer is it?`; mix(num(d, 'inch'), [n + was, d + 2, Math.max(1, d - 2), d + 10].map((v) => num(v, 'inch'))); tell = `${n} take away ${was} is ${d}.`; html = fishPic(f.k.id, 200) + `<p style="font-size:24px;font-weight:600;margin:4px 0 10px">${speak}</p>`; }
      else if (kind === 'feet') { const ft = Math.floor(n / 12), r = n - ft * 12, t = (a: number, b: number) => `${num(a, 'foot')}${b ? ` ${num(b, 'inch')}` : ''}`; speak = `This fish is ${n} inches long. 12 inches make 1 foot. How long is that?`; mix(t(ft, r), [t(ft + 1, r), t(ft - 1 || 4, r), t(ft, (r + 5) % 12)]); tell = `${ft} times 12 is ${ft * 12}${r ? `, and ${r} more is ${n}` : ''}.`; html = fishPic(f.k.id, 200) + `<p style="font-size:24px;font-weight:600;margin:4px 0 10px">${speak}</p>`; }
      else { const from = L.p.level >= 2 && n < 40 ? 1 + ((Math.random() * 5) | 0) : 0, to = from + n; speak = from ? 'Look out! It does not start at zero. How long is it?' : 'How long is it?'; mix(num(n, 'inch'), [to, n + 1, n - 1, n + 2].map((v) => num(v, 'inch'))); tell = from ? `From ${from} to ${to} is ${n} inches.` : `It is ${n} inches.`; html = this.ruler(f.k.id, from, to) + `<p style="font-size:26px;font-weight:700;margin:4px 0 10px">${speak}</p>`; }
    }
    ui.toast('', 0.01); const i = await ui.story('', html, opts.map((text) => ({ text })), speak);
    if (opts[i] === right) { L.addCoins(f.k.coins); L.save(); this.k.onCoins(); ui.toast(`✅ Right! ${tell} +${f.k.coins} coins`, 3); this.k.sp.burst(this.hold(), 40, undefined, 4, 0.11, -3); } else { ui.toast(`🙂 ${tell}`, 3.6); say(tell); }
  }
  /** a fish lying on a ruler */
  private ruler(id: string, a: number, b: number) {
    const max = Math.ceil((b + 2) / (b > 20 ? 5 : 2)) * (b > 20 ? 5 : 2), W = Math.round(Math.min(620, innerWidth * 0.36)), x = (v: number) => 20 + (v / max) * (W - 40), big = max > 20 ? 5 : 1; let s = ''; for (let v = 0; v <= max; v++) { const m = v % big === 0; s += `<path d="M${x(v)} 126v${m ? 20 : 11}" stroke="#5a4210" stroke-width="${m ? 3 : 1.5}"/>`; if (m) s += `<text x="${x(v)}" y="167" font-size="17" font-weight="700" text-anchor="middle" fill="#5a4210">${v}</text>`; }
    const w = Math.min(W * 0.32, Math.max(W * 0.15, x(b) - x(a))); return `<div style="position:relative;width:${W}px;margin:0 auto"><div style="position:absolute;left:${(x(a) + x(b)) / 2 - w / 2}px;top:${100 - w * 0.72}px">${fishPic(id, w)}</div><svg width="${W}" height="178" style="display:block;font-family:Fredoka,system-ui"><path d="M${x(a)} 92v34M${x(b)} 92v34" stroke="#e8493a" stroke-width="3" stroke-dasharray="5 4"/><path d="M${x(a)} 108H${x(b)}" stroke="#e8493a" stroke-width="5"/><rect x="6" y="126" width="${W - 12}" height="48" rx="8" fill="#ffd75a" opacity=".85"/>${s}</svg></div>`;
  }

  // ---------- Grandpa Gill and the fish book ----------
  private talkT = 0;
  private gift(): 'hat' | 'rod' | 'all' | null { if (!this.L) return null; const n = this.kinds; return n >= GIFTS.hat && !this.has('hat') ? 'hat' : n >= GIFTS.rod && !this.has('rod') ? 'rod' : n >= TOTAL && !this.has('all') ? 'all' : null; }
  private says(t: string) { this.talkT = 1 + t.length * 0.06; say(t, { pitch: 0.55, rate: 0.92, who: 'oldman' }); }
  private async talk() {
    const L = this.L; if (!L) return; const ui = this.k.ui, g = this.gift();
    if (g) {
      this.found.push(`fish:${g}`); const at = this.k.player.position.add(V(0, 1.5, 0)); if (g === 'hat' && !L.p.owned.includes('fisher')) L.p.owned.push('fisher'); if (g === 'all') { L.addCoins(100); this.k.onCoins(); } L.save(); this.k.sp.burst(at, 80, undefined, 5, 0.13, -3); if (g !== 'hat') this.k.sp.firework(at.clone().add(V(0, 5, 0)));
      const t = { hat: `${this.kinds} kinds of fish! You are a real fisher now. Here is my old fishing hat. It is in your closet!`, rod: `${this.kinds} kinds of fish! Take my golden rod. It winds the line in much faster!`, all: `You found them ALL! Even Old Whiskers! You are the best fisher in Monster World. Here are 100 coins!` }[g]; this.says(t); await ui.story({ hat: '👒', rod: '🎣', all: '🏆' }[g], `<p style="font-size:28px;font-weight:700">${t}</p>`, [{ text: 'Thank you!' }]); return;
    }
    const hi = this.kinds ? `You have ${this.kinds} of ${TOTAL}! What do you want to know?` : 'Hello, little fisher! Take a rod and throw the line near a shadow. Big shadow, big fish!'; this.says(hi);
    const i = await ui.story('🧓', `<p style="font-size:28px;font-weight:700">${hi}</p>`, [{ text: '📖 My fish book' }, { text: '❓ Which fish is missing?' }, { text: '👋 Bye!' }]);
    if (i === 0) await this.openBook(); else if (i === 1) { const t = this.hint(); this.says(t); ui.toast(`🧓 ${t}`, 7); }
  }
  hint() {
    const b = this.book, miss = FISH.filter((f) => !b[f.id] && f.when !== 'legend'), f = miss[(Math.random() * miss.length) | 0]; if (!f) return b.old ? 'Nothing is missing. You found them all!' : 'Only Old Whiskers is left. Take a boat far out, and look for the biggest shadow of all!';
    const w = f.where === 'pier' ? 'It lives right here by the dock.' : f.where === 'sea' ? 'Take a boat out to sea, stop, and fish from there.' : 'It can be anywhere in the sea.'; return `The ${f.name}! ${f.when === 'night' ? 'It only comes out at night. ' : f.when === 'rain' ? 'It only comes out in the rain. ' : f.when === 'snow' ? 'It only comes out when it snows. ' : ''}${w}`;
  }
  /** All the fish: a picture of each one found, a shadow for the others. Pick one to hear about it. */
  async openBook() {
    const ui = this.k.ui; for (;;) {
      let got: FishKind | null = null; const b = this.book; await ui.pickGrid(`🐟 My fish book: ${this.kinds} of ${TOTAL}${this.L?.p.bucket?.length ? ` · 🪣 ${this.L.p.bucket.length} to sell` : ''}`, () => null, () => FISH.map((f) => ({ icon: fishPic(f.id, 104, !b[f.id]), name: b[f.id] ? f.name : '?', note: b[f.id] && !f.odd ? `${b[f.id]} in` : undefined, poor: !b[f.id] })), (i) => { if (!b[FISH[i].id]) return; got = FISH[i]; return false; }, 6);
      const f = got as FishKind | null; if (!f) return; const t = `${f.name}. ${f.fact}`;
      await ui.story('', `${fishPic(f.id, 340)}<p style="font-size:34px;font-weight:700;margin:2px 0">${f.name}</p><p style="font-size:26px;margin:4px 0">${f.fact}</p>${f.odd ? '' : `<p style="font-size:22px;margin:4px 0;color:#5a6b9a">Your longest: ${b[f.id]} inches</p>`}`, [{ text: 'Back' }], t);
    }
  }
}
export { fishById };
