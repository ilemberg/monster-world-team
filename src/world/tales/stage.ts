// The stage every story is played on: the little adventures (minis.ts and so on) and the big missions
// use the same few words for it. `Cast` is everybody who acts (monsters and animals of our own, each
// with a home where it stands about), `Stage` runs one story at a time: a story is written from top to
// bottom as one async function (say this, go there, press this, answer that), it can be stopped at any
// moment, and everything it put into the world goes away again by itself.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { Learner } from '../../learn/engine';
import type { LearnUi } from '../../ui/learnUi';
import type { Lead } from '../guide';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';
import type { Usable } from '../interiors';
import type { Air } from '../year/air';
import type { Film, Hold } from '../beach/house';
import { askOne } from '../../learn/quick';
import { thin } from '../../engine/thin';
import { plain } from '../../learn/topics';
import { wordIds } from '../../learn/engine';
export { wordIds } from '../../learn/engine';
import { isSpeaking, say, monsterVoice, type VoiceStyle } from '../../audio/voice';
import type { Quest } from '../../ui/missionButton';
import { decoMat } from '../year/deco';
import { GRACE, MOST, type Together } from '../../net/story';
import { CENTRE } from '../year/fests';
import { PIC } from '../year/months';
import { Mold } from '../year/shapes';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

