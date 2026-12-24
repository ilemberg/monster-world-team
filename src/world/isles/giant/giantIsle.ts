// Giants' Island comes alive here. The child arrives small, in grass as tall as trees; Gramma's grow
// muffin makes it as tall as the giants (six times as big), and from then on F / △ makes it big or small
// anywhere on the island. This file has the giants (who they are, how they look down at the child and
// walk about), the growing and shrinking and everything a giant's feet do; the games are in games.ts.
import * as THREE from 'three';
import type { R } from '../../../engine/physics';
import type { Usable } from '../../interiors';
import type { Hold } from '../../beach/house';
import type { IsleTools } from '../robotIsle';
import { thin } from '../../../engine/thin';
import { Riders } from '../../park/ride';
import { HOW } from '../../../ui/hud';
import { say, type VoiceStyle } from '../../../audio/voice';
import { Giant, type GiantPose } from './folk';
import { LOOKS } from './looks';
import { GiantLand, gy, sway } from './land';
import { BIG, FAIR, GIANT, GPIER, KITCHEN, LANE, MOE, POND, TOWN, coast } from './plan';
import { Games } from './games';

type World = InstanceType<R['World']>;
export const PI = Math.PI, TAU = PI * 2, X0 = GIANT.x, Z0 = GIANT.z, SEA = -1.25, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
export const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, turn = (d: number) => ((((d + PI) % TAU) + TAU) % TAU) - PI;
Object.assign(HOW, {
  giantbig: ['You are a GIANT! Press F to get small', 'You are a GIANT! Press △ to get small'], giantride: ['Hold on tight! Press E to get down', 'Hold on tight! Press □ to get down'],
  giantbowl: ['Left and right to aim, Space to roll', 'Stick to aim, ✕ to roll'], giantcurve: ['Left and right: the ball rolls that way!', 'Stick: the ball rolls that way!'],
  giantswing: ['Press Space when you are low. E to jump off!', 'Press ✕ when you are low. □ to jump off!'], giantcarry: ['Walk to the glowing ring, then press E', 'Walk to the glowing ring, then press □'], giantfly: ['Wheeeee!', 'Wheeeee!'],
});
export type Who = keyof typeof LOOKS;
export interface Folk { id: Who; m: Giant; x: number; z: number; ry: number; name: string; v: VoiceStyle; lines: string[]; n: number; talk: number; joy: number; /** what a game wants the body to do */ p: GiantPose; /** turns to the child by itself */ turns: boolean; home: [number, number, number]; /** walking: where to, how fast */ to: [number, number][]; speed: number; /** in a game now */ busy: boolean; y: number }
export type Use = Usable & { when?: () => boolean; /** only for a small child, only for a big one */ only?: 'small' | 'big' };
export interface GiantHooks { /** on foot, with free hands */ free: () => boolean; gift: (id: string) => boolean; coins: () => void; /** off with the skates, the robot suit, the snack */ stop: () => void }

