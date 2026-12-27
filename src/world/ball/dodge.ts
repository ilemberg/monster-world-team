// Monster dodgeball: four soft balls, a line in the middle nobody crosses. A hit is a point, and whoever is hit only spins
// round for a moment: nobody ever sits out. Hold jump and let go = throw at the one with the ring (the stick picks another
// one), jump without a ball = over it, E = catch (a point too), F = THE BIG BALL once the ring of stars is full.
// Who is hit is decided in the browser of the child who is hit, by what that child sees; the host decides for monsters.
import * as THREE from 'three';
import { HOW } from '../../ui/hud';
import { DODGE as B, FLOOR } from './plan';
import { Body, clamp, flat, pick, rnd, Sim, V, type Setup, type Slot, type Snap, type Tools } from './sim';
import { Game, type Info, type Park } from './base';
import { Board, type Shown } from './board';
import { Fans, fence, lamp, painted, type Ground } from './site';
import { r2 } from './feed';
import type { Pose } from '../court/ballers';

const L = B.l, W = B.w, G = 9, R = 0.29, BIG = 0.95, PI = Math.PI, COLS = [0xff4d6d, 0xffc928, 0x3ecf6a, 0x9b6bff];
Object.assign(HOW, { dodge: ['Hold Space and let go to throw, Space jumps over balls, E catches, Shift runs faster', 'Hold ✕ and let go to throw, ✕ jumps over balls, □ catches, R2 runs faster'] } as Record<string, [string, string]>);
/** where a team throws: the first one stands in the west and throws to the east */
const side = (t: 0 | 1) => (t ? -1 : 1);

export class Ball {
  readonly p = V(); readonly v = V(); by: Body | null = null; /** who threw it */ who: Body | null = null; /** flying, and it counts */ live = false; big = false; spin = 0; idle = 0; /** seconds it still counts for a child whose browser says so a little later */ hot = 0; readonly hits = new Set<Body>(); readonly seen = new Set<Body>(); /** what the own child did with it, until the host says the same */ guess: { n: number; t: number } | null = null;
  constructor(readonly i: number) {}
  get r() { return this.big ? BIG : R; }
}

export class DodgeSim extends Sim {
  readonly balls = [0, 1, 2, 3].map((i) => new Ball(i)); private mid = V(B.x, 0.8, B.z); charge = 0; private chT = 0; private sent = 0; private acks: Record<string, number> = {}; private stop = 0; target: Body | null = null;
  get eye() { return (this.balls.find((b) => b.live) ?? null)?.p ?? this.mid; } get edge() { return clamp(0.3 + this.set.hard * 0.5 + (this.score[0] - this.score[1]) * 0.09, 0.03, 1); }
  has(m: Body) { return this.balls.find((b) => b.by === m) ?? null; }
  protected ballOut() { return this.balls.flatMap((b) => [b.p.x, b.p.y, b.p.z, b.by ? this.men.indexOf(b.by) : -1, b.who ? this.men.indexOf(b.who) : -1, (b.live ? 1 : 0) + (b.big ? 2 : 0)]); }
  protected ballIn(a: number[], b: number[], k: number, last: Snap) {
    const ack = (last.e as any)?.a?.[this.T.me] ?? 0, now = performance.now(); for (const o of this.balls) {
      const j = o.i * 6; if (o.guess && (ack >= o.guess.n && now - o.guess.t > 280 && !(o.live && now - o.guess.t < 900) || now - o.guess.t > 1500)) o.guess = null; if (o.guess) continue;
      const live = !!(b[j + 5] & 1), who = this.men[b[j + 4]] ?? null; if (live && (!o.live || who !== o.who)) o.hits.clear(); o.live = live; o.big = !!(b[j + 5] & 2); o.who = who; o.by = this.men[b[j + 3]] ?? null; if (this.mirror && o.by?.own) continue;
      const x = V(a[j] + (b[j] - a[j]) * k, a[j + 1] + (b[j + 1] - a[j + 1]) * k, a[j + 2] + (b[j + 2] - a[j + 2]) * k), d = o.p.distanceTo(x); o.spin += d * 2.4; if (this.mirror) o.p.lerp(x, d > 7 ? 1 : 0.6); else o.p.copy(x);
    }
  }
  protected extra() { return { a: this.acks }; }
  protected extraIn(e: any) { if (!this.mirror) this.acks = { ...e.a }; }
  load(s: Snap) { super.load(s); this.half = Math.max(...s.sc) >= Math.ceil(this.set.goal / 2); }
  /** the child who answered right gets three of the four balls for the own side */
  begin(first: string[]) { const k = this.kids.find((m) => m.id === first[0]); this.balls.forEach((b, i) => { const s = k ? (i < 3 ? -side(k.team) : side(k.team)) : i % 2 ? 1 : -1; b.p.set(B.x + s * (1.6 + (i % 2)), R, B.z + (i - 1.5) * 2.9); b.v.set(0, 0, 0); b.by = b.who = null; b.live = b.big = false; b.idle = -i; }); for (const m of this.men) if (m.rig) m.think = 1 + rnd(); }
  protected keep(m: Body) { const s = -side(m.team), a = B.x + s * 0.4, b = B.x + s * (L - 0.45); m.p.x = clamp(m.p.x, Math.min(a, b), Math.max(a, b)); m.p.z = clamp(m.p.z, B.z - W + 0.4, B.z + W - 0.4); }
  protected free(m: Body) { return m.move === 'play' || m.move === 'aim' || m.move === 'throw' || m.move === 'catch'; }
  protected look(m: Body) { if (this.has(m) && this.target && m.own) return this.target.p; let best: THREE.Vector3 | null = null, d = 99; for (const b of this.balls) if (b.live && b.who?.team !== m.team) { const e = flat(b.p, m.p); if (e < d) { d = e; best = b.p; } } return best ?? V(B.x + side(m.team) * L, 0, m.p.z * 0.6 + B.z * 0.4); }
  private fill(m: Body, n: number) { if (m.kid && m.star < 1) { m.star = Math.min(1, m.star + n); if (m.star >= 1) this.T.sound('shimmer', m.p, 0.6); } }

