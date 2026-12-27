// The tower that is really a giant robot (ilya, 2026-12-25). Almost as tall as the tallest building in
// the city, with a glass house on its roof. Whoever comes close wakes it: the blocks slide, swing and
// fold, and there stands BLOCKO. He is kind, he puts his hand down, and the child rides on his shoulder,
// over streets, hills and the sea floor, and through the sky. After five minutes he sets the child down,
// says goodbye and flies home to his star. He never comes back, and neither does the tower: that is kept
// for good in each child's own saved game (`profile.blocko`).
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { hum, sfx } from '../../audio/sfx';
import { say } from '../../audio/voice';
import type { BeachTools, Film, Hold } from '../beach/house';
import type { Usable } from '../interiors';
import { makeFire, Smoke, tickFire } from '../../fx/rocket';
import { HOW } from '../../ui/hud';
import { Kit } from '../kit';
import { heightAt } from '../terrain';
import { oceanAt, seaFloor } from '../ocean';
// @ts-ignore preview code is plain JS
import { BLOCKO as SITE } from '../v2/city.js';
import { HEAD, pack, Rows, unpack, type Said } from './share';
import { ANKLE, Body, HIP, PALM, PI, SD, SEAT, SHX, SHY, SHIN, STANCE, TAU, THIGH, TOWER, U, V, clamp, ss, wrap } from './body';

type World = InstanceType<R['World']>;
Object.assign(HOW, {
  blocko: ['W to walk, A and D to turn, hold Space to FLY, F for a surprise', 'Stick to walk and turn, hold ✕ to FLY, △ for a surprise'],
} as Record<string, [string, string]>);
export interface BlockoTools extends BeachTools { S: { hold: Hold | null }; nightMats: [THREE.Material, number, number?][]; /** the child is out in the street, on foot or in a car, and nothing else is going on */ free(): boolean; /** the child is on foot */ foot(): boolean; /** the child is out of doors at all (else his time stands still) */ out(): boolean;
  /** the friend, when they are out of doors too */ pal(): Pal | null; tell(m: Said): void; now(): number; /** seconds the family has used up (0 = he still sleeps), and a word for everybody when it gets more */ used(): number; use(n: number): void; /** out up there: with the parachute */ chute(p: THREE.Vector3, yaw: number, v: number): void }
export interface Pal { name: string; pos: THREE.Vector3; kid: THREE.Object3D; foot: boolean; /** our browser puts them somewhere itself */ put(f: (() => void) | null): void }
const MODES = ['tower', 'change', 'stand', 'up', 'ride', 'home', 'down', 'bye', 'gone'] as const; /** the two sit beside each other */ const SIDE = 0.5 / U; /** how long a driver on his hand waits for the friend */ const WAIT = 8;
/** seconds he stays, counted from the first time the child climbs on */
export const TIME = 300; const GONE = 1e6;
type Mode = 'tower' | 'change' | 'stand' | 'up' | 'ride' | 'home' | 'down' | 'bye' | 'gone';
const WHO = { who: 'bigbot', pitch: 0.4, rate: 0.95 } as const;
const JOKES = ['From up here the cars look like candy!', 'I was a building for a hundred years. My feet fell asleep!', 'Do I have a window open? I feel a breeze in my tummy.', 'I have forty-eight blocks. Four and four and four...', 'Birds used to sit on my nose. I tried so hard not to sneeze.', 'You are very small. And you are very brave.', 'My elevator is broken. That is why I use my hand!', 'Step, step, step. Sorry, street!', 'I like this city. I like you even more.', 'When I laugh, all my windows giggle.'];
/** where he may not walk: [x0, z0, x1, z1, how high he has to fly there]. The first one is full of slides between the buildings, the next two are the roller coaster. */
const OVER: [number, number, number, number, number][] = [[-134, -134, 56, 94, 244], [-222, 8, 26, 235, 264], [-222, 235, 62, 346, 264], [232, -474, 474, 28, 45], [322, 160, 534, 344, 40], [-86, 334, 144, 408, 60], [-216, 326, -120, 398, 45], [-4, -308, 44, -258, 48]];
/** where he may not go at all */
const NEVER: [number, number, number, number][] = [[470, -970, 1060, -370], [-2100, -620, -1430, 0]];
const EDGE = { x0: -1400, x1: 1880, z0: -985, z1: 1390 };
const inBox = (x: number, z: number, b: readonly number[], pad = 0) => x > b[0] - pad && x < b[2] + pad && z > b[1] - pad && z < b[3] + pad;
interface Step { from: THREE.Vector3; to: THREE.Vector3; y0: number; y1: number; t: number; dur: number; high: number; on: boolean }

