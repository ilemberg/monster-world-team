// Shapes for the holidays: pumpkins, presents, hearts, eggs, lanterns and so on, put together from
// simple bodies. Every point carries its colour and two numbers more: how much it glows (a little
// by day, a lot at night) and how it moves (see deco.ts). One picture set for all twelve months.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FestId } from './months';

export const PI = Math.PI, TAU = PI * 2;
/** how a point moves: 1 flame, 2 hangs and swings (from the top of its thing), 3 light bulb in a chain, 4 bobs up and down */
export const FLAME = 1, SWING = 2, BLINK = 3, BOB = 4;
export interface Opt { rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; g?: number; mv?: number; seg?: number }
const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Collects bodies and makes one geometry of them. */
export class Mold {
  /** less round for things that are far away or many */ q = 1;
  private seg(n: number, min = 5) { return Math.max(min, Math.round(n * this.q)); }
  private parts: THREE.BufferGeometry[] = []; private m = new THREE.Matrix4(); private stack: THREE.Matrix4[] = [];
  /** everything inside `f` sits here */
  at(x: number, y: number, z: number, ry: number, s: number, f: () => void, o: { rx?: number; rz?: number } = {}) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, ry, o.rz ?? 0, 'YXZ')), new THREE.Vector3(s, s, s))); f(); this.m.copy(this.stack.pop()!); return this; }
  add(geo: THREE.BufferGeometry, c: number, x = 0, y = 0, z = 0, o: Opt = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new THREE.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)).premultiply(this.m));
    const n = g.attributes.position.count, k = new THREE.Color(c), col = new Float32Array(n * 3), aG = new Float32Array(n * 2); for (let i = 0; i < n; i++) { col.set([k.r, k.g, k.b], i * 3); aG[i * 2] = o.g ?? 0; aG[i * 2 + 1] = o.mv ?? 0; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aG', new THREE.BufferAttribute(aG, 2)); this.parts.push(g); return this;
  }
  ball(r: number, c: number, x: number, y: number, z: number, o: Opt = {}) { const s = this.seg(o.seg ?? 10); return this.add(new THREE.SphereGeometry(r, s, Math.max(3, Math.round(s * 0.7))), c, x, y, z, o); }
  box(w: number, h: number, d: number, c: number, x: number, y: number, z: number, o: Opt = {}) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, o); }
  cyl(a: number, b: number, h: number, c: number, x: number, y: number, z: number, o: Opt = {}) { return this.add(new THREE.CylinderGeometry(a, b, h, this.seg(o.seg ?? 10, 3)), c, x, y, z, o); }
  cone(r: number, h: number, c: number, x: number, y: number, z: number, o: Opt = {}) { return this.add(new THREE.ConeGeometry(r, h, this.seg(o.seg ?? 10, 4)), c, x, y, z, o); }
  tor(R: number, r: number, c: number, x: number, y: number, z: number, o: Opt & { arc?: number; n?: number } = {}) { return this.add(new THREE.TorusGeometry(R, r, this.seg(o.seg ?? 6, 3), this.seg(o.n ?? 18, 7), o.arc ?? TAU), c, x, y, z, o); }
  tube(p: number[][], r: number, c: number, o: Opt & { n?: number } = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...(q as [number, number, number])))), o.n ?? p.length * 4, r, o.seg ?? 5), c, 0, 0, 0, o); }
  spin(p: number[][], c: number, x: number, y: number, z: number, o: Opt = {}) { return this.add(new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), this.seg(o.seg ?? 16, 6)), c, x, y, z, o); }
  /** a flat outline with some thickness, facing +z, its middle at the given point */
  slab(pts: number[][] | THREE.Shape, d: number, c: number, x: number, y: number, z: number, o: Opt & { bevel?: number } = {}) { const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))), b = o.bevel ?? 0; return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -d / 2), c, x, y, z, o); }
  geo() { const g = mergeGeometries(this.parts)!; this.parts.forEach((p) => p.dispose()); this.parts = []; g.computeBoundingSphere(); return g; }
}
const SKY = [0xff5ca8, 0xffc928, 0x3d8bff, 0x7bdc6a, 0xb388ff, 0xff8a3c];
const heartShape = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.78, 0.02, -0.5, 0.62, 0, 0.27); s.bezierCurveTo(0.5, 0.62, 0.78, 0.02, 0, -0.5); return s; })();
const starPts = (n = 5, r = 0.5, q = 0.22) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU + PI / 2, k = i % 2 ? q : r; return [Math.cos(a) * k, Math.sin(a) * k]; });