  // ---------- throwing, catching, being hit ----------
  /** who the stick points at */
  private pickTarget(m: Body, x: number, z: number) { let best: Body | null = null, bs = -99; for (const q of this.foes(m)) { const dx = q.p.x - m.p.x, dz = q.p.z - m.p.z, d = Math.hypot(dx, dz) || 1, l = Math.hypot(x, z), s = (l > 0.3 ? ((dx * x + dz * z) / d / l) * 3 : 0) - d * 0.05 + (q === this.target ? 0.35 : 0) - (q.k > 0.4 ? 1.2 : 0); if (s > bs) { bs = s; best = q; } } return best; }
  /** the ball flies from the hands to where that one is (or will be) */
  private toss(b: Ball, m: Body, to: Body | null, sp: number, big: boolean, lead = 0, wild = 0) {
    b.by = null; b.who = m; b.live = true; b.big = big; b.hits.clear(); b.seen.clear(); b.idle = 0; const s = side(m.team), x = m.p.x + s * 0.5, z = m.p.z, y = m.p.y + (big ? 1.1 : 1.45), tx = to ? to.p.x : x + s * 9, tz = to ? to.p.z : z, t0 = Math.max(0.15, Math.hypot(tx - x, tz - z) / sp), ax = tx + (to ? to.vx * t0 * lead : 0), az = tz + (to ? to.vz * t0 * lead : 0) + (rnd() - 0.5) * wild, t = Math.max(0.15, Math.hypot(ax - x, az - z) / sp); b.p.set(x, y, z); b.v.set((ax - x) / t, big ? 0 : (0.72 - y) / t + (G * t) / 2, (az - z) / t); m.start('throw', 0.34); m.cool = 0.35;
    this.T.sound('swish', m.p, big ? 1 : 0.6, big ? 0.6 : 1.1, m.far || this.mirror); if (big) { this.T.burst(b.p.clone(), 60, [0xff5c7a, 0xffd21f, 0x4aa3ff, 0xffffff], 6, 0.16, -1); if (!this.mirror) { m.star = 0; this.T.title('THE BIG BALL!', m); this.T.hype(0.8); } }
  }
  private guess(b: Ball) { b.guess = { n: ++this.sent, t: performance.now() }; return this.sent; }
  protected event(m: Body, what: string, d: any[]) {
    const [i, n] = d, b = this.balls[i]; if (!b) return; if (n) this.acks[m.id!] = n; if (this.phase !== 'play') return;
    if (what === 'take') { if (!b.by && !b.live && !this.has(m) && flat(b.p, m.p) < 4) this.give(b, m); }
    else if (what === 'throw') { if (b.by === m) this.toss(b, m, this.men[d[2]] ?? null, this.speed(d[3]), !!d[4]); }
    else if (what === 'hit') { if (b.who && b.who.team !== m.team && (b.live || b.hot > 0 && !b.by) && !b.hits.has(m)) this.struck(b, m, !!d[2]); }
  }
  private speed(u: number) { return 11.5 + 8 * u; }
  private give(b: Ball, m: Body) { b.by = m; b.who = null; b.live = b.big = false; b.hot = 0; b.v.set(0, 0, 0); m.think = 0.35 + rnd() * 0.8; this.T.sound('ball', m.p, 0.3, 1.3, m.far || this.mirror); }
  /** the ball reached somebody: caught, or bonk */
  private struck(b: Ball, m: Body, caught: boolean) {
    const by = b.who!, held = this.has(m); b.hits.add(m); if (this.mirror) this.T.out('hit', [b.i, b.big ? 0 : this.guess(b), caught ? 1 : 0]); const at = m.p.clone().setY(m.p.y + 0.9);
    if (caught) { if (held) { b.live = false; b.v.set(-b.v.x * 0.4, 4, b.v.z * 0.3); } else { b.by = m; b.live = false; b.v.set(0, 0, 0); } m.joy = 0.9; m.add('catch'); this.T.burst(at, 26, [0xffffff, 0x9be15d], 4, 0.12, -1); this.T.sound('ding', at, 0.7, 1.2, this.mirror || m.far); if (this.mirror) return; m.think = 0.3; this.fill(m, 0.35); by.sad = 1.2; this.T.hype(0.6); if (!held || m.kid) this.point(m.team, m, 'CATCH!'); return; }
    m.k = 2.3; m.sad = 1; m.cool = 0; if (held) { held.by = null; held.v.set((rnd() - 0.5) * 3, 4, (rnd() - 0.5) * 3); held.live = false; held.idle = 0; if (this.mirror) this.guess(held); }
    if (b.big) { m.start('fly', 1.1); m.vx = side(by.team) * 6; m.vz = (rnd() - 0.5) * 4; this.leap(m, 1.6); } else { m.start('dizzy', 0.95); m.vx = b.v.x * 0.3; m.vz = b.v.z * 0.3; b.live = false; b.hot = 0; b.p.lerp(at, 0.6); b.v.set(-b.v.x * 0.28, 4.4, b.v.z * 0.3 + (rnd() - 0.5) * 4); } this.tell(m);
    this.T.burst(at, 34, [0xffffff, COLS[b.i], 0xffe14d], 5, 0.14, -3); this.T.sound('boing', at, 0.8, b.big ? 0.7 : 1.1, this.mirror || m.far); if (m.own) this.T.shake(0.5); if (this.mirror) return;
    by.add('hit'); by.joy = Math.max(by.joy, 0.8); this.fill(by, 0.22); this.fill(m, 0.16); this.T.hype(0.5); if (m.rig && rnd() < 0.5) this.T.say(m, pick(['Bonk! Ha ha!', 'I see little birds!', 'Whoa, the world is spinning!', 'Right on my nose!', ...m.spec.lines])); this.point(by.team, by, b.big ? 'BIG BALL BONK!' : '');
  }
  private point(t: 0 | 1, by: Body, how: string) {
    if (this.phase !== 'play') return; this.score[t]++; this.T.scored(t, 1, by, how); if (this.score[t] >= this.set.goal) { this.phase = 'over'; for (const m of this.men) if (m.team === t) m.joy = 3; else m.sad = 3; this.T.sound('cheer', this.mid, 0.8); this.T.sound('whistle', this.mid, 0.5); this.T.over(t); } else if (!this.half && this.score[t] >= Math.ceil(this.set.goal / 2)) { this.half = true; this.stop = 1.3; }
  }

