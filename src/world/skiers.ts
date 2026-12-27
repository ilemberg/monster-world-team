// All the monsters on the ski hill: a crowd who ski down, wait in line, ride the chairs up and ski
// down again (some fly off the jumps, now and then one falls over), a ski class that follows its
// teacher and rides the magic carpet back up, fans at the finish, and three racers at the top.
// The crowd is drawn in a few big batches (see actors/bake.ts), so 45 of them cost very little.
import * as THREE from 'three';
import type { Sparkles } from '../fx/sparkles';
import { Kit } from './kit';
import { heightAt, skiAt, LIFT_A } from './terrain';
import { RUN_JUMPS, RUN_LEN, RUN_LINE, runAt } from './pisteLine';
import { skisModel, snowboardModel, poleModel } from './rideModel';
import { bakeMonster, Flock } from '../actors/bake';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

export const RUN = RUN_LEN; /** the short old slope, where the ski class is */ const OLD = 330, K = RUN / OLD;
/** where the racers and the child wait for GO, metres from the top */ export const LINE_UP = 6;
const SNOW = [0xdfe9f8, 0xc4d4ea], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
type Mode = 'ski' | 'queue' | 'chair' | 'top' | 'fall' | 'wait' | 'cheer';
export interface Skier {
  mode: Mode; u: number; v: number; lane: number; amp: number; ph: number; p: THREE.Vector3; yaw: number; roll: number; pitch: number; t: number; hi: number; dy: number; vy: number; flip: number; /** how long this jump takes */ air: number; trick: number; chair: number; seat: number; board: boolean;
  /** the racers are real, moving monsters; everyone else is one of a batch */
  m?: any; g?: THREE.Object3D; name?: string; flock?: Flock; i: number; size: number; home: number; fin: number; /** snow on its face, seconds left */ snow?: number;
}
export interface Lift { hook(k: number, out?: THREE.Vector3): THREE.Vector3; /** how far round each chair is, 0..2 */ at(i: number): number; n: number; /** which way it goes up there */ yaw(k: number): number; from: THREE.Vector3; to: THREE.Vector3; /** a chair the child is on (or is waiting for) */ taken(i: number): boolean }

/** A point across the long run: `w` metres to the left, with the way down there. */
export function across(u: number, w: number, out = V()) { const s = u * RUN, { p, yaw } = runAt(s, -w, out), a = RUN_LINE[Math.max(0, Math.min(RUN - 5, Math.floor(s) - 2))], b = RUN_LINE[Math.max(5, Math.min(RUN, Math.floor(s) + 3))]; return { p, yaw, slope: Math.atan2(b.y - a.y, 5) }; }
/** The same on the old slope. */
function beside(u: number, w: number, out = V()) {
  const p = skiAt(u, out), q = skiAt(Math.min(1, u + 0.012)), o = u > 0.98 ? skiAt(0.968) : null, dx = o ? p.x - o.x : q.x - p.x, dz = o ? p.z - o.z : q.z - p.z, dy = o ? p.y - o.y : q.y - p.y, l = Math.hypot(dx, dz) || 1;
  p.x += (dz / l) * w; p.z -= (dx / l) * w; p.y = heightAt(p.x, p.z);
  return { p, yaw: Math.atan2(dx, dz), slope: Math.atan2(dy, l) };
}
const WORDS = ['Wheeee!', 'Race you to the bottom!', 'Snow in my toes!', 'Look, no hands!', 'Best day ever!', 'Coming through!'];

export class SkiCrowd {
  readonly racers: Skier[] = []; private list: Skier[] = []; private flocks: Flock[] = []; private riders = new Map<number, number>(); private line: Skier[] = [];
  private fans!: Flock; private fanAt: { p: THREE.Vector3; yaw: number; ph: number }[] = []; private kids!: Flock; private teacher!: Flock; private s = 0; private oops = 6; private t = 0;
  private a = across(0.5, 0); /** the fans go wild for this long */ party = 0;