export { Mold, PIC };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2;
export const pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0], rand = (a: number, b: number) => a + Math.random() * (b - a), int = (a: number, b: number) => Math.floor(rand(a, b + 1));
export const shuffle = <T,>(a: readonly T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** `n` numbers near `right` that are not it, and it, mixed */
export const near = (right: number, n = 3, by = 6, least = 0) => { const s = new Set([right]); for (let i = 0; s.size < n && i < 200; i++) { const v = right + int(-by, by); if (v >= least) s.add(v); } return shuffle([...s]); };

export interface StageTools {
  scene: THREE.Scene; RAPIER: R; world: InstanceType<R['World']>; player: Player; cam: FollowCam; ui: LearnUi; sp: Sparkles; fx: Particles; air: Air; map: Lead; /** the child wants to go there */ pick: Lead; learner(): Learner | null; onCoins(): void;
  /** the street or the land here */ ground(x: number, z: number): number; free(x: number, z: number): boolean; title(t: string): void; startle(at: THREE.Vector3, r: number): void;
  night(): number; skip(secs: number): void; /** the time of day stands still */ stay(on: boolean): void; /** how the child is moving */ how(): 'foot' | 'boat' | 'plane' | 'car' | 'swim' | 'other'; /** where the child is, also in a car, boat or plane */ where(): THREE.Vector3;
  hold(h: Hold | null): void; /** lets go, but only if it is this that holds the child */ drop(h: Hold): void; held(): boolean; /** is this the open sea? */ sea(x: number, z: number): boolean; /** no grass here until the function given back is called */ mow(x: number, z: number, r: number): () => void; rocket(at: THREE.Vector3): void; /** the prompt's button, for texts */ key(): string;
}

// ---------- who acts ----------
export interface Pose { emo?: string; talk?: number; hop?: number; step?: number; waveL?: number; waveR?: number; cheer?: number; tilt?: number; lean?: number; twist?: number; eyesClosed?: boolean; squash?: number; point?: number; lookAt?: number[]; walk?: number; [k: string]: unknown }
export interface Rig { g: THREE.Group; /** how high the head is */ top: number; size: number; seed: number; pose(t: number, p: Pose): void; m?: any }
/** a monster like the ones in the street */
export const monster = (spec: any): Rig => { const m = makeMonster(spec), g = new THREE.Group(); g.add(m.g); return { g, top: m.top * m.size, size: m.size, seed: m.seed, m, pose: (t, p) => { m.g.position.set(0, 0, 0); poseMonster(m, t, p); } }; };

export class Actor {
  readonly at = V(); yaw = 0; home: THREE.Vector3 | null = null; homeYaw = 0; /** how it is when nobody needs it */ idle: Pose = {}; /** 1 = here, 0 = not (it pops up and away) */ show = 0; up = 0; pose: Pose = {}; mood: string | null = null; moodT = 0; talkT = 0;
  /** where it looks when it stands: at the child when close, a direction, or a spot */ look: 'kid' | number | THREE.Vector3 = 'kid'; path: THREE.Vector3[] = []; speed = 3.6; private went: (() => void) | null = null;
  /** walks along beside the child (metres to the side), or in a row behind (0 is the first) */ side: number | null = null; chain: number | null = null;
  /** height over the ground; `fly`: `at.y` is what counts */ lift = 0; fly = false; walkT = 0; far = false; /** its own size, and what it is now */ base = 1; scale = 1; spin = 0; /** how it is turned, when it does not stand on the ground (feet in the middle) */ turn: THREE.Quaternion | null = null; /** nobody can see it when it stands about: only the star and its footprints */ shy = false; marks: THREE.Object3D | null = null; /** what the child bumps into */ body: any = null; /** swims: it is at the top of the sea */ wet = false; /** the story it is in right now */ stage: Stage | null = null; /** draw it from this far */ range = 150;
  constructor(readonly id: string, public name: string, readonly face: string, readonly rig: Rig, public voice: VoiceStyle) {}
  get g() { return this.rig.g; } get tall() { return this.rig.top * this.scale; }
  put(x: number, z: number, yaw?: number, y?: number) { this.at.set(x, y ?? 0, z); this.fly = y != null; if (yaw != null) this.look = yaw; this.yaw = yaw ?? this.yaw; this.path = []; this.side = this.chain = null; return this; }
  walk(p: THREE.Vector3[], speed = 3.6) { this.path = p.map((q) => q.clone()); this.speed = speed; this.side = this.chain = null; return new Promise<void>((r) => { this.went = r; if (!p.length) this.there(); }); }
  there() { const w = this.went; this.went = null; w?.(); }
  feel(mood: string | null, secs = 3) { this.mood = mood; this.moodT = secs; return this; }
  /** where it goes when nobody needs it */
  goHome() { this.stage = null; this.pose = { ...this.idle }; this.mood = null; this.side = this.chain = null; this.path = []; this.went = null; this.lift = 0; this.fly = false; this.scale = this.base; this.spin = 0; this.turn = null; this.look = this.home ? 'kid' : 0; if (this.home) { this.fly = this.home.y !== 0; this.at.copy(this.home); this.yaw = this.homeYaw; this.show = 1; } else this.show = 0; }
}
const STEP_LEN = 0.35, SEA_TOP = -1.25;
export class Cast {
  readonly group = new THREE.Group(); readonly all: Actor[] = []; private by = new Map<string, Actor>(); t = 0; private crumbs: THREE.Vector3[] = []; private stars: THREE.InstancedMesh; private m4 = new THREE.Matrix4(); /** who has something to do for the child: a star turns over the head */ star: (a: Actor) => boolean = () => false;
  constructor(readonly k: StageTools) {
    this.group.name = 'cast'; k.scene.add(this.group); const g = new Mold().slab(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU + PI / 2, r = i % 2 ? 0.2 : 0.46; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0.14, 0xffc928, 0, 0, 0, { g: 1 }).geo();
    this.stars = new THREE.InstancedMesh(g, decoMat(), 24); this.stars.count = 0; this.stars.frustumCulled = false; this.stars.userData.noCollide = this.stars.userData.noHide = true; this.group.add(this.stars);
  }
  add(id: string, name: string, face: string, rig: Rig, home?: [number, number, number], voice?: VoiceStyle, base = 1) {
    const a = new Actor(id, name, face, rig, voice ?? monsterVoice(rig.seed, rig.size)); if (home) { a.home = V(home[0], 0, home[1]); a.homeYaw = home[2]; } a.base = base; a.goHome(); a.g.visible = false; rig.g.traverse((o) => { o.userData.noCollide = true; }); { const { RAPIER, world } = this.k, s = rig.size * base; a.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -60 - this.all.length * 4, 0)); thin.add(world.createCollider(RAPIER.ColliderDesc.capsule(0.35 * s, 0.6 * s), a.body).handle); a.body.setEnabled(false); } this.group.add(rig.g); this.all.push(a); this.by.set(id, a); return a;
  }
  get(id: string) { const a = this.by.get(id); if (!a) throw new Error(`nobody called ${id}`); return a; }
  has(id: string) { return this.by.has(id); }
  /** how far behind the child, along the way it came */
  private behind(d: number) { const c = this.crumbs, i = Math.max(0, c.length - 1 - Math.round(d / STEP_LEN)); return c[i] ?? this.k.player.position; }

  update(dt: number, out: boolean) {
    this.t += dt; const k = this.k, p = k.player.position, how = k.how(), riding = how !== 'foot' && how !== 'swim'; this.group.visible = out; if (!out) { for (const a of this.all) if (a.side != null || a.chain != null) a.far = true; return; }
    const last = this.crumbs[this.crumbs.length - 1]; if (!last || last.distanceTo(p) > 25) this.crumbs = [p.clone()]; else if (last.distanceTo(p) > STEP_LEN) { this.crumbs.push(p.clone()); if (this.crumbs.length > 160) this.crumbs.shift(); }
    let stars = 0;
    for (const a of this.all) {
      const with_ = a.side != null || a.chain != null; let show = a.shy && !a.stage ? 0 : a.show; if (with_ && riding) { show = 0; a.far = true; }
      a.up += (show - a.up) * Math.min(1, dt * 7); if (show && a.up > 0.985) a.up = 1; if (!show && a.up < 0.02) a.up = 0; if (a.moodT > 0 && (a.moodT -= dt) <= 0) a.mood = null; if (a.talkT > 0) a.talkT -= dt;
      let go = 0, face: number | null = null;
      if (with_ && !riding) { // beside the child, or in the row behind it
        const f = k.player.facing, w = a.chain != null ? this.behind(1.5 + a.chain * 1.25) : V(p.x - Math.sin(f) * 0.4 + Math.cos(f) * a.side!, p.y, p.z - Math.cos(f) * 0.4 - Math.sin(f) * a.side!), dx = w.x - a.at.x, dz = w.z - a.at.z, d = Math.hypot(dx, dz);
        if (a.far || d > 30 || Math.abs(a.at.y - p.y) > 8) { a.at.copy(w); a.far = false; } else if (d > (a.chain != null ? 0.12 : 0.5)) { go = Math.min(d * (a.chain != null ? 5 : 2.8), 13); const s = Math.min(d, go * dt); a.at.x += (dx / d) * s; a.at.z += (dz / d) * s; face = Math.atan2(dx, dz); }
        const y = k.ground(a.at.x, a.at.z), want = a.chain != null ? w.y : Math.abs(y - p.y) < 2.5 ? y : p.y; if (!a.fly) a.at.y += (want - a.at.y) * Math.min(1, dt * 14);
      } else if (a.path.length) {
        const q = a.path[0], dx = q.x - a.at.x, dz = q.z - a.at.z, d = Math.hypot(dx, dz), s = a.speed * dt; go = a.speed; if (d <= s + 0.05) { a.at.x = q.x; a.at.z = q.z; if (a.fly) a.at.y = q.y; a.path.shift(); if (!a.path.length) a.there(); } else { a.at.x += (dx / d) * s; a.at.z += (dz / d) * s; if (a.fly) a.at.y += (q.y - a.at.y) * Math.min(1, s / d); face = Math.atan2(dx, dz); }
      }
      const far = Math.hypot(a.at.x - p.x, a.at.z - p.z); a.g.visible = a.up > 0 && far < a.range; { const near = a.g.visible && far < 16 && !with_ && !a.fly && a.up === 1 && !k.held(); if (near !== a.body.isEnabled()) { a.body.setEnabled(near); if (near) a.body.setTranslation({ x: a.at.x, y: a.at.y + 0.95 * a.rig.size * a.base, z: a.at.z }, false); } else if (near) a.body.setNextKinematicTranslation({ x: a.at.x, y: a.at.y + 0.95 * a.rig.size * a.base, z: a.at.z }); }
      if (a.g.visible && far < 14 && !k.held()) { const c = k.cam.camera.position, vx = p.x - c.x, vz = p.z - c.z, l = vx * vx + vz * vz, u = ((a.at.x - c.x) * vx + (a.at.z - c.z) * vz) / (l || 1); if (u > -0.2 && u < 0.86 && Math.hypot(a.at.x - c.x - vx * u, a.at.z - c.z - vz * u) < 0.95 * a.rig.size * a.scale && far > 1.6 * a.rig.size * a.scale && c.y - a.at.y < a.tall + 1.2) a.g.visible = false; } // never in the way of the camera
      if (a.marks) a.marks.visible = !a.stage && far < 90; if (!a.g.visible && !(a.shy && !a.stage && far < a.range)) continue;
      if (!with_ && !a.fly) a.at.y = a.wet ? SEA_TOP + Math.sin(this.t * 1.3 + a.rig.seed) * 0.12 : k.ground(a.at.x, a.at.z);
      if (face == null) face = typeof a.look === 'number' ? a.look : a.look === 'kid' ? (far < 18 ? Math.atan2(p.x - a.at.x, p.z - a.at.z) : with_ ? a.yaw : a.homeYaw) : Math.atan2(a.look.x - a.at.x, a.look.z - a.at.z);
      a.spin ? (a.yaw += a.spin * dt) : (a.yaw += Math.atan2(Math.sin(face - a.yaw), Math.cos(face - a.yaw)) * Math.min(1, dt * 8)); a.g.position.set(a.at.x, a.at.y + a.lift, a.at.z); if (a.turn) a.g.quaternion.copy(a.turn); else a.g.rotation.set(0, a.yaw, 0); a.g.scale.setScalar(Math.max(0.01, a.up * a.scale));
      if (go) a.walkT += dt * go * 1.7; if (far > 80 && !go) continue;
      a.rig.pose(this.t + a.rig.seed, { emo: a.mood ?? (a.stage || far < 18 ? 'happy' : undefined), talk: a.talkT > 0 ? 0.5 + 0.5 * Math.sin(this.t * 13) : 0, step: go ? a.walkT : 0, walk: go, hop: go ? Math.abs(Math.sin(a.walkT)) * 0.2 : 0, waveR: !a.stage && !go && far < 16 && this.star(a) ? 0.5 + 0.5 * Math.sin(this.t * 6) : 0, lookAt: far < 18 && !go ? [p.x, p.y + 1.3, p.z] : undefined, ...a.pose });
      if (stars < 24 && (a.up === 1 || a.shy) && !a.stage && this.star(a)) this.stars.setMatrixAt(stars++, this.m4.makeRotationY(this.t * 1.8).setPosition(a.at.x, a.at.y + a.tall + 1.15 + Math.sin(this.t * 2.4) * 0.12, a.at.z));
    }
    this.stars.count = stars; if (stars) this.stars.instanceMatrix.needsUpdate = true;
  }
}

