// Toys from the toy store TOY BOX, kept in the backpack and played with anywhere outside (and in the
// store): bubble blaster, water squirter, boomerang, wind-up teeth, whoopee cushion, kite, pogo stick
// and a magic wand. F or △ plays. Nothing hurts: monsters dance, giggle, jump and fall over laughing.
import * as THREE from 'three';
import { Kit } from '../kit';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { Learner } from '../../learn/engine';
import type { LearnUi } from '../../ui/learnUi';
import type { Sparkles } from '../../fx/sparkles';
import type { Walker } from '../../actors/crowd';
import type { Target } from './heroPowers';
import { Breath } from '../drake/breath';
import { say, monsterVoice } from '../../audio/voice';
import { HOW } from '../../ui/hud';

const PI = Math.PI, L = PI / 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], INK = 0x23263a, WHITE = 0xe8e4da;
export type ToyId = 'bubbles' | 'squirt' | 'boomerang' | 'teeth' | 'whoopee' | 'kite' | 'pogo' | 'wand';
export interface Toy { id: ToyId; name: string; icon: string; price: number; does: string; how: [string, string] }
export const TOYS: Toy[] = [
  { id: 'bubbles', name: 'Bubble blaster', icon: '🫧', price: 15, does: 'Blows a hundred big bubbles!', how: ['Hold F to blow bubbles', 'Hold △ to blow bubbles'] },
  { id: 'whoopee', name: 'Whoopee cushion', icon: '💨', price: 15, does: 'Throw it under a monster. PFFFT!', how: ['Press F to throw it under a monster', 'Press △ to throw it under a monster'] },
  { id: 'squirt', name: 'Water squirter', icon: '🔫', price: 20, does: 'Squirts water far away. It tickles!', how: ['Hold F to squirt water', 'Hold △ to squirt water'] },
  { id: 'boomerang', name: 'Boomerang', icon: '🪃', price: 20, does: 'It always comes back to you!', how: ['Press F to throw the boomerang', 'Press △ to throw the boomerang'] },
  { id: 'teeth', name: 'Wind-up teeth', icon: '🦷', price: 25, does: 'They run after monsters. Chomp chomp!', how: ['Press F to let the teeth run', 'Press △ to let the teeth run'] },
  { id: 'kite', name: 'Dragon kite', icon: '🪁', price: 25, does: 'Run and it flies up high!', how: ['Run to fly the kite, press F for a loop', 'Run to fly the kite, press △ for a loop'] },
  { id: 'pogo', name: 'Pogo stick', icon: '🦘', price: 35, does: 'Boing! Boing! Boing!', how: ['Hold F to jump really high', 'Hold △ to jump really high'] },
  { id: 'wand', name: 'Magic wand', icon: '🪄', price: 50, does: 'Makes monsters tiny, then GIANT!', how: ['Point at a monster and press F', 'Point at a monster and press △'] },
];
for (const t of TOYS) HOW[`toy-${t.id}`] = t.how;