  // ---------- the own child ----------
  protected human(m: Body, dt: number) {
    const a = this.hands, b = this.has(m); this.stick(m, m.spec.speed * (this.chT > 0.2 ? 0.7 : 0.95), 1.25); this.target = b ? this.pickTarget(m, a.x, a.z) : null; if (!this.free(m)) { this.chT = this.charge = 0; return; }
    if (b) {
      if (a.power && m.star >= 1) { this.throwIt(b, m, 0.5, true); return; } if (a.jump) { this.chT = 0.001; m.start('aim', 4); this.tell(m); } if (this.chT > 0) this.chT += dt; this.charge = clamp((this.chT - 0.05) / 0.7, 0, 1); if (this.chT > 0 && !a.hold) { this.throwIt(b, m, Math.max(0.1, this.charge), false); return; }
    } else { this.chT = this.charge = 0; if (a.jump) this.leap(m, 1.4); if (a.power && m.star >= 1) this.T.title('Get a ball first!', m); }
    if (a.act && m.cool <= 0 && this.chT <= 0) { const d = 0.5 + m.kind * 0.2; m.start('catch', d); m.cool = d + 0.35; this.tell(m); }
  }
  private throwIt(b: Ball, m: Body, u: number, big: boolean) { const to = this.target; this.chT = this.charge = 0; if (this.mirror) { this.T.out('throw', [b.i, this.guess(b), to ? this.men.indexOf(to) : -1, r2(u), big ? 1 : 0]); if (big) m.star = 0; } this.toss(b, m, to, big ? 14 : this.speed(u), big); this.tell(m); }

