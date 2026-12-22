// The six race cars of Race Island. Each one is a monster of its own: a dragon, a shark, a rocket, a
// cake, a slime hot rod and a bat. Built like every other car (carModel.ts): one mesh for each finish
// and the wheels apart, so they race here, stand in the garage and drive in the city the same way.
import * as THREE from 'three';
import { Kit } from '../../kit';
import { bar, CHROME, glassM, INK, lampM, RUBBER, slab, TOOTH, trimM, type CarParts } from '../../carModel';
import { mir, plate, rod, tube } from '../../planeModel';
// @ts-ignore preview code is plain JS
import { rbox } from '../../v2/core.js';

export type RaceStyle = 'fang' | 'shark' | 'comet' | 'cake' | 'slime' | 'bat';
export interface Racer { id: RaceStyle; name: string; icon: string; /** what makes it special, as the pit crew says it */ say: string; color: string;
  /** top speed, how well it steers, how long its turbo lasts (1 is ordinary) */ go: number; turn: number; turbo: number; /** fire, bubbles, stars... behind it while the turbo is on */ trail: number[] }
export const RACERS: Racer[] = [
  { id: 'fang', name: 'Fang', icon: '🐲', say: 'Fang is a dragon! Its turbo is real dragon fire!', color: '#c02a2a', go: 1, turn: 0.98, turbo: 1.25, trail: [0xffd23f, 0xff8a1f, 0xff4a1f] },
  { id: 'shark', name: 'Sharky', icon: '🦈', say: 'Sharky is so fast, even the fish are scared!', color: '#1f62b0', go: 1.04, turn: 0.96, turbo: 1, trail: [0x9fe8ff, 0x4fb8ff, 0xffffff] },
  { id: 'comet', name: 'Comet', icon: '🚀', say: 'Comet is a rocket with wheels! Three, two, one!', color: '#8a93a8', go: 1.05, turn: 0.92, turbo: 1.1, trail: [0xffffff, 0xffe27a, 0xff9a3c] },
  { id: 'cake', name: 'Sweetie', icon: '🧁', say: 'Sweetie turns like a dream. Please do not lick it!', color: '#c2447e', go: 0.98, turn: 1.14, turbo: 1.05, trail: [0xff8ac4, 0x8ae0ff, 0xffe27a, 0x9bee8a] },
  { id: 'slime', name: 'Gloop', icon: '🟢', say: 'Gloop never slips, because it is slimy already!', color: '#3f8f1f', go: 0.99, turn: 1.08, turbo: 1.1, trail: [0x9bf02f, 0x5fd01f, 0xd8ff7a] },
  { id: 'bat', name: 'Batsy', icon: '🦇', say: 'Batsy sees in the dark, and flies over every bump!', color: '#4f2f9a', go: 1.03, turn: 1.02, turbo: 1, trail: [0xc07aff, 0x7a4fff, 0xff6fd0] },
];
export const racerOf = (id: string) => RACERS.find((r) => r.id === id);
export const isRace = (s: string): s is RaceStyle => RACERS.some((r) => r.id === s);

const PI = Math.PI, TAU = PI * 2;
/** shiny paint; the colours are in the shapes */
const paint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.36, metalness: 0.12, clearcoat: 0.55, clearcoatRoughness: 0.4 });
/** things on a car that shine by themselves: neon strips, slime, eyes in the dark */
export const raceGlow = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.25, 1.25, 1.25) });

interface Build { B: Kit; T: Kit; L: Kit; G: Kit; N: Kit }
interface Plan { front: [number, number, number, number]; rear: [number, number, number, number]; sit: [number, number, number]; roof: number; screen: { y: number; z: number; lean: number }; wheel: (k: Kit, side: number, r: number, w: number, rear: boolean) => void; draw: (b: Build) => void; half?: [number, number, number] }

