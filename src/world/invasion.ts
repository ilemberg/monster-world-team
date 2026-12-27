// The alien invasion (ilya, 2026-12-25): once in the first twenty minutes of play a giant flying
// saucer comes in over the roofs. The child watches it arrive, a beam of light comes down, and five
// small aliens hop out. They want to see everything, so they follow the child about (on foot, or in
// little saucers of their own when the child drives, flies or swims) and cause trouble: they zap
// monsters big and tiny, throw goo, lift cars, stack themselves up as "one normal monster". Tickling
// one gives a coin. After a few minutes their mother calls them in for dinner. Nothing can be lost.
//
// `phase`: wait (the clock runs) -> show (the film) -> play -> bye (the film at the end) or rush
// (they fly off at once, because a story or a game needs the child) -> wait again, but not this time.
//
// For two (team world): it is one invasion for the whole family. One browser moves the aliens (`guest` false)
// and tells the other one where they are; the other shows the same five. Some follow each child, both may
// tickle all of them. When the one who moves them goes indoors, into a story or away, the other takes over.
import * as THREE from 'three';
import { Kit } from './kit';
import type { Usable } from './interiors';
import type { Hold, Film } from './beach/house';
import type { Player } from '../actors/player';
import type { FollowCam } from '../engine/camera';
import type { Walker } from '../actors/crowd';
import type { Car } from './cars';
import type { Learner } from '../learn/engine';
import type { LearnUi } from '../ui/learnUi';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import { say, isSpeaking, monsterVoice, type VoiceStyle } from '../audio/voice';
import { hum, sfx } from '../audio/sfx';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2;
const pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0], rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (u: number) => { const k = clamp(u); return k * k * (3 - 2 * k); };
const turnTo = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

/** when it comes, in seconds of play since the game was opened: always inside the first twenty minutes, with time left to wait for a good moment */
const FIRST = 3 * 60, LAST = 15 * 60;
/** how long they stay (seconds outdoors), and when they go even if there is no quiet moment for the film */
const STAY = 240, LATEST = 300;
const SHOW = 19.5, BYE = 11;
const GREEN = [0x7dff9a, 0xc8ffd8, 0x5ce1ff];

export interface InvasionTools {
  player: Player; cam: FollowCam; ui: LearnUi; sp: Sparkles; fx: Particles; learner(): Learner | null; onCoins(): void;
  ground(x: number, z: number): number; /** somebody can stand here */ free(x: number, z: number): boolean; title(t: string): void; /** the big ship may land here (not in the middle of somebody's game) */ open(x: number, z: number): boolean;
  crowd: Walker[]; fart(w: Walker): void; startle(at: THREE.Vector3, r: number): void; cars: Car[]; /** the car the child drives */ driving(): Car | null;
  /** where the child is, also in a car, boat or plane, and how it is moving */ where(): THREE.Vector3; how(): string;
  hold(h: Hold): void; drop(h: Hold): void; buildings: { x0: number; x1: number; z0: number; z1: number; H: number }[]; /** the city's lights, 0 to 1 */ lights: { power: number };
  /** the child eats something silly without paying; false when it can't just now */ snack(id: 'cookie' | 'cake' | 'gum'): boolean; /** a present for the closet; false when the child has it */ gift(id: string): boolean;
  /** the other child, when outdoors in the same world */ mate(): Buddy | null; tell(m: Said): void; /** one clock for both, in ms */ now(): number;
}
export interface Now { /** outdoors */ out: boolean; /** nothing else is going on: a film may start */ calm: boolean; /** the child is free to be played with */ play: boolean; /** a story, a mission or a game needs the child */ story: boolean }

export interface Buddy { name: string; pos: THREE.Vector3; vel: THREE.Vector3; facing: number; foot: boolean }
type Row = [x: number, y: number, z: number, yaw: number, up: number, roll: number, bits: number, pose: Record<string, unknown>];
type Place = [land: number[], dir: number[], high: number, at: number];
/** what the two browsers tell each other */
export type Said = ['start' | 'bye', Place] | ['s', number, Row[]] | ['yours', number] | ['rush'] | ['tick', number] | ['say', number, string, number] | ['zap', number, string] | ['rain', number[]] | ['goo', number[], number[]] | ['snack', 'cookie' | 'cake' | 'gum'];

interface Who { name: string; spec: Record<string, unknown>; voice: VoiceStyle }
const WHO: Who[] = [
  { name: 'Captain Zoink', spec: { color: 0x74e356, shape: 'drop', eyes: 3, iris: 0x7048e8, top: 'antenna', tipColor: 0xffe14d, arms: 4, gloss: true, tail: 'none', size: 0.62 }, voice: { pitch: 1.0, rate: 1.05, seed: 12 } },
  { name: 'Blip', spec: { color: 0x4fdff0, shape: 'egg', eyes: 1, iris: 0xe8590c, top: 'antenna', tipColor: 0xff6bd6, gloss: true, tail: 'none', teeth: 'one', size: 0.5 }, voice: { pitch: 1.75, rate: 1.1, seed: 4 } },
  { name: 'Glorp', spec: { color: 0xa66bff, shape: 'squat', eyes: 3, iris: 0x2f9e44, top: 'stalks', gloss: true, tail: 'none', teeth: 'grin', size: 0.6 }, voice: { pitch: 0.7, rate: 0.95, seed: 21 } },
  { name: 'Squee', spec: { color: 0xff74c4, shape: 'round', eyes: 2, iris: 0x1c7ed6, top: 'antenna', tipColor: 0x5cffb0, gloss: true, tail: 'none', size: 0.4 }, voice: { pitch: 1.95, rate: 1.15, seed: 7 } },
  { name: 'Wobb', spec: { color: 0xc6f03c, shape: 'bean', eyes: 1, iris: 0x7048e8, top: 'stalks', arms: 4, gloss: true, tail: 'none', teeth: 'under', size: 0.66 }, voice: { pitch: 1.3, rate: 1, seed: 33 } },
];
const MOM: VoiceStyle = { who: 'granny' };
const LINES = {
  chat: ['Earth kid, why do you only have two eyes?', 'What is a Monday? Can I eat it?', 'I love this planet! It smells like socks!', 'Is this the moon? No? Oops!', 'On my planet we wear our shoes on our heads!', 'I licked a lamp. It was yucky!', 'You walk with your FEET? So clever!', 'Where are we going? Are we there yet? Are we there yet?', 'My ship has eleven bathrooms!'],
  walk: ['Wait for us!', 'Follow that kid!', 'Left foot! Other left foot!'],
  ride: ['Wheeee! Faster!', 'Beep beep! Alien coming through!', 'I am flying with no hands!', 'Race you!'],
  big: ['Zap! Now you are HUGE!', 'Oops! Too big!'], tiny: ['Zap! Teeny tiny!', 'Oops! Where did it go?'], float: ['Up, up and away!', 'Look! It can fly!'], dance: ['Dance ray! Everybody dance!', 'You must DANCE!'], toots: ['This button makes music! Listen!', 'Toot button! Hee hee!'],
  goo: ['Space goo! Catch!', 'Do you want some goo?', 'Goo fight!'], gooHit: ['Splat! Now you look like us!', 'Ha ha! Green is your color!', 'Bullseye!'], gooMiss: ['Aw! You are fast!', 'Missed! Goo again?'],
  tower: ['Hello. We are one normal tall monster.', 'Good day. I am a very tall person. Not aliens.'], fall: ['Whoa! Whoa! Whoaaa!', 'Stop tickling my foot! Aaah!'], rocket: ['Three, two, one, TOOT!', 'Look! I have a rocket bottom!'],
  car: ['Is this your spaceship? It is stuck!', 'Come here, metal cow!'], carDown: ['Oops. Sorry, metal cow!', 'It was like that before!'], candy: ['It is raining! Rain is sweet here!', 'I fixed your weather!'], kid: ['Zap! I got YOU!', 'What does this button do? Oh!'],
  tickle: ['Hee hee hee! Stop it!', 'Ha ha! Not my belly button!', 'Eee! That tickles my brain!', 'Ho ho! Do it again!'],
  town: ['Aliens! Hide the cookies!', 'Quick! Act normal!', 'Is it Halloween again?', 'They ate my homework!', 'Take them home with you, please!', 'So cute! And so naughty!'],
} as const;

interface Alien {
  who: Who; m: any; /** what the culler sees */ g: THREE.Group; /** shown or not */ body: THREE.Group; pod: THREE.Group; at: THREE.Vector3; yaw: number; stride: number; on: boolean;
  /** 0 on foot, 1 in its little saucer */ fly: number; flying: boolean; farT: number; goal: THREE.Vector3; goalT: number; moving: number; y: number; vy: number; up: number; roll: number; mood: string | null; moodT: number; giggle: number; tickled: boolean; restT: number; /** a trick has it */ busy: boolean; talkT: number; pose: Record<string, unknown>;
}
/** something that goes on for a while: `f` is asked each frame and gives true when it is over; `end` always runs once */
interface Trick { t: number; f(t: number, dt: number): boolean; end?(): void }
type Zap = 'big' | 'tiny' | 'float' | 'dance' | 'toots';

export class Invasion {
  readonly group = new THREE.Group(); readonly mother = new THREE.Group(); phase: 'wait' | 'show' | 'play' | 'bye' | 'rush' = 'wait';
  /** it is over for this time (main.ts keeps other surprises away for a while) */ onEnd: () => void = () => {};
  readonly aliens: Alien[] = []; /** seconds until it comes, for each child */ private due = new Map<string, number>();
  private t = 0; private s = 0; private played = 0; private land = V(); private dir = V(0, 0, 1); private high = 40; private eye0 = V(); private hold_: Hold | null = null; private skip = false; private done = new Set<string>();
  private shipIn = new THREE.Group(); private lights: THREE.Mesh; private beam: THREE.Mesh; private spot: THREE.Mesh; private rings: THREE.Mesh[] = []; private beamK = 0; private skyK = 0; private mist = new THREE.Color();
  private trick: Trick | null = null; private trickIn = 5; private bag: string[] = []; private lasting: Trick[] = []; private crumbs: THREE.Vector3[] = []; private last = V(); private vel = V(); private airT = 0; private talkIn = 0; private townIn = 6; private wasUp = false; private wow = false; /** the film goes on without holding this child */ private free_ = false; private tickles = 0; private goo: { m: THREE.Mesh; v: THREE.Vector3; on: boolean }[] = []; private a = V(); private b = V(); private near_ = false;
  private u: Usable = { p: V(), reach: 2.7, verb: () => 'Tickle the alien', use: () => this.tickle() }; private uFor: Alien | null = null;

