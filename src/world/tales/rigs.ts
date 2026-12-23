// The animals and odd folk of the stories who are not round monsters. Each is a few shapes in the
// shared paint, with a `pose` that makes it walk, talk and be happy.
import * as THREE from 'three';
import { Mold } from '../year/shapes';
import { decoMat } from '../year/deco';
import { monster, type Pose, type Rig } from './stage';

const PI = Math.PI, sin = Math.sin, abs = Math.abs;
const part = (q: Mold, parent: THREE.Object3D, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(q.geo(), decoMat()); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
let seeds = 500;
export const eye = (q: Mold, x: number, y: number, z: number, r: number, look = 0) => q.ball(r, 0xffffff, x, y, z, { seg: 12 }).ball(r * 0.55, 0x1d1d2b, x + look, y, z + r * 0.62, { seg: 10 }).ball(r * 0.2, 0xffffff, x + look + r * 0.2, y + r * 0.22, z + r * 1.1, { seg: 6 });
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

/** An armchair with two rockets at the back. */
export const chairShape = (c: number, dark: number) => { const q = new Mold(); q.box(1.3, 0.4, 1.2, c, 0, 0.1, 0).ball(0.62, c, 0, 0.32, 0.05, { sy: 0.35, seg: 16 }).box(1.3, 1.2, 0.36, c, 0, 0.7, -0.62, { rx: -0.12 }).ball(0.66, c, 0, 1.25, -0.7, { sy: 0.4, sz: 0.4, seg: 16 }); for (const s of [-1, 1]) q.box(0.3, 0.55, 1.2, dark, s * 0.72, 0.38, 0).cyl(0.18, 0.18, 1.2, dark, s * 0.72, 0.66, 0, { rx: PI / 2, seg: 14 }).cyl(0.2, 0.26, 0.75, 0xaab2c4, s * 0.5, -0.12, -0.75, { rx: PI / 2, seg: 14 }).cone(0.17, 0.7, 0xffb03a, s * 0.5, -0.12, -1.4, { rx: -PI / 2, g: 1 }).cone(0.09, 0.45, 0xfff3c0, s * 0.5, -0.12, -1.3, { rx: -PI / 2, g: 1 }); return q; };
/** A granny who never gets up from her flying armchair. */
export function flyingGranny(): Rig {
  const r = monster({ color: 0xd9a0e8, shape: 'round', eyes: 2, top: 'none', teeth: 'one', size: 0.82, brows: true }), g = new THREE.Group(), q = new Mold(), t = r.m.top as number; r.g.position.set(0, 0.62, 0.12); g.add(r.g); const chair = part(chairShape(0xff5c8a, 0xc93a68), g, 0, 0.5, 0); chair.receiveShadow = true;
  for (let i = 0; i < 11; i++) { const a = -0.4 + (i / 10) * (PI + 0.8) - PI, y = i % 2; q.ball(0.2, 0xe4e6ee, Math.cos(a) * 0.52, t - 0.18 - Math.abs(Math.cos(a)) * 0.22 + y * 0.05, Math.sin(a) * 0.4 - 0.06, { seg: 10 }); } q.ball(0.3, 0xe4e6ee, 0, t + 0.16, -0.12, { seg: 14 }).tor(0.13, 0.05, 0xffc928, 0, t + 0.34, -0.12, { rx: PI / 2, n: 14 });
  for (const s of [-1, 1]) q.tor(0.27, 0.055, 0x3a2a5a, s * 0.3, t * 0.66, 0.93, { n: 22 }); q.box(0.1, 0.05, 0.05, 0x3a2a5a, 0, t * 0.66, 1.0); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; q.ball(0.085, 0xf4f0ff, sin(a) * 0.86, t * 0.3 - Math.cos(a) * 0.06, Math.cos(a) * 0.86, { seg: 9 }); }
  const m = new THREE.Mesh(q.geo(), decoMat()); m.castShadow = true; r.m.inner.add(m); return { ...r, g, top: r.top + 0.62, pose: (time, p) => { r.pose(time, { ...p, walk: 0, step: 0, hop: 0 }); chair.rotation.z = sin(time * 1.7) * 0.02; } };
}

