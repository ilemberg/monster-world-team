// BIBI'S WAY HOME: Logan and Caleb ride side by side on sea creatures and bring a lost baby whale to her Mama. They
// jump the waves, dive through the coral garden, light a dark cave by staying close together, blow bubbles at grumpy
// puffer fish, scratch a giant crab where it itches, fly through the air and come home on Mama's back. Nobody can
// lose or get lost: where the group is comes from the family's clock (plan.ts), a child only moves to the sides, up
// and down. What needs two (the pairs of hearts, the light in the cave) Bibi does with a child who is alone. The
// first player's browser only says when it starts and when the crab is happy; the rest each browser works out itself.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { hum, sfx } from '../../audio/sfx';
import { isSpeaking, say, type VoiceStyle } from '../../audio/voice';
import { bigText } from '../../fx/rocket';
import type { Mate } from '../../net/friends';
import { Table } from '../../net/table';
import type { Team } from '../../net/team';
import { HOW } from '../../ui/hud';
import { DOOR_COLORS } from '../../ui/raceUi';
import { topCard } from '../../ui/topCard';
import type { Film } from '../beach/house';
import type { Stage } from '../beach/houses';
import type { Usable } from '../interiors';
import { gateQuestion, type GateQ } from '../isles/race/gates';
import { Plate } from '../isles/dino/big/base';
import { bibi, BIBI, CLONK, crab, KINDS, mama, MAMA, MAMA_BACK, type Crab, type Mount, type Whale } from './creatures';
import { Place } from './place';
import { AHEAD, ALL_SPOTS, BACK, frame, GATES, HEARTS, HEART_R, HEART_X, HIGH, LANES, LEN, MARK, on, partAt, PEARLS, PIER, PUFFS, S as FLAT, sAt, SEE, SPOTS, STAR_FLY, star, T_CRAB, TOP, top, when, WIDE, type Part } from './plan';
import { PRIZES } from './wear';

type World = InstanceType<R['World']>;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), PI = Math.PI, ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
Object.assign(HOW, { searide: ['W A S D swims, Space jumps over waves and blows bubbles, Esc ends the ride', 'The stick swims, ✕ jumps over waves and blows bubbles, ○ ends the ride'] } as Record<string, [string, string]>);
/** what the first player's browser says: picking a creature, or on the way since `t0` (the family's clock); `free` = seconds until the crab was happy, `spots` = where it does not itch any more, `n` = what both found */
export interface State { ph: 'pick' | 'go'; t0: number; free: number; spots: number; n: number }
export interface SeaRideTools { S: Stage; team: Team; /** ask the friend to come: yes, no, or null = this child does not want to play any more */ call(): Promise<boolean | null>; mate(id: string): Mate | undefined; /** the sea is gone (mission 9) */ dry(): boolean }
/** a child on a creature; `x`, `h` = where beside the way, `j` = how high it leaps */
interface Rider { id: string; me: boolean; side: number; i: number; ready: boolean; x: number; h: number; j: number; vx: number; vh: number; vj: number; dizzy: number; roll: number; hop: number; heard: number; to: number[] | null; mount: Mount; p: THREE.Vector3; q: THREE.Quaternion }
interface Bubble { x: number; h: number; d: number; big: boolean; mine: boolean }
/** what one thing is worth, by its number: pearls, hearts, questions, puffer fish, spots of the crab */
const HEART = 1000, ASK = 2000, BOTH = 3000, PUFF = 4000, SPOT = 5000, worth = (id: number) => id < HEART ? 1 : id < ASK ? 10 : id < BOTH ? 5 : id < PUFF ? 10 : 3;
const CRAB_UP = 1.4, PICK = 25;