// ---------- the story ----------
/** something to walk to: with a verb it needs the button, without one touching it is enough */
export interface Thing { p: THREE.Vector3; verb?: string; reach?: number; /** how high the yellow arrow floats (0 = none) */ arrow?: number; /** how high over the ground the prompt is */ tall?: number; done?: boolean; /** can be done again */ again?: boolean; /** Two play this: when the friend did it, it is done here too. A function shows it here instead of `on`; without this only things that are picked up by touching them are shared (`false` = never). */ both?: boolean | (() => void); on?(t: Thing): void | Promise<void> }
export interface Goal { text: string; icon: string; at: THREE.Vector3 | null; how: string }
/** the ids of a times fact and of a division fact on Logan's learning ladder */
export const xId = (a: number, b: number) => `x:${Math.min(a, b)}x${Math.max(a, b)}`, dId = (all: number, by: number) => `d:${all}/${Math.min(by, all / by)}`;
/** answers as they are read out: "a cat, a dog, or a pig?" */
const listed = (l: string[]) => { const w = l.map((x) => plain(x).replace(/[.!?]+$/, '')).filter(Boolean); return w.length > 1 ? `${w.slice(0, -1).join(', ')}, or ${w[w.length - 1]}?` : w[0] ?? ''; };
export interface Quiz { who?: string; pic?: string; text: string; choices: string[]; right: number; /** said after a wrong one */ hint: string; good?: string; /** not spoken, for words the child has to read */ mute?: boolean; big?: boolean; /** what it practices: ids of the child's learning ladder (`xId`, `dId`, 'n:clock' ..., `wordIds`, 'e:rhyme' ...) */ skill?: string | string[] }
export const STOP = Symbol('stop');
const css = `#mw-tale { position: fixed; left: 50%; top: 14px; transform: translateX(-50%); z-index: 12; display: none; font: 700 clamp(17px, 1.9vw, 34px)/1.15 Fredoka, system-ui, sans-serif; text-align: center; color: #23305a; pointer-events: none; max-width: 62vw; } #mw-tale .q { background: #fffbef; border-radius: 24px; padding: 10px 24px; box-shadow: 0 5px 0 #0003; display: inline-block; text-wrap: balance; } body.mw-telling #mw-toast { top: max(112px, var(--tale, 0px)); } #mw-tale .pic { font-size: 1.35em; vertical-align: middle; } #mw-tale b { color: #d6336c; } #mw-tale .off { opacity: .28; }`;
let styled = false;