  // ---------- monsters ----------
  protected brain(m: Body, dt: number) {
    const s = side(m.team), foe = this.kids.length > 0 && !this.team(m.team).some((q) => q.kid), e = foe ? this.edge : 0.45, sp = m.spec.speed * m.pace, b = this.has(m), home = B.x - s * (L * 0.55); m.think -= dt; if (!this.free(m)) return;
    // a ball comes: once for each ball, jump, step aside, catch, or just stare at it
    for (const q of this.balls) { if (!q.live || !q.who || q.who.team === m.team || q.seen.has(m)) continue; const dx = m.p.x - q.p.x, dz = m.p.z - q.p.z, v = Math.hypot(q.v.x, q.v.z), along = (dx * q.v.x + dz * q.v.z) / (v || 1), off = Math.abs(dx * q.v.z - dz * q.v.x) / (v || 1); if (along < 0 || off > 1.4 || along / v > 0.42) continue; q.seen.add(m); const soft = (q.who.kid ? 0.75 - q.who.kind * 0.25 : 1) * clamp(1.5 - v / 26, 0.55, 1); if (rnd() < 0.16 * soft * (0.5 + e) && !b && !q.big) { m.start('catch', 0.6); } else if (rnd() < (0.5 + 0.42 * e) * soft) { if (q.big || rnd() < 0.4) { m.start('dodge', 0.5); m.vz = (dz * 1 + (rnd() - 0.5) * 0.2 >= 0 ? 1 : -1) * 6.5; m.vx = 0; } else this.leap(m, 1.35); } }
    if (b) {
      this.goTo(m, B.x - s * (2.6 + (m.n % 3) * 1.1), B.z + Math.sin(this.clock * 0.8 + m.n * 2.1) * W * 0.6, sp * 0.7); if (m.move === 'aim') { m.wantX *= 0.2; m.wantZ *= 0.2; const q = this.men[m.aim.x | 0]; if (q) { const f = Math.atan2(q.p.x - m.p.x, q.p.z - m.p.z); m.face += Math.atan2(Math.sin(f - m.face), Math.cos(f - m.face)) * Math.min(1, dt * 9); if (m.t > 0.6 - e * 0.2) this.toss(b, m, q, (9.4 + 7 * e + rnd() * 2) * (q.kid ? 1 - q.kind * 0.16 : 1), false, 0.2 + e * 0.7, 1.5 - 1.2 * e); } return; }
      if (m.think <= 0) { const f = this.foes(m).filter((q) => q.k <= 0.3); if (!f.length) { m.think = 0.3; return; } const w = f.map((q) => (q.kid ? 1 - q.kind * 0.3 : 0.9) * (0.5 + rnd())); m.aim.x = this.men.indexOf(f[w.indexOf(Math.max(...w))]); m.start('aim', 2); } return;
    }
    let to: Ball | null = null, d = 99; for (const q of this.balls) { if (q.by || q.live || (q.p.x - B.x) * s > 0.7) continue; const mate = this.team(m.team).some((o) => o !== m && !this.has(o) && flat(o.p, q.p) < flat(m.p, q.p) - (o.kid ? -1 : 0)), f = flat(q.p, m.p) + (mate ? 7 : 0); if (f < d) { d = f; to = q; } }
    if (to && d < 8 && m.think <= 0.9) { this.goTo(m, to.p.x + to.v.x * 0.2, to.p.z + to.v.z * 0.2, sp * 0.95); if (flat(to.p, m.p) < m.r + 0.65 && to.p.y < 1.4 && m.k < 1.4) this.give(to, m); }
    else this.goTo(m, home + Math.sin(this.clock * 0.9 + m.phase * 0.02 + m.n * 1.7) * 2.6, B.z + Math.sin(this.clock * 1.15 + m.n * 2.4) * W * 0.68, sp * 0.75);
  }

