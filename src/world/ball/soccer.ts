// Monster soccer: two and a goalkeeper on each side, in a little cage, so the ball never goes out. Hold jump and let go
// = shoot (the longer, the harder; the stick picks the corner), E = pass, or slide for the ball, F = a rocket that takes
// the goalkeeper along, once the ring of stars is full. Everything by sums (`sim.ts`); the host works out ball and monsters.
import * as THREE from 'three';
import { HOW } from '../../ui/hud';
import { FLOOR, SOCCER as B } from './plan';
import { Body, clamp, flat, pick, rnd, Sim, V, type Setup, type Slot, type Snap, type Tools } from './sim';
import { Game, type Info, type Park } from './base';
import { Board, type Shown } from './board';
import { Fans, fence, lamp, painted, type Ground } from './site';
import { r2 } from './feed';
import type { Pose } from '../court/ballers';

const L = B.l, W = B.w, /** half the goal, its height, how deep */ GW = 2.7, GH = 2.35, GD = 1.7, R = 0.27, G = 14.5, PI = Math.PI;
Object.assign(HOW, { soccer: ['Hold Space and let go to shoot, E passes and slides, Shift runs faster', 'Hold ✕ and let go to shoot, □ passes and slides, R2 runs faster'] } as Record<string, [string, string]>);
/** where a team shoots: the first one to the east */
const side = (t: 0 | 1) => (t ? -1 : 1);

