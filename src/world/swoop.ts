// Landing by itself: one press and the plane (or bird, or dragon) finds a flat free place close by and flies
// down to it in one smooth curve of a few seconds, from any height. The stick is not needed; up or turbo calls it off.
import * as THREE from 'three';

export interface SwoopEnv {
  /** the ground, a roof or the sea under a point */ below(x: number, y: number, z: number): { y: number; wet: boolean };
  /** the first solid thing along a line */ ahead(from: THREE.Vector3, dir: THREE.Vector3, len: number): number | null;
  /** open sea (a plane can float there) */ sea(x: number, z: number): boolean;
  /** how many trees and lamps are this close (it can fly through leaves, but it looks better without) */ trees(x: number, y: number, z: number, r: number): number;
  /** places nobody should come down in (animals live there), and how bad */ bad(x: number, z: number): number;
}
export interface SwoopWish { /** how much flat ground it needs in front of it */ roll: number; /** half its width */ half: number; /** how fast it is going when it touches the ground */ end: number; /** may it land on the sea */ wet: boolean }
export interface Swoop { a: THREE.Vector3; ma: THREE.Vector3; b: THREE.Vector3; mb: THREE.Vector3; yaw: number; T: number; t: number; bank: number }
interface Flyer { pos: THREE.Vector3; yaw: number; pitch: number; speed: number }

