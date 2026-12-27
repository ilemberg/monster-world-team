// THE DINOSAUR RACE: two times round Thunder Valley on the jeep's road, every child on a dinosaur of their own,
// Logan and Caleb against each other and four monsters (races/rally.ts). The dinosaurs run along the middle line of
// the road by sums: how far, how far to the side, how high. So nobody gets lost; the child steers, jumps over the
// logs, eats the cookies (a burst of speed), keeps out of the mud and runs through the gate with the right answer.
// Logs, mud, ramps, gates and cookies are the ones of the jeep (chase.ts).
import * as THREE from 'three';
import type { R } from '../../../../engine/physics';
import { bigText } from '../../../../fx/rocket';
import { say } from '../../../../audio/voice';
import { place } from '../../../../ui/raceUi';
import { topCard } from '../../../../ui/topCard';
import type { Place } from '../../../../ui/map';
import type { Friends, Mate } from '../../../../net/friends';
import type { Invite } from '../../../../net/invite';
import { follow, LIGHTS, type Rally } from '../../../races/rally';
import { Riders } from '../../../park/ride';
import type { GateQ } from '../../race/gates';
import { Kit, type Put, type RoboTools, type World, pick, ss } from '../../robo/part';
import { Dino, type DinoLook } from '../dinos';
import { BigPart, PI, Plate, V, clamp, turn } from './base';
import { ITEMS, type RexChase } from './chase';
import { HUT, ROAD } from './plan';
import { BX, BZ, by, stick, wood, type Valley } from './land';

interface Racer { name: string; icon: string; say: string; c: number; /** where the saddle is, along its back */ z: number; look: DinoLook }
export const DINOS: Racer[] = [
  { name: 'Rumble', icon: '🦏', say: 'I am Rumble. I run right through the mud!', c: 0xf08a3c, z: 0.1, look: { kind: 'trike', body: 0x3f9fe0, belly: 0xe8f6ff, mark: 0x2f6fc8, accent: 0xffd23f, eye: 0x8a5cf0, size: 0.92, pattern: 'spots', saddle: 0xe0452e, cute: 1.1, fine: 0.7 } },
  { name: 'Zippy', icon: '🦎', say: 'Zippy! That is me! Zip, zip, zip!', c: 0xff5ca8, z: 0.4, look: { kind: 'raptor', body: 0x9bd93a, belly: 0xf7f3c0, mark: 0x3f8f3a, accent: 0xff7a2a, eye: 0xffc93a, size: 1.4, pattern: 'stripes', saddle: 0x7a4fd0, cute: 1.15, fine: 0.7 } },
  { name: 'Chomp', icon: '🦖', say: 'I am Chomp. I only eat cookies. Promise!', c: 0x4fbf5a, z: 0.4, look: { kind: 'rex', body: 0xe8503a, belly: 0xffe2b0, mark: 0xa82c2c, accent: 0xffb52e, eye: 0xffc93a, size: 0.56, pattern: 'stripes', saddle: 0x2f8fd0, cute: 1.1, fine: 0.7 } },
  { name: 'Quackers', icon: '🦆', say: 'Quack! I mean... ROAR! Quack!', c: 0xffd23f, z: 0.4, look: { kind: 'duck', body: 0x2fb8a0, belly: 0xe6fff2, mark: 0x1f8a86, accent: 0xff6fae, eye: 0x2f7ac0, size: 0.74, pattern: 'spots', saddle: 0xffc928, cute: 1.15, fine: 0.7 } },
  { name: 'Boulder', icon: '🐢', say: 'My name is Boulder. I bonk logs for fun.', c: 0x9a6a3a, z: 0.4, look: { kind: 'anky', body: 0xc98a4a, belly: 0xffe9c8, mark: 0x8a5a2a, accent: 0xefe0c0, eye: 0x2f7a3a, size: 0.9, pattern: 'spots', saddle: 0x2ec4b6, cute: 1.25, fine: 0.7 } },
  { name: 'Stretch', icon: '🦕', say: 'I am Stretch. My nose is always first!', c: 0xb388ff, z: 0.4, look: { kind: 'long', body: 0xb388ff, belly: 0xf6ecff, mark: 0x7a4fd0, accent: 0xff8fc7, eye: 0x2f7ac0, size: 0.38, pattern: 'spots', saddle: 0xff5ca8, cute: 1.5, fine: 0.7 } },
];
interface Runner { /** the browser of the child on it, or `c<number>` for a monster */ id: string; bot: boolean; me: boolean; i: number; d: Dino; s: number; x: number; v: number; vx: number; h: number; vy: number; /** 1 = as fast as it likes, less while a question is read */ slow: number; boost: number; mud: number; trip: number; lane: number; laneT: number; /** the door a monster takes, and whether it saw the next log */ door: number; hop: boolean; /** walking to the start: where from, and how much of the way is done */ from: { x: number; z: number; yaw: number }; in: number; yaw: number; drop: number }
/** the start line on the road (meters), how often round, how fast, how far to the side */
const START = 26, LEN = ROAD.len, LAPS = 2, FULL = LEN * LAPS, V0 = 16.5, HALF = 3.5, GRAV = 21;
/** the seconds everybody has to read at a gate: nobody loses time by reading, nobody wins by not reading; and from how far away */
const READ = 8, SEE = 92;
/** the big mud at the end of the road */ const POOL: [string, number, number] = ['P', LEN - 12, 0], THINGS = [...ITEMS, POOL], SIDE = [-2.5, 0, 2.5], PRIZE = [0, 8, 6, 4, 3, 3, 3];
const SPOTS: [number, number][] = [[-7, 1.9], [-7, -1.9], [-14, 1.9], [-14, -1.9], [-21, 1.9], [-21, -1.9]];
/** a place on the race's way: meters after the start line, meters to the right */
const on = (s: number, u = 0, o = V()) => { const p = ROAD.at(START + s, u); return { o: o.set(BX + p.x, by(p.x, p.z), BZ + p.z), yaw: p.yaw }; };
/** how far ahead of `s` this meter of the road comes next (just passed = below 0) */
const ahead = (m: number, s: number) => { const d = (((m - START - s) % LEN) + LEN) % LEN; return d > LEN - 30 ? d - LEN : d; };