/** What a toy looks like: it points along +z, the hand holds it at (0, 0, 0). */
export function toyModel(id: ToyId) {
  const g = new THREE.Group(), k = new Kit(); let o: THREE.MeshStandardMaterialParameters = { roughness: 0.4 };
  switch (id) {
    case 'bubbles': k.box(0.09, 0.2, 0.1, 0xff5ca8, 0, -0.04, 0, { rx: 0.25 }).box(0.13, 0.15, 0.4, 0xff5ca8, 0, 0.1, 0.12).cyl(0.075, 0.075, 0.2, 0x7fd8ff, 0, 0.24, 0.04, {}, 16).cyl(0.03, 0.03, 0.05, WHITE, 0, 0.36, 0.04, {}, 12).add(new THREE.TorusGeometry(0.11, 0.024, 8, 22), 0xffd23f, 0, 0.1, 0.42).add(new THREE.TorusGeometry(0.06, 0.018, 8, 18), 0x6fe04a, 0, 0.1, 0.36); break;
    case 'squirt': k.box(0.09, 0.22, 0.11, 0x3f9a3a, 0, -0.05, 0, { rx: 0.25 }).box(0.13, 0.13, 0.5, 0x5fcf3a, 0, 0.1, 0.15).ball(0.13, 0xff8a1f, 0, 0.26, 0.02, { sz: 1.5 }).cyl(0.03, 0.04, 0.22, 0xff8a1f, 0, 0.1, 0.5, { rx: L }, 12).box(0.05, 0.06, 0.16, 0xffd23f, 0, 0.0, 0.3); break;
    case 'boomerang': for (const s of [-1, 1]) k.box(0.13, 0.035, 0.5, 0xc8783a, s * 0.15, 0, 0.18, { ry: s * -0.68 }).box(0.135, 0.037, 0.08, 0xffd23f, s * 0.23, 0, 0.28, { ry: s * -0.68 }).box(0.135, 0.037, 0.05, 0xe0304a, s * 0.28, 0, 0.35, { ry: s * -0.68 }).ball(0.066, 0x2ec4b6, s * 0.31, 0, 0.38, { sy: 0.27 }); k.ball(0.09, 0xc8783a, 0, 0, 0.0, { sy: 0.2 }); break;
    case 'teeth': { for (const s of [-1, 1]) k.ball(0.075, WHITE, s * 0.09, 0.0, 0.05, { sx: 1.2, sy: 0.35, sz: 1.6 }); k.cyl(0.02, 0.02, 0.12, 0xe0a92e, 0.2, 0.12, -0.06, { rz: L }, 8).add(new THREE.TorusGeometry(0.05, 0.02, 8, 16), 0xe0a92e, 0.29, 0.12, -0.06, { ry: 0 }); const jaw = (up: number) => { const j = new Kit(), e = new THREE.TorusGeometry(0.13, 0.05, 8, 18, PI).rotateX(L); j.add(e, 0xe0506a, 0, up * 0.045, 0, { sz: 1.3 }); for (let i = 0; i < 6; i++) { const a = PI * (0.1 + i * 0.16); j.box(0.055, 0.075, 0.035, 0xffffff, Math.cos(a) * 0.14, 0, Math.sin(a) * 0.18, { ry: L - a }); } return j; }; const lo = new THREE.Group(), hi = new THREE.Group(); lo.position.y = 0.09; hi.position.set(0, 0.19, -0.03); jaw(-1).mesh(lo, { roughness: 0.3 }); jaw(1).mesh(hi, { roughness: 0.3 }); for (const s of [-1, 1]) { const e = new Kit(); e.ball(0.055, 0xffffff, s * 0.07, 0.11, 0.06).ball(0.026, INK, s * 0.07, 0.115, 0.105); e.mesh(hi); } g.add(lo, hi); g.userData.jaw = hi; break; }
    case 'whoopee': k.ball(0.22, 0xe0506a, 0, 0, 0.2, { sy: 0.36 }).box(0.1, 0.02, 0.2, 0xe0506a, 0, 0, 0.46).box(0.14, 0.022, 0.05, 0xc03a55, 0, 0, 0.56).ball(0.03, INK, -0.06, 0.075, 0.24).ball(0.03, INK, 0.06, 0.075, 0.24).add(new THREE.TorusGeometry(0.05, 0.012, 6, 12, PI), INK, 0, 0.08, 0.16, { rx: -L }); break;
    case 'kite': k.cyl(0.05, 0.05, 0.22, 0xc98a4a, 0, 0, 0.02, { rz: L }, 12).cyl(0.075, 0.075, 0.1, 0xff5ca8, 0, 0, 0.02, { rz: L }, 14); break;
    case 'pogo': k.cyl(0.035, 0.035, 1.15, 0xc8ccd8, 0, 0.62, 0, {}, 12).cyl(0.075, 0.075, 0.5, 0x3d8bff, 0, 0.5, 0, {}, 16).box(0.62, 0.05, 0.06, INK, 0, 1.18, 0).box(0.16, 0.08, 0.08, 0xff5ca8, -0.27, 1.18, 0).box(0.16, 0.08, 0.08, 0xff5ca8, 0.27, 1.18, 0).box(0.56, 0.05, 0.16, 0xffd23f, 0, 0.02, 0); { const s = new Kit(); for (let i = 0; i < 5; i++) s.add(new THREE.TorusGeometry(0.06, 0.014, 6, 16), 0xff7a3d, 0, -0.06 - i * 0.07, 0, { rx: L }); s.cyl(0.03, 0.03, 0.4, 0xc8ccd8, 0, -0.2, 0, {}, 8).ball(0.065, INK, 0, -0.41, 0, { sy: 0.7 }); const q = new THREE.Group(); s.mesh(q); g.add(q); g.userData.spring = q; } break;
    case 'wand': { k.cyl(0.022, 0.03, 0.62, 0x4a2a8a, 0, 0, 0.3, { rx: L }, 10).cyl(0.034, 0.034, 0.06, 0xffd23f, 0, 0, 0.58, { rx: L }, 10); const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + L, q = i % 2 ? 0.06 : 0.14; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } const e = new Kit().add(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), 0xffe14d, 0, 0, 0.62); e.mesh(g, { emissive: 0xffc928, emissiveIntensity: 0.6 }); break; }
  }
  k.mesh(g, o); g.traverse((m) => { m.userData.noCollide = true; m.userData.noHide = true; }); return g;
}
/** The kite itself: a small dragon's face with a long tail of ribbons. */
export function kiteModel() {
  const g = new THREE.Group(), k = new Kit(), s = new THREE.Shape(); for (const [x, y] of [[0, 1.0], [0.75, 0.15], [0, -1.0], [-0.75, 0.15]]) x || y > 0.9 ? s.lineTo(x, y) : s.lineTo(x, y); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
  k.add(e, 0xe0304a, 0, 0, 0).add(e, 0xffc928, 0, 0.05, 0.012, { sx: 0.72, sy: 0.72 }); for (const q of [-1, 1]) k.ball(0.15, 0xffffff, q * 0.17, 0.26, 0.04, { sz: 0.3 }).ball(0.07, INK, q * 0.15, 0.25, 0.09, { sz: 0.3 }).cone(0.07, 0.24, 0x2ec4b6, q * 0.22, 0.62, 0.03, { rz: -q * 0.3 }, 6); k.add(new THREE.TorusGeometry(0.16, 0.022, 6, 16, PI), INK, 0, -0.06, 0.05, { rz: PI }); for (let i = 0; i < 4; i++) k.cone(0.03, 0.07, 0xffffff, (i - 1.5) * 0.08, -0.16 - (i % 3 ? 0.05 : 0), 0.05, { rx: PI }, 5); k.mesh(g, { side: THREE.DoubleSide });
  return g;
}
export interface ToyTools { player: Player; cam: FollowCam; ui: LearnUi; sp: Sparkles; learner: () => Learner | null; crowd: Walker[]; pad: () => boolean; stopRides: () => void; groundAt: (x: number, z: number) => number }

