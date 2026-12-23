// Floating about inside something: no up, no down, one push and you glide. The inside is made of
// round rooms and tubes joined together (`Hollow`). Stick = where the camera looks, hold jump =
// up, R2 / Shift = down; when neither is pressed the child drifts to the height of whatever is
// interesting nearby, so the stick alone is enough. With `pull` the floor pulls again.
import * as THREE from 'three';
import type { Player } from '../../actors/player';
import type { Shot } from '../../fx/rocket';
import type { Hands } from './round';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export const LID = -5.05;
/** a round room, or a tube when `b` is there */
export interface Hole { a: THREE.Vector3; b?: THREE.Vector3; r: number; tint?: number }
export class Hollow {
  private t = V(); private s = V();
  /** a lid over the hole in the hub's floor, while the floor pulls */ lid = false;
  constructor(public holes: Hole[]) {}
  core(h: Hole, p: THREE.Vector3, out: THREE.Vector3) { if (!h.b) return out.copy(h.a); const d = this.t.subVectors(h.b, h.a), u = Math.max(0, Math.min(1, this.s.subVectors(p, h.a).dot(d) / d.lengthSq())); return out.copy(h.a).addScaledVector(d, u); }
  /** how far from the nearest wall (more than 0 = inside), and the room we are in */
  room(p: THREE.Vector3): { d: number; h: Hole } { let bd = -1e9, b = this.holes[0]; const c = V(); for (const h of this.holes) { const d = h.r - this.core(h, p, c).distanceTo(p); if (d > bd) { bd = d; b = h; } } return { d: bd, h: b }; }
  /** keep a point `m` away from the walls; the wall's direction (inwards) when it touched */
  keep(p: THREE.Vector3, m: number): THREE.Vector3 | null { if (this.lid && Math.hypot(p.x, p.z) < 2.7 && p.y > -5.9 && p.y - m < LID) { p.y = LID + m; return V(0, 1, 0); } const { d, h } = this.room(p); if (d >= m) return null; const c = this.core(h, p, V()), n = c.sub(p); const l = n.length() || 1; n.divideScalar(l); p.addScaledVector(n, m - d); return n; }
  /** how far one can look from p along dir before the wall comes */
  see(p: THREE.Vector3, dir: THREE.Vector3, far: number, m: number) { const q = V(); let l = 0; while (l < far) { q.copy(p).addScaledVector(dir, l); const d = this.room(q).d - m; if (d < 0.05) return Math.max(0, l); l += Math.max(0.12, d * 0.8); } return far; }
}
export class Floater {
  p = V(); v = V(); yaw = 0; cam = 0; /** 0 weightless .. 1 the floor pulls */ pull = 0; floor = false; bump = 0; private tilt = 0; eye = V(); private fresh = true; q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private far = 1; /** a somersault: how much is left */ flip = 0; private camUp = 0;
  /** the height of something worth flying to near here, or null */ lure: (p: THREE.Vector3) => number | null = () => null;
  constructor(public hollow: Hollow, public size = 0.75) {}
  /** does something this big stand between the camera and the child? */ blocks(p: THREE.Vector3, r: number) { const d = V().subVectors(this.p, this.eye), l = d.length() || 1, a = V().subVectors(p, this.eye).dot(d) / l; if (a > l - 0.9 || a < -r) return false; return V().copy(this.eye).addScaledVector(d, a / l).distanceTo(p) < r + 0.55; }
  put(p: THREE.Vector3, yaw: number) { this.p.copy(p); this.v.set(0, 0, 0); this.yaw = this.cam = yaw; this.fresh = true; }
  step(dt: number, h: Hands, down: boolean, t: number) {
    this.bump = 0; if (h.look) this.cam += h.look; if (h.zoom) this.far = Math.max(0.6, Math.min(1.8, this.far * (1 + h.zoom * 0.1)));
    const s = Math.sin(this.cam), c = Math.cos(this.cam), wx = s * h.y - c * h.x, wz = c * h.y + s * h.x, amt = Math.min(1, Math.hypot(wx, wz)), sp = h.run ? 9 : 6.4, k = Math.min(1, dt * (this.pull > 0.5 ? 8 : amt > 0.05 ? 2.6 : 0.5)); this.v.x += (wx * sp - this.v.x) * k; this.v.z += (wz * sp - this.v.z) * k;
    if (this.pull > 0.5) { this.v.y -= 16 * dt; if (this.floor && h.tap) this.v.y = 6; }
    else { const want = h.hold ? 5 : down ? -5 : null; if (want != null) this.v.y += (want - this.v.y) * Math.min(1, dt * 3); else { const l = this.lure(this.p), { h: room } = this.hollow.room(this.p), y = l ?? this.hollow.core(room, this.p, V()).y; this.v.y += ((y - this.p.y) * (l != null ? 1.6 : 0.45) - this.v.y) * Math.min(1, dt * (l != null ? 2.6 : 0.9)); } }
    this.p.addScaledVector(this.v, dt); const n = this.hollow.keep(this.p, this.size); this.floor = false; if (n) { const into = this.v.dot(n); if (into < 0) { if (into < -3) this.bump = -into; this.v.addScaledVector(n, -into * (this.pull > 0.5 ? 1.15 : 1.45)); } if (n.y > 0.5) this.floor = true; }
    if (amt > 0.05) { const f = Math.atan2(wx, wz); let d = f - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 6); let e = this.yaw - this.cam; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) < 2.3) this.cam += e * Math.min(1, dt * 1.5) * amt; }
    const v = Math.hypot(this.v.x, this.v.z), want = this.pull > 0.5 ? 0 : Math.min(1.05, v * 0.15) - Math.max(-0.4, Math.min(0.4, this.v.y * 0.08)); this.tilt += (want - this.tilt) * Math.min(1, dt * 4); if (this.flip) { const w = Math.sign(this.flip) * Math.min(Math.abs(this.flip), dt * 8); this.flip -= w; }
    this.e.set(this.tilt + this.flip, this.yaw, this.pull > 0.5 ? 0 : Math.sin(t * 0.9) * 0.13); this.q.setFromEuler(this.e);
  }
  /** show the child: the middle of the body stays where p is */
  carry(kid: Player, O: THREE.Vector3, act: Player['act'] = null) { const f = V(0, -0.8, 0).applyQuaternion(this.q), walk = this.pull > 0.5 && this.floor ? Math.hypot(this.v.x, this.v.z) : 0; kid.carry = { x: O.x + this.p.x + f.x, y: O.y + this.p.y + f.y, z: O.z + this.p.z + f.z, facing: this.yaw, vx: walk, vz: 0 }; kid.orient = this.q; kid.act = act ?? { emo: 'happy' }; kid.arms = this.pull > 0.5 ? null : DRIFT; }
  /** the walls have one side only: from outside the camera looks right through them */
  shot(O: THREE.Vector3, dt: number, k = 1): Shot { const far = 6.6 * this.far * k, at = (a: number) => V(-Math.sin(this.cam) * Math.cos(a), Math.sin(a), -Math.cos(this.cam) * Math.cos(a)); const d = at(0.3), l = Math.max(far * 0.86, this.hollow.see(this.p, d, far, 0.45)), want = this.p.clone().addScaledVector(d, l); if (this.fresh) { this.eye.copy(want); this.fresh = false; } else this.eye.lerp(want, Math.min(1, dt * 7)); this.camUp += (this.v.y * 0.06 - this.camUp) * Math.min(1, dt * 2); return { eye: this.eye.clone().add(O), at: this.p.clone().add(V(Math.sin(this.cam) * 1.5, 0.35 + this.camUp, Math.cos(this.cam) * 1.5)).add(O), up: UP, fov: 64 }; }
}
/** arms and legs of somebody who floats */
const DRIFT = (kid: { arms: THREE.Object3D[]; elbows: THREE.Object3D[]; legs: THREE.Object3D[]; knees: THREE.Object3D[]; inner: THREE.Object3D }, t: number) => { for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; kid.arms[i].rotation.set(-0.5 + Math.sin(t * 1.6 + i * 2) * 0.35, 0, s * (1.15 + Math.sin(t * 1.3 + i) * 0.25)); kid.elbows[i].rotation.set(-0.35, 0, 0); kid.legs[i].rotation.set(-0.15 + Math.sin(t * 1.5 + i * 3) * 0.4, 0, s * 0.16); kid.knees[i].rotation.x = 0.55 + Math.sin(t * 1.5 + i * 3 + 1) * 0.3; } kid.inner.position.y = 0; };