  constructor(private group: THREE.Group, private lift: Lift, private sp: Sparkles) {
    // ---- the crowd: six kinds of monster, five of each
    const kinds: [Record<string, unknown>, boolean, number][] = [
      [{ color: 0x7fd8ff, shape: 'egg', eyes: 1, top: 'tuft', acc: 'scarf', accColor: 0xff4d5e, pattern: 'spots' }, true, 0xff5ca8], [{ color: 0xffc44d, shape: 'round', eyes: 2, top: 'horns', acc: 'scarf', accColor: 0x3d8bff, pattern: 'stripes' }, false, 0x22c9a0],
      [{ color: 0xff9ecb, shape: 'bean', eyes: 3, top: 'ears', acc: 'scarf', accColor: 0x7a5cff }, false, 0xffc928], [{ color: 0x9be15d, shape: 'pear', eyes: 2, top: 'antenna', acc: 'headband', accColor: 0xff8a3c, pattern: 'patches' }, true, 0x3d8bff],
      [{ color: 0xb388ff, shape: 'squat', eyes: 2, top: 'floppy', acc: 'scarf', accColor: 0xffe14d, pattern: 'spots' }, false, 0xff4d5e], [{ color: 0xff7a59, shape: 'drop', eyes: 1, top: 'fin', acc: 'scarf', accColor: 0x22c9a0, pattern: 'stripes' }, false, 0x5ce1e6],
    ];
    const N = 7; kinds.forEach(([spec, board, gear], n) => {
      const f = new Flock(bakeMonster({ teeth: 'grin', size: 0.72, ...spec }, { emo: 'laugh', cheer: board ? 0.55 : 0.15, lean: 0.12, look: [0, 0] }, (m) => this.gear(m, board, gear)), N, group).light(); this.flocks.push(f);
      for (let i = 0; i < N; i++) { const k = n * N + i; this.list.push({ ...this.blank(k), flock: f, i, board, u: (k * 0.618) % 1, v: 8.5 + ((k * 7) % 10) * 0.5, lane: ((k * 5) % 13) - 6, amp: 1.4 + (k % 4) * 0.6, size: 0.9 + ((k * 3) % 5) * 0.07 }); }
    });
    // some of them are already on the chairs
    this.list.forEach((s, k) => { if (k % 3 === 2) { const c = (k * 2 + 1) % lift.n, seat = k % 2 ? 1 : -1; if (this.free(c, seat)) this.board(s, c, seat); } });
    // ---- three racers who wait at the top
    ([['Zippy', 0x5ce1e6, 'egg', 'spikes', true, 0xff4d5e], ['Frosty', 0xe6ecf8, 'round', 'ram', false, 0x3d8bff], ['Wobbles', 0xffb02e, 'bean', 'antenna', false, 0xff5ca8]] as [string, number, string, string, boolean, number][]).forEach(([name, color, shape, top, board, c], i) => {
      const m = makeMonster({ color, shape, eyes: 1 + i, top, acc: 'scarf', accColor: c, teeth: 'grin', size: 0.76 }), g = new THREE.Group(); this.gear(m, board, c); g.add(m.g); group.add(g);
      const s: Skier = { ...this.blank(60 + i), m, g, name, board, mode: 'wait', home: [-4.6, 2.2, 5][i], lane: [-4, 2, 5][i], amp: 1.1, size: 1 }; const a = across(WAIT, s.home); s.p.copy(a.p); s.yaw = a.yaw; this.racers.push(s);
    });
    // ---- fans at the finish, behind a little fence with flags
    const fan = bakeMonster({ color: 0xffd23f, shape: 'round', eyes: 2, top: 'ears', acc: 'cap', accColor: 0xff4d5e, teeth: 'grin', size: 0.62 }, { emo: 'laugh', cheer: 1 }, (m) => { const k = new Kit(); k.cyl(0.03, 0.03, 1.3, 0xc9b48a, 0, -0.5, 0.1).box(0.7, 0.42, 0.03, 0xff5ca8, 0.36, -0.95, 0.1); k.mesh(m.elbows[1]); });
    for (let i = 0; i < 11; i++) { const e = i % 2 ? 1 : -1, a = across(FIN + (Math.floor(i / 2) * 5.4 - 26) / RUN, e * 11.4), p = a.p.clone(); this.fanAt.push({ p, yaw: a.yaw + (e > 0 ? -1 : 1) * 1.45, ph: i * 1.9 }); }
    this.fans = new Flock(fan, this.fanAt.length, group).light();
    { const k = new Kit(), at = (i: number, e: number) => across(FIN + (Math.min(10, i) * 3.2 - 29) / RUN, e * 9.9); for (const e of [-1, 1]) for (let i = 0; i <= 10; i++) { const a = at(i, e), b = at(i + 1, e); k.cyl(0.05, 0.05, 1, i % 2 ? 0xff4d5e : 0x3d8bff, a.p.x, a.p.y + 0.4, a.p.z); if (i < 10) { const m = a.p.clone().lerp(b.p, 0.5), d = b.p.clone().sub(a.p), l = d.length(); k.box(0.05, 0.3, l, i % 2 ? 0xffe14d : 0xff8a3c, m.x, m.y + 0.62, m.z, { ry: Math.atan2(d.x, d.z), rx: -Math.asin(d.y / l) }); } } k.mesh(group); }
    // ---- the ski class: a teacher and five little ones, and the magic carpet that takes them up
    this.kids = new Flock(bakeMonster({ color: 0x9be15d, shape: 'round', eyes: 2, top: 'tuft', acc: 'headband', accColor: 0xff5ca8, teeth: 'one', size: 0.46, eyeSize: 1.2 }, { emo: 'wow', cheer: 0.45 }, (m) => this.gear(m, false, 0xffe14d)), 5, group);
    this.teacher = new Flock(bakeMonster({ color: 0x3d8bff, shape: 'pear', eyes: 1, top: 'horns', acc: 'scarf', accColor: 0xffffff, teeth: 'under', size: 0.85 }, { emo: 'happy', cheer: 0.3 }, (m) => this.gear(m, false, 0xff8a3c)), 1, group);
    { const k = new Kit(), n = 26; for (let i = 0; i < n; i++) { const a = this.belt(i / n), b = this.belt((i + 1) / n), d = b.clone().sub(a), l = d.length(), m = a.clone().add(b).multiplyScalar(0.5), r = { ry: Math.atan2(d.x, d.z), rx: -Math.asin(d.y / l) }; k.box(1.15, 0.12, l + 0.08, i % 2 ? 0x3a4058 : 0x474e6a, m.x, m.y + 0.06, m.z, r); for (const e of [-1, 1]) k.box(0.12, 0.2, l + 0.1, 0xffc928, m.x + Math.cos(r.ry) * 0.64 * e, m.y + 0.08, m.z - Math.sin(r.ry) * 0.64 * e, r); } k.mesh(group); }
  }
  private blank(k: number): Skier { return { mode: 'ski', u: 0, v: 9, lane: 0, amp: 2, ph: k * 1.7, p: V(), yaw: 0, roll: 0, pitch: 0, t: 0, hi: 4 + (k % 9), dy: 0, vy: 0, flip: 0, air: 1, trick: k % 3, chair: -1, seat: 1, board: false, i: 0, size: 1, home: 0, fin: 0 }; }
  /** Skis and poles, or a snowboard, under a monster that is still upright. */
  private gear(m: any, board: boolean, color: number) {
    const s = 1.35, g = board ? snowboardModel(color) : skisModel(color); g.scale.set(s * (board ? 1.3 : 2.1), s * 1.3, s * 1.45); if (board) g.rotation.y = -1.1; g.position.y = -0.09; m.g.add(g);
    if (!board) for (const e of m.elbows) { const p = poleModel(); p.scale.setScalar(1.25); e.add(p); }
  }
  private belt(u: number) { return beside(0.962 - u * 0.2, -10.6).p.clone(); }
  get all() { return [...this.list, ...this.racers]; }
  get actors() { return this.racers.map((r) => r.g!); }