  // ---------- the balls ----------
  protected play(dt: number) {
    for (const m of this.men) m.k = Math.max(0, m.k - dt); const me = this.me, go = this.phase === 'play';
    for (const b of this.balls) {
      b.hot = Math.max(0, b.hot - dt); const m = b.by; if (m) { if (this.mirror && !m.own && !b.guess) continue; const c = m.move === 'aim' ? clamp(m.t * 6, 0, 1) : 0, f = m.kid ? 0.42 * (1 - c) + 0.02 : (m.r + 0.2) * (1 - c), y = m.p.y + (m.kid ? 0.92 + c * 0.92 : m.tall * 0.42 + c * (m.tall * 0.58 + 0.22)), k = Math.min(1, dt * 26); b.p.x += (m.p.x + Math.sin(m.face) * f - b.p.x) * k; b.p.z += (m.p.z + Math.cos(m.face) * f - b.p.z) * k; b.p.y += (y - b.p.y) * k; continue; }
      if (!this.mirror || b.guess) this.roll(b, dt); if (!go) continue;
      if (b.live && b.who) for (const q of this.men) { if (q.team === b.who.team || b.hits.has(q) || q.k > 0 || !(q.own || !this.mirror && !q.far)) { if (this.mirror && b.guess && !b.big && q.team !== b.who.team && flat(b.p, q.p) < q.r + R && b.p.y < q.p.y + q.tall) { b.live = false; b.v.set(-b.v.x * 0.28, 4, b.v.z * 0.3); } continue; } const c = q.move === 'catch' && !b.big, near = q.r * (q.kid ? 0.95 : 1) + b.r * 0.8 + (c ? 0.4 : 0); if (flat(b.p, q.p) > near || b.p.y + b.r * 0.6 < q.p.y || b.p.y - b.r > q.p.y + Math.min(q.tall, 1.9)) continue; this.struck(b, q, c); if (!b.live) break; }
      // walking over a ball picks it up
      if (me && !b.by && !b.live && b.p.y < 1.3 && me.k < 1.5 && this.free(me) && !this.has(me) && flat(b.p, me.p) < 1.05) { if (this.mirror) this.T.out('take', [b.i, this.guess(b)]); this.give(b, me); }
      if (!this.mirror) { b.idle += dt; if (b.idle > 6) { const s = Math.sign(b.p.x - B.x) || 1; b.idle = 0; b.v.set(-s * (4 + Math.abs(b.p.x - B.x) * 0.9), 2, (rnd() - 0.5) * 2); } }
    }
    if (this.mirror || !go) return; if (this.stop > 0 && (this.stop -= dt) <= 0) { this.phase = 'pause'; this.T.half(); } for (const m of this.kids) this.fill(m, dt * 0.005);
  }
  private roll(b: Ball, dt: number) {
    const p = b.p, v = b.v, r = b.r, n = Math.max(1, Math.ceil((v.length() * dt) / 0.3)), h = dt / n; for (let i = 0; i < n; i++) {
      if (b.big && b.live) p.y += (r - p.y) * Math.min(1, h * 7); else v.y -= G * h; p.addScaledVector(v, h); if (p.y < r) { p.y = r; if (b.big && b.live) v.y = 0; else { if (b.live) this.dead(b); if (v.y < -1.6) { v.y *= -0.6; v.x *= 0.72; v.z *= 0.72; if (v.y > 1.6) this.T.sound('ball', p, 0.22, 1.2, true); } else { v.y = 0; const f = Math.exp(-1.3 * h); v.x *= f; v.z *= f; } } }
      if (Math.abs(p.x - B.x) > L - r) { p.x = B.x + Math.sign(p.x - B.x) * (L - r); v.x *= -0.55; if (b.live) { this.dead(b); this.T.sound('thump', p, b.big ? 0.8 : 0.4, 1.2, true); } } if (Math.abs(p.z - B.z) > W - r) { p.z = B.z + Math.sign(p.z - B.z) * (W - r); v.z *= -0.6; if (b.live && !b.big) this.dead(b); }
    } b.spin += Math.hypot(v.x, v.z) * dt * (b.big ? 1.2 : 2.6);
  }
  private dead(b: Ball) { b.live = false; b.hot = 0.7; b.big = false; b.idle = 0; }

