// The six robot suits from Robot Island, worn anywhere in the world: Jet flies, Spring jumps over
// houses, Roller rolls faster than a car, Bubble floats monsters (and you) in soap bubbles, Giant
// grows as tall as a house and stomps, Disco makes everybody dance. They live in the backpack.
import * as THREE from 'three';
import { BOTS, PAINT, botFlames, type BotId } from '../../actors/botSuit';
import type { Player, Wheels } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { LearnUi } from '../../ui/learnUi';
import type { Learner } from '../../learn/engine';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';
import type { Walker } from '../../actors/crowd';
import { Breath } from '../drake/breath';
import { WHO, botVoice } from './robotIsle';
import { say, monsterVoice } from '../../audio/voice';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const ROLL: Wheels = { kind: 'skates', easy: true, max: 13, fast: 18, turbo: 34, acc: 26, turn: 7, glide: 30, jump: 8.5, up: 0.1 };
interface Soap { m: THREE.Mesh; w: Walker | null; t: number; r: number }
export interface SuitTools { player: Player; cam: FollowCam; ui: LearnUi; sp: Sparkles; fx: Particles; learner: () => Learner | null; crowd: Walker[]; dress: () => void; stopRides: () => void; riding: () => boolean; pad: () => boolean; title: (t: string) => void; startle: (at: THREE.Vector3, r: number) => void }

