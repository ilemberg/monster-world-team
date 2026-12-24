// The whole world dresses up: every lamp post, door, tree, street corner and special place wears
// the month's decorations, the monsters wear its hats and something funny flies over the town. All
// twelve sets are made once while the game loads. Each kind of thing is one instanced mesh that
// changes its shape when the month changes: the old things shrink away and the new ones pop up.
import * as THREE from 'three';
import { SMALL } from '../../engine/cull';
import type { R } from '../../engine/physics';
import { SOFT } from '../../engine/thin';
import type { Walker } from '../../actors/crowd';
import { MONTHS, type FestId } from './months';
import { BLINK, BOB, COLORS, FLAME, Mold, PI, SKY, SWING, TAU, apple, balloon, candle, clover, corn, drop, egg, face, flower, ghost, gift, heart, lantern, motif, pine, pumpkin, rocket, snowman, star, turkey } from './shapes';

type World = InstanceType<R['World']>;
export type Slot = 'lamp' | 'door' | 'gar' | 'tree' | 'spotA' | 'spotB' | 'stand' | 'flyer';
export interface Site { x: number; y: number; z: number; ry: number; s: number; sx?: number }
const MAX: Record<Slot, [number, number]> = { lamp: [80, 110], door: [50, 80], gar: [30, 150], tree: [70, 95], spotA: [36, 95], spotB: [36, 95], stand: [8, 260], flyer: [5, 9999] };

