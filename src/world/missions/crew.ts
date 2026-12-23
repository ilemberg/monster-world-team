// Who acts in the big missions, besides everybody the child knows already. When their mission is
// over they stay in the world: each has a place where it stands, and something to say.
import * as THREE from 'three';
import { Mold } from '../year/shapes';
import { decoMat } from '../year/deco';

import { monster, type Cast, type Rig } from '../tales/stage';
import type { MissionId } from './list';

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

/** What they say when the child meets them again. */
export const LINES: Record<string, string[]> = {
  blot: ['Hello, my hero! I am the lamp keeper now. Every evening I say: ON!', 'I am not afraid of the dark any more. Only a tiny bit. On Mondays.', 'Do you remember how you found me? You are really good at clocks and signs!', 'Good night is my favourite word. After pizza.'],
  snoop: ['Snoop never sleeps! Well, only at night. And after lunch.', 'I found a clue! Oh. It is my own footprint.', 'You are the best detective in the world. I am second. Maybe third.'],
};
/** where they live once their mission is over: x, z and where they look */
export const HOMES: Partial<Record<MissionId, Record<string, [number, number, number]>>> = { lights: { blot: [13.5, 24.5, PI], snoop: [22.5, -11.5, -PI / 2] } };

export function fillCrew(c: Cast) {
  c.add('snoop', 'Inspector Snoop', '🕵️', wear(monster({ color: 0xc9a06a, shape: 'pear', eyes: 1, iris: 0x2b7de9, eyeSize: 1.15, top: 'none', teeth: 'under', size: 1.0, brows: true }), (q, t) => {
    const T = 0x8a6a3a, D = 0x5f4522; q.ball(0.5, T, 0, t - 0.03, 0, { sy: 0.62, seg: 22 }).cyl(0.03, 0.03, 0.1, D, 0, t + 0.3, 0).ball(0.09, D, 0, t + 0.3, 0, { sy: 0.7 }); for (const s of [-1, 1]) q.ball(0.33, D, 0, t - 0.09, s * 0.42, { sy: 0.18, sz: 1.1, rx: s * 0.28, seg: 16 }).ball(0.2, T, s * 0.47, t - 0.02, 0, { sx: 0.35, sy: 1.15, seg: 12 }); for (let i = 0; i < 5; i++) q.box(0.02, 0.02, 0.9, D, (i - 2) * 0.17, t + 0.25 - abs(i - 2) * 0.035, 0);
    q.tor(0.72, 0.13, T, 0, t * 0.27, 0.02, { rx: PI / 2 + 0.12, n: 26 }).box(0.24, 0.42, 0.08, T, 0.3, t * 0.13, 0.86, { rz: 0.2, rx: -0.2 }).tor(0.24, 0.05, 0xd8a838, 1.08, t * 0.55, 0.5, { n: 22, g: 0.1 }).cyl(0.23, 0.23, 0.03, 0xcdf0ff, 1.08, t * 0.55, 0.5, { rx: PI / 2, g: 0.25, seg: 18 }).cyl(0.045, 0.05, 0.42, 0x5a3418, 1.08, t * 0.55 - 0.45, 0.5); }), undefined, { pitch: 0.85, rate: 1.05 });
  c.add('blot', 'Blot', '🫣', inkling(), undefined, { pitch: 1.75, rate: 1.08 });
}