/** A whale with a smile. `dive` turns its nose up (1) or down (-1), `step` moves the tail. */
export function whale(blue = 0x5b93ea): Rig {
  const { g, b, seed } = base(), q = new Mold(), lite = 0xe6eeff;
  q.ball(0.9, blue, 0, 0.1, 0, { sy: 0.86, sz: 1.55, seg: 26 }).ball(0.82, lite, 0, -0.12, 0.08, { sy: 0.74, sz: 1.5, seg: 22 }).tor(0.42, 0.045, 0x24305a, 0, 0.12, 1.28, { arc: PI, rz: PI, rx: -0.2, n: 20 }).ball(0.13, 0x3f6cbc, 0, 0.86, 0.1, { sy: 0.35 }); for (const s of [-1, 1]) q.ball(0.13, 0xff9ecb, s * 0.62, 0.02, 1.06, { sz: 0.5, sy: 0.7 }).ball(0.3, blue, s * 0.98, -0.28, 0.3, { sx: 1.4, sy: 0.22, sz: 0.7, rz: s * -0.45, seg: 12 }); eye(q, -0.42, 0.34, 1.0, 0.17, 0.02); eye(q, 0.42, 0.34, 1.0, 0.17, -0.02); part(q, b);
  const tail = new THREE.Group(); tail.position.set(0, 0.08, -1.15); b.add(tail); const t = new Mold(); t.ball(0.42, blue, 0, 0, -0.2, { sz: 1.7, sy: 0.75, seg: 14 }); for (const s of [-1, 1]) t.ball(0.4, blue, s * 0.36, 0.02, -0.95, { sx: 1.25, sy: 0.18, sz: 0.62, ry: s * 0.6, seg: 14 }); part(t, tail);
  const spout = new THREE.Group(); spout.position.set(0, 0.9, 0.1); b.add(spout); const w = new Mold(); w.cyl(0.05, 0.08, 0.5, 0xd6f2ff, 0, 0.25, 0, { g: 0.2 }); for (let i = 0; i < 7; i++) w.ball(0.1, 0xd6f2ff, sin(i * 0.9) * 0.24, 0.5 - (i % 2) * 0.08, Math.cos(i * 0.9) * 0.24, { g: 0.2, seg: 8 }); part(w, spout);
  return { g, top: 1.3, size: 0.95, seed, pose(time, p) {
    const s = (p.step ?? 0) as number, dive = (p.dive as number) ?? 0, c = p.cheer ?? 0; b.rotation.x = -dive * 0.95 + sin(time * 1.3) * 0.03; b.rotation.z = sin(time * 0.9) * 0.05 + c * sin(time * 8) * 0.12; tail.rotation.x = sin(s * 1.6 + time * 1.5) * 0.35 - dive * 0.3; const u = (time * 0.35 + seed) % 1; spout.visible = u < 0.4 && !dive; spout.scale.setScalar(Math.max(0.01, sin((u / 0.4) * PI))); b.position.y = (p.talk ?? 0) * abs(sin(time * 9)) * 0.09;
  } };
}

