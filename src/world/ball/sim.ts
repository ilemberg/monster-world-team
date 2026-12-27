// What all ball games have in common, in sums without physics: who plays, how they walk, and how the browser that works
// the game out (the host) and the one that shows it (`mirror`) keep each other told. Every browser moves its own child at
// once; the friend's child stands where the friend's own picture stands; monsters and the ball come from the host.
import * as THREE from 'three';
import { newPose, type BallerSpec, type Pose, type Rig } from '../court/ballers';
import { Feed, r2, swing } from './feed';
import { FLOOR } from './plan';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], rnd = Math.random, flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const TAU = Math.PI * 2, turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export interface Slot { team: 0 | 1; /** the browser of a child */ kid?: string; name?: string; /** 1 = the easier side (reading track) */ kind?: number; mon?: string; /** a job of its own (a goalkeeper): no child takes that place */ role?: string }
export interface Setup { n: number; mode: string; men: Slot[]; /** 0 easy .. 1 hard */ hard: number; goal: number; name: string; icon: string }
export interface Hands { x: number; z: number; hold: boolean; jump: boolean; act: boolean; turbo: boolean; power: boolean }
export interface Tools {
  me: string; rig(id: string): Rig; where(id: string): { p: THREE.Vector3; face: number } | null; /** to the other browser */ out(what: string, d: unknown[]): void;
  /** the rest is seen and heard in both browsers */ burst(p: THREE.Vector3, n: number, cols?: number[], v?: number, size?: number, g?: number): void; say(m: Body, text: string): void; /** words on the screen: for one child, or for everybody */ title(text: string, m?: Body): void; sound(name: string, at: THREE.Vector3, vol?: number, rate?: number, /** not told to the other browser */ here?: boolean): void; hype(k: number): void; shake(k: number): void;
  /** a point, with the words for it */ scored(team: 0 | 1, points: number, by: Body | null, how: string): void; half(): void; over(won: 0 | 1 | -1): void; /** something of one game only (`Game.more`) */ fx(what: string, ...d: unknown[]): void;
}
export const KID: BallerSpec = { id: '', name: '', icon: '', can: '', look: {}, num: 0, trick: 'zippy', speed: 7.4, jump: 1.2, near: 0.7, far: 0.7, steal: 0.7, reach: 1.1, lines: [] };

/** somebody who plays */
export class Body {
  readonly p = V(); vx = 0; vz = 0; vy = 0; face = 0; move = 'play'; t = 0; dur = 1; cool = 0; think = rnd() * 0.3; phase = rnd() * 6; joy = 0; sad = 0; talk = 0; wantX = 0; wantZ = 0; readonly q: Pose = newPose(); readonly aim = V(); aimT = 0; pace = 1; size = 1;
  /** a child: 0..1, full = something super is ready */ star = 0; /** counts of what this child did, for the card at the end */ readonly stats: Record<string, number> = {}; tall: number; r: number; /** free for each game */ k = 0; alive = true; role = '';
  constructor(readonly spec: BallerSpec, readonly team: 0 | 1, readonly n: number, readonly rig: Rig | null, readonly id: string | null, readonly own: boolean, readonly kind: number, readonly name: string) { this.tall = rig?.tall ?? 1.9; this.r = rig ? Math.max(0.42, rig.wide * 0.8) : 0.42; }
  get kid() { return !this.rig; }
  get far() { return !this.rig && !this.own; }
  get grounded() { return this.p.y <= 0.001; }
  start(m: string, dur: number) { this.move = m; this.t = 0; this.dur = dur; }
  add(what: string, n = 1) { this.stats[what] = (this.stats[what] ?? 0) + n; }
}
export interface Snap { t: number; ph: string; sc: [number, number]; /** x, y, z, face, move, time in it, how long, star, alive */ m: (number | string)[][]; b: number[]; e?: unknown }

