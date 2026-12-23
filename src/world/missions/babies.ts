// The babies: after every big mission one of three moves in with the child. From the third mission
// on they walk along in two wings at the child's sides (`Parade`), so the middle of the picture
// stays free. Each one is a single shape in five poses that are swapped like the pages of a flip
// book, so even ten of them cost next to nothing. In cars, planes and small rooms they wait.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakeObject } from '../../actors/bake';
import { Mold } from '../year/shapes';
import { decoMat } from '../year/deco';
import type { Sparkles } from '../../fx/sparkles';
import type { MissionId } from './list';
import { Dino, type DinoLook } from '../isles/dino/dinos';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

const PI = Math.PI, TAU = PI * 2;
export interface Baby { id: string; name: string; blurb: string; color: string; face: string; spec?: Record<string, unknown>; /** or its five pages are made in another way */ make?(): THREE.BufferGeometry[]; /** something on the head (`t` = how high it is) */ wear?(q: Mold, t: number): void }
const bolt = [[0.02, 0.5], [-0.24, 0.02], [-0.03, 0.02], [-0.12, -0.42], [0.24, 0.12], [0.04, 0.12], [0.2, 0.5]];
/** a little dinosaur: standing, two steps, laughing, blinking */
function dino(look: DinoLook) {
  const d = new Dino({ fine: 0.5, ...look }), out: THREE.BufferGeometry[] = [], shot = () => { out.push(d.bake()); }, lids = (k: number) => { (d as unknown as { lids: THREE.Bone }).lids.scale.setScalar(k); };
  d.pose(0, { up: 0.1 }); lids(0.001); shot(); d.pose(0, { walk: 1 }); d.pose(0.2, { walk: 1 }); lids(0.001); shot(); d.pose(0.5, { walk: 1 }); lids(0.001); shot(); d.pose(0, { happy: 0.8, mouth: 0.8, up: 0.3 }); lids(0.001); shot(); d.pose(0, { up: 0.1 }); lids(1); shot(); d.mesh.geometry.dispose(); d.mesh.skeleton.dispose(); return out;
}
/** two animals in one: `f` builds it for every page (a step to the left or right, full of joy, eyes shut) */
interface Page { step: number; joy: number; shut: boolean }
const both = (f: (q: Mold, p: Page) => void) => () => ([[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1]].map(([step, joy, shut]) => { const q = new Mold(); f(q, { step, joy, shut: !!shut }); return q.geo(); }));
const look = (q: Mold, x: number, y: number, z: number, r: number, c: number, p: Page) => { for (const s of [-1, 1]) if (p.shut) q.ball(r * 1.04, c, s * x, y, z, { seg: 14 }).tor(r * 0.62, r * 0.12, 0x2a2030, s * x, y - r * 0.1, z + r * 0.84, { arc: PI, n: 10 }); else q.ball(r, 0xffffff, s * x, y, z, { seg: 14 }).ball(r * 0.6, 0x1b1430, s * x * 0.96, y, z + r * 0.62, { seg: 12 }).ball(r * 0.22, 0xffffff, s * x * 0.96 + r * 0.22, y + r * 0.26, z + r * 1.12, { g: 1, seg: 7 }); };
const mouth = (q: Mold, y: number, z: number, w: number, p: Page) => { if (p.joy) q.ball(w, 0x7a1a3a, 0, y - w * 0.2, z - w * 0.25, { sy: 0.75, sz: 0.5, seg: 12 }).ball(w * 0.6, 0xff7a9a, 0, y - w * 0.5, z - w * 0.05, { sy: 0.5, sz: 0.4, seg: 9 }); else q.tor(w, w * 0.14, 0x4a2030, 0, y, z, { arc: PI, rz: PI, rx: -0.2, n: 14 }); };
const feet = (q: Mold, c: number, x: number, r: number, p: Page) => { for (const s of [-1, 1]) q.ball(r, c, s * x, r * 0.5 + (p.step * s > 0 ? 0.14 : 0), 0.12 + p.step * s * 0.16, { sy: 0.5, sz: 1.6, seg: 12 }); };
const frunny = both((q, p) => { const C = 0x6fd05a, L = 0xe8f8c0; q.ball(0.5, C, 0, 0.62, 0, { sy: 0.95, seg: 22 }).ball(0.38, L, 0, 0.5, 0.17, { seg: 16 }); feet(q, 0x4fae42, 0.27, 0.17, p); for (const s of [-1, 1]) { q.ball(0.22, C, s * 0.25, 1.04, 0.16, { seg: 14 }); const a = s * (0.16 + p.joy * 0.35 + Math.abs(p.step) * 0.12); q.ball(0.16, C, s * 0.2 + Math.sin(a) * 0.42, 1.2 + Math.cos(a) * 0.4, -0.12, { sy: 3.0, sz: 0.6, rz: -a, seg: 12 }).ball(0.1, 0xffb3d1, s * 0.2 + Math.sin(a) * 0.42, 1.2 + Math.cos(a) * 0.4, -0.05, { sy: 3.2, sz: 0.5, rz: -a, seg: 10 }).ball(0.11, C, s * (0.5 + p.joy * 0.06), 0.6 + p.joy * 0.32, 0.14, { sy: 1.4, rz: s * (0.6 + p.joy * 1.6), seg: 10 }).ball(0.07, 0xff9ecb, s * 0.36, 0.72, 0.38, { sz: 0.45, seg: 8 }); } look(q, 0.25, 1.08, 0.27, 0.155, 0x5fbf4c, p); mouth(q, 0.68, 0.49, 0.17, p); q.ball(0.17, 0xf4f4ff, 0, 0.42, -0.5, { seg: 10 }); });
const kittyfly = both((q, p) => { const C = 0xffa94a, D = 0xe67a24, L = 0xfff0d6; q.ball(0.42, C, 0, 0.5, 0, { sy: 0.95, seg: 20 }).ball(0.3, L, 0, 0.42, 0.17, { seg: 14 }).ball(0.44, C, 0, 1.06, 0.06, { sy: 0.9, seg: 22 }); feet(q, L, 0.22, 0.13, p); const w = [0.35, 0.95, -0.25, 0.7, 0.35][p.joy ? 3 : p.step > 0 ? 1 : p.step < 0 ? 2 : 0]; for (const s of [-1, 1]) { q.cone(0.17, 0.34, C, s * 0.27, 1.5, 0.04, { rz: -s * 0.25, seg: 10 }).cone(0.1, 0.22, 0xffb3d1, s * 0.27, 1.48, 0.1, { rz: -s * 0.25, seg: 8 }); for (let i = 0; i < 2; i++) q.box(0.3, 0.018, 0.018, 0xffffff, s * 0.46, 0.98 - i * 0.09, 0.36, { rz: s * (0.1 - i * 0.2), ry: s * 0.4 }).box(0.03, 0.14, 0.05, D, s * 0.1 * i, 1.41 - i * 0.01, 0.22, { rx: -0.6 });
    q.at(s * 0.12, 0.74, -0.3, s * w, 1, () => { q.ball(0.46, 0x6fb4ff, s * 0.48, 0.34, 0, { sz: 0.09, sy: 0.85, rz: s * 0.5, seg: 16, g: 0.35 }).ball(0.3, 0xffe14d, s * 0.5, 0.36, 0, { sz: 0.16, sy: 0.85, rz: s * 0.5, seg: 14, g: 0.5 }).ball(0.32, 0xff7ad0, s * 0.4, -0.2, 0, { sz: 0.1, sy: 0.85, rz: -s * 0.5, seg: 14, g: 0.35 }).ball(0.15, 0xffffff, s * 0.42, -0.2, 0, { sz: 0.24, seg: 10, g: 0.5 }); }); q.ball(0.06, 0xff8ab0, s * 0.29, 0.96, 0.38, { sz: 0.45, seg: 8 }).tube([[s * 0.06, 1.42, 0.12], [s * 0.12, 1.66, 0.2], [s * 0.2, 1.78, 0.26]], 0.018, 0x4a3020, { n: 8 }).ball(0.05, 0xff7ad0, s * 0.2, 1.79, 0.26, { g: 1 }); } look(q, 0.17, 1.12, 0.38, 0.125, D, p); q.ball(0.045, 0xff6a8a, 0, 1.0, 0.49); mouth(q, 0.95, 0.47, 0.075, p); q.tube([[0, 0.3, -0.36], [0.1, 0.4, -0.66], [0.3, 0.75, -0.7], [0.24, 0.98, -0.62]], 0.065, C, { n: 14, seg: 8 }); });