export class Stage {
  /** the story that is on */ on: string | null = null; /** another story goes first: this one waits */ paused = false; goal: Goal | null = null; things: Thing[] = []; t = 0; /** the right button of the question on screen (for tests) */ quizNow: number | null = null; /** where to go or jump now (for tests) */ spotNow: THREE.Vector3 | null = null; /** how far to the side the child flies (for tests) */ latNow = 0; /** how full something is (for tests) */ fullNow = 0; /** what the child carries */ load: THREE.Object3D | null = null; loadR = 0.4;
  /** the friend in the same story (net/story.ts): how far they are, and what counts for both */ pair: Together | null = null; private visits = 0; private spots = 0; private steps = 0; private best_ = 1e9;
  /** what is said when the child walks off or stops it, instead of the host's words */ bye: string | null = null;
  /** a story is over */ onEnd: () => void = () => {};
  /** the monster the story belongs to: talking to it says the goal again */ host: Actor | null = null;
  private tok = 0; private waits: { f: (dt: number) => boolean; r: () => void }[] = []; private each: ((dt: number) => void)[] = []; private own: { o: THREE.Object3D; keep: boolean }[] = []; private solids: any[] = []; private ends: (() => void)[] = []; private actors = new Set<Actor>();
  /** a game here: the button does nothing else while the child is this close */ alone: { at: THREE.Vector3; r: number } | null = null;
  private card: HTMLDivElement; private hide = false; private arrows: THREE.InstancedMesh; private m4 = new THREE.Matrix4(); readonly group = new THREE.Group(); private thingU: Usable = { p: V(), reach: 9, verb: () => '', use: () => {} }; private hostU: Usable = { p: V(), reach: 3.4, verb: () => 'Talk', use: () => {} };
  constructor(readonly k: StageTools, readonly cast: Cast, readonly kind: string) {
    if (!styled) { styled = true; const st = document.createElement('style'); st.textContent = css; document.head.append(st); }
    this.card = document.createElement('div'); this.card.id = 'mw-tale'; document.body.append(this.card);
    this.group.name = 'stage-' + kind; k.scene.add(this.group); this.arrows = new THREE.InstancedMesh(new THREE.ConeGeometry(0.34, 0.62, 4).rotateX(PI).translate(0, 0.31, 0), new THREE.MeshBasicMaterial({ color: 0xffd23f }), 24); this.arrows.count = 0; this.arrows.frustumCulled = false; this.arrows.layers.set(1); this.arrows.userData.noCollide = true; this.group.add(this.arrows);
  }
  get L() { return this.k.learner()!; } /** the older child, with more maths; the younger one is learning to read */ get math() { return this.k.learner()?.track !== 'reading'; } get kid() { return this.k.player.position; }

  // ---------- time ----------
  private live<T>(p: Promise<T>): Promise<T> { const tok = this.tok; return p.then(async (v) => { while (this.paused && tok === this.tok) await new Promise((r) => setTimeout(r, 100)); /* (somebody walked to the end meanwhile: the story still waits) */ if (tok !== this.tok) throw STOP; return v; }); }
  until(f: (dt: number) => boolean) { return this.live(new Promise<void>((r) => { this.waits.push({ f, r }); })); }
  wait(s: number) { let t = 0; return this.until((dt) => (t += dt) >= s); }
  /** every frame until the story ends (or until the function given back is called) */
  every(f: (dt: number) => void) { this.each.push(f); return () => { const i = this.each.indexOf(f); if (i >= 0) this.each.splice(i, 1); }; }
  /** for something of somebody else (a duel, a card) */ other<T>(p: Promise<T>) { return this.live(p); }
  /** when the story ends, however it ends */ after(f: () => void) { this.ends.push(f); }

  // ---------- two in one story ----------
  /** the friend who plays this act too: their name, or null when our child is alone in it */ get mate() { return this.pair?.here?.name ?? null; }
  /** our child got further: the friend waits a little longer */ private step() { this.best_ = 1e9; this.pair?.mark('~', ++this.steps); }
  /** Both have to be here before it goes on: waits for the friend, but never long for one who does something else. */
  async meet(name: string) { const P = this.pair; if (!P) return; P.mark('@' + name); await this.waitFor(() => { const b = P.friend; return !!b && (b.act < P.act || b.act === P.act && !P.marked('@' + name)); }); }
  /** the friend is still in an act before this one */
  async gather() { const P = this.pair; if (P) await this.waitFor(() => { const b = P.friend; return !!b && b.act < P.act; }, false); }
  private async waitFor(behind: () => boolean, back = true) {
    const P = this.pair!; if (!behind()) return; const was = this.goal, b = P.friend!, from = this.t; this.aim(`Wait for ${b.name}!`, '⏳', P.where(b.f), `${b.name} comes soon. You can go and help!`); const mine = this.goal;
    await this.until(() => { const q = P.friend, s = this.t - from; return !q || !behind() || s > GRACE && q.idle > GRACE || s > MOST; }); if (this.goal === mine) { if (was && back) this.aim(was.text, was.icon, was.at, was.how); else this.quiet(); }
  }
  /** Something both work on: `alone` of them when our child is alone, `two` when there are two (whatever each one does counts for both). */
  count(name: string, alone: number, two = Math.ceil(alone * 1.6)) { const S = this, k = '#' + name; let own = 0; return { /** one more, done by our child */ add: (n = 1) => { S.pair ? S.pair.add(k, n) : (own += n); S.step(); }, /** done by our child */ get mine() { return S.pair ? S.pair.mine(k) : own; }, /** done by both */ get n() { return Math.min(this.need, S.pair ? S.pair.sum(k) : own); }, get need() { return S.mate ? two : alone; }, get full() { return S.pair?.marked(k) === Infinity || this.n >= this.need; }, /** goes on when it is enough */ done() { return S.until(() => this.full); } }; }
  /** Chances that are the same for both, for places and orders that both have to see alike. */
  same(what: string): () => number { return this.pair ? this.pair.dice(what) : Math.random; }