/** A very small pirate crab in a green bottle; with `free` the bottle is gone. */
export function bottled(): Rig {
  const { g, b, seed } = base(), glassM = new THREE.MeshStandardMaterial({ color: 0x7be0b0, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.1, depthWrite: false }), prof = [[0, 0], [0.5, 0], [0.56, 0.08], [0.56, 1.05], [0.5, 1.28], [0.24, 1.5], [0.2, 1.62], [0.2, 1.95], [0.25, 1.97], [0.25, 2.06], [0.19, 2.06]].map(([x, y]) => new THREE.Vector2(x, y)), shell = new THREE.Group(); b.add(shell);
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), glassM); glass.renderOrder = 3; shell.add(glass); part(new Mold().cyl(0.19, 0.16, 0.34, 0xb8824a, 0, 2.12, 0, { seg: 14 }), shell);
  const crab = new THREE.Group(); crab.position.y = 0.1; b.add(crab); const q = new Mold(), red = 0xff5a3c; q.ball(0.32, red, 0, 0.34, 0, { sy: 0.82, seg: 20 }).ball(0.24, 0xffc9a0, 0, 0.27, 0.13, { sy: 0.7, seg: 14 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.cyl(0.03, 0.02, 0.24, 0xd94a2e, s * (0.22 + i * 0.03), 0.1, 0.12 - i * 0.13, { rz: s * 0.5 });
  q.box(0.62, 0.05, 0.3, 0x1d1d2b, 0, 0.68, 0, { rx: -0.05 }).ball(0.26, 0x1d1d2b, 0, 0.72, 0, { sx: 1.05, sy: 0.75, sz: 0.5, seg: 14 }).ball(0.075, 0xffffff, 0, 0.8, 0.13, { sz: 0.4, seg: 10 }).box(0.17, 0.03, 0.03, 0xffffff, 0, 0.71, 0.14, { rz: 0.5 }).box(0.17, 0.03, 0.03, 0xffffff, 0, 0.71, 0.14, { rz: -0.5 }); eye(q, -0.12, 0.52, 0.22, 0.095, 0.01); eye(q, 0.12, 0.52, 0.22, 0.095, -0.01); for (const s of [-1, 1]) q.ball(0.07, 0x6a3a1a, s * 0.08, 0.34, 0.31, { sx: 1.5, sy: 0.5, rz: s * -0.3, seg: 8 }); part(q, crab);
  const claw = (s: number) => part(new Mold().cyl(0.045, 0.045, 0.2, red, 0, 0.06, 0).ball(0.12, red, 0, 0.22, 0, { sx: 0.8, seg: 12 }).ball(0.06, red, 0.07, 0.34, 0, { sy: 1.5, seg: 8 }).ball(0.06, red, -0.07, 0.34, 0, { sy: 1.5, seg: 8 }), crab, s * 0.3, 0.32, 0.08), l = claw(-1), r = claw(1);
  return { g, top: 2.2, size: 0.7, seed, pose(t, p) {
    const free = !!p.free, w = p.walk ? 1 : 0, c = p.cheer ?? 0, s = ((p.step ?? 0) as number) * 1.5; shell.visible = !free; b.position.y = w * abs(sin(s)) * 0.34 + (free ? c * abs(sin(t * 7)) * 0.7 : 0); b.rotation.z = (free ? 0 : 0.12) + w * sin(s) * 0.18 + sin(t * 1.6) * 0.05; b.rotation.x = 0; crab.position.y = 0.1 + (free ? 0 : abs(sin(t * 5)) * 0.1 * (0.3 + (p.talk ?? 0) + c)); crab.scale.setScalar(free ? 1.5 : 1.12); l.rotation.z = 0.5 + sin(t * 6) * 0.3 * (0.3 + (p.talk ?? 0) + c); r.rotation.z = -0.5 - sin(t * 6 + 1) * 0.3 * (0.3 + (p.talk ?? 0) + (p.waveR ?? 0) * 2 + c);
  } };
}

/** A sheep made of cloud, on thin legs. */
export function cloudSheep() {
  const q = new Mold(), W = 0xf9f5ff, L = 0xe6dcff, F = 0x5a4a78; q.ball(0.64, W, 0, 1.08, -0.1, { sz: 1.25, seg: 16 }); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.78 + ((i * 7) % 10) * 0.062; q.ball(0.3 + (i % 3) * 0.05, i % 2 ? W : L, sin(a) * 0.52, y, -0.1 + Math.cos(a) * 0.68, { seg: 11 }); }
  q.ball(0.3, F, 0, 1.22, 0.92, { sy: 1.15, seg: 16 }).ball(0.24, W, 0, 1.52, 0.84, { seg: 11 }).ball(0.16, W, 0.16, 1.5, 0.86, { seg: 9 }).ball(0.16, W, -0.16, 1.5, 0.86, { seg: 9 }).ball(0.13, 0x7a6a9a, 0, 1.1, 1.13, { sx: 1.2, sy: 0.75, seg: 10 }); for (const s of [-1, 1]) q.ball(0.13, F, s * 0.36, 1.3, 0.84, { sx: 1.7, sy: 0.55, rz: s * -0.35, seg: 10 }).cyl(0.07, 0.08, 0.5, F, s * 0.3, 0.27, 0.42).cyl(0.07, 0.08, 0.5, F, s * 0.3, 0.27, -0.55); eye(q, -0.12, 1.3, 1.13, 0.095, 0.01); eye(q, 0.12, 1.3, 1.13, 0.095, -0.01); return q;
}

