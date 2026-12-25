// One basketball game: 2 on 2 or 3 on 3, first to 15. Everything here is sums, no physics engine:
// the players run, pass, steal, jump, shoot and dunk, the monsters think for themselves, and every
// monster has its own silly trick. The child is one of the players, or nobody is (monsters who play
// on their own while the child walks by).
import * as THREE from 'three';
import type { Sparkles } from '../../fx/sparkles';
import type { VoiceStyle } from '../../audio/voice';
import { newPose, type BallerSpec, type Pose, type Rig } from './ballers';
import { sfx } from '../../audio/sfx';

export const CX = 25, CZ = 110, HL = 12.2, HW = 6.5, FLOOR = 0.035, RIM_Y = 3.05, THREE_R = 6.3;
/** the hoop each team throws at: the child's team at the right one, always */
export const RIM = [new THREE.Vector3(CX + 10.95, RIM_Y, CZ), new THREE.Vector3(CX - 10.95, RIM_Y, CZ)];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), G = 14.5, TAU = Math.PI * 2, rnd = Math.random;
const pick = <T,>(a: T[]) => a[(rnd() * a.length) | 0], turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
export type Move = 'play' | 'shoot' | 'dunk' | 'hang' | 'super' | 'dizzy' | 'nap' | 'sneeze' | 'spin' | 'trip' | 'grab' | 'blown';
export type SuperKind = 'rocket' | 'giant' | 'pogo';
const KID: BallerSpec = { id: 'kid', name: 'You', icon: '⭐', can: '', num: 1, trick: 'king', speed: 6.6, jump: 1.15, near: 0.95, far: 0.6, steal: 0.6, reach: 1.2, look: {}, lines: [] };

export class Man {
  readonly p = V(); vx = 0; vz = 0; vy = 0; face = 0; move: Move = 'play'; t = 0; dur = 1; cool = 0; trickT = 6 + rnd() * 8; think = rnd() * 0.3; hold = 0; side = 1; sideT = 0; spot = (rnd() * 6) | 0; spotT = 0; up = 0; jumped = false; phase = rnd() * 6; belly = 0; arms = 1; joy = 0; sad = 0; talk = 0; dribT = 0;
  readonly q: Pose = newPose(); readonly from = V(); readonly to = V(); style = 0; peak = 1.6; auto = false; perfect = false; tall: number; r: number; pace = 1; wantX = 0; wantZ = 0; size = 1; let = false;
  constructor(readonly spec: BallerSpec, readonly team: 0 | 1, readonly n: number, readonly rig: Rig | null) { this.tall = rig?.tall ?? 1.9; this.r = rig ? Math.max(0.42, rig.wide * 0.8) : 0.42; }
  get kid() { return !this.rig; }
  get grounded() { return this.p.y <= 0.001; }
  start(m: Move, dur: number) { this.move = m; this.t = 0; this.dur = dur; }
}
export interface Hands { /** east */ x: number; /** south */ z: number; hold: boolean; jump: boolean; act: boolean; turbo: boolean; power: boolean }
export interface MatchTools { sp: Sparkles; say(text: string, v: VoiceStyle): void; /** short words on the screen */ shout(text: string): void; shake(k: number): void; /** the crowd goes wild (0..1) */ hype(k: number): void; scored(team: 0 | 1, points: number, by: Man, how: 'dunk' | 'shot' | 'super'): void; halfway(): void; over(won: boolean): void }

