// Mission 12: a sheet of paper that can really be folded. It is a pile of flat pieces with straight edges. A
// fold cuts every piece along a line; what lies on the moving side turns over the line and comes to lie on
// top. Everything is worked out in the sheet's own flat place: u to the right, v towards the camera.
import * as THREE from 'three';
import { decoMat } from '../year/deco';
import { Mold } from '../tales/stage';

export type P2 = [number, number];
interface Piece { p: P2[]; z: number }
/** a line through `a` in the direction `d`; the side that `d` turned to the right points to is the one that moves */
export interface Crease { a: P2; d: P2 }
const GAP = 0.1, side = (c: Crease, q: P2) => { const l = Math.hypot(...c.d); return ((q[0] - c.a[0]) * c.d[1] - (q[1] - c.a[1]) * c.d[0]) / l; };
const cut = (p: P2[], c: Crease, s: 1 | -1) => { const o: P2[] = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], x = side(c, a) * s, y = side(c, b) * s; if (x >= -1e-6) o.push(a); if ((x > 1e-6 && y < -1e-6) || (x < -1e-6 && y > 1e-6)) { const u = x / (x - y); o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } } return o.length > 2 ? o : null; };

export class Sheet {
  readonly mesh: THREE.Mesh; private pieces: Piece[]; private go: { c: Crease; l: Piece[] } | null = null; private th = 0; private g = new THREE.BufferGeometry();
  /** the lines printed on it (dashed: here it could be folded) */ readonly lines = new THREE.Group();
  constructor(readonly w: number, readonly h: number, private front = 0xdedace, private back = 0xe8c860) { this.pieces = [{ p: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], z: 0 }]; this.mesh = new THREE.Mesh(this.g, decoMat()); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.userData.noCollide = this.mesh.userData.noHide = true; this.mesh.add(this.lines); this.build(); }
  /** begin to fold along this line */ start(c: Crease) { const stay: Piece[] = [], l: Piece[] = []; for (const q of this.pieces) { const a = cut(q.p, c, -1), b = cut(q.p, c, 1); if (a) stay.push({ p: a, z: q.z }); if (b) l.push({ p: b, z: q.z }); } this.pieces = stay; this.go = { c, l }; this.th = 0; this.build(); }
  /** how far it is folded: 0 not at all, 1 flat on the other side */ turn(k: number) { this.th = Math.max(0, Math.min(1, k)) * Math.PI; this.build(); }
  /** it lies flat now */ end() { const G = this.go; if (!G) return; const top = Math.max(0, ...this.pieces.map((q) => q.z), ...G.l.map((q) => q.z)), l = Math.hypot(...G.c.d), n: P2 = [G.c.d[1] / l, -G.c.d[0] / l]; for (const q of G.l) this.pieces.push({ z: 2 * top + 1 - q.z, p: q.p.map((a) => { const s = side(G.c, a); return [a[0] - 2 * s * n[0], a[1] - 2 * s * n[1]] as P2; }) }); this.go = null; const zs = [...new Set(this.pieces.map((q) => q.z))].sort((a, b) => a - b); for (const q of this.pieces) q.z = zs.indexOf(q.z); this.build(); }
  /** back as it was before `start` */ undo() { const G = this.go; if (!G) return; this.pieces.push(...G.l); this.go = null; this.build(); }
  /** where a point of the sheet is now, while it is being folded; in the sheet's own place */
  at(q: P2, out = new THREE.Vector3()) { const G = this.go; if (!G) return out.set(q[0], this.top(), q[1]); const s = side(G.c, q); if (s <= 0) return out.set(q[0], this.top(), q[1]); const l = Math.hypot(...G.c.d), n: P2 = [G.c.d[1] / l, -G.c.d[0] / l], k = s * Math.cos(this.th) - s; return out.set(q[0] + n[0] * k, s * Math.sin(this.th) + 0.1, q[1] + n[1] * k); }
  top() { return (Math.max(0, ...this.pieces.map((q) => q.z)) + 1) * GAP; }
  private build() {
    const P: number[] = [], C: number[] = [], col = new THREE.Color(), rgb = (h: number) => { col.set(h); return [col.r, col.g, col.b]; }, f = rgb(this.front), b = rgb(this.back), ink = rgb(0x23305a), tri = (a: THREE.Vector3, q: THREE.Vector3, c: THREE.Vector3, k: number[]) => { P.push(a.x, a.y, a.z, q.x, q.y, q.z, c.x, c.y, c.z); for (let i = 0; i < 3; i++) C.push(...k); };
    const put = (q: Piece, go: Crease | null) => {
      const th = go ? this.th : 0, cs = Math.cos(th), sn = Math.sin(th), l = go ? Math.hypot(...go.d) : 1, n: P2 = go ? [go.d[1] / l, -go.d[0] / l] : [0, 0], place = (a: P2, up: number) => { const y = (q.z + 0.5) * GAP + up; if (!go) return new THREE.Vector3(a[0], y, a[1]); const s = side(go, a), k = s * cs - y * sn - s; return new THREE.Vector3(a[0] + n[0] * k, s * sn + y * cs + Math.max(0, -cs) * GAP * 6, a[1] + n[1] * k); };
      // the winding of the piece says which side of the paper is up
      let area = 0; q.p.forEach((a, i) => { const e = q.p[(i + 1) % q.p.length]; area += a[0] * e[1] - e[0] * a[1]; }); const pts = area > 0 ? q.p : [...q.p].reverse(), up = area > 0 ? f : b, dn = area > 0 ? b : f, A = pts.map((a) => place(a, 0.03)), B = pts.map((a) => place(a, -0.03));
      for (let i = 1; i < pts.length - 1; i++) { tri(A[0], A[i + 1], A[i], up); tri(B[0], B[i], B[i + 1], dn); }
      // a dark line along every edge, on both sides
      const cx = pts.reduce((s, a) => s + a[0], 0) / pts.length, cy = pts.reduce((s, a) => s + a[1], 0) / pts.length; pts.forEach((a, i) => { const e = pts[(i + 1) % pts.length], L = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1; let nx = -(e[1] - a[1]) / L, ny = (e[0] - a[0]) / L; if ((cx - a[0]) * nx + (cy - a[1]) * ny < 0) { nx = -nx; ny = -ny; } const W = 0.17, i1: P2 = [a[0] + nx * W, a[1] + ny * W], i2: P2 = [e[0] + nx * W, e[1] + ny * W]; for (const s of [1, -1]) { const h = 0.045 * s, p = [place(a, h), place(e, h), place(i2, h), place(i1, h)]; if (s > 0) { tri(p[0], p[2], p[1], ink); tri(p[0], p[3], p[2], ink); } else { tri(p[0], p[1], p[2], ink); tri(p[0], p[2], p[3], ink); } } });
    };
    for (const q of this.pieces) put(q, null); if (this.go) for (const q of this.go.l) put(q, this.go.c);
    const g = this.g, n = P.length / 3; if (!g.attributes.position || g.attributes.position.count < n) { const room = n + 240; for (const [k, s] of [['position', 3], ['normal', 3], ['color', 3], ['aG', 2]] as const) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(room * s), s)); }
    (g.attributes.position.array as Float32Array).set(P); (g.attributes.color.array as Float32Array).set(C); g.setDrawRange(0, n); g.computeVertexNormals(); for (const k of ['position', 'normal', 'color', 'aG']) g.attributes[k].needsUpdate = true;
  }
  dispose() { this.g.dispose(); }
}
/** a dashed line from a to b, lying flat */
export const dashes = (a: P2, b: P2, c: number) => { const q = new Mold(), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.7), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; q.box((L / n) * 0.6, 0.06, 0.34, c, a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u, { ry, g: 0.4 }); } return q; };

