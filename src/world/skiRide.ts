// Down the hill on skis or a snowboard. The run carries the child by itself, so nobody can shoot off
// the mountain or fall: they steer from side to side, go faster or slower, jump, and turn flips in
// the air. Every jump has its landing worked out before (pisteLine.ts). It starts by itself as soon as
// the child slides down the run, and braking to a stop (or Esc / ○) lets go again.
// Two runs: the long one from the top (piste.ts) and the old short slope the missions use.
import * as THREE from 'three';
import type { Player } from '../actors/player';
import type { FollowCam } from '../engine/camera';
import type { Sparkles } from '../fx/sparkles';
import type { Hold } from './beach/house';
import { STOP, type Piste } from './piste';
import { HALF, RUN_JUMPS, RUN_LEN, RUN_LINE, runAt, runNear, runTop } from './pisteLine';
import { heightAt, skiAt, skiNear } from './terrain';
import { say } from '../audio/voice';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), G = 15, PI = Math.PI, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0], KID = { who: 'kid' as const }, /** snow flying up: white, but it does not shine */ SPRAY = [0x9aa6bd, 0x8794b0, 0xa8b2c6];
/** a way down: metres from the top and to the right */
interface Way { len: number; stop: number; half: number; near(x: number, z: number): { s: number; u: number; d: number } | null; at(s: number, u: number, out?: THREE.Vector3): { p: THREE.Vector3; yaw: number }; top(s: number, u: number): number; /** how steep, down is more */ steep(s: number): number; lean(s: number): number }
const LONG: Way = {
  len: RUN_LEN, stop: STOP, half: HALF + 0.9, near: runNear, at: runAt, top: runTop,
  steep: (s) => (RUN_LINE[clamp(Math.floor(s) - 3, 0, RUN_LEN)].y - RUN_LINE[clamp(Math.floor(s) + 3, 0, RUN_LEN)].y) / 6, lean: (s) => RUN_LINE[clamp(Math.round(s), 0, RUN_LEN)].tilt,
};
/** the old slope beside it: the ground itself */
const SHORT: Way = (() => {
  const P: { x: number; z: number; yaw: number }[] = []; { const a = V(), b = V(); let l = 0; skiAt(0, b); P.push({ x: b.x, z: b.z, yaw: 0 }); for (let i = 1; i <= 1600; i++) { skiAt(i / 1600, a); l += Math.hypot(a.x - b.x, a.z - b.z); b.copy(a); if (l >= P.length) P.push({ x: a.x, z: a.z, yaw: 0 }); } }
  for (let i = 0, y = 0; i < P.length; i++) { const a = P[Math.max(0, i - 6)], b = P[Math.min(P.length - 1, i + 6)], w = Math.atan2(b.x - a.x, b.z - a.z); y = i ? y + Math.atan2(Math.sin(w - y), Math.cos(w - y)) : w; P[i].yaw = y; }
  const n = P.length - 1, at = (s: number, u: number, out = V()) => { s = clamp(s, 0, n); const i = Math.min(n - 1, Math.floor(s)), k = s - i, a = P[i], b = P[i + 1], yaw = a.yaw + (b.yaw - a.yaw) * k, x = a.x + (b.x - a.x) * k - Math.cos(yaw) * u, z = a.z + (b.z - a.z) * k + Math.sin(yaw) * u; return { p: out.set(x, heightAt(x, z), z), yaw }; }, q = V();
  return {
    len: n, stop: n - 6, half: 6.2, at, top: (s, u) => at(s, u, q).p.y, steep: (s) => (at(s - 4, 0, q).p.y - at(s + 4, 0, q).p.y) / 8, lean: () => 0,
    near: (x, z) => { const r = skiNear(x, z); if (!r || r.d > 9) return null; let s = 0, d = 1e9; for (let i = 0; i <= n; i++) { const e = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (e < d) { d = e; s = i; } } const p = P[s]; return { s, u: -(x - p.x) * Math.cos(p.yaw) + (z - p.z) * Math.sin(p.yaw), d: Math.sqrt(d) }; },
  };
})();
export interface RideEnd { long: boolean; stars: number; flags: number; men: number; flips: number }
export interface RideTools { player: Player; cam: FollowCam; sp: Sparkles; piste: Piste; /** Shift or R2 */ turbo(): boolean; hold(h: Hold | null): void; held(): boolean; /** no story, card or game wants the child now */ free(): boolean; title(t: string): void; end(r: RideEnd): void }