export class Match {
  readonly men: Man[] = []; readonly kid: Man | null = null; readonly score: [number, number] = [0, 0]; phase: 'ready' | 'play' | 'pause' | 'over' = 'ready'; clock = 0; readonly goal = 15; private half = false; private after = 0;
  readonly ball = { p: V(CX, 0.3, CZ), v: V(), by: null as Man | null, last: null as Man | null, /** only this team may take it for a moment */ only: null as 0 | 1 | null, onlyT: 0, lock: 0, fire: 0, spin: 0, hidden: false, fly: null as null | { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; h: number; pass: Man | null; good: boolean; points: number; by: Man; near: boolean; how: 'dunk' | 'shot' } };
  hands: Hands = { x: 0, z: 0, hold: false, jump: false, act: false, turbo: false, power: false }; /** 0..1, full = the super dunk is ready */ star = 0; /** scores in a row by the child */ row = 0; superKind: SuperKind = 'rocket'; /** 0..1: time runs slower during a big dunk */ slow = 0; private call = 0; netT = [0, 0]; bend = [0, 0]; stats = { points: 0, dunks: 0, passes: 0, steals: 0, blocks: 0 };
  constructor(private T: MatchTools, mates: Rig[], foes: Rig[], /** 0 easy .. 1 hard */ readonly hard: number, withKid: boolean, /** a small child: everything a bit kinder */ readonly kind: number) {
    if (withKid) { this.kid = new Man(KID, 0, 0, null); this.men.push(this.kid); } mates.forEach((r) => this.men.push(new Man(r.spec, 0, this.men.length, r))); foes.forEach((r, i) => this.men.push(new Man(r.spec, 1, i, r)));
    for (const m of this.men) { m.pace = m.kid ? 1 : m.team === 0 ? (withKid ? 0.92 : 0.8) : withKid ? 0.68 + 0.27 * hard : 0.8; m.rig?.team(m.team); } const s = this.men.length / 2; for (const t of [0, 1] as const) this.team(t).forEach((m, i) => { m.p.set(CX + (t ? 1 : -1) * (3.2 + (i % 2) * 2.4), 0, CZ + (i - (s - 1) / 2) * 3.6); m.face = t ? -Math.PI / 2 : Math.PI / 2; });
  }
  /** how hard they play right now: they try harder when they are behind, and easier when they are far ahead */
  private get edge() { return this.kid ? clamp(this.hard + clamp((this.score[0] - this.score[1] - 3) * 0.08, -0.35, 0.4), 0, 1) : this.hard; }
  team(t: 0 | 1) { return this.men.filter((m) => m.team === t); }
  /** the ball goes to this team and the game starts */
  begin(t: 0 | 1) { const m = t === 0 && this.kid ? this.kid : pick(this.team(t)); this.give(m); this.phase = 'play'; }
  resume() { if (this.phase === 'pause') this.phase = 'play'; }
  private foes(m: Man) { return this.men.filter((q) => q.team !== m.team); }
  private nearest(m: Man, list = this.foes(m)) { let b = list[0], d = 99; for (const q of list) if (q !== m) { const e = flat(q.p, m.p); if (e < d) { d = e; b = q; } } return { m: b, d }; }
  private give(m: Man) { const b = this.ball; b.by = m; b.last = m; b.fly = null; b.only = null; b.hidden = false; m.hold = 0; m.dribT = 0; m.let = false; b.lock = 0.5; if (m.move === 'nap') m.move = 'play'; for (const q of this.men) if (q !== m) { q.belly = 0; } }
  private loose(v: THREE.Vector3, only: 0 | 1 | null = null, secs = 0) { const b = this.ball; if (b.by) b.by.belly = 0; b.by = null; b.fly = null; b.v.copy(v); b.hidden = false; b.only = only; b.onlyT = secs; b.lock = 0.25; }
  /** where the ball is while somebody has it */
  private handAt(m: Man, out: THREE.Vector3) {
    const s = Math.sin(m.face), c = Math.cos(m.face), w = m.r; // right hand side is -x of the body
    if (m.move === 'super' && this.superKind === 'giant') { out.set(m.p.x + s * 0.5 * m.size, m.p.y + m.tall * m.size * 1.02, m.p.z + c * 0.5 * m.size); return; }
    if (m.up > 0.02) { const h = m.tall * (0.62 + 0.62 * m.up) + (m.arms - 1) * 0.5, f = (w + 0.15) * (1 - 0.35 * m.up) + (m.arms - 1) * 0.55 * (1 - m.up * 0.2); out.set(m.p.x + s * f, m.p.y + h, m.p.z + c * f); return; }
    const u = Math.abs(Math.cos(m.dribT * 7.2)), top = m.kid ? 0.98 : m.tall * 0.46, f = w * 0.75 + 0.18, r = w * 0.55 + 0.18; out.set(m.p.x + s * f - c * r, Math.max(m.p.y, 0) + 0.26 + (top - 0.26) * u, m.p.z + c * f + s * r);
  }
  private leap(m: Man, h: number) { m.vy = Math.sqrt(2 * G * h); }
  shoot(m: Man) { if (m.move !== 'play' || !m.grounded) return; m.start('shoot', 1); m.let = false; m.perfect = false; m.auto = !m.kid; this.leap(m, m.kid ? 1.15 : Math.min(1.7, m.spec.jump)); const r = RIM[m.team]; m.face = Math.atan2(r.x - m.p.x, r.z - m.p.z); }
  private chance(m: Man, d: number) {
    const s = m.spec, open = clamp((this.nearest(m).d - 0.7) / 1.1, 0, 1), base = d < 3 ? s.near : d < THREE_R ? s.near * 0.62 + s.far * 0.38 : d < 9 ? s.far : s.far * Math.max(0.12, 1 - (d - 9) * 0.13), lead = this.score[m.team] - this.score[1 - m.team];
    if (m.kid) return base * (0.8 + 0.2 * open) + this.kind * 0.12 - Math.min(0, lead) * 0.04 - Math.max(0, lead - 4) * 0.02; if (!this.kid) return base * 0.8; if (m.team === 0) return base * (0.7 + 0.25 * open);
    return base * (0.62 + 0.3 * this.edge - this.kind * 0.12) * (0.72 + 0.28 * open) - Math.max(0, lead) * 0.07;
  }
  private release(m: Man) {
    const b = this.ball, r = RIM[m.team], d = flat(m.p, r), hot = m.kid && this.row >= 3, good = m.perfect || hot || rnd() < this.chance(m, d), to = r.clone(); m.let = true; m.belly = 0; if (!good) { const a = rnd() * TAU; to.x += Math.cos(a) * 0.36; to.z += Math.sin(a) * 0.4; to.y += 0.1; }
    const from = V(); this.handAt(m, from); b.by = null; b.hidden = false; b.last = m; b.fly = { from, to, t: 0, dur: 0.5 + d * 0.052, h: 0.9 + d * 0.17, pass: null, good, points: d > THREE_R ? 3 : 2, by: m, near: false, how: 'shot' };
    if (m.perfect) this.T.sp.burst(from, 22, [0x7af07a, 0xffffff], 3, 0.1, 0);
    // a monster who stands close jumps to block it
    for (const f of this.foes(m)) if (!f.kid && f.grounded && f.move === 'play' && flat(f.p, m.p) < 2.1 && rnd() < 0.3 + 0.35 * (f.team ? this.edge : 0.5)) this.leap(f, f.spec.jump);
  }
  /** near enough for a dunk? */
  dunkRange(m: Man) { return m.kid ? (this.hands.turbo ? 5.4 : 4.5) : m.spec.trick === 'boing' ? 5.6 : m.spec.trick === 'stretch' ? 3.4 : 2.6 + m.spec.jump * 0.8; }
  dunk(m: Man) {
    if (m.move !== 'play') return; const r = RIM[m.team], a = Math.atan2(m.p.z - r.z, m.p.x - r.x), long = m.spec.trick === 'stretch'; m.from.copy(m.p); m.face = Math.atan2(r.x - m.p.x, r.z - m.p.z); m.style = m.kid ? (rnd() * 4) | 0 : m.spec.trick === 'boing' ? 3 : m.spec.trick === 'disco' ? 2 : (rnd() * 2) | 0; const reach = m.tall * 1.24;
    if (long) { m.to.copy(m.p); m.peak = 0.3; } else { const out = 0.42 + m.r * 0.5; m.to.set(r.x + Math.cos(a) * out, Math.max(0.35, RIM_Y + 0.12 - reach), r.z + Math.sin(a) * out); m.to.x = clamp(m.to.x, CX - HL + 0.8, CX + HL - 0.8); m.peak = m.spec.trick === 'boing' ? 3.2 : m.kid ? 1.15 : 0.7; }
    if (m.kid) this.lastSuper = false; m.start('dunk', 0.52 + flat(m.p, m.to) * 0.075 + (m.spec.trick === 'boing' ? 0.35 : 0)); this.T.hype(0.4);
    if (m.team === 0 && m.kid) for (const f of this.foes(m)) if (f.grounded && f.move === 'play' && flat(f.p, m.p) < 2.4 && rnd() < 0.6) this.leap(f, f.spec.jump * 0.8);
  }
  /** the super dunk, from anywhere on the court */
  power(m: Man) {
    if (!this.superReady || m.move !== 'play' || !m.grounded) return false; this.star = 0; this.superKind = pick(['rocket', 'giant', 'pogo'] as SuperKind[]); const r = RIM[m.team]; m.from.copy(m.p); m.to.set(r.x - 0.75, 1.0, r.z); m.face = Math.PI / 2; m.start('super', this.superKind === 'giant' ? 2.3 : 1.9); this.lastSuper = true; this.T.hype(1); return true;
  }
  /** the child is in the middle of a super dunk (also while hanging on the ring after it) */
  get superOn() { const k = this.kid; return !!k && (k.move === 'super' || k.move === 'hang' && this.lastSuper); }
  private lastSuper = false;
  get superReady() { return this.star >= 1 && !!this.kid && this.ball.by === this.kid; }
  private points(m: Man, n: number, how: 'dunk' | 'shot' | 'super') {
    const t = m.team, b = this.ball, r = RIM[t]; sfx('net', { at: r }); sfx('cheer', { at: r, near: 12, vol: t ? 0.4 : 0.8 }); if (how !== 'shot') sfx('boing', { at: r, rate: 0.7 }); this.score[t] += n; this.netT[t] = 0.6; if (how !== 'shot') this.bend[t] = how === 'super' ? 1.6 : 1; this.loose(V((t ? 1 : -1) * 0.8, -2.5, (rnd() - 0.5) * 0.8), (1 - t) as 0 | 1, 3); b.p.set(r.x, r.y - 0.45, r.z); this.after = 0.9;
    for (const q of this.men) { if (q.team === t) q.joy = 1.5; else q.sad = 1.1; } if (m.kid) { this.row++; this.stats.points += n; if (how !== 'shot') this.stats.dunks++; this.add(0.34); } else if (t === 1) this.row = 0; else if (b.last === m && this.lastPass === this.kid && this.kid) { this.stats.passes++; this.add(0.3); }
    this.T.sp.burst(V(r.x, r.y - 0.2, r.z), how === 'shot' ? 36 : how === 'super' ? 160 : 80, t ? [0xff8a8a, 0xffffff] : [0xffe14d, 0x6bb8ff, 0xffffff, 0xff7ab8], how === 'super' ? 9 : 5, 0.13, -4); this.T.hype(t === 0 ? 1 : 0.6); this.T.scored(t, n, m, how); this.lastPass = null;
    if (this.score[t] >= this.goal) { this.phase = 'over'; this.clock = 0; this.T.over(t === 0); } else if (!this.half && Math.max(...this.score) * 2 >= this.goal) { this.half = true; this.wantHalf = 1.3; }
  }
  private lastPass: Man | null = null; private wantHalf = 0;
  private add(k: number) { const was = this.star; this.star = Math.min(1, this.star + k); if (was < 1 && this.star >= 1 && this.kid) this.T.sp.burst(this.kid.p.clone().add(V(0, 1.4, 0)), 50, [0xffe14d, 0xffffff], 4, 0.12, 0); }
  pass(m: Man, to?: Man) {
    const b = this.ball; if (b.by !== m || m.move !== 'play') return; const own = this.team(m.team).filter((q) => q !== m), hx = this.hands.x, hz = this.hands.z, aim = m.kid && Math.hypot(hx, hz) > 0.3;
    const score = (o: Man) => { const dx = o.p.x - m.p.x, dz = o.p.z - m.p.z, l = Math.hypot(dx, dz) || 1; return aim ? (dx * hx + dz * hz) / l : this.nearest(o).d + (o.kid ? 3 : 0) - l * 0.1; }, q = to ?? own.slice().sort((a, c) => score(c) - score(a))[0]; if (!q) return;
    const from = V(); this.handAt(m, from); from.y = Math.max(from.y, m.tall * 0.6); let catcher = q; const near = flat(m.p, q.p); for (const f of this.foes(m)) { if (f.move !== 'play') continue; const ux = (q.p.x - m.p.x) / (near || 1), uz = (q.p.z - m.p.z) / (near || 1), al = (f.p.x - m.p.x) * ux + (f.p.z - m.p.z) * uz, off = Math.abs((f.p.x - m.p.x) * -uz + (f.p.z - m.p.z) * ux); if (al > 1 && al < near - 0.8 && off < 0.75 && rnd() < (f.kid ? 1 : f.team ? 0.1 + 0.3 * this.edge : 0.2)) { catcher = f; break; } }
    const d = flat(m.p, catcher.p), dur = 0.16 + d * 0.036; b.by = null; b.hidden = false; m.belly = 0; m.cool = 0.4; m.start('grab', 0.22); m.face = Math.atan2(q.p.x - m.p.x, q.p.z - m.p.z); b.fly = { from, to: V(catcher.p.x + catcher.vx * dur, catcher.tall * 0.6, catcher.p.z + catcher.vz * dur), t: 0, dur, h: 0.25 + d * 0.03, pass: catcher, good: true, points: 0, by: m, near: false, how: 'shot' }; this.lastPass = catcher === q ? m : null;
  }
  private steal(m: Man) {
    const b = this.ball; if (m.cool > 0 || m.move !== 'play') return; m.cool = m.kid ? 0.45 : 1.6; m.start('grab', 0.3); const h = b.by; if (!h || h.team === m.team || b.lock > 0 || h.move === 'super' || h.move === 'dunk' || h.move === 'hang') return; const d = flat(h.p, m.p); if (d > (m.kid ? 1.95 : 0.7 + m.spec.reach)) return; m.face = Math.atan2(h.p.x - m.p.x, h.p.z - m.p.z); if (m.spec.trick === 'stretch') m.arms = 1.9;
    const ok = rnd() < (m.kid ? 0.72 - 0.3 * this.edge + this.kind * 0.15 : m.spec.steal * (m.team ? 0.35 + 0.5 * this.edge : 0.6)); if (!ok) return; h.start('dizzy', 0.45); this.give(m); this.T.sp.burst(m.p.clone().add(V(0, 1.2, 0)), 14, [0xffffff, 0xffe14d], 3, 0.09, -2); if (m.kid) { this.stats.steals++; this.add(0.25); this.T.shout(pick(['Got it!', 'Stolen!', 'Mine now!'])); this.T.hype(0.5); }
  }
  private block(f: Man, m: Man) { const b = this.ball; m.belly = 0; if (b.by === m) this.handAt(m, b.p); const s = f.team ? -1 : 1; this.loose(V(s * (2 + rnd() * 2), 3.5, (rnd() - 0.5) * 6)); if (m.move === 'dunk' || m.move === 'shoot') m.start('dizzy', 0.5); this.T.sp.burst(b.p.clone(), 26, [0xffffff, 0xff8a3c], 4, 0.12, -2); this.T.shout(f.kid ? pick(['BLOCKED!', 'No way!', 'Not today!']) : 'Blocked!'); if (f.kid) { this.stats.blocks++; this.add(0.34); } this.T.hype(0.7); }

