// The police station: police cars in two bays, a front desk, a wall full of clues, a stage where
// four suspects stand in line, and the giggle cell. A giant police cap keeps an eye on the street.
import * as THREE from 'three';
import { CREAM, HALF, INK, Lot } from './lot';
import { bigEye } from './fire';
import { Kit } from '../kit';
import { shine } from '../park/ride';

const BLUE = 0x2f56a6, NAVY = 0x23335f, WALL = 0xa9c0dc, GOLD = 0xe0a92e, STEEL = 0x8d97a6, WOOD = 0x9a6a42, PI = Math.PI;
/** where the four suspects stand, and which way they look */
export const LINE = { x: [-11.6, -8.9, -6.2, -3.5], y: 0.42, z: -11.6 };

export function policeStation(L: Lot, job: (k: 'police') => void) {
  const H = 8.2, k = L.k, s = L.small, lit = L.lit, BX = [-9.9, -3.6];
  L.floorRoof('tile', 0xb4bccb, H, 0x565c70, CREAM);
  const bay = (x: number) => ({ a: x - 2.7, b: x + 2.7, y1: 4.5 }), win = (x: number, w = 1.6) => ({ a: x - w, b: x + w, y0: 5.7, y1: 7.3, glass: true });
  L.wall('s', 'stone', 0x7f92b8, 5.2, [...BX.map(bay), { a: 3.4, b: 7.0, y1: 3.7 }, { a: 8.6, b: 13, y0: 1.0, y1: 3.7, glass: true }]); L.wall('s', 'plaster', WALL, H - 5.2, [win(-9.9), win(-3.6), win(11, 1.8)], { y: 5.2 });
  L.wall('n', 'stone', 0x7f92b8, 5.2, []); L.wall('n', 'plaster', WALL, H - 5.2, [win(-8), win(8)], { y: 5.2 });
  for (const e of ['e', 'w'] as const) { L.wall(e, 'stone', 0x7f92b8, 5.2, [{ a: 3, b: 8, y0: 1.4, y1: 3.7, glass: true }]); L.wall(e, 'plaster', WALL, H - 5.2, [win(6, 2.2), win(-4, 2.2)], { y: 5.2 }); }
  // bands of blue and white squares all round
  for (const z of [-1, 1]) for (let i = 0; i < 36; i++) for (const j of [0, 1]) k.box(HALF * 2 / 36, 0.3, 0.1, (i + j) % 2 ? NAVY : 0xe6e2d6, -HALF + (i + 0.5) * HALF * 2 / 36, 5.05 + j * 0.3, z * (HALF + 0.04)); for (const x of [-1, 1]) for (let i = 0; i < 36; i++) for (const j of [0, 1]) k.box(0.1, 0.3, HALF * 2 / 36, (i + j) % 2 ? NAVY : 0xe6e2d6, x * (HALF + 0.04), 5.05 + j * 0.3, -HALF + (i + 0.5) * HALF * 2 / 36);
  BX.forEach((x) => { k.cyl(0.32, 0.32, 5.3, BLUE, x, 4.45, HALF - 0.7, { rz: PI / 2 }, 14).box(5.3, 0.5, 0.12, BLUE, x, 4.3, HALF - 0.42); L.drive(x, 2.7); for (const e of [-1, 1]) k.box(0.12, 0.02, 7.5, 0xe8e4d6, x + e * 1.8, 0.045, 6.6); });
  // the door: columns, steps, two blue lamps
  L.drive(5.2, 1.8, 0xc4beb4); for (const e of [-1, 1]) { k.cyl(0.34, 0.4, 3.9, CREAM, 5.2 + e * 2.3, 1.95, HALF + 0.9, {}, 16).box(1.0, 0.3, 1.0, CREAM, 5.2 + e * 2.3, 0.15, HALF + 0.9).box(1.0, 0.25, 1.0, CREAM, 5.2 + e * 2.3, 3.95, HALF + 0.9).cyl(0.05, 0.05, 0.5, INK, 5.2 + e * 2.3, 2.5, HALF + 1.4, { rx: PI / 2 }); lit.ball(0.32, 0x4f8dff, 5.2 + e * 2.3, 2.55, HALF + 1.75); L.lights.push({ p: L.w(5.2 + e * 2.3, 2.6, HALF + 1.9), c: 0x5f97ff }); L.solid(5.2 + e * 2.3, 2, HALF + 0.9, 0.38, 2, 0.38); }
  k.box(6.4, 0.45, 1.9, 0xd8d0be, 5.2, 4.3, HALF + 0.85); { const tri = new THREE.Shape(); tri.moveTo(-3.3, 0); tri.lineTo(3.3, 0); tri.lineTo(0, 1.35); tri.closePath(); k.add(new THREE.ExtrudeGeometry(tri, { depth: 1.7, bevelEnabled: false }), CREAM, 5.2, 4.52, HALF); }
  const star = (q: Kit, x: number, y: number, z: number, r: number, c: number, d = 0.2) => { const S = new THREE.Shape(); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, w = i % 2 ? r * 0.58 : r; if (i) S.lineTo(Math.sin(a) * w, Math.cos(a) * w); else S.moveTo(0, w); } q.add(new THREE.ExtrudeGeometry(S, { depth: d, bevelEnabled: true, bevelSize: r * 0.06, bevelThickness: r * 0.06, bevelSegments: 2 }), c, x, y, z); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; q.ball(r * 0.13, c, x + Math.sin(a) * r, y + Math.cos(a) * r, z + d / 2); } q.cyl(r * 0.36, r * 0.36, d + r * 0.2, 0x2f56a6, x, y, z + d / 2, { rx: PI / 2 }, 20); };
  star(k, 5.2, 5.0, HALF + 1.72, 0.42, GOLD, 0.1); L.sign('POLICE', '#23335f', '#ffe9b0', 7.2, 1.5, 5.2, 6.9, HALF + 0.24); k.box(7.6, 1.9, 0.14, GOLD, 5.2, 6.9, HALF + 0.14);
  // ---------- the giant cap on the roof ----------
  { const q = new Kit(); q.cyl(3.7, 3.9, 1.9, NAVY, 0, 1.0, 0, {}, 36).cyl(3.98, 3.98, 0.55, 0x15203f, 0, 0.6, 0, {}, 36); q.add(new THREE.SphereGeometry(5.1, 34, 12, 0, PI * 2, 0, PI / 2), BLUE, 0, 2.0, 0, { sy: 0.36, rx: 0.06 }).cyl(5.1, 3.7, 0.75, BLUE, 0, 1.75, 0, {}, 36); q.add(new THREE.CylinderGeometry(4.4, 4.6, 0.22, 34, 1, false, -PI * 0.42, PI * 0.84), INK, 0, 0.2, 1.1, { rx: 0.2, sz: 1.15 });
    for (let i = 0; i < 26; i++) { const a = -1.25 + (i / 25) * 2.5; q.ball(0.13, GOLD, Math.sin(a) * 4.05, 0.75, Math.cos(a) * 4.05); } star(q, 0, 2.15, 3.95, 1.25, GOLD, 0.25); for (const e of [-1, 1]) bigEye(q, e * 1.7, -1.05, 3.4, 1.3, 0x3f9fd8, NAVY, e * 0.1); const m = shine(q.mesh(L.g, { roughness: 0.36 }), 0.42); m.position.set(-6.5, H + 4.1, 6.4); m.rotation.x = 0.1; k.cyl(2.9, 3.5, 3.9, 0x9aa8c4, -6.5, H + 2.2, 5.6, {}, 28); }
  // sirens on two corners
  for (const x of [2.6, 12.6]) { k.box(1.5, 0.5, 1.5, STEEL, x, H + 0.95, 12.6); lit.add(new THREE.SphereGeometry(0.55, 18, 10, 0, PI * 2, 0, PI / 2), x < 5 ? 0xff3a3a : 0x3a7dff, x, H + 1.2, 12.6, { sy: 1.3 }); }
  // ---------- inside: a wall between the cars and the office ----------
  L.wall('e', 'plaster', 0xc9d4e4, 5.4, [{ a: -1.5, b: 2.5, y1: 3.4 }], { at: 0.6, thick: 0.3, from: -13.8, to: 9.5 }); k.box(0.34, 0.16, 23.3, NAVY, 0.6, 5.42, -2.15);
  // the front desk
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3, x = 7.4 + Math.sin(a) * 3.1, z = 1.6 + Math.cos(a) * 3.1 - 1.4; k.box(1.02, 1.15, 0.5, i % 2 ? BLUE : 0x3a64b8, x, 0.6, z, { ry: a }).box(1.12, 0.1, 0.75, WOOD, x, 1.2, z, { ry: a }); L.solid(x, 0.6, z, 0.52, 0.6, 0.28, a); } star(s, 7.4, 0.68, 3.55, 0.34, GOLD, 0.06);
  s.cyl(0.42, 0.42, 0.06, 0xe8e4da, 6.2, 1.3, 2.75, {}, 22); for (let i = 0; i < 7; i++) s.add(new THREE.TorusGeometry(0.13, 0.065, 8, 14), [0xf08ab0, 0x7a4a2a, 0xf0d9a0, 0x8fd0c0][i % 4], 6.2 + Math.cos(i * 1.05) * 0.24 * (i ? 1 : 0), 1.38 + (i > 5 ? 0.1 : 0), 2.75 + Math.sin(i * 1.05) * 0.24 * (i ? 1 : 0), { rx: PI / 2 });
  s.box(0.6, 0.42, 0.06, 0x30384a, 8.4, 1.55, 2.8, { ry: 0.3 }).box(0.5, 0.05, 0.3, 0x30384a, 8.4, 1.28, 2.75).cyl(0.07, 0.07, 0.2, 0x4fa0e0, 9.2, 1.35, 2.35);
  // benches to wait on, a plant
  for (const z of [7.4, 10.4]) { s.box(0.7, 0.12, 2.4, WOOD, 13.2, 0.5, z).box(0.1, 0.8, 2.4, WOOD, 13.6, 0.9, z).box(0.6, 0.48, 0.12, INK, 13.2, 0.24, z - 1).box(0.6, 0.48, 0.12, INK, 13.2, 0.24, z + 1); L.solid(13.3, 0.4, z, 0.4, 0.4, 1.2); } s.cyl(0.4, 0.3, 0.7, 0xc9704a, 13.2, 0.35, 12.8).ball(0.55, 0x4f9a4c, 13.2, 1.1, 12.8).ball(0.4, 0x5fae5a, 13.0, 1.6, 12.7);
  // the giggle cell at the back right
  { const x0 = 4.2, x1 = 13.7, z = -7.4; for (let x = x0; x <= x1; x += 0.42) { if (x > 8.0 && x < 9.6) continue; k.cyl(0.05, 0.05, 4.2, STEEL, x, 2.1, z, {}, 8); } k.box(x1 - x0, 0.14, 0.16, STEEL, (x0 + x1) / 2, 4.2, z).box(x1 - x0, 0.1, 0.12, STEEL, (x0 + x1) / 2, 2.3, z); for (const e of [0, 1]) k.box(0.16, 4.2, 0.2, NAVY, 8.0 + e * 1.6, 2.1, z); for (let i = 0; i < 4; i++) k.cyl(0.05, 0.05, 4.1, STEEL, 9.75 + i * 0.05, 2.1, z - 0.2 - i * 0.42, {}, 8); L.solid((x0 + 8) / 2, 2.1, z, (8 - x0) / 2, 2.1, 0.12); L.solid((9.6 + x1) / 2, 2.1, z, (x1 - 9.6) / 2, 2.1, 0.12); L.wall('e', 'plaster', 0xc9d4e4, 4.3, [], { at: x0, thick: 0.24, from: -13.8, to: z });
    L.sign('GIGGLE CELL', '#e6e2d6', '#23335f', 3.2, 0.62, 11.7, 4.75, z + 0.1); k.box(3.4, 0.8, 0.08, NAVY, 11.7, 4.75, z + 0.02); s.box(4.0, 0.3, 1.5, 0x8f6fc0, 7.0, 0.5, -12.9).box(4.0, 0.3, 1.5, 0x8f6fc0, 11.4, 0.5, -12.9).ball(0.4, 0xf0ead8, 5.5, 0.8, -12.9, { sy: 0.4 }).ball(0.4, 0xf0ead8, 12.8, 0.8, -12.9, { sy: 0.4 }); for (let i = 0; i < 9; i++) s.box(0.05, 0.34, 0.03, INK, 4.6 + (i % 5) * 0.14 + Math.floor(i / 5) * 0.9, 2.4, -13.76, { rz: i % 5 === 4 ? 1.1 : 0.05 }); L.solid(7.0, 0.35, -12.9, 2, 0.35, 0.75); L.solid(11.4, 0.35, -12.9, 2, 0.35, 0.75); }
  // ---------- the line-up stage behind the cars, with lines to measure how tall they are ----------
  k.box(12.4, 0.4, 3.6, WOOD, -7.5, 0.2, -12.0).box(12.4, 0.1, 0.1, GOLD, -7.5, 0.4, -10.2); L.solid(-7.5, 0.2, -12, 6.2, 0.2, 1.8); k.box(12.4, 4.2, 0.12, 0xd9dde2, -7.5, 2.5, -13.72); for (let i = 1; i < 9; i++) k.box(12.4, i % 2 ? 0.03 : 0.07, 0.04, i % 2 ? STEEL : NAVY, -7.5, 0.4 + i * 0.45, -13.64); LINE.x.forEach((x, i) => { L.sign(String(i + 1), '#23335f', '#ffe9b0', 0.9, 0.9, x, 4.1, -13.6); lit.cyl(0.32, 0.16, 0.2, 0xf0e2b8, x, 5.3, -10.6); k.cyl(0.02, 0.02, H - 5.4, INK, x, (H + 5.4) / 2, -10.6, {}, 5); });
  // the wall of clues
  L.g.updateMatrixWorld(); { const x = 0.43, zz = -7.6; k.box(0.12, 2.7, 4.8, WOOD, x, 2.4, zz).box(0.1, 2.4, 4.5, 0xc9a070, x - 0.04, 2.4, zz); const C = [0xe6dfcd, 0xd8867a, 0x8fb4d8, 0xe8d070, 0x9ad0a0, 0xe6dfcd, 0xc9a0d8]; for (let i = 0; i < 8; i++) s.box(0.04, 0.6, 0.5, C[i % 7], x - 0.12, 1.8 + (i % 2) * 1.15, zz - 1.8 + i * 0.52, { rx: (i % 3 - 1) * 0.12 }).ball(0.05, 0xd8362e, x - 0.16, 2.06 + (i % 2) * 1.15, zz - 1.8 + i * 0.52); for (let i = 0; i < 7; i++) s.cyl(0.012, 0.012, 1.25, 0xd8362e, x - 0.17, 2.6, zz - 1.55 + i * 0.52, { rx: i % 2 ? 0.42 : -0.42 }, 5); }
  L.lamps(H, [-9.9, -3.6, 7.4], [9, 1.5, -6]);
  // police scooter tricks: cones in the corner, bikes on the wall
  for (const [x, z] of [[-13.4, 13], [-13.4, 12.2], [-0.4, 12.6]]) s.cone(0.26, 0.7, 0xf07a2a, x, 0.38, z).box(0.6, 0.06, 0.6, 0xf07a2a, x, 0.04, z).cyl(0.17, 0.2, 0.12, 0xe8e4da, x, 0.42, z);
  for (let i = 0; i < 4; i++) s.box(0.5, 1.9, 0.9, i % 2 ? 0x3a5f9a : 0x46709f, -13.6, 0.95, -4 + i * 0.95).box(0.05, 0.2, 0.05, GOLD, -13.32, 1.0, -4.3 + i * 0.95);

  // ---------- who works here ----------
  const boss = L.person({ color: 0x3f8fd8, shape: 'round', eyes: 2, top: 'none', teeth: 'one', acc: 'bowtie', accColor: 0x23335f, size: 1.2, tail: 'cone' }, 7.4, 0.03, 1.5, 0, []); { const y = boss.m.top - 0.24; const q = new Kit().cyl(0.55, 0.58, 0.28, NAVY, 0, y, 0, {}, 24).cyl(0.78, 0.56, 0.16, BLUE, 0, y + 0.2, 0, {}, 24).add(new THREE.SphereGeometry(0.78, 22, 8, 0, PI * 2, 0, PI / 2), BLUE, 0, y + 0.27, 0, { sy: 0.22 }).add(new THREE.CylinderGeometry(0.66, 0.7, 0.05, 22, 1, false, -1.3, 2.6), INK, 0, y - 0.12, 0.14, { rx: 0.2 }); star(q, 0, y + 0.08, 0.56, 0.17, GOLD, 0.04); shine(q.mesh(boss.m.inner, { roughness: 0.4 }), 0.3); }
  const hello = ['Officer Snuffles here. We have a mystery to solve!', 'Our siren makes every car move over. Try it!', 'In the giggle cell you stay until you stop giggling. Nobody ever leaves.', 'A good detective reads every clue.'];
  L.use(7.4, 1.7, 5.4, 2.1, 'Help solve the mystery', () => job('police'));
  L.use(10.4, 1.5, 3.4, 1.6, 'Eat a donut', () => { const p = L.t.player.position.add(new THREE.Vector3(0, 1.2, 0)); L.t.sp.burst(p, 26, [0xf08ab0, 0x7a4a2a, 0xffe9b0, 0x8fd0c0], 2.4, 0.1, -5); L.t.ui.toast('🍩 Yum! Police donuts are the best.', 2.4); L.talk(boss, hello[boss.n++ % 4]); });
  L.use(8.8, 1.5, -6.3, 1.9, 'Tickle the prisoners', () => { L.t.sp.burst(L.w(8.8, 1.6, -9.6), 40, [0xffd23f, 0xff8fc7, 0x9be15d], 4, 0.13, -2); L.talk(boss, ['Ha ha ha! No more! Hee hee!', 'Stop it! Hoo hoo! We will be good!', 'Again! Again!'][boss.n++ % 3]); tick = 2.5; }); let tick = 0;
  L.steps.push((dt, t, _m, near) => { if (!near) return; tick = Math.max(0, tick - dt); const r = L.riders; for (let i = 0; i < 2; i++) { const w = tick > 0, j = Math.abs(Math.sin(t * (w ? 12 : 5) + i * 1.6)) * (w ? 0.5 : 0.25); r.stand(i * 3 + 1, L.w(6.6 + i * 4.2, 0.03 + j, -10.6), L.ry + (i ? -0.7 : 0.7), Math.sin(t * 6 + i) * 0.1, 0, 0.85, w); } r.stand(2, L.w(13.1, 0.52, 7.4), L.ry - PI / 2, Math.sin(t * 1.2) * 0.04, 0, 0.75); r.stand(5, L.w(-12.6, 0.03, 3), L.ry + PI / 2, 0, 0, 0.9); });
  // sirens blink when a job is on
  L.lights.push({ p: L.w(-6.5, 6, HALF + 2), c: 0x6fa0ff }, { p: L.w(9, 3, HALF + 1.5), c: 0xffd9a0 }, { p: L.w(2.6, H + 1.6, 12.6), c: 0xff5050 }, { p: L.w(12.6, H + 1.6, 12.6), c: 0x5080ff });
  return { lot: L, boss, cars: [{ x: BX[0], z: 7.4, ry: 0 }, { x: BX[1], z: 7.4, ry: 0 }] };
}