/** a boat of folded paper, about 12 long; its nose looks to +z */
export function paperBoat() {
  const q = new Mold(), W = 0xdedace, D = 0xc8c2b2, V3 = (...a: [number, number, number][]) => { const g = new THREE.BufferGeometry(), v: number[] = []; for (let i = 1; i < a.length - 1; i++) for (const t of [[0, i, i + 1], [0, i + 1, i]]) for (const k of t) v.push(...a[k]); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }, add = (c: number, ...a: [number, number, number][]) => q.add(V3(...a), c, 0, 0, 0);
  for (const s of [-1, 1]) { add(W, [0, 0.1, -3.6], [0, 0.1, 3.6], [0, 2.7, 6.2], [s * 2.0, 1.75, 0], [0, 2.7, -6.2]); add(D, [0, 0.45, -3.4], [0, 0.45, 3.4], [0, 2.62, 5.9], [s * 1.86, 1.75, 0], [0, 2.62, -5.9]); q.tube([[0, 2.7, -6.2], [s * 2.0, 1.75, 0], [0, 2.7, 6.2]], 0.05, 0x23305a, { n: 30, seg: 5 }); q.tube([[0, 0.1, 0], [s * 2.0, 1.75, 0]], 0.025, 0x8a86a0, { n: 4, seg: 4 }); }
  add(W, [0, 0.4, -2.7], [0, 0.4, 2.7], [0, 5.3, 0]); add(D, [0.14, 0.4, -2.6], [0.14, 0.4, 2.6], [0.05, 5.2, 0]); q.tube([[0, 0.5, -2.7], [0, 5.3, 0]], 0.05, 0x23305a, { n: 4, seg: 5 }).tube([[0, 5.3, 0], [0, 0.5, 2.7]], 0.05, 0x23305a, { n: 4, seg: 5 }); return q;
}
/** a hen folded of paper */
export function paperHen() {
  const q = new Mold(), W = 0xdedace, D = 0xc8c2b2, T = (c: number, ...a: [number, number, number][]) => { const g = new THREE.BufferGeometry(), v: number[] = []; for (const t of [[0, 1, 2], [0, 2, 1]]) for (const k of t) v.push(...a[k]); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); q.add(g, c, 0, 0, 0); };
  for (const s of [-1, 1]) { T(W, [0, 0.7, -1.2], [0, 0.7, 1.0], [s * 0.75, 1.5, -0.1]); T(D, [0, 2.0, -1.9], [0, 0.7, -1.2], [s * 0.75, 1.5, -0.1]); T(W, [0, 0.7, 1.0], [0, 2.7, 1.25], [s * 0.75, 1.5, -0.1]); T(D, [0, 2.7, 1.25], [0, 2.2, 2.0], [s * 0.26, 2.2, 1.2]); q.cyl(0.05, 0.05, 0.8, 0xff8a1f, s * 0.28, 0.42, 0, { seg: 6 }).box(0.28, 0.06, 0.4, 0xff8a1f, s * 0.28, 0.03, 0.1); }
  T(0xff3b30, [0, 2.7, 1.25], [0, 3.15, 1.05], [0, 2.75, 0.85]); q.ball(0.07, 0x1b1420, 0.17, 2.4, 1.38, { seg: 6 }).ball(0.07, 0x1b1420, -0.17, 2.4, 1.38, { seg: 6 }); return q;
}
