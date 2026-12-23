// Ninjas who live somewhere: a pair of them in almost every part of the world. Some hide under a
// bush, a cactus, a snowman or a crate and tiptoe closer whenever nobody looks; others train on
// bamboo poles, spar, hang upside down, stand on each other's heads or float while they think.
// E finds them out: BOO, a somersault and a high five. Two ninjas play all the places: they are
// always at the one nearest to the child.
import * as THREE from 'three';
import { Kit } from './kit';
import type { Usable } from './interiors';
import type { Player } from '../actors/player';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import type { Learner } from '../learn/engine';
import { say, monsterVoice } from '../audio/voice';
import { LOOKS, makeNinja } from './ninja';
import { shine } from './park/ride';
import { thin } from '../engine/thin';
// @ts-ignore preview code is plain JS
import { poseMonster } from './v2/actors.js';

type Act = 'bush' | 'cactus' | 'snowman' | 'crate' | 'poles' | 'spar' | 'stack' | 'hang' | 'float';
/** `y`: up on a roof, so the ground is not looked for */
export interface NinjaSpot { id: string; x: number; z: number; act: Act; y?: number; /** nobody is here now */ off?: () => boolean }
export interface SpotTools {
  sp: Sparkles; fx: Particles; player: Player; camera: THREE.Camera; learner(): Learner | null; onCoins(): void;
  groundAt(x: number, z: number): number | null; free(x: number, z: number): boolean; toast(t: string, secs: number): void;
  R: any; world: any;
}
interface One { m: any; g: THREE.Group; tails: THREE.Object3D; hide: THREE.Group; costume: Partial<Record<Act, THREE.Mesh>>; home: THREE.Vector3; at: THREE.Vector3; ry: number; walk: number; show: number; flip: number; i: number; from?: THREE.Vector3 }
const HIDING: Act[] = ['bush', 'cactus', 'snowman', 'crate'], WORD: Partial<Record<Act, string>> = { bush: 'bush', cactus: 'cactus', snowman: 'snowman', crate: 'box' };
const PRETEND: Partial<Record<Act, string[]>> = {
  bush: ['I am just a bush.', 'Rustle, rustle.', 'Nobody here but us bushes.'], cactus: ['I am a cactus. Ouch.', 'Prickle, prickle.', 'Do not hug me. I am a cactus.'],
  snowman: ['Brrr. I am a snowman.', 'I am made of snow. Really.', 'Snowmen do not walk. Everybody knows that.'], crate: ['I am a box.', 'Boxes do not giggle. Hee hee.', 'This box is empty. Go away.'],
};
const BOO = ['BOO! It was us!', 'Surprise! Ninjas!', 'You found us! How did you do that?'], FIVE = ['Yeah! Ninja friends!', 'Woo! Nice one!', 'You would make a great ninja!'];
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const near = 85, POLES: [number, number, number][] = [[0, 0, 1.5], [1.9, 0.5, 2.1], [2.6, 2.4, 1.3], [0.7, 2.9, 2.4], [-1.1, 1.7, 1.8]];