/** Two googly eyes and a mouth: everything in Monster World may have a face. */
export function face(d: Mold, y: number, z: number, s: number, o: { gap?: number; mouth?: 'smile' | 'open' | 'teeth'; brow?: number } = {}) {
  const e = o.gap ?? 0.3; for (const q of [-1, 1]) d.ball(0.2 * s, 0xffffff, q * e * s, y, z, { seg: 12 }).ball(0.095 * s, 0x1b1b2f, q * e * s * 0.94, y - 0.01 * s, z + 0.135 * s, { seg: 9 }).ball(0.03 * s, 0xffffff, q * e * s + 0.03 * s, y + 0.05 * s, z + 0.215 * s, { seg: 5, g: 0.6 });
  if (o.mouth === 'open' || o.mouth === 'teeth') { d.ball(0.2 * s, 0x5a1430, 0, y - 0.36 * s, z + 0.02 * s, { sx: 1.25, sy: 0.75, sz: 0.5, seg: 12 }); d.ball(0.12 * s, 0xff6b8a, 0, y - 0.44 * s, z + 0.07 * s, { sx: 1.1, sy: 0.5, sz: 0.5 }); if (o.mouth === 'teeth') for (const q of [-1, 1]) d.box(0.07 * s, 0.09 * s, 0.03 * s, 0xfffbef, q * 0.055 * s, y - 0.27 * s, z + 0.1 * s); }
  else d.tor(0.16 * s, 0.028 * s, 0x5a1430, 0, y - 0.26 * s, z + 0.08 * s, { arc: PI, rz: PI, seg: 5, n: 10 });
}
export function pumpkin(d: Mold, x: number, y: number, z: number, r: number, o: { face?: boolean; ry?: number; c?: number } = {}) {
  d.at(x, y, z, o.ry ?? 0, r, () => {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; d.ball(0.52, i % 2 ? (o.c ?? 0xff7a14) : 0xf06408, Math.cos(a) * 0.5, 0.72, Math.sin(a) * 0.5, { sy: 1.35, seg: 8 }); }
    d.tube([[0, 1.3, 0], [0.02, 1.55, 0], [0.16, 1.72, 0.05]], 0.1, 0x4a8a3a, { n: 4 });
    if (o.face) { const G = 0xffd23f; for (const s of [-1, 1]) d.slab([[-0.17, -0.12], [0.17, -0.12], [0, 0.2]], 0.1, G, s * 0.36, 0.92, 0.94, { g: 1.5, rx: -0.12, ry: s * 0.34, mv: FLAME }); d.slab([[-0.52, 0.12], [-0.34, -0.02], [-0.24, 0.07], [-0.1, -0.06], [0, 0.04], [0.1, -0.06], [0.24, 0.07], [0.34, -0.02], [0.52, 0.12], [0.32, -0.2], [0.14, -0.27], [0, -0.21], [-0.14, -0.27], [-0.32, -0.2]], 0.2, G, 0, 0.5, 0.95, { g: 1.5, mv: FLAME }); }
  });
}
export function gift(d: Mold, x: number, y: number, z: number, w: number, h: number, c: number, r: number, ry = 0) {
  d.at(x, y, z, ry, 1, () => { d.box(w, h, w, c, 0, h / 2, 0).box(w * 1.06, h * 0.2, w * 1.06, c, 0, h * 0.98, 0).box(w * 1.08, h * 1.1, w * 0.17, r, 0, h * 0.55, 0).box(w * 0.17, h * 1.1, w * 1.08, r, 0, h * 0.55, 0); for (const s of [-1, 1]) d.tor(w * 0.16, w * 0.05, r, s * w * 0.17, h * 1.2, 0, { rz: s * 0.5, seg: 5, n: 10, sx: 1.2 }); d.ball(w * 0.08, r, 0, h * 1.14, 0, { seg: 6 }); });
}
export function snowman(d: Mold, x: number, y: number, z: number, s: number, o: { hat?: number; scarf?: number; ry?: number } = {}) {
  d.at(x, y, z, o.ry ?? 0, s, () => { const W = 0xe4ecf6; d.ball(0.55, W, 0, 0.45, 0, { seg: 14, sy: 0.92 }).ball(0.41, W, 0, 1.17, 0, { seg: 13 }).ball(0.31, W, 0, 1.75, 0, { seg: 12 }); d.cone(0.06, 0.42, 0xff8a1c, 0, 1.74, 0.45, { rx: PI / 2, seg: 7 }); for (const q of [-1, 1]) d.ball(0.05, 0x1b1b2f, q * 0.12, 1.85, 0.27, { seg: 6 }); for (let i = -2; i <= 2; i++) d.ball(0.026, 0x1b1b2f, i * 0.06, 1.6 + Math.abs(i) * 0.022, 0.28, { seg: 5 }); for (const h of [1.0, 1.18, 1.34]) d.ball(0.045, 0x1b1b2f, 0, h, 0.4, { seg: 5 });
    d.tor(0.29, 0.085, o.scarf ?? 0xe0304a, 0, 1.49, 0, { rx: PI / 2 }).box(0.15, 0.5, 0.07, o.scarf ?? 0xe0304a, 0.17, 1.24, 0.38, { rz: 0.12, rx: -0.15 }); d.cyl(0.36, 0.36, 0.05, o.hat ?? 0x2a2f45, 0, 2.0, 0, { seg: 14 }).cyl(0.23, 0.25, 0.36, o.hat ?? 0x2a2f45, 0, 2.18, 0, { seg: 14 }).cyl(0.255, 0.26, 0.08, 0xe0304a, 0, 2.06, 0, { seg: 14 });
    for (const q of [-1, 1]) d.tube([[q * 0.36, 1.25, 0], [q * 0.72, 1.5, 0.05], [q * 0.98, 1.72, 0.1]], 0.03, 0x6a4426, { n: 4 }).tube([[q * 0.84, 1.6, 0.07], [q * 0.86, 1.78, 0.02]], 0.022, 0x6a4426, { n: 2 }); });
}
const EGGC = [[0xff8fc0, 0xfff06a], [0x7fd8ff, 0xffffff], [0xc59bff, 0xffc928], [0x9be36a, 0xff6b9d], [0xffb35c, 0x3d8bff], [0xff6b6b, 0xffffff]];
export function egg(d: Mold, x: number, y: number, z: number, r: number, i = 0, o: Opt = {}) {
  const [a, b] = EGGC[i % 6], pro = (k: number) => Array.from({ length: d.q < 1 ? 7 : 11 }, (_, j) => { const u = j / (d.q < 1 ? 6 : 10), h = -Math.cos(u * PI), w = Math.sin(u * PI) * (1 - 0.18 * h) * 0.74; return [Math.max(0.001, w * k), h * k]; });
  d.at(x, y + r * 0.98, z, o.ry ?? 0, r, () => { d.spin(pro(1), a, 0, 0, 0, { seg: 14 }); const ring = (h: number, c: number, w: number) => { const k = Math.sqrt(1 - h * h) * (1 - 0.18 * h) * 0.74; d.tor(k, w, c, 0, h, 0, { rx: PI / 2, seg: 4, n: 16 }); }; if (i % 2) { ring(-0.35, b, 0.06); ring(0, 0xffffff, 0.09); ring(0.35, b, 0.06); } else { ring(0.12, b, 0.07); ring(-0.12, b, 0.07); for (let k = 0; k < 10 * d.q; k++) { const h = k % 2 ? 0.5 : -0.5, w = Math.sqrt(1 - h * h) * (1 - 0.18 * h) * 0.74, q = (k / 10) * TAU; d.ball(0.1, k % 4 < 2 ? b : 0xffffff, Math.cos(q) * w, h, Math.sin(q) * w, { seg: 6 }); } } }, { rx: o.rx, rz: o.rz });
}
export const heart = (d: Mold, x: number, y: number, z: number, s: number, c: number, o: Opt = {}) => d.slab(heartShape, 0.16, c, x, y, z, { bevel: 0.1, ...o, sx: s, sy: s, sz: s });
export const star = (d: Mold, x: number, y: number, z: number, s: number, c: number, o: Opt = {}) => d.slab(starPts(), 0.1, c, x, y, z, { bevel: 0.05, ...o, sx: s, sy: s, sz: s });
export function clover(d: Mold, x: number, y: number, z: number, s: number, c = 0x3fb552, o: Opt = {}) { d.at(x, y, z, o.ry ?? 0, s, () => { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + PI / 4; d.slab(heartShape, 0.08, i % 2 ? c : 0x59cc6a, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0, { bevel: 0.05, rz: a + PI / 2, sx: 0.56, sy: 0.56, g: o.g, mv: o.mv }); } d.tube([[0, 0, 0], [0.06, -0.3, 0], [0.2, -0.56, 0]], 0.045, 0x2a8a3c, { n: 4, mv: o.mv }); }, { rx: o.rx }); }
export function lantern(d: Mold, x: number, y: number, z: number, r: number, c: number, o: Opt = {}) { const g = o.g ?? 0.9, mv = o.mv; d.at(x, y, z, 0, r, () => { d.spin([[0.34, -0.78], [0.72, -0.55], [0.95, -0.2], [0.95, 0.2], [0.72, 0.55], [0.34, 0.78]], c, 0, 0, 0, { seg: 12, g, mv }); for (const h of [-0.4, 0, 0.4]) d.tor(Math.abs(h) > 0.2 ? 0.86 : 0.98, 0.025, 0xffe9b0, 0, h, 0, { rx: PI / 2, seg: 3, n: 14, g: g * 0.6, mv }); d.cyl(0.36, 0.36, 0.14, 0x7a2a1a, 0, 0.84, 0, { seg: 10, mv }).cyl(0.36, 0.36, 0.14, 0x7a2a1a, 0, -0.84, 0, { seg: 10, mv }).cyl(0.05, 0.16, 0.6, 0xffc928, 0, -1.2, 0, { seg: 6, mv }); }); }
export function apple(d: Mold, x: number, y: number, z: number, r: number, c = 0xe0263a, o: Opt = {}) { d.at(x, y, z, o.ry ?? 0, r, () => { d.spin([[0.02, -0.72], [0.3, -0.86], [0.68, -0.62], [0.94, -0.05], [0.92, 0.42], [0.66, 0.76], [0.3, 0.78], [0.04, 0.56]], c, 0, 0, 0, { seg: 12, mv: o.mv }); d.tube([[0, 0.6, 0], [0.03, 0.95, 0], [0.14, 1.2, 0]], 0.06, 0x6a4426, { n: 3, mv: o.mv }); d.ball(0.3, 0x59b04a, 0.32, 1.05, 0, { sx: 1.1, sy: 0.22, sz: 0.55, rz: 0.4, seg: 7, mv: o.mv }); }); }
export function flower(d: Mold, x: number, y: number, z: number, s: number, c: number, o: Opt & { stem?: number; face?: boolean; n?: number } = {}) {
  const h = o.stem ?? 0, n = o.n ?? 7; d.at(x, y, z, o.ry ?? 0, s, () => { if (h) { d.tube([[0, 0, 0], [0.06, h * 0.5, 0.02], [0, h, 0]], 0.06, 0x3f9e44, { n: 5 }); for (const q of [-1, 1]) d.ball(0.3, 0x4fb85a, q * 0.28, h * 0.36, 0, { sx: 1.1, sy: 0.18, sz: 0.5, rz: q * 0.5, seg: 7 }); }
    d.at(0, h, h ? 0.05 : 0, 0, 1, () => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; d.ball(0.27, i % 2 ? c : new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.22).getHex(), Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0, { sx: 1.25, sy: 0.82, sz: 0.38, rz: a, seg: 8, g: o.g, mv: o.mv }); } d.ball(0.3, 0xffd23f, 0, 0, 0.05, { sz: 0.6, seg: 12, g: o.g, mv: o.mv }); if (o.face) face(d, 0.08, 0.17, 0.42); }, { rx: o.rx ?? 0 }); });
}
export function rocket(d: Mold, x: number, y: number, z: number, s: number, i = 0, o: Opt = {}) { const c = [0xe0304a, 0x3d6bff, 0xffffff, 0xffc928][i % 4], b = [0xffffff, 0xffffff, 0xe0304a, 0x3d6bff][i % 4]; d.at(x, y, z, o.ry ?? 0, s, () => { d.cyl(0.03, 0.03, 1.5, 0xb9814f, 0.2, 0.1, 0, { seg: 5, mv: o.mv }); d.cyl(0.2, 0.2, 0.9, c, 0, 0.75, 0, { seg: 12, mv: o.mv }).cyl(0.207, 0.207, 0.16, b, 0, 0.5, 0, { seg: 12, mv: o.mv }).cyl(0.207, 0.207, 0.16, b, 0, 0.95, 0, { seg: 12, mv: o.mv }).cone(0.29, 0.46, b, 0, 1.42, 0, { seg: 12, mv: o.mv }); d.cyl(0.02, 0.02, 0.2, 0x333333, 0, 0.22, 0, { seg: 4 }).ball(0.05, 0xffd23f, 0, 0.12, 0, { g: 2, mv: FLAME, seg: 6 }); }, { rx: o.rx, rz: o.rz }); }
export function turkey(d: Mold, x: number, y: number, z: number, s: number, o: { ry?: number; hat?: boolean } = {}) {
  d.at(x, y, z, o.ry ?? 0, s, () => { const F = [0xe0641a, 0xf0b428, 0xc92f1c, 0xf6dfa6, 0x9c4a1c]; for (let i = 0; i < 11; i++) { const a = -1.35 + (i / 10) * 2.7; d.ball(0.5, F[i % 5], Math.sin(a) * 0.82, 0.95 + Math.cos(a) * 0.82, -0.36, { sx: 0.32, sy: 1.15, sz: 0.16, rz: -a, seg: 9 }); d.ball(0.12, i % 2 ? 0x3d8bff : 0xffffff, Math.sin(a) * 1.18, 0.95 + Math.cos(a) * 1.18, -0.27, { sz: 0.4, seg: 6 }); }
    d.ball(0.62, 0x8a4a22, 0, 0.72, 0, { seg: 14, sy: 1.05 }).ball(0.42, 0xb0683a, 0, 0.62, 0.32, { sy: 1.1, sz: 0.8, seg: 12 }).ball(0.33, 0x9c5a2c, 0, 1.5, 0.22, { seg: 12 }); face(d, 1.58, 0.44, 0.62, { gap: 0.26 }); d.cone(0.11, 0.26, 0xffb01c, 0, 1.46, 0.62, { rx: PI / 2, seg: 7 }).ball(0.1, 0xe0263a, 0.07, 1.3, 0.56, { sy: 1.7, seg: 7 }); for (const q of [-1, 1]) { d.ball(0.3, 0x7a3e1a, q * 0.6, 0.75, 0.08, { sx: 0.35, sy: 1, rz: q * 0.3, seg: 8 }); d.cyl(0.05, 0.05, 0.2, 0xffb01c, q * 0.22, 0.1, 0.05, { seg: 6 }).ball(0.16, 0xffb01c, q * 0.22, 0.03, 0.14, { sy: 0.3, seg: 7 }); }
    if (o.hat) { d.cyl(0.4, 0.4, 0.05, 0x2a2430, 0, 1.8, 0.2, { seg: 14 }).cyl(0.2, 0.26, 0.36, 0x2a2430, 0, 1.98, 0.2, { seg: 12 }).cyl(0.265, 0.27, 0.09, 0xffc928, 0, 1.86, 0.2, { seg: 12 }); } });
}
export function pine(d: Mold, x: number, y: number, z: number, h: number, o: { snow?: boolean; bulbs?: boolean; star?: boolean; c?: number } = {}) {
  d.at(x, y, z, 0, h, () => { d.cyl(0.05, 0.065, 0.16, 0x7a5236, 0, 0.08, 0, { seg: 7 }); for (let i = 0; i < 4; i++) { const r = 0.34 - i * 0.075, y0 = 0.27 + i * 0.2; d.cone(r, 0.3, i % 2 ? 0x238a58 : (o.c ?? 0x1c7a4c), 0, y0, 0, { seg: 11 }); if (o.snow) d.cone(r * 0.62, 0.15, 0xe4ecf6, 0, y0 + 0.095, 0, { seg: 11 }); if (o.bulbs) for (let k = 0; k < 7 - i; k++) { const a = (k / (7 - i)) * TAU + i; d.ball(0.026, [0xff3b5c, 0xffc928, 0x3d8bff, 0x7bdc6a, 0xff8a3c][(k + i) % 5], Math.cos(a) * r * 0.86, y0 - 0.1, Math.sin(a) * r * 0.86, { g: 1.6, mv: BLINK, seg: 6 }); } } if (o.star) star(d, 0, 1.07, 0, 0.16, 0xffe14d, { g: 1.5 }); });
}
export function candle(d: Mold, x: number, y: number, z: number, h: number, r: number, c: number) { d.cyl(r, r, h, c, x, y + h / 2, z, { seg: 8 }).cone(r * 0.75, r * 3.2, 0xffd23f, x, y + h + r * 1.7, z, { g: 2.2, mv: FLAME, seg: 7 }); }
export function corn(d: Mold, x: number, y: number, z: number, s: number, o: Opt = {}) { d.at(x, y, z, o.ry ?? 0, s, () => { d.ball(0.24, 0xffc928, 0, 0.62, 0, { sy: 2.2, seg: 9 }); for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) { const a = (i / 9) * TAU; d.ball(0.05, 0xffdf6a, Math.cos(a) * (0.225 - k * 0.012), 0.45 + k * 0.15, Math.sin(a) * (0.225 - k * 0.012), { seg: 4 }); } for (const a of [0, 2.1, 4.2]) d.ball(0.3, 0x6aa83a, Math.cos(a) * 0.18, 0.34, Math.sin(a) * 0.18, { sx: 0.3, sy: 1.35, sz: 0.7, ry: -a, rz: 0.22, seg: 7 }); }, { rx: o.rx, rz: o.rz }); }
export function balloon(d: Mold, x: number, y: number, z: number, r: number, c: number, l: number, o: Opt = {}) { d.ball(r, c, x, y, z, { sy: 1.15, seg: 12, mv: o.mv }).cone(r * 0.16, r * 0.22, c, x, y - r * 1.2, z, { seg: 6, mv: o.mv }).cyl(0.012, 0.012, l, 0xffffff, x, y - r * 1.2 - l / 2, z, { seg: 3, mv: o.mv }); }
export function drop(d: Mold, x: number, y: number, z: number, s: number, c = 0x3d9bff, o: Opt = {}) { d.spin([[0.001, 0.9], [0.09, 0.6], [0.26, 0.22], [0.36, -0.08], [0.3, -0.36], [0.12, -0.5], [0.001, -0.53]], c, x, y, z, { seg: 11, sx: s, sy: s, sz: s, ...o }); d.ball(0.07 * s, 0xffffff, x - 0.14 * s, y + 0.02 * s, z + 0.27 * s, { seg: 6, sy: 1.6, mv: o.mv }); }
export function ghost(d: Mold, x: number, y: number, z: number, s: number, o: Opt = {}) { d.at(x, y, z, o.ry ?? 0, s, () => { const g = 0.4, mv = o.mv; d.spin([[0.001, 0.62], [0.24, 0.56], [0.4, 0.34], [0.44, 0], [0.47, -0.42], [0.52, -0.62]], 0xf4f0ff, 0, 0, 0, { seg: 14, g, mv }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; d.ball(0.17, 0xf4f0ff, Math.cos(a) * 0.38, -0.6, Math.sin(a) * 0.38, { seg: 7, g, mv }); } for (const q of [-1, 1]) d.ball(0.075, 0x1b1b2f, q * 0.15, 0.16, 0.37, { sy: 1.5, seg: 7, mv }).ball(0.13, 0xf4f0ff, q * 0.48, 0.05, 0.12, { sx: 1.4, sy: 0.8, seg: 7, g, mv }); d.ball(0.08, 0x5a1430, 0, -0.06, 0.4, { sy: 1.4, sz: 0.5, seg: 8, mv }); }); }