const starPts = (R: number, r: number) => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * PI * 2 + PI / 2, k = i % 2 ? r : R; return [Math.cos(a) * k, sin(a) * k]; });
/** A star, flat, facing +z. `dim`: its light is gone. */
export const starShape = (R: number, dim = false, thick = 0.3) => new Mold().slab(starPts(R, R * 0.52), R * thick, dim ? 0xa89c84 : 0xffe14d, 0, 0, 0, { bevel: R * 0.12, g: dim ? 0 : 1 });
/** A child of the stars, who floats. Its light goes out without `bright`. */
export function starling(): Rig {
  const { g, b, seed } = base(); b.position.y = 0.95; const z = 0.27, dim = part(starShape(0.8, true), b), lit = part(starShape(0.8), b), q = new Mold(); eye(q, -0.17, 0.08, z - 0.03, 0.13, 0.01); eye(q, 0.17, 0.08, z - 0.03, 0.13, -0.01); for (const s of [-1, 1]) q.ball(0.075, 0xff8fb0, s * 0.33, -0.07, z - 0.03, { sz: 0.4, sy: 0.7 }); q.tor(0.11, 0.028, 0x6a3a1a, 0, -0.08, z + 0.03, { arc: PI, rz: PI, n: 14 }); part(q, b); const sad = part(new Mold().ball(0.055, 0x8fd8ff, -0.2, -0.08, z + 0.06, { sy: 1.5 }), b);
  return { g, top: 1.75, size: 0.8, seed, pose(t, p) { const on = !!p.bright, c = p.cheer ?? 0; dim.visible = !on; lit.visible = on; sad.visible = !on && sin(t * 2.2) > -0.3; sad.position.y = -((t * 0.35) % 0.3); b.position.y = 0.95 + sin(t * 2) * 0.09 + c * abs(sin(t * 7)) * 0.4 + (p.talk ?? 0) * abs(sin(t * 12)) * 0.05; b.rotation.z = sin(t * 1.3) * 0.13 + c * sin(t * 9) * 0.25; b.rotation.y = c * sin(t * 4) * 0.7; b.scale.setScalar(on ? 1.08 + sin(t * 5) * 0.03 : 1); } };
}

/** The parts of a robot, each on its own: boots that run, a tummy that rolls, two arms. */
export const robotPart = (k: 'legs' | 'body' | 'arms') => { const q = new Mold(), M = 0x9fb4c8, D = 0x4a5a78, O = 0xff8a3c; if (k === 'legs') for (const s of [-1, 1]) q.cyl(0.11, 0.11, 0.55, D, s * 0.25, 0.5, 0).ball(0.15, M, s * 0.25, 0.78, 0).box(0.32, 0.22, 0.5, O, s * 0.25, 0.13, 0.06).ball(0.16, O, s * 0.25, 0.16, 0.3, { sy: 0.75 });
  else if (k === 'body') { q.box(0.95, 0.9, 0.7, M, 0, 0.45, 0).box(0.99, 0.1, 0.74, O, 0, 0.82, 0).box(0.99, 0.1, 0.74, O, 0, 0.1, 0).cyl(0.24, 0.24, 0.08, 0x1d2b4a, 0, 0.47, 0.35, { rx: PI / 2, seg: 20 }).ball(0.11, 0x5cffb0, 0, 0.47, 0.4, { g: 1, sz: 0.5 }); for (let i = 0; i < 8; i++) q.ball(0.04, D, i % 2 ? 0.4 : -0.4, 0.24 + (i >> 1) * 0.15, 0.35); }
  else for (const s of [-1, 1]) { q.ball(0.15, M, s * 0.62, 0.7, 0).cyl(0.085, 0.085, 0.55, D, s * 0.66, 0.4, 0).tor(0.13, 0.05, O, s * 0.66, 0.03, 0, { arc: PI * 1.5, rz: PI * 0.75, n: 12 }); } return q; };
