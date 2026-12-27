// Shooting around on the basketball court, alone or together: everybody has a ball of their own, picks it up, stops
// the dot in the green and it goes in. How many in a row (of both together) stands on the big board; every fifth one
// asks each child for a bonus answer. The friend's ball does here what it does over there (`court:ball`).
import * as THREE from 'three';
import type { Usable } from '../interiors';
import type { BeachTools } from '../beach/house';
import type { Team } from '../../net/team';
import type { Mate } from '../../net/friends';
import { CX, CZ, HL, HW, RIM } from './match';
import { r2 } from '../ball/feed';
import { sfx } from '../../audio/sfx';

const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
interface Shot { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; h: number; good: boolean; r: 0 | 1 }
/** one ball: in the rack, in somebody's hands, in the air, or rolling about */
class Loose {
  held = false; readonly pos = V(); readonly vel = V(); shot: Shot | null = null; private spin = 0; home = V();
  constructor(readonly mesh: THREE.Mesh) {}
  rest() { this.held = false; this.shot = null; this.vel.set(0, 0, 0); this.pos.copy(this.home); }
  get away() { return this.pos.distanceTo(this.home) > 0.3; }
  /** the shot that ended just now */
  step(dt: number, hand: (out: THREE.Vector3) => void, kid: THREE.Vector3 | null): Shot | null {
    let over: Shot | null = null;
    if (this.held) hand(this.pos);
    else if (this.shot) {
      const s = this.shot; s.t += dt; const u = Math.min(1, s.t / s.dur), out = s.r ? 1 : -1; this.pos.lerpVectors(s.from, s.to, u); this.pos.y += Math.sin(u * Math.PI) * s.h; this.spin -= dt * 9;
      if (u >= 1) { this.shot = null; over = s; const w = Math.sin(s.dur * 977); if (s.good) this.vel.set(out * 1.2, -3, w * 0.3); else this.vel.set(out * (3 + w), 3, Math.cos(s.dur * 613) * 2.2); }
    } else if (this.away && (this.vel.lengthSq() > 0.001 || this.pos.y > 0.32)) {
      this.vel.y -= 12 * dt; this.pos.addScaledVector(this.vel, dt); this.spin += this.vel.length() * dt * 3; if (this.pos.y < 0.31) { if (this.vel.y < -1) sfx('ball', { at: this.pos, vol: Math.min(1, -this.vel.y / 6) }); this.pos.y = 0.31; this.vel.y = Math.abs(this.vel.y) > 1 ? -this.vel.y * 0.65 : 0; this.vel.x *= 0.8; this.vel.z *= 0.8; if (Math.hypot(this.vel.x, this.vel.z) < 0.15) this.vel.set(0, this.vel.y, 0); } this.pos.x = clamp(this.pos.x, CX - HL, CX + HL); this.pos.z = clamp(this.pos.z, CZ - HW, CZ + HW);
    } else if (kid && this.pos.y < 0.5) { const dx = this.pos.x - kid.x, dz = this.pos.z - kid.z, d = Math.hypot(dx, dz); if (d < 0.6 && d > 0.01 && kid.y < 1) this.vel.set((dx / d) * 3, 1.2, (dz / d) * 3); }
    this.mesh.position.copy(this.pos); this.mesh.rotation.x = this.spin; return over;
  }
}
const RACK = [V(CX + 4.6, 0.86, CZ + 7.75), V(CX + 3.7, 0.86, CZ + 7.75)];

