// How every boat is driven, from a jet ski to the golden yacht: up goes, down goes back, left and
// right steer. A boat never just stops dead at a beach or a pier: it slows down before it gets there,
// the water pushes it off and turns it along the edge, and if it is ever wedged it floats to the
// nearest free water by itself. Taking the wheel at a pier, it first glides clear of it.
import * as THREE from 'three';

export interface Hull { pos: THREE.Vector3; yaw: number; speed: number; len: number; half: number; draft: number; max: number; turn: number; turbo: number;
  /** gliding away from a pier: how much longer, which way (world) */ cast?: { t: number; x: number; z: number };
  /** wedged for this long; floating to free water */ stuck?: number; float?: { x: number; z: number; yaw: number; t: number } }
/** a pier or dock: a boat stays out of it, a child can climb or step onto it */
export interface PierBox { x0: number; x1: number; z0: number; z1: number; y: number; gone?: () => boolean }
export interface Waters { floor(x: number, z: number): number | null; top: number; piers: PierBox[]; /** something solid between here and there */ ray(from: THREE.Vector3, dir: THREE.Vector3, len: number): boolean }
export interface Wheel { moveX: number; moveY: number; turbo: boolean; /** E was pressed: come to a stop */ anchor?: boolean }

const from = new THREE.Vector3(), way = new THREE.Vector3();
export const inPier = (piers: PierBox[], x: number, z: number, pad = 0) => piers.some((p) => x > p.x0 - pad && x < p.x1 + pad && z > p.z0 - pad && z < p.z1 + pad && !p.gone?.());

/** The points round a hull that must stay in free water: along (−1 back .. 1 bow) and side (−1, 0, 1). */
const BIG: [number, number][] = [[1.02, 0], [0.82, -0.62], [0.82, 0.62], [0.5, -1], [0.5, 1], [0.17, -1], [0.17, 1], [-0.17, -1], [-0.17, 1], [-0.5, -1], [-0.5, 1], [-0.95, -0.9], [-0.95, 0.9], [-1.02, 0]];
const SMALL: [number, number][] = [[1.05, 0], [0.6, -0.8], [0.6, 0.8], [-0.4, -1], [-0.4, 1], [-1, 0]];
const points = (b: Hull) => (b.half > 2 ? BIG : SMALL);
const sideOf = (b: Hull) => Math.max(b.half + 0.35, Math.min(1, b.len * 0.45));

/** Is this place shallow, a pier, or outside the sea? */
const dry = (b: Hull, w: Waters, x: number, z: number, pad = 0.15) => { const f = w.floor(x, z); return f == null || f > w.top - b.draft || inPier(w.piers, x, z, pad); };

/** Which of a hull's points touch something when it lies here. */
function touching(b: Hull, w: Waters, x: number, z: number, yaw: number, solid = true) {
  const s = Math.sin(yaw), c = Math.cos(yaw), hw = sideOf(b), out: [number, number][] = [];
  for (const q of points(b)) {
    const l = q[0] * b.len, o = q[1] * hw, px = x + s * l + c * o, pz = z + c * l - s * o;
    if (dry(b, w, px, pz)) { out.push(q); continue; }
    if (!solid) continue;
    // from the middle line out to the hull's edge: anything solid in there?
    const il = q[1] ? l : l * 0.3, ix = x + s * il, iz = z + c * il, dx = px - ix, dz = pz - iz, d = Math.hypot(dx, dz) || 1;
    if (w.ray(from.set(ix, w.top + 0.6, iz), way.set(dx / d, 0, dz / d), d + 0.1)) out.push(q);
  }
  return out;
}
/** Free water ahead (or behind), in metres from the bow, looked at no further than `far`. */
function ahead(b: Hull, w: Waters, yaw: number, dir: number, far: number) {
  const s = Math.sin(yaw) * dir, c = Math.cos(yaw) * dir, hw = b.half > 2 ? b.half : 0.5; let free = far;
  for (const o of b.half > 2 ? [-1, 0, 1] : [0]) {
    const ox = b.pos.x + c * o * hw * 0.9, oz = b.pos.z - s * o * hw * 0.9, step = Math.max(1.5, far / 8);
    for (let d = step; d <= free; d += step) if (dry(b, w, ox + s * (b.len + d), oz + c * (b.len + d))) { free = d - step; break; }
    if (free > 0.5 && w.ray(from.set(ox + s * b.len * 0.5, w.top + 0.6, oz + c * b.len * 0.5), way.set(s, 0, c), b.len * 0.5 + free)) { // how near is it?
      let lo = 0, hi = free; for (let i = 0; i < 4; i++) { const m = (lo + hi) / 2; if (w.ray(from, way, b.len * 0.5 + m)) hi = m; else lo = m; } free = lo;
    }
  }
  return free;
}