  // ---------- talking ----------
  a(who: string | Actor) { const a = typeof who === 'string' ? this.cast.get(who) : who; if (a.stage !== this) { if (a.stage) a.goHome(); a.stage = this; this.actors.add(a); } return a; }
  /** it comes to stand here */ bring(who: string | Actor, x: number, z: number, yaw?: number, y?: number) { const a = this.a(who); a.put(x, z, yaw, y); if (yaw == null) a.look = 'kid'; a.show = 1; return a; }
  /** said out loud, with the words on screen; the story goes on when it is said */
  say(who: string | Actor, text: string, extra = 0) { this.step(); const a = this.a(who), s = 1.1 + text.length * 0.062 + extra; a.talkT = Math.min(5, s - 0.4); void say(text, a.voice); this.k.ui.toast(`${a.name}: ${text}`, s); return this.wait(s); }
  /** a card: a tap goes on, with more than one button the number of the one tapped */
  tell(who: string | Actor | null, text: string, buttons: string[] = ['OK!'], pic?: string, speak?: string) { this.step(); const a = who ? this.a(who) : null; if (a) a.talkT = Math.min(5, 1 + text.length * 0.06); const v = a?.voice, told = this.math || buttons.length < 2 ? text : `${text} ... ${listed(buttons)}`; if (v && speak == null) void say(told, v); return this.live(this.k.ui.story(pic ?? a?.face ?? '⭐', `<p style="font-size:26px;font-weight:700;margin:6px 0">${a ? `<span style="color:#d6336c">${a.name}</span><br>` : ''}${text}</p>`, buttons.map((t) => ({ text: t })), speak ?? (v ? undefined : told))); }
  /** A question of the story's own. Wrong ones get a hint and another go. True when it was right at once. */
  async quiz(q: Quiz) {
    // Caleb: the answers are read to him, except words he has to read himself and can by now; such a word counts for his ladder
    const own = !this.math && q.mute, help = own && !this.L.canRead(q.choices.join(' ')), text = this.math || q.mute ? q.text : `${q.text} ... ${listed(q.choices)}`, skill = q.skill ?? (own && !help ? wordIds(q.choices[q.right]) : undefined);
    let first = true; for (;;) { this.quizNow = q.right; let open = true; const a = q.who ? this.a(q.who) : null; if (a && !q.mute) void say(text, a.voice); if (help) this.answers(() => open, listed(q.choices)); const i = await this.live(this.k.ui.story(q.pic ?? a?.face ?? '🤔', `<p style="font-size:28px;font-weight:700;margin:6px 0">${q.text}</p>`, q.choices.map((t) => ({ text: t })), a && !q.mute ? undefined : q.mute ? '' : text).finally(() => { open = false; })); this.quizNow = null;
      if (i === q.right) { this.score(first, skill); this.step(); if (a) a.feel('laugh', 2.5); this.k.ui.toast(q.good ?? pick(['Yes!', 'Right!', 'You got it!', 'So smart!']), 1.6); this.sparkle(V(this.kid.x, this.kid.y + 1.8, this.kid.z), 26); await this.wait(0.7); return first; }
      first = false; if (a) { a.feel('wow', 2); await this.say(a, q.hint); } else { void say(q.hint); this.k.ui.toast(q.hint, 2.6); await this.wait(2.4); } }
  }
  /** say this when nobody is talking any more, if the card is still `open` */
  private answers(open: () => boolean, text: string) { const t = Date.now(), f = () => { if (!open()) return; if (isSpeaking() && Date.now() - t < 12000) { setTimeout(f, 200); return; } void say(text); }; setTimeout(f, 300); }
  /** what is said with a question whose answers stand on signs: Caleb hears them too while he can not read them yet */
  aloud(text: string, l: string[]) { return this.math || this.L.canRead(l.join(' ')) ? text : `${text} ... ${listed(l)}`; }
  /** Questions from the learning ladder until one is right (the story stops when the child quits). */
  async ask(title: string, icon: string, note: string, right?: string) { for (;;) { const r = await this.live(askOne(this.k.ui, this.L, title, icon, note, right)); if (r) return; if (r === null) throw STOP; } }
  /** a right or wrong move in a game counts as practice too; `skill` = what it was about, so that the child's ladder learns from it */
  score(right: boolean, skill?: string | string[]) { if (right) this.step(); this.L.practice(right); if (skill?.length) this.L.shown(typeof skill === 'string' ? [skill] : skill, right); }
  /** big words at the top of the screen while something is going on */
  show(html: string | null) { if (!html || this.on) this.note(html); } // (never after the story is over)
  /** the same card for others (the fish friends) */
  note(html: string | null) { this.card.style.display = html ? 'block' : 'none'; document.body.classList.toggle('mw-telling', !!html); this.card.innerHTML = html ? `<div class="q">${html}</div>` : ''; if (html) document.body.style.setProperty('--tale', `${this.card.offsetHeight + 26}px`); }

