// The moles' village: houses made of stalagmites, moles going about their day, a look-out tower
// to climb, and King Moldwin, whose cart has lost its three golden wheels. When they are back the
// cart takes the child on a ride through every cave.
import { Run, together, type Place } from '../park/together';
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
import { Kit } from '../kit';
import { Flock, bakeMonster } from '../../actors/bake';
import { monsterVoice } from '../../audio/voice';
import { RideTrack } from '../park/track';
import { cart } from '../park/coasters';
import { cell, cave, floorAt, noise } from './shape';
import { O, TAU, V, clearView, dice, glowMat, turnTo, type Under } from './base';
import { helmet, moley, type Goal } from './lamps';
import { layout } from './rails';
import { houses, type Door } from './houses';

const LOOK = [{ color: 0x8a6a5a, shape: 'pear', eyes: 2, top: 'ears', teeth: 'grin' }, { color: 0x6a6a8a, shape: 'round', eyes: 2, top: 'ears', teeth: 'fang' }, { color: 0xa8805a, shape: 'squat', eyes: 2, top: 'ears', teeth: 'grin' }];
const dress = (m: any) => { helmet(m); moley(m); };

export function folk(U: Under, goals: Goal[]) {
  const C = cell('village'), { k, lit } = U.zone('village'), T = U.T, R = dice(555), W = (x: number, z: number) => V(x, floorAt(x, z), z);
  // ================= houses =================
  const doors: Door[] = [];
  const house = (x: number, z: number, r: number, h: number, wall: number, roof: number, door: number) => {
    const y = floorAt(x, z) - 0.15, ry = Math.atan2(C.x - x, C.z - z); k.origin(x, y, z, ry); lit.origin(x, y, z, ry);
    const pts = [[1.12, 0], [1.08, 0.12], [1, 0.3], [0.86, 0.44]].map(([a, b]) => new THREE.Vector2(a * r, b * h)), g = new THREE.LatheGeometry(pts, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 1 + noise(p.getX(i) + x, p.getY(i), p.getZ(i) + z) * 0.07; p.setXYZ(i, p.getX(i) * f, p.getY(i), p.getZ(i) * f); } g.computeVertexNormals(); k.add(g, wall, 0, 0, 0);
    const top = new THREE.LatheGeometry([[1.2, 0.41], [1.06, 0.47], [0.74, 0.62], [0.4, 0.8], [0.14, 0.95], [0.02, 1.02]].map(([a, b]) => new THREE.Vector2(a * r, b * h)), 22), q = top.attributes.position; for (let i = 0; i < q.count; i++) { const v = Math.max(0, q.getY(i) / h - 0.45); q.setX(i, q.getX(i) + v * v * r * 1.1 * Math.sin(x)); } top.computeVertexNormals(); k.add(top, roof, 0, 0, 0);
    // a round door (houses.ts opens it), a step, windows with light, a crooked chimney
    doors.push({ x, y, z, ry, r: r * 1.03, color: door }); k.add(new THREE.TorusGeometry(0.76, 0.1, 7, 24), 0x5a4030, 0, 0.86, r * 1.06).box(1.3, 0.16, 0.6, 0x6a5a50, 0, 0.18, r * 1.16);
    for (const s of [-1, 1]) { const a = s * 0.85, wx = Math.sin(a) * r * 0.99, wz = Math.cos(a) * r * 0.99; lit.add(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 16), 0xffc860, wx, h * 0.29, wz, { rx: Math.PI / 2, rz: -a }); k.add(new THREE.TorusGeometry(0.36, 0.06, 6, 18), 0x5a4030, wx * 1.03, h * 0.29, wz * 1.03, { ry: a }).add(new THREE.BoxGeometry(0.68, 0.05, 0.06), 0x5a4030, wx * 1.05, h * 0.29, wz * 1.05, { ry: a }).add(new THREE.BoxGeometry(0.05, 0.68, 0.06), 0x5a4030, wx * 1.05, h * 0.29, wz * 1.05, { ry: a }); }
    k.cyl(0.16, 0.2, 1.3, 0x7a6a60, r * 0.55, h * 0.72, -r * 0.2, { rz: -0.15 }).cyl(0.26, 0.2, 0.2, 0x5a4a44, r * 0.65, h * 0.72 + 0.68, -r * 0.2, { rz: -0.15 }); k.origin(0, 0, 0); lit.origin(0, 0, 0); U.round(x, y + h * 0.3, z, r * 1.05, h * 0.3);
  };
  house(55.6, -39.4, 2.1, 5.6, 0xb08a68, 0xc8503a, 0x3a8a9a); house(57.2, -47.8, 1.9, 5, 0xa07a5a, 0x3a7ab8, 0xc88a2a); house(65, -55.4, 2.4, 6.6, 0xb8946e, 0x7a4ab0, 0x3a9a5a); house(72.2, -50, 2, 5.4, 0xa8845e, 0x3a9a6a, 0xb84a5a); house(75.8, -41.6, 2.2, 6, 0xb08a68, 0xd88a2a, 0x4a5ab8); house(73.4, -34.4, 1.6, 4.4, 0xa07a5a, 0xc8503a, 0x3a9a5a);
  U.lamp(57.6, -0.6, -42, 0xffb850, 1); U.lamp(65, -0.6, -51.6, 0xffb850, 1); U.lamp(73, -0.6, -43, 0xffb850, 1); U.lamp(65, 0, -33, 0xffc070, 1);
  // strings of little lanterns over the square, a well of light in the middle
  for (const [a, b] of [[[55.6, 1.2, -39.4], [65, 2, -55.4]], [[65, 2, -55.4], [75.8, 1.6, -41.6]], [[75.8, 1.6, -41.6], [55.6, 1.2, -39.4]], [[73.4, 0.4, -34.4], [57.2, 0.8, -47.8]]] as [number[], number[]][]) for (let i = 1; i < 16; i++) { const u = i / 16, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 1.3 + 0.4, z = a[2] + (b[2] - a[2]) * u; lit.ball(0.13, [0xff7a5a, 0xffd23f, 0x6ad8ff, 0xb08aff][i % 4], x, y - 0.12, z, { sy: 1.3 }); k.box(0.02, 0.02, Math.hypot(b[0] - a[0], b[2] - a[2]) / 16 + 0.05, 0x3a2a3a, x, y + 0.06, z, { ry: Math.atan2(b[0] - a[0], b[2] - a[2]) }); }
  { const c = W(65.6, -42.4); k.cyl(1.3, 1.5, 0.7, 0x7a6a60, c.x, c.y + 0.3, c.z, {}, 20).add(new THREE.TorusGeometry(1.3, 0.16, 8, 26), 0x9a8878, c.x, c.y + 0.66, c.z, { rx: Math.PI / 2 }); lit.cyl(1.14, 1.14, 0.05, 0xffb040, c.x, c.y + 0.6, c.z, {}, 20); U.round(c.x, c.y + 0.4, c.z, 1.45, 0.4); U.steps.push((dt, _t, me) => { if (Math.hypot(me.x - c.x, me.z - c.z) < 34 && Math.random() < dt * 5) U.burst(V(c.x + (Math.random() - 0.5) * 1.4, c.y + 0.8, c.z + (Math.random() - 0.5) * 1.4), 1, [0xffc060, 0xff8a3c], 0.9, 0.09, 1.2); }); }
  // carts of gems, barrels, shovels
  for (const [x, z, s] of [[60.4, -52.6, 1], [70.4, -36.4, 2], [77.6, -46.6, 3], [53.6, -43.4, 4]]) { const c = W(x, z); k.origin(c.x, c.y, c.z, s); k.cyl(0.42, 0.36, 0.9, 0x8a5a36, 0, 0.45, 0, {}, 12).add(new THREE.TorusGeometry(0.42, 0.035, 5, 16), 0x5a6078, 0, 0.25, 0, { rx: Math.PI / 2 }).add(new THREE.TorusGeometry(0.43, 0.035, 5, 16), 0x5a6078, 0, 0.68, 0, { rx: Math.PI / 2 }).cyl(0.03, 0.03, 1.3, 0xa87a4a, 0.75, 0.6, 0, { rz: -0.25 }, 6).box(0.3, 0.36, 0.06, 0x8a93a8, 0.93, 1.3, 0, { rz: -0.25 }); k.origin(0, 0, 0); lit.origin(c.x, c.y, c.z, s); for (let i = 0; i < 6; i++) lit.add(new THREE.OctahedronGeometry(0.13 + (i % 3) * 0.03), [0x5ad8ff, 0xff6ab0, 0x7dff8a][i % 3], Math.sin(i * 1.1) * 0.24, 0.96 + (i % 2) * 0.08, Math.cos(i * 1.1) * 0.24); lit.origin(0, 0, 0); U.round(c.x, c.y + 0.5, c.z, 0.45, 0.5); }
  // the look-out tower, with a lamp baby on top
  { const x = 58.5, z = -54, y = floorAt(x, z), top = 3.5, n = 16, h = top - y; k.cyl(1.7, 2, h, 0x8a7060, x, y + h / 2, z, {}, 18).cyl(1.9, 1.7, 0.3, 0xa88a70, x, top - 0.14, z, {}, 18); U.round(x, y + h / 2, z, 1.75, h / 2); for (let i = 0; i < n; i++) { const a = -0.6 - (i / n) * TAU * 1.45, sy = y + ((i + 1) / (n + 1)) * h, sx = x + Math.sin(a) * 2.5, sz = z + Math.cos(a) * 2.5; k.box(1.75, 0.34, 1.6, i % 2 ? 0xa88a70 : 0x94785e, sx, sy - 0.17, sz, { ry: a }); U.solid(sx, sy - 0.17, sz, 0.875, 0.17, 0.8, a); if (i % 3 === 1) lit.ball(0.1, 0xffc860, x + Math.sin(a) * 3.3, sy + 0.12, z + Math.cos(a) * 3.3); }
    const ry = 0.56; doors.push({ x, y, z, ry, r: 1.94, color: 0xb84a3a }); k.origin(x, y, z, ry).add(new THREE.TorusGeometry(0.76, 0.1, 7, 24), 0x5a4030, 0, 0.86, 2.02).box(1.3, 0.14, 0.5, 0x6a5a50, 0, 0.07, 2.25); k.origin(0, 0, 0); k.cyl(0.5, 0.5, 0.05, 0x5a4030, x - 0.6, top + 0.03, z - 0.5, {}, 18).add(new THREE.TorusGeometry(0.5, 0.06, 6, 20), 0xffd23f, x - 0.6, top + 0.05, z - 0.5, { rx: Math.PI / 2 }); }

  // ================= moles about their day =================
  const paths = [[[62, -46], [69, -47], [70, -40], [62, -38.5]], [[58.4, -43.6], [50, -47], [41, -49.4], [50, -48.6]], [[67, -52], [69.6, -60], [72, -72], [69.4, -61]], [[62, -34], [70, -31.6], [70.6, -38], [61, -37]]].map((l) => l.map(([x, z]) => V(x, 0, z)));
  const walkers = Array.from({ length: 9 }, (_, i) => { const p = paths[i % 4], j = (i * 7) % 4; return { p: p[j].clone().lerp(p[(j + 1) % 4], R() * 0.8), path: p, i: (j + 1) % 4, h: 0, v: 1 + R() * 0.6, wait: R() * 3, ph: R() * 6, look: i % 3 }; });
  const miners = [[-12, -52, 1], [23.5, -56, 2], [-44, -132, 0], [-14, -142, 2], [44, -106, 1], [-82, -37, 0]].map(([x, z, look]) => { const s = 0.5, gx = cave(x + s, z).d - cave(x - s, z).d, gz = cave(x, z + s).d - cave(x, z - s).d; return { p: W(x, z), h: Math.atan2(gx, gz), look }; });
  const mat = glowMat(0.05, 0), flocks = LOOK.map((l, i) => { const f = new Flock(bakeMonster({ ...l, size: 0.62, seed: 700 + i }, { emo: 'happy' }, dress), 8, U.root, mat); f.mesh.userData.noCollide = true; return f; });
  const lampG = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.6, 0.8) }), 16); lampG.frustumCulled = false; lampG.userData.noCollide = true; U.root.add(lampG); const pick = new Kit().cyl(0.03, 0.03, 0.9, 0xa87a4a, 0, 0.45, 0, {}, 6).add(new THREE.TorusGeometry(0.42, 0.045, 5, 12, 1.7), 0xa8b0c4, 0, 0.5, 0, { rz: 0.72 }), picks = new THREE.InstancedMesh(pick.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), miners.length); picks.frustumCulled = false; picks.userData.noCollide = true; U.root.add(picks);
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V(1, 1, 1), e = new THREE.Euler(0, 0, 0, 'YXZ');
  // one says hello when the child comes by
  let talker: (typeof walkers)[number] | null = null, line = 0; const LINES: [string, string][] = [['We dig, dig, dig! Did you see our tunnels?', '⛏️'], ['The lantern tree was so bright before the lamp babies got lost.', '🌳'], ['Shhh. The stone giant has been asleep for a hundred years.', '🗿'], ['Noodle the worm loves glow berries. Yum!', '🪱'], ['I have never seen the sun. Is it a big lantern?', '☀️'], ['Moles cannot see far, but we can smell a snack from here!', '🍪']];
  const tu = U.use(V(), 1.8, () => (talker ? 'Talk to the mole' : ''), () => { if (!talker) return; talker.wait = 4; const [s, f] = LINES[line++ % LINES.length]; U.tell(f, s, monsterVoice(700 + talker.look + line, 0.6)); });
  U.steps.push((dt, t, me) => {
    if (H.inside) return; party = Math.max(0, party - dt); const n = [0, 0, 0]; let L = 0, best = 2.2; talker = null;
    const put = (i: number, x: number, y: number, z: number, h: number, pitch: number, roll: number, sq: number) => { flocks[i].set(n[i]++, x, y, z, pitch, h, roll, 1, sq); const f = 0.6; lampG.setMatrixAt(L++, mt.makeTranslation(x + Math.sin(h) * f * (1 + pitch), y + 1.17 - pitch * 0.5, z + Math.cos(h) * f)); };
    for (const w of walkers) { const d = Math.hypot(w.p.x - me.x, w.p.z - me.z); if (d < best && Math.abs(floorAt(w.p.x, w.p.z) - me.y) < 1.5) { best = d; talker = w; } let go = 0; if (d < 1.7) w.h = turnTo(w.h, Math.atan2(me.x - w.p.x, me.z - w.p.z), dt * 5); else if (w.wait > 0) w.wait -= dt; else { const o = w.path[w.i], dx = o.x - w.p.x, dz = o.z - w.p.z, l = Math.hypot(dx, dz); if (l < 0.4) { w.i = (w.i + 1) % 4; if (R() < 0.4) w.wait = 1 + R() * 4; } else { w.p.x += dx / l * w.v * dt; w.p.z += dz / l * w.v * dt; w.h = turnTo(w.h, Math.atan2(dx, dz), dt * 5); go = 1; } } const s = Math.sin(t * 8 * w.v + w.ph); w.p.y = floorAt(w.p.x, w.p.z); put(w.look, w.p.x, w.p.y + go * Math.abs(s) * 0.07 + (party > 0 ? Math.abs(Math.sin(t * 6 + w.ph)) * 0.6 : 0), w.p.z, w.h, 0, go * s * 0.07, go ? 0 : Math.sin(t * 2 + w.ph) * 0.02); }
    miners.forEach((m, i) => { const s = Math.max(0, Math.sin(t * 3.4 + i * 1.7)), hit = s > 0.96; put(m.look, m.p.x, m.p.y, m.p.z, m.h, s * 0.22, 0, 0); picks.setMatrixAt(i, mt.compose(V(m.p.x + Math.sin(m.h) * 0.42 + Math.cos(m.h) * 0.42, m.p.y + 0.5, m.p.z + Math.cos(m.h) * 0.42 - Math.sin(m.h) * 0.42), q.setFromEuler(e.set(-0.9 + s * 1.7, m.h, 0)), one)); if (hit && Math.random() < 0.12 && Math.hypot(m.p.x - me.x, m.p.z - me.z) < 30) U.burst(V(m.p.x + Math.sin(m.h) * 1.1, m.p.y + 0.7, m.p.z + Math.cos(m.h) * 1.1), 4, [0xffe08a, 0x8ad8ff], 2, 0.06, -4); });
    flocks.forEach((f, i) => { f.mesh.count = n[i]; f.done(); }); lampG.count = L; lampG.instanceMatrix.needsUpdate = picks.instanceMatrix.needsUpdate = true; if (talker) tu.p.set(O.x + (talker as { p: THREE.Vector3 }).p.x, O.y + (talker as { p: THREE.Vector3 }).p.y + 1.7, O.z + (talker as { p: THREE.Vector3 }).p.z);
  });

  // ================= behind the doors =================
  let party = 0; const H = houses(U, doors, () => { party = 7; });

  // ================= the king and his cart =================
  const king = makeMonster({ color: 0x7a5a8a, shape: 'squat', eyes: 2, top: 'ears', teeth: 'grin', size: 1.25, seed: 62 }), KP = W(60.6, -34); moley(king, 0.85, 0.92); { const c = new Kit().cyl(0.52, 0.46, 0.28, 0xe8b020, 0, 0, 0, {}, 20); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; c.cone(0.1, 0.3, 0xe8b020, Math.sin(a) * 0.49, 0.26, Math.cos(a) * 0.49, {}, 6).ball(0.065, [0xff4a5a, 0x4ab8ff, 0x5ad86a][i % 3], Math.sin(a) * 0.5, 0.02, Math.cos(a) * 0.5); } for (const s of [-1, 1]) c.add(new THREE.TorusGeometry(0.2, 0.06, 6, 12, Math.PI), 0xe8e0f0, s * 0.2, -0.86, 0.98, { rz: Math.PI + s * 0.2 }); const m = new THREE.Mesh(c.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 })); m.position.y = 1.58; ((king as any).body ?? king.g).add(m); }
  king.g.position.copy(KP); U.root.add(king.g); U.round(KP.x, KP.y + 1, KP.z, 0.95, 1); const KV = { pitch: 0.55, rate: 0.95, who: 'king' };
  const lay = layout(), shapeM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), riders = LOOK.map((l, i) => bakeMonster({ ...l, size: 0.6, seed: 700 + i }, { cheer: 1, emo: 'laugh' }, dress));
  const cars = [0, 1, 2, 3].map((i) => { const g = new THREE.Group(), body = cart(i) as unknown; g.add(body instanceof THREE.Object3D ? body : new THREE.Object3D()); if (i) for (const s of i === 2 ? [-1, 1] : [0]) { const m = new THREE.Mesh(riders[(i + (s > 0 ? 1 : 0)) % 3], shapeM); m.position.set(s * 0.45, 0.35, 0); m.castShadow = true; g.add(m); } return g; });
  const near = (x: number, z: number) => { const s = cave(x, z); return s.path < 0.02 && s.d < -1; };
  const had = U.root.children.length, track = new RideTrack(U.root, { lay, look: { rail: 0x9aa3bd, spine: 0x8a5a33, post: 0x7a5238, tie: 0x6b4526 }, ground: floorAt, every: 8, clear: near, pulls: [['home', 'lift', 6], ['lift', 'up', 10, 5], ['up', 'top', 9, 5], ['push', 'push1', 14, 6], ['pull', 'pull1', 12, 6]], cars, gap: 3.1, seat: V(0, 1.12, 0.35), drag: 0.0012, low: 9, top: 24 });
  for (const c of U.root.children.slice(had)) c.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !cars.some((g) => g === c)) clearView(m); }); // its posts never hide the child
  const plat = floorAt(65, -31); k.box(11, 0.7, 2.6, 0x8a6240, 65.4, -2.62, -30.4).box(11, 0.36, 0.7, 0x9a7048, 65.4, plat + 0.12, -32); U.solid(65.4, -2.62, -30.4, 5.5, 0.35, 1.3); U.solid(65.4, plat + 0.1, -32, 5.5, 0.2, 0.35); for (const x of [60.4, 70.4]) { k.cyl(0.1, 0.13, 3, 0x6a4a30, x, -0.8, -31.4, {}, 8); lit.ball(0.24, 0xffc860, x, 0.8, -31.4); } for (let i = 0; i < 9; i++) k.box(0.06, 0.02, 2.5, 0x6a4a30, 61 + i * 1.1, -2.26, -30.4);
  // the golden wheels: lost in three caves
  const wheel = (() => { const w = new Kit().add(new THREE.TorusGeometry(0.42, 0.09, 8, 24), 0xffc020, 0, 0, 0).cyl(0.12, 0.12, 0.2, 0xff8a2a, 0, 0, 0, { rx: Math.PI / 2 }); for (let i = 0; i < 6; i++) w.box(0.06, 0.72, 0.06, 0xffd860, 0, 0, 0, { rz: (i / 6) * Math.PI }); return w.geo(); })(), wm = glowMat(0.35, 0.3, { metalness: 0.5, roughness: 0.25 });
  const wheels = [[-59.4, -59], [-64.6, -111.6], [77, -117.4]].map(([x, z], i) => { const m = new THREE.Mesh(wheel, wm); m.castShadow = true; m.position.set(x, floorAt(x, z) + 1, z); U.root.add(m); const st = { m, got: U.has('wheel' + i) || U.has('cart'), lamp: null as ReturnType<Under['lamp']> | null }; m.visible = !st.got; if (!st.got) { st.lamp = U.lamp(x, m.position.y + 0.8, z, 0xffc040, 0.6); U.use(V(x, m.position.y + 1.1, z), 2.3, () => (st.got ? '' : 'Pick up the golden wheel'), () => { st.got = true; m.visible = false; if (st.lamp) st.lamp.k = 0; U.find('wheel' + i); U.burst(m.position, 40, [0xffc020, 0xffffff], 4, 0.1, -2); const n = wheels.filter((w) => w.got).length; U.tell('🛞', n < 3 ? `A golden wheel! ${3 - n} more to find for the king's cart.` : 'That is all three! Take them to King Moldwin!'); }); } return st; });
  U.steps.push((_dt, t, me) => { for (const w of wheels) if (!w.got) { w.m.rotation.y = t * 1.4; w.m.position.y += Math.sin(t * 2) * 0.002; } const d = Math.hypot(me.x - KP.x, me.z - KP.z); king.g.rotation.y = turnTo(king.g.rotation.y, d < 12 ? Math.atan2(me.x - KP.x, me.z - KP.z) : 1.2, 0.05); if (d < 45) poseMonster(king, t, { emo: fixed() ? 'laugh' : d < 5 ? 'happy' : 'sad', cheer: glad > 0 ? 1 : 0, talk: d < 4 ? Math.max(0, Math.sin(t * 7)) * 0.3 : 0 }); });
  let fixed = () => U.has('cart'), glad = 0, on = false, told = false; if (!T.learner()) fixed = () => true;
  const wheelsOf = cars[0]; // its wheels are missing until they are back
  const jack = new THREE.Mesh(new Kit().box(0.5, 0.5, 0.5, 0x8a7060, -0.7, -0.1, 0.8).box(0.5, 0.5, 0.5, 0x7a6252, 0.7, -0.1, -0.8).geo(), shapeM); jack.visible = !fixed(); wheelsOf.add(jack);
  // both children can ride at once: seat 0 is the front car, seat 1 the one behind it (park/together.ts)
  const run = new Run('kings-cart', 'the king\'s cart', track, together), at: Place = { p: V(), h: 0, q: null }, view = { p: V(), q: new THREE.Quaternion() }; run.at.set(O.x + 65.4, O.y - 2, O.z - 30.4); run.room = true; let gone = false; const pal = cars[1].children[1];
  const seatOf = (n: number, o: Place) => { track.spot({ p: o.p, q: (o.q ??= new THREE.Quaternion()) }, 0, 1.12, 0.35, n); o.p.add(O); o.h = track.facing; }; run.where = (n, o) => { seatOf(n, o); return true; };
  const place = () => { seatOf(Math.max(0, run.seat), at); T.player.seat = { x: at.p.x, y: at.p.y, z: at.p.z, facing: at.h, legsOut: true }; };
  /** it rolls when this child has mended it, or when a friend sits in it */ const rolls = () => fixed() || !!run.friend;
  const ride = () => { if (on || run.board() < 0) return; on = true; gone = false; run.sit(); const P = T.player; (U.room as { flying?: boolean }).flying = true; P.setSolid(false); place(); track.kid = true; T.ui.toast('⛏️ Hold on tight!', 2.5); };
  const off = () => { if (!on) return; on = false; track.kid = false; run.off(); if (track.held && !run.coming) run.change(() => track.free()); U.view = null; (U.room as { flying?: boolean }).flying = false; const P = T.player; P.seat = null; P.orient = null; P.act = null; P.setSolid(true); P.teleport(O.x + 65.4, O.y - 2.2, O.z - 30.6, Math.PI); T.cam.snap(P.position, 0); if (gone && U.find('ride')) { T.pay(10); U.tell('🎉', 'What a ride! Here are 10 coins from the king!', KV); } };
  track.onHome = off;
  U.ticks.push((P, me) => {
    if (rolls() || track.running) run.step(); else run.rest(); track.place(); jack.visible = !rolls(); if (!on && rolls() && track.home && !track.stands && Math.hypot(me.x - 65.4, me.z + 30.4) < 9) run.change(() => track.stay()); // it waits while a child is on the platform
    if (!on) return; if (!run.keep()) { off(); return; } if (track.running) gone = true; else if (!track.held) run.change(() => track.call()); else if (run.leave(together.push)) run.change(() => track.start());
    place(); P.orient = at.q; P.act = { emo: track.speed > 13 ? 'laugh' : 'wow', cheer: track.speed > 14 ? 1 : 0 };
  });
  U.steps.push((dt) => { glad = Math.max(0, glad - dt); if (on) { U.view = () => { seatOf(Math.max(0, run.seat), at); return { p: view.p.copy(at.p), h: track.facing, v: track.speed, far: 0, q: view.q.copy(at.q!), fast: THREE.MathUtils.clamp((track.speed - 9) / 26, 0, 1) }; }; } pal.visible = !run.sits(1); });
  U.use(V(66, -0.6, -29.6), 3, () => (!rolls() || on ? '' : track.home ? run.verb('Ride the king\'s cart') : run.friend ? '' : 'Call the cart'), () => { if (track.home) ride(); else run.change(() => track.call()); });
  U.use(V(KP.x, KP.y + 2.5, KP.z), 3.2, () => (on ? '' : !fixed() && wheels.every((w) => w.got) ? 'Give the king his wheels' : 'Talk to King Moldwin'), () => {
    const n = wheels.filter((w) => w.got).length;
    if (!fixed() && n === 3) { U.find('cart'); jack.visible = false; glad = 5; T.pay(15); U.burst(V(66, -1, -27.6), 60, [0xffc020, 0xffffff, 0xff8a3c], 5, 0.12, -2); U.tell('👑', 'My wheels! My cart rolls again! Take 15 coins, and ride it whenever you like!', KV); }
    else if (fixed()) { glad = 2; U.tell('👑', ['The cart is ready! It goes through every cave!', 'Best cart in the whole Underground, thanks to you!'][(told = !told) ? 0 : 1], KV); }
    else U.tell('👑', n ? `You have ${n} of my 3 golden wheels. Keep looking!` : 'Oh no! My cart lost its three golden wheels. One in the mushroom hall, one in the lake, one by the worm. Can you find them?', KV);
  });
  goals.push({ icon: '🛞', text: 'Fix the king\'s cart', hint: 'Find three golden wheels for King Moldwin. Then you can ride his cart!', at: () => (fixed() ? null : wheels.find((w) => !w.got)?.m.position ?? KP) });
  return { track, ride, off, wheels, houses: H, get on() { return on; } };
}