  // ---------- the chairs ----------
  private free(c: number, seat: number) { return !((this.riders.get(c) ?? 0) & (seat > 0 ? 1 : 2)) && !this.lift.taken(c); }
  empty(c: number) { return !this.riders.get(c); }
  private board(s: Skier, c: number, seat: number) { s.mode = 'chair'; s.chair = c; s.seat = seat; this.riders.set(c, (this.riders.get(c) ?? 0) | (seat > 0 ? 1 : 2)); }
  private off(s: Skier) { this.riders.set(s.chair, (this.riders.get(s.chair) ?? 0) & ~(s.seat > 0 ? 1 : 2)); s.chair = -1; }
  private slot(i: number, out: THREE.Vector3) { const f = this.lift.from; out.set(f.x - 1.2 - (i % 9) * 1.35, 0, f.z + 4.2 + Math.floor(i / 9) * 1.5); out.y = heightAt(out.x, out.z); return out; }

  /** The racers get ready beside the child: each on its own spot at the start. */
  lineUp(who = [0, 1, 2]) { this.field = who; for (const i of who) this.ready(this.racers[i]); this.racers.forEach((r, i) => { if (!who.includes(i) && r.mode === 'wait') { const a = across(LINE_UP / RUN, 7.6); r.p.copy(a.p); r.yaw = a.yaw; } }); }
  /** who races now */ field = [0, 1, 2]; /** another browser moves the racers: [metre, .., speed, .., number] of each, and how old that is */ led: { v: number[][]; age: number } | null = null;
  private ready(r: Skier) { { if (r.chair >= 0) this.off(r); const i = this.line.indexOf(r); if (i >= 0) this.line.splice(i, 1); const a = across(LINE_UP / RUN, r.home); r.p.copy(a.p); r.yaw = a.yaw; r.mode = 'wait'; r.u = LINE_UP / RUN; r.fin = 0; r.dy = 0; } }
  go() { this.field.forEach((i) => { const r = this.racers[i]; r.mode = 'ski'; r.u = LINE_UP / RUN; r.v = 4; r.t = 0; r.fin = 0; r.ph = i * 2; }); }

