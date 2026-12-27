// The pillow castle on the meadow between the city and the beach: sword play with silly swords (ilya, 2026-12-27).
// Logan and Caleb against each other, or both together against the pillow knights. Every hit knocks a piece of kitchen
// armor off, and whoever loses pieces gets a longer sword, so it stays close.
import * as THREE from 'three';
import { noClimb, thin } from '../../engine/thin';
import { HOW } from '../../ui/hud';
import { monsterVoice, say } from '../../audio/voice';
import { bakeMonster, Flock } from '../../actors/bake';
import { Kit, signTex } from '../kit';
import { V } from '../beach/house';
import type { Man, Rules } from './bout';
import { Ring } from './ring';
import type { DuoTools } from './index';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

Object.assign(HOW, { swords: ['Space swings, E jumps away, F is the SUPER SPIN when your star is full', '✕ swings, □ jumps away, △ is the SUPER SPIN when your star is full'] } as Record<string, [string, string]>);
const PI = Math.PI, TAU = PI * 2, clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), ease = (u: number, a: number, b: number) => { const k = clamp((u - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** the middle of the ring; the ground lies at -0.27 */
export const CASTLE = { x: -25, z: 282, y: -0.1, R: 7.5 };
const WHITE = new THREE.Color(0xffffff);
const RULES: Rules = { R: CASTLE.R, r: 0.5, speed: 5, dash: 11, range: 1.95, arc: 1.25, superR: 2.9, pieces: 5, dur: { go: 1e9, wind: 0.75, swing: 0.44, dodge: 0.44, super: 1.25, hit: 0.5, down: 1e9 }, strike: [0.13, 0.3], waves: [[1, 2, 1], [2, 3, 3]], start: 3.4 };

/** a pillow: a ball that wants to be a box */
export function pillow(w: number, h: number, d: number) { const g = new THREE.SphereGeometry(1, 16, 10), p = g.attributes.position, k = (x: number, e: number) => Math.sign(x) * Math.abs(x) ** e; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, k(x, 0.5) * w * 0.5, k(y, 0.85) * h * 0.5, k(z, 0.5) * d * 0.5); } g.computeVertexNormals(); return g; }

export interface Sword { name: string; face: string; color: string; /** played this often to get it */ from: number; make: (k: Kit) => void }
/** all of them point up (+y) from the hand, about 1.25 m long */
export const SWORDS: Sword[] = [
  { name: 'Pool noodle', face: '🌈', color: '#ff9ecf', from: 0, make: (k) => { const c = [0xff4fa0, 0xff9a3d, 0xffe14d, 0x4fd66a, 0x3da9ff, 0x9b6bff]; c.forEach((q, i) => k.cyl(0.085, 0.085, 0.24, q, Math.sin(i * 0.5) * 0.02, -0.08 + i * 0.235, 0, {}, 12)); k.ball(0.085, c[5], 0, 1.22, 0); } },
  { name: 'Floppy fish', face: '🐟', color: '#7cc8ff', from: 0, make: (k) => { k.ball(0.2, 0x4aa8e8, 0, 0.72, 0, { sx: 0.6, sy: 2.4 }); k.ball(0.17, 0xcfeeff, 0, 0.7, 0.03, { sx: 0.6, sy: 2.3, sz: 0.95 }); k.cone(0.2, 0.3, 0x2f7fc0, 0, 0.1, 0, { sx: 0.3 }); k.cone(0.14, 0.3, 0x2f7fc0, 0, 0.75, -0.22, { rx: -1.1, sx: 0.3 }); for (const s of [-1, 1]) { k.ball(0.055, 0xffffff, s * 0.09, 1.03, 0.07); k.ball(0.028, 0x1c2340, s * 0.13, 1.04, 0.09); } k.ball(0.06, 0xff8aa0, 0, 1.2, 0.03, { sx: 1.1, sy: 0.6 }); } },
  { name: 'Banana', face: '🍌', color: '#ffe06b', from: 0, make: (k) => { for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.7, r = 0.075 + 0.075 * Math.sin((i / 8) * PI); k.ball(r, i === 0 || i === 8 ? 0x6b4a24 : 0xffd92e, 0, 0.58 + Math.sin(a) * 0.72, 0.42 - Math.cos(a) * 0.5, { sy: 1.5, rx: -a }); } } },
  { name: 'Long bread', face: '🥖', color: '#ffcf8a', from: 0, make: (k) => { k.ball(0.13, 0xd9923e, 0, 0.56, 0, { sy: 5.2 }); for (let i = 0; i < 5; i++) k.ball(0.06, 0xffe2ad, 0, 0.16 + i * 0.21, 0.09, { sx: 1.5, sy: 0.6, rz: 0.6 }); } },
  { name: 'Rubber chicken', face: '🐔', color: '#fff2a8', from: 1, make: (k) => { k.ball(0.17, 0xffe27a, 0, 0.5, 0, { sy: 1.8 }); k.cyl(0.055, 0.075, 0.42, 0xffe27a, 0, 0.92, 0); k.ball(0.1, 0xffe27a, 0, 1.15, 0); k.cone(0.045, 0.14, 0xff9a2e, 0, 1.14, 0.13, { rx: PI / 2 }); for (const y of [0, 1, 2]) k.ball(0.045, 0xf0364a, 0, 1.25 - y * 0.03, 0.05 - y * 0.05); for (const s of [-1, 1]) { k.cyl(0.02, 0.02, 0.34, 0xff9a2e, s * 0.06, 0.1, 0); k.ball(0.09, 0xffd24a, s * 0.15, 0.52, 0, { sx: 0.5, sy: 1.8 }); k.ball(0.022, 0x1c2340, s * 0.06, 1.18, 0.08); } } },
  { name: 'Lollipop', face: '🍭', color: '#ffb3e0', from: 2, make: (k) => { k.cyl(0.03, 0.03, 0.9, 0xffffff, 0, 0.35, 0); k.cyl(0.3, 0.3, 0.11, 0xff5fb0, 0, 1.0, 0, { rx: PI / 2 }, 22); for (let i = 0; i < 16; i++) { const a = i * 0.85, r = i * 0.017; for (const s of [-1, 1]) k.ball(0.04, i % 2 ? 0xffffff : 0x7ce8ff, Math.cos(a) * r, 1 + Math.sin(a) * r, s * 0.055, { sz: 0.5 }); } } },
  { name: 'Giant carrot', face: '🥕', color: '#ffb066', from: 4, make: (k) => { k.cone(0.17, 1.15, 0xff8a2a, 0, 0.68, 0, {}, 14); k.ball(0.17, 0xff8a2a, 0, 0.12, 0, { sy: 0.6 }); for (let i = 0; i < 4; i++) k.cyl(0.13 - i * 0.026, 0.135 - i * 0.026, 0.02, 0xd96a14, 0, 0.32 + i * 0.2, 0); for (const s of [-1, 0, 1]) k.ball(0.06, 0x4fc04a, s * 0.08, -0.08, 0, { sy: 2.6, rz: s * 0.5 }); } },
  { name: 'Sunflower', face: '🌻', color: '#ffe06b', from: 6, make: (k) => { k.cyl(0.04, 0.05, 1.0, 0x4fae3e, 0, 0.42, 0); for (const s of [-1, 1]) k.ball(0.11, 0x5fc84a, s * 0.13, 0.4 + s * 0.1, 0, { sx: 1.4, sy: 0.5, sz: 0.25, rz: s * 0.5 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.ball(0.09, 0xffc928, Math.cos(a) * 0.24, 1.08 + Math.sin(a) * 0.24, 0, { sx: 1.5, sy: 0.7, sz: 0.35, rz: a }); } k.ball(0.18, 0x7a4a22, 0, 1.08, 0.02, { sz: 0.45 }); } },
];
/** kitchen armor, in the order it stays on: pot, pan, cushion, two mitts */
const ARMOR: ((k: Kit, c: number) => void)[] = [
  (k, c) => { k.add(new THREE.SphereGeometry(0.56, 22, 10, 0, TAU, 0, PI * 0.5), 0xc9d3e2, 0, 0.02, 0, { sy: 0.86 }); k.add(new THREE.TorusGeometry(0.56, 0.045, 8, 26), 0xe9eef6, 0, 0.03, 0, { rx: PI / 2 }); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.11, 0.032, 6, 12), 0x3a4468, s * 0.62, 0.1, 0, { rx: PI / 2 }); k.ball(0.07, 0x3a4468, 0, 0.52, 0); for (let i = 0; i < 3; i++) k.ball(0.1, c, 0, 0.66 + i * 0.1, -0.04 - i * 0.07, { sx: 0.5, sy: 1.5 }); },
  (k, c) => { k.cyl(0.3, 0.26, 0.09, 0x4a5578, 0, 0, 0, { rx: PI / 2 }, 22); k.cyl(0.24, 0.24, 0.03, 0x6b78a2, 0, 0, 0.045, { rx: PI / 2 }, 22); k.ball(0.075, c, -0.05, 0.05, 0.06, { sz: 0.5 }); k.ball(0.075, c, 0.05, 0.05, 0.06, { sz: 0.5 }); k.cone(0.115, 0.15, c, 0, -0.055, 0.06, { rx: PI, sz: 0.35 }); k.cyl(0.03, 0.035, 0.3, 0x3a4468, 0, 0.0, 0, {}); },
  (k, c) => { k.add(pillow(0.62, 0.44, 0.24), c, 0, 0, 0); for (const s of [-1, 1]) k.ball(0.05, 0xffffff, s * 0.29, 0.19, 0); },
  (k, c) => { k.add(pillow(0.34, 0.24, 0.38), c, 0, 0, 0, { rz: 0.4 }); k.ball(0.04, 0xffffff, 0, 0.13, 0); },
  (k, c) => { k.add(pillow(0.34, 0.24, 0.38), c, 0, 0, 0, { rz: -0.4 }); k.ball(0.04, 0xffffff, 0, 0.13, 0); },
];
const SIDE = [0x3da2ff, 0xff6a5a];
interface Rig { m: any; tall: number; wide: number; used: Man | null; v: ReturnType<typeof monsterVoice> }
interface Slot { man: Man | null; rig: Rig | null; armor: THREE.Mesh[]; sword: THREE.Mesh }
interface Loose { q: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; t: number }

