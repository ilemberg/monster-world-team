// The things to wear that only THE BIG GRAB has. Each one is built from the same shape twice: small on the child,
// and as big as a car in the heap of prizes. Parts that move by themselves are left still in the heap.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, type Put } from '../kit';
import type { ShopItem } from '../../actors/outfit';

const PI = Math.PI, L = PI / 2, INK = 0x23263a, WHITE = 0xe8e4da, GOLD = 0xe8ac2c, PINK = 0xff4f9a, STEEL = 0xaab4c8, BRIGHT = [0xff4d4d, 0xff9f1c, 0xffe14d, 0x4ddc6a, 0x3d8bff, 0x9b5cff];
const W = (id: string, slot: ShopItem['slot'], name: string, icon: string): ShopItem => ({ id: `grab-${id}`, slot, name, price: 80, icon, shop: 'prize' });
export const GRAB_GOODS: ShopItem[] = [W('claw', 'hat', 'Claw hat', '🦾'), W('disco', 'hat', 'Disco hat', '🪩'), W('gum', 'hat', 'Gumball hat', '🍬'), W('gift', 'hat', 'Surprise hat', '🎁'), W('eyes', 'glasses', 'Googly eyes', '👀'), W('arms', 'back', 'Robot arms', '🤖'), W('wings', 'back', 'Coin wings', '🪽')];

/** a part of its own: where it hangs, what it is made of, how it moves */
interface Part { at: [number, number, number]; make: (k: Kit) => void; move: (g: THREE.Group, t: number) => void }
interface Thing { still: (k: Kit) => void; parts: Part[] }