export class DinoRace extends BigPart {
  phase: null | 'grid' | 'run' | 'end' | 'card' = null; readonly runs: Runner[] = []; private me!: Runner; readonly dinos: Dino[]; private home: { x: number; z: number; yaw: number }[] = []; /** where one comes to choose */ readonly at = V();
  rally: Rally | null = null; private heat: Rally | null = null; private invite: Invite | null = null; private mates: Friends | null = null; /** a friend's race while this child is not in it */ private loose: Runner[] = []; private seated = new Set<Mate>();
  private clock = 0; private pt = 0; private count = 0; private place = 0; private lap = 0; private settled = true; private missed = false; private busy = false; private waitT = 0;
  asked: GateQ | null = null; private qAt = 0; private qT = 0; private qStart = 0; private rights = 0; private eaten = 0; private joy = 0;
  private plates: Plate[]; private riders: Riders; private hopFrom = V(); private hopT = 1; private was = true; private eye = V(); private look = V(); private cut = true; private dt = 0.016; private camX = 0;
  constructor(scene: THREE.Scene, R1: R, world: World, k: RoboTools, valley: Valley, private chase: RexChase) {
    super(scene, R1, world, k, 'dino race'); this.dinos = DINOS.map((d) => new Dino(d.look)); for (const d of this.dinos) this.g.add(d.g); this.stalls(valley); this.build();
    this.plates = [0, 1, 2].map((i) => new Plate(this.g, i, 2.5)); this.riders = new Riders(this.g, 8); this.g.traverse((o) => { o.userData.noCollide = true; }); this.dinos.forEach((_d, i) => this.rest(i));
  }
  /** six free places beside the road, near the start, where no tree grows */
  private stalls(valley: Valley) {
    const c: { x: number; z: number; yaw: number; d: number }[] = []; for (let s = -34; s < 60; s += 2) for (const u of [-12, -10.5, -9, 9, 10.5, 12]) { const p = ROAD.at(START + s, u), hut = Math.hypot(p.x - HUT.x, p.z - HUT.z); if (hut < 15 || by(p.x, p.z) < 2.8 || ROAD.near(p.x, p.z)[0] < 8.4 || valley.grown.some(([x, z, r]) => r > 1 && Math.hypot(x - p.x, z - p.z) < r + 1.8)) continue; c.push({ x: p.x, z: p.z, yaw: p.yaw + (u < 0 ? -PI / 2 : PI / 2), d: Math.abs(s) + Math.abs(u) * 0.3 + (u > 0 ? 14 : 0) }); }
    c.sort((a, b) => a.d - b.d); for (const gap of [6, 5, 4]) { this.home = []; for (const p of c) if (this.home.length < 6 && this.home.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > gap)) this.home.push(p); if (this.home.length === 6) break; }
    while (this.home.length < 6) { const p = ROAD.at(START + 8 + this.home.length * 6, -7.5); this.home.push({ x: p.x, z: p.z, yaw: p.yaw - PI / 2 }); }
    const a = on(-6, -5).o; this.at.copy(a);
  }
  /** the arch over the start, a checkered line on the road, a flag for each dinosaur */
  private build() {
    const k = new Kit(), L = new Kit(), { o: p, yaw } = on(0), rx = -Math.cos(yaw), rz = Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw); const at = (u: number, y: number, f = 0) => V(p.x + rx * u + fx * f, p.y + y, p.z + rz * u + fz * f);
    for (const e of [-1, 1]) { stick(k, at(e * 5.6, -0.5), at(e * 5.2, 6.4), 0.34, 0xefe6cf, 0.26, 12); for (let i = 0; i < 3; i++) k.ball(0.42 - i * 0.05, i % 2 ? 0xd8cba8 : 0xefe6cf, at(e * 5.5, 0).x, p.y + 0.2 + i * 0.3, at(e * 5.5, 0).z); L.ball(0.42, 0xffc93a, at(e * 5.2, 6.9).x, p.y + 6.9, at(e * 5.2, 6.9).z); }
    for (let i = 0; i < 13; i++) for (let j = 0; j < 2; j++) { const c = at(-4.8 + i * 0.8, 5.5 + j * 0.8); k.box(0.8, 0.8, 0.14, (i + j) % 2 ? 0x2a2530 : 0xf6f1e4, c.x, c.y, c.z, { ry: yaw }); }
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { const u = -3.78 + i * 0.84, f = -0.42 + j * 0.84, q = at(u, 0, f); k.box(0.84, 0.05, 0.84, (i + j) % 2 ? 0x3a3038 : 0xeee6d2, q.x, by(q.x - BX, q.z - BZ) + 0.05, q.z, { ry: yaw }); }
    this.home.forEach((h, i) => { const s = h.yaw + PI / 2, x = BX + h.x + Math.sin(s) * 2.3, z = BZ + h.z + Math.cos(s) * 2.3, y = by(h.x, h.z); k.cyl(0.07, 0.09, 4, 0xefe6cf, x, y + 1.9, z, {}, 8); for (let n = 0; n < 4; n++) k.box(0.06, 0.95 - n * 0.2, 0.36, DINOS[i].c, x + Math.sin(h.yaw) * (0.2 + n * 0.34), y + 3.4, z + Math.cos(h.yaw) * (0.2 + n * 0.34), { ry: h.yaw }); L.ball(0.16, DINOS[i].c, x, y + 4, z); for (let n = 0; n < 9; n++) { const a = n * 0.7; k.ball(0.34, n % 2 ? 0xd9b45a : 0xc79a45, BX + h.x + Math.sin(a) * 2, y + 0.05, BZ + h.z + Math.cos(a) * 2, { sy: 0.4, sx: 1.5 }); } });
    this.put(k, L, this.g, wood);
  }
  /** back where it lives */ private rest(i: number) { const h = this.home[i], g = this.dinos[i].g; g.position.set(BX + h.x, by(h.x, h.z), BZ + h.z); g.rotation.set(0, h.yaw, 0); g.visible = true; }
  get on() { return !!this.phase; }

  // ---------- into the race ----------
  /** Put into the family's world: called once. */
  connect(rally: Rally, mates: Friends, invite: Invite, where: Place) {
    this.rally = rally; this.mates = mates; this.invite = invite; invite.add('dinos', { place: where, come: () => void this.come() }); rally.onSeats = () => { if (this.phase === 'grid' && this.heat) this.lineUp(); }; rally.onMissed = () => { this.missed = true; this.k.ui.toast('🏁 They started without you. Be in the next race!', 3); if (this.phase === 'grid' && this.heat) this.quit(); };
    rally.onOut = (id, name) => { const n = this.runs.findIndex((r) => r.id === id); if (n < 0 || this.phase !== 'run' && this.phase !== 'end') return; const [r] = this.runs.splice(n, 1); this.rest(r.i); if (name) this.k.ui.toast(`${name} got off`, 2.4); };
  }
  best(p: THREE.Vector3) {
    this.fresh(); if (this.k.S.hold || this.phase || this.busy) return null; this.dinos.forEach((d, i) => { if (this.loose.some((r) => r.i === i)) return; const g = d.g.position, l = Math.hypot(g.x - p.x, g.z - p.z); if (l < 4.4) this.set(g.x, g.y + 3.3, g.z, l * 0.6, `Race on ${DINOS[i].name}`, () => void this.choose(i), DINOS[i].name); }); return this.offer;
  }
  async choose(i: number) {
    if (this.phase || this.busy || !this.k.learner()) return; if (this.rally?.waiting) { this.start(i); return; } const D = DINOS[i]; this.busy = true; const n = await this.k.ui.story(D.icon, `<b>${D.name}</b><br>${D.say}`, [{ text: 'Race!', face: '🏁', color: '#7af07a' }, { text: 'Bye!', face: '👋' }], D.say, 'Escape'); let yes: boolean | null = null; if (n === 0) yes = this.invite ? await this.invite.call('dinos', 'a dinosaur race') : false; this.busy = false; if (yes !== null) this.start(i, yes ? 25 : 0);
  }
  /** The friend called and this child said yes: pick a dinosaur, and up on its back. */
  async come() {
    const R = this.rally; if (this.phase || this.busy || !this.k.learner() || !R) return; if (!R.join(-1)) { this.k.ui.toast('🏁 They are racing already. Be in the next one!', 3); return; } this.busy = true; this.missed = false; const list = DINOS.map((_d, n) => n).filter((n) => !R.taken(n));
    const n = await this.k.ui.story('🏁', '<b>Pick your dinosaur!</b>', [...list.map((i) => ({ text: DINOS[i].name, face: DINOS[i].icon, color: '#8fd8ff' })), { text: 'Not now', face: '👋', color: '#e6e0d4' }], 'Pick your dinosaur!', 'Escape'); this.busy = false; if (this.missed) { this.missed = false; return; } if (n < 0 || n >= list.length) R.no(); else this.start(list[n]);
  }
  /** `wait` = so many seconds a friend is waited for */
  start(i: number, wait = 0) {
    const L = this.k.learner(), R = this.rally, P = this.k.player; if (!L || this.phase && this.phase !== 'card') return; if (R && !R.join(i, wait)) { this.k.ui.toast('🏁 The race is on! You can be in the next one.', 2.6); if (this.phase) this.quit(); return; }
    this.missed = false; L.startGame(); this.heat = R; this.phase = 'grid'; this.pt = this.clock = this.count = this.lap = this.rights = this.eaten = this.waitT = 0; this.asked = null; this.settled = true; this.was = true; this.cut = true; this.place = 0; this.chase.got.clear(); this.runs.length = 0; this.mine = i; this.hopFrom.copy(P.mesh.position); this.hopT = 0; this.lineUp(); P.setSolid(false); P.carry = null; say(DINOS[this.me.i].say, { pitch: 1.2 });
    this.k.S.hold = { verb: '', how: 'dinorace', off: () => this.quit(), step: (dt, x, y, push) => this.step2(dt, x, y, push), shot: () => this.film() };
  }
  private mine = 0;
  /** Everybody to their place at the start, the children side by side in front. Again whenever somebody comes or goes before the start. */
  private lineUp() {
    const H = this.heat, me = H?.me ?? 'me', seats: [string, number][] = H ? [...H.seats] : [[me, this.mine]]; if (!seats.some(([id]) => id === me)) seats.push([me, seats.some(([, q]) => q === this.mine) ? DINOS.findIndex((_d, i) => !seats.some(([, q]) => q === i)) : this.mine]); this.mine = seats.find(([id]) => id === me)![1]; const old = [...this.runs]; this.runs.length = 0; let k = 0;
    const add = (id: string, i: number, bot: boolean) => { const [s, x] = SPOTS[k++], was = old.find((r) => r.i === i), g = this.dinos[i].g; if (was && was.id === id && was.s === s && was.x === x) { this.runs.push(was); return; } const r = this.runner(id, i, s, x, bot); r.me = id === me; r.in = 0; r.from = { x: g.position.x, z: g.position.z, yaw: g.rotation.y }; this.runs.push(r); };
    for (const [id, i] of seats) add(id, i, false); DINOS.forEach((_d, i) => { if (!seats.some(([, q]) => q === i)) add('c' + i, i, true); }); this.me = this.runs.find((r) => r.me)!;
  }
  private runner(id: string, i: number, s: number, x: number, bot: boolean): Runner { return { id, bot, me: false, i, d: this.dinos[i], s, x, v: 0, vx: 0, h: 0, vy: 0, slow: 1, boost: 0, mud: 0, trip: 0, lane: x, laneT: 1 + Math.random(), door: 1, hop: true, from: { x: 0, z: 0, yaw: 0 }, in: 1, yaw: on(s).yaw, drop: 0 }; }
  /** Off the dinosaur, at any moment. */
  quit() {
    if (!this.phase) return; const P = this.k.player, i = this.me.i; this.phase = null; this.heat = null; this.rally?.quit(); this.asked = null; topCard.clear(); this.plates.forEach((p) => p.hide()); bigText(''); this.runs.length = 0; this.chase.got.clear(); this.dinos.forEach((_d, n) => this.rest(n)); P.seat = null; P.orient = null; P.act = null; P.carry = null; P.setSolid(true); if (this.k.S.hold?.how === 'dinorace') this.k.S.hold = null; const h = this.home[i], x = h.x + Math.sin(h.yaw) * 3.4, z = h.z + Math.cos(h.yaw) * 3.4; P.teleport(BX + x, by(x, z) + 0.1, BZ + z, h.yaw + PI);
  }

  // ---------- the race ----------
  /** each step of the game while the child is in it */
  private step2(dt: number, x: number, y: number, push: boolean) {
    if (!this.phase) return false; const R = this.heat, me = this.me, tap = push && !this.was; this.was = push; this.dt = dt; this.pt += dt; this.hopT = Math.min(1, this.hopT + dt / 0.9); this.clock = R ? R.clock : this.phase === 'grid' ? this.pt - LIGHTS : this.clock + dt;
    if (this.phase === 'grid') { for (const r of this.runs) r.in = Math.min(1, r.in + dt / 2); if (R && !R.go) { if (tap) R.now(); this.waiting(dt); } else this.signal(); }
    else {
      const run = this.phase === 'run', here = (r: Runner) => !R || r.me || r.bot && R.host; me.slow += ((this.asked && run ? clamp(ahead(this.qAt, me.s) / Math.max(12, me.v) / Math.max(0.5, READ - this.qT), 0.25, 1) : 1) - me.slow) * (1 - Math.exp(-dt * 5));
      for (const r of this.runs) { if (r.bot) r.slow += (this.reads(r) - r.slow) * (1 - Math.exp(-dt * 5)); if (here(r)) this.drive(r, dt, x, y, tap); else { const h = r.bot ? R!.herd : null, v = r.bot ? h?.bots.find((b) => b[8] === r.i) : R!.heard.get(r.id)?.v; if (v) this.puppet(r, v, R!.age(r.bot ? h!.at : R!.heard.get(r.id)!.t), dt); } }
      this.push(dt); if (run) { this.gate(dt); this.place = 1 + this.runs.filter((r) => r !== me && r.s > me.s).length; const l = Math.floor(me.s / LEN); if (l > this.lap) { this.lap = l; this.chase.got.clear(); if (l < LAPS) { this.k.title('LAST LAP!'); say('Last lap!', { pitch: 1.3 }); } } if (me.s >= FULL) this.finish(); }
      if (R?.host) { for (const r of this.runs) if (r.bot && r.s >= FULL) R.finish(r.id, R.clock); R.bots(this.runs.filter((r) => r.bot).map((r) => this.tell2(r))); } if (this.phase === 'end') this.after();
    }
    if (!this.phase) return false; if (this.phase !== 'card') R?.say(this.tell2(me), dt); for (const r of this.runs) this.stand(r); this.sit(); return true;
  }
  /** a dinosaur as the other browser needs it */ private tell2(r: Runner) { return [r.s, r.x, r.v * r.slow, r.vx, r.h, r.boost, r.mud, r.trip, r.i]; }
  /** somebody else moves this one: it goes where it has to be by now */
  private puppet(r: Runner, v: number[], age: number, dt: number) { follow(r, v, age, dt); r.slow = 1; r.h += (v[4] - r.h) * (1 - Math.exp(-dt * 14)); r.boost = Math.max(0, v[5] - age); r.mud = Math.max(0, v[6] - age); r.trip = Math.max(0, v[7] - age); r.in = 1; }
  /** at the start, before the lights: who is still missing */
  private waiting(dt: number) { this.pt = 0; if ((this.waitT -= dt) > 0) return; this.waitT = 0.7; const who = this.heat!.friends[0]?.name; this.k.ui.toast(who ? `🦖 ${who} picks a dinosaur...` : `⏳ Waiting for your friend...  ${this.k.pad() ? '✕' : 'Space'} = start now`, 1.1); }
  private signal() {
    const n = Math.floor((this.clock + LIGHTS - 0.9) / 0.85); if (n >= 0 && n < 3 && this.count !== n + 1) { this.count = n + 1; bigText(String(3 - n)); if (n === 0) say('Three... two... one... go!', { rate: 0.95, pitch: 1.2 }); this.k.cam.kick(0.04, 0.2); }
    if (this.clock < 0) return; this.phase = 'run'; this.pt = 0; bigText('GO!'); setTimeout(() => { if (this.phase !== 'end') bigText(''); }, 900); for (const r of this.runs) { r.in = 1; r.v = 7; }
  }
  /** the monsters read at the gates too, so everybody loses the same time there */
  private reads(r: Runner) { if (this.phase !== 'run' && r.s >= FULL) return 1; for (const [w, m] of ITEMS) if (w === 'G') { const d = ahead(m, r.s); if (d > 0 && d < SEE) return clamp(SEE / Math.max(12, r.v) / READ, 0.25, 1); } return 1; }
  private lead() { let s = 0, n = 0; for (const r of this.runs) if (!r.bot) { s += r.s; n++; } return s / Math.max(1, n); }
  private drive(r: Runner, dt: number, x: number, y: number, tap: boolean) {
    const k = this.k, in_ = r.s >= FULL; let top = V0;
    if (r.me) { let d = 0; for (const o of this.runs) if (!o.bot && !o.me) d = Math.max(d, o.s - r.s); top *= 1 + clamp((d - 8) / 700, 0, 0.06) + Math.min(0, y) * 0.35; r.vx += ((in_ ? clamp((this.end(r) - r.x) * 2, -3, 3) : x * 6.6) - r.vx) * Math.min(1, dt * 7); if (tap && !in_ || this.asked && this.log(r) < 3.4) this.jump(r); }
    else {
      top = V0 - 0.9 + ((r.i * 7) % 5) * 0.16 + clamp((this.lead() - r.s) * 0.05, -2, 1.8); r.laneT -= dt; if (r.laneT < 0) { r.laneT = 1.2 + Math.random() * 2.4; r.lane = clamp(r.lane + (Math.random() - 0.5) * 4, -2.8, 2.8); r.hop = Math.random() < 0.86; } let to = in_ ? this.end(r) : r.lane; for (const [w, m, u] of ITEMS) { const d = ahead(m, r.s); if (w === 'M' && d > -1 && d < 14 && Math.abs(to - u) < 1.9) to = u > 0 ? u - 2.8 : u + 2.8; if (w === 'G' && d > 0 && d < 40) to = SIDE[r.door]; if (w === 'G' && d > 60 && d < 64) r.door = Math.floor(Math.random() * 3); }
      r.vx += (clamp((to - r.x) * 2, -4, 4) - r.vx) * Math.min(1, dt * 4); if (!in_ && r.hop && this.log(r) < 3.4) this.jump(r);
    }
    if (in_) top = Math.sqrt(Math.max(0, 2 * 9 * (FULL + this.stop(r) - r.s))); else top += (r.boost > 0 ? 6 : 0) - (r.mud > 0 ? 6 : 0) - (r.trip > 0 ? 7 : 0);
    r.v = in_ ? Math.min(r.v + 6 * dt, top) : r.v + clamp(top - r.v, -26 * dt, (r.boost > 0 ? 20 : 8) * dt); r.x = clamp(r.x + r.vx * dt, -HALF, HALF); r.boost = Math.max(0, r.boost - dt); r.mud = Math.max(0, r.mud - dt); r.trip = Math.max(0, r.trip - dt); const was = r.s; r.s += r.v * r.slow * dt;
    if (r.h > 0 || r.vy > 0) { r.vy -= GRAV * dt; r.h = Math.max(0, r.h + r.vy * dt); if (!r.h) { if (r.me) { k.cam.kick(Math.min(0.08, -r.vy * 0.007), 0.2); k.fx.dust(r.d.g.position, 1, 0xc79a5e); } r.vy = 0; } } if (!in_) this.meet(r, was);
  }
  /** the next log, how far */ private log(r: Runner) { let b = 99; for (const [w, m] of THINGS) if (w === 'L' || w === 'P') { const d = ahead(m, r.s) - (w === 'P' ? 3 : 0); if (d > 0 && d < b) b = d; } return b * 16 / Math.max(6, r.v * r.slow); }
  /** always far enough to clear the log, also slowly */ private jump(r: Runner) { if (r.h > 0 || r.vy > 0) return; r.vy = 8.2 + clamp(12 - r.v * r.slow, 0, 6) * 0.5; if (r.me && Math.random() < 0.4) this.k.title(pick(['HOP!', 'WHEEE!', 'BOING!'])); }
  /** where they stop behind the line: the children side by side in front */
  private stop(r: Runner) { return r.bot ? 9 - (this.runs.indexOf(r) >> 1) * 1.5 : 20; } private end(r: Runner) { const n = r.bot ? this.runs.filter((q) => q.bot).indexOf(r) : this.runs.filter((q) => !q.bot).indexOf(r); return n % 2 ? -1.9 : 1.9; }
  /** what the dinosaur runs into or over */
  private meet(r: Runner, was: number) {
    const k = this.k, p = this.a.copy(r.d.g.position).setY(r.d.g.position.y + 1.2); THINGS.forEach(([w, m, u], i) => {
      const d0 = ahead(m, was), d = ahead(m, r.s); if (w === 'C') { if (r.me && Math.abs(d) < 1.8 && Math.abs(r.x - u) < 1.9 && r.h < 2.4 && !this.chase.got.has(i)) { this.chase.got.add(i); this.eaten++; r.boost = Math.max(r.boost, 1.7); this.munch = 0.7; k.sp.burst(p, 18, [0xc98a4a, 0xffe14d], 5, 0.14); k.title(pick(['CHOMP!', 'YUM!', 'COOKIE!'])); } return; } if (!(d0 > 0 && d <= 0)) return;
      if (w === 'L') { if (r.h < 0.45) { r.trip = 0.8; r.h = 0.05; r.vy = 4.4; r.v *= 0.7; if (r.me) { k.sp.burst(p, 20, [0xa9713f, 0xc79a62, 0xffffff], 5, 0.18, -6); k.cam.kick(0.12, 0.3); k.title(pick(['BONK!', 'OOPS!'])); } } }
      else if (w === 'M' && Math.abs(r.x - u) < 1.9 && r.h < 0.3 || w === 'P' && r.h < 0.3) { r.mud = w === 'P' ? 1 : 0.9; k.sp.burst(p, r.me ? 40 : 14, [0x6a4630, 0x8a5f42], 6, 0.2, -10); if (r.me) k.title('SPLAT!'); }
      else if (w === 'R') { r.vy = 11; r.h = Math.max(r.h, 0.3); r.boost = Math.max(r.boost, 0.7); if (r.me) { k.title('WHEEEE!'); k.sp.burst(p, 24, [0xffe14d, 0xff9a3f], 5, 0.14); } }
      else if (w === 'G' && r.bot) { if (Math.random() < 0.6) r.boost = 1.6; else r.mud = 0.8; }
    });
  }
  private munch = 0;
  /** dinosaurs side by side push each other a little */
  private push(dt: number) { for (let i = 0; i < this.runs.length; i++) for (let j = i + 1; j < this.runs.length; j++) { const a = this.runs[i], b = this.runs[j], x = a.x - b.x; if (Math.abs(a.s - b.s) > 3.6 || Math.abs(x) > 2.1 || Math.abs(a.h - b.h) > 2) continue; const k = (x < 0 ? -1 : 1) * (2.1 - Math.abs(x)) * Math.min(1, dt * 8) * 0.5; a.x = clamp(a.x + k, -HALF, HALF); b.x = clamp(b.x - k, -HALF, HALF); } }

  // ---------- the gates ----------
  private gate(dt: number) {
    const me = this.me, L = this.k.learner(); if (!L) return;
    if (!this.asked) { for (const [w, m] of ITEMS) { const d = ahead(m, me.s); if (w !== 'G' || d > SEE || d < SEE - 14) continue; this.asked = this.ask(); if (!this.asked) return; this.qAt = m; this.qT = 0; this.qStart = performance.now(); this.plates.forEach((p, i) => p.write(this.asked!.answers[i])); if (L.track === 'reading') say(this.asked.say); } return; }
    this.qT += dt; if (ahead(this.qAt, me.s) > 0) return; const q = this.asked, i = me.x > 1.25 ? 2 : me.x < -1.25 ? 0 : 1, ok = i === q.right, p = V().copy(me.d.g.position).setY(me.d.g.position.y + 2), a = q.answers[q.right]; this.asked = null; this.plates.forEach((o) => o.hide()); L.answer(q.a, ok, false, performance.now() - this.qStart);
    if (ok) { this.rights++; me.boost = 3; me.mud = 0; this.k.title('RIGHT! ZOOM!'); this.k.sp.burst(p, 80, [0x8fff9a, 0xffe14d, 0xffffff], 9, 0.17); say(q.a.q.praise ?? 'Yes!', { pitch: 1.3 }); } else { me.mud = 1.4; this.k.title('SPLAT!'); this.k.sp.burst(p, 60, [0x6a4630, 0x8a5f42], 7, 0.22, -10); this.k.ui.toast(`It was ${a.pic ?? ''} ${a.label}`, 2.6); if (L.track === 'reading') say(`It was ${a.label}.`); }
  }

  // ---------- the end ----------
  private finish() { const R = this.heat, me = this.me; R?.finish(me.id, Math.max(0.01, R.clock - (me.s - FULL) / Math.max(5, me.v * me.slow))); this.phase = 'end'; this.pt = 0; this.asked = null; this.plates.forEach((p) => p.hide()); topCard.clear(); this.cut = false; this.joy = 1; this.k.sp.burst(V().copy(me.d.g.position).setY(me.d.g.position.y + 3), 120, undefined, 11, 0.2, -4); this.settled = false; if (!R?.friends.length) this.settle(); }
  /** the place is sure half a second after the line, when the other child's time is here too */
  private settle() { this.settled = true; this.place = this.heat?.placeOf(this.me.id) || this.place; bigText(place(this.place) + '!'); say(this.place === 1 ? 'You won! You are the fastest dinosaur rider!' : this.place < 4 ? 'What a race! So fast!' : 'What a race! Well done!', { pitch: 1.25 }); }
  private get pal() { return this.runs.find((r) => !r.bot && !r.me) ?? null; }
  /** wait for the other child and cheer, then the card comes for both */
  private after() {
    if (!this.settled && this.pt > 0.5) this.settle(); if (this.pt < 4) return; const R = this.heat, pal = this.pal; if (R && pal) { const t = R.fins.get(pal.id), mine = R.fins.get(this.me.id) ?? 0; if (R.clock < (t !== undefined ? Math.max(t, mine) + 4 : mine + 60)) { bigText(''); if (t === undefined && (this.waitT -= this.dt) < 0) { this.waitT = 5; const n = R.friends[0]?.name; if (n) { this.k.ui.toast(`📣 Go, ${n}, go!`, 3); say(`Go, ${n}, go!`, { pitch: 1.3 }); } } return; } } void this.card2();
  }
  private async card2() {
    const R = this.heat, k = this.k, L = k.learner()!, secs = R?.fins.get(this.me.id) ?? this.clock, pal = !!R?.friends.length, name = (r: Runner) => (r.me ? L.p.name : r.bot ? DINOS[r.i].name : R?.heard.get(r.id)?.name ?? 'Your friend'), o = R?.order ?? [], list = [...this.runs].sort((a, b) => (o.indexOf(a.id) + 1 || 99) - (o.indexOf(b.id) + 1 || 99) || b.s - a.s).slice(0, 3).map((r, i) => `${['🥇', '🥈', '🥉'][i]} ${r.me ? `<b>${name(r)}</b>` : name(r)}`).join(' &nbsp; '); this.phase = 'card'; bigText(''); this.heat = null; this.rally?.quit();
    const p = this.place, n = PRIZE[p] + this.rights * 2, first = p === 1 && this.find('race'), rec = this.best_('dinorace', Math.max(1, Math.round(400 - secs))); k.pay(n); if (p === 1) k.sp.firework(V().copy(this.me.d.g.position).setY(this.me.d.g.position.y + 12));
    const i = await k.ui.story(['', '🥇', '🥈', '🥉', '🦖', '🦖', '🦖'][p], `<b>${place(p)} place!</b>${first ? ' Your first win!' : ''}<br>${list}<br>🪙 +${n} &nbsp; ⭐ ${this.rights} right &nbsp; 🍪 ${this.eaten}${rec ? '<br>⏱️ Your best race ever!' : ''}`, [{ text: 'Race again', face: '🏁', color: '#7af07a' }, { text: 'Bye!', face: '👋' }], `${place(p)} place! You get ${n} coins.`); if (this.phase !== 'card') return; if (i === 0) this.start(this.me.i, pal ? 20 : 0); else { if (pal) this.rally?.no(); this.quit(); }
  }

  // ---------- where everybody is ----------
  /** the dinosaur to its place in the world */
  private stand(r: Runner) {
    const { o, yaw } = on(r.s, r.x, this.b), g = r.d.g; let y = o.y + r.h, f = yaw - Math.atan2(r.vx, Math.max(7, r.v)) * 0.8; if (r.in < 1) { const e = ss(0, 1, r.in), x = r.from.x + (o.x - r.from.x) * e, z = r.from.z + (o.z - r.from.z) * e; o.x = x; o.z = z; y = by(x - BX, z - BZ); f = turn(r.in < 0.75 ? Math.atan2(on(r.s, r.x, V()).o.x - r.from.x, on(r.s, r.x, V()).o.z - r.from.z) : r.yaw, yaw, ss(0.65, 1, r.in)); } r.yaw = turn(r.yaw, f, this.dt * 10); g.position.set(o.x, y, o.z); g.rotation.set(clamp(-r.vy * 0.02, -0.2, 0.2) * (r.h > 0 ? 1 : 0), r.yaw + (r.trip > 0.1 ? Math.sin(r.trip * 26) * 0.16 : 0), clamp(r.vx * 0.02, -0.13, 0.13), 'YXZ');
  }
  /** this child on its back, or on the way up there */
  private sit() {
    const r = this.me, P = this.k.player, p = r.d.onBack(DINOS[r.i].z, this.a, 0.3 / DINOS[r.i].look.size), e = ss(0, 1, this.hopT); if (this.hopT < 1) { const f = this.hopFrom; p.set(f.x + (p.x - f.x) * e, f.y + 0.82 + (p.y - f.y - 0.82) * e + Math.sin(PI * this.hopT) * 2.4, f.z + (p.z - f.z) * e); } P.seat = { x: p.x, y: p.y, z: p.z, facing: r.yaw, pose: this.legs }; P.vel.set(0, 0, 0); this.cheer = this.phase === 'end' || this.phase === 'card' ? 1 : r.h > 0.5 || r.boost > 0.4 ? 0.8 : 0;
  }
  private cheer = 0;
  /** legs to both sides of the dinosaur, hands at the reins, or up in the air */
  private legs = (k: any) => { for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; k.legs[i].rotation.set(-1.0, 0, s * 0.62); k.knees[i].rotation.x = 1.1; if (this.cheer) { k.arms[i].rotation.set(-2.7, 0, s * 0.28); k.elbows[i].rotation.set(-0.2, 0, 0); } else { k.arms[i].rotation.set(-1.1, 0, -s * 0.12); k.elbows[i].rotation.set(-0.35, 0, 0); } } };
  private film() {
    const r = this.me, over = this.phase === 'end' && this.pt > 5 && this.pal ? this.pal : r, E = V(), A = V(), c = over.d.g.position; if (this.phase === 'end' && over === r || this.phase === 'card') { const a = r.yaw + PI + 0.5 + Math.min(this.phase === 'card' ? 9 : this.pt, 9) * 0.32; E.set(c.x + Math.sin(a) * 11, c.y + 4.6, c.z + Math.cos(a) * 11); A.set(c.x, c.y + 2.6, c.z); }
    else if (this.phase === 'grid') { const u = this.heat && !this.heat.go ? 0 : ss(LIGHTS - 1.7, LIGHTS - 0.2, this.clock + LIGHTS), f = on(over.s + 11, 5).o.clone(), b = on(over.s - 10.5, over.x * 0.7).o; E.set(f.x, f.y + 3.2, f.z).lerp(V(b.x, b.y + 5.4, b.z), u); A.copy(c).setY(c.y + 2.4).lerp(on(over.s + 9, over.x * 0.4).o.setY(c.y + 2.2), u * 0.6); }
    else { this.camX += (over.x - this.camX) * Math.min(1, this.dt * 6); const b = on(over.s - 10.5, this.camX * 0.7, E).o; E.y = b.y + 5.4 + over.h * 0.4; on(over.s + 10, this.camX * 0.45, A); A.y += 2.1 + over.h * 0.3; }
    E.y = Math.max(E.y, by(E.x - BX, E.z - BZ) + 1.5); const run = this.phase === 'run', q = this.cut ? 1 : 1 - Math.exp(-this.frame * (run ? 11 : 4)); this.cut = false; this.eye.lerp(E, q); this.look.lerp(A, q); this.fov += ((run ? 60 + (r.boost > 0 ? 9 : 0) : 54) - this.fov) * Math.min(1, this.frame * 4); return { eye: this.eye, at: this.look, fov: this.fov };
  }
  private fov = 56; private frame = 0.016;

  // ---------- every frame ----------
  /** a friend's race, seen by the child who is not in it, and the friend on their dinosaur */
  private visit(dt: number) {
    const R = this.rally; if (!R) return; const list: [string, number[], number, boolean][] = []; if (!this.phase && this.near < 400) { for (const [id, h] of R.heard) list.push([id, h.v, h.t, false]); const h = R.running; if (h) for (const b of h.bots) list.push(['c' + b[8], b, h.at, true]); }
    for (const r of [...this.loose]) if (!list.some(([id, v]) => id === r.id && v[8] === r.i)) { this.loose.splice(this.loose.indexOf(r), 1); if (!this.runs.some((q) => q.i === r.i)) this.rest(r.i); }
    for (const [id, v, t, bot] of list) { let r = this.loose.find((q) => q.id === id); if (!r) { r = this.runner(id, v[8], v[0], v[1], bot); this.loose.push(r); } this.puppet(r, v, R.age(t), dt); this.stand(r); }
    if (this.mates) for (const m of this.mates.all) { const r = this.rider(m); if (r) { m.place = this.mount; this.seated.add(m); this.mount(m); } else if (this.seated.delete(m) && m.place === this.mount) m.place = null; }
  }
  private rider(m: Mate) { return (this.phase === 'card' ? undefined : this.runs.find((r) => r.id === m.f.id && r.in > 0.45)) ?? this.loose.find((r) => r.id === m.f.id); }
  private mount = (m: Mate) => { const r = this.rider(m); if (!r || !m.kid) return; const g = m.kid.g as THREE.Object3D, p = r.d.onBack(DINOS[r.i].z, this.b, 0.3 / DINOS[r.i].look.size); g.position.set(p.x, p.y - 0.82, p.z); g.rotation.set(0, r.yaw, 0); };
  update(dt: number, kid: THREE.Vector3, eye: THREE.Vector3) {
    this.near = Math.hypot(kid.x - BX, kid.z - BZ); this.frame = Math.min(dt, 0.05); this.rally?.update(dt); this.visit(this.frame); const show = this.near < 400; this.g.visible = show; if (!show) return; this.t += dt; this.munch = Math.max(0, this.munch - dt); const all = [...this.runs, ...this.loose], R = this.riders, t = this.t; if (this.phase === null) this.dt = this.frame;
    R.begin(); this.dinos.forEach((d, i) => {
      const r = all.find((q) => q.i === i), g = d.g, far = g.position.distanceTo(eye); g.visible = far < 260 && !(r?.bot && Math.hypot(eye.x - g.position.x, eye.z - g.position.z) < 4.4 && this.phase === 'run'); if (!r) { if (far > 110) return; const near = Math.hypot(kid.x - g.position.x, kid.z - g.position.z) < 12, a = Math.atan2(kid.x - g.position.x, kid.z - g.position.z) - g.rotation.y; d.pose(dt, { yaw: near ? clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1) : Math.sin(t * 0.5 + i) * 0.5, happy: near ? 0.3 : 0, low: i === 5 ? 0.5 + Math.sin(t * 0.3) * 0.3 : 0, mouth: Math.sin(t * 1.3 + i * 2) > 0.93 ? 0.6 : 0 }); return; }
      const v = r.in < 1 ? 9 : r.v * r.slow, done = this.phase === 'end' || this.phase === 'card' ? r.s > FULL && v < 1.5 : false; if (far < 170) d.pose(dt, { walk: r.h > 0.3 ? 0.4 : Math.min(3.2, v * (i === 1 ? 0.2 : i === 4 ? 0.2 : 0.15)), happy: done ? 1 : r.boost > 0 ? 0.3 : 0, mouth: r.me && this.munch > 0 ? (Math.sin(t * 24) > 0 ? 0.9 : 0.1) : r.boost > 0 ? 0.5 : 0, up: r.h > 0.4 ? 0.5 : 0, low: i === 5 ? 0.85 : 0, whip: clamp(-r.vx * 0.12, -0.7, 0.7) });
      if (r.bot && g.visible) { g.updateMatrixWorld(); const p = d.onBack(DINOS[i].z, this.a, 0.02); R.ride(i + 1, p, g.quaternion, 0.95); }
      if (v > 9 && r.h < 0.1 && far < 90 && (r.drop -= dt) < 0) { r.drop = r.boost > 0 ? 0.06 : 0.16; this.k.fx.dust(this.b.set(g.position.x - Math.sin(r.yaw) * 1.6, g.position.y + 0.1, g.position.z - Math.cos(r.yaw) * 1.6), 0.6, r.mud > 0 ? 0x5a3a28 : 0xc79a5e); if (r.boost > 0) this.k.sp.burst(this.b.setY(g.position.y + 0.8), 3, [0xffd23f, 0xff8a3c, 0xffffff], 2, 0.16, -1); }
    }); R.end();
    if (this.asked) { const c = this.k.cam.camera; SIDE.forEach((u, i) => { const p = ROAD.at(this.qAt, u), y = by(p.x, p.z); this.plates[i].at(BX + p.x, y + 2.7, BZ + p.z, c); }); }
    if (this.phase === 'run') topCard.show(this.asked ? this.line(this.asked) : null, `🏁 ${Math.min(LAPS, this.lap + 1)} of ${LAPS} &nbsp; ${['', '🥇', '🥈', '🥉', '', '', ''][this.place]} ${place(this.place)}`);
  }
  lights(put: Put) { const { o } = on(0); put('bulb', o.x, o.y + 6.9, o.z, 0xffc93a, 2.4); }
  /** where the right gate is, for tests */ get right() { return this.asked ? SIDE[this.asked.right] : null; } /** the next thing on the road, for tests */ get next() { return this.phase === 'run' ? this.log(this.me) : 99; }
}