export class SoccerSim extends Sim {
  readonly ball = { p: V(B.x, R, B.z), v: V(), by: null as Body | null, last: null as Body | null, /** who kicked it last on purpose, not just stopped it */ shooter: null as Body | null, no: null as Body | null, noT: 0, fire: 0, spin: 0 }; get eye() { return this.ball.p; } get edge() { return clamp(0.28 + this.set.hard * 0.45 + (this.score[0] - this.score[1]) * 0.17, 0.05, 1); }
  /** which kickoff, who has it, how long everybody runs back to the own half */ kick = 0; private kickTeam: 0 | 1 = 0; back = 0; private yay = 0; private wantHalf = false; /** the own child's shot, until the host says the same */ private guess: { n: number; t: number } | null = null; private sent = 0; private acks: Record<string, number> = {}; private save = 0; charge = 0; private chT = 0; netT = [0, 0]; private stuck = 0;
  protected ballOut() { const b = this.ball; return [b.p.x, b.p.y, b.p.z, b.by ? this.men.indexOf(b.by) : -1, b.fire, b.spin]; }
  protected ballIn(a: number[], b: number[], k: number, last: Snap) {
    const o = this.ball, e = last.e as any; if (this.guess && ((e?.a?.[this.T.me] ?? 0) >= this.guess.n && performance.now() - this.guess.t > 260 || performance.now() - this.guess.t > 1500)) this.guess = null; if (this.guess) return;
    o.by = this.men[b[3]] ?? null; o.fire = b[4]; o.spin = b[5]; if (o.by?.own && this.mirror) return; const x = V(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); if (this.mirror) o.p.lerp(x, o.p.distanceTo(x) > 6 ? 1 : 0.55); else o.p.copy(x);
  }
  protected extra() { return { k: this.kick, t: this.kickTeam, b: r2(this.back), a: this.acks }; }
  protected extraIn(e: any) { if (e.k !== this.kick) { this.kick = e.k; this.kickTeam = e.t; this.back = e.b; this.guess = null; if (this.me) this.me.vx = this.me.vz = 0; } if (!this.mirror) this.acks = { ...e.a }; }
  /** where somebody stands when the ball is in the middle */
  private home(m: Body) { const s = -side(m.team); if (m.role) return V(B.x + s * (L - 1), 0, B.z); const lead = this.kickTeam === m.team && m === this.first(m.team); return lead ? V(B.x + s * 0.9, 0, B.z) : V(B.x + s * (4.5 + m.n * 1.6), 0, B.z + (m.n % 2 ? 3.6 : -3.6)); }
  private first(t: 0 | 1) { const l = this.team(t).filter((q) => !q.role); return l.find((q) => q.kid) ?? l[0]; }
  begin(first: string[]) { const k = this.kids.find((m) => m.id === first[0]); this.kickoff(k ? k.team : this.kids.length ? (this.kids.length > 1 && this.kids[0].team !== this.kids[1].team ? (rnd() < 0.5 ? 0 : 1) : 1) : 0, 0.9); }
  resume() { if (this.phase === 'pause') { super.resume(); this.kickoff(this.kickTeam, 1.1); } }
  private kickoff(t: 0 | 1, secs: number) { this.kick++; this.kickTeam = t; this.back = secs; const b = this.ball; b.by = null; b.last = null; b.no = null; b.v.set(0, 0, 0); b.p.set(B.x, R, B.z); b.fire = 0; }
  private give(m: Body) { const b = this.ball; if (b.last && b.last !== m && b.last.team === m.team && b.last.kid && !m.role) { b.last.add('pass'); this.fill(b.last, m.kid ? 0.2 : 0.1); if (m.kid) this.T.hype(0.35); } b.by = b.last = m; b.v.set(0, 0, 0); b.fire = 0; m.think = 0.25 + rnd() * 0.3; if (m.rig && !m.role) m.cool = 0.55; this.stuck = 0; }
  private fill(m: Body, n: number) { if (m.kid && m.star < 1) { m.star = Math.min(1, m.star + n); if (m.star >= 1) this.T.sound('shimmer', m.p, 0.6); } }
  /** the ball flies from where it is */
  private fly(m: Body, v: THREE.Vector3, fire = 0) { const b = this.ball; b.by = null; b.last = b.shooter = m; b.no = m; b.noT = 0.4; b.v.copy(v); b.fire = fire; b.p.y = Math.max(b.p.y, R); m.start('kick', 0.34); m.cool = 0.25; this.save = 0; }
  /** from here to there so that it is `h` high when it arrives */
  private arc(to: THREE.Vector3, sp: number) { const p = this.ball.p, d = Math.max(0.5, flat(p, to)), t = d / sp; return V((to.x - p.x) / t, (to.y - p.y) / t + (G * t) / 2, (to.z - p.z) / t); }
  private shot(m: Body, u: number, z: number, wild: number) { const s = side(m.team), d = Math.abs(B.x + s * L - m.p.x), k = this.keeper(m.team ? 0 : 1), kz = (k?.p.z ?? B.z) - B.z, corner = Math.abs(z) > 0.35 ? Math.sign(z) : -Math.sign(kz || (rnd() - 0.5)); const to = V(B.x + s * (L + 0.3), R + 0.25 + u * 1.25 + rnd() * 0.25, B.z + corner * (GW - 0.75) + (rnd() - 0.5) * wild * (0.6 + d * 0.12)); return this.arc(to, 13 + 11 * u); }
  keeper(t: 0 | 1) { return this.team(t).find((m) => m.role) ?? null; }
  /** the own child does something with the ball: here at once, and the host hears of it */
  private act(m: Body, what: string, v: THREE.Vector3, fire = 0) { const p = this.ball.p; if (this.mirror) { this.guess = { n: ++this.sent, t: performance.now() }; this.T.out('kick', [what, this.sent, r2(p.x), r2(p.y), r2(p.z), r2(v.x), r2(v.y), r2(v.z), fire]); } this.fly(m, v, fire); this.tell(m); this.kicked(m, what, v, true); }
  private kicked(m: Body, what: string, v: THREE.Vector3, here: boolean) { this.T.sound('thump', this.ball.p, clamp(v.length() / 26, 0.3, 1), 1.15, here && this.mirror); if (what === 'super') { this.T.burst(this.ball.p.clone(), 60, [0xff7a1a, 0xffd21f, 0xff3d3d], 7, 0.16, -1); this.T.sound('zap', this.ball.p, 0.8, 1, this.mirror); if (!this.mirror) { m.star = 0; this.T.title(pick(['ROCKET SHOT!', 'FIRE BALL!']), m); } this.T.shake(0.7); } }
  protected event(m: Body, what: string, d: any[]) {
    if (what !== 'kick') return; const [how, n, x, y, z, vx, vy, vz, fire] = d; this.acks[m.id!] = n; const b = this.ball; if (this.phase !== 'play' || this.back > 0 || b.by && b.by !== m && flat(b.p, m.p) > 2 || !b.by && b.last !== m && flat(b.p, { x, z }) > 3.5) return; b.p.set(x, y, z); this.fly(m, V(vx, vy, vz), fire); this.kicked(m, how, V(vx, vy, vz), false);
  }
  protected human(m: Body, dt: number) {
    const a = this.hands; if (this.back > 0) { this.chT = this.charge = 0; const h = this.home(m); this.goTo(m, h.x, h.z, 20); return; } const l = this.stick(m, m.spec.speed * (this.ball.by === m ? 0.92 : 1)), has = this.ball.by === m;
    if (m.move === 'super') { m.wantX = m.wantZ = 0; if (m.t > 0.42 && has) { const s = side(m.team); this.ball.p.y = 0.8; this.act(m, 'super', this.arc(V(B.x + s * (L + 0.6), 1.1, B.z + (this.keeper(m.team ? 0 : 1)?.p.z ?? B.z) * 0 ), 34), 1); } return; }
    if (has && a.power && m.star >= 1) { m.start('super', 0.7); this.tell(m); this.leap(m, 0.7); this.chT = 0; return; } if (!has && a.power && m.star >= 1) this.T.title('Get the ball first!', m);
    if (a.hold && !a.jump) { this.chT += dt; } if (a.jump) this.chT = 0.001; this.charge = this.chT > 0 && has ? clamp((this.chT - 0.05) / 0.75, 0, 1) : 0;
    if (has) { if (!a.hold && this.chT > 0) { const u = this.charge; this.chT = 0; this.act(m, 'shot', this.shot(m, Math.max(0.15, u), a.z, 1 - m.kind * 0.5)); return; } if (a.act) { this.act(m, 'pass', this.passTo(m, l > 0.3 ? V(a.x, 0, a.z) : null)); return; } }
    else {
      const b = this.ball; if (a.jump && m.grounded && b.p.y > 1.1 && flat(b.p, m.p) < 3) this.leap(m, 1.1); if (!a.hold) { if (this.chT > 0 && !b.by && flat(b.p, m.p) < 1.7 && b.p.y < 2.6 && b.no !== m) { this.chT = 0; this.act(m, 'shot', this.shot(m, 0.7, a.z, 1.2)); return; } this.chT = 0; }
      if (a.act && m.cool <= 0 && m.grounded) { const to = b.p, d = flat(to, m.p), at = d < 5.5 ? Math.atan2(to.x - m.p.x, to.z - m.p.z) : m.face; m.face = at; m.vx = Math.sin(at) * 12; m.vz = Math.cos(at) * 12; m.start('slide', 0.5); m.cool = 0.75; this.tell(m); this.T.sound('swish', m.p, 0.5, 0.9, true); }
    }
  }
  private passTo(m: Body, dir: THREE.Vector3 | null) { let best: Body | null = null, bs = -9; for (const q of this.team(m.team)) if (q !== m) { const dx = q.p.x - m.p.x, dz = q.p.z - m.p.z, d = Math.hypot(dx, dz) || 1, s = (dir ? ((dx * dir.x + dz * dir.z) / d) * 1.4 : 0) + (q.kid ? 0.8 : 0) - (q.role ? 1.4 : 0) - d * 0.02; if (s > bs) { bs = s; best = q; } } if (!best) return V(side(m.team) * 12, 1, 0); const d = flat(best.p, m.p), t = d / 15, to = V(clamp(best.p.x + best.vx * t * 0.8, B.x - L + 1, B.x + L - 1), R, clamp(best.p.z + best.vz * t * 0.8, B.z - W + 1, B.z + W - 1)); const v = this.arc(to, 15); if (d < 9) v.y = 1; return v; }
  // ---------- monsters ----------
  protected brain(m: Body, dt: number) {
    if (this.back > 0) { const h = this.home(m); this.goTo(m, h.x, h.z, 18); return; } if (m.role) { this.guard(m, dt); return; } const b = this.ball, s = side(m.team), sp = m.spec.speed * Math.min(1, m.pace + 0.16), foe = this.kids.length > 0 && !this.team(m.team).some((q) => q.kid), e = foe ? this.edge : 0.5; m.think -= dt; if (m.move !== 'play') return;
    if (b.by === m) {
      const gx = B.x + s * L, d = Math.abs(gx - m.p.x), near = this.foes(m).filter((q) => !q.role && flat(q.p, m.p) < 2.4).length, mates = this.team(m.team).filter((q) => q !== m && !q.role), kid = mates.find((q) => q.kid); this.goTo(m, gx - s * 5, B.z + Math.sin(this.clock * 0.9 + m.phase * 0.01 + m.n * 2) * 5, sp * 0.88);
      if (m.think <= 0) { m.think = 0.3 + rnd() * 0.3; if (mates.length && (near && rnd() < 0.4 || kid && rnd() < 0.5 || rnd() < 0.12)) { this.fly(m, this.passTo(m, null)); this.kicked(m, 'pass', b.v, false); } else if (d < 10.5 && rnd() < 0.5 + e * 0.35) { this.fly(m, this.shot(m, 0.25 + rnd() * (0.3 + e * 0.35), 0, 2 - e * 1.4)); this.kicked(m, 'shot', b.v, false); } } return;
    }
    const mine = this.team(m.team).filter((q) => !q.role), dist = (q: Body) => flat(q.p, b.p), chase = mine.filter((q) => !q.kid).sort((x, y) => dist(x) - dist(y))[0] === m && !mine.some((q) => q.kid && b.by === q);
    if (chase && b.by?.team !== m.team) { const k = b.by ? 0.25 : 0.35; this.goTo(m, b.p.x + b.v.x * k - (b.by ? s * 0.4 : 0), b.p.z + b.v.z * k, sp); if (b.by && !b.by.role && dist(m) < 1.7 && m.cool <= 0 && rnd() < dt * (0.9 + 1.6 * e) * (foe ? 1 - 0.45 * b.by.kind : 1)) { const a = Math.atan2(b.p.x - m.p.x, b.p.z - m.p.z); m.face = a; m.vx = Math.sin(a) * 8; m.vz = Math.cos(a) * 8; m.start('slide', 0.55); m.cool = 1.8 - e * 0.6; this.T.sound('swish', m.p, 0.4, 0.8); } }
    else { const own = b.by?.team === m.team, x = own ? clamp(b.p.x + s * 6, B.x - L + 4, B.x + L - 4) : (b.p.x + (B.x - s * L)) / 2, z = own ? B.z + (b.p.z > B.z ? -1 : 1) * 5.2 : b.p.z * 0.6 + B.z * 0.4 + (m.n % 2 ? 1.6 : -1.6); this.goTo(m, x, z, sp * 0.9); }
  }
  private guard(m: Body, dt: number) {
    const b = this.ball, s = side(m.team), x0 = B.x - s * (L - 0.9), foe = this.kids.length > 0 && !this.team(m.team).some((q) => q.kid), e = !this.kids.length ? 0.5 : this.kids.length > 1 && this.kids[0].team !== this.kids[1].team ? 0.45 : foe ? this.edge * 0.8 + 0.25 : 0.42 - 0.35 * this.edge + this.ease * 0.12; m.think -= dt; if (m.move === 'fly') return;
    if (b.by === m) { this.goTo(m, x0 + s * 1.4, m.p.z, 4); m.face += (Math.atan2(s, 0) - m.face) * Math.min(1, dt * 8); if (m.think <= -0.35) { this.fly(m, this.passTo(m, null).setY(4.5)); this.kicked(m, 'pass', b.v, false); } return; }
    const vx = b.v.x * -s, dx = (b.p.x - m.p.x) * s; if (!b.by && vx > 7 && dx > 0) {
      const t = dx / vx, z = b.p.z + b.v.z * t; if (t < 0.95 && this.save <= 0) { this.save = 0.16 + (1 - e) * 0.2; m.k = Math.abs(z - B.z) < GW + 0.5 ? z + (rnd() - 0.5) * (1 - e) * 1.6 : 0; } if (this.save > 0 && m.k && (this.save -= dt) <= 0.02) { this.save = 0.01; const d = m.k - m.p.z; if (Math.abs(d) > 0.75 && m.move !== 'dive') { m.start('dive', 0.75); m.q.tilt = 0; m.vz = clamp(d / Math.max(0.16, t), -1, 1) * (4.6 + e * 4.4); m.vx = 0; m.size = 1; m.aim.set(0, 0, Math.sign(d)); this.leap(m, 0.35); } }
    } else if (m.move !== 'dive') { this.save = 0; m.k = 0; const loose = !b.by && flat(b.p, m.p) < 4.5 && b.v.length() < 7 && Math.abs(b.p.x - (B.x - s * L)) < 4.5; if (loose) this.goTo(m, b.p.x, b.p.z, 6); else {
      // on the line between the ball and the middle of the goal; when somebody comes close, out towards the ball, and may take it off the feet
      const gx = B.x - s * L, dxx = b.p.x - gx, dz = b.p.z - B.z, d = Math.hypot(dxx, dz) || 1, by = b.by && b.by.team !== m.team, out = 0.9 + (by && d < 9 ? clamp((9 - d) * (0.25 + e * 0.4), 0, 2.6) : 0); this.goTo(m, gx + (dxx / d) * out, B.z + (dz / d) * Math.max(out, 1.7), 3.2 + e * 3); if (by && this.phase === 'play' && !(b.by!.kid && b.by!.cool > 0.4) && b.by!.move !== 'super' && flat(b.p, m.p) < 1.25 && rnd() < dt * (1.2 + e * 3)) { const o = b.by!; o.cool = 0.9; o.sad = 1; this.give(m); b.no = o; b.noT = 0.5; m.think = 0.6; m.joy = 0.8; this.T.sound('thump', b.p, 0.7, 0.8); this.T.hype(0.5); }
    } }
  }
  protected look(_m: Body) { return this.ball.p; }
  protected free(m: Body) { return m.move === 'play' || m.move === 'kick'; }
  // ---------- the ball ----------
  protected play(dt: number) {
    this.back = Math.max(0, this.back - dt); this.netT[0] = Math.max(0, this.netT[0] - dt); this.netT[1] = Math.max(0, this.netT[1] - dt); const b = this.ball; if (b.noT > 0 && (b.noT -= dt) <= 0) b.no = null;
    if (b.by) { const m = b.by, v = Math.hypot(m.vx, m.vz), f = m.role ? 0.55 : 0.72 + 0.12 * Math.sin(this.clock * 11) * Math.min(1, v / 5); if (this.mirror && !m.own) return; const x = m.p.x + Math.sin(m.face) * f, z = m.p.z + Math.cos(m.face) * f, k = Math.min(1, dt * 22); b.p.x += (x - b.p.x) * k; b.p.z += (z - b.p.z) * k; b.p.y += ((m.role ? 0.95 : m.move === 'super' ? 0.9 : R) - b.p.y) * k; b.spin += v * dt * 3; }
    else if (!this.mirror || this.guess) this.roll(dt);
    if (this.mirror || this.phase !== 'play') return; if (this.yay > 0) { if ((this.yay -= dt) <= 0) { if (this.wantHalf) { this.wantHalf = false; this.phase = 'pause'; this.T.half(); } else this.kickoff(this.kickTeam, 1.1); } return; } if (this.back > 0) return;
    // slides reach for the ball
    for (const m of this.men) if (m.move === 'slide' && b.by && b.by.team !== m.team && !b.by.role && m.t > 0.06 && flat(b.p, m.p) < (m.far ? 1.75 : 1.25) && m.cool > 0) { const o = b.by; if (o.cool > (o.kid ? 0.6 : 0.1)) continue; o.sad = 1; o.cool = 0.9; this.give(m); b.no = o; b.noT = 0.55; m.add('steal'); this.fill(m, 0.07); this.T.sound('ball', b.p, 0.7); if (m.kid) { m.joy = 0.8; this.T.hype(0.4); } else if (rnd() < 0.5) this.T.say(m, pick(m.spec.lines)); break; }
    if (!b.by) { let to: Body | null = null, d = 9; for (const m of this.men) { if (m === b.no || m.move === 'fly' || !m.alive || m.cool > 0.7 && m.kid) continue; const top = m.p.y + (m.role ? 2.1 : 1.15) , e = flat(b.p, m.p) - (m.role ? (m.move === 'dive' ? 1.05 : 0.62) : m.kid ? 0.98 : 0.8); if (b.p.y > top || b.p.y < m.p.y - 0.5 || e > 0 || e > d) continue; to = m; d = e; } if (to) this.touch(to); }
    if (!b.by && b.v.length() < 0.6 && b.p.y < R + 0.05) { this.stuck += dt; if (this.stuck > 4) { this.stuck = 0; b.v.set((B.x - b.p.x) * 0.6, 4, (B.z - b.p.z) * 0.6); } }
    for (const m of this.kids) this.fill(m, dt * 0.004);
  }
  private touch(m: Body) {
    const b = this.ball, sp = b.v.length(), foe = !!b.last && b.last.team !== m.team; if (b.fire > 0 && foe) { m.start('fly', 1.1); m.vx = b.v.x * 0.35; m.vz = b.v.z * 0.35; m.vy = 6; this.T.burst(m.p.clone().add(V(0, 1.2, 0)), 40, [0xffd21f, 0xff7a1a, 0xffffff], 6, 0.14, -4); this.T.sound('boing', m.p, 0.9); if (m.rig) this.T.say(m, pick(['Wheeeee!', 'I can fly!', 'Hot potato!'])); b.no = m; b.noT = 1; return; }
    if (m.role && foe && sp > 9) { this.T.hype(0.6); m.add('save'); this.T.sound('thump', b.p, 0.8, 0.8); if (b.last!.kid) this.fill(b.last!, 0.12); if (sp > 19 || rnd() < 0.35) { b.v.set(-b.v.x * 0.35, 4, b.v.z * 0.4 + (rnd() - 0.5) * 6); b.no = m; b.noT = 0.35; b.last = m; return; } this.give(m); m.joy = 1; if (rnd() < 0.6) this.T.say(m, pick(['Mine!', 'Got it! Yum!', 'Nobody gets past me!'])); m.think = 0.5; return; }
    if (!m.role && foe && sp > 15) { b.v.set(-b.v.x * 0.3, 3, b.v.z * 0.5 + (rnd() - 0.5) * 5); b.no = m; b.noT = 0.3; b.last = m; this.T.sound('thump', b.p, 0.6, 1.3); return; } this.give(m); m.think = m.role ? 0.6 : m.think;
  }
  private roll(dt: number) {
    const b = this.ball, p = b.p, v = b.v, n = Math.max(1, Math.ceil((v.length() * dt) / 0.3)), h = dt / n; for (let i = 0; i < n; i++) {
      v.y -= G * h; const x0 = p.x; p.addScaledVector(v, h); if (p.y < R) { p.y = R; if (v.y < -2.2) { v.y *= -0.52; v.x *= 0.86; v.z *= 0.86; if (Math.abs(v.y) > 1.4) this.T.sound('ball', p, 0.25, 0.9, true); } else { v.y = 0; const f = Math.exp(-1.0 * h); v.x *= f; v.z *= f; } }
      const s = Math.sign(p.x - B.x), ax = Math.abs(p.x - B.x), az = Math.abs(p.z - B.z), inG = az < GW - 0.05 && p.y < GH - 0.05; if (az > W - R) { p.z = B.z + Math.sign(p.z - B.z) * (W - R); v.z *= -0.72; this.T.sound('thump', p, 0.25, 1.4, true); }
      if (ax > L - R && !(inG || Math.abs(x0 - B.x) > L)) { p.x = B.x + s * (L - R); v.x *= -0.72; const post = Math.abs(az - GW) < 0.4 && p.y < GH + 0.3 || Math.abs(p.y - GH) < 0.35 && az < GW; this.T.sound(post ? 'ding' : 'thump', p, post ? 0.6 : 0.25, post ? 0.7 : 1.4, true); if (post && !this.mirror) { this.T.hype(0.7); } }
      else if (ax > L) { if (ax > L + GD - R) { p.x = B.x + s * (L + GD - R); v.x *= -0.12; v.z *= 0.3; } if (az > GW - R) { p.z = B.z + Math.sign(p.z - B.z) * (GW - R); v.z *= -0.2; } if (p.y > GH - 0.2) { p.y = GH - 0.2; v.y = -1; } if (!this.mirror && this.yay <= 0 && this.phase === 'play') this.goal(s > 0 ? 0 : 1); }
    } b.spin += Math.hypot(v.x, v.z) * dt * 3; if (b.fire > 0) { b.fire = Math.max(0.01, b.fire); if (rnd() < 0.8) this.T.burst(p.clone(), 3, [0xff7a1a, 0xffd21f, 0xff3d3d], 1.5, 0.16, 1); }
  }
  private goal(t: 0 | 1) {
    const b = this.ball; let by = b.shooter ?? b.last; const own = !!by && by.team !== t; if (own) by = null; this.score[t]++; this.netT[t] = 1; this.kickTeam = t ? 0 : 1; this.yay = 2.6; const p = V(B.x + side(t) * (L + 0.4), 1.4, B.z); this.T.burst(p, 130, undefined, 8, 0.15, -2); this.T.sound('net', p, 1); this.T.sound('cheer', p, 0.8); this.T.sound('whistle', p, 0.4); this.T.hype(1); this.T.shake(0.5); for (const m of this.men) if (m.team === t) m.joy = 2.4; else if (!m.role || rnd() < 0.7) m.sad = 2; if (by) { by.add('goal'); }
    const won = this.score[t] >= this.set.goal; this.T.scored(t, 1, by, own ? 'Own goal! Oops!' : b.fire > 0 ? 'ROCKET GOAL!' : ''); b.fire = 0; if (won) { this.phase = 'over'; this.T.over(t); } else if (!this.half && this.score[t] === Math.ceil(this.set.goal / 2)) { this.half = this.wantHalf = true; }
  }
  load(s: Snap) { super.load(s); this.half = Math.max(...s.sc) >= Math.ceil(this.set.goal / 2); if (s.ph === 'play' && this.back <= 0 && Math.abs(this.ball.p.x - B.x) > L) this.kickoff(this.kickTeam, 1); }
  // ---------- how they look ----------
  protected moves(m: Body, q: Pose, u: number) { if (m.move === 'super') { q.flip = -u * PI * 2; q.emo = 'wow'; } if (m.move === 'dive') { q.tilt = -m.aim.z * side(m.team) * -1 * Math.min(1, u * 5) * 1.25 * (u > 0.75 ? (1 - u) * 4 : 1); q.up = 1; q.both = true; } if (m.role && m.move === 'play' && this.ball.by !== m && Math.abs(this.ball.p.x - m.p.x) < 9) q.grab = 0.55; if (this.ball.by === m && m.role) q.grab = 1; if (m.move === 'slide') q.lean = 0; }
  protected after(m: Body, u: number) { const r = m.rig!.m; if (m.move === 'kick') { const a = Math.sin(Math.min(1, u * 1.2) * PI); r.feet[0].rotation.x = -1.2 * a; r.feet[0].position.z += 0.3 * a; r.inner.rotation.x -= 0.25 * a; } if (m.move === 'slide') { const a = Math.min(1, u * 6) * (u > 0.8 ? (1 - u) * 5 : 1); r.inner.rotation.x = -0.95 * a; r.inner.position.y -= 0.1 * a; } }
}