/** The child takes the wheel: if there is a pier or a beach right beside the boat, it glides off to the free side. */
export function castOff(b: Hull, w: Waters) {
  b.cast = undefined; b.stuck = 0; b.float = undefined;
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), hw = sideOf(b), near = (k: number) => [-0.8, -0.4, 0, 0.4, 0.8].filter((l) => dry(b, w, b.pos.x + s * l * b.len + c * k * (hw + 2.2), b.pos.z + c * l * b.len - s * k * (hw + 2.2))).length, L = near(-1), R = near(1);
  if (L !== R) { const k = L > R ? 1 : -1, t = b.half > 5 ? 2.6 : b.half > 2 ? 1.9 : 1; b.cast = { t, x: c * k, z: -s * k }; }
}

/** One step. Moves the boat; what it looks like is up to the caller. */
export function driveHull(b: Hull, dt: number, a: Wheel, w: Waters) {
  if (dt <= 0) return;
  if (b.float) { const f = b.float; f.t -= dt; const k = Math.min(1, dt * 3.4); b.pos.x += (f.x - b.pos.x) * k; b.pos.z += (f.z - b.pos.z) * k; let d = f.yaw - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); b.yaw += d * k; b.speed = 0; if (f.t <= 0) { b.pos.x = f.x; b.pos.z = f.z; b.yaw = f.yaw; b.float = undefined; } return; }
  const big = b.half > 2, ski = b.len < 2, on = a.turbo && !a.anchor, up = a.anchor ? 0 : on ? 1 : a.moveY;
  // ---- the motor
  if (a.anchor) b.speed -= Math.sign(b.speed) * Math.min(Math.abs(b.speed), 17 * dt);
  else if (up > 0.2) { const top = (on ? b.turbo : b.max) * up; b.speed = b.speed > top ? Math.max(top, b.speed - 9 * dt) : Math.min(top, b.speed + (b.speed < 0 ? 16 : on ? 17 : ski ? 12 : 9) * dt); }
  else if (up < -0.2) b.speed = Math.max(-Math.min(8, b.max * 0.5), b.speed - (b.speed > 0 ? 15 : 7) * dt);
  else b.speed *= Math.exp(-0.9 * dt);
  // ---- easy does it towards a beach or a wall: never faster than it can still turn away
  const dir = b.speed < 0 ? -1 : 1, sp = Math.abs(b.speed);
  if (sp > 3) { const far = Math.min(70, 5 + sp * (big ? 2 : 1.2)), free = ahead(b, w, b.yaw, dir, far); if (free < far) { const cap = Math.max(4, free * (big ? 0.85 : 1.2)); if (sp > cap) b.speed = dir * Math.max(cap, sp - 34 * dt); } }
  // ---- the wheel: big boats turn on the spot too
  const grip = Math.min(1, (big ? 0.6 : 0.3) + Math.abs(b.speed) / (big ? 9 : 5)), dy = -a.moveX * (a.anchor ? 0 : 1) * b.turn * dt * grip * (b.speed < -0.4 ? -1 : 1);
  let vx = Math.sin(b.yaw) * b.speed, vz = Math.cos(b.yaw) * b.speed;
  if (b.cast) { b.cast.t -= dt; const k = 3.6 * Math.min(1, b.cast.t * 2); vx += b.cast.x * k; vz += b.cast.z * k; if (b.cast.t <= 0) b.cast = undefined; }
  let x = b.pos.x + vx * dt, z = b.pos.z + vz * dt, yaw = b.yaw + dy; const hit = touching(b, w, x, z, yaw);
  if (!hit.length) { b.pos.x = x; b.pos.z = z; b.yaw = yaw; b.stuck = Math.max(0, (b.stuck ?? 0) - dt * 2); return; }
  // ---- it touches: the water pushes it off, and it turns along the edge
  let push = 0, back = 0, spin = 0; for (const [l, o] of hit) { if (o) { push -= o; spin -= o * l; } if (Math.abs(l) > 0.9) back -= Math.sign(l); }
  if (hit.some(([l]) => l > 0.75) && Math.abs(spin) < 0.5) { const f = (k: number) => ahead(b, w, b.yaw + k, 1, 26); spin = f(0.6) >= f(-0.6) ? 1 : -1; if (Math.abs(a.moveX) > 0.3) spin = -Math.sign(a.moveX); }
  else if (hit.some(([l]) => l < -0.9) && Math.abs(spin) < 0.5) spin = 0;
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), px = c * push + s * back, pz = -s * push + c * back, pl = Math.hypot(px, pz) || 1, k = (big ? 5 : 4.5) * dt;
  b.speed *= Math.exp(-(back * b.speed < 0 ? 5 : 1.6) * dt); if (back * b.speed < 0) b.speed = Math.sign(b.speed) * Math.min(Math.abs(b.speed), 3);
  const trySpin = Math.max(-1, Math.min(1, spin)) * b.turn * 0.75 * dt, was = touching(b, w, b.pos.x, b.pos.z, b.yaw).length;
  const slide = back ? 0 : 1, options: [number, number, number][] = [
    [b.pos.x + (px / pl) * k + vx * dt * slide, b.pos.z + (pz / pl) * k + vz * dt * slide, b.yaw + trySpin + dy * 0.5], [b.pos.x + (px / pl) * k, b.pos.z + (pz / pl) * k, b.yaw + trySpin], [b.pos.x + (px / pl) * k, b.pos.z + (pz / pl) * k, b.yaw], [b.pos.x, b.pos.z, b.yaw + trySpin], [b.pos.x, b.pos.z, b.yaw + dy * 0.6]];
  let done = false; for (const [ox, oz, oy] of options) { const n = touching(b, w, ox, oz, oy).length; if (n <= was || n === 0) { b.pos.x = ox; b.pos.z = oz; b.yaw = oy; done = n < was || n === 0 || Math.hypot(ox - b.pos.x, oz - b.pos.z) > 0; if (n === 0) { done = true; } break; } }
  // ---- wedged while the child wants to go: float to the nearest free water
  const wants = Math.abs(a.moveY) > 0.3 || on || Math.abs(a.moveX) > 0.3; b.stuck = (b.stuck ?? 0) + (wants ? dt : 0) * (done ? 0.6 : 1);
  if (b.stuck > 2.2) { b.stuck = 0; b.speed = 0; const f = freeWater(b, w); if (f) b.float = { ...f, t: 1.1 }; }
}
/** The nearest place where the whole boat has free water round it. */
export function freeWater(b: Hull, w: Waters) {
  for (let r = 1.5; r < b.len * 2 + 30; r += r < 8 ? 1.5 : 4) for (let i = 0; i < 12; i++) { const a = b.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6) + Math.PI, x = b.pos.x + Math.sin(a) * r, z = b.pos.z + Math.cos(a) * r; for (const y of [0, 0.5, -0.5, 1.2, -1.2]) if (!touching(b, w, x, z, b.yaw + y).length) return { x, z, yaw: b.yaw + y }; }
  return null;
}
/** How far a point is from the hull's edge (0 on board). */
export function hullGap(b: Hull, x: number, z: number) {
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = x - b.pos.x, dz = z - b.pos.z, l = dx * s + dz * c, o = dx * c - dz * s, w = b.half > 2 ? b.half : Math.min(1.3, b.len * 0.42);
  return Math.hypot(Math.max(0, Math.abs(l) - b.len), Math.max(0, Math.abs(o) - w));
}
/** Where a child can step off: the nearest pier or beach within `far` metres of the hull. */
export function landing(b: Hull, w: Waters, far: number, ok?: (p: THREE.Vector3) => boolean): { p: THREE.Vector3; d: number; pier: boolean } | null {
  let best: { p: THREE.Vector3; d: number; pier: boolean } | null = null; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), line = b.half > 2 ? [-0.8, -0.4, 0, 0.4, 0.8, 1] : [0];
  for (const p of w.piers) { if (p.gone?.()) continue; for (const l of line) { const x = b.pos.x + s * l * b.len, z = b.pos.z + c * l * b.len, px = Math.max(p.x0 + 0.7, Math.min(p.x1 - 0.7, x)), pz = Math.max(p.z0 + 0.7, Math.min(p.z1 - 0.7, z)), d = hullGap(b, px, pz); if (d < far && (!best || d < best.d)) best = { p: new THREE.Vector3(px, p.y + 0.05, pz), d, pier: true }; } }
  if (best && best.d < 7) return best;
  // dry sand first, else where the water is only knee-deep
  for (const low of [0.12, -0.55]) {
    if (best) break;
    for (const l of line) { const x = b.pos.x + s * l * b.len, z = b.pos.z + c * l * b.len, w0 = b.half > 2 ? b.half : 1; for (let r = w0 + 1.5; r < far + w0 && !(best && r - w0 > best.d); r += 1.5) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, f = w.floor(px, pz); if (f == null || f < w.top + low || f > w.top + 6) continue; const d = hullGap(b, px, pz); if (d < far && (!best || d < best.d - 0.2)) { const p = new THREE.Vector3(px, f + 0.1, pz); if (!ok || ok(p)) best = { p, d, pier: false }; } } }
  }
  return best;
}