const NB = 70, ND = 90, NT = 9;
export class Toys {
  readonly group = new THREE.Group(); /** the toy in the child's hand */ on: ToyId | null = null; live = false; /** the store's bouncy clowns */ targets: Target[] = [];
  private hand = new Map<ToyId, THREE.Group>(); private breath: Breath; private t = 0; private puff = 0; private was = false; private talk = 0; private mine = false; private a = V(); private b = V(); private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion();
  private bubbles: { p: THREE.Vector3; v: THREE.Vector3; r: number; t: number; max: number }[] = []; private bub: THREE.InstancedMesh; private drops: { p: THREE.Vector3; v: THREE.Vector3; y: number }[] = []; private drop: THREE.InstancedMesh;
  private boom: { t: number; p: THREE.Vector3; f: THREE.Vector3; g: THREE.Group } | null = null; private boomG: THREE.Group; private teeth: { p: THREE.Vector3; h: number; t: number; hop: number; w: Walker | null; bit: number } | null = null; private teethG: THREE.Group; private whoop: { t: number; from: THREE.Vector3; to: THREE.Vector3; w: Walker | null; done: boolean } | null = null; private whoopG: THREE.Group;
  private kite: THREE.Group; private tail: THREE.InstancedMesh; private tailAt: THREE.Vector3[] = []; private line: THREE.Line; private loop = 0; private sized = new Map<Walker, { k: number; to: number; t: number }>(); private spell: { t: number; from: THREE.Vector3; to: THREE.Vector3 } | null = null; private squash = 0;
  constructor(private scene: THREE.Scene, private k: ToyTools) {
    const G = this.group; G.name = 'toys'; scene.add(G); this.breath = new Breath(G);
    for (const t of TOYS) { const m = toyModel(t.id), h = new THREE.Group(); h.add(m); if (t.id !== 'pogo') { h.position.set(0, -0.31, 0.02); h.rotation.x = L; } h.visible = false; G.add(h); this.hand.set(t.id, h); }
    this.boomG = toyModel('boomerang'); this.teethG = toyModel('teeth'); this.teethG.scale.setScalar(1.7); this.whoopG = toyModel('whoopee'); this.whoopG.scale.setScalar(1.7); this.kite = kiteModel(); for (const g of [this.boomG, this.teethG, this.whoopG, this.kite]) { g.visible = false; G.add(g); } this.boomG.scale.setScalar(1.5);
    const inst = (geo: THREE.BufferGeometry, m: THREE.Material, n: number) => { const q = new THREE.InstancedMesh(geo, m, n); q.count = 0; q.frustumCulled = false; G.add(q); return q; };
    this.bub = inst(new THREE.SphereGeometry(1, 18, 14), new THREE.MeshPhysicalMaterial({ color: 0xe0faff, transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0, iridescence: 1, iridescenceIOR: 1.4, depthWrite: false, emissive: 0x7ad8e8, emissiveIntensity: 0.14 }), NB); this.bub.renderOrder = 6;
    this.drop = inst(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6fc8ff, roughness: 0.1, emissive: 0x2a88d8, emissiveIntensity: 0.35 }), ND);
    this.tail = inst(new THREE.BoxGeometry(0.34, 0.2, 0.02), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide }), NT); this.tail.castShadow = true; for (let i = 0; i < NT; i++) { this.tail.setColorAt(i, new THREE.Color([0xffc928, 0x2ec4b6, 0xff5ca8, 0x3d8bff][i % 4])); this.tailAt.push(V()); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3).setUsage(THREE.DynamicDrawUsage)); this.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xf4f4f4 })); this.line.frustumCulled = false; this.line.visible = false; G.add(this.line);
    G.traverse((o) => { o.userData.noCollide = true; o.userData.noHide = true; });
  }
  get own(): ToyId[] { const l = this.k.learner()?.p.toys ?? []; return TOYS.filter((t) => l.includes(t.id)).map((t) => t.id); }
  get how() { return this.on ? `toy-${this.on}` : null; }
  /** back to the town, before a room is taken down */
  home() { this.take(null); this.scene.add(this.group); }
  /** a toy in the hand, or nothing */
  take(id: ToyId | null) {
    if (id === this.on) return; this.calm(); this.on = id; if (id) { this.k.stopRides(); const p = this.k.player.position; this.k.sp.burst(this.a.set(p.x, p.y + 1, p.z), 24, undefined, 3.4, 0.11, -3); }
  }
  /** from the backpack */
  async choose() {
    const own = this.own, now = this.on, i = await this.k.ui.story('🧸', '<p style="font-size:30px;font-weight:700;margin:6px 0">What do you want to play with?</p>', [...own.map((id) => { const t = TOYS.find((q) => q.id === id)!; return { text: `${t.icon} ${t.name}` }; }), { text: now ? '🎒 Put it away' : 'Never mind' }], 'What do you want to play with?');
    this.take(own[i] ?? null);
  }
  private calm() {
    const P = this.k.player; for (const h of this.hand.values()) { h.visible = false; if (h.parent !== this.group) this.group.add(h); } if (P.arms === this.arms) P.arms = null; if (this.mine) { P.power = null; this.mine = false; }
    this.boom = this.teeth = this.whoop = null; this.boomG.visible = this.teethG.visible = this.whoopG.visible = this.kite.visible = this.line.visible = false; this.tail.count = 0; this.live = false; this.was = false; this.loop = 0;
  }
  private fire = false; private busyHand = false;
  private arms = (kid: { arms: THREE.Object3D[]; elbows: THREE.Object3D[] }) => {
    if (this.on === 'pogo') { for (let i = 0; i < 2; i++) { kid.arms[i].rotation.set(-0.75, 0, (i ? 1 : -1) * 0.1); kid.elbows[i].rotation.set(-0.75, 0, 0); } return; }
    if (this.on === 'kite') { kid.arms[1].rotation.set(-1.9 + Math.sin(this.t * 3) * 0.08, 0, 0.1); kid.elbows[1].rotation.set(-0.3, 0, 0); return; }
    const u = this.fire || this.busyHand; kid.arms[1].rotation.set(u ? -1.52 : -0.62, 0, 0.05); kid.elbows[1].rotation.set(u ? 0 : -0.85, 0, 0);
  };
  private line_(w: Walker | null, l: string[]) { if (this.talk > 0) return; this.talk = 4.5; say(pick(l), monsterVoice(w?.m.seed ?? 5, w?.m.size ?? 1)); }
  private react(w: Walker, kind: 'dance' | 'bounce' | 'flop' | 'wobble', dur: number, lift = 0) { if (!w.silly || w.silly.kind !== kind) w.silly = { kind, t: 0, dur }; if (lift) w.lift = Math.max(w.lift ?? 0, lift); }
  /** the monster (or clown) nearest to `at`; with `f`: only in front */
  private nearest(at: THREE.Vector3, r: number, f?: THREE.Vector3) { let b: Walker | null = null, d = r; for (const w of this.k.crowd) { if (w.duel || Math.abs(w.pos.y - at.y) > 4) continue; const x = w.pos.x - at.x, z = w.pos.z - at.z, q = Math.hypot(x, z); if (q < d && (!f || (x * f.x + z * f.z) / Math.max(q, 0.1) > 0.6)) { d = q; b = w; } } return b; }
  private hits(p: THREE.Vector3, r: number) { for (const q of this.targets) if (q.on && Math.hypot(q.p.x - p.x, q.p.z - p.z) < r + 0.7 && Math.abs(p.y - q.p.y - 1) < 2) q.hit(); }

  /** `out`: on foot with free hands. `fire`: F or △ held. */
  update(dt: number, out: boolean, fire: boolean, height: number) {
    this.t += dt; this.puff -= dt; this.talk -= dt; this.breath.update(dt, height); this.bubble(dt); this.water(dt); this.grow(dt);
    const P = this.k.player, S = this.k.sp, p = P.position, id = this.on; const live = !!id && out && !P.swimming && !P.carry && !P.climbing; this.fire = fire && live;
    if (!live) { if (this.live) { const keep = this.on; this.calm(); this.on = keep; } return; }
    if (!this.live) { this.live = true; this.tailAt.forEach((q) => q.copy(p)); this.kite.position.set(p.x, p.y + 3, p.z); }
    let top: THREE.Object3D = P.mesh; while (top.parent) top = top.parent; if (this.group.parent !== top) top.add(this.group);
    const h = this.hand.get(id!)!, want = id === 'pogo' ? P.kid.inner : P.kid.elbows[1]; if (h.parent !== want) want.add(h); P.arms = this.arms;
    const press = fire && !this.was; this.was = fire; const f = this.b.set(Math.sin(P.facing), 0, Math.cos(P.facing)).clone(), tip = (d: number, up = 0.1) => { P.mesh.updateMatrixWorld(true); return h.localToWorld(V(0, up, d)); }; const floor = (x: number, z: number, y: number) => (p.x > 3000 ? y : this.k.groundAt(x, z));
    h.visible = !(id === 'boomerang' && this.boom) && !(id === 'teeth' && this.teeth) && !(id === 'whoopee' && this.whoop); this.busyHand = id === 'whoopee' && !!this.whoop && this.whoop.t < 0.3 || id === 'boomerang' && !!this.boom && (this.boom.t < 0.25 || this.boom.t > 1.3) || !!this.spell;
    switch (id) {
      case 'bubbles': if (fire && this.puff <= 0 && this.bubbles.length < NB) { this.puff = 0.055; const q = tip(0.5); this.bubbles.push({ p: q, v: f.clone().multiplyScalar(3.4 + Math.random() * 1.6).add(V(P.vel.x * 0.6 + (Math.random() - 0.5) * 1.3, 0.5 + Math.random(), P.vel.z * 0.6 + (Math.random() - 0.5) * 1.3)), r: Math.random() < 0.12 ? 0.55 : 0.12 + Math.random() * 0.2, t: 0, max: 4 + Math.random() * 3 }); } break;
      case 'squirt': if (fire) { this.puff = 0; for (let i = 0; i < 2 && this.drops.length < ND; i++) this.drops.push({ p: tip(0.6).addScaledVector(f, i * 0.15), v: f.clone().multiplyScalar(15 + Math.random()).add(V(P.vel.x * 0.5 + (Math.random() - 0.5) * 0.6, 2.6 + Math.random() * 0.5, P.vel.z * 0.5 + (Math.random() - 0.5) * 0.6)), y: p.y }); } break;
      case 'boomerang': {
        if (press && !this.boom) { this.boom = { t: 0, p: V(p.x, p.y + 1.1, p.z), f, g: this.boomG }; }
        const o = this.boom; if (o) { o.t += dt; const u = o.t / 1.55, side = V(o.f.z, 0, -o.f.x), c = (1 - Math.cos(Math.min(1, u) * PI * 2)) / 2, home = V(p.x, p.y + 1.1, p.z), from = o.p.clone().lerp(home, Math.min(1, u)); this.boomG.visible = true; this.boomG.scale.setScalar(1.7); this.boomG.position.copy(from).addScaledVector(o.f, c * 13).addScaledVector(side, Math.sin(Math.min(1, u) * PI * 2) * -4).setY(from.y + Math.sin(u * PI) * 0.7); this.boomG.rotation.set(0.25, o.t * 22, 0); for (const w of this.k.crowd) if (!w.duel && Math.hypot(w.pos.x - this.boomG.position.x, w.pos.z - this.boomG.position.z) < 1.1 + w.r && Math.abs(w.pos.y - this.boomG.position.y) < 3) { this.react(w, 'bounce', 1.6, 1.4); this.line_(w, ['Hey! It bonked me!', 'Bonk!', 'What was that?', 'It went round me!']); } this.hits(this.boomG.position, 1); if (u >= 1) { this.boom = null; this.boomG.visible = false; S.burst(home, 12, [0xffd23f, 0xffffff], 3, 0.1, -3); if (this.talk <= 0) { this.talk = 6; say(pick(['Caught it!', 'Got it!', 'Ha! It came back!']), { pitch: 1.35, rate: 1.05 }); } } } break; }
      case 'teeth': {
        if (press && !this.teeth) { this.teeth = { p: V(p.x + f.x * 0.9, p.y, p.z + f.z * 0.9), h: P.facing, t: 0, hop: 0, w: null, bit: 0 }; this.teethG.visible = true; if (this.talk <= 0) { this.talk = 3; say('Chomp, chomp, chomp!', { pitch: 1.9, rate: 1.4 }); } }
        const o = this.teeth; if (o) { o.t += dt; o.bit -= dt; if (!o.w || o.w.duel) o.w = this.nearest(o.p, 26); const w = o.w; let gx = o.p.x + Math.sin(o.h) * 5, gz = o.p.z + Math.cos(o.h) * 5; if (w) { gx = w.pos.x; gz = w.pos.z; } const want2 = Math.atan2(gx - o.p.x, gz - o.p.z) + (o.bit > 0 ? PI : 0) + Math.sin(o.t * 5) * 0.4; o.h += Math.atan2(Math.sin(want2 - o.h), Math.cos(want2 - o.h)) * Math.min(1, dt * 7); const v = o.bit > 0 ? 4 : 7.5; o.p.x += Math.sin(o.h) * v * dt; o.p.z += Math.cos(o.h) * v * dt; const y = floor(o.p.x, o.p.z, p.y); if (y > -5) o.p.y += (y - o.p.y) * Math.min(1, dt * 14);
          if (w && o.bit <= 0 && Math.hypot(gx - o.p.x, gz - o.p.z) < 0.9 + w.r) { this.react(w, 'bounce', 2.4, 2.6); S.burst(V(w.pos.x, w.pos.y + 1, w.pos.z), 14, [0xffffff, 0xff5c7a], 4, 0.12, -6); this.talk = 0; this.line_(w, ['Aaah! Teeth!', 'They are biting my toes!', 'Get them off! Hee hee!', 'My tail! Ha ha ha!', 'Who needs a dentist?']); o.bit = 1.1; o.w = null; }
          this.hits(o.p, 0.6); this.teethG.position.set(o.p.x, o.p.y + Math.abs(Math.sin(o.t * 17)) * 0.16, o.p.z); this.teethG.rotation.set(0, o.h, Math.sin(o.t * 17) * 0.09); this.teethG.userData.jaw.rotation.x = -Math.abs(Math.sin(o.t * 21)) * 0.6; if (o.t > 11) { S.burst(o.p.clone().setY(o.p.y + 0.4), 16, [0xffffff, 0xffd23f], 3, 0.1, -2); this.teeth = null; this.teethG.visible = false; } } break; }
      case 'whoopee': {
        if (press && !this.whoop) { const w = this.nearest(p, 15, f), to = w ? V(w.pos.x, w.pos.y, w.pos.z) : V(p.x + f.x * 5, p.y, p.z + f.z * 5); if (!w) { const y = floor(to.x, to.z, p.y); if (y > -5) to.y = y; } this.whoop = { t: 0, from: tip(0.3), to, w, done: false }; this.whoopG.visible = true; }
        const o = this.whoop; if (o) { o.t += dt; const u = Math.min(1, o.t / 0.65); if (o.w && !o.done) o.to.set(o.w.pos.x, o.w.pos.y, o.w.pos.z); this.whoopG.position.copy(o.from).lerp(o.to, u); this.whoopG.position.y += Math.sin(u * PI) * 2.2 + 0.08; this.whoopG.rotation.set(o.done ? 0 : o.t * 9, P.facing, 0); const s = o.done ? 1.7 * (1 + Math.sin(o.t * 60) * 0.12 * Math.max(0, 1 - (o.t - 0.65))) : 1.7; this.whoopG.scale.set(s, o.done ? s * 0.6 : s, s);
          if (u >= 1 && !o.done) { o.done = true; this.breath.burst(this.a.set(o.to.x, o.to.y + 0.4, o.to.z), 'stink', 30, 1.5); this.k.cam.kick(0.05, 0.25); this.hits(o.to, 5); for (const w of this.k.crowd) if (!w.duel && Math.hypot(w.pos.x - o.to.x, w.pos.z - o.to.z) < 9 && Math.abs(w.pos.y - o.to.y) < 4) this.react(w, w === o.w ? 'bounce' : 'flop', w === o.w ? 1.4 : 3, w === o.w ? 3.4 : 0); this.talk = 0; say('Pfffffffft!', { pitch: 0.5, rate: 0.7 }); setTimeout(() => say(pick(['It was not me!', 'Excuse me!', 'Ha ha ha! Who did that?', 'That was a good one!', 'I sat on something!']), monsterVoice(o.w?.m.seed ?? 5, o.w?.m.size ?? 1)), 900); this.talk = 5; }
          if (o.t > 2.6) { this.whoop = null; this.whoopG.visible = false; } } break; }
      case 'kite': {
        const v = Math.min(12, Math.hypot(P.vel.x, P.vel.z)), kt = this.kite; if (press && this.loop <= 0) { this.loop = 1.3; if (this.talk <= 0) { this.talk = 5; say(pick(['Woo hoo! A loop!', 'Look at it go!', 'Round and round!']), { pitch: 1.35, rate: 1.05 }); } } /* up in front, where the camera can see it */ const cp = this.k.cam.camera.position, cl = Math.hypot(p.x - cp.x, p.z - cp.z) || 1, ux = (p.x - cp.x) / cl, uz = (p.z - cp.z) / cl, hi = 3.9 + v * 0.14, far = 6.5 + v * 0.2, to = this.a.set(p.x + ux * far - uz * (2.2 + Math.sin(this.t * 0.7) * 1.4), p.y + hi + Math.sin(this.t * 1.3) * 0.5, p.z + uz * far + ux * (2.2 + Math.sin(this.t * 0.7) * 1.4)); if (this.loop > 0) { this.loop -= dt; const a = (1.3 - this.loop) / 1.3 * PI * 4, r = 1.9 * Math.min(1, this.loop * 3, (1.3 - this.loop) * 6); to.x += Math.sin(a) * r * uz; to.z -= Math.sin(a) * r * ux; to.y += (Math.cos(a) - 1) * r * 0.8 + r; }
        kt.visible = true; kt.position.lerp(to, Math.min(1, dt * (this.loop > 0 ? 14 : 5))); kt.lookAt(cp.x, cp.y - 2, cp.z); kt.rotateZ(Math.sin(this.t * 2.2) * 0.22);
        let last = kt.localToWorld(V(0, -1, 0)); this.tailAt.forEach((q, i) => { const d = q.clone().sub(last); d.y -= dt * 3; const l = d.length() || 1; q.copy(last).addScaledVector(d, Math.min(1, 0.34 / l)); this.q.setFromEuler(new THREE.Euler(Math.sin(this.t * 5 + i) * 0.4, this.t * 0.6 + i * 0.5, Math.sin(this.t * 4 + i * 0.9) * 0.6)); this.tail.setMatrixAt(i, this.m4.compose(q, this.q, this.b.setScalar(1 - i * 0.05))); last = q; }); this.tail.count = NT; this.tail.instanceMatrix.needsUpdate = true;
        const s = tip(0.05, 0), e = kt.position, A = this.line.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 16; i++) { const u = i / 15; A.setXYZ(i, s.x + (e.x - s.x) * u, s.y + (e.y - s.y) * u - Math.sin(u * PI) * 0.8, s.z + (e.z - s.z) * u); } A.needsUpdate = true; this.line.visible = true; break; }
      case 'pogo': {
        this.mine = true; P.power = { speed: 1.25, jump: 9, more: 0, size: 1, fly: 1 }; this.squash = Math.max(0, this.squash - dt * 5); if (P.grounded && this.puff <= 0) { this.puff = 0.12; P.bounce(fire ? 17 : 8.5); this.squash = 1; if (fire) { this.k.cam.kick(0.03, 0.15); S.burst(this.a.set(p.x, p.y + 0.1, p.z), 14, [0x3d8bff, 0xffd23f, 0xffffff], 4, 0.1, -6); if (this.talk <= 0) { this.talk = 6; say(pick(['Boing!', 'Boiiing!', 'Up, up, up!']), { pitch: 1.5, rate: 1 }); } } }
        const sp = h.userData.spring ?? h.children[0].userData.spring; sp.scale.y = 1 - this.squash * 0.75; h.position.set(0, 0.06, 0.24); h.rotation.set(-0.06, 0, 0); break; }
      case 'wand': {
        if (press && !this.spell) { const w = this.nearest(p, 16, f), from = tip(0.7, 0), to = w ? V(w.pos.x, w.pos.y + 1, w.pos.z) : from.clone().addScaledVector(f, 7); this.spell = { t: 0, from, to }; if (w) { const s = this.sized.get(w), n = !s || s.to === 1 ? 0.35 : s.to < 1 ? 2.3 : 1; this.sized.set(w, { k: s?.k ?? 1, to: n, t: -0.35 }); this.talk = 0; setTimeout(() => this.line_(w, n < 1 ? ['Eek! I am teeny tiny!', 'Hey! Who made everything so big?', 'I am as small as a cookie!'] : n > 1 ? ['WOW! I am ENORMOUS!', 'I can see my house from here!', 'HELLO DOWN THERE!'] : ['Phew! I am me again!', 'That was fun! Do it again!']), 500); } this.hits(to, 2.5); if (this.talk <= -1) say(pick(['Abra ca dabra!', 'Hocus pocus!', 'Bibbidi bobbidi boo!']), { pitch: 1.4, rate: 1.1 }); }
        if (Math.random() < dt * 14) S.burst(tip(0.68, 0), 1, [0xffe14d, 0xffffff, 0xff8ad0], 0.8, 0.09, -1); const o = this.spell; if (o) { o.t += dt * 2.8; S.burst(this.a.copy(o.from).lerp(o.to, Math.min(1, o.t)), 4, [0xffe14d, 0xb58cff, 0xff8ad0, 0xffffff], 1.4, 0.14, -1); if (o.t >= 1) { S.burst(o.to, 46, [0xffe14d, 0xb58cff, 0xff8ad0, 0xffffff], 5, 0.14, -2); this.spell = null; } } break; }
    }
  }
  private bubble(dt: number) {
    const B = this.bubbles; if (!B.length && !this.bub.count) return;
    for (let i = B.length - 1; i >= 0; i--) { const q = B[i]; q.t += dt; q.v.multiplyScalar(Math.max(0, 1 - dt * 0.9)); q.v.y += (0.45 - q.v.y) * dt * 0.8; q.p.addScaledVector(q.v, dt); q.p.x += Math.sin(this.t * 2 + i) * dt * 0.25; let pop = q.t > q.max; for (const w of this.k.crowd) if (!w.duel && Math.abs(q.p.y - w.pos.y - 1) < 1.4 && Math.hypot(w.pos.x - q.p.x, w.pos.z - q.p.z) < w.r + q.r) { pop = true; this.react(w, 'dance', 2.6); this.line_(w, ['Bubbles! Bubbles!', 'Pop! Pop! Pop!', 'I love bubbles!', 'One popped on my nose!']); } for (const o of this.targets) if (o.on && Math.hypot(o.p.x - q.p.x, o.p.z - q.p.z) < 0.7 + q.r && Math.abs(q.p.y - o.p.y - 1.2) < 1.3) { pop = true; o.hit(); } if (pop) { this.k.sp.burst(q.p, 5, [0xffffff, 0x9fe8ff, 0xffb8e8], 1.6, 0.08, -3); B.splice(i, 1); } }
    this.bub.count = B.length; B.forEach((q, i) => { const r = q.r * Math.min(1, q.t * 5), w = Math.sin(q.t * 9 + i) * 0.08 * Math.max(0, 1 - q.t); this.bub.setMatrixAt(i, this.m4.makeScale(r * (1 + w), r * (1 - w), r * (1 + w)).setPosition(q.p)); }); this.bub.instanceMatrix.needsUpdate = true;
  }
  private water(dt: number) {
    const D = this.drops; if (!D.length && !this.drop.count) return;
    for (let i = D.length - 1; i >= 0; i--) { const q = D[i]; q.v.y -= 13 * dt; q.p.addScaledVector(q.v, dt); let hit = q.p.y < q.y + 0.05; for (const w of this.k.crowd) if (!w.duel && Math.abs(q.p.y - w.pos.y - 1) < 1.4 && Math.hypot(w.pos.x - q.p.x, w.pos.z - q.p.z) < w.r + 0.3) { hit = true; this.react(w, 'wobble', 1.8); this.line_(w, ['Hee hee! That tickles!', 'I needed a bath!', 'Splish splash!', 'You got me all wet!', 'Is it raining?']); } for (const o of this.targets) if (o.on && Math.hypot(o.p.x - q.p.x, o.p.z - q.p.z) < 0.8 && Math.abs(q.p.y - o.p.y - 1) < 1.3) { o.hit(); hit = true; } if (hit) { if (Math.random() < 0.4) this.k.sp.burst(q.p, 3, [0x9fdcff, 0xffffff], 2, 0.07, -9); D.splice(i, 1); } }
    this.drop.count = D.length; D.forEach((q, i) => { this.q.setFromUnitVectors(V(0, 0, 1), this.a.copy(q.v).normalize()); this.drop.setMatrixAt(i, this.m4.compose(q.p, this.q, this.b.set(1, 1, 3))); }); this.drop.instanceMatrix.needsUpdate = true;
  }
  /** monsters the wand made tiny or giant; after a while they are themselves again */
  private grow(dt: number) { for (const [w, s] of this.sized) { s.t += dt; if (s.t < 0) continue; if (w.duel) { this.sized.delete(w); continue; } if (s.t > 14) s.to = 1; s.k += (s.to - s.k) * Math.min(1, dt * 6); const j = 1 + Math.sin(s.t * 18) * 0.12 * Math.max(0, 1 - s.t * 1.4); w.m.g.scale.setScalar(w.m.size * s.k * j); if (s.to === 1 && Math.abs(s.k - 1) < 0.01) { w.m.g.scale.setScalar(w.m.size); this.sized.delete(w); } } }
}