// ---------- wheels ----------
const tyre = (k: Kit, r: number, w: number, c = RUBBER) => { k.add(new THREE.TorusGeometry(r * 0.7, r * 0.3, 10, 26), c, 0, 0, 0, { ry: PI / 2, sz: w / (r * 0.6) }); k.cyl(r * 0.68, r * 0.68, w * 0.8, 0x32343f, 0, 0, 0, { rz: PI / 2 }, 22); };
const spokes = (k: Kit, side: number, r: number, w: number, n: number, c: number, hub: number, bend = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; k.box(0.06, r * 0.5, r * 0.17, c, side * w * 0.44, Math.cos(a) * r * 0.33, Math.sin(a) * r * 0.33, { rx: a + bend }); } k.add(new THREE.TorusGeometry(r * 0.6, r * 0.06, 6, 24), c, side * w * 0.43, 0, 0, { ry: PI / 2 }).ball(r * 0.17, hub, side * w * 0.48, 0, 0); };
/** a red-and-white swirl like a peppermint */
const mint = (k: Kit, side: number, r: number, w: number) => { k.cyl(r * 0.62, r * 0.62, 0.04, 0xf3ead8, side * w * 0.44, 0, 0, { rz: PI / 2 }, 26); for (let i = 0; i < 6; i++) { const sh = new THREE.Shape(), a = (i / 6) * TAU; sh.moveTo(0, 0); for (let j = 0; j <= 8; j++) { const q = a + j * 0.09, R = (j / 8) * r * 0.6; sh.lineTo(Math.cos(q) * R, Math.sin(q) * R); } for (let j = 8; j >= 0; j--) { const q = a + 0.52 + j * 0.09, R = (j / 8) * r * 0.6; sh.lineTo(Math.cos(q) * R, Math.sin(q) * R); } k.add(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }), 0xe0405e, side * (w * 0.46), 0, 0, { ry: side * PI / 2 }); } k.ball(r * 0.14, 0xe0405e, side * w * 0.48, 0, 0); };
/** a driver's seat, a wheel to hold and a small dashboard */
function cabin(b: Build, y: number, z: number, c: number) { b.T.add(rbox(0.74, 0.2, 0.7, 0.08), c, 0, y, z).add(rbox(0.74, 0.86, 0.2, 0.09), c, 0, y + 0.42, z - 0.42, { rx: -0.16 }).add(rbox(0.46, 0.26, 0.16, 0.07), c, 0, y + 0.98, z - 0.5).box(0.84, 0.2, 0.2, INK, 0, y + 0.34, z + 0.72); b.T.add(new THREE.TorusGeometry(0.17, 0.032, 7, 18), INK, 0, y + 0.48, z + 0.5, { rx: -0.5 }).cyl(0.03, 0.03, 0.24, INK, 0, y + 0.42, z + 0.6, { rx: 1.05 }, 6); for (let i = 0; i < 3; i++) b.L.box(0.1, 0.06, 0.02, [0xff5a5a, 0xffcf3f, 0x5fe08a][i], -0.16 + i * 0.16, y + 0.36, z + 0.61); }
const eye = (b: Build, x: number, y: number, z: number, r: number, iris: number, lid: number, tilt = 0.25) => { for (const s of [-1, 1]) { b.L.ball(r, 0xf3efe0, s * x, y, z); b.T.ball(r * 0.6, iris, s * (x + r * 0.12), y, z + r * 0.52, { sz: 0.7 }).ball(r * 0.33, 0x101018, s * (x + r * 0.13), y, z + r * 0.84, { sz: 0.5, sx: 0.7 }).ball(r * 0.12, 0xffffff, s * (x + r * 0.05) + r * 0.12, y + r * 0.24, z + r * 0.94); b.B.add(new THREE.SphereGeometry(r * 1.13, 16, 8, 0, TAU, 0, PI / 2.5), lid, s * x, y + 0.01, z - 0.01, { rz: s * -tilt, rx: 0.2 }); } };
const teeth = (k: Kit, n: number, w: number, y: number, z: number, len: number, up: boolean, curve = 0) => { for (let i = 0; i < n; i++) { const f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0; k.cone(w / n * 0.9, len * (1 - Math.abs(f) * 0.25), TOOTH, f * w, y + (up ? 1 : -1) * len * 0.5, z - f * f * curve, { rx: up ? 0 : PI }, 8); } };
const pipe = (b: Build, x: number, y: number, z: number, r: number, len: number, up = 0.12) => { for (const s of [-1, 1]) { b.T.cyl(r, r * 0.8, len, CHROME, s * x, y, z, { rx: PI / 2 + up }, 14).cyl(r * 0.72, r * 0.72, 0.03, 0x15151c, s * x, y - Math.sin(up) * len * 0.5 * -1, z - len * 0.5, { rx: PI / 2 + up }, 14); } };

