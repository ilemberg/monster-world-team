// The animals of mission 5, who woke up in the wrong places. Each one is a single shape that hops
// like a toy, with lids to blink with; the giraffe is the one from the zoo and can bend its neck.
import * as THREE from 'three';
import { Mold } from '../year/shapes';
import { eye } from '../tales/rigs';
import { giraffe } from '../zoo/beasts';
import type { Rig } from '../tales/stage';
import { part } from './crew';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs;
let seeds = 820;
/** `lids`: x, y, z, how big, colour */
interface Shape { top: number; size: number; lids?: [number, number, number, number, number][]; /** something that moves by itself: a tail, arms */ more?(b: THREE.Group): (t: number, joy: number, walk: number) => void }
function toy(f: (q: Mold) => Shape): Rig {
  const g = new THREE.Group(), b = new THREE.Group(), q = new Mold(), s = f(q), seed = ++seeds; g.add(b); part(q, b); let lids: THREE.Mesh | null = null; if (s.lids) { const l = new Mold(); for (const [x, y, z, r, c] of s.lids) l.ball(r * 1.08, c, x, y, z, { seg: 12 }); lids = part(l, b); lids.castShadow = false; } const more = s.more?.(b);
  return { g, top: s.top, size: s.size, seed, pose(t, p) {
    const w = p.walk ? 1 : 0, h = (p.step ?? 0) * 1.25, c = p.cheer ?? 0, up = w * abs(sin(h)) * 0.32 + c * abs(sin(t * 8)) * 0.45 + (p.hot ? abs(sin(t * 11)) * 0.22 : 0), sq = up > 0.05 ? 1.05 : 1 + sin(t * 2.6 + seed) * 0.014 - (w + c) * 0.08;
    b.position.y = up + (p.talk ?? 0) * abs(sin(t * 12)) * 0.05; b.scale.set(2 - sq, sq, 2 - sq); b.rotation.set(w * cos(h * 2) * 0.09 + ((p.lean as number) ?? 0), 0, sin(t * 1.4 + seed) * 0.025 + w * sin(h) * 0.09 + c * sin(t * 8) * 0.08 + ((p.shiver as number) ?? 0) * sin(t * 46) * 0.03); if (lids) lids.visible = !!p.eyesClosed || (t + seed * 0.7) % 3.6 < 0.13; more?.(t, c, w);
  } };
}
/** a tail (or an arm) that swings: made round its own middle and put at x, y, z */
const swing = (q: Mold, x: number, y: number, z: number, f: (m: THREE.Mesh, t: number, joy: number, walk: number) => void) => (b: THREE.Group) => { const m = part(q, b, x, y, z); return (t: number, joy: number, walk: number) => f(m, t, joy, walk); };
const wag = (m: THREE.Mesh, t: number, joy: number, walk: number) => { m.rotation.z = sin(t * (3 + joy * 10 + walk * 6)) * (0.18 + joy * 0.3); };
const legs = (q: Mold, x: number, z0: number, z1: number, h: number, r: number, c: number, foot: number, big = 1.25) => { for (const s of [-1, 1]) for (const z of [z0, z1]) q.cyl(r, r * 0.92, h, c, s * x, h / 2, z, { seg: 10 }).ball(r * big, foot, s * x, r * 0.55, z + r * 0.25, { sy: 0.6, sz: 1.2, seg: 10 }); };
const cheeks = (q: Mold, x: number, y: number, z: number, r = 0.055) => { for (const s of [-1, 1]) q.ball(r, 0xff9ecb, s * x, y, z, { sz: 0.45, seg: 8 }); };
const smile = (q: Mold, x: number, y: number, z: number, r: number, rx = 0) => q.tor(r, r * 0.2, 0x4a2030, x, y, z, { arc: PI, rz: PI, rx, n: 12 });