/** what a ninja hides under, with room for two feet below */
function costume(a: Act): THREE.Mesh {
  const k = new Kit(), o = new THREE.Group();
  if (a === 'bush') { for (const [x, y, z, r, c] of [[0, 0.95, 0, 0.95, 0x3f9b46], [0.6, 0.75, 0.2, 0.62, 0x4fb457], [-0.6, 0.8, 0.1, 0.66, 0x37893f], [0.15, 1.5, -0.1, 0.66, 0x5cc163], [-0.1, 0.8, -0.6, 0.6, 0x3f9b46], [0.1, 0.7, 0.62, 0.55, 0x4fb457]] as const) k.add(new THREE.IcosahedronGeometry(r, 1), c, x, y, z); for (let i = 0; i < 9; i++) { const t = i * 2.4; k.ball(0.1, [0xff6b8b, 0xffd23f][i % 2], Math.cos(t) * 0.88, 0.75 + (i % 3) * 0.35, Math.sin(t) * 0.8); } }
  else if (a === 'cactus') { k.cyl(0.62, 0.7, 2.3, 0x4f9d5b, 0, 1.4, 0, {}, 14).ball(0.62, 0x4f9d5b, 0, 2.55, 0).cyl(0.24, 0.24, 0.7, 0x5bb068, 0.85, 1.6, 0, { rz: Math.PI / 2 }).cyl(0.24, 0.24, 0.8, 0x5bb068, 1.15, 2.0, 0).ball(0.24, 0x5bb068, 1.15, 2.4, 0).ball(0.24, 0x5bb068, 1.15, 1.6, 0).cyl(0.22, 0.22, 0.6, 0x5bb068, -0.8, 1.2, 0, { rz: Math.PI / 2 }).cyl(0.22, 0.22, 0.6, 0x5bb068, -1.05, 1.5, 0).ball(0.22, 0x5bb068, -1.05, 1.8, 0).ball(0.22, 0x5bb068, -1.05, 1.2, 0).ball(0.2, 0xff6fae, 0.1, 3.18, 0.05).ball(0.13, 0xffd23f, 0.1, 3.3, 0.05); for (let i = 0; i < 26; i++) { const t = i * 2.4, y = 0.5 + (i % 9) * 0.26; k.cone(0.03, 0.16, 0xf5efcf, Math.cos(t) * 0.68, y, Math.sin(t) * 0.68, { rz: -Math.cos(t) * 1.5, rx: Math.sin(t) * 1.5 }, 5); } }
  else if (a === 'snowman') { k.ball(0.98, 0xdfe9f4, 0, 0.98, 0).ball(0.68, 0xe6eef7, 0, 2.15, 0).cone(0.1, 0.55, 0xff8a2f, 0, 2.15, 0.85, { rx: Math.PI / 2 }).cyl(0.42, 0.42, 0.62, 0x2b2f45, 0, 2.98, 0).cyl(0.68, 0.68, 0.08, 0x2b2f45, 0, 2.68, 0).cyl(0.43, 0.43, 0.14, 0xff5d73, 0, 2.78, 0).add(new THREE.TorusGeometry(0.62, 0.13, 8, 20), 0xff5d73, 0, 1.72, 0, { rx: Math.PI / 2 }).box(0.24, 0.8, 0.1, 0xff5d73, 0.35, 1.35, 0.82, { rz: 0.12 }); for (const s of [-1, 1]) k.cyl(0.05, 0.03, 1.1, 0x7a5a3c, s * 1.3, 1.6, 0, { rz: s * -1.0 }, 6); for (let i = 0; i < 3; i++) k.ball(0.08, 0x2b2f45, 0, 0.75 + i * 0.35, 0.96 - Math.abs(i - 1) * 0.05); }
  else { k.box(1.9, 1.7, 1.7, 0xc79355, 0, 1.15, 0); for (const y of [0.42, 1.88]) k.box(2.02, 0.22, 1.82, 0x9c6a38, 0, y, 0); for (const x of [-0.9, 0.9]) k.box(0.22, 1.7, 1.84, 0x9c6a38, x, 1.15, 0); k.box(0.2, 1.9, 0.06, 0xb07c43, 0, 1.15, 0.88, { rz: 0.8 }).box(0.7, 0.3, 0.03, 0xff5d73, 0.35, 1.5, 0.9, { rz: -0.1 }); }
  const m = k.mesh(o); if (a === 'snowman') (m.material as THREE.MeshStandardMaterial).color.setScalar(0.9); o.remove(m); return m;
}

export class NinjaSpots {
  group = new THREE.Group();
  /** the child is with them: nobody else needs to jump out */
  close = false;
  private pair: One[]; private cur: NinjaSpot | null = null; private t = 0; private found = 0; private five = false; private talkT = 3; private mid = V();
  private props = new Map<string, THREE.Group>(); private base = new Map<string, THREE.Vector3>();
  private u: Usable = { p: V(), reach: 3.2, verb: () => this.five ? 'High five' : HIDING.includes(this.cur?.act ?? 'poles') ? `Look under the ${WORD[this.cur!.act]}` : 'Call the ninjas', use: () => (this.five ? this.highFive() : this.boo()) };

  constructor(scene: THREE.Object3D, private k: SpotTools, private spots: NinjaSpot[]) {
    scene.add(this.group); this.group.name = 'ninja spots';
    this.pair = [LOOKS[0], LOOKS[2]].map((l, i) => { const { m, tails } = makeNinja(l), hide = new THREE.Group(); hide.scale.setScalar(m.size); this.group.add(m.g, hide); return { m, g: m.g, tails, hide, costume: {}, home: V(), at: V(), ry: 0, walk: 0, show: 0, flip: 0, i }; });
  }