  update(dt: number, kid: THREE.Vector3, race: { on: boolean; u: number }, bump: (s: Skier) => boolean) {
    // a race that this child only looks at: the monsters in it leave whatever they do
    if (this.led && !race.on) for (const v of this.led.v) { const r = this.racers[v[8]]; if (r && r.mode !== 'ski' && r.mode !== 'fall' && v[0] < FIN * RUN) { this.ready(r); r.mode = 'ski'; r.u = v[0] / RUN; r.v = v[2]; r.t = 0; r.ph = v[8] * 2; } }
    this.t += dt; this.party = Math.max(0, this.party - dt); const d2 = kid.distanceToSquared(this.fanAt[5].p), close = d2 < 120 * 120;
    // the first in line hop on when a chair with room comes past
    if (this.line.length && this.line[0].t > 0.5) for (let c = 0; c < this.lift.n; c++) { const k = this.lift.at(c); if (k > 0.002 && k < 0.009) for (const seat of [1, -1]) if (this.line.length && this.line[0].t > 0.5 && this.free(c, seat)) this.board(this.line.shift()!, c, seat); }
    this.oops -= dt; if (this.oops <= 0) { this.oops = 7 + Math.random() * 9; const near = this.list.filter((s) => s.mode === 'ski' && s.dy === 0 && s.p.distanceToSquared(kid) < 70 * 70); if (near.length) this.trip(near[(Math.random() * near.length) | 0]); }
    for (const s of this.list) this.one(s, dt, kid, race, bump);
    for (const s of this.racers) this.one(s, dt, kid, race, bump);
    for (const f of this.flocks) f.done();
    if (close || this.party > 0) { const wild = this.party > 0 || race.on; this.fanAt.forEach((f, i) => { const h = Math.abs(Math.sin(this.t * (wild ? 7 : 4) + f.ph)) * (wild ? 0.55 : 0.2) * (Math.sin(this.t * 0.7 + f.ph) > (wild ? -1 : -0.2) ? 1 : 0); this.fans.set(i, f.p.x, f.p.y + h, f.p.z, 0, f.yaw + Math.sin(this.t * 1.3 + f.ph) * 0.25, Math.sin(this.t * 6 + f.ph) * 0.08, 1, h < 0.03 ? 0.08 : -h * 0.12); }); this.fans.done(); }
    this.school(dt);
  }
  /** Down it goes, over and over in the snow, and up again laughing. */
  trip(s: Skier) { if (s.mode !== 'ski' || s.t < 0) return; s.mode = 'fall'; s.t = 0; if (s.hi < 20) { s.hi = 25; say(['Whoooops!', 'Oof! Snow!', 'I meant to do that!', 'Again! Again!'][(Math.random() * 4) | 0], monsterVoice(s.ph, 0.8)); } }

