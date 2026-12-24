// BOX CITY: a town built of giant boxes, and MINI, a robot as high as a house that the child climbs
// into and drives. Everything may be knocked over: little drones carry every box back. In the SMASH
// GAME a flying screen asks for answers (each stands on a tower in its colour), and at the end all
// the boxes get up together: BOXZILLA, who is ticklish.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { R } from '../../../engine/physics';
import { thin } from '../../../engine/thin';
import { Part, Kit, rbox, botGlow, metalMat, type Put, type RoboTools, type World, PI, TAU, Y, V, ss, clamp, pick, wrap, rnd, rr, DARK, ORANGE, TEAL, GOLD, SILVER, STEEL, INK, PINK, BLUE, VIOLET, LIME, RED } from './part';
import { BOX, SPANS, coast } from './plan';
import { boxIsle } from '../shape';
import { Mini } from './mini';
import { board } from '../planes';
import { gateQuestion, type GateQ } from '../race/gates';
import { DOOR_COLORS } from '../../../ui/raceUi';
import { topCard } from '../../../ui/topCard';
import { say, monsterVoice } from '../../../audio/voice';

const S = 2.1, H = S / 2, CX = BOX.x, CZ = BOX.z;
/** a box: at home (0), flying (1), lying about (2), carried home by a drone (3), part of BOXZILLA (4) */
interface Bx { hx: number; hy: number; hz: number; p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; s: 0 | 1 | 2 | 3 | 4; t: number; T: Tower; under: Bx | null; kind: number; slot: number; from: THREE.Vector3; zi: number }
interface Tower { x: number; z: number; n: number; m: number; h: number; bx: Bx[]; col: any; quiet: number; top: number; sign: number; r: number; boing: number; solid: boolean }
/** where the towers stand (from the middle of the gear), how many boxes wide, deep and high */
const PLAN: [number, number, number, number, number][] = [[-22, -14, 2, 2, 5], [-26, 12, 2, 2, 4], [-6, 26, 3, 2, 4], [18, 22, 2, 2, 6], [27, 0, 2, 2, 4], [-3, -27, 2, 2, 5], [-46, -4, 2, 3, 4], [-40, 26, 2, 2, 6], [-22, 44, 2, 2, 4], [6, 48, 3, 2, 5], [33, 38, 2, 2, 5], [48, 14, 2, 2, 5], [50, -14, 2, 2, 3], [-34, -36, 2, 2, 6], [-10, -50, 3, 2, 3]];
const PAINTS = [[0xe8762e, 0xf2b01e, 0xffd9a0], [0x2f8fd0, 0x7ac8f0, 0xcfe8ff], [0xe0479a, 0xff9ac8, 0xffd6ea], [0x2fb8b0, 0x8fe0c8, 0xd6fff4], [0x7a4fd0, 0xb79af0, 0xe6dcff], [0x5cb85c, 0xb8e05c, 0xecffd0]];
const MIDDLE = 5.4; // the crane stands in the middle

export class BoxCity extends Part {
  readonly mini = new Mini(); readonly p = V(); vy = 0; yaw = 0; private speed = 0; private vel = V(); private stepK = 0; driving = false; private body2: InstanceType<R['RigidBody']>; private feet: any;
  readonly boxes: Bx[] = []; readonly towers: Tower[] = []; private kinds: { m: THREE.InstancedMesh; l: THREE.InstancedMesh; n: number }[] = []; private dirty = true; private drones!: { m: THREE.InstancedMesh; l: THREE.InstancedMesh };
  /** the gloves in the air: where, how far, coming back */
  private punch = [0, 1].map(() => ({ on: false, p: V(), d: V(), far: 0, back: false, hit: 0 })); private hand = 0; private fireWas = false; private pushWas = false; private cool = 0; private flames: THREE.Mesh[] = [];
  private crane = new THREE.Group(); private ring!: THREE.Mesh; private ringT = 9; private pixel!: { g: THREE.Group; face: THREE.CanvasTexture; c: HTMLCanvasElement; p: THREE.Vector3; mood: string }; private signs: { m: THREE.Mesh; c: HTMLCanvasElement; t: THREE.CanvasTexture }[] = [];
  // the game
  game: null | { left: number; solved: number; pts: number; rights: number; asked: number; q: GateQ | null; qT: number; wait: number; tries: number; t0: number; done: boolean } = null;
  zilla: null | { p: THREE.Vector3; yaw: number; t: number; hits: number; all: number; phase: 'rise' | 'fight' | 'fall'; stomp: number; giggle: number } = null; private ears: THREE.Group;
  busy = false; smashed = 0;