export const camel = () => toy((q) => {
  const C = 0xe0a860, D = 0xb97f3c, L = 0xf6d9a4; q.ball(0.5, C, 0, 1.12, -0.05, { sz: 1.45, sy: 0.9, seg: 20 }).ball(0.42, L, 0, 0.98, 0, { sz: 1.4, sy: 0.8, seg: 16 }); for (const z of [-0.36, 0.26]) q.cone(0.32, 0.62, C, 0, 1.68, z, { seg: 16 }).ball(0.17, D, 0, 1.92, z, { seg: 10 });
  legs(q, 0.27, 0.42, -0.5, 0.8, 0.11, C, D, 1.6); q.tube([[0, 1.12, 0.55], [0, 1.08, 0.92], [0, 1.5, 1.05], [0, 1.95, 1.0]], 0.17, C, { n: 18, seg: 10 }).ball(0.27, C, 0, 2.04, 1.06, { sz: 1.1, seg: 16 }).ball(0.2, L, 0, 1.95, 1.33, { sz: 1.1, sy: 0.85, seg: 14 }); smile(q, 0, 1.94, 1.52, 0.08, -0.3); for (const s of [-1, 1]) { q.ball(0.028, 0x6a4020, s * 0.07, 2.02, 1.52).ball(0.09, D, s * 0.25, 2.24, 0.96, { sy: 1.5, sz: 0.5, rz: -s * 0.5 }); for (let i = 0; i < 3; i++) q.box(0.02, 0.1, 0.02, 0x3a2418, s * (0.12 + i * 0.05), 2.27, 1.24 - i * 0.02, { rx: 0.7, rz: -s * (0.1 + i * 0.25) }); } eye(q, -0.14, 2.14, 1.22, 0.085); eye(q, 0.14, 2.14, 1.22, 0.085); cheeks(q, 0.2, 1.99, 1.27);
  q.box(0.72, 0.07, 0.36, 0xd6336c, 0, 1.52, -0.05).ball(0.38, 0xd6336c, 0, 1.2, -0.05, { sx: 1.42, sz: 0.5, sy: 0.95, seg: 14 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.ball(0.05, 0xffd23f, s * 0.53, 0.98, -0.17 + i * 0.12, { g: 0.3 }); q.ball(0.12, C, 0, 2.3, 0.98, { sy: 0.8 }).ball(0.09, D, 0.04, 2.38, 0.96);
  return { top: 2.45, size: 0.95, lids: [[-0.14, 2.14, 1.22, 0.085, D], [0.14, 2.14, 1.22, 0.085, D]], more: swing(new Mold().tube([[0, 0, 0], [0, -0.2, -0.14], [0, -0.48, -0.14]], 0.045, C, { n: 8 }).ball(0.08, D, 0, -0.52, -0.14, { sy: 1.5 }), 0, 1.2, -0.72, wag) };
});
export const octopus = () => toy((q) => {
  const C = 0xff7a5c, L = 0xffb59a; q.ball(0.52, C, 0, 0.98, 0, { sy: 1.12, seg: 24 }).ball(0.4, C, 0, 0.55, 0, { sy: 0.7, seg: 18 }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * PI * 2, x = sin(a), z = cos(a), k = 1 + (i % 2) * 0.12; q.tube([[x * 0.22, 0.42, z * 0.22], [x * 0.48, 0.2, z * 0.48], [x * 0.74 * k, 0.09, z * 0.74 * k], [x * 0.92 * k + z * 0.12, 0.2, z * 0.92 * k - x * 0.12], [x * 0.84 * k + z * 0.2, 0.32, z * 0.84 * k - x * 0.2]], 0.1, C, { n: 14, seg: 8 }); for (let j = 0; j < 3; j++) q.ball(0.045, L, x * (0.5 + j * 0.13), 0.21 - j * 0.035, z * (0.5 + j * 0.13), { seg: 6 }); }
  for (let i = 0; i < 6; i++) q.ball(0.07 + (i % 3) * 0.02, L, sin(i * 2.1) * 0.36, 1.28 + (i % 3) * 0.08, cos(i * 2.1) * 0.36 - 0.12, { sy: 0.7, seg: 8 }); eye(q, -0.2, 1.02, 0.42, 0.15, 0.01); eye(q, 0.2, 1.02, 0.42, 0.15, -0.01); cheeks(q, 0.38, 0.84, 0.38, 0.07); q.cyl(0.05, 0.075, 0.1, 0xd8553a, 0, 0.78, 0.5, { rx: PI / 2 }).cyl(0.03, 0.03, 0.02, 0x4a1420, 0, 0.78, 0.56, { rx: PI / 2 });
  return { top: 1.6, size: 0.75, lids: [[-0.2, 1.02, 0.42, 0.15, 0xe0603f], [0.2, 1.02, 0.42, 0.15, 0xe0603f]] };
});
export const bear = () => toy((q) => {
  const C = 0xcfd8e4, D = 0xb4c0d2; q.ball(0.56, C, 0, 0.78, -0.05, { sz: 1.3, sy: 0.92, seg: 20 }); legs(q, 0.3, 0.42, -0.5, 0.5, 0.17, C, D, 1.2); q.ball(0.38, C, 0, 1.28, 0.58, { seg: 20 }).ball(0.2, 0xe2e8f0, 0, 1.18, 0.9, { sy: 0.8, seg: 14 }).ball(0.08, 0x1c1c2a, 0, 1.26, 1.08, { sy: 0.8 }); smile(q, 0, 1.12, 1.06, 0.07); for (const s of [-1, 1]) q.ball(0.13, C, s * 0.27, 1.58, 0.5, { sz: 0.6 }).ball(0.07, 0xff9ecb, s * 0.27, 1.58, 0.57, { sz: 0.4 }); eye(q, -0.14, 1.38, 0.86, 0.075); eye(q, 0.14, 1.38, 0.86, 0.075); cheeks(q, 0.26, 1.22, 0.85); q.tor(0.33, 0.09, 0xe0304a, 0, 1.02, 0.44, { rx: PI / 2 - 0.55, n: 20 }).box(0.16, 0.42, 0.07, 0xe0304a, 0.22, 0.8, 0.72, { rz: 0.15 }).ball(0.12, C, 0, 1.0, -0.76);
  return { top: 1.75, size: 0.9, lids: [[-0.14, 1.38, 0.86, 0.075, D], [0.14, 1.38, 0.86, 0.075, D]] };
});
export const fox = () => toy((q) => {
  const C = 0xd4dbe8, D = 0x9fb0c8; q.ball(0.3, C, 0, 0.5, -0.02, { sz: 1.35, seg: 16 }); legs(q, 0.15, 0.22, -0.26, 0.34, 0.075, C, D, 1.2); q.ball(0.28, C, 0, 0.9, 0.36, { seg: 16 }).cone(0.16, 0.34, C, 0, 0.84, 0.64, { rx: PI / 2, seg: 12 }).ball(0.055, 0x1c1c2a, 0, 0.85, 0.82); for (const s of [-1, 1]) q.cone(0.12, 0.3, C, s * 0.17, 1.2, 0.3, { rz: -s * 0.2, seg: 8 }).cone(0.07, 0.2, 0xff9ecb, s * 0.17, 1.18, 0.35, { rz: -s * 0.2, seg: 8 }); eye(q, -0.12, 0.97, 0.58, 0.07); eye(q, 0.12, 0.97, 0.58, 0.07); cheeks(q, 0.2, 0.84, 0.56);
  return { top: 1.4, size: 0.65, lids: [[-0.12, 0.97, 0.58, 0.07, D], [0.12, 0.97, 0.58, 0.07, D]], more: swing(new Mold().ball(0.2, C, 0, 0.14, -0.26, { sz: 1.9, rx: 0.5, seg: 12 }).ball(0.13, 0xeef2f8, 0, 0.34, -0.52, { seg: 10 }), 0, 0.56, -0.34, wag) };
});
export const lizard = () => toy((q) => {
  const C = 0xa9cf3a, D = 0xe07a2a; q.ball(0.26, C, 0, 0.36, 0, { sz: 1.9, sy: 0.85, seg: 16 }).ball(0.2, 0xf4eaa0, 0, 0.29, 0.04, { sz: 1.9, sy: 0.7, seg: 12 }).ball(0.25, C, 0, 0.6, 0.6, { sz: 1.25, sy: 0.85, seg: 16 }); smile(q, 0, 0.56, 0.86, 0.12, -0.3); for (const s of [-1, 1]) for (const z of [0.3, -0.3]) q.tube([[s * 0.18, 0.34, z], [s * 0.42, 0.34, z + 0.05], [s * 0.46, 0.06, z + 0.12]], 0.065, C, { n: 8 }).ball(0.08, D, s * 0.47, 0.05, z + 0.17, { sy: 0.5, sz: 1.3 }); for (let i = 0; i < 8; i++) q.cone(0.07, 0.18, D, 0, 0.62 - abs(i - 3) * 0.02 + (i > 5 ? 0.26 : 0), -0.44 + i * 0.13, { seg: 5 }); eye(q, -0.17, 0.77, 0.66, 0.1, -0.01); eye(q, 0.17, 0.77, 0.66, 0.1, 0.01); cheeks(q, 0.2, 0.58, 0.76);
  return { top: 1.0, size: 0.7, lids: [[-0.17, 0.77, 0.66, 0.1, 0x8fb52c], [0.17, 0.77, 0.66, 0.1, 0x8fb52c]], more: swing(new Mold().tube([[0, 0, 0], [0.05, -0.06, -0.35], [0.25, -0.12, -0.66], [0.5, 0.04, -0.72]], 0.1, C, { n: 14, seg: 8 }).ball(0.1, D, 0.5, 0.04, -0.72), 0, 0.36, -0.42, (m, t, j, w) => { m.rotation.y = sin(t * (3 + j * 9 + w * 6)) * 0.35; }) };
});
export const tortoise = () => toy((q) => {
  const C = 0xc8b060, S = 0x8a5a2c, L = 0xd89a4a; q.ball(0.58, S, 0, 0.36, 0, { sy: 0.92, sz: 1.08, seg: 20 }).tor(0.56, 0.09, L, 0, 0.34, 0, { rx: PI / 2, n: 24, sy: 1.08 }); for (let i = 0; i < 7; i++) { const a = i * 1.05, r = i ? 0.33 : 0, y = i ? 0.76 : 0.88; q.cyl(0.15, 0.19, 0.08, L, sin(a) * r, y, cos(a) * r * 1.08, { rx: i ? cos(a) * 0.6 : 0, rz: i ? -sin(a) * 0.6 : 0, seg: 6 }); } for (const s of [-1, 1]) for (const z of [0.36, -0.38]) q.cyl(0.13, 0.15, 0.3, C, s * 0.42, 0.15, z, { seg: 10 });
  q.tube([[0, 0.34, 0.48], [0, 0.46, 0.76], [0, 0.72, 0.86]], 0.12, C, { n: 10, seg: 9 }).ball(0.22, C, 0, 0.84, 0.92, { sz: 1.15, seg: 16 }); smile(q, 0, 0.79, 1.14, 0.09, -0.2); eye(q, -0.12, 0.93, 1.05, 0.08); eye(q, 0.12, 0.93, 1.05, 0.08); cheeks(q, 0.18, 0.8, 1.05); q.cone(0.06, 0.2, C, 0, 0.26, -0.68, { rx: -PI / 2 });
  return { top: 1.15, size: 0.75, lids: [[-0.12, 0.93, 1.05, 0.08, 0xa08a40], [0.12, 0.93, 1.05, 0.08, 0xa08a40]] };
});
export const dolphin = () => toy((q) => {
  const C = 0x5a93d8, L = 0xdfe9f6; q.tube([[0, 0.12, -0.75], [0, 0.42, -0.45], [0, 0.66, 0], [0, 0.74, 0.35]], 0.27, C, { n: 16, seg: 14 }).ball(0.3, C, 0, 0.55, -0.12, { sz: 1.6, rx: -0.5, seg: 18 }).ball(0.34, C, 0, 0.78, 0.4, { sz: 1.1, seg: 18 }).ball(0.24, L, 0, 0.62, 0.36, { sz: 1.25, sy: 0.8, seg: 14 }).ball(0.12, C, 0, 0.72, 0.78, { sz: 1.9, sy: 0.7, seg: 12 }).ball(0.1, L, 0, 0.665, 0.77, { sz: 1.8, sy: 0.55, seg: 10 }); eye(q, -0.22, 0.88, 0.62, 0.085, -0.01); eye(q, 0.22, 0.88, 0.62, 0.085, 0.01); cheeks(q, 0.27, 0.74, 0.6); q.cone(0.13, 0.36, C, 0, 1.0, -0.06, { rx: -0.6, sx: 0.4, seg: 10 }); for (const s of [-1, 1]) q.ball(0.18, C, s * 0.36, 0.42, 0.3, { sx: 1.5, sy: 0.3, sz: 0.7, rz: -s * 0.6 }).ball(0.2, C, s * 0.2, 0.12, -0.9, { sx: 1.25, sy: 0.25, sz: 0.75, ry: s * 0.5, seg: 10 });
  return { top: 1.25, size: 0.75, lids: [[-0.22, 0.88, 0.62, 0.085, 0x4a7fc0], [0.22, 0.88, 0.62, 0.085, 0x4a7fc0]] };
});
export const crab = () => toy((q) => {
  const C = 0xf0503c, D = 0xc83a2a; q.ball(0.46, C, 0, 0.48, 0, { sy: 0.62, sz: 0.8, seg: 20 }).ball(0.36, 0xffb48a, 0, 0.4, 0.1, { sy: 0.55, sz: 0.8, seg: 14 }); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) q.tube([[s * 0.36, 0.42, -0.18 + i * 0.16], [s * 0.66, 0.5, -0.26 + i * 0.22], [s * 0.76, 0.05, -0.3 + i * 0.26]], 0.05, D, { n: 8 }); q.tube([[s * 0.36, 0.5, 0.22], [s * 0.66, 0.56, 0.36], [s * 0.66, 0.82, 0.46]], 0.07, D, { n: 8 }).ball(0.17, C, s * 0.66, 0.96, 0.5, { sy: 1.2, sz: 0.7, seg: 12 }).cone(0.07, 0.24, C, s * 0.58, 1.18, 0.5, { rz: s * 0.3 }).cone(0.07, 0.24, C, s * 0.75, 1.18, 0.5, { rz: -s * 0.3 }).cyl(0.035, 0.035, 0.24, D, s * 0.15, 0.82, 0.2); eye(q, s * 0.15, 0.98, 0.2, 0.11); } cheeks(q, 0.27, 0.5, 0.33, 0.06); smile(q, 0, 0.5, 0.37, 0.09);
  return { top: 1.3, size: 0.75, lids: [[-0.15, 0.98, 0.2, 0.11, D], [0.15, 0.98, 0.2, 0.11, D]] };
});
export const monkey = () => toy((q) => {
  const C = 0x9a5f34, L = 0xf6cfa0; q.ball(0.34, C, 0, 0.6, 0, { sy: 1.15, seg: 18 }).ball(0.24, L, 0, 0.56, 0.16, { sy: 1.1, seg: 14 }); for (const s of [-1, 1]) q.cyl(0.09, 0.09, 0.3, C, s * 0.16, 0.16, 0.02).ball(0.12, L, s * 0.17, 0.06, 0.08, { sy: 0.55, sz: 1.4 }).ball(0.15, L, s * 0.39, 1.16, 0.0, { sz: 0.5 }).ball(0.18, C, s * 0.38, 1.16, -0.04, { sz: 0.5 }); q.ball(0.36, C, 0, 1.16, 0.02, { seg: 20 }).ball(0.2, L, -0.11, 1.2, 0.2, { seg: 14 }).ball(0.2, L, 0.11, 1.2, 0.2, { seg: 14 }).ball(0.22, L, 0, 1.03, 0.22, { sx: 1.15, sy: 0.8, seg: 14 }).ball(0.03, 0x5a3418, -0.04, 1.09, 0.44).ball(0.03, 0x5a3418, 0.04, 1.09, 0.44); smile(q, 0, 1.03, 0.43, 0.1); eye(q, -0.12, 1.24, 0.34, 0.085); eye(q, 0.12, 1.24, 0.34, 0.085); cheeks(q, 0.24, 1.08, 0.34); for (let i = 0; i < 3; i++) q.cone(0.06, 0.2, C, (i - 1) * 0.07, 1.54, 0.02, { rz: -(i - 1) * 0.5 });
  return { top: 1.6, size: 0.7, lids: [[-0.12, 1.24, 0.34, 0.085, C], [0.12, 1.24, 0.34, 0.085, C]], more: (b) => { const tail = part(new Mold().tube([[0, 0, 0], [0, -0.1, -0.3], [0, 0.2, -0.55], [0, 0.55, -0.45], [0, 0.52, -0.26], [0, 0.4, -0.3]], 0.055, C, { n: 22, seg: 7 }), b, 0, 0.42, -0.26), arm = (s: number) => part(new Mold().cyl(0.075, 0.07, 0.42, C, 0, -0.2, 0).ball(0.1, L, 0, -0.44, 0.02), b, s * 0.31, 0.82, 0.04), l = arm(-1), r = arm(1); return (t, j, w) => { tail.rotation.z = sin(t * (2.6 + j * 8)) * 0.3; l.rotation.z = -0.5 - j * 2.1 - w * 0.5 + sin(t * 2) * 0.08; r.rotation.z = 0.5 + j * 2.1 + w * 0.5 - sin(t * 2) * 0.08; }; } };
});
export const cub = () => toy((q) => {
  const C = 0xffc04a, M = 0xe07a24, L = 0xffe9b8; q.ball(0.34, C, 0, 0.54, -0.05, { sz: 1.3, seg: 18 }); legs(q, 0.18, 0.24, -0.34, 0.36, 0.1, C, L, 1.2); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; q.ball(0.17, i % 2 ? M : 0xc9651a, sin(a) * 0.34, 1.02 + cos(a) * 0.34, 0.3, { sz: 0.8, seg: 10 }); } q.ball(0.34, C, 0, 1.02, 0.4, { seg: 20 }).ball(0.13, L, -0.08, 0.93, 0.68, { seg: 12 }).ball(0.13, L, 0.08, 0.93, 0.68, { seg: 12 }).ball(0.065, 0xb04a4a, 0, 1.02, 0.79, { sy: 0.75 }); for (const s of [-1, 1]) q.ball(0.11, C, s * 0.27, 1.34, 0.34, { sz: 0.6 }); eye(q, -0.14, 1.12, 0.66, 0.085); eye(q, 0.14, 1.12, 0.66, 0.085); cheeks(q, 0.24, 0.98, 0.64);
  return { top: 1.55, size: 0.75, lids: [[-0.14, 1.12, 0.66, 0.085, 0xe8a83a], [0.14, 1.12, 0.66, 0.085, 0xe8a83a]], more: swing(new Mold().tube([[0, 0, 0], [0, 0.12, -0.3], [0, 0.42, -0.42]], 0.045, C, { n: 10 }).ball(0.12, M, 0, 0.46, -0.43, { sy: 1.3 }), 0, 0.62, -0.42, wag) };
});
export const sheep = () => toy((q) => {
  const W = 0xd9dde6, F = 0x4a4458; for (let i = 0; i < 16; i++) { const y = 1 - ((i + 0.5) / 16) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; q.ball(0.2, W, cos(a) * r * 0.36, 0.72 + y * 0.28, sin(a) * r * 0.48 - 0.04, { seg: 10 }); } q.ball(0.36, W, 0, 0.72, -0.04, { sz: 1.3, seg: 14 }); legs(q, 0.17, 0.22, -0.3, 0.36, 0.065, F, F, 1.2); q.ball(0.23, F, 0, 0.94, 0.52, { sy: 1.1, seg: 16 }).ball(0.14, W, 0, 1.18, 0.44).ball(0.11, W, -0.13, 1.14, 0.44).ball(0.11, W, 0.13, 1.14, 0.44); for (const s of [-1, 1]) q.ball(0.09, F, s * 0.28, 0.98, 0.46, { sx: 1.5, sy: 0.6, rz: -s * 0.4 }); eye(q, -0.1, 1.0, 0.7, 0.08); eye(q, 0.1, 1.0, 0.7, 0.08); cheeks(q, 0.17, 0.88, 0.69); smile(q, 0, 0.88, 0.74, 0.06);
  return { top: 1.35, size: 0.7, lids: [[-0.1, 1.0, 0.7, 0.08, F], [0.1, 1.0, 0.7, 0.08, F]] };
});