export class Suits {
  /** the one the child wears */ on: BotId | null = null; /** its power works now (not in rooms, cars or under water) */ live = false; /** how big the child is, 1 = as always */ size = 1;
  readonly group = new THREE.Group(); private flames: THREE.Object3D[] = []; private rig: unknown = null; private breath: Breath; private soaps: Soap[] = []; private mine: Soap; private beams: THREE.Mesh[] = []; private show = new THREE.Group();
  private t = 0; private puff = 0; private walked = 0; private ring: THREE.Mesh; private ringT = 9; private air = 0; private was = false; private cheerT = 0; private a = V(); private b = V();
  constructor(scene: THREE.Scene, private k: SuitTools) {
    this.group.name = 'suits'; scene.add(this.group); this.breath = new Breath(this.group);
    const soap = new THREE.MeshPhysicalMaterial({ color: 0xd8fbff, transparent: true, opacity: 0.3, roughness: 0.06, metalness: 0, iridescence: 1, iridescenceIOR: 1.4, depthWrite: false, emissive: 0x7ad8e8, emissiveIntensity: 0.12 }), ball = new THREE.SphereGeometry(1, 28, 20), one = (): Soap => { const m = new THREE.Mesh(ball, soap); m.visible = false; m.renderOrder = 6; this.group.add(m); return { m, w: null, t: 0, r: 1 }; };
    this.mine = one(); for (let i = 0; i < 6; i++) this.soaps.push(one());
    // disco: beams of coloured light that sweep round
    const cone = new THREE.CylinderGeometry(0.12, 1.5, 9, 18, 1, true).translate(0, -4.5, 0), n = cone.attributes.position, col = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const u = 1 + n.getY(i) / 9; col.fill(u * u, i * 3, i * 3 + 3); } cone.setAttribute('color', new THREE.BufferAttribute(col, 3));
    [0xff3d7a, 0xffd23f, 0x3dff9a, 0x3dbcff, 0xb05cff, 0xff8a3c].forEach((c) => { const m = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = 5; this.show.add(m); this.beams.push(m); }); this.show.visible = false; this.group.add(this.show);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, depthWrite: false })); this.ring.visible = false; this.group.add(this.ring); this.group.traverse((o) => { o.userData.noCollide = true; o.userData.noHide = true; });
  }
  get own(): BotId[] { const l = this.k.learner()?.p.bots ?? []; return BOTS.filter((b) => l.includes(b)); }
  /** which buttons to show */
  get how() { return this.on ? WHO[this.on].how : null; }
  /** what the look of the child needs: the costume it wears instead of its own */
  get look() { return this.on ? `bot-${this.on}` : null; }
  wear(id: BotId | null) {
    if (id === this.on) return; this.calm(); // a board under the feet stays there
    this.on = id; this.k.dress(); const p = this.k.player.position; this.k.sp.burst(this.a.copy(p).setY(p.y + 1), 60, id ? [PAINT[id].c, PAINT[id].l, 0xffffff] : [0xffffff, 0xffe14d], 5, 0.12, -2);
    if (id) { this.k.title(WHO[id].suit + '!'); say(pick(['Beep! Suit on!', 'Robot power!', 'Ready! Beep boop!']), botVoice(id)); }
  }
  /** from the backpack */
  async choose() {
    const own = this.own, now = this.on; const i = await this.k.ui.story('🤖', '<p style="font-size:30px;font-weight:700;margin:6px 0">Which robot suit?</p>', [...own.map((id) => ({ text: `${WHO[id].icon} ${WHO[id].suit}${id === now ? ' (on)' : ''}` })), ...(now ? [{ text: '👕 Take the suit off' }] : [{ text: 'Never mind' }])], 'Which robot suit?');
    if (own[i]) this.wear(own[i]); else if (now && i === own.length) this.wear(null);
  }
  /** all powers back to normal */
  private calm() { const P = this.k.player; if (P.wheels === ROLL) { P.wheels = null; P.roll = 0; } if (this.jetOn) { P.jet = false; P.jetFlying = false; this.jetOn = false; } P.power = null; if (this.mine.m.visible) { P.floatV = null; this.mine.m.visible = false; } P.arms = this.arms === P.arms ? null : P.arms; this.show.visible = false; }
  private jetOn = false;
  /** the arms for dancing, or for holding the bubble cannon out */
  private arms = (kid: { arms: THREE.Object3D[]; elbows: THREE.Object3D[]; torso: THREE.Object3D }) => {
    const t = this.t; if (this.on === 'disco') { const u = Math.sin(t * 7); kid.arms[0].rotation.set(-2.6 + u * 0.5, 0, -0.35); kid.elbows[0].rotation.set(-0.3 - Math.max(0, u) * 0.9, 0, 0); kid.arms[1].rotation.set(-0.5 - u * 0.9, 0, 0.7); kid.elbows[1].rotation.set(-0.9, 0, 0); kid.torso.rotation.y = Math.sin(t * 3.5) * 0.5; kid.torso.rotation.z = u * 0.12; }
    else { kid.arms[0].rotation.set(-1.5 + Math.sin(t * 22) * 0.03, 0, -0.05); kid.elbows[0].rotation.set(0, 0, 0); }
  };

  /** `out`: on foot outside, with nothing else going on. `fire`: F or △ held. */
  update(dt: number, out: boolean, fire: boolean, hold: boolean, night: number, height: number) {
    this.t += dt; this.puff -= dt; const P = this.k.player, id = this.on, p = P.position, S = this.k.sp; this.live = !!id && out && !this.k.riding() && (!P.swimming || id === 'jet');
    if (id && !this.k.learner()?.p.bots?.includes(id)) { this.wear(null); return; } // the other kid is playing now
    // giant: grow and shrink
    const want = this.live && id === 'giant' ? 2.7 : 1; this.size += (want - this.size) * Math.min(1, dt * 4.5); if (Math.abs(this.size - want) < 0.01) this.size = want;
    P.robot = !!id; if (this.live) {
      P.power = { speed: id === 'giant' ? 1.8 : id === 'spring' ? 1.3 : 1.15, /* no suit is slower than running without one */ jump: id === 'giant' ? 9.5 : id === 'spring' ? 14.5 : 0, more: id === 'spring' ? 4 : 0, size: this.size, fly: id === 'jet' ? 1.55 : 1 };
      if (id === 'jet' && !this.jetOn) { this.jetOn = true; P.jet = true; } if (id === 'wheel' && !P.wheels) { P.wheels = ROLL; P.roll = Math.min(ROLL.max, Math.hypot(P.vel.x, P.vel.z)); P.lean = 0; P.trick = 0; }
    } else if (id) { this.calm(); if (this.size > 1) P.power = { speed: 1, jump: 0, more: 0, size: this.size, fly: 1 }; } else if (P.power) { P.power = this.size > 1 ? { speed: 1, jump: 0, more: 0, size: this.size, fly: 1 } : null; }
    if (id === 'jet') { if (this.rig !== P.kid) { this.rig = P.kid; this.flames = botFlames(P.kid); } for (const f of this.flames) { f.visible = P.jetFlying; f.scale.set(1, 1, (0.45 + P.jetThrust * 0.9) * (0.8 + Math.random() * 0.4)); } if (P.jetFlying && P.jetThrust > 0.5 && this.puff <= 0) { this.puff = 0.05; S.burst(this.a.set(p.x - Math.sin(P.facing) * 0.4, p.y + 0.3, p.z - Math.cos(P.facing) * 0.4), 2, [0xffc928, 0xff8a3c, 0xdfe6ff], 1, 0.13, -4); } } else { this.rig = null; this.flames = []; }
    // spring: BOING
    if (this.live && id === 'spring') { if (P.vel.y > 11 && !this.was) { S.burst(this.a.copy(p).setY(p.y + 0.2), 26, [0xffc928, 0xffffff, PAINT.spring.l], 5, 0.12, -6); this.wave(p, 3); } this.was = P.vel.y > 11; }
    if (this.live && id === 'wheel') { if (P.boosting && this.puff <= 0) { this.puff = 0.035; S.burst(this.a.set(p.x - Math.sin(P.facing) * 0.7, p.y + 0.15, p.z - Math.cos(P.facing) * 0.7), 3, [0x5cc8ff, 0xffffff, 0xffc928], 1.6, 0.12, 0); } }
    // giant: every step shakes the ground a little; landing sends a ring out, and everybody near hops
    if (this.live && id === 'giant') {
      const v = Math.hypot(P.vel.x, P.vel.z); if (P.grounded) { this.walked += v * dt; if (this.walked > 3.4) { this.walked = 0; this.k.cam.kick(0.035, 0.18); this.k.fx.dust(this.a.set(p.x, p.y + 0.1, p.z), 0.7, 0xd9d2c4); } } if (!P.grounded) this.air += dt; else { if (this.air > 0.3) this.stomp(p); this.air = 0; }
    }
    this.soap(dt, fire && this.live && id === 'bubble', hold && this.live && id === 'bubble', p); this.disco(dt, this.live && id === 'disco', fire, night, p); this.breath.update(dt, height);
    if (this.ringT < 1) { this.ringT += dt * 1.6; const u = this.ringT; this.ring.visible = u < 1; this.ring.scale.setScalar(1 + u * this.ringR); (this.ring.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.8; }
  }
  private ringR = 6; private wave(p: THREE.Vector3, r: number) { this.ringT = 0; this.ringR = r; this.ring.position.copy(p).setY(p.y + 0.12); }
  private stomp(p: THREE.Vector3) { this.wave(p, 14); this.k.cam.kick(0.12, 0.45); this.k.fx.dust(this.a.set(p.x, p.y + 0.2, p.z), 1.6, 0xd9d2c4); this.k.sp.burst(this.a.set(p.x, p.y + 0.3, p.z), 40, [0xffe9b0, 0xffffff, PAINT.giant.l], 7, 0.13, -8); let n = 0; for (const w of this.k.crowd) if (Math.hypot(w.pos.x - p.x, w.pos.z - p.z) < 14 && !w.duel) { w.lift = 1.5; n++; } if (n && this.cheerT <= 0) { this.cheerT = 6; say(pick(['Whoa! An earthquake!', 'Boing! Do it again!', 'Hello up there!', 'So big!']), monsterVoice(30 + n, 1.2)); } }
  private soap(dt: number, blow: boolean, hold: boolean, p: THREE.Vector3) {
    this.cheerT -= dt; const P = this.k.player, k = this.mine; if (blow && this.on === 'bubble') {
      P.arms = this.arms; P.mesh.updateMatrixWorld(true); const hand = P.kid.elbows[0].localToWorld(this.a.set(0, -0.62, 0)), dir = this.b.set(Math.sin(P.facing), 0.12, Math.cos(P.facing)); this.breath.blow(hand, dir, 'bubbles', dt, 1.5, P.vel);
      for (const w of this.k.crowd) { const dx = w.pos.x - p.x, dz = w.pos.z - p.z, d = Math.hypot(dx, dz); if (d > 11 || d < 0.4 || w.duel || Math.abs(w.pos.y - p.y) > 3 || (dx * dir.x + dz * dir.z) / d < 0.8 || this.soaps.some((q) => q.w === w)) continue; const q = this.soaps.find((o) => !o.w); if (!q) break; q.w = w; q.t = 0; q.r = 0.75 + (w.m.top ?? 1.6) * 0.42; if (this.cheerT <= 0) { this.cheerT = 5; say(pick(['Wheee! I am flying!', 'It smells like soap!', 'Look at me! I am a balloon!', 'Tickly bubbles!']), monsterVoice(w.m.seed ?? 3, w.m.size ?? 1)); } }
    } else if (P.arms === this.arms && this.on === 'bubble') P.arms = null;
    for (const q of this.soaps) { if (!q.w) continue; q.t += dt; const w = q.w, u = q.t, up = u < 1.2 ? (u / 1.2) ** 2 * 3 * 0.6 + u * 0.6 : u < 5.5 ? 2.5 + Math.sin(u * 1.6) * 0.35 : 2.5; if (u > 5.8) { q.w = null; q.m.visible = false; this.k.sp.burst(this.a.copy(w.m.g.position).setY(w.m.g.position.y + 0.8), 34, [0xffffff, 0xb8fbff, 0xffc4e6], 4, 0.1, -5); continue; } w.lift = up + dt * 2.5; if (!w.silly) w.silly = { kind: 'dance', t: 0, dur: 2.4 }; q.m.visible = true; const g = w.m.g.position; q.m.position.set(g.x, g.y + q.r * 0.72, g.z); const s = q.r * Math.min(1, u * 3) * (1 + Math.sin(this.t * 5 + q.r) * 0.03); q.m.scale.set(s, s * (1 + Math.sin(this.t * 4) * 0.03), s); }
    // hold jump in the air: a bubble round yourself that floats up
    const up = hold && !P.grounded && (k.w === null) && (k.m.visible || P.vel.y < 2.5); if (up) { if (!k.m.visible) { k.t = 0; k.m.visible = true; } k.t += dt; P.floatV = k.t < 5 ? 4.4 : -1.4; } else if (k.m.visible) { k.m.visible = false; P.floatV = null; this.k.sp.burst(this.a.copy(p).setY(p.y + 0.9), 34, [0xffffff, 0xb8fbff, 0xffc4e6], 4, 0.1, -5); }
    if (k.m.visible) { const s = 1.25 * Math.min(1, k.t * 5) * (1 + Math.sin(this.t * 5) * 0.03); k.m.position.copy(P.mesh.position).setY(P.mesh.position.y + 0.85); k.m.scale.set(s, s * 1.04, s); }
  }
  private disco(dt: number, on: boolean, fire: boolean, night: number, p: THREE.Vector3) {
    const P = this.k.player; if (!on) { this.show.visible = false; if (P.arms === this.arms && this.on !== 'bubble') P.arms = null; return; }
    this.show.visible = true; this.show.position.set(p.x, p.y + 1.75, p.z); const big = fire ? 1.5 : 1; this.beams.forEach((m, i) => { const a = this.t * (fire ? 2.4 : 1) + (i / 6) * PI * 2; m.rotation.set(0, -a, 1.05 + Math.sin(this.t * 1.7 + i * 1.3) * 0.32, 'YXZ'); m.scale.setScalar(big); (m.material as THREE.MeshBasicMaterial).opacity = (0.16 + night * 0.4) * (0.75 + 0.25 * Math.sin(this.t * 9 + i * 2)) * big; });
    const still = Math.hypot(P.vel.x, P.vel.z) < 1; if (fire && still) P.arms = this.arms; else if (P.arms === this.arms) P.arms = null; if (fire && this.puff <= 0) { this.puff = 0.12; const a = Math.random() * 6.28, r = 1 + Math.random() * 4; this.k.sp.burst(this.a.set(p.x + Math.cos(a) * r, p.y + 2.5 + Math.random() * 1.5, p.z + Math.sin(a) * r), 4, undefined, 2, 0.12, -3); }
    for (const w of this.k.crowd) if (!w.silly && !w.duel && Math.hypot(w.pos.x - p.x, w.pos.z - p.z) < (fire ? 24 : 12)) w.silly = { kind: 'dance', t: 0, dur: 2.4 };
  }
}