  // ---------- going places ----------
  /** what to do now: the round picture top left, the way on the map, and Boo's idea */
  aim(text: string, icon: string, at: THREE.Vector3 | null = null, how = '') { this.wants = null; this.goal = { text, icon, at, how }; this.step(); this.lead(); this.paint(); }
  lead() { const g = this.goal; if (!g || this.paused) return; if (g.at && Math.hypot(g.at.x - this.k.where().x, g.at.z - this.k.where().z) > 14) this.k.map.go({ name: g.text, icon: g.icon, p: g.at }); else this.k.map.clear(); }
  /** All of these, in any order; `each` hears how many are done. */
  async visit(l: Thing[], each?: (n: number, of: number, t: Thing) => void) {
    // what the friend did counts here, too: known by the number of the visit in this act and the place in the list
    const P = this.pair, id = `v${this.visits++}.${l.length}.`, off = l.length > 1 && P ? this.every(() => { if (!P.friend) return; l.forEach((q, i) => { const t = this.things.find((x) => (x as { src?: Thing }).src === q); if (!t || t.done || q.again || !(q.both ?? !q.verb) || !P.marked(id + i)) return; t.done = true; this.sparkle(V(q.p.x, q.p.y + 1, q.p.z), 18); if (typeof q.both === 'function') { q.both(); count(q); } else void t.on?.(t); }); }) : null; let count = (_: Thing) => {};
    let n = 0; await this.live(new Promise<void>((done, fail) => { const tok = this.tok; count = (q) => { n++; each?.(n, l.length, q); if (n === l.length) done(); }; this.things = l.map((q, i) => ({ ...q, src: q, on: async (t: Thing) => { try { await q.on?.(q); } catch (e) { fail(e); return; } if (tok !== this.tok) return; if (q.again && !q.done) { t.done = false; return; } P?.mark(id + i); this.step(); count(q); } })); })); off?.(); this.things = []; }
  /** One of these: the number of the one that was chosen (or touched). */
  async choose(l: Thing[], right: number | null = null) { let hit = -1; this.quizNow = right; this.things = l.map((q, i) => ({ ...q, on: () => { hit = i; } })); await this.until(() => hit >= 0); this.things = []; this.quizNow = null; return hit; }
  /** Walk up to it and press the button. */
  press(p: THREE.Vector3, verb: string, o: Partial<Thing> = {}) { return this.visit([{ p, verb, arrow: 2.6, reach: 3, ...o }]); }
  /** Get there, on foot or in anything. */
  reach(p: THREE.Vector3, r = 6) { return this.until(() => { const q = this.k.where(); return Math.hypot(q.x - p.x, q.z - p.z) < r; }); }
  walk(who: string | Actor, pts: THREE.Vector3[], speed?: number) { return this.live(this.a(who).walk(pts, speed)); }
  /** The camera is ours for a while: where it is and what it looks at, from the seconds gone by. */
  private shooting: Hold | null = null;
  /** what holds the child for this story */ private mine: Hold | null = null;
  film(secs: number, f: (t: number) => Film) { let t = 0, over = false; const h: Hold = { step: (dt) => { t += dt; return !over && t < secs; }, off: () => { over = true; if (this.shooting === h) this.shooting = null; if (this.mine === h) this.mine = null; }, verb: '', shot: () => f(Math.min(t, secs)) }; this.k.hold(h); this.shooting = this.mine = h; return this.until((dt) => { if (!this.k.held()) t = Math.max(t, secs); void dt; return over || t >= secs; }).then(() => { over = true; }); }
  /** Something holds the child until `step` says false (or the child gets off, where `verb` is not empty). */
  held(h: Partial<Hold> & { step: Hold['step'] }) { let over = false; const off = () => { over = true; if (this.mine === n) this.mine = null; h.off?.(); }, n: Hold = { ...h, stay: true, get verb() { return h.verb ?? ''; }, get how() { return h.how; }, off, step: (dt, x, y, push, fire) => { if (over) return false; if (h.step(dt, x, y, push, fire)) return true; off(); return false; } }; this.k.hold(n); this.mine = n; return this.until(() => over); }
  /** The child flies along `path` (0 to 1), turning over `turns` times. */
  fly(secs: number, path: (u: number) => THREE.Vector3, turns = 1, shot?: (u: number, p: THREE.Vector3) => Film) {
    const kid = this.k.player, q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'); let t = 0, p = path(0); const done = () => { kid.carry = kid.seat = kid.orient = null; kid.act = null; const z = path(1); kid.teleport(z.x, z.y + 0.1, z.z, e.y); };
    return this.held({ off: done, shot: shot ? () => shot(Math.min(1, t / secs), p) : undefined, step: (dt) => { t += dt; const u = Math.min(1, t / secs), n = path(Math.min(1, u + 0.02)), k = u * u * (3 - 2 * u); p = path(u); if (u < 0.98) e.y = Math.atan2(n.x - p.x, n.z - p.z); e.x = -k * turns * TAU; q.setFromEuler(e); kid.seat = { x: p.x, y: p.y, z: p.z, facing: e.y }; kid.orient = q; kid.act = { emo: 'laugh', cheer: 1 }; if (Math.random() < dt * 24) this.k.sp.burst(p.clone(), 2, undefined, 1, 0.12, -1); return u < 1; } });
  }
  /** a throw from here to there */ arc(a: THREE.Vector3, b: THREE.Vector3, high: number) { return (u: number) => V(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + 4 * high * u * (1 - u), a.z + (b.z - a.z) * u); }
  /** from the side of a spot, slowly round it */
  look(at: THREE.Vector3, secs = 3, dist = 7, high = 2.6, from = 0.6) { return this.film(secs, (t) => ({ eye: V(at.x + Math.sin(from + t * 0.12) * dist, at.y + high, at.z + Math.cos(from + t * 0.12) * dist), at: V(at.x, at.y + 1.1, at.z) })); }

  // ---------- things in the world ----------
  /** a thing in the shared paint (it can glow: `g` in the shapes); gone when the story ends */
  mesh(q: Mold | THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0, parent: THREE.Object3D = this.group) { const g = q instanceof Mold ? q.geo() : q, m = new THREE.Mesh(g, decoMat()); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; m.userData.noCollide = true; parent.add(m); this.own.push({ o: m, keep: !(q instanceof Mold) }); return m; }
  /** a sign with a word, a number or a picture, readable from both sides */
  label(text: string, w: number, h: number, bg: string | null, fg = '#23305a', parent: THREE.Object3D = this.group, x = 0, y = 0, z = 0) { const m = label(text, w, h, bg, fg); m.position.set(x, y, z); parent.add(m); this.own.push({ o: m, keep: false }); return m; }
  solid(desc: any) { const c = this.k.world.createCollider(desc); thin.add(c.handle); this.solids.push(c); return c; }
  drop(o: THREE.Object3D) { const i = this.own.findIndex((q) => q.o === o); if (i >= 0) this.toss(this.own.splice(i, 1)[0]); else o.removeFromParent(); }
  private toss(q: { o: THREE.Object3D; keep: boolean }) { q.o.removeFromParent(); if (!q.keep) { const m = q.o as THREE.Mesh; m.geometry?.dispose(); const t = (m.material as THREE.MeshBasicMaterial)?.map; if (t && (m.material as any).userData.own) { t.dispose(); (m.material as THREE.Material).dispose(); } } }
  carry(o: THREE.Object3D | null, r = 0.4) { this.load = o; this.loadR = r; if (o && o.parent !== this.group) this.group.attach(o); }
  /** a free spot between these distances from here */
  spot(c: THREE.Vector3, a: number, b: number, away: THREE.Vector3[] = [], gap = 5, flat = 2) { const D = this.same('spot' + this.spots++); /* both look for it in the same order */ for (let i = 0; i < 500; i++) { const q = D() * TAU, r = a + D() * (b - a), x = c.x + Math.cos(q) * r, z = c.z + Math.sin(q) * r, y = this.k.ground(x, z); if (Math.abs(y - c.y) > flat * (1 + r * 0.02) || !this.k.free(x, z) || !this.k.free(x + 1, z) || !this.k.free(x - 1, z) || !this.k.free(x, z + 1) || !this.k.free(x, z - 1) || Math.hypot(x - CENTRE.x, z - CENTRE.z) < 6 /* the stage of the month's party */ || away.some((v) => Math.hypot(v.x - x, v.z - z) < gap)) continue; return V(x, y, z); } return V(c.x + a, this.k.ground(c.x + a, c.z), c.z); }
  ground(x: number, z: number, up = 0) { return V(x, this.k.ground(x, z) + up, z); }