const PLANS: Record<RaceStyle, Plan> = {
  // ---------------------------------------------------------------- a red dragon that lies low on its claws
  fang: { front: [0.95, 0.42, 0.34, 1.38], rear: [0.94, 0.52, 0.5, -1.35], sit: [0, 0.6, -0.42], roof: 1.75, screen: { y: 1.02, z: 0.52, lean: 0.9 },
    wheel: (k, s, r, w) => { tyre(k, r, w); spokes(k, s, r, w, 5, 0xe8b13a, 0xc02a2a, 0.5); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.cone(r * 0.1, r * 0.36, TOOTH, s * w * 0.56, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, { rx: a, rz: 0 }, 6); } },
    draw: (b) => {
      const R = 0xc22b2b, D = 0x8a1a22, O = 0xf0912a, Y = 0xe8b13a; b.B.add(slab([[-2.0, 0.34], [1.6, 0.34], [2.0, 0.46], [1.9, 0.72], [0.9, 0.96], [0.35, 0.98], [-0.95, 1.02], [-1.7, 1.12], [-2.15, 0.9]], 0.62, false, 0.16), R).add(slab([[-1.9, 0.26], [1.7, 0.26], [1.95, 0.4], [-2.05, 0.46]], 0.76, false, 0.08), O);
      // the head: a long snout, open jaws, horns, ears like fins
      b.B.add(rbox(1.0, 0.52, 1.1, 0.24), R, 0, 0.86, 2.05).add(rbox(0.86, 0.34, 0.7, 0.16), R, 0, 0.84, 2.62).add(rbox(0.8, 0.18, 1.0, 0.09), D, 0, 0.45, 2.42, { rx: 0.1 }); for (const s of [-1, 1]) { b.T.ball(0.085, 0x2a0d12, s * 0.2, 0.96, 2.95, { sz: 0.7 }); b.B.ball(0.14, R, s * 0.22, 0.98, 2.86); }
      teeth(b.T, 7, 0.36, 0.7, 2.94, 0.17, false, 0.1); teeth(b.T, 6, 0.32, 0.52, 2.86, 0.15, true, 0.1); b.T.add(rbox(0.3, 0.06, 0.7, 0.03), 0xff7a8a, 0, 0.58, 2.5, { rx: 0.06 });
      eye(b, 0.36, 1.13, 1.98, 0.2, 0xf2b51f, D, -0.32); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) b.T.cyl(0.1 - i * 0.015, 0.115 - i * 0.015, 0.17, i % 2 ? 0xe8d9b0 : TOOTH, s * (0.34 + i * 0.05), 1.27 + i * 0.1, 1.72 - i * 0.12, { rx: -0.85, rz: -s * 0.2 }, 10); b.B.add(plate(mir([[0.45, 0.25], [1.05, -0.2], [0.8, -0.28], [0.85, -0.55], [0.45, -0.4]], s), 0.07), O, 0, 1.0, 1.75, { rz: s * 0.45 }); }
      // scales down its sides, spikes down its back, a tail for a spoiler
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) b.B.ball(0.17, (i + j) % 2 ? 0xd2382f : 0xb0242a, s * 0.63, 0.86 - j * 0.24, 1.2 - i * 0.34 - j * 0.17, { sx: 0.3, sy: 0.85 });
      for (let i = 0; i < 6; i++) b.B.cone(0.13, 0.42 - Math.abs(i - 1.5) * 0.04, Y, 0, 1.28 + (i < 2 ? 0.05 : 0), -0.98 - i * 0.26, { sx: 0.45, rx: -0.3 }, 8); for (let i = 0; i < 7; i++) b.B.ball(0.26 - i * 0.03, i % 2 ? R : 0xd2382f, 0, 0.98 + i * i * 0.022, -2.1 - i * 0.2); b.B.cone(0.24, 0.42, Y, 0, 2.05, -3.4, { sx: 0.4, rx: -0.5 }, 6);
      // folded wings that make the back wing
      for (const s of [-1, 1]) { rod(b.B, D, [s * 0.55, 1.0, -1.1], [s * 0.95, 1.75, -1.75], 0.06); b.B.add(plate(mir([[0.0, 0.35], [1.25, 0.05], [1.12, -0.3], [0.8, -0.18], [0.72, -0.55], [0.4, -0.32], [0.3, -0.66], [0, -0.4]], s), 0.06), O, s * 0.02, 1.74, -1.7, { rz: s * 0.12, rx: -0.12 }); rod(b.B, D, [0, 1.76, -1.4], [s * 1.25, 1.93, -1.65], 0.045); b.B.add(slab([[-0.5, 0.18], [0.72, 0.18], [0.5, 0.5], [-0.4, 0.55]], 0.12, false, 0.04), D, s * 0.84, 0.2, 0); }
      pipe(b, 0.42, 0.72, -2.1, 0.13, 0.55); cabin(b, 0.72, -0.2, 0x4a1f28); b.G.add(new THREE.SphereGeometry(0.62, 18, 8, PI * 0.12, PI * 0.76, PI * 0.2, PI * 0.3), 0xffffff, 0, 0.72, 0.1, { sz: 0.9 }); for (const s of [-1, 1]) b.L.box(0.24, 0.08, 0.05, 0xff3a3a, s * 0.5, 0.92, -2.14);
    } },
  // ---------------------------------------------------------------- a blue shark
  shark: { front: [0.93, 0.42, 0.32, 1.3], rear: [0.95, 0.48, 0.46, -1.3], sit: [0, 0.58, -0.35], roof: 1.72, screen: { y: 1.02, z: 0.6, lean: 0.9 },
    wheel: (k, s, r, w) => { tyre(k, r, w); spokes(k, s, r, w, 6, 0xcdd6e2, 0x2f74c8, 0.25); },
    draw: (b) => {
      const C = 0x2468b4, D = 0x184a86, W = 0xd9dee0; b.B.add(tube([[-2.5, 0.1], [-2.2, 0.36], [-1.4, 0.62], [-0.2, 0.74], [1.0, 0.72], [1.9, 0.58], [2.6, 0.34], [2.92, 0.06]], 26), C, 0, 0.72, 0, { sy: 0.72, sx: 1.05 }).add(tube([[-2.2, 0.1], [-1.4, 0.5], [0, 0.66], [1.2, 0.64], [2.0, 0.48], [2.45, 0.1]], 24), W, 0, 0.55, 0.05, { sy: 0.6, sx: 1.12 });
      // the mouth with two rows of teeth, gills, small eyes
      b.T.add(tube([[-0.5, 0.3], [0, 0.42], [0.35, 0.2]], 20), 0x3a0f18, 0, 0.55, 2.12, { sy: 0.55, sx: 1.12 }); for (let i = 0; i < 9; i++) { const a = -1.15 + (i / 8) * 2.3; b.T.cone(0.055, 0.17, TOOTH, Math.sin(a) * 0.44, 0.64, 2.0 + Math.cos(a) * 0.44, { rx: PI }, 6).cone(0.05, 0.15, TOOTH, Math.sin(a + 0.12) * 0.42, 0.44, 1.98 + Math.cos(a + 0.12) * 0.4, {}, 6); }
      eye(b, 0.5, 0.92, 1.75, 0.15, 0x1f2f4a, D, -0.3); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.T.box(0.03, 0.3 - i * 0.03, 0.045, 0x123a68, s * (0.775 - i * 0.004), 0.78, 1.0 - i * 0.15, { rx: 0.25 });
      // fins: one tall on the back, two like wings, a tail
      const fin = (h: number, l: number) => { const q = new THREE.Shape(); q.moveTo(0, 0); q.quadraticCurveTo(l * 0.55, h * 0.5, l * 0.95, h); q.quadraticCurveTo(l * 0.86, h * 0.4, l * 1.05, 0); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: 0.08, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }).translate(0, 0, -0.04).rotateY(PI / 2); };
      b.B.add(fin(1.0, 0.95), C, 0, 1.12, -0.72); b.B.add(fin(1.15, 0.9), C, 0, 0.8, -2.05).add(fin(0.7, 0.62), D, 0, 0.72, -2.1, { rz: PI }); for (const s of [-1, 1]) { b.B.add(plate(mir([[0.6, 0.45], [1.35, -0.2], [1.42, -0.55], [0.6, -0.3]], s), 0.09), D, 0, 0.62, 0.15, { rz: -s * 0.16 }).add(plate(mir([[0.4, 0.35], [1.1, -0.12], [1.15, -0.5], [0.4, -0.3]], s), 0.08), C, 0, 1.22, -1.9, { rz: s * 0.1 }); rod(b.B, D, [s * 0.4, 0.85, -1.85], [s * 0.6, 1.22, -1.95], 0.05); }
      for (const s of [-1, 1]) { rod(b.T, INK, [s * 0.5, 0.42, 1.3], [s * 0.9, 0.42, 1.3], 0.06); rod(b.T, INK, [s * 0.5, 0.48, -1.3], [s * 0.9, 0.48, -1.3], 0.07); for (let i = 0; i < 5; i++) b.B.ball(0.05, 0x6fb0e8, s * (0.6 - i * 0.02), 1.02 - (i % 2) * 0.08, 0.55 - i * 0.55 + (i > 1 ? -0.2 : 0)); } pipe(b, 0.34, 0.62, -2.2, 0.12, 0.6); cabin(b, 0.74, -0.15, 0x173a66);
      b.B.add(new THREE.TorusGeometry(0.56, 0.08, 8, 26), D, 0, 1.12, -0.12, { rx: PI / 2, sy: 1.25 }); b.G.add(new THREE.SphereGeometry(0.58, 18, 8, PI * 0.12, PI * 0.76, PI * 0.18, PI * 0.3), 0xffffff, 0, 0.82, 0.2, { sz: 0.9 }); for (const s of [-1, 1]) b.L.ball(0.09, 0xff3a3a, s * 0.3, 0.95, -2.05, { sz: 0.5 });
    } },
  // ---------------------------------------------------------------- a silver rocket on wheels
  comet: { front: [1.0, 0.36, 0.28, 1.55], rear: [1.04, 0.5, 0.44, -1.35], sit: [0, 0.68, -0.25], roof: 1.85, screen: { y: 1.2, z: 0.55, lean: 0.9 },
    wheel: (k, s, r, w) => { tyre(k, r, w); k.cyl(r * 0.6, r * 0.6, 0.05, 0xd8422f, s * w * 0.42, 0, 0, { rz: PI / 2 }, 24).cyl(r * 0.36, r * 0.36, 0.07, 0xf0e6cc, s * w * 0.43, 0, 0, { rz: PI / 2 }, 22).ball(r * 0.16, 0xf2b51f, s * w * 0.48, 0, 0); },
    draw: (b) => {
      const S = 0xaab4c4, R = 0xd8422f, N = 0x2f3f66, Y = 0xf2b51f; b.B.add(tube([[-1.9, 0.44], [-1.6, 0.58], [-0.6, 0.68], [0.6, 0.66], [1.5, 0.52], [1.95, 0.42]], 28), S, 0, 0.86, 0).add(tube([[1.93, 0.425], [2.4, 0.3], [2.8, 0.12], [2.98, 0.01]], 24), R, 0, 0.86, 0).ball(0.08, Y, 0, 0.86, 3.0);
      for (const z of [-1.2, 0.95, 1.5]) b.B.add(new THREE.TorusGeometry(z < 0 ? 0.645 : z > 1.2 ? 0.525 : 0.625, 0.035, 8, 30), N, 0, 0.86, z); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.T.ball(0.035, 0x6f7a90, Math.cos(a) * 0.645, 0.86 + Math.sin(a) * 0.645, 0.62); }
      // its face is the round window in the nose
      eye(b, 0.3, 1.26, 1.66, 0.19, 0x2f8fd0, S, -0.1); b.T.add(new THREE.TorusGeometry(0.2, 0.035, 6, 16, PI), INK, 0, 0.88, 2.33, { rx: 0.5, rz: PI });
      // three big fins, a nozzle with fire in it, tanks on the sides
      for (const a of [0, 2.2, -2.2]) { const q = new THREE.Shape(); q.moveTo(0, 0.5); q.lineTo(-0.9, 1.25); q.quadraticCurveTo(-1.5, 1.4, -1.5, 1.05); q.lineTo(-1.05, 0.4); q.closePath(); b.B.add(new THREE.ExtrudeGeometry(q, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).translate(0, 0, -0.04).rotateY(-PI / 2).rotateZ(a), R, 0, 0.86, -0.75); }
      b.T.add(tube([[-2.45, 0.5], [-2.3, 0.44], [-1.95, 0.3], [-1.8, 0.4]], 24), 0x4a5268, 0, 0.86, 0); b.N.cyl(0.4, 0.4, 0.02, 0xff9a2f, 0, 0.86, -2.36, { rx: PI / 2 }, 22).cyl(0.22, 0.22, 0.025, 0xffe9a0, 0, 0.86, -2.38, { rx: PI / 2 }, 18);
      for (const s of [-1, 1]) { b.B.add(tube([[-1.0, 0.1], [-0.85, 0.2], [0.35, 0.2], [0.75, 0.04]], 16), Y, s * 0.84, 0.72, 0.1).box(0.03, 0.1, 0.5, R, s * 1.05, 0.72, -0.2); rod(b.T, STEELY, [s * 0.4, 0.6, 1.5], [s * 0.96, 0.36, 1.55], 0.055); rod(b.T, STEELY, [s * 0.35, 0.8, 1.35], [s * 0.96, 0.36, 1.55], 0.04); rod(b.T, STEELY, [s * 0.5, 0.6, -1.3], [s * 0.96, 0.5, -1.35], 0.075); }
      const st = (r: number) => { const h = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, q = i % 2 ? r * 0.45 : r; if (i) h.lineTo(Math.sin(a) * q, Math.cos(a) * q); else h.moveTo(0, r); } return new THREE.ExtrudeGeometry(h, { depth: 0.03, bevelEnabled: false }); }; for (const s of [-1, 1]) b.B.add(st(0.2), Y, s * 0.655, 0.98, -0.75, { ry: (s * PI) / 2 }).add(st(0.12), 0xf0e6cc, s * 0.65, 1.02, -0.35, { ry: (s * PI) / 2 });
      cabin(b, 0.86, -0.05, 0xa03426); b.B.add(new THREE.TorusGeometry(0.5, 0.07, 8, 26), N, 0, 1.34, -0.1, { rx: PI / 2, sy: 1.3 }); b.G.add(new THREE.SphereGeometry(0.56, 18, 8, PI * 0.1, PI * 0.8, PI * 0.16, PI * 0.3), 0xffffff, 0, 1.02, 0.2); for (const s of [-1, 1]) b.L.ball(0.1, 0xff3a3a, s * 0.42, 1.24, -1.72);
    } },
  // ---------------------------------------------------------------- a cake with doughnuts for wheels
  cake: { front: [0.94, 0.42, 0.34, 1.28], rear: [0.96, 0.48, 0.44, -1.28], sit: [0, 0.72, -0.2], roof: 1.85, screen: { y: 1.16, z: 0.66, lean: 0.8 },
    wheel: (k, s, r, w, rear) => { k.add(new THREE.TorusGeometry(r * 0.64, r * 0.36, 12, 28), 0xc08a4a, 0, 0, 0, { ry: PI / 2, sz: w / (r * 0.75) }); if (!rear) { mint(k, s, r, w); return; } k.add(new THREE.TorusGeometry(r * 0.64, r * 0.33, 10, 28), 0xe0609a, s * w * 0.14, 0, 0, { ry: PI / 2, sz: w / (r * 0.82) }); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = r * (0.5 + (i % 4) * 0.1); k.box(0.03, 0.1, 0.035, [0xf2d24a, 0x6fd0f0, 0xf3ead8, 0x8ae06a][i % 4], s * (w * 0.5 + 0.02), Math.cos(a) * q, Math.sin(a) * q, { rx: a * 1.7 }); } },
    draw: (b) => {
      const P = 0xd9689c, C = 0xd8c49a, B = 0x8a5632, M = 0x6fc4b4; // pink icing, biscuit, chocolate, mint
      b.B.add(rbox(1.5, 0.42, 4.0, 0.18), B, 0, 0.5, -0.05).add(rbox(1.56, 0.22, 4.04, 0.1), C, 0, 0.76, -0.05).add(rbox(1.5, 0.34, 1.5, 0.17), P, 0, 0.98, 1.35).add(rbox(1.5, 0.4, 1.35, 0.19), P, 0, 1.0, -1.45); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { b.B.ball(0.17, P, s * 0.76, 0.86, 1.9 - i * 0.47, { sx: 0.45, sy: 0.9 + (i % 3) * 0.35 }); if (i % 2) b.B.ball(0.07, M, s * 0.8, 0.55, 1.9 - i * 0.47); }
      // the nose: a doughnut with a face, a cherry on top
      b.B.add(new THREE.TorusGeometry(0.42, 0.24, 14, 30), 0xc08a4a, 0, 0.86, 2.0).add(new THREE.TorusGeometry(0.42, 0.215, 12, 30), 0x8f5ad0, 0, 0.86, 2.09); for (let i = 0; i < 18; i++) { const a = i * 2.39, q = 0.32 + (i % 3) * 0.1; b.B.box(0.1, 0.035, 0.03, [0xf2d24a, 0x6fd0f0, 0xf3ead8, 0x8ae06a, 0xf0607a][i % 5], Math.cos(a) * q, 0.86 + Math.sin(a) * q, 2.3 - Math.abs(i % 3 - 1) * 0.04, { rz: a * 1.3 }); } eye(b, 0.36, 1.66, 1.86, 0.24, 0x7a4fd0, P, -0.12); b.T.ball(0.15, 0xc8283c, 0, 0.86, 2.16);
      // engine cover: a whipped-cream swirl with a cherry; lollipops, wafers and candy canes
      for (let i = 0; i < 5; i++) b.B.add(new THREE.TorusGeometry(0.44 - i * 0.09, 0.17 - i * 0.012, 10, 24), 0xd6cbb8, 0, 1.26 + i * 0.15, -1.5, { rx: PI / 2 }); b.B.ball(0.2, 0xc8283c, 0, 2.08, -1.5); rod(b.T, 0x4f7a2a, [0, 2.22, -1.5], [0.12, 2.5, -1.55], 0.018);
      for (const s of [-1, 1]) { rod(b.T, 0xf0e8d8, [s * 0.6, 1.1, -1.95], [s * 0.6, 2.0, -2.15], 0.035); b.B.cyl(0.3, 0.3, 0.09, s > 0 ? 0xf2b51f : 0x5fb8e8, s * 0.6, 2.12, -2.18, { rx: PI / 2 + 0.2 }, 24); b.B.add(new THREE.TorusGeometry(0.19, 0.045, 6, 20), 0xf3ead8, s * 0.6, 2.12, -2.12, { rx: 0.2 }).add(new THREE.TorusGeometry(0.07, 0.04, 6, 14), 0xf3ead8, s * 0.6, 2.12, -2.12, { rx: 0.2 }); }
      b.B.add(rbox(1.9, 0.09, 0.5, 0.04), C, 0, 1.72, -2.2, { rx: -0.14 }); for (let i = -4; i <= 4; i++) b.B.box(0.03, 0.02, 0.5, B, i * 0.2, 1.775, -2.2, { rx: -0.14 }); for (const z of [-0.15, 0, 0.15]) b.B.box(1.9, 0.02, 0.03, B, 0, 1.775 + z * 0.14, -2.2 + z, { rx: -0.14 });
      for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) b.T.cyl(0.055, 0.055, 0.2, i % 2 ? 0xd8384f : 0xf3ead8, s * 0.86, 0.42, 0.72 - i * 0.18, { rx: PI / 2 }, 10); } pipe(b, 0.4, 0.62, -2.05, 0.12, 0.4); cabin(b, 0.92, 0, B); b.B.add(new THREE.TorusGeometry(0.58, 0.1, 8, 26), M, 0, 1.18, -0.02, { rx: PI / 2, sy: 1.15 }); b.G.add(new THREE.SphereGeometry(0.58, 18, 8, PI * 0.12, PI * 0.76, PI * 0.18, PI * 0.3), 0xffffff, 0, 0.92, 0.25, { sz: 0.9 }); for (const s of [-1, 1]) b.L.ball(0.1, 0xff3a4a, s * 0.62, 0.98, -2.1, { sz: 0.6 });
    } },
  // ---------------------------------------------------------------- a slimy hot rod with an engine full of eyes
  slime: { front: [0.92, 0.38, 0.28, 1.5], rear: [1.02, 0.64, 0.6, -1.2], sit: [0, 0.74, -0.35], roof: 1.95, screen: { y: 1.22, z: 0.4, lean: 0.5 },
    wheel: (k, s, r, w) => { tyre(k, r, w); spokes(k, s, r, w, 7, 0x9be12f, 0xf3efe0, 0); k.ball(r * 0.2, 0xf3efe0, s * w * 0.5, 0, 0).ball(r * 0.1, 0x15151c, s * (w * 0.5 + r * 0.14), 0, 0); },
    draw: (b) => {
      const G = 0x5cae1e, L = 0x86cc2c, D = 0x2f6a12, V = 0x6a3f9a; b.B.add(slab([[-1.7, 0.42], [0.5, 0.42], [2.0, 0.4], [2.2, 0.62], [2.05, 0.86], [0.7, 0.98], [0.2, 1.2], [-0.95, 1.24], [-1.7, 1.1]], 0.56, false, 0.18), G).add(rbox(0.86, 0.72, 0.5, 0.2), G, 0, 0.78, 2.12);
      // slime runs down its sides
      for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const z = 2.0 - i * 0.36, h = 0.22 + ((i * 7) % 5) * 0.07, y = 1.06 - Math.max(0, z - 0.3) * 0.12; b.B.add(new THREE.CapsuleGeometry(0.115, h, 4, 10), L, s * 0.57, y - h * 0.5, z, { sx: 0.7 }).ball(0.13, L, s * 0.58, y - h, z, { sx: 0.75 }); } b.B.add(rbox(1.0, 0.12, 2.1, 0.06), L, 0, 1.0, 1.1, { rx: 0.09 });
      // a grille mouth, eyes on stalks
      b.T.add(rbox(0.66, 0.34, 0.12, 0.05), 0x1f3a10, 0, 0.7, 2.36); teeth(b.T, 5, 0.24, 0.85, 2.44, 0.13, false); teeth(b.T, 4, 0.19, 0.56, 2.44, 0.12, true); for (const [x, h, s] of [[-0.42, 0.42, 0.18], [0.42, 0.5, 0.2], [0, 0.72, 0.23]] as const) { rod(b.B, G, [x * 0.7, 0.95, 1.75], [x, 1.0 + h, 1.85], 0.07); b.L.ball(s, 0xf3efe0, x, 1.06 + h, 1.88); b.T.ball(s * 0.55, V, x, 1.06 + h, 1.88 + s * 0.6, { sz: 0.6 }).ball(s * 0.3, 0x101018, x, 1.06 + h, 1.88 + s * 0.88, { sz: 0.5 }); b.B.add(new THREE.SphereGeometry(s * 1.12, 14, 8, 0, TAU, 0, PI / 2.7), L, x, 1.07 + h, 1.86, { rx: 0.1 }); }
      // the engine: chrome pipes, jars of glowing slime
      b.T.add(rbox(0.7, 0.44, 0.7, 0.06), 0x4a5060, 0, 1.18, 0.95).add(rbox(0.46, 0.26, 0.5, 0.08), CHROME, 0, 1.52, 0.95).cyl(0.2, 0.26, 0.16, CHROME, 0, 1.7, 0.95, {}, 18); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = 1.22 - i * 0.19; rod(b.T, CHROME, [s * 0.34, 1.2, z], [s * 0.72, 0.98, z - 0.08], 0.05); rod(b.T, CHROME, [s * 0.72, 0.98, z - 0.08], [s * 0.84, 0.62, z - 0.5], 0.05); }
      for (const s of [-1, 1]) { b.T.cyl(0.09, 0.09, 1.9, CHROME, s * 0.84, 0.58, -0.35, { rx: PI / 2 }, 12); b.G.cyl(0.17, 0.17, 0.52, 0xffffff, s * 0.4, 1.5, -1.45, {}, 14); b.N.cyl(0.145, 0.145, 0.34, 0x8fe02a, s * 0.4, 1.44, -1.45, {}, 12); b.T.cyl(0.19, 0.19, 0.06, INK, s * 0.4, 1.78, -1.45, {}, 14); b.B.box(0.08, 0.5, 0.3, D, s * 0.62, 1.42, -1.72); rod(b.T, INK, [s * 0.4, 0.44, 1.5], [s * 0.9, 0.4, 1.5], 0.06); }
      b.B.add(rbox(1.7, 0.08, 0.5, 0.04), V, 0, 1.72, -1.78, { rx: -0.2 }); cabin(b, 0.92, -0.15, V); b.G.box(0.86, 0.34, 0.03, 0xffffff, 0, 1.36, 0.42, { rx: -0.35 }); for (const s of [-1, 1]) b.L.ball(0.1, 0xff3a3a, s * 0.42, 1.02, -1.76, { sz: 0.6 });
    } },
  // ---------------------------------------------------------------- a bat of the night with neon lines
  bat: { front: [0.95, 0.4, 0.34, 1.34], rear: [0.96, 0.5, 0.5, -1.3], sit: [0, 0.56, -0.35], roof: 1.7, screen: { y: 0.98, z: 0.55, lean: 1 },
    wheel: (k, s, r, w) => { tyre(k, r, w); spokes(k, s, r, w, 3, 0x8a5fe0, 0xd0a8ff, 0.3); k.add(new THREE.TorusGeometry(r * 0.64, r * 0.05, 6, 26), 0xb07aff, s * w * 0.5, 0, 0, { ry: PI / 2 }); },
    draw: (b) => {
      const C = 0x2f2748, D = 0x1c1730, V = 0x7a4fd0, N = 0xb060ff, K = 0xff5fc0; b.B.add(slab([[-2.1, 0.3], [1.9, 0.3], [2.45, 0.4], [2.2, 0.62], [0.9, 0.9], [0.3, 0.94], [-0.9, 0.98], [-1.9, 1.0], [-2.25, 0.7]], 0.6, false, 0.12), C); for (const s of [-1, 1]) { b.B.add(plate(mir([[0.5, 2.3], [0.92, 2.0], [1.05, 0.9], [0.98, 0.6], [0.6, 0.7]], s), 0.12), V, 0, 0.62, 0).add(plate(mir([[0.55, 0.85], [1.12, 0.5], [1.15, -0.55], [0.55, -0.85]], s), 0.3), C, 0, 0.5, 0); b.N.box(0.04, 0.05, 1.05, N, s * 1.16, 0.52, -0.02).box(0.05, 0.04, 1.3, K, s * 0.62, 0.36, 1.3).box(0.04, 0.04, 1.5, N, s * 0.62, 0.82, -1.3); }
      // the head: big pointed ears, a small snout, two fangs
      b.B.ball(0.5, C, 0, 0.84, 1.75, { sy: 0.78, sz: 1.05 }).ball(0.2, V, 0, 0.76, 2.22, { sy: 0.7 }); for (const s of [-1, 1]) { b.B.add(new THREE.ConeGeometry(0.27, 0.86, 4), C, s * 0.42, 1.5, 1.5, { rz: -s * 0.35, rx: -0.2, sz: 0.5 }).add(new THREE.ConeGeometry(0.17, 0.6, 4), K, s * 0.41, 1.46, 1.57, { rz: -s * 0.35, rx: -0.2, sz: 0.4 }); b.T.ball(0.05, 0x120e1e, s * 0.07, 0.8, 2.4).cone(0.055, 0.2, TOOTH, s * 0.13, 0.54, 2.26, { rx: PI }, 8); }
      eye(b, 0.24, 1.02, 2.06, 0.17, 0xe0a81f, D, -0.38);
      // the wings are its spoiler: bones with skin between them
      for (const s of [-1, 1]) { b.B.add(plate(mir([[0.1, 0.4], [0.9, 0.55], [1.7, 0.1], [1.42, -0.16], [1.32, -0.55], [0.98, -0.3], [0.78, -0.72], [0.5, -0.38], [0.26, -0.7], [0.1, -0.35]], s), 0.05), V, 0, 1.5, -1.6, { rz: s * 0.2, rx: -0.08 }); for (const [x, z] of [[1.7, 0.1], [1.32, -0.55], [0.78, -0.72], [0.26, -0.7]] as const) rod(b.B, D, [s * 0.85, 1.7, -1.06], [s * x * 0.98, 1.53 + x * 0.2, -1.6 + z], 0.035); rod(b.B, D, [s * 0.12, 1.55, -1.25], [s * 0.86, 1.7, -1.06], 0.05); rod(b.B, D, [s * 0.35, 0.9, -1.5], [s * 0.4, 1.6, -1.5], 0.06); b.T.cone(0.05, 0.2, TOOTH, s * 0.88, 1.8, -1.0, {}, 8); }
      pipe(b, 0.4, 0.6, -2.2, 0.14, 0.45, 0.05); b.N.box(1.0, 0.05, 0.04, K, 0, 0.86, -2.2); cabin(b, 0.68, -0.15, 0x3f2f78); b.G.add(new THREE.SphereGeometry(0.62, 18, 8, PI * 0.12, PI * 0.76, PI * 0.2, PI * 0.3), 0xffffff, 0, 0.68, 0.15); for (const s of [-1, 1]) b.L.box(0.26, 0.07, 0.04, 0xff3a6a, s * 0.42, 0.72, -2.27);
    } },
};
const STEELY = 0x5f6880;

