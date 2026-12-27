// The basketball court in the park, everything that stands still: the painted floor, two hoops, the
// stands with the fans, the big board with the score, benches, the rack with the ball and lamps.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { staticBox } from '../../engine/physics';
import { SMALL } from '../../engine/cull';
import { thin } from '../../engine/thin';
import { bakeMonster, Flock } from '../../actors/bake';
import { Kit } from '../kit';
import { shine } from '../park/ride';
import { CX, CZ, FLOOR, HL, HW, RIM, RIM_Y, THREE_R } from './match';
import { TEAM_COL } from './ballers';

type World = InstanceType<R['World']>;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const STAND_Z = CZ - 8.9;

/** the floor: painted planks, two keys, the arcs and a laughing monster in the middle */
function floorTex() {
  const W = 2 * (HL + 0.8), D = 2 * (HW + 0.6), k = 2048 / W, c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(D * k); const x = c.getContext('2d')!, X = (m: number) => (m + W / 2) * k, Z = (m: number) => (m + D / 2) * k, L = 0.1 * k;
  x.fillStyle = '#ef8a4c'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 44; i++) for (let j = 0; j < 7; j++) { x.fillStyle = ['#f0905299', '#e8804399', '#f39a5e99', '#ec874a99'][(i * 7 + j * 3 + ((i * j) % 5)) % 4]; x.fillRect(((j + (i % 3) * 0.33) * c.width) / 6.4 - 160, (i * c.height) / 44, c.width / 6.4 - 2, c.height / 44 - 1.5); }
  x.fillStyle = '#23305a'; x.fillRect(0, 0, c.width, Z(-HW)); x.fillRect(0, Z(HW), c.width, c.height); x.fillRect(0, 0, X(-HL), c.height); x.fillRect(X(HL), 0, c.width, c.height);
  x.lineWidth = L; x.strokeStyle = '#ffffff'; x.lineCap = 'round';
  for (const s of [-1, 1]) { const col = '#' + TEAM_COL[s > 0 ? 0 : 1].toString(16).padStart(6, '0'), rim = s * 10.95; x.fillStyle = col + '40'; x.beginPath(); x.arc(X(rim), Z(0), THREE_R * k, 0, 7); x.save(); x.beginPath(); x.rect(s > 0 ? X(rim - THREE_R - 0.2) : X(-HL), Z(-HW), (THREE_R + 2) * k, 2 * HW * k); x.clip(); x.beginPath(); x.arc(X(rim), Z(0), THREE_R * k, 0, 7); x.fill(); x.stroke(); x.restore(); x.fillStyle = col; x.fillRect(s > 0 ? X(HL - 5.4) : X(-HL), Z(-2.1), 5.4 * k, 4.2 * k); x.strokeRect(s > 0 ? X(HL - 5.4) : X(-HL), Z(-2.1), 5.4 * k, 4.2 * k); x.beginPath(); x.arc(X(s * (HL - 5.4)), Z(0), 1.5 * k, 0, 7); x.stroke(); x.beginPath(); x.arc(X(rim), Z(0), 1.1 * k, 0, 7); x.stroke(); }
  x.strokeRect(X(-HL), Z(-HW), 2 * HL * k, 2 * HW * k); x.beginPath(); x.moveTo(X(0), Z(-HW)); x.lineTo(X(0), Z(HW)); x.stroke();
  // the monster in the middle
  const cx = X(0), cz = Z(0), r = 2.05 * k; x.fillStyle = '#7a5cff'; x.beginPath(); x.arc(cx, cz, r, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#6a4cf0'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * r * 0.35, cz - r * 0.9); x.quadraticCurveTo(cx + s * r * 0.95, cz - r * 1.25, cx + s * r * 0.8, cz - r * 0.55); x.fillStyle = '#ffe14d'; x.fill(); } for (const s of [-1, 1]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + s * r * 0.36, cz - r * 0.22, r * 0.29, 0, 7); x.fill(); x.fillStyle = '#2b2350'; x.beginPath(); x.arc(cx + s * r * 0.31, cz - r * 0.18, r * 0.14, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + s * r * 0.27, cz - r * 0.24, r * 0.05, 0, 7); x.fill(); } x.fillStyle = '#2b2350'; x.beginPath(); x.moveTo(cx - r * 0.6, cz + r * 0.2); x.quadraticCurveTo(cx, cz + r * 1.05, cx + r * 0.6, cz + r * 0.2); x.closePath(); x.fill(); x.fillStyle = '#ff7ab8'; x.beginPath(); x.ellipse(cx, cz + r * 0.52, r * 0.26, r * 0.12, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; for (const s of [-0.36, 0, 0.36]) { x.beginPath(); x.moveTo(cx + r * (s - 0.12), cz + r * 0.2); x.lineTo(cx + r * (s + 0.12), cz + r * 0.2); x.lineTo(cx + r * s, cz + r * 0.38); x.fill(); }
  return { map: tex(c), W, D };
}
export function ballTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#f07a2a'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? '#e06c1f66' : '#ff924855'; x.fillRect(Math.random() * 256, Math.random() * 128, 2, 2); } x.strokeStyle = '#3a1d0c'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 64); x.lineTo(256, 64); for (const q of [32, 96, 160, 224]) { x.moveTo(q, 0); x.lineTo(q, 128); } x.stroke(); return tex(c);
}

