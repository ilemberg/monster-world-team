// Life all over the ocean, wherever you go: schools of fish, bigger friendly sea monsters, coral
// gardens and waving weed on the floor, and dolphin monsters that jump beside your boat. The sea is
// cut into squares; each square always has the same fish, and only the squares near the child are
// drawn, so a sea full of fish costs four draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { inBay } from './park/bay';
import { inBare, swarm, tint, fishGeo, seaLit, type Bare } from './reef';
import { Kit } from './kit';
import type { Particles } from '../fx/particles';

const CELL = 30, HALF = 4, W = HALF * 2 + 1, PER = 26, BIG = 1, PLANTS = 4;
const COL = [0xff5ca8, 0xff7a3d, 0xffc928, 0xa77bff, 0x36e0d0, 0xff5470, 0x8fe04a, 0x4aa8ff, 0xffffff];
const hash = (i: number, j: number, k: number) => { let h = (i * 374761393 + j * 668265263 + k * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
type Fish = Parameters<typeof swarm>[2][number];

/** a round, smiling giant with fins */
export function giantGeo() {
  const body = tint(new THREE.SphereGeometry(1, 22, 16).scale(0.85, 0.8, 1.35), (x, y, z) => (y < -0.25 ? 0xfff2d8 : Math.sin(z * 7) * Math.sin(x * 6 + 1) > 0.45 ? 0xffffff : 0xd6d0d8)), part = (g: THREE.BufferGeometry, c: number) => tint(g, () => c);
  return mergeGeometries([body, ...[-1, 1].flatMap((s) => [part(new THREE.SphereGeometry(0.24, 12, 9).translate(s * 0.42, 0.34, 0.98), 0xffffff), part(new THREE.SphereGeometry(0.12, 9, 7).translate(s * 0.47, 0.36, 1.17), 0x0a0a18), part(new THREE.SphereGeometry(0.5, 12, 6).scale(1.1, 0.12, 0.55).rotateY(s * 0.6).translate(s * 1.15, -0.1, 0.1), 0xffe9b8)]), part(new THREE.TorusGeometry(0.34, 0.05, 6, 14, Math.PI).rotateZ(Math.PI).translate(0, -0.02, 1.3), 0x3a1f3a), part(new THREE.ConeGeometry(0.85, 0.95, 3).scale(0.16, 1, 1).rotateX(Math.PI / 2).translate(0, 0, -1.65), 0xffe9b8), part(new THREE.ConeGeometry(0.4, 0.8, 3).scale(0.2, 1, 1.3).translate(0, 1.0, -0.1), 0xffe9b8)])!;
}

export class SeaLife {
  group = new THREE.Group();
  private cx = 1e9; private cz = 1e9;
  private small: THREE.InstancedMesh; private big: THREE.InstancedMesh; private coral: THREE.InstancedMesh; private weed: THREE.InstancedMesh;
  private pod: { g: THREE.Group; tail: THREE.Object3D; ph: number; side: number; air: boolean }[] = [];
  private at = new THREE.Vector3(); private podOn = 0; private t = 0; private yaw = 0;

  constructor(parent: THREE.Object3D, private floor: (x: number, z: number) => number | null, private top: number, private fx: Particles) {
    parent.add(this.group); const none = (n: number): Fish[] => Array.from({ length: n }, () => ({ c: new THREE.Vector3(0, -900, 0), r: 1, sp: 1, ph: 0, dy: 0, s: 0, col: 0xffffff }));
    this.small = swarm(this.group, fishGeo(true), none(W * W * PER), 0.35);
    this.big = swarm(this.group, giantGeo(), none(W * W * BIG), 0.1);
    const c = new Kit(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.25 + (i % 3) * 0.42, h = 0.7 + (i % 4) * 0.45; c.cyl(0.1, 0.17, h, 0xffffff, Math.cos(a) * r, h / 2, Math.sin(a) * r, { rz: Math.cos(a) * 0.25, rx: -Math.sin(a) * 0.25 }, 7).add(new THREE.SphereGeometry(0.2, 9, 7), 0xffd9ec, Math.cos(a) * r * 1.35, h, Math.sin(a) * r * 1.35); } c.ball(0.55, 0xe8e0f0, 1.0, 0.25, 0.4).ball(0.42, 0xfff0d0, -0.9, 0.2, 0.6);
    const w = new Kit(); for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.2 + (i % 3) * 0.3; for (let s = 0; s < 6; s++) w.add(new THREE.ConeGeometry(0.13 - s * 0.014, 1.0, 4), s % 2 ? 0x3fae5a : 0x57c46a, Math.cos(a) * r + Math.sin(s * 0.9 + a) * 0.12, 0.4 + s * 0.55, Math.sin(a) * r, { ry: a, sz: 0.35, rz: Math.cos(s * 0.9 + a) * -0.2 }); }
    const im = (k: Kit, sway: number) => { const m = new THREE.InstancedMesh(k.geo(), seaLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), { sway, glow: 0.2 }), W * W * PLANTS); m.frustumCulled = false; for (let i = 0; i < m.count; i++) { m.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); m.setColorAt(i, new THREE.Color(1, 1, 1)); } this.group.add(m); return m; };
    this.coral = im(c, 0); this.weed = im(w, 0.1);
    for (const m of [this.small, this.big, this.coral, this.weed]) m.userData.noCollide = true;
    // dolphin monsters
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group(), k = new Kit(), co = [0x5ab8ff, 0xb388ff, 0xff8fc0, 0x5ce1c0][i]; k.ball(0.6, co, 0, 0, 0, { sz: 2.1, sy: 0.95 }).ball(0.5, 0xf4f8ff, 0, -0.17, 0.1, { sz: 2.0, sy: 0.8 }).cyl(0.13, 0.24, 0.6, co, 0, -0.02, 1.35, { rx: Math.PI / 2 }, 10).cone(0.3, 0.75, co, 0, 0.7, -0.15, { rx: -0.45, sx: 0.3 }, 8).cone(0.09, 0.5, 0xffe14d, 0, 0.72, 0.75, { rx: 0.35 }, 8);
      for (const s of [-1, 1]) k.ball(0.2, 0xffffff, s * 0.36, 0.26, 0.85).ball(0.1, 0x15121f, s * 0.44, 0.28, 1.0).ball(0.5, co, s * 0.75, -0.25, 0.25, { sy: 0.12, sz: 0.5, rz: s * -0.4 }); k.mesh(g, { roughness: 0.25 });
      const tail = new THREE.Group(); tail.position.z = -1.15; g.add(tail); const tk = new Kit(); tk.cone(0.3, 0.8, co, 0, 0, -0.25, { rx: -Math.PI / 2 }, 9); for (const s of [-1, 1]) tk.ball(0.42, co, s * 0.34, 0, -0.62, { sy: 0.12, sz: 0.55, ry: s * 0.5 }); tk.mesh(tail, { roughness: 0.25 }); g.visible = false; g.scale.setScalar(1.25); this.group.add(g); this.pod.push({ g, tail, ph: i * 0.9, side: [-1, 1, -1.7, 1.7][i], air: false });
    }
  }

  private fill(x: number, z: number) {
    const cx = Math.round(x / CELL), cz = Math.round(z / CELL); if (cx === this.cx && cz === this.cz) return; this.cx = cx; this.cz = cz;
    const put = (im: THREE.InstancedMesh, i: number, f: Fish, col: THREE.Color) => { const A = im.geometry.attributes.aA as THREE.InstancedBufferAttribute, B = im.geometry.attributes.aB as THREE.InstancedBufferAttribute; A.setXYZW(i, f.c.x, f.c.y, f.c.z, f.r); B.setXYZW(i, f.sp, f.ph, f.dy, f.s); im.setColorAt(i, col.set(f.col)); };
    const co = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s3 = new THREE.Vector3(); let nS = 0, nB = 0; const nP = [0, 0]; // only what is really there is handed to the graphics card
    for (let a = -HALF; a <= HALF; a++) for (let b = -HALF; b <= HALF; b++) {
      const i = cx + a, j = cz + b, h = (k: number) => hash(i, j, k), X = (i + h(1) - 0.5) * CELL, Z = (j + h(2) - 0.5) * CELL, fl = this.floor(X, Z), deep = fl != null ? this.top - fl : 0, ok = deep > 3.5;
      const y = ok ? fl! + 1.6 + h(3) * Math.max(0.2, deep - 3.4) : 0, col = COL[(h(4) * COL.length) | 0], r = 3 + h(5) * 5, sp = (1.3 + h(6) * 1.6) * (h(7) < 0.5 ? -1 : 1), big = 1.1 + h(8) * 1.7;
      for (let k = 0; k < PER; k++) { const u = hash(i * 31 + k, j * 17, 9), v = hash(i * 13, j * 29 + k, 10); if (ok) put(this.small, nS++, { c: new THREE.Vector3(X, Math.min(this.top - 0.7, y + (v - 0.5) * 2.2), Z), r: r + (u - 0.5) * 2.4, sp, ph: h(11) * 6 + u * 2.1, dy: 0.5, s: big * (0.8 + v * 0.4), col }, co); }
      if (ok && deep > 6 && h(12) < 0.3) put(this.big, nB++, { c: new THREE.Vector3(X, fl! + 2 + h(13) * (deep - 4.5), Z), r: 12 + h(14) * 12, sp: (2 + h(15) * 2) * (h(16) < 0.5 ? -1 : 1), ph: h(17) * 6, dy: 0.8, s: 0.8 + h(18) * 0.9, col: COL[(h(19) * COL.length) | 0] }, co);
      for (let k = 0; k < PLANTS; k++) for (const [im, o] of [[this.coral, 40], [this.weed, 90]] as const) { const px = (i + hash(i + k * 7, j, o) - 0.5) * CELL, pz = (j + hash(i, j + k * 11, o + 1) - 0.5) * CELL, f = this.floor(px, pz), s = f != null && f < this.top - 2.5 && !inBare(this.none, px, pz) ? (0.7 + hash(i, j, o + k) * 1.3) * (o === 90 ? Math.min(1, (this.top - f) / 9) : 1) : 0; if (!s) continue; const w = nP[o === 40 ? 0 : 1]++; im.setMatrixAt(w, m4.compose(p.set(px, (f ?? 0) - 0.1, pz), q.setFromEuler(e.set(0, k * 2.1, 0)), s3.setScalar(s))); im.setColorAt(w, o === 40 ? co.set(COL[(hash(i, j, o + 20 + k) * COL.length) | 0]) : co.set(0xffffff)); }
    }
    this.small.count = nS; this.big.count = nB; this.coral.count = nP[0]; this.weed.count = nP[1]; for (const im of [this.small, this.big, this.coral, this.weed]) im.visible = im.count > 0;
    for (const im of [this.small, this.big]) { im.geometry.attributes.aA.needsUpdate = true; im.geometry.attributes.aB.needsUpdate = true; im.instanceColor!.needsUpdate = true; }
    for (const im of [this.coral, this.weed]) { im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; }
  }

  private none: readonly Bare[] = []; /** nothing grows in these circles */ bare(l: readonly Bare[]) { this.none = l; this.cx = 1e9; }
  /** no water, no fish */ dry = false;
  /** `boat`: the boat's speed while the child drives one (dolphins come and play). */
  update(dt: number, at: THREE.Vector3, yaw: number, boat: number) {
    this.group.visible = (at.z > 340 && at.z < 1500 || inBay(at.x, at.z, 60)) && at.y < 60; if (!this.group.visible) return;
    this.t += dt; this.fill(at.x, at.z); this.small.visible = !this.dry && this.small.count > 0; this.big.visible = !this.dry && this.big.count > 0; if (this.dry) { for (const d of this.pod) d.g.visible = false; return; }
    const f = this.floor(at.x + Math.sin(yaw) * 8, at.z + Math.cos(yaw) * 8), deep = f != null && f < this.top - 4; this.podOn += ((boat > 5 && deep ? 1 : 0) - this.podOn) * Math.min(1, dt * 0.8); this.at.copy(at); this.yaw = yaw;
    for (const d of this.pod) {
      d.g.visible = this.podOn > 0.15; if (!d.g.visible) continue;
      const u = (this.t * 0.55 + d.ph) % 2.2, jump = u < 1 ? Math.sin(u * Math.PI) : 0, side = d.side * 7.5 + (1 - this.podOn) * d.side * 14, fw = 5 + Math.sin(this.t * 0.4 + d.ph * 3) * 5, s = Math.sin(yaw), c = Math.cos(yaw);
      const y = this.top - 0.9 + jump * 3.4, air = y > this.top + 0.1; d.g.position.set(at.x + s * fw + c * side, y, at.z + c * fw - s * side); d.g.rotation.set(u < 1 ? -Math.cos(u * Math.PI) * 0.95 : Math.sin(this.t * 3 + d.ph) * 0.1, yaw, 0, 'YXZ'); d.tail.rotation.x = Math.sin(this.t * 9 + d.ph) * 0.5;
      if (air !== d.air) { d.air = air; this.fx.splash(new THREE.Vector3(d.g.position.x, this.top, d.g.position.z), this.top, 0.9); }
    }
  }
}
