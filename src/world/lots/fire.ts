// The fire station: three open bays with fire trucks, a kitchen, beds upstairs with a pole to slide
// down, a hose tower with a bell, and a giant fire helmet that looks out over the street.
import * as THREE from 'three';
import { CREAM, HALF, INK, Lot } from './lot';
import { Kit } from '../kit';
import { shine } from '../park/ride';

const RED = 0xc2362f, BRICK = 0xc4604e, GOLD = 0xe0a92e, STEEL = 0x9aa3b0, DARK = 0x35343f, UP = 4.7, PI = Math.PI;
export interface FireStation { lot: Lot; bell: { ring(): void }; chief: any; trucks: { x: number; z: number; ry: number }[]; slide: { on: boolean } }

/** a big round eye with a lid: kit pieces around one spot, looking along +z */
export function bigEye(k: Kit, x: number, y: number, z: number, r: number, iris: number, lid: number, tilt = 0) {
  k.ball(r, 0xe8e4d6, x, y, z, { sz: 0.75 }).ball(r * 0.62, iris, x, y - r * 0.05, z + r * 0.42, { sz: 0.5 }).ball(r * 0.34, INK, x, y - r * 0.05, z + r * 0.66, { sz: 0.4 }).ball(r * 0.13, 0xf4f1e6, x + r * 0.2, y + r * 0.2, z + r * 0.8, { sz: 0.4 });
  k.add(new THREE.SphereGeometry(r * 1.07, 18, 8, 0, PI * 2, 0, PI * 0.42), lid, x, y, z, { sz: 0.8, rz: tilt, rx: 0.12 });
}