const cache = new Map<RaceStyle, { B: THREE.BufferGeometry; T: THREE.BufferGeometry; L: THREE.BufferGeometry; G: THREE.BufferGeometry; N: THREE.BufferGeometry | null; f: THREE.BufferGeometry[]; r: THREE.BufferGeometry }>();
/** Build one. Its parts are on `userData.car`, like every car's. */
export function raceCar(style: RaceStyle): THREE.Group {
  const p = PLANS[style], R = racerOf(style)!, [fx, fr, fw, fz] = p.front, [rx, rr, rw, rz] = p.rear; let c = cache.get(style);
  if (!c) {
    const b: Build = { B: new Kit(), T: new Kit(), L: new Kit(), G: new Kit(), N: new Kit() }; p.draw(b); const wheel = (side: number, r: number, w: number, rear: boolean) => { const k = new Kit(); p.wheel(k, side, r, w, rear); return k.geo(); };
    const back = new Kit(); for (const s of [1, -1]) { const g = wheel(s, rr, rw, true); g.translate(s * rx, 0, 0); (back as unknown as { parts: THREE.BufferGeometry[] }).parts.push(g); } back.cyl(0.05, 0.05, rx * 2, INK, 0, 0, 0, { rz: PI / 2 }, 8);
    c = { B: b.B.geo(), T: b.T.geo(), L: b.L.geo(), G: b.G.geo(), N: b.N.empty ? null : b.N.geo(), f: [1, -1].map((s) => wheel(s, fr, fw, false)), r: back.geo() }; cache.set(style, c);
  }
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const body = add(c.B, paint); add(c.T, trimM); const lamps = add(c.L, lampM), glass = add(c.G, glassM); lamps.castShadow = glass.castShadow = false; if (c.N) add(c.N, raceGlow).castShadow = false;
  const front = [add(c.f[0], trimM, fx, fr, fz), add(c.f[1], trimM, -fx, fr, fz)], rear = add(c.r, trimM, 0, rr, rz);
  g.userData.car = { style, van: false, half: { x: 1.12, y: 0.55, z: 2.4 }, sit: p.sit, wheelR: rr, go: 1.22 * R.go, turn: R.turn, name: R.name, glass, lamps, body, front, rear, roof: p.roof, screen: p.screen } as unknown as CarParts; g.userData.look = { style, acc: 0 };
  return g;
}
void bar;