const finger = (k: Kit, c: number, s = 1) => k.cyl(0.035 * s, 0.045 * s, 0.24 * s, c, 0.1 * s, -0.09 * s, 0, { rz: 0.9 }, 8).ball(0.055 * s, c, 0.19 * s, -0.16 * s, 0).cyl(0.02 * s, 0.045 * s, 0.24 * s, c, 0.15 * s, -0.27 * s, 0, { rz: -0.35 }, 8);
const wing = (k: Kit, s: number) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) { const a = 0.15 + i * 0.3, d = 0.28 + r * 0.24; k.cyl(0.125, 0.125, 0.03, r % 2 ? 0xffc93c : GOLD, s * Math.cos(a) * d * 1.25, Math.sin(a) * d * 1.15 - r * 0.02, -r * 0.03, { rx: L }, 14).cyl(0.075, 0.075, 0.04, 0xfff0a8, s * Math.cos(a) * d * 1.25, Math.sin(a) * d * 1.15 - r * 0.02, -r * 0.03, { rx: L }, 10); } };
const THINGS: Record<string, Thing> = {
  // a small claw on a string over a red cap: it opens and shuts
  claw: {
    still: (k) => { k.add(new THREE.SphereGeometry(0.5, 22, 10, 0, PI * 2, 0, L), PINK, 0, 0.12, 0, { sy: 0.8 }).cyl(0.53, 0.53, 0.09, 0xffd23f, 0, 0.16, 0, {}, 26).cyl(0.03, 0.03, 1.0, STEEL, 0, 0.9, -0.42, {}, 8).cyl(0.03, 0.03, 0.46, STEEL, 0, 1.38, -0.2, { rx: L }, 8).ball(0.05, STEEL, 0, 1.38, -0.42).ball(0.05, STEEL, 0, 1.38, 0.02).cyl(0.012, 0.012, 0.2, INK, 0, 1.28, 0.02, {}, 6).ball(0.1, 0xffd23f, 0, 1.17, 0.02, { sy: 0.7 }); },
    parts: [0, 1, 2].map((i) => ({ at: [0, 1.15, 0.02] as [number, number, number], make: (k: Kit) => { k.origin(0, 0, 0, (i / 3) * PI * 2 + 0.5); finger(k, STEEL, 0.9); }, move: (g: THREE.Group, t: number) => { const a = (i / 3) * PI * 2 + 0.5, o = 0.18 + Math.sin(t * 2.4) * 0.28; g.setRotationFromAxisAngle(new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)), -o); } })),
  },
  disco: { still: (k) => { k.cyl(0.4, 0.52, 0.16, INK, 0, 0.36, 0, {}, 26).cyl(0.06, 0.06, 0.2, GOLD, 0, 0.5, 0, {}, 10); }, parts: [{ at: [0, 0.94, 0], make: (k) => { k.ball(0.37, 0x8f9cc0, 0, 0, 0); for (let j = 1; j < 8; j++) { const p = (j / 8) * PI, n = Math.max(4, Math.round(Math.sin(p) * 15)); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; k.box(0.1, 0.1, 0.03, (i * 7 + j * 5) % 4 === 0 ? BRIGHT[(i + j) % 6] : (i + j) % 2 ? 0xf2f6ff : 0xc3cee6, Math.sin(p) * Math.sin(a) * 0.375, Math.cos(p) * 0.375, Math.sin(p) * Math.cos(a) * 0.375, { ry: a, rx: 0 }); } } }, move: (g, t) => { g.rotation.y = t * 1.3; } }] },
  gum: {
    still: (k) => { k.cyl(0.36, 0.5, 0.28, 0xe8343f, 0, 0.42, 0, {}, 24).cyl(0.4, 0.4, 0.06, GOLD, 0, 0.58, 0, {}, 24).box(0.18, 0.16, 0.05, GOLD, 0, 0.4, 0.44, { rx: -0.45 }).ball(0.04, INK, 0, 0.4, 0.48).cyl(0.17, 0.26, 0.12, 0xe8343f, 0, 1.3, 0, {}, 20).ball(0.06, GOLD, 0, 1.39, 0); for (let i = 0; i < 46; i++) { const y = 1 - (i / 45) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; k.ball(0.095, BRIGHT[(i * 5) % 6], Math.cos(a) * r * 0.32, 0.94 + y * 0.31, Math.sin(a) * r * 0.32); } },
    parts: [],
  },
  // a present: now and then the lid jumps up and a star on a spring looks out
  gift: {
    still: (k) => { k.box(0.72, 0.5, 0.72, 0x7a4fe0, 0, 0.66, 0).box(0.14, 0.505, 0.735, 0xffd23f, 0, 0.66, 0).box(0.735, 0.505, 0.14, 0xffd23f, 0, 0.66, 0); },
    parts: [
      { at: [0, 0.96, -0.36], make: (k) => { k.box(0.8, 0.13, 0.8, 0x9b6cff, 0, 0, 0.36).box(0.15, 0.135, 0.81, 0xffd23f, 0, 0, 0.36).box(0.81, 0.135, 0.15, 0xffd23f, 0, 0, 0.36); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.12, 0.045, 7, 16), 0xffd23f, s * 0.13, 0.15, 0.36, { rz: s * 0.5, sx: 1.3 }); }, move: (g, t) => { g.rotation.x = -Math.max(0, Math.sin(t * 1.1) - 0.45) * 2.4; } },
      { at: [0, 0.9, 0], make: (k) => { for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(0.08, 0.018, 6, 12), STEEL, 0, -0.28 + i * 0.07, 0, { rx: L }); k.ball(0.15, 0xffe14d, 0, 0.14, 0).ball(0.028, INK, -0.055, 0.17, 0.14).ball(0.028, INK, 0.055, 0.17, 0.14); }, move: (g, t) => { const u = Math.max(0, Math.sin(t * 1.1) - 0.45) * 1.8; g.scale.set(1, 0.3 + u * 0.9, 1); g.position.y = 0.72 + u * 0.4 + Math.sin(t * 9) * 0.03 * u; } },
    ],
  },
  eyes: {
    still: (k) => { k.box(0.12, 0.04, 0.04, INK, 0, 0.05, 0.46).add(new THREE.TorusGeometry(0.47, 0.022, 6, 30), INK, 0, 0.05, 0, { rx: L }); for (const s of [-1, 1]) k.cyl(0.215, 0.215, 0.05, INK, s * 0.21, 0.06, 0.44, { rx: L }, 22).cyl(0.19, 0.19, 0.07, 0xffffff, s * 0.21, 0.06, 0.445, { rx: L }, 22); },
    parts: [-1, 1].map((s) => ({ at: [s * 0.21, 0.06, 0.488] as [number, number, number], make: (k: Kit) => { k.cyl(0.1, 0.1, 0.02, INK, 0, -0.075, 0, { rx: L }, 16).ball(0.025, 0xffffff, 0.03, -0.04, 0.01); }, move: (g: THREE.Group, t: number) => { g.rotation.z = Math.sin(t * 3.1 + s) * 1.5 + Math.sin(t * 7.3 + s * 2) * 0.7; } })),
  },
  arms: {
    still: (k) => { k.box(0.5, 0.46, 0.2, 0x5a6484, 0, 0.36, -0.36).box(0.36, 0.28, 0.06, 0x2a3150, 0, 0.38, -0.47); for (let i = 0; i < 3; i++) k.ball(0.045, BRIGHT[i * 2], -0.1 + i * 0.1, 0.44, -0.5); for (const s of [-1, 1]) k.ball(0.11, GOLD, s * 0.28, 0.5, -0.38); },
    parts: [-1, 1].map((s) => ({ at: [s * 0.28, 0.5, -0.38] as [number, number, number], make: (k: Kit) => { for (let i = 0; i < 6; i++) k.ball(0.075, i % 2 ? STEEL : 0x7f8bb0, s * (0.09 + i * 0.09), 0.05 + i * 0.075, 0.01 * i); k.ball(0.1, GOLD, s * 0.62, 0.5, 0.06); for (const f of [-1, 1]) k.cyl(0.03, 0.04, 0.22, PINK, s * 0.62 + f * 0.1, 0.63, 0.06, { rz: -f * 0.5 }, 8).cyl(0.012, 0.035, 0.16, PINK, s * 0.62 + f * 0.11, 0.78, 0.06, { rz: f * 0.5 }, 8); }, move: (g: THREE.Group, t: number) => { g.rotation.z = s * (Math.sin(t * 2.3 + s) * 0.3); g.rotation.x = Math.sin(t * 3.1 + s * 2) * 0.3; } })),
  },
  wings: { still: (k) => { k.ball(0.11, GOLD, 0, 0.36, -0.3); }, parts: [-1, 1].map((s) => ({ at: [s * 0.06, 0.34, -0.32] as [number, number, number], make: (k: Kit) => wing(k, s), move: (g: THREE.Group, t: number) => { g.rotation.y = s * (0.25 + Math.sin(t * 4) * 0.35); } })) },
};

