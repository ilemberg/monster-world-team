// The babies: after every big mission one of three moves in with the child. From the third mission
// on they walk along in two wings at the child's sides (`Parade`), so the middle of the picture
// stays free. Each one is a single shape in five poses that are swapped like the pages of a flip
// book, so even ten of them cost next to nothing. In cars, planes and small rooms they wait.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakeObject } from '../../actors/bake';
import { Mold } from '../year/shapes';
import { decoMat } from '../year/deco';
import type { Sparkles } from '../../fx/sparkles';
import type { MissionId } from './list';
import { Dino, type DinoLook } from '../isles/dino/dinos';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

const PI = Math.PI, TAU = PI * 2;
export interface Baby { id: string; name: string; blurb: string; color: string; face: string; spec?: Record<string, unknown>; /** or its five pages are made in another way */ make?(): THREE.BufferGeometry[]; /** something on the head (`t` = how high it is) */ wear?(q: Mold, t: number): void }
const bolt = [[0.02, 0.5], [-0.24, 0.02], [-0.03, 0.02], [-0.12, -0.42], [0.24, 0.12], [0.04, 0.12], [0.2, 0.5]];
/** a little dinosaur: standing, two steps, laughing, blinking */
function dino(look: DinoLook) {
  const d = new Dino({ fine: 0.5, ...look }), out: THREE.BufferGeometry[] = [], shot = () => { out.push(d.bake()); }, lids = (k: number) => { (d as unknown as { lids: THREE.Bone }).lids.scale.setScalar(k); };
  d.pose(0, { up: 0.1 }); lids(0.001); shot(); d.pose(0, { walk: 1 }); d.pose(0.2, { walk: 1 }); lids(0.001); shot(); d.pose(0.5, { walk: 1 }); lids(0.001); shot(); d.pose(0, { happy: 0.8, mouth: 0.8, up: 0.3 }); lids(0.001); shot(); d.pose(0, { up: 0.1 }); lids(1); shot(); d.mesh.geometry.dispose(); d.mesh.skeleton.dispose(); return out;
}
export const BABIES: Record<MissionId, Baby[]> = {
  lights: [
    { id: 'glim', name: 'Glim', blurb: 'A lamp that never goes out', color: '#ffd23f', face: '💡', spec: { color: 0x4b4fc4, shape: 'egg', eyes: 2, iris: 0xffb01f, top: 'none', gloss: true, tail: 'dino', teeth: 'one', size: 0.62 }, wear: (q, t) => { q.ball(0.34, 0xfff0a8, 0, t + 0.36, 0, { g: 1.3, seg: 14 }).cyl(0.16, 0.19, 0.2, 0xaab2c4, 0, t + 0.04, 0, { seg: 12 }).tor(0.18, 0.03, 0x7c869c, 0, t + 0.06, 0, { rx: PI / 2 }); } },
    { id: 'moony', name: 'Moony', blurb: 'Sleeps all day, dances all night', color: '#9fc3ff', face: '🌙', spec: { color: 0x9fc3ff, shape: 'round', eyes: 1, iris: 0x5a4bd6, top: 'none', pattern: 'spots', patColor: 0xffffff, tail: 'fluff', teeth: 'under', size: 0.62 }, wear: (q, t) => { q.tor(0.32, 0.11, 0xfff3b0, 0.08, t + 0.34, 0, { arc: PI * 1.25, rz: PI * 0.42, n: 18, g: 1.2 }).ball(0.08, 0xffffff, 0.12, t + 0.36, 0, { g: 1.4 }); } },
    { id: 'zappy', name: 'Zappy', blurb: 'Tickles like electricity', color: '#ff8ad8', face: '⚡', spec: { color: 0xff8ad8, shape: 'bean', eyes: 3, iris: 0x2b7de9, top: 'none', pattern: 'stripes', patColor: 0xffc6ee, tail: 'cone', teeth: 'fang', size: 0.62 }, wear: (q, t) => { q.slab(bolt, 0.12, 0xffe14d, 0, t + 0.4, -0.06, { g: 1.2 }); for (const s of [-1, 1]) q.slab(bolt.map(([x, y]) => [x * 0.55 * s, y * 0.55]), 0.1, 0xffe14d, s * 0.42, t + 0.12, -0.05, { rz: s * -0.7, g: 1.2 }); } },
  ],
  tooth: [
    { id: 'nibbles', name: 'Nibbles', blurb: 'A tiny T. rex with a big smile', color: '#7bdc9a', face: '🦖', make: () => dino({ kind: 'rex', body: 0x5fd08a, belly: 0xfff3c8, mark: 0x2f9a6a, accent: 0xff8ac0, eye: 0xff9a2a, size: 0.235, pattern: 'stripes', cute: 1.45 }) },
    { id: 'tulip', name: 'Tulip', blurb: 'Three horns and very soft', color: '#c79bff', face: '🌷', make: () => dino({ kind: 'trike', body: 0xb98af5, belly: 0xfff0fa, mark: 0xff9ad0, accent: 0xffd23f, eye: 0x3f9a6a, size: 0.4, pattern: 'spots', cute: 1.45, bow: 0xff5ca8 }) },
    { id: 'loopy', name: 'Loopy', blurb: 'So long! Hugs you two times', color: '#ffb35c', face: '🦕', make: () => dino({ kind: 'long', body: 0xffa94a, belly: 0xfff3cf, mark: 0xf0702a, accent: 0x5cc8ff, eye: 0x5a3fb0, size: 0.158, pattern: 'spots', cute: 2.3 }) },
  ],
};
const ALL = () => Object.values(BABIES).flat();
export const babyOf = (id: string) => ALL().find((b) => b.id === id);