  // ---------- one invasion for two ----------
  /** the other browser moves the aliens, this one shows them */ guest = false; /** seconds this child was with them */ private with_ = 0; private heardT = 0; private tellT = 0; private rows: Row[] | null = null; private calm = false; private outT = 0; /** where forward is for the one they follow */ private ahead = 0; private path: THREE.Vector3[] = []; private away = V();
  private spotNow(): Place { return [this.land.toArray(), this.dir.toArray(), this.high, this.k.now()]; }
  /** the other child stands close enough to be played with too */
  private pal(r = 45) { const m = this.k.mate(); return m && Math.hypot(m.pos.x - this.k.where().x, m.pos.z - this.k.where().z) < r ? m : null; }
  hear(m: Said, from: string) {
    const L = this.k.learner(); if (!L) return; const me = L.p.name;
    if (m[0] === 'start' || m[0] === 'bye' || m[0] === 's') { if (this.busy && !this.guest) { if (me < from) return; this.quiet(); } } // both at once: one of them moves the aliens
    if (m[0] === 'start') {
      if (this.busy) return; this.fresh(); this.guest = true; this.here(m[1]); this.done.add(me); this.s = Math.max(0, Math.min(4, (this.k.now() - m[1][3]) / 1000)); this.heardT = 0; this.rows = null;
      if (this.close()) { if (this.calm) this.begin(SHOW); this.k.title('👽 Look up! 👽'); sfx('thunder', { vol: 0.5, rate: 0.6 }); } else this.k.ui.toast(`👽 Aliens are landing by ${from}! 👽`, 5); return;
    }
    if (m[0] === 's') { if (!this.busy) { this.fresh(); this.guest = true; this.done.add(me); this.phase = 'play'; } this.heardT = 0; if (this.guest) { this.played = m[1]; this.rows = m[2]; if (this.phase === 'show' && this.s >= SHOW) this.phase = 'play'; } return; }
    if (!this.busy) return;
    if (m[0] === 'yours') { this.guest = false; this.played = m[1]; this.last.copy(this.k.where()); this.vel.set(0, 0, 0); this.crumbs = []; for (const a of this.aliens) { a.busy = false; a.goalT = 0; a.roll = 0; } this.trickIn = 3; return; }
    if (m[0] === 'tick') { if (!this.guest) this.laugh(this.aliens[m[1]]); return; }
    if (!this.guest) return;
    if (m[0] === 'bye') { this.here(m[1]); for (const l of this.lasting) l.end?.(); this.lasting = []; this.phase = 'bye'; this.s = 0; if (this.close()) { if (this.calm) this.begin(BYE); this.k.title('👽 Dinner time! 👽'); } }
    else if (m[0] === 'rush') this.rush();
    else if (!this.close()) return;
    else if (m[0] === 'say') this.say(this.aliens[m[1]], m[2], m[3]); else if (m[0] === 'rain') this.k.sp.rain(this.b.fromArray(m[1]), 90, 6);
    else if (m[0] === 'zap') { const w = this.k.crowd[m[1]]; if (w && !w.duel) this.zap(w, m[2] as Zap); } else if (m[0] === 'snack') { this.k.sp.burst(this.b.copy(this.k.where()).setY(this.k.where().y + 1), 20, [0xff8ad0, 0xffffff], 3, 0.12, -1); this.k.snack(m[1]); }
    else if (m[0] === 'goo') this.throwGoo(V().fromArray(m[1]), V().fromArray(m[2]));
  }
  private here(p: Place) { this.land.fromArray(p[0]); this.dir.fromArray(p[1]); this.high = p[2]; }
  private close() { const p = this.k.where(), q = this.phase === 'play' ? this.aliens[0].at : this.land; return Math.hypot(p.x - q.x, p.z - q.z) < 90; }
  private fresh() { this.phase = 'show'; this.s = 0; this.played = this.with_ = 0; this.tickles = 0; this.trickIn = 4; this.bag = []; this.crumbs = []; this.path = []; for (const a of this.aliens) { a.on = false; a.tickled = false; a.restT = a.giggle = a.up = a.roll = 0; a.busy = a.flying = false; a.fly = 0; a.mood = null; } }
  /** the other browser goes on with them. False when nobody is there */
  private pass() { if (this.guest || this.phase !== 'play' || !this.k.mate()) return false; this.trick?.end?.(); this.trick = null; this.k.tell(['yours', this.played]); this.guest = true; this.heardT = 0; this.rows = null; return true; }
  private report(dt: number) {
    if (this.guest || this.phase !== 'play' || (this.tellT -= dt) > 0) return; this.tellT = this.pal(140) ? 0.11 : 1; const r = (n: number) => Math.round(n * 100) / 100;
    this.k.tell(['s', r(this.played), this.aliens.map((a) => { const pose: Record<string, unknown> = {}; for (const [k, v] of Object.entries(a.pose)) if (v != null && v !== 0) pose[k] = typeof v === 'number' ? r(v) : v; if (a.mood) pose.emo = a.mood; return [r(a.at.x), r(a.at.y), r(a.at.z), r(a.yaw), r(a.up), r(a.roll), (a.on ? 1 : 0) | (a.flying ? 2 : 0) | (a.busy ? 4 : 0) | (a.giggle > 0 ? 8 : 0) | (a.restT > 0 ? 16 : 0), pose]; })]);
  }
  /** the five as the other browser moves them */
  private led(dt: number) {
    this.heardT += dt; if (this.close()) this.with_ += dt; if (this.heardT > 6) { if (this.k.how() !== 'foot' || !this.calm) { if (this.heardT > 25) this.finish(false); return; } this.guest = false; this.last.copy(this.k.where()); this.vel.set(0, 0, 0); this.crumbs = []; for (const a of this.aliens) { a.on = true; a.busy = false; a.goalT = 0; a.roll = 0; } return; }
    const R = this.rows; if (!R) return; const k = 1 - Math.exp(-12 * dt);
    this.aliens.forEach((a, i) => {
      const [x, y, z, yaw, up, roll, bits, pose] = R[i]; const far = Math.hypot(x - a.at.x, z - a.at.z) > 20 || !a.on; a.on = !!(bits & 1); a.flying = !!(bits & 2); a.busy = !!(bits & 4); a.giggle = bits & 8 ? 1 : 0; a.restT = bits & 16 ? 1 : 0;
      if (far) { a.at.set(x, y, z); a.yaw = yaw; a.up = up; a.roll = roll; } else { a.at.lerp(this.b.set(x, y, z), k); a.yaw = turnTo(a.yaw, yaw, k); a.up += (up - a.up) * k; a.roll += (roll - a.roll) * k; }
      const was = a.pose, now: Record<string, unknown> = { ...pose }; for (const key of ['step', 'hop', 'cheer', 'tilt', 'squash', 'lean', 'waveL', 'waveR']) { const v = (now[key] as number) ?? 0, o = typeof was[key] === 'number' ? (was[key] as number) : v; if (v || o) now[key] = o + (v - o) * k; } a.pose = now;
    });
  }
  private quiet() { this.letGo(); this.trick?.end?.(); this.trick = null; for (const l of this.lasting) l.end?.(); this.lasting = []; this.guest = true; this.rows = null; this.phase = 'wait'; }

