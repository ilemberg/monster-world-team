// Shooting on your own on the basketball court: pick up the ball, stop the dot in the green and it
// goes in. How many in a row stands on the big board; every fifth one asks for a bonus answer.
import * as THREE from 'three';
import type { Usable } from '../interiors';
import type { BeachTools } from '../beach/house';
import { CX, CZ, HL, HW, RIM } from './match';
import { sfx } from '../../audio/sfx';

const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
export class Practice {
  held = false; /** somebody plays: this ball lies in the rack */ away = false; readonly home = new THREE.Vector3(CX + 4.6, 0.86, CZ + 7.75); readonly pos = this.home.clone(); private vel = new THREE.Vector3();
  private shot: { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; h: number; good: boolean; r: 0 | 1 } | null = null;
  private bar: HTMLDivElement; private zone: HTMLDivElement; private dot: HTMLDivElement; private m = 0; private t = 0; streak = 0; netT = [0, 0]; private grabU: Usable; private shootU: Usable; private busy = false; private spin = 0;
  constructor(private T: BeachTools, private ball: THREE.Mesh, private start: () => void, private draw: () => void, private changed: () => void) {
    // the aiming bar: stop the dot in the green
    this.bar = document.createElement('div'); this.bar.style.cssText = 'position:fixed;left:50%;bottom:110px;width:300px;height:22px;margin-left:-150px;border-radius:11px;background:#23305acc;display:none;z-index:5;box-shadow:0 3px 10px #0004';
    this.zone = document.createElement('div'); this.zone.style.cssText = 'position:absolute;top:3px;bottom:3px;border-radius:8px;background:#5ee07a'; this.dot = document.createElement('div'); this.dot.style.cssText = 'position:absolute;top:-5px;width:14px;height:32px;margin-left:-7px;border-radius:7px;background:#fff;box-shadow:0 2px 4px #0006'; this.bar.append(this.zone, this.dot); document.body.appendChild(this.bar);
    this.grabU = { p: new THREE.Vector3(), reach: 2.0, verb: () => 'Pick up the ball', use: () => { this.start(); this.held = true; this.vel.set(0, 0, 0); this.t = 0; } }; this.shootU = { p: new THREE.Vector3(), reach: 99, verb: () => 'Shoot in the green', use: () => this.shoot() };
  }
  /** the hoop the child is nearer to */
  private get rim(): 0 | 1 { return this.T.player.position.x >= CX ? 0 : 1; }
  private far() { const p = this.T.player.position, r = RIM[this.rim]; return Math.hypot(p.x - r.x, p.z - r.z); }
  private width() { return Math.max(0.15, 0.42 - this.far() * 0.02); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.busy || this.away) return null; if (this.held) { this.shootU.p.copy(p).add(new THREE.Vector3(0, 2.9, 0)); return { u: this.shootU, d: -1 }; } if (this.shot) return null;
    const d = Math.hypot(this.pos.x - p.x, this.pos.z - p.z); if (d > this.grabU.reach || Math.abs(p.y - this.pos.y) > 2) return null; this.grabU.p.copy(this.pos).add(new THREE.Vector3(0, 0.9, 0)); return { u: this.grabU, d };
  }
  private shoot() {
    const P = this.T.player, p = P.position, i = this.rim, r = RIM[i], d = this.far(), off = this.m - 0.5, good = Math.abs(off) < this.width() / 2 && d < 24; this.held = false; P.facing = Math.atan2(r.x - p.x, r.z - p.z); P.bounce(4.2);
    const from = p.clone().add(new THREE.Vector3(0, 2.2, 0)), to = r.clone(); if (!good) { const a = Math.random() * 6.28, s = i ? 1 : -1; to.z += Math.cos(a) * 0.45; to.x += Math.sin(a) * 0.3 - (off < 0 ? s * -0.45 : 0); if (d > 24) to.lerp(from, 0.4).setY(0.3); } this.shot = { from, to, t: 0, dur: 0.75 + d * 0.035, h: 1.6 + d * 0.13, good, r: i };
  }
  private async scored(i: 0 | 1) {
    const { ui, sp } = this.T, at = RIM[i]; sfx('net', { at }); this.streak++; this.netT[i] = 0.5; this.draw(); this.T.pay(1); sp.burst(at, 30, undefined, 3, 0.1, -3); if (this.streak % 3 === 0) sp.firework(at.clone().add(new THREE.Vector3(0, 6, 0))); ui.toast(this.streak >= 3 ? `🔥 ${this.streak} in a row!` : pick(['🏀 Swish!', '🏀 Nothing but net!', '🏀 It\'s in!']), 1.6);
    if (this.streak % 5 === 0) { this.busy = true; const r = await this.T.ask('Bonus shot', '🏀', 'Answer right for 5 bonus coins!'); if (r) { this.T.pay(5); for (let k = 0; k < 3; k++) sp.firework(at.clone().add(new THREE.Vector3(k * 2 - 2, 6 + k, 0))); } this.busy = false; }
  }
  /** back into the rack */
  reset() { this.held = false; this.shot = null; this.pos.copy(this.home); this.vel.set(0, 0, 0); if (this.streak) { this.streak = 0; this.draw(); } }
  get used() { return this.held || !!this.shot || this.busy || this.pos.distanceTo(this.home) > 0.3; }
  update(dt: number, kid: THREE.Vector3, play: boolean) {
    this.t += dt; const far = Math.hypot(kid.x - CX, kid.z - CZ) > 32; if (far && this.used && !this.busy) { this.reset(); this.changed(); } if (this.away && this.used) this.reset(); this.bar.style.display = this.held && play && !this.busy ? 'block' : 'none'; for (const i of [0, 1]) this.netT[i] = Math.max(0, this.netT[i] - dt);
    if (this.held) { this.m = 0.5 + 0.5 * Math.sin(this.t * 2.6); const w = this.width(); this.zone.style.left = `${(0.5 - w / 2) * 100}%`; this.zone.style.width = `${w * 100}%`; this.dot.style.left = `${this.m * 100}%`; this.T.player.handPoint(this.pos); }
    else if (this.shot) {
      const s = this.shot; s.t += dt; const u = Math.min(1, s.t / s.dur), out = s.r ? 1 : -1; this.pos.lerpVectors(s.from, s.to, u); this.pos.y += Math.sin(u * Math.PI) * s.h; this.spin -= dt * 9;
      if (u >= 1) { this.shot = null; if (s.good) { this.vel.set(out * 1.2, -3, (Math.random() - 0.5) * 0.6); void this.scored(s.r); } else { const a = Math.random() * 6.28; this.vel.set(out * (2 + Math.random() * 2), 3, Math.cos(a) * 2.2); if (this.streak) { this.streak = 0; this.draw(); } this.T.ui.toast(pick(['Boing! So close!', 'Off the rim! Try again!', 'Almost!']), 1.4); } }
    } else if (this.pos.distanceTo(this.home) > 0.3 && (this.vel.lengthSq() > 0.001 || this.pos.y > 0.32)) {
      this.vel.y -= 12 * dt; this.pos.addScaledVector(this.vel, dt); this.spin += this.vel.length() * dt * 3; if (this.pos.y < 0.31) { if (this.vel.y < -1) sfx('ball', { at: this.pos, vol: Math.min(1, -this.vel.y / 6) }); this.pos.y = 0.31; this.vel.y = Math.abs(this.vel.y) > 1 ? -this.vel.y * 0.65 : 0; this.vel.x *= 0.8; this.vel.z *= 0.8; if (Math.hypot(this.vel.x, this.vel.z) < 0.15) this.vel.set(0, this.vel.y, 0); } this.pos.x = Math.max(CX - HL, Math.min(CX + HL, this.pos.x)); this.pos.z = Math.max(CZ - HW, Math.min(CZ + HW, this.pos.z));
    } else if (this.pos.y < 0.5) { const dx = this.pos.x - kid.x, dz = this.pos.z - kid.z, d = Math.hypot(dx, dz); if (d < 0.6 && d > 0.01 && kid.y < 1) this.vel.set((dx / d) * 3, 1.2, (dz / d) * 3); }
    this.ball.position.copy(this.pos); this.ball.rotation.x = this.spin;
  }
}