  constructor(scene: THREE.Scene, R1: R, world: World, k: RoboTools) {
    super(scene, R1, world, k, 'box city'); this.gear(BOX, boxIsle, 0xffe2c8, ORANGE, 0x7a4fd0, 0xffc26a); this.site(); this.makeDrones(); this.makeBoxes(); this.makePixel();
    const s = SPANS[0], x = s.x1 + s.dx * 16 - s.dz * 13, z = s.z1 + s.dz * 16 + s.dx * 13; this.p.set(x, Y, z); this.home.set(x, Y, z); this.yaw = this.homeYaw = Math.atan2(-s.dx, -s.dz) - 0.5; this.g.add(this.mini.g); this.mini.g.position.copy(this.p); this.mini.g.rotation.y = this.yaw;
    this.body2 = world.createRigidBody(R1.RigidBodyDesc.fixed().setTranslation(x, Y, z)); this.feet = world.createCollider(R1.ColliderDesc.cuboid(2.1, 4.6, 1.7).setTranslation(0, 4.6, 0), this.body2); this.turnBody();
    { const k2 = new Kit(); for (let i = 0; i < 4; i++) k2.cone(0.62 - i * 0.1, 1.5 + i * 0.5, [0xff6a1a, 0xffa22a, 0xffd84a, 0xfff6c0][i], 0, -0.9 - i * 0.05, 0, { rx: PI }, 14); const geo = k2.geo(); for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(geo, botGlow); m.visible = false; m.userData.noHide = true; this.g.add(m); this.flames.push(m); } }
    // BOXZILLA's ears, eyes and mouth: they sit on top of the boxes
    { const e = this.ears = new THREE.Group(), q = new Kit(), l = new Kit(); for (const d of [-1, 1]) { l.ball(1.15, 0xffffff, d * 1.75, 0.5, 3.3, { sz: 0.4 }); q.ball(0.55, INK, d * 1.6, 0.4, 3.72, { sz: 0.4 }).add(rbox(2.2, 0.5, 0.5, 0.2), DARK, d * 1.8, 2.0, 3.4, { rz: -d * 0.22 }).cone(0.9, 2.4, RED, d * 2.3, 4.3, 0, { rz: -d * 0.25 }, 5); } q.add(rbox(4.2, 1.5, 0.4, 0.3), INK, 0, -1.6, 3.3); for (let i = 0; i < 5; i++) q.add(rbox(0.62, 0.62, 0.3, 0.1), 0xffffff, -1.5 + i * 0.75, -1.2, 3.5).add(rbox(0.62, 0.5, 0.3, 0.1), 0xffffff, -1.1 + i * 0.7, -2.05, 3.5); this.put(q, l, e); e.visible = false; this.g.add(e); }
    this.g.traverse((o) => { o.userData.noCollide = true; });
  }
  /** the gate at the bridge; it ducks into the ground while MINI walks about, so it is never in the way of the camera */ private gate = new THREE.Group(); private duck = 0; /** where MINI turns to when the child has just climbed in */ private spin: number | null = null;
  private home = V(); private homeYaw = 0;
  private turnBody() { this.body2.setTranslation({ x: this.p.x, y: this.p.y, z: this.p.z }, true); this.body2.setRotation({ x: 0, y: Math.sin(this.yaw / 2), z: 0, w: Math.cos(this.yaw / 2) }, true); }

  // ---------- what stands still ----------
  private site() {
    // a crane in the middle that turns with a box on its hook, roads as rings, a gate at the bridge, lamps
    const k = new Kit(), L = new Kit(); k.cyl(4.2, 4.8, 0.8, DARK, CX, Y + 0.4, CZ, {}, 36).cyl(3.6, 3.6, 0.3, GOLD, CX, Y + 0.9, CZ, {}, 36); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(0.4, 26, 0.4, GOLD, CX + a * 1.3, Y + 13, CZ + b * 1.3); for (let i = 0; i < 12; i++) for (let f = 0; f < 4; f++) { const a = f * PI / 2; k.box(3.3, 0.16, 0.16, 0xe0a010, CX + Math.sin(a) * 1.3, Y + 1.9 + i * 2.1, CZ + Math.cos(a) * 1.3, { ry: a, rz: (i % 2 ? 1 : -1) * 0.62 }); } this.round(CX, Y + 0.6, CZ, 0.6, 4.6); this.solid(CX, Y + 13, CZ, 1.6, 13, 1.6);
    { const q = new Kit(), l = new Kit(); q.add(rbox(3.4, 1.4, 3.4, 0.4), ORANGE, 0, 0.6, 0).add(rbox(2.6, 2.4, 2.8, 0.5), TEAL, 0, 2.3, 1.4).box(0.5, 0.5, 34, GOLD, 0, 3.8, 13).box(0.5, 0.5, 12, GOLD, 0, 3.8, -8).add(rbox(2.6, 2.2, 2.6, 0.3), DARK, 0, 2.9, -13); for (let i = 0; i < 15; i++) q.box(0.18, 0.18, 2.6, 0xe0a010, 0, 4.5, -3 + i * 2.3, { rx: i % 2 ? 0.7 : -0.7 }); q.box(0.3, 0.3, 32, GOLD, 0, 5.2, 13).cyl(0.06, 0.06, 9, DARK, 0, -0.6, 27, {}, 6).add(rbox(S, S, S, 0.2), PINK, 0, -6.2, 27).box(S + 0.06, 0.2, S + 0.06, 0xffd6ea, 0, -6.2, 27); l.ball(0.4, 0xff5d73, 0, 5.8, 29.6).ball(0.4, 0xff5d73, 0, 5.8, -13).add(rbox(1.6, 0.9, 0.1, 0.05), 0x9fe8ff, 0, 2.6, 2.83); for (const d of [-1, 1]) l.ball(0.2, 0xffffff, d * 0.5, -5.9, 28.1, { sz: 0.4 }); this.put(q, l, this.crane); this.crane.position.set(CX, Y + 26, CZ); this.g.add(this.crane); }
    const s = SPANS[0], ry = s.yaw, gx = s.x1 + s.dx * 5, gz = s.z1 + s.dz * 5, gk = new Kit(), gl = new Kit(), G = (u: number, y: number, c: THREE.BufferGeometry, col: number, w = 0) => gk.add(c, col, s.dz * u + s.dx * w, y, -s.dx * u + s.dz * w, { ry }); this.gate.position.set(gx, Y, gz); this.g.add(this.gate);
    for (const d of [-1, 1]) { for (let i = 0; i < 4; i++) { G(d * 6.2, 1 + i * 2, rbox(2, 2, 2, 0.22), PAINTS[(i + (d > 0 ? 2 : 0)) % 6][0]); G(d * 6.2, 1 + i * 2, rbox(2.08, 0.24, 2.08, 0.1), 0xf6efe0); } this.solid(gx + s.dz * d * 6.2, Y + 4, gz - s.dx * d * 6.2, 1, 4, 1, ry, true); } G(0, 9, rbox(14.8, 2.2, 2.2, 0.3), VIOLET); G(0, 10.9, rbox(2.2, 2.2, 2.2, 0.3), GOLD); { const f = (u: number, y: number, r: number, c: number, sz: number) => gl.add(new THREE.SphereGeometry(r, 14, 10), c, s.dz * u - s.dx * 1.12, y, -s.dx * u - s.dz * 1.12, { ry, sz }); f(0.45, 11.2, 0.26, 0xffffff, 0.3); f(-0.45, 11.2, 0.26, 0xffffff, 0.3); f(0, 10.5, 0.2, 0xff5d73, 0.3); }
    for (const [side, text] of [[-1, 'BOX CITY'], [1, 'BYE BYE, BOXES!']] as const) { const b = board(text, '#3a2a6a', '#ffc928', 9.6, 1.7); b.position.set(s.dx * side * 1.12, 9, s.dz * side * 1.12); b.rotation.y = side < 0 ? ry + PI : ry; this.gate.add(b); } this.put(gk, gl, this.gate);
    // low walls of small boxes and lamps round the edge
    for (let i = 0; i < 21; i++) { const a = (i / 21) * TAU + 0.1, r = coast(BOX, a) - 16; const x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (Math.hypot(x - gx, z - gz) < 12) continue; for (let j = 0; j < 3; j++) { const q = rr(0.7, 1.2), y = j === 2 ? 1.5 : q / 2, o = j === 2 ? 0 : (j - 0.5) * 1.5; k.add(rbox(q, q, q, 0.12), pick(PAINTS)[j], x - Math.sin(a) * o, Y + y, z + Math.cos(a) * o, { ry: -a + rr(-0.3, 0.3) }); } }
    this.put(k, L);
    // the dock where MINI sleeps
    { const q = new Kit(), l = new Kit(), dx = s.x1 + s.dx * 16 - s.dz * 13, dz = s.z1 + s.dz * 16 + s.dx * 13; q.cyl(4.6, 5, 0.26, DARK, dx, Y + 0.12, dz, {}, 40).cyl(3.9, 3.9, 0.08, ORANGE, dx, Y + 0.27, dz, {}, 40); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; l.ball(0.16, i % 2 ? 0x7af2ff : 0xffe14d, dx + Math.cos(a) * 4.5, Y + 0.32, dz + Math.sin(a) * 4.5); } this.put(q, l); this.round(dx, Y + 0.1, dz, 0.12, 4.8); }
    { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 56).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.position.y = Y + 0.2; m.userData.noHide = true; this.g.add(m); this.ring = m; }
  }
  private makeBoxes() {
    // three kinds of boxes: with a window, with a face, with a door; painted per box. There are hundreds of them, so their corners are as simple as the eye lets them be
    const crate = (w: number, h: number, d: number, r: number, fine = 1) => new RoundedBoxGeometry(w, h, d, fine, r);
    const frame = (k: Kit) => { k.add(crate(S, S, S, 0.16, 2), 0xffffff, 0, 0, 0); for (const y of [-1, 1]) k.add(crate(S + 0.07, 0.2, S + 0.07, 0.08), 0xcfd4e2, 0, y * (H - 0.16), 0); return k; }, sides = (f: (ry: number, sx: number, sz: number, i: number) => void) => { for (let i = 0; i < 4; i++) { const a = i * PI / 2; f(a, Math.sin(a), Math.cos(a), i); } };
    const make = (n: number) => { const k = frame(new Kit()), L = new Kit(); sides((ry, x, z, i) => { const o = (g: THREE.BufferGeometry, c: number, u: number, y: number, out: number, to = k, p: object = {}) => to.add(g, c, x * (H + out) + z * u, y, z * (H + out) - x * u, { ry, ...p });
      if (n === 1 && i % 2 === 0) { for (const d of [-1, 1]) { o(new THREE.SphereGeometry(0.27, 12, 8), 0xffffff, d * 0.42, 0.24, 0, k, { sz: 0.4 }); o(new THREE.SphereGeometry(0.13, 8, 6), INK, d * 0.38, 0.22, 0.09, k, { sz: 0.4 }); } o(new THREE.TorusGeometry(0.34, 0.07, 6, 18, PI).rotateZ(PI), INK, 0, -0.16, 0.02); }
      else if (n === 2 && i % 2 === 0) { o(crate(0.8, 1.3, 0.12, 0.05), INK, 0, -0.3, 0); o(crate(0.62, 1.12, 0.12, 0.05), 0xd9a05a, 0, -0.33, 0.03); o(new THREE.SphereGeometry(0.06, 8, 6), GOLD, 0.2, -0.35, 0.12); o(crate(1.2, 0.16, 0.5, 0.06), 0xf6efe0, 0, 0.5, 0.2); }
      else { o(crate(1.3, 1.1, 0.1, 0.05), INK, 0, 0.02, 0); for (const u of [-0.3, 0.3]) for (const y of [-0.22, 0.26]) o(crate(0.5, 0.4, 0.1, 0.04), [0xffe9a0, 0x9fe8ff, 0xffc9e4][(i + n) % 3], u, y, 0.03, L); } }); return { k: k.geo(), l: L.empty ? new THREE.BufferGeometry() : L.geo() }; };
    const list: Bx[] = this.boxes; PLAN.forEach(([x, z, n, m, h], ti) => { const T: Tower = { x: CX + x, z: CZ + z, n, m, h, bx: [], col: null, quiet: 9, top: h, sign: -1, r: Math.hypot(n, m) * H, boing: 0, solid: true }; this.towers.push(T); T.col = this.solid(T.x, Y + h * H, T.z, n * H, h * H, m * H); void ti;
      for (let y = 0; y < h; y++) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const hx = T.x + (i - (n - 1) / 2) * S, hz = T.z + (j - (m - 1) / 2) * S, hy = Y + H + y * S; const b: Bx = { hx, hy, hz, p: V(hx, hy, hz), v: V(), q: new THREE.Quaternion(), w: V(), s: 0, t: 0, T, under: y ? T.bx[T.bx.length - n * m] : null, kind: y === 0 ? 2 : rnd() < 0.3 ? 1 : 0, slot: 0, from: V(), zi: -1 }; T.bx.push(b); list.push(b); } });
    for (let n = 0; n < 3; n++) { const mine = list.filter((b) => b.kind === n), g = make(n), c = new THREE.Color(); mine.forEach((b, i) => { b.slot = i; }); const m = this.crowd(g.k, mine.length), l = this.crowd(g.l, mine.length, botGlow, false); mine.forEach((b) => { const P = PAINTS[this.towers.indexOf(b.T) % 6]; m.setColorAt(b.slot, c.setHex(P[(Math.round((b.hy - Y) / S - 0.5) + Math.round((b.hx + b.hz) / S)) % 2])); }); for (const q of [m, l]) { q.boundingSphere = new THREE.Sphere(V(CX, Y + 20, CZ), 170); q.frustumCulled = true; } /* wherever they fly, they stay in here */ this.kinds.push({ m, l, n: mine.length }); }
    this.draw();
  }
  private makeDrones() { const k = new Kit(), L = new Kit(); k.ball(0.5, BLUE, 0, 0, 0, { sy: 0.7 }).add(rbox(0.6, 0.34, 0.1, 0.04), INK, 0, 0, 0.44); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(0.04, 0.04, 0.8, STEEL, a * 0.5, 0.1, b * 0.5, { rx: b * 0.9, rz: -a * 0.9 }, 6).cyl(0.42, 0.42, 0.03, 0xe6ebf5, a * 0.85, 0.4, b * 0.85, {}, 16); for (const d of [-1, 1]) { L.ball(0.09, 0x7af2ff, d * 0.16, 0.03, 0.5, { sz: 0.4 }); k.cyl(0.03, 0.03, 0.9, DARK, d * 0.4, -0.55, 0, {}, 6); } this.drones = { m: this.crowd(k.geo(), 40), l: this.crowd(L.geo(), 40, botGlow, false) }; this.drones.m.count = this.drones.l.count = 0; }
  private makePixel() {
    const g = new THREE.Group(), k = new Kit(), c = document.createElement('canvas'); c.width = 192; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; k.add(rbox(3.2, 2.2, 0.7, 0.3), VIOLET, 0, 0, 0); for (const d of [-1, 1]) k.cyl(0.06, 0.06, 0.8, DARK, d * 1.2, 1.4, 0).cyl(0.75, 0.75, 0.05, 0xe6ebf5, d * 1.2, 1.8, 0, {}, 20).ball(0.14, GOLD, d * 1.2, 1.86, 0); this.put(k, null, g);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.8), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); scr.position.z = 0.37; g.add(scr); this.g.add(g); this.pixel = { g, face: t, c, p: this.p.clone().add(V(0, 12, 0)), mood: '' }; g.position.copy(this.p).setY(Y + 12); this.face('happy');
    for (let i = 0; i < 3; i++) { const q = document.createElement('canvas'); q.width = 320; q.height = 200; const u = new THREE.CanvasTexture(q); u.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshBasicMaterial({ map: u, toneMapped: false, transparent: true, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 5; this.g.add(m); this.signs.push({ m, c: q, t: u }); }
  }
  private face(m: string) { const P = this.pixel; if (P.mood === m) return; P.mood = m; const x = P.c.getContext('2d')!; x.fillStyle = '#1c2136'; x.fillRect(0, 0, 192, 128); x.fillStyle = x.strokeStyle = m === 'no' ? '#ff9a3c' : m === 'yes' ? '#7affa8' : '#7af2ff'; x.lineWidth = 9; x.lineCap = 'round'; for (const d of [-1, 1]) { x.beginPath(); if (m === 'yes') { x.arc(96 + d * 40, 56, 16, PI, TAU); x.stroke(); } else { x.ellipse(96 + d * 40, 48, 12, m === 'wow' ? 22 : 16, 0, 0, 7); x.fill(); } } x.beginPath(); if (m === 'wow') { x.arc(96, 94, 14, 0, 7); x.fill(); } else if (m === 'no') { x.moveTo(74, 94); x.lineTo(86, 88); x.lineTo(98, 96); x.lineTo(112, 88); x.stroke(); } else { x.arc(96, 78, 26, 0.3, PI - 0.3); x.stroke(); } P.face.needsUpdate = true; }

  // ---------- the boxes in the air ----------
  private kickBox(b: Bx, vx: number, vy: number, vz: number, spin = 5) { if (b.s === 4) b.zi = -1; if (b.s === 0 || b.s === 3 || b.s === 4) { this.smashed++; if (this.game && b.s !== 4) this.game.pts++; } b.s = 1; b.t = 0; b.v.set(vx, vy, vz); b.w.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar(spin); b.T.quiet = 0; this.dirty = true; }
  /** knock every box near here away from a point */
  private blast(at: THREE.Vector3, r: number, power: number, dir: THREE.Vector3 | null = null) {
    let n = 0; for (const T of this.towers) { if (!this.zilla && Math.hypot(T.x - at.x, T.z - at.z) > r + T.r + 26) continue; const near = Math.hypot(T.x - at.x, T.z - at.z) < r + T.r; if (near && T.sign >= 0 && this.game?.q && T.bx.some((b) => b.s === 0 && b.p.distanceToSquared(at) < (r + 1) ** 2)) { this.answer(T); return 1; }
      for (const b of T.bx) { const dx = b.p.x - at.x, dy = b.p.y - at.y, dz = b.p.z - at.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > r + 0.7 || (b.s === 1 && b.t < 0.15)) continue; const k = power * (1.1 - d / (r + 1.4)) * rr(0.7, 1.15), i = 1 / Math.max(0.6, d); if (b.s === 4 && this.zilla) { if (this.zilla.phase !== 'fight') continue; } this.kickBox(b, dx * i * k * 0.6 + (dir ? dir.x * power * 0.9 : 0), Math.abs(dy) * i * k * 0.4 + rr(3, 8), dz * i * k * 0.6 + (dir ? dir.z * power * 0.9 : 0), 6); n++; } }
    return n;
  }
  private dq = new THREE.Quaternion(); private ax = V();
  private fly(dt: number) {
    const G = 24; let any = false;
    for (const T of this.towers) { T.quiet += dt; if (T.boing > 0) { T.boing = Math.max(0, T.boing - dt); any = true; }
      let whole = true; const clear = T.quiet > 5.5 && !this.zilla && Math.hypot(T.x - this.p.x, T.z - this.p.z) > (this.driving ? 8 : 0) + T.r + 1;
      for (const b of T.bx) {
        if (b.s === 0) { if (b.under && b.under.s !== 0) { b.t += dt; if (b.t > 0.07 && b.under.s !== 3) this.kickBox(b, b.under.v.x * 0.25, 0.5, b.under.v.z * 0.25, 1.6); } else b.t = 0; continue; }
        whole = false; if (b.s === 4) { any = true; continue; } any = true;
        if (b.s === 1) {
          b.t += dt; b.v.y -= G * dt; b.p.addScaledVector(b.v, dt); const w = b.w.length(); if (w > 0.01) { this.ax.copy(b.w).divideScalar(w); b.q.premultiply(this.dq.setFromAxisAngle(this.ax, w * dt)); }
          const out = Math.hypot(b.p.x - CX, b.p.z - CZ) > BOX.r - 4, fl = out ? -1.6 : Y + H * 1.04; if (b.p.y < fl) { b.p.y = fl; const hard = -b.v.y; b.v.y = hard > 3 ? hard * 0.34 : 0; b.v.x *= 0.72; b.v.z *= 0.72; b.w.multiplyScalar(0.6); if (hard > 9 && this.near < 90 && Math.random() < 0.25) this.k.fx.dust(b.p, 0.6, out ? 0xffffff : 0xd9cdb8); if (Math.hypot(b.v.x, b.v.z) < 0.7 && hard < 4) { b.s = 2; b.t = 0; b.from.copy(b.p); } }
          // one box knocks the next
          if (b.t > 0.04 && b.t < 1.4 && Math.hypot(b.v.x, b.v.z) > 6) for (const U of this.towers) { if (U.sign >= 0 || Math.abs(U.x - b.p.x) > U.r + S || Math.abs(U.z - b.p.z) > U.r + S || b.p.y > Y + U.h * S + H) continue; for (const c of U.bx) if (c.s === 0 && c.p.distanceToSquared(b.p) < 3.4) { this.kickBox(c, b.v.x * 0.55, 2.5, b.v.z * 0.55, 4); b.v.multiplyScalar(0.62); break; } }
        } else if (b.s === 2) { // settle flat, then wait for a drone
          const y = Math.round(this.e.setFromQuaternion(b.q, 'YXZ').y / (PI / 2)) * (PI / 2); b.q.slerp(this.dq.setFromAxisAngle(this.ax.set(0, 1, 0), y), Math.min(1, dt * 9)); b.p.y = b.p.y < Y - 1 ? -1.35 + Math.sin(this.t * 2 + b.hx) * 0.15 : Y + H; b.t += dt; if (clear && b.t > 1 && (!b.under || b.under.s === 0) && Math.random() < dt * 5) { b.s = 3; b.t = 0; b.from.copy(b.p); }
        } else if (b.s === 3) { b.t = Math.min(1, b.t + dt / 1.5); const e = b.t * b.t * (3 - 2 * b.t); b.p.set(b.from.x + (b.hx - b.from.x) * e, b.from.y + (b.hy - b.from.y) * e + Math.sin(PI * b.t) * (4 + b.hy * 0.15), b.from.z + (b.hz - b.from.z) * e); b.q.slerp(this.dq.identity(), Math.min(1, dt * 4)); if (b.t >= 1) { b.s = 0; b.t = 0; b.p.set(b.hx, b.hy, b.hz); b.q.identity(); b.v.set(0, 0, 0); if (this.near < 60) this.k.fx.dust(b.p, 0.3); } }
      }
      // the wall you bump into is only there while the tower is whole
      if (whole !== T.solid) { const P = this.k.player.position; if (!whole || this.driving || Math.hypot(P.x - T.x, P.z - T.z) > T.r + 1) { T.solid = whole; T.col.setEnabled(whole); } }
    }
    if (any) this.dirty = true;
  }
  private draw() {
    let d = 0; for (const b of this.boxes) { const K = this.kinds[b.kind]; let y = b.p.y, sx = 1, sy = 1; if (b.T.boing > 0 && b.s === 0) { const h = (b.hy - Y) / S, w = Math.sin(b.T.boing * 17) * b.T.boing; sy = 1 + w * 0.32; sx = 1 - w * 0.2; y = Y + (b.hy - Y) * sy; this.b.set(sx, sy, sx); this.m4.compose(this.a.set(b.p.x + Math.sin(b.T.boing * 11) * b.T.boing * h * 0.16, y, b.p.z), b.q, this.b); } else this.m4.compose(b.p, b.q, this.one); K.m.setMatrixAt(b.slot, this.m4); K.l.setMatrixAt(b.slot, this.m4);
      if (b.s === 3 && d < 40) { this.m4.compose(this.a.set(b.p.x, b.p.y + H + 1.0, b.p.z), this.q.setFromAxisAngle(this.ax.set(0, 1, 0), Math.atan2(b.hx - b.from.x, b.hz - b.from.z)), this.one); this.drones.m.setMatrixAt(d, this.m4); this.drones.l.setMatrixAt(d++, this.m4); } }
    for (const K of this.kinds) K.m.instanceMatrix.needsUpdate = K.l.instanceMatrix.needsUpdate = true; this.drones.m.count = this.drones.l.count = d; this.drones.m.instanceMatrix.needsUpdate = this.drones.l.instanceMatrix.needsUpdate = true; this.dirty = false;
  }

  // ---------- climbing in, driving, getting out ----------
  climb() {
    if (this.busy || this.driving) return; const M = this.mini; this.busy = true; M.mood = 'wow'; this.k.sp.burst(this.a.copy(this.p).setY(this.p.y + 9), 30, [0xffe14d, 0x7af2ff], 4, 0.1); say('Hello! I am Mini! I am the smallest in my family. Hop in!', monsterVoice(41, 1.5));
    M.seat(this.b); this.k.player.act = { emo: 'happy', cheer: 0.6 }; this.k.S.hold = this.k.player && this.hop(this.b.clone(), this.yaw, 1.15, 5, () => { this.begin(); return this.hold; });
  }
  private levers = (kid: any) => { for (let i = 0; i < 2; i++) { const r = Math.max(this.mini.reach[1 - i], this.punch[1 - i].on ? 1 : 0); kid.arms[i].rotation.set(-0.95 - r * 0.6, 0, 0); kid.elbows[i].rotation.set(-0.35 * (1 - r), 0, 0); } };
  private begin() { this.driving = true; this.busy = false; this.mini.mood = 'happy'; this.feet.setEnabled(false); this.k.player.act = { emo: 'happy' }; this.k.player.arms = this.levers; for (const T of this.towers) thin.add(T.col.handle); this.k.cam.yaw = this.yaw + PI; this.k.cam.manualT = 0; this.spin = Math.atan2(CX - this.p.x, CZ - this.p.z); void this.offerGame(); }
  private async offerGame() { const n = await this.talk('📦', 'PIXEL', '#7a4fd0', 'You are 9 meters tall now! Shall we play the SMASH GAME? Find the right tower and knock it down!', ['SMASH GAME!', 'Just stomp around']); if (this.driving && n === 0) this.startGame(); }
  readonly hold = { /** no button over the game: Esc and ○ always work */ get verb() { return topCard.on ? '' : 'Climb out'; }, how: 'mini', lift: 10.6, off: () => this.leave(), step: (dt: number, x: number, y: number, push: boolean, fire = false) => { this.drive(dt, x, y, push, fire); return true; }, view: () => ({ p: this.b.copy(this.p).setY(this.p.y + 5.2), h: this.yaw, v: Math.abs(this.speed), far: this.zilla ? 22 : 13 }) };
  leave() {
    if (!this.driving) return; this.driving = false; this.stopGame(false); const P = this.k.player, s = Math.sin(this.yaw), c = Math.cos(this.yaw); P.arms = null; P.act = null; P.carry = null; for (const T of this.towers) thin.delete(T.col.handle); this.speed = 0; this.mini.mood = 'sleep'; this.p.y = Y; this.turnBody(); this.feet.setEnabled(true);
    let x = this.p.x + s * 4.2, z = this.p.z + c * 4.2; if (Math.hypot(x - CX, z - CZ) > BOX.r - 14) { x = this.p.x - s * 4.2; z = this.p.z - c * 4.2; } P.teleport(this.p.x, this.p.y + 7.8, this.p.z, this.yaw); this.hop(V(x, Y + 0.05, z), this.yaw, 0.8, 2.2, () => null); say('Bye bye! Mind the boxes!', monsterVoice(41, 1.5));
  }
  private drive(dt: number, x: number, y: number, push: boolean, fire: boolean) {
    if (this.zilla?.phase === 'rise') { x = y = 0; push = fire = false; }
    const M = this.mini, cy = this.k.cam.yaw, fx = -Math.sin(cy) * y + Math.cos(cy) * x, fz = -Math.cos(cy) * y - Math.sin(cy) * x, am = Math.min(1, Math.hypot(fx, fz)); let turn = 0;
    if (this.spin !== null) { const d = wrap(this.spin - this.yaw); if (am > 0.12 || Math.abs(d) < 0.03) this.spin = null; else { turn = clamp(d * 3, -2.6, 2.6); this.yaw = wrap(this.yaw + turn * dt); this.k.cam.yaw = this.yaw + PI; this.k.cam.manualT = 0; } }
    else if (am <= 0.12 && this.zilla?.phase === 'fight') { turn = clamp(wrap(Math.atan2(this.zilla.p.x - this.p.x, this.zilla.p.z - this.p.z) - this.yaw) * 3, -2.4, 2.4); this.yaw = wrap(this.yaw + turn * dt); }
    if (am > 0.12) { const d = wrap(Math.atan2(fx, fz) - this.yaw); turn = clamp(d * 5, -3.4, 3.4); this.yaw = wrap(this.yaw + turn * dt); this.speed += (am * 11.5 * Math.max(0.2, Math.cos(d)) - this.speed) * Math.min(1, dt * 3.4); } else this.speed += (0 - this.speed) * Math.min(1, dt * 5);
    const air = this.p.y > Y + 0.01; if (push && !this.pushWas && !air) { this.vy = 15; this.p.y += 0.02; M.squash = 0.35; } this.pushWas = push;
    if (air || this.vy > 0) { this.vy -= 30 * dt; this.p.y += this.vy * dt; if (this.p.y <= Y) { this.p.y = Y; this.vy = 0; this.land(); } }
    this.vel.lerp(this.a.set(0, 0, 0), Math.min(1, dt * 3)); this.p.x += (Math.sin(this.yaw) * this.speed + this.vel.x) * dt; this.p.z += (Math.cos(this.yaw) * this.speed + this.vel.z) * dt;
    { const dx = this.p.x - CX, dz = this.p.z - CZ, r = Math.hypot(dx, dz), hi = coast(BOX, Math.atan2(dz, dx)) - 15.5, lo = MIDDLE + 1.6; const w = r > hi ? hi / r : r < lo && r > 0.01 ? lo / r : 1; if (w !== 1) { this.p.x = CX + dx * w; this.p.z = CZ + dz * w; } }
    const go = Math.min(1, Math.abs(this.speed) / 8), was = Math.floor(M.phase / PI); M.phase += this.speed * dt * 0.62; if (!air && go > 0.25 && Math.floor(M.phase / PI) !== was) { this.k.cam.kick(0.05 + go * 0.05, 0.22); this.k.fx.dust(this.a.set(this.p.x + Math.sin(this.yaw) * 1.5, Y, this.p.z + Math.cos(this.yaw) * 1.5), 1.1); }
    // walking through a tower: everything flies
    if (go > 0.12 || air) { let n = 0; for (const T of this.towers) { if (Math.hypot(T.x - this.p.x, T.z - this.p.z) > T.r + 3.2) continue; const v = 4 + Math.abs(this.speed) * 0.8, s = Math.sin(this.yaw), c = Math.cos(this.yaw); for (const b of T.bx) { if (b.s !== 0 && b.s !== 2) continue; const dx = b.p.x - this.p.x, dz = b.p.z - this.p.z; if (dx * dx + dz * dz > 7.8 || b.p.y > this.p.y + 9.4 || b.p.y < this.p.y - 1) continue; if (T.sign >= 0 && this.game?.q && b.s === 0) { this.answer(T); break; } if (b.s === 2) { b.v.set(s * v, 2.5, c * v); b.w.set(c * 3, 0, -s * 3); b.s = 1; b.t = 0; continue; } this.kickBox(b, s * v + dx * 1.6, rr(1, 5), c * v + dz * 1.6, 4); n++; } } if (n > 2) this.k.cam.kick(0.12, 0.3); }
    // rocket punch
    this.cool = Math.max(0, this.cool - dt); if (fire && this.cool <= 0 && (!this.fireWas || this.cool <= 0)) this.shoot(); this.fireWas = fire; M.pose(dt, this.t, go, air, turn); this.gloves(dt);
    M.g.position.copy(this.p); M.g.rotation.y = this.yaw; M.g.updateMatrixWorld(true); M.seat(this.a); this.k.player.carry = { x: this.a.x, y: this.a.y, z: this.a.z, facing: this.yaw };
    this.play(dt);
  }
  private land() { this.mini.squash = 1; this.k.cam.kick(0.28, 0.5); this.ringT = 0; this.ring.position.set(this.p.x, Y + 0.25, this.p.z); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; this.k.fx.dust(this.a.set(this.p.x + Math.cos(a) * 3.4, Y, this.p.z + Math.sin(a) * 3.4), 1.6); }
    for (const T of this.towers) { const d = Math.hypot(T.x - this.p.x, T.z - this.p.z); if (d > 15 + T.r) continue; if (T.sign >= 0 && this.game?.q) { if (d < 8 + T.r) { this.answer(T); } continue; } for (const b of T.bx) { if (b.s !== 0 && b.s !== 2) continue; const dx = b.p.x - this.p.x, dz = b.p.z - this.p.z, r = Math.hypot(dx, dz); if (r < 15) this.kickBox(b, (dx / Math.max(1, r)) * (15 - r) * 0.7, 5 + (15 - r) * 0.8, (dz / Math.max(1, r)) * (15 - r) * 0.7, 3); } } if (this.zilla?.phase === 'fight' && Math.hypot(this.zilla.p.x - this.p.x, this.zilla.p.z - this.p.z) < 16) this.tickle(this.a.set(this.zilla.p.x, Y + 2, this.zilla.p.z)); }
  /** the next glove flies off, straight at the nearest thing in front */
  private shoot() {
    const i = this.hand, P = this.punch[i]; if (P.on) return; this.hand = 1 - i; this.cool = 0.34; const s = this.p; let best = 99, tx = Math.sin(this.yaw), tz = Math.cos(this.yaw), ty = 0.02; const try1 = (x: number, y: number, z: number) => { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), off = Math.abs(wrap(Math.atan2(dx, dz) - this.yaw)); if (d > 34 || off > (this.zilla ? 1.4 : 0.62)) return; const w = d + off * 26; if (w < best) { best = w; tx = dx / d; tz = dz / d; ty = clamp((y - (s.y + 5)) / d, -0.4, 0.5); } };
    if (this.zilla) try1(this.zilla.p.x, Y + 9 + rr(-3, 5), this.zilla.p.z); else for (const T of this.towers) { const n = T.bx.filter((b) => b.s === 0); if (n.length) try1(T.x, Math.min(Y + 5.5, Math.max(...n.map((b) => b.hy)) - 0.4), T.z); }
    this.mini.glove(i, P.p); P.d.set(tx, ty, tz).normalize(); P.on = true; P.back = false; P.far = 0; P.hit = 0; this.k.cam.kick(0.07, 0.2); this.mini.reach[i] = 1; this.flames[i].visible = true;
  }
  private gloves(dt: number) {
    for (let i = 0; i < 2; i++) { const P = this.punch[i], f = this.mini.fists[i]; if (!P.on) { this.mini.reach[i] = Math.max(0, this.mini.reach[i] - dt * 4); f.position.set(0, -1.75, 0); f.quaternion.identity(); f.visible = true; continue; }
      if (!P.back) { const st = 62 * dt; P.p.addScaledVector(P.d, st); P.far += st; const n = this.blast(P.p, 2.5, 17, P.d); if (n) { P.hit += n; this.k.sp.burst(P.p, 12, [0xffffff, 0xffe14d], 5, 0.12, -6); this.k.cam.kick(0.16, 0.25); } if (this.zilla?.phase === 'fight' && P.p.distanceTo(this.a.set(this.zilla.p.x, clamp(P.p.y, Y, Y + 19), this.zilla.p.z)) < 6) { this.tickle(P.p); P.back = true; } if (P.far > 34 || P.hit > 12) P.back = true; }
      else { this.mini.glove(i, this.a); f.visible = true; const home = this.arm(i, this.a), d = home.distanceTo(P.p), st = 58 * dt; if (d <= st + 0.3) { P.on = false; this.flames[i].visible = false; this.mini.squash = Math.max(this.mini.squash, 0.18); continue; } P.p.addScaledVector(this.b.copy(home).sub(P.p).normalize(), st); }
      // draw the glove where it flies: its group hangs on the arm, so turn the world's place into the arm's
      const el = f.parent!; el.updateWorldMatrix(true, false); f.position.copy(el.worldToLocal(this.a.copy(P.p))); el.getWorldQuaternion(this.q).invert(); f.quaternion.copy(this.q).multiply(this.dq.setFromUnitVectors(this.ax.set(0, -1, 0), P.d)); const fl = this.flames[i]; fl.position.copy(P.p).addScaledVector(P.d, P.back ? 0.2 : -0.6); fl.quaternion.setFromUnitVectors(this.ax.set(0, 1, 0), this.b.copy(P.d)); fl.scale.setScalar(0.9 + Math.sin(this.t * 60) * 0.15); }
  }
  /** where the glove belongs */ private arm(i: number, o: THREE.Vector3) { return this.mini.fists[i].parent!.localToWorld(o.set(0, -1.75, 0)); }

  // ---------- the smash game ----------
  startGame() { this.game = { left: 80, solved: 0, pts: 0, rights: 0, asked: 0, q: null, qT: 0, wait: 2.5, tries: 0, t0: 0, done: false }; this.k.title('SMASH!'); this.face('wow'); say('Ready? Smash!', monsterVoice(12, 0.9)); }
  private stopGame(_won: boolean) { this.game = null; topCard.clear(); this.unsign(); if (this.zilla) { for (const b of this.boxes) if (b.s === 4) this.kickBox(b, rr(-6, 6), rr(0, 6), rr(-6, 6)); this.zilla = null; this.ears.visible = false; } }
  private unsign() { for (const T of this.towers) T.sign = -1; for (const s of this.signs) s.m.visible = false; }
  private ask1() {
    const L = this.k.learner(), G = this.game!; if (!L) return; const full = this.towers.filter((T) => T.bx.every((b) => b.s === 0)); if (full.length < 3) { G.wait = 0.8; return; }
    // three whole towers, apart from each other, near MINI and best in front of it
    const at = (T: Tower) => Math.hypot(T.x - this.p.x, T.z - this.p.z), score = (T: Tower) => at(T) + Math.abs(wrap(Math.atan2(T.x - this.p.x, T.z - this.p.z) - this.yaw)) * 9 + (at(T) < 11 ? 40 : 0), s = [...full].sort((a, b) => score(a) - score(b)), three: Tower[] = []; for (const T of s) { if (three.every((U) => Math.hypot(U.x - T.x, U.z - T.z) > 17)) three.push(T); if (three.length === 3) break; } if (three.length < 3) { G.wait = 0.8; return; }
    G.q = gateQuestion(L); G.qT = 0; G.t0 = performance.now(); G.tries = 0; G.asked++; three.forEach((T, i) => { T.sign = i; this.paint(i, G.q!.answers[i]); const m = this.signs[i].m; m.position.set(T.x, Y + T.h * S + 4.2, T.z); m.visible = true; m.scale.setScalar(0.01); }); this.face('happy'); say(G.q.say, monsterVoice(12, 0.9));
  }
  private paint(i: number, a: { label: string; pic?: string }) { const s = this.signs[i], x = s.c.getContext('2d')!; x.clearRect(0, 0, 320, 200); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(2, 2, 316, 196, 38); x.fill(); x.fillStyle = DOOR_COLORS[i]; x.beginPath(); x.roundRect(12, 12, 296, 176, 30); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const t = a.pic ?? a.label; let f = a.pic ? 130 : 120; do { x.font = `700 ${f}px Fredoka, system-ui, sans-serif`; f -= 4; } while (x.measureText(t).width > 270 && f > 20); x.fillText(t, 160, 106); s.t.needsUpdate = true; }
  /** the right tower's number (for tests) */ get right() { return this.game?.q?.right ?? -1; }
  private answer(T: Tower) {
    const G = this.game!, q = G.q!, L = this.k.learner(); if (T.boing > 0.3) return; if (T.sign === q.right) {
      if (L) L.answer(q.a, G.tries === 0, G.tries > 0, performance.now() - G.t0); if (G.tries === 0) G.rights++; G.pts += 25; G.solved++; G.q = null; G.wait = 5; this.unsign(); this.k.sp.firework(this.a.set(T.x, Y + 12, T.z)); this.k.cam.kick(0.3, 0.5); for (const b of T.bx) this.kickBox(b, (b.p.x - T.x) * 5 + rr(-3, 3), rr(12, 24), (b.p.z - T.z) * 5 + rr(-3, 3), 9); this.mini.cheer = 1; this.face('yes'); say(pick(['Boom! That is right!', 'Smash! Yes!', 'Right tower! Kaboom!', 'Wow! Perfect smash!']), monsterVoice(12, 0.9)); return; }
    G.tries++; T.boing = 1.1; T.sign = -1; const s = this.signs.findIndex((_s, i) => q.answers[i] && this.signs[i].m.visible && Math.hypot(this.signs[i].m.position.x - T.x, this.signs[i].m.position.z - T.z) < 1); if (s >= 0) this.signs[s].m.visible = false; const d = Math.max(1, Math.hypot(this.p.x - T.x, this.p.z - T.z)); this.vel.set((this.p.x - T.x) / d * 17, 0, (this.p.z - T.z) / d * 17); this.mini.mood = 'wow'; this.face('no'); this.k.cam.kick(0.1, 0.3); say(pick(['Boing! That one is made of rubber. Try another one!', 'Boing! Not that one. Look again!']), monsterVoice(12, 0.9)); for (const P of this.punch) if (P.on) P.back = true;
  }
  private play(dt: number) {
    this.mini.cheer = Math.max(0, this.mini.cheer - dt * 0.8); if (this.mini.mood === 'wow' && Math.random() < dt) this.mini.mood = 'happy'; const G = this.game; if (!G) return; if (this.zilla) { this.fight(dt); return; }
    G.left -= dt; G.wait -= dt; if (G.q) { G.qT += dt; const c = G.q.answers.map((a, i) => `<span class="a" style="background:${DOOR_COLORS[i]};${this.signs[i].m.visible ? '' : 'opacity:.25'}">${a.pic ?? a.label}</span>`).join(''); topCard.show(`${G.q.a.q.picture ? `<span style="font-size:1.4em;vertical-align:middle">${G.q.a.q.picture}</span> ` : ''}${G.q.a.q.prompt}<br>${c}`, `⏱ ${Math.ceil(Math.max(0, G.left))} &nbsp; 📦 ${G.pts}`); } else { topCard.show(null, `⏱ ${Math.ceil(Math.max(0, G.left))} &nbsp; 📦 ${G.pts}`); if (G.wait < 0 && G.left > 6) this.ask1(); }
    if (G.left <= 0 || (G.solved >= 5 && G.wait < 1.5)) { this.unsign(); G.q = null; this.rise(); }
  }

  // ---------- BOXZILLA ----------
  private static SHAPE: [number, number, number][] = (() => { const o: [number, number, number][] = []; for (const s of [-1, 1]) for (let y = 0; y < 2; y++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) o.push([s * 1.5 + a - 0.5, y, b - 0.5]); for (let y = 2; y < 5; y++) for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) if (b !== 1 || y > 3 || a === 0 || a === 3) o.push([a - 1.5, y, b - 1]); for (let y = 5; y < 8; y++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (!(a === 1 && b === 1)) o.push([a - 1, y, b - 1]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o.push([s * (2.6 + (i > 2 ? 0.3 : 0)), 4.2 - i, i > 2 ? 0.7 : 0]); return o; })();
  private rise() {
    // it gets up to the side of MINI, so the crane in the middle never stands between them
    const w = Math.atan2(this.p.z - CZ, this.p.x - CX) + 1.35, x = CX + Math.cos(w) * 34, z = CZ + Math.sin(w) * 34; this.zilla = { p: V(x, Y, z), yaw: Math.atan2(this.p.x - x, this.p.z - z), t: 0, hits: 0, all: 9, phase: 'rise', stomp: 5, giggle: 0 }; this.spin = Math.atan2(x - this.p.x, z - this.p.z); topCard.show('BOXZILLA!', null); this.k.title('BOXZILLA!'); this.face('wow'); this.mini.mood = 'wow'; say('Oh no! The boxes are getting up! Raaah! I am Boxzilla! And I am very ticklish!', { ...monsterVoice(66, 2.4), who: 'bigbot' });
    const near = [...this.boxes].sort((a, b) => Math.hypot(a.p.x - x, a.p.z - z) - Math.hypot(b.p.x - x, b.p.z - z)); BoxCity.SHAPE.forEach((_o, i) => { const b = near[i]; b.s = 4; b.zi = i; b.t = -i * 0.012; b.from.copy(b.p); b.T.quiet = 0; }); this.ears.visible = true; this.ears.scale.setScalar(0.01);
  }
  private zPlace(i: number, o: THREE.Vector3) { const Z = this.zilla!, [a, y, b] = BoxCity.SHAPE[i], sw = Math.sin(Z.t * 2.2), arm = Math.abs(a) > 2.4, gig = Z.giggle * Math.sin(Z.t * 34) * 0.5; let u = a * S + gig + sw * 0.05 * y * y, v = y * S + H + Math.abs(Math.sin(Z.t * 2.2)) * (y > 1 ? 0.5 : 0), w = b * S; if (arm) { const L = 4.2 - y + (b ? 0.6 : 0), up = Z.stomp < 1 ? 2.6 * Math.min(1, (1 - Z.stomp) * 2) : 0.5 + sw * Math.sign(a) * 0.6; v = 4.2 * S + H - Math.cos(up) * L * S; w = Math.sin(up) * L * S; } if (y < 2) v += Math.max(0, sw * Math.sign(a)) * 1.3; const s = Math.sin(Z.yaw), c = Math.cos(Z.yaw); return o.set(Z.p.x + u * c + w * s, Z.p.y + v, Z.p.z - u * s + w * c); }
  private tickle(at: THREE.Vector3) { const Z = this.zilla; if (!Z || Z.phase !== 'fight' || Z.giggle > 0.75) return; Z.hits++; Z.giggle = 1; this.k.sp.burst(at, 40, [0xffffff, 0xffe14d, 0xff7ab8], 7, 0.16, -6); this.k.cam.kick(0.25, 0.4); if (this.game) this.game.pts += 10; if (Z.hits % 2) say(pick(['Hee hee hee! That tickles!', 'Ha ha! Stop it! No, do it again!', 'Hoo hoo! My tummy!', 'Hee hee! Not the knees!']), { ...monsterVoice(66, 2.4), who: 'bigbot' }); let n = 0; for (const b of [...this.boxes].filter((q) => q.s === 4).sort((q, r) => q.p.distanceToSquared(at) - r.p.distanceToSquared(at))) { if (n++ >= 6) break; this.kickBox(b, (b.p.x - Z.p.x) * 1.6 + rr(-5, 5), rr(6, 14), (b.p.z - Z.p.z) * 1.6 + rr(-5, 5), 7); }
    if (Z.hits >= Z.all) { Z.phase = 'fall'; Z.t = 0; for (const b of this.boxes) if (b.s === 4) this.kickBox(b, rr(-13, 13), rr(8, 26), rr(-13, 13), 9); this.ears.visible = false; say('Ha ha ha! I am falling apart! Again tomorrow, please!', { ...monsterVoice(66, 2.4), who: 'bigbot' }); for (let i = 0; i < 4; i++) this.k.sp.firework(this.a.set(Z.p.x + rr(-9, 9), Y + rr(10, 18), Z.p.z + rr(-9, 9))); this.mini.cheer = 1.6; } }
  private fight(dt: number) {
    const Z = this.zilla!, G = this.game!; Z.t += dt; Z.giggle = Math.max(0, Z.giggle - dt * 1.3); const dx = this.p.x - Z.p.x, dz = this.p.z - Z.p.z, d = Math.hypot(dx, dz); if (Z.phase !== 'fall') Z.yaw += wrap(Math.atan2(dx, dz) - Z.yaw) * Math.min(1, dt * 1.6);
    if (Z.phase === 'rise') { if (Z.t > 2.6) Z.phase = 'fight'; } else if (Z.phase === 'fight') { topCard.show(null, `Tickle BOXZILLA! &nbsp; ${'❤️'.repeat(Z.all - Z.hits)}`); if (d > 15 && Z.giggle < 0.1) { Z.p.x += dx / d * 3.4 * dt; Z.p.z += dz / d * 3.4 * dt; } if (d < 7.5) { this.p.x += dx / d * (7.5 - d); this.p.z += dz / d * (7.5 - d); } Z.stomp -= dt; if (Z.stomp < 0) { Z.stomp = 4.4; this.ringT = 0; this.ring.position.set(Z.p.x, Y + 0.25, Z.p.z); this.k.cam.kick(0.3, 0.5); if (d < 24 && this.p.y < Y + 0.8) { this.vel.set(dx / d * 26, 0, dz / d * 26); this.mini.mood = 'wow'; this.mini.squash = 0.6; } else if (d < 24) { G.pts += 5; this.k.sp.burst(this.a.copy(this.p).setY(this.p.y + 3), 16, [0x7affa8, 0xffffff], 4, 0.12); } } }
    else if (Z.t > 2.4) void this.finish();
    const e = this.ears; if (Z.phase !== 'fall') { const s = Math.min(1, Math.max(0, (Z.t - (Z.phase === 'rise' ? 1.7 : -9)) * 2.4)), yy = Z.p.y + 6 * S + H + Math.abs(Math.sin(Z.t * 2.2)) * 0.5; e.scale.setScalar(Math.max(0.01, s)); e.position.set(Z.p.x + Z.giggle * Math.sin(Z.t * 34) * 0.5 * Math.cos(Z.yaw), yy, Z.p.z - Z.giggle * Math.sin(Z.t * 34) * 0.5 * Math.sin(Z.yaw)); e.rotation.y = Z.yaw; }
    for (const b of this.boxes) if (b.s === 4) { b.t += dt; this.zPlace(b.zi, this.a); const k = clamp(b.t / 1.5, 0, 1); if (k < 1) { const u = k * k * (3 - 2 * k); b.p.lerpVectors(b.from, this.a, u); b.p.y += Math.sin(PI * u) * 7; } else b.p.copy(this.a); b.q.slerp(this.dq.setFromAxisAngle(this.ax.set(0, 1, 0), Z.yaw), Math.min(1, dt * 6)); }
  }
  private async finish() {
    const G = this.game; if (!G || G.done) return; G.done = true; const k = this.k, L = k.learner(), n = Math.min(30, 5 + G.rights * 3 + Math.floor(G.pts / 40)); topCard.clear(); this.zilla = null; this.game = null; let best = false; if (L) { const s = (L.p.scores ??= {}); best = G.pts > (s.smash ?? 0); if (best) s.smash = G.pts; const first = !(L.p.found ??= []).includes('robo:zilla'); if (first) L.p.found.push('robo:zilla'); L.save(); k.pay(n); const hat = first && k.gift('robo-boxhead');
      k.sp.rain(this.a.copy(this.p).setY(Y + 9), 90, 7); const i = await this.talk('📦', 'PIXEL', '#7a4fd0', `${G.pts} points${best ? ', your best ever' : ''}! ${G.rights} right answer${G.rights === 1 ? '' : 's'}. +${n} coins.${hat ? ' And a BOX HEAD to wear! It is in your closet.' : ''}`, ['Again!', 'Stomp around'], `${G.pts} points! ${hat ? 'And you win a box head. Put it on in your closet!' : 'Shall we play again?'}`); if (i === 0 && this.driving) this.startGame(); }
  }

  // ---------- on foot ----------
  best(p: THREE.Vector3) { this.fresh(); if (this.near > 90 || this.busy || this.driving || !this.k.learner()) return null; const d = Math.hypot(p.x - this.p.x, p.z - this.p.z) - 2.6; if (d < 3.4 && p.y < Y + 3) this.set(this.p.x + Math.sin(this.yaw) * 2.6, Y + 3.2, this.p.z + Math.cos(this.yaw) * 2.6, d, 'Climb into MINI', () => this.climb(), 'the giant robot'); return this.offer; }
  step(dt: number) { if (this.near > 260 && !this.driving) return; this.fly(dt); }
  update(dt: number, kid: THREE.Vector3, eye: THREE.Vector3) {
    this.t += dt; this.near = Math.hypot(kid.x - CX, kid.z - CZ); if (this.near > 330) return; this.crane.rotation.y = this.t * 0.12; if (this.duck !== (this.driving ? 1 : 0)) { this.duck = clamp(this.duck + (this.driving ? dt : -dt) * 1.4, 0, 1); this.gate.position.y = Y - 12.4 * ss(0, 1, this.duck); this.gate.visible = this.duck < 1; }
    if (!this.driving) { const M = this.mini, d = Math.hypot(kid.x - this.p.x, kid.z - this.p.z); if (!this.busy) M.mood = d < 14 ? 'happy' : 'sleep'; M.phase = 0; M.cheer += ((d < 14 && d > 5 ? 0.4 + Math.sin(this.t * 5) * 0.2 : 0) - M.cheer) * Math.min(1, dt * 4); M.pose(dt, this.t, 0, false, 0); M.g.position.copy(this.p); M.g.rotation.y = this.yaw; this.gloves(dt);
      // a child on foot shoves small towers? no: the towers stand, only MINI is strong enough
    }
    this.ringT += dt; { const r = this.ring, m = r.material as THREE.MeshBasicMaterial; r.visible = this.ringT < 0.9; if (r.visible) { r.scale.setScalar(2 + this.ringT * 24); m.opacity = 0.85 * (1 - this.ringT / 0.9); } }
    { const P = this.pixel, s = Math.sin(this.yaw), c = Math.cos(this.yaw); if (this.driving) this.a.set(this.p.x + s * 9 + c * 7, this.p.y + 9.5, this.p.z + c * 9 - s * 7); else this.a.set(this.p.x + 5, Y + 7, this.p.z); this.a.y += Math.sin(this.t * 1.7) * 0.4; P.p.lerp(this.a, 1 - Math.exp(-2.4 * dt)); P.g.position.copy(P.p); P.g.lookAt(this.driving ? eye : this.b.copy(kid).setY(kid.y + 2)); if (!this.game && P.mood !== 'happy') this.face('happy'); }
    for (const s of this.signs) if (s.m.visible) { s.m.scale.setScalar(Math.min(1, s.m.scale.x + dt * 2.5)); s.m.lookAt(eye.x, s.m.position.y, eye.z); }
    if (this.dirty) this.draw();
  }
  lights(put: Put) { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.2, r = coast(BOX, a) - 14.5; put('post', CX + Math.cos(a) * r, Y, CZ + Math.sin(a) * r, [0xffb45c, 0x7af2ff, 0xff7ab8][i % 3]); } for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; put('bulb', CX + Math.cos(a) * 4.4, Y + 1.2, CZ + Math.sin(a) * 4.4, 0xffe14d); } }
}
void SILVER; void LIME; void metalMat;
