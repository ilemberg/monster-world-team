// What the superhero suits from HERO HQ can do, anywhere outside and in the store's training hall:
// lightning speed, cat leaps, slime balls, ice cubes, flames, giant toots, rainbows and flying.
// Nothing hurts: monsters bounce, dance, shiver in an ice cube or fall over laughing.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { rbox } from '../v2/core.js';
import { HEROES, heroOf, type HeroId } from '../../actors/heroes';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { Learner } from '../../learn/engine';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';
import type { Walker } from '../../actors/crowd';
import { Breath } from '../drake/breath';
import { say, monsterVoice } from '../../audio/voice';
import { HOW } from '../../ui/hud';

for (const h of HEROES) HOW[`hero-${h.id}`] = h.how;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], N = 72;
const BOW = [0xff4d4d, 0xff9a3c, 0xffe14d, 0x4fd06a, 0x3d8bff, 0x9b5cff];
/** something to hit in the training hall (world place) */
export interface Target { p: THREE.Vector3; on: boolean; hit(): void }
export interface HeroTools { player: Player; cam: FollowCam; sp: Sparkles; fx: Particles; learner: () => Learner | null; crowd: Walker[]; /** the costume the child has on right now */ suit: () => string | undefined; riding: () => boolean; groundAt: (x: number, z: number) => number }