const TURNS = [0, 0.3, -0.3, 0.7, -0.7, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6], FAR = [1, 1.6, 0.65, 2.4, 3.4], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), from = V(), dir = V(), q0 = V(), q1 = V();
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** where the curve is at u (0..1), and with `d` its slope */
function at(s: Swoop, u: number, o: THREE.Vector3, d?: THREE.Vector3) {
  const u2 = u * u, u3 = u2 * u; o.set(0, 0, 0).addScaledVector(s.a, 2 * u3 - 3 * u2 + 1).addScaledVector(s.ma, u3 - 2 * u2 + u).addScaledVector(s.b, 3 * u2 - 2 * u3).addScaledVector(s.mb, u3 - u2);
  d?.set(0, 0, 0).addScaledVector(s.a, 6 * u2 - 6 * u).addScaledVector(s.ma, 3 * u2 - 4 * u + 1).addScaledVector(s.b, 6 * u - 6 * u2).addScaledVector(s.mb, 3 * u2 - 2 * u); return o;
}
/** Is there a strip of flat free ground here? How uneven it is, or null when something stands in the way. */
function strip(x: number, y: number, z: number, yaw: number, w: SwoopWish, env: SwoopEnv, wet: boolean): number | null {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), L = w.roll, end = env.below(x + fx * L, y + 3, z + fz * L), slope = (end.y - y) / L; if (Math.abs(slope) > 0.14) return null; let worst = 0;
  for (let i = 0; i <= 4; i++) for (const o of [-0.85, 0, 0.85]) { const l = (i / 4) * L - 2, px = x + fx * l + fz * o * w.half, pz = z + fz * l - fx * o * w.half, g = env.below(px, y + 6, pz); if (g.wet !== wet || g.wet && !env.sea(px, pz)) return null; worst = Math.max(worst, Math.abs(g.y - (y + slope * l))); if (worst > 1.1) return null; }
  for (const o of [-0.85, 0, 0.85]) for (const h of [0.9, 2.2]) if (env.ahead(from.set(x + fz * o * w.half - fx * 3, y + h, z - fx * o * w.half - fz * 3), dir.set(fx, Math.max(0, slope), fz).normalize(), L + 5) != null) return null;
  let trees = 0; for (let i = 0; i <= 3; i++) { const l = (i / 3) * L; trees += env.trees(x + fx * l, y + slope * l + 0.5, z + fz * l, w.half); } return worst + Math.min(3, trees * 0.6);
}
/** Find a place and the way down to it. */
export function planSwoop(f: Flyer, w: SwoopWish, env: SwoopEnv): Swoop {
  const g0 = env.below(f.pos.x, f.pos.y + 1, f.pos.z), high = Math.max(0, f.pos.y - g0.y), v = Math.max(8, f.speed), T0 = Math.min(5.2, 2.4 + high / 45), D0 = Math.max(16 + w.half * 3, Math.min(190, v * T0 * 0.5, 40 + high * 1.6)); let best: Swoop | null = null, cost = 1e9;
  const make = (x: number, y: number, z: number, yaw: number, k: number) => {
    const d = Math.hypot(x - f.pos.x, f.pos.y - y, z - f.pos.z), T = Math.max(T0, Math.min(7, d / Math.max(24, v * 0.62))), m = Math.min(v * T, d * 1.35), cp = Math.cos(f.pitch), e = Math.min(w.end * T, d * 0.9);
    return { a: f.pos.clone(), ma: V(Math.sin(f.yaw) * cp * m, Math.max(-0.4, Math.sin(f.pitch)) * m * 0.6, Math.cos(f.yaw) * cp * m), b: V(x, y, z), mb: V(Math.sin(yaw) * e, -1.2 * k, Math.cos(yaw) * e), yaw, T, t: 0, bank: 0 } as Swoop;
  };
  for (const k of FAR) for (const a of TURNS) {
    const base = Math.abs(a) * 1.1 + Math.abs(k - 1) * 0.9; if (base >= cost) continue;
    const h = f.yaw + a, x = f.pos.x + Math.sin(h) * D0 * k, z = f.pos.z + Math.cos(h) * D0 * k, g = env.below(x, f.pos.y + 1, z); if (g.y > f.pos.y - 0.2 && high > 3 || g.wet && (!w.wet || !env.sea(x, z))) continue;
    // straight on the way it comes, else the way the streets run
    for (const yaw of [f.yaw + a * 1.6, Math.round((f.yaw + a * 1.3) / (Math.PI / 2)) * (Math.PI / 2)]) {
      const c0 = base + (g.wet ? 3.2 : 0) + env.bad(x, z); if (c0 >= cost) continue; const r = strip(x, g.y, z, yaw, w, env, g.wet); if (r == null || c0 + r >= cost) continue;
      const s = make(x, g.y, z, yaw, 1); let free = true; at(s, 0, q0); for (let i = 1; i <= 12 && free; i++) { at(s, i / 12.5, q1); const l = q0.distanceTo(q1); free = env.ahead(from.copy(q0).setY(q0.y + 1), dir.copy(q1).sub(q0).normalize(), l) == null && q1.y > env.below(q1.x, Math.max(q1.y, s.a.y) + 1, q1.z).y - 0.6; q0.copy(q1); }
      if (!free) continue; let c = c0 + r; for (let i = 5; i <= 11; i++) { at(s, i / 12, q1); c += Math.min(1.2, env.trees(q1.x, q1.y - 0.5, q1.z, w.half * 0.9) * 0.4); } if (c < cost) { best = s; cost = c; }
    }
  }
  if (best) return best;
  // nothing nice around: down to whatever is just ahead
  for (const k of [0.5, 0.25, 0.8, 0]) { const x = f.pos.x + Math.sin(f.yaw) * D0 * k, z = f.pos.z + Math.cos(f.yaw) * D0 * k, g = env.below(x, f.pos.y + 1, z); if (g.wet && !w.wet && k) continue; best = make(x, g.y, z, f.yaw, 1); if (env.ahead(from.copy(f.pos), dir.copy(best.b).sub(f.pos).normalize(), from.distanceTo(best.b) - 2) == null) break; }
  return best!;
}
/** One step of the way down. True when it touches the ground. */
export function flySwoop(s: Swoop, f: Flyer, dt: number, env: SwoopEnv): boolean {
  s.t += dt; const u = Math.min(1, s.t / s.T), w = u + (u * u * (3 - 2 * u) - u) * 0.25; at(s, w, q0, q1); const hv = Math.hypot(q1.x, q1.z), was = f.yaw;
  if (hv > 2) f.yaw += angle(Math.atan2(q1.x, q1.z) - f.yaw) * Math.min(1, dt * 7); if (u > 0.85) f.yaw += angle(s.yaw - f.yaw) * Math.min(1, dt * 8);
  const turn = angle(f.yaw - was) / Math.max(dt, 1e-3); s.bank += (Math.max(-0.7, Math.min(0.7, -turn * 0.75)) * (1 - Math.max(0, u - 0.75) * 4) - s.bank) * Math.min(1, dt * 4);
  const flare = Math.max(0, (u - 0.72) / 0.28), want = Math.max(-0.75, Math.min(0.5, Math.atan2(q1.y, hv) * 0.8)) * (1 - flare) + 0.1 * flare; f.pitch += (want - f.pitch) * Math.min(1, dt * 6);
  f.speed = q1.length() / s.T; f.pos.copy(q0); const g = env.below(q0.x, q0.y + 3, q0.z).y; if (f.pos.y < g) f.pos.y = g; // a bump in the ground on the way
  return u >= 1;
}
