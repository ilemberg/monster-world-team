// Make your own fish: a shape, two colours, a pattern and something silly on top. A fish is kept as a
// short code in the profile (`myFish`), and the same code always gives the same fish.
import * as THREE from 'three';
import { Maker } from '../fish/kinds';

const INK = 0x15121f, WHITE = 0xffffff, PI = Math.PI, TAU = PI * 2;
export const SHAPES: [string, string][] = [['Round', '🎈'], ['Long', '🥖'], ['Box', '📦'], ['Heart', '💜'], ['Star', '⭐'], ['Pancake', '🥞']];
export const COLOURS: [string, string, number][] = [['Red', '🔴', 0xf0484f], ['Orange', '🟠', 0xff8a2a], ['Yellow', '🟡', 0xffcf2a], ['Green', '🟢', 0x4fc25a], ['Blue', '🔵', 0x3a8cf0], ['Purple', '🟣', 0x9a5cf0], ['Pink', '🌸', 0xff7ab8], ['Black', '⚫', 0x3a3850]];
export const PATTERNS: [string, string][] = [['Stripes', '🦓'], ['Dots', '🐞'], ['Rainbow', '🌈'], ['Two colours', '🌗'], ['Checks', '🏁']];
export const EXTRAS: [string, string][] = [['Top hat', '🎩'], ['Crown', '👑'], ['Unicorn horn', '🦄'], ['Glasses', '👓'], ['Propeller', '🚁'], ['Mustache', '🥸']];
const FIRST = ['Captain', 'Sir', 'Super', 'Princess', 'Doctor', 'Mister', 'Baby', 'King', 'Lady', 'Professor'], LAST = ['Bloop', 'Bubbles', 'Wiggle', 'Splash', 'Noodle', 'Flop', 'Pickle', 'Zoom', 'Blub', 'Waffle', 'Snorkel', 'Fin'];
export const newName = () => `${FIRST[(Math.random() * FIRST.length) | 0]} ${LAST[(Math.random() * LAST.length) | 0]}`;
/** shape.colour.colour.pattern.extra.name */
export const fishCode = (s: number, a: number, b: number, p: number, e: number, name: string) => `${s}.${a}.${b}.${p}.${e}.${name}`;
export const fishName = (code: string) => code.split('.')[5] ?? 'Fish';
const RB = [0xff5a5a, 0xffa53a, 0xffe14d, 0x5fd06a, 0x4aa8ff, 0xb07aff];
const made = new Map<string, THREE.BufferGeometry>();
/** nose towards +z, about a metre long, like all the fish here */
export function myFishGeo(code: string) {
  const old = made.get(code); if (old) return old; const [s, a, b, p, e] = code.split('.').map(Number), A = COLOURS[a]?.[2] ?? 0xff7ab8, B = COLOURS[b]?.[2] ?? 0xffcf2a, f = new Maker(), F = 0xffffff;
  const col = (x: number, y: number, z: number) => { switch (p) { case 0: return Math.sin(z * 24) > 0.1 ? A : B; case 1: return Math.sin(z * 17 + 1) * Math.sin(y * 17 + (x > 0 ? 0.4 : 0)) > 0.35 ? B : A; case 2: return RB[Math.max(0, Math.min(5, Math.floor((0.5 - z) * 6)))]; case 3: return y > 0.02 ? A : B; default: return (Math.floor(z * 7 + 50) + Math.floor(y * 7 + 50)) % 2 ? A : B; } };
  let ex = 0.13, ey = 0.12, ez = 0.36, er = 0.09, top = 0.27, tail = -0.5, side = 0.2;
  const slab = (sh: THREE.Shape, d: number) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 20 }); g.translate(0, 0, -d / 2); g.rotateY(-PI / 2); return g.index ? g.toNonIndexed() : g; };
  switch (s) {
    case 0: f.body(0.8, 0.8, 0.86, col, 0.25); ex = 0.17; ey = 0.14; ez = 0.33; top = 0.4; tail = -0.44; side = 0.38; break;
    case 1: f.body(0.3, 0.32, 1.35, col, 0.6); ex = 0.1; ey = 0.08; ez = 0.52; er = 0.08; top = 0.16; tail = -0.7; side = 0.13; break;
    case 2: { const g = new THREE.BoxGeometry(0.5, 0.52, 0.8, 1, 12, 16).toNonIndexed(); f.add(g, col); ex = 0.14; ey = 0.1; ez = 0.4; top = 0.26; tail = -0.44; side = 0.24; break; }
    case 3: { const h = new THREE.Shape(); h.moveTo(-0.42, 0); h.bezierCurveTo(-0.1, 0.34, 0.2, 0.5, 0.42, 0.3); h.bezierCurveTo(0.56, 0.14, 0.44, 0.02, 0.34, 0); h.bezierCurveTo(0.44, -0.02, 0.56, -0.14, 0.42, -0.3); h.bezierCurveTo(0.2, -0.5, -0.1, -0.34, -0.42, 0); f.add(slab(h, 0.24), col); ex = 0.17; ey = 0.17; ez = 0.36; top = 0.36; tail = -0.44; side = 0.16; break; }
    case 4: { const h = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = (i / 10) * TAU, r = i % 2 ? 0.26 : 0.52; i ? h.lineTo(Math.cos(q) * r, Math.sin(q) * r) : h.moveTo(r, 0); } f.add(slab(h, 0.22), col); ex = 0.17; ey = 0.08; ez = 0.22; top = 0.3; tail = -0.42; side = 0.16; break; }
    default: f.ball(0.5, col, 0, 0, 0, [1.1, 0.26, 0.95]); ex = 0.16; ey = 0.12; ez = 0.34; top = 0.13; tail = -0.5; side = 0.45;
  }
  f.tail(B, tail, 1.05).fins(B, side, -0.03, 0.06, 1.15); if (e > 2) f.sail(B, top - 0.03, -0.12, 0.15, 0.32); f.eyes(ex, ey, ez, er).smile(ey - er - 0.09, ez + (s === 4 ? 0.12 : 0.07), 0.065);
  switch (e) {
    case 0: f.cyl(0.2, 0.2, 0.03, INK, 0, top, 0.12).cyl(0.125, 0.13, 0.22, INK, 0, top + 0.11, 0.12).cyl(0.135, 0.135, 0.05, 0xe8434f, 0, top + 0.04, 0.12); break;
    case 1: f.cyl(0.15, 0.13, 0.1, 0xffc93a, 0, top + 0.03, 0.12, [0, 0, 0], 20); for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU; f.cone(0.045, 0.13, 0xffc93a, Math.sin(q) * 0.13, top + 0.13, 0.12 + Math.cos(q) * 0.13).ball(0.028, i % 2 ? 0xe8434f : 0x3a8cf0, Math.sin(q) * 0.13, top + 0.2, 0.12 + Math.cos(q) * 0.13); } break;
    case 2: f.cone(0.065, 0.42, 0xffd23f, 0, top + 0.16, ez - 0.1, [0.55, 0, 0]); for (let i = 0; i < 5; i++) f.ball(0.08, RB[i], 0, top - 0.02 - i * 0.015, 0.12 - i * 0.11, [0.5, 1.2, 0.9]); break;
    case 3: for (const q of [-1, 1]) f.ring(er * 1.35, 0.018, 0xe8434f, q * ex, ey, ez + er * 0.75, [0, q * 0.3, 0]); f.box(ex, 0.025, 0.025, 0xe8434f, 0, ey, ez + er * 0.9); break;
    case 4: f.cyl(0.015, 0.015, 0.16, INK, 0, top + 0.08, 0).ball(0.04, 0xffd23f, 0, top + 0.17, 0); for (let i = 0; i < 3; i++) f.ball(0.13, [0xe8434f, 0x3a8cf0, 0xffd23f][i], Math.sin(i * 2.09) * 0.15, top + 0.17, Math.cos(i * 2.09) * 0.15, [0.45, 0.08, 1], [0, i * 2.09, 0]); break;
    default: for (const q of [-1, 1]) f.ball(0.1, 0x4a2e1a, q * 0.085, ey - er - 0.055, ez + 0.1, [1.15, 0.42, 0.45], [0, 0, q * -0.35]).ball(0.035, 0x4a2e1a, q * 0.2, ey - er - 0.02, ez + 0.08); f.ball(0.06, 0xffb0a0, 0, ey - er - 0.005, ez + 0.13); }
  void F; void WHITE; const g = f.geo(); g.computeBoundingSphere(); made.set(code, g); return g;
}