/** Put on by the child. The parts move by themselves while they are drawn. */
function worn(id: string): THREE.Group | null {
  const q = THINGS[id.slice(5)]; if (!q || !id.startsWith('grab-')) return null; const g = new THREE.Group(), o = { roughness: 0.4 }, k = new Kit(); q.still(k); k.mesh(g, o);
  for (const p of q.parts) { const n = new THREE.Group(), pk = new Kit(); n.position.set(...p.at); p.make(pk); const m = pk.mesh(n, o); m.onBeforeRender = () => p.move(n, performance.now() / 1000); p.move(n, 0.6); g.add(n); } return g;
}
export const grabHat = (id: string) => worn(id);
export const grabBack = (id: string) => { const g = worn(id); return g && { g }; };
/** a kit whose balls have fewer sides: things that lie about by the dozen */
export class Low extends Kit { ball(r: number, c: number, x: number, y: number, z: number, o: Put = {}) { return this.add(new THREE.SphereGeometry(r, r > 0.2 ? 12 : 7, r > 0.2 ? 8 : 5), c, x, y, z, o); } }
/** all of it in one shape, for the heap */
export function wearShape(id: string) {
  const q = THINGS[id.slice(5)], k = new Low(), all: THREE.BufferGeometry[] = []; q.still(k); all.push(k.geo());
  for (const p of q.parts) { const n = new THREE.Group(), pk = new Low(); n.position.set(...p.at); p.move(n, 0.6); n.updateMatrix(); p.make(pk); all.push(pk.geo().applyMatrix4(n.matrix)); } return mergeGeometries(all)!;
}