export class GiantIsle {
  readonly group = new THREE.Group(); readonly land: GiantLand; readonly box = new THREE.Box3(V(X0 - 125, -8, Z0 - 152), V(X0 + 152, 60, Z0 + 152)); S: { hold: Hold | null } = { hold: null }; readonly folk: Folk[] = []; readonly uses: Use[] = []; readonly crowd: Riders; readonly games: Games; t = 0;
  /** what a story films right now: the plants step out of that picture */ view: { at: THREE.Vector3; wide?: number } | null = null; /** as tall as a giant? */ big = false; /** how big the child is drawn */ size = 1; /** little monsters jump when a giant stomps */ quake = 0; private step = 0; private air = 0; private prints: THREE.InstancedMesh; private printN = 0; private foot = 1; private fWas = false; private wasIn = false; private bodyOn = false; private gate = 0;
  constructor(scene: THREE.Object3D, RAPIER: R, readonly world: World, readonly T: IsleTools, readonly H: GiantHooks) {
    scene.add(this.group); this.group.name = 'giants island'; const L = (this.land = new GiantLand(RAPIER, world)); this.group.add(L.group);
    const add = (id: Who, name: string, x: number, z: number, ry: number, v: VoiceStyle, lines: string[], turns = true) => { const m = new Giant(LOOKS[id]), f: Folk = { id, m, x, z, ry, name, v, lines, n: 0, talk: 0, joy: 0, p: {}, turns, home: [x, z, ry], to: [], speed: 5, busy: false, y: gy(x, z) }; m.g.position.set(X0 + x, f.y, Z0 + z); m.g.rotation.order = 'YXZ'; m.g.rotation.y = ry; m.pose(0.1, {}); this.group.add(m.g); this.folk.push(f); return f; };
    add('gramma', 'Gramma Bumble', -5.6, 20.6, PI, { who: 'granny', pitch: 0.75, rate: 0.88 }, ['Hello, little crumb! I am Gramma Bumble. I bake for the whole island. One muffin takes a whole sack of flour!', 'My oven is so big that you could park a car in it. Please do not. It makes the muffins taste funny.', 'My glasses are old windows from a lighthouse. I can see a cookie from ten miles away!', 'You are never too small to help, and never too big for a hug.'], false);
    add('bob', 'Boulder Bob', 41.8, -10.5, -1.4, { pitch: 0.35, rate: 0.86 }, ['Ho ho! I am Boulder Bob. I roll rocks. It is a good job.', 'See those pins? They used to be trees. I asked them very nicely.', 'When I snore, the boats in the harbor go up and down!', 'My beard has three birds and one sandwich in it. I found the sandwich yesterday.']);
    add('moe', 'Mossy Moe', MOE.x, MOE.z, MOE.yaw, { pitch: 0.3, rate: 0.78 }, ['Zzz... Hmm? Who is on my tummy?', 'I lay down for a tiny nap. That was a hundred years ago.', 'There is an apple tree on my head. I like it. It keeps the sun out of my eyes.'], false);
    add('skyla', 'Skyla', -40, 50, -0.45, { pitch: 1.05, rate: 0.9 }, ['Hello down there! I am Skyla. I hang the clouds up in the morning and take them down at night.', 'Clouds are tiny drops of water. When they get too heavy, it rains!', 'I once sneezed and it snowed in July.', 'If you pull a cloud softly, it comes along like a puppy.']);
    add('tiny', 'Tiny', 30, 31, 0.6, { pitch: 1.5, rate: 1.04 }, ['Hi! I am Tiny! That is a funny name, because I am not!', 'I am seven. In giant years that is seven hundred!', 'I folded the paper plane you came with. It was my math homework.', 'Bean is my little brother. He is only as tall as a house.']);
    add('bean', 'Bean', 38, 26, 0.2, { pitch: 1.7, rate: 1.06 }, ['Hello! Do you have a snack? I am always hungry.', 'I jumped in the bath once. Now it is a lake!', 'I can count to a million! One, two, three... I am tired.', 'Tiny always finds me. I think my hair is too pointy.']);
    this.crowd = new Riders(this.group, 26); this.crowd.eye = T.cam.camera.position;
    // giants are solid: a small child bumps into boots, a big one into the whole giant; Moe is a hill to climb
    const col = (b: InstanceType<R['RigidBody']>, d: InstanceType<R['ColliderDesc']>) => { const c = world.createCollider(d, b); thin.add(c.handle); return c; }; for (const f of this.folk) { if (f.id === 'moe') continue; const a = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(X0 + f.x, f.y, Z0 + f.z)), s = f.m.look.size, h = f.m.tall / 2; col(a, f.m.look.dress ? RAPIER.ColliderDesc.cylinder(h, 2.4 * s).setTranslation(0, h, 0) : RAPIER.ColliderDesc.cylinder(h, 1.7 * s).setTranslation(0, h, 0)); this.bodies.set(f.id, a); }
    { const f = this.who('moe'), s = LOOKS.moe.size, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, f.ry, 0, 'YXZ')), y = gy(-39, -52) + 2.55, g = f.m.g; f.y = y; g.position.set(X0 + f.x, y, Z0 + f.z); g.quaternion.copy(q); g.updateMatrixWorld(true); const at = (x: number, yy: number, z: number) => g.localToWorld(V(x, yy, z)), ball = (x: number, yy: number, z: number, r: number) => { const p = at(x, yy, z); col(L.body, RAPIER.ColliderDesc.ball(r * s).setTranslation(p.x, p.y, p.z)); }, cap = (x: number, y0: number, y1: number, z: number, r: number) => { const p = at(x, (y0 + y1) / 2, z); col(L.body, RAPIER.ColliderDesc.capsule((y1 - y0) / 2 * s, r * s).setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })); }, R2 = f.m.R; cap(0, R2.hip.y, R2.chest.y + 1.6, 0.1, 2.05); ball(0, R2.hip.y + 0.9, 0.42, 2.25); ball(0, R2.head.y + 0.1, 0.1, 1.6); for (const e of [-1, 1]) { cap(e * 1.0, 0.6, R2.hip.y - 0.4, 0, 0.85); cap(e * (R2.arm1.x + 0.75), R2.hand1.y, R2.arm1.y, 0, 0.72); } this.belly = at(0, R2.hip.y + 0.9, 2.65); this.nose = at(0, R2.head.y - 0.12, 2.0); this.face = at(0, R2.head.y, 0); for (const yy of [3, 7, 11]) { const p = at(0, yy, 0); L.fat(p.x - X0, p.z - Z0, 3.2); } }
    // footprints: the last thirty
    { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d')!; x.fillStyle = 'rgba(60,40,20,.55)'; x.beginPath(); x.ellipse(64, 92, 50, 80, 0, 0, 7); x.ellipse(64, 200, 38, 46, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(30,20,10,.35)'; for (let i = 0; i < 6; i++) x.fillRect(26, 32 + i * 24, 76, 8); for (let i = 0; i < 3; i++) x.fillRect(38, 184 + i * 18, 52, 7); const t = new THREE.CanvasTexture(c); this.prints = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 3.5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.62, polygonOffset: true, polygonOffsetFactor: -4 }), 30); this.prints.frustumCulled = false; this.prints.userData.noHide = this.prints.userData.noCollide = true; const m = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 30; i++) this.prints.setMatrixAt(i, m); this.group.add(this.prints); }
    this.games = new Games(this); this.group.traverse((o) => { o.userData.noCollide = true; });
  }
  private bodies = new Map<Who, InstanceType<R['RigidBody']>>(); belly = V(); nose = V(); face = V();
  who(id: Who) { return this.folk.find((f) => f.id === id)!; } get L() { return this.T.learner(); } get reads() { return this.L?.track === 'reading'; }
  /** done things of this island */ has(id: string) { return !!this.L?.p.found?.includes('giant:' + id); } find(id: string) { const l = this.L; if (!l || this.has(id)) return false; (l.p.found ??= []).push('giant:' + id); l.save(); return true; }
  pay(n: number) { this.T.pay(n); } at(x: number, z: number, y = 0) { return V(X0 + x, gy(x, z) + y, Z0 + z); }
  tell(f: Folk, text: string, secs = 5) { f.talk = Math.min(7, 1.2 + text.length * 0.06); void say(text, f.v); this.T.ui.toast(text, secs); }
  /** the child in island coordinates */ get kid(): [number, number] { const p = this.T.player.position; return [p.x - X0, p.z - Z0]; }
  cheer(secs = 3) { for (const f of this.folk) if (f.id !== 'moe') f.joy = secs; }
  near(p: THREE.Vector3) { return p.x > X0 - 150 && p.x < X0 + 165 && p.z > Z0 - 165 && p.z < Z0 + 165; }
  /** how the camera sees the child: over a giant's shoulder */ get tallness() { return this.size; }

  // ---------- big and small ----------
  /** the nearest place where a giant fits */
  fit(x: number, z: number): [number, number] { if (this.land.room(x, z)) return [x, z]; for (let r = 2; r < 40; r += 2) for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (this.land.room(px, pz)) return [px, pz]; } return [FAIR.x, FAIR.z]; }
  private gapAt(x: number, z: number): [number, number] { const w = this.world, ball = new this.land.RAPIER.Ball(0.55), free = (a: number, b: number) => { const y = gy(a, b); return coast(a, b) < 3 && !w.intersectionWithShape({ x: X0 + a, y: y + 1, z: Z0 + b }, { x: 0, y: 0, z: 0, w: 1 }, ball, undefined, undefined, undefined, undefined, (c) => c.parent()?.handle === this.land.body.handle); }; if (free(x, z)) return [x, z]; for (let r = 1; r < 16; r += 1) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (free(px, pz)) return [px, pz]; } return [x, z]; }
  private solids(big: boolean) { this.land.wide.setEnabled(big); this.land.body.setEnabled(!big); this.bodyOn = !big; }
  /** Grow to a giant, or get small again. For the missions too; true when it is done. */
  grow(on: boolean, film = true): Promise<boolean> {
    if (on === this.big || this.S.hold) return Promise.resolve(on === this.big); const kid = this.T.player, T = this.T; this.H.stop(); const [kx, kz] = this.kid; this.solids(on); let to = on ? this.fit(kx, kz) : ([kx, kz] as [number, number]); this.big = on;
    if (!film) { this.size = on ? BIG : 1; this.power(); if (!on) to = this.gapAt(...to); kid.teleport(X0 + to[0], gy(...to) + 0.1, Z0 + to[1]); return Promise.resolve(true); }
    const from = kid.position.clone(), face = kid.facing, s0 = this.size, steps = on ? [1, 1.9, 3.3, BIG] : [BIG, 3.4, 1.8, 1], beat = on ? 0.62 : 0.4, eye = V(), look = V(); let t = 0, n = 0, late = false, over = false; void s0; if (on) say(pick(['Uh oh! Something is happening!', 'My tummy tickles! Whoa!', 'I am growing!']), { pitch: 1.4 });
    return new Promise((res) => { const p = V(), done = () => { if (over) return; over = true; this.S.hold = null; this.size = on ? BIG : 1; kid.carry = null; kid.act = null; this.power(); kid.teleport(p.x, p.y + 0.1, p.z, face); T.cam.manualT = 0; if (on) { this.stomp(1.4); if (this.find('grow')) { this.pay(5); T.ui.toast('🧁 You are as BIG as a giant! +5 coins', 4.5); } } res(true); };
      this.S.hold = { verb: '', off: () => { if (!on && !late) to = this.gapAt(kx, kz); p.set(X0 + to[0], gy(...to), Z0 + to[1]); done(); } /* Esc: at once as big or small as it was going to be */, step: (dt) => { t += dt; if (!on && !late && t > 0.25) { late = true; to = this.gapAt(kx, kz); } const u = ss(0, on ? 1.5 : 1.0, t); p.set(from.x + (X0 + to[0] - from.x) * u, 0, from.z + (Z0 + to[1] - from.z) * u); p.y = Math.max(gy(p.x - X0, p.z - Z0), from.y * (1 - u) - 4 * u); const k = cl((t - 0.45) / beat, 0, 3), i = Math.min(2, Math.floor(k)), f = Math.min(1, (k - i) * 2.2), b = f < 1 ? 1 + Math.sin(f * PI) * 0.22 * (on ? 1 : -0.7) : 1; if (k > n && n < 3) { n++; T.sp.burst(V(p.x, p.y + this.size * 1.2, p.z), 34 + n * 14, on ? [0xffd23f, 0xff8ad0, 0xffffff] : undefined, 3 + this.size * 1.2, 0.1 + this.size * 0.04, -3); T.cam.kick(0.04 * n, 0.3); }
        this.size = (steps[i] + (steps[i + 1] - steps[i]) * ss(0, 1, f)) * b; this.power(); kid.carry = { x: p.x, y: p.y, z: p.z, facing: face }; kid.act = { emo: 'laugh', cheer: t > 0.5 ? 1 : 0, scale: this.size }; if (t > 0.45 + beat * 3 + 0.5) { done(); return false; } return true; },
        shot: () => { const s = this.size, a = face + 0.35; look.set(p.x, p.y + s * 1.05, p.z); eye.set(p.x + Math.sin(a) * (3.4 + s * 2.9), p.y + 0.9 + s * 0.75, p.z + Math.cos(a) * (3.4 + s * 2.9)); eye.y = Math.max(eye.y, gy(eye.x - X0, eye.z - Z0) + 0.8); return { eye, at: look, fov: 58 }; } }; });
  }
  /** a game needs a giant: grow first when the child is small */
  async mustBe(big: boolean, line = '') { if (this.big === big) return true; if (line) { this.T.ui.toast(line, 3); } return this.grow(big); }
  private power() { this.T.player.power = this.size === 1 ? null : { speed: 1 + (this.size - 1) * 0.22, jump: this.size > 1.2 ? 9 + this.size : 0, more: 0, size: this.size, fly: 1 }; this.mine = this.size !== 1; } private mine = false;
  /** the ground shakes */
  stomp(k = 1) { const p = this.T.player.position; this.T.cam.kick(0.05 * k, 0.22 + 0.1 * k); this.quake = Math.max(this.quake, 0.5 * k); if (coast(p.x - X0, p.z - Z0) > -3) { for (let i = 0; i < 5; i++) { const a = i * 1.26; this.T.fx.splash(V(p.x + Math.sin(a) * 2, SEA, p.z + Math.cos(a) * 2), SEA, 1); } this.T.sp.burst(V(p.x, SEA + 0.4, p.z), 40 * k, [0xffffff, 0xbfefff, 0x7fd8f5], 7, 0.24, -12); } else for (let i = 0; i < 6 * k; i++) { const a = Math.random() * TAU; this.T.fx.dust(V(p.x + Math.sin(a) * 1.8, p.y + 0.2, p.z + Math.cos(a) * 1.8), 1, 0xe8d8b0); } }
  private print() { const P = this.T.player, p = P.position, x = p.x - X0, z = p.z - Z0; if (coast(x, z) > -1) return; this.foot = -this.foot; const f = P.facing, s = this.foot * 1.25, px = x + Math.cos(f) * s, pz = z - Math.sin(f) * s, e = 1.2, n = V(gy(px - e, pz) - gy(px + e, pz), 2 * e, gy(px, pz - e) - gy(px, pz + e)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), f + PI)); this.prints.setMatrixAt(this.printN++ % 30, new THREE.Matrix4().compose(V(X0 + px, gy(px, pz) + 0.09, Z0 + pz), q, V(1, 1, 1))); this.prints.instanceMatrix.needsUpdate = true; }

  // ---------- what the button does ----------
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.S.hold || !this.near(p)) return null; let u: Use | null = null, d = 1e9; for (const q of this.uses) { if ((q.only === 'big' && !this.big) || (q.only === 'small' && this.big) || (q.when && !q.when())) continue; const e = Math.hypot(q.p.x - p.x, q.p.z - p.z), r = q.reach * (this.big && q.only !== 'big' ? 1.35 : 1); if (e < r && e < d && Math.abs(q.p.y - p.y) < 6) { u = q; d = e; } } if (!u) return null; this.shown.p.set(this.big ? p.x : u.p.x, this.big ? p.y + BIG * 2.05 : u.p.y, this.big ? p.z : u.p.z); this.shown.verb = u.verb; this.shown.use = u.use; this.shown.name = u.name; this.shown.reach = u.reach; return { u: this.shown, d };
  }
  private shown: Usable = { p: V(), reach: 1, verb: () => '', use: () => {} };
  use(x: number, z: number, reach: number, name: string, verb: string | (() => string), f: () => void, o: { when?: () => boolean; only?: 'small' | 'big'; y?: number } = {}) { const u: Use = { p: this.at(x, z, o.y ?? 2.4), reach, name, verb: typeof verb === 'string' ? () => verb : verb, use: f, when: o.when, only: o.only }; this.uses.push(u); return u; }

  // ---------- every frame ----------
  /** `kid`: the child, or far away while indoors; `fire`: F / △ with nothing else in the hand */
  update(dt: number, kid: THREE.Vector3, night: number, fire: boolean) {
    const far = kid.distanceTo(V(X0, 0, Z0)); if (this.big && !this.S.hold && (!this.near(kid) || far > 400)) void this.grow(false, false); if (far > 700) { this.fWas = fire; return; } this.t += dt; const t = this.t, T = this.T, P = T.player, kx = kid.x - X0, kz = kid.z - Z0, near = this.near(kid) && kid.y < 90, press = fire && !this.fWas; this.fWas = fire; this.land.glow.emissiveIntensity = 0.2 + night * 1.5; this.quake = Math.max(0, this.quake - dt);
    if (!this.big && !this.bodyOn) this.solids(false); this.land.update(dt, t); void this.wasIn;
    // the grass bends where the child and the nearest walking giant put their feet
    sway.uFoot.value.set(kid.x, kid.y, kid.z, this.big ? 5.2 : 1.1); { const e = this.T.cam.camera.position, v = this.view, w = v?.wide ?? 1.5 * Math.sqrt(this.size); sway.uEye.value.set(e.x, e.y, e.z, w); if (v) sway.uAim.value.set(v.at.x, v.at.y, v.at.z, v.wide ? w * 0.8 : 0.45); else sway.uAim.value.set(kid.x, kid.y, kid.z, w * 0.3); } { let b: Folk | null = null, bd = 60; for (const f of this.folk) if (f.to.length) { const d = Math.hypot(f.x - kx, f.z - kz); if (d < bd) { bd = d; b = f; } } if (b) sway.uFoot2.value.set(X0 + b.x, b.y, Z0 + b.z, 5.6); else sway.uFoot2.value.set(0, -99, 0, 1); }
    if (press && near && !this.S.hold && this.has('grow') && this.H.free()) { if (coast(kx, kz) > -1 && !this.big) T.ui.toast('🌱 Go up on the island first!', 2.4); else void this.grow(!this.big); }
    if (this.size !== 1) this.power();
    if (this.big && !this.S.hold) {
      const v = Math.hypot(P.vel.x, P.vel.z); if (P.grounded) { if (this.air > 0.55) { this.stomp(1.6); this.print(); this.print(); for (const f of this.folk) if (f.id !== 'moe' && Math.random() < 0.3) f.joy = 1; } this.air = 0; this.step += v * dt; if (this.step > 5.2) { this.step = 0; this.stomp(0.6); this.print(); } } else this.air += dt;
      // too big for the pier
      this.gate -= dt; if (this.gate < 0 && Math.abs(kx - GPIER.x) < 9 && kz < GPIER.z1 + 10) { this.gate = 14; T.ui.toast(T.pad() ? '🧁 The pier is too small for a giant. Press △ to get small!' : '🧁 The pier is too small for a giant. Press F to get small!', 4); }
    } else if (!this.S.hold && this.mine && !this.big) { this.size = 1; P.power = null; this.mine = false; }
    // toadstools: boing
    if (near && !this.big && !this.S.hold && P.grounded) for (const s of this.land.shrooms) if (Math.hypot(s.x - kx, s.z - kz) < s.r * 0.95 && kid.y > s.y - 1.4) { s.hit = 1; P.bounce(15); T.sp.burst(kid.clone(), 14, [0xff6a5a, 0xffffff], 3, 0.12, -3); break; }
    // Moe's tummy is a trampoline
    if (near && !this.big && !this.S.hold && P.grounded && kid.distanceTo(this.belly) < 3.6 && kid.y > this.belly.y - 1.5) { const f = this.who('moe'); this.hops = this.hopT > 0 ? this.hops + 1 : 1; this.hopT = 3; P.bounce(Math.min(24, 13 + this.hops * 3)); f.p.wow = 1; this.wobble = 1; T.sp.burst(kid.clone(), 16, undefined, 4, 0.12, -3); if (this.hops % 2) say(pick(['Oof!', 'Hoo hoo!', 'That tickles!', 'Boing!', 'Ho ho ho!']), f.v); if (this.hops === 4 && this.find('belly')) { this.pay(4); T.ui.toast('🟢 Moe\'s tummy is the best trampoline! +4 coins', 4); } } this.hopT -= dt; this.wobble = Math.max(0, this.wobble - dt * 1.6); { const m = this.who('moe'); if (this.wobble <= 0 && !this.games.sneezing) m.p.wow = 0; const br = 1 + Math.sin(t * 0.9) * 0.022, w = Math.sin(this.wobble * 14) * this.wobble * 0.09; m.m.bones.hip.scale.set(br + w, 1, br - w * 1.4); m.m.bones.chest.scale.set(1 / (br + w), 1, 1 / (br - w * 1.4)); }
    this.games.update(dt, kid, near, night); if (far < 420) for (const f of this.folk) this.live(f, dt, kid, kx, kz, near);
  } private hops = 0; private hopT = 0; private wobble = 0;
  private live(f: Folk, dt: number, kid: THREE.Vector3, kx: number, kz: number, near: boolean) {
    f.talk = Math.max(0, f.talk - dt); f.joy = Math.max(0, f.joy - dt); const g = f.m.g, dx = kx - f.x, dz = kz - f.z, d = Math.hypot(dx, dz), way = Math.atan2(dx, dz), q: GiantPose = { ...f.p, talk: f.talk > 0 }; if (f.id === 'moe') { f.m.pose(dt, { ...q, sleep: f.p.wow || f.p.happy ? 0.45 : 1 }); return; }
    let v = 0; if (f.to.length) { const [tx, tz] = f.to[0], ex = tx - f.x, ez = tz - f.z, e = Math.hypot(ex, ez); if (e < Math.max(0.5, f.speed * dt * 1.5)) f.to.shift(); else { v = f.speed; const o = turn(Math.atan2(ex, ez) - f.ry); f.ry += o * Math.min(1, dt * 3.2); const k = Math.max(0.15, Math.cos(o)); v *= k; f.x += Math.sin(f.ry) * v * dt; f.z += Math.cos(f.ry) * v * dt; } }
    else if (!f.busy) { const [hx, hz, hr] = f.home; if (Math.hypot(hx - f.x, hz - f.z) > 1.5) { f.to = [[hx, hz]]; f.speed = 7; } else { const want = f.turns && near && d < 30 ? way : hr; f.ry += turn(want - f.ry) * Math.min(1, dt * 1.5); } }
    q.walk = v > 0.3 ? (v / f.m.look.size) * (f.m.look.kid ? 0.78 : 0.58) : 0;
    if (!f.busy && near && d < 34 && !v) { const a = turn(way - f.ry), up = this.big ? kid.y + BIG * 1.35 : kid.y + 1.2, hy = f.y + f.m.tall * 0.86; if (Math.abs(a) < 1.9) { q.yaw = cl(a, -1.1, 1.1); if (!this.big && d < 15 && kid.y < f.y + 4 && f.id !== 'gramma') { q.bow = ss(15, 10, d); q.pitch = 0.1; } else q.pitch = cl(Math.atan2(hy - up, d), -0.5, 0.75); } if (d < 26 && this.hiT < 0 && f.talk <= 0 && !this.S.hold) { this.hiT = 40; q.wave = 1; f.wavT = 2.4; } }
    f.wavT = Math.max(0, (f.wavT ?? 0) - dt); if (f.wavT > 0) q.wave = 1; this.hiT -= dt / 6; if (f.joy > 0) { q.happy = 1; q.cheer = 1; q.wave = 0; q.bow = 0; } if (f.id === 'gramma' && !f.busy && !q.cheer && !q.talk) q.stir = near && d < 22 ? 0 : 1;
    f.y = gy(f.x, f.z); g.position.set(X0 + f.x, Math.max(f.y, -3.2) + (f.p.sit ? 0 : 0), Z0 + f.z); g.rotation.set(0, f.ry, 0); f.m.pose(dt, q); this.bodies.get(f.id)?.setNextKinematicTranslation({ x: X0 + f.x, y: f.y, z: Z0 + f.z });
  } private hiT = 0;
  /** what the binoculars can look at */
  sights(): [string, THREE.Vector3, number, string][] { return this.folk.map((f) => ['giant', f.id === 'moe' ? this.belly.clone() : f.m.g.position.clone().add(V(0, f.m.tall * 0.6, 0)), f.m.tall * 0.5, f.name]); }
  lights(put: (kind: 'globe', x: number, y: number, z: number, c: number, s?: number) => void) { for (const [x, y, z, c, s] of this.land.lamps) put('globe', X0 + x, y, Z0 + z, c, s); }
  /** where the arrows lead on the first visit */ get first() { return this.at(KITCHEN.x, KITCHEN.z - 10); }
}
declare module './giantIsle' { interface Folk { wavT?: number } }
void LANE; void POND; void TOWN;