export class Practice {
  /** a game is on: the balls lie in the rack */ away = false; /** hits in a row, of both together */ streak = 0; netT = [0, 0];
  private own: Loose; private other: Loose; private bar: HTMLDivElement; private zone: HTMLDivElement; private dot: HTMLDivElement; private m = 0; private t = 0; private grabU: Usable; private shootU: Usable; private busy = false; private slot = -1;
  constructor(private T: BeachTools, balls: THREE.Mesh[], private team: Team, private near: () => Mate[], private start: () => void, private draw: () => void) {
    this.own = new Loose(balls[0]); this.other = new Loose(balls[1]); this.places();
    // the aiming bar: stop the dot in the green
    this.bar = document.createElement('div'); this.bar.style.cssText = 'position:fixed;left:50%;bottom:110px;width:300px;height:22px;margin-left:-150px;border-radius:11px;background:#23305acc;display:none;z-index:5;box-shadow:0 3px 10px #0004';
    this.zone = document.createElement('div'); this.zone.style.cssText = 'position:absolute;top:3px;bottom:3px;border-radius:8px;background:#5ee07a'; this.dot = document.createElement('div'); this.dot.style.cssText = 'position:absolute;top:-5px;width:14px;height:32px;margin-left:-7px;border-radius:7px;background:#fff;box-shadow:0 2px 4px #0006'; this.bar.append(this.zone, this.dot); document.body.appendChild(this.bar);
    this.grabU = { p: V(), reach: 2.0, verb: () => 'Pick up the ball', use: () => { this.start(); this.own.held = true; this.own.vel.set(0, 0, 0); this.t = 0; this.tell('hold'); } }; this.shootU = { p: V(), reach: 99, verb: () => 'Shoot in the green', use: () => this.shoot() };
    team.on('court:ball', ([what, d]: [string, number[] | null]) => {
      const o = this.other; if (this.away) return; if (what === 'hold') { this.start(); o.shot = null; o.held = true; } else if (what === 'rack') o.rest(); else if (what === 'shot' && d) { o.held = false; o.shot = { from: V(d[0], d[1], d[2]), to: V(d[3], d[4], d[5]), t: 0, dur: d[6], h: d[7], good: !!d[8], r: d[9] ? 1 : 0 }; }
    });
  }
  private tell(what: string, d: number[] | null = null) { if (this.team.friends.size) this.team.tell('court:ball', [what, d]); }
  private get mate() { return this.near()[0] ?? null; }
  /** each browser has its own ball in the rack: the two agree who has which */
  private places() { const f = [...this.team.friends.keys()][0], s = f && f < this.team.me.id ? 1 : 0; if (s === this.slot) return; this.slot = s; const put = (b: Loose, h: THREE.Vector3) => { const r = !b.away; b.home.copy(h); if (r || !b.pos.x) b.rest(); }; const a = this.own.away || !this.own.home.x, c = this.other.away || !this.other.home.x; put(this.own, RACK[s]); put(this.other, RACK[1 - s]); if (!a) this.own.rest(); if (!c) this.other.rest(); }
  get held() { return this.own.held; }
  /** the hoop the child is nearer to */
  private get rim(): 0 | 1 { return this.T.player.position.x >= CX ? 0 : 1; }
  private far() { const p = this.T.player.position, r = RIM[this.rim]; return Math.hypot(p.x - r.x, p.z - r.z); }
  private width() { return Math.max(0.15, 0.42 - this.far() * 0.02) + (this.T.learner()?.track === 'reading' ? 0.07 : 0); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.busy || this.away) return null; const o = this.own; if (o.held) { this.shootU.p.copy(p).add(V(0, 2.9, 0)); return { u: this.shootU, d: -1 }; } if (o.shot) return null;
    const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (d > this.grabU.reach || Math.abs(p.y - o.pos.y) > 2) return null; this.grabU.p.copy(o.pos).add(V(0, 0.9, 0)); return { u: this.grabU, d };
  }
  private shoot() {
    const P = this.T.player, p = P.position, i = this.rim, r = RIM[i], d = this.far(), off = this.m - 0.5, good = Math.abs(off) < this.width() / 2 && d < 24; this.own.held = false; P.facing = Math.atan2(r.x - p.x, r.z - p.z); P.bounce(4.2);
    const from = p.clone().add(V(0, 2.2, 0)), to = r.clone(); if (!good) { const a = Math.random() * 6.28, s = i ? 1 : -1; to.z += Math.cos(a) * 0.45; to.x += Math.sin(a) * 0.3 - (off < 0 ? s * -0.45 : 0); if (d > 24) to.lerp(from, 0.4).setY(0.3); } const s = (this.own.shot = { from, to, t: 0, dur: r2(0.75 + d * 0.035), h: r2(1.6 + d * 0.13), good, r: i }); this.tell('shot', [from.x, from.y, from.z, to.x, to.y, to.z, s.dur, s.h, good ? 1 : 0, i].map(r2));
  }
  /** a ball came down at the hoop, mine or the friend's */
  private landed(s: Shot, mine: boolean) {
    const { ui, sp } = this.T, at = RIM[s.r], two = !!this.mate; if (!s.good) { if (this.streak) { this.streak = 0; this.draw(); } if (mine) ui.toast(pick(['Boing! So close!', 'Off the rim! Try again!', 'Almost!']), 1.4); return; }
    sfx('net', { at }); this.streak++; this.netT[s.r] = 0.5; this.draw(); if (mine) this.T.pay(1); sp.burst(at, 30, undefined, 3, 0.1, -3); if (this.streak % 3 === 0) sp.firework(at.clone().add(V(0, 6, 0)));
    if (mine || two) ui.toast(this.streak >= 3 ? `🔥 ${this.streak} in a row${two ? ' together' : ''}!` : pick(['🏀 Swish!', '🏀 Nothing but net!', '🏀 It\'s in!']), 1.6);
    if (this.streak % 5 === 0 && (mine || two) && !this.busy && !this.own.held && !this.T.ui.open) void this.bonus(at);
  }
  private async bonus(at: THREE.Vector3) { this.busy = true; const r = await this.T.ask('Bonus shot', '🏀', 'Answer right for 5 bonus coins!'); if (r) { this.T.pay(5); for (let k = 0; k < 3; k++) this.T.sp.firework(at.clone().add(V((k - 1) * 3, 6 + k, 0))); } this.busy = false; }
  reset() { if (this.own.held || this.own.shot || this.own.away) this.tell('rack'); this.own.rest(); this.other.rest(); this.streak = 0; }
  /** a ball is out of the rack */
  get used() { return this.own.held || !!this.own.shot || this.busy || this.own.away || this.other.held || !!this.other.shot || this.other.away; }
  update(dt: number, kid: THREE.Vector3, play: boolean) {
    this.t += dt; this.places(); const o = this.own, f = this.other, far = Math.hypot(kid.x - CX, kid.z - CZ) > 32; if (far && (o.held || o.shot || o.away) && !this.busy) { o.rest(); this.tell('rack'); this.streak = 0; this.draw(); } if (this.away && this.used) this.reset(); this.bar.style.display = o.held && play && !this.busy ? 'block' : 'none'; for (const i of [0, 1]) this.netT[i] = Math.max(0, this.netT[i] - dt);
    if (o.held) { this.m = 0.5 + 0.5 * Math.sin(this.t * 2.6); const w = this.width(); this.zone.style.left = `${(0.5 - w / 2) * 100}%`; this.zone.style.width = `${w * 100}%`; this.dot.style.left = `${this.m * 100}%`; }
    const a = o.step(dt, (p) => void this.T.player.handPoint(p), kid); if (a) this.landed(a, true);
    const m = this.mate; if (!m && (f.held || f.away)) f.rest(); const b = f.step(dt, (p) => { if (m?.kid) { const [u, v] = [0, 1].map((i) => m.kid.elbows[i].localToWorld(V(0, -0.29, 0))); p.copy(u).add(v).multiplyScalar(0.5).add(V(Math.sin(m.facing) * 0.1, 0, Math.cos(m.facing) * 0.1)); } }, null); if (b) this.landed(b, false);
  }
}
