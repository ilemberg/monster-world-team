// The car shop: drive any car onto the turning plate and change it. Mechanics, a paint corner,
// towers of tyres, and a giant spanner and a grinning car on the roof.
import * as THREE from 'three';
import { CREAM, HALF, INK, Lot } from './lot';
import { bigEye } from './fire';
import { Kit } from '../kit';
import { shine } from '../park/ride';

const PI = Math.PI, PURPLE = 0x7a4fc8, ORANGE = 0xf08a2a, STEEL = 0x9aa4b2, LIME = 0x9fd83a, DARK = 0x3a3548;
/** the middle of the turning plate */ export const PLATE = { x: 0, z: 1.2, r: 5.1 };

export function carShop(L: Lot) {
  const H = 7.4, k = L.k, s = L.small, lit = L.lit;
  L.floorRoof('tile', 0x8f8aa0, H, 0x4f4a60, ORANGE, 0xb0a6c0);
  L.wall('s', 'plaster', PURPLE, H, [{ a: -5.8, b: 5.8, y1: 5.6 }, { a: -12.8, b: -7.4, y0: 0.5, y1: 4.6, glass: true }, { a: 7.4, b: 12.8, y0: 0.5, y1: 4.6, glass: true }], { trim: ORANGE });
  L.wall('n', 'plaster', 0x9a78d8, H, [{ a: -11, b: -6, y0: 4.4, y1: 6.2, glass: true }, { a: 6, b: 11, y0: 4.4, y1: 6.2, glass: true }], { trim: ORANGE }); for (const e of ['e', 'w'] as const) L.wall(e, 'plaster', 0x9a78d8, H, [{ a: -9, b: -3, y0: 4.4, y1: 6.2, glass: true }, { a: 3, b: 9, y0: 4.4, y1: 6.2, glass: true }], { trim: ORANGE });
  // black and yellow stripes low on the front, zigzag on top
  for (const e of [-1, 1]) for (let i = 0; i < 9; i++) k.box(0.5, 0.42, 0.12, i % 2 ? DARK : 0xf0c22a, e * (6.4 + i * 0.95 - 0.1), 0.24, HALF + 0.06, { rz: 0.5 }); for (let i = 0; i < 24; i++) k.cone(0.62, 1.0, i % 2 ? LIME : ORANGE, -HALF + (i + 0.5) * HALF * 2 / 24, H + 0.2, HALF + 0.32, { rx: PI, sz: 0.3 }, 4);
  L.drive(0, 5.8); L.sign('MONSTER MOTORS', '#f08a2a', '#2a2144', 12.4, 1.5, 0, 6.55, HALF + 0.48, 0, 1.4); k.box(12.8, 1.8, 0.2, DARK, 0, 6.55, HALF + 0.34);
  // ---------- on the roof: a grinning car with a spanner in its teeth ----------
  { const q = new Kit(), Y = 0; q.box(8.4, 2.6, 4.4, LIME, 0, Y + 1.9, 0).add(new THREE.CapsuleGeometry(1.35, 5.6, 8, 22), LIME, 0, Y + 1.8, 2.1, { rz: PI / 2 }).box(6.0, 2.0, 3.4, LIME, 0, Y + 4.1, -0.6).add(new THREE.CapsuleGeometry(0.8, 4.6, 8, 18), 0x8cc62f, 0, Y + 5.1, -0.4, { rz: PI / 2 }).box(5.3, 1.35, 0.2, 0x4f7fa8, 0, Y + 4.1, 1.16, { rx: -0.14 }); for (const e of [-1, 1]) { q.add(new THREE.TorusGeometry(1.1, 0.55, 10, 24), 0x26262e, e * 4.3, Y + 0.9, 1.4, { ry: PI / 2 }).cyl(0.7, 0.7, 0.7, STEEL, e * 4.3, Y + 0.9, 1.4, { rz: PI / 2 }, 20); bigEye(q, e * 2.35, Y + 2.75, 3.0, 1.0, 0xf08a2a, 0x7fb82a, e * 0.2); }
    q.box(5.2, 1.0, 0.3, INK, 0, Y + 1.05, 3.25); for (let i = 0; i < 9; i++) q.cone(0.26, 0.5, CREAM, -2.2 + i * 0.55, Y + 1.32, 3.42, { rx: PI }, 8).cone(0.22, 0.4, CREAM, -1.95 + i * 0.5, Y + 0.75, 3.42, {}, 8);
    q.cyl(0.42, 0.42, 8.6, STEEL, 0, Y + 1.05, 3.9, { rz: PI / 2 }, 14); for (const e of [-1, 1]) q.add(new THREE.TorusGeometry(0.85, 0.34, 8, 20, PI * 1.55), STEEL, e * 4.9, Y + 1.05, 3.9, { rz: e > 0 ? -PI * 0.78 : PI * 0.22 }); const m = shine(q.mesh(L.g, { roughness: 0.32 }), 0.45); m.position.set(0, H + 0.6, 7.6); m.scale.setScalar(0.92); }
  // ---------- the turning plate ----------
  const plate = new THREE.Group(); plate.position.set(PLATE.x, 0.05, PLATE.z); L.g.add(plate); { const q = new Kit(); q.cyl(PLATE.r, PLATE.r, 0.05, 0x55506a, 0, 0, 0, {}, 56).add(new THREE.TorusGeometry(PLATE.r - 0.2, 0.05, 6, 60), 0xf0c22a, 0, 0.03, 0, { rx: PI / 2 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; q.box(0.5, 0.02, 0.9, i % 2 ? 0xf0c22a : DARK, Math.sin(a) * (PLATE.r - 0.8), 0.03, Math.cos(a) * (PLATE.r - 0.8), { ry: a }); } const m = shine(q.mesh(plate, { roughness: 0.4 }), 0.4); m.castShadow = false; }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; lit.ball(0.1, i % 2 ? 0xff5fb0 : 0x4fe0f4, PLATE.x + Math.sin(a) * (PLATE.r + 0.25), 0.06, PLATE.z + Math.cos(a) * (PLATE.r + 0.25), { sy: 0.5 }); }
  // a frame of light over it
  for (const e of [-1, 1]) lit.box(0.18, 0.12, 8.4, 0xe4def4, e * 3.4, 6.3, PLATE.z).box(6.6, 0.12, 0.18, 0xe4def4, 0, 6.3, PLATE.z + e * 4.2); for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(0.03, 0.03, 1.1, DARK, a * 3.4, 6.85, PLATE.z + b * 4.2, {}, 6);
  // ---------- paint corner ----------
  { const C = [0xe8404e, 0xf08a2a, 0xf0c82a, 0x6fc83a, 0x35b8b0, 0x3f8fe8, 0x8f5fd8, 0xf06fb0]; k.box(8.6, 4.0, 0.12, 0xe6dfcd, -9.0, 2.1, -13.7); C.forEach((c, i) => { const x = -12.6 + i * 1.02; k.box(0.8, 2.6 - (i % 3) * 0.4, 0.05, c, x, 2.6 + (i % 3) * 0.2, -13.6).cyl(0.36, 0.36, 0.9, STEEL, x, 0.5, -12.7, {}, 18).cyl(0.33, 0.33, 0.05, c, x, 0.97, -12.7, {}, 18).cyl(0.37, 0.37, 0.34, c, x, 0.5, -12.7, {}, 18); s.ball(0.16, c, x + 0.1, 0.05, -11.8 + (i % 3) * 0.3, { sy: 0.12, sx: 1.6 }); }); L.solid(-9, 0.5, -12.7, 4.1, 0.5, 0.45); s.cyl(0.05, 0.05, 1.3, STEEL, -5.2, 1.3, -12.2, { rz: 0.5 }).box(0.5, 0.3, 0.24, ORANGE, -5.5, 1.9, -12.2, { rz: 0.5 }); }
  // towers of tyres and a wall of wheels
  for (const [x, z, n] of [[12.8, -12.6, 7], [11.6, -12.9, 5], [12.9, -11.2, 4], [-13.0, 12.6, 5], [-12.0, 12.9, 3]] as const) { for (let i = 0; i < n; i++) s.add(new THREE.TorusGeometry(0.42, 0.2, 8, 18), i % 3 === 2 ? 0x3a3a46 : 0x26262e, x + (i % 2) * 0.05, 0.22 + i * 0.4, z, { rx: PI / 2 }); L.solid(x, n * 0.2, z, 0.6, n * 0.2, 0.6); }
  for (let i = 0; i < 10; i++) { const z = -8.6 + (i % 5) * 1.9, y = 1.5 + Math.floor(i / 5) * 1.5, c = [0xffd23f, 0xff8fc7, 0x4fe0f4, 0xe8404e, 0x9fd83a][i % 5]; s.add(new THREE.TorusGeometry(0.42, 0.17, 8, 22), 0x26262e, 13.72, y, z, { ry: PI / 2 }).cyl(0.34, 0.34, 0.2, 0x4a4a58, 13.72, y, z, { rz: PI / 2 }, 18); for (let j = 0; j < 5; j++) { const a = (j / 5) * PI * 2; s.box(0.08, 0.32, 0.1, c, 13.58, y + Math.cos(a) * 0.16, z + Math.sin(a) * 0.16, { rx: a }); } s.ball(0.1, c, 13.56, y, z); }
  // workbench, tool wall, an engine that coughs, a lift with a car skeleton
  s.box(1.1, 0.12, 6.4, 0x8a5a3a, -13.1, 1.0, -5.6).box(0.9, 0.9, 6.2, ORANGE, -13.1, 0.5, -5.6); for (let i = 0; i < 6; i++) s.box(0.04, 0.3, 0.9, 0xd87420, -12.62, 0.7, -8.2 + i * 1.04).ball(0.05, INK, -12.58, 0.7, -8.2 + i * 1.04); L.solid(-13.1, 0.55, -5.6, 0.55, 0.55, 3.2); k.box(0.08, 2.0, 6.4, 0xc9a070, -13.72, 2.4, -5.6); for (let i = 0; i < 9; i++) { const z = -8.4 + i * 0.7; s.box(0.06, 0.8, 0.1, STEEL, -13.62, 2.4, z).box(0.1, 0.34, 0.14, [0xe8505e, 0x4fa8e0, 0xf0c22a][i % 3], -13.6, 2.0, z).add(new THREE.TorusGeometry(0.13, 0.05, 6, 14, PI * 1.5), STEEL, -13.62, 2.9, z, { ry: PI / 2 }); }
  { const x = -9.6, z = 6.4; s.box(1.5, 0.12, 1.2, DARK, x, 0.9, z).box(1.1, 0.8, 0.9, 0x6f7a88, x, 1.4, z).cyl(0.3, 0.3, 0.3, 0xe8404e, x, 1.95, z).cyl(0.09, 0.09, 0.9, STEEL, x + 0.75, 1.6, z, { rz: 0.9 }).cyl(0.09, 0.09, 0.9, STEEL, x + 0.75, 1.3, z + 0.2, { rz: 0.9 }); for (const a of [-1, 1]) for (const b of [-1, 1]) s.cyl(0.06, 0.06, 0.9, DARK, x + a * 0.6, 0.45, z + b * 0.45); for (let i = 0; i < 4; i++) s.cyl(0.1, 0.1, 0.3, 0xf0c22a, x - 0.4 + i * 0.26, 1.92, z + 0.3); L.solid(x, 0.9, z, 0.8, 0.9, 0.65); }
  // parts for the roof of a car, on a shelf by the window
  s.box(4.6, 0.12, 1.0, 0x8a5a3a, 10, 1.2, 12.6).box(4.6, 0.12, 1.0, 0x8a5a3a, 10, 0.2, 12.6); for (const e of [-1, 1]) s.box(0.12, 1.2, 1.0, 0x8a5a3a, 10 + e * 2.25, 0.62, 12.6); L.solid(10, 0.65, 12.6, 2.3, 0.65, 0.5); s.ball(0.38, 0xffd21f, 8.5, 1.55, 12.6, { sy: 0.8 }).ball(0.25, 0xffd21f, 8.5, 1.95, 12.8).box(0.2, 0.06, 0.2, 0xff8a1f, 8.5, 1.92, 13.06).cone(0.3, 0.7, 0xc93545, 9.6, 1.6, 12.6).cone(0.3, 0.7, 0xc93545, 10.1, 1.6, 12.6).cyl(0.36, 0.32, 0.26, 0xf2b52e, 11.4, 1.4, 12.6, {}, 20); for (let i = 0; i < 6; i++) s.cone(0.09, 0.26, 0xf2b52e, 11.4 + Math.sin(i * 1.05) * 0.32, 1.64, 12.6 + Math.cos(i * 1.05) * 0.32);
  L.lamps(H, [-10, 10], [8, 0, -8], 0xe6e0f2);
  // ---------- mechanics ----------
  const boss = L.person({ color: 0xf0a02a, shape: 'bean', eyes: 1, top: 'none', teeth: 'under', acc: 'cap', accColor: 0x5a3fa8, size: 1.2, tail: 'dino' }, 7.6, 0.03, 5.6, -PI / 2, []); { const q = new Kit(); q.cyl(0.05, 0.05, 1.1, STEEL, 0, -0.5, 0.2, { rx: 0.5 }).add(new THREE.TorusGeometry(0.16, 0.06, 6, 14, PI * 1.5), STEEL, 0, -1.05, 0.48, { rx: 0.5 }); q.mesh(boss.m.elbows[1], { roughness: 0.3, metalness: 0.5 }); }
  L.use(7.6, 1.8, 6.8, 2.1, 'Talk to Wrenchy', () => { const D = L.t.drive(); void D; L.talk(boss, ['Drive any car onto my round plate. Then we make it YOURS!', 'Flames make a car faster. Everybody knows that.', 'I once put a duck on a fire truck. Best day ever!', 'Cars you change here move into your garage.'][boss.n++ % 4]); });
  L.steps.push((_dt, t, _m, near) => { if (!near) return; const r = L.riders; r.stand(1, L.w(-9.6, 0.03, 7.7), L.ry + PI, Math.sin(t * 7) * 0.06, Math.max(0, Math.sin(t * 7)) * 0.04, 0.8); r.stand(4, L.w(-11.9, 0.03, -5), L.ry - PI / 2, Math.sin(t * 5 + 1) * 0.05, 0, 0.85); r.stand(2, L.w(-7.4, 0.03, -11.4), L.ry + PI, Math.sin(t * 3) * 0.08, 0, 0.8); r.stand(3, L.w(11.8, 0.03, -2 + Math.sin(t * 0.5) * 4), L.ry + (Math.cos(t * 0.5) > 0 ? 0 : PI), Math.sin(t * 8) * 0.05, 0, 0.8); });
  // the engine puffs
  let puff = 1; L.steps.push((dt, _t, _m, near) => { if (near && (puff -= dt) < 0) { puff = 2 + Math.random() * 3; L.t.fx.dust(L.w(-8.6, 1.9, 6.4), 0.5, 0x9a96a8); } });
  L.lights.push({ p: L.w(0, 4, HALF + 2), c: 0xffb060 }, { p: L.w(10, 3, HALF + 1), c: 0xc79aff }, { p: L.w(-10, 3, HALF + 1), c: 0xc79aff }, { p: L.w(0, H + 3, 12), c: 0xb8f060 });
  return { lot: L, boss, plate };
}
