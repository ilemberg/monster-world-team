// Everything that stands on Bibi's way home: the pier with its whale gate, buoys, the coral garden, the cave whose
// crystals shine as bright as the two children are close together, the kelp forest, the ribs of the old ship, the
// crab's nest and the clouds. One shape for each stretch of the way, drawn only when the camera is near. What comes
// again and again (pearls, puffer fish, starfish, bubbles) is a handful that is used over and over.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { thin } from '../../engine/thin';
import { DOOR_COLORS } from '../../ui/raceUi';
import { Kit, type Put } from '../kit';
import { seaFloor as floorAt } from '../ocean';
import { seaLit, soapBubble } from '../reef';
import { part } from './creatures';
import { fur, INK, L, PI, Skin, TAU, WHITE } from '../zoo/rig';
import { AHEAD, frame, GATES, HEARTS, HEART_X, LANES, MARK, mark, on, PIER, SPOTS, TOP } from './plan';

type World = InstanceType<R['World']>;
const seaFloor = (x: number, z: number) => floorAt(x, z) ?? -12, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAINBOW = [0xff5a6e, 0xff9a3c, 0xffe04a, 0x57d06a, 0x3fb4ff, 0x9b6bff, 0xff7ad0], HEX = DOOR_COLORS.map((c) => parseInt(c.slice(1), 16));
const rnd = (n: number) => { const x = Math.sin(n * 91.7 + 3.3) * 43758.5453; return x - Math.floor(x); };
const still = (m: THREE.Object3D) => { m.userData.noCollide = m.userData.noHide = true; return m; };
/** a kit whose balls have fewer sides */ class Low extends Kit { ball(r: number, c: number, x: number, y: number, z: number, o: Put = {}) { return this.add(new THREE.SphereGeometry(r, 11, 8), c, x, y, z, o); } }
interface Piece { m: THREE.Object3D; box: THREE.Box3; far: number }

/** many of one shape, only as many as are put in this frame */
export class Pool {
  readonly m: THREE.InstancedMesh; private n = 0; private x = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private p = V(); private s = V();
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, max: number) { this.m = still(new THREE.InstancedMesh(geo, mat, max)) as THREE.InstancedMesh; this.m.frustumCulled = false; this.m.count = 0; parent.add(this.m); }
  begin() { this.n = 0; }
  put(p: THREE.Vector3, s: number, yaw = 0, pitch = 0, roll = 0, c?: THREE.Color) { if (this.n >= this.m.instanceMatrix.count) return; this.m.setMatrixAt(this.n, this.x.compose(this.p.copy(p), this.q.setFromEuler(this.e.set(pitch, yaw, roll, 'YXZ')), this.s.setScalar(s))); if (c) { this.m.setColorAt(this.n, c); this.m.instanceColor!.needsUpdate = true; } this.n++; }
  end() { this.m.count = this.n; this.m.visible = this.n > 0; this.m.instanceMatrix.needsUpdate = true; }
}
export interface Clam { g: THREE.Group; lid: THREE.Group; low: THREE.Group; /** 1 = wide open */ open: number }

