// Who acts in the big missions, besides everybody the child knows already. When their mission is
// over they stay in the world: each has a place where it stands, and something to say.
import * as THREE from 'three';
import { Mold } from '../year/shapes';
import { decoMat } from '../year/deco';

import { monster, type Cast, type Rig } from '../tales/stage';
import type { MissionId } from './list';
import { bear, camel, crab, cub, dolphin, fox, giraffeRig, lizard, monkey, octopus, sheep, tortoise } from './animals';

const PI = Math.PI, sin = Math.sin, abs = Math.abs;
export const part = (q: Mold, parent: THREE.Object3D, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(q.geo(), decoMat()); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
/** something on a monster's head or round its middle */
export function wear(r: Rig, f: (q: Mold, top: number) => void) { const q = new Mold(); f(q, r.m.top as number); part(q, r.m.inner); return r; }

/** A drop of night with very big eyes. `puddle` (0 to 1) makes it flat, like spilled ink. */
export function inkling(): Rig {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const q = new Mold(), ink = 0x2a2358, lite = 0x4b3f94;
  q.ball(0.58, ink, 0, 0.66, 0, { g: 0.8, seg: 24, sy: 1.02 }).cone(0.4, 0.7, ink, -0.06, 1.3, -0.04, { g: 0.8, rz: 0.12, seg: 20 }).ball(0.13, ink, -0.2, 1.66, -0.05, { g: 0.8, seg: 12 }).ball(0.09, ink, -0.3, 1.74, -0.02, { g: 0.8, seg: 10 }).ball(0.34, lite, 0, 0.5, 0.33, { g: 0.8, sz: 0.62, seg: 16 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; q.ball(0.2, ink, sin(a) * 0.42, 0.2 + (i % 2) * 0.05, Math.cos(a) * 0.42, { g: 0.8, sy: 1.05, seg: 10 }); } part(q, b);
  const face = new THREE.Group(); b.add(face); const f = new Mold(); for (const s of [-1, 1]) { f.ball(0.25, 0xffffff, s * 0.25, 0.98, 0.4, { seg: 18, g: 0.55 }).ball(0.135, 0x14101f, s * 0.23, 0.96, 0.58, { seg: 14 }).ball(0.05, 0xffffff, s * 0.23 + 0.05, 1.02, 0.69, { seg: 8, g: 1 }); f.ball(0.07, 0xff8ad8, s * 0.42, 0.74, 0.42, { sz: 0.4, sy: 0.7 }); } part(f, face); const lids = part(new Mold().ball(0.262, ink, -0.25, 0, 0, { g: 0.8, seg: 16 }).ball(0.262, ink, 0.25, 0, 0, { g: 0.8, seg: 16 }), face, 0, 0.98, 0.41); const mouth = part(new Mold().ball(0.1, 0xff6b8a, 0, 0, 0, { sz: 0.5, seg: 12 }), face, 0, 0.66, 0.6);
  const arm = (s: number) => part(new Mold().ball(0.11, ink, 0, -0.1, 0, { g: 0.8, sy: 1.9, seg: 10 }).ball(0.12, lite, 0, -0.28, 0.02, { g: 0.8, seg: 10 }), b, s * 0.55, 0.72, 0.12), al = arm(-1), ar = arm(1);
  return { g, top: 1.55, size: 0.62, seed: 612, pose(t, p) {
    const w = p.walk ? 1 : 0, s = (p.step ?? 0) * 1.4, c = p.cheer ?? 0, d = (p.puddle as number) ?? 0, sad = p.emo === 'sad' ? 1 : 0, sh = ((p.shiver as number) ?? 0) * sin(t * 46) * 0.03; b.position.set(sh, c * abs(sin(t * 8)) * 0.5 + w * abs(sin(s)) * 0.1, 0); const wob = sin(t * 3.1) * 0.03 + w * sin(s * 2) * 0.06; b.scale.set((1 - wob * 0.5) * (1 + d * 0.9), (1 + wob) * (1 - d * 0.88), (1 - wob * 0.5) * (1 + d * 0.9)); b.rotation.z = sin(t * 1.7) * 0.05 + w * sin(s) * 0.09; b.rotation.x = p.lean ?? 0;
    face.position.y = d * 0.8; face.scale.y = 1 + d * 5; const k = (t + 1.3) % 3.4 < 0.13 || p.eyesClosed ? 1 : sad * 0.42; lids.scale.set(1, k ? 1 : 0.01, k ? 1 : 0.01); lids.position.y = 0.98 + (k === 1 ? 0 : k ? 0.2 : 0.4); lids.visible = k > 0; mouth.scale.set(1 - sad * 0.3, 0.35 + (p.talk ?? 0) * 1.1 + c * 0.7, 1); al.rotation.z = -0.3 - c * 2.2 - w * 0.4 - sin(t * 2) * 0.06; ar.rotation.z = 0.3 + c * 2.2 + w * 0.4 + sin(t * 2) * 0.06 + (p.waveR ?? 0) * 2;
  } };
}

/** The king of the sugar bugs: a round sweet with a crown, a curly moustache and six thin legs. */
export function sugarKing(): Rig {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const q = new Mold(), P = 0xff5ca8, W = 0xfff4fa, B = 0x4a2412;
  q.ball(0.66, P, 0, 0.98, 0, { seg: 26, g: 0.3 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2, p: number[][] = []; for (let j = 0; j <= 8; j++) { const v = j / 8, h = a + v * 1.9, r = sin(v * PI * 0.94 + 0.05) * 0.67; p.push([sin(h) * r, 0.98 + Math.cos(v * PI * 0.94 + 0.05) * 0.67, Math.cos(h) * r]); } q.tube(p, 0.06, W, { n: 20, seg: 6, g: 0.4 }); }
  q.cyl(0.36, 0.42, 0.2, 0xffc928, 0, 1.68, 0, { seg: 18, g: 0.5 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; q.cone(0.1, 0.32, 0xffc928, sin(a) * 0.36, 1.9, Math.cos(a) * 0.36, { seg: 8, g: 0.5 }).ball(0.075, [0x5ce1ff, 0x7bdc6a, 0xff5c7a][i % 3], sin(a) * 0.37, 2.08, Math.cos(a) * 0.37, { g: 1, seg: 8 }); }
  for (const s of [-1, 1]) { q.ball(0.2, 0xffffff, s * 0.24, 1.2, 0.52, { seg: 14, g: 0.4 }).ball(0.1, 0x1c1020, s * 0.21, 1.19, 0.68, { seg: 10 }).ball(0.035, 0xffffff, s * 0.21 + 0.04, 1.24, 0.76, { g: 1, seg: 6 }).box(0.3, 0.07, 0.08, B, s * 0.24, 1.44, 0.6, { rz: -s * 0.35 }); q.tube([[0, 0.95, 0.68], [s * 0.22, 0.88, 0.72], [s * 0.46, 0.98, 0.62], [s * 0.52, 1.14, 0.54], [s * 0.42, 1.18, 0.6]], 0.055, B, { n: 16, seg: 7 }); } part(q, b); const mouth = part(new Mold().ball(0.13, 0x7a1030, 0, 0, 0, { sx: 1.3, sz: 0.5, seg: 12 }), b, 0, 0.72, 0.64);
  const legs = [0, 1, 2, 3, 4, 5].map((i) => { const s = i % 2 ? 1 : -1; const l = part(new Mold().cyl(0.045, 0.045, 0.4, B, s * 0.17, -0.12, 0, { rz: s * 0.95, seg: 7 }).cyl(0.04, 0.035, 0.42, B, s * 0.34, -0.42, 0, { seg: 7 }).ball(0.08, 0xff3f6f, s * 0.34, -0.62, 0.05, { sz: 1.5, seg: 8 }), b, s * 0.42, 0.66, ((i >> 1) - 1) * 0.36); return { l, i, s }; });
  return { g, top: 2.0, size: 0.9, seed: 733, pose(t, p) { const w = p.walk ? 1 : 0, s = (p.step ?? 0) * 1.6, c = p.cheer ?? 0; b.position.y = w * abs(sin(s)) * 0.12 + c * abs(sin(t * 8)) * 0.3 + (p.lean ?? 0) * 0.1; b.rotation.set(p.lean ?? 0, p.twist ?? 0, sin(t * 2.1) * 0.05 + w * sin(s) * 0.08 + (((p.shiver as number) ?? 0) * sin(t * 44)) * 0.05); mouth.scale.set(1, 0.3 + (p.talk ?? 0) * 1.1 + c * 0.7, 1); for (const q2 of legs) { q2.l.rotation.x = sin(s * 1.4 + q2.i * 1.9) * 0.6 * w + sin(t * 3 + q2.i) * 0.05; q2.l.rotation.z = c * q2.s * (q2.i < 2 ? 1.5 : 0); } } };
}
/** Pearl the tooth fairy: a small monster with four wings that beat fast. */
function fairy(): Rig {
  const r = wear(monster({ color: 0xffc4e4, shape: 'drop', eyes: 2, iris: 0x7a5af0, eyeSize: 1.2, top: 'none', teeth: 'one', gloss: true, size: 0.72, tail: 'fluff' }), (q, t) => { q.tor(0.4, 0.05, 0xffe14d, 0, t + 0.02, 0, { rx: PI / 2 + 0.1, n: 22, g: 0.8 }); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; q.ball(0.1, 0xffffff, sin(a) * 0.4, t + 0.12, Math.cos(a) * 0.4, { sy: 1.5, g: 0.9, seg: 9 }); } q.tor(0.8, 0.12, 0xffffff, 0, t * 0.27, 0, { rx: PI / 2, n: 24, g: 0.4 }).cyl(0.03, 0.03, 0.8, 0xffe14d, 1.0, t * 0.5, 0.45, { rx: 0.5, g: 0.5 }).ball(0.16, 0xffffff, 1.0, t * 0.5 + 0.42, 0.66, { sy: 1.3, g: 1.6, seg: 10 }); });
  const wing = (s: number, big: number) => part(new Mold().ball(0.6, 0xd8f0ff, s * 0.56, 0.12, 0, { sy: 0.55 * big, sz: 0.06, g: 1.0, seg: 14 }).ball(0.34, 0xffffff, s * 0.6, 0.12, 0.02, { sy: 0.5 * big, sz: 0.06, g: 1.3, seg: 12 }), r.m.inner, 0, (r.m.top as number) * 0.55, -0.62), l = [wing(-1, 1.3), wing(1, 1.3)], old = r.pose; r.pose = (t, p) => { old(t, p); l.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.set(0, s * (0.5 + sin(t * 34) * 0.55), s * 0.45); }); }; return r;
}

/** Hic: he lives in the hopper machine and has the hiccups. `hic` (0 to 1) is one hiccup, `held` = he holds his breath. */
export function hicRig(): Rig {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const q = new Mold(), C = 0x2fcfc0, L = 0x9ff3e4;
  q.ball(0.5, C, 0, 0.58, 0, { seg: 26, g: 0.25 }).ball(0.36, L, 0, 0.46, 0.2, { sy: 0.9, seg: 18, g: 0.25 }); for (const s of [-1, 1]) { q.ball(0.15, 0xff8a3c, s * 0.24, 0.1, 0.12, { sy: 0.6, sz: 1.5, seg: 12 }).ball(0.075, 0xff9ecb, s * 0.38, 0.52, 0.3, { sz: 0.5 }).ball(0.13, C, s * 0.36, 0.98, -0.02, { sy: 1.3, seg: 12, g: 0.25 }).ball(0.07, 0xff9ecb, s * 0.37, 0.98, 0.07, { sy: 1.3, sz: 0.6 }); q.ball(0.2, 0xffffff, s * 0.18, 0.76, 0.34, { seg: 16, g: 0.3 }).ball(0.115, 0x1b1430, s * 0.165, 0.75, 0.47, { seg: 12 }).ball(0.04, 0xffffff, s * 0.165 + 0.04, 0.8, 0.565, { g: 1, seg: 7 }); } for (let i = 0; i < 5; i++) q.ball(0.06, 0xffe14d, sin(i * 1.3 - 2.6) * 0.45, 0.62 + abs(i - 2) * 0.05, Math.cos(i * 1.3 - 2.6) * 0.45, { seg: 8, g: 0.5 }); part(q, b);
  const spring = part(new Mold().tube(Array.from({ length: 22 }, (_, i) => [sin(i * 1.25) * 0.075, i * 0.021, Math.cos(i * 1.25) * 0.075]), 0.02, 0xaab4c8, { n: 60, seg: 5 }), b, 0, 1.04, 0), bulb = part(new Mold().ball(0.12, 0xff5ca8, 0, 0, 0, { g: 1.6, seg: 14 }), b, 0, 1.6, 0), mouth = part(new Mold().ball(0.1, 0x6a1438, 0, 0, 0, { sz: 0.45, seg: 12 }), b, 0, 0.5, 0.47), lids = part(new Mold().ball(0.21, C, -0.18, 0, 0, { seg: 14, g: 0.25 }).ball(0.21, C, 0.18, 0, 0, { seg: 14, g: 0.25 }), b, 0, 0.76, 0.345), puffy = part(new Mold().ball(0.2, C, -0.34, 0, 0, { seg: 14, g: 0.25 }).ball(0.2, C, 0.34, 0, 0, { seg: 14, g: 0.25 }), b, 0, 0.5, 0.24);
  return { g, top: 1.75, size: 0.6, seed: 905, pose(t, p) {
    const w = p.walk ? 1 : 0, s = (p.step ?? 0) * 1.5, c = p.cheer ?? 0, h = (p.hic as number) ?? 0, k = (p.held as number) ?? 0, up = sin(Math.min(1, h) * PI); b.position.y = up * 0.7 + w * abs(sin(s)) * 0.16 + c * abs(sin(t * 8)) * 0.45; const sq = 1 + up * 0.22 - (h > 0 && h < 0.2 ? 0.2 : 0) + sin(t * 2.7) * 0.012; b.scale.set((2 - sq) * (1 + k * 0.16), sq * (1 + k * 0.06), (2 - sq) * (1 + k * 0.16)); b.rotation.set(p.lean ?? 0, 0, sin(t * 1.6) * 0.04 + w * sin(s) * 0.1 + ((p.shiver as number) ?? 0) * sin(t * 48) * 0.04 + ((p.flip as number) ?? 0) * PI); if (p.flip) b.position.y += 1.3 * (p.flip as number);
    const sp = 1 + sin(t * 9) * 0.05 + up * 0.7; spring.scale.y = sp; bulb.position.set(sin(t * 5) * 0.03, 1.04 + 0.46 * sp + 0.08, 0); mouth.scale.set(0.8 + up * 0.7, 0.3 + (p.talk ?? 0) * 1.2 + up * 1.7 + c * 0.7, 1); mouth.visible = k < 0.5; puffy.visible = k > 0.05; puffy.scale.setScalar(0.5 + k * 0.75); lids.visible = !!p.eyesClosed || (t + 0.7) % 3.3 < 0.13;
  } };
}

/** Boo the helper ghost, when a story needs the whole Boo. `scary` (0 to 1) opens the mouth very wide. */
export function booRig(): Rig {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const q = new Mold(), C = 0xd9d4ee; q.ball(0.52, C, 0, 1.12, 0, { seg: 26, g: 0.35 }).cyl(0.52, 0.6, 0.62, C, 0, 0.78, 0, { seg: 26, g: 0.35 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; q.ball(0.19, C, sin(a) * 0.45, 0.45 - (i % 2) * 0.05, Math.cos(a) * 0.45, { sy: 1.2, seg: 10, g: 0.35 }); } for (const s of [-1, 1]) q.ball(0.075, 0xff9ec4, s * 0.31, 1.05, 0.42, { sz: 0.4, seg: 9 }); part(q, b);
  const eyes = part(new Mold().ball(0.095, 0x23305a, -0.17, 0, 0, { sy: 1.4, sz: 0.6, seg: 12 }).ball(0.095, 0x23305a, 0.17, 0, 0, { sy: 1.4, sz: 0.6, seg: 12 }).ball(0.03, 0xffffff, -0.145, 0.05, 0.055, { g: 1 }).ball(0.03, 0xffffff, 0.195, 0.05, 0.055, { g: 1 }), b, 0, 1.22, 0.47), mouth = part(new Mold().ball(0.1, 0x2a1a4a, 0, 0, 0, { sz: 0.4, seg: 14 }), b, 0, 0.98, 0.5), arm = (s: number) => part(new Mold().ball(0.15, C, 0, -0.1, 0, { sy: 1.5, sz: 0.8, seg: 12, g: 0.35 }), b, s * 0.53, 0.95, 0.1), l = arm(-1), r = arm(1);
  return { g, top: 1.75, size: 0.65, seed: 33, pose(t, p) { const k = (p.scary as number) ?? 0, c = p.cheer ?? 0; b.position.y = 0.12 + sin(t * 2.2) * 0.1 + c * abs(sin(t * 7)) * 0.3; b.rotation.set(-(k * 0.12), 0, sin(t * 1.5) * 0.06 + k * sin(t * 30) * 0.05); mouth.scale.set(1 + k * 1.5, 0.35 + (p.talk ?? 0) * 0.9 + k * 2.6 + c * 0.6, 1); mouth.position.y = 0.98 - k * 0.12; eyes.scale.setScalar(1 + k * 0.5); eyes.position.y = 1.22 + k * 0.1; const up = Math.max(k * 1.15, c) * 2.2 + sin(t * 2) * 0.1; l.rotation.z = -0.4 - up; r.rotation.z = 0.4 + up; } };
}

/** What they say when the child meets them again. */
export const LINES: Record<string, string[]> = {
  blot: ['Hello, my hero! I am the lamp keeper now. Every evening I say: ON!', 'I am not afraid of the dark any more. Only a tiny bit. On Mondays.', 'Do you remember how you found me? You are really good at clocks and signs!', 'Good night is my favourite word. After pizza.'],
  floss: ['My bravest helper! Did you brush your teeth? All of them?', 'The King comes every month now. He wants a sticker each time.', 'Two minutes, two times a day! That is all the magic there is.', 'I was IN a T. rex. Nobody at the dentist party believes me!'],
  baron: ['Psst! I sell carrots now. They are crunchy! Do not tell the bugs.', 'Once I lived in a castle with 28 windows. Now I have a bath tub. It is nicer!', 'I still eat candy. On Saturdays. And then I brush!', 'You again! Please, no foam today. I am already clean!'],
  fizz: ['My hopper is mended! Now it only hops things it should hop. Mostly.', 'Do you have the Hopper with you? One press, and you are far away!', 'A penguin needs snow, a camel needs sand, and I need a cup of tea.', 'I found my glasses! They were on my nose the whole time.'],
  snoop: ['Snoop never sleeps! Well, only at night. And after lunch.', 'I found a clue! Oh. It is my own footprint.', 'You are the best detective in the world. I am second. Maybe third.'],
};
const FLOSS_HOME: [number, number, number] = [3.3, 45.6, PI], BARON_HOME: [number, number, number] = [-17, 19.7, PI];
/** where they live once their mission is over: x, z and where they look */
export const HOMES: Partial<Record<MissionId, Record<string, [number, number, number]>>> = { lights: { blot: [13.5, 24.5, PI], snoop: [22.5, -11.5, -PI / 2] }, tooth: { floss: FLOSS_HOME, baron: BARON_HOME }, mixup: { fizz: [10.5, 15.8, PI] } };

export function fillCrew(c: Cast) {
  c.add('snoop', 'Inspector Snoop', '🕵️', wear(monster({ color: 0xc9a06a, shape: 'pear', eyes: 1, iris: 0x2b7de9, eyeSize: 1.15, top: 'none', teeth: 'under', size: 1.0, brows: true }), (q, t) => {
    const T = 0x8a6a3a, D = 0x5f4522; q.ball(0.5, T, 0, t - 0.03, 0, { sy: 0.62, seg: 22 }).cyl(0.03, 0.03, 0.1, D, 0, t + 0.3, 0).ball(0.09, D, 0, t + 0.3, 0, { sy: 0.7 }); for (const s of [-1, 1]) q.ball(0.33, D, 0, t - 0.09, s * 0.42, { sy: 0.18, sz: 1.1, rx: s * 0.28, seg: 16 }).ball(0.2, T, s * 0.47, t - 0.02, 0, { sx: 0.35, sy: 1.15, seg: 12 }); for (let i = 0; i < 5; i++) q.box(0.02, 0.02, 0.9, D, (i - 2) * 0.17, t + 0.25 - abs(i - 2) * 0.035, 0);
    q.tor(0.72, 0.13, T, 0, t * 0.27, 0.02, { rx: PI / 2 + 0.12, n: 26 }).box(0.24, 0.42, 0.08, T, 0.3, t * 0.13, 0.86, { rz: 0.2, rx: -0.2 }).tor(0.24, 0.05, 0xd8a838, 1.08, t * 0.55, 0.5, { n: 22, g: 0.1 }).cyl(0.23, 0.23, 0.03, 0xcdf0ff, 1.08, t * 0.55, 0.5, { rx: PI / 2, g: 0.25, seg: 18 }).cyl(0.045, 0.05, 0.42, 0x5a3418, 1.08, t * 0.55 - 0.45, 0.5); }), undefined, { pitch: 0.85, rate: 1.05 });
  c.add('floss', 'Dr. Flossie', '🦷', wear(monster({ color: 0x7fe0c8, shape: 'egg', eyes: 2, iris: 0xe8590c, eyeSize: 1.1, top: 'ears', teeth: 'grin', size: 0.95, tail: 'fluff' }), (q, t) => {
    const W = 0xdde6ea; q.tor(0.5, 0.07, 0x3fa8e0, 0, t * 0.86, 0.02, { rx: PI / 2 - 0.12, n: 24 }).cyl(0.27, 0.27, 0.05, 0xdfe8f2, 0, t * 0.93, 0.56, { rx: PI / 2 - 0.2, seg: 20, g: 0.5 }).cyl(0.07, 0.07, 0.08, 0x5a6a8a, 0, t * 0.93, 0.58, { rx: PI / 2 - 0.2 }); q.tor(0.78, 0.2, W, 0, t * 0.2, 0, { rx: PI / 2, n: 28 }).tor(0.8, 0.17, W, 0, t * 0.31, 0, { rx: PI / 2, n: 28 }).tor(0.74, 0.1, 0x3fa8e0, 0, t * 0.41, 0, { rx: PI / 2, n: 28 }).ball(0.11, 0xff5ca8, 0.42, t * 0.31, 0.84, { seg: 9 }).ball(0.075, 0xff5ca8, 0.34, t * 0.31 + 0.08, 0.86).ball(0.075, 0xff5ca8, 0.5, t * 0.31 + 0.08, 0.83);
    q.cyl(0.05, 0.05, 1.7, 0xff5ca8, -0.3, t * 0.55, -0.86, { rz: 0.5 }).box(0.2, 0.5, 0.16, 0xff5ca8, -0.76, t * 0.55 + 0.82, -0.86, { rz: 0.5 }).box(0.17, 0.46, 0.2, W, -0.9, t * 0.55 + 0.76, -0.86, { rz: 0.5 }); }), undefined, { pitch: 1.35, rate: 1.06 });
  c.add('baron', 'Baron Sugar', '🍬', sugarKing(), undefined, { pitch: 1.0, rate: 1.0 });
  c.add('pearl', 'Pearl', '🧚', fairy(), undefined, { pitch: 1.7, rate: 1.08 });
  c.add('fizz', 'Professor Fizz', '🧪', wear(monster({ color: 0x9a86ff, shape: 'pear', eyes: 2, iris: 0x1f9a6a, eyeSize: 1.15, top: 'none', teeth: 'grin', size: 1.0, brows: true }), (q, t) => {
    const H = 0xd2d6e2, W = 0xdde3ec; for (let i = 0; i < 16; i++) { const a = 0.75 + (i / 15) * (PI * 2 - 1.5), r = 0.42, k = i % 3; q.cone(0.12, 0.5 + k * 0.12, H, sin(a) * (r + 0.12), t - 0.12 + k * 0.09, Math.cos(a) * (r + 0.12), { rz: -sin(a) * 1.05, rx: Math.cos(a) * 1.05, seg: 7 }).ball(0.15, H, sin(a) * r, t - 0.16, Math.cos(a) * r, { seg: 9 }); }
    q.tor(0.47, 0.06, 0x5a3a28, 0, t * 0.9, 0.02, { rx: PI / 2 - 0.12, n: 24 }); for (const s of [-1, 1]) q.tor(0.17, 0.05, 0xd8a838, s * 0.2, t * 0.95, 0.47, { rx: -0.35, n: 20, g: 0.2 }).cyl(0.15, 0.15, 0.05, 0x7fe8ff, s * 0.2, t * 0.95, 0.47, { rx: PI / 2 - 0.35, seg: 18, g: 0.7 });
    q.tor(0.8, 0.19, W, 0, t * 0.17, 0, { rx: PI / 2, n: 28 }).tor(0.82, 0.17, W, 0, t * 0.28, 0, { rx: PI / 2, n: 28 }).tor(0.76, 0.1, W, 0, t * 0.375, 0, { rx: PI / 2, n: 28 }); for (const s of [-1, 1]) q.ball(0.17, 0xff5ca8, s * 0.16, t * 0.33, 0.93, { sx: 1.1, sy: 0.75, sz: 0.5, rz: s * 0.25, seg: 10 }); q.ball(0.075, 0xffd23f, 0, t * 0.33, 0.99);
    q.cyl(0.06, 0.06, 0.3, 0xcdf0ff, 1.06, t * 0.52 + 0.12, 0.42, { g: 0.4 }).cone(0.24, 0.42, 0x5ff08a, 1.06, t * 0.52 - 0.16, 0.42, { g: 1.0, seg: 16 }).tor(0.075, 0.02, 0xcdf0ff, 1.06, t * 0.52 + 0.27, 0.42, { rx: PI / 2 }); for (let i = 0; i < 4; i++) q.ball(0.035 + i * 0.012, 0x9bffb4, 1.06 + sin(i * 2) * 0.06, t * 0.52 + 0.36 + i * 0.11, 0.42, { g: 1.3, seg: 7 }); }), undefined, { pitch: 1.15, rate: 1.1 });
  c.add('boo', 'Boo', '👻', booRig(), undefined, { pitch: 1.6, rate: 1.0 });
  c.add('hic', 'Hic', '🫨', hicRig(), undefined, { pitch: 1.85, rate: 1.1 });
  // the animals who woke up in the wrong places
  c.add('camel', 'Humphrey', '🐪', camel(), undefined, { pitch: 0.75, rate: 0.9 }); c.add('octo', 'Olga', '🐙', octopus(), undefined, { pitch: 1.4, rate: 1.05 }); c.add('jojo', 'Jojo', '🐒', monkey(), undefined, { pitch: 1.7, rate: 1.25 }); c.add('cubby', 'Leo', '🦁', cub(), undefined, { pitch: 1.5, rate: 1.1 }); c.add('woolina', 'Woolina', '🐑', sheep(), undefined, { pitch: 1.3, rate: 0.95 });
  { const a = c.add('gina', 'Gina Giraffe', '🦒', giraffeRig(), undefined, { pitch: 0.9, rate: 0.9 }, 1.5); a.range = 260; }
  for (const [id, name, face, rig] of [['bear', 'Bjorn', '🐻‍❄️', bear()], ['fox', 'Frosty', '🦊', fox()], ['lizard', 'Lizzy', '🦎', lizard()], ['tortoise', 'Mister Slow', '🐢', tortoise()], ['dolphin', 'Dash', '🐬', dolphin()], ['crab', 'Pinchy', '🦀', crab()]] as const) c.add(id, name, face, rig);
  c.add('blot', 'Blot', '🫣', inkling(), undefined, { pitch: 1.75, rate: 1.08 });
}