export function fireStation(L: Lot, job: (k: 'fire') => void): FireStation {
  const H = 9.4, k = L.k, s = L.small, lit = L.lit;
  L.floorRoof('tile', 0xb9b4ae, H, 0x5f5a66, CREAM);
  // ---------- the walls ----------
  const bay = (x: number) => ({ a: x - 2.8, b: x + 2.8, y1: 5.0 }), win = (x: number, w = 1.5) => ({ a: x - w, b: x + w, y0: 6.5, y1: 8.5, glass: true }), BX = [-10.3, -3.9, 2.5];
  L.wall('s', 'brick', BRICK, 5.7, [...BX.map(bay), { a: 7.4, b: 9.6, y1: 3.1 }, { a: 10.4, b: 13.2, y0: 1.0, y1: 3.4, glass: true }]); L.wall('s', 'brick', BRICK, H - 5.7, [win(-10.3), win(-3.9), win(2.5), win(9.8, 2)], { y: 5.7 });
  L.wall('n', 'brick', BRICK, 5.7, [{ a: -12.5, b: -9.5, y0: 1.6, y1: 3.6, glass: true }, { a: 3, b: 6, y0: 1.6, y1: 3.6, glass: true }]); L.wall('n', 'brick', BRICK, H - 5.7, [win(-9), win(-3), win(3), win(9)], { y: 5.7 });
  for (const e of ['e', 'w'] as const) { L.wall(e, 'brick', BRICK, 5.7, [{ a: 6, b: 10, y0: 1.4, y1: 3.8, glass: true }, { a: -2, b: 2, y0: 1.4, y1: 3.8, glass: true }]); L.wall(e, 'brick', BRICK, H - 5.7, [win(8, 2), win(0, 2), win(-8, 2)], { y: 5.7 }); }
  // stone feet, a stone band, corner stones
  k.box(HALF * 2 + 0.3, 0.5, 0.14, 0xa79c8c, 0, 5.75, HALF + 0.03).box(HALF * 2 + 0.3, 0.3, 0.3, CREAM, 0, 6.02, HALF + 0.06); for (const x of [-HALF, HALF]) for (const z of [-HALF, HALF]) for (let i = 0; i < 9; i++) k.box(i % 2 ? 0.7 : 1.0, 0.5, i % 2 ? 1.0 : 0.7, CREAM, x - Math.sign(x) * 0.28, 0.5 + i * 1.02, z - Math.sign(z) * 0.28);
  // rolled-up red doors, numbers, driveways
  BX.forEach((x, i) => { k.cyl(0.36, 0.36, 5.5, RED, x, 4.95, HALF - 0.75, { rz: PI / 2 }, 14).box(5.5, 0.55, 0.12, RED, x, 4.75, HALF - 0.42); for (let j = 0; j < 5; j++) k.box(0.9, 0.34, 0.06, 0xe8c9a8, x - 2.1 + j * 1.05, 4.74, HALF - 0.35); L.drive(x, 2.8); L.sign(String(i + 1), '#e6dfcd', '#b3302a', 0.95, 0.95, x + 3.2, 4.4, HALF + 0.24);
    for (const e of [-1, 1]) k.box(0.12, 0.02, 11, 0xe8b820, x + e * 1.9, 0.045, 5.4); k.box(3.9, 0.02, 0.12, 0xe8b820, x, 0.045, -0.2); });
  L.sign('FIRE STATION', '#8e231e', '#ffe9b0', 11.5, 1.25, -3.9, 6.05, HALF + 0.3); k.box(11.9, 1.6, 0.16, GOLD, -3.9, 6.05, HALF + 0.18);
  k.box(2.5, 0.16, 1.7, RED, 8.5, 3.45, HALF + 0.8).cyl(0.05, 0.05, 1.9, GOLD, 7.5, 4.2, HALF + 0.75, { rx: 0.9 }).cyl(0.05, 0.05, 1.9, GOLD, 9.5, 4.2, HALF + 0.75, { rx: 0.9 }); L.drive(8.5, 1.1, 0xc4beb4);
  // ---------- the giant helmet on the roof ----------
  { const q = new Kit(), y = H + 0.6; const dome = new THREE.SphereGeometry(4.3, 30, 14, 0, PI * 2, 0, PI / 2); q.add(dome, RED, 0, 1.35, -0.3, { sy: 0.92, sz: 1.18 }); const brim = new THREE.CylinderGeometry(5.5, 5.75, 0.32, 36); q.add(brim, 0xa82a26, 0, 1.25, -0.9, { sz: 1.28, rx: -0.07 }); q.add(new THREE.TorusGeometry(4.35, 0.26, 8, 40), DARK, 0, 1.5, -0.3, { rx: PI / 2, sy: 1.18 });
    for (let i = 0; i < 15; i++) { const a = (i / 14) * PI; q.ball(0.42, GOLD, 0, 1.4 + Math.sin(a) * 4.0, -0.3 + Math.cos(a) * 5.05); } for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 0.35 + (i / 8) * (PI - 0.7); q.ball(0.2, 0xd8544a, e * 2.7, 1.35 + Math.sin(a) * 3.1, -0.3 + Math.cos(a) * 3.9); }
    // the shield with a drop of water on it, and two eyes under the brim
    q.box(2.5, 2.7, 0.35, GOLD, 0, 3.3, 4.35, { rx: -0.32 }).box(2.1, 2.3, 0.36, 0xf0e2b8, 0, 3.32, 4.42, { rx: -0.32 }).ball(0.55, 0x3b8fd8, 0, 3.0, 4.75, { sz: 0.35, rx: -0.32 }).cone(0.5, 0.85, 0x3b8fd8, 0, 3.6, 4.55, { sz: 0.35, rx: -0.32 }, 16);
    for (const e of [-1, 1]) bigEye(q, e * 1.65, 0.75, 5.0, 1.25, 0xe88a1f, 0xa82a26, e * 0.14); const m = shine(q.mesh(L.g, { roughness: 0.38 }), 0.4); m.position.set(-4, y + 1.5, 6.4); m.rotation.x = 0.1; k.cyl(3.6, 4.2, 2.6, 0xa89c8a, -4, y + 0.6, 5.6, {}, 28); }
  // ---------- the hose tower with its bell ----------
  { const x = 9.6, z = -9.2, y = H + 0.3, w = 4.6; for (const [a, b, c, d] of [[0, w / 2, w, 0.4], [0, -w / 2, w, 0.4], [w / 2, 0, 0.4, w], [-w / 2, 0, 0.4, w]]) L.slab('brick', c, 6.4, d, BRICK, x + a, y + 3.2, z + b); k.box(w + 0.7, 0.5, w + 0.7, CREAM, x, y + 6.5, z); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.55, 2.6, 0.55, CREAM, x + a * 1.95, y + 8, z + b * 1.95); k.box(w + 0.5, 0.35, w + 0.5, CREAM, x, y + 9.4, z).cone(3.9, 2.8, RED, x, y + 10.95, z, { ry: PI / 4 }, 4).ball(0.35, GOLD, x, y + 12.5, z);
    k.box(3.0, 3.0, 0.2, CREAM, x, y + 4.2, z + w / 2 + 0.2).cyl(1.3, 1.3, 0.16, 0xf0ead8, x, y + 4.2, z + w / 2 + 0.32, { rx: PI / 2 }, 28).box(0.14, 0.95, 0.08, INK, x, y + 4.6, z + w / 2 + 0.43).box(0.7, 0.14, 0.08, INK, x + 0.3, y + 4.2, z + w / 2 + 0.43).ball(0.14, RED, x, y + 4.2, z + w / 2 + 0.44); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; k.ball(0.09, DARK, x + Math.sin(a) * 1.08, y + 4.2 + Math.cos(a) * 1.08, z + w / 2 + 0.4); }
    L.solid(x, y + 4.8, z, w / 2 + 0.2, 4.8, w / 2 + 0.2, 0, 0, true); }
  const bellG = new THREE.Group(); bellG.position.set(9.6, H + 9.4, -9.2); L.g.add(bellG); shine(new Kit().cyl(0.3, 1.0, 1.3, GOLD, 0, -1.0, 0, {}, 20).cyl(1.05, 1.1, 0.16, 0xc48f22, 0, -1.68, 0, {}, 20).ball(0.2, DARK, 0, -1.8, 0).cyl(0.06, 0.06, 0.5, DARK, 0, -0.2, 0).mesh(bellG, { roughness: 0.3, metalness: 0.4 }), 0.5);
  // ---------- upstairs: beds, lockers, the pole ----------
  L.slab('wood', HALF * 2 - 0.8, 0.26, 9.6, 0xc79a68, 0, UP - 0.13, -9.0, { solid: true }); k.box(HALF * 2 - 0.8, 0.34, 0.2, CREAM, 0, UP - 0.16, -4.15); for (const x of [-7.1, 0.3, 6.9]) { k.box(0.4, UP - 0.3, 0.4, CREAM, x, (UP - 0.3) / 2, -4.4); L.solid(x, UP / 2, -4.4, 0.2, UP / 2, 0.2); }
  const rail = (a: number, b: number) => { const w = b - a, m = (a + b) / 2; s.cyl(0.05, 0.05, w, RED, m, UP + 1.0, -4.25, { rz: PI / 2 }).cyl(0.035, 0.035, w, STEEL, m, UP + 0.55, -4.25, { rz: PI / 2 }); const n = Math.round(w / 1.3); for (let i = 0; i <= n; i++) s.cyl(0.045, 0.045, 1.02, RED, a + (w * i) / n, UP + 0.5, -4.25); L.solid(m, UP + 0.5, -4.25, w / 2, 0.5, 0.06); }; rail(-13.8, -6.0); rail(-4.4, 10.8);
  // the pole
  const px = -5.2, pz = -3.35; k.cyl(0.075, 0.075, H - 0.1, 0xd9b04a, px, H / 2, pz, {}, 14).cyl(0.5, 0.55, 0.14, DARK, px, 0.1, pz, {}, 20).cyl(0.95, 1.0, 0.1, 0x3f6fc4, px, 0.06, pz, {}, 24); s.box(1.5, 0.05, 0.5, GOLD, px, UP + 0.02, -4.3);
  // the stairs along the right wall: up from the front to the back
  { const n = 13, z0 = 5.4, z1 = -4.2, rise = UP / n, run = (z0 - z1) / n, x = 12.4; for (let i = 0; i < n; i++) L.slab('wood', 2.6, rise * (i + 1), run + 0.02, 0xb98a5a, x, (rise * (i + 1)) / 2, z0 - run * (i + 0.5)); const len = Math.hypot(z0 - z1, UP), a = Math.atan2(UP, z0 - z1); L.solid(x, UP / 2 - 0.12, (z0 + z1) / 2 + 0.05, 1.3, 0.12, len / 2, 0, a); k.cyl(0.05, 0.05, len, RED, x - 1.35, UP / 2 + 1.0, (z0 + z1) / 2, { rx: PI / 2 + a }); for (let i = 0; i < 6; i++) k.cyl(0.04, 0.04, 1.0, RED, x - 1.35, (UP * (i + 0.5)) / 6 + 0.55, z0 - ((z0 - z1) * (i + 0.5)) / 6); L.solid(x - 1.35, UP / 2 + 0.6, (z0 + z1) / 2, 0.05, 0.6, len / 2, 0, a); L.solid(x - 1.3, UP / 2, z1 - 0.1, 0.1, UP / 2, 0.1); }
  const BED = [0x3f7fd0, 0xe0823a, 0x4fa86a, 0x9a6ad0]; [-12, -8.6, -5.2, -1.8].forEach((x, i) => { s.box(1.7, 0.4, 2.7, 0x7a5236, x, UP + 0.35, -12.3).box(1.8, 1.3, 0.16, 0x7a5236, x, UP + 0.65, -13.65).box(1.6, 0.26, 2.6, CREAM, x, UP + 0.66, -12.3).box(1.66, 0.12, 1.5, BED[i], x, UP + 0.8, -11.8).ball(0.5, 0xf0ead8, x, UP + 0.84, -13.1, { sy: 0.32, sz: 0.6 }); L.solid(x, UP + 0.4, -12.3, 0.85, 0.4, 1.35); });
  const COAT = [0xd9a92a, 0xd9a92a, 0x3c3a48, 0xd9a92a, 0xb8443a]; for (let i = 0; i < 5; i++) { const x = 2.2 + i * 1.3; s.box(1.2, 2.3, 0.6, i % 2 ? 0x4f7fae : 0x5f93c4, x, UP + 1.15, -13.5).box(0.06, 0.3, 0.06, GOLD, x + 0.42, UP + 1.2, -13.17).box(0.7, 0.05, 0.05, 0x35546f, x, UP + 2.0, -13.18).box(0.7, 0.05, 0.05, 0x35546f, x, UP + 1.88, -13.18); }
  // a table for table tennis upstairs
  s.box(3.2, 0.1, 1.8, 0x2f8f5f, 4.6, UP + 0.86, -8.6).box(0.04, 0.24, 1.9, 0xeeeae0, 4.6, UP + 1.0, -8.6).box(3.0, 0.02, 0.05, 0xeeeae0, 4.6, UP + 0.92, -8.6); for (const a of [-1, 1]) for (const b of [-1, 1]) s.cyl(0.05, 0.05, 0.82, DARK, 4.6 + a * 1.4, UP + 0.41, -8.6 + b * 0.75); L.solid(4.6, UP + 0.45, -8.6, 1.6, 0.45, 0.9);
  // ---------- downstairs at the back: kitchen, hoses, helmets ----------
  s.box(5.2, 0.12, 1.5, 0xb98a5a, -8.6, 0.92, -8.4).box(5.2, 0.1, 0.55, 0x8f6a45, -8.6, 0.5, -7.1).box(5.2, 0.1, 0.55, 0x8f6a45, -8.6, 0.5, -9.7); for (const e of [-1, 1]) s.box(0.2, 0.86, 1.2, 0x8f6a45, -8.6 + e * 2.2, 0.45, -8.4).box(0.16, 0.46, 0.5, 0x8f6a45, -8.6 + e * 2.2, 0.24, -7.1).box(0.16, 0.46, 0.5, 0x8f6a45, -8.6 + e * 2.2, 0.24, -9.7); L.solid(-8.6, 0.5, -8.4, 2.6, 0.5, 0.75);
  s.cyl(0.55, 0.48, 0.6, 0x4a4f5c, -8.6, 1.28, -8.4, {}, 20).cyl(0.5, 0.5, 0.05, 0xb8401f, -8.6, 1.57, -8.4, {}, 20).ball(0.1, 0xe0b040, -8.75, 1.6, -8.3).ball(0.09, 0x5fae4a, -8.45, 1.6, -8.5).cyl(0.03, 0.03, 0.9, 0xc9a06a, -8.3, 1.85, -8.3, { rz: -0.5 }); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) s.cyl(0.2, 0.13, 0.12, [0xd8564a, 0x4f9fd0, 0xe0b040, 0x5fae6a][i], -10.6 + i * 1.33, 1.04, -8.4 + e * 0.5, {}, 14);
  s.box(5.4, 1.0, 0.8, 0xd8d2c2, -8.8, 0.5, -13.3).box(5.6, 0.08, 0.9, 0x6b6f7c, -8.8, 1.04, -13.3).box(1.2, 2.2, 0.9, 0xcfe0e6, -5.2, 1.1, -13.3).box(5.4, 0.9, 0.5, 0xc2554a, -8.8, 2.6, -13.5).box(1.0, 0.06, 0.6, INK, -9.8, 1.1, -13.3); L.solid(-8.2, 1.0, -13.3, 3.6, 1.0, 0.5);
  // hoses on reels, helmets on hooks
  for (let i = 0; i < 3; i++) { const z = 9.5 - i * 0.0, y = 1.4 + i * 1.25; s.add(new THREE.TorusGeometry(0.42, 0.14, 8, 22), i % 2 ? 0xd9b04a : 0xc9543a, -13.65, y, 12.0, { ry: PI / 2 }).cyl(0.16, 0.16, 0.3, STEEL, -13.65, y, 12.0, { rz: PI / 2 }); void z; }
  for (let i = 0; i < 6; i++) { const x = 0.6 + i * 1.2; s.box(0.9, 1.7, 0.3, COAT[i % 5], x, 1.75, -13.6).box(0.92, 0.12, 0.32, 0xe8e2a0, x, 1.5, -13.6).box(0.92, 0.12, 0.32, 0xe8e2a0, x, 1.2, -13.6).add(new THREE.SphereGeometry(0.34, 16, 8, 0, PI * 2, 0, PI / 2), i === 2 ? GOLD : RED, x, 2.95, -13.5).cyl(0.46, 0.48, 0.05, i === 2 ? 0xb8861f : 0xa82a26, x, 2.95, -13.45, {}, 18).box(0.2, 0.26, 0.06, GOLD, x, 3.1, -13.15); } s.box(7.4, 0.12, 0.3, 0x8f6a45, 3.6, 2.8, -13.7);
  // the chief's corner: a desk, a map of the town, a big red bell with a button
  s.box(2.6, 0.12, 1.3, 0x8a5a3a, 9.6, 1.0, -9.6).box(2.4, 0.95, 0.12, 0x7a4e32, 9.6, 0.5, -9.1).box(0.5, 0.4, 0.4, RED, 10.4, 1.26, -9.7).ball(0.28, 0x4f9fd0, 8.9, 1.42, -9.8).cyl(0.06, 0.2, 0.2, GOLD, 8.9, 1.14, -9.8); L.solid(9.6, 0.55, -9.4, 1.3, 0.55, 0.6);
  s.box(4.6, 2.8, 0.12, 0x7a5236, 9.8, 2.3, -13.72).box(4.3, 2.5, 0.12, 0xa8cf98, 9.8, 2.3, -13.68); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i * 5 + j * 3) % 7) s.box(0.5, 0.42, 0.06, [0xe0a868, 0xd8867a, 0x8fb4d8, 0xd8c86a][(i + j * 2) % 4], 8.05 + i * 0.7, 1.4 + j * 0.6, -13.6); s.ball(0.12, RED, 9.4, 2.6, -13.55).ball(0.12, RED, 11.2, 1.7, -13.55);
  const bx = 6.1, bz = 6.6; k.cyl(0.09, 0.13, 2.4, DARK, bx, 1.2, bz).cyl(0.4, 0.45, 0.12, DARK, bx, 0.1, bz).box(0.5, 0.5, 0.3, 0xe8c22a, bx, 1.35, bz + 0.1); L.solid(bx, 1.2, bz, 0.2, 1.2, 0.2); const gong = new THREE.Group(); gong.position.set(bx, 2.6, bz + 0.12); L.inn.add(gong); shine(new Kit().add(new THREE.SphereGeometry(0.52, 22, 8, 0, PI * 2, 0, PI / 2), RED, 0, 0, 0, { rx: PI / 2, sy: 0.8 }).ball(0.12, GOLD, 0, 0, 0.42).cyl(0.54, 0.54, 0.06, 0x8f2620, 0, 0, 0, { rx: PI / 2 }, 22).mesh(gong, { roughness: 0.3 }), 0.5); lit.ball(0.14, 0xff3a2a, bx, 1.35, bz + 0.28, { sz: 0.6 });
  L.lamps(H, [-10.3, -3.9, 2.5, 8.8], [8, 1]); for (const x of [-10, -3.4, 3.4, 9.8]) lit.box(2.6, 0.05, 0.3, 0xe8dcc0, x, UP - 0.3, -9);
  // flowers by the door
  for (const x of [6.6, 10.4]) k.cyl(0.5, 0.38, 0.75, RED, x, 0.38, HALF + 0.8, {}, 16).ball(0.6, 0x4f9a4c, x, 1.0, HALF + 0.8).ball(0.13, 0xf0c04a, x - 0.2, 1.4, HALF + 1.2).ball(0.13, 0xe8587a, x + 0.25, 1.25, HALF + 1.25);

  // ---------- who lives here ----------
  const chief = L.person({ color: 0xe8653a, shape: 'pear', eyes: 2, top: 'none', teeth: 'grin', acc: 'scarf', accColor: 0xf0c040, size: 1.15, tail: 'dino' }, 6.6, 0.03, 3.6, 0.3, []); { const y = chief.m.top - 0.32; shine(new Kit().add(new THREE.SphereGeometry(0.62, 20, 10, 0, PI * 2, 0, PI / 2), RED, 0, y, 0).add(new THREE.CylinderGeometry(0.86, 0.9, 0.07, 22), 0xa82a26, 0, y + 0.02, -0.1, { sz: 1.2 }).box(0.34, 0.42, 0.08, GOLD, 0, y + 0.42, 0.56, { rx: -0.4 }).mesh(chief.m.inner, { roughness: 0.4 }), 0.3); }
  const hello = ['Hi, I am Chief Ember! Ring the red bell and we go!', 'Our truck shoots water AND it has a ladder!', 'Monsters love toast. That is why we are so busy.', 'You can sleep upstairs. If you can sleep. Boris snores.'];
  L.use(6.6, 1.6, 3.6, 2.2, 'Talk to Chief Ember', () => L.talk(chief, hello[chief.n++ % hello.length]));
  // the station dog
  const dog = L.person({ color: 0xe6e1d6, shape: 'squat', eyes: 2, top: 'floppy', pattern: 'spots', patColor: 0x2a2630, teeth: 'one', size: 0.5, tail: 'fluff' }, -1.0, 0.03, 9.6, 0, [], (t) => ({ hop: Math.abs(Math.sin(t * 5)) * 0.12 }));
  L.use(-1.0, 1.0, 9.6, 1.9, 'Pet Sparky', () => { const p = L.w(-1, 0.9, 9.6); L.t.sp.burst(p, 24, [0xff6b9d, 0xffc4d6], 2, 0.12, 1); L.talk(dog, ['Woof woof!', 'Arf! Arf! I like you!', 'Wooooof!'][dog.n++ % 3]); });
  // chili: it is very hot
  L.use(-8.6, 1.5, -7.2, 2.0, 'Eat the chili', () => { const P = L.t.player, m = P.position, f = P.facing; P.act = { emo: 'wow' }; L.t.ui.toast('🌶️ It is SO hot!', 2); let n = 0; const id = setInterval(() => { const q = m.clone().add(new THREE.Vector3(Math.sin(f) * 0.5, 1.15, Math.cos(f) * 0.5)); L.t.sp.burst(q, 12, [0xff7a1a, 0xffd21f, 0xff3d1f], 4, 0.16, 1); if (++n > 9) { clearInterval(id); P.act = null; L.t.ui.toast('Firefighters like it spicy!', 2.5); } }, 110); });
  // beds to bounce on
  L.use(-1.8, UP + 1.4, -11.2, 1.9, 'Bounce on the bed', () => { const P = L.t.player, p = L.w(-1.8, UP + 1.1, -12.2); P.teleport(p.x, p.y, p.z); P.vel.set(0, 7, 0); P.grounded = false; L.t.sp.burst(p, 20, [0xffffff, 0x9fd4ff], 3, 0.12, -3); });
  // the pole
  const slide = { on: false }; let sy = 0; L.use(px, UP + 1.2, -4.9, 1.8, 'Slide down the pole', () => { if (slide.on) return; slide.on = true; sy = UP + 0.4; L.t.player.setSolid(false); });
  L.steps.push((dt, t, me, near) => {
    if (slide.on) { sy -= dt * 6.5; const P = L.t.player, a = (UP - sy) * 1.6, q = L.w(px + Math.sin(a) * 0.36, sy, pz + Math.cos(a) * 0.36); P.seat = { x: q.x, y: q.y, z: q.z, facing: Math.atan2(-Math.sin(a), -Math.cos(a)) + L.ry }; P.act = { emo: 'laugh', cheer: 0.3 }; if (sy <= 0.35) { slide.on = false; P.seat = null; P.act = null; P.setSolid(true); const e = L.w(px + 0.3, 0.2, pz + 1.3); P.teleport(e.x, e.y, e.z, L.ry); L.t.fx.dust(L.w(px, 0.2, pz), 0.6); } }
    if (!near) return; const r = L.riders, p = new THREE.Vector3(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, L.ry, 0, 'YXZ')); void t; void me;
    [-12, -8.6, -5.2].forEach((x, i) => { p.copy(L.w(x, UP + 1.16 + Math.sin(t * 1.4 + i) * 0.03, -11.5)); r.lie(i * 2 + 1, p, q, 0.85); });
    r.stand(0, L.w(-10.2, 0.03 + 0.1, -7.1), L.ry + PI, Math.sin(t * 2) * 0.05, 0, 0.8); r.stand(3, L.w(-7.0, 0.13, -9.7), L.ry, Math.sin(t * 2.4 + 1) * 0.05, 0, 0.8);
    const b = Math.floor(t * 1.1) % 2; r.stand(4, L.w(2.3, UP, -8.6), L.ry + PI / 2, b ? 0.12 : 0, 0, 0.9); r.stand(5, L.w(6.9, UP, -8.6), L.ry - PI / 2, b ? 0 : -0.12, 0, 0.9);
  });
  // the ball of the table tennis
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf0d060, emissive: 0x806010 })); L.inn.add(ball);
  let ring = 0; L.steps.push((dt, t, _m, near) => { if (near) { const u = (t * 1.1) % 2, v = u < 1 ? u : 2 - u; ball.position.set(3.0 + v * 3.2, UP + 1.0 + Math.abs(Math.sin(u * PI * 2)) * 0.45, -8.6 + Math.sin(t) * 0.4); } ring = Math.max(0, ring - dt); bellG.rotation.z = Math.sin(t * 9) * 0.45 * Math.min(1, ring); gong.rotation.z = Math.sin(t * 60) * 0.09 * Math.min(1, ring); });
  const bell = { ring() { ring = 4; const p = L.w(bx, 2.6, bz + 0.6); L.t.sp.burst(p, 40, [0xff3a2a, 0xffd23f], 4, 0.14, -1); L.t.startle(p, 18); L.t.cam.kick(0.06, 0.5); } };
  L.use(bx, 2.1, bz + 0.7, 2.1, 'Ring the fire bell', () => job('fire'));
  L.lights.push({ p: L.w(-4, 7, HALF + 2), c: 0xffb070 }, { p: L.w(9, 4, HALF + 2), c: 0xffd9a0 }, { p: L.w(9.6, H + 8, -9), c: 0xffc873 });
  return { lot: L, bell, chief, slide, trucks: [{ x: BX[0], z: 5.2, ry: 0 }, { x: BX[1], z: 5.2, ry: 0 }, { x: BX[2], z: 5.2, ry: 0 }] };
}