export class Swords extends Ring {
  readonly box: THREE.Box3; private slots: Slot[] = []; private rigs: Rig[] = []; private loose: Loose[] = []; private swordG: THREE.BufferGeometry[]; private armorG: THREE.BufferGeometry[][]; private rings: THREE.InstancedMesh; private crowd: Flock[] = []; private seats: { x: number; z: number; y: number; f: number; k: number }[] = []; private hype = 0; private host: any; private hi = 0; private m4 = new THREE.Matrix4(); private qt = new THREE.Quaternion(); private col = new THREE.Color();
  constructor(T: DuoTools) {
    const at = V(CASTLE.x, CASTLE.y, CASTLE.z); super(T, { id: 'sword', what: 'sword play', icon: '🤺', title: 'Pillow knights!', boss: 'Sir Wobble', voice: { who: 'oldman' } as any, at, host: V(at.x + 10.4, -0.27, at.z + 6.4), exit: V(at.x + 8.4, -0.27, at.z + 9.6), how: 'swords', cam: [7.2, 13.2, 0.9, 40], note: ['Answer right for a SUPER SPIN!', 'Answer right for another SUPER SPIN!'], lines: { hello: 'Welcome to the pillow castle! I am Sir Wobble! Who wants to play with silly swords?', win: ['Hooray! The best pillow knight in the world!', 'What a brave knight! And so silly!', 'You win! My pillows are proud of you!'], mid: 'Time out! Shake your pillows!' } }, RULES);
    const g = this.group, C = CASTLE, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }); this.box = new THREE.Box3(V(C.x - 16, -1, C.z - 17), V(C.x + 16, 12, C.z + 14)); this.build(g, T);
    const geo = (f: (k: Kit) => void) => { const k = new Kit(); f(k); return k.geo(); }; this.swordG = SWORDS.map((s) => geo(s.make)); this.armorG = SIDE.map((c) => ARMOR.map((f) => geo((k) => f(k, c))));
    const mesh = (q: THREE.BufferGeometry) => { const m = new THREE.Mesh(q, mat); m.castShadow = true; m.visible = false; m.matrixAutoUpdate = false; m.frustumCulled = false; m.userData.noCollide = true; g.add(m); this.moving.push(m); return m; };
    for (let i = 0; i < 5; i++) this.slots.push({ man: null, rig: null, armor: ARMOR.map((_, k) => mesh(this.armorG[i % 2][k])), sword: mesh(this.swordG[i]) }); for (let i = 0; i < 12; i++) this.loose.push({ q: mesh(this.swordG[i % 8]), v: V(), w: V(), t: 0 });
    for (const [i, o] of ([{ color: 0xb48cff, shape: 'pear', eyes: 1, top: 'none', teeth: 'grin', size: 0.72 }, { color: 0x6fd98a, shape: 'round', eyes: 2, top: 'none', teeth: 'fangs', size: 0.66 }, { color: 0xff9a5c, shape: 'pear', eyes: 3, top: 'none', teeth: 'grin', size: 0.76, pattern: 'spots' }] as Record<string, any>[]).entries()) { const m = makeMonster({ ...o, armLen: 0.62 }); m.g.visible = false; m.g.traverse((q: THREE.Object3D) => { q.userData.noCollide = true; }); T.scene.add(m.g); this.actors.push(m.g); const b = new THREE.Box3().setFromObject(m.inner.children[0]), s = b.getSize(V()); this.rigs.push({ m, tall: m.top, wide: Math.abs(m.arms[1].position.x), used: null, v: monsterVoice(40 + i * 7, 0.9) }); void s; }
    this.host = makeMonster({ color: 0x58b8e8, shape: 'pear', eyes: 2, top: 'none', teeth: 'grin', size: 0.9 }); T.scene.add(this.host.g); this.host.g.position.copy(this.L.host); this.host.g.traverse((q: THREE.Object3D) => { q.userData.noCollide = true; }); this.actors.push(this.host.g); this.moving.push(...this.actors);
    { const h = new THREE.Mesh(this.armorG[0][0], mat), p = new THREE.Mesh(this.armorG[1][1], mat), s = new THREE.Mesh(this.swordG[3], mat); h.position.y = this.host.top - 0.24; h.scale.setScalar(1.1); p.position.set(0, 0.62, 0.98); p.scale.setScalar(1.3); this.host.inner.add(h, p); s.position.y = -0.42; s.rotation.x = 2; this.host.elbows[0].add(s); }
    const rg = new THREE.RingGeometry(0.62, 0.78, 34).rotateX(-PI / 2); this.rings = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false }), 5); this.rings.frustumCulled = false; this.rings.visible = false; this.rings.renderOrder = 2; this.rings.userData.noCollide = true; for (let i = 0; i < 5; i++) this.rings.setColorAt(i, this.col.setHex(0xffffff)); g.add(this.rings);
  }
  /** the castle: a quilt, pillows all round, two towers and a gate, cushions to sit on */
  private build(g: THREE.Group, T: DuoTools) {
    const C = CASTLE, k = new Kit(), Q = [0xff9ecf, 0x8fd3ff, 0xffe28a, 0xa6e8a0, 0xc9b0ff, 0xffc08a]; const { RAPIER, world } = T, body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(C.x, -0.27, C.z));
    k.cyl(C.R + 1.1, C.R + 1.25, 0.16, 0xf7efe0, 0, 0.08, 0, {}, 48);
    for (let r = 0; r < 5; r++) { const n = [6, 12, 18, 24, 30][r], a = r * 1.5, b = a + 1.5; for (let i = 0; i < n; i++) { const s = new THREE.RingGeometry(a + 0.03, b - 0.03, 6, 1, (i / n) * TAU + 0.03 / (a + 0.7), TAU / n - 0.06 / (a + 0.7)).rotateX(-PI / 2); k.add(s, Q[(i + r * 2) % 6], 0, 0.168, 0); } }
    const n = 26; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, r = C.R + 0.75; k.add(pillow(2.0, 0.72, 0.95), Q[i % 6], Math.sin(a) * r, 0.5, Math.cos(a) * r, { ry: a, rx: -0.12 }); }
    // the second row, only behind: from the south one looks over the wall
    for (let i = 0; i < 13; i++) { const a = PI + (i - 6) * 0.225, r = C.R + 0.95; k.add(pillow(1.9, 0.62, 0.8), Q[(i + 3) % 6], Math.sin(a) * r, 1.08, Math.cos(a) * r, { ry: a, rx: -0.1 }); }
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) k.add(pillow(2.9 - i * 0.12, 1.05, 2.9 - i * 0.12), Q[(i + (s > 0 ? 2 : 0)) % 6], s * 5.2, 0.5 + i * 0.88, -12, { ry: i * 0.35 }); k.cone(1.75, 2.1, s > 0 ? 0xff6a8a : 0x5a8cff, s * 5.2, 6.7, -12, {}, 20); k.cyl(0.05, 0.05, 1.3, 0xffffff, s * 5.2, 8.2, -12); k.add(new THREE.PlaneGeometry(1.1, 0.55), 0xffe14d, s * 5.2 + 0.58, 8.55, -12); k.add(new THREE.PlaneGeometry(1.1, 0.55), 0xffe14d, s * 5.2 + 0.58, 8.55, -12, { ry: PI }); }
    for (let i = 0; i < 5; i++) k.add(pillow(1.75, 0.8, 1.2), Q[(i * 2 + 1) % 6], -3.3 + i * 1.65, 4.3 + Math.sin((i / 4) * PI) * 0.8, -12, { rz: (2 - i) * 0.16 });
    // a rack with swords by the way in
    k.box(2.6, 0.14, 0.3, 0xb57a45, 12.2, 1.0, 5.2); for (const s of [-1, 1]) k.box(0.16, 1.1, 0.3, 0xa06a3a, 12.2 + s * 1.2, 0.5, 5.2);
    const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number) => { const c = geo.attributes.color as THREE.BufferAttribute, q = geo.clone().translate(x, y, z); void c; return q; };
    { const extra: THREE.BufferGeometry[] = []; for (let i = 0; i < 4; i++) { const w = new Kit(); SWORDS[i * 2 % 8 + (i > 3 ? 1 : 0)].make(w); extra.push(add(w.geo(), 11.3 + i * 0.6, 0.62, 5.32)); } const m0 = k.mesh(g, { roughness: 0.8 }); m0.material.userData.water = true; /* swept clean: no snow on the pillows and the floor */ m0.position.set(C.x, -0.27, C.z); for (const q of extra) { const m = new THREE.Mesh(q, m0.material); m.position.copy(m0.position); g.add(m); } }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.25), new THREE.MeshStandardMaterial({ map: signTex('PILLOW KNIGHTS', '#fff6de', '#d6457a'), roughness: 0.8 })); sign.position.set(C.x, 6.1, C.z - 12); g.add(sign);
    // solid: the wall (low enough to hop over), the towers
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, r = C.R + 0.75, q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a), c = world.createCollider(RAPIER.ColliderDesc.cuboid(1, 0.42, 0.42).setTranslation(Math.sin(a) * r, 0.42, Math.cos(a) * r).setRotation(q), body); thin.add(c.handle); }
    world.createCollider(RAPIER.ColliderDesc.cylinder(0.08, C.R + 1.1).setTranslation(0, 0.08, 0), body); for (const s of [-1, 1]) { const c = world.createCollider(RAPIER.ColliderDesc.cylinder(3.6, 1.35).setTranslation(s * 5.2, 3.6, -12), body); noClimb.add(c.handle); }
    // who watches: on cushions, in two rows
    const looks = [{ color: 0xff8ab8, shape: 'round', eyes: 2, top: 'horns', teeth: 'grin' }, { color: 0x7fd0ff, shape: 'pear', eyes: 1, top: 'antenna', teeth: 'fangs' }, { color: 0xffd45a, shape: 'round', eyes: 3, top: 'tuft', teeth: 'grin', pattern: 'spots' }]; const kc = new Kit();
    for (let row = 0; row < 2; row++) for (let i = 0; i < 11 + row * 2; i++) { const m = 10 + row * 2, u = i / m, a = PI + (u - 0.5) * 3.7, r = C.R + 2.7 + row * 1.7; if (row && Math.abs(Math.sin(a) * r) > 2.6 && Math.abs(Math.sin(a) * r) < 7.4 && Math.cos(a) < -0.7) continue; const x = Math.sin(a) * r, z = Math.cos(a) * r, y = row * 0.55; kc.add(pillow(1.3, 0.4 + y, 1.1), Q[(i + row) % 6], x, 0.2 + y * 0.5, z, { ry: a }); this.seats.push({ x: C.x + x, z: C.z + z, y: 0.08 + y, f: a + PI, k: (i + row) % 3 }); }
    { const m = kc.mesh(g, { roughness: 0.85 }); m.position.set(C.x, -0.27, C.z); }
    for (let i = 0; i < 3; i++) { const f = new Flock(bakeMonster({ ...looks[i], size: 0.55 }, { emo: 'laugh' }), this.seats.filter((s) => s.k === i).length, g); f.light(30); this.crowd.push(f); this.moving.push(f.mesh); }
  }
  lights(put: (kind: 'bulb', x: number, y: number, z: number, c: number) => void) { const C = CASTLE; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.13; put('bulb', C.x + Math.sin(a) * (C.R + 0.8), 1.0 + (Math.cos(a) < -0.3 ? 0.55 : 0), C.z + Math.cos(a) * (C.R + 0.8), [0xff9ecf, 0x8fd3ff, 0xffe28a][i % 3]); } for (const s of [-1, 1]) put('bulb', C.x + s * 5.2, 7.8, C.z - 12, 0xffe14d); }

  // ---------- who is in the ring ----------
  private have() { const n = this.T.learner()?.p.scores?.sword ?? 0; return SWORDS.map((s, i) => ({ s, i })).filter((q) => q.s.from <= n); }
  protected async choose() { const l = this.have(); return l[await this.card('Pick your sword!', l.map(({ s }) => ({ text: s.name, face: s.face, color: s.color })))].i; }
  protected prize(n: number) { const s = SWORDS.find((q) => q.from === n); return s ? `${s.face} New sword: ${s.name}!` : ''; }
  private slot(m: Man) { return this.slots.find((s) => s.man === m); }
  came(m: Man) { const s = this.slots.find((q) => !q.man); if (!s) return; s.man = m; s.rig = null; if (!m.kid) { const l = this.rigs.filter((r) => !r.used), r = m.boss ? l[l.length - 1] : l[0]; if (r) { r.used = m; s.rig = r; r.m.g.scale.setScalar((r.m.size as number) * (m.boss ? 1.55 : 1)); } } s.armor.forEach((a, i) => { a.geometry = this.armorG[m.side][i]; }); }
  gone(m: Man) { const s = this.slot(m); if (!s) return; if (s.rig) { s.rig.used = null; s.rig.m.g.visible = false; if (this.bout.s) this.T.fx.dust(this.w(m, 0.4), 1, 0xffffff); } s.man = null; s.rig = null; s.sword.visible = false; for (const a of s.armor) a.visible = false; }
  pieces(m: Man, was: number) {
    const s = this.slot(m); if (!s) return; for (let i = Math.min(4, was - 1); i >= m.left && i >= 0; i--) this.drop(s.armor[i], m); this.hype = 1; if (m.left <= 0 && s.rig && this.on) say(['Hee hee! You got me!', 'Oof! I am all pillow!', 'Ha ha! Good one!'][Math.random() * 3 | 0], s.rig.v);
  }
  private drop(a: THREE.Mesh, m: Man) { const l = this.loose.find((q) => q.t <= 0); if (!l) return; l.q.geometry = a.geometry; l.q.matrix.copy(a.matrix); l.q.matrix.decompose(l.q.position, l.q.quaternion, l.q.scale); const h = Math.atan2(m.vx, m.vz) + (Math.random() - 0.5) * 1.6; l.v.set(Math.sin(h) * 3.4, 5.5 + Math.random() * 2, Math.cos(h) * 3.4); l.w.set(Math.random() * 9 - 4, Math.random() * 6 - 3, Math.random() * 9 - 4); l.t = 3; l.q.visible = true; }
  protected reset() { for (const l of this.loose) { l.t = 0; l.q.visible = false; } }

  // ---------- how they stand ----------
  /** right arm and turn of the back in a swing: [arm up and down, arm in and out, elbow, back turned, back bent] */
  private arm(m: Man, o: number[]) {
    const D = this.bout.K.dur, u = m.t; o[0] = -0.95; o[1] = 0.1; o[2] = -0.55; o[3] = 0; o[4] = 0.05;
    if (m.move === 'wind') { const k = ease(u, 0, 0.25), s = Math.sin(this.t * 38) * 0.06 * k; o[0] = mix(-0.95, -2.75, k) + s; o[2] = mix(-0.55, -0.7, k); o[3] = -0.3 * k; o[4] = -0.22 * k; }
    else if (m.move === 'swing') { const a = m.kid ? ease(u, 0, 0.11) : 1, b = ease(u, 0.11, 0.24), c = ease(u, 0.32, D.swing); if (m.flip || !m.kid) { const up = mix(-0.95, -2.9, a); o[0] = mix(mix(up, -0.5, b), -0.95, c); o[2] = mix(mix(-0.7, -0.05, b), -0.55, c); o[4] = mix(mix(-0.2, 0.42, b), 0.05, c); } else { o[0] = mix(-0.95, -1.5, a * (1 - c)); o[1] = mix(mix(0.1, -0.75, a), 0.7, b) * (1 - c) + 0.1 * c; o[2] = mix(-0.55, -0.1, a * (1 - c)); o[3] = mix(mix(0, -0.85, a), 1.0, b) * (1 - c); } }
    else if (m.move === 'super') { o[0] = -1.5; o[1] = -0.9; o[2] = 0; } else if (m.move === 'hit') { const k = 1 - ease(u, 0.2, D.hit); o[0] = mix(-0.95, -2.5, k); o[1] = -0.8 * k; o[4] = -0.5 * k; } else if (m.move === 'down') { o[0] = -0.4; o[2] = -0.2; } else if (this.bout.s?.phase === 'over' && this.bout.s.win === m.side) { o[0] = -2.9 + Math.sin(this.t * 9) * 0.25; o[1] = 0; o[2] = -0.1; }
    return o;
  }
  private o = [0, 0, 0, 0, 0];
  protected pose(kid: any, m: Man, own: boolean) {
    if (!own) this.walk(kid, m); const o = this.arm(m, this.o), D = this.bout.K.dur; kid.arms[0].rotation.set(o[0], 0, o[1]); kid.elbows[0].rotation.set(o[2], 0, 0); kid.torso.rotation.y = o[3]; kid.torso.rotation.x = o[4]; kid.arms[1].rotation.set(-0.5, 0, 0.55); kid.elbows[1].rotation.set(-1.0, 0, 0); const I = kid.inner; I.rotation.x = 0; I.rotation.y = 0; I.rotation.z = 0;
    if (m.move === 'super') { I.rotation.y = ease(m.t, 0, D.super) * TAU * 3; kid.arms[1].rotation.set(-1.4, 0, 1); I.position.y = Math.sin(clamp(m.t / D.super, 0, 1) * PI) * 0.35; } else if (m.move === 'dodge') { const u = clamp(m.t / D.dodge, 0, 1), away = m.vx * Math.sin(m.face) + m.vz * Math.cos(m.face) < 0 ? -1 : 1, a = ease(u, 0, 1) * TAU * away; I.rotation.x = a; I.position.y = 0.95 - Math.cos(a) * 0.95 + Math.sin(u * PI) * 0.35; I.position.z = -Math.sin(a) * 0.95; for (const i of [0, 1]) { kid.legs[i].rotation.set(-1.2 * Math.sin(u * PI), 0, 0); kid.knees[i].rotation.x = 1.6 * Math.sin(u * PI); } } else I.position.z = 0;
    if (m.move === 'hit') { const u = m.t / D.hit; I.position.y = Math.sin(clamp(u, 0, 1) * PI) * 0.3; I.rotation.z = Math.sin(u * 14) * 0.18 * (1 - u); } if (m.move === 'down') { const k = ease(m.t, 0, 0.3); I.position.y = -0.74 * k + Math.abs(Math.sin(this.t * 9)) * 0.03; for (const i of [0, 1]) { kid.legs[i].rotation.set(-1.45 * k, 0, (i ? 1 : -1) * 0.25); kid.knees[i].rotation.x = 0.15; } }
    if (this.bout.s?.phase === 'over' && this.bout.s.win === m.side) I.position.y = Math.abs(Math.sin(this.t * 6)) * 0.35;
  }
  private walk(kid: any, m: Man) { const v = m.move === 'go' ? Math.hypot(m.vx, m.vz) : 0; this.T.poseKid(kid, this.t, { emo: this.emo(m), walk: Math.min(1, v / 3), run: clamp((v - 3) / 3, 0, 1), phase: this.t * (6 + v) }); }
  private beast(r: Rig, m: Man) {
    const q = r.m, D = this.bout.K.dur, v = m.move === 'go' ? Math.hypot(m.vx, m.vz) : 0, over = this.bout.s?.phase === 'over', o = this.arm(m, this.o), g = q.g as THREE.Object3D; g.visible = true; g.position.copy(this.w(m)); g.rotation.set(0, m.face, 0);
    poseMonster(q, this.t, { emo: m.move === 'down' || over ? 'laugh' : m.move === 'wind' ? 'angry' : m.move === 'hit' ? 'wow' : 'happy', step: v > 0.4 ? this.t * 13 + 20 : 0, hop: m.move === 'dodge' ? Math.sin(clamp(m.t / D.dodge, 0, 1) * PI) * 0.8 : m.move === 'hit' ? Math.sin(clamp(m.t / D.hit, 0, 1) * PI) * 0.4 : m.move === 'wind' ? Math.abs(Math.sin(this.t * 19)) * 0.09 : 0, lean: m.move === 'hit' ? -0.35 : m.move === 'down' ? -0.45 : o[4], twist: o[3], squash: m.move === 'down' ? 0.24 : m.move === 'wind' ? -0.12 : 0 });
    if (m.move !== 'down') { q.arms[0].rotation.set(o[0], 0, -0.25 + o[1]); q.elbows[0].rotation.set(o[2], 0, 0); }
  }

  // ---------- every frame ----------
  private set(a: THREE.Mesh, bone: THREE.Object3D, x: number, y: number, z: number, rx: number, ry: number, s: number, sy = s) { a.matrix.compose(P.set(x, y, z), this.qt.setFromEuler(E.set(rx, ry, 0)), Sc.set(s, sy, s)).premultiply(bone.matrixWorld); a.matrixWorldNeedsUpdate = true; a.visible = true; }
  protected draw(dt: number) {
    const B = this.bout, t = this.t; this.hype = Math.max(0, this.hype - dt * 0.7); let n = 0;
    for (const s of this.slots) {
      const m = s.man; if (!m) continue; const kid = m.kid ? (m.who === this.T.team.me.id ? (this.on ? this.T.player.kid : null) : this.mateOf(m)?.kid) : null; if (!kid && !s.rig) { s.sword.visible = false; for (const a of s.armor) a.visible = false; continue; } const long = 1 + (m.kid ? Math.min(5, B.K.pieces - m.left) * 0.1 : 0); s.sword.geometry = this.swordG[m.kind % 8];
      if (kid) {
        (kid.g as THREE.Object3D).updateWorldMatrix(true, true); this.set(s.sword, kid.elbows[0], 0, -0.29, 0.02, PI / 2 + 0.5, 0, long); const A = s.armor, h = kid.head, b = kid.torso; const at = (i: number, bone: THREE.Object3D, x: number, y: number, z: number, rx: number, ry: number, k: number) => { if (i < m.left) this.set(A[i], bone, x, y, z, rx, ry, k); else A[i].visible = false; };
        at(0, h, 0, 0.1, -0.02, -0.12, 0, 0.98); at(1, b, 0, 0.36, 0.27, 0, 0, 0.92); at(2, b, 0, -0.02, -0.3, 0.1, 0, 0.9); at(3, b, -0.36, 0.63, 0, 0, 0, 1); at(4, b, 0.36, 0.63, 0, 0, 0, 1);
      } else {
        const r = s.rig!; this.beast(r, m); r.m.g.updateWorldMatrix(true, true); this.set(s.sword, r.m.elbows[0], 0, -0.46, 0.02, PI / 2 + 0.5, 0, 1.3); const at = (i: number, x: number, y: number, z: number, rx: number, ry: number, k: number) => { if (i < m.left) this.set(s.armor[i], r.m.inner, x, y, z, rx, ry, k); else s.armor[i].visible = false; }; const w = r.wide; at(0, 0, r.tall - 0.3, 0, 0, 0, 1.15); at(1, 0, 0.6, w + 0.12, 0, 0, 1.4); at(2, 0, 0.5, -w - 0.05, 0, 0, 1.5); at(3, -w - 0.02, 1.12, 0, 0, 0, 1.3); at(4, w + 0.02, 1.12, 0, 0, 0, 1.3);
      }
      const me = m === B.me && this.on, wind = m.move === 'wind', k = (m.boss ? 1.9 : m.kid ? 1 : 1.35) * (wind ? 1.25 + Math.sin(t * 24) * 0.12 : m.star >= 1 ? 1.15 + Math.sin(t * 7) * 0.08 : 1); this.rings.setMatrixAt(n, this.m4.compose(P.copy(this.w(m)).setY(CASTLE.y + 0.03 + n * 0.002), this.qt.identity(), Sc.set(k, 1, k))); this.col.setHex(wind ? 0xff5a2a : me ? 0xffe14d : m.side ? 0xff7a6a : 0x4aa3ff); if (m.star >= 1) this.col.lerp(WHITE, 0.3 + Math.sin(t * 7) * 0.3); this.rings.setColorAt(n++, this.col);
    }
    this.rings.visible = n > 0; this.rings.count = n; if (n) { this.rings.instanceMatrix.needsUpdate = true; this.rings.instanceColor!.needsUpdate = true; }
    for (const l of this.loose) if (l.t > 0) { l.t -= dt; const q = l.q; if (l.t <= 0) { q.visible = false; continue; } l.v.y -= 16 * dt; q.position.addScaledVector(l.v, dt); if (q.position.y < CASTLE.y + 0.2 && l.v.y < 0) { q.position.y = CASTLE.y + 0.2; l.v.y *= -0.5; l.v.x *= 0.6; l.v.z *= 0.6; l.w.multiplyScalar(0.5); } q.quaternion.multiply(this.qt.setFromEuler(E.set(l.w.x * dt, l.w.y * dt, l.w.z * dt))); const s = Math.min(1, l.t * 3); q.matrix.compose(q.position, q.quaternion, Sc.setScalar(s)); q.matrixWorldNeedsUpdate = true; }
    const c = [0, 0, 0], cheer = Math.max(this.hype, B.s?.phase === 'over' ? 1 : 0); this.seats.forEach((s, i) => { const j = Math.abs(Math.sin(t * (5 + (i % 4)) + i)) * (0.05 + 0.4 * cheer); this.crowd[s.k].set(c[s.k]++, s.x, s.y + j, s.z, 0, s.f + Math.sin(t + i) * 0.15, Math.sin(t * 3 + i * 2) * (0.05 + 0.1 * cheer), 1); }); for (const f of this.crowd) f.done();
    const H = this.host, me = this.T.player.position, d = me.distanceTo(this.L.host), near = !this.on && d < 14; H.g.rotation.y = this.on ? Math.atan2(CASTLE.x - this.L.host.x, CASTLE.z - this.L.host.z) : near ? Math.atan2(me.x - this.L.host.x, me.z - this.L.host.z) : 0.5; poseMonster(H, t, { emo: cheer > 0.3 ? 'laugh' : 'happy', talk: this.talk > 0 ? 1 : 0, waveL: near ? 0.5 + 0.5 * Math.sin(t * 6) : 0, cheer: cheer * 0.7, hop: cheer > 0.4 ? Math.abs(Math.sin(t * 8)) * 0.2 : 0 }); H.arms[0].rotation.set(-1, 0, 0);
    if (near && d < 9 && (this.hi -= dt) <= 0) { this.hi = 60; this.talk = 2; say('Halt! Who wants to be a pillow knight?', this.L.voice); }
  }
}
const P = V(), Sc = V(), E = new THREE.Euler();