export class Blocko {
  readonly body = new Body(); readonly group = new THREE.Group(); mode: Mode = 'tower'; /** seconds of his five minutes that are used up */ secs = 0;
  private k: BlockoTools; private rb: InstanceType<R['RigidBody']>; private wall: InstanceType<R['Collider']>; private boots: InstanceType<R['Collider']>[] = []; private palmBox: InstanceType<R['Collider']>; private ray: InstanceType<R['Ray']>; private t = 0; private modeT = 0; private steps: Step[]; private v = 0; private spin = 0; /** how high his feet fly over the ground they left */ private alt = 0; private vy = 0; private fly = false; private pushT = 0; private landT = 0; private flew = 0;
  private spot = V(); private spotOk = false; private hand = 0; private lookT = 0; private jets = 0; private squash = 0; private sinceSave = 0; private joke = 0; private jokeT = 14; private gag = 0; private gagT = 0; private told = 0; private wasFire = false; private mine: Hold | null = null; private talkT = 0; private wave = 0; private dance = 0; private away = false; private eye = V(); private at = V(); private snap = true; private hopFrom = V(); private hopT = 0; private kidAt = 'none'; private peek = 0;
  // for two (team world): one browser moves him (`guest` false), the other one shows him; who presses first drives, the friend sits beside them
  guest = false; private rows = new Rows(); private heardT = 0; private tellT = 0; /** both browsers do the same by themselves: nothing has to be told */ private solo = 0; /** this child goes along with the one who drives */ private rider = false; /** where the friend is: '' on the ground .. 'sit' */ private palAt = ''; private palX = 0; private placed: Pal | null = null; private syncT = 0; private waitT = 0; private cheer = 0;
  private hands = { x: 0, y: 0, push: false, fire: false }; private fires = SD.map(() => makeFire(3.6 * U, 26 * U, true)); private smoke: Smoke; private site = new THREE.Group(); private a = V(); private b = V(); private q = new THREE.Quaternion();
  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, k: BlockoTools, private buildings: { x0: number; x1: number; z0: number; z1: number; H: number }[]) {
    this.k = k; this.group.name = 'blocko'; scene.add(this.group); this.group.add(this.body.g, this.site); for (const f of this.fires) { this.group.add(f.g); f.g.scale.setScalar(1); } this.smoke = new Smoke(this.group, 200, 0xf2f5fb, 0.6, 3, -40); k.nightMats.push([this.body.glass, 1.25, 1]);
    this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); this.rb = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); const w = 12.2 * U; this.wall = world.createCollider(RAPIER.ColliderDesc.cuboid(w, TOWER * U / 2, w).setTranslation(SITE.x, TOWER * U / 2, SITE.z), this.rb);
    this.palmBox = world.createCollider(RAPIER.ColliderDesc.cuboid(5 * U, 2.6 * U, 5 * U), this.rb); this.palmBox.setEnabled(false);
    for (const _ of SD) this.boots.push(world.createCollider(RAPIER.ColliderDesc.cuboid(6.4 * U, 4.2 * U, 11.4 * U), this.rb)); this.steps = SD.map(() => ({ from: V(), to: V(), y0: 0, y1: 0, t: 1, dur: 1, high: 0, on: false }));
    this.body.onClick = (p) => { sfx(Math.random() < 0.5 ? 'thump' : 'land', { at: p, vol: 0.9, rate: 0.5 + Math.random() * 0.25, near: 70, wait: Math.random() * 0.05 }); if (this.mode === 'change') { this.k.cam.kick(0.12, 0.25); this.k.sp.burst(p, 5, [0xffe08a, 0xffffff, 0x7af2ff], 9, 0.5, -14); } };
    this.square(); this.reset('tower'); this.group.traverse((o) => { o.userData.noCollide = true; });
  }
  /** what stays when he is gone: an open square with his two footprints */
  private square() {
    const k = new Kit(), S = 14; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) k.box(3, 0.06, 3, (i + j) % 2 ? 0xd8cdb8 : 0xc7bca9, -S + 2 + i * 3, 0.03, -S + 2 + j * 3); for (const s of [-1, 1]) { k.box(2 * S - 0.4, 0.16, 0.5, 0x8592aa, 0, 0.06, s * (S - 0.5)); k.box(0.5, 0.16, 2 * S - 0.4, 0x8592aa, s * (S - 0.5), 0.06, 0); }
    for (const s of SD) { const x = s * STANCE * U * 0.6; k.box(10, 0.05, 19, 0xffc62e, x, 0.075, 0).box(9.4, 0.05, 18.4, 0x5a5f74, x, 0.095, 0); for (let i = 0; i < 6; i++) k.box(7.6, 0.04, 1.1, 0x454a60, x, 0.13, -7.2 + i * 2.9); }
    this.site.position.set(SITE.x, 0, SITE.z); const m = k.mesh(this.site, { roughness: 0.9 }); m.castShadow = false; m.userData.noCollide = true;
  }
  // ---------- the saved game ----------
  /** another child plays, or the game was just opened: he is where this child left him */
  load() { if (this.mine) { this.free(); this.k.player.teleport(SITE.x, 0.3, SITE.z - 38, PI); } // the ride belonged to the other child: this one starts on the street
    this.smoke.clear(); this.filming = false; const s = Math.max(this.k.learner()?.p.blocko ?? 0, this.k.used()); this.secs = s >= TIME ? GONE : s; if (s < TIME && s > 0 && this.mode !== 'tower' && this.mode !== 'gone') return; /* he is out there with the friend */ this.guest = false; this.rows.clear(); this.reset(s >= TIME ? 'gone' : s > 0 ? 'stand' : 'tower'); }
  private save(n = this.secs) { const l = this.k.learner(); if (!l) return; l.p.blocko = Math.max(l.p.blocko ?? 0, n); l.save(); this.sinceSave = 0; if (n > this.k.used()) this.k.use(n); }
  /** the family's word: he is there once for everybody */
  used(n: number) { const l = this.k.learner(); if (n <= this.secs && n < TIME) return; if (l && n > (l.p.blocko ?? 0)) { l.p.blocko = n; l.save(); } if (n >= TIME) { if (this.mode !== 'bye' && this.mode !== 'gone' && !this.mine) { this.secs = GONE; this.reset('gone'); } return; } this.secs = n; if (this.mode === 'tower' && n > 0) this.reset('stand'); }

  // ---------- for two ----------
  private send(m: Said) { if (!this.solo) this.k.tell(m); }
  hear(m: Said, from: string, me: string) {
    const what = m[0]; if (what === 'wake') { if (this.mode === 'tower' || (this.mode === 'change' && !this.guest && from < me)) { this.guest = true; if (this.mode === 'tower') { this.solo++; this.wake(true); this.solo--; } } return; }
    if (what === 'bye') { if (this.mode === 'bye' || this.mode === 'gone') return; if (this.mine) { const P = this.k.player, g = V(); this.beside(g); this.free(); P.teleport(g.x + 1.6, g.y, g.z, wrap(this.body.yaw + PI)); } this.goodbye(true); return; }
    if (what === 'pal') { this.palAt = m[1]; return; } if (this.mode === 'bye' || this.mode === 'gone' || this.mode === 'change') return;
    if (what === 'mine') { if (!this.mine || this.rider || from < me) this.yieldTo(); return; }
    if (what === 'row') { const [, t, name, r] = m; if (!this.guest) { const drives = !!this.mine && !this.rider, they = r[11] > 0; if (drives !== they ? drives : name > me) return; if (drives) this.free(); this.yieldTo(); } if (this.mode === 'tower') this.reset('stand'); this.heardT = 0; this.rows.add(t, r); return; }
    if (!this.guest) { if (what === 'gag') { if (this.mode === 'ride' && this.gagT <= 0) this.surprise(); } return; }
    if (what === 'say') { const P = this.k.player.position, b = this.body.pos; if (this.mine || Math.hypot(P.x - b.x, P.z - b.z) < 190) this.tell(m[1], m[2]); } else if (what === 'stomp') this.stomp(V(m[1], m[2], m[3]), m[4]); else if (what === 'gag') { this.gag = m[1]; this.surprise(); } else if (what === 'off') this.blast();
  }
  private yieldTo() { this.guest = true; this.rows.clear(); this.heardT = 0; }
  /** ten times a second while the friend is near, else now and then */
  private report(dt: number) {
    if ((this.tellT -= dt) > 0) return; const p = this.k.pal(), b = this.body; if (!p) { this.tellT = 0.5; this.palAt = ''; return; } const near = !!this.palAt || Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) < 700; this.tellT = !near ? 2 : this.mode === 'stand' && Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) > 260 ? 0.5 : 0.1;
    const s = this.spot; this.k.tell(['row', Math.round(this.k.now()), this.k.learner()?.p.name ?? '', pack(b, [MODES.indexOf(this.mode), this.fly ? 1 : 0, this.secs, this.hand, s.x, s.y, s.z, this.v, this.spin, this.alt, this.jets, this.mine ? 1 : 0])]);
  }
  /** the friend moves him: he stands as their browser says */
  private led(dt: number) {
    this.heardT += dt; const b = this.body, P = this.k.player, r = this.rows.at(this.k.now() - 200);
    if (this.heardT > 3 && (this.heardT > 9 || !this.k.pal() || !this.rows.empty)) { this.over(); return; } if (!r) return;
    const m = MODES[r[0]] as Mode; if (m !== this.mode && m !== 'tower' && m !== 'change' && m !== 'bye' && m !== 'gone') { this.mode = m; this.modeT = 0; }
    this.fly = r[1] > 0; this.secs = Math.max(this.secs, r[2]); this.hand = r[3]; this.spot.set(r[4], r[5], r[6]); this.v = r[7]; this.spin = r[8]; this.alt = r[9]; this.jets = r[10]; unpack(b, r); b.lid = 0; b.k = 1; b.g.visible = true; this.sinceSave += dt; if (this.sinceSave > 12) this.save();
    b.solve(this.t); this.fire(dt); this.shoes(); if (!this.mine) return;
    const flying = this.fly; if (this.kidAt === 'sit') { if (this.mode === 'down') { this.kidAt = 'seat'; this.hopT = 0; this.pal('seat'); } else { this.sit(); this.cheer += ((this.hands.push ? 1 : 0) - this.cheer) * Math.min(1, dt * 8); P.act = { emo: flying || this.hands.push ? 'laugh' : 'happy', cheer: this.cheer }; if (flying) hum('jet', 0.4, 0.8 + this.v * 0.004); const f = this.hands.fire && !this.wasFire; this.wasFire = this.hands.fire; if (f) this.k.tell(['gag', 0]); return; } }
    this.lift(dt);
  }
  /** the friend is gone, or went indoors: from here on this browser moves him */
  private over() {
    this.guest = false; this.rows.clear(); this.palAt = ''; const b = this.body; this.steps.forEach((s, i) => { s.on = false; s.to.copy(b.feet[i].p); }); this.landing = false; this.vy = 0; this.lx = b.pos.x; this.ly = b.pos.y; this.lz = b.pos.z; this.spotOk = this.hand > 0.5; this.tellT = 0;
    if (this.mine) { this.rider = false; this.k.S.hold = this.mine = this.holdOn(); if (this.kidAt === 'sit') { this.kidAt = 'seat'; if (this.mode !== 'home') this.mode = 'ride'; this.modeT = 1; this.k.ui.toast('🤖 Now YOU steer me!', 3); } else if (this.mode === 'stand' || this.mode === 'ride') this.mode = 'up'; } else if (this.mode !== 'stand') this.reset('stand');
  }
  private pal(at: string) { this.k.tell(['pal', at]); }
  /** the friend beside us sits where he is in THIS picture, so nobody slides */
  private seatPal() {
    const p = this.k.pal(), up = this.mode === 'ride' || this.mode === 'home', on = !!p && up && (this.guest ? this.rows.at(this.k.now() - 200)?.[11] === 1 : this.palAt === 'sit'); if (this.placed && (!on || this.placed.name !== p!.name)) { this.placed.put(null); this.placed = null; } this.palX += ((this.palAt || this.rider ? 1 : 0) - this.palX) * 0.05; if (!on || this.placed) { if (this.placed) this.placed.kid = p!.kid; return; }
    const c = V(), q = new THREE.Quaternion(), me = p!; this.placed = me; me.put(() => { const g = me.kid; if (!g) return; this.body.world('chest', c.copy(SEAT).setX(SEAT.x + (this.guest ? -SIDE * this.palX : SIDE))); this.body.turn('chest', q); g.quaternion.copy(q); g.position.copy(c).add(V(0, -0.82, 0).applyQuaternion(q)); });
  }
  private reset(m: Mode) {
    const b = this.body; this.mode = m; this.modeT = 0; this.solo = 0; this.v = this.spin = this.alt = this.vy = this.hand = this.jets = this.squash = this.wave = this.dance = this.gag = 0; this.fly = false; this.spotOk = false; this.told = 0; this.jokeT = 14; b.pos.set(SITE.x, 0, SITE.z); b.yaw = PI; b.hip = HIP; b.lean = b.twist = b.roll = b.sway = b.hipZ = b.headYaw = b.headPitch = 0; b.k = m === 'tower' ? 0 : 1; b.lid = m === 'tower' ? 1 : 0; b.g.scale.setScalar(1); this.plant();
    this.body.g.visible = m !== 'gone'; this.site.visible = m !== 'tower'; this.wall.setEnabled(m === 'tower'); this.shoes(); this.rest(1); this.fires.forEach((f) => f.set(0)); if (m !== 'gone') b.solve(this.t);
  }
  /** both feet on the ground beside each other */
  private plant() { const b = this.body, c = Math.cos(b.yaw), s = Math.sin(b.yaw); SD.forEach((d, i) => { const st = this.steps[i], x = b.pos.x + c * d * STANCE * U, z = b.pos.z - s * d * STANCE * U; st.to.set(x, b.pos.y, z); st.on = false; b.feet[i].p.copy(st.to); b.feet[i].yaw = b.yaw; b.feet[i].pitch = 0; }); }
  /** nobody walks through his boots while he stands there */
  private shoes() { const on = (this.mode === 'stand' || this.mode === 'bye') && this.alt < 1; SD.forEach((_, i) => { const c = this.boots[i], f = this.body.feet[i]; if (c.isEnabled() !== on) c.setEnabled(on); if (!on) return; c.setTranslation(this.a.set(Math.sin(f.yaw) * 2.6 * U, 4.2 * U, Math.cos(f.yaw) * 2.6 * U).add(f.p)); c.setRotation(this.q.setFromAxisAngle(this.b.set(0, 1, 0), f.yaw)); });
    const h = this.palmBox, P = this.k.player.position, lies = this.mode === 'stand' && this.hand >= 1; if (!lies) { if (h.isEnabled()) h.setEnabled(false); } else if (!h.isEnabled() && Math.hypot(P.x - this.spot.x, P.z - this.spot.z) > 10) { h.setTranslation(this.a.copy(this.spot).setY(this.spot.y + 2.6 * U)); h.setRotation(this.q.setFromAxisAngle(this.b.set(0, 1, 0), this.body.yaw)); h.setEnabled(true); } }
  private tell(text: string, secs = 4.5) { if (!this.guest) this.send(['say', text, secs]); void say(text, WHO); this.k.ui.toast(`🤖 ${text}`, secs); this.talkT = Math.min(secs, 1 + text.length * 0.055); }
  /** the child sits on his shoulder, or is on the way there */ get carrying() { return !!this.mine; }
  get here() { return this.mode !== 'gone'; }

  // ---------- the ground ----------
  /** the highest thing at a place, seen from above him */
  private top(x: number, z: number) { const g = this.land(x, z), y0 = g + 70; this.ray.origin = { x, y: y0, z }; const h = this.world.castRay(this.ray, 90, true, this.RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, undefined, this.rb); return h ? y0 - h.timeOfImpact : g; }
  private land(x: number, z: number) { return Math.max(-24, seaFloor(x, z) ?? heightAt(x, z)); }
  private built(x: number, z: number, r: number) { for (const b of this.buildings) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true; return false; }
  /** flat free ground for something this wide and long */
  private flat(x: number, z: number, w: number, l: number, yaw: number, most = 1.6) {
    const c = Math.cos(yaw), s = Math.sin(yaw), at = (u: number, v: number): [number, number] => [x + c * u + s * v, z - s * u + c * v]; for (const [u, v] of [[0, 0], [-w, -l], [w, -l], [-w, l], [w, l], [0, l], [0, -l]]) if (this.built(...at(u, v), 0.3)) return null;
    const y = this.top(x, z); if (y > this.land(x, z) + 1.6) return null; for (const [u, v] of [[-w, -l], [w, -l], [-w, l], [w, l]]) { const h = this.top(...at(u, v)); if (Math.abs(h - y) > most) return null; } return y;
  }
  /** where a foot can go down near a place; never on a house, a train or a fountain when there is any other way */
  private foothold(x: number, z: number, yaw: number, o: THREE.Vector3): boolean {
    for (let r = 0; r <= 21; r += 5.25) { const n = r ? 10 : 1; for (let i = 0; i < n; i++) { const a = yaw + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (TAU / n), X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, y = this.flat(X, Z, 4.6, 8.5, yaw, 5); if (y != null) { o.set(X, y, Z); return true; } } }
    o.set(x, Math.max(this.land(x, z), Math.min(this.top(x, z), this.land(x, z) + 30)), z); return false;
  }
  /** how high his feet have to be here at least; 0 = he can walk */
  private least(x: number, z: number) { let h = 0; for (const b of OVER) if (inBox(x, z, b)) h = Math.max(h, b[4]); if (!h) for (const b of this.buildings) if (b.H > 45 && x > b.x0 - 16 && x < b.x1 + 16 && z > b.z0 - 16 && z < b.z1 + 16) h = Math.max(h, b.H + 12); return h; }
  private never(x: number, z: number) { return x < EDGE.x0 || x > EDGE.x1 || z < EDGE.z0 || z > EDGE.z1 || NEVER.some((b) => inBox(x, z, b)); }
  /** a place for his hand (and the child): free ground on his right side, the nearest to `p` */
  private handSpot(p: THREE.Vector3, o: THREE.Vector3, least = 0) {
    const B = this.body.pos; const list: [number, number, number][] = []; for (const r of [31, 36, 41]) for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU, x = B.x + Math.sin(a) * r, z = B.z + Math.cos(a) * r; list.push([Math.hypot(x - p.x, z - p.z), x, z]); }
    list.sort((a, b) => a[0] - b[0]); for (const [d, x, z] of list) { if (d < least) continue; if (oceanAt(x, z)) continue; const y = this.flat(x, z, 3.6, 3.6, 0, 0.9); if (y != null) { o.set(x, y, z); return true; } } return false;
  }

  // ---------- the button ----------
  private u: Usable = { p: V(), reach: 20, verb: () => 'Ride the giant robot', use: () => this.climb() };
  private u2: Usable = { p: V(), reach: 60, verb: () => `Ride with ${this.k.pal()?.name ?? 'your friend'}`, use: () => this.join() };
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    // the friend is on him already: up on the hand while it lies there, or with a giant hop
    if (this.guest && !this.mine && this.k.foot() && !this.k.S.hold && (this.mode === 'up' || this.mode === 'ride')) { const b = this.body.pos, d = Math.hypot(p.x - b.x, p.z - b.z), ready = this.mode === 'up' ? this.hand > 0.97 : !this.fly && Math.abs(this.v) < 5; if (!ready || d > 58) return null; this.u2.p.copy(p).setY(p.y + 2.3); return { u: this.u2, d: 0.5 }; }
    if (this.mode !== 'stand' || this.hand < 0.97 || !this.k.foot()) return null; const d = Math.hypot(p.x - this.spot.x, p.z - this.spot.z); if (d > 17 || Math.abs(p.y - this.spot.y) > 7) return null; this.u.p.set(p.x + (this.spot.x - p.x) * 0.4, p.y + 2.3, p.z + (this.spot.z - p.z) * 0.4); return { u: this.u, d: 0.5 }; }

  // ---------- waking up ----------
  private wake(told = false) {
    if (!told) this.k.tell(['wake']);
    const kid = this.k.player.position.clone(), film = this.k.foot() && (!told || (this.k.free() && this.k.out() && Math.hypot(kid.x - SITE.x, kid.z - SITE.z) < 150)); this.mode = 'change'; this.modeT = 0; this.wall.setEnabled(false); this.site.visible = true; this.secs = 0.5; this.save(); sfx('whine', { at: V(SITE.x, 20, SITE.z), vol: 1, rate: 0.6 }); this.k.cam.kick(0.2, 1.2); this.k.startle(kid, 60); if (!film) return;
    // the child stands and looks up; whoever stands in the doorway is moved to the sidewalk first
    const dx = kid.x - SITE.x, dz = kid.z - SITE.z; let to: THREE.Vector3 | null = null; if (Math.max(Math.abs(dx), Math.abs(dz)) < 21) { for (let r = 22; r < 34 && !to; r += 3) for (let i = 0; i < 16 && !to; i++) { const a = Math.atan2(dx, dz) + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.35, x = SITE.x + Math.sin(a) * r, z = SITE.z + Math.cos(a) * r, y = this.flat(x, z, 0.8, 0.8, 0, 0.5); if (y != null) to = V(x, y, z); } }
    const P = this.k.player, dir = Math.atan2(-dx, -dz); let moved = false; this.snap = true; this.film({ end: () => { P.act = null; if (this.mode === 'change') this.modeT = Math.max(this.modeT, 14.4); const c = this.k.cam; c.yaw = Math.atan2(P.position.x - SITE.x, P.position.z - SITE.z); c.pitch = 0.06; c.zoom = 1.3; c.snap(P.position, c.yaw); }, step: () => { if (to && !moved && this.modeT > 1.2) { moved = true; P.teleport(to.x, to.y + 0.05, to.z, dir); } P.facing = dir; P.act = this.modeT < 12 ? { emo: 'wow', cheer: this.modeT > 9 ? 0.5 : 0 } : { emo: 'laugh', cheer: 1 }; return this.mode === 'change'; }, shot: () => {
      const m = this.modeT, me = P.mesh.position, c = this.at, e = this.eye, out = Math.atan2(me.x - SITE.x, me.z - SITE.z); // from behind the child up the wall, then far back over the roofs, round to his front
      if (m < 2.6) { const d = 7 + m * 0.8; e.set(me.x + Math.sin(out) * d, me.y + 1.7, me.z + Math.cos(out) * d); c.set(SITE.x, 24 + ss(0.4, 2.6, m) * 62, SITE.z); return { eye: e, at: c, fov: 66 }; }
      const w = ss(2.6, 14, m), a0 = out, a1 = PI - 0.42, a = a0 + wrap(a1 - a0) * w * 0.9, r = 134 + 4 * w, h = 52 + 26 * Math.sin(w * PI) + w * 18; e.set(SITE.x + Math.sin(a) * r, h, SITE.z + Math.cos(a) * r); c.set(SITE.x, 90 - w * 22, SITE.z); return { eye: e, at: c, fov: 64 };
    } });
  }
  /** a film holds the child; Esc goes on to its end */
  /** no buttons on the screen */ filming = false;
  private film(f: { step: () => boolean; shot: () => Film; end: () => void }) { this.filming = true; const h: Hold = { verb: '', step: () => { if (f.step()) return true; if (this.mine === h) this.mine = null; this.filming = false; f.end(); return false; }, off: () => { if (this.mine === h) this.mine = null; this.filming = false; f.end(); }, shot: f.shot }; this.mine = h; this.k.S.hold = h; }

  // ---------- up to his shoulder and down again ----------
  private carry(p: THREE.Vector3, yaw: number) { const P = this.k.player; P.seat = null; P.orient = null; P.carry = { x: p.x, y: p.y, z: p.z, facing: yaw }; }
  private sit() { const P = this.k.player, b = this.body; b.world('chest', this.a.copy(SEAT).setX(SEAT.x + (this.rider ? SIDE : -SIDE * this.palX))); P.carry = null; P.seat = { x: this.a.x, y: this.a.y, z: this.a.z, facing: b.yaw }; P.orient = b.turn('chest', this.q).clone(); }
  private free() { const P = this.k.player; if (this.k.S.hold === this.mine) this.k.S.hold = null; this.mine = null; P.seat = P.carry = null; P.orient = null; P.act = null; P.setSolid(true); this.kidAt = 'none'; if (this.rider) { this.rider = false; this.pal(''); } }
  /** along with the friend, who drives */
  private join() {
    if (!this.guest || this.mine) return; const P = this.k.player; this.rider = true; this.hopT = 0; this.wasFire = true; this.cheer = 0; this.kidAt = this.mode === 'up' && this.hand > 0.9 ? 'ground' : 'leap up'; this.hopFrom.copy(P.position); P.setSolid(false); this.snap = true; this.pal('on'); sfx('whistle', { vol: 0.6 }); void say('Wait for me! I am coming too!', { pitch: 1.5 }); if (this.kidAt === 'leap up') sfx('boing', { vol: 0.9 });
    const self = this, h: Hold = { get verb() { return self.kidAt === 'sit' && self.mode === 'ride' ? 'Get off' : ''; }, how: 'along', lift: 1.9, step: (dt, _x, _y, push, fire) => { this.hands.push = push; this.hands.fire = !!fire; this.tick(dt); return this.mine === h; }, shot: () => this.shot(), off: () => {
      if (this.mine !== h) return; if (this.kidAt !== 'sit' || this.mode !== 'ride') { this.k.S.hold = h; return; } const at = P.mesh.position.clone(), yaw = this.body.yaw, v = Math.max(0, this.v); this.free(); at.x += -Math.cos(yaw) * 9; at.z += Math.sin(yaw) * 9; at.y += 2; this.k.chute(at, yaw, v); this.k.cam.snap(at, yaw + PI); } };
    this.mine = h; this.k.S.hold = h;
  }
  climb() {
    if (this.mode !== 'stand') return; if (this.guest) { this.over(); this.mode = 'stand'; this.k.tell(['mine']); } this.rider = false; this.waitT = WAIT; const P = this.k.player; if (this.secs < 1) { this.secs = 1; this.save(); } this.mode = 'up'; this.modeT = 0; this.hopT = 0; this.kidAt = 'ground'; this.hopFrom.copy(P.position); this.openWay(); P.setSolid(false); this.snap = true; sfx('whistle', { vol: 0.6 }); this.tell(this.together() ? 'Room for two! Hop on, both of you!' : this.secs < 3 ? 'Going up! Hold on tight, little friend!' : 'Welcome back! Up we go!', 3.5);
    this.mine = this.k.S.hold = this.holdOn();
  }
  /** the friend stands near and could come along */
  private together() { const p = this.k.pal(), b = this.body.pos; return !!p && p.foot && Math.hypot(p.pos.x - b.x, p.pos.z - b.z) < 75; }
  private holdOn(): Hold {
    const self = this, h: Hold = { get verb() { return self.mode === 'ride' && !self.fly && self.alt < 1 && Math.abs(self.v) < 6 && self.modeT > 1.5 ? 'Climb down' : ''; }, get how() { return self.mode === 'ride' ? 'blocko' : undefined; }, lift: 1.9,
      step: (dt, x, y, push, fire) => { this.hands.x = x; this.hands.y = y; this.hands.push = push; this.hands.fire = !!fire; this.tick(dt); return this.mine === h; }, off: () => { if (this.mine !== h) return; this.k.S.hold = h; /* he never drops the child: Esc and E ask him to put them down */ this.down(); }, shot: () => this.shot() };
    return h;
  }
  private down() {
    if (this.mode === 'up') { this.mode = 'down'; this.modeT = 0; this.hopT = 0; this.hopFrom.copy(this.k.player.mesh.position); return; } if (this.mode !== 'ride') return; if (this.fly || this.alt > 1) { this.tell('Let go of everything, then I will land first!', 2.5); return; }
    if (this.handSpot(this.a.copy(this.k.player.mesh.position), this.spot)) { this.mode = 'down'; this.modeT = 0; this.tell('Going down! Watch your step.', 2.5); } else this.tell('No room for my hand here. Let us walk on a little.', 3);
  }
  /** where the child stands on the open hand */ private palm(o: THREE.Vector3) { return this.body.world('hand0', o.copy(PALM)); }
  /** the child on the way up or down; `on` = 0 on the ground .. on the hand .. on the shoulder */
  private lift(dt: number) {
    const P = this.k.player, up = this.mode === 'up', yaw = this.body.yaw, two = this.rider || !!this.palAt, p = this.palm(this.a).clone(), X = this.rider ? 1.2 : two ? -1.2 : 0; p.x -= Math.cos(yaw) * X; p.z += Math.sin(yaw) * X; this.hopT += dt; const arc = (from: THREE.Vector3, to: THREE.Vector3, secs: number, high: number) => { const u = Math.min(1, this.hopT / secs); this.carry(this.b.copy(from).lerp(to, u).setY(from.y + (to.y - from.y) * u + Math.sin(u * PI) * high), u < 1 ? Math.atan2(to.x - from.x, to.z - from.z) : yaw); P.act = { emo: 'laugh', cheer: Math.sin(u * PI) }; return u >= 1; };
    const next = (w: string) => { if (this.rider) this.pal(w); this.kidAt = w; this.hopT = 0; this.hopFrom.copy(P.mesh.position); };
    if (this.kidAt === 'leap up') { const to = this.body.world('chest', this.b.copy(SEAT).setX(SEAT.x + SIDE)).clone(); to.y -= 0.8; if (arc(this.hopFrom, to, 1.8, 14)) { P.act = null; next('sit'); sfx('land', { vol: 0.5 }); } return; }
    if (this.rider && !up && this.mode !== 'down') { if (this.kidAt !== 'seat') { this.kidAt = 'leap up'; this.hopT = 0; this.hopFrom.copy(P.mesh.position); return; } }
    if (this.kidAt === 'ground') { if (up || (this.rider && this.mode !== 'down')) { if (arc(this.hopFrom, p, 1, 3.5)) { next('hand'); sfx('land', { vol: 0.5 }); } } else { const yb = this.body.yaw, g = this.off; if (this.hopT <= dt) { this.beside(g); if (this.rider) { g.x += 1.6; } } if (arc(this.hopFrom, g, 1.1, 2.2)) { this.free(); P.teleport(g.x, g.y, g.z, wrap(yb + PI)); this.k.cam.snap(P.position, yb); this.k.cam.pitch = 0.2; if (this.guest) return; this.away = false; this.mode = 'stand'; this.modeT = 0; this.save(); if (this.secs >= TIME) this.goodbye(); } } return; }
    if (this.kidAt === 'hand') { this.carry(p, yaw); P.act = { emo: 'laugh', cheer: up && this.hopT < 1.5 ? 0.6 : 0.15 }; if (up && !this.guest && this.hand >= 1 && this.waitT > 0) { this.waitT -= dt; if (this.palAt === 'hand') this.waitT = 0; else if (this.palAt ? this.waitT < 0.1 : this.together()) { if (this.palAt) this.waitT = 0.3; if (this.hands.push && this.hopT > 1) this.waitT = 0; return; } else this.waitT = 0; }
      const want = up ? 0 : 1; if (!this.guest) this.hand += clamp(want - this.hand, -dt / 4.2, dt / 4.2); if (this.hopT > 0.5) hum('motor', 0.35, 0.7 + (1 - this.hand) * 0.3); if (this.hand === want && this.hopT > 0.6) next(up ? 'seat' : 'ground'); return; }
    if (this.kidAt === 'seat') { this.body.world('chest', this.b.copy(SEAT)); const to = this.b.clone(); if (up) { to.y -= 0.8; if (arc(this.hopFrom, to, 0.8, 1.6)) { if (this.rider) { next('sit'); this.sit(); P.act = null; this.k.cam.zoom = 1; this.k.cam.manualT = 9; return; } this.sit(); P.act = null; this.mode = 'ride'; this.modeT = 0; this.k.cam.zoom = 1; this.k.cam.manualT = 9; if (this.told < 1) { this.told = 1; this.solo++; this.tell('Now YOU steer me! Walk! And hold the jump button to fly!', 5); this.solo--; } } } else { if (this.hand > 0 && !this.guest) this.hand = Math.max(0, this.hand - dt / 1.2); this.sit(); if (this.hopT > 1.2 && (!this.guest || this.hand < 0.05)) next('leap'); } return; }
    if (this.kidAt === 'leap') { if (arc(this.hopFrom, p, 0.8, 1.6)) next('hand'); return; } if (!up) next('seat');
  }

  private off = V();
  /** free ground beside the open hand: past the finger tips, or next to the palm */
  private beside(o: THREE.Vector3) { const y = this.body.yaw, s = this.spot; for (const [a, r] of [[0, 15.5], [-PI / 2, 9.5], [PI / 2, 9.5], [-0.8, 16], [0.8, 16], [-PI / 2, 12], [PI, 15]]) { const x = s.x + Math.sin(y + a) * r, z = s.z + Math.cos(y + a) * r, h = this.top(x, z); if (!this.built(x, z, 0.6) && !oceanAt(x, z) && Math.abs(h - s.y) < 1.6) { o.set(x, h + 0.05, z); return; } } o.copy(s).setY(s.y + 5.4 * U); }

  // ---------- goodbye ----------
  private goodbye(told = false) {
    if (!told) this.k.tell(['bye']); this.guest = false; this.solo = 1; this.palAt = ''; this.byeY = this.body.pos.y; this.mode = 'bye'; this.modeT = 0; this.secs = GONE; this.save(); this.vy = 0; const P = this.k.player, me = P.position, near = this.k.out() && this.k.foot() && !this.k.S.hold && Math.hypot(me.x - this.body.pos.x, me.z - this.body.pos.z) < 170; if (!near) { this.tell('Goodbye, little friend! I am flying home!', 5); return; }
    this.tell('My five minutes are over. Now I fly home to my star.', 5); this.snap = true; const dir = Math.atan2(this.body.pos.x - me.x, this.body.pos.z - me.z), sn = Math.sin(dir), cs = Math.cos(dir), UP = 2.9; // over the railings of the bridges
    const room = (side: number) => { const w = V(-sn * 12 + cs * side, UP - 1.5, -cs * 12 - sn * side).normalize(); return this.k.cam.probe?.(V(me.x, me.y + 1.5, me.z), w, 13) ?? 13; }, left = room(2.5), right = room(-2.5), side = left >= right ? 2.5 : -2.5, back = Math.max(4, Math.min(12, Math.max(left, right) - 1));
    this.film({ end: () => { P.act = null; if (this.mode === 'bye') this.modeT = Math.max(this.modeT, 11); }, step: () => { P.facing = dir; P.act = { emo: this.modeT < 9 ? 'happy' : 'wow', cheer: this.modeT > 5 ? 0.9 : 0.2 }; return this.mode === 'bye' && this.modeT < 24; }, shot: () => {
      const m = this.modeT, h = this.body.world('chest', this.a.set(0, 24, 0)), e = this.eye, c = this.at, k = ss(9.8, 13.5, m), d = back * (1 - k * 0.35); // the small child and the whole giant in one picture, then after him into the sky
      e.set(me.x - sn * d + cs * side, me.y + UP, me.z - cs * d - sn * side); const y = me.y + (h.y - me.y) * (0.38 + 0.62 * k); if (this.snap) { c.set(h.x, y, h.z); this.snap = false; } c.lerp(this.b.set(h.x, y, h.z), 0.12); return { eye: e, at: c, fov: 88 - k * 18 - ss(13, 19, m) * 30 }; } });
  }
  private bye(dt: number) {
    const m = this.modeT, b = this.body, was = m - dt, hit = (s: number) => was < s && m >= s; this.hand = Math.max(0, this.hand - dt); this.wave = m > 1.5 && m < 8 ? 1 : 0; if (m < 8) { const P = this.k.player.position; this.v = 0; this.spin = clamp(wrap(Math.atan2(P.x - b.pos.x, P.z - b.pos.z) - b.yaw) * 1.4, -0.7, 0.7); b.yaw = wrap(b.yaw + this.spin * dt); }
    if (hit(5)) this.tell('Thank you for riding with me. I will never forget you. Goodbye, little friend!', 5.5); if (hit(9)) { sfx('jet', { at: b.pos, vol: 1, near: 90 }); this.k.startle(b.pos, 60); }
    if (m > 9) { this.jets = Math.min(1.5, this.jets + dt * 0.9); if (m > 10.2) { this.vy = Math.min(150, this.vy + dt * (5 + this.alt * 0.28)); this.alt += this.vy * dt; } } else b.hip += (HIP - (m > 8 ? 9 : 0) - b.hip) * Math.min(1, dt * 4);
    if (this.alt > 1500 || m > 26) { b.world('chest', this.a.set(0, 20, 0)); for (let i = 0; i < 3; i++) this.k.sp.burst(this.a, 26, [0xffffff, 0xfff3b0, 0x9ff4ff], 60, 14, 0); sfx('shimmer', { vol: 1 }); this.solo = 0; this.reset('gone'); this.group.visible = true; this.k.ui.toast('⭐', 3); const l = this.k.learner(); if (l && !l.p.found?.includes('blocko')) { (l.p.found ??= []).push('blocko'); l.save(); } this.k.pay(10); }
  }

  // ---------- walking and flying ----------
  private walk(dt: number, x: number, y: number, jump: boolean) {
    const b = this.body, fwd = clamp(y, -0.5, 1), F = this.a; this.landT = Math.max(0, this.landT - dt);
    const goal = this.fly ? 62 : 25; this.v += (fwd * goal - this.v) * Math.min(1, dt * (this.fly ? 0.9 : 1.1)); this.spin += (-x * (this.fly ? 0.75 : 0.62) - this.spin) * Math.min(1, dt * 3); b.yaw = wrap(b.yaw + this.spin * dt); F.set(Math.sin(b.yaw), 0, Math.cos(b.yaw));
    const nx = b.pos.x + F.x * this.v * dt, nz = b.pos.z + F.z * this.v * dt, ahead = 24 * Math.sign(this.v), ax = nx + F.x * ahead, az = nz + F.z * ahead, need = this.least(nx, nz), needA = Math.max(need, this.least(ax, az)); let go = true;
    if (this.never(nx, nz) && !this.never(b.pos.x, b.pos.z)) { go = false; this.v *= 1 - Math.min(1, dt * 6); if (Math.abs(y) > 0.4 && this.landT <= 0) { this.landT = 6; this.tell('That is as far as I can go. Let us turn round!', 3); } }
    if (!this.fly) {
      if (needA && !this.least(b.pos.x, b.pos.z)) { go = false; this.v *= 1 - Math.min(1, dt * 5); this.pushT = Math.abs(y) > 0.4 ? this.pushT + dt : 0; if (this.pushT > 0.35) this.takeOff('Up and over!'); } else this.pushT = 0;
      if (jump) this.takeOff();
    } else {
      this.flew += dt; const ground = this.land(b.pos.x, b.pos.z), floor = Math.max(ground, oceanAt(b.pos.x, b.pos.z) ? 0 : -99), low = Math.max(floor + 26, needA), cur = b.pos.y; let want = jump ? 38 : cur > low + 60 ? -30 : cur > low ? -18 : 0; if (cur < low) want = Math.max(want, clamp((low - cur) * 1.2, 0, needA ? 90 : 45)); if (cur > 520) want = Math.min(want, 0);
      if (needA && cur < needA - 6 && !(need && cur < need - 6)) { this.v *= 1 - Math.min(1, dt * 3); if (cur < needA - 30) go = false; } // first up, then over the roofs
      if (!jump && Math.abs(y) < 0.15 && Math.abs(this.v) < 14 && !need && this.flew > 1.2 && (this.mode !== 'home' || this.homeLand)) { if (this.landing || (this.landWait -= dt) <= 0) { if (this.landing || this.canLand()) { this.landing = true; this.v *= 1 - Math.min(1, dt * 3); const to = Math.min(this.steps[0].to.y, this.steps[1].to.y); want = -clamp((cur - to) * 1.1, 3, 45); if (cur - to < 0.7) { this.touch(); go = false; want = 0; } } else this.landWait = 0.5; } } else this.landing = false;
      this.vy += (want - this.vy) * Math.min(1, dt * 3); if (this.fly) { b.pos.y += this.vy * dt; this.alt = Math.max(2, b.pos.y - ground); }
    }
    if (go) { b.pos.x = nx; b.pos.z = nz; }
  }
  private homeLand = false; private landing = false; private landWait = 0;
  private takeOff(text = '') { this.fly = true; this.landing = false; this.flew = 0; this.vy = 6; this.pushT = 0; sfx('jet', { vol: 0.9 }); this.k.cam.kick(0.12, 0.6); if (text) this.tell(text, 1.6); this.send(['off']); this.blast(false); }
  private blast(sound = true) { if (sound) sfx('jet', { at: this.body.pos, vol: 0.9, near: 90 }); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; this.smoke.add(this.a.set(this.body.pos.x + Math.sin(a) * 12, this.body.pos.y + 3, this.body.pos.z + Math.cos(a) * 12), this.b.set(Math.sin(a) * 22, 3, Math.cos(a) * 22), 9, 2.4); } }
  private canLand() { const b = this.body, c = Math.cos(b.yaw), s = Math.sin(b.yaw); if (this.least(b.pos.x, b.pos.z) || this.never(b.pos.x, b.pos.z)) return false; const p = [V(), V()]; for (const i of [0, 1]) if (!this.foothold(b.pos.x + c * SD[i] * STANCE * U, b.pos.z - s * SD[i] * STANCE * U, b.yaw, p[i])) return false; if (p[0].distanceTo(p[1]) < 14 || Math.abs(p[0].y - p[1].y) > 30) return false; p.forEach((q, i) => { this.steps[i].to.copy(q); this.steps[i].on = false; }); return true; }
  private touch() { const b = this.body; this.fly = this.landing = false; this.vy = this.alt = 0; this.v = 0; b.pos.y = Math.min(this.steps[0].to.y, this.steps[1].to.y); SD.forEach((_, i) => { b.feet[i].p.copy(this.steps[i].to); b.feet[i].yaw = b.yaw; b.feet[i].pitch = 0; this.stomp(this.steps[i].to, 1.6); }); this.squash = 1; }
  /** a foot comes down */
  private stomp(p: THREE.Vector3, k = 1) {
    if (!this.guest) this.send(['stomp', Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.z * 10) / 10, k]);
    const eye = this.k.player.mesh.position, near = this.mine ? 1 : clamp(1 - Math.hypot(eye.x - p.x, eye.z - p.z) / 150, 0, 1); sfx('boom', { at: p, vol: 0.75 * k, rate: 0.55, near: 80 }); if (near > 0.02) this.k.cam.kick((this.mine ? 0.05 : 0.2) * near * k, 0.3); const wet = oceanAt(p.x, p.z);
    if (wet) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; this.k.fx.splash(this.a.set(p.x + Math.sin(a) * 9, 0, p.z + Math.cos(a) * 9), -1.2, 1.4, false, 7); } this.k.sp.burst(this.a.set(p.x, 0, p.z), 26, [0xffffff, 0xbfe9ff], 16, 0.9, -16); } else for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + Math.random(); this.smoke.add(this.a.set(p.x + Math.sin(a) * 9, p.y + 1, p.z + Math.cos(a) * 11), this.b.set(Math.sin(a) * 9 * k, 1.4, Math.cos(a) * 9 * k), 4.4 * k, 1.3); }
    this.k.startle(p, 24);
  }
  /** the feet: one goes when the other stands */
  private gait(dt: number) {
    const b = this.body, c = Math.cos(b.yaw), s = Math.sin(b.yaw), busy = this.steps.some((q) => q.on), v = this.v, pace = Math.abs(v) > 1.5;
    if (!busy) {
      let w = -1, e = 0; const rel = SD.map((d, i) => { const f = b.feet[i].p, ix = b.pos.x + c * d * STANCE * U, iz = b.pos.z - s * d * STANCE * U; const dx = f.x - ix, dz = f.z - iz, turned = Math.abs(wrap(b.feet[i].yaw - b.yaw)) * 14; return { far: Math.hypot(dx, dz) + turned, on: (dx * s + dz * c) * Math.sign(v) }; }); if (pace) w = rel[0].on < rel[1].on ? 0 : 1; else { w = rel[0].far > rel[1].far ? 0 : 1; e = 6; }
      if (rel[w].far > (pace ? 2 : e)) { const q = this.steps[w], dur = pace ? clamp(1.18 - Math.abs(v) * 0.008, 0.8, 1.2) : 0.75, lead = v * dur * 1.5, yaw = b.yaw + this.spin * dur, tx = b.pos.x + s * lead + c * SD[w] * STANCE * U, tz = b.pos.z + c * lead - s * SD[w] * STANCE * U; q.from.copy(b.feet[w].p); this.foothold(tx, tz, yaw, q.to); if (!pace && q.to.distanceTo(q.from) < 3 && rel[w].far < 9) { b.feet[w].yaw += wrap(b.yaw - b.feet[w].yaw) * Math.min(1, dt * 3); return; } q.y0 = b.feet[w].yaw; q.y1 = yaw; q.t = 0; q.dur = dur; q.on = true; let hi = 5; for (let i = 1; i < 4; i++) { const u = i / 4, x = q.from.x + (q.to.x - q.from.x) * u, z = q.from.z + (q.to.z - q.from.z) * u; hi = Math.max(hi, this.top(x, z) - Math.max(q.from.y, q.to.y) + 2); } q.high = Math.min(hi, 36); hum('motor', 0.2, 0.6); }
    }
    this.steps.forEach((q, i) => { if (!q.on) return; q.t += dt / q.dur; const u = Math.min(1, q.t), w = ss(0, 1, u), f = b.feet[i]; f.p.lerpVectors(q.from, q.to, w); f.p.y = q.from.y + (q.to.y - q.from.y) * ss(0.2, 0.8, u) + Math.sin(PI * Math.min(1, u * 1.04)) ** 0.8 * q.high; f.yaw = q.y0 + wrap(q.y1 - q.y0) * w; f.pitch = (Math.sin(u * TAU) > 0 ? 0.42 : 0.22) * Math.sin(u * TAU) * (pace ? 1 : 0.4); if (u >= 1) { q.on = false; f.p.copy(q.to); f.pitch = 0; this.stomp(q.to, pace ? 1 : 0.6); } });
    // the hips: as high as both legs allow
    const mean = (b.feet[0].p.y + b.feet[1].p.y) / 2, base = Math.min(this.steps[0].on ? this.steps[0].to.y : b.feet[0].p.y, this.steps[1].on ? this.steps[1].to.y : b.feet[1].p.y); void mean; b.pos.y += (base - b.pos.y) * Math.min(1, dt * 3.2); let most = HIP; SD.forEach((d, i) => { if (this.steps[i].on) return; const f = b.feet[i].p, hx = b.pos.x + c * d * 8 * U - f.x, hz = b.pos.z - s * d * 8 * U - f.z, h2 = (hx * hx + hz * hz) / U / U, l = (THIGH + SHIN) * 0.985; most = Math.min(most, (f.y - b.pos.y) / U + ANKLE + 2.4 + Math.sqrt(Math.max(200, l * l - h2))); }); return most;
  }
  private rest(k: number) { this.body.arms.forEach((a, i) => { a.to.lerp(this.a.set(SD[i] * 4, -36, 6), k); a.flat += (0 - a.flat) * k; a.rod += (0 - a.rod) * k; a.grip += (0.35 - a.grip) * k; }); }

  // ---------- 60 times a second ----------
  private tick(dt: number) {
    const b = this.body, k = this.k, t = (this.t += dt), near = this.nearest(), kid = near; this.modeT += dt; this.talkT = Math.max(0, this.talkT - dt); this.squash = Math.max(0, this.squash - dt * 1.1); this.wave = Math.max(0, this.wave - dt * 0.5); this.dance = Math.max(0, this.dance - dt); b.talk = this.talkT > 0 ? 1 : 0; const M = this.mode; if (M === 'gone') return; if ((this.syncT -= dt) < 0) { this.syncT = 5; if (this.secs > this.k.used()) this.k.use(this.secs); }
    if (M === 'tower') { this.sleep(dt, k.player.position); return; } if (M === 'change') { this.solo++; this.change(dt); this.solo--; return; } if (this.guest && M !== 'bye') { this.led(dt); return; } if (M !== 'bye') this.report(dt);
    if (this.secs >= 1 && this.secs < TIME && k.out()) { this.secs += dt; this.sinceSave += dt; if (this.sinceSave > 12) this.save(); const left = TIME - this.secs; if (left < 60 && this.told < 2) { this.told = 2; this.tell('One more minute, little friend. Then I have to fly home.', 5); } if (left < 12 && this.told < 3) { this.told = 3; this.tell('Almost time to say goodbye!', 3); } }
    let hip = HIP, x = 0, y = 0, jump = false; const H = this.hands, riding = M === 'ride';
    if (riding) {
      x = H.x; y = H.y; jump = H.push && this.modeT > 0.8; const f = H.fire && !this.wasFire; this.wasFire = H.fire; if (f && this.gagT <= 0) this.surprise(); this.gagT -= dt; this.jokeT -= dt; if (this.jokeT < 0 && !this.talkT) { this.jokeT = 24; this.tell(JOKES[this.joke++ % JOKES.length], 4); }
      if (this.secs >= TIME) { this.mode = 'home'; this.modeT = 0; this.went = false; this.tell('Time to go home. I will put you down gently.', 3.5); }
    } else if (M === 'home') { const w = this.homeward(); x = w.x; y = w.y; jump = w.jump; }
    if (M === 'stand' && this.secs >= TIME && this.secs < GONE && k.out()) { this.goodbye(); return; }
    if (M === 'stand') this.wait(dt, kid); else if (M === 'bye') { this.bye(dt); if ((this.mode as Mode) === 'gone') return; }
    if (M === 'stand' || M === 'up' || M === 'down') this.turnTo(dt); else if (M !== 'bye') { this.walk(dt, x, y, jump); if (this.hand > 0) this.hand = Math.max(0, this.hand - dt / 2); }
    // the body follows the feet, or hangs in the air
    const air = this.fly || (M === 'bye' && this.alt > 0.5); if (M === 'bye') b.pos.y = this.byeY + this.alt; else this.byeY = b.pos.y; this.jets += ((air ? (jump || M === 'bye' ? 1.15 : 0.75) : 0) - this.jets) * Math.min(1, dt * 4); if (M === 'bye' && this.modeT > 9) this.jets = Math.max(this.jets, 0.6);
    if (air) { const sp = clamp(this.v / 62, -0.4, 1); SD.forEach((d, i) => { const f = b.feet[i], c = Math.cos(b.yaw), s = Math.sin(b.yaw), back = -sp * 36 - 2 + Math.sin(t * 1.7 + i * 2) * 1.5, side = d * (STANCE - 2), g = this.landing ? ss(26, 3, b.pos.y - Math.min(this.steps[0].to.y, this.steps[1].to.y)) : 0; this.a.set(b.pos.x + (c * side + s * back) * U, b.pos.y + (sp * 13 + (i ? 3 : 0)) * U, b.pos.z + (-s * side + c * back) * U); if (g) this.a.lerp(this.steps[i].to, g); f.p.lerp(this.a, Math.min(1, dt * 7)); f.p.x += b.pos.x - this.lx; f.p.z += b.pos.z - this.lz; f.p.y += b.pos.y - this.ly; f.yaw += wrap(b.yaw - f.yaw) * Math.min(1, dt * 6); f.pitch += (sp * 0.9 * (1 - g) + 0.25 * (1 - g) - f.pitch) * Math.min(1, dt * 5); }); }
    else if (M !== 'bye' || this.modeT < 9) hip = this.gait(dt) ?? hip;
    this.lx = b.pos.x; this.ly = b.pos.y; this.lz = b.pos.z; this.pose(dt, hip, air); b.solve(t); this.fire(dt); this.shoes();
    if (this.mode === 'up' || this.mode === 'down') this.lift(dt); else if (this.mode === 'ride' || this.mode === 'home') { this.sit(); const P = k.player; P.act = { emo: this.gag || air || this.squash > 0.4 ? 'laugh' : 'happy' }; if (air) hum('jet', 0.4, 0.8 + this.v * 0.004); }
  }
  /** the child who is nearer to him: his hand goes to them */ private nearest() { const p = this.k.player.position, q = this.k.pal(), b = this.body.pos; return q && this.mode === 'stand' && q.foot && Math.hypot(q.pos.x - b.x, q.pos.z - b.z) < Math.hypot(p.x - b.x, p.z - b.z) ? q.pos : p; }
  private lx = SITE.x; private ly = 0; private lz = SITE.z; private byeY = 0;
  /** asleep, but one eye opens when somebody walks about down there */
  private sleep(dt: number, kid: THREE.Vector3) {
    const b = this.body, d = Math.hypot(kid.x - SITE.x, kid.z - SITE.z); if (d > 420) return; this.lookT -= dt; if (d < 130 && this.lookT < 0) { this.lookT = 7 + Math.random() * 5; this.peek = 2.2; } this.peek = Math.max(0, this.peek - dt); const o = this.peek > 0 ? ss(2.2, 1.9, this.peek) * ss(0, 0.3, this.peek) : 0; b.lid = 1 - o * 0.55; b.look.set(Math.sin(this.peek * 3), -0.9, 0); b.solve(this.t);
    if (d < 46 && kid.y < 60 && this.k.learner() && this.k.free()) this.wake();
  }
  private change(dt: number) {
    const b = this.body, m = this.modeT, was = m - dt, hit = (s: number) => was < s && m >= s; b.k = clamp((m - 1.6) / 11, 0, 1); const quake = m < 2.2 ? Math.min(1, m) : 0; b.pos.x = SITE.x + Math.sin(m * 47) * 0.14 * quake; b.pos.z = SITE.z + Math.sin(m * 53) * 0.14 * quake; b.lid = m < 11.2 ? 1 : 1 - ss(11.2, 11.7, m) * (m > 11.95 && m < 12.1 ? 0.3 : 1); b.look.set(0, m < 13 ? 0 : -0.5, 0);
    if (m < 12) hum('motor', 0.8, 0.45 + b.k * 0.3); if (hit(0.3)) this.tell('Hmmm? Who is tickling my toes?', 3); if (hit(1.6)) for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; this.smoke.add(this.a.set(SITE.x + Math.sin(a) * 17, 1.5, SITE.z + Math.cos(a) * 17), this.b.set(Math.sin(a) * 9, 2, Math.cos(a) * 9), 6, 3); }
    const flex = ss(12, 12.6, m) * (1 - ss(13.8, 14.6, m)); this.rest(Math.min(1, dt * 4)); b.arms.forEach((a, i) => { a.to.lerp(this.a.set(SD[i] * 17, 15, 9), flex * Math.min(1, dt * 7)); a.grip += (0.95 * flex) * Math.min(1, dt * 6); }); b.hip = HIP - 3 * Math.sin(ss(11, 12.4, m) * PI); if (hit(12.3)) { sfx('bighonk', { at: b.pos, vol: 1, rate: 0.7, near: 90 }); this.k.cam.kick(0.2, 0.7); for (let i = 0; i < 4; i++) this.k.sp.firework(V(SITE.x + (i - 1.5) * 34, 138 + (i % 2) * 14, SITE.z - 10)); this.tell('Good morning! I am BLOCKO! I am a big friend. Do you want a ride?', 6); }
    b.solve(this.t); this.fire(dt); if (m >= 15) { this.mode = 'stand'; this.modeT = 0; this.heardT = 0; this.rows.clear(); this.lx = b.pos.x = SITE.x; this.lz = b.pos.z = SITE.z; this.plant(); this.shoes(); }
  }
  /** he stands and waits, with his hand on the ground for a child near him */
  private wait(dt: number, kid: THREE.Vector3) {
    const d = Math.hypot(kid.x - this.body.pos.x, kid.z - this.body.pos.z), near = d < 100 && this.k.out(); this.lookT -= dt; if (near && this.lookT < 0) { this.lookT = 2; if (!this.spotOk || Math.hypot(kid.x - this.spot.x, kid.z - this.spot.z) > 19) { const s = this.a.clone(); if (this.handSpot(kid, s, 11.5) && (!this.spotOk || s.distanceTo(this.spot) > 6)) { this.next = s.clone(); this.spotOk = true; } } }
    if (this.next) { if (this.hand > 0.02) this.hand = Math.max(0, this.hand - dt / 1.8); else { this.spot.copy(this.next); this.next = null; } } else if (near && this.spotOk && this.facing) this.hand = Math.min(1, this.hand + dt / 2.6); else if (!near) { this.hand = Math.max(0, this.hand - dt / 2.6); if (d < 260 && Math.random() < dt * 0.1) this.wave = 3; }
    if (near && this.hand >= 1 && this.modeT > 1 && (this.away || this.callT < 0) && !this.talkT) { this.away = false; this.callT = 28; this.tell(this.secs < 1 ? 'Hop on my hand! I will carry you.' : 'Hop on again! We still have time.', 3.5); } this.callT -= dt;
  }
  private next: THREE.Vector3 | null = null; private callT = 0; private facing = false;
  /** he turns so that the place for his hand is under his right shoulder */
  private turnTo(dt: number) { const b = this.body; if (this.mode === 'up' && this.kidAt !== 'ground' && this.hand < 0.55) { const e = wrap(this.open - b.yaw); this.spin = clamp(e * 1.4, -0.7, 0.7); b.yaw = wrap(b.yaw + this.spin * dt); return; } if (this.mode === 'stand' && !this.spotOk && !this.next) { this.facing = false; this.spin = 0; this.v = 0; return; } const p = this.next ?? this.spot, dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = Math.hypot(dx, dz), lx = 25 * U, lz = Math.sqrt(Math.max(20, d * d - lx * lx)), want = Math.atan2(dx, dz) + Math.atan2(lx, lz), e = wrap(want - b.yaw); this.v = 0; this.spin = clamp(e * 1.4, -0.7, 0.7); b.yaw = wrap(b.yaw + this.spin * dt); this.facing = Math.abs(e) < 0.06; }
  private open = 0; private went = false;
  /** the way he can walk furthest */
  private openWay() { const p = this.body.pos; let best = -1e9; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; let n = 0; for (let r = 15; r <= 240; r += 15) { const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (this.least(x, z) || this.never(x, z)) break; n++; } n -= Math.abs(wrap(a - this.body.yaw)) * 0.6; if (n > best) { best = n; this.open = a; } } }
  /** the ride is over and he is somewhere in the sky or the sea: back to dry land */
  private homeward() {
    const b = this.body, p = b.pos; if (!this.fly) { if (this.handSpot(this.a.copy(this.k.player.mesh.position), this.spot)) { this.mode = 'down'; this.modeT = 0; return { x: 0, y: 0, jump: false }; } if (this.modeT > 1) this.takeOff('I will fly you back!'); return { x: 0, y: 0, jump: true }; }
    this.homeLand = !oceanAt(p.x, p.z) && !this.least(p.x, p.z) && (this.modeT < 9 && !this.went || Math.hypot(SITE.x - p.x, SITE.z - p.z) < 18); if (this.landing || (this.homeLand && !this.went)) return { x: 0, y: 0, jump: false }; this.went = true; const dx = SITE.x - p.x, dz = SITE.z - p.z, d = Math.hypot(dx, dz); if (d < 16 || this.modeT > 70) { if (this.modeT > 40) { p.set(SITE.x, p.y, SITE.z); } this.v *= 0.94; return { x: 0, y: 0, jump: false }; }
    const e = wrap(Math.atan2(dx, dz) - b.yaw), go = Math.abs(e) < 0.6; if (go) { const boost = Math.min(d * 0.35, 150) / 62; this.v = Math.max(this.v, this.v + (boost * 62 - this.v) * 0.02); } return { x: clamp(-e * 2.5, -1, 1), y: go ? clamp(d / 60, 0.2, 1) : 0, jump: false };
  }
  /** F: a different one each time */
  private surprise() {
    if (!this.guest) this.send(['gag', this.gag]); this.solo++; this.gagT = 3.2; const n = this.gag++ % 4, p = this.k.player.mesh.position, f = this.body.yaw; if (n === 0) { this.wave = 3; this.tell('HELLO, EVERYBODY!', 2.5); sfx('bighonk', { vol: 1, rate: 0.7 }); this.k.startle(this.body.pos, 90); }
    else if (n === 1) { this.tell('Fireworks!', 2); for (let i = 0; i < 6; i++) this.k.sp.firework(V(p.x + Math.sin(f + (i - 2.5) * 0.34) * (34 + (i % 2) * 12), p.y + 8 + (i % 3) * 7, p.z + Math.cos(f + (i - 2.5) * 0.34) * (34 + (i % 2) * 12))); } else if (n === 2) { this.dance = 5; this.tell(this.fly ? 'Wiggle, wiggle!' : 'Robot dance!', 2); sfx('win', { vol: 0.8 }); } else { this.tell('Candy rain!', 2); this.k.sp.rain(p.clone().add(this.a.set(Math.sin(f) * 5, 5, Math.cos(f) * 5)), 160, 9); sfx('cheer', { vol: 0.8 }); } this.solo--;
  }
  /** what the body does on top of the steps */
  private pose(dt: number, most: number, air: boolean) {
    const b = this.body, t = this.t, e = Math.min(1, dt * 4), h = ss(0, 1, this.hand), low = this.mode === 'stand' || this.mode === 'up' || this.mode === 'down' ? h : 0, sp = clamp(this.v / (this.fly ? 62 : 25), -1, 1), dn = this.dance > 0 ? Math.min(1, this.dance) : 0, sq = Math.sin(this.squash * PI) * 13, bend = this.mode === 'bye' && this.modeT > 8 && !air ? 9 : 0;
    const hip = air ? HIP : Math.min(most, HIP - low * 13 - sq - bend - dn * (4 + 4 * Math.sin(t * 7))); b.hip += (hip - b.hip) * Math.min(1, dt * (air ? 3 : 9)); const c = Math.cos(b.yaw), s = Math.sin(b.yaw), rel = b.feet.map((f) => ((f.p.x - b.pos.x) * s + (f.p.z - b.pos.z) * c) / U), step = air ? 0 : clamp((rel[1] - rel[0]) / 40, -1, 1);
    b.lean += ((air ? sp * 0.62 : sp * 0.1 + low * 0.34 + sq * 0.012) - b.lean) * e; b.twist += (step * 0.1 + dn * Math.sin(t * 3.5) * 0.3 - b.twist) * e; b.roll += ((air ? -this.spin * 0.4 : (this.steps[0].on ? -0.045 : this.steps[1].on ? 0.045 : 0)) * -1 + dn * Math.sin(t * 7) * 0.1 - b.roll) * e; b.hipZ += ((-low * 6) - b.hipZ) * e; b.sway += ((this.steps[0].on ? 2.2 : this.steps[1].on ? -2.2 : 0) + dn * Math.sin(t * 7) * 6 - b.sway) * e;
    // where he looks: at the child on the hand or in the street, else where he goes
    const P = this.k.player.mesh.position, up = this.mode === 'ride' || this.mode === 'home', near = !up && Math.hypot(P.x - b.pos.x, P.z - b.pos.z) < 260, glance = up && this.talkT > 0 ? 1 : 0; let hy = this.spin * 0.5, hp = air ? -b.lean * 0.8 : 0; if (near) { this.a.copy(P); b.toChest(this.a); this.a.sub(this.b.set(0, 34, 8)); hy = clamp(Math.atan2(this.a.x, this.a.z), -1.1, 1.1); hp = clamp(Math.atan2(-this.a.y, Math.hypot(this.a.x, this.a.z)), -0.5, 0.95); } else if (glance) { hy = -0.85; hp = 0.1; } b.headYaw += (hy - b.headYaw) * Math.min(1, dt * 3); b.headPitch += (hp - b.headPitch) * Math.min(1, dt * 3); b.look.set(clamp((hy - b.headYaw) * 1.2 + (glance ? -0.8 : 0), -1, 1), clamp(-(hp - b.headPitch) - (near ? 0.5 : 0), -1, 1), 0);
    // the arms: swinging, waving, flying like a hero; the right one also carries
    SD.forEach((d, i) => {
      const a = b.arms[i], T = this.a, sw = air ? 0 : -rel[i] * 0.75; T.set(d * 5, -35 + Math.abs(sw) * 0.18, 6 + sw); let grip = 0.4; if (air) { if (i) T.set(-6 * sp + 3, 24 * sp - 24 * (1 - sp) * 0.9, 28 * sp + 6); else T.set(-6, -34, -4 - 6 * sp); grip = 0.95; } const wv = i ? this.wave : this.mode === 'bye' ? this.wave : 0; if (wv > 0) { const w = Math.min(1, wv * 2); T.lerp(this.b.set(d * (15 + Math.sin(t * 6.5) * 7), 31, 6), w); grip = grip * (1 - w); } if (dn) T.lerp(this.b.set(d * (18 + 6 * Math.sin(t * 7)), 12 + 16 * Math.sin(t * 7 + i * PI), 14), dn);
      let flat = 0, rod = 0; if (i === 0 && (low > 0 || this.mode === 'up' || this.mode === 'down')) { const r = this.reach(); if (this.mode === 'stand') { const w = ss(0, 0.5, this.hand); T.lerp(r.to, w); flat = w; rod = r.rod * ss(0.35, 1, this.hand); grip = 0.4 * (1 - w) + 0.02; } else { T.copy(r.to); flat = 1; rod = r.rod; grip = 0.05; } a.to.lerp(T, Math.min(1, dt * (this.mode === 'stand' ? 10 : 14))); a.flat += (flat - a.flat) * Math.min(1, dt * 8); a.rod += (rod - a.rod) * Math.min(1, dt * 12); } else { a.to.lerp(T, Math.min(1, dt * (dn ? 9 : 5))); a.flat += -a.flat * Math.min(1, dt * 5); a.rod += -a.rod * Math.min(1, dt * 6); }
      a.grip += (grip - a.grip) * Math.min(1, dt * 5);
    });
  }
  private rto = { to: V(), rod: 0 };
  /** the wrist for the open hand: `hand` 1 = flat on the ground at the spot, 0 = beside the seat on his shoulder. What the arm is too short for comes down on a steel rod. */
  private reach() {
    const b = this.body, h = this.mode === 'stand' ? 1 : ss(0, 1, this.hand), w = this.a.set(this.spot.x - Math.sin(b.yaw) * 6.4 * U, this.spot.y + 2.75 * U, this.spot.z - Math.cos(b.yaw) * 6.4 * U).clone(), sh = b.world('chest', V(-SHX, SHY, 0)), dh = Math.hypot(w.x - sh.x, w.z - sh.z) / U, long = Math.sqrt(Math.max(9, 39 * 39 - dh * dh)), y = Math.max(w.y, sh.y - long * U), rod = Math.max(0, (y - w.y) / U); w.y = y; b.toChest(w); w.sub(this.b.set(-SHX, SHY, 0)); // from the shoulder on
    const top = this.b.set(-1.5, 7.4, 6.6), o = this.rto; o.to.copy(top).lerp(w, h); o.to.z += Math.sin(h * PI) * 15; o.to.x -= Math.sin(h * PI) * 5; o.rod = rod * ss(0.45, 1, this.hand); return o;
  }
  private fire(dt: number) {
    const b = this.body; this.smoke.update(dt); SD.forEach((d, i) => { const f = this.fires[i]; f.set(this.jets > 0.04 ? this.jets : 0); if (this.jets <= 0.04) return; b.world('chest', f.g.position.set(d * 7.6, -1.2, -14.6)); b.turn('chest', f.g.quaternion).multiply(this.q.setFromAxisAngle(this.a.set(1, 0, 0), -PI / 2)); });
    if (this.jets > 0.04) { tickFire(dt); if (this.alt < 70 && Math.random() < dt * 34) { const a = Math.random() * TAU, g = b.pos.y - this.alt; this.smoke.add(this.a.set(b.pos.x + Math.sin(a) * 8, g + 2, b.pos.z + Math.cos(a) * 8), this.b.set(Math.sin(a) * 20, 3, Math.cos(a) * 20), 7, 2.6); } if (this.alt > 20 && Math.random() < dt * 22) { b.world('chest', this.a.set((Math.random() < 0.5 ? -1 : 1) * 7.6, -26 * this.jets, -14.6)); this.smoke.add(this.a, this.b.set(0, -9, 0), 4.5, 2.2); } }
  }

  // ---------- the camera ----------
  private shot(): Film {
    const c = this.k.cam, b = this.body, P = this.k.player.mesh.position, dt = 1 / 60; c.manualT += dt; const lifting = this.mode === 'up' || this.mode === 'down', want = b.yaw + PI; if (this.mode === 'ride' && this.modeT < 2.6 && c.manualT > 0.5) c.yaw += wrap(want - c.yaw) * Math.min(1, dt * 3.2); else if (!lifting && c.manualT > 2.2 && (Math.abs(this.v) > 2 || Math.abs(this.spin) > 0.1)) c.yaw += wrap(want - c.yaw) * Math.min(1, dt * 1.6); if (lifting && c.manualT > 2.2) { c.yaw += wrap(b.yaw - 0.5 - c.yaw) * Math.min(1, dt * 1.6); c.pitch += (0.16 - c.pitch) * Math.min(1, dt); }
    if (!lifting && c.manualT > 2.2) c.pitch += ((this.fly ? 0.42 + b.lean * 0.75 : 0.4) - c.pitch) * Math.min(1, dt * 1.2);
    const r = clamp((lifting ? 24 : 17) * c.zoom, 7, 420), p = clamp(c.pitch, -0.2, 1.4), wide = ss(60, 190, r), A = this.b.copy(P); A.y += 1.2 + (lifting ? 1 : 3.4); A.x += Math.sin(b.yaw) * b.lean * 9; A.z += Math.cos(b.yaw) * b.lean * 9; A.lerp(this.a.set(b.pos.x, b.pos.y + 70, b.pos.z), wide * 0.8); const e = this.a.set(A.x + Math.sin(c.yaw) * Math.cos(p) * r, A.y + Math.sin(p) * r, A.z + Math.cos(c.yaw) * Math.cos(p) * r); const g = heightAt(e.x, e.z) + 2; if (e.y < g) e.y = g; if (this.snap) { this.eye.copy(e); this.at.copy(A); this.snap = false; } else { this.eye.lerp(e, 0.2); this.at.lerp(A, 0.3); } return { eye: this.eye, at: this.at };
  }
  /** how far round him the shadows have to reach while the child rides, or 0 */ get shade() { return this.mine && this.mode !== 'change' && this.mode !== 'bye' ? 150 : 0; }

  /** every frame; `kid` = where the child is (far away while indoors) */
  update(dt: number) { this.seatPal(); if (this.k.S.hold && this.k.S.hold === this.mine && this.mode !== 'change' && this.mode !== 'bye') return; /* then the hold does it, in step with the child */ if (this.mode === 'gone') { this.smoke.update(dt); return; } const d = Math.min(dt, 1 / 20); this.tick(d); }
}