export class SeaRide {
  readonly place: Place; readonly table: Table<State>; state: State | null = null; /** this child rides */ playing = false;
  private S: Stage; private team: Team; private mounts: Mount[]; private bibi: Whale; private mama: Whale; private crab: Crab; private plates: Plate[]; private riders = new Map<string, Rider>(); private uses: Usable[];
  private f = frame(); private a = V(); private b = V(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private col = new THREE.Color();
  private got = new Set<number>(); private fresh: number[] = []; private freshT = 0; private rings = new Map<number, number>(); private gone = new Map<number, number>(); private shots: Bubble[] = []; private shotT = 0; private tellT = 0; private last = 0; private s = 0; private t = 0;
  private asked: GateQ | null = null; private gate = -1; private askT = 0; private chosen = -1; private magnet = 0; private big = false; private light = 0; private part: Part | '' = ''; private stick = { x: 0, y: 0 }; private push = false; private was = true; private wasX = 0; private side = V(); private bx = 0; private bh = 0; private spots = 0; private helpT = 0; private laugh = 0; private count = 0; private over = 0; private paid = false; private who = ''; private want = 0; private hits = { right: 0, all: 0 }; private hiT = 6; private seen = false; private readyT = 0; private wet = false; private mamaUp = 0;
  private eye = V(); private look = V(); private fov = 56; private cut = true; private film: Film = { eye: this.eye, at: this.look, fov: 56 };
  constructor(private scene: THREE.Object3D, RAPIER: R, world: World, private T: SeaRideTools) {
    this.S = T.S; this.team = T.team; this.place = new Place(scene, RAPIER, world); const g = this.place.group;
    this.mounts = KINDS.map((k) => k.make()); this.bibi = bibi(); this.mama = mama(); this.crab = crab(); for (const m of [...this.mounts, this.bibi, this.mama, this.crab]) { m.g.rotation.order = 'YXZ'; g.add(m.g); } this.crab.g.add(this.place.spots.m); this.plates = [0, 1, 2].map((i) => new Plate(g, i, 3.1));
    g.traverse((o) => { o.userData.noCollide = o.userData.noHide = true; });
    const t = (this.table = new Table<State>(T.team, 'searide', 2)); t.onState = (s) => this.news(s); t.onHost = (s) => { if (s) this.state = { ...s }; }; t.onFull = () => { this.S.T.ui.toast('😅 Two are riding now!', 2.4); this.leave(); };
    t.on('me', (d: number[], from) => { const r = this.rider(from.id); r.to = d; r.heard = performance.now(); if (r.i !== d[5]) { r.i = d[5]; } r.ready = d[6] === 1; r.dizzy = d[7] ? Math.max(r.dizzy, 0.3) : r.dizzy; });
    t.on('got', (l: number[]) => { for (const i of l) this.take(i, false); }); t.on('ring', ([k, side]: [number, number]) => this.ring(k, side)); t.on('b', ([x, h, big]: number[]) => { this.shots.push({ x, h, d: 1.5, big: !!big, mine: false }); });
    this.uses = KINDS.map((k, i) => ({ p: this.rest(i, V()).setY(PIER.y + 1.6), reach: 6.6, name: k.name, verb: () => this.calling || this.table.players.length >= 2 || this.riders.size && [...this.riders.values()].some((r) => r.i === i) ? '' : `Ride ${k.name} ${k.what}`, use: () => { this.want = i; void this.begin(); } }));
  }
  /** the best thing for the button here */
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.playing || this.T.dry() || Math.abs(p.x - PIER.x) > 16 || p.z < PIER.z0 - 4 || p.z > PIER.z1 + 14 || p.y > 5) return null; let o: { u: Usable; d: number } | null = null; this.uses.forEach((u) => { const d = Math.hypot(p.x - u.p.x, p.z - u.p.z); if (d < u.reach && u.verb() && (!o || d < o.d)) o = { u, d }; }); return o;
  }
  /** where creature `i` waits for a child */ private rest(i: number, o: THREE.Vector3) { return i < 4 ? o.set(PIER.x + (i % 2 ? 1 : -1) * 4.9, FLAT, PIER.z1 - 5 - (i >> 1) * 7) : o.set(PIER.x + (i % 2 ? 1 : -1) * 3, FLAT, PIER.z1 + 7.4); }
  private get me() { return this.team.me.id; }
  private get own() { return this.riders.get(this.me); }
  /** seconds since the start, below 0 while the numbers count */ private get clock() { return this.state?.ph === 'go' ? (this.team.now() - this.state.t0) / 1000 : -9; }
  private rider(id: string): Rider {
    let r = this.riders.get(id); if (r) return r; const other = [...this.riders.values()][0], me = id === this.me, i = me ? this.want : [0, 1, 2, 3, 4, 5].find((n) => n !== other?.i)!; r = { id, me, side: other ? -other.side : this.table.players[0]?.id === id || !this.table.players.length ? -1 : 1, i, ready: false, x: 0, h: 0, j: 0, vx: 0, vh: 0, vj: 0, dizzy: 0, roll: 0, hop: 1, heard: 0, to: null, mount: this.mounts[i], p: V(), q: new THREE.Quaternion() }; r.x = r.side * 3; this.riders.set(id, r); return r;
  }
  private news(s: State) { if (this.state && s.ph === 'pick' && this.state.ph === 'go') this.reset(); this.state = { ...s, spots: s.spots | (s.ph === 'go' ? this.spots : 0) }; this.spots = this.state.spots; }
  private reset() { this.got.clear(); this.rings.clear(); this.gone.clear(); this.fresh = []; this.shots = []; this.spots = 0; this.part = ''; this.last = 0; this.s = 0; this.gate = -1; this.asked = null; this.magnet = 0; this.big = false; this.count = 0; this.over = 0; this.paid = false; this.laugh = 0; this.helpT = 0; this.hits = { right: 0, all: 0 }; this.mamaUp = 0; this.light = 0; this.chosen = -1; }

  // ---------- in and out ----------
  private calling = false;
  private async begin() {
    if (this.calling || this.playing) return; if (this.table.players.length) { this.start(); return; } this.calling = true; const yes = await this.T.call(); if (yes) for (let i = 0; i < 120 && !this.table.players.length; i++) await new Promise((r) => setTimeout(r, 100)); this.calling = false;
    const p = this.S.T.player.position; if (yes != null && !this.S.hold && !this.S.T.ui.open && Math.hypot(p.x - PIER.x, p.z - PIER.z1) < 90) this.start();
  }
  /** this child sits down: at the start while everybody picks, or in the middle of a friend's ride */
  start() {
    if (this.playing || this.T.dry()) return; const T = this.S.T, P = T.player; if (!this.table.join()) { T.ui.toast('😅 Two are riding now!', 2.4); return; } const first = this.table.host; if (first) { this.reset(); this.riders.clear(); this.state = { ph: 'pick', t0: 0, free: 0, spots: 0, n: 0 }; this.table.share(this.state, true); }
    this.riders.delete(this.me); const r = this.rider(this.me), going = this.state?.ph === 'go'; r.ready = going; this.free(r, 0); r.hop = going ? 1 : 0; this.playing = true; this.who = T.learner()?.p.name ?? ''; this.cut = true; this.was = true; this.wasX = 0; this.readyT = 0; this.over = 0; this.paid = false; this.hits = { right: 0, all: 0 }; if (going) { this.last = this.s = sAt(this.clock, this.state!.free); this.part = partAt(this.s); this.gate = GATES.findIndex((g) => g - SEE > this.s) - 1; if (this.gate === -2) this.gate = GATES.length - 1; } T.learner()?.startGame(); P.arms = null; P.act = null; P.setSolid(false); P.power && void 0; this.tell(true);
    this.S.hold = { verb: '', how: 'searide', off: () => this.leave(), shot: () => this.film, step: (dt, x, y, push, fire) => { if (!this.playing) return false; this.steer(dt, x, y, push || !!fire); return true; } };
    if (!going) { T.title('🐋 Take Bibi home!'); void say(this.table.players.length > 1 ? 'Pick a sea friend!' : 'I am Bibi! I lost my Mama. Will you take me home? Pick a sea friend!', BIBI); } else T.title('🌊 In you go!');
  }
  leave() {
    if (!this.playing) return; const T = this.S.T, P = T.player; this.playing = false; this.S.hold = null; if (this.table.host && this.table.players.length > 1 && this.state) this.table.share(this.state, true); this.table.leave(); this.riders.delete(this.me); topCard.clear(); bigText(''); this.asked = null; for (const p of this.plates) p.hide(); this.finish(false); if (!this.table.players.length) { this.state = null; this.riders.clear(); this.reset(); }
    P.seat = null; P.orient = null; P.carry = null; P.act = null; P.arms = null; P.setSolid(true); P.teleport(PIER.x, PIER.y + 0.1, PIER.z1 + 1.5, PI); T.cam.yaw = 0; T.cam.pitch = 0.3;
  }
  /** a creature nobody rides: `d` = to the next one on that side */
  private free(r: Rider, d: number) { const taken = [...this.riders.values()].filter((q) => q !== r).map((q) => q.i); let i = r.i + d; for (let n = 0; n < 7; n++) { i = (i + 6) % 6; if (!taken.includes(i)) break; i += d || 1; } r.i = (i + 6) % 6; }

  // ---------- this child's hands, at the pace of the physics ----------
  private steer(dt: number, x: number, y: number, push: boolean) {
    const r = this.own, s = this.state; if (!r || !s) return; const edge = push && !this.was, P = this.S.T.player; this.was = push; this.stick.x = x; this.stick.y = y; this.push = push; P.vel.set(0, 0, 0);
    if (s.ph === 'pick') { const n = Math.abs(x) > 0.5 ? Math.sign(x) : 0; if (n && n !== this.wasX && !r.ready) { this.free(r, n); this.want = r.i; r.hop = 0.35; sfx('pop'); void say(KINDS[r.i].hello, KINDS[r.i].voice); this.tell(true); } this.wasX = n; if (edge && this.readyT > 0.5) { r.ready = !r.ready; sfx(r.ready ? 'ding' : 'click'); this.tell(true); } return; }
    if (this.over) return; const at = this.s, k = r.dizzy > 0 ? 0.25 : 1, flat = this.flat(at), hi = Math.min(HIGH, flat ? 0 : partAt(at) === 'air' ? HIGH : Math.max(0, FLAT - on(at, 0, 0, this.f).p.y)), lo = flat ? 0 : -HIGH * clamp(Math.abs(on(at, 0, 0, this.f).p.y - FLAT) / 3, 0, 1);
    r.vx += (x * 8.2 * k - r.vx) * (1 - Math.exp(-dt * 5.5)); r.vh += (y * 6 * k - r.vh) * (1 - Math.exp(-dt * 5.5)); r.x += r.vx * dt; r.h += r.vh * dt; const w = partAt(at) === 'mama' ? 4.2 : WIDE; if (Math.abs(r.x) > w) { r.x = clamp(r.x, -w, w); r.vx *= 0.2; } if (r.h > hi || r.h < lo) { r.h += (clamp(r.h, lo, hi) - r.h) * Math.min(1, dt * 7); r.vh *= 0.6; }
    // two creatures side by side; nobody is ever held back: who wants to get to the other side swims over the other one (`over2`)
    if (Math.abs(x) < 0.2) for (const o of this.riders.values()) if (o !== r && Math.abs(o.vx) < 1.5) { const d = r.x - o.x; if (Math.abs(d) < 2.3 && Math.abs(r.h + r.j - o.h - o.j) < 1.5) r.x += (d === 0 ? r.side : Math.sign(d)) * (2.3 - Math.abs(d)) * Math.min(1, dt * 5); }
    if (flat) { if (edge && r.j <= 0.01 && this.clock > 0) { r.vj = 8.2; r.j = 0.02; sfx('swish'); if (Math.abs(x) > 0.5) r.roll = 1; this.splash(r, 0.8); } if (r.j > 0) { r.vj -= 15 * dt; r.j += r.vj * dt; if (r.j <= 0) { r.j = r.vj = 0; this.splash(r, 1.1); } } }
    else { if (r.j > 0) { r.j = Math.max(0, r.j - dt * 5); r.vj = 0; } this.shotT -= dt; if (push && this.shotT <= 0 && partAt(at) !== 'air' && partAt(at) !== 'spout') { this.shotT = 0.36; const b = { x: r.x, h: r.h + 0.4, d: 2.2, big: this.big, mine: true }; this.shots.push(b); this.table.tell('b', [+b.x.toFixed(2), +b.h.toFixed(2), b.big ? 1 : 0]); sfx('bubble', { vol: 0.8, rate: this.big ? 0.7 : 1.1 }); } }
  }
  /** the way is on top of the water here (or on Mama's back) */ private flat(s: number) { return top(s) || partAt(s) === 'mama'; }
  private splash(r: Rider, k: number) { if (partAt(this.s) !== 'mama') this.S.T.fx.splash(r.p.clone().setY(TOP), TOP, k); else sfx('boing', { vol: 0.5 }); }
  /** where this child is, for the other browser */
  private tell(now = false) { const r = this.own; if (!r || !now && performance.now() < this.tellT) return; this.tellT = performance.now() + (this.state?.ph === 'pick' ? 400 : 75); const n = (v: number) => Math.round(v * 100) / 100; this.table.tell('me', [n(r.x), n(r.h), n(r.j), n(r.vx), n(r.vh), r.i, r.ready ? 1 : 0, r.dizzy > 0 ? 1 : 0, n(r.vj)]); }

  // ---------- what was found ----------
  get total() { let n = 0; for (const i of this.got) n += worth(i); return Math.max(n, this.state?.n ?? 0); }
  private take(id: number, tell = true) { if (this.got.has(id)) return false; this.got.add(id); if (id >= SPOT) this.pop(id - SPOT); else if (id >= PUFF) this.gone.set(id - PUFF, 1.2); if (tell) this.fresh.push(id); return true; }
  private spotted(i: number, id = SPOT + i) { return this.got.has(id); }
  private pop(i: number) { this.spots |= 1 << i; if (this.state) this.state.spots |= 1 << i; if (this.near) { const p = this.crabAt(SPOTS[i][0], SPOTS[i][1], 4.4); sfx('pop', { at: p }); this.S.T.sp.burst(p, 26, [0xffffff, 0xff9ad0, 0x9fe8ff], 4, 0.14, 0.5); this.laugh = Math.max(this.laugh, 0.7); if (!isSpeaking()) void say(['Hee hee! Yes, there!', 'Ooh! That is good!', 'Ha ha! It tickles!', 'More! More!'][i % 4], CLONK); } }
  /** somebody swam through a heart of pair `k`: both hearts = together */
  private ring(k: number, side: number) {
    const n = (this.rings.get(k) ?? 0) | (side < 0 ? 1 : 2); if (n === this.rings.get(k)) return; this.rings.set(k, n); const p = this.place.heartAt(k, side, V()); if (this.near) { sfx('sparkle', { at: p }); this.S.T.sp.burst(p, 24, [0xff7ab8, 0xffffff], 5, 0.14, 0); }
    if (n === 3 && this.take(HEART + k, false) && this.near) { sfx('win', { vol: 0.7 }); for (const e of [-1, 1]) this.S.T.sp.burst(this.place.heartAt(k, e, V()), 50, undefined, 7, 0.16, 0); if (this.playing) { bigText('TOGETHER!'); setTimeout(() => bigText(''), 1100); } }
  }
  private get near() { return this.playing || this.seen; }
  private crabAt(x: number, y: number, z: number) { const g = this.crab.g; g.updateMatrixWorld(); return g.localToWorld(V(x, y, z)); }

  // ---------- every frame ----------
  update(dt: number, kid: THREE.Vector3, cam: THREE.Camera) {
    if (this.playing && (this.S.T.learner()?.p.name !== this.who || this.T.dry())) this.leave(); this.table.update(); const T = this.S.T, eye = cam.position, l = this.table.players; dt = Math.min(dt, 0.1); this.t += dt;
    if (!l.length) { if (this.state || this.riders.size) { this.state = null; this.riders.clear(); this.reset(); } } else for (const id of [...this.riders.keys()]) if (!l.some((q) => q.id === id)) { const m = T && this.T.mate(id); if (m?.place === this.sits) m.place = null; this.riders.delete(id); }
    if (this.playing && !this.state) this.leave(); const st = this.state;
    l.forEach((q, n) => { const r = this.riders.get(q.id); if (r) r.side = n ? 1 : -1; }); { const r = this.own, o = l.length > 1 && l[1].me ? this.riders.get(l[0].id) : undefined; if (r && o && r.i === o.i) { this.free(r, 1); this.tell(true); } } // the first one sits on the left; when both pick the same creature at the same moment, the second one gets the next
    const s = st ? sAt(this.clock, st.free) : 0; this.s = s; const mid = on(s, 0, 0, this.f).p, dry = this.T.dry(), close = kid.x > -120 && kid.z > 330 && kid.x < 1010 && kid.z < 1330; this.seen = !dry && !!st && mid.distanceTo(eye) < 170; const show = !dry && (this.playing || close); this.place.group.visible = show; for (const r of this.riders.values()) this.move(dt, r); if (this.playing || this.seen) for (const r of this.riders.values()) if (!r.me) { const m = this.T.mate(r.id); if (m) m.place = this.sits; }
    if (st && this.table.host && this.playing) this.host(dt, st); if (!show) return; this.place.see(eye);
    if (st?.ph === 'go' && this.near) this.way(dt, s); this.creatures(dt, s, eye); this.things(dt, s, cam); this.last = s;
    if (!this.playing && !st && Math.hypot(kid.x - PIER.x, kid.z - PIER.z1) < 26 && (this.hiT -= dt) < 0) { this.hiT = 80; void say('Hello! I am Bibi. I can not find my Mama! Will you two take me home?', BIBI); }
    if (this.playing) this.child(dt, s, st!);
    if ((this.freshT -= dt) < 0 && this.fresh.length) { this.freshT = 0.15; this.table.tell('got', this.fresh); this.fresh = []; } if (this.playing) this.tell();
  }
  /** the first player's browser: when it starts, and the crab */
  private host(dt: number, st: State) {
    const l = this.table.players; if (st.ph === 'pick') { this.readyT += dt; const all = l.every((p) => this.riders.get(p.id)?.ready), some = l.some((p) => this.riders.get(p.id)?.ready); if (all || this.readyT > PICK || some && this.readyT > PICK * 0.7) { st.ph = 'go'; st.t0 = this.team.now() + 3300; this.table.share(st, true); return; } }
    else { st.spots |= this.spots; st.n = this.total; const at = this.clock - T_CRAB; if (at > 0 && !st.free) { if (at > (l.length > 1 ? 34 : 14) && (this.helpT -= dt) < 0) { this.helpT = l.length > 1 ? 2.4 : 3; const i = SPOTS.findIndex((_, n) => !(st.spots & (1 << n))); if (i >= 0) { this.take(SPOT + i); this.shots.push({ x: SPOTS[i][0], h: SPOTS[i][1] + CRAB_UP, d: AHEAD - 5, big: true, mine: false }); } } if (st.spots === ALL_SPOTS) { st.free = this.clock; this.table.share(st, true); } } }
    this.table.share(st);
  }
  /** a rider's place this very moment: the own one from the hands, the friend's from the last word and how fast they went */
  private move(dt: number, r: Rider) {
    if (!r.me && r.to) { const d = r.to, age = Math.min(0.3, (performance.now() - r.heard) / 1000), k = 1 - Math.exp(-dt * 12); r.vx = d[3]; r.vh = d[4]; r.x += r.vx * dt; r.h += r.vh * dt; r.x += (d[0] + d[3] * age - r.x) * k; r.h += (d[1] + d[4] * age - r.h) * k; const j = d[2] > 0 ? Math.max(0, d[2] + (d[8] ?? 0) * age - 7.5 * age * age) : 0; r.j += (j - r.j) * (1 - Math.exp(-dt * 20)); }
    if (this.state?.ph === 'pick') { r.x = r.side * 2.6; r.h = r.j = 0; } r.dizzy = Math.max(0, r.dizzy - dt); r.roll = Math.max(0, r.roll - dt / 0.8); r.hop = Math.min(1, r.hop + dt * 1.6); r.mount = this.mounts[r.i]; this.stand(r);
  }
  /** two in the same place: the one on the right swims over the other one, the same in both browsers */
  private over2(r: Rider) { if (r.side < 0) return 0; let k = 0; for (const o of this.riders.values()) if (o !== r) k = Math.max(k, ss(2.3, 0.7, Math.abs(o.x - r.x)) * (1 - ss(1, 2.2, Math.abs(r.h + r.j - o.h - o.j)))); return k * 2; }
  private stand(r: Rider) {
    const f = on(this.s, r.x, r.h + r.j + this.over2(r), this.f), t = this.t, air = partAt(this.s) === 'air' || partAt(this.s) === 'spout'; r.p.copy(f.p); r.p.y += Math.sin(t * 2.1 + r.side) * 0.12 * (this.flat(this.s) ? 1 : 0.7); this.e.set(-f.pitch * 0.9 - r.vh * 0.05 - (r.j > 0 ? r.vj * 0.05 : 0) + (r.dizzy ? Math.sin(t * 14) * 0.18 : 0), f.yaw - r.vx * 0.05 + (r.dizzy ? Math.sin(t * 11) * 0.5 : 0), r.vx * 0.055 + r.roll * PI * 2 * Math.sign(r.vx || 1) + (air ? Math.sin(t * 2.2 + r.side) * 0.18 : 0)); r.q.setFromEuler(this.e); const g = r.mount.g; g.visible = true; g.position.copy(r.p); g.quaternion.copy(r.q); g.scale.setScalar(this.state?.ph === 'pick' ? 0.75 + 0.25 * ss(0.3, 0.9, r.hop) : 1);
  }
  /** a friend sits exactly on this browser's creature */
  private sits = (m: Mate) => { const r = [...this.riders.values()].find((q) => this.T.mate(q.id) === m); if (!r || !m.kid) return; this.stand(r); const [y, z] = r.mount.seat, g = m.kid.g as THREE.Object3D; g.position.set(0, y - 0.82 + 0.12, z).applyQuaternion(r.q).add(r.p); g.quaternion.copy(r.q); this.legs(m.kid, r); };
  /** legs to both sides, hands at the reins or up in the air */
  private legs = (k: any, r: Rider | undefined) => { const up = !!r && (r.j > 0.5 || this.over > 0 || ['air', 'spout'].includes(partAt(this.s))) && this.state?.ph === 'go', w = Math.sin(this.t * 7) * 0.2; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; k.legs[i].rotation.set(-1.15, 0, s * 0.55); k.knees[i].rotation.x = 1.15; if (up) { k.arms[i].rotation.set(-2.7 + w * s, 0, s * 0.3); k.elbows[i].rotation.set(-0.2, 0, 0); } else { k.arms[i].rotation.set(-1.05, 0, -s * 0.12); k.elbows[i].rotation.set(-0.4, 0, 0); } } };

  /** what happens on the way: words, hearts, pearls, bubbles, the crab */
  private way(dt: number, s: number) {
    const T = this.S.T, st = this.state!, me = this.playing ? this.own : undefined, alone = this.riders.size < 2, part = partAt(s), talk = (x: string, v: VoiceStyle) => { if (this.playing) void say(x, v); }; this.magnet = Math.max(0, this.magnet - dt); this.laugh = Math.max(0, this.laugh - dt * 0.9);
    if (part !== this.part && this.clock > 0.2) {
      this.part = part; const w = this.playing; switch (part) {
        case 'waves': talk('Follow me! Jump over the waves!', BIBI); break; case 'reef': if (w) T.title('🪸 The coral garden'); talk(alone ? 'Down we go! You take one heart, I take the other one!' : 'Down we go! One heart for each of you! Swim through together!', BIBI); break;
        case 'cave': if (w) T.title('💎 The dark cave'); talk(alone ? 'Oh, it is dark! Stay close to me, then our light grows!' : 'Oh, it is dark! Stay close together, then your light grows!', BIBI); break; case 'kelp': if (w) T.title('🐡 The seaweed forest'); talk('Puffer fish! Blow bubbles at them, they love it!', BIBI); break;
        case 'crab': if (w) { T.title('🦀 Clonk the crab'); T.cam.kick(0.12, 0.4); } sfx('thump'); talk('Itchy! Itchy! Itchy! Nobody can pass! Blow bubbles on my itchy spots! Please!', CLONK); break; case 'air': if (w) T.title('🌈 Wheee!'); break;
        case 'mama': if (w) T.title("🐋 Mama!"); talk('Bibi! My baby! Thank you, you two! Now I carry you home!', MAMA); T.cam.kick(0.15, 0.5); break; case 'spout': sfx('splash3'); talk('Hold on tight! Up you go!', MAMA); if (w) T.cam.kick(0.2, 0.6); break; }
    }
    const wet = on(s, 0, 0, this.f).p.y < TOP - 0.8; if (wet !== this.wet) { this.wet = wet; const p = on(s).p.setY(TOP); T.fx.splash(p, TOP, 1.6); T.sp.burst(p, 60, [0xffffff, 0xbfefff, 0x7fd8f5], 8, 0.18, -8); } if (part === 'waves') hum('waves', 0.25); else if (wet) hum('under', 0.4); else hum('wind', 0.35);
    // the hearts: this child's own way through, and Bibi beside a child who is alone
    HEARTS.forEach((q, k) => { if (this.last < q.s && s >= q.s && s - this.last < 12) { for (const e of [-1, 1]) if (me && Math.abs(me.x - e * HEART_X) < HEART_R && Math.abs(me.h + me.j - q.h) < HEART_R + 0.3) { this.ring(k, e); this.table.tell('ring', [k, e]); if (alone) this.ring(k, -e); } } });
    // how close the two are: the light of the cave
    const o = [...this.riders.values()], d = o.length > 1 ? Math.hypot(o[0].x - o[1].x, o[0].h - o[1].h) : o[0] ? Math.hypot(o[0].x - this.bx, o[0].h - this.bh) : 9, in_ = s > MARK.cave0 - 12 && s < MARK.cave1 + 6; this.light += ((in_ ? 1 - ss(3.6, 7.5, d) : 0) - this.light) * Math.min(1, dt * 3); this.place.light(in_ ? this.light : 0.6);
    // pearls
    if (me) { const reach = this.magnet > 0 ? 5 : 1.75; for (let i = 0; i < PEARLS.length; i++) { const q = PEARLS[i]; if (q[0] < Math.min(s, this.last) - 1.2 || q[0] > s + 1.4 || this.got.has(i) || q[3] && this.light < 0.45) continue; if (Math.hypot(q[1] - me.x, q[2] - me.h - me.j) < reach) { this.take(i); sfx('coin', { vol: 0.35, rate: 1 + (this.got.size % 8) * 0.06 }); T.sp.burst(on(q[0], q[1], q[2]).p, 6, [0xffffff, 0xffb8dc], 2.5, 0.1, 0); } }
      PUFFS.forEach((q, i) => { if (this.got.has(PUFF + i) || this.gone.has(i) || me.dizzy > 0 || Math.abs(q[0] - s) > 1.6 || Math.hypot(q[1] - me.x, q[2] - me.h) > 1.9) return; this.bonk(me, 1.0); this.gone.set(i, 1.2); }); }
    // bubbles
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const b = this.shots[i]; b.d += dt * 19; let gone = b.d > 34; if (b.mine) { PUFFS.forEach((q, n) => { if (!gone && !this.got.has(PUFF + n) && !this.gone.has(n) && Math.abs(s + b.d - q[0]) < 1.6 && Math.hypot(q[1] - b.x, q[2] - b.h) < (b.big ? 2.8 : 2.2)) { gone = true; this.take(PUFF + n); const p = on(q[0], q[1], q[2]).p; sfx('toot', { at: p }); T.sp.burst(p, 26, undefined, 5, 0.14, 0); } }); if (part === 'crab' && !st.free && b.d > AHEAD - 4.6) { const n = SPOTS.map((q, n) => ({ n, d: this.spotted(n) ? 99 : Math.hypot(q[0] - b.x, q[1] + CRAB_UP - b.h) })).sort((x, y) => x.d - y.d)[0]; if (n.d < (b.big ? 2.7 : 1.75)) this.take(SPOT + n.n); gone = true; } } else if (part === 'crab' && b.d > AHEAD - 4.4) gone = true;
      if (gone) { if (this.shots[i].d < 34) sfx('pop', { vol: 0.3, at: on(s + b.d, b.x, b.h).p }); this.shots.splice(i, 1); }
    }
    // the starfish the crab scratches off
    if (part === 'crab' && !st.free && me) { const e = this.clock - T_CRAB; for (let n = 0; n < 60; n++) { const q = star(n), u = (e - q.t) / STAR_FLY; if (u < 0) break; if (u < 0.98 && AHEAD * (1 - u) < 2.4 && me.dizzy <= 0 && Math.hypot(q.x - me.x, q.h - me.h) < 1.5) this.bonk(me, 0.9); } }
    if (st.free && this.clock - st.free < 0.3 && this.laugh < 2) { this.laugh = 3.4; talk('Ahhh! No more itching! Thank you! Hold on, I throw you home! One, two, three!', CLONK); T.sp.burst(this.crabAt(0, 3, 2), 120, undefined, 9, 0.18, 0); sfx('cheer', { vol: 0.7 }); }
  }
  private bonk(r: Rider, secs: number) { r.dizzy = secs; r.vx *= -0.5; sfx('boing'); this.S.T.sp.dizzy(r.p.clone().add(V(0, 1.8, 0)), secs); this.S.T.cam.kick(0.05, 0.2); }

  /** Bibi, Mama, the crab, the creatures that wait */
  private creatures(dt: number, s: number, eye: THREE.Vector3) {
    const t = this.t, st = this.state, go = st?.ph === 'go', part = partAt(s), pier = eye.z < 620 && Math.abs(eye.x - PIER.x) < 260, list = [...this.riders.values()], used = new Set(list.map((r) => r.i));
    this.mounts.forEach((m, i) => { if (used.has(i)) { const r = list.find((q) => q.i === i)!; m.move(t, go ? (part === 'crab' ? 0.4 : 1.2) : 0.3, clamp(r.vx * 0.12, -1, 1)); return; } m.g.visible = pier; if (!pier) return; this.rest(i, m.g.position).y += Math.sin(t * 1.6 + i * 2) * 0.12; m.g.rotation.set(Math.sin(t * 1.3 + i) * 0.05, i < 4 ? (i % 2 ? -PI / 2 : PI / 2) : PI, Math.sin(t * 1.1 + i) * 0.06); m.g.scale.setScalar(1); m.move(t + i * 3, 0.15, 0); });
    // Bibi: between the two, a little ahead; with a child who is alone on the other side
    const B = this.bibi, g = B.g; g.visible = go ? this.near : pier; if (g.visible) {
      let x = 0, h = 0.4, d = 5.5, up = 0; const r0 = list[0]; if (go) {
        if (list.length < 2 && r0) { const next = HEARTS.findIndex((q) => q.s > s - 2 && q.s < s + 40), side = r0.x >= 0 ? -1 : 1; x = next >= 0 ? side * HEART_X : clamp(r0.x + side * 3.4, -WIDE, WIDE); h = next >= 0 ? HEARTS[next].h : r0.h; d = 1.5; } else if (list.length > 1) { x = (list[0].x + list[1].x) / 2; h = Math.max(list[0].h, list[1].h) + 0.6; }
        if (part === 'waves') { up = Math.max(0, Math.sin(t * 2.2)) * 1.7; h = 0; } if (part === 'crab') { x = -8; d = 5; h = 1; } if (part === 'mama') { x = 13; h = -BACK + FLAT; up = Math.max(0, Math.sin(t * 1.8)) * 3; d = 9; } if (part === 'spout') { x = 9; d = -8; h = -1; }
        this.bx += (x - this.bx) * Math.min(1, dt * 3); this.bh += (h - this.bh) * Math.min(1, dt * 3); const f = on(s + d, this.bx, this.bh + up, this.f); g.position.copy(f.p); g.rotation.set(-f.pitch - (up > 0 ? Math.cos(t * 2.2) * 0.6 : 0), f.yaw, 0); g.scale.setScalar(0.85);
      } else { g.position.set(PIER.x, FLAT + 0.1 + Math.abs(Math.sin(t * 1.4)) * 0.35, st ? PIER.z1 + 13.6 : PIER.z1 + 12.5); g.rotation.set(-0.2 + Math.sin(t * 1.4) * 0.12, (st ? 0 : PI) + Math.sin(t * 0.7) * 0.3, 0); g.scale.setScalar(0.85); this.bx = 0; } B.move(t, go ? 1.3 : 0.5, 0); }
    // the lamp Bibi carries in the dark
    const L = this.place.lamp, dark = go && s > MARK.cave0 - 12 && s < MARK.cave1 + 6 && this.near; L.visible = dark; if (dark) { const q = list.length > 1 ? this.a.addVectors(list[0].p, list[1].p).multiplyScalar(0.5) : this.a.addVectors(r0p(list[0], g.position), g.position).multiplyScalar(0.5); L.position.copy(q).y += 1.5; L.children[1].scale.setScalar(1.6 + this.light * 3.2 + Math.sin(t * 5) * 0.15); }
    // the crab
    const C = this.crab.g; C.visible = go ? s > MARK.crab - 90 && s < MARK.fly + 30 : on(MARK.crab + AHEAD, 0, 0, this.f).p.distanceTo(eye) < 90; if (C.visible) { const free = st?.free ? this.clock - st.free : -1, f = on(MARK.crab, 0, 0, this.f), away = ss(0.8, 2.8, free); this.a.copy(f.p).addScaledVector(f.t, AHEAD).addScaledVector(f.r, away * 13); this.a.y = f.p.y + CRAB_UP - away * 2.5; C.position.copy(this.a); const e = go ? this.clock - T_CRAB : -1; let th = 0; if (e > 0 && !st!.free) for (let n = 0; n < 60; n++) { const u = e - star(n).t; if (u < -0.7) break; if (u < 0.5) th = Math.max(th, u < 0 ? 1 + u / 0.7 : 1 - u * 2); } this.crab.move(t, free > 0 ? 0 : 1, th, Math.min(1, this.laugh)); C.rotation.y = f.yaw + PI + away * 0.5; }
    // Mama comes up under them, carries them, and stays by the shore
    const M = this.mama.g, m1 = MARK.mama1, on_ = go && s > MARK.splash - 75; M.visible = on_; if (on_) { const at = Math.min(s, m1) + 1.5, f = on(Math.max(at, MARK.mama0), 0, 0, this.f), up = ss(MARK.splash - 70, MARK.splash - 14, s), sink = ss(m1 + 26, m1 + 60, s) * 3; M.position.copy(f.p); M.position.y = BACK - 0.75 - MAMA_BACK - (1 - up) * 13 - sink; M.rotation.set(0, f.yaw, 0); this.mama.move(t, 1, 0); if (up > 0.05 && up < 0.9 && Math.random() < dt * 14) { const p = V(f.p.x + (Math.random() - 0.5) * 24, TOP, f.p.z + (Math.random() - 0.5) * 36); this.S.T.fx.splash(p, TOP, 1.3); } }
    const F = this.place.fountain, u = go && s > m1 - 3 ? s : 0; F.visible = u > 0 && this.near && s < LEN - 34; if (F.visible) { const f = on(m1 + 2, 0, 0, this.f), top_ = on(Math.min(s, MARK.spout + 48), 0, 0).p.y, h = Math.max(1, (top_ - BACK) * (1 - ss(LEN - 62, LEN - 38, s))); F.position.set(f.p.x, BACK - 0.6, f.p.z); F.scale.set(1.5 + Math.sin(t * 21) * 0.12, h, 1.5 + Math.cos(t * 19) * 0.12); F.rotation.y = t * 5; if (Math.random() < dt * 40) this.S.T.sp.burst(V(f.p.x, BACK + h, f.p.z), 6, [0xffffff, 0xbfefff], 5, 0.2, -9); }
  }
  /** pearls, puffer fish, hearts, stars, bubbles: a handful of each, put where they are needed now */
  private things(dt: number, s: number, cam: THREE.Camera) {
    const P = this.place, t = this.t, st = this.state, go = !!st && this.near, a = this.a, see = 95, c = this.col; P.pearls.begin(); P.puffs.begin(); P.hearts.begin(); P.stars.begin(); P.spots.begin();
    if (go) {
      for (let i = 0; i < PEARLS.length; i++) { const q = PEARLS[i]; if (q[0] < s - 8) continue; if (q[0] > s + see) break; if (this.got.has(i)) continue; const k = q[3] ? ss(0.2, 0.6, this.light) : 1; if (k > 0.02) P.pearls.put(a.copy(on(q[0], q[1], q[2] + Math.sin(t * 2.4 + i) * 0.1, this.f).p), k * (1 + Math.sin(t * 4 + i) * 0.08)); }
      PUFFS.forEach((q, i) => { if (q[0] < s - 6 || q[0] > s + see) return; let k = 1; const g = this.gone.get(i); if (g != null) { const n = g - dt; this.gone.set(i, n); if (n <= 0) return; k = this.got.has(PUFF + i) ? 1 + (1.2 - n) * 1.1 : 1.9; if (this.got.has(PUFF + i) && n < 0.35) k *= n / 0.35; } const near = clamp(1 - (q[0] - s) / 26, 0, 1); P.puffs.put(a.copy(on(q[0], q[1], q[2] + Math.sin(t * 1.5 + i * 2) * 0.35 + (g != null && this.got.has(PUFF + i) ? (1.2 - g) * 4 : 0), this.f).p), k * (0.85 + near * 0.3 + Math.sin(t * 3 + i) * 0.05), this.f.yaw + PI + Math.sin(t + i) * 0.3); });
      HEARTS.forEach((q, k) => { if (q.s < s - 8 || q.s > s + see) return; const n = this.rings.get(k) ?? 0; for (const e of [-1, 1]) { const done = n & (e < 0 ? 1 : 2); on(q.s, e * HEART_X, q.h, this.f); P.hearts.put(a.copy(this.f.p), 1 + Math.sin(t * 4) * 0.04 + (n === 3 ? 0.15 : 0), this.f.yaw, -this.f.pitch, 0, c.set(n === 3 ? 0xffd23f : done ? 0xffffff : 0xff5a9e)); } });
      if (partAt(s) === 'crab' && st!.ph === 'go') { const e = this.clock - T_CRAB; if (!st!.free) for (let n = 0; n < 60; n++) { const q = star(n), u = (e - q.t) / STAR_FLY; if (u < 0) break; if (u < 1.15) P.stars.put(a.copy(on(s + AHEAD * (1 - u), 5 * (1 - Math.min(1, u * 1.6)) + q.x * Math.min(1, u * 1.6), q.h + (1 - u) * 2.5 * Math.sin(u * PI), this.f).p), 1.15, this.f.yaw + PI, 0, t * 5 + n); } }
    }
    if (this.crab.g.visible) SPOTS.forEach(([x, y], i) => { if (this.spots & (1 << i)) return; const z = 4.0 * Math.sqrt(Math.max(0.1, 1 - (x / 6.7) ** 2 - (y / 3.7) ** 2)); P.spots.put(a.set(x, y, z + 0.1), 1 + Math.sin(t * 7 + i) * 0.12, x * 0.09, -y * 0.13, 0, c.setHSL(0.92, 1, 0.72 + Math.sin(t * 7 + i) * 0.2)); });
    P.pearls.end(); P.puffs.end(); P.hearts.end(); P.stars.end(); P.spots.end();
    P.bubbles.forEach((m, i) => { const b = go ? this.shots[i] : undefined; m.visible = !!b; if (b) { m.position.copy(on(s + b.d, b.x, b.h + Math.sin(b.d) * 0.1, this.f).p); m.scale.setScalar((b.big ? 1.5 : 0.75) * ss(1, 5, b.d)); } });
    // a bubble of air round every head under the water
    let n = 0; const under = go && on(s, 0, 0, this.f).p.y < TOP - 1.2; for (const r of this.riders.values()) { const m = P.domes[n++]; if (!m) break; const [y, z] = r.mount.seat; m.visible = under; if (under) { m.position.set(0, y + 0.98, z + 0.03).applyQuaternion(r.q).add(r.p); m.scale.setScalar(0.74 + Math.sin(t * 3) * 0.015); if (Math.random() < dt * 5) this.S.T.sp.burst(m.position, 1, [0xffffff, 0xcff4ff], 0.8, 0.09, 1.6); } } for (; n < P.domes.length; n++) P.domes[n].visible = false;
    // the clams of the gate that comes next
    const g = go ? GATES.findIndex((q) => q > s - 14 && q < s + 90) : -1; if (g < 0) P.noGate(); else { const past = s - GATES[g]; P.gate(g, (i) => past > 0 && this.chosen === i && this.gate === g ? (this.asked ? 1 : this.good ? 1.3 : 1 - ss(0, 2.5, past) * 0.9) : 0.85 + Math.sin(t * 2 + i * 2) * 0.15); if (this.asked) this.plates.forEach((p, i) => { on(GATES[g], LANES[i], 4.5, this.f); p.at(this.f.p.x, this.f.p.y, this.f.p.z, cam); }); }
  }
  private good = false;

  /** what only the child who plays sees and does */
  private child(dt: number, s: number, st: State) {
    const T = this.S.T, r = this.own!, P = T.player, L = T.learner(); if (!st) return;
    // on the back
    const [y, z] = r.mount.seat, hips = this.b.set(0, y + 0.12, z).applyQuaternion(r.q).add(r.p); P.seat = { x: hips.x, y: hips.y, z: hips.z, facing: this.e.y, pose: (k: any) => this.legs(k, this.own) }; P.orient = r.q; P.mesh.quaternion.copy(r.q); P.mesh.position.set(0, y - 0.7, z).applyQuaternion(r.q).add(r.p);
    if (st.ph === 'pick') { this.readyT += this.table.host ? 0 : dt; const two = this.table.players.length > 1, k = KINDS[r.i], pad = T.pad(); topCard.show(`${k.icon} ${k.name} ${k.what}`, r.ready ? (two ? '⏳ Your friend picks...' : '👍') : `◀ ▶ &nbsp; ${pad ? '✕' : 'Space'} = this one!`); this.camera(dt, s, st); return; }
    const c = this.clock; if (c < 0) { topCard.clear(); const n = Math.ceil(-c); if (n <= 3 && n !== this.count) { this.count = n; bigText(String(n)); sfx('beep'); } } else if (this.count) { this.count = 0; bigText('GO!'); sfx('go'); setTimeout(() => bigText(''), 800); T.sp.burst(r.p.clone(), 40, [0xffffff, 0xbfefff], 6, 0.16, -5); }
    // the question: everybody their own, at the same moment
    const g = GATES.findIndex((q, i) => i > this.gate && s > q - SEE && s < q - 14); if (g >= 0 && L) { this.gate = g; const q = gateQuestion(L); this.asked = q; this.askT = 0; this.chosen = -1; this.plates.forEach((p, i) => p.write(q.answers[i])); void say(q.say); sfx('ding'); }
    if (this.asked) { this.askT += dt; const G = GATES[this.gate], q = this.asked; this.chosen = [0, 1, 2].sort((a, b) => Math.abs(LANES[a] - r.x) - Math.abs(LANES[b] - r.x))[0]; if (s >= G - 1) this.answer(q, r); }
    topCard.show(this.asked ? this.line(this.asked) : null, `🫧 ${this.total} &nbsp; 💗 ${HEARTS.filter((_, i) => this.got.has(HEART + i)).length}`);
    if (s >= MARK.end && !this.over) { this.over = 0.01; this.finish(true); } else if (this.over) { this.over += dt; if (this.over > 5.5) { this.leave(); return; } }
    this.camera(dt, s, st);
  }
  private line(q: GateQ) { return `${q.a.q.picture ? `<span style="font-size:1.4em;vertical-align:middle">${q.a.q.picture}</span> ` : ''}${q.a.q.prompt}<br>${q.answers.map((a, i) => `<span class="a" style="background:${DOOR_COLORS[i]};${this.chosen === i ? 'outline:4px solid #23305a' : 'opacity:.75'}">${a.pic ?? a.label}</span>`).join('')}`; }
  private answer(q: GateQ, r: Rider) {
    const T = this.S.T, ok = this.chosen === q.right, last = this.gate === GATES.length - 1, side = r.side < 0 ? 0 : 1; this.good = ok; this.asked = null; for (const p of this.plates) p.hide(); T.learner()?.answer(q.a, ok, false, this.askT * 1000); this.hits.all++; const good = q.answers[q.right], p = r.p.clone();
    if (ok) { this.hits.right++; this.take(ASK + this.gate * 2 + side); if (this.got.has(ASK + this.gate * 2 + 1 - side)) this.take(BOTH + this.gate); sfx('right'); T.sp.burst(p, 80, undefined, 8, 0.16, 0); if (last) this.big = true; else this.magnet = 9; T.title(last ? '🫧 GIANT bubbles!' : '🧲 Pearls fly to you!'); }
    else { sfx('wrong'); r.dizzy = 0.5; T.ui.toast(`${good.pic ?? good.label} was the right one!`, 3); void say(`It was ${good.label}.`); }
  }
  private camera(dt: number, s: number, st: State) {
    const r = this.own!, E = this.a, A = this.b, part = partAt(s), c = this.clock; let speed = 10, fov = 60;
    if (st.ph === 'pick' || c < -1.6) { on(8.4, r.side * 0.9, 2.6, this.f); E.copy(this.f.p); on(0, r.side * 1.2, 1.0, this.f); A.copy(this.f.p); fov = 48; speed = 5; }
    else if (this.over) { const a = this.f.yaw + 0.6 + this.over * 0.25; on(s, 0, 0, this.f); E.set(this.f.p.x + Math.sin(a) * 11, 4.4, this.f.p.z + Math.cos(a) * 11); A.copy(this.f.p).setY(this.f.p.y + 1.2); speed = 3; fov = 52; }
    else { const crab_ = part === 'crab', mama_ = part === 'mama', b = mama_ ? 15 : crab_ ? 11 : 9.4; on(s - b, r.x * 0.72, r.h * 0.7 + (mama_ ? 6.5 : crab_ ? 2.4 : 2.9) + r.j * 0.3, this.f); E.copy(this.f.p); if (s < b) E.addScaledVector(this.f.t, 0); on(s + 11, r.x * 0.45, r.h * 0.5 + (crab_ ? 0.6 : 0.7), this.f); A.copy(this.f.p); const top_ = on(s, 0, 0, this.f).p.y; if (this.flat(s)) E.y = Math.max(E.y, 1.0); else if (top_ < TOP - 3.2) E.y = Math.min(E.y, TOP - 0.7); if (s > MARK.cave0 - 4 && s < MARK.cave1 + 8) E.y = Math.min(E.y, on(s - b, 0, 5.4, this.f).p.y); fov = part === 'air' || part === 'spout' ? 72 : this.magnet > 0 ? 66 : 60; }
    const k = this.cut ? 1 : 1 - Math.exp(-dt * speed); this.cut = false; if (st.ph === 'go' && c > -1.6 && !this.over) { // goes along at the pace of the way, so it never falls behind
      const m = on(s, 0, 0, this.f).p; this.eye.add(this.side.subVectors(m, this.mid)); this.look.add(this.side); this.mid.copy(m); } else this.mid.copy(on(s, 0, 0, this.f).p);
    this.eye.lerp(E, k); this.look.lerp(A, k); this.fov += (fov - this.fov) * Math.min(1, dt * 3); this.film.fov = this.fov;
  }
  private mid = V();
  /** the prizes, once for each ride (`all` = the whole way) */
  private finish(all: boolean) {
    const T = this.S.T, L = T.learner(); if (this.paid || !this.state || this.state.ph !== 'go') return; this.paid = true; if (!L || L.p.name !== this.who) return; const n = this.total, hearts = HEARTS.filter((_, i) => this.got.has(HEART + i)).length, coins = clamp(Math.round(n / 16), all ? 8 : 0, 40); if (coins) T.pay(coins); if (!all) { L.save(); return; }
    const sc = (L.p.scores ??= {}), f = (L.p.found ??= []), new_: string[] = []; sc.searide = Math.max(sc.searide ?? 0, n); const rides = (sc.searides = (sc.searides ?? 0) + 1), give = (i: number) => { const g = PRIZES[i]; if (!L.p.owned.includes(g.id)) { L.p.owned.push(g.id); new_.push(`${g.icon} ${g.name}`); } }; if (!f.includes('searide:home')) f.push('searide:home'); give(0); if (hearts >= HEARTS.length - 1) give(1); if (rides >= 3) give(2); L.save();
    bigText('HOME!'); setTimeout(() => bigText(''), 1500); sfx('win'); sfx('cheer'); for (let i = 0; i < 4; i++) T.sp.firework(on(LEN, (i - 1.5) * 9, 12 + (i % 2) * 4).p); T.sp.rain(on(LEN, 0, 5).p, 160, 8); T.ui.toast(`🫧 ${n}  💗 ${hearts} of ${HEARTS.length}  🪙 +${coins}${new_.length ? '  🎁 ' + new_.join(', ') : ''}`, 6); void say(new_.length ? 'We did it! Bibi is home! And there is a present for you! Look in your closet!' : 'We did it! Bibi is home!', BIBI);
  }
  /** lights for the night */ lights(put: (kind: 'bulb', x: number, y: number, z: number, c: number, s?: number) => void) { for (const s of [-1, 1]) for (const z of [PIER.z0 + 20, PIER.z0 + 44, PIER.z1 + 4]) put('bulb', PIER.x + s * PIER.half, PIER.y + 1.6, z, 0x7fe0ff, 1.4); put('bulb', PIER.x, 7.9, PIER.z0 + 1.5, 0xff9ad0, 2.4); }
  /** for tests, in the first player's browser: on to this meter of the way */ to(s: number) { const st = this.state; if (!st) return; st.ph = 'go'; const past = s > MARK.crab + 1; st.free = past ? T_CRAB : 0; st.t0 = this.team.now() - (when(s) + (past ? 2.6 : 0)) * 1000; this.table.share(st, true); }
  get test() { const r = this.own; return { ph: this.state?.ph, s: this.s, clock: this.clock, part: partAt(this.s), total: this.total, hearts: [...this.rings], spots: this.spots, free: this.state?.free, right: this.asked ? LANES[this.asked.right] : null, x: r?.x, h: r?.h, i: r?.i, riders: this.riders.size, light: this.light, over: this.over, right_: this.hits, big: this.big }; }
}
const r0p = (r: Rider | undefined, o: THREE.Vector3) => r?.p ?? o;