const elephish = both((q, p) => { const C = 0x7fa4e0, D = 0x5f86c8, L = 0xffc46a; q.ball(0.46, C, 0, 0.56, -0.04, { sz: 1.2, seg: 22 }).ball(0.34, 0xdfeaff, 0, 0.46, 0.1, { sz: 1.15, seg: 16 }).ball(0.42, C, 0, 0.94, 0.32, { seg: 22 }); feet(q, D, 0.24, 0.15, p); for (let i = 0; i < 12; i++) q.tor(0.09, 0.02, D, Math.sin(i * 1.1) * 0.36, 0.62 + (i % 3) * 0.12, -0.2 - (i % 4) * 0.1, { arc: PI, rz: PI, ry: Math.sin(i * 1.1) * 1.2 + PI, n: 8 }); const wag = p.step * 0.5; q.at(0, 0.6, -0.52, wag, 1, () => { q.ball(0.18, C, 0, 0, -0.1, { sz: 1.5, seg: 12 }); for (const s of [-1, 1]) q.ball(0.24, L, 0, s * 0.18, -0.42, { sx: 0.25, sz: 1.3, rx: s * 0.6, seg: 12 }); }); q.cone(0.2, 0.42, L, 0, 1.12, -0.16, { rx: -0.5, sx: 0.35, seg: 10 });
  for (const s of [-1, 1]) { const f = s * (0.35 + p.joy * 0.5); q.at(s * 0.32, 1.02, 0.2, -f, 1, () => { q.ball(0.34, C, s * 0.3, 0, 0, { sz: 0.18, sy: 1.1, seg: 16 }).ball(0.25, 0xffb3d1, s * 0.31, -0.01, 0.035, { sz: 0.18, sy: 1.1, seg: 14 }); }); q.ball(0.07, 0xff9ecb, s * 0.27, 0.82, 0.62, { sz: 0.45, seg: 8 }).ball(0.12, L, s * 0.46, 0.46, 0.16, { sx: 1.6, sy: 0.4, sz: 0.8, rz: -s * 0.5, seg: 10 }); } q.tube(p.joy ? [[0, 0.86, 0.68], [0, 0.78, 0.98], [0, 1.0, 1.2], [0, 1.32, 1.14]] : [[0, 0.86, 0.68], [0, 0.68, 0.92], [0, 0.42, 0.98], [0.02, 0.3, 1.14]], 0.1, C, { n: 18, seg: 10 }); if (p.joy) for (let i = 0; i < 5; i++) q.ball(0.055, 0xbfe8ff, Math.sin(i * 1.3) * 0.16, 1.5 + (i % 3) * 0.13, 1.14 + Math.cos(i * 1.3) * 0.14, { g: 0.6, seg: 8 }); look(q, 0.17, 1.03, 0.62, 0.12, D, p); });