/** The sign of a month: the little thing that hangs, stands and shines everywhere while it lasts. */
export function motif(d: Mold, f: FestId, i: number, x: number, y: number, z: number, s: number, o: Opt = {}) {
  const c = SKY[i % 6];
  if (f === 'newyear') { if (i % 2) star(d, x, y, z, s, c, { g: 0.5, ...o }); else { d.ball(0.36 * s, c, x, y, z, { seg: 10, g: 0.4, ...o }).tor(0.37 * s, 0.05 * s, 0xffffff, x, y, z, { rx: PI / 2, seg: 4, n: 12, ...o }); } }
  else if (f === 'hearts') heart(d, x, y, z, s, [0xe0304a, 0xff6fa8, 0xffb3d0, 0xff4d7a][i % 4], { g: 0.45, ...o });
  else if (f === 'lucky') { if (i % 3 === 2) d.cyl(0.36 * s, 0.36 * s, 0.1 * s, 0xffc928, x, y, z, { rx: PI / 2, seg: 14, g: 0.5, ...o }); else clover(d, x, y, z, s, 0x2fa84a, { g: 0.35, ...o }); }
  else if (f === 'eggs') egg(d, x, y - 0.45 * s, z, 0.48 * s, i, o);
  else if (f === 'flowers') flower(d, x, y, z, s * 0.85, [0xff6b9d, 0xffa53c, 0xb388ff, 0x5cc8ff, 0xff4d6d, 0xffffff][i % 6], { g: 0.3, ...o });
  else if (f === 'splash') { if (i % 3 === 1) d.ball(0.4 * s, [0xff5ca8, 0xffc928, 0x7bdc6a][i % 3], x, y, z, { seg: 11, ...o }).cone(0.09 * s, 0.14 * s, 0xffffff, x, y + 0.44 * s, z, { rx: PI, seg: 6, ...o }); else drop(d, x, y, z, s, i % 2 ? 0x35c8ff : 0x3d8bff, { g: 0.35, ...o }); }
  else if (f === 'fireworks') star(d, x, y, z, s, [0xe0304a, 0xffffff, 0x3d6bff][i % 3], { g: 0.6, ...o });
  else if (f === 'lanterns') lantern(d, x, y, z, 0.42 * s, [0xff5a3c, 0xffa53c, 0xffd23f, 0xff6fa8, 0x7fd8ff][i % 5], { g: 1.0, ...o });
  else if (f === 'apples') { if (i % 4 === 3) d.ball(0.3 * s, 0xf0b428, x, y, z, { sy: 0.4, sx: 1.4, rz: 0.5, seg: 8, ...o }); else apple(d, x, y - 0.05 * s, z, 0.42 * s, i % 3 === 1 ? 0x8bcf4a : 0xe0263a, o); }
  else if (f === 'halloween') { if (i % 3 === 1) ghost(d, x, y, z, s * 0.8, o); else if (i % 3 === 2) d.slab([[0, 0.1], [0.1, 0.24], [0.13, 0.12], [0.5, 0.26], [0.42, 0], [0.26, 0.04], [0.14, -0.12], [0, -0.04], [-0.14, -0.12], [-0.26, 0.04], [-0.42, 0], [-0.5, 0.26], [-0.13, 0.12], [-0.1, 0.24]], 0.06, 0x3a2456, x, y, z, { sx: s * 1.2, sy: s * 1.2, ...o }); else d.at(x, y - 0.42 * s, z, o.ry ?? 0, 0.56 * s, () => { for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; d.ball(0.5, k % 2 ? 0xff7a14 : 0xf06408, Math.cos(a) * 0.42, 0.7, Math.sin(a) * 0.42, { sy: 1.3, seg: 6, g: 0.3, mv: o.mv }); } d.cyl(0.07, 0.1, 0.32, 0x4a8a3a, 0, 1.45, 0, { seg: 5, mv: o.mv }); for (const q of [-1, 1]) d.slab([[-0.17, -0.12], [0.17, -0.12], [0, 0.2]], 0.1, 0xffe14d, q * 0.3, 0.86, 0.87, { g: 1.6, mv: o.mv }); d.box(0.6, 0.13, 0.1, 0xffe14d, 0, 0.45, 0.88, { g: 1.6, mv: o.mv }); }); }
  else if (f === 'thanks') { if (i % 2) d.ball(0.34 * s, [0xe0641a, 0xf0b428, 0xc92f1c][i % 3], x, y, z, { sx: 0.7, sy: 1.25, sz: 0.25, rz: 0.4, seg: 8, ...o }).cyl(0.02 * s, 0.02 * s, 0.3 * s, 0x7a4a26, x + 0.2 * s, y - 0.44 * s, z, { rz: 0.4, seg: 4, ...o }); else d.at(x, y - 0.4 * s, z, 0, 0.6 * s, () => corn(d, 0, 0, 0, 1)); }
  else { const k = i % 3; if (k === 0) d.ball(0.36 * s, [0xe0304a, 0x2f8bff, 0xffc928, 0x2fa84a][(i / 3 | 0) % 4], x, y, z, { seg: 12, g: 0.35, ...o }).cyl(0.09 * s, 0.09 * s, 0.12 * s, 0xffe14d, x, y + 0.38 * s, z, { seg: 7, ...o }); else if (k === 1) star(d, x, y, z, s, 0xffe14d, { g: 0.8, ...o }); else { d.tube([[x - 0.02 * s, y - 0.5 * s, z], [x - 0.02 * s, y + 0.2 * s, z], [x + 0.16 * s, y + 0.44 * s, z], [x + 0.34 * s, y + 0.2 * s, z]], 0.07 * s, 0xffffff, { n: 10, ...o }); for (let q = 0; q < 4; q++) d.tor(0.075 * s, 0.03 * s, 0xe0304a, x - 0.02 * s, y - (0.4 - q * 0.2) * s, z, { rx: PI / 2 + 0.5, seg: 4, n: 8, ...o }); } }
}
/** its colours: ribbon, second ribbon, bow, greenery of the wreaths */
export const COLORS: Record<FestId, [number, number, number, number]> = {
  newyear: [0xffc928, 0x7a5cff, 0xff5ca8, 0xffd76a], hearts: [0xe0304a, 0xffc0da, 0xff4d7a, 0xff8fb8], lucky: [0x2fa84a, 0xffffff, 0xffc928, 0x3fb552], eggs: [0xffb7d2, 0xfff6a8, 0x9be36a, 0xbfe89a], flowers: [0xff6b9d, 0x9be36a, 0xffc928, 0x59b85a], splash: [0x3d9bff, 0xffffff, 0xffc928, 0x5cc8ff],
  fireworks: [0xe0304a, 0xffffff, 0x2f55d8, 0x2f55d8], lanterns: [0xff5a3c, 0xffc928, 0xff8a3c, 0xa8322a], apples: [0xe0263a, 0xffe9b0, 0x59a83a, 0x6aa83a], halloween: [0xff7a14, 0x3a2456, 0x7bdc4a, 0x4a2f6a], thanks: [0xb5541c, 0xf0b428, 0xc92f1c, 0xc07a2c], winter: [0xe0304a, 0xffffff, 0xe0304a, 0x1c7a4c],
};
export { SKY, hash };
