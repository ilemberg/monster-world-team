// How ten pins fall when a ball comes, in sums: worked out at once for the whole crash, in steps that are always the
// same, so every browser sees the same pins fly. The one who threw says which ones are left; the rest is a picture.
/** half the lane, the ball, a giant ball, a pin, how far apart the pins stand */
export const HALF = 1.5, BALL = 0.3, GIANT = 0.66, PIN = 0.15, GAP = 0.74;
/** where the ten pins stand: x from the middle of the lane, z behind the first one */
export const SPOTS: [number, number][] = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) SPOTS.push([(i - r / 2) * GAP, r * GAP * 0.87]);
export const ALL = 1023, count = (m: number) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
/** pictures a second, and how long a crash lasts */
export const RATE = 60, LAST = 2.3;
/** for every picture: the ball (x, z), then for every pin x, z, height, how far it is tipped over, which way */
export interface Crash { left: number; f: Float32Array; n: number; first: number }
const W = 2 + 50, H = 1 / 120;

/** `x`, `vx`, `v` = the ball a meter before the first pin: where, how fast to the side, how fast. z runs into the pins here. */
export function crash(mask: number, x: number, vx: number, v: number, big: boolean): Crash {
  const n = Math.round(LAST * RATE), f = new Float32Array(n * W), R = big ? GIANT : BALL, M = big ? 30 : 6.5, b = { x, z: -1 - R, vx, vz: v }; let first = LAST;
  const P = SPOTS.map(([px, pz], i) => ({ x: px, z: pz, y: 0, vx: 0, vz: 0, vy: 0, on: !!(mask & (1 << i)), tip: 0, dir: 0, hit: false }));
  for (let s = 0; s < n * 2; s++) {
    b.x += b.vx * H; b.z += b.vz * H; if (Math.abs(b.x) > HALF + 0.35 - R) { b.x = Math.sign(b.x) * (HALF + 0.35 - R); b.vx *= -0.5; }
    for (let i = 0; i < 10; i++) {
      const p = P[i]; if (!p.on) continue; if (p.hit) { const d = Math.exp(-(p.y > 0 ? 0.3 : 1.5) * H); p.vx *= d; p.vz *= d; p.x += p.vx * H; p.z += p.vz * H; p.vy -= 14 * H; p.y = Math.max(0, p.y + p.vy * H); if (p.y <= 0) p.vy = 0; p.tip = Math.min(Math.PI / 2, p.tip + (2.2 + p.tip * 5) * H); if (Math.abs(p.x) > HALF + 0.2 && p.z < 3.4) { p.x = Math.sign(p.x) * (HALF + 0.2); p.vx *= -0.6; } }
      const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 0.01, r = R + PIN; if (d < r && p.y < R * 1.6) { const nx = dx / d, nz = dz / d, rel = (b.vx - p.vx) * nx + (b.vz - p.vz) * nz; if (rel > 0) { const j = (1.5 * rel) / (1 / M + 1); b.vx -= (j / M) * nx; b.vz -= (j / M) * nz; p.vx += j * nx; p.vz += j * nz; if (!p.hit) { p.hit = true; p.vy = 0.8 + ((i * 7) % 4) * 0.45 + (big ? 2.2 : 0); p.dir = Math.atan2(p.vx, p.vz); first = Math.min(first, s * H); } } p.x = b.x + nx * r; p.z = b.z + nz * r; }
    }
    for (let i = 0; i < 10; i++) for (let k = i + 1; k < 10; k++) {
      const p = P[i], q = P[k]; if (!p.on || !q.on || !p.hit && !q.hit || Math.abs(p.y - q.y) > 0.8) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.01; /* a pin that falls over reaches further */ const r = PIN * 2 + (Math.sin(p.hit ? p.tip : 0) + Math.sin(q.hit ? q.tip : 0)) * 0.14; if (d >= r) continue; const nx = dx / d, nz = dz / d, rel = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; if (rel <= 0) continue; const j = rel * 0.78; p.vx -= j * nx; p.vz -= j * nz; q.vx += j * nx; q.vz += j * nz;
      for (const o of [p, q]) if (!o.hit) { if (Math.hypot(o.vx, o.vz) > 0.42) { o.hit = true; o.vy = 0.5 + ((i + k) % 3) * 0.35; o.dir = Math.atan2(o.vx, o.vz); } else o.vx = o.vz = 0; }
    }
    if (s % 2 === 0) { const o = (s / 2) * W; f[o] = b.x; f[o + 1] = b.z; for (let i = 0; i < 10; i++) { const p = P[i], a = o + 2 + i * 5; f[a] = p.x; f[a + 1] = p.z; f[a + 2] = p.y; f[a + 3] = p.tip; f[a + 4] = p.dir; } }
  }
  let left = 0; P.forEach((p, i) => { if (p.on && !p.hit) left |= 1 << i; }); return { left, f, n, first };
}