// ---------- what each thing looks like ----------
function lampG(f: FestId) {
  const d = new Mold(), [a, b, c] = COLORS[f]; d.q = 0.7;
  for (let s = 0; s < 2; s++) { const p: number[][] = []; for (let i = 0; i <= 26; i++) { const u = i / 26, w = u * TAU * 3.5 + s * PI, r = 0.19 - u * 0.05; p.push([Math.cos(w) * r, 0.9 + u * 4.7, Math.sin(w) * r]); } d.tube(p, 0.055, s ? b : a, { n: 60, seg: 4 }); }
  if (f === 'winter' || f === 'thanks' || f === 'apples') d.tor(0.42, 0.11, COLORS[f][3], 0, 4.55, 0.2, { seg: 6, n: 14 });
  for (const s of [-1, 1]) { d.ball(0.2, c, s * 0.24, 4.0, 0.22, { sx: 1.3, sy: 0.8, sz: 0.5, rz: s * 0.35, seg: 8 }); d.box(0.13, 0.6, 0.04, c, s * 0.14, 3.62, 0.22, { rz: s * 0.25 }); } d.ball(0.1, c, 0, 4.0, 0.26, { seg: 7 });
  motif(d, f, 0, 0, 4.72, 0.3, 1.1); motif(d, f, 1, 1.7, 5.75, 0, 1.15, { mv: SWING }); d.cyl(0.012, 0.012, 0.5, 0xffffff, 1.7, 6.6, 0, { seg: 3 });
  return d.geo();
}
/** round the frame of a street door (2.1 wide, 3 high), a wreath on it and two things beside it */
function doorG(f: FestId) {
  const d = new Mold(), [a, b, c, w] = COLORS[f], p: number[][] = []; d.q = 0.75;
  for (let i = 0; i <= 10; i++) p.push([-1.52, 0.1 + i * 0.335, 0.66]); for (let i = 1; i < 10; i++) p.push([-1.52 + i * 0.304, 3.5 + Math.sin((i / 10) * PI) * 0.2, 0.66]); for (let i = 10; i >= 0; i--) p.push([1.52, 0.1 + i * 0.335, 0.66]);
  d.tube(p, 0.11, w, { n: 60, seg: 5 }); p.forEach((q, i) => { if (i % 3 === 1) d.ball(0.11, [a, b, c][(i / 3 | 0) % 3], q[0], q[1], q[2] + 0.07, { g: 1.1, mv: BLINK, seg: 6 }); }); motif(d, f, 0, 0, 3.86, 0.74, 0.95);
  d.tor(0.42, 0.13, w, 0, 2.1, 0.24, { seg: 6, n: 16 }); for (let i = 0; i < 8; i++) { const q = (i / 8) * TAU; d.ball(0.09, i % 2 ? a : c, Math.cos(q) * 0.42, 2.1 + Math.sin(q) * 0.42, 0.36, { seg: 6 }); } motif(d, f, 2, 0, 2.1, 0.32, 0.55);
  for (const s of [-1, 1]) sideThing(d, f, s * 1.75, 1.3, s > 0 ? 0 : 1, -s * 0.3);
  return d.geo();
}
/** knee high, for beside a door */
function sideThing(d: Mold, f: FestId, x: number, z: number, i: number, ry: number) {
  if (f === 'newyear') { d.cyl(0.16, 0.2, 0.35, 0x7a5cff, x, 0.18, z); balloon(d, x, 1.5, z, 0.28, SKY[i], 0.8); balloon(d, x + 0.22, 1.2, z + 0.1, 0.22, SKY[i + 2], 0.6); }
  else if (f === 'hearts') { d.cyl(0.24, 0.18, 0.4, 0xffc0da, x, 0.2, z); for (const [q, h, e] of [[0, 1.0, 0], [-0.2, 0.75, 0.05], [0.2, 0.8, 0.06]]) { d.cyl(0.015, 0.015, h, 0x3f9e44, x + q, 0.35 + h / 2 - 0.1, z + e, { seg: 4 }); heart(d, x + q, 0.35 + h - 0.05, z + e, 0.36, i ? 0xe0304a : 0xff6fa8, { g: 0.4 }); } }
  else if (f === 'lucky') { d.spin([[0.001, 0], [0.22, 0.02], [0.32, 0.2], [0.24, 0.42], [0.28, 0.46]], 0x2a2f3a, x, 0.02, z); for (let k = 0; k < 7; k++) d.ball(0.08, 0xffd23f, x + Math.cos(k * 1.05) * 0.14 * (k ? 1 : 0), 0.47 + (k ? 0 : 0.07), z + Math.sin(k * 1.05) * 0.14 * (k ? 1 : 0), { seg: 6, g: 0.5 }); }
  else if (f === 'eggs') { d.cyl(0.32, 0.22, 0.26, 0xd9a25a, x, 0.13, z, { seg: 12 }).tor(0.31, 0.045, 0xb9824a, x, 0.26, z, { rx: PI / 2 }); for (let k = 0; k < 3; k++) egg(d, x + Math.cos(k * 2.1 + i) * 0.13, 0.2, z + Math.sin(k * 2.1 + i) * 0.13, 0.17, k + i * 3); }
  else if (f === 'flowers') { d.cyl(0.26, 0.19, 0.36, 0xd98a5a, x, 0.18, z); for (let k = 0; k < 4; k++) d.at(x + Math.cos(k * 1.6) * 0.12, 0.3, z + Math.sin(k * 1.6) * 0.12, ry, 0.42, () => flower(d, 0, 0, 0, 1, [0xff6b9d, 0xffa53c, 0xb388ff, 0x5cc8ff][(k + i) % 4], { stem: 1.0 + (k % 2) * 0.5, n: 6 })); }
  else if (f === 'splash') { d.cyl(0.32, 0.26, 0.42, i ? 0xff8a3c : 0x3d9bff, x, 0.21, z, { seg: 14 }); for (let k = 0; k < 5; k++) d.ball(0.12, SKY[(k + i) % 6], x + Math.cos(k * 1.26) * 0.16, 0.44, z + Math.sin(k * 1.26) * 0.16, { seg: 8 }); }
  else if (f === 'fireworks') { d.cyl(0.2, 0.24, 0.3, 0xffffff, x, 0.15, z); for (let k = 0; k < 3; k++) d.at(x + (k - 1) * 0.13, 0.25, z, 0, 0.55, () => rocket(d, 0, 0, 0, 1, k + i), { rz: (1 - k) * 0.15 }); }
  else if (f === 'lanterns') { lantern(d, x, 0.42, z, 0.34, i ? 0xffa53c : 0xff5a3c); lantern(d, x, 0.96, z, 0.22, 0xffd23f); }
  else if (f === 'apples') { d.box(0.56, 0.3, 0.46, 0xb9814f, x, 0.15, z, { ry }).box(0.58, 0.06, 0.48, 0x9c6436, x, 0.2, z, { ry }); for (let k = 0; k < 6; k++) apple(d, x + ((k % 3) - 1) * 0.16, 0.36, z + (k > 2 ? 0.09 : -0.09), 0.11, k % 3 ? 0xe0263a : 0x8bcf4a); }
  else if (f === 'halloween') pumpkin(d, x, 0, z, i ? 0.36 : 0.44, { face: true, ry });
  else if (f === 'thanks') { if (i) { pumpkin(d, x, 0, z, 0.32, { ry }); corn(d, x + 0.3, 0, z + 0.12, 0.6, { rz: -0.3 }); } else { d.box(0.62, 0.36, 0.4, 0xe6c35a, x, 0.18, z).box(0.64, 0.05, 0.42, 0xb5541c, x, 0.12, z).box(0.64, 0.05, 0.42, 0xb5541c, x, 0.26, z); pumpkin(d, x, 0.36, z, 0.2); } }
  else if (i) pine(d, x, 0, z, 1.35, { snow: true, bulbs: true, star: true }); else { gift(d, x, 0, z, 0.42, 0.34, 0xe0304a, 0xffffff, ry); gift(d, x + 0.04, 0.4, z, 0.28, 0.24, 0x2fa84a, 0xffe14d, ry + 0.5); }
}
/** across a street, 16.8 m: a rope with the month's things and lights on it (its middle and height are the origin) */
function garG(f: FestId) {
  const d = new Mold(); d.q = 0.62; const y = (u: number) => -1.5 * Math.sin(u * PI), p: number[][] = []; for (let i = 0; i <= 14; i++) p.push([(i / 14 - 0.5) * 16.8, y(i / 14), 0]);
  const [a, , , w] = COLORS[f]; d.tube(p, f === 'winter' || f === 'thanks' || f === 'apples' ? 0.11 : 0.04, w, { n: 28, seg: 5 });
  for (let i = 0; i < 9; i++) { const u = (i + 1) / 10, x = (u - 0.5) * 16.8, s = i === 4 ? 1.9 : 1.15 + (i % 2) * 0.15; d.cyl(0.012, 0.012, 0.3, w, x, y(u) - 0.15, 0, { seg: 3 }); motif(d, f, i === 4 ? 0 : i, x, y(u) - 0.3 - s * 0.5, 0, s, { mv: SWING }); }
  for (let i = 0; i < 26; i++) { const u = (i + 0.5) / 26; d.ball(0.07, i % 3 ? SKY[i % 6] : a, (u - 0.5) * 16.8, y(u) - 0.09, 0, { g: 1.6, mv: BLINK, seg: 6 }); }
  return d.geo();
}
/** hangs in a round tree crown of 2 m */
function treeG(f: FestId) {
  const d = new Mold(); d.q = 0.62; for (let i = 0; i < 11; i++) { const a = i * 2.4, h = 0.75 - (i / 10) * 1.75, r = Math.sqrt(Math.max(0.12, 1 - (h / 1.25) ** 2)) * 2.12, x = Math.cos(a) * r, z = Math.sin(a) * r; motif(d, f, f === 'apples' ? (i % 3 === 1 ? 1 : 0) : f === 'halloween' ? [1, 0, 1, 2][i % 4] : i, x, h, z, 0.78, { mv: SWING, ry: -a + PI / 2 }); }
  return d.geo();
}
/** things on street corners, about 1.5 m tall */
const SPOT: Record<FestId, [(d: Mold) => void, (d: Mold) => void]> = {
  newyear: [(d) => { d.cyl(0.6, 0.66, 0.3, 0x7a5cff, 0, 0.15, 0, { seg: 16 }); d.cyl(0.5, 0.5, 0.14, 0xfff6e0, 0, 1.15, 0.0, { rx: PI / 2, seg: 24 }).tor(0.5, 0.08, 0xffc928, 0, 1.15, 0, { n: 24 }).box(0.06, 0.34, 0.04, 0x1b1b2f, 0, 1.3, 0.09).box(0.06, 0.26, 0.04, 0xe0304a, -0.05, 1.25, 0.1, { rz: 0.25 }); for (let i = 0; i < 12; i++) d.ball(0.035, 0x7a5cff, Math.cos(i * PI / 6) * 0.4, 1.15 + Math.sin(i * PI / 6) * 0.4, 0.08, { seg: 5 }); d.box(0.26, 0.5, 0.2, 0x5a3fd0, 0, 0.5, 0); for (const s of [-1, 1]) balloon(d, s * 0.62, 1.9 + s * 0.15, -0.1, 0.26, s > 0 ? 0xff5ca8 : 0x3d8bff, 1.4); star(d, 0, 1.85, 0, 0.4, 0xffe14d, { g: 1 }); },
    (d) => { for (let i = 0; i < 3; i++) d.cone(0.34 - i * 0.05, 0.9 - i * 0.1, SKY[i * 2], (i - 1) * 0.55, 0.45, i === 1 ? 0.2 : 0, { seg: 14 }).ball(0.1, 0xffffff, (i - 1) * 0.55, 0.95 - i * 0.05, i === 1 ? 0.2 : 0, { seg: 7 }); for (let i = 0; i < 9; i++) d.ball(0.05, SKY[i % 6], Math.cos(i * 0.7) * 0.85, 0.05, Math.sin(i * 0.7) * 0.5, { seg: 5 }); }],
  hearts: [(d) => { d.cyl(0.5, 0.6, 0.3, 0xffffff, 0, 0.15, 0, { seg: 16 }); d.cyl(0.08, 0.08, 0.6, 0xe0304a, 0, 0.5, 0); heart(d, 0, 1.3, 0, 1.35, 0xff4d7a, { g: 0.4 }); d.at(0, 1.42, 0.24, 0, 1, () => face(d, 0, 0, 0.8)); }, (d) => { for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.32, h = 0.9 + (i % 2) * 0.35; d.cyl(0.035, 0.035, h, 0xffffff, x, h / 2, 0, { seg: 6 }); for (let k = 0; k < 3; k++) d.tor(0.22 - k * 0.075, 0.045, k % 2 ? 0xffffff : 0xff6fa8, x, h + 0.2, 0, { seg: 5, n: 14 }); } }],
  lucky: [(d) => { d.spin([[0.001, 0], [0.5, 0.05], [0.72, 0.45], [0.56, 0.9], [0.66, 0.98], [0.6, 1.02]], 0x2a2f3a, 0, 0.05, 0, { seg: 18 }); for (let i = 0; i < 22; i++) { const r = Math.sqrt(i / 22) * 0.55, a = i * 2.4; d.cyl(0.13, 0.13, 0.05, i % 3 ? 0xffd23f : 0xffb01c, Math.cos(a) * r, 1.2 - r * 0.35, Math.sin(a) * r, { rx: 0.5 * Math.sin(i * 3), rz: 0.5 * Math.cos(i * 2), seg: 9, g: 0.5 }); } }, (d) => { d.cyl(0.42, 0.42, 0.06, 0x1f8a3c, 0, 0.03, 0, { seg: 16 }); d.cyl(0.62, 0.62, 0.06, 0x2fa84a, 0, 0.5, 0, { seg: 18 }).cyl(0.4, 0.44, 0.62, 0x2fa84a, 0, 0.82, 0, { seg: 18 }).cyl(0.45, 0.46, 0.15, 0x1b1b2f, 0, 0.62, 0, { seg: 18 }).box(0.24, 0.2, 0.06, 0xffc928, 0, 0.62, 0.45); d.cyl(0.36, 0.4, 0.44, 0xffb07c, 0, 0.27, 0, { seg: 14 }); face(d, 0.36, 0.36, 0.55); clover(d, 0.4, 1.2, 0.2, 0.4); }],
  eggs: [(d) => { egg(d, 0, 0, 0, 0.82, 0); face(d, 0.95, 0.55, 0.85); d.cyl(0.6, 0.7, 0.16, 0x8bcf4a, 0, 0.06, 0, { seg: 14 }); }, (d) => { d.ball(0.4, 0xffffff, 0, 0.42, 0, { seg: 12, sy: 1.1 }).ball(0.3, 0xffffff, 0, 1.02, 0.08, { seg: 12 }); for (const s of [-1, 1]) d.ball(0.11, 0xffffff, s * 0.14, 1.52, 0.02, { sy: 3, sz: 0.5, rz: -s * 0.15, seg: 9 }).ball(0.06, 0xffb7d2, s * 0.14, 1.52, 0.06, { sy: 3.6, sz: 0.4, rz: -s * 0.15, seg: 7 }).ball(0.16, 0xffffff, s * 0.2, 0.1, 0.28, { sz: 1.5, sy: 0.7, seg: 8 }); face(d, 1.08, 0.31, 0.5, { mouth: 'teeth' }); egg(d, 0.62, 0, 0.2, 0.26, 1); egg(d, -0.6, 0, 0.15, 0.22, 4); }],
  flowers: [(d) => { d.cyl(0.5, 0.38, 0.55, 0xd98a5a, 0, 0.28, 0, { seg: 16 }).cyl(0.54, 0.54, 0.1, 0xb9683a, 0, 0.55, 0, { seg: 16 }); flower(d, 0, 0.5, 0, 1.0, 0xff6b9d, { stem: 1.1, face: true }); flower(d, -0.36, 0.5, 0.1, 0.5, 0xffa53c, { stem: 0.9 }); flower(d, 0.38, 0.5, 0.12, 0.5, 0xb388ff, { stem: 0.7 }); }, (d) => { d.ball(0.36, 0xffc928, 0, 0.85, 0, { sz: 1.4, seg: 12, mv: BOB }); for (let i = -1; i <= 1; i++) d.tor(0.34, 0.06, 0x2a2430, 0, 0.85, i * 0.2, { n: 14, mv: BOB }); for (const s of [-1, 1]) d.ball(0.3, 0xe8fbff, s * 0.36, 1.2, 0, { sy: 0.2, sz: 0.6, rz: s * 0.5, seg: 8, mv: BOB }); d.at(0, 0.9, 0.44, 0, 1, () => face(d, 0, 0, 0.55)); d.cyl(0.03, 0.03, 0.5, 0x3f9e44, 0, 0.25, 0); for (let i = 0; i < 5; i++) flower(d, Math.cos(i * 1.26) * 0.6, 0, Math.sin(i * 1.26) * 0.5, 0.34, [0xffffff, 0xff8fc0, 0xffe27a][i % 3], { stem: 0.8, n: 6 }); }],
  splash: [(d) => { d.cyl(0.8, 0.8, 0.26, 0xffc928, 0, 0.13, 0, { seg: 22 }).cyl(0.7, 0.7, 0.05, 0x5cc8ff, 0, 0.26, 0, { seg: 22, g: 0.3 }).tor(0.76, 0.11, 0xff5ca8, 0, 0.27, 0, { rx: PI / 2, n: 22 }); d.ball(0.24, 0xffd23f, 0.1, 0.42, 0, { sz: 1.2, seg: 11, mv: BOB }).ball(0.17, 0xffd23f, 0.1, 0.68, 0.18, { seg: 11, mv: BOB }).cone(0.07, 0.16, 0xff8a1c, 0.1, 0.66, 0.38, { rx: PI / 2, seg: 7, mv: BOB }); for (const s of [-1, 1]) d.ball(0.03, 0x1b1b2f, 0.1 + s * 0.07, 0.74, 0.32, { seg: 5, mv: BOB }); }, (d) => { d.cyl(0.4, 0.3, 0.6, 0x3d9bff, 0, 0.3, 0, { seg: 16 }).tor(0.4, 0.05, 0xffffff, 0, 0.6, 0, { rx: PI / 2 }); for (let i = 0; i < 10; i++) d.ball(0.15, SKY[i % 6], Math.cos(i * 2.4) * 0.24 * (i ? 1 : 0), 0.66 + (i < 4 ? 0.12 : 0), Math.sin(i * 2.4) * 0.24, { seg: 8 }); drop(d, 0.75, 0.42, 0, 0.7, 0x35c8ff); d.at(0.75, 0.4, 0.2, 0, 1, () => face(d, 0, 0, 0.42)); }],
  fireworks: [(d) => { d.box(1.2, 0.22, 0.7, 0xb9814f, 0, 0.3, 0); for (const s of [-1, 1]) d.cyl(0.22, 0.22, 0.1, 0xe0304a, s * 0.5, 0.22, 0.4, { rx: PI / 2, seg: 12 }).cyl(0.22, 0.22, 0.1, 0xe0304a, s * 0.5, 0.22, -0.4, { rx: PI / 2, seg: 12 }); for (let i = 0; i < 4; i++) rocket(d, -0.42 + i * 0.28, 0.42, 0, 0.75, i, { rz: 0.12 - i * 0.08 }); }, (d) => { d.cyl(0.62, 0.66, 0.34, 0xffffff, 0, 0.17, 0, { seg: 20 }).cyl(0.46, 0.48, 0.32, 0xe0304a, 0, 0.5, 0, { seg: 20 }).cyl(0.3, 0.31, 0.3, 0x2f55d8, 0, 0.8, 0, { seg: 18 }); for (let i = 0; i < 10; i++) d.ball(0.05, i % 2 ? 0xe0304a : 0x2f55d8, Math.cos(i * 0.628) * 0.63, 0.34, Math.sin(i * 0.628) * 0.63, { seg: 6 }); star(d, 0, 1.25, 0, 0.55, 0xffffff, { g: 0.9 }); }],
  lanterns: [(d) => { d.box(0.12, 1.9, 0.12, 0x8a2a1a, 0, 0.95, 0).box(1.3, 0.12, 0.12, 0x8a2a1a, 0, 1.86, 0).box(0.5, 0.1, 0.5, 0x5a1a10, 0, 0.05, 0); for (const s of [-1, 1]) lantern(d, s * 0.48, 1.3, 0, 0.3, s > 0 ? 0xff5a3c : 0xffd23f, { mv: SWING }); }, (d) => { d.at(0, 0, 0, 0, 1, () => { d.ball(0.42, 0xffa53c, 0, 0.55, 0, { sz: 1.3, sy: 0.95, seg: 12, g: 0.8 }); for (const s of [-1, 1]) d.cone(0.22, 0.4, 0xff5a3c, 0, 0.55, -0.7, { rx: s * 0.5 - PI / 2, seg: 5, g: 0.8 }).ball(0.2, 0xff5a3c, s * 0.42, 0.5, 0, { sx: 0.3, sy: 0.6, seg: 7, g: 0.8 }); face(d, 0.68, 0.42, 0.6); d.cyl(0.03, 0.03, 0.3, 0x5a1a10, 0, 0.12, 0); }); }],
  apples: [(d) => { d.box(1.0, 0.5, 0.8, 0xb9814f, 0, 0.25, 0); for (const y of [0.1, 0.4]) d.box(1.04, 0.09, 0.84, 0x9c6436, 0, y, 0); for (let i = 0; i < 12; i++) apple(d, ((i % 4) - 1.5) * 0.23, 0.62 + (i % 3 === 1 ? 0.1 : 0), ((i / 4 | 0) - 1) * 0.23, 0.17, i % 5 === 2 ? 0x8bcf4a : 0xe0263a, { ry: i }); }, (d) => { apple(d, 0, 0.62, 0, 0.72); d.tube([[0.5, 0.7, 0.4], [0.75, 0.75, 0.62], [0.85, 1.0, 0.7]], 0.12, 0x9be36a, { n: 8, seg: 8 }).ball(0.17, 0x9be36a, 0.86, 1.08, 0.7, { seg: 10 }); d.at(0.86, 1.1, 0.7, 0.5, 1, () => face(d, 0.02, 0.12, 0.36)); }],
  halloween: [(d) => { pumpkin(d, 0, 0, 0, 0.78, { face: true }); pumpkin(d, 0.95, 0, 0.1, 0.4, { ry: -0.4, face: true }); }, (d) => { d.box(0.7, 1.1, 0.18, 0x8f96a8, 0, 0.55, 0).cyl(0.35, 0.35, 0.18, 0x8f96a8, 0, 1.1, 0, { rx: PI / 2, seg: 16 }); d.at(0, 1.0, 0.1, 0, 1, () => face(d, 0, 0, 0.7, { mouth: 'teeth' })); d.box(1.1, 0.14, 0.6, 0x6b4a33, 0, 0.05, 0.3); ghost(d, 0.7, 1.05, -0.2, 0.75, { mv: BOB }); }],
  thanks: [(d) => { turkey(d, 0, 0, 0, 0.95, { hat: true }); }, (d) => { d.box(1.3, 0.55, 0.7, 0xe6c35a, 0, 0.28, 0).box(1.32, 0.06, 0.72, 0xb5541c, 0, 0.16, 0).box(1.32, 0.06, 0.72, 0xb5541c, 0, 0.4, 0); pumpkin(d, -0.3, 0.55, 0, 0.3); corn(d, 0.18, 0.55, 0.05, 0.75); corn(d, 0.42, 0.55, 0, 0.65, { rz: -0.3 }); pumpkin(d, 0.8, 0, 0.35, 0.3, { c: 0xf6e3b0 }); }],
  winter: [(d) => snowman(d, 0, 0, 0, 0.86), (d) => { gift(d, -0.3, 0, 0, 0.75, 0.6, 0xe0304a, 0xffffff, 0.2); gift(d, 0.45, 0, 0.15, 0.6, 0.45, 0x2f8bff, 0xffe14d, -0.3); gift(d, -0.2, 0.68, 0, 0.5, 0.42, 0x2fa84a, 0xffffff, 0.6); d.tube([[0.6, 0.4, -0.3], [0.6, 1.5, -0.3], [0.78, 1.72, -0.3], [0.96, 1.5, -0.3]], 0.07, 0xffffff, { n: 14, seg: 7 }); for (let i = 0; i < 7; i++) d.tor(0.075, 0.03, 0xe0304a, 0.6, 0.55 + i * 0.14, -0.3, { rx: PI / 2 + 0.5, seg: 4, n: 9 }); }],
};
/** a big one for the special places: the month's sign as large as a car on a striped round stage */
function standG(f: FestId) {
  const d = new Mold(), [a, b, c, w] = COLORS[f]; d.cyl(2.0, 2.15, 0.42, a, 0, 0.21, 0, { seg: 28 }).cyl(1.75, 1.75, 0.1, b, 0, 0.46, 0, { seg: 28 }); for (let i = 0; i < 16; i++) { const q = (i / 16) * TAU; d.ball(0.1, SKY[i % 6], Math.cos(q) * 2.0, 0.46, Math.sin(q) * 2.0, { g: 1.6, mv: BLINK, seg: 6 }); }
  if (f === 'winter') pine(d, 0, 0.45, 0, 5.4, { snow: true, bulbs: true, star: true }); else if (f === 'halloween') pumpkin(d, 0, 0.45, 0, 1.55, { face: true }); else if (f === 'thanks') turkey(d, 0, 0.45, 0, 1.75, { hat: true }); else if (f === 'eggs') { egg(d, 0, 0.45, 0, 1.55, 1); face(d, 2.3, 1.05, 1.5, { mouth: 'open' }); } else if (f === 'apples') { apple(d, 0, 1.75, 0, 1.45); face(d, 1.9, 1.22, 1.5); }
  else if (f === 'flowers') flower(d, 0, 0.45, 0, 1.9, 0xff6b9d, { stem: 1.0, face: true, n: 9 }); else if (f === 'hearts') { heart(d, 0, 2.1, 0, 3.1, 0xe0304a, { g: 0.35 }); face(d, 2.45, 0.6, 1.6); } else if (f === 'lucky') { clover(d, 0, 2.25, 0, 2.6, 0x2fa84a, { g: 0.3 }); face(d, 2.4, 0.25, 1.4); } else if (f === 'splash') { drop(d, 0, 1.75, 0, 2.4, 0x3d9bff, { g: 0.3 }); face(d, 1.7, 0.78, 1.4, { mouth: 'open' }); }
  else if (f === 'fireworks') for (let i = 0; i < 5; i++) rocket(d, (i - 2) * 0.62, 0.55, i % 2 ? 0.3 : -0.1, 1.75 + (i === 2 ? 0.6 : 0), i, { rz: (2 - i) * 0.1 }); else if (f === 'lanterns') { lantern(d, 0, 1.75, 0, 1.25, 0xff5a3c); face(d, 1.9, 1.15, 1.2); lantern(d, 0, 3.4, 0, 0.6, 0xffd23f); } else { d.ball(1.15, 0xb388ff, 0, 1.75, 0, { seg: 20, g: 0.4 }); for (let i = 0; i < 26; i++) { const h = 1 - 2 * ((i + 0.5) / 26), r = Math.sqrt(1 - h * h) * 1.16, q = i * 2.4; d.box(0.22, 0.22, 0.05, 0xffffff, Math.cos(q) * r, 1.75 + h * 1.16, Math.sin(q) * r, { ry: PI / 2 - q, rx: 0, g: 0.8 }); } d.cone(0.5, 1.1, 0xff5ca8, 0, 3.3, 0).ball(0.17, 0xffe14d, 0, 3.9, 0, { g: 1 }); face(d, 1.95, 1.05, 1.3, { mouth: 'open' }); }
  for (let i = 0; i < 5; i++) { const q = (i / 5) * TAU + PI / 2 + 0.63, x = Math.cos(q) * 1.65, z = Math.sin(q) * 1.65; if (i % 2) gift(d, x, 0.5, z, 0.5, 0.42, SKY[i], 0xffffff, q); else motif(d, f, i + 1, x, 0.95, z, 0.8); } void c; void w;
  return d.geo();
}
/** what the monsters wear on their heads: the origin sits on top of the head, about 0.4 m wide */
export function hatG(f: FestId) {
  const d = new Mold();
  if (f === 'newyear') { d.cone(0.3, 0.7, 0x7a5cff, 0, 0.3, 0, { seg: 14 }); for (let i = 0; i < 7; i++) d.ball(0.05, SKY[i % 6], Math.cos(i * 1.9) * (0.25 - i * 0.028), 0.06 + i * 0.075, Math.sin(i * 1.9) * (0.25 - i * 0.028), { seg: 5 }); d.ball(0.1, 0xffe14d, 0, 0.67, 0, { seg: 8, g: 0.6 }).tor(0.29, 0.045, 0xffc928, 0, -0.03, 0, { rx: PI / 2 }); }
  else if (f === 'hearts') { d.tor(0.34, 0.03, 0xe0304a, 0, -0.1, 0, { arc: PI }); for (const s of [-1, 1]) { d.tube([[s * 0.16, 0.2, 0], [s * 0.2, 0.42, 0]], 0.018, 0xffffff, { n: 2 }); heart(d, s * 0.22, 0.56, 0, 0.32, s > 0 ? 0xe0304a : 0xff6fa8, { g: 0.4, mv: BOB }); } }
  else if (f === 'lucky') { d.cyl(0.46, 0.46, 0.05, 0x2fa84a, 0, 0, 0, { seg: 18 }).cyl(0.29, 0.31, 0.46, 0x2fa84a, 0, 0.24, 0, { seg: 18 }).cyl(0.32, 0.325, 0.12, 0x1b1b2f, 0, 0.09, 0, { seg: 18 }).box(0.17, 0.14, 0.05, 0xffc928, 0, 0.09, 0.32); clover(d, 0.18, 0.3, 0.3, 0.24); }
  else if (f === 'eggs') { d.tor(0.33, 0.035, 0xffb7d2, 0, -0.1, 0, { arc: PI }); for (const s of [-1, 1]) d.ball(0.12, 0xffffff, s * 0.17, 0.52, 0, { sy: 3, sz: 0.5, rz: -s * 0.18, seg: 9 }).ball(0.065, 0xffa8c8, s * 0.17, 0.52, 0.045, { sy: 3.7, sz: 0.4, rz: -s * 0.18, seg: 7 }); }
  else if (f === 'flowers') { d.tor(0.33, 0.045, 0x4fb85a, 0, 0, 0, { rx: PI / 2, n: 16 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; d.at(Math.cos(a) * 0.34, 0.03, Math.sin(a) * 0.34, PI / 2 - a, 0.23, () => flower(d, 0, 0, 0, 1, [0xff6b9d, 0xffa53c, 0xb388ff, 0xffffff][i % 4], { n: 5 })); } }
  else if (f === 'splash') { d.ball(0.36, 0xffc928, 0, -0.02, 0, { sy: 0.75, seg: 14 }).tor(0.35, 0.04, 0xff5ca8, 0, 0, 0, { rx: PI / 2 }); d.tube([[0.34, 0, 0], [0.5, 0.3, 0], [0.48, 0.65, 0]], 0.045, 0x3d8bff, { n: 8, seg: 7 }).cyl(0.06, 0.06, 0.12, 0xff5d3c, 0.48, 0.7, 0, { seg: 8 }); for (const s of [-1, 1]) d.tor(0.13, 0.035, 0x3d8bff, s * 0.15, 0.08, 0.3, { n: 12 }).cyl(0.12, 0.12, 0.03, 0xbfe9ff, s * 0.15, 0.08, 0.3, { rx: PI / 2, seg: 12 }); }
  else if (f === 'fireworks') { d.cyl(0.46, 0.46, 0.05, 0x2f55d8, 0, 0, 0, { seg: 18 }).cyl(0.31, 0.29, 0.6, 0xffffff, 0, 0.32, 0, { seg: 16 }).cyl(0.315, 0.315, 0.15, 0x2f55d8, 0, 0.1, 0, { seg: 16 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; d.box(0.1, 0.44, 0.03, 0xe0304a, Math.sin(a) * 0.3, 0.4, Math.cos(a) * 0.3, { ry: a }); } star(d, 0, 0.12, 0.33, 0.2, 0xffffff); }
  else if (f === 'lanterns') { d.cone(0.52, 0.3, 0xe6c35a, 0, 0.12, 0, { seg: 18 }).tor(0.5, 0.025, 0xb5541c, 0, -0.03, 0, { rx: PI / 2, n: 18 }); for (const s of [-1, 1]) lantern(d, s * 0.46, -0.22, 0, 0.1, s > 0 ? 0xff5a3c : 0xffd23f, { mv: BOB }); }
  else if (f === 'apples') { apple(d, 0, 0.24, 0, 0.34); d.tube([[0.2, 0.3, 0.2], [0.34, 0.34, 0.32], [0.38, 0.48, 0.34]], 0.05, 0x9be36a, { n: 6, seg: 6 }).ball(0.07, 0x9be36a, 0.38, 0.52, 0.34, { seg: 8 }); for (const s of [-1, 1]) d.ball(0.02, 0x1b1b2f, 0.38 + s * 0.03, 0.55, 0.4, { seg: 4 }); }
  else if (f === 'halloween') { d.cyl(0.52, 0.52, 0.04, 0x3a2456, 0, 0, 0, { seg: 18 }).tube([[0, 0, 0], [0, 0.3, 0], [0.05, 0.55, 0], [0.2, 0.74, 0]], 0.06, 0x3a2456, { n: 6 }).cone(0.32, 0.66, 0x3a2456, 0, 0.32, 0, { seg: 14 }).cyl(0.3, 0.32, 0.1, 0xff7a14, 0, 0.07, 0, { seg: 14 }).box(0.16, 0.14, 0.05, 0xffe14d, 0, 0.08, 0.32); }
  else if (f === 'thanks') { d.ball(0.3, 0x8a4a22, 0, 0.08, 0, { sy: 0.8, seg: 12 }); const F = [0xe0641a, 0xf0b428, 0xc92f1c, 0x3d8bff, 0xc92f1c, 0xf0b428, 0xe0641a]; F.forEach((c, i) => { const a = -1.1 + (i / 6) * 2.2; d.ball(0.24, c, Math.sin(a) * 0.36, 0.28 + Math.cos(a) * 0.36, -0.16, { sx: 0.3, sy: 1.1, sz: 0.15, rz: -a, seg: 8 }); }); d.ball(0.15, 0xb0683a, 0, 0.3, 0.2, { seg: 9 }).cone(0.05, 0.12, 0xffb01c, 0, 0.29, 0.38, { rx: PI / 2, seg: 6 }); for (const s of [-1, 1]) d.ball(0.025, 0x1b1b2f, s * 0.06, 0.35, 0.33, { seg: 4 }); }
  else { d.tor(0.32, 0.095, 0xf4f6ff, 0, 0, 0, { rx: PI / 2, seg: 8, n: 16 }); d.cone(0.32, 0.4, 0xe0304a, 0, 0.2, 0, { seg: 14 }).tube([[0, 0.25, 0], [0.04, 0.42, 0], [0.18, 0.52, 0], [0.36, 0.4, 0]], 0.1, 0xe0304a, { n: 8, seg: 8 }).ball(0.11, 0xf4f6ff, 0.42, 0.34, 0, { seg: 8 }); }
  return d.geo();
}
/** flies over the town (its nose is +z) */
function flyerG(f: FestId) {
  const d = new Mold();
  if (f === 'winter') { for (let i = 0; i < 4; i++) { const x = i % 2 ? 0.9 : -0.9, z = 3.2 + (i > 1 ? 3 : 0); d.ball(0.55, 0x9c6a3c, x, 0, z, { sz: 1.6, seg: 10 }).ball(0.36, 0xb07c48, x, 0.75, z + 1.0, { seg: 10 }).ball(0.12, i === 3 ? 0xff2a3c : 0x3a2418, x, 0.7, z + 1.38, { seg: 7, g: i === 3 ? 2 : 0 }); for (const s of [-1, 1]) { d.tube([[x + s * 0.15, 1.05, z + 0.95], [x + s * 0.35, 1.45, z + 0.85], [x + s * 0.6, 1.7, z + 1.0]], 0.05, 0xe6cfa0, { n: 4 }).tube([[x + s * 0.35, 1.45, z + 0.85], [x + s * 0.3, 1.8, z + 0.8]], 0.04, 0xe6cfa0, { n: 2 }); for (const q of [-0.5, 0.5]) d.cyl(0.09, 0.07, 0.85, 0x7a5030, x + s * 0.25, -0.6, z + q, { rx: q * 1.3, seg: 6 }); } } for (const s of [-1, 1]) d.tube([[s * 0.5, 0.2, 0.6], [s * 0.9, 0.2, 3], [s * 0.9, 0.2, 6.2]], 0.03, 0xffc928, { n: 6 });
    d.box(1.7, 0.7, 2.2, 0xd81e34, 0, 0, -0.6).box(1.7, 0.9, 0.3, 0xd81e34, 0, 0.6, -1.6).tube([[0, 0.3, 0.4], [0, 0.2, 0.95], [0, 0.75, 1.2]], 0.16, 0xffc928, { n: 6 }); for (const s of [-1, 1]) d.tube([[s * 0.8, -0.6, -1.9], [s * 0.8, -0.6, 0.6], [s * 0.8, -0.3, 1.1]], 0.07, 0xffc928, { n: 8 }); d.ball(0.62, 0x7bdc6a, 0, 0.85, -0.4, { seg: 14 }); d.at(0, 1.1, 0.12, 0, 1, () => face(d, 0, 0, 0.8, { mouth: 'open' })); d.ball(0.42, 0xf4f6ff, 0, 0.72, 0.08, { sy: 0.8, sz: 0.5, seg: 10 }); d.at(0, 1.42, -0.4, 0, 1.4, () => { d.tor(0.32, 0.095, 0xf4f6ff, 0, 0, 0, { rx: PI / 2, n: 14 }).cone(0.32, 0.6, 0xe0304a, 0, 0.3, 0).ball(0.11, 0xf4f6ff, 0, 0.62, 0, { seg: 7 }); }); for (let i = 0; i < 4; i++) gift(d, (i % 2 ? 0.4 : -0.4), 0.4, -1.1 - (i > 1 ? 0.3 : 0), 0.5, 0.5, SKY[i], 0xffffff, i); }
  else if (f === 'halloween') { d.cyl(0.06, 0.06, 3.6, 0x9c6436, 0, 0, 0.2, { rx: PI / 2, seg: 7 }).cone(0.4, 1.1, 0xe6c35a, 0, 0, -1.9, { rx: PI / 2, seg: 10 }); d.ball(0.6, 0x7bdc4a, 0, 0.72, 0, { seg: 14, sy: 1.1 }); d.at(0, 0.95, 0.5, 0, 1, () => face(d, 0, 0, 0.8, { mouth: 'teeth' })); d.at(0, 1.35, 0, 0, 1.4, () => { d.cyl(0.52, 0.52, 0.04, 0x3a2456, 0, 0, 0, { seg: 16 }).cone(0.32, 0.8, 0x3a2456, 0, 0.4, 0).cyl(0.3, 0.32, 0.1, 0xff7a14, 0, 0.07, 0); }); d.ball(0.7, 0x3a2456, 0, 0.6, -0.55, { sy: 1.1, sz: 0.5, seg: 10 }); lantern(d, 0, -0.6, 1.7, 0.3, 0xff7a14); }
  else if (f === 'thanks') { turkey(d, 0, -1.2, 0, 1.7, { hat: true }); for (const s of [-1, 1]) d.cyl(0.02, 0.02, 3, 0xffffff, s * 0.7, -2.6, 0, { seg: 3 }); }
  else if (f === 'hearts') { heart(d, 0, 0.2, 0, 2.2, 0xff4d7a, { g: 0.35 }); d.at(0, 0.45, 0.36, 0, 1, () => face(d, 0, 0, 1.2)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) d.ball(0.5, 0xffffff, s * (1.2 + i * 0.32), 0.4 + i * 0.12 - (i % 2) * 0.1, -0.1, { sx: 1.1, sy: 0.35, sz: 0.3, rz: s * (0.7 - i * 0.1), seg: 8, mv: BOB }); }
  else if (f === 'eggs') { egg(d, 0, 0.2, 0, 2.0, 1); d.cyl(0.6, 0.45, 0.7, 0xb9814f, 0, -1.3, 0, { seg: 12 }); for (let i = 0; i < 4; i++) d.cyl(0.02, 0.02, 1.4, 0xffffff, Math.cos(i * 1.57 + 0.8) * 0.6, -0.5, Math.sin(i * 1.57 + 0.8) * 0.6, { seg: 3 }); d.ball(0.36, 0xffffff, 0, -0.85, 0, { seg: 10 }); for (const s of [-1, 1]) d.ball(0.1, 0xffffff, s * 0.14, -0.4, 0, { sy: 2.6, sz: 0.5, seg: 7 }); d.at(0, -0.8, 0.3, 0, 1, () => face(d, 0, 0, 0.5)); }
  else if (f === 'flowers') { d.ball(0.4, 0xffc928, 0, 0, 0, { sz: 1.7, seg: 12 }); for (let i = -1; i <= 1; i++) d.tor(0.39, 0.07, 0x2a2430, 0, 0, i * 0.3, { n: 14 }); for (const s of [-1, 1]) d.ball(0.8, 0xe8fbff, s * 0.85, 0.5, 0, { sy: 0.08, sz: 0.5, rz: s * 0.4, seg: 9, mv: BOB }); d.at(0, 0.1, 0.6, 0, 1, () => face(d, 0, 0, 0.7)); }
  else if (f === 'splash') { d.ball(0.8, 0x35c8ff, 0, 0, 0, { sz: 1.7, seg: 14 }).ball(0.72, 0xffffff, 0, -0.18, 0.05, { sz: 1.6, seg: 12 }); for (const s of [-1, 1]) d.ball(0.6, 0x3d8bff, s * 1.0, 0, 0.1, { sy: 0.12, sz: 0.5, rz: s * 0.3, seg: 8, mv: BOB }).ball(0.5, 0x3d8bff, s * 0.4, 0.15, -1.6, { sx: 0.9, sy: 0.15, sz: 0.7, seg: 8 }); d.at(0, 0.3, 1.1, 0, 1, () => face(d, 0, 0, 1.0)); }
  else if (f === 'fireworks') { d.at(0, 0, 0, 0, 2.4, () => rocket(d, 0, -0.75, 0, 1, 0), { rx: PI / 2 }); d.ball(0.4, 0xffc928, 0, 0.75, 0, { seg: 12 }); d.at(0, 0.85, 0.32, 0, 1, () => face(d, 0, 0, 0.6)); d.cone(0.4, 1.4, 0xff8a1c, 0, 0, -2.2, { rx: -PI / 2, g: 1.8, mv: FLAME, seg: 9 }); }
  else if (f === 'lanterns') { lantern(d, 0, 0, 0, 1.1, 0xff8a3c, { g: 1.2 }); d.at(0, 0.1, 1.02, 0, 1, () => face(d, 0, 0, 0.9)); }
  else if (f === 'apples') { for (let i = 0; i < 7; i++) { const k = i - 3, x = k * 1.6, z = -Math.abs(k) * 1.5; d.ball(0.36, 0x8a8078, x, 0, z, { sz: 1.7, seg: 9 }).tube([[x, 0.1, z + 0.5], [x, 0.3, z + 0.9], [x, 0.28, z + 1.25]], 0.1, 0x3a3430, { n: 4 }).cone(0.08, 0.25, 0xff8a1c, x, 0.27, z + 1.42, { rx: PI / 2, seg: 6 }); for (const s of [-1, 1]) d.ball(0.6, 0x6e655c, x + s * 0.62, 0.14, z, { sy: 0.1, sz: 0.45, rz: s * 0.25, seg: 7, mv: BOB }); } }
  else if (f === 'lucky') { clover(d, 0, 0, 0, 2.4, 0x2fa84a, { g: 0.3 }); d.at(0, 0.1, 0.2, 0, 1, () => face(d, 0, 0, 1.0)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) d.ball(0.45, 0xffffff, s * (1.3 + i * 0.34), 0.3 + i * 0.12, -0.1, { sy: 0.35, sz: 0.3, rz: s * 0.6, seg: 8, mv: BOB }); }
  else { for (let i = 0; i < 9; i++) d.ball(0.62, SKY[i % 6], Math.cos(i * 2.4) * Math.sqrt(i) * 0.42, 1 + Math.sin(i * 2.4) * Math.sqrt(i) * 0.36, Math.sin(i) * 0.4, { sy: 1.15, seg: 10 }); d.cyl(0.02, 0.02, 2.0, 0xffffff, 0, -0.6, 0, { seg: 3 }); d.ball(0.5, 0xff8a3c, 0, -1.9, 0, { seg: 12 }); d.at(0, -1.8, 0.42, 0, 1, () => face(d, 0, 0, 0.7, { mouth: 'open' })); }
  return d.geo();
}

// ---------- the material: glows at night, swings, blinks, pops up, wobbles when bumped ----------
export const decoU = { uN: { value: 0 }, uT: { value: 0 }, uGrow: { value: 1 }, uBump: { value: new THREE.Vector4(0, 0, 9, 0) }, /** the city's power (mission 3) */ uPow: { value: 1 } };
let shared: THREE.MeshStandardMaterial | null = null;
/** Every holiday thing uses this one material (and `grow: false` for things that manage their own size). */
export function decoMat() {
  if (shared) return shared; const m = (shared = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, decoU);
    sh.vertexShader = 'attribute vec2 aG; uniform float uN, uT, uGrow, uPow; uniform vec4 uBump; varying vec3 vGl;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 ip = modelMatrix[3].xyz; 
        #ifdef USE_INSTANCING
        ip += instanceMatrix[3].xyz;
        #endif
        float ph = ip.x * 1.7 + ip.z * 2.3, tw = 1.0, m = aG.y;
        if (m > 3.5) transformed.y += sin(uT * 2.2 + ph) * 0.07;
        else if (m > 2.5) tw = 0.35 + 0.65 * smoothstep(-0.2, 0.5, sin(uT * 3.2 + ph + position.x * 7.0 + position.y * 5.0 + position.z * 6.0));
        else if (m > 1.5) { float a = sin(uT * 1.6 + ph + floor(position.x * 0.7) * 1.9) * 0.07; transformed.z += a * 1.2; transformed.y += abs(a) * 0.12; }
        else if (m > 0.5) { tw = 0.8 + 0.25 * sin(uT * 13.0 + ph + position.x * 5.0); }
        #ifdef USE_INSTANCING
        float b = smoothstep(1.6, 0.2, distance(ip.xz, uBump.xy)) * uBump.w; transformed.x += b * sin(uBump.z * 17.0) * 0.16 * transformed.y; transformed.y *= 1.0 + b * 0.12 * sin(uBump.z * 23.0);
        transformed *= uGrow; if (max(abs(ip.x), abs(ip.z)) < 240.0) tw *= uPow;
        #endif
        vGl = color * aG.x * tw * mix(0.28, 1.25, uN); }`);
    sh.fragmentShader = 'varying vec3 vGl;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vGl;');
  };
  m.customProgramCacheKey = () => 'deco'; return m;
}

const MAKE: Record<Slot, (f: FestId) => THREE.BufferGeometry> = { lamp: lampG, door: doorG, gar: garG, tree: treeG, spotA: (f) => { const d = new Mold(); SPOT[f][0](d); return d.geo(); }, spotB: (f) => { const d = new Mold(); SPOT[f][1](d); return d.geo(); }, stand: standG, flyer: flyerG };
const SLOTS = Object.keys(MAKE) as Slot[];

export class Deco {
  readonly group = new THREE.Group(); private im = {} as Record<Slot, THREE.InstancedMesh>; private geo = {} as Record<Slot, THREE.BufferGeometry[]>; readonly hats: THREE.BufferGeometry[]; private worn: THREE.Mesh[] = [];
  private m = 0; private next = -1; private grow = 1; private px = 1e9; private pz = 1e9; private t = 0; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private was = 0;
  /** the child bumped into a thing on the street */ onBump: ((at: THREE.Vector3) => void) | null = null;

  constructor(scene: THREE.Scene, RAPIER: R, world: World, readonly sites: Record<Exclude<Slot, 'flyer'>, Site[]>, crowd: Walker[], first: number, private bunting: THREE.BufferGeometry | null = null) {
    this.group.name = 'deco'; scene.add(this.group); const mat = decoMat();
    for (const k of SLOTS) { this.geo[k] = MONTHS.map((m) => MAKE[k](m.fest)); const im = (this.im[k] = new THREE.InstancedMesh(this.geo[k][first], mat, MAX[k][0])); im.count = 0; im.frustumCulled = false; im.castShadow = k[0] === 's'; im.receiveShadow = k[0] === 's'; if (k !== 'stand') im.layers.set(k[0] === 's' ? 0 : SMALL); im.userData.noCollide = im.userData.detail = true; im.name = 'deco-' + k; this.group.add(im); }
    this.hats = MONTHS.map((m) => hatG(m.fest)); this.m = first;
    for (const w of crowd) { if (w.m.hat) continue; const h = new THREE.Mesh(this.hats[first], mat); h.position.set(0, w.m.top - 0.06, 0.02); h.rotation.x = -0.08; h.castShadow = false; h.userData.noCollide = true; (w.m.inner ?? w.m.g).add(h); this.worn.push(h); }
    this.flags();
    for (const [k, r, h] of [['spotA', 0.55, 0.7], ['spotB', 0.6, 0.6], ['stand', 2.0, 0.27]] as const) for (const s of sites[k]) { const c = RAPIER.ColliderDesc.cylinder(h * s.s, r * s.s).setTranslation(s.x, s.y + h * s.s, s.z); if (k !== 'stand') c.setCollisionGroups(SOFT); world.createCollider(c); if (k === 'stand') world.createCollider(RAPIER.ColliderDesc.cylinder(1.2 * s.s, 1.0 * s.s).setTranslation(s.x, s.y + 1.6 * s.s, s.z)); }
  }
  /** the little flags over the streets take the colours of the month */
  private flags() { const g = this.bunting; if (!g) return; const c = g.attributes.color as THREE.BufferAttribute, k = COLORS[MONTHS[this.m].fest].map((x) => new THREE.Color(x)); for (let i = 0; i < c.count; i++) { const q = k[Math.floor(i / 3) % 4]; c.setXYZ(i, q.r, q.g, q.b); } c.needsUpdate = true; }
  /** All twelve sets, for the graphics card to get ready at the start. */
  get all() { return [...SLOTS.flatMap((k) => this.geo[k]), ...this.hats]; }
  flyer(f: FestId) { return this.geo.flyer[MONTHS.findIndex((m) => m.fest === f)]; }
  /** everything for all twelve months is in the scene for a moment, for the graphics card to get */
  warm(scene: THREE.Scene) { const g = new THREE.Group(), m = decoMat(); for (const q of this.all) { const o = new THREE.Mesh(q, m); o.position.set(0, -40, 0); g.add(o); } scene.add(g); return () => { scene.remove(g); }; }
  /** A room of 16 by 11 metres (interiors.ts) is decorated too: garlands high on three walls and two things in the corner. */
  room(scene: THREE.Scene, o: THREE.Vector3) {
    const m = this.next >= 0 ? this.next : this.m, put = (k: Slot, l: number[][]) => { const q = new THREE.InstancedMesh(this.geo[k][m], decoMat(), l.length); l.forEach(([x, y, z, ry, sx, sy], i) => q.setMatrixAt(i, this.m4.compose(this.p.set(o.x + x, o.y + y, o.z + z), this.q.setFromEuler(this.e.set(0, ry, 0)), this.s.set(sx, sy, sy)))); q.frustumCulled = false; q.userData.keep = q.userData.noCollide = true; scene.add(q); };
    put('gar', [[0, 3.42, -5.2, 0, 0.92, 0.5], [-7.7, 3.42, 0, PI / 2, 0.62, 0.5], [7.7, 3.42, 0, -PI / 2, 0.62, 0.5]]); put('spotA', [[-7.25, 0, 4.75, 2.4, 0.8, 0.8]]); put('spotB', [[-6.1, 0, 4.95, PI, 0.7, 0.7]]);
  }
  set(m: number) { this.next = m; }
  bump(at: THREE.Vector3) { const b = decoU.uBump.value; if (b.z < 0.35) return; b.set(at.x, at.z, 0, 1); this.onBump?.(at); }
  update(dt: number, at: THREE.Vector3, night: number, out: boolean, speed: number) {
    this.t += dt; decoU.uT.value += dt; decoU.uN.value = THREE.MathUtils.smoothstep(night, 0.2, 0.8); const b = decoU.uBump.value; b.z += dt; b.w = Math.exp(-3.2 * b.z);
    if (this.next >= 0) { this.grow = Math.max(0, this.grow - dt * 2.6); if (this.grow === 0) { this.m = this.next; this.next = -1; for (const k of SLOTS) this.im[k].geometry = this.geo[k][this.m]; for (const h of this.worn) h.geometry = this.hats[this.m]; this.was = 0; this.flags(); } decoU.uGrow.value = this.grow; }
    else if (this.was < 1) { this.was = Math.min(1, this.was + dt * 0.9); this.grow = 1; const u = this.was; decoU.uGrow.value = u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(u * 13); }
    const hk = decoU.uGrow.value; for (const h of this.worn) if (h.scale.x !== hk) h.scale.setScalar(Math.max(0.001, hk));
    this.group.visible = out; if (!out) return;
    if (Math.abs(at.x - this.px) + Math.abs(at.z - this.pz) > 7) { this.px = at.x; this.pz = at.z; this.pack(at); }
    // something flies in a wide circle over wherever the child is
    const f = this.im.flyer;
    if (MONTHS[this.m].fest === 'winter') this.santa(f, dt, at, hk);
    else {
      const n = 3; f.count = n; for (let i = 0; i < n; i++) { const a = this.t * 0.055 * (1 + i * 0.13) + i * 2.1, r = 62 + i * 22, x = Math.round(at.x / 160) * 160 + Math.cos(a) * r, z = Math.round(at.z / 160) * 160 - Math.sin(a) * r, y = Math.max(0, at.y) + 38 + i * 9 + Math.sin(this.t * 0.7 + i) * 2.5; f.setMatrixAt(i, this.m4.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(Math.sin(this.t * 0.9 + i) * 0.08, a + PI, 0.16)), this.s.setScalar(1.5 * hk + 0.001))); } f.instanceMatrix.needsUpdate = true;
    }
    if (speed > 1.5 && at.y < 2) for (const k of ['spotA', 'spotB'] as const) for (const s of this.sites[k]) if (Math.abs(s.x - at.x) < 1.2 && Math.abs(s.z - at.z) < 1.2 && Math.hypot(s.x - at.x, s.z - at.z) < 1.05) { this.bump(this.p.set(s.x, s.y + 1, s.z)); break; }
  }
  /** Santa is a rare sight (ilya, 2026-12-24: he saw too many): one sleigh crosses the sky about every five minutes, then nobody for a long time */
  private santaT = 150; private from = new THREE.Vector3(); private way = 0; private se = new THREE.Euler(0, 0, 0, 'YXZ');
  private santa(f: THREE.InstancedMesh, dt: number, at: THREE.Vector3, hk: number) {
    const LONG = 26, was = this.santaT; this.santaT -= dt; if (this.santaT < -LONG) this.santaT = 260 + Math.random() * 80;
    if (was > 0 && this.santaT <= 0) { this.way = Math.random() * PI * 2; const side = (Math.random() - 0.5) * 60; this.from.set(at.x - Math.sin(this.way) * 210 + Math.cos(this.way) * side, Math.max(0, at.y) + 52, at.z - Math.cos(this.way) * 210 - Math.sin(this.way) * side); }
    if (this.santaT > 0 || this.santaT < -LONG) { f.count = 0; return; }
    const u = -this.santaT / LONG, d = u * 420, size = 1.7 * hk * Math.min(1, u * 9, (1 - u) * 9) + 0.001; f.count = 1;
    f.setMatrixAt(0, this.m4.compose(this.p.set(this.from.x + Math.sin(this.way) * d, this.from.y + Math.sin(u * PI) * 14 + Math.sin(this.t * 0.9) * 1.5, this.from.z + Math.cos(this.way) * d), this.q.setFromEuler(this.se.set(-Math.cos(u * PI) * 0.12, this.way, 0)), this.s.setScalar(size))); f.instanceMatrix.needsUpdate = true;
  }
  private pack(at: THREE.Vector3) {
    for (const k of SLOTS) { if (k === 'flyer') continue; const [max, far] = MAX[k], im = this.im[k]; let l = this.sites[k].filter((s) => (s.x - at.x) ** 2 + (s.z - at.z) ** 2 < far * far); if (l.length > max) { l.sort((a, b) => (a.x - at.x) ** 2 + (a.z - at.z) ** 2 - (b.x - at.x) ** 2 - (b.z - at.z) ** 2); l = l.slice(0, max); }
      l.forEach((s, i) => im.setMatrixAt(i, this.m4.compose(this.p.set(s.x, s.y, s.z), this.q.setFromEuler(this.e.set(0, s.ry, 0)), this.s.set(s.s * (s.sx ?? 1), s.s, s.s)))); im.count = l.length; im.visible = l.length > 0; im.instanceMatrix.needsUpdate = true; }
  }
  get stats() { return Object.fromEntries(SLOTS.map((k) => [k, `${this.im[k].count}x${this.im[k].geometry.attributes.position.count / 3}`])); }
}
