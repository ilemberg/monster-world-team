// The yacht at the dock: a big white monster boat you can walk all over. Main deck with a hot
// tub and sun beds, a cabin with a sofa, stairs to the top deck with the wheel, and a slide
// into the sea. Its own space: +z is the front, y 0 is the water.
import * as THREE from 'three';
import { flame } from './planeModel';
import type { R } from '../engine/physics';
import type { Usable } from './interiors';
import { Kit } from './kit';
import { thin } from '../engine/thin';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type World = InstanceType<R['World']>;
const DECK = 2.0, TOP = 4.45, HALF = 3.0;
const WHITE = 0xd4d0c6, TEAK = 0xb98a58, GOLD = 0xffc928, STEEL = 0xb4bcc9, INK = 0x1f2338;
/** each yacht has a name and colours of its own */
export interface YachtLook { name: string; navy: number; pink: number; cushion: number; captain: number; guest: number }
const SEA_BURP: YachtLook = { name: 'SEA BURP', navy: 0x2b3f7a, pink: 0xff5ca8, cushion: 0xff8a5c, captain: 0x2ec4b6, guest: 0xffa53d };
/** how wide the boat is at z */
const wide = (z: number) => (z > 2 ? HALF * Math.sqrt(Math.max(0, 1 - ((z - 2) / 10.6) ** 2)) : HALF * (1 - Math.max(0, -z - 4) * 0.018));

export interface YachtHooks { sit(p: THREE.Vector3, facing: number, name: string, camYaw: number): void; slide(curve: THREE.CatmullRomCurve3): void }

