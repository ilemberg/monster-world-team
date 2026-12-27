// For the younger child (reading track): while there is somewhere to go, "forward" follows the arrows on the
// ground (world/guide.ts), on foot, on an animal, in a car or a boat. A push to the side or a turn of the camera
// takes over at once, and stays in charge until the child goes along the way again by itself.
import * as THREE from 'three';
import type { By, Guide } from './guide';

interface Push { moveX: number; moveY: number; turbo: boolean }
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class EasyWay {
  private key = ''; private on = true; private own = 0; private free = 0; private jam = 0; private side = 1; private was = new THREE.Vector3(); private p = new THREE.Vector3();
  /** for tests: is it steering now */ steers = false;

  /** heading: where the car or the boat points, null on foot. looks: the child turns the camera by hand right now. */
  steer<A extends Push>(dt: number, a: A, k: { at: THREE.Vector3; by: By; guide: Guide; camYaw: number; heading: number | null; speed: number; looks: boolean }): A {
    this.steers = false; const g = k.guide, d = g.dest; if (!d || k.by === 'air' || k.by === 'ride' || k.by === 'in') return a;
    const key = `${g.why} ${d.name} ${g.leg?.id ?? ''}`; if (key !== this.key) { this.key = key; this.on = true; this.free = this.jam = 0; }
    this.free -= dt; const wheels = k.heading !== null, l = Math.hypot(a.moveX, a.moveY);
    if (k.looks) { this.on = false; this.free = 3; }
    if (l < 0.3) { this.own = 0; return a; }
    if (Math.abs(Math.atan2(a.moveX, a.moveY)) > 0.5) { if ((this.own += dt) > 0.25) { this.on = false; this.free = wheels ? 1.2 : 3; } return a; }
    this.own = 0;
    const left = g.front(wheels ? 7 + k.speed * 0.55 : 2.5 + k.speed * 0.25, k.at, k.by, this.p), leg = g.leg, off0 = leg && !wheels ? Math.hypot(leg.p.x - k.at.x, leg.p.z - k.at.z) : 0;
    // at the lift and on the platform the child stands on the spot, even with the stick still held, and comes back to it
    if (leg && !wheels && /^(train |platform)/.test(leg.id) && left < 3) {
      if (off0 < 1.2) { this.steers = this.on; return this.on ? { ...a, moveX: 0, moveY: 0 } : a; }
      this.p.copy(leg.p);
    } else if (left < (g.why === 'job' ? 4 : 1.5)) return a; // close to what a story wants the child looks and picks alone
    const want = Math.atan2(this.p.x - k.at.x, this.p.z - k.at.z), face = k.heading ?? k.camYaw + Math.PI, off = turn(want - face);
    if (!this.on) { if (this.free > 0 || Math.abs(off) > 1) return a; this.on = true; }
    this.steers = true;
    if (!wheels) { // pushing against a car or a post without getting anywhere: a few steps to the side, then on
      if (this.jam < 0) this.jam = Math.min(0, this.jam + dt); else { this.jam += dt; if (this.was.distanceTo(k.at) > 0.6) { this.was.copy(k.at); this.jam = 0; } else if (this.jam > 1) { this.jam = -0.8; this.side = -this.side; } }
      const go = this.jam < 0 ? off + this.side * 1.5 : off; return { ...a, moveX: -Math.sin(go) * l, moveY: Math.cos(go) * l };
    }
    // a car or a boat: turn towards the way, slower before a corner, and stop where the way ends at a train or a plane
    let gas = a.moveY, turbo = a.turbo; g.front(12 + k.speed * 1.5, k.at, k.by, this.p); const next = Math.abs(turn(Math.atan2(this.p.x - k.at.x, this.p.z - k.at.z) - face)), bend = Math.max(next, Math.abs(off));
    if (bend > 0.35) { turbo = false; gas = k.speed > (bend > 0.8 ? 6 : 10) ? -0.25 : Math.min(gas, 0.6); }
    if (g.leg && left < 9) { turbo = false; gas = k.speed > 2 ? -0.5 : 0; }
    // the nose against a pier or a wall: back off a little, then on again
    if (this.jam < 0) { this.jam = Math.min(0, this.jam + dt); return { ...a, moveX: 0, moveY: -1, turbo: false }; }
    this.jam = gas > 0.3 && k.speed < 1 ? this.jam + dt : 0; if (this.jam > 1.2) this.jam = -2;
    return { ...a, moveX: Math.max(-1, Math.min(1, -off * 1.8)), moveY: gas, turbo };
  }
}
