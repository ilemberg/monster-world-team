import * as THREE from 'three';

export function spline(pts, n) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))); return c.getSpacedPoints(n).map(v => [v.x, v.z]); }
export const RIVER = spline([[130, -262], [100, -190], [74, -120], [64, -60], [62, 0], [66, 60], [84, 120], [120, 180], [180, 240], [300, 340]], 170);
export const RIVER_W = 16;
/** GAME: the river runs on past its last point, out over the beach into the sea (as far as z = 440) */
export const RIVER_MOUTH = (() => { const a = RIVER[RIVER.length - 2], b = RIVER[RIVER.length - 1], out = []; for (let k = 0; k <= 60 && b[1] + (b[1] - a[1]) * k * 2.5 < 440; k++) out.push([b[0] + (b[0] - a[0]) * k * 2.5, b[1] + (b[1] - a[1]) * k * 2.5]); return out; })();
/** is this in the last stretch of the river, between the city and the sea (or within `pad` of it)? */
export function inMouth(x, z, pad = 0) { if (z < 336 || z > 440) return false; const a = RIVER_MOUTH[0], b = RIVER_MOUTH[RIVER_MOUTH.length - 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / l < RIVER_W / 2 + pad; }
export function riverDist(x, z) { let d = 1e9; for (const p of RIVER) { const q = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z); if (q < d) d = q; } return Math.sqrt(d); }
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const ROAD_Y = -0.2;
// roads hump over the river
export function roadY(x, z) { const d = riverDist(x, z); return ROAD_Y + (d > 26 ? 0 : 0.55 * (1 - ss(9, 26, d))); }

// flat strip along a polyline of [x,z]; o.y number or fn(x,z); o.uv metres per texture repeat; o.h extrudes a kerb downwards
export function ribbon(pts, width, o = {}) {
  const yf = typeof o.y === 'function' ? o.y : () => (o.y ?? 0), uvm = o.uv ?? 8, off = o.off ?? 0, n = pts.length;
  const pos = [], uvs = [], idx = []; let d = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    if (i > 0) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    for (const s of [-1, 1]) { const x = pts[i][0] - tz * (off + s * width / 2), z = pts[i][1] + tx * (off + s * width / 2); pos.push(x, yf(x, z), z); uvs.push(s < 0 ? 0 : 1, d / uvm); }
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  if (o.h) {
    const base = pos.length / 3;
    for (let i = 0; i < n * 2; i++) { pos.push(pos[i * 3], pos[i * 3 + 1] - o.h, pos[i * 3 + 2]); uvs.push(uvs[i * 2], uvs[i * 2 + 1]); }
    for (let i = 0; i < n - 1; i++) { const k = i * 2; idx.push(k, k + 2, base + k, k + 2, base + k + 2, base + k, k + 1, base + k + 1, k + 3, k + 3, base + k + 1, base + k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function arcPts(r, a0, a1, n, cx = 0, cz = 0) { const out = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return out; }
// polyline with cumulative length, for moving things along it
export function makePath(pts) {
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1];
  return {
    total, at(s) {
      s = ((s % total) + total) % total; let lo = 0, hi = pts.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] <= s) lo = m; else hi = m; }
      const u = (s - len[lo]) / (len[hi] - len[lo] || 1), a = pts[lo], b = pts[hi];
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[0] - a[0], b[1] - a[1])];
    },
  };
}