  // ---------- how they look ----------
  protected moves(m: Body, q: Pose, u: number) { const h = this.has(m); if (m.move === 'aim') { q.up = clamp(m.t * 6, 0, 1); q.both = true; q.emo = 'laugh'; } else if (h || m.move === 'catch') q.grab = 1; if (m.move === 'throw') { q.up = 1 - u; q.both = true; q.lean = 0.35 * Math.sin(u * PI); } if (m.move === 'dodge') q.tilt = Math.sign(m.vz || 1) * 0.35 * Math.sin(u * PI) * side(m.team); if (m.move === 'dizzy') q.spin = u * PI * 4; }
}

const I: Info = {
  id: 'dodge', name: 'Dodgeball', icon: '🤾', at: [B.x, B.z + W + 3.2, 0], out: [B.x, B.z + W + 6.2, PI], look: { color: 0xff8a3d, shape: 'round', eyes: 2, top: 'horns', teeth: 'grin', accColor: 0x23263a, size: 1 }, voice: [97, 1.1], verb: 'Play dodgeball',
  hello: 'Hello! I am Bonky! Throw the balls, and do not get bonked! Together, or against each other?', hi: ['Hey! Want to play dodgeball?', 'Duck! Jump! Bonk! Come and play!', 'I have been bonked nine times today. I love it!'],
  modes: [{ id: 'two', text: 'Together', icon: '👾', what: 'dodgeball' }, { id: 'one', text: 'Against each other', icon: '⚡', what: 'dodgeball against you' }],
  first: ['Who gets the most balls?', '🤾', 'Answer right and your side gets more balls!'], half: ['Half time!', '🥤', 'Answer right and get THE BIG BALL!'], gift: ['⭐ Get a ball and press F: THE BIG BALL!', '⭐ Get a ball and press △: THE BIG BALL!'], how: 'dodge',
  cheer: ['BONK!', 'Got one!', 'What a throw!', 'Right on the belly!', 'Bonk bonk!'], prizes: [[1, 'ball-target', '🎯 You got the target helmet! It is in your closet.']], near: 24,
};