export class Place {
  readonly group = new THREE.Group(); readonly nets: THREE.Mesh[] = []; readonly heads: THREE.Group[] = []; private board: THREE.CanvasTexture; private bc: HTMLCanvasElement; readonly fans: { f: Flock; at: { x: number; y: number; z: number; ry: number; ph: number }[] }[] = []; readonly arrow: THREE.Mesh; private bulbs: [number, number, number, number][] = []; readonly box = new THREE.Box3(V(CX - 16, -1, CZ - 14), V(CX + 16, 9, CZ + 11));
  constructor(scene: THREE.Object3D, RAPIER: R, world: World) {
    scene.add(this.group); this.group.name = 'court'; const { map, W, D } = floorTex(), g = this.group;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map, color: 0xc4bcb6, roughness: 0.62 })); floor.rotation.x = -PI / 2; floor.position.set(CX, FLOOR, CZ); floor.receiveShadow = true; g.add(floor);
    const k = new Kit(); k.box(W + 0.3, 0.08, D + 0.3, 0x1b2446, CX, FLOOR - 0.045, CZ);
    // soft bumpers behind the hoops, candy striped
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const z = CZ - HW + (i + 0.5) * ((2 * HW) / 12); if (Math.abs(z - CZ) < 1) continue; k.add(new THREE.CapsuleGeometry(0.24, 0.66, 5, 10), [0xff5c7a, 0xffffff][i % 2], CX + s * (HL + 0.62), 0.26, z, { rx: PI / 2 }); }
    // hoops: pole, padding, arm; the glass and the rim move when somebody hangs on them
    for (const t of [0, 1]) {
      const s = t ? -1 : 1, r = RIM[t], px = CX + s * (HL + 0.62), col = TEAM_COL[t]; k.cyl(0.15, 0.19, 3.9, 0x2b3350, px, 1.95, CZ).cyl(0.29, 0.29, 1.7, col, px, 0.9, CZ).cyl(0.31, 0.31, 0.1, 0xffffff, px, 1.72, CZ).box(1.35, 0.16, 0.16, 0x2b3350, px - s * 0.6, 3.7, CZ).box(1.3, 0.1, 0.1, 0x2b3350, px - s * 0.6, 3.25, CZ, { rz: s * 0.45 }); staticBox(RAPIER, world, px, 1.9, CZ, 0.24, 1.9, 0.24);
      const h = new THREE.Group(); h.position.set(CX + s * 11.42, 3.62, CZ); g.add(h); this.heads.push(h); const b = new Kit(); b.box(0.08, 1.3, 2.1, 0xfdfdfd, 0, 0, 0).box(0.1, 0.09, 2.2, col, 0, 0.66, 0).box(0.1, 0.09, 2.2, col, 0, -0.66, 0); for (const q of [-1, 1]) b.box(0.1, 1.4, 0.09, col, 0, 0, q * 1.06).box(0.02, 0.5, 0.07, 0xff5d3a, -s * 0.05, -0.08, q * 0.34); b.box(0.02, 0.07, 0.75, 0xff5d3a, -s * 0.05, 0.17, 0).box(0.02, 0.07, 0.75, 0xff5d3a, -s * 0.05, -0.32, 0).add(new THREE.TorusGeometry(0.36, 0.035, 8, 30), 0xff5d3a, r.x - (CX + s * 11.42), RIM_Y - 3.62, 0, { rx: PI / 2 }).box(0.14, 0.06, 0.22, 0xff5d3a, -s * 0.09, RIM_Y - 3.62, 0); shine(b.mesh(h, { roughness: 0.5 }), 0.45);
      const net = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.21, 0.52, 14, 4, true), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })); net.position.set(r.x - h.position.x, RIM_Y - 3.62 - 0.27, 0); h.add(net); this.nets.push(net);
    }
    // the stands behind the far side line: three steps, a rail of flags
    const SW = 21; for (let i = 0; i < 3; i++) { k.box(SW, 0.42, 1.05, [0x4f8fe8, 0xffc83d, 0xff6f91][i], CX, 0.21 + i * 0.42, STAND_Z - i * 1.05).box(SW, 0.09, 0.42, 0xfff3dc, CX, 0.47 + i * 0.42, STAND_Z - i * 1.05 + 0.1); if (i) k.box(SW, i * 0.42, 0.95, 0x3a4a80, CX, i * 0.21, STAND_Z - i * 1.05); } staticBox(RAPIER, world, CX, 0.62, STAND_Z - 1.05, SW / 2, 0.62, 1.6);
    // players' bench on both sides of the stands' foot
    for (const s of [-1, 1]) { k.box(4.6, 0.12, 0.55, TEAM_COL[s > 0 ? 1 : 0], CX + s * 7.6, 0.5, CZ - HW - 1.15); for (const q of [-1.9, 1.9]) k.box(0.14, 0.48, 0.45, 0x2b3350, CX + s * 7.6 + q, 0.24, CZ - HW - 1.15); }
    // the big board
    for (const s of [-1, 1]) { k.cyl(0.13, 0.16, 6.6, 0x2b3350, CX + s * 3.9, 3.3, STAND_Z - 3.1); thin.add(staticBox(RAPIER, world, CX + s * 3.9, 2, STAND_Z - 3.1, 0.16, 2, 0.16).handle); } k.box(8.6, 2.5, 0.3, 0x2b2350, CX, 5.05, STAND_Z - 3.1).box(8.9, 0.16, 0.42, 0xffc83d, CX, 6.36, STAND_Z - 3.1).box(8.9, 0.16, 0.42, 0xffc83d, CX, 3.74, STAND_Z - 3.1); for (let i = 0; i <= 14; i++) k.ball(0.09, [0xffe14d, 0xff7ab8, 0x6bd0ff][i % 3], CX - 4.3 + i * 0.614, 6.5, STAND_Z - 3.0);
    this.bc = document.createElement('canvas'); this.bc.width = 1024; this.bc.height = 288; this.board = tex(this.bc); const bm = new THREE.Mesh(new THREE.PlaneGeometry(8.3, 2.334), new THREE.MeshBasicMaterial({ map: this.board, toneMapped: false })); bm.position.set(CX, 5.05, STAND_Z - 2.94); g.add(bm);
    // the rack for the ball, water bottles
    { const x = CX + 4.6, z = CZ + HW + 1.25; k.box(1.8, 0.08, 0.5, 0x2b3350, x - 0.45, 0.55, z); for (const a of [-3.2, 1]) for (const c of [-1, 1]) k.cyl(0.03, 0.03, 0.56, 0x2b3350, x + a * 0.4, 0.28, z + c * 0.2); for (const q of [-0.9, 0]) k.add(new THREE.TorusGeometry(0.2, 0.035, 6, 20), 0xffc83d, x + q, 0.63, z, { rx: PI / 2 }); for (let i = 0; i < 4; i++) k.cyl(0.055, 0.055, 0.2, [0x6bd0ff, 0xff7ab8, 0x9be15d, 0xffe14d][i], x - 0.34 + (i % 2) * 0.68, 0.7, z - 0.12 + (i >> 1) * 0.22).cyl(0.028, 0.028, 0.06, 0xffffff, x - 0.34 + (i % 2) * 0.68, 0.83, z - 0.12 + (i >> 1) * 0.22); }
    // lamps at the four corners
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = CX + sx * (HL + 1.3), z = CZ + sz * (HW + 1.1); if (sz > 0) { k.cyl(0.07, 0.11, 1.1, 0x2b3350, x, 0.55, z).ball(0.24, 0xffe9b0, x, 1.25, z); this.bulbs.push([x, 1.25, z, 0xffd890]); } else { k.cyl(0.09, 0.14, 5.6, 0x2b3350, x, 2.8, z).ball(0.32, 0xffe9b0, x, 5.8, z).box(0.9, 0.12, 0.5, 0x2b3350, x, 5.5, z); this.bulbs.push([x, 5.8, z, 0xffe0a0]); thin.add(staticBox(RAPIER, world, x, 2, z, 0.14, 2, 0.14).handle); } }
    const m = k.mesh(g, { roughness: 0.6 }); shine(m, 0.25); m.userData.noCollide = true;
    // over the hoop of the child's team
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 4), new THREE.MeshBasicMaterial({ color: 0xffe14d, toneMapped: false })); this.arrow.rotation.x = PI; this.arrow.visible = false; g.add(this.arrow);
    // the fans: three kinds of monsters
    const looks = [{ color: 0xff9ecb, shape: 'round', eyes: 2, top: 'ears', size: 0.74 }, { color: 0x7fd8ff, shape: 'pear', eyes: 1, top: 'antenna', size: 0.74 }, { color: 0x9be15d, shape: 'egg', eyes: 3, top: 'horns', teeth: 'grin', size: 0.74 }], rows: { x: number; y: number; z: number; ry: number; ph: number }[][] = [[], [], []];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const n = r * 9 + i; if ((n * 7) % 11 === 3) continue; rows[(n * 5 + r) % 3].push({ x: CX - 9.2 + i * 2.3 + (r % 2) * 0.7 + Math.sin(n * 3.1) * 0.2, y: 0.42 + r * 0.42, z: STAND_Z - r * 1.05 + 0.05, ry: Math.sin(n * 2.3) * 0.25, ph: n * 1.37 }); }
    looks.forEach((l, i) => { const f = new Flock(bakeMonster(l, { emo: 'laugh', cheer: 0.75 }), rows[i].length, g); f.mesh.layers.set(SMALL); f.mesh.userData.noCollide = true; f.mesh.castShadow = false; f.light(30); this.fans.push({ f, at: rows[i] }); });
    g.traverse((o) => { o.userData.noCollide = true; });
  }
  lights(put: (kind: 'bulb', x: number, y: number, z: number, c: number) => void) { for (const [x, y, z, c] of this.bulbs) put('bulb', x, y, z, c); }
  /** `hype` 0..1: how wild the fans are */
  update(t: number, hype: number, net: number[], bend: number[], /** the hoop with the arrow over it */ arrow: 0 | 1 | null) {
    for (const { f, at } of this.fans) { at.forEach((q, i) => { const j = Math.abs(Math.sin(t * (4.5 + hype * 4) + q.ph)), wave = Math.max(0, Math.sin(t * 2.2 - q.x * 0.5)); f.set(i, q.x, q.y + j * (0.04 + hype * 0.42) + wave * 0.05, q.z, 0, q.ry + Math.sin(t * 1.3 + q.ph) * 0.15, Math.sin(t * 5 + q.ph) * 0.1 * hype, 1, (1 - j) * 0.1 * (0.3 + hype)); }); f.done(); }
    for (let i = 0; i < 2; i++) { const n = net[i], b = bend[i], w = Math.sin(n * 30) * n * 0.5; this.nets[i].scale.set(1 + w, 1 + n * 0.8, 1 - w * 0.6); this.heads[i].rotation.z = (i ? -1 : 1) * Math.sin(b * 16) * 0.09 * b + (i ? -1 : 1) * 0.06 * Math.min(1, b); }
    this.arrow.visible = arrow != null; if (arrow != null) { this.arrow.position.set(RIM[arrow].x, RIM_Y + 1.95 + Math.sin(t * 5) * 0.16, CZ); this.arrow.rotation.y = t * 2.4; }
  }
  /** what the board says: the score of a game (with a sum after the child scored), or a row of hits */
  show(b: { a: number; b: number; ai: string; bi: string; sum?: string; goal: number } | { row: number } | { text: string } | { word: string; who: { name: string; n: number; turn: boolean }[] }) {
    const c = this.bc, x = c.getContext('2d')!, w = c.width, h = c.height; x.fillStyle = '#1b2140'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; const T = (s: string, cx: number, cy: number, px: number, col: string, wt = 700) => { x.fillStyle = col; x.font = `${wt} ${px}px Fredoka, system-ui, sans-serif`; x.fillText(s, cx, cy); };
    if ('word' in b) b.who.forEach((q, i) => { const y = h * (i ? 0.74 : 0.27); if (q.turn) { x.fillStyle = '#33407a'; x.beginPath(); x.roundRect(14, y - 64, w - 28, 128, 30); x.fill(); } T(q.name, 190, y + 6, q.name.length > 6 ? 66 : 84, i ? '#ff8a94' : '#8fc4ff'); [...b.word].forEach((c, k) => T(c, 440 + k * 122, y + 8, 112, k < q.n ? '#ffe14d' : '#4a558c')); });
    else if ('row' in b) T(`${b.row >= 3 ? '🔥' : '🏀'} ${b.row}`, w / 2, h / 2 + 10, 210, b.row >= 3 ? '#ff9a3a' : '#5ee07a'); else if ('text' in b) T(b.text, w / 2, h / 2 + 6, 120, '#ffe14d');
    else { for (const [i, n, ic] of [[0, b.a, b.ai], [1, b.b, b.bi]] as const) { x.fillStyle = i ? '#e8434f' : '#2f7fe0'; x.beginPath(); x.roundRect(i ? w - 390 : 20, 20, 370, h - 40, 34); x.fill(); T(ic, i ? w - 95 : 115, h / 2 + 8, 110, '#fff'); T(String(n), i ? w - 255 : 275, h / 2 + 14, 220, '#fff'); } if (b.sum) { const [p, q] = b.sum.split('='); T(p.trim(), w / 2, h / 2 - 46, 66, '#ffe14d'); T('= ' + q.trim(), w / 2, h / 2 + 44, 92, '#ffe14d'); } else { T('🏀', w / 2, h / 2 - 38, 96, '#fff'); T(`to ${b.goal}`, w / 2, h / 2 + 68, 58, '#9fb0e8'); } }
    this.board.needsUpdate = true;
  }
}