export abstract class Sim {
  readonly men: Body[] = []; readonly kids: Body[]; me: Body | null = null; phase: 'ready' | 'play' | 'pause' | 'over' = 'ready'; score: [number, number] = [0, 0]; clock = 0; readonly feed = new Feed<Snap>(); hands: Hands = { x: 0, z: 0, hold: false, jump: false, act: false, turbo: false, power: false }; protected half = false;
  constructor(readonly T: Tools, readonly set: Setup, readonly mirror: boolean, /** the middle, half as long, half as wide */ readonly B: { x: number; z: number; l: number; w: number }) {
    const n = [0, 0]; for (const q of set.men) { const r = q.kid ? null : T.rig(q.mon!), m = new Body(r ? r.spec : KID, q.team, n[q.team]++, r, q.kid ?? null, !!q.kid && q.kid === T.me, q.kind ?? 0, r ? r.spec.name : q.name ?? 'Friend'); this.men.push(m); m.role = q.role ?? ''; if (m.own) this.me = m; r?.team(q.team); m.p.set(B.x + (m.team ? 1 : -1) * B.l * 0.45, 0, B.z + (m.n ? (m.n % 2 ? 1 : -1) * 2.4 : 0)); m.face = m.team ? -Math.PI / 2 : Math.PI / 2; }
    this.kids = this.men.filter((m) => m.kid); for (const m of this.men) if (m.rig) m.pace = this.team(m.team).some((q) => q.kid) ? 0.92 : 0.66 + 0.28 * set.hard;
  }
  team(t: 0 | 1) { return this.men.filter((m) => m.team === t); }
  foes(m: Body) { return this.men.filter((q) => q.team !== m.team); }
  /** 0..1: monsters try harder when they are behind, easier when they are far ahead */
  get edge() { return clamp(this.set.hard + clamp((this.score[0] - this.score[1] - 1) * 0.12, -0.4, 0.4), 0, 1); }
  /** how easy it should be for the children who play */ get ease() { return this.kids.reduce((a, m) => a + m.kind, 0) / Math.max(1, this.kids.length); }
  /** the game starts; `first` = the children who were right, the fastest first */
  begin(_first: string[]) {}
  resume() { if (this.phase === 'pause') this.phase = 'play'; }
  /** the own child begins to do something: the other browser shows it too */
  tell(m: Body) { if (m.own) this.T.out('mv', [m.move, r2(m.dur)]); }
  got(id: string, what: string, d: any[]) { const m = this.men.find((q) => q.id === id); if (!m) return; if (what === 'mv') m.start(d[0], d[1]); else if (what === 'star') m.star = d[0]; else this.event(m, what, d); }
  protected abstract event(m: Body, what: string, d: any[]): void;
  protected abstract brain(m: Body, dt: number): void;
  protected abstract human(m: Body, dt: number): void;
  protected abstract play(dt: number): void;
  /** the ball (and what else moves) as numbers, and from them */
  protected abstract ballOut(): number[]; protected abstract ballIn(a: number[], b: number[], k: number, last: Snap): void;
  protected extra(): unknown { return undefined; } protected extraIn(_e: unknown) {}
  /** where this one may walk */ protected keep(m: Body) { const B = this.B; m.p.x = clamp(m.p.x, B.x - B.l + 0.3, B.x + B.l - 0.3); m.p.z = clamp(m.p.z, B.z - B.w + 0.3, B.z + B.w - 0.3); }
  leap(m: Body, h: number) { if (m.grounded) m.vy = Math.sqrt(29 * h); }
  protected goTo(m: Body, x: number, z: number, sp: number) { const dx = x - m.p.x, dz = z - m.p.z, d = Math.hypot(dx, dz), v = Math.min(sp, d * 5); m.wantX = d > 0.1 ? (dx / d) * v : 0; m.wantZ = d > 0.1 ? (dz / d) * v : 0; return d; }
  /** the stick, for the own child */
  protected stick(m: Body, speed = m.spec.speed, turbo = 1.3) { const a = this.hands, l = Math.hypot(a.x, a.z), k = (l > 1 ? 1 / l : 1) * speed * (a.turbo ? turbo : 1); m.wantX = a.x * k; m.wantZ = a.z * k; return l; }
  /** where to look while standing */ protected look(_m: Body): THREE.Vector3 | null { return null; }
  protected free(m: Body) { return m.move === 'play' || m.move === 'kick' || m.move === 'throw' || m.move === 'hit'; }