  constructor(scene: THREE.Object3D, private k: InvasionTools) {
    this.group.name = 'invasion'; scene.add(this.group);
    // ---------- the mother ship: 32 m across ----------
    const M = this.mother, I = this.shipIn; M.add(I); I.visible = false; M.position.set(0, -400, 0); this.group.add(M);
    const prof = [[0, -2.6], [2.6, -2.7], [3.2, -3.3], [4.6, -3.3], [5.4, -2.5], [9.5, -1.7], [13.6, -0.7], [15.6, 0], [16, 0.35], [15.4, 0.75], [12, 1.7], [8.2, 2.9], [6.6, 3.6], [6.2, 3.9]].map(([x, y]) => new THREE.Vector2(x, y));
    const hull = new Kit().add(new THREE.LatheGeometry(prof, 72), 0x8f9cc4).add(new THREE.TorusGeometry(15.8, 0.42, 10, 90), 0x5b3fd0, 0, 0.35, 0, { rx: PI / 2 }).add(new THREE.TorusGeometry(6.3, 0.34, 10, 60), 0xff5ca8, 0, 3.85, 0, { rx: PI / 2 }).add(new THREE.TorusGeometry(9.6, 0.2, 8, 64), 0x5b6490, 0, -1.72, 0, { rx: PI / 2 }).add(new THREE.TorusGeometry(3.9, 0.34, 10, 44), 0x5b3fd0, 0, -3.3, 0, { rx: PI / 2 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = Math.cos(a), s = Math.sin(a); hull.box(0.5, 0.35, 5.2, 0x6d79a6, c * 11.6, -1.35, s * 11.6, { ry: PI / 2 - a, rx: 0, rz: 0 }).ball(0.62, 0x5b6490, c * 7.4, -2.25, s * 7.4, { sy: 0.7 }); }
    // the washing on the line under the rim: even aliens have socks
    hull.cyl(0.05, 0.05, 12.4, 0xf4f0e0, 0, -2.1, 12.6, { rz: PI / 2 }, 6); for (const s of [-1, 1]) hull.cyl(0.09, 0.09, 2, 0x5b6490, s * 6.2, -1.3, 12.6, {}, 8);
    [[-5, 0xff5d73], [-3.7, 0xffd23f], [3.8, 0x5ce1e6], [5, 0x5ce1e6]].forEach(([x, c]) => hull.box(0.5, 1.3, 0.16, c, x, -2.8, 12.6).box(1, 0.45, 0.16, c, x + 0.25, -3.5, 12.6).box(0.54, 0.22, 0.18, 0xffffff, x, -2.35, 12.6));
    hull.box(2.4, 0.9, 0.16, 0xffffff, 0, -2.6, 12.6).box(1, 0.8, 0.16, 0xffffff, -0.68, -3.3, 12.6, { rz: -0.14 }).box(1, 0.8, 0.16, 0xffffff, 0.68, -3.3, 12.6, { rz: 0.14 }); for (const [x, y] of [[-0.8, -2.5], [0, -2.75], [0.75, -2.45], [-0.6, -3.3], [0.7, -3.25]]) hull.ball(0.17, 0xff5ca8, x, y, 12.7, { sz: 0.3 });
    hull.mesh(I, { roughness: 0.28, metalness: 0.45, side: THREE.DoubleSide });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.1, 40, 18, 0, TAU, 0, PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x9ff5e0, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })); dome.position.y = 3.85; I.add(dome);
    // lamps that run round, and windows that glow
    const C = [0xffe14d, 0x5cffb0, 0xff6bd6, 0x6bd0ff], lit = (k2: Kit) => { const m = new THREE.Mesh(k2.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); I.add(m); return m; };
    const run = new Kit(); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; run.add(new THREE.SphereGeometry(0.42, 10, 8), C[i % 4], Math.cos(a) * 14.6, -0.62, Math.sin(a) * 14.6); } for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; run.add(new THREE.SphereGeometry(0.34, 10, 8), C[(i + 1) % 4], Math.cos(a) * 6.6, -2.5, Math.sin(a) * 6.6); } this.lights = lit(run);
    const win = new Kit(); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; win.add(new THREE.SphereGeometry(0.62, 12, 8), 0xfff0a8, Math.cos(a) * 10.4, 2.3, Math.sin(a) * 10.4, { sy: 0.7 }); } win.cyl(2.5, 2.5, 0.1, 0xb8ffe0, 0, -2.72, 0, {}, 32); lit(win);
    const glow = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ color: 0x8dffc4, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false, ...o });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.3, 1, 36, 1, true).translate(0, 0.5, 0), glow({})); this.spot = new THREE.Mesh(new THREE.CircleGeometry(3.3, 36).rotateX(-PI / 2), glow({}));
    const ringG = new THREE.TorusGeometry(2.7, 0.09, 6, 40).rotateX(PI / 2), ringM = glow({ color: 0xd8fff0 }); for (let i = 0; i < 5; i++) this.rings.push(new THREE.Mesh(ringG, ringM));
    for (const o of [this.beam, this.spot, ...this.rings]) { o.visible = false; this.group.add(o); }
    // ---------- the five of them, each with a glass bubble on its head and a little saucer ----------
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xd8fbff, transparent: true, opacity: 0.2, roughness: 0.04, clearcoat: 1, depthWrite: false }), ballG = new THREE.SphereGeometry(1, 26, 18);
    const P = new Kit().add(new THREE.LatheGeometry([[0, -0.32], [0.5, -0.32], [1.15, -0.04], [1.3, 0.08], [1.15, 0.2], [0.72, 0.3], [0.66, 0.22], [0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 30), 0xb9c4dd).add(new THREE.TorusGeometry(1.27, 0.08, 8, 34), 0x7a5cff, 0, 0.08, 0, { rx: PI / 2 }), podG = P.geo(), podM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.4, side: THREE.DoubleSide });
    const L = new Kit(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; L.add(new THREE.SphereGeometry(0.1, 8, 6), C[i % 4], Math.cos(a) * 1.02, -0.13, Math.sin(a) * 1.02); } const podL = L.geo(), podLM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    WHO.forEach((who, i) => {
      const m = makeMonster(who.spec), g = new THREE.Group(), body = new THREE.Group(), pod = new THREE.Group(); g.add(body); body.add(m.g, pod); body.visible = false; this.group.add(g);
      const bub = new THREE.Mesh(ballG, glass); bub.position.y = (m.eyeY + m.top) / 2; bub.scale.setScalar(Math.max(1.02, (m.top - m.eyeY) + 0.75)); m.inner.add(bub);
      const h = new THREE.Mesh(podG, podM), l = new THREE.Mesh(podL, podLM); h.castShadow = true; pod.add(h, l); pod.visible = false; pod.userData.l = l;
      m.g.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh && o !== bub) o.castShadow = true; });
      this.aliens.push({ who, m, g, body, pod, at: V(), yaw: 0, stride: i, on: false, fly: 0, flying: false, farT: 0, goal: V(), goalT: 0, moving: 0, y: 0, vy: 0, up: 0, roll: 0, mood: null, moodT: 0, giggle: 0, tickled: false, restT: 0, busy: false, talkT: 0, pose: {} });
    });
    const gg = new THREE.SphereGeometry(0.24, 14, 10), gm = new THREE.MeshStandardMaterial({ color: 0x7dff5a, roughness: 0.15, emissive: 0x2f9a1a, emissiveIntensity: 0.6 }); for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(gg, gm); q.visible = false; q.castShadow = true; this.group.add(q); this.goo.push({ m: q, v: V(), on: false }); }
    this.group.traverse((o) => { o.userData.noCollide = true; });
  }

  /** from the first moment to the last */ get busy() { return this.phase !== 'wait'; }
  /** the picture, while a film runs */ get film(): Film | null { return this.hold_ ? this.shot() : null; }
  get actors() { return this.aliens.map((a) => a.g); }

  // ---------- when ----------
  private clock(dt: number, now: Now) {
    const L = this.k.learner(); if (!L) return; const n = L.p.name; if (!this.due.has(n)) this.due.set(n, rand(FIRST, LAST)); if (this.done.has(n)) return;
    const left = this.due.get(n)! - dt; this.due.set(n, left); if (left <= 0 && now.calm && now.out) { if (!this.start()) this.due.set(n, 2); }
  }
  /** Here they come. False when there is no room for them here. */
  start(): boolean {
    if (this.busy || !this.k.learner() || !this.place()) return false;
    this.fresh(); this.guest = false; this.done.add(this.k.learner()!.p.name); this.k.tell(['start', this.spotNow()]);
    this.begin(SHOW); this.k.title('👽 Look up! 👽'); this.k.startle(this.k.where(), 40); sfx('thunder', { vol: 0.5, rate: 0.6 }); this.k.cam.kick(0.05, 0.8); return true;
  }
  /** a free flat place near the child, in front of the camera when there is one */
  private place() {
    const p = this.k.where(), f = this.k.cam.yaw + PI, y0 = this.k.ground(p.x, p.z), car = this.k.how() === 'car'; if (Math.abs(p.y - y0) > (car ? 2.5 : 1.6)) return false;
    for (const r of car ? [14, 17, 12] : [11, 13, 9.5]) for (const d of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, PI]) {
      const dx = Math.sin(f + d), dz = Math.cos(f + d), x = p.x + dx * r, z = p.z + dz * r, y = this.k.ground(x, z); if (Math.abs(y - y0) > 1.6 || !this.k.free(x, z) || !this.k.open(x, z)) continue;
      let ok = true; for (let i = 0; i < 6 && ok; i++) { const a = (i / 6) * TAU, qx = x + Math.cos(a) * 2.6, qz = z + Math.sin(a) * 2.6; ok = this.k.free(qx, qz) && Math.abs(this.k.ground(qx, qz) - y) < 0.8; } if (!ok) continue;
      if (this.k.cars.some((c) => c !== this.k.driving() && Math.hypot(c.g.position.x - x, c.g.position.z - z) < 4.5 && !c.traffic)) continue;
      this.a.set(p.x, y0 + 1.5, p.z); this.b.set(dx, 0, dz); const hit = this.k.cam.probe?.(this.a, this.b, r); if (hit != null && hit < r - 0.5) continue;
      this.b.set(0, 1, 0); this.a.set(x, y + 1.5, z); if (this.k.cam.probe?.(this.a, this.b, 45) != null) continue; // open sky: no train line, no roof
      this.land.set(x, y, z); this.dir.set(dx, 0, dz); this.high = 36; for (const b of this.k.buildings) if (x > b.x0 - 24 && x < b.x1 + 24 && z > b.z0 - 24 && z < b.z1 + 24) this.high = Math.max(this.high, Math.min(80, b.H + 9)); return true;
    }
    return false;
  }
  private begin(secs: number) {
    this.skip = this.free_ = false; const P = this.k.player; if (this.k.how() === 'foot') P.facing = Math.atan2(this.dir.x, this.dir.z); P.act = { emo: 'wow' }; this.wow = true;
    const h: Hold = { step: () => this.hold_ === h && this.s < secs, off: () => { this.skip = true; }, verb: '', shot: () => this.shot() }; this.hold_ = h; this.k.hold(h); this.eye0.copy(this.k.where());
  }
  private letGo() { const h = this.hold_; this.hold_ = null; if (h) this.k.drop(h); if (this.wow) { this.wow = false; this.k.player.act = null; } }
  /** everything back as it was, at once (the other child plays now) */
  stop() { if (!this.busy) return; this.pass(); this.finish(false); }
  private finish(happy: boolean) {
    this.letGo(); this.trick?.end?.(); this.trick = null; for (const l of this.lasting) l.end?.(); this.lasting = []; for (const a of this.aliens) { a.on = false; a.body.visible = false; a.busy = false; } for (const q of this.goo) { q.on = false; q.m.visible = false; }
    this.shipIn.visible = false; this.beamK = 0; this.lightBeam(0); if (this.flick) { this.flick = false; this.k.lights.power = 1; } this.uFor = null; this.phase = 'wait';
    const L = this.k.learner(), guest = this.guest; this.guest = false; if (L && this.with_ > 60) { const first = happy && this.k.gift('space-alien'); L.addCoins(5); const f = (L.p.found ??= []); if (!f.includes('alien:friends')) f.push('alien:friends'); L.save(); this.k.onCoins(); this.k.ui.toast(first ? '👽 The aliens left you alien eyes to wear! 🪙 +5' : '👽 The aliens say thank you! 🪙 +5', 5); if (first) say('They left you a present! Alien eyes for your head!'); }
    else if (L && !happy && !guest) { this.done.delete(L.p.name); this.due.set(L.p.name, 150); } // hardly here and already gone: they try again
    this.onEnd();
  }
  private flick = false;

  // ---------- the films ----------
  private shipAt(out: THREE.Vector3) {
    const L = this.land, D = this.dir, s = this.s, top = L.y + this.high; let far = 0, up = 0; // metres further away, metres higher
    if (this.phase === 'show') { if (s < 5.4) { const q = 1 - ease(s / 5.4); far = q * 170; up = q * q * 50; } else if (s > 17.6) { const q = (s - 17.6) / 1.5; far = -q * q * 260; up = q * q * q * 520; } }
    else { if (s < 2.6) { const q = 1 - s / 2.6; up = q * q * q * 260; far = q * q * 60; } else if (s > 8.6) { const q = (s - 8.6) / 1.6; far = q * q * 240; up = q * q * q * 560; } }
    return out.set(L.x + D.x * far, top + up, L.z + D.z * far);
  }
  /** a place for the camera that nothing stands in front of */
  private clear(at: THREE.Vector3, eye: THREE.Vector3) { const d = this.b.subVectors(eye, at), n = d.length(); d.divideScalar(n || 1); const h = this.k.cam.probe?.(at, d, n); if (h != null && h < n) eye.copy(at).addScaledVector(d, Math.max(1.4, h - 0.5)); return eye; }
  private shot(): Film {
    const s = this.s, L = this.land, D = this.dir, K = this.k.where(), ship = this.shipAt(V()), sx = D.z, sz = -D.x, show = this.phase === 'show', car = this.k.how() === 'car' ? 3 : 0;
    const behind = (back: number, side: number, up: number) => this.clear(V(K.x, K.y + 1.5, K.z), V(K.x - D.x * (back + car) + sx * side, K.y + up + car * 0.3, K.z - D.z * (back + car) + sz * side));
    const beam = (high: number) => ({ eye: behind(3.6, 2.3, 1.9), at: V(L.x, L.y + high, L.z), fov: 56 });
    const sky = (k: number): Film => { const near = V(L.x, L.y + 5, L.z).lerp(ship, k); return { eye: behind(5.2, 1.1, 0.9), at: near, fov: 66, shake: show ? 0.02 : 0 }; };
    const drone = (t: number): Film => { const a = Math.atan2(D.x, D.z) + PI * 0.72 + t * 0.09; return { eye: V(ship.x + Math.sin(a) * 34, ship.y + 9 - t * 0.7, ship.z + Math.cos(a) * 34), at: V(ship.x, ship.y - 2.5, ship.z), fov: 52 }; };
    const face = (): Film => ({ eye: this.clear(V(L.x - D.x, L.y + 1, L.z - D.z), V(L.x - D.x * 5.4 + sx * (0.9 - (s - 13.6) * 0.15), L.y + 1.35, L.z - D.z * 5.4 + sz * (0.9 - (s - 13.6) * 0.15))), at: V(L.x - D.x * 0.8, L.y + 0.75, L.z - D.z * 0.8), fov: 48 });
    if (show) return s < 5.2 ? sky(ease(s / 3.4)) : s < 9 ? drone(s - 5.2) : s < 13.6 ? beam(3.6 - ease((s - 9) / 3) * 2.4) : s < 17.3 ? face() : sky(ease((s - 17.2) / 0.5));
    return s < 2.8 ? sky(ease(s / 1.2)) : s < 8.2 ? beam(1.1 + ease((s - 4.6) / 3) * 5) : sky(1);
  }
  private lightBeam(k: number) {
    const on = k > 0.01, L = this.land, h = Math.max(1, this.mother.position.y - 3 - L.y), t = this.t; for (const o of [this.beam, this.spot, ...this.rings]) o.visible = on; if (!on) return;
    this.beam.position.copy(L); this.beam.scale.set(k, h, k); (this.beam.material as THREE.MeshBasicMaterial).opacity = k * (0.26 + 0.05 * Math.sin(t * 17)); this.spot.position.set(L.x, L.y + 0.06, L.z); this.spot.scale.setScalar(Math.max(0.01, k)); (this.spot.material as THREE.MeshBasicMaterial).opacity = k * 0.5;
    this.rings.forEach((r, i) => { const u = (t * 0.45 + i / 5) % 1; r.position.set(L.x, L.y + (1 - u) * h, L.z); r.scale.setScalar(Math.max(0.01, k * (0.75 + u * 0.45))); }); (this.rings[0].material as THREE.MeshBasicMaterial).opacity = k * 0.7;
  }
  /** where alien `i` stands in front of the beam */
  private rank(i: number, out: THREE.Vector3) { const a = [0, 1.25, -1.25, 2.35, -2.35][i], D = this.dir, b = [1.5, 0.9, 0.9, 0.1, 0.1][i], x = this.land.x - D.x * b + D.z * a, z = this.land.z - D.z * b - D.x * a; return out.set(x, this.k.ground(x, z), z); }
  private say(a: Alien, text: string, secs = 3.2) { if (this.phase === 'play' && !this.guest) this.k.tell(['say', this.aliens.indexOf(a), text, secs]); a.talkT = Math.min(3, 0.8 + text.length * 0.05); this.talkIn = 5; void say(text, a.who.voice); this.k.ui.toast(`${a.who.name}: ${text}`, secs); }
  private was = 0;
  /** `true` once each time the film's clock passes `at` */
  private at(at: number) { return this.was < at && this.s >= at; }

  private showing(dt: number) {
    this.was = this.s; this.s += dt; const s = this.s, A = this.aliens;
    if ((this.skip || !this.hold_) && (this.guest || this.k.mate())) { this.letGo(); this.skip = false; this.free_ = true; } // the other child goes on watching
    if (!this.free_ && (this.skip || !this.hold_)) { this.s = SHOW; }
    else {
      if (s < 5.4) { hum('hum', 0.5 + s * 0.1, 0.5 + s * 0.03, this.mother.position, 60); if (s > 0.4 && this.k.lights.power === 1 || this.flick) { this.flick = true; this.k.lights.power = 0.6 + 0.4 * Math.cos(s * 6); } } else { if (this.flick) { this.flick = false; this.k.lights.power = 1; } hum('hum', 0.8, 0.7, this.mother.position, 40); }
      if (this.at(1)) this.k.title('👽 An alien invasion! 👽'); if (this.at(5.2)) sfx('whine', { vol: 0.5 });
      this.beamK += ((s > 8.6 && s < 13.5 ? 1 : 0) - this.beamK) * Math.min(1, dt * 5); if (this.at(8.8)) sfx('zap', { rate: 0.5 }); if (this.at(9)) this.k.startle(this.land, 30);
      A.forEach((a, i) => {
        const t0 = 9.3 + i * 0.75, u = (s - t0) / 1.5, r = this.rank(i, this.a); if (u < 0) { if (s > 5 && s < 9) this.circle(a, i); else a.on = false; return; } a.on = true; a.flying = false; a.fly = 0; a.pod.visible = false;
        const c = ease(u), x = this.land.x + (r.x - this.land.x) * ease((s - t0 - 1.5) / 0.8), z = this.land.z + (r.z - this.land.z) * ease((s - t0 - 1.5) / 0.8);
        a.at.set(x, u < 1 ? this.land.y + (1 - c) * 13 : this.k.ground(x, z), z); a.yaw = u < 1 ? s * 5 : Math.atan2(-this.dir.x, -this.dir.z); a.stride += u > 1 && u < 1.6 ? dt * 16 : 0;
        if (this.at(t0 + 1.4)) { sfx('boing', { at: a.at, rate: 0.9 + i * 0.12 }); this.k.fx.dust(a.at, 0.8, 0xb8ffd8); this.k.sp.burst(this.b.copy(a.at).setY(a.at.y + 0.6), 16, GREEN, 3, 0.1, -2); }
        a.pose = { emo: u < 1 ? 'wow' : s > 14.8 ? 'laugh' : 'happy', cheer: u < 1 ? 1 : s > 15.8 && s < 17.4 ? 1 : i === 0 && s > 13.6 ? 0.5 + 0.3 * Math.sin(s * 5) : 0, hop: s > 15.8 && s < 17.4 ? Math.abs(Math.sin(s * 8 + i)) * 0.35 : 0, step: u > 1 && u < 1.6 ? a.stride : 0, talk: a.talkT > 0 ? 1 : 0, waveR: s > 17.5 ? 1 : 0 };
      });
      if (this.at(13.3)) this.say(A[0], 'People of Earth! Take us to your... SNACKS!', 3.4); if (this.at(16)) { sfx('cheer', { at: this.land }); void say('Snacks! Snacks! Snacks!', A[3].who.voice); this.k.ui.toast('Everybody: SNACKS! SNACKS! SNACKS!', 2); }
      if (this.at(17.6)) { sfx('jet', { vol: 0.8, rate: 1.4 }); this.k.cam.kick(0.08, 0.4); } if (this.at(17.9)) void say('Be good! Mommy will be back for dinner!', MOM); if (this.at(18.9)) this.twinkle();
    }
    if (this.s >= SHOW) { // on with the game, also when the film was skipped
      A.forEach((a, i) => { a.on = true; a.flying = false; a.fly = 0; a.pod.visible = false; this.rank(i, a.at); a.yaw = Math.atan2(-this.dir.x, -this.dir.z); a.goal.copy(a.at); a.goalT = 1 + i * 0.4; a.pose = {}; });
      if (this.flick) { this.flick = false; this.k.lights.power = 1; } this.beamK = 0; this.shipIn.visible = false; this.letGo(); this.phase = 'play'; this.last.copy(this.k.where()); this.vel.set(0, 0, 0); this.talkIn = 3;
    }
  }
  private twinkle() { sfx('ding', { rate: 1.6 }); this.k.sp.burst(this.b.copy(this.mother.position).sub(this.k.cam.camera.position).setLength(60).add(this.k.cam.camera.position), 26, [0xffffff, 0xd8fff0], 6, 0.7, 0); }
  /** round the mother ship in the little saucers */
  private circle(a: Alien, i: number) { const q = this.s * 1.1 + i * 1.26, M = this.mother.position, r = 20 + (i % 2) * 3; a.on = a.flying = true; a.fly = 1; a.at.set(M.x + Math.cos(q) * r, M.y + 1 + Math.sin(q * 2 + i) * 2.4, M.z + Math.sin(q) * r); a.yaw = -q; a.roll = 0.3; a.pose = { emo: 'laugh', cheer: 1 }; }

  private leaving(dt: number) {
    this.was = this.s; this.s += dt; const s = this.s, A = this.aliens;
    if ((this.skip || !this.hold_) && (this.guest || this.k.mate())) { this.letGo(); this.skip = false; this.free_ = true; }
    if (!this.free_ && (this.skip || !this.hold_) || s >= BYE) { this.finish(true); return; }
    hum('hum', 0.8, 0.7, this.mother.position, 50); this.beamK += ((s > 2.4 && s < 8.3 ? 1 : 0) - this.beamK) * Math.min(1, dt * 5);
    if (this.at(0.5)) { void say('Children! Dinner time!', MOM); this.k.ui.toast('👽 Mommy: Children! Dinner time!', 2.6); } if (this.at(3)) { void say('Awww, Mommy! Five more minutes!', A[3].who.voice); this.k.ui.toast('Everybody: Awww, Mommy! Five more minutes!', 2.6); } if (this.at(6.2)) { void say('Bye bye, Earth kid! You are our best friend!', A[0].who.voice); this.k.ui.toast('Captain Zoink: Bye bye, Earth kid! You are our best friend!', 3.4); this.k.player.act = { emo: 'happy', cheer: 0.8 }; }
    A.forEach((a, i) => {
      a.flying = false; a.fly = Math.max(0, a.fly - dt * 3); const t0 = 4.4 + i * 0.4;
      if (s < t0) { this.rank(i, this.a); const d = this.b.subVectors(this.a, a.at).setY(0).length(), v = Math.max(5, d * 1.4); if (d > 0.15) { a.at.addScaledVector(this.b.divideScalar(d), Math.min(d, v * dt)); a.yaw = turnTo(a.yaw, Math.atan2(this.b.x, this.b.z), dt * 9); a.stride += dt * 16; } else a.yaw = turnTo(a.yaw, Math.atan2(-this.dir.x, -this.dir.z), dt * 8); const g = this.k.ground(a.at.x, a.at.z); a.at.y += (g - a.at.y) * Math.min(1, dt * 6); a.pose = { emo: s > 3 ? 'sad' : 'wow', step: d > 0.15 ? a.stride : 0 }; }
      else { const u = s - t0; a.at.x += (this.land.x - a.at.x) * Math.min(1, dt * 4); a.at.z += (this.land.z - a.at.z) * Math.min(1, dt * 4); a.at.y = this.land.y + u * u * 5.5; a.yaw += dt * (1 + u * 2); a.pose = { emo: 'happy', waveL: 1, waveR: 1 }; if (this.at(t0)) sfx('pop', { at: a.at }); if (a.at.y > this.mother.position.y - 4) a.on = false; }
    });
    if (this.at(8.6)) { sfx('jet', { vol: 0.8, rate: 1.4 }); this.k.cam.kick(0.08, 0.4); } if (this.at(10.1)) this.twinkle();
  }

  // ---------- they follow the child ----------
  private hopIn(a: Alien, on: boolean) { if (a.flying === on) return; a.flying = on; this.k.sp.burst(this.b.copy(a.at).setY(a.at.y + 0.5), 12, GREEN, 2.5, 0.09, -1); sfx('pop', { at: a.at, rate: on ? 1.3 : 0.9 }); }
  private walk(a: Alien, x: number, z: number, speed: number, dt: number) {
    const dx = x - a.at.x, dz = z - a.at.z, d = Math.hypot(dx, dz); a.moving += ((d > 0.25 ? 1 : 0) - a.moving) * Math.min(1, dt * 9); if (d > 0.12) { const st = Math.min(d, speed * dt); a.at.x += (dx / d) * st; a.at.z += (dz / d) * st; a.yaw = turnTo(a.yaw, Math.atan2(dx, dz), dt * 10); a.stride += dt * (7 + speed * 1.6); }
    return d;
  }
  private follow(a: Alien, i: number, dt: number, kid: THREE.Vector3, foot: boolean) {
    const v = Math.hypot(this.vel.x, this.vel.z), d = Math.hypot(a.at.x - kid.x, a.at.z - kid.z), high = this.airT > 0.9;
    a.farT = d > 17 || !foot || v > 13.5 || high || Math.abs(kid.y - a.at.y) > 4 ? a.farT + dt : 0;
    if (!a.flying && a.farT > 0.25 + i * 0.12) this.hopIn(a, true);
    if (a.flying) {
      // in the saucer: at the child's sides and a little ahead, never between the child and the camera
      const f = this.ahead + PI, big = foot ? 5 : 7.5, an = [0.5, 1.15, -1.15, -0.55, 0.05][i], r = big + (i === 4 ? 4 : 0) + Math.sin(this.t * 0.7 + i) * 0.8, x = kid.x + Math.sin(f + an) * r, z = kid.z + Math.cos(f + an) * r;
      let y = kid.y + [1.9, 1.1, 1.3, 2.3, 2.9][i] + Math.sin(this.t * 1.7 + i * 2) * 0.4; const g = this.k.ground(x, z); if (g > kid.y - 5) y = Math.max(y, g + 1.3); const gap = Math.hypot(x - a.at.x, z - a.at.z), k = 1 - Math.exp(-(gap > 45 ? 1.6 : 2.6) * dt), ox = a.at.x, oz = a.at.z;
      a.at.x += (x - a.at.x) * k + this.vel.x * dt * (1 - k); a.at.z += (z - a.at.z) * k + this.vel.z * dt * (1 - k); a.at.y += (y - a.at.y) * (1 - Math.exp(-3.2 * dt)) + this.vel.y * dt * 0.7;
      const mx = (a.at.x - ox) / dt, mz = (a.at.z - oz) / dt, sp = Math.hypot(mx, mz), want = sp > 3 ? Math.atan2(mx, mz) : Math.atan2(kid.x - a.at.x, kid.z - a.at.z), was = a.yaw; a.yaw = turnTo(a.yaw, want, dt * 5); a.roll += (clamp((was - a.yaw) / Math.max(dt, 1e-3) * 0.25, -0.5, 0.5) - a.roll) * Math.min(1, dt * 4);
      a.pose = { emo: sp > 8 ? 'laugh' : 'happy', cheer: sp > 8 ? 1 : 0, waveR: sp < 3 && Math.sin(this.t * 0.8 + i * 2) > 0.5 ? 1 : 0 };
      if (foot && !high && v < 7.5 && d < 14 && gap < 5 && this.k.free(a.at.x, a.at.z) && Math.abs(this.k.ground(a.at.x, a.at.z) - kid.y) < 2) { a.farT = 0; a.up = a.at.y - this.k.ground(a.at.x, a.at.z); a.vy = 0; a.at.y -= a.up; this.hopIn(a, false); a.goalT = 0; }
      return;
    }
    a.roll = 0; let sp = 3;
    if (v > 1 && d > 2.4) { // along the way the child came: whatever stood in the way, the child has walked round it
      const back = [0.6, 0.9, 1.6, 2, 2.8][i]; let q = this.crumbs[this.crumbs.length - 1] ?? kid; for (let n = this.crumbs.length - 1; n >= 0; n--) { q = this.crumbs[n]; if (Math.hypot(q.x - kid.x, q.z - kid.z) >= back) break; }
      const side = [1.9, -1.9, 2.7, -2.7, 2.1][i], w = Math.atan2(this.vel.x, this.vel.z), x = q.x + Math.cos(w) * side, z = q.z - Math.sin(w) * side; a.goal.copy(this.k.free(x, z) ? this.a.set(x, 0, z) : q); a.goalT = 0.5; sp = Math.max(4, v * (d > 7 ? 1.7 : 1.25));
      { const e = Math.sin(this.ahead), f = Math.cos(this.ahead), gx = a.goal.x - kid.x, gz = a.goal.z - kid.z, w = gx * f - gz * e, o = (w < 0 ? -1 : 1) * Math.max(0, 2 - Math.abs(w)); if (gx * e + gz * f > 0) { a.goal.x += f * o; a.goal.z -= e * o; } } // beside the line from the camera to the child
    } else if ((a.goalT -= dt) <= 0) { // the child stands about: so do they, a little everywhere
      a.goalT = rand(1.4, 4); for (let n = 0; n < 6; n++) { const q = PI / 2 - (this.ahead + PI + rand(-2.1, 2.1)), r = rand(2.6, 5.4), x = kid.x + Math.cos(q) * r, z = kid.z + Math.sin(q) * r; if (this.k.free(x, z) && Math.abs(this.k.ground(x, z) - a.at.y) < 1.3) { a.goal.set(x, 0, z); break; } }
    }
    // the child comes up to one to tickle it: it waits
    if (d < 3 && v > 0.5 && v < 6 && (kid.x - a.at.x) * this.vel.x + (kid.z - a.at.z) * this.vel.z < -0.4 * d * v && a.restT <= 0) a.goal.set(a.at.x, 0, a.at.z);
    const left = this.walk(a, a.goal.x, a.goal.z, sp, dt); if (left < 0.4) a.yaw = turnTo(a.yaw, Math.atan2(kid.x - a.at.x, kid.z - a.at.z), dt * 5);
    if (d < 1.15 && d > 0.01) { a.at.x += ((a.at.x - kid.x) / d) * (1.15 - d) * 0.5; a.at.z += ((a.at.z - kid.z) / d) * (1.15 - d) * 0.5; }
    a.pose = { emo: a.moving > 0.5 ? 'happy' : 'neutral', step: a.moving > 0.3 ? a.stride : 0, hop: Math.abs(Math.sin(a.stride * 0.5)) * 0.16 * a.moving, lookAt: [kid.x, kid.y + 1.3, kid.z] };
  }
  /** `f` for the other child: their way, their speed */
  private after(m: Buddy, f: () => void) { const v = this.vel, c = this.crumbs, t = this.airT; this.vel = this.away.copy(m.vel); this.crumbs = this.path; this.airT = 0; this.ahead = m.facing + PI; f(); this.vel = v; this.crumbs = c; this.airT = t; }
  /** never between the camera and the child */
  private aside(a: Alien, kid: THREE.Vector3, dt: number) {
    if (a.flying || a.up > 0.5) return; const c = Math.sin(this.ahead), e = Math.cos(this.ahead), x = a.at.x - kid.x, z = a.at.z - kid.z, l = x * c + z * e, w = x * e - z * c; if (l < 0.3 || l > 9 || Math.abs(w) > 1.7) return;
    const s = (w < 0 ? -1 : 1) * Math.min(1.7 - Math.abs(w), (5 + Math.hypot(this.vel.x, this.vel.z)) * dt), nx = a.at.x + e * s, nz = a.at.z - c * s; if (this.k.free(nx, nz) || !this.k.free(a.at.x, a.at.z)) { a.at.x = nx; a.at.z = nz; } else { a.at.x -= e * s; a.at.z += c * s; }
  }
  private seen(p: THREE.Vector3) { this.b.copy(p).setY(p.y + 1).project(this.k.cam.camera); return this.b.z < 1 && Math.abs(this.b.x) < 0.85 && Math.abs(this.b.y) < 0.85; }
  private settle(a: Alien, dt: number) { // feet on the ground, and whatever hop it is in
    if (a.flying) return; const g = this.k.ground(a.at.x, a.at.z); a.at.y += (g - a.at.y) * Math.min(1, dt * 14); if (a.up > 0 || a.vy > 0) { a.vy -= 17 * dt; a.up += a.vy * dt; if (a.up <= 0) { a.up = 0; a.vy = 0; this.k.fx.dust(a.at, 0.4); } }
  }

  // ---------- trouble ----------
  private walkers(r: number, from = this.k.where()) { return this.k.crowd.filter((w) => !w.duel && !w.silly && !w.snow && !w.lift && Math.hypot(w.pos.x - from.x, w.pos.z - from.z) < r && Math.abs(w.pos.y - from.y) < 5 && !this.zapped.has(w)); }
  private zapped = new Set<Walker>();
  private zap(w: Walker, kind: Zap) {
    if (!this.guest) this.k.tell(['zap', this.k.crowd.indexOf(w), kind]);
    const top = this.b.copy(w.pos).setY(w.pos.y + 1); this.k.sp.burst(top, 26, GREEN, 4, 0.12, -1);
    if (kind === 'dance') { for (const q of this.walkers(14, w.pos)) q.silly = { kind: 'dance', t: -Math.random() * 0.3, dur: 5 }; return; } if (kind === 'toots') { this.walkers(16, w.pos).forEach((q) => { this.k.fart(q); q.silly!.t = -Math.random() * 2; }); return; }
    this.zapped.add(w); const s0 = w.m.size, big = kind === 'big' ? 2.1 : 0.34, dur = kind === 'float' ? 6 : 11;
    this.lasting.push({ t: 0, f: (t, dt) => {
      if (w.duel || t > dur) return true; if (kind === 'float') { const h = Math.min(1, t * 0.8, (dur - t) * 0.9) * 3.4 + Math.sin(t * 2.4) * 0.3; w.lift = Math.max(0.01, h); w.go = 0; w.yaw += dt * 2.4; w.bump = Math.max(w.bump, 0.5); }
      else { const u = Math.min(ease(t / 0.5), ease((dur - t) / 0.4)); w.m.g.scale.setScalar(s0 * (1 + (big - 1) * u) * (t < 0.8 ? 1 + 0.12 * Math.sin(t * 30) : 1)); } return false;
    }, end: () => { w.m.g.scale.setScalar(s0); if (kind !== 'float' && !w.duel) this.k.sp.burst(this.b.copy(w.pos).setY(w.pos.y + 1), 14, undefined, 3, 0.1, -2); this.zapped.delete(w); } });
  }
  private throwGoo(s: THREE.Vector3, v: THREE.Vector3) { const q = this.goo.find((o) => !o.on); if (!q) return; q.on = q.m.visible = true; q.m.position.copy(s); q.v.copy(v); sfx('swish', { at: s }); }
  /** green from head to toe, and laughing about it */
  private slimed(q: { m: THREE.Mesh; v: THREE.Vector3; on: boolean }) { const P = this.k.player; if (P.position.distanceTo(this.b.copy(q.m.position).setY(q.m.position.y - 0.8)) >= 0.85) return false; this.splat(q, true); const l = Math.hypot(q.v.x, q.v.z) || 1; P.knock((q.v.x / l) * 2.5, (q.v.z / l) * 2.5); P.act = { emo: 'laugh', hop: 0 }; this.lasting.push({ t: 0, f: (u) => u > 1.1, end: () => { if (P.act?.emo === 'laugh' && P.act.hop === 0) P.act = null; } }); return true; }
  private splat(q: { m: THREE.Mesh; on: boolean }, hit: boolean) { q.on = false; q.m.visible = false; const p = q.m.position; sfx('splat', { at: p }); this.k.sp.burst(p, 13, [0x7dff5a, 0xb8ff8a, 0x3fd02a], 3.4, 0.13, -7); this.k.fx.dust(p, 0.7, 0x7dff5a); void hit; }
  /** One of them is up to something. False when it is not possible here. */
  play(kind: string): boolean {
    const free = this.aliens.filter((a) => a.on && !a.flying && a.giggle <= 0 && Math.hypot(a.at.x - this.k.where().x, a.at.z - this.k.where().z) < 14), all = this.aliens.filter((a) => a.on), P = this.k.player, kid = () => this.k.where(), foot = this.k.how() === 'foot', any = pick(free.length ? free : all); if (!any) return false;
    const run = (a: Alien[], f: Trick['f'], end?: () => void) => { for (const q of a) q.busy = true; this.trick = { t: 0, f, end: () => { for (const q of a) { q.busy = false; q.goalT = 0; q.roll = 0; } end?.(); } }; return true; };
    const face = (a: Alien, p: THREE.Vector3, dt: number) => { a.yaw = turnTo(a.yaw, Math.atan2(p.x - a.at.x, p.z - a.at.z), dt * 9); };
    const aim = (a: Alien) => this.a.set(a.at.x + Math.sin(a.yaw) * 0.5, a.at.y + a.up + 0.8 * a.m.size + 0.2, a.at.z + Math.cos(a.yaw) * 0.5);
    /** still in its saucer, or on foot: it stays with the child until its trick begins */
    const stay = (a: Alien, dt: number) => { if (a.flying) this.follow(a, this.aliens.indexOf(a), dt, kid(), foot); };
    switch (kind) {
      case 'big': case 'tiny': case 'float': case 'dance': case 'toots': {
        const w = this.walkers(foot ? 30 : 40).sort((a, b) => a.pos.distanceTo(kid()) - b.pos.distanceTo(kid())).find((q) => this.seen(q.pos)); if (!w) return false; let shot = 0;
        return run([any], (t, dt) => {
          if (w.duel) return true; if (!shot) { const d = Math.hypot(w.pos.x - any.at.x, w.pos.z - any.at.z); if (any.flying) { stay(any, dt); if (t < 1) return false; } else if (d > 5.5 && t < 5) { this.walk(any, w.pos.x, w.pos.z, 6.5, dt); any.pose = { emo: 'smug', step: any.stride }; return false; } shot = t; this.say(any, pick(LINES[kind])); }
          stay(any, dt); face(any, w.pos, dt); any.pose = { emo: t - shot > 0.7 ? 'laugh' : 'smug', point: 1, hop: t - shot > 0.7 ? Math.abs(Math.sin(t * 9)) * 0.25 : 0 }; if (shot < 1e6 && t - shot > 0.55 && !this.zapped.has(w) && any.up < 90) { this.k.sp.zap(aim(any), this.b.copy(w.pos).setY(w.pos.y + 0.9), 0x7dff9a); this.zap(w, kind); const end = t + 1.8; shot = 1e6; this.trick!.f = (q, d2) => { stay(any, d2); face(any, w.pos, d2); any.pose = { emo: 'laugh', cheer: 0.8, hop: any.flying ? 0 : Math.abs(Math.sin(q * 9)) * 0.25 }; return q > end; }; } return false;
        });
      }
      case 'goo': {
        if (!foot || !free.length) return false; let n = 0, hits = 0; this.say(any, pick(LINES.goo)); const pal = this.pal(14), at = pal?.foot && Math.random() < 0.5 ? pal : null; // either child may get it
        return run([any], (t, dt) => {
          const p = at ? at.pos : kid(), d = Math.hypot(p.x - any.at.x, p.z - any.at.z); if (d > 9) this.walk(any, p.x, p.z, 7, dt); face(any, p, dt); const c = (t - 1.1) % 0.9; any.pose = { emo: 'smug', waveR: t > 0.4 && c > 0.5 ? 1 : 0, hop: Math.abs(Math.sin(t * 7)) * 0.12, step: d > 9 ? any.stride : 0 };
          if (n < 3 && t > 1.1 + n * 0.9) { n++; const f = 0.75, s = aim(any).clone(), v = V((p.x - s.x) / f, (p.y + 0.9 - s.y) / f + 0.5 * 13 * f, (p.z - s.z) / f); this.throwGoo(s, v); this.k.tell(['goo', s.toArray(), v.toArray()]); }
          for (const q of this.goo) if (q.on && this.slimed(q)) hits++;
          if (t > 4.4) { this.say(any, pick(hits ? LINES.gooHit : LINES.gooMiss)); return true; } return false;
        });
      }
      case 'tower': {
        if (!foot || free.length < 3) return false; const n = free.slice(0, 5).sort((a, b) => b.m.size - a.m.size), p = kid(), f = this.k.cam.yaw + PI; let spot: THREE.Vector3 | null = null; for (const d of [0.3, -0.3, 0.7, -0.7, 0]) { const x = p.x + Math.sin(f + d) * 5, z = p.z + Math.cos(f + d) * 5; if (this.k.free(x, z) && Math.abs(this.k.ground(x, z) - p.y) < 1) { spot = V(x, this.k.ground(x, z), z); break; } } if (!spot) return false; const S = spot, tall = (a: Alien) => a.m.top * a.m.size * 0.93; let fell = false;
        return run(n, (t, dt) => {
          let y = 0; const lean = Math.sin(t * 2.6) * 0.07 * Math.max(0, t - 2);
          n.forEach((a, i) => { const t0 = 0.4 + i * 0.35, base = y; y += tall(a); if (t < t0 + 0.3) { this.walk(a, S.x + (i % 2 ? 1 : -1) * 0.9, S.z, 7, dt); a.pose = { emo: 'happy', step: a.stride }; return; }
            if (t < 6.2) { const u = ease((t - t0 - 0.3) / 0.45); a.at.x += (S.x + lean * base - a.at.x) * Math.min(1, dt * 14); a.at.z += (S.z - a.at.z) * Math.min(1, dt * 14); a.up = base * u + Math.sin(clamp((t - t0 - 0.3) / 0.45) * PI) * 0.7; a.vy = 0; a.roll = lean; face(a, kid(), dt); a.pose = { emo: t > 5 ? 'scared' : i === n.length - 1 ? 'smug' : 'happy', waveR: i === n.length - 1 && t > 3 && t < 5 ? 1 : 0, cheer: t > 5 ? 1 : 0, talk: a.talkT > 0 ? 1 : 0 }; if (this.near_ && i && Math.abs(t - t0 - 0.3) < dt) sfx('hop', { at: a.at }); }
            else { if (!fell) { fell = true; this.say(n[n.length - 1], pick(LINES.fall)); for (const q of n) q.vy = 2.5; } const q = i * 2.4; if (a.up > 0 || a.vy > 0) { a.at.x += Math.cos(q) * dt * 2.6; a.at.z += Math.sin(q) * dt * 2.6; a.roll += dt * 6; a.pose = { emo: 'wow', cheer: 1 }; if (a.up < 0.12 && a.vy < 0) { sfx('boing', { at: a.at }); } } else { a.roll = 0; a.pose = { emo: 'laugh', hop: Math.abs(Math.sin(t * 9 + i)) * 0.2 }; } } });
          if (Math.abs(t - 3) < dt / 2 + 1e-4) this.say(n[n.length - 1], pick(LINES.tower)); return t > 8.6;
        });
      }
      case 'rocket': {
        if (!free.length) return false; this.say(any, pick(LINES.rocket)); let gone = false, puff = 0;
        return run([any], (t, dt) => { face(any, kid(), dt); if (t < 1.9) { any.pose = { emo: 'smug', squash: 0.12 * ease(t / 1.6), lean: 0.3, tilt: Math.sin(t * 40) * 0.05 * t }; return false; } if (!gone) { gone = true; any.vy = 14; any.up = 0.05; sfx('toot', { at: any.at, vol: 1, rate: 0.7 }); this.k.startle(any.at, 9); this.k.cam.kick(0.04, 0.3); }
          if (any.vy > 2 && (puff -= dt) <= 0) { puff = 0.05; this.k.fx.dust(this.b.copy(any.at).setY(any.at.y + any.up), 0.6, 0x9be15d); } any.roll += any.up > 0.2 ? dt * 7 : -any.roll; any.pose = { emo: any.up > 0 ? 'wow' : 'laugh', cheer: 1 }; return t > 2.4 && any.up <= 0 && t > 4.2; });
      }
      case 'car': {
        if (this.pal(90)) return false; // the car would only fly in one of the two games
        const c = this.k.cars.filter((q) => !q.traffic && q !== this.k.driving() && q.g.visible && Math.abs(q.g.position.y - kid().y) < 3).map((q) => ({ q, d: Math.hypot(q.g.position.x - kid().x, q.g.position.z - kid().z) })).filter((o) => o.d > 5 && o.d < 28 && this.seen(o.q.g.position)).sort((a, b) => a.d - b.d)[0]?.q; if (!c || !foot) return false; const y0 = c.g.position.y, r0 = c.g.rotation.clone(); let up = false; this.say(any, pick(LINES.car));
        return run([any], (t, dt) => { const g = c.g; if (this.k.driving() === c || Math.hypot(g.position.x - kid().x, g.position.z - kid().z) < 2.6) return true; stay(any, dt); if (!any.flying && Math.hypot(g.position.x - any.at.x, g.position.z - any.at.z) > 5) this.walk(any, g.position.x, g.position.z, 6, dt); face(any, g.position, dt); any.pose = { emo: 'smug', cheer: t > 1 ? 1 : 0, step: any.moving > 0.4 ? any.stride : 0 };
          if (t < 1.6) return false; if (!up) { up = true; this.k.sp.zap(aim(any), this.b.copy(g.position).setY(y0 + 1), 0x7dff9a); } const u = t - 1.6, h = u < 5 ? ease(u / 1.4) * 3 + Math.sin(u * 2.2) * 0.25 : Math.max(0, 3 - (u - 5) ** 2 * 12); g.position.y = y0 + h; g.rotation.y = r0.y + (u < 5 ? Math.sin(u * 0.9) * 0.6 * ease(u) * ease((5 - u) / 0.7) : 0); g.rotation.z = r0.z + Math.sin(u * 2.7) * 0.12 * Math.min(1, h); if (Math.random() < dt * 14) this.k.sp.burst(this.b.set(g.position.x + rand(-1.4, 1.4), g.position.y, g.position.z + rand(-1.4, 1.4)), 2, GREEN, 0.7, 0.12, -1); hum('hum', 0.5, 1.6, g.position); return u > 5 && h <= 0; },
        () => { const h = c.g.position.y - y0; if (this.k.driving() !== c) { c.g.position.y = y0; c.g.rotation.copy(r0); } if (up && h < 0.4) { sfx('crash', { at: c.g.position, vol: 0.7 }); sfx('honk', { at: c.g.position, wait: 0.2 }); this.k.fx.dust(c.g.position, 1); this.k.cam.kick(0.05, 0.25); this.k.startle(c.g.position, 12); if (this.phase === 'play') this.say(any, pick(LINES.carDown)); } });
      }
      case 'candy': { this.say(any, pick(LINES.candy)); let n = 0; return run([any], (t, dt) => { stay(any, dt); any.pose = { emo: 'laugh', cheer: 1, hop: any.flying ? 0 : Math.abs(Math.sin(t * 8)) * 0.3 }; if (t > 0.7 + n * 1.1 && n < 3) { n++; const p = kid(), f = this.k.cam.yaw + PI; this.k.sp.rain(this.b.set(p.x + Math.sin(f) * 3, p.y + 2, p.z + Math.cos(f) * 3), 90, 6); this.k.tell(['rain', this.b.toArray()]); } return t > 4; }); }
      case 'kid': {
        if (!foot || !free.length || !P.grounded) return false; this.say(any, pick(LINES.kid)); return run([any], (t, dt) => { face(any, kid(), dt); any.pose = { emo: 'smug', point: 1 }; if (t < 1) return false; this.k.sp.zap(aim(any), this.b.copy(kid()).setY(kid().y + 1), 0xff8ad0); const food = pick(['cookie', 'cake', 'gum'] as const); this.k.snack(food); if (this.pal(20)) this.k.tell(['snack', food]); any.mood = 'laugh'; any.moodT = 3; return true; });
      }
      case 'loop': { if (!all.some((a) => a.flying)) return false; const a = pick(all.filter((q) => q.flying)), i = this.aliens.indexOf(a); this.say(a, pick(LINES.ride)); return run([a], (t, dt) => { this.follow(a, i, dt, kid(), foot); if (!a.flying) return true; const u = t / 1.7; a.up = Math.sin(clamp(u) * PI) * 2.4; a.roll = ease(u) * TAU; a.pose = { emo: 'laugh', cheer: 1 }; return u >= 1; }, () => { a.up = 0; a.roll = 0; }); }
      case 'chat': { this.say(any, pick(LINES.chat), 3.8); return run([any], (t, dt) => { stay(any, dt); if (!any.flying) { const d = Math.hypot(any.at.x - kid().x, any.at.z - kid().z); if (d > 3) this.walk(any, kid().x, kid().z, 6, dt); face(any, kid(), dt); any.pose = { emo: 'happy', talk: any.talkT > 0 ? 1 : 0, step: d > 3 ? any.stride : 0, tilt: Math.sin(t * 3) * 0.14, waveR: t < 1.4 ? 1 : 0 }; } return t > 3.4; }); }
    }
    return false;
  }

  // ---------- tickling ----------
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    this.uFor = null; if (this.phase !== 'play' || this.k.how() !== 'foot') return null; let bd = this.u.reach; const f = this.k.player.facing;
    for (const a of this.aliens) { if (!a.on || a.flying || a.busy || a.giggle > 0 || a.restT > 0 || a.up > 0.3 || Math.abs(a.at.y - p.y) > 1.6) continue; const dx = a.at.x - p.x, dz = a.at.z - p.z, d = Math.hypot(dx, dz); if (d < bd && (dx * Math.sin(f) + dz * Math.cos(f)) / (d || 1) > 0.35) { bd = d; this.uFor = a; } }
    const a = this.uFor as Alien | null; if (!a) return null; this.u.p.copy(a.at).setY(a.at.y + (a.m.top + 0.7) * a.m.size + 0.3); return { u: this.u, d: bd + 1.2 }; // they are always near: doors, cars and people go first
  }
  private laugh(a: Alien) { a.giggle = 2.6; a.restT = 16; a.vy = 4.5; a.up = 0.02; if (!this.guest) this.say(a, pick(LINES.tickle), 2.4); sfx('boing', { at: a.at }); this.k.sp.burst(this.b.copy(a.at).setY(a.at.y + 0.8), 24, undefined, 3.5, 0.11, -2); }
  private tickle() {
    const a = this.uFor, L = this.k.learner(); if (!a || !L) return; if (this.guest) this.k.tell(['tick', this.aliens.indexOf(a)]); this.laugh(a); this.k.player.act = { emo: 'laugh', cheer: 0.7 }; this.lasting.push({ t: 0, f: (t) => t > 1, end: () => { if (this.k.player.act?.cheer === 0.7) this.k.player.act = null; } });
    if (a.tickled) return; a.tickled = true; this.tickles++; const all = this.tickles === this.aliens.length; L.addCoins(all ? 5 : 1); this.k.onCoins(); sfx('coin');
    if (all) { this.k.ui.toast('👽 You tickled ALL the aliens! 🪙 +5', 3.5); for (const q of this.aliens) { q.mood = 'laugh'; q.moodT = 4; } this.k.sp.firework(this.b.copy(this.k.where()).setY(this.k.where().y + 7)); }
  }

  // ---------- each frame ----------
  private playing(dt: number, now: Now) {
    const kid = this.k.where(), how = this.k.how(), foot = how === 'foot', P = this.k.player; this.played += dt; this.with_ += dt; if (now.story && this.pass()) return;
    const jump = this.a.subVectors(kid, this.last), leap = jump.length(); if (leap > 60) { // the child hopped to another place: they come flying after
      this.vel.set(0, 0, 0); this.crumbs = []; this.trick?.end?.(); this.trick = null; const f = this.k.cam.yaw; this.aliens.forEach((a, i) => { a.at.set(kid.x + Math.sin(f + i - 2) * 26, kid.y + 14 + i * 2, kid.z + Math.cos(f + i - 2) * 26); a.flying = true; a.fly = 1; a.farT = 1; a.up = 0; });
    } else this.vel.lerp(jump.divideScalar(Math.max(dt, 1e-3)), Math.min(1, dt * 7)); this.last.copy(kid);
    this.airT = foot && kid.y - this.k.ground(kid.x, kid.z) > 2.5 ? this.airT + dt : 0; if (foot) { const c = this.crumbs[this.crumbs.length - 1]; if (!c || Math.hypot(c.x - kid.x, c.z - kid.z) > 0.5) { this.crumbs.push(kid.clone()); if (this.crumbs.length > 40) this.crumbs.shift(); } } else this.crumbs.length = 0;
    // when the child jumps, they all jump
    const up = foot && !P.grounded; if (up && !this.wasUp) this.aliens.forEach((a, i) => { if (!a.flying && !a.busy && a.up <= 0) this.lasting.push({ t: 0, f: (t) => t > 0.12 + i * 0.13, end: () => { if (!a.flying && !a.busy && a.up <= 0) { a.up = 0.01; a.vy = 5.5; } } }); }); this.wasUp = up;
    if (this.trick) { const q = this.trick; q.t += dt; if (q.f(q.t, dt)) { if (this.trick === q) this.trick = null; q.end?.(); this.trickIn = rand(3.5, 7); } }
    else if (now.play && (this.trickIn -= dt) <= 0 && this.played < STAY) {
      if (!this.bag.length) { const all = ['big', 'tower', 'goo', 'car', 'float', 'rocket', 'tiny', 'chat', 'dance', 'candy', 'kid', 'toots', 'loop', 'loop', 'chat']; while (all.length) this.bag.push(all.splice((Math.random() * all.length) | 0, 1)[0]); }
      const n = this.bag.findIndex((q) => this.play(q)); if (n >= 0) this.bag.splice(n, 1); else this.trickIn = 1.5; // the first one that is possible here
    }
    const pal = this.pal(); if (pal) { const c = this.path[this.path.length - 1]; if (!c || Math.hypot(c.x - pal.pos.x, c.z - pal.pos.z) > 0.5) { this.path.push(pal.pos.clone()); if (this.path.length > 40) this.path.shift(); } } else this.path.length = 0; // two of the five go with the other child
    this.aliens.forEach((a, i) => { a.restT -= dt; if (a.giggle > 0) { a.giggle -= dt; a.pose = { emo: 'laugh', squash: 0.08 * Math.sin(a.giggle * 30), tilt: Math.sin(a.giggle * 14) * 0.3, cheer: 0.5 + 0.5 * Math.sin(a.giggle * 20) }; if (a.giggle <= 0) a.goalT = 0; } else if (!a.busy) { if (pal && i % 2) this.after(pal, () => this.follow(a, i, dt, pal.pos, pal.foot)); else { this.ahead = this.k.cam.yaw; this.follow(a, i, dt, kid, foot); } } this.ahead = this.k.cam.yaw; this.aside(a, kid, dt); this.settle(a, dt); });
    this.report(dt);
    this.talkIn -= dt; if (now.play && !this.trick && this.talkIn <= 0 && Math.hypot(this.vel.x, this.vel.z) > 3 && !isSpeaking()) { this.talkIn = 14; const a = pick(this.aliens); this.say(a, pick(a.flying ? LINES.ride : LINES.walk), 2); }
    this.townIn -= dt; if (now.play && this.townIn <= 0 && this.talkIn < 3 && !isSpeaking()) { const w = this.walkers(9)[0]; if (w) { this.townIn = 24; w.bump = 1.1; w.hop = 0.25; const l = pick(LINES.town); void say(l, monsterVoice(w.m.seed, w.m.size)); this.k.ui.toast(`${w.name}: ${l}`, 2.6); } }
    if (now.story || this.played > LATEST) this.rush(); else if (this.played > STAY && !this.trick && now.calm && this.place()) { for (const l of this.lasting) l.end?.(); this.lasting = []; this.phase = 'bye'; this.s = 0; this.k.tell(['bye', this.spotNow()]); this.begin(BYE); this.k.title('👽 Dinner time! 👽'); }
  }
  /** no film: into the saucers and off into the sky */
  private rush() { if (!this.guest) this.k.tell(['rush']); this.phase = 'rush'; this.s = 0; this.trick?.end?.(); this.trick = null; for (const l of this.lasting) l.end?.(); this.lasting = []; void say('Children! Dinner time!', MOM); this.k.ui.toast('👽 Mommy: Children! Dinner time!', 2.4); for (const a of this.aliens) { a.giggle = 0; if (a.on) this.hopIn(a, true); } }
  private rushing(dt: number) { this.s += dt; const s = this.s; this.aliens.forEach((a, i) => { const u = Math.max(0, s - 0.3 - i * 0.25); a.at.y += u * u * 14 * dt; a.at.x += Math.cos(i * 1.3) * u * 5 * dt; a.at.z += Math.sin(i * 1.3) * u * 5 * dt; a.yaw += dt * 3; a.pose = { emo: 'happy', waveL: 1, waveR: 1 }; }); if (s > 4.6) this.finish(this.played > STAY); }

  update(dt: number, now: Now) {
    this.t += dt; this.calm = now.calm && now.out; if (!this.busy) { this.clock(dt, now); this.skyK = Math.max(0, this.skyK - dt * 0.6); return; } if (dt <= 0) return;
    if (!now.out && this.guest) { this.s += dt; if (this.phase === 'play') { this.heardT += dt; if (this.heardT > 25) this.finish(false); } else if (this.phase === 'show') { if (this.s >= SHOW) this.phase = 'play'; } else if (this.s > BYE) this.finish(false); return; }
    this.outT = now.out ? 0 : this.outT + dt; if (this.outT > 1.5 && this.pass()) return;
    if (!now.out) { this.last.copy(this.k.where()); this.vel.set(0, 0, 0); if (this.phase === 'rush') this.finish(false); return; } // indoors: they wait outside
    const M = this.mother, big = this.phase === 'show' || this.phase === 'bye'; this.shipIn.visible = big; this.skyK += ((this.phase === 'show' && this.s < 17.6 || this.phase === 'bye' && this.s < 8.6 ? 1 : 0) - this.skyK) * Math.min(1, dt * 1.4);
    for (const a of this.aliens) { a.talkT -= dt; a.moodT -= dt; if (a.moodT <= 0) a.mood = null; }
    if (this.phase === 'show') this.showing(dt); else if (this.phase === 'play') { if (this.guest) this.led(dt); else this.playing(dt, now); } else if (this.phase === 'bye') this.leaving(dt); else this.rushing(dt);
    if (!this.busy) return; // it just ended
    if (big) { this.shipAt(M.position); M.rotation.set(Math.sin(this.t * 0.9) * 0.05, Math.atan2(-this.dir.x, -this.dir.z), Math.cos(this.t * 0.7) * 0.05); this.lights.rotation.y = this.t * 0.9; this.lightBeam(this.beamK); }
    for (let i = this.lasting.length - 1; i >= 0; i--) { const l = this.lasting[i]; l.t += dt; if (l.f(l.t, dt)) { this.lasting.splice(i, 1); l.end?.(); } }
    for (const q of this.goo) if (q.on) { q.v.y -= 13 * dt; q.m.position.addScaledVector(q.v, dt); q.m.scale.set(1 + 0.2 * Math.sin(this.t * 20), 1 - 0.2 * Math.sin(this.t * 20), 1); if (q.m.position.y < this.k.ground(q.m.position.x, q.m.position.z) + 0.1 || q.m.position.y < -60) this.splat(q, false); else if (this.guest) this.slimed(q); }
    const kid = this.k.where(); this.near_ = true;
    for (const a of this.aliens) {
      a.body.visible = a.on; if (!a.on) continue; a.fly = clamp(a.fly + (a.flying ? 1 : -1) * dt * 4); a.pod.visible = a.fly > 0.02; const S = a.m.size, sit = a.fly * 0.15;
      a.g.position.set(a.at.x, a.at.y + a.up, a.at.z); a.g.rotation.set(0, a.yaw, 0); a.body.rotation.z = a.flying ? a.roll : 0; a.pod.scale.setScalar(Math.max(0.01, a.fly) * (0.75 + S * 0.4)); a.pod.userData.l.rotation.y = this.t * 4;
      a.m.g.position.set(0, sit, 0); if (a.mood) a.pose.emo = a.mood; if (a.talkT > 0 && a.pose.talk == null) a.pose.talk = 1; if (a.pose.lookAt) { const p = a.pose.lookAt as number[], c = Math.cos(a.yaw), s = Math.sin(a.yaw), x = p[0] - a.at.x, z = p[2] - a.at.z; a.pose.lookAt = undefined; const lx = x * c - z * s, lz = x * s + z * c; a.pose.look = [clamp(Math.atan2(lx, Math.max(0.2, lz)), -0.75, 0.75), clamp(Math.atan2(p[1] - a.at.y - a.m.eyeY * S, Math.hypot(lx, lz)), -0.45, 0.5)]; }
      if (Math.hypot(a.at.x - kid.x, a.at.z - kid.z) < 90 || big) poseMonster(a.m, this.t, a.pose); if (!a.flying && a.roll) { a.m.inner.rotation.z += a.roll; if (Math.abs(a.roll) > 0.4) { const h = 0.8; a.m.inner.position.y += h * (1 - Math.cos(a.roll)); a.m.inner.position.x += h * Math.sin(a.roll); } }
      if (a.flying && this.phase !== 'show') hum('hum', 0.16, 1.9, a.at, 5);
    }
  }
  /** The sky turns violet and green while the big ship is here. Called after everybody else has painted it. */
  veil(fog: THREE.FogExp2, sky: Record<string, { value: any }>, sun: { hemi: { intensity: number }; dir: { intensity: number } }, night: number) {
    const k = this.skyK; if (k < 0.004) return; const d = 1 - night * 0.75; this.mist.setHex(0x59c79a).multiplyScalar(d); fog.color.lerp(this.mist, k * 0.55); sky.bottom.value.lerp(this.mist, k * 0.75); sky.top.value.lerp(this.mist.setHex(0x3a1f7a).multiplyScalar(d), k * 0.85); sun.dir.intensity *= 1 - 0.5 * k; sun.hemi.intensity *= 1 - 0.3 * k;
  }
}