const bongo = both((q, p) => { const C = 0x7fd36a, W = 0x8a4a2a, S = 0xffe9c4, R = 0xff5c5c; q.cyl(0.5, 0.42, 0.52, R, 0, 0.62, -0.06, { seg: 26 }).cyl(0.53, 0.53, 0.09, W, 0, 0.88, -0.06, { seg: 26 }).cyl(0.45, 0.45, 0.09, W, 0, 0.36, -0.06, { seg: 26 }).cyl(0.47, 0.47, 0.05, S, 0, 0.94 + p.joy * 0.02, -0.06, { seg: 26 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, b = a + TAU / 16; q.tube([[Math.sin(a) * 0.52, 0.86, Math.cos(a) * 0.52 - 0.06], [Math.sin(b) * 0.47, 0.38, Math.cos(b) * 0.47 - 0.06], [Math.sin(b + TAU / 16) * 0.52, 0.86, Math.cos(b + TAU / 16) * 0.52 - 0.06]], 0.018, 0xffe14d, { n: 10, seg: 5 }); } feet(q, C, 0.28, 0.16, p); q.ball(0.13, C, 0, 0.36, -0.52, { sz: 1.5, seg: 10 });
  const up = p.joy * 0.12; q.ball(0.16, C, 0, 0.66, 0.42, { seg: 12 }).ball(0.36, C, 0, 0.98 + up, 0.56, { sy: 0.92, seg: 20 }); for (const s of [-1, 1]) { q.ball(0.06, 0xff9ecb, s * 0.25, 0.88 + up, 0.82, { sz: 0.45, seg: 8 }); const h = p.joy ? 0.42 : p.step * s > 0 ? 0.26 : 0; q.ball(0.11, C, s * 0.52, 0.62 + h * 0.6, 0.16, { sy: 1.4, rz: s * (0.5 + h * 2), seg: 10 }).cyl(0.026, 0.026, 0.5, 0xe0b070, s * 0.62, 0.9 + h, 0.1, { rz: s * (0.3 - h), seg: 7 }).ball(0.075, 0xffe14d, s * (0.68 - h * 0.5), 1.16 + h, 0.1, { seg: 9 }); } look(q, 0.155, 1.06 + up, 0.83, 0.115, 0x5fae4c, p); mouth(q, 0.88 + up, 0.89, 0.1, p); });
const toot = both((q, p) => { const C = 0xffd84a, B = 0xffa42e; q.ball(0.46, C, 0, 0.56, 0, { sy: 0.98, seg: 22 }).ball(0.34, 0xfff2b8, 0, 0.46, 0.18, { seg: 16 }).ball(0.36, C, 0, 1.06, 0.06, { seg: 20 }); for (const s of [-1, 1]) q.ball(0.12, 0xff8a3c, s * 0.18, 0.08 + (p.step * s > 0 ? 0.14 : 0), 0.14 + p.step * s * 0.16, { sy: 0.45, sz: 1.7, seg: 10 }).ball(0.19, B, s * 0.44, 0.62 + p.joy * 0.14, -0.02, { sx: 0.45, sy: 1.15, sz: 1.25, rz: s * (0.35 + p.joy * 1.2 + Math.abs(p.step) * 0.25), seg: 12 }).ball(0.06, 0xff8a9a, s * 0.25, 0.96, 0.33, { sz: 0.45, seg: 8 }); for (let i = 0; i < 3; i++) q.ball(0.07, B, (i - 1) * 0.09, 1.45 + (i === 1 ? 0.05 : 0), 0.02, { sy: 1.9, rz: -(i - 1) * 0.5, seg: 8 }); q.ball(0.13, B, 0, 0.56, -0.46, { sy: 1.4, sz: 0.7, rx: -0.5 });
  const G = 0xf2b01e, k = 1 + p.joy * 0.25, y = 0.98, u = p.joy * 0.3; q.at(0, y, 0.36, 0, 1, () => { q.cyl(0.055, 0.06, 0.34, G, 0, 0, 0.15, { rx: PI / 2, seg: 12, g: 0.15 }).cyl(0.24 * k, 0.06, 0.26, G, 0, 0, 0.42, { rx: PI / 2, seg: 20, g: 0.15 }).tor(0.24 * k, 0.03, 0xffe08a, 0, 0, 0.55, { n: 22, g: 0.3 }).ball(0.2 * k, 0x7a4a10, 0, 0, 0.54, { sz: 0.12, seg: 16 }).tor(0.1, 0.028, G, 0, -0.1, 0.17, { ry: PI / 2, n: 18, g: 0.15 }); for (let i = 0; i < 3; i++) q.cyl(0.022, 0.022, 0.09, 0xff5c8a, 0, 0.09, 0.09 + i * 0.07, { seg: 7 }); }, { rx: -u }); if (p.joy) for (let i = 0; i < 2; i++) { const x = 0.16 - i * 0.36, yy = 1.5 + i * 0.22; q.ball(0.07, [0xff6ab8, 0x5ce1ff][i], x, yy, 1.0, { sx: 1.25, sy: 0.85, g: 0.9, seg: 9 }).cyl(0.016, 0.016, 0.28, [0xff6ab8, 0x5ce1ff][i], x + 0.075, yy + 0.14, 1.0, { g: 0.9, seg: 6 }); } look(q, 0.15, 1.17, 0.33, 0.115, B, p); });
const jingle = both((q, p) => { const C = 0xffc93a, D = 0xe59a1c, K = 0xf4efff, V2 = 0xa98bf0; const t = p.step * 0.14; q.at(0, 0, 0, 0, 1, () => { q.spin([[0.02, 0.98], [0.2, 0.97], [0.31, 0.86], [0.36, 0.62], [0.42, 0.42], [0.56, 0.26], [0.58, 0.2], [0.5, 0.2], [0.02, 0.24]].reverse(), C, 0, 0, 0, { g: 0.14 }).tor(0.565, 0.035, D, 0, 0.23, 0, { rx: PI / 2, n: 30, g: 0.1 }).tor(0.385, 0.022, D, 0, 0.56, 0, { rx: PI / 2, n: 26, g: 0.1 }); }, { rz: t }); q.ball(0.15, 0xd05a8a, Math.sin(-t * 3) * 0.3, 0.13, 0.03, { seg: 12 }); feet(q, K, 0.24, 0.12, p);
  q.ball(0.4, K, 0, 1.24, 0.03, { sy: 0.9, seg: 22 }); for (const s of [-1, 1]) { q.cone(0.16, 0.34, K, s * 0.25, 1.64, 0, { rz: -s * 0.25, seg: 10 }).cone(0.095, 0.22, 0xff9fc8, s * 0.25, 1.62, 0.06, { rz: -s * 0.25, seg: 8 }).ball(0.06, 0xff9ecb, s * 0.27, 1.13, 0.33, { sz: 0.45, seg: 8 }).ball(0.1, K, s * 0.44, 0.72 + p.joy * 0.28, 0.14, { sy: 1.5, rz: s * (0.7 + p.joy * 1.7), seg: 10 }); for (let i = 0; i < 2; i++) q.box(0.28, 0.016, 0.016, V2, s * 0.44, 1.15 - i * 0.085, 0.31, { rz: s * (0.1 - i * 0.2), ry: s * 0.4 }).ball(0.05, V2, s * (0.1 + i * 0.1), 1.58 - i * 0.05, 0.12, { sx: 0.5, sy: 1.6, sz: 0.6 }); }
  q.tor(0.27, 0.05, 0xff4f7a, 0, 0.95, 0.03, { rx: PI / 2, n: 22 }).ball(0.085, 0xffe14d, 0, 0.88, 0.32, { g: 0.5, seg: 12 }).ball(0.04, 0xff8aa8, 0, 1.18, 0.42); q.tube([[0, 0.4, -0.44], [0.1, 0.5, -0.7], [0.28, 0.82, -0.72], [0.2, 1.04, -0.62]], 0.06, K, { n: 14, seg: 8 }).ball(0.08, V2, 0.2, 1.06, -0.62); look(q, 0.16, 1.28, 0.34, 0.12, V2, p); mouth(q, 1.13, 0.41, 0.07, p); });
export const BABIES: Record<MissionId, Baby[]> = {
  lights: [
    { id: 'glim', name: 'Glim', blurb: 'A lamp that never goes out', color: '#ffd23f', face: '💡', spec: { color: 0x4b4fc4, shape: 'egg', eyes: 2, iris: 0xffb01f, top: 'none', gloss: true, tail: 'dino', teeth: 'one', size: 0.62 }, wear: (q, t) => { q.ball(0.34, 0xfff0a8, 0, t + 0.36, 0, { g: 1.3, seg: 14 }).cyl(0.16, 0.19, 0.2, 0xaab2c4, 0, t + 0.04, 0, { seg: 12 }).tor(0.18, 0.03, 0x7c869c, 0, t + 0.06, 0, { rx: PI / 2 }); } },
    { id: 'moony', name: 'Moony', blurb: 'Sleeps all day, dances all night', color: '#9fc3ff', face: '🌙', spec: { color: 0x9fc3ff, shape: 'round', eyes: 1, iris: 0x5a4bd6, top: 'none', pattern: 'spots', patColor: 0xffffff, tail: 'fluff', teeth: 'under', size: 0.62 }, wear: (q, t) => { q.tor(0.32, 0.11, 0xfff3b0, 0.08, t + 0.34, 0, { arc: PI * 1.25, rz: PI * 0.42, n: 18, g: 1.2 }).ball(0.08, 0xffffff, 0.12, t + 0.36, 0, { g: 1.4 }); } },
    { id: 'zappy', name: 'Zappy', blurb: 'Tickles like electricity', color: '#ff8ad8', face: '⚡', spec: { color: 0xff8ad8, shape: 'bean', eyes: 3, iris: 0x2b7de9, top: 'none', pattern: 'stripes', patColor: 0xffc6ee, tail: 'cone', teeth: 'fang', size: 0.62 }, wear: (q, t) => { q.slab(bolt, 0.12, 0xffe14d, 0, t + 0.4, -0.06, { g: 1.2 }); for (const s of [-1, 1]) q.slab(bolt.map(([x, y]) => [x * 0.55 * s, y * 0.55]), 0.1, 0xffe14d, s * 0.42, t + 0.12, -0.05, { rz: s * -0.7, g: 1.2 }); } },
  ],
  tooth: [
    { id: 'nibbles', name: 'Nibbles', blurb: 'A tiny T. rex with a big smile', color: '#7bdc9a', face: '🦖', make: () => dino({ kind: 'rex', body: 0x5fd08a, belly: 0xfff3c8, mark: 0x2f9a6a, accent: 0xff8ac0, eye: 0xff9a2a, size: 0.235, pattern: 'stripes', cute: 1.45 }) },
    { id: 'tulip', name: 'Tulip', blurb: 'Three horns and very soft', color: '#c79bff', face: '🌷', make: () => dino({ kind: 'trike', body: 0xb98af5, belly: 0xfff0fa, mark: 0xff9ad0, accent: 0xffd23f, eye: 0x3f9a6a, size: 0.4, pattern: 'spots', cute: 1.45, bow: 0xff5ca8 }) },
    { id: 'loopy', name: 'Loopy', blurb: 'So long! Hugs you two times', color: '#ffb35c', face: '🦕', make: () => dino({ kind: 'long', body: 0xffa94a, belly: 0xfff3cf, mark: 0xf0702a, accent: 0x5cc8ff, eye: 0x5a3fb0, size: 0.158, pattern: 'spots', cute: 2.3 }) },
  ],
  mixup: [
    { id: 'frunny', name: 'Frunny', blurb: 'Half frog, half bunny. All hop!', color: '#8fe07a', face: '🐸', make: frunny },
    { id: 'kittyfly', name: 'Kittyfly', blurb: 'A kitty with butterfly wings', color: '#ffb866', face: '🦋', make: kittyfly },
    { id: 'elephish', name: 'Elephish', blurb: 'Elephant in front, fish behind', color: '#9fc0ff', face: '🐘', make: elephish },
  ],
  songs: [
    { id: 'bongo', name: 'Bongo', blurb: 'A turtle with a drum on its back', color: '#8fe07a', face: '🥁', make: bongo },
    { id: 'toot', name: 'Toot', blurb: 'A chick with a trumpet nose', color: '#ffdf5c', face: '🎺', make: toot },
    { id: 'jingle', name: 'Jingle', blurb: 'A kitty in a golden bell', color: '#cdb8ff', face: '🔔', make: jingle },
  ],
};
const ALL = () => Object.values(BABIES).flat();
export const babyOf = (id: string) => ALL().find((b) => b.id === id);

const POSES: Record<string, unknown>[] = [{ emo: 'happy' }, { emo: 'happy', step: PI / 2, hop: 0.05, walk: 3 }, { emo: 'happy', step: PI * 1.5, hop: 0.05, walk: 3 }, { emo: 'laugh', cheer: 1 }, { emo: 'happy', eyesClosed: true }];
const shapes = new Map<string, THREE.BufferGeometry[]>();
/** the five pages of one baby's flip book */
export function pages(b: Baby) {
  const old = shapes.get(b.id); if (old) return old; if (b.make) { const l = b.make(); for (const g of l) if (!g.attributes.aG) g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); shapes.set(b.id, l); return l; } const m = makeMonster(b.spec), top = m.top as number, q = new Mold(); b.wear?.(q, top); const hat = b.wear ? q.geo() : null;
  const l = POSES.map((p) => { poseMonster(m, 0.4, p); m.g.updateMatrixWorld(true); const g = bakeObject(m.g).toNonIndexed(); g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!hat) return g; const h = hat.clone().applyMatrix4((m.inner as THREE.Object3D).matrixWorld), r = mergeGeometries([g, h])!; g.dispose(); h.dispose(); return r; });
  hat?.dispose(); shapes.set(b.id, l); return l;
}