  // ---------- joy ----------
  coins(n: number) { this.L.addCoins(n); this.k.onCoins(); }
  confetti(at: THREE.Vector3, n = 70, up = 5, pics: number[] = [PIC.confetti, PIC.confetti, PIC.star]) { this.k.air.burst(at, pics, n, up, 3, 0.2); }
  sparkle(at: THREE.Vector3, n = 40, c: number[] = [0xffe14d, 0xff5ca8, 0x5ce1ff, 0xffffff], speed = 4) { this.k.sp.burst(at, n, c, speed, 0.12, -3); }
  puff(at: THREE.Vector3, n = 20, c: number[] = [0xffffff, 0xeef4ff]) { this.k.sp.burst(at, n, c, 2.6, 0.2, 0.5); }
  cheer(secs = 3, r = 26) { this.k.startle(this.kid, r); for (const a of this.actors) if (a.show) { a.pose = { ...a.pose, cheer: 1 }; a.feel('laugh', secs); } void this.wait(secs).then(() => { for (const a of this.actors) delete a.pose.cheer; }, () => {}); }

  // ---------- start and end ----------
  async run(id: string, host: Actor | null, play: (S: Stage) => Promise<void>): Promise<boolean> {
    if (this.on) this.end(); this.bye = null; this.on = id; this.farT = 0; this.nearest = 1e9; this.off = false; this.host = host; const tok = ++this.tok; if (host) this.a(host); this.L.startGame(); let won = false; this.visits = this.spots = this.steps = 0; if (this.kind === 'tale') this.pair?.at(id + ':1');
    try { await play(this); won = tok === this.tok; } catch (e) { if (e !== STOP) console.error(e); } if (tok === this.tok) this.end(); return won;
  }
  /** The next part of a long story: what the last one left lying about goes, those who walk with the child stay. */
  scene() {
    this.visits = this.spots = 0; this.best_ = 1e9;
    if (!this.k.held()) this.k.player.carry = null; this.things = []; this.each = []; this.quizNow = this.spotNow = this.alone = this.wants = null; this.show(null); this.load = null; for (const f of this.ends.splice(0)) f(); for (const q of this.own.splice(0)) this.toss(q); for (const c of this.solids.splice(0)) { thin.delete(c.handle); this.k.world.removeCollider(c, false); }
    for (const a of [...this.actors]) if (a.stage === this && a.side == null && a.chain == null) { a.goHome(); this.actors.delete(a); } this.k.player.act = null;
  }
  /** nothing to do right now: no picture, no way */ quiet() { this.goal = null; this.k.map.clear(); this.paint(); }
  /** somebody of this story was needed in another one and went home */ get robbed() { return [...this.actors].some((a) => a.stage !== this); }
  /** the child wants to go on with it later */ onLater: () => void = () => {};
  /** it is over, or the child has had enough */
  end() {
    if (!this.on) return; this.tok++; this.on = null; this.pair?.at(null); { const h = this.mine, p = this.k.player; if (h) { this.mine = null; this.k.drop(h); h.off(); p.carry = p.seat = p.orient = null; } } // nobody stays stuck in a film that has no story any more
    if (!this.k.held()) this.k.player.carry = null; this.things = []; this.waits = []; this.each = []; this.goal = null; this.quizNow = this.spotNow = this.alone = this.wants = null; this.show(null); this.load = null; for (const f of this.ends.splice(0)) f(); for (const q of this.own.splice(0)) this.toss(q); for (const c of this.solids.splice(0)) { thin.delete(c.handle); this.k.world.removeCollider(c, false); }
    for (const a of this.actors) if (a.stage === this) a.goHome(); this.actors.clear(); this.host = null; this.k.player.act = null; this.k.map.clear(); this.paint(); this.onEnd();
  }
  /** for the mission button: what is to be done, and a way to stop */
  quest(): Quest | null {
    const g = this.goal; if (!this.on || !g || this.paused) return null;
    return { icon: g.icon, text: g.text, go: () => this.lead(), later: () => { this.end(); this.onLater(); this.k.ui.toast(this.bye ?? '👋 Come back any time!', 2.2); }, stop: this.kind === 'mission' ? 'Later' : 'Stop this' };
  }
  /** Esc or ○ in the middle of a game: go on, or do it another time */
  halt(): Quest | null {
    if (!this.on || this.paused) return null; const q = this.quest(); if (q) return q;
    return { icon: '🎮', text: 'Do you want to go on?', go: () => {}, later: () => { this.end(); this.onLater(); this.k.ui.toast(this.bye ?? '👋 Come back any time!', 2.2); }, stop: this.kind === 'mission' ? 'Later' : 'Stop this' };
  }
  private paint() { if (this.paused || this.hide || this.off) this.card.style.visibility = 'hidden'; else this.card.style.visibility = ''; }
  set hidden(v: boolean) { if (v !== this.hide) { this.hide = v; this.paint(); } }
  pause(v: boolean) { if (v === this.paused) return; this.paused = v; this.group.visible = !v; for (const a of this.actors) if (a.stage === this) a.show = v ? 0 : 1; this.paint(); if (!v) this.lead(); }
  idea() { const g = this.goal; return g && !this.paused ? { text: g.text, how: g.how || 'Follow the arrows.', at: g.at ? () => g.at! : null } : null; }