export class Yacht {
  readonly g = new THREE.Group();
  readonly prop = new THREE.Group();
  readonly pos: THREE.Vector3; yaw: number; speed = 0; driven = false; anchor = false; /** where it belongs; `mooring`: it slides back in there */ readonly home: THREE.Vector3; mooring = false; readonly turbo = 44; readonly flames: THREE.Object3D[] = [-1.5, 1.5].map((x) => flame(this.g, x, 0.7, -10.6, 0.55, 5));
  readonly seat = new THREE.Vector3(0, TOP + 0.62, 2.0);
  readonly len = 11; readonly max = 22; readonly turn = 1.05; readonly draft = 1.3; readonly half = 2.6;
  /** what the driving, the camera and the prompts need to know about a boat you walk about on */
  readonly big = true; readonly title = 'yacht'; readonly camUp = 5; readonly camFar = 16; readonly high = 8;
  readonly handles = new Set<number>();
  hooks: YachtHooks | null = null;
  /** let go near its place: it slides back in by itself */
  moor() { this.mooring = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z) < 45; }
  private body: InstanceType<R['RigidBody']>;
  /** its body, for whoever looks for things in the sea */ get hull() { return this.body.handle; }
  private captain: any; private bather: any;
  private t = 0; private talk = 0;
  private flag: THREE.Mesh; private bulbs: THREE.MeshBasicMaterial;
  private tub: THREE.Mesh;
  private slideC: THREE.CatmullRomCurve3;
  private spots: { u: Usable; at: THREE.Vector3 }[] = [];

  constructor(parent: THREE.Object3D, RAPIER: R, world: World, private water: number, x: number, z: number, yaw: number, look: YachtLook = SEA_BURP) {
    const NAVY = look.navy, PINK = look.pink, CUSHION = look.cushion; this.home = new THREE.Vector3(x, water, z); this.pos = this.home.clone(); this.yaw = yaw; parent.add(this.g);
    const g = this.g, k = new Kit();
    // ---- the hull: a smooth skin over cross sections, navy below, white above, a pink line between
    {
      const rows = 28, prof = [[0, -1.2], [0.55, -0.95], [0.86, -0.35], [0.95, 0.15], [0.955, 0.42], [0.99, 1.2], [1, DECK + 0.05]], cols = [NAVY, NAVY, NAVY, PINK, WHITE, WHITE, WHITE].map((c) => new THREE.Color(c));
      const P: number[] = [], C: number[] = [], pt = (r: number, i: number, s: number) => { const zz = -10.4 + (r / rows) * 23, w = Math.max(0.02, wide(zz)), [u, y] = prof[i], bow = Math.max(0, (zz - 6) / 6.6), yy = y > 0 ? y * (1 + bow * bow * 0.3) : y * (1 - bow * bow * 0.7); return [s * w * (y < 1.5 ? u * (1 - bow * 0.35 * (1 - Math.max(0, y) / DECK)) : u), yy, zz + (y > 0 ? bow * y * 0.25 : 0)]; };
      const tri = (a: number[], b: number[], c: number[], col: THREE.Color) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(col.r, col.g, col.b); };
      for (const s of [-1, 1]) for (let i = 0; i < prof.length - 1; i++) {
        for (let r = 0; r < rows; r++) { const a = pt(r, i, s), b = pt(r + 1, i, s), c = pt(r + 1, i + 1, s), d = pt(r, i + 1, s); if (s > 0) { tri(a, c, b, cols[i]); tri(a, d, c, cols[i]); } else { tri(a, b, c, cols[i]); tri(a, c, d, cols[i]); } }
        const a = pt(0, i, s), d = pt(0, i + 1, s), m0 = [0, a[1], a[2]], m1 = [0, d[1], d[2]]; if (s > 0) { tri(a, m0, m1, cols[i]); tri(a, m1, d, cols[i]); } else { tri(a, m1, m0, cols[i]); tri(a, d, m1, cols[i]); }
      }
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); h.computeVertexNormals();
      const m = new THREE.Mesh(h, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.4 })); m.castShadow = m.receiveShadow = true; g.add(m);
    }
    // ---- the deck: planks, a low wall round the edge with a gap to step in and one at the back
    const outline = (y: number, inset: number) => { const s = new THREE.Shape(), pts: [number, number][] = []; for (let i = 0; i <= 30; i++) { const zz = -10.4 + i * 0.765; pts.push([Math.max(0.05, wide(zz) - inset), zz]); } pts.forEach(([a, b], i) => (i ? s.lineTo(a, -b) : s.moveTo(a, -b))); [...pts].reverse().forEach(([a, b]) => s.lineTo(-a, -b)); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0); };
    k.add(outline(DECK, 0), TEAK);
    for (let i = -9; i <= 9; i++) { const xx = i * 0.31; let z1 = 12; while (z1 > -10 && wide(z1) < Math.abs(xx) + 0.08) z1 -= 0.2; k.box(0.025, 0.01, z1 + 10.3, 0x8a6038, xx, DECK + 0.006, (z1 - 10.3) / 2); }
    const gap = (s: number, zz: number) => zz > -4.4 && zz < -2.6 && s !== 0;
    for (const s of [-1, 1]) for (let zz = -10.2; zz < 12.2; zz += 0.62) {
      if (gap(s, zz + 0.31)) continue;
      const a = wide(zz) - 0.06, b = Math.max(0, wide(zz + 0.62) - 0.06), l = Math.hypot(b - a, 0.62), ry = Math.atan2(s * (b - a), 0.62);
      k.box(0.12, 0.34, l + 0.03, WHITE, (s * (a + b)) / 2, DECK + 0.17, zz + 0.31, { ry }); k.box(0.07, 0.06, l + 0.03, STEEL, (s * (a + b)) / 2, DECK + 0.92, zz + 0.31, { ry });
      k.cyl(0.025, 0.025, 0.6, STEEL, s * a, DECK + 0.62, zz, {}, 6);
    }
    for (const s of [-1, 1]) k.box(1.7, 0.34, 0.12, WHITE, s * 1.95, DECK + 0.17, -10.3);
    // the swim step at the back, down by the water
    k.box(4.6, 0.16, 1.5, TEAK, 0, 0.42, -11.1); k.box(4.7, 0.1, 1.55, WHITE, 0, 0.32, -11.1);
    for (let i = 0; i < 4; i++) k.box(1.9, 0.12, 0.42, TEAK, 0, 0.72 + i * 0.36, -10.75 + i * 0.12);
    // ---- the cabin: open at the back, big windows, a sofa, a table, a little kitchen
    const z0 = -2.6, z1 = 4.4, cw = 2.05;
    for (const s of [-1, 1]) {
      k.box(0.12, 0.75, z1 - z0, WHITE, s * cw, DECK + 0.375, (z0 + z1) / 2); k.box(0.14, 0.42, z1 - z0, WHITE, s * cw, TOP - 0.31, (z0 + z1) / 2);
      for (let i = 0; i <= 4; i++) k.box(0.15, 2.3, 0.16, i % 4 ? NAVY : WHITE, s * cw, DECK + 1.15, z0 + (i * (z1 - z0)) / 4);
      k.box(0.15, 0.08, z1 - z0 + 0.1, GOLD, s * (cw + 0.02), DECK + 0.8, (z0 + z1) / 2);
    }
    k.box(cw * 2, 0.75, 0.12, WHITE, 0, DECK + 0.375, z1); k.box(cw * 2, 0.42, 0.14, WHITE, 0, TOP - 0.31, z1); for (const xx of [-0.7, 0.7]) k.box(0.12, 1.3, 0.12, NAVY, xx, DECK + 1.3, z1);
    k.box(0.7, 0.36, 3.2, PINK, -1.6, DECK + 0.3, 1.0); k.box(0.22, 0.6, 3.2, PINK, -1.9, DECK + 0.62, 1.0); for (const zz of [0, 1, 2]) k.ball(0.22, [GOLD, 0x5ce1e6, 0x9be15d][zz], -1.72, DECK + 0.66, zz, { sx: 0.5 });
    k.cyl(0.55, 0.55, 0.07, TEAK, -0.35, DECK + 0.6, 1.0, {}, 20); k.cyl(0.07, 0.2, 0.6, STEEL, -0.35, DECK + 0.3, 1.0); k.ball(0.14, 0xff5d73, -0.45, DECK + 0.74, 0.9); k.ball(0.14, GOLD, -0.22, DECK + 0.74, 1.1); k.cyl(0.28, 0.16, 0.12, 0xffffff, -0.33, DECK + 0.68, 1.0, {}, 16);
    k.box(0.6, 0.95, 2.6, WHITE, 1.65, DECK + 0.48, 2.6); k.box(0.66, 0.06, 2.7, TEAK, 1.63, DECK + 0.98, 2.6); k.box(0.5, 0.05, 0.6, INK, 1.65, DECK + 1.02, 3.3); k.cyl(0.12, 0.1, 0.24, 0xff5d73, 1.65, DECK + 1.12, 3.3); k.cyl(0.1, 0.1, 0.3, 0x9be15d, 1.65, DECK + 1.14, 2.2);
    k.box(1.6, 0.02, 2.6, 0x5ce1e6, 0.2, DECK + 0.012, 1.0); k.box(1.3, 0.024, 2.3, 0xe8f6f2, 0.2, DECK + 0.012, 1.0);
    // ---- stairs up on the right side of the back deck, the top deck and its rails
    const sz0 = -6.4, n = 9; for (let i = 0; i < n; i++) { const u = (i + 1) / n; k.box(1.0, 0.1, 0.5, TEAK, 1.35, DECK + (TOP - DECK) * u - 0.05, sz0 + (z0 - sz0) * (i + 0.5) / n); }
    for (const xx of [0.83, 1.87]) { const l = Math.hypot(z0 - sz0, TOP - DECK), a = Math.atan2(TOP - DECK, z0 - sz0); k.box(0.07, 0.16, l, WHITE, xx, (DECK + TOP) / 2 - 0.12, (sz0 + z0) / 2, { rx: -a }); k.box(0.05, 0.05, l, STEEL, xx, (DECK + TOP) / 2 + 0.85, (sz0 + z0) / 2, { rx: -a }); }
    k.box(4.9, 0.16, z1 - z0 + 0.8, WHITE, 0, TOP - 0.08, (z0 + z1) / 2 + 0.2); k.box(4.6, 0.02, z1 - z0 + 0.5, TEAK, 0, TOP + 0.008, (z0 + z1) / 2 + 0.2);
    const rail = (x0: number, za: number, x1: number, zb: number) => { const l = Math.hypot(x1 - x0, zb - za), ry = Math.atan2(x1 - x0, zb - za); for (const y of [0.45, 0.9]) k.box(0.05, 0.05, l, STEEL, (x0 + x1) / 2, TOP + y, (za + zb) / 2, { ry }); const m = Math.max(1, Math.round(l / 1.2)); for (let i = 0; i <= m; i++) k.cyl(0.03, 0.03, 0.9, STEEL, x0 + ((x1 - x0) * i) / m, TOP + 0.45, za + ((zb - za) * i) / m, {}, 6); };
    rail(-2.35, z0 - 0.1, -2.35, z1 + 0.5); rail(2.35, z0 - 0.1, 2.35, -1.6); rail(2.35, -0.3, 2.35, z1 + 0.5); rail(-2.35, z1 + 0.5, 2.35, z1 + 0.5); rail(-2.35, z0 - 0.1, 0.8, z0 - 0.1);
    // the wheel, dials and a chair; a mast with lights, a radar and a flag
    k.box(1.9, 0.95, 0.5, WHITE, 0, TOP + 0.48, 3.4); k.box(2.0, 0.08, 0.7, NAVY, 0, TOP + 0.98, 3.3, { rx: 0.25 }); for (const [xx, c] of [[-0.6, 0xffffff], [-0.3, GOLD], [0.35, 0x9fe0ff], [0.65, 0xff5d73]]) k.cyl(0.11, 0.11, 0.04, c, xx, TOP + 1.03, 3.22, { rx: 0.25 }, 14);
    k.add(new THREE.TorusGeometry(0.34, 0.045, 8, 24), TEAK, 0, TOP + 0.95, 2.92, { rx: -0.35 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.box(0.04, 0.2, 0.04, TEAK, Math.sin(a) * 0.4, TOP + 0.95 + Math.cos(a) * 0.38, 2.92 + Math.cos(a) * 0.13, { rz: -a }); }
    k.box(0.75, 0.16, 0.65, CUSHION, 0, TOP + 0.52, 2.0); k.box(0.75, 0.75, 0.14, CUSHION, 0, TOP + 0.95, 1.66, { rx: -0.12 }); k.cyl(0.09, 0.25, 0.5, STEEL, 0, TOP + 0.25, 2.0);
k.cyl(0.04, 0.06, 3.4, STEEL, -2.2, TOP + 1.7, z0); k.ball(0.26, 0xffffff, -2.2, TOP + 1.9, z0, { sy: 0.8 }); k.box(0.9, 0.1, 0.13, INK, -2.2, TOP + 2.35, z0);
    // ---- the front: a hot tub, two sun beds, an anchor winch
    k.cyl(1.25, 1.3, 0.55, TEAK, 0, DECK + 0.275, 6.6, {}, 30); k.add(new THREE.TorusGeometry(1.2, 0.1, 8, 34), WHITE, 0, DECK + 0.56, 6.6, { rx: Math.PI / 2 }); k.box(0.9, 0.26, 0.4, TEAK, 0, DECK + 0.13, 5.15);
    for (const x of [-1.95, -0.75]) { k.box(0.72, 0.16, 1.9, CUSHION, x, DECK + 0.32, -8.0); k.box(0.72, 0.14, 0.8, CUSHION, x, DECK + 0.6, -9.05, { rx: 0.7 }); k.box(0.6, 0.24, 1.7, WHITE, x, DECK + 0.12, -8.0); k.ball(0.18, WHITE, x, DECK + 0.75, -9.05, { sx: 1.6, sy: 0.6 }); }
    k.cyl(0.28, 0.28, 0.5, STEEL, 0, DECK + 0.3, 10.0, { rz: Math.PI / 2 }); k.box(0.3, 0.3, 0.6, NAVY, 0, DECK + 0.15, 10.0);
    // life rings, portholes, lights along the hull, a name, and the monster face on the bow
    for (const s of [-1, 1]) { for (const zz of [-1, 2.6]) k.add(new THREE.TorusGeometry(0.3, 0.09, 8, 20), 0xff5d50, s * (cw + 0.12), DECK + 0.45, zz, { ry: Math.PI / 2 });
      for (let i = 0; i < 6; i++) { const zz = -8 + i * 2.1, xx = s * wide(zz) * 0.985; k.cyl(0.25, 0.25, 0.08, STEEL, xx, 1.25, zz, { rz: Math.PI / 2 }, 18); k.cyl(0.18, 0.18, 0.11, 0x223a66, xx, 1.25, zz, { rz: Math.PI / 2 }, 18); }
      const ez = 9.7, ex = wide(ez) * 0.93; k.ball(0.55, 0xffffff, s * ex, 1.75, ez, { sx: 0.6 }); k.ball(0.27, INK, s * (ex + 0.24), 1.75, ez + 0.16, { sx: 0.6 }); k.ball(0.08, 0xffffff, s * (ex + 0.38), 1.88, ez + 0.24);
      for (let i = 0; i < 6; i++) { const zz = 11.2 - i * 0.42; k.cone(0.12, 0.26, 0xfff6df, s * (wide(zz) * 0.8 + 0.06), 0.72, zz, { rx: Math.PI, sx: 0.6 }, 6); } }
    // ---- the slide: from the top deck round into the sea
    const S = this.slideC = new THREE.CatmullRomCurve3([[2.0, TOP + 0.25, -0.95], [3.0, TOP + 0.05, -0.95], [4.4, 3.5, -1.3], [5.3, 2.5, -2.8], [5.2, 1.6, -4.6], [4.9, 0.95, -6.4], [4.9, 0.75, -7.4]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    {
      const N = 40, M = 8, P: number[] = [], up = new THREE.Vector3(0, 1, 0), ring = (i: number) => { const p = S.getPointAt(i / N), t = S.getTangentAt(i / N), s = new THREE.Vector3().crossVectors(t, up).normalize(), u = new THREE.Vector3().crossVectors(s, t); return Array.from({ length: M + 1 }, (_, j) => { const a = Math.PI + (j / M) * Math.PI; return p.clone().addScaledVector(s, Math.cos(a) * 0.55).addScaledVector(u, Math.sin(a) * 0.5 + 0.2); }); };
      for (let i = 0; i < N; i++) { const a = ring(i), b = ring(i + 1); for (let j = 0; j < M; j++) for (const v of [a[j], b[j], a[j + 1], a[j + 1], b[j], b[j + 1]]) P.push(v.x, v.y, v.z); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.computeVertexNormals();
      const m = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.35, side: THREE.DoubleSide })); m.castShadow = true; g.add(m);
      for (const u of [0.35, 0.6]) { const p = S.getPointAt(u), xx = wide(p.z) - 0.1; k.box(p.x - xx, 0.08, 0.08, STEEL, (p.x + xx) / 2, p.y - 0.35, p.z); k.box(0.08, Math.max(0.1, p.y - 0.35 - DECK), 0.08, STEEL, xx, (p.y - 0.35 + DECK) / 2, p.z); }
    }
    k.mesh(g, { roughness: 0.55 });
    // glass, the tub's water, strings of lights, the flag, the propeller
    const gl = new Kit(); for (const s of [-1, 1]) gl.box(0.03, 1.12, z1 - z0, 0xffffff, s * cw, DECK + 1.4, (z0 + z1) / 2); gl.box(cw * 2, 1.12, 0.03, 0xffffff, 0, DECK + 1.4, z1); gl.box(2.0, 0.55, 0.03, 0xffffff, 0, TOP + 1.3, 3.75, { rx: -0.3 });
    { const m = gl.mesh(g, { color: 0x9fd8ff, transparent: true, opacity: 0.25, depthWrite: false, roughness: 0.1 }); m.castShadow = false; }
    this.tub = new THREE.Mesh(new THREE.CircleGeometry(1.15, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x55d4f5, emissive: 0x0a6a9a, emissiveIntensity: 0.6, roughness: 0.1 })); (this.tub.material as THREE.Material).userData.water = true; this.tub.position.set(0, DECK + 0.5, 6.6); g.add(this.tub);
    this.bulbs = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    { const b = new Kit(), cs = [0xff5ca8, GOLD, 0x5ce1e6, 0x9be15d]; let i = 0; for (const s of [-1, 1]) for (let u = 0; u <= 1; u += 0.06) b.ball(0.06, cs[i++ % 4], s * 2.42, TOP + 0.86 - Math.abs(Math.sin(u * Math.PI * 5)) * 0.14, z0 + u * (z1 - z0 + 0.4)); for (let u = 0; u <= 1; u += 0.1) b.ball(0.06, cs[i++ % 4], -2.3 + u * 4.6, TOP + 0.86 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.14, z1 + 0.57); const m = new THREE.Mesh(b.geo(), this.bulbs); g.add(m); }
    { const c = document.createElement('canvas'); c.width = 128; c.height = 80; const q = c.getContext('2d')!; q.fillStyle = '#' + PINK.toString(16).padStart(6, '0'); q.fillRect(0, 0, 128, 80); q.fillStyle = '#fff'; q.beginPath(); q.arc(64, 40, 26, 0, 7); q.fill(); q.fillStyle = '#1f2338'; q.beginPath(); q.arc(68, 40, 12, 0, 7); q.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.flag = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62, 8, 1).translate(0.5, 0, 0), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide })); this.flag.position.set(-2.2, TOP + 3.05, z0); this.flag.rotation.y = Math.PI / 2; g.add(this.flag); }
    { const c = document.createElement('canvas'); c.width = 512; c.height = 80; const q = c.getContext('2d')!; q.fillStyle = '#' + NAVY.toString(16).padStart(6, '0'); q.font = '700 62px Fredoka, system-ui'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(look.name, 256, 44); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const mt = new THREE.MeshStandardMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.53), mt); m.position.set(0, 1.45, -10.45); m.rotation.y = Math.PI; g.add(m); }
    this.prop.position.set(0, -0.8, -10.6); g.add(this.prop);
    // the captain on the top deck and a guest in the tub
    this.captain = makeMonster({ color: look.captain, shape: 'pear', eyes: 1, top: 'tuft', size: 0.62 }); this.captain.g.position.set(-1.4, TOP, 1.2); this.captain.g.rotation.y = 0.5; g.add(this.captain.g);
    { const h = new Kit(); h.cyl(0.42, 0.36, 0.22, 0xffffff, 0, 0.16, 0, {}, 20); h.cyl(0.38, 0.4, 0.1, INK, 0, 0.02, 0, {}, 20); h.box(0.5, 0.04, 0.3, INK, 0, 0, 0.36); h.ball(0.07, GOLD, 0, 0.12, 0.4); const m = h.mesh(g); m.position.set(-1.4, TOP + this.captain.top * 0.62 + 0.02, 1.2); m.rotation.y = 0.5; }
    this.bather = makeMonster({ color: look.guest, shape: 'round', eyes: 2, top: 'ears', size: 0.5 }); this.bather.g.position.set(-0.45, DECK + 0.12, 7.0); this.bather.g.rotation.y = 2.6; g.add(this.bather.g);

    // ---- what is solid: one body that goes where the yacht goes
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const solid = (w: number, h: number, d: number, xx: number, y: number, zz: number, rx = 0, ry = 0) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)); const id = world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(xx, y, zz).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }), this.body).handle; this.handles.add(id); thin.add(id); };
    solid(5.7, 2.6, 13.4, 0, DECK - 1.3, -3.7); solid(4.4, 2.6, 4.4, 0, DECK - 1.3, 5.2); solid(2.6, 2.6, 3.4, 0, DECK - 1.3, 9.1);
    for (const s of [-1, 1]) for (let zz = -10.2; zz < 12; zz += 1.24) { if (gap(s, zz + 0.62) || gap(s, zz + 0.2) || gap(s, zz + 1.0)) continue; const a = wide(zz), b = Math.max(0, wide(zz + 1.24)); solid(0.12, 0.95, Math.hypot(b - a, 1.24), (s * (a + b)) / 2 - s * 0.06, DECK + 0.47, zz + 0.62, 0, Math.atan2(s * (b - a), 1.24)); }
    for (const s of [-1, 1]) { solid(1.7, 0.6, 0.12, s * 1.95, DECK + 0.3, -10.3); solid(0.14, 2.4, z1 - z0, s * cw, DECK + 1.2, (z0 + z1) / 2); solid(0.05, 1.0, l0(z0, sz0), s < 0 ? 0.83 : 1.87, (DECK + TOP) / 2 + 0.5, (sz0 + z0) / 2, -Math.atan2(TOP - DECK, z0 - sz0)); }
    solid(4.6, 0.3, 1.5, 0, 0.36, -11.1); solid(1.9, 0.1, 2.1, 0, 1.2, -10.7, -1.15);
    solid(1.0, 0.12, l0(z0, sz0) + 0.1, 1.35, (DECK + TOP) / 2 - 0.06, (sz0 + z0) / 2, -Math.atan2(TOP - DECK, z0 - sz0));
    solid(cw * 2, 2.4, 0.12, 0, DECK + 1.2, z1); solid(0.75, 0.9, 3.2, -1.65, DECK + 0.25, 1.0); solid(0.7, 1.0, 2.6, 1.65, DECK + 0.5, 2.6); solid(0.9, 0.6, 0.9, -0.35, DECK + 0.3, 1.0);
    solid(4.9, 0.16, z1 - z0 + 0.8, 0, TOP - 0.08, (z0 + z1) / 2 + 0.2);
    solid(0.08, 1, z1 - z0 + 0.6, -2.35, TOP + 0.5, 1.1); solid(0.08, 1, 1.1, 2.35, TOP + 0.5, -2.15); solid(0.08, 1, 5.2, 2.35, TOP + 0.5, 2.3); solid(4.7, 1, 0.08, 0, TOP + 0.5, z1 + 0.5); solid(3.1, 1, 0.08, -0.8, TOP + 0.5, z0 - 0.1);
    solid(1.9, 1, 0.5, 0, TOP + 0.5, 3.4); solid(2.3, 0.45, 2.3, 0, DECK + 0.1, 6.6); solid(0.9, 0.26, 0.4, 0, DECK + 0.13, 5.15);
    for (const x of [-1.95, -0.75]) solid(0.72, 0.4, 2.6, x, DECK + 0.2, -8.3);
    this.place();

    // ---- what you can do on board
    const add = (at: [number, number, number], reach: number, verb: string, use: () => void) => this.spots.push({ at: new THREE.Vector3(...at), u: { p: new THREE.Vector3(), reach, verb: () => verb, use } });
    add([-1.4, TOP, 1.2], 1.5, 'Talk to the captain', () => this.speak());
    add([1.9, TOP, -0.95], 1.3, 'Slide into the sea', () => { const m = this.g.matrixWorld; this.hooks?.slide(new THREE.CatmullRomCurve3(this.slideC.getPoints(24).map((p) => p.applyMatrix4(m)))); });
    for (const x of [-1.95, -0.75]) add([x, DECK, -7.9], 1.5, 'Lie in the sun', () => this.hooks?.sit(this.world(x, DECK + 0.42, -7.9), this.yaw, 'sun bed', this.yaw + Math.PI));
    add([0.4, DECK, 6.2], 1.9, 'Get in the hot tub', () => this.hooks?.sit(this.world(0.45, DECK + 0.32, 6.4), this.yaw + 0.4, 'hot tub', this.yaw));
    add([-1.2, DECK, 1.0], 1.2, 'Sit down', () => this.hooks?.sit(this.world(-1.5, DECK + 0.5, 1.6), this.yaw + Math.PI / 2, 'sofa', this.yaw + Math.PI));
  }
  private world(x: number, y: number, z: number) { return new THREE.Vector3(x, y, z).applyMatrix4(this.g.matrixWorld); }
  private speak() { this.talk = 4; say(['Ahoy, little captain! The wheel is all yours!', 'I only crashed twice today. A new record!', 'If you see a whale, wave! It is very polite.', 'The hot tub is full of bubbles. Most of them are not mine.'][Math.floor(this.t) % 4], monsterVoice(17, 0.9)); }
  /** Is this spot on (or right by) the yacht? */
  near(p: THREE.Vector3, d = 0) { const q = this.g.worldToLocal(p.clone()); return Math.abs(q.z) < 12 + d && Math.abs(q.x) < 3.4 + d; }
  best(p: THREE.Vector3) {
    if (this.driven || p.y < this.water + 1 || !this.near(p, 1)) return null;
    let b: { u: Usable; d: number } | null = null;
    for (const s of this.spots) { const q = this.world(s.at.x, s.at.y, s.at.z), d = Math.hypot(q.x - p.x, q.z - p.z); if (Math.abs(q.y - p.y) < 1 && d < s.u.reach && (!b || d < b.d)) { s.u.p.copy(q); s.u.p.y += 2.1; b = { u: s.u, d }; } }
    return b;
  }
  /** where you stand after letting go of the wheel, and where you climb on from the water */
  helm() { return this.world(0.9, TOP + 0.05, 1.9); }
  stern() { return this.world(0.9, DECK + 0.05, -9.5); }
  /** put the solid parts where the boat is */
  place() {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, this.yaw, 0));
    this.body.setTranslation({ x: this.pos.x, y: this.water, z: this.pos.z }, true); this.body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    if (!this.driven) { this.g.position.set(this.pos.x, this.water, this.pos.z); this.g.rotation.set(0, this.yaw, 0, 'YXZ'); this.g.updateMatrixWorld(true); }
  }
  update(dt: number, near: boolean) {
    this.t += dt; if (!near) return; this.talk = Math.max(0, this.talk - dt);
    poseMonster(this.captain, this.t, { emo: this.talk > 0 ? 'laugh' : 'happy', talk: this.talk > 0 ? 1 : 0, waveR: Math.max(0, Math.sin(this.t * 0.5)) });
    poseMonster(this.bather, this.t + 4, { emo: 'happy', eyesClosed: Math.sin(this.t * 0.3) > 0 });
    this.tub.position.y = DECK + 0.5 + Math.sin(this.t * 5) * 0.012;
    const f = this.flag.geometry.attributes.position; for (let i = 0; i < f.count; i++) f.setZ(i, Math.sin(f.getX(i) * 6 - this.t * 7) * 0.09 * f.getX(i)); f.needsUpdate = true;
    this.bulbs.color.setScalar(0.85 + 0.25 * Math.sin(this.t * 3));
  }
}
const l0 = (a: number, b: number) => Math.hypot(a - b, TOP - DECK);