const I: Info = {
  id: 'soccer', name: 'Soccer', icon: '⚽', at: [B.x + 3, B.z + W + 3.4, 0], out: [B.x + 3, B.z + W + 6.6, PI], look: { color: 0x59c46b, shape: 'pear', eyes: 2, top: 'none', teeth: 'grin', accColor: 0x2f7fe0, size: 0.95 }, voice: [91, 1], verb: 'Play soccer',
  hello: 'Hello! I am Coach Kick! Do you two play together against monsters, or against each other?', hi: ['Hey you! Want to play soccer?', 'Kick, kick, hooray! We need more feet!', 'My ball is round! Come and see!'],
  modes: [{ id: 'two', text: 'Together', icon: '👾', what: 'soccer' }, { id: 'one', text: 'Against each other', icon: '⚡', what: 'soccer against you' }],
  first: ['Who gets the ball first?', '⚽', 'Answer right and you start!'], half: ['Half time!', '🥤', 'Answer right and get a ROCKET SHOT!'], gift: ['⭐ Get the ball and press F: ROCKET SHOT!', '⭐ Get the ball and press △: ROCKET SHOT!'], how: 'soccer',
  cheer: ['GOAL!', 'What a goal!', 'GOOOOAL!', 'Boom! In the net!', 'Nobody can stop you!'], prizes: [[1, 'ball-soccer', '⚽ You got the soccer ball hat! It is in your closet.']],
};