export class HeroPowers {
  readonly group = new THREE.Group(); on: HeroId | null = null; live = false; /** the store's cardboard villains */ targets: Target[] = [];
  private breath: Breath; private t = 0; private puff = 0; private was = false; private mine = false; private jetOn = false; private toots = 0; private talk = 0; private seen = 12; private a = V(); private b = V();
  private cubes: { m: THREE.Mesh; w: Walker | null; t: number }[] = []; private balls: THREE.InstancedMesh; private shots: { p: THREE.Vector3; v: THREE.Vector3; y: number; t: number }[] = []; private m4 = new THREE.Matrix4();
  private band: THREE.Mesh; private trail: { p: THREE.Vector3; x: number; z: number; t: number }[] = [];
  constructor(private scene: THREE.Scene, private k: HeroTools) {
    this.group.name = 'heroPowers'; scene.add(this.group); this.breath = new Breath(this.group);
    const ice = new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0, emissive: 0x5cc6ff, emissiveIntensity: 0.22, depthWrite: false }), box = rbox(1, 1, 1, 0.1) as THREE.BufferGeometry; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(box, ice); m.visible = false; m.renderOrder = 6; this.group.add(m); this.cubes.push({ m, w: null, t: 0 }); }
    this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 14, 10), new THREE.MeshStandardMaterial({ color: 0x6fe04a, roughness: 0.15, emissive: 0x3fae2a, emissiveIntensity: 0.35 }), 12); this.balls.count = 0; this.balls.frustumCulled = false; this.balls.castShadow = true; this.group.add(this.balls);
    // the rainbow: six stripes, one strip of triangles each
    const g = new THREE.BufferGeometry(), I: number[] = [], C = new Float32Array(N * 12 * 3), c = new THREE.Color(); for (let i = 0; i < N; i++) for (let s = 0; s < 6; s++) { c.set(BOW[s]); for (let e = 0; e < 2; e++) c.toArray(C, (i * 12 + s * 2 + e) * 3); if (i < N - 1) { const a = i * 12 + s * 2, b = a + 12; I.push(a, a + 1, b, b, a + 1, b + 1); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12 * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); g.setDrawRange(0, 0);
    this.band = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })); this.band.frustumCulled = false; this.band.visible = false; this.band.renderOrder = 5; this.group.add(this.band);
    this.group.traverse((o) => { o.userData.noCollide = true; o.userData.noHide = true; });
  }
  /** back to the town, before a room is taken down */
  home() { this.scene.add(this.group); }
  get how() { return this.on ? `hero-${this.on}` : null; }
  /** both fists forward, or one up for flying */
  private arms = (kid: { arms: THREE.Object3D[]; elbows: THREE.Object3D[] }) => {
    if (this.jetOn) { kid.arms[1].rotation.set(-2.95, 0, 0.1); kid.elbows[1].rotation.set(0, 0, 0); return; }
    for (let i = 0; i < 2; i++) { kid.arms[i].rotation.set(-1.5 + Math.sin(this.t * 24 + i) * 0.04, 0, (i ? 1 : -1) * 0.12); kid.elbows[i].rotation.set(0, 0, 0); }
  };
  private calm() { const P = this.k.player; if (this.mine) { P.power = null; P.floatV = null; this.mine = false; } if (this.jetOn) { if (!this.k.riding()) { P.jet = false; P.jetFlying = false; } this.jetOn = false; } if (P.arms === this.arms) P.arms = null; this.live = false; this.was = false; }
  /** every monster (and cardboard villain) near the child; `cone`: only in front */
  private near(r: number, cone: number, f: (w: Walker, d: number) => void) {
    const P = this.k.player, p = P.position, fx = Math.sin(P.facing), fz = Math.cos(P.facing), ok = (x: number, y: number, z: number) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < r && Math.abs(y - p.y) < 4 && (cone <= -1 || d < 0.8 || (dx * fx + dz * fz) / d > cone) ? d : -1; };
    for (const w of this.k.crowd) { if (w.duel) continue; const d = ok(w.pos.x, w.pos.y, w.pos.z); if (d >= 0) f(w, d); }
    for (const q of this.targets) if (q.on && ok(q.p.x, q.p.y, q.p.z) >= 0) q.hit();
  }
  private line(w: Walker | null, l: string[]) { if (this.talk > 0) return; this.talk = 5; say(pick(l), monsterVoice(w?.m.seed ?? 3, w?.m.size ?? 1)); }
  private react(w: Walker, kind: 'dance' | 'bounce' | 'flop' | 'wobble', dur: number, lift = 0) { if (!w.silly || w.silly.kind !== kind) w.silly = { kind, t: 0, dur }; if (lift) w.lift = lift; }

  /** `out`: on foot, with nothing else going on. `fire`: F or △ held. */
  update(dt: number, out: boolean, fire: boolean, hold: boolean, height: number) {
    this.t += dt; this.puff -= dt; this.talk -= dt; const P = this.k.player, S = this.k.sp, p = P.position, h = heroOf(this.k.suit()), id = h?.id ?? null;
    this.breath.update(dt, height); this.fly(dt); this.frozen(dt); this.rainbow(dt, id === 'bow' && this.live);
    if (id !== this.on) { this.calm(); this.on = id; this.seen = 10; }
    const live = !!id && out && !this.k.riding() && !P.swimming && !P.carry; if (!live) { if (this.live) this.calm(); return; } this.live = true;
    let top: THREE.Object3D = P.mesh; while (top.parent) top = top.parent; if (this.group.parent !== top) top.add(this.group); // in the store everything happens in the store
    const press = fire && !this.was, v = Math.hypot(P.vel.x, P.vel.z), fx = Math.sin(P.facing), fz = Math.cos(P.facing), back = this.a.set(p.x - fx * 0.5, p.y + 0.5, p.z - fz * 0.5); this.was = fire; this.mine = true;
    P.power = { speed: id === 'zip' ? (fire ? 3.1 : 1.8) : id === 'cat' ? 1.35 : id === 'nova' ? 1.2 : 1.15, jump: id === 'cat' ? 12 : id === 'goo' ? 11 : id === 'bow' ? 11 : id === 'stink' ? 0 : id === 'nova' ? 0 : 10, more: id === 'cat' ? 3 : 0, size: 1, fly: id === 'nova' ? 1.5 : 1 };
    const shoot = (kind: 'fire' | 'ice' | 'rainbow' | 'royal') => { P.arms = this.arms; P.mesh.updateMatrixWorld(true); for (const i of [0, 1]) this.breath.blow(P.kid.elbows[i].localToWorld(this.a.set(0, -0.62, 0)), this.b.set(fx, 0.1, fz), kind, dt * 0.6, 0.8, P.vel); };
    if (fire && (id === 'fire' || id === 'ice' || id === 'bow')) shoot(id === 'bow' ? 'rainbow' : id); else if (P.arms === this.arms && !this.jetOn && id !== 'goo') P.arms = null;
    switch (id) {
      case 'zip': if (v > 8 && this.puff <= 0) { this.puff = fire ? 0.02 : 0.06; this.breath.burst(back, 'bolt', fire ? 3 : 1, 0.42); } if (fire && v > 14) this.near(3, -1, (w) => { this.react(w, 'wobble', 1.6); this.line(w, ['Whoa! What was that?', 'Was that a rocket?', 'So fast!', 'My hair!']); }); break;
      case 'cat': if (press && !P.climbing) { P.bounce(P.grounded ? 10 : 6); P.vel.x = fx * 21; P.vel.z = fz * 21; P.flung = true; S.burst(back, 26, [0x7a4fd0, 0xff8ad0, 0xffffff], 4, 0.12, -3); if (this.talk <= 0) { this.talk = 3; say(pick(['Meow!', 'Me-ow!', 'Rrrr, meow!']), { pitch: 1.6, rate: 1 }); } } if (P.flung) this.near(1.8, -1, (w) => { this.react(w, 'bounce', 1.4, 1); this.line(w, ['A flying kitty!', 'Nice kitty!', 'Meow to you too!']); }); break;
      case 'goo': if (fire) { P.arms = this.arms; if (this.puff <= 0 && this.shots.length < 12) { this.puff = 0.2; P.mesh.updateMatrixWorld(true); const q = P.kid.elbows[Math.random() < 0.5 ? 0 : 1].localToWorld(V(0, -0.62, 0)); this.shots.push({ p: q, v: V(fx * 17 + P.vel.x * 0.5 + (Math.random() - 0.5) * 2, 4 + Math.random(), fz * 17 + P.vel.z * 0.5 + (Math.random() - 0.5) * 2), y: p.y, t: 0 }); } } else if (P.arms === this.arms) P.arms = null; break;
      case 'ice': if (fire) this.near(10, 0.82, (w) => { if (this.cubes.some((q) => q.w === w)) return; const q = this.cubes.find((o) => !o.w); if (!q) return; q.w = w; q.t = 0; w.silly = { kind: 'wobble', t: 0, dur: 4 }; this.line(w, ['Brrr! I am a popsicle!', 'So c-c-cold!', 'I am a snow cone!', 'Hee hee! It is slippery in here!']); }); break;
      case 'fire': if (v > 6 && this.puff <= 0) { this.puff = 0.07; this.breath.burst(this.a.set(p.x - fx * 0.3, p.y + 0.15, p.z - fz * 0.3), 'fire', 1, 0.4); } if (fire) this.near(10, 0.84, (w) => { this.react(w, 'dance', 2.2, 0.7); this.line(w, ['Hot hot hot!', 'My feet are dancing!', 'Ooh, toasty!', 'Did somebody say marshmallows?']); }); break;
      case 'stink': if (P.grounded) this.toots = 0; if (press && this.toots < 5) { this.toots++; P.bounce(this.toots === 1 ? 14 : 12); this.k.cam.kick(0.05, 0.25); this.breath.burst(this.a.set(p.x, p.y + 0.4, p.z), 'stink', 26, 1.5); this.breath.burst(back, 'stink', 12, 1); this.near(9, -1, (w) => { this.react(w, 'flop', 2.6); this.line(w, ['Pee-yew!', 'Ha ha! That was a big one!', 'Who did that?', 'I need a clothespin!', 'My nose!']); }); if (this.talk <= 0) { this.talk = 4; say(pick(['Excuse me!', 'Oops!', 'Better out than in!']), { pitch: 1.35, rate: 1 }); } } break;
      case 'bow': P.floatV = hold && !P.grounded && P.vel.y < 0.5 ? -1.7 : null; if (fire) this.near(11, 0.8, (w) => { this.react(w, 'dance', 3); this.line(w, ['Rainbow party!', 'So pretty!', 'I love rainbows!', 'Glitter in my fur! Yay!']); }); break;
      case 'nova': if (!this.jetOn) { this.jetOn = true; P.jet = true; } P.arms = P.jetFlying && v > 5 ? this.arms : P.arms === this.arms ? null : P.arms; if (P.jetFlying && this.puff <= 0) { this.puff = 0.04; S.burst(this.a.set(p.x - fx * 0.6, p.y + 0.3, p.z - fz * 0.6), 2, [0xffd23f, 0xffffff, 0xb58cff], 1, 0.16, -1); } if (fire && this.puff <= 0.02) { this.puff = 0.06; const a = Math.random() * 6.28, r = 1 + Math.random() * 3; S.burst(this.a.set(p.x + Math.cos(a) * r, p.y + 0.5 + Math.random() * 2.5, p.z + Math.sin(a) * r), 5, [0xffd23f, 0xffffff, 0xff9ad8, 0x8fd8ff], 3, 0.14, -2); this.near(8, -1, (w) => { this.react(w, 'bounce', 2, 0.8); this.line(w, ['Stars! So many stars!', 'Twinkle, twinkle!', 'It is raining stars!']); }); } break;
    }
    // somebody knows who you are
    this.seen -= dt; if (this.seen <= 0) { this.seen = 1; const L = this.k.learner(), name = L?.p.hero ?? h!.name; for (const w of this.k.crowd) if (!w.duel && !w.silly && Math.hypot(w.pos.x - p.x, w.pos.z - p.z) < 6) { this.seen = 25 + Math.random() * 15; w.silly = { kind: 'bounce', t: 0, dur: 1.8 }; say(pick([`Look! It is ${name}!`, `${name}! Can I have your autograph?`, `Hooray for ${name}!`, `We are safe! ${name} is here!`]), monsterVoice(w.m.seed ?? 3, w.m.size ?? 1)); break; } }
  }
  private fly(dt: number) {
    for (let i = this.shots.length - 1; i >= 0; i--) { const q = this.shots[i]; q.t += dt; q.v.y -= 16 * dt; q.p.addScaledVector(q.v, dt); let hit = q.t > 2.5 || q.p.y < Math.max(this.k.player.position.x > 3000 ? q.y : this.k.groundAt(q.p.x, q.p.z), -1.2) + 0.15;
      for (const w of this.k.crowd) if (!w.duel && Math.hypot(w.pos.x - q.p.x, w.pos.z - q.p.z) < 1 + w.r && Math.abs(q.p.y - w.pos.y) < 2.6) { this.react(w, 'bounce', 2.4, 2); this.line(w, ['Boing!', 'Ewww! Yum!', 'I am all sticky!', 'Slime time!']); hit = true; } for (const o of this.targets) if (o.on && Math.hypot(o.p.x - q.p.x, o.p.z - q.p.z) < 1.1 && Math.abs(q.p.y - o.p.y - 1) < 1.6) { o.hit(); hit = true; }
      if (hit) { this.k.sp.burst(q.p, 14, [0x6fe04a, 0x9bff5a, 0x2f9a2a], 3.4, 0.13, -9); this.shots.splice(i, 1); } }
    this.balls.count = this.shots.length; this.shots.forEach((q, i) => this.balls.setMatrixAt(i, this.m4.makeScale(1, 1 + Math.sin(q.t * 20) * 0.15, 1).setPosition(q.p))); if (this.shots.length) this.balls.instanceMatrix.needsUpdate = true;
  }
  private frozen(dt: number) {
    for (const q of this.cubes) { if (!q.w) continue; q.t += dt; const w = q.w, g = w.m.g.position, h = (w.m.top ?? 1.6) * 1.12, u = Math.min(1, q.t * 4); if (q.t > 3.8 || w.duel) { q.w = null; q.m.visible = false; this.k.sp.burst(this.a.set(g.x, g.y + h / 2, g.z), 34, [0xffffff, 0xbfeaff, 0x7fd4ff], 5, 0.12, -8); w.silly = { kind: 'dance', t: 0, dur: 1.8 }; continue; } q.m.visible = true; q.m.position.set(g.x, g.y + h * u / 2, g.z); q.m.rotation.y = w.m.g.rotation.y + (q.t > 2.8 ? Math.sin(q.t * 50) * 0.05 : 0); const r = Math.max(1.3, w.r * 2.5); q.m.scale.set(r, h * u, r); }
  }
  private rainbow(dt: number, on: boolean) {
    const P = this.k.player, p = P.mesh.position, T = this.trail; for (const q of T) q.t += dt; while (T.length && T[T.length - 1].t > 2.4) T.pop();
    if (on) { const l = T[0]; if (!l || l.p.distanceToSquared(p) > 0.12) { if (l && l.p.distanceToSquared(p) > 100) T.length = 0; T.unshift({ p: V(p.x, p.y, p.z), x: Math.cos(P.facing), z: -Math.sin(P.facing), t: 0 }); if (T.length > N) T.pop(); } }
    this.band.visible = T.length > 1; if (T.length < 2) return; const A = this.band.geometry.attributes.position as THREE.BufferAttribute; T.forEach((q, i) => { const u = q.t / 2.4, w = 0.5 * (1 - u * u), y = q.p.y + 0.95 + Math.sin(q.t * 7 + i * 0.12) * 0.05 * u; for (let s = 0; s < 6; s++) for (let e = 0; e < 2; e++) { const o = (0.5 - (s + e) / 6) * 2 * w; A.setXYZ(i * 12 + s * 2 + e, q.p.x, y + o, q.p.z); } }); A.needsUpdate = true; this.band.geometry.setDrawRange(0, (T.length - 1) * 36);
  }
}