  // ---------- the monsters' heads ----------
  private spots(t: 0 | 1, i: number): [number, number] { const s = t ? -1 : 1, r = RIM[t], q = [[2.2, 4.4], [2.2, -4.4], [6.6, 3.6], [6.6, -3.6], [7.4, 0], [3.4, 0.6]][i % 6]; return [r.x - s * q[0], CZ + q[1]]; }
  private brain(m: Man, dt: number) {
    const b = this.ball, h = b.by, T = this.T; let tx = m.p.x, tz = m.p.z, sp = m.spec.speed * m.pace; m.think -= dt; m.sideT -= dt; m.spotT -= dt; if (m.sideT <= 0) { m.sideT = 0.8 + rnd(); m.side = rnd() < 0.5 ? -1 : 1; } const tick = m.think <= 0; if (tick) m.think = 0.22 + rnd() * 0.1; const near = this.nearest(m), rim = RIM[m.team], mine = RIM[1 - m.team];
    if (h === m) {
      m.hold += dt; const d = flat(m.p, rim), kid = this.kid && m.team === 0 ? this.kid : null; tx = rim.x; tz = rim.z;
      if (tick && b.lock <= 0) {
        const kd = kid ? this.nearest(kid).d : 0, late = m.hold > 5 + (1 - this.edge) * 1.5;
        if (kid && this.call > 0) { this.call = 0; return this.pass(m, kid); }
        if (kid && m.hold > 1.1 && kd > 1.5 && rnd() < 0.3) return this.pass(m, kid);
        if (d < this.dunkRange(m) && m.hold > 0.6 && (near.d > 0.9 || rnd() < 0.45)) return m.spec.jump > 0.75 || m.spec.trick === 'stretch' ? this.dunk(m) : this.shoot(m);
        if (d < 8.8 && d > 3.2 && near.d > 1.5 && m.hold > 0.9 && rnd() < m.spec.far * 0.32) return this.shoot(m);
        if (late && d < 9.5) return this.shoot(m);
        if (near.d < 1.2 && m.hold > 0.8 && rnd() < 0.22) return this.pass(m);
        if (m.spec.trick === 'disco' && near.d < 1.7 && m.cool <= 0 && rnd() < 0.35) { m.cool = 5; m.start('spin', 0.8); if (near.m.move === 'play' && near.m.grounded) { near.m.start('dizzy', near.m.kid ? 0.7 : 1.1); } T.say(pick(m.spec.lines), m.rig!.voice); m.talk = 1.2; return; }
      }
      // round the ones who are in the way
      for (const f of this.foes(m)) { const dx = f.p.x - m.p.x, dz = f.p.z - m.p.z, e = Math.hypot(dx, dz), ax = (tx - m.p.x) / (d || 1), az = (tz - m.p.z) / (d || 1); if (e < 2.6 && dx * ax + dz * az > 0) { const s = Math.abs(dx * -az + dz * ax) > 0.25 ? -Math.sign(dx * -az + dz * ax) : m.side; tx += -az * s * (2.8 - e) * 2.4; tz += ax * s * (2.8 - e) * 2.4; } }
      if (m.spec.trick === 'gulp') m.belly += (1 - m.belly) * Math.min(1, dt * 5);
    } else if (h ? h.team === m.team : b.fly && !b.fly.pass ? b.fly.by.team === m.team : b.fly?.pass ? b.fly.pass.team === m.team : false) {
      if (b.fly?.pass === m) { tx = b.fly.to.x; tz = b.fly.to.z; }
      else if (b.fly && !b.fly.pass) { tx = rim.x - (m.team ? -1 : 1) * 1.6; tz = rim.z + (m.n - 1) * 1.4; }
      else { if (m.spotT <= 0) { m.spotT = 1.8 + rnd() * 1.6; let best = -99; for (let i = 0; i < 6; i++) { const [x, z] = this.spots(m.team, i); let s = rnd() * 1.4; for (const q of this.men) if (q !== m) s += Math.min(3, Math.hypot(q.p.x - x, q.p.z - z)) * (q.team === m.team ? 0.7 : 0.45); if (s > best) { best = s; m.spot = i; } } } const [x, z] = this.spots(m.team, m.spot); tx = x; tz = z; sp *= 0.9; }
    } else if (h || b.fly) {
      // guard: between the one I look after and our own hoop
      const foe = this.foes(m), own = this.team(m.team); let mark = foe[m.n % foe.length]; if (h && mark !== h) { const free = this.nearest(h, own).d > 2.6; if (free && this.nearest(h, own.filter((q) => !q.kid)).m === m) mark = h; } const has = mark === h, k = this.kid ? (m.team ? this.edge : 0.6) : 0.5, gap = has ? 1.15 + (1 - k) * 0.9 : 1.9, dx = mine.x - mark.p.x, dz = mine.z - mark.p.z, l = Math.hypot(dx, dz) || 1; tx = mark.p.x + (dx / l) * Math.min(gap, l * 0.6); tz = mark.p.z + (dz / l) * Math.min(gap, l * 0.6); if (!has && h) { tx += (h.p.x - tx) * 0.22; tz += (h.p.z - tz) * 0.22; } if (m.joy > 0.3) sp *= 0.55;
      if (tick && h && h.move === 'play' && flat(h.p, m.p) < 0.6 + m.spec.reach && m.cool <= 0 && rnd() < (h.kid ? 0.08 + 0.17 * this.edge - this.kind * 0.05 : 0.2)) this.steal(m);
    } else {
      // nobody has it: the nearest one of each team runs for it
      const may = b.only == null || b.only === m.team, own = this.team(m.team).filter((q) => !q.kid || flat(q.p, b.p) < 1.4), first = own.every((q) => q === m || flat(q.p, b.p) >= flat(m.p, b.p)); if (may && first) { tx = b.p.x + b.v.x * 0.3; tz = b.p.z + b.v.z * 0.3; if (b.p.y > m.tall + 0.4 && b.v.y < 1 && flat(m.p, b.p) < 1.2 && m.grounded && rnd() < dt * 5) this.leap(m, m.spec.jump * 0.8); } else { const [x, z] = may ? this.spots(m.team, m.n * 2) : [CX + (m.team ? 1 : -1) * 4.5, CZ + (m.n - 0.8) * 2.6]; tx = x; tz = z; }
    }
    // silly things
    if ((m.trickT -= dt) <= 0 && this.phase === 'play' && m.grounded) {
      m.trickT = 9 + rnd() * 9; const far = flat(m.p, b.p);
      if (m.spec.trick === 'sneeze') { m.start('sneeze', 1.35); m.auto = false; T.say('Ah... ah... ACHOO!', m.rig!.voice); return; } if (m.spec.trick === 'nap' && h !== m && far > 3) { m.start('nap', 2.4); return; } if (m.spec.trick === 'zippy' && h !== m) { m.start('trip', 0.9); return; }
      if (near.d > 1 && rnd() < 0.6) { T.say(pick(m.spec.lines), m.rig!.voice); m.talk = 1.6; }
    }
    const dx = tx - m.p.x, dz = tz - m.p.z, d = Math.hypot(dx, dz), v = Math.min(sp * (h === m ? 0.9 : 1), d * 4); m.wantX = d > 0.12 ? (dx / d) * v : 0; m.wantZ = d > 0.12 ? (dz / d) * v : 0;
  }
  private human(m: Man) {
    const a = this.hands, b = this.ball, l = Math.hypot(a.x, a.z), k = l > 1 ? 1 / l : 1, sp = m.spec.speed * (a.turbo ? 1.32 : 1) * (b.by === m ? 0.94 : 1); m.wantX = a.x * k * sp; m.wantZ = a.z * k * sp; const mine = b.by === m;
    if (a.power && mine && this.power(m)) return;
    if (a.jump) { if (mine) { if (m.grounded) { if (flat(m.p, RIM[0]) < this.dunkRange(m)) this.dunk(m); else this.shoot(m); } } else if (m.grounded) { this.leap(m, 1.35); m.jumped = true; } }
    if (a.act) { if (mine) this.pass(m); else if (b.by && b.by.team === 0) this.call = 1.4; else this.steal(m); }
  }