  step(dt: number) {
    this.clock += dt; if (this.mirror) this.show(); const go = this.phase === 'play';
    for (const m of this.men) {
      m.t += dt; m.cool = Math.max(0, m.cool - dt); m.joy = Math.max(0, m.joy - dt); m.sad = Math.max(0, m.sad - dt); m.talk = Math.max(0, m.talk - dt); if (m.move !== 'play' && m.t >= m.dur && !(this.mirror && m.rig)) { m.move = 'play'; }
      if (m.far) { this.farStep(m, dt); continue; } if (this.mirror && !m.own) { m.phase += dt * Math.hypot(m.vx, m.vz) * (1.9 / Math.max(0.7, m.rig!.m.size)); continue; }
      m.wantX = m.wantZ = 0; if (go) { if (m.own) this.human(m, dt); else this.brain(m, dt); }
      const k = 1 - Math.exp(-(m.kid ? 13 : 8) * (m.grounded ? 1 : 0.25) * dt); if (this.free(m)) { m.vx += (m.wantX - m.vx) * k; m.vz += (m.wantZ - m.vz) * k; } else { m.vx *= 1 - dt * 2.4; m.vz *= 1 - dt * 2.4; }
      m.p.x += m.vx * dt; m.p.z += m.vz * dt; this.keep(m); const air = !m.grounded; m.vy -= 14.5 * dt; m.p.y = Math.max(0, m.p.y + m.vy * dt); if (m.p.y <= 0) { m.vy = 0; if (air) m.q.squash = 0.25; }
      const v = Math.hypot(m.vx, m.vz), at = v > 0.6 && this.free(m) ? Math.atan2(m.vx, m.vz) : this.free(m) ? (() => { const l = this.look(m); return l ? Math.atan2(l.x - m.p.x, l.z - m.p.z) : m.face; })() : m.face; m.face += turn(at - m.face) * Math.min(1, dt * 11); m.phase += dt * (v * (m.kid ? 1.6 : 1.9 / Math.max(0.7, m.rig!.m.size)) + 0.001);
    }
    for (let i = 0; i < this.men.length; i++) for (let j = i + 1; j < this.men.length; j++) { const a = this.men[i], c = this.men[j]; if (!a.alive || !c.alive || Math.abs(a.p.y - c.p.y) > 1.2) continue; const dx = c.p.x - a.p.x, dz = c.p.z - a.p.z, d = Math.hypot(dx, dz) || 0.01, r = a.r + c.r; if (d >= r) continue; const fa = a.far || this.mirror && !a.own, fc = c.far || this.mirror && !c.own; if (fa && fc) continue; const wa = fa ? 0 : fc ? 1 : a.kid ? 0.35 : c.kid ? 0.65 : 0.5, o = (r - d) * Math.min(1, dt * 14); a.p.x -= (dx / d) * o * wa; a.p.z -= (dz / d) * o * wa; c.p.x += (dx / d) * o * (1 - wa); c.p.z += (dz / d) * o * (1 - wa); }
    this.play(dt);
  }
  private farStep(m: Body, dt: number) { const w = this.T.where(m.id!), ox = m.p.x, oz = m.p.z; if (w && flat(w.p, this.B) < 40) { m.p.set(w.p.x, Math.max(0, w.p.y - FLOOR), w.p.z); if (m.p.y < 0.03) m.p.y = 0; m.face = w.face; } const k = Math.min(1, dt * 8), d = Math.max(dt, 1e-3); m.vx += (clamp((m.p.x - ox) / d, -14, 14) - m.vx) * k; m.vz += (clamp((m.p.z - oz) / d, -14, 14) - m.vz) * k; }

