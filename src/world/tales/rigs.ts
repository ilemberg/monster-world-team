// The animals and odd folk of the stories who are not round monsters. Each is a few shapes in the
// shared paint, with a `pose` that makes it walk, talk and be happy.
import * as THREE from 'three';
import { Mold } from '../year/shapes';
import { decoMat } from '../year/deco';
import type { Pose, Rig } from './stage';

const PI = Math.PI, sin = Math.sin, abs = Math.abs;
const part = (q: Mold, parent: THREE.Object3D, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(q.geo(), decoMat()); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
let seeds = 500;
const eye = (q: Mold, x: number, y: number, z: number, r: number, look = 0) => q.ball(r, 0xffffff, x, y, z, { seg: 12 }).ball(r * 0.55, 0x1d1d2b, x + look, y, z + r * 0.62, { seg: 10 }).ball(r * 0.2, 0xffffff, x + look + r * 0.2, y + r * 0.22, z + r * 1.1, { seg: 6 });
/** lids that close over the eyes now and then */
const blink = (t: number, seed: number) => ((t + seed * 1.7) % 3.7 < 0.13 ? 1 : 0);
const base = () => { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); return { g, b, seed: ++seeds }; };

/** A small round penguin, with something on its belly to read. */
export function penguin(coat = 0x2b3350, scarf = 0xff5470): Rig {
  const { g, b, seed } = base(), q = new Mold();
  q.ball(0.42, coat, 0, 0.55, 0, { sy: 1.2, seg: 20 }).ball(0.36, 0xffffff, 0, 0.5, 0.12, { sy: 1.16, seg: 18 }).ball(0.33, coat, 0, 1.08, 0, { seg: 18 }).ball(0.2, 0xffffff, -0.12, 1.06, 0.17, { seg: 12 }).ball(0.2, 0xffffff, 0.12, 1.06, 0.17, { seg: 12 }).tor(0.3, 0.075, scarf, 0, 0.86, 0.01, { rx: PI / 2, n: 20 }).box(0.13, 0.32, 0.05, scarf, 0.2, 0.7, 0.33, { rz: 0.2 });
  eye(q, -0.12, 1.13, 0.27, 0.075); eye(q, 0.12, 1.13, 0.27, 0.075); for (const s of [-1, 1]) q.ball(0.05, 0xff9ecb, s * 0.23, 1.0, 0.25, { sz: 0.5 }); q.cone(0.02, 0.16, coat, 0, 1.44, -0.02, { rz: 0.3 }); part(q, b);
  const beak = part(new Mold().cone(0.085, 0.2, 0xffa62b, 0, 0, 0.1, { rx: PI / 2 }), b, 0, 1.03, 0.29), jaw = part(new Mold().cone(0.065, 0.13, 0xff8a1c, 0, 0, 0.06, { rx: PI / 2 }), b, 0, 0.985, 0.29);
  const wing = (s: number) => part(new Mold().ball(0.2, coat, 0, -0.2, 0, { sx: 0.32, sy: 1.25, sz: 0.75, seg: 12 }), b, s * 0.4, 0.82, 0), wl = wing(-1), wr = wing(1), foot = (s: number) => part(new Mold().ball(0.14, 0xffa62b, 0, 0, 0.07, { sy: 0.35, sz: 1.35, seg: 10 }), g, s * 0.18, 0.05, 0.05), fl = foot(-1), fr = foot(1);
  return { g, top: 1.45, size: 0.55, seed, pose(t, p) {
    const w = p.walk ? 1 : 0, s = (p.step ?? 0) * 1.5, c = p.cheer ?? 0, d = (p.dance as number) ?? 0; b.position.y = (p.hop ?? 0) * 0.5 + c * abs(sin(t * 9)) * 0.35 + d * abs(sin(t * 6.3)) * 0.12; b.rotation.z = w * sin(s) * 0.2 + d * sin(t * 6.3) * 0.22 + sin(t * 1.4) * 0.03; b.rotation.y = d * sin(t * 3.15) * 0.35; b.scale.y = 1 + sin(t * 2.6) * 0.015; b.rotation.x = p.lean ?? 0;
    const f = Math.max(c, d) * (1.1 + sin(t * 14) * 0.5) + w * (0.55 + sin(s * 2) * 0.12) + (p.waveR ?? 0) * 0.0; wl.rotation.z = -0.18 - f; wr.rotation.z = 0.18 + f + (p.waveR ?? 0) * 2; fl.position.y = 0.05 + w * Math.max(0, sin(s)) * 0.13 + b.position.y; fr.position.y = 0.05 + w * Math.max(0, -sin(s)) * 0.13 + b.position.y; const o = (p.talk ?? 0) * abs(sin(t * 15)); beak.rotation.x = -o * 0.3; jaw.rotation.x = o * 0.5; void blink;
  } };
}

