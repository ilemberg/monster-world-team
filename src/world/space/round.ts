// Walking all the way round a small world. The ground is a list of round shapes (balls and long
// rounded tubes, with hills on top): "down" is always towards the nearest one, so the child can
// run over the top, along the bottom and home again, and jump from one little world to the next.
// No physics: only sums. The camera floats behind the child and turns with the ground.
import * as THREE from 'three';
import type { Player } from '../../actors/player';
import type { Shot } from '../../fx/rocket';

export interface Hands { x: number; y: number; run: boolean; /** pressed this frame */ tap: boolean; hold: boolean; /** full power in the ship */ turbo: boolean; fire: boolean; /** the camera, by mouse or right stick */ look: number; zoom: number }
export const NO_HANDS: Hands = { x: 0, y: 0, run: false, tap: false, hold: false, turbo: false, fire: false, look: 0, zoom: 0 };
/** a ball, or a tube when `b` is there; `hill` = how much higher the ground is in a direction */
export interface Body { a: THREE.Vector3; b?: THREE.Vector3; r: number; hill?: (dir: THREE.Vector3) => number }
/** something to walk round (or to stand on, when `top` says how high it is) */
export interface Bump { p: THREE.Vector3; r: number; h: number; on?: () => boolean }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export class RoundWalk {
  /** where the feet are (in the root's own space), up, the way the child looks, the way the camera looks */
  p = V(); n = V(0, 1, 0); f = V(0, 0, 1); c = V(0, 0, 1); speed = V(); vy = 0; ground = true; air = 0; on = 0;
  /** how far it is to the ground */ high = 0; /** 0 no grip lost .. 1 ice */ slip = 0; pull = 13; leap = 8.2; walk = 6.2; run = 11; radius = 0.4; /** the last landing: how hard */ thud = 0;
  /** flying through the air from here to there */ private arc: { from: THREE.Vector3; to: THREE.Vector3; n0: THREE.Vector3; n1: THREE.Vector3; up: number; t: number; secs: number; done?: () => void; body: number } | null = null;
  q = new THREE.Quaternion(); private m = new THREE.Matrix4(); private s = V(); private t1 = V(); private t2 = V(); private qq = new THREE.Quaternion(); private eye = V(); private far = 1; private fresh = true;
  constructor(public bodies: Body[], public bumps: Bump[] = []) {}
  /** the middle of a shape nearest to a point */
  private core(b: Body, p: THREE.Vector3, out: THREE.Vector3) { if (!b.b) return out.copy(b.a); const d = this.t2.subVectors(b.b, b.a), u = Math.max(0, Math.min(1, this.s.subVectors(p, b.a).dot(d) / d.lengthSq())); return out.copy(b.a).addScaledVector(d, u); }
  /** up and the height over the ground at a point, for one shape */
  probe(i: number, p: THREE.Vector3, up: THREE.Vector3) { const b = this.bodies[i], k = this.core(b, p, this.t1); up.subVectors(p, k); const d = up.length() || 1; up.divideScalar(d); return d - b.r - (b.hill?.(up) ?? 0); }
  /** a place on the ground of shape i, in this direction from its middle */
  spot(i: number, dir: THREE.Vector3, lift = 0) { const b = this.bodies[i], d = dir.clone().normalize(); return b.a.clone().addScaledVector(d, b.r + (b.hill?.(d) ?? 0) + lift); }
  /** put the child down here */
  put(i: number, at: THREE.Vector3, look?: THREE.Vector3) { this.on = i; this.p.copy(at); const h = this.probe(i, at, this.n); this.p.addScaledVector(this.n, -h); this.speed.set(0, 0, 0); this.vy = 0; this.ground = true; this.arc = null; this.f.copy(look ?? V(0.3, 0.2, 1)); this.flat(this.f); this.c.copy(this.f); this.fresh = true; this.high = 0; }
  /** a big jump through the sky to a point on another shape */
  fly(i: number, to: THREE.Vector3, secs: number, up: number, done?: () => void) { const n1 = V(); this.probe(i, to, n1); this.arc = { from: this.p.clone(), to: to.clone(), n0: this.n.clone(), n1, up, t: 0, secs, done, body: i }; this.ground = false; }
  get flying() { return !!this.arc; }
  private flat(v: THREE.Vector3) { v.addScaledVector(this.n, -v.dot(this.n)); if (v.lengthSq() < 1e-6) v.set(this.n.y, this.n.z, this.n.x).addScaledVector(this.n, -this.n.y * this.n.x - this.n.z * this.n.y - this.n.x * this.n.z); return v.normalize(); }
  /** turn everything that lies on the ground along when "up" changes */
  private tilt(to: THREE.Vector3) { this.qq.setFromUnitVectors(this.n, to); this.n.copy(to); this.f.applyQuaternion(this.qq); this.c.applyQuaternion(this.qq); this.speed.applyQuaternion(this.qq); this.flat(this.f); this.flat(this.c); }
  step(dt: number, h: Hands) {
    this.thud = 0; const up = V();
    if (h.look) { this.c.applyAxisAngle(this.n, h.look); } if (h.zoom) this.far = Math.max(0.6, Math.min(2.4, this.far * (1 + h.zoom * 0.1)));
    if (this.arc) {
      const a = this.arc; a.t += dt; const u = Math.min(1, a.t / a.secs), e = u * u * (3 - 2 * u), last = this.p.clone(); this.p.lerpVectors(a.from, a.to, e).addScaledVector(up.lerpVectors(a.n0, a.n1, e).normalize(), Math.sin(u * Math.PI) * a.up); this.tilt(up.lerpVectors(a.n0, a.n1, e).normalize().clone()); const go = last.subVectors(this.p, last); if (go.lengthSq() > 1e-6) { this.flat(go); this.f.lerp(go, Math.min(1, dt * 4)); this.flat(this.f); }
      this.high = 9; if (u >= 1) { this.arc = null; this.on = a.body; this.ground = true; this.vy = 0; this.speed.set(0, 0, 0); this.thud = 12; this.high = 0; a.done?.(); } this.pose(); return;
    }
    // which ground pulls: the nearest, and the one we are on a little more
    let best = this.on, bd = this.probe(this.on, this.p, up) - 0.8; this.bodies.forEach((_b, i) => { if (i === this.on) return; const d = this.probe(i, this.p, up); if (this.ground ? d < Math.min(-0.12, bd + 0.68) : d < bd) { bd = d; best = i; } }); // on foot: over the seam onto the next tube
    this.on = best; let hgt = this.probe(best, this.p, up); const ang = this.n.angleTo(up); if (ang > 1e-5) { const k = ang > 0.5 ? Math.min(1, dt * 5) : 1; this.tilt(up.lerpVectors(this.n, up, k).normalize().clone()); }
    const right = this.s.crossVectors(this.c, this.n).normalize().clone(), wish = V().addScaledVector(this.c, h.y).addScaledVector(right, h.x), amt = Math.min(1, wish.length()); if (amt > 0.05) wish.normalize(); else wish.set(0, 0, 0);
    const v = (h.run ? this.run : this.walk) * amt, grip = (this.ground ? 11 : 3) * (1 - this.slip * 0.88); this.speed.lerp(wish.clone().multiplyScalar(v), Math.min(1, dt * grip)); this.speed.addScaledVector(this.n, -this.speed.dot(this.n));
    if (amt > 0.05) { this.f.lerp(wish, Math.min(1, dt * 10)); this.flat(this.f); // the camera comes round behind, but not when the child runs towards it
      const side = right.dot(this.f), front = this.c.dot(this.f); if (front > -0.75) this.c.applyAxisAngle(this.n, -side * dt * 1.5 * amt); }
    this.p.addScaledVector(this.speed, dt);
    // things in the way, and things to stand on
    let base = 0; for (const b of this.bumps) { if (b.on && !b.on()) continue; const d = this.t1.subVectors(this.p, b.p), y = d.dot(this.n), rr = b.r + this.radius; if (y < -2 || y > b.h + 6) continue; d.addScaledVector(this.n, -y); const l = d.length(); if (l >= rr) continue; if (hgt > b.h - 0.35) { base = Math.max(base, b.h); continue; } d.divideScalar(l || 1); this.p.addScaledVector(d, rr - l); const into = this.speed.dot(d); if (into < 0) this.speed.addScaledVector(d, -into); }
    if (h.tap && (this.ground || this.air < 0.12) && this.vy <= 0.1) { this.vy = this.leap; this.ground = false; }
    if (!this.ground) { this.vy -= this.pull * (h.hold && this.vy > 0 ? 0.62 : 1) * dt; this.p.addScaledVector(this.n, this.vy * dt); this.air += dt; }
    hgt = this.probe(this.on, this.p, up); if (this.ground && hgt > base + 0.6) { this.ground = false; this.vy = 0; } if (this.ground || hgt <= base) { if (!this.ground && this.vy <= 0) { this.thud = -this.vy; this.ground = true; } if (this.ground) { this.p.addScaledVector(this.n, base - hgt); this.vy = 0; this.air = 0; hgt = base; } } this.high = hgt; this.pose();
  }
  /** thrown up in the air */ toss(v: number) { this.vy = v; this.ground = false; this.air = 1; }
  private pose() { this.s.crossVectors(this.n, this.f).normalize(); this.m.makeBasis(this.s, this.n, this.f); this.q.setFromRotationMatrix(this.m); }
  /** show the child here (O = where the root is) */
  carry(kid: Player, O: THREE.Vector3, act: Player['act'] = null) { const v = this.speed.length(), a = this.f, w = !this.ground; kid.carry = { x: O.x + this.p.x, y: O.y + this.p.y, z: O.z + this.p.z, facing: Math.atan2(a.x, a.z), vx: w ? 0 : v, vz: 0 }; kid.orient = this.q; kid.act = act ?? (w ? { emo: 'laugh', hop: 0.35, cheer: this.vy < 0 || this.arc ? 0.7 : 0.25 } : null); }
  /** the camera: behind and above; `k` = nearer or further */
  shot(O: THREE.Vector3, dt: number, k = 1, tall = 1): Shot { const d = this.far * k, want = this.t1.copy(this.p).addScaledVector(this.n, 1.6 + 4.2 * d * tall).addScaledVector(this.c, -8.6 * d); if (this.fresh) { this.eye.copy(want); this.fresh = false; } else this.eye.lerp(want, Math.min(1, dt * 9)); return { eye: this.eye.clone().add(O), at: this.p.clone().addScaledVector(this.n, 1.7).addScaledVector(this.c, 2.2).add(O), up: this.n.clone(), fov: 58 }; }
  /** a rotation that stands something up here, looking along `look` */
  static stand(n: THREE.Vector3, look: THREE.Vector3) { const f = look.clone().addScaledVector(n, -look.dot(n)); if (f.lengthSq() < 1e-6) f.set(n.y, n.z, n.x); f.addScaledVector(n, -f.dot(n)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(n, f), n, f)); }
}