export class Place {
  readonly group = new THREE.Group(); private pieces: Piece[] = []; private rock = seaLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { glow: 0.16 });
  readonly clams: Clam[] = []; readonly pearls: Pool; readonly puffs: Pool; readonly stars: Pool; readonly hearts: Pool; readonly spots: Pool; readonly bubbles: THREE.Mesh[] = []; readonly domes: THREE.Mesh[] = []; readonly lamp: THREE.Group; readonly fountain: THREE.Group; private glow: THREE.MeshBasicMaterial; private cave: THREE.MeshBasicMaterial; private kelp!: THREE.InstancedMesh; private kelpBox = new THREE.Box3();
  constructor(scene: THREE.Object3D, RAPIER: R, world: World) {
    scene.add(this.group); this.group.name = 'searide'; this.glow = new THREE.MeshBasicMaterial({ vertexColors: true }); this.cave = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
    this.pier(RAPIER, world); this.waves(); this.reef(); this.tunnel(); this.forest(); this.ship(); this.nest(); this.clouds();
    // ---- the clams of the question gates: two shells, the child swims through between them
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group(), shell = (up: number) => { const k = new Skin(); k.s(1, HEX[i], 0, up * 1.35, 0, { sx: 2.05, sy: 0.75, sz: 1.3 }, 30).s(1, 0xffe9f2, 0, up * 1.12, 0.12, { sx: 1.85, sy: 0.55, sz: 1.2 }, 26); for (let j = -3; j <= 3; j++) k.s(0.24, HEX[i], j * 0.56, up * (1.5 - Math.abs(j) * 0.09), 1.05 - Math.abs(j) * 0.12, { sy: 1.5, sz: 1.2 }, 12).s(1, WHITE, j * 0.5, up * (2.0 - j * j * 0.055), 0.0, { sx: 0.06, sy: 0.12, sz: 1.0 - Math.abs(j) * 0.12 }, 8); if (up > 0) k.eyes(0.62, 2.2, 0.75, 0.36, 0.15); return k; };
      const low = part(g, shell(-1), 0, 0, -1.1), lid = part(g, shell(1), 0, 0, -1.1); g.visible = false; still(g); g.traverse(still); this.group.add(g); this.clams.push({ g, lid, low, open: 1 });
    }
    // ---- what comes again and again
    const ball = new THREE.SphereGeometry(1, 14, 10); this.pearls = new Pool(this.group, ball.clone().scale(0.36, 0.36, 0.36), seaLit(new THREE.MeshStandardMaterial({ color: 0xffeef6, roughness: 0.15, emissive: 0xff9ec8, emissiveIntensity: 0.55 }), { glow: 0.5 }), 70);
    { const k = new Skin(); k.s(1, 0xffc93a, 0, 0, 0, {}, 22).s(0.92, 0xfff2cf, 0, -0.14, 0.08, {}, 18).eyes(0.4, 0.3, 0.72, 0.27, 0.35).s(0.2, 0xff7a5a, 0, -0.08, 0.98, { sy: 0.7, sz: 0.5 }, 12).cone(0.3, 0.5, 0xff9a3c, 0, 0.05, -1.15, { rx: L, sx: 0.4 }, 8); for (const s of [-1, 1]) k.s(1, 0xff9a3c, s * 1.05, 0, 0, { sx: 0.3, sy: 0.24, sz: 0.1, ry: s * 0.6 }, 10); for (let i = 0; i < 46; i++) { const y = 1 - ((i + 0.5) / 46) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > 0.62) continue; const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); k.cone(0.07, 0.34, 0xff8a3c, d.x * 1.12, d.y * 1.12, d.z * 1.12, { rx: e.x, ry: e.y, rz: e.z }, 5); } this.puffs = new Pool(this.group, k.geo(), this.rock, 8); }
    { const k = new Skin(); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.s(1, 0xff6f91, Math.sin(a) * 0.52, Math.cos(a) * 0.52, 0, { sx: 0.27, sy: 0.62, sz: 0.2, rz: -a }, 12).s(0.09, 0xffe0a0, Math.sin(a) * 0.7, Math.cos(a) * 0.7, 0.19, {}, 7); } k.s(0.42, 0xff6f91, 0, 0, 0, { sz: 0.6 }, 14).eyes(0.15, 0.08, 0.2, 0.13, 0.1).smile(0, -0.1, 0.27, 0.1); this.stars = new Pool(this.group, k.geo(), this.rock, 6); }
    { const s = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * TAU; return V(16 * Math.sin(a) ** 3, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a), 0).multiplyScalar(0.148); }), true); this.hearts = new Pool(this.group, new THREE.TubeGeometry(s, 60, 0.2, 9, true), new THREE.MeshBasicMaterial({ color: 0xffffff }), HEARTS.length * 2); this.hearts.m.setColorAt(0, new THREE.Color(1, 1, 1)); }
    { const k = new Skin(); k.cyl(0.34, 0.78, 0.7, 0xd9e8c0, 0, 0, 0.3, { rx: L }, 12).s(0.3, 0xff5ad0, 0, 0, 0.62, { sz: 0.6 }, 12); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.cyl(0.08, 0.16, 0.8, 0x9fb884, Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.28, { rx: L }, 6); } this.spots = new Pool(this.group, k.geo(), fur, SPOTS.length); this.spots.m.setColorAt(0, new THREE.Color(1, 1, 1)); }
    const soap = soapBubble(), big = new THREE.SphereGeometry(1, 22, 16); for (let i = 0; i < 14; i++) { const m = still(new THREE.Mesh(big, soap)) as THREE.Mesh; m.visible = false; this.group.add(m); this.bubbles.push(m); } for (let i = 0; i < 2; i++) { const m = still(new THREE.Mesh(big, soap)) as THREE.Mesh; m.visible = false; this.group.add(m); this.domes.push(m); }
    // ---- the lamp the two make together
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,250,210,1)'); r.addColorStop(0.25, 'rgba(255,225,130,.55)'); r.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); const g = new THREE.Group(), k = new Kit(); k.ball(0.3, 0xfff4c0, 0, 0, 0); g.add(new THREE.Mesh(k.geo(), this.glow), new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }))); g.visible = false; g.traverse(still); this.group.add(g); this.lamp = g; }
    // ---- Mama's fountain
    { const g = new THREE.Group(), k = new Kit(); for (let i = 0; i < 12; i++) k.add(new THREE.CylinderGeometry(0.75 + i * 0.05, 0.7 + i * 0.05, 0.09, 18, 1, true), i % 2 ? 0xffffff : 0xbfe9ff, Math.sin(i * 1.9) * 0.08, (i + 0.5) / 12, Math.cos(i * 1.9) * 0.08); for (let i = 0; i < 16; i++) { const a = i * 2.4; k.ball(0.45, i % 3 ? 0xffffff : 0xd5f2ff, Math.cos(a) * 1.0, 0.97 + (i % 4) * 0.015, Math.sin(a) * 1.0, { sy: 0.04 }); } g.add(new THREE.Mesh(k.geo(), this.rock)); g.visible = false; g.traverse(still); this.group.add(g); this.fountain = g; }
    this.group.traverse((o) => { still(o); }); this.see(V(0, 900, 0));
  }
  private piece(k: Kit, mat: THREE.Material, far = 120) { if (k.empty) return; const g = k.geo(), m = new THREE.Mesh(g, mat); g.computeBoundingBox(); m.castShadow = false; this.group.add(m); this.pieces.push({ m, box: g.boundingBox!.clone(), far }); return m; }
  /** only what is near the camera is drawn */
  see(eye: THREE.Vector3) { for (const p of this.pieces) p.m.visible = p.box.distanceToPoint(eye) < p.far; this.kelp.visible = this.kelpBox.distanceToPoint(eye) < 90; }
  /** how bright the cave is, 0..1 */
  light(k: number) { this.cave.color.setScalar(0.3 + k * 1.0); }

  private pier(RAPIER: R, world: World) {
    const k = new Kit(), { x, half, z0, z1, y } = PIER, len = z1 - z0, zc = (z0 + z1) / 2, solid = (w: number, h: number, d: number, px: number, py: number, pz: number, rx = 0) => thin.add(world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(px, py, pz).setRotation({ x: Math.sin(rx / 2), y: 0, z: 0, w: Math.cos(rx / 2) })).handle);
    for (let i = 0; i < len / 1.2; i++) k.box(half * 2, 0.2, 1.12, i % 2 ? 0xd9b07a : 0xcaa06a, x, y - 0.1, z0 + 0.6 + i * 1.2); solid(half * 2, 0.25, len, x, y - 0.125, zc); k.box(half * 2, 0.2, 5, 0xcaa06a, x, (y - 0.35) / 2 - 0.02, z0 - 2.2, { rx: -0.18 }); solid(half * 2, 0.2, 5, x, (y - 0.35) / 2 - 0.02, z0 - 2.2, -0.18);
    for (let z = z0 + 5, i = 0; z < z1 + 1; z += 9.5, i++) for (const s of [-1, 1]) k.cyl(0.24, 0.24, 9, 0x9a7a55, x + s * (half - 0.1), y - 3.6, z, {}, 9).ball(0.34, RAINBOW[(i + (s > 0 ? 3 : 0)) % 7], x + s * (half - 0.1), y + 1.05, z);
    // a wider end, where the creatures wait
    k.box(11, 0.22, 5, 0xd9b07a, x, y - 0.11, z1 + 2.4); solid(11, 0.25, 5, x, y - 0.125, z1 + 2.4); for (const s of [-1, 1]) k.cyl(0.24, 0.24, 9, 0x9a7a55, x + s * 5, y - 3.6, z1 + 4.4, {}, 9).cyl(0.24, 0.24, 9, 0x9a7a55, x + s * 5, y - 3.6, z1 + 0.6, {}, 9);
    this.piece(k, fur, 420);
    // the gate is a whale: one walks in under its belly, it blows a fountain of hearts
    const w = new Skin(), B = 0x6fc3ff; w.s(1, B, 0, 5.6, 0, { sx: 4.4, sy: 1.9, sz: 1.5 }, 36).s(1, 0xfff4e0, 0, 5.1, 0.05, { sx: 4.0, sy: 1.5, sz: 1.46 }, 30).tube([[-3.6, 5.8, 0], [-5.4, 6.6, 0], [-5.9, 8.2, 0]], 0.95, 0.35, B, 16, 14).s(1, 0x3f8fe0, -6.7, 8.7, 0, { sx: 1.1, sy: 0.24, sz: 0.55, rz: -0.35 }, 18).s(1, 0x3f8fe0, -5.1, 8.8, 0, { sx: 1.0, sy: 0.24, sz: 0.55, rz: 0.5 }, 18);
    for (const s of [-1, 1]) w.s(0.42, WHITE, 2.9, 5.95, s * 1.02, {}, 18).s(0.26, INK, 3.02, 5.95, s * 1.28, {}, 14).s(0.09, WHITE, 3.12, 6.08, s * 1.5, {}, 8).s(0.3, 0xff9ab8, 3.2, 5.3, s * 1.05, { sz: 0.4 }, 12).cyl(0.42, 0.5, 5.0, s > 0 ? 0xff9a3c : 0xff5a8a, s * 3.1, 2.2, 0, {}, 18).s(0.62, 0xffe04a, s * 3.1, 4.6, 0, { sy: 0.5 }, 16); for (let i = 0; i < 7; i++) w.s(0.34 - i * 0.02, i % 2 ? 0xff7ad0 : 0xffffff, 1.0 + Math.sin(i * 1.3) * (0.3 + i * 0.12), 7.7 + i * 0.36, Math.cos(i * 2) * 0.2, {}, 12);
    const m = this.piece(w, fur, 420)!, at = V(x, 0, z0 + 1.5); m.position.copy(at); this.pieces[this.pieces.length - 1].box.translate(at); for (const s of [-1, 1]) solid(0.9, 5, 0.9, x + s * 3.1, 2.2, z0 + 1.5);
  }
  /** stands beside the way: `f(k, x, y of the floor, z)` */
  private beside(k: Kit, s: number, x: number, f: (k: Kit, X: number, Y: number, Z: number) => void) { const p = on(s, x).p; f(k, p.x, seaFloor(p.x, p.z), p.z); }
  private waves() {
    const k = new Kit(); for (let s = 26, i = 0; s < MARK.reef - 20; s += 21, i++) for (const e of [-1, 1]) { const p = on(s, e * 9.2).p, c = RAINBOW[(i * 2 + (e > 0 ? 1 : 0)) % 7]; k.ball(0.85, c, p.x, TOP + 0.1, p.z, { sy: 0.8 }).add(new THREE.TorusGeometry(0.86, 0.16, 8, 20), WHITE, p.x, TOP + 0.12, p.z, { rx: L }).cyl(0.07, 0.07, 2.4, WHITE, p.x, TOP + 1.6, p.z, {}, 7).add(new THREE.ConeGeometry(0.42, 1.0, 4), c, p.x + 0.45, TOP + 2.5, p.z, { rz: -L, sz: 0.15 }); }
    this.piece(k, fur, 300);
  }
  private coral(k: Kit, x: number, y: number, z: number, n: number, big = 1) {
    const c = RAINBOW[Math.floor(rnd(n) * 7)], d = RAINBOW[Math.floor(rnd(n + 9) * 7)], kind = Math.floor(rnd(n + 5) * 4), q = big * (0.8 + rnd(n + 2) * 0.7);
    if (kind === 0) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (0.3 + (i % 3) * 0.7) * q, h = (2.6 + (i % 4) * 1.3) * q; k.cyl(0.42 * q, 0.3 * q, h, c, x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r, {}, 10).add(new THREE.TorusGeometry(0.4 * q, 0.12 * q, 7, 14), d, x + Math.cos(a) * r, y + h, z + Math.sin(a) * r, { rx: L }); }
    else if (kind === 1) { const go = (X: number, Y: number, Z: number, a: number, t: number, l: number, dep: number) => { const dx = Math.sin(t) * Math.cos(a), dy = Math.cos(t), dz = Math.sin(t) * Math.sin(a), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(dx, dy, dz))); k.cyl(l * 0.09, l * 0.14, l, c, X + dx * l / 2, Y + dy * l / 2, Z + dz * l / 2, { rx: e.x, ry: e.y, rz: e.z }, 7); const nx = X + dx * l, ny = Y + dy * l, nz = Z + dz * l; if (!dep) { k.ball(l * 0.17, d, nx, ny, nz); return; } for (let i = 0; i < 3; i++) go(nx, ny, nz, a + i * 2.1 + dep, 0.35 + i * 0.22, l * 0.72, dep - 1); }; go(x, y - 0.2, z, n, 0.08, 2.8 * q, 2); }
    else if (kind === 2) { k.ball(2.0 * q, c, x, y + 0.7 * q, z, { sy: 0.75 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, u = Math.sqrt((i + 0.5) / 26), r = u * 1.9 * q, h = 0.7 * q + Math.sqrt(Math.max(0, 1 - u * u * 0.9)) * 1.5 * q; k.cyl(0.07 * q, 0.13 * q, 0.9 * q, d, x + Math.cos(a) * r, y + h + 0.3 * q, z + Math.sin(a) * r, { rz: -Math.cos(a) * u * 0.8, rx: Math.sin(a) * u * 0.8 }, 6).ball(0.15 * q, WHITE, x + Math.cos(a) * r * 1.2, y + h + 0.75 * q, z + Math.sin(a) * r * 1.2); } }
    else for (let i = 0; i < 5; i++) { const r = (2.3 - i * 0.32) * q, h = (0.5 + i * 0.95) * q; k.cyl(r, r * 0.55, 0.42 * q, i % 2 ? c : d, x + Math.sin(i * 2 + n) * 0.5 * q, y + h, z + Math.cos(i * 2 + n) * 0.5 * q, {}, 16).cyl(0.35 * q, 0.35 * q, q, 0xe8d8c8, x, y + h - 0.4 * q, z, {}, 8); }
  }
  private reef() {
    for (let a = MARK.reef - 6; a < MARK.cave0 - 24; a += 82) { const k = new Low(), b = Math.min(a + 82, MARK.cave0 - 24); for (let s = a, i = Math.round(a); s < b; s += 8.5, i++) for (const e of [-1, 1]) this.beside(k, s + rnd(i + e) * 4, e * (10.5 + rnd(i * 3 + e) * 6), (q, X, Y, Z) => this.coral(q, X, Y - 0.2, Z, i * 2 + (e > 0 ? 1 : 0), 1.05)); this.piece(k, this.rock, 75); }
    // three arches of coral over the way
    for (const m of [6.1, 7.0, 8.6]) { const s = mark(m), k = new Low(), f = on(s), y0 = seaFloor(f.p.x, f.p.z) - 0.5, h = f.p.y + 6.2 - y0; for (let i = 0; i <= 30; i++) { const a = (i / 30) * PI, p = on(s, Math.cos(a) * 10.5).p, y = y0 + Math.sin(a) * h; k.ball(1.25 + rnd(i + s) * 0.5, [0xc9738f, 0xb8627f, 0xd98a6a][i % 3], p.x, y, p.z); if (i % 2) k.ball(0.45, RAINBOW[i % 7], p.x + (rnd(i) - 0.5) * 2, y + 1.1, p.z + (rnd(i + 4) - 0.5) * 2).cyl(0.13, 0.25, 1.5, RAINBOW[(i + 3) % 7], p.x, y - 1.6 * Math.sin(a), p.z, {}, 6); } this.piece(k, this.rock, 75); }
  }
  private tunnel() {
    // walls: a tube of rock round the way, flat below, and a second skin outside so it is a ridge of rock from there
    const N = 22, s0 = MARK.cave0, s1 = MARK.cave1, f = frame(), c = new THREE.Color(), n2 = (a: number, b: number) => Math.sin(a * 0.35 + b * 1.7) * 0.5 + Math.sin(a * 0.13 - b * 2.3) * 0.5; const out: [number, number][] = []; for (let s = s0; s < s1; s += 60) out.push([s, Math.min(s1, s + 60)]);
    for (const [a, b] of out) {
      for (const skin of [0, 1]) {
        const pos: number[] = [], col: number[] = [], I: number[] = [], rows = Math.round((b - a) / 2.4); for (let i = 0; i <= rows; i++) { const s = a + ((b - a) * i) / rows, mouth = Math.min(1, Math.min(s - s0, s1 - s) / 14); on(s, 0, 0, f); for (let j = 0; j <= N; j++) { const t = (j / N) * TAU, w = n2(s, Math.sin(t) * 2), cy = Math.cos(t), r = (10.4 + w * 1.1 + (1 - mouth) * 2.4) + skin * (0.6 + mouth * 2 + w), y = cy > 0 ? cy * (7.6 + w + skin * 1.8) : cy * (4.9 + skin * 3), x = Math.sin(t) * r; pos.push(f.p.x + f.r.x * x, f.p.y + y, f.p.z + f.r.z * x); const l = skin ? 0.28 + cy * 0.12 : 0.07 + (w + 1) * 0.035 + rnd(i * 31 + (j % N) * 7 + s) * 0.05 + (cy < -0.5 ? 0.06 : 0); c.setHSL(skin ? 0.75 : 0.72 + Math.sin(s * 0.02) * 0.09, skin ? 0.25 : 0.55, l); col.push(c.r, c.g, c.b); if (i < rows && j < N) { const v = i * (N + 1) + j, q = v + N + 1; I.push(v, v + 1, q, q, v + 1, q + 1); } } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingBox(); const m = new THREE.Mesh(g, skin ? this.rock2 : this.cave); this.group.add(m); this.pieces.push({ m, box: g.boundingBox!, far: 75 });
      }
      // crystals on the walls, mushrooms on the ground
      const k = new Low(); for (let s = a + 3, i = Math.round(a); s < b - 2; s += 3.6, i++) { const e = i % 2 ? 1 : -1, t = 0.55 + rnd(i) * 1.5, h = Math.cos(t), x = Math.sin(t) * e, p = on(s, x * 9.8, h > 0 ? h * 7.2 : h * 4.6, f), dir = f.r.clone().multiplyScalar(-x).add(V(0, -h * 0.9, 0)).normalize(), eu = new THREE.Euler(), cl = [0x6ff0ff, 0xff7ae0, 0xb07bff, 0x7dffb0, 0xffd86f][i % 5]; for (let j = 0; j < 4; j++) { const d = dir.clone().add(V(rnd(i + j) - 0.5, rnd(i + j * 3) - 0.5, rnd(i + j * 5) - 0.5).multiplyScalar(0.9)).normalize(), l = 1.2 + rnd(i * j + 1) * 1.9; eu.setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); k.add(new THREE.ConeGeometry(0.34, l, 5), j % 2 ? cl : new THREE.Color(cl).multiplyScalar(0.7).getHex(), p.p.x + d.x * l * 0.4, p.p.y + d.y * l * 0.4, p.p.z + d.z * l * 0.4, { rx: eu.x, ry: eu.y, rz: eu.z }); } if (i % 3 === 0) { const q = on(s + 1, -e * (6.5 + rnd(i) * 2.5), -4.8, f).p; k.cyl(0.13, 0.2, 1.1, 0xbfe8ff, q.x, q.y + 0.5, q.z, {}, 7).ball(0.62, cl, q.x, q.y + 1.1, q.z, { sy: 0.55 }); } } this.piece(k, this.cave, 75);
    }
    // the way in: a big friendly mouth with teeth
    for (const s of [s0, s1]) { const k = new Low(); on(s, 0, 0, f); const e = s === s0 ? -1 : 1; for (let j = 0; j < 22; j++) { const t = (j / 22) * TAU, cy = Math.cos(t), x = Math.sin(t) * 13, y = cy > 0 ? cy * 10 : cy * 6.4; k.ball(2.2 + rnd(j) * 0.9, [0x5a4a7a, 0x6a568c, 0x4e4070][j % 3], f.p.x + f.r.x * x, f.p.y + y, f.p.z + f.r.z * x); if (e < 0 && cy > 0.25 && j % 2 === 0) k.cone(0.8, 2.6, WHITE, f.p.x + f.r.x * x * 0.8 - f.t.x, f.p.y + y * 0.78, f.p.z + f.r.z * x * 0.8 - f.t.z, { rx: PI }, 8); } if (e < 0) for (const q of [-1, 1]) { const x = q * 4.6, X = f.p.x + f.r.x * x - f.t.x * 1.6, Z = f.p.z + f.r.z * x - f.t.z * 1.6; k.ball(2.1, WHITE, X, f.p.y + 10.6, Z).ball(1.15, INK, X - f.t.x * 1.35, f.p.y + 10.6, Z - f.t.z * 1.35).ball(0.4, WHITE, X - f.t.x * 2.2, f.p.y + 11.2, Z - f.t.z * 2.2); } this.piece(k, this.rock, 80); }
  }
  private get rock2() { return this.back ??= seaLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), { glow: 0.1 }); } private back: THREE.MeshStandardMaterial | null = null;
  private forest() {
    const s0 = MARK.cave1 + 26, s1 = MARK.ship - 24, N = 190, k = new Kit(); /* 190 times: few triangles */ for (let i = 0; i < 15; i++) for (const e of [-1, 1]) k.add(new THREE.SphereGeometry(1, 6, 4).scale(0.95, 0.12, 0.34).rotateZ(e * 0.5).translate(e * 0.95, 0, 0), i % 2 ? 0x3f9a4a : 0x57b85a, Math.sin(i) * 0.1, 0.8 + i * 1.02, 0, { ry: i * 0.9 }).add(new THREE.OctahedronGeometry(0.2, 0), 0xd8c860, e * 0.2, 0.7 + i * 1.02, 0); k.cyl(0.1, 0.16, 16, 0x4a8a3a, 0, 8, 0, {}, 6);
    this.kelp = new THREE.InstancedMesh(k.geo(), seaLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), { sway: 0.06, glow: 0.2 }), N); this.kelp.frustumCulled = false; this.group.add(this.kelp); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    for (let i = 0; i < N; i++) { const s = s0 + ((i + rnd(i)) / N) * (s1 - s0), e = i % 2 ? 1 : -1, p = on(s, e * (9.4 + rnd(i * 3) ** 1.6 * 14)).p, y = seaFloor(p.x, p.z), h = (TOP - 1.2 - y) / 16.5; p.y = y - 0.2; this.kelpBox.expandByPoint(p); this.kelp.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(V(0, 1, 0), i * 2.4), V(1.15, h * (0.7 + rnd(i * 5) * 0.3), 1.15))); this.kelp.setColorAt(i, c.setHSL(0.27 + rnd(i * 7) * 0.12, 0.35, 0.72)); }
    for (let a = s0; a < s1; a += 90) { const r = new Low(); for (let s = a, i = Math.round(a); s < Math.min(a + 90, s1); s += 11, i++) for (const e of [-1, 1]) this.beside(r, s, e * (9.5 + rnd(i * 3 + e) * 5), (q, X, Y, Z) => { for (let j = 0; j < 3; j++) q.ball(1.3 + rnd(i + j) * 1.2, [0x7a8a94, 0x66757f, 0x8c8a7a][j], X + (rnd(i * 2 + j) - 0.5) * 3, Y + 0.3, Z + (rnd(i * 5 + j) - 0.5) * 3, { sy: 0.7 }); if (i % 2) this.coral(q, X, Y, Z, i + 40, 0.7); }); this.piece(r, this.rock, 75); }
  }
  /** inside the belly of an old ship: ribs, planks, gold */
  private ship() {
    const s0 = MARK.ship - 16, k = new Low(), W = [0x9a6a3f, 0x84572f, 0xb07a48], f = frame(); for (let i = 0; i < 12; i++) { const s = s0 + i * 7, z = 1 - ((i - 5.5) / 9) ** 2 * 0.35; on(s, 0, 0, f); for (let j = 0; j <= 20; j++) { const t = -0.62 + (j / 20) * (PI + 1.24), x = Math.cos(t) * 10.4 * z, y = -Math.sin(t) * 8.2 * z + 1.6; k.box(1.55, 0.75, 0.75, W[(i + j) % 3], f.p.x + f.r.x * x, f.p.y + y, f.p.z + f.r.z * x, { ry: f.yaw, rz: Math.atan2(-Math.cos(t) * 8.2, Math.sin(t) * 10.4) }); } if (i < 11) for (let j = 0; j < 13; j++) { if (rnd(i * 13 + j) < 0.3) continue; const t = -0.35 + (j / 12) * (PI + 0.7), m = on(s + 3.5, 0, 0, frame()), x = Math.cos(t) * 10.9 * z, y = -Math.sin(t) * 8.7 * z + 1.6; k.box(1.7, 0.3, 6.9, W[(i * 2 + j) % 3], m.p.x + m.r.x * x, m.p.y + y, m.p.z + m.r.z * x, { ry: m.yaw, rz: Math.atan2(-Math.cos(t) * 8.7, Math.sin(t) * 10.9) }); } }
    for (let i = 0; i < 6; i++) { const p = on(s0 + 6 + i * 12, (i % 2 ? 1 : -1) * 6.8, -4.6).p; k.box(2.2, 1.1, 1.5, 0x8a4a2a, p.x, p.y, p.z, { ry: i }).box(2.3, 0.2, 1.6, 0xffc93a, p.x, p.y + 0.55, p.z, { ry: i }); for (let j = 0; j < 14; j++) k.ball(0.27, j % 4 ? 0xffd23f : RAINBOW[j % 7], p.x + (rnd(i * 20 + j) - 0.5) * 1.7, p.y + 0.75 + rnd(j) * 0.4, p.z + (rnd(i * 9 + j) - 0.5) * 1.1); }
    this.piece(k, this.rock, 75);
  }
  private nest() {
    const k = new Low(), f = on(MARK.crab + AHEAD), y = seaFloor(f.p.x, f.p.z); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * 10; k.ball(2.4, [0xd9c08a, 0xc9ae78, 0xe6d09c][i % 3], f.p.x + Math.cos(a) * r, y + 0.8 - r * 0.13, f.p.z + Math.sin(a) * r * 0.8, { sy: 0.6 }); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, X = f.p.x + Math.cos(a) * 17, Z = f.p.z + Math.sin(a) * 17; if (Math.abs((X - f.p.x) * f.r.x + (Z - f.p.z) * f.r.z) < 9) continue; const Y = seaFloor(X, Z), h = 7 + rnd(i) * 6; k.cyl(1.0, 2.4, h, i % 2 ? 0x7a6a8a : 0x8c7a9c, X, Y + h / 2, Z, { rz: (rnd(i) - 0.5) * 0.3 }, 7); this.coral(k, X, Y + h * 0.55, Z + 2, i + 70, 0.8); } this.piece(k, this.rock, 80);
  }
  private clouds() {
    const k = new Low(); for (let i = 0; i < 9; i++) { const s = MARK.fly + 40 + i * 19, e = i % 2 ? 1 : -1, p = on(s, e * (13 + rnd(i) * 9), (rnd(i + 3) - 0.6) * 9).p; for (let j = 0; j < 7; j++) k.ball(1.5 + rnd(i * 7 + j) * 1.7, j % 3 ? 0xffffff : 0xffe6f2, p.x + (j - 3) * 1.6, p.y + rnd(i + j * 3) * 1.4, p.z + (rnd(i * 3 + j) - 0.5) * 3, { sy: 0.75 }); } this.piece(k, fur, 260);
    // rainbow hoops to fly through
    for (const [i, s] of [MARK.fly + 62, MARK.fly + 112, MARK.fly + 160].entries()) { const q = new Kit(), f = on(s); for (let j = 0; j < 14; j++) q.add(new THREE.TorusGeometry(8.4, 0.42, 8, 6, TAU / 14).rotateZ((j / 14) * TAU).rotateX(-f.pitch).rotateY(f.yaw), RAINBOW[(j + i) % 7], f.p.x, f.p.y, f.p.z); this.piece(q, this.glow, 320); }
  }
  /** the clams of gate `i` */
  gate(i: number, open: (n: number) => number) { const s = GATES[i]; this.clams.forEach((c, n) => { const f = on(s, LANES[n]); c.g.visible = true; c.g.position.copy(f.p); c.g.rotation.set(0, f.yaw + PI, 0); c.open = open(n); c.lid.rotation.x = -c.open * 0.32 + (1 - c.open) * 0.12; c.low.rotation.x = c.open * 0.32 - (1 - c.open) * 0.12; c.lid.position.y = (c.open - 1) * 1.0; c.low.position.y = (1 - c.open) * 1.0; }); }
  noGate() { for (const c of this.clams) c.g.visible = false; }
  heartAt(i: number, side: number, o: THREE.Vector3) { return o.copy(on(HEARTS[i].s, side * HEART_X, HEARTS[i].h).p); }
}