  private one(s: Skier, dt: number, kid: THREE.Vector3, race: { on: boolean; u: number }, bump: (s: Skier) => boolean) {
    s.t += dt; s.hi -= dt; if (s.snow) s.snow = Math.max(0, s.snow - dt); const t = this.t, near = s.p.distanceToSquared(kid) < 45 * 45; let hop = 0, squash = 0, pose: any = null; s.pitch = 0;
    if (s.mode === 'ski' || s.mode === 'fall') {
      const racing = !!s.m, fall = s.mode === 'fall', u0 = s.u;
      if (racing) { const lead = race.on ? (race.u - s.u) * RUN : 0, want = 17 + s.trick * 0.8 + Math.max(-5.5, Math.min(8, lead * 0.25)); s.v += Math.max(-12 * dt, Math.min(14 * dt, want - s.v)); const o = this.led?.v.find((b) => b[8] === this.racers.indexOf(s)); if (o && this.led) { const at = o[0] + o[2] * this.led.age; if (Math.abs(at - s.u * RUN) > 20) { s.u = at / RUN; s.dy = 0; } s.v = Math.max(0, o[2] + Math.max(-9, Math.min(9, (at - s.u * RUN) * 2.5))); } }
      const v = fall ? s.v * Math.max(0, 1 - s.t * 0.8) : s.v; s.u += (v * dt) / RUN;
      const f = (racing ? 30 : 34 + s.trick * 5) * K, sw = Math.sin(s.u * f + s.ph), fade = Math.min(1, s.u * 12 * K, (1 - s.u) * 9 * K); let w = Math.max(-7.6, Math.min(7.6, s.lane * Math.min(1, 0.4 + s.u * 5 * K) + sw * s.amp * fade)), turn = Math.cos(s.u * f + s.ph) * s.amp * fade;
      // every jump goes over the whole width: up they go, and round
      if (s.dy === 0 && !fall) for (const j of RUN_JUMPS) if (u0 * RUN < j.s && s.u * RUN >= j.s) { s.air = j.air * 0.95; s.vy = (s.air * s.air * 7.5 - j.h) / s.air; s.dy = j.h; s.flip = 0.001; }
      if (s.dy > 0) { s.vy -= 15 * dt; s.dy = Math.max(0, s.dy + s.vy * dt); s.flip += dt; if (s.dy === 0) { squash = 0.25; s.flip = 0; if (near) this.sp.burst(s.p, 14, SNOW, 3, 0.14, -5); } }
      const a = across(Math.min(1, s.u), w, this.a.p); s.p.copy(a.p); s.yaw = a.yaw + Math.max(-0.75, Math.min(0.75, turn * f / RUN * 0.8)); s.pitch = -a.slope * 0.92; s.roll = -Math.max(-0.42, Math.min(0.42, sw * s.amp * 0.24 * fade));
      if (s.dy > 0) { const k = Math.min(1, s.flip / s.air), e = k * k * (3 - 2 * k) * Math.PI * 2; if (s.trick === 0) s.pitch -= e; else if (s.trick === 2) s.yaw += e; s.roll = 0; hop = s.dy + (s.trick === 0 ? Math.sin(k * Math.PI) * 0.5 : 0); }
      if (fall) { const k = Math.min(1, s.t / 1.5), e = 1 - (1 - k) * (1 - k); s.pitch += e * Math.PI * 4; hop = Math.sin(k * Math.PI) * 0.7 + 0.25 * (1 - k); if (near && Math.random() < dt * 30) this.sp.burst(s.p, 3, SNOW, 2.4, 0.15, -5); if (s.t > 1.9) { s.mode = 'ski'; s.t = 0; } }
      else if (near && s.dy === 0 && Math.random() < dt * (6 + Math.abs(sw) * 14)) this.sp.burst(V(s.p.x, s.p.y + 0.1, s.p.z), 2, SNOW, 1.6, 0.12, -4);
      if (near && !fall && s.dy === 0 && s.t > 1 && s.p.distanceToSquared(kid) < 1.7 && bump(s)) this.trip(s);
      if (near && s.hi <= 0 && s.p.distanceToSquared(kid) < 49) { s.hi = 22; say(WORDS[(Math.random() * WORDS.length) | 0], monsterVoice(s.ph, 0.8)); }
      if (racing) pose = { emo: 'laugh', cheer: s.dy > 0 ? 1 : 0.1, lean: 0.22 };
      if (s.u >= 0.995) { if (race.on && racing) { s.mode = 'cheer'; s.fin ||= 1; } else { s.mode = 'queue'; this.line.push(s); } s.t = 0; s.dy = 0; }
      else if (racing && race.on && s.u > FIN) s.fin ||= 1;
    } else if (s.mode === 'queue') {
      const q = this.slot(this.line.indexOf(s), this.a.p), dx = q.x - s.p.x, dz = q.z - s.p.z, d = Math.hypot(dx, dz), go = Math.min(d, dt * 4.2); s.roll = 0;
      if (d > 0.05) { s.p.x += (dx / d) * go; s.p.z += (dz / d) * go; s.yaw = turnTo(s.yaw, Math.atan2(dx, dz), dt * 6); s.t = Math.min(s.t, 0.4); hop = Math.abs(Math.sin(t * 9 + s.ph)) * 0.08; s.roll = Math.sin(t * 9 + s.ph) * 0.07; } else { s.yaw = turnTo(s.yaw, Math.PI / 2 + Math.sin(t * 0.6 + s.ph) * 0.7, dt * 4); hop = Math.max(0, Math.sin(t * 5 + s.ph)) * 0.06; }
      s.p.y = heightAt(s.p.x, s.p.z); if (s.m) pose = { emo: 'happy' };
    } else if (s.mode === 'chair') {
      const k = this.lift.at(s.chair), h = this.lift.hook(k, this.a.p), y = this.lift.yaw(k); s.p.set(h.x - Math.cos(y) * 0.37 * s.seat, h.y - 2.42, h.z + Math.sin(y) * 0.37 * s.seat); s.yaw = y; s.roll = Math.sin(t * 1.3 + s.chair) * 0.04; if (s.m) pose = { emo: 'happy', waveR: 0.5 + 0.5 * Math.sin(t * 5) };
      if (k > 0.988 && k < 1.05) { this.off(s); s.mode = 'top'; s.t = 0; s.u = 0.001; }
      const z = s.m ? 1 : 0.8 * s.size; this.put(s, 0, 0, z, pose, kid); return;
    } else if (s.mode === 'top') {
      const a = across(s.m ? WAIT : 0.003, s.m ? s.home : s.lane * 0.6, this.a.p), dx = a.p.x - s.p.x, dz = a.p.z - s.p.z, d = Math.hypot(dx, dz), go = Math.min(d, dt * 4.5); s.roll = 0;
      if (d > 0.1) { s.p.x += (dx / d) * go; s.p.z += (dz / d) * go; s.yaw = turnTo(s.yaw, Math.atan2(dx, dz), dt * 6); hop = Math.abs(Math.sin(t * 9 + s.ph)) * 0.08; s.p.y = heightAt(s.p.x, s.p.z); if (s.m) pose = { emo: 'happy' }; } else { s.mode = s.m ? 'wait' : 'ski'; s.u = s.m ? WAIT : 0.003; s.t = 0; s.v = s.m ? s.v : 8.5 + Math.random() * 4.5; }
    } else if (s.mode === 'wait') { const by = near && s.p.distanceToSquared(kid) < 200; if (!race.on && by) s.yaw = turnTo(s.yaw, Math.atan2(kid.x - s.p.x, kid.z - s.p.z), dt * 4); s.roll = 0; pose = { emo: race.on ? 'brave' : 'happy', waveR: by && !race.on ? 0.5 + 0.5 * Math.sin(t * 6 + s.ph) : 0, hop: race.on ? Math.abs(Math.sin(t * 6 + s.ph)) * 0.12 : 0, lookAt: by ? [kid.x, kid.y + 1.2, kid.z] : undefined };
      if (by && s.hi <= 0 && !race.on) { s.hi = 40; say(['Race me! I am super fast!', 'Want to race? I go zoom!', 'Bet you cannot catch me!'][s.i % 3 || (s.ph | 0) % 3], monsterVoice(s.m.seed, s.m.size)); } }
    else { // at the finish: jumping about until everyone is there
      s.yaw = turnTo(s.yaw, Math.atan2(kid.x - s.p.x, kid.z - s.p.z), dt * 4); s.roll = 0; pose = { emo: 'laugh', cheer: 1, hop: Math.abs(Math.sin(t * 6 + s.ph)) * 0.3 };
      if (!race.on && s.t > 7) { s.mode = 'queue'; this.line.push(s); s.t = 0; }
    }
    this.put(s, hop, squash, s.size, pose, kid);
  }
  /** the child skis: nobody stands right in front of the camera */ clear = false;
  private put(s: Skier, hop: number, squash: number, size: number, pose: any, kid: THREE.Vector3) {
    const k = this.clear ? THREE.MathUtils.smoothstep(Flock.eye.distanceTo(s.p), 3.4, 6.2) + 0.001 : 1; size *= k; if (s.g && s.g.scale.x !== k) s.g.scale.setScalar(k);
    if (s.flock) { s.flock.set(s.i, s.p.x, s.p.y + 0.06 + hop, s.p.z, s.pitch, s.yaw, s.roll, size, squash); return; }
    s.g!.position.set(s.p.x, s.p.y + 0.06 + hop, s.p.z); s.g!.rotation.set(s.pitch, s.yaw, s.roll, 'YXZ');
    if (s.p.distanceToSquared(kid) < 110 * 110) { if (pose?.lookAt) { const y = s.yaw, dx = kid.x - s.p.x, dz = kid.z - s.p.z; pose = { ...pose, lookAt: undefined, look: [Math.max(-0.7, Math.min(0.7, Math.atan2(Math.sin(Math.atan2(dx, dz) - y), Math.cos(Math.atan2(dx, dz) - y)))), 0] }; } if (s.snow && s.snow > 0) pose = { ...pose, cream: Math.min(1, s.snow / 1.8), emo: 'laugh' }; poseMonster(s.m, this.t + s.ph, pose ?? {}); }
  }
  /** Slow wide turns behind the teacher, then up on the carpet, one after the other. */
  private school(dt: number) {
    const down = 0.2 * OLD / 3.4, up = 0.2 * OLD / 2.6, all = down + up; this.s = (this.s + dt) % all;
    for (let i = 0; i < 6; i++) {
      const f = i ? this.kids : this.teacher, n = i ? i - 1 : 0; let c = (this.s - i * 1.15 + all) % all;
      if (c < down) { const u = 0.762 + (c / down) * 0.2, sw = Math.sin(c * 0.75), a = beside(u, -7.2 + sw * 1.9, this.a.p); f.set(n, a.p.x, a.p.y + 0.05 + (i ? Math.abs(Math.sin(this.t * 6 + i)) * 0.05 : 0), a.p.z, -a.slope * 0.9, a.yaw + Math.cos(c * 0.75) * 0.5, -sw * 0.12 + (i ? Math.sin(this.t * 5 + i * 2) * 0.08 : 0)); }
      else { const k = (c - down) / up, p = this.belt(k), q = this.belt(Math.min(1, k + 0.02)), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; f.set(n, p.x, p.y + 0.16, p.z, -Math.atan2(q.y - p.y, l) * 0.5, Math.atan2(q.x - p.x, q.z - p.z) || Math.PI, Math.sin(this.t * 2 + i) * 0.04); }
    }
    this.kids.done(); this.teacher.done();
  }
}
/** the racers' place at the top, and the finish, as parts of the whole run */ const WAIT = (LINE_UP + 2) / RUN, FIN = (RUN - 34) / RUN;
const turnTo = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