export class SkiRide {
  /** the ride that is on */ way: Way | null = null;
  s = 0; u = 0; v = 0; private du = 0; /** the height of the feet, and how fast they rise */ private y = 0; private vy = 0; air = false; private lip = false; private push = 0; private was = true; private slow = 0; private bonk = 0; private airT = 0;
  stars = 0; flags = 0; men = 0; flips = 0; /** seconds until a run may catch the child again */ cool = 0; private mine: Hold | null = null;
  /** everybody waits for GO */ wait = false; /** a jump while they wait */ hurry: () => void = () => {}; /** in a race the child behind is a little faster (0 to 0.06) */ help = 0;
  private eye = V(); private look = V(); private cut = true; private yaw0 = 0; private turn = 0; private idle = 0; private dt = 1 / 60; private pan = 0; private a = V(); private b = V(); private c = V();
  constructor(private k: RideTools) {}
  /** on the long run right now */ get long() { return this.way === LONG; }
  /** how far down, 0 to 1 */ get far() { return this.way ? this.s / this.way.len : 0; }

  /** Each step while nothing holds the child: do they slide down one of the runs? */
  look4(dt: number) {
    this.cool -= dt; const P = this.k.player, w = P.wheels?.kind; if (this.way || this.cool > 0 || (w !== 'skis' && w !== 'snowboard') || P.roll < 1.6 || P.seat || P.carry || P.script || P.swimming || this.k.held() || !this.k.free()) return;
    const p = P.position; for (const way of [LONG, SHORT]) { const n = way.near(p.x, p.z); if (!n || Math.abs(n.u) > way.half + 0.6 || n.d > way.half + 1 || n.s > way.stop - 22 || p.y - way.top(n.s, n.u) > 1.6 || p.y < way.top(n.s, n.u) - 1) continue; const { yaw } = way.at(n.s, n.u, this.a), d = Math.atan2(Math.sin(P.facing - yaw), Math.cos(P.facing - yaw)); if (Math.abs(d) > 1.25) continue; this.go(way === LONG, n.s, n.u, Math.max(3, P.roll), -d); return; }
  }
  /** Off we go. */
  go(long: boolean, s: number, u: number, v: number, side = 0) {
    const way = (this.way = long ? LONG : SHORT), P = this.k.player; this.s = s; this.u = clamp(u, -way.half, way.half); this.v = v; this.du = Math.sin(side) * v * 0.6; this.y = way.top(s, this.u); this.vy = 0; this.air = false; this.lip = false; this.push = 0; this.was = true; this.slow = 0; this.bonk = 0; this.cut = true; this.turn = 0; this.yaw0 = this.k.cam.yaw; this.pan = way.at(s, 0, this.a).yaw; this.stars = this.flags = this.men = this.flips = 0; if (long && s < 60) this.k.piste.fresh();
    P.setSolid(false); P.stunt = null; const h: Hold = { verb: '', how: 'skirun', step: (dt, x, y, push) => this.step(dt, x, y, push) && this.mine === h, shot: () => this.shot(), off: () => this.let(3.5) }; this.mine = h; this.k.hold(h); this.place();
  }
  /** The child stands on their own skis again. */
  private let(cool: number) {
    const w = this.way; if (!w) return; const P = this.k.player, v = this.v; this.way = null; this.wait = false; this.help = 0; this.cool = cool; P.carry = null; P.stunt = null; P.setSolid(true); const { p } = w.at(this.s, this.u, this.a), f = P.facing; P.teleport(p.x, Math.max(this.y, p.y) + 0.06, p.z, f); P.roll = Math.min(v, 4); P.lean = 0; this.k.cam.yaw = f + PI; this.k.cam.pitch = 0.36; this.mine = null;
  }
  /** Off the run at once. */ stop() { this.let(3.5); }
  /** A monster was in the way: both laugh, the child a little slower. */
  bump(side: number) { if (this.bonk > 0 || this.air) return; this.bonk = 1; this.v *= 0.72; this.du += side * 5; this.k.player.squash = 0.8; this.k.cam.kick(0.08, 0.25); }