  /** a button that is not the story's own but that it needs now (an elevator); gone with the next `aim` */ wants: ((p: THREE.Vector3) => Usable | null) | null = null;
  /** `first` = the story needs it now: it goes before everything else that happens to be near */
  best(p: THREE.Vector3): { u: Usable; d: number; first?: boolean } | null {
    if (!this.on || this.paused) return null; let b: Thing | null = null, bd = 1e9; for (const t of this.things) if (t.verb && !t.done) { const d = Math.hypot(t.p.x - p.x, t.p.z - p.z); if (d < (t.reach ?? 3) && d < bd && Math.abs(t.p.y - p.y) < 5) { b = t; bd = d; } }
    if (b) { const t = b; this.thingU.p.set(t.p.x, Math.max(t.p.y, p.y) + (t.tall ?? 2.6), t.p.z); this.thingU.verb = () => t.verb!; this.thingU.use = () => { t.done = true; void t.on?.(t); }; return { u: this.thingU, d: bd - 1.8, first: true }; }
    { const u = this.wants?.(p); if (u) return { u, d: Math.hypot(u.p.x - p.x, u.p.z - p.z) - 1.8, first: true }; }
    const h = this.host; if (h && h.show && h.talkT <= 0 && h.side == null && h.chain == null && this.goal && !this.things.length) { const d = Math.hypot(h.at.x - p.x, h.at.z - p.z); if (d < 3) { this.hostU.p.set(h.at.x, h.at.y + h.tall + 0.9, h.at.z); this.hostU.use = () => { void this.say(h, this.goal!.text).catch(() => {}); }; return { u: this.hostU, d: d - 1 }; } } return null;
  }
  private farT = 0; private nearest = 1e9; private off = false; /** how far the child is from what there is to do */ dist = 1e9;
  /** The child walked off to do something else: the card goes, and after a while the story ends by itself (it can be started again). */
  private gone(dt: number) {
    const q = this.k.where(), to = this.goal?.at; let d = to ? Math.hypot(to.x - q.x, to.z - q.z) : 1e9; for (const t of this.things) if (!t.done) d = Math.min(d, Math.hypot(t.p.x - q.x, t.p.z - q.z));
    if (d > 1e8) for (const a of this.actors) if (a.stage === this) d = Math.min(d, Math.hypot(a.at.x - q.x, a.at.z - q.z));
    this.dist = d; if (d < 1e8 && d < this.best_ - 8 || this.best_ > 1e8) { const w = this.best_; this.best_ = d; if (w < 1e8) this.pair?.mark('~', ++this.steps); } if (d < 60 || d > 1e8 || d < this.nearest - 6 || this.k.held()) { this.farT = 0; this.nearest = d < 60 ? 1e9 : Math.min(this.nearest, d); } else { this.nearest = Math.min(this.nearest, d); this.farT += dt; }
    const off = this.farT > (to ? 25 : 4); if (off !== this.off) { this.off = off; this.paint(); }
    if (this.farT > (to ? 180 : 45) && this.kind !== 'mission' && !this.k.ui.open) { const h = this.host; this.farT = 0; this.end(); if (h || this.bye) this.k.ui.toast(this.bye ?? `👋 ${h!.name}: Come back any time!`, 2.6); }
  }
  update(dt: number, out: boolean) {
    if (!this.on || this.paused) { if (this.arrows.count) this.arrows.count = 0; return; } this.t += dt; this.group.visible = out; const p = this.kid; this.gone(dt); if (!this.on) return;
    if (out) { for (const f of [...this.each]) f(dt); for (const w of [...this.waits]) if (w.f(dt)) { const i = this.waits.indexOf(w); if (i >= 0) this.waits.splice(i, 1); w.r(); } }
    if (this.load) { const f = this.k.player.facing; this.load.position.set(p.x + Math.sin(f) * (0.3 + this.loadR), p.y + 1.0, p.z + Math.cos(f) * (0.3 + this.loadR)); this.load.rotation.set(0, f, 0); this.load.visible = (!!this.shooting && this.k.held()) || this.k.how() === 'foot'; }
    let n = 0; if (out) for (const t of this.things) { if (t.done) continue; if (!t.verb && Math.hypot(t.p.x - p.x, t.p.z - p.z) < (t.reach ?? 1.5) && Math.abs(t.p.y - p.y) < 2.8) { t.done = true; void t.on?.(t); continue; } if (t.arrow && n < 24) this.arrows.setMatrixAt(n++, this.m4.makeRotationY(this.t * 2).setPosition(t.p.x, t.p.y + t.arrow + Math.sin(this.t * 4) * 0.22, t.p.z)); }
    this.arrows.count = n; if (n) this.arrows.instanceMatrix.needsUpdate = true;
  }
}

/** A flat sign with rounded corners. The picture is drawn once for each sign. */
export function label(text: string, w: number, h: number, bg: string | null, fg = '#23305a') {
  const c = document.createElement('canvas'), W = 256, H = Math.max(64, Math.round((256 * h) / w)); c.width = W; c.height = H; const x = c.getContext('2d')!; if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, Math.min(W, H) * 0.2); x.fill(); x.lineWidth = 9; x.strokeStyle = fg; x.stroke(); }
  let s = H * 0.72; x.font = `700 ${s}px Fredoka, system-ui, sans-serif`; const m = x.measureText(text).width; if (m > W * 0.84) { s *= (W * 0.84) / m; x.font = `700 ${s}px Fredoka, system-ui, sans-serif`; } x.textAlign = 'center'; x.textBaseline = 'middle'; if (!bg) { x.lineWidth = s * 0.16; x.lineJoin = 'round'; x.strokeStyle = '#ffffff'; x.strokeText(text, W / 2, H / 2 + s * 0.05); } x.fillStyle = fg; x.fillText(text, W / 2, H / 2 + s * 0.05);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, toneMapped: false }); mat.userData.own = true; const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); q.userData.noCollide = true; return q;
}