/** A rusty robot. `parts` says how much of it is here: 0 only the head, 1 with legs, 2 with the body, 3 all of it. */
export function rusty(): Rig {
  const { g, b, seed } = base(), legs = part(robotPart('legs'), b), body = part(robotPart('body'), b, 0, 0.78, 0), arms = part(robotPart('arms'), b, 0, 0.9, 0), head = new THREE.Group(); b.add(head); const q = new Mold(), M = 0x9fb4c8, R = 0xb8683a;
  q.box(0.95, 0.7, 0.72, M, 0, 0.37, 0).box(0.8, 0.46, 0.06, 0x1d2b4a, 0, 0.4, 0.36).box(0.3, 0.2, 0.05, R, 0.3, 0.62, 0.35, { rz: 0.2 }).ball(0.16, R, -0.4, 0.14, 0.24, { sz: 0.6, sx: 0.6, seg: 8 }).cyl(0.03, 0.03, 0.36, 0x4a5a78, 0, 0.88, 0).ball(0.1, 0xff5470, 0, 1.08, 0, { g: 1 }); for (const s of [-1, 1]) q.cyl(0.16, 0.16, 0.14, 0xff8a3c, s * 0.53, 0.4, 0, { rz: PI / 2, seg: 14 }); part(q, head); const eyes = part(new Mold().ball(0.1, 0x5cffb0, -0.2, 0.46, 0.39, { g: 1, sz: 0.4 }).ball(0.1, 0x5cffb0, 0.2, 0.46, 0.39, { g: 1, sz: 0.4 }), head), mouth = part(new Mold().box(0.36, 0.06, 0.03, 0x5cffb0, 0, 0, 0, { g: 1 }), head, 0, 0.27, 0.39);
  return { g, top: 1.15, size: 0.8, seed, pose(t, p) {
    const n = (p.parts as number) ?? 0, w = p.walk ? 1 : 0, s = ((p.step ?? 0) as number) * 1.5, c = p.cheer ?? 0, d = (p.dance as number) ?? 0; legs.visible = n > 0; body.visible = n > 1; arms.visible = n > 2; const y = n > 1 ? 1.7 : n > 0 ? 0.8 : 0; head.position.y = y + abs(sin(t * 6)) * 0.05 * (p.talk ?? 0) + (n ? 0 : abs(sin(t * 2.4)) * 0.03); head.rotation.set(0, sin(t * 0.9) * 0.2 + d * sin(t * 8) * 0.7, n ? sin(t * 1.3) * 0.05 : 0.2 + sin(t * 1.1) * 0.1); b.position.y = w * abs(sin(s)) * 0.16 + c * abs(sin(t * 7)) * 0.4 + d * abs(sin(t * 8)) * 0.18; b.rotation.z = w * sin(s) * 0.09 + d * sin(t * 4) * 0.12; b.rotation.y = d * sin(t * 2) * 0.6;
    arms.rotation.x = c || d ? PI + sin(t * 8) * 0.25 : w * sin(s) * 0.4; arms.position.y = c || d ? 2.1 : 0.9; const k = (t + seed) % 3.3 < 0.13 ? 0.15 : 1; eyes.scale.y = k; eyes.position.y = 0.46 * (1 - k); mouth.scale.set(1, 1 + (p.talk ?? 0) * (1 + sin(t * 17)) * 1.6, 1);
  } };
}