  /** Another child skis right beside: both slide apart. `u` = where that one is. */
  apart(u: number, dt: number) { const d = this.u - u; if (this.way && Math.abs(d) < 1.5) this.u = clamp(this.u + (d < 0 ? -1 : 1) * (1.5 - Math.abs(d)) * Math.min(1, dt * 6), -this.way.half, this.way.half); }
  /** how high over the snow, how fast to the side, the height of the snow */ get over() { return this.way ? this.y - this.way.top(this.s, this.u) : 0; } get side() { return this.du; }

  private step(dt: number, x: number, y: number, push: boolean): boolean {
    const w = this.way; if (!w) return false; const P = this.k.player, sp = this.k.sp, turbo = this.k.turbo(), tap = push && !this.was; this.was = push; this.dt = dt; this.bonk = Math.max(0, this.bonk - dt); this.push = Math.max(0, this.push - dt);
    if (P.wheels?.kind !== 'skis' && P.wheels?.kind !== 'snowboard') { this.let(1); return false; }
    if (this.wait) { if (tap) this.hurry(); this.v = 0; this.du = 0; this.y = w.top(this.s, this.u); this.place(); return true; }
    // ---- how fast: the hill pulls, forward leans into it, Shift flies, back brakes
    const left = w.stop - this.s, want = (13.5 + 19 * clamp(w.steep(this.s), 0, 0.4) + (y > 0.3 ? 2.2 * y : 0) + (turbo ? 7.5 : 0) + (this.push > 0 ? 5 : 0)) * (1 + this.help), brake = y < -0.35 && !turbo && !this.air;
    if (brake) this.v = Math.max(0, this.v - 13 * dt); else this.v += clamp(want - this.v, -7 * dt, (turbo ? 13 : 8) * dt);
    this.v = Math.min(this.v, 1.2 + Math.sqrt(Math.max(0, 2 * 8.5 * left)));
    if (left < 0.4) { this.done(); return false; }
    this.slow = brake && this.v < 0.4 ? this.slow + dt : 0; if (this.slow > 0.25) { this.let(0.6); return false; }
    // ---- from side to side; the raised edge turns them back
    this.du += (x * (3 + this.v * 0.36) * Math.min(1, this.v / 5) - this.du) * Math.min(1, dt * (this.air ? 2.6 : 5.5)); this.u += this.du * dt;
    if (Math.abs(this.u) > w.half) { const e = Math.sign(this.u); this.u = e * w.half; if (this.du * e > 3 && !this.air) sp.burst(P.mesh.position, 10, SPRAY, 3, 0.16, -5); this.du = -e * Math.abs(this.du) * 0.25; }
    const s0 = this.s, h0 = w.top(s0, this.u); this.s += this.v * dt; const h = w.top(this.s, this.u);
    // ---- up and down
    const jump = this.long ? RUN_JUMPS.find((j) => s0 < j.s && this.s >= j.s) : undefined;
    if (jump && !this.air) { const T = jump.air * clamp(0.72 + this.v / 66, 0.8, 1.14); this.y = h0 + 0.02; this.vy = -w.steep(this.s + 12) * this.v + (T * T * G * 0.5 - jump.h) / T; this.air = true; this.lip = true; this.airT = 0; P.squash = 0.5; this.k.title(jump.air > 1.6 ? 'MEGA JUMP!' : pick(['WHEEE!', 'WOOHOO!', 'YIPPEE!'])); if (jump.air > 1.6 || Math.random() < 0.5) say(pick(['Woohoo!', 'I am flying!', 'Yippee!', 'Wheee!']), KID); }
    else if (!this.air) {
      const v = clamp((h - h0) / dt, -16, 12), next = this.y + (this.vy - G * dt) * dt;
      if (tap && this.v > 2) { this.vy = Math.max(v, 0) + 6.4; this.y = h + 0.02; this.air = true; this.lip = false; this.airT = 0; P.squash = 0.35; }
      else if (next > h + 0.025 && this.vy > 1.2 && this.v > 11) { this.y = next; this.vy -= G * dt; this.air = true; this.lip = false; this.airT = 0; } // over a hump and off the snow
      else { this.y = h; this.vy = v; }
    }
    if (this.air) {
      this.airT += dt; this.vy -= G * dt; this.y += this.vy * dt; const S = P.stunt; if (S) { S.t += dt; if (S.t >= S.dur) { P.stunt = null; this.flips++; if (this.flips % 4 === 1) say(pick(['Flip!', 'Did you see that?', 'Look at me!']), KID); sp.burst(P.mesh.position, 14, undefined, 4, 0.13); } }
      if (tap && !P.stunt && this.airT > 0.06) { const rel = this.vy + w.steep(this.s) * this.v, up = Math.max(0, this.y - h), T = (rel + Math.sqrt(Math.max(0, rel * rel + 2 * G * up))) / G; if (T > 0.3) P.stunt = { kind: Math.abs(x) > 0.5 && Math.abs(x) > Math.abs(y) ? 'spin' : y < -0.4 ? 'back' : 'front', t: 0, dur: Math.min(0.62, T * 0.92), s: -Math.sign(x) || 1 }; }
      if (this.y <= h) { this.y = h; this.air = false; P.stunt = null; const hard = clamp((-this.vy - w.steep(this.s) * this.v) / 9, 0, 1); this.vy = clamp((h - h0) / dt, -16, 12); if (this.airT > 0.5) { P.squash = 0.4 + hard * 0.6; sp.burst(P.mesh.position, this.lip ? 20 : 10, SPRAY, this.lip ? 5 : 3.5, 0.15, -8); if (this.lip) this.k.cam.kick(0.07, 0.22); } }
    }
    this.place(); if (this.long) this.meet(s0);
    if (!this.air && this.v > 6 && Math.random() < dt * (10 + Math.abs(this.du) * 7)) sp.burst(this.a.copy(P.mesh.position).setY(this.y + 0.12), 2, SPRAY, 1.4 + Math.abs(this.du) * 0.3, 0.14, -4);
    return !!this.way;
  }
  /** What lies on the run: stars, flags, snowmen. */
  private meet(s0: number) {
    const { piste, sp, player } = this.k, me = player.mesh.position, over = this.y - runTop(this.s, this.u);
    for (const q of piste.stars) { if (q.got || q.s < s0 - 1.2 || q.s > this.s + 1.2 || Math.abs(q.u - this.u) > 1.5 || Math.abs(q.p.y - 0.75 - this.y) > 2.1) continue; this.stars++; piste.take(q); sp.burst(q.p, 6, [0xffd23f, 0xfff2b0], 3.2, 0.1); }
    for (const f of piste.flags) if (!f.hit && s0 < f.s && this.s >= f.s) { f.hit = true; if (Math.abs(f.u - this.u) < 2.5) { this.flags++; this.push = 1.5; sp.burst(this.a.copy(me).setY(me.y + 1), 26, [0xffd23f, 0x5ce1e6, 0xffffff], 4, 0.13, -2); } }
    for (const m of piste.men) if (!m.hit && m.s > s0 - 0.7 && m.s < this.s + 0.9 && Math.abs(m.u - this.u) < 1.15 && over < 1.9) { m.hit = true; this.men++; piste.smash(m); this.k.cam.kick(0.05, 0.16); if (this.men % 5 === 1) say(pick(['Poof!', 'Ha ha! Snow everywhere!', 'Sorry, snowman!']), KID); }
  }
  /** Put the child exactly there. */
  private place() {
    const w = this.way!, P = this.k.player, { p, yaw } = w.at(this.s, this.u, this.b), ahead = w.top(this.s + 0.9, this.u), back = w.top(this.s - 0.9, this.u), rise = this.air ? 0 : Math.atan2(ahead - back, 1.8), n = -Math.sin(rise);
    const facing = yaw - Math.atan2(this.du, Math.max(7, this.v)) * 0.95; P.carry = { x: p.x, y: this.y, z: p.z, facing, vx: Math.sin(facing) * this.v, vz: Math.cos(facing) * this.v, slide: { air: this.air, up: clamp(this.vy + w.steep(this.s) * this.v * 0.6, -8, 8), n, lean: clamp(-this.du * 0.075 + (this.air ? 0 : Math.atan(w.lean(this.s))), -0.8, 0.8), v: this.v } };
    P.mesh.position.set(p.x, this.y, p.z);
  }
  /** The camera flies behind them over the snow; it can be turned and zoomed, and comes back. */
  private shot() {
    const w = this.way; if (!w) return null; const cam = this.k.cam, k = this.cut ? 1 : 1 - Math.exp(-this.dt * 9), z = clamp(cam.zoom, 0.6, 2.2);
    const by = cam.yaw - this.yaw0; this.yaw0 = cam.yaw; if (Math.abs(by) > 1e-5) { this.turn += Math.atan2(Math.sin(by), Math.cos(by)); this.idle = 0; } else if ((this.idle += this.dt) > 1.2) this.turn *= Math.exp(-this.dt * 2.2);
    const yaw = w.at(this.s + 4 + this.v * 0.22, 0, this.c).yaw - this.du * 0.012; this.pan += Math.atan2(Math.sin(yaw - this.pan), Math.cos(yaw - this.pan)) * (this.cut ? 1 : 1 - Math.exp(-this.dt * 4.5));
    const a = this.pan + this.turn, D = (6.6 + this.v * 0.05) * z, me = w.at(this.s, this.u * 0.86, this.a).p, over = this.y - w.top(this.s, this.u), e = this.b.set(me.x - Math.sin(a) * D, 0, me.z - Math.cos(a) * D), hill = Math.max(w.top(this.s - D * Math.cos(this.turn), this.u * 0.8), heightAt(e.x, e.z)); e.y = Math.max(hill + 2.35 * z, this.y + 1.5) + over * 0.35;
    const f = w.at(this.s + 9, this.u * 0.55, this.c).p, at = this.a.set(me.x, this.y + 1.2, me.z); if (Math.abs(this.turn) < 0.7) at.lerp(f.setY(f.y + 1.3 + over * 0.7), 0.5 * (1 - Math.abs(this.turn) / 0.7));
    if (this.cut) { this.eye.copy(e); this.look.copy(at); } else { this.eye.x += (e.x - this.eye.x) * (1 - Math.exp(-this.dt * 16)); this.eye.z += (e.z - this.eye.z) * (1 - Math.exp(-this.dt * 16)); this.eye.y += (e.y - this.eye.y) * k; this.look.lerp(at, 1 - Math.exp(-this.dt * 14)); } this.cut = false;
    return { eye: this.eye, at: this.look, fov: 58 + clamp((this.v - 14) * 1.1, 0, 13), wide: 3 };
  }
  private done() { const r: RideEnd = { long: this.long, stars: this.stars, flags: this.flags, men: this.men, flips: this.flips }; this.let(2.5); this.k.player.roll = 0; this.k.end(r); }
}