const POSES: Record<string, unknown>[] = [{ emo: 'happy' }, { emo: 'happy', step: PI / 2, hop: 0.05, walk: 3 }, { emo: 'happy', step: PI * 1.5, hop: 0.05, walk: 3 }, { emo: 'laugh', cheer: 1 }, { emo: 'happy', eyesClosed: true }];
const shapes = new Map<string, THREE.BufferGeometry[]>();
/** the five pages of one baby's flip book */
export function pages(b: Baby) {
  const old = shapes.get(b.id); if (old) return old; if (b.make) { const l = b.make(); for (const g of l) if (!g.attributes.aG) g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); shapes.set(b.id, l); return l; } const m = makeMonster(b.spec), top = m.top as number, q = new Mold(); b.wear?.(q, top); const hat = b.wear ? q.geo() : null;
  const l = POSES.map((p) => { poseMonster(m, 0.4, p); m.g.updateMatrixWorld(true); const g = bakeObject(m.g).toNonIndexed(); g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!hat) return g; const h = hat.clone().applyMatrix4((m.inner as THREE.Object3D).matrixWorld), r = mergeGeometries([g, h])!; g.dispose(); h.dispose(); return r; });
  hat?.dispose(); shapes.set(b.id, l); return l;
}

interface Walker { b: Baby; g: THREE.Mesh; geo: THREE.BufferGeometry[]; p: THREE.Vector3; yaw: number; v: number; ph: number; y: number; t: number; /** what it does for fun */ fun: 'jump' | 'spin' | 'roll' | 'dance' | null; ft: number; next: number }
export interface ParadeTools { sp: Sparkles; ground(x: number, z: number): number; free(x: number, z: number): boolean }
const SIZE = 0.66;
export class Parade {
  readonly group = new THREE.Group(); private l: Walker[] = []; private t = 0; private wasOut = false; private n = 0; /** they wait (a small room, a car) */ away = false; /** everybody dances */ party = 0;
  constructor(private parent: THREE.Object3D, private k: ParadeTools) { this.group.name = 'parade'; parent.add(this.group); }
  get count() { return this.l.length; }
  get at() { return this.l.map((w) => w.p); }
  set(ids: string[]) { for (const w of this.l) w.g.removeFromParent(); this.l = []; for (const id of ids) this.add(id); this.wasOut = false; }
  add(id: string, at?: THREE.Vector3) {
    const b = babyOf(id); if (!b || this.l.some((w) => w.b.id === id)) return; const geo = pages(b), g = new THREE.Mesh(geo[0], decoMat()); g.castShadow = g.receiveShadow = true; g.userData.noCollide = true; g.scale.setScalar(SIZE); this.group.add(g);
    this.l.push({ b, g, geo, p: at?.clone() ?? new THREE.Vector3(0, -99, 0), yaw: 0, v: 0, ph: this.l.length * 1.3, y: 0, t: Math.random() * 9, fun: null, ft: 0, next: 4 + Math.random() * 8 });
  }
  moveTo(parent: THREE.Object3D) { if (parent !== this.parent) { this.parent = parent; parent.add(this.group); this.wasOut = false; } }
  update(dt: number, kid: { position: THREE.Vector3; facing: number }, cam: THREE.Vector3, flat: boolean) {
    this.t += dt; this.n++; const out = !this.away && this.l.length > 0; this.group.visible = out; if (!out) { this.wasOut = false; return; } if (this.party > 0) this.party -= dt;
    const p = kid.position, f = kid.facing, sx = Math.cos(f), sz = -Math.sin(f), bx = -Math.sin(f), bz = -Math.cos(f), fresh = !this.wasOut; this.wasOut = true;
    this.l.forEach((w, i) => {
      w.t += dt; const s = i % 2 ? 1 : -1, k = i >> 1, side = s * (1.75 + k * 0.62), back = 1.5 + k * 0.62; let x = p.x + sx * side + bx * back, z = p.z + sz * side + bz * back; if (!flat && !this.k.free(x, z)) { x = p.x + bx * (1.6 + i * 0.55) + sx * s * 0.35; z = p.z + bz * (1.6 + i * 0.55) + sz * s * 0.35; }
      const dx = x - w.p.x, dz = z - w.p.z, d = Math.hypot(dx, dz); if (fresh || d > 22 || Math.abs(w.p.y - p.y) > 7) { w.p.set(x, p.y, z); w.v = 0; } else { const want = d > 0.35 ? Math.min(d * 3, 13) : 0; w.v += (want - w.v) * Math.min(1, dt * 9); if (w.v > 0.2 && d > 0.05) { const q = Math.min(d, w.v * dt); w.p.x += (dx / d) * q; w.p.z += (dz / d) * q; } }
      const go = w.v > 0.6, face = go ? Math.atan2(dx, dz) : Math.atan2(p.x - w.p.x, p.z - w.p.z); w.yaw += Math.atan2(Math.sin(face - w.yaw), Math.cos(face - w.yaw)) * Math.min(1, dt * 9);
      if (flat) w.y = p.y; else if ((this.n + i) % 3 === 0 || fresh) { const y = this.k.ground(w.p.x, w.p.z); w.y = Math.abs(y - p.y) < 3 ? y : p.y; } w.p.y += (w.y - w.p.y) * (fresh ? 1 : Math.min(1, dt * 14));
      let hop = 0, page = 0, roll = 0, spin = 0, sq = 1 + Math.sin(w.t * 3 + i) * 0.025;
      if (go) { w.ph += dt * (6 + w.v * 0.9); hop = Math.abs(Math.sin(w.ph)) * 0.3; page = Math.sin(w.ph) > 0 ? 1 : 2; sq = 0.92 + hop * 0.45; w.fun = null; w.next = Math.max(w.next, 1.5); }
      else if (this.party > 0) { hop = Math.abs(Math.sin(this.t * 7 + i)) * 0.55; page = 3; spin = Math.sin(this.t * 3.5 + i) * 0.7; }
      else { w.next -= dt; if (!w.fun && w.next <= 0) { w.fun = (['jump', 'spin', 'roll', 'dance'] as const)[(Math.random() * 4) | 0]; w.ft = 0; } if (w.fun) { w.ft += dt; const u = w.ft / (w.fun === 'dance' ? 2.4 : 1.1); if (u >= 1) { w.fun = null; w.next = 5 + Math.random() * 11; } else { page = 3; if (w.fun === 'jump') hop = Math.abs(Math.sin(u * PI * 2)) * 0.9; else if (w.fun === 'spin') { spin = u * TAU * 2; hop = Math.sin(u * PI) * 0.3; } else if (w.fun === 'roll') { roll = u * TAU; hop = Math.sin(u * PI) * 0.8; } else { hop = Math.abs(Math.sin(w.t * 8)) * 0.25; spin = Math.sin(w.t * 4) * 0.8; } } } else if ((w.t + i * 1.7) % 3.9 < 0.14) page = 4; }
      const g = w.g; if (g.geometry !== w.geo[page]) g.geometry = w.geo[page]; g.position.set(w.p.x, w.p.y + hop, w.p.z); g.rotation.set(0, w.yaw + spin, 0); if (roll) { g.rotation.order = 'YXZ'; g.rotation.x = roll; g.position.y += Math.sin(roll / 2) * 0.5; } g.scale.set(SIZE * (2 - sq), SIZE * sq, SIZE * (2 - sq));
      // never between the camera and the child
      const vx = p.x - cam.x, vz = p.z - cam.z, l = vx * vx + vz * vz, u = ((w.p.x - cam.x) * vx + (w.p.z - cam.z) * vz) / (l || 1); g.visible = !(u > -0.3 && u < 0.45 && Math.hypot(w.p.x - cam.x - vx * u, w.p.z - cam.z - vz * u) < 0.8 && cam.y - w.p.y < 3.4);
    });
  }
}