/** A fluffy puppy with floppy ears and a tail that never stops. */
export function puppy(fur = 0xffb45a, dark = 0xa8622a): Rig {
  const { g, b, seed } = base(), q = new Mold(), lite = 0xfff0d6;
  q.ball(0.36, fur, 0, 0.55, -0.06, { sz: 1.4, seg: 18 }).ball(0.27, lite, 0, 0.44, 0.02, { sz: 1.35, seg: 14 }).ball(0.2, dark, 0.14, 0.74, -0.26, { sy: 0.7, seg: 12 }).tor(0.25, 0.05, 0x3d8bff, 0, 0.72, 0.32, { rx: 0.9, n: 18 }).ball(0.075, 0xffd23f, 0, 0.5, 0.5); part(q, b);
  const head = new THREE.Group(); head.position.set(0, 0.92, 0.42); b.add(head); const h = new Mold(); h.ball(0.33, fur, 0, 0.05, 0, { seg: 20 }).ball(0.19, lite, 0, -0.05, 0.24, { sy: 0.78, seg: 14 }).ball(0.075, 0x2a1a1a, 0, 0.03, 0.42, { sy: 0.75 }).ball(0.13, dark, -0.13, 0.14, 0.21, { sz: 0.6 }); eye(h, -0.13, 0.13, 0.24, 0.085); eye(h, 0.13, 0.13, 0.24, 0.085); for (let i = 0; i < 3; i++) h.cone(0.05, 0.2, fur, (i - 1) * 0.07, 0.4, 0, { rz: (1 - i) * 0.4 }); part(h, head);
  const ear = (s: number) => part(new Mold().ball(0.15, dark, 0, -0.17, 0, { sx: 0.5, sy: 1.4, seg: 12 }), head, s * 0.29, 0.22, 0), el = ear(-1), er = ear(1), tongue = part(new Mold().ball(0.075, 0xff6f91, 0, -0.06, 0.03, { sz: 0.5, sy: 1.3 }), head, 0.02, -0.14, 0.33), tail = part(new Mold().ball(0.1, fur, 0, 0.1, 0).ball(0.12, fur, 0, 0.24, -0.03).ball(0.1, lite, 0, 0.36, -0.03), b, 0, 0.7, -0.52);
  const legs = [[-0.2, 0.26], [0.2, 0.26], [-0.2, -0.32], [0.2, -0.32]].map(([x, z]) => part(new Mold().cyl(0.09, 0.1, 0.34, fur, 0, -0.17, 0).ball(0.12, lite, 0, -0.33, 0.03, { sy: 0.7 }), b, x, 0.4, z));
  return { g, top: 1.35, size: 0.6, seed, pose(t, p) {
    const w = p.walk ? Math.min(1, p.walk / 3) : 0, s = (p.step ?? 0) * 1.6, c = p.cheer ?? 0; b.position.y = w * abs(sin(s)) * 0.14 + c * abs(sin(t * 8)) * 0.45; b.rotation.x = w * sin(s + 0.5) * 0.09 + ((p.dig as number) ?? 0) * 0.35; legs.forEach((l, i) => { l.rotation.x = w * sin(s + (i % 3 ? PI : 0)) * 0.8 + ((p.dig as number) && i < 2 ? sin(t * 22 + i * PI) * 0.7 : 0); });
    tail.rotation.z = sin(t * (w || c ? 20 : 12)) * 0.75; tail.rotation.x = -0.5; head.rotation.z = sin(t * 1.1) * 0.13 + ((p.tilt as number) ?? 0); head.rotation.x = -(p.talk ?? 0) * abs(sin(t * 12)) * 0.4 + sin(t * 2.2) * 0.04; const e = w * abs(sin(s)) * 0.6 + abs(sin(t * 2)) * 0.05; el.rotation.z = -0.15 - e; er.rotation.z = 0.15 + e; tongue.scale.y = 0.7 + 0.3 * sin(t * 9); tongue.visible = p.emo !== 'sad';
  } };
}