export class Dodge extends Game<DodgeSim> {
  private bd: Board; private fans: Fans; private balls: THREE.Mesh[]; private sh: THREE.Mesh[]; private aim: THREE.Mesh; readonly box = new THREE.Box3(V(B.x - 16, -1, B.z - 15), V(B.x + 16, 9, B.z + 12));
  constructor(P: Park, Gd: Ground) {
    super(P, I, B); const { k, g } = Gd;
    painted(Gd, B.x, B.z, L * 2 + 1.2, W * 2 + 1.2, 1536, (x) => {
      x.fillStyle = '#3fb6c9'; x.fillRect(-L - 1, -W - 1, L + 1, W * 2 + 2); x.fillStyle = '#ff9d6b'; x.fillRect(0, -W - 1, L + 1, W * 2 + 2); for (const s of [-1, 1]) { x.fillStyle = s < 0 ? '#59c8d9' : '#ffb088'; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.beginPath(); x.arc(s * (1.6 + i * 2.2), -5.2 + j * 3.5, 0.75, 0, 7); x.fill(); } }
      x.strokeStyle = '#fff'; x.lineWidth = 0.14; x.strokeRect(-L, -W, L * 2, W * 2); x.lineWidth = 0.3; x.beginPath(); x.moveTo(0, -W); x.lineTo(0, W); x.stroke(); for (const s of [-1, 1]) { const cx = s * 6; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, 0, 1.9, 0, 7); x.fill(); x.fillStyle = s < 0 ? '#2f7fe0' : '#e8434f'; x.beginPath(); x.arc(cx, 0, 1.55, 0, 7); x.fill(); x.fillStyle = '#fff'; for (const q of [-1, 1]) { x.beginPath(); x.arc(cx + q * 0.52, -0.3, 0.4, 0, 7); x.fill(); } x.fillStyle = '#23263a'; for (const q of [-1, 1]) { x.beginPath(); x.arc(cx + q * 0.52 - s * 0.12, -0.26, 0.19, 0, 7); x.fill(); } x.beginPath(); x.ellipse(cx, 0.75, 0.38, 0.5, 0, 0, 7); x.fill(); }
    });
    for (const s of [-1, 1]) { fence(Gd, B.x - L - 0.2, B.z + s * (W + 0.15), B.x, B.z + s * (W + 0.15), 0x2f7fe0, 0xffffff, s > 0 ? 0.45 : 0.8); fence(Gd, B.x, B.z + s * (W + 0.15), B.x + L + 0.2, B.z + s * (W + 0.15), 0xe8434f, 0xffffff, s > 0 ? 0.45 : 0.8); fence(Gd, B.x + s * (L + 0.15), B.z - W, B.x + s * (L + 0.15), B.z + W, s < 0 ? 0x2f7fe0 : 0xe8434f, 0xffffff, 1.1); }
    this.fans = new Fans(Gd, B.x, B.z - W - 2.4, 18.4, 1, [0xff9a3c, 0x3fb6c9, 0xb07aff]); this.bd = new Board(g, k, B.x, 3.7, B.z - W - 5.5, 7.4); for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamp(Gd, B.x + sx * (L + 2), B.z + sz * (W + 1.4), sz > 0 ? 3.2 : 5.6);
    const geo = new THREE.SphereGeometry(1, 20, 14), sg = new THREE.CircleGeometry(1, 18).rotateX(-PI / 2), sm = new THREE.MeshBasicMaterial({ color: 0x1c2030, transparent: true, opacity: 0.32, depthWrite: false });
    this.balls = COLS.map((col) => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#' + col.toString(16).padStart(6, '0'); x.fillRect(0, 0, 128, 64); x.fillStyle = '#ffffff'; x.fillRect(0, 27, 128, 10); for (const u of [32, 96]) { x.beginPath(); x.arc(u, 32, 12, 0, 7); x.fill(); } x.fillStyle = '#23263a'; for (const u of [28, 36, 92, 100]) { x.beginPath(); x.arc(u, 30, 2.6, 0, 7); x.fill(); } x.fillRect(27, 37, 10, 2.5); x.fillRect(91, 37, 10, 2.5); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 })); m.castShadow = true; m.userData.noCollide = true; m.scale.setScalar(R); g.add(m); return m; });
    this.sh = COLS.map(() => { const m = new THREE.Mesh(sg, sm); m.userData.noCollide = true; g.add(m); return m; });
    // the ring round the one who the ball will fly to
    { const s = new THREE.Shape(); s.absarc(0, 0, 1, 0, PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, 0.82, 0, PI * 2, true); s.holes.push(h); const geos = new THREE.ShapeGeometry([s, ...[0, 1, 2, 3].map((i) => { const q = new THREE.Shape(), a = (i * PI) / 2, c = Math.cos(a), n = Math.sin(a), at = (u: number, v: number) => [c * u - n * v, n * u + c * v] as const; q.moveTo(...at(0.62, 0)); q.lineTo(...at(1.3, 0.16)); q.lineTo(...at(1.3, -0.16)); q.closePath(); return q; })], 24).rotateX(-PI / 2); this.aim = new THREE.Mesh(geos, new THREE.MeshBasicMaterial({ color: 0xffe14d, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide })); this.aim.renderOrder = 3; this.aim.visible = false; this.aim.userData.noCollide = true; g.add(this.aim); }
    this.redraw();
  }
  protected make(T: Tools, set: Setup, mirror: boolean) { return new DodgeSim(T, set, mirror, B); }
  protected cast(mode: string, kids: Slot[], mon: (team: 0 | 1, role?: string) => Slot) { return mode === 'one' ? { men: [kids[0], kids[1] ? { ...kids[1], team: 1 as const } : mon(1), mon(0), mon(1)], goal: 15 } : { men: [kids[0], kids[1] ?? mon(0), mon(1), mon(1), mon(1)], goal: 20 }; }
  protected demoCast() { return { men: this.P.crew.pick(6).map((mon, i): Slot => ({ team: (i % 2) as 0 | 1, mon })), goal: 10 }; }
  protected opening(m: DodgeSim, foe: string, vs: boolean) { return `${vs ? `You against ${foe}` : `Your team against ${foe}`}! Throw, jump and catch! ${m.set.goal} bonks win!`; }
  protected told(k: Body): [number | undefined, string][] { return [[k.stats.hit, 'bonk'], [k.stats.catch, k.stats.catch === 1 ? 'catch' : 'catche']]; }
  protected board(b: Shown) { this.bd?.show(b); }
  protected view(_m: DodgeSim, k: Body) { const x = clamp((k.p.x - B.x) * 0.22, -2, 2), z = clamp((k.p.z - B.z) * 0.12, -1, 1); return { eye: V(B.x + x, 10.4, B.z + 16 + z), at: V(B.x + x * 0.9, 1.5, B.z - 1.5 + z), fov: 42, q: 4 }; }
  protected limbs(k: Body, kid: any) {
    const u = clamp(k.t / k.dur, 0, 1), both = (x: number, z: number, e = -0.2) => { for (const i of [0, 1]) { kid.arms[i].rotation.set(x, 0, (i ? -1 : 1) * z); if (kid.elbows?.[i]) kid.elbows[i].rotation.x = e; } };
    if (k.move === 'aim') { both(-1.3 - 1.45 * clamp(k.t * 6, 0, 1), 0.12); kid.inner.rotation.x = -0.12; } else if (k.move === 'throw') { both(-2.75 + 2 * Math.min(1, u * 1.6), 0.12, 0); kid.inner.rotation.x = 0.3 * Math.sin(u * PI); } else if (k.move === 'catch') { const a = Math.min(1, u * 6); both(-1.35 * a, -0.35 * a, 0); kid.inner.rotation.x = -0.08; } else if (this.sim!.has(k)) both(-1.2, 0.2, -0.35);
  }
  protected draw(dt: number, m: DodgeSim | null) {
    const t = this.t; this.fans.update(t, this.hype); this.balls.forEach((o, i) => { const b = m?.balls[i]; if (b) o.position.set(b.p.x, b.p.y + FLOOR, b.p.z); else o.position.set(B.x, FLOOR + R, B.z + (i - 1.5) * 2.9); const r = b ? b.r : R; o.scale.setScalar(o.scale.x + (r - o.scale.x) * Math.min(1, dt * 14)); o.rotation.set(b ? b.spin * 0.25 : 0, i * 1.7, b ? -b.spin : 0); const s = this.sh[i], h = o.position.y - FLOOR - r; s.position.set(o.position.x, FLOOR + 0.012 + i * 0.001, o.position.z); s.scale.setScalar(o.scale.x * clamp(1.05 - h * 0.14, 0.4, 1)); });
    const k = this.on ? m?.me : null, q = m?.target; this.aim.visible = !!k && !!q && m!.phase === 'play' && !!m!.has(k); if (this.aim.visible) { const c = m!.charge; this.aim.position.set(q!.p.x, FLOOR + 0.03, q!.p.z); this.aim.rotation.y = t * (1.2 + c * 5); this.aim.scale.setScalar((1.25 + Math.sin(t * 7) * 0.05) * Math.max(1, q!.r * 1.5) * (1 - c * 0.15)); (this.aim.material as THREE.MeshBasicMaterial).color.setHSL(0.15 - 0.15 * c, 1, 0.62); }
  }
}