interface Walker { b: Baby; g: THREE.Mesh; geo: THREE.BufferGeometry[]; p: THREE.Vector3; yaw: number; v: number; ph: number; y: number; t: number; /** what it does for fun */ fun: 'jump' | 'spin' | 'roll' | 'dance' | null; ft: number; next: number }
export interface ParadeTools { sp: Sparkles; ground(x: number, z: number): number; free(x: number, z: number): boolean }
const SIZE = 0.66;
export class Parade {
  readonly group = new THREE.Group(); private l: Walker[] = []; private t = 0; private wasOut = false; private n = 0; /** they wait (a small room, a car) */ away = false; /** everybody dances */ party = 0;
  constructor(private parent: THREE.Object3D, private k: ParadeTools) { this.group.name = 'parade'; parent.add(this.group); }
  get count() { return this.l.length; }
  get at() { return this.l.map((w) => w.p); }
  set(ids: string[]) { for (const w of this.l) w.g.removeFromParent(); this.l = []; for (const id of ids) this.add(id); this.wasOut = false; }
  add(id: string, at?: THREE.Vector3) {
    const b = babyOf(id); if (!b || this.l.some((w) => w.b.id === id)) return; const geo = pages(b), g = new THREE.Mesh(geo[0], decoMat()); g.castShadow = g.receiveShadow = true; g.userData.noCollide = true; g.scale.setScalar(SIZE); this.group.add(g);
    this.l.push({ b, g, geo, p: at?.clone() ?? new THREE.Vector3(0, -99, 0), yaw: 0, v: 0, ph: this.l.length * 1.3, y: 0, t: Math.random() * 9, fun: null, ft: 0, next: 4 + Math.random() * 8 });
  }
  moveTo(parent: THREE.Object3D) { if (parent !== this.parent) { this.parent = parent; parent.add(this.group); this.wasOut = false; } }
  update(dt: number, kid: { position: THREE.Vector3; facing: number }, cam: THREE.Vector3, flat: boolean) {
    this.t += dt; this.n++; const out = !this.away && this.l.length > 0; this.group.visible = out; if (!out) { this.wasOut = false; return; } if (this.party > 0) this.party -= dt;
    const p = kid.position, f = kid.facing, sx = Math.cos(f), sz = -Math.sin(f), bx = -Math.sin(f), bz = -Math.cos(f), fresh = !this.wasOut; this.wasOut = true;
    this.l.forEach((w, i) => {
      w.t += dt; const s = i % 2 ? 1 : -1, k = i >> 1, side = s * (1.75 + k * 0.62), back = 1.5 + k * 0.62; let x = p.x + sx * side + bx * back, z = p.z + sz * side + bz * back; if (!flat && !this.k.free(x, z)) { x = p.x + bx * (1.6 + i * 0.55) + sx * s * 0.35; z = p.z + bz * (1.6 + i * 0.55) + sz * s * 0.35; }
      const dx = x - w.p.x, dz = z - w.p.z, d = Math.hypot(dx, dz); if (fresh || d > 22 || Math.abs(w.p.y - p.y) > 7) { w.p.set(x, p.y, z); w.v = 0; } else { const want = d > 0.35 ? Math.min(d * 3, 13) : 0; w.v += (want - w.v) * Math.min(1, dt * 9); if (w.v > 0.2 && d > 0.05) { const q = Math.min(d, w.v * dt); w.p.x += (dx / d) * q; w.p.z += (dz / d) * q; } }
      const go = w.v > 0.6, face = go ? Math.atan2(dx, dz) : Math.atan2(p.x - w.p.x, p.z - w.p.z); w.yaw += Math.atan2(Math.sin(face - w.yaw), Math.cos(face - w.yaw)) * Math.min(1, dt * 9);
      if (flat) w.y = p.y; else if ((this.n + i) % 3 === 0 || fresh) { const y = this.k.ground(w.p.x, w.p.z); w.y = Math.abs(y - p.y) < 3 ? y : p.y; } w.p.y += (w.y - w.p.y) * (fresh ? 1 : Math.min(1, dt * 14));
      let hop = 0, page = 0, roll = 0, spin = 0, sq = 1 + Math.sin(w.t * 3 + i) * 0.025;
      if (go) { w.ph += dt * (6 + w.v * 0.9); hop = Math.abs(Math.sin(w.ph)) * 0.3; page = Math.sin(w.ph) > 0 ? 1 : 2; sq = 0.92 + hop * 0.45; w.fun = null; w.next = Math.max(w.next, 1.5); }
      else if (this.party > 0) { hop = Math.abs(Math.sin(this.t * 7 + i)) * 0.55; page = 3; spin = Math.sin(this.t * 3.5 + i) * 0.7; }
      else { w.next -= dt; if (!w.fun && w.next <= 0) { w.fun = (['jump', 'spin', 'roll', 'dance'] as const)[(Math.random() * 4) | 0]; w.ft = 0; } if (w.fun) { w.ft += dt; const u = w.ft / (w.fun === 'dance' ? 2.4 : 1.1); if (u >= 1) { w.fun = null; w.next = 5 + Math.random() * 11; } else { page = 3; if (w.fun === 'jump') hop = Math.abs(Math.sin(u * PI * 2)) * 0.9; else if (w.fun === 'spin') { spin = u * TAU * 2; hop = Math.sin(u * PI) * 0.3; } else if (w.fun === 'roll') { roll = u * TAU; hop = Math.sin(u * PI) * 0.8; } else { hop = Math.abs(Math.sin(w.t * 8)) * 0.25; spin = Math.sin(w.t * 4) * 0.8; } } } else if ((w.t + i * 1.7) % 3.9 < 0.14) page = 4; }
      const g = w.g; if (g.geometry !== w.geo[page]) g.geometry = w.geo[page]; g.position.set(w.p.x, w.p.y + hop, w.p.z); g.rotation.set(0, w.yaw + spin, 0); if (roll) { g.rotation.order = 'YXZ'; g.rotation.x = roll; g.position.y += Math.sin(roll / 2) * 0.5; } g.scale.set(SIZE * (2 - sq), SIZE * sq, SIZE * (2 - sq));
      // never between the camera and the child
      const vx = p.x - cam.x, vz = p.z - cam.z, l = vx * vx + vz * vz, u = ((w.p.x - cam.x) * vx + (w.p.z - cam.z) * vz) / (l || 1); g.visible = !(u > -0.3 && u < 0.45 && Math.hypot(w.p.x - cam.x - vx * u, w.p.z - cam.z - vz * u) < 0.8 && cam.y - w.p.y < 3.4);
    });
  }
}