  // ---------- the places ----------
  /** A flat free bit of ground close to where they should be. */
  private settle(s: NinjaSpot) {
    if (s.y != null) return V(s.x, s.y, s.z);
    const { k } = this; let best: THREE.Vector3 | null = null, score = Infinity;
    for (let i = 0; i < 40 && score > 0.25; i++) { const a = i * 2.4, r = Math.sqrt(i) * 1.5, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, y = k.groundAt(x, z); if (y == null) continue; let bad = 0; for (let j = 0; j < 8; j++) { const b = (j / 8) * TAU, q = 1.4 + (j % 2) * 1.4, px = x + Math.cos(b) * q, pz = z + Math.sin(b) * q, h = k.groundAt(px, pz); bad += h == null || !k.free(px, pz) ? 3 : Math.abs(h - y); } if (bad < score) { score = bad; best = V(x, y, z); } }
    return best;
  }
  private build(s: NinjaSpot): THREE.Vector3 | null {
    let at = this.base.get(s.id) ?? null; if (at) return at; at = this.settle(s); if (!at) return null; this.base.set(s.id, at);
    const g = new THREE.Group(), k = new Kit(); g.position.copy(at); const BAM = 0xb9c96a, KNOT = 0x8fa24a, RED = 0xe0475b, solid = (x: number, y: number, z: number, h: number, r: number) => { const c = this.k.world.createCollider(this.k.R.ColliderDesc.cylinder(h / 2, r).setTranslation(at!.x + x, at!.y + y, at!.z + z)); thin.add(c.handle); };
    const pole = (x: number, z: number, h: number, r = 0.13) => { k.cyl(r, r, h, BAM, x, h / 2, z, {}, 9); for (let y = 0.4; y < h; y += 0.55) k.cyl(r * 1.14, r * 1.14, 0.05, KNOT, x, y, z, {}, 9); solid(x, h / 2, z, h, r); };
    if (s.act === 'poles') { for (const [x, z, h] of POLES) { pole(x, z, h, 0.17); k.cyl(0.24, 0.24, 0.1, RED, x, h, z, {}, 12); } }
    else if (s.act === 'hang') { for (const x of [-1.5, 1.5]) pole(x, 0, 3.1, 0.15); k.cyl(0.12, 0.12, 4.2, BAM, 0, 2.95, 0, { rz: Math.PI / 2 }, 9).box(4.6, 0.16, 0.5, RED, 0, 3.24, 0).box(0.9, 0.5, 0.08, 0xfff1d6, 0, 3.6, 0).cone(0.2, 0.26, 0x2b2f45, 0, 3.6, 0.06, { rx: Math.PI / 2 }, 4); }
    else if (s.act === 'spar') { k.cyl(3, 3, 0.07, RED, 0, 0.04, 0, {}, 32).cyl(2.5, 2.5, 0.08, 0xffe9c9, 0, 0.05, 0, {}, 32).cyl(0.7, 0.7, 0.09, RED, 0, 0.055, 0, {}, 4); for (const a of [0.8, 2.35]) { const x = Math.cos(a) * 3.3, z = -Math.sin(a) * 3.3; pole(x, z, 3); k.box(0.7, 1.9, 0.04, a < 1 ? 0x4dd6ff : 0xffc928, x, 1.85, z + 0.16).cone(0.22, 0.08, 0x2b2f45, x, 2.1, z + 0.2, { rx: Math.PI / 2 }, 4); } }
    else if (s.act === 'float') { for (const x of [-1.1, 1.1]) k.cyl(0.8, 0.86, 0.12, 0x6f5bb5, x, 0.07, 0, {}, 24).cyl(0.62, 0.62, 0.14, 0xb9a6ff, x, 0.08, 0, {}, 24); for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI, x = Math.cos(a) * 2.6, z = Math.sin(a) * 1.7; k.cyl(0.1, 0.12, 0.34 + (i % 3) * 0.14, 0xffe9c9, x, 0.2, z, {}, 8); } }
    else if (s.act === 'stack') { k.cyl(0.95, 1.1, 0.4, 0x4a5aa8, 0, 0.2, 0, {}, 24).cyl(0.98, 0.98, 0.1, 0xffc928, 0, 0.4, 0, {}, 24); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; k.cone(0.12, 0.06, 0xffe9c9, Math.cos(a) * 1.04, 0.22, Math.sin(a) * 1.04, { rz: -Math.cos(a) * 1.57, rx: Math.sin(a) * 1.57 }, 4); } solid(0, 0.22, 0, 0.44, 1); }
    else { this.group.add(g); this.props.set(s.id, g); return at; }
    shine(k.mesh(g), 0.35); this.group.add(g); this.props.set(s.id, g); return at;
  }
  private go(s: NinjaSpot | null) {
    if (this.cur) this.props.get(this.cur.id)!.visible = false; this.found = 0; this.five = false; const at = s && this.build(s); this.cur = at ? s : null; for (const o of this.pair) o.g.visible = o.hide.visible = false; if (!s || !at) return;
    this.props.get(s.id)!.visible = true; const hid = HIDING.includes(s.act);
    for (const o of this.pair) {
      o.home.copy(at).add(V(o.i ? 1.5 : -1.5, 0, o.i ? 0.6 : -0.3)); if (hid) o.home.y = this.k.groundAt(o.home.x, o.home.z) ?? at.y; o.at.copy(o.home); o.ry = 0; o.show = hid ? 0 : 1; o.flip = 0; o.walk = 0;
      for (const c of Object.values(o.costume)) c!.visible = false; if (hid) { let c = o.costume[s.act]; if (!c) { c = o.costume[s.act] = costume(s.act); o.hide.add(c); } c.visible = true; }
    }
  }

  // ---------- found out ----------
  private smoke(p: THREE.Vector3) { for (const c of [0xffffff, 0xd9d4ff, 0xb9b2e6]) this.k.fx.dust(p.clone().setY(p.y + 0.5), 1, c); this.k.sp.burst(p.clone().setY(p.y + 0.8), 16, [0xb9b2ff, 0xffffff, 0xff8fd0], 3, 0.1, -1); }
  private say(o: One, t: string) { say(t, monsterVoice(o.m.seed * 3, 0.6)); }
  private boo() {
    const s = this.cur, p = this.k.player.position; if (!s || this.found > 0) return; this.found = 11; this.five = true; this.say(this.pair[0], pick(BOO)); this.k.player.act = { emo: 'wow', hop: 0.3 }; setTimeout(() => { if (this.k.player.act?.emo === 'wow') this.k.player.act = null; }, 900);
    for (const o of this.pair) { this.smoke(o.at); o.flip = 1; o.show = 1; const to = p.clone().add(V(Math.sin(this.k.player.facing + (o.i ? 0.55 : -0.55)) * 2, 0, Math.cos(this.k.player.facing + (o.i ? 0.55 : -0.55)) * 2)); o.from = o.at.clone(); o.at.copy(to).setY(s.y ?? this.k.groundAt(to.x, to.z) ?? p.y); if (!this.k.free(to.x, to.z) && s.y == null) o.at.copy(o.from); }
    const L = this.k.learner(), id = 'ninja:' + s.id; if (L && !(L.p.found ??= []).includes(id)) { L.p.found.push(id); const n = L.p.found.filter((f) => f.startsWith('ninja:')).length; L.addCoins(5); this.k.onCoins(); this.k.toast(`🥷 Ninjas found: ${n} of ${this.spots.length}! +5 coins`, 4); }
  }
  private highFive() { const p = this.k.player.position, o = this.pair[0].at.distanceTo(p) < this.pair[1].at.distanceTo(p) ? this.pair[0] : this.pair[1]; this.five = false; this.k.sp.burst(o.at.clone().lerp(p, 0.5).setY(p.y + 1.5), 34, undefined, 4, 0.12, -2); this.k.player.act = { emo: 'laugh', cheer: 1, hop: 0 }; setTimeout(() => { if (this.k.player.act?.cheer) this.k.player.act = null; }, 800); this.say(o, pick(FIVE)); for (const q of this.pair) q.flip = 1; this.found = Math.min(this.found, 4); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (!this.cur || (this.found > 0 && !this.five)) return null; let b: THREE.Vector3 | null = null, bd = !this.five && !HIDING.includes(this.cur.act) ? 4.4 : 3; for (const o of this.pair) { const q = this.five || HIDING.includes(this.cur.act) ? o.at : this.mid, d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd && Math.abs(q.y - p.y) < 3) { bd = d; b = q; } }
    if (!b) return null; this.u.reach = 4.4; this.u.p.copy(b).setY(b.y + (this.five || HIDING.includes(this.cur.act) ? 1.9 : { poles: 4.3, hang: 4.2, stack: 3.3 }[this.cur.act as string] ?? 2.6)); return { u: this.u, d: Math.min(bd, 0.9) };
  }

  // ---------- every frame ----------
  update(dt: number, ok: boolean) {
    this.t += dt; const p = this.k.player.position; let b: NinjaSpot | null = null, bd = near;
    for (const s of this.spots) { if (s.off?.()) continue; const at = this.base.get(s.id), d = Math.hypot((at?.x ?? s.x) - p.x, (at?.z ?? s.z) - p.z) - (s === this.cur ? 12 : 0); if (d < bd) { bd = d; b = s; } }
    if (b !== this.cur && this.found <= 0) this.go(b); const s = this.cur; this.close = !!s && bd < 14; if (!s) return;
    const at = this.base.get(s.id)!, t = this.t, hid = HIDING.includes(s.act); this.mid.copy(at); if (this.found > 0) { this.found -= dt; if (this.found <= 0) { this.five = false; for (const o of this.pair) { this.smoke(o.at); if (hid) { o.show = 0; o.home.y = o.at.y; } o.at.copy(o.home); } } }
    this.talkT -= dt; if (hid && ok && this.found <= 0 && this.talkT <= 0) { const o = this.pair.find((q) => q.at.distanceTo(p) < 5); if (o) { this.talkT = 9 + Math.random() * 8; this.say(o, pick(PRETEND[s.act]!)); } }
    const cam = this.k.camera, look = cam.getWorldDirection(V()).setY(0).normalize();
    for (const o of this.pair) {
      const g = o.g, sd = o.i ? 1 : -1; let pose: any = {}, y = 0, roll = 0; const out = this.found > 0; o.flip = Math.max(0, o.flip - dt / 0.8);
      g.visible = o.show > 0; o.hide.visible = o.show <= 0;
      if (out) { // found: a somersault over to the child, then they laugh and wait for the high five
        const f = 1 - o.flip, a = o.from ?? o.at; g.position.lerpVectors(a, o.at, Math.min(1, f)); y = Math.sin(Math.min(1, f) * Math.PI) * 1.6; roll = o.flip > 0 ? f * TAU : 0; if (o.flip <= 0) o.from = undefined; g.rotation.y = Math.atan2(p.x - g.position.x, p.z - g.position.z); g.rotation.z = 0; pose = { emo: 'laugh', waveR: this.five ? 1 : 0, cheer: this.five ? 0 : 1, hop: o.flip > 0 ? 0 : Math.abs(Math.sin(t * 7 + o.i)) * 0.25 };
      } else if (hid) { // tiptoe closer while the child looks the other way, stand still like a bush when seen
        const dx = o.at.x - cam.position.x, dz = o.at.z - cam.position.z, l = Math.hypot(dx, dz) || 1, seen = (dx * look.x + dz * look.z) / l > 0.55, dp = Math.hypot(o.at.x - p.x, o.at.z - p.z), away = p.distanceTo(at) > 20, goal = away ? o.home : p, gx = goal.x - o.at.x, gz = goal.z - o.at.z, gl = Math.hypot(gx, gz) || 1;
        const walk = !seen && (away ? gl > 0.3 : dp > 3 && dp < 24); if (walk) { const v = 2.1 * dt, nx = o.at.x + (gx / gl) * v, nz = o.at.z + (gz / gl) * v, q = this.pair[1 - o.i].at, h = this.k.groundAt(nx, nz); if (h != null && Math.abs(h - o.at.y) < 0.5 && this.k.free(nx, nz) && Math.hypot(nx - at.x, nz - at.z) < 15 && Math.hypot(nx - q.x, nz - q.z) > 1.5) { o.at.set(nx, h, nz); o.walk += dt * 11; o.ry = Math.atan2(gx, gz); } }
        const w = walk ? 1 : Math.max(0, Math.sin(t * 1.3 + o.i * 2) - 0.93) * 6; o.hide.position.copy(o.at); o.hide.position.y += walk ? Math.abs(Math.sin(o.walk)) * 0.09 : 0; o.hide.rotation.set(0, o.ry, Math.sin(walk ? o.walk : t * 24) * 0.09 * w); continue;
      } else if (s.act === 'poles') { // from pole to pole
        const n = POLES.length, c = t / 1.5 + o.i * 2.5, i = Math.floor(c), u = Math.min(1, (c - i) / 0.45), A = POLES[(((i * (o.i ? -1 : 1)) % n) + n) % n], B = POLES[((((i + 1) * (o.i ? -1 : 1)) % n) + n) % n]; g.position.set(at.x + A[0] + (B[0] - A[0]) * u, at.y + A[2] + 0.05 + (B[2] - A[2]) * u, at.z + A[1] + (B[1] - A[1]) * u); y = Math.sin(u * Math.PI) * 1.1; roll = u < 1 && i % 3 === 0 ? u * TAU : 0; g.rotation.set(0, u < 1 ? Math.atan2(B[0] - A[0], B[1] - A[1]) : Math.atan2(p.x - g.position.x, p.z - g.position.z), 0); pose = { emo: u < 1 ? 'happy' : 'smug', cheer: u < 1 ? 0.8 : 0, tilt: u < 1 ? 0 : Math.sin(t * 5 + o.i) * 0.12, waveL: u < 1 ? 0 : 0.5, waveR: u < 1 ? 0 : 0.5 };
      } else if (s.act === 'spar') { // bow, jump, swap sides, pose
        const c = (t % 6) / 6, bow = c < 0.16 ? Math.sin((c / 0.16) * Math.PI) : 0, j = c > 0.24 && c < 0.42 ? (c - 0.24) / 0.18 : c > 0.62 && c < 0.8 ? (c - 0.62) / 0.18 : -1, side = c < 0.24 || c >= 0.8 ? 1 : c >= 0.42 && c <= 0.62 ? -1 : c < 0.42 ? 1 - 2 * j : -1 + 2 * j, x = sd * side * 1.35, fight = j < 0 && c > 0.16; g.position.set(at.x + x, at.y + 0.09, at.z + (j >= 0 ? sd * Math.sin(j * Math.PI) * 0.7 : 0)); y = j >= 0 ? Math.sin(j * Math.PI) * 1.5 : 0; roll = j >= 0 && c > 0.5 ? j * TAU : 0; g.rotation.set(0, Math.atan2(-x, 0.001), 0); pose = { emo: fight ? 'brave' : 'happy', lean: bow * 0.7, hop: fight ? Math.abs(Math.sin(t * 8 + o.i * 1.5)) * 0.12 : 0, waveL: fight && Math.sin(t * 7 + o.i * 3) > 0 ? 1 : 0.1, point: fight && Math.sin(t * 7 + o.i * 3) < 0 ? 1.1 : 0, cheer: j >= 0 ? 0.9 : 0 };
      } else if (s.act === 'stack') { // one on the other's head
        const w = Math.sin(t * 2.2) * 0.13; g.position.set(at.x + (o.i ? Math.sin(w) * 1.25 : 0), at.y + 0.45 + (o.i ? 1.18 : 0), at.z); g.rotation.set(0, Math.atan2(p.x - at.x, p.z - at.z) + (o.i ? Math.sin(t * 0.7) * 0.5 : 0), 0); pose = o.i ? { emo: Math.abs(w) > 0.1 ? 'wow' : 'happy', tilt: -w * 1.6, waveL: 0.75, waveR: 0.75 } : { emo: 'brave', tilt: w, step: t * 6, cheer: 0.55 };
      } else if (s.act === 'hang') { // upside down, like bats
        const w = Math.sin(t * 1.7 + o.i * 1.4) * 0.22; g.position.set(at.x + sd * 0.75, at.y + 2.85, at.z); g.rotation.set(w, 0, Math.PI, 'YXZ'); pose = { emo: Math.sin(t * 0.6 + o.i * 2) > 0 ? 'smug' : 'happy', cheer: 0.25 + Math.max(0, Math.sin(t * 0.9 + o.i * 3)) * 0.7 };
      } else { // thinking so hard that they float
        const h = 0.62 + Math.sin(t * 1.1 + o.i * 1.8) * 0.2; g.position.set(at.x + sd * 1.1, at.y + h, at.z); g.rotation.set(0, Math.sin(t * 0.25 + o.i) * 0.6, 0); pose = { emo: 'love', eyesClosed: true, waveL: 0.12, waveR: 0.12 }; if (Math.random() < dt * 5) this.k.sp.burst(g.position.clone().add(V((Math.random() - 0.5) * 1.2, -0.25, (Math.random() - 0.5) * 1.2)), 1, [0xb9a6ff, 0x8fe3ff], 0.3, 0.09, 0.8);
      }
      const inner = o.m.inner; g.position.y += y; inner.rotation.order = 'YXZ'; poseMonster(o.m, t, pose);
      if (s.act === 'float' && !out) for (const [i, f] of o.m.feet.entries()) { f.position.y = 0.2; f.rotation.set(0, i ? -0.9 : 0.9, 0); }
      if (roll) { inner.rotation.x = roll; inner.position.y += 0.7 * (1 - Math.cos(roll)); inner.position.z -= Math.sin(roll) * 0.7; } o.tails.rotation.x = -0.4 + Math.sin(t * 9 + o.i) * 0.25;
    }
  }
}