export class Soccer extends Game<SoccerSim> {
  private bd: Board; private fans: Fans; private ball: THREE.Mesh; private nets: THREE.Mesh[] = []; private aim: THREE.Mesh; private sh: THREE.Mesh; readonly box = new THREE.Box3(V(B.x - 24, -1, B.z - 20), V(B.x + 24, 9, B.z + 16));
  constructor(P: Park, Gd: Ground) {
    super(P, I, B); const { k, g } = Gd;
    painted(Gd, B.x, B.z, L * 2 + 1.2, W * 2 + 1.2, 2048, (x) => {
      for (let i = -10; i < 10; i++) { x.fillStyle = i % 2 ? '#58b04a' : '#4aa03f'; x.fillRect(i * 2, -W - 1, 2, W * 2 + 2); } for (let i = 0; i < 5000; i++) { x.fillStyle = i % 2 ? '#7fd06422' : '#2f7a2c22'; x.fillRect((rnd() - 0.5) * 41, (rnd() - 0.5) * 26, 0.05, 0.25); }
      x.strokeStyle = '#ffffffe6'; x.lineWidth = 0.14; x.strokeRect(-L, -W, L * 2, W * 2); x.beginPath(); x.moveTo(0, -W); x.lineTo(0, W); x.moveTo(3.4, 0); x.arc(0, 0, 3.4, 0, 7); x.stroke(); for (const s of [-1, 1]) { x.strokeRect(s > 0 ? L - 5 : -L, -5, 5, 10); x.beginPath(); x.arc(s * (L - 5), 0, 1.8, s > 0 ? PI / 2 : -PI / 2, s > 0 ? PI * 1.5 : PI / 2); x.stroke(); }
      x.fillStyle = '#7a5cff'; x.beginPath(); x.arc(0, 0, 1.5, 0, 7); x.fill(); for (const s of [-1, 1]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(s * 0.52, -0.3, 0.42, 0, 7); x.fill(); x.fillStyle = '#2b2350'; x.beginPath(); x.arc(s * 0.46, -0.24, 0.2, 0, 7); x.fill(); } x.beginPath(); x.moveTo(-0.85, 0.35); x.quadraticCurveTo(0, 1.5, 0.85, 0.35); x.closePath(); x.fill();
    });
    // soft boards all round, open where the goals are
    fence(Gd, B.x - L - 0.2, B.z - W - 0.15, B.x + L + 0.2, B.z - W - 0.15, 0x2f7fe0, 0xffffff); fence(Gd, B.x - L - 0.2, B.z + W + 0.15, B.x + L + 0.2, B.z + W + 0.15, 0xffc83d, 0xffffff, 0.5); for (const s of [-1, 1]) for (const q of [-1, 1]) fence(Gd, B.x + s * (L + 0.15), B.z + q * (GW + 0.1), B.x + s * (L + 0.15), B.z + q * (W + 0.1), s > 0 ? 0xe8434f : 0x2f7fe0, 0xffffff);
    const nm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.clearRect(0, 0, 64, 64); x.strokeStyle = '#fff'; x.lineWidth = 7; x.strokeRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })() });
    for (const s of [1, -1]) { const x = B.x + s * L, col = 0xffffff; for (const q of [-1, 1]) k.cyl(0.09, 0.09, GH, col, x, FLOOR + GH / 2, B.z + q * GW).cyl(0.05, 0.05, GH * 0.8, 0xdfe3ea, x + s * GD, FLOOR + GH * 0.4, B.z + q * GW).cyl(0.05, 0.05, Math.hypot(GD, GH * 0.2), 0xdfe3ea, x + (s * GD) / 2, FLOOR + GH * 0.9, B.z + q * GW, { rz: s * (PI / 2 - Math.atan2(GH * 0.2, GD)) }); k.cyl(0.09, 0.09, GW * 2 + 0.18, col, x, FLOOR + GH, B.z, { rx: PI / 2 }).cyl(0.05, 0.05, GW * 2, 0xdfe3ea, x + s * GD, FLOOR + GH * 0.8, B.z, { rx: PI / 2 });
      const geo = new THREE.BufferGeometry(), y1 = GH, y2 = GH * 0.8, P3 = [[0, y1, -GW], [0, y1, GW], [GD, y2, GW], [GD, y2, -GW], [GD, 0, GW], [GD, 0, -GW], [0, 0, GW], [0, 0, -GW]], quad = (a: number, b: number, c: number, d: number, u: number, v: number) => [[a, 0, 0], [b, u, 0], [c, u, v], [a, 0, 0], [c, u, v], [d, 0, v]].flatMap(([i, p, q]) => [P3[i][0], P3[i][1], P3[i][2], p * 3.5, q * 3.5]), all = [...quad(0, 1, 2, 3, 5.4, 1.8), ...quad(3, 2, 4, 5, 5.4, 1.9), ...quad(1, 6, 4, 2, 2.3, 1.7), ...quad(0, 7, 5, 3, 2.3, 1.7)], pos: number[] = [], uv: number[] = []; for (let i = 0; i < all.length; i += 5) { pos.push(all[i], all[i + 1], all[i + 2]); uv.push(all[i + 3], all[i + 4]); } geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); const n = new THREE.Mesh(geo, nm); n.position.set(x, FLOOR, B.z); n.scale.x = s; n.userData.noCollide = true; g.add(n); this.nets.push(n); }
    this.fans = new Fans(Gd, B.x, B.z - W - 2.6, 27.6, 0, [0x59c46b, 0xffc83d, 0x4f8fe8]); this.bd = new Board(g, k, B.x, 3.9, B.z - W - 5.7, 8.4); for (const sx of [-1, 1]) for (const sz of [-1, 1]) lamp(Gd, B.x + sx * (L + 3), B.z + sz * (W + 1.6), sz > 0 ? 3.4 : 6);
    // a ball as people know it: white with dark spots
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#fdfdfd'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#23263a'; for (const [u, v, r] of [[0, 64, 13], [64, 44, 13], [128, 84, 13], [192, 44, 13], [256, 64, 13], [32, 96, 14], [96, 100, 14], [160, 24, 14], [224, 96, 14]]) { x.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; x.lineTo(u + Math.cos(a) * r, v + Math.sin(a) * r); } x.fill(); } x.fillRect(0, 0, 256, 9); x.fillRect(0, 119, 256, 9); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.ball = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 14), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); this.ball.castShadow = true; this.ball.userData.noCollide = true; g.add(this.ball);
    { const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(-0.13, 0.72); s.lineTo(-0.36, 0.72); s.lineTo(0, 1.1); s.lineTo(0.36, 0.72); s.lineTo(0.13, 0.72); s.lineTo(0.13, 0); s.closePath(); this.aim = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe14d, toneMapped: false, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false })); this.aim.visible = false; this.aim.userData.noCollide = true; g.add(this.aim); }
    this.sh = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x10240c, transparent: true, opacity: 0.35, depthWrite: false })); this.sh.userData.noCollide = true; g.add(this.sh); this.redraw();
  }
  protected make(T: Tools, set: Setup, mirror: boolean) { return new SoccerSim(T, set, mirror, B); }
  protected cast(mode: string, kids: Slot[], mon: (team: 0 | 1, role?: string) => Slot) { const men = mode === 'one' ? [kids[0], kids[1] ? { ...kids[1], team: 1 as const } : mon(1), mon(0, 'keep'), mon(1, 'keep')] : [kids[0], kids[1] ?? mon(0), mon(1), mon(1), mon(0, 'keep'), mon(1, 'keep')]; return { men, goal: 4 }; }
  protected demoCast() { const l = this.P.crew.pick(6); return { men: l.map((mon, i): Slot => ({ team: (i % 2) as 0 | 1, mon, ...(i > 3 ? { role: 'keep' } : {}) })), goal: 4 }; }
  protected opening(m: SoccerSim, foe: string, vs: boolean) { return `${vs ? `You against ${foe}` : `Your team against ${foe}`}! Shoot at the ${m.me!.team ? 'blue' : 'red'} goal! ${m.set.goal} goals win!`; }
  protected told(k: Body): [number | undefined, string][] { return [[k.stats.goal, 'goal'], [k.stats.steal, 'steal'], [k.stats.pass, 'good pass'.replace('pass', k.stats.pass === 1 ? 'pass' : 'passe')]]; }
  protected board(b: Shown) { this.bd?.show(b); }
  protected view(m: SoccerSim, k: Body) { const b = m.ball.p, fx = B.x + clamp((b.x * 0.6 + k.p.x * 0.4 - B.x) * 0.8, -9.5, 9.5), z = clamp(b.z * 0.5 + k.p.z * 0.5 - B.z, -5, 5); return { eye: V(fx, 10.6, B.z + 18 + z * 0.3), at: V(fx * 0.92 + B.x * 0.08, 0.5, B.z - 1.9 + z * 0.3), fov: 42, q: 4 }; }
  protected limbs(k: Body, kid: any) {
    const u = clamp(k.t / k.dur, 0, 1); if (k.move === 'kick') { const a = Math.sin(Math.min(1, u * 1.15) * PI); kid.legs[0].rotation.x = -1.5 * a + 0.5 * (u < 0.15 ? 1 : 0); kid.knees[0].rotation.x = 0.4 * (1 - a); kid.arms[1].rotation.set(-1.1 * a, 0, 0.7 * a); kid.arms[0].rotation.set(0.8 * a, 0, -0.5 * a); kid.inner.rotation.x = -0.18 * a; }
    if (k.move === 'slide') { const a = Math.min(1, u * 7) * (u > 0.8 ? (1 - u) * 5 : 1); kid.inner.rotation.x = -1.05 * a; kid.inner.position.y = -0.36 * a; kid.legs[0].rotation.x = -0.75 * a; kid.legs[1].rotation.x = -0.35 * a; kid.knees[0].rotation.x = 0.1; kid.knees[1].rotation.x = 1.0 * a; for (const i of [0, 1]) kid.arms[i].rotation.set(0.7 * a, 0, (i ? 1 : -1) * 0.8 * a); }
  }
  protected draw(dt: number, m: SoccerSim | null) {
    const t = this.t, b = m?.ball; if (b) { this.ball.position.set(b.p.x, b.p.y + FLOOR, b.p.z); this.ball.rotation.set(b.spin, b.spin * 0.35, 0); } else { this.ball.position.set(B.x, FLOOR + R, B.z); } this.sh.position.set(this.ball.position.x, FLOOR + 0.015, this.ball.position.z); this.sh.scale.setScalar(clamp(1 - (this.ball.position.y - FLOOR - R) * 0.16, 0.3, 1)); this.fans.update(t, this.hype);
    this.nets.forEach((n, i) => { const w = m ? m.netT[i] : 0; n.scale.z = 1 + Math.sin(w * 26) * w * 0.05; n.scale.x = (i ? -1 : 1) * (1 + Math.sin(w * 20) * w * 0.16); }); if (m?.mirror) { for (const i of [0, 1] as const) if (m.score[i] > this.had[i]) m.netT[i] = 1; } this.had = m ? [...m.score] : [0, 0]; if (m?.mirror) for (const i of [0, 1]) m.netT[i] = Math.max(0, m.netT[i] - 0);
    const k = m?.me; this.aim.visible = !!k && this.on && m!.ball.by === k && m!.phase === 'play' && m!.back <= 0; if (k && this.aim.visible) { const s = side(k.team), c = m!.charge, z = m!.hands.z, tx = B.x + s * L, tz = B.z + (Math.abs(z) > 0.35 ? Math.sign(z) : 0) * (GW - 0.75), a = Math.atan2(tx - b!.p.x, tz - b!.p.z); this.aim.position.set(b!.p.x + Math.sin(a) * 0.5, FLOOR + 0.03, b!.p.z + Math.cos(a) * 0.5); this.aim.rotation.y = a; const l = 1 + c * 2.6; this.aim.scale.set(1 + c * 0.6, 1, l); (this.aim.material as THREE.MeshBasicMaterial).color.setHSL(0.15 - 0.15 * c, 1, 0.62); }
  }
  private had = [0, 0];
}