  // ---------- one step ----------
  step(dt: number) {
    const b = this.ball, play = this.phase === 'play'; this.clock += dt; this.call = Math.max(0, this.call - dt); this.after = Math.max(0, this.after - dt); for (let i = 0; i < 2; i++) { this.netT[i] = Math.max(0, this.netT[i] - dt); this.bend[i] = Math.max(0, this.bend[i] - dt * 1.3); } b.lock = Math.max(0, b.lock - dt); if (b.only != null && (b.onlyT -= dt) <= 0) b.only = null;
    if (play && this.wantHalf > 0 && (this.wantHalf -= dt) <= 0 && this.kid) { this.phase = 'pause'; this.T.halfway(); }
    let slow = 0; for (const m of this.men) {
      if (this.kid && m.team) m.pace = 0.68 + 0.27 * this.edge;
      m.t += dt; m.cool = Math.max(0, m.cool - dt); m.joy = Math.max(0, m.joy - dt); m.sad = Math.max(0, m.sad - dt); m.talk = Math.max(0, m.talk - dt); m.dribT += dt * (this.ball.by === m ? 1 : 0); m.wantX = m.wantZ = 0; m.arms += (1 - m.arms) * Math.min(1, dt * 6);
      if (m.move === 'play' && play) { if (m.kid) this.human(m); else this.brain(m, dt); } this.act(m, dt); if (m.kid && (m.move === 'dunk' || m.move === 'super' || m.move === 'hang')) slow = 1;
      // walking
      const free = m.move === 'play' || m.move === 'shoot' || m.move === 'grab' || m.move === 'spin' || m.move === 'dizzy' || m.move === 'nap' || m.move === 'sneeze', k = 1 - Math.exp(-(m.kid ? 13 : 8) * (m.grounded ? 1 : 0.18) * dt); if (free) { m.vx += (m.wantX - m.vx) * k; m.vz += (m.wantZ - m.vz) * k; if (m.move === 'shoot') { m.vx *= 1 - dt * 3; m.vz *= 1 - dt * 3; } } else if (m.move === 'trip' || m.move === 'blown') { m.vx *= 1 - dt * 1.6; m.vz *= 1 - dt * 1.6; } else m.vx = m.vz = 0;
      m.p.x = clamp(m.p.x + m.vx * dt, CX - HL + 0.3, CX + HL - 0.3); m.p.z = clamp(m.p.z + m.vz * dt, CZ - HW + 0.2, CZ + HW - 0.2); if (free || m.move === 'trip' || m.move === 'blown') { const air = !m.grounded; m.vy -= G * dt; m.p.y = Math.max(0, m.p.y + m.vy * dt); if (m.p.y <= 0) { m.vy = 0; if (air) this.landed(m); } }
      const v = Math.hypot(m.vx, m.vz); if (v > 0.6 && (m.move === 'play' || m.move === 'spin')) m.face += turn(Math.atan2(m.vx, m.vz) - m.face) * Math.min(1, dt * 12); else if (m.move === 'play' && this.ball.by !== m) m.face += turn(Math.atan2(b.p.x - m.p.x, b.p.z - m.p.z) - m.face) * Math.min(1, dt * 6); m.phase += dt * (v * (m.kid ? 1.6 : 1.9 / Math.max(0.7, m.rig!.m.size)) + 0.001);
    }
    this.slow += (slow - this.slow) * Math.min(1, dt * 8);
    // nobody stands inside another one
    for (let i = 0; i < this.men.length; i++) for (let j = i + 1; j < this.men.length; j++) { const a = this.men[i], c = this.men[j]; if (a.move === 'dunk' || c.move === 'dunk' || a.move === 'super' || c.move === 'super' || Math.abs(a.p.y - c.p.y) > 1.1) continue; const dx = c.p.x - a.p.x, dz = c.p.z - a.p.z, d = Math.hypot(dx, dz) || 0.01, r = a.r + c.r; if (d < r) { const wa = a.kid ? 0.35 : c.kid ? 0.65 : 0.5, o = (r - d) * Math.min(1, dt * 14); a.p.x -= (dx / d) * o * wa; a.p.z -= (dz / d) * o * wa; c.p.x += (dx / d) * o * (1 - wa); c.p.z += (dz / d) * o * (1 - wa); } }
    this.moveBall(dt);
  }
  private landed(m: Man) { m.jumped = false; m.q.squash = 0.25; if (m.spec.trick === 'stomp') { this.T.shake(0.5); for (const q of this.men) if (q !== m && q.grounded && q.move === 'play' && flat(q.p, m.p) < 4.2) this.leap(q, 0.35); this.T.sp.burst(m.p.clone().add(V(0, 0.2, 0)), 24, [0xd9c9a8, 0xffffff], 4, 0.12, -1); } }
  /** what the ones do who are not just running */
  private act(m: Man, dt: number) {
    const b = this.ball, mine = b.by === m;
    if (m.move === 'shoot') {
      m.up = Math.min(1, m.up + dt * 6); const top = Math.sqrt((2 * (m.kid ? 1.15 : Math.min(1.7, m.spec.jump))) / G);
      if (mine) { if (m.kid) { const hold = this.hands.hold; if (!hold && m.t < 0.17) m.auto = true; if (m.auto ? m.t >= top * 0.95 : !hold || m.t > top + 0.24) { m.perfect = !m.auto && Math.abs(m.t - top) < 0.105; this.release(m); } } else if (m.t >= top * 0.92) this.release(m); }
      if (m.t > 0.2 && m.grounded) { m.move = 'play'; m.auto = false; if (mine) this.release(m); }
    } else if (m.move === 'dunk') {
      const u = Math.min(1, m.t / m.dur), e = u; m.up = Math.min(1, u * 1.8); m.p.lerpVectors(m.from, m.to, e); m.p.y = m.to.y * e + 4 * m.peak * u * (1 - u); m.face = Math.atan2(RIM[m.team].x - m.p.x, RIM[m.team].z - m.p.z); if (m.spec.trick === 'stretch') m.arms = 1 + Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5) * 3.2;
      if (mine && u > 0.25 && u < 0.95) for (const f of this.foes(m)) if (f.p.y > 0.3 && flat(f.p, m.p) < (f.kid ? 1.7 : 1.1) && !f.let) { if (f.kid || (m.kid ? rnd() < 0.1 * this.edge * (1 - this.kind) : rnd() < 0.25)) { this.block(f, m); return; } f.let = true; }
      if (u >= 1) { const ok = mine; m.start('hang', m.spec.trick === 'stretch' ? 0.3 : m.kid ? 0.55 : 0.4); m.from.copy(m.p); if (ok) { b.by = null; this.points(m, 2, 'dunk'); this.T.shake(0.35); } }
    } else if (m.move === 'super') this.superStep(m, dt);
    else if (m.move === 'hang') { m.up = 1; m.arms = m.spec.trick === 'stretch' ? 4.2 * (1 - m.t / m.dur) + 1 : m.arms; m.p.copy(m.from); m.p.y = m.from.y + Math.sin(m.t * 14) * 0.05; if (m.t > m.dur) { m.move = 'play'; m.vy = 0; m.vx = m.team ? 1.5 : -1.5; m.up = 0; } }
    else {
      m.up = Math.max(0, m.up - dt * 7); if (m.move === 'play') return; const u = m.t / m.dur;
      if (m.move === 'sneeze' && !m.auto && u > 0.62) { m.auto = true; const s = Math.sin(m.face), c = Math.cos(m.face); this.T.sp.burst(V(m.p.x + s * 0.7, m.tall * 0.6, m.p.z + c * 0.7), 40, [0xd8ffb0, 0xffffff, 0x9be15d], 6, 0.11, -1); this.T.shake(0.2); for (const q of this.men) { if (q === m) continue; const dx = q.p.x - m.p.x, dz = q.p.z - m.p.z, d = Math.hypot(dx, dz); if (d < 4 && (dx * s + dz * c) / (d || 1) > 0.3) { q.vx += (dx / d) * 7; q.vz += (dz / d) * 7; if (q.move === 'play') q.start('blown', 0.5); if (b.by === q && !q.kid) this.loose(V(s * 5, 3, c * 5)); } } if (mine) this.loose(V(s * 7, 3.5, c * 7)); else if (!b.by && flat(b.p, m.p) < 4) { b.v.x += s * 6; b.v.z += c * 6; b.v.y += 2; } m.vx = -s * 3; m.vz = -c * 3; }
      if (m.move === 'trip' && m.t < dt * 1.5) { m.vx = Math.sin(m.face) * 5; m.vz = Math.cos(m.face) * 5; } if (m.move === 'nap' && (mine || b.fly?.pass === m)) m.t = m.dur; if (m.t >= m.dur) { m.move = 'play'; m.auto = false; }
    }
  }
  private superStep(m: Man, dt: number) {
    const r = RIM[0], k = this.superKind, u = Math.min(1, m.t / m.dur), T = this.T; m.up = Math.min(1, u * 2.5); m.face = Math.atan2(r.x - m.p.x || 0.01, r.z - m.p.z);
    if (k === 'rocket') { const e = u < 0.3 ? 0 : (u - 0.3) / 0.7, q = e * e * (3 - 2 * e); m.p.set(m.from.x + (m.to.x - m.from.x) * q, u < 0.3 ? (u / 0.3) * 2.6 : 2.6 + Math.sin(q * Math.PI) * 2.6 + (m.to.y - 2.6) * q, m.from.z + (m.to.z - m.from.z) * q); T.sp.burst(m.p.clone().add(V(0, 0.1, 0)), 5, [0xff8a1f, 0xffe14d, 0xff5a3c], 2.4, 0.16, -1); }
    else if (k === 'giant') { const g = Math.min(1, u / 0.3), w = clamp((u - 0.28) / 0.5, 0, 1); m.size = 1 + g * 1.25; m.p.set(m.from.x + (r.x - 1.9 - m.from.x) * w, w > 0 && w < 1 ? Math.abs(Math.sin(w * Math.PI * 4)) * 0.35 : 0, m.from.z + (r.z - m.from.z) * w); const st = Math.floor(w * 4); if (w > 0 && w < 1 && st !== m.style) { m.style = st; T.shake(0.5); for (const f of this.foes(m)) if (f.grounded) this.leap(f, 0.5); } }
    else { const hops = 3, x = Math.min(0.9999, u) * hops, i = Math.floor(x), f = x - i, pts = [m.from, ...this.foes(m).slice(0, 2).map((q) => V(q.p.x, q.tall, q.p.z)), m.to]; while (pts.length < 4) pts.splice(2, 0, V((m.from.x + m.to.x) / 2, 0.4, CZ)); const a = pts[i], c = pts[i + 1]; m.p.set(a.x + (c.x - a.x) * f, a.y + (c.y - a.y) * f + Math.sin(f * Math.PI) * 2.3, a.z + (c.z - a.z) * f); if (i !== m.style && i > 0) { const q = this.foes(m)[i - 1]; if (q) { q.q.squash = 0.6; q.start('dizzy', 1.2); } T.sp.burst(m.p.clone(), 20, undefined, 3, 0.12, -1); } m.style = i; }
    for (const f of this.foes(m)) if (f.move === 'play' && k !== 'pogo' && u > 0.35 && flat(f.p, m.p) < 2.2) { f.start('blown', 0.8); const dx = f.p.x - m.p.x, dz = f.p.z - m.p.z, d = Math.hypot(dx, dz) || 1; f.vx = (dx / d) * 6; f.vz = (dz / d + (dz >= 0 ? 0.6 : -0.6)) * 6; this.leap(f, 0.6); }
    if (u >= 1) { m.size = 1; if (k === 'giant') { m.start('hang', 0.35); m.from.copy(m.p); } else { m.start('hang', 0.7); m.p.copy(m.to); m.from.copy(m.to); } this.ball.by = null; this.points(m, 3, 'super'); T.shake(0.8); }
  }
  private moveBall(dt: number) {
    const b = this.ball, h = b.by; b.spin += dt * 8;
    if (h) { this.handAt(h, b.p); b.hidden = h.belly > 0.4 && h.move !== 'shoot'; if (h.belly > 0.4 && h.move === 'shoot') b.hidden = h.t < 0.2; return; } b.hidden = false;
    const f = b.fly; if (f) {
      f.t += dt; const u = Math.min(1, f.t / f.dur); if (f.pass && f.pass.move !== 'super') f.to.set(f.pass.p.x, f.pass.p.y + f.pass.tall * 0.6, f.pass.p.z); b.p.lerpVectors(f.from, f.to, u); b.p.y += Math.sin(u * Math.PI) * f.h; if (this.row >= 3 && f.by.kid && !f.pass) this.T.sp.burst(b.p.clone(), 3, [0xff8a1f, 0xffe14d], 1, 0.13, 1);
      if (!f.pass && u < 0.45) for (const q of this.foes(f.by)) if (q.p.y > 0.25 && flat(q.p, b.p) < (q.kid ? 1.05 : 0.7) && b.p.y < q.p.y + q.tall * 1.35 && !q.let) { if (q.kid || rnd() < (f.by.kid ? 0.18 * this.edge : 0.35)) { f.by.move = 'play'; this.block(q, f.by); return; } q.let = true; }
      if (u >= 1) { if (f.pass) { this.give(f.pass); this.lastPass = f.pass.team === f.by.team ? f.by : null; if (f.pass.team !== f.by.team && f.pass.kid) { this.stats.steals++; this.add(0.25); this.T.shout('Got it!'); } } else if (f.good) this.points(f.by, f.points, f.how); else { const s = f.by.team ? 1 : -1, a = rnd() * 2.4 - 1.2; b.fly = null; b.v.set(s * Math.cos(a) * (1.5 + rnd() * 2.4), 3 + rnd() * 1.6, Math.sin(a) * 3); this.netT[f.by.team] = 0.25; if (f.by.kid) this.T.shout(pick(['Boing!', 'So close!', 'Off the rim!'])); this.T.hype(0.25); } } return;
    }
    // rolling and bouncing about
    b.v.y -= G * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.27) { if (b.v.y < -1) sfx('ball', { at: b.p, vol: Math.min(1, -b.v.y / 6) }); b.p.y = 0.27; b.v.y = Math.abs(b.v.y) > 1 ? -b.v.y * 0.68 : 0; b.v.x *= 0.9; b.v.z *= 0.9; } if (Math.abs(b.p.x - CX) > HL + 0.1) { b.p.x = CX + Math.sign(b.p.x - CX) * (HL + 0.1); b.v.x *= -0.7; } if (Math.abs(b.p.z - CZ) > HW + 0.1) { b.p.z = CZ + Math.sign(b.p.z - CZ) * (HW + 0.1); b.v.z *= -0.7; }
    if (this.phase !== 'play' || b.lock > 0 || this.after > 0.25) return; let best: Man | null = null, bd = 9; for (const m of this.men) { if ((m.move !== 'play' && m.move !== 'grab') || (b.only != null && b.only !== m.team)) continue; const d = flat(m.p, b.p) - (m.kid ? 0.25 : 0), top = m.p.y + m.tall * 1.3; if (d < m.r + 0.42 && b.p.y < top && d < bd) { bd = d; best = m; } } if (best) { const own = b.last?.team === best.team; this.give(best); if (best.kid && !own) this.T.hype(0.2); }
  }

  // ---------- how they look ----------
  private pq = V();
  pose(dt: number, t: number) {
    const b = this.ball; for (const m of this.men) {
      const q = m.q, v = Math.hypot(m.vx, m.vz), mine = b.by === m; q.run = m.grounded && m.move !== 'nap' ? Math.min(1, v / 3) : 0; q.phase = m.phase; q.air = clamp(m.p.y * 1.4, 0, 1); q.up = m.up; q.both = m.move === 'dunk' ? m.style === 1 || m.style === 3 : m.move === 'super' || m.move === 'hang'; q.dribble = mine && m.up < 0.05 && m.belly < 0.3 ? Math.abs(Math.cos(m.dribT * 7.2)) : null; q.squash = Math.max(0, q.squash - dt * 1.4); q.belly = m.belly; q.arms = m.arms; q.size = m.size; q.grab = m.move === 'grab' ? Math.sin(Math.min(1, m.t / m.dur) * Math.PI) : 0; q.sleep = m.move === 'nap'; q.talk = m.talk > 0 ? 1 : 0;
      const u = clamp(m.t / m.dur, 0, 1); q.lean = Math.min(0.3, v * 0.03); q.tilt = q.spin = q.flip = 0; q.cheer = m.joy > 0 && m.grounded && !mine ? 0.9 : 0; q.emo = m.joy > 0 ? 'laugh' : m.sad > 0 ? 'sad' : 'happy';
      if (m.move === 'dunk') { q.emo = 'laugh'; if (m.style === 2) q.spin = u * TAU; if (m.style === 3) q.flip = u * TAU; q.lean = 0.2; } if (m.move === 'super') { q.emo = 'laugh'; if (this.superKind === 'rocket') q.spin = u * u * TAU * 4; if (this.superKind === 'pogo') q.flip = (u * 3) % 1 * TAU; }
      if (m.move === 'spin') { q.spin = u * TAU * 2; q.emo = 'laugh'; } if (m.move === 'dizzy') { q.tilt = Math.sin(m.t * 13) * 0.22 * (1 - u * 0.5); q.emo = 'wow'; } if (m.move === 'nap') { q.lean = 0.28 + Math.sin(m.t * 2.5) * 0.1; q.emo = 'neutral'; } if (m.move === 'sneeze') { q.lean = u < 0.6 ? -0.45 * (u / 0.6) : 0.6 * (1 - (u - 0.6) / 0.4); q.emo = 'wow'; q.sleep = u > 0.3 && u < 0.75; } if (m.move === 'trip') { q.flip = Math.min(1, u * 1.4) * TAU; q.emo = 'wow'; } if (m.move === 'blown') { q.flip = -Math.min(1, u * 1.2) * TAU; q.emo = 'wow'; }
      this.pq.copy(b.p); q.look = [this.pq.x, this.pq.y, this.pq.z]; if (m.rig) { m.rig.g.position.set(m.p.x, m.p.y + FLOOR, m.p.z); m.rig.g.rotation.set(0, m.face, 0); m.rig.pose(t + m.n * 1.7 + m.team * 3.1, q); }
    }
  }
}