/** Stretch's big cousin: `bend` (0 = neck up, 1 = head down to the ground), and where the top of the head is. */
export interface Tall extends Rig { head: THREE.Group; neck: THREE.Group[] }
export function giraffeRig(): Tall {
  const z = giraffe(), g = new THREE.Group(); g.add(z.b.g); let last = 0, bend = 0;
  return { g, top: 8.3, size: 1.6, seed: ++seeds, head: z.b.head!, neck: z.neck.seg, pose(t, p) {
    const dt = Math.min(0.1, Math.max(0, t - last)), w = p.walk ? 1 : 0, h = (p.step ?? 0) * 0.8, c = p.cheer ?? 0; last = t; bend += (((p.bend as number) ?? 0) - bend) * Math.min(1, dt * 2.4); z.b.talk = p.talk ? 0.3 : 0; z.b.life(dt, t, null);
    z.neck.pose((i) => (i === 0 ? -1.12 + bend * 1.5 : 0.012 + bend * 0.11) + sin(t * 0.9 - i * 0.3) * 0.012 + w * sin(h * 2 - i * 0.2) * 0.02, () => sin(t * 0.6) * 0.012 + w * sin(h) * 0.015); z.b.head!.rotation.x = -z.neck.sum + w * sin(h * 2) * 0.05 + (p.talk ?? 0) * abs(sin(t * 9)) * 0.08;
    z.b.g.position.y = w * abs(sin(h)) * 0.3 + c * abs(sin(t * 6)) * 0.4; z.b.g.rotation.z = w * sin(h) * 0.035; z.b.g.rotation.x = w * cos(h * 2) * 0.02;
  } };
}