  // ---------- two browsers ----------
  snap(): Snap { return { t: Math.round(performance.now()), ph: this.phase, sc: this.score, m: this.men.map((m) => [r2(m.p.x), r2(m.p.y), r2(m.p.z), r2(m.face), m.move, r2(m.t), r2(m.dur), r2(m.star), m.alive ? 1 : 0, r2(m.joy), r2(m.sad)]), b: this.ballOut().map(r2), e: this.extra() }; }
  /** go on from here (the other one left) */
  load(s: Snap) { this.phase = s.ph as Sim['phase']; this.score = [...s.sc]; s.m.forEach((a, i) => { const m = this.men[i]; if (!m) return; const w = a as any[]; m.p.set(w[0], w[1], w[2]); m.face = w[3]; m.star = m.kid ? w[7] : 0; m.alive = !!w[8]; }); this.ballIn(s.b, s.b, 0, s); if (s.e !== undefined) this.extraIn(s.e); }
  private show() {
    const f = this.feed.at(); if (!f) return; const { a, b, k } = f, l = this.feed.last!; this.score = [...b.sc]; this.phase = (l.ph === 'over' ? 'over' : b.ph) as Sim['phase'];
    this.men.forEach((m, i) => { const x = a.m[i] as any[], y = b.m[i] as any[]; if (!x || !y) return; m.alive = !!y[8]; if (m.own) { if (y[7] < m.star || y[7] >= 1 || Math.abs(y[7] - m.star) > 0.01) m.star = y[7]; m.joy = Math.max(m.joy, y[9]); m.sad = Math.max(m.sad, y[10]); return; } m.joy = y[9]; m.sad = y[10]; m.star = y[7]; if (m.far) return; const ox = m.p.x, oz = m.p.z; m.p.set(x[0] + (y[0] - x[0]) * k, Math.max(0, x[1] + (y[1] - x[1]) * k), x[2] + (y[2] - x[2]) * k); m.face = swing(x[3], y[3], k); const dt = Math.max(0.001, (b.t - a.t) / 1000); void ox; void oz; m.vx = (y[0] - x[0]) / dt; m.vz = (y[2] - x[2]) / dt; if (m.move !== y[4] || y[5] < m.t - 0.4) { m.move = y[4]; m.t = y[5]; m.dur = y[6]; } });
    this.ballIn(a.b, b.b, k, l); if (b.e !== undefined) this.extraIn(b.e);
  }

  // ---------- how they look ----------
  /** each game adds its own moves */ protected moves(_m: Body, _q: Pose, _u: number) {} /** and what only its own body can do, after the pose */ protected after(_m: Body, _u: number) {}
  abstract readonly eye: THREE.Vector3;
  pose(dt: number, t: number) {
    for (const m of this.men) {
      const q = m.q, v = Math.hypot(m.vx, m.vz), u = clamp(m.t / m.dur, 0, 1); q.run = m.grounded ? Math.min(1, v / 3) : 0; q.phase = m.phase; q.air = clamp(m.p.y * 1.4, 0, 1); q.up = 0; q.both = false; q.grab = 0; q.squash = Math.max(0, q.squash - dt * 1.4); q.size = m.size; q.talk = m.talk > 0 ? 1 : 0; q.lean = Math.min(0.3, v * 0.03); q.tilt = q.spin = q.flip = 0; q.cheer = m.joy > 0 && m.grounded ? 0.9 : 0; q.emo = m.joy > 0 ? 'laugh' : m.sad > 0 ? 'sad' : 'happy'; q.look = [this.eye.x, this.eye.y + FLOOR, this.eye.z];
      if (m.move === 'fly') { q.flip = -Math.min(1, u * 1.2) * TAU; q.emo = 'wow'; } if (m.move === 'dizzy') { q.tilt = Math.sin(m.t * 13) * 0.22 * (1 - u * 0.5); q.emo = 'wow'; } this.moves(m, q, u);
      if (m.rig) { m.rig.g.position.set(m.p.x, m.p.y + FLOOR, m.p.z); m.rig.g.rotation.set(0, m.face, 0); m.rig.g.visible = true; m.rig.pose(t + m.n * 1.7 + m.team * 3.1, q); this.after(m, u); }
    }
  }
}
