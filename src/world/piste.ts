// The long run of the ski hill as one sees it: the snow itself (one strip, in pieces), jumps, flags,
// stars to catch, snowmen to knock over, a snow giant to ski under, the ice tunnel through the rock,
// little fir trees and poles beside it, GO and FINISH. Its shape is in pisteLine.ts, the ride down in
// skiRide.ts.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import type { Sparkles } from '../fx/sparkles';
import { Kit, signTex } from './kit';
import { heightAt } from './terrain';
import { HALF, PROFILE, RUN_JUMPS, RUN_LEN, RUN_LINE, runAt, runTop } from './pisteLine';
import { say } from '../audio/voice';

type World = InstanceType<R['World']>;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, SNOW = 0xc4d2e6, ICE = 0x8fd4f5, INK = 0x23263a;
export const FINISH = RUN_LEN - 34, STOP = RUN_LEN - 2;
/** the ice tunnel, from and to */
export const TUNNEL: [number, number] = [934, 1002];
const GIANT = 806;
export interface Star { s: number; u: number; /** over the snow */ h: number; got: boolean; p: THREE.Vector3 }
export interface Snowman { s: number; u: number; hit: boolean; t: number; p: THREE.Vector3; size: number }
export interface Flag { s: number; u: number; hit: boolean }

export class Piste {
  readonly group = new THREE.Group();
  /** pieces of it with what stands there, each shown only from near by (main.ts gives them to the culler) */
  readonly parts: { g: THREE.Group; box: THREE.Box3 }[] = [];
  readonly stars: Star[] = []; readonly men: Snowman[] = []; readonly flags: Flag[] = [];
  private starM!: THREE.InstancedMesh; private manM!: THREE.InstancedMesh; private t = 0; private said = 0; private giant = new THREE.Group(); private head = new THREE.Group(); private arms: THREE.Group[] = []; private giantAt = V();
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private one = V(1, 1, 1);

  constructor(scene: THREE.Scene, RAPIER: R, world: World, private sp: Sparkles, bump: THREE.Texture | null) {
    this.group.name = 'long ski run'; scene.add(this.group); this.group.userData.noCollide = true;
    const N = 9; for (let i = 0; i < N; i++) { const g = new THREE.Group(), box = new THREE.Box3(); for (let s = (i * RUN_LEN) / N; s <= ((i + 1) * RUN_LEN) / N; s += 6) box.expandByPoint(runAt(s).p); box.expandByScalar(20); this.group.add(g); this.parts.push({ g, box }); }
    this.snow(RAPIER, world, bump); this.things(); this.beside(); this.tunnel(); this.snowGiant();
    this.group.traverse((o) => { o.userData.noCollide = true; });
  }
  private part(s: number) { return this.parts[Math.max(0, Math.min(this.parts.length - 1, Math.floor((s / RUN_LEN) * this.parts.length)))].g; }

  // ---------- the snow ----------
  private snow(RAPIER: R, world: World, bump: THREE.Texture | null) {
    // across: the soft lanes the snow groomer left, then the raised sides, then down under the snow
    const half: number[] = [1.4, 2.8, 4.2, 5.6, ...PROFILE.slice(1).map((q) => q[0])], us = [...half.map((u) => -u).reverse(), 0, ...half], n = us.length;
    const rows: { s: number; cut?: boolean }[] = []; for (let s = 0; s <= RUN_LEN; s++) { rows.push({ s }); if (RUN_JUMPS.some((j) => j.s === s)) rows.push({ s: s + 0.02, cut: true }); }
    const pos = new Float32Array(rows.length * n * 3), col = new Float32Array(pos.length), uv = new Float32Array(rows.length * n * 2), idx: number[] = [], from: number[] = [], c = new THREE.Color(), a = new THREE.Color(0xbccce6), b = new THREE.Color(0xa6bcdf), side = new THREE.Color(0x9fbce8), pink = new THREE.Color(0xff6fae), gold = new THREE.Color(0xffd23f), o = V();
    rows.forEach(({ s, cut }, i) => {
      from.push(idx.length); const jump = RUN_JUMPS.find((j) => s > j.s - j.run + 1 && s <= j.s), on = jump ? jump.s - s : -1;
      us.forEach((u, k) => {
        const { p } = runAt(s, u, o), q = i * n + k, w = Math.abs(u); pos[q * 3] = p.x; pos[q * 3 + 1] = p.y; pos[q * 3 + 2] = p.z; uv[q * 2] = p.x / 6; uv[q * 2 + 1] = p.z / 6;
        c.copy(k % 2 ? a : b); if (w > HALF - 0.1) c.lerp(side, w > 9 ? 0.75 : 0.35); if (jump && w <= HALF + 0.1) c.copy(on < 1.5 ? gold : Math.floor(on / 2) % 2 ? a : pink); col[q * 3] = c.r; col[q * 3 + 1] = c.g; col[q * 3 + 2] = c.b;
        if (i && !cut && k) idx.push(q - n - 1, q - n, q - 1, q - n, q, q - 1);
      });
    });
    from.push(idx.length); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const nor = g.attributes.normal.array as Float32Array;
    world.createCollider(RAPIER.ColliderDesc.trimesh(pos, new Uint32Array(idx))!);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, bumpMap: bump ?? undefined, bumpScale: 0.35 }), P = this.parts.length; mat.userData.water = true; // it is snow already: the winter's white on top would only dazzle
    for (let i = 0; i < P; i++) { // the same strip in pieces, so what is behind the child is not drawn
      const r0 = Math.floor((i * (rows.length - 1)) / P), r1 = Math.floor(((i + 1) * (rows.length - 1)) / P), q = new THREE.BufferGeometry(); for (const [name, arr, k] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]] as [string, Float32Array, number][]) q.setAttribute(name, new THREE.BufferAttribute(arr.slice(r0 * n * k, (r1 + 1) * n * k), k));
      q.setIndex(idx.slice(from[r0 + 1], from[r1 + 1]).map((v) => v - r0 * n)); const m = new THREE.Mesh(q, mat); m.receiveShadow = true; this.parts[i].g.add(m);
    }
    g.dispose();
    // the front of every jump: a wall of candy stripes under the lip
    for (const j of RUN_JUMPS) { const k = new Kit(), w = 1; for (let u = -HALF; u < HALF; u += w) { const { p, yaw } = runAt(j.s - 0.05, u + w / 2), y0 = runTop(j.s + 0.05, u + w / 2) - 0.2; k.box(w, p.y - y0, 0.16, Math.round(u) % 2 ? 0xff5ca8 : 0xf4f0ff, p.x - Math.sin(yaw) * 0.09, (p.y + y0) / 2 - 0.05, p.z - Math.cos(yaw) * 0.09, { ry: yaw }); } k.mesh(this.part(j.s), { roughness: 0.6 }); }
  }

  // ---------- to catch, to knock over, to ski through ----------
  private things() {
    const busy = (s: number, m: number) => RUN_JUMPS.some((j) => s > j.s - j.run - m && s < j.s + 34) || Math.abs(s - GIANT) < 8;
    // stars: rows that swing from side to side, and an arc over every jump
    const add = (s: number, u: number, h: number) => { const { p } = runAt(s, u); p.y = runTop(s, u) + h; this.stars.push({ s, u, h, got: false, p }); };
    for (let s = 26, i = 0; s < FINISH - 12; s += 3.4, i++) { if (busy(s, 2) || i % 13 > 7) continue; add(s, Math.sin(s * 0.052) * 4.4, 0.95); }
    for (const j of RUN_JUMPS) for (let i = 0; i < 7; i++) { const t = ((i + 0.6) / 7.2) * j.air, v = 18.5, s = j.s + v * t; add(s, 0, 0.9 + j.h + ((j.air * j.air * 7.5 - j.h) / j.air) * t - 7.5 * t * t); }
    { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 2, r = i % 2 ? 0.2 : 0.44; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 1 }).translate(0, 0, -0.06);
      this.starM = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xffc928, emissive: 0xffa010, emissiveIntensity: 0.75, roughness: 0.35 }), this.stars.length); }
    // snowmen, in little crowds, where there is room to steer round them (or right through)
    for (const [s, u] of [[52, -3], [55, 2.5], [136, 3.5], [140, 0], [144, -3.5], [226, -2], [231, 3], [292, 0], [296, 3.2], [300, -3.2], [398, -4], [402, 0], [406, 4], [452, 2], [470, -3], [488, 3], [512, 0], [530, -3.5], [545, 2.5], [712, -3], [716, 0], [720, 3], [748, 3.5], [756, -2.5], [778, 0], [832, -4], [838, -1.3], [838, 1.3], [844, 4], [848, 0], [952, 3], [966, -3], [980, 3], [1076, -2.4], [1080, 0], [1080, -4.8], [1084, 2.4], [1088, 4.8], [1088, 0]] as [number, number][]) { const { p } = runAt(s, u); this.men.push({ s, u, hit: false, t: 0, p, size: 0.8 + ((s * 7) % 5) * 0.09 }); }
    { const k = new Kit(); k.ball(0.62, SNOW, 0, 0.5, 0).ball(0.44, SNOW, 0, 1.25, 0).ball(0.31, SNOW, 0, 1.83, 0).cone(0.06, 0.36, 0xff8a3c, 0, 1.83, -0.44, { rx: -PI / 2 }).cyl(0.2, 0.22, 0.3, INK, 0, 2.2, 0).cyl(0.36, 0.36, 0.05, INK, 0, 2.06, 0).cyl(0.36, 0.36, 0.12, 0xff4d5e, 0, 1.56, 0); for (const e of [-1, 1]) k.ball(0.045, INK, e * 0.11, 1.92, -0.28).cyl(0.025, 0.035, 0.7, 0x6b4a2e, e * 0.62, 1.45, 0, { rz: e * -1.1 }); for (const y of [1.1, 1.32]) k.ball(0.05, INK, 0, y, -0.43);
      this.manM = new THREE.InstancedMesh(k.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), this.men.length); this.manM.castShadow = true; }
    for (const m of [this.starM, this.manM]) { m.frustumCulled = false; this.group.add(m); }
    // flags in pairs, red ones to the right, blue ones to the left: each gives a push
    for (const [s, u] of [[40, 3], [118, -3], [160, 3], [212, 2.5], [262, -2.5], [312, 3], [386, -3], [432, 3], [500, -3], [556, 3], [698, -3], [736, 2], [768, -3], [862, 3], [918, 0], [1062, -3], [1104, 2]] as [number, number][]) this.flags.push({ s, u, hit: false });
    this.flags.forEach((f, i) => { const k = new Kit(), c = i % 2 ? 0x3d8bff : 0xff4d5e; for (const e of [-1, 1]) { const { p, yaw } = runAt(f.s, f.u + e * 2.4); k.cyl(0.05, 0.05, 1.9, c, p.x, p.y + 0.9, p.z, {}, 7).box(0.6, 0.45, 0.04, c, p.x - Math.cos(yaw) * e * 0.32, p.y + 1.58, p.z + Math.sin(yaw) * e * 0.32, { ry: yaw }); } k.mesh(this.part(f.s)); });
    this.fresh();
  }
  /** Everything is back for the next ride. */
  fresh() { for (const s of this.stars) s.got = false; for (const m of this.men) { m.hit = false; m.t = 0; } for (const f of this.flags) f.hit = false; this.stars.forEach((_, i) => this.star(i)); this.men.forEach((_, i) => this.man(i)); this.starM.instanceMatrix.needsUpdate = this.manM.instanceMatrix.needsUpdate = true; }
  private star(i: number) { const s = this.stars[i]; this.m4.compose(s.p, this.q.setFromAxisAngle(this.up, this.t * 2.2 + s.s * 0.12), s.got ? this.none : this.one); this.starM.setMatrixAt(i, this.m4); }
  private man(i: number) { const m = this.men[i]; this.m4.compose(m.p, this.q.setFromAxisAngle(this.up, RUN_LINE[m.s].yaw + Math.sin(this.t * 2 + m.s) * 0.12), m.hit ? this.none : this.v.setScalar(m.size)); this.manM.setMatrixAt(i, this.m4); }
  private up = V(0, 1, 0); private none = V(0.0001, 0.0001, 0.0001); private v = V();
  take(s: Star) { s.got = true; this.star(this.stars.indexOf(s)); this.starM.instanceMatrix.needsUpdate = true; }
  /** POOF. */
  smash(m: Snowman) { m.hit = true; this.man(this.men.indexOf(m)); this.manM.instanceMatrix.needsUpdate = true; const p = m.p.clone(); p.y += 1; this.sp.burst(p, 42, [0xe6eefb, 0xc4d4ea, 0xffffff], 6.5, 0.26, -9); this.sp.burst(p, 6, [0xff8a3c, INK, 0xff4d5e], 5, 0.2, -9); }

  // ---------- beside it ----------
  private beside() {
    // a pole every ten metres, orange on one side and blue on the other, and small snowy firs further out
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < this.parts.length; i++) {
      const k = new Kit(), t = new Kit(), s0 = (i * RUN_LEN) / this.parts.length, s1 = ((i + 1) * RUN_LEN) / this.parts.length;
      for (let s = Math.ceil(s0 / 9) * 9; s < s1; s += 9) for (const e of [-1, 1]) { if (s < 10 || s > RUN_LEN - 14) continue; const { p } = runAt(s, e * 10.6); k.cyl(0.07, 0.07, 1.5, e > 0 ? 0xff8a3c : 0x3d8bff, p.x, p.y + 0.6, p.z, {}, 6).cyl(0.085, 0.085, 0.25, 0xf4f6ff, p.x, p.y + 1.1, p.z, {}, 6); }
      for (let s = s0 + 3; s < s1; s += 5.2) for (const e of [-1, 1]) {
        if (s > TUNNEL[0] - 12 && s < TUNNEL[1] + 8 || s < 14 || s > RUN_LEN - 52 || Math.abs(s - GIANT) < 14 || rnd() < 0.3) continue; const { p } = runAt(s, e * (15.6 + rnd() * 5)), y = heightAt(p.x, p.z), z = 0.8 + rnd() * 0.9, g = [0x2a8a72, 0x237a5e, 0x3b9a6a][(rnd() * 3) | 0];
        t.cyl(0.16 * z, 0.22 * z, 1 * z, 0x6b4a2e, p.x, y + 0.3 * z, p.z, {}, 6); for (let q = 0; q < 3; q++) t.cone((1.35 - q * 0.35) * z, 1.5 * z, g, p.x, y + (1.3 + q * 0.85) * z, p.z, {}, 8).cone((0.95 - q * 0.25) * z, 0.7 * z, 0xdde7f6, p.x, y + (1.74 + q * 0.85) * z, p.z, {}, 8);
      }
      if (!k.empty) k.mesh(this.parts[i].g, { roughness: 0.6 }); if (!t.empty) t.mesh(this.parts[i].g, { roughness: 0.9 });
    }
    // GO at the top, FINISH at the bottom
    for (const [s, text, bg] of [[13, 'GO!', '#22b07d'], [FINISH, 'FINISH', '#ff5ca8']] as [number, string, string][]) {
      const k = new Kit(), { p, yaw } = runAt(s), g = this.part(s), W = 8.6; for (const e of [-1, 1]) { const { p: q } = runAt(s, e * W); k.cyl(0.2, 0.24, 7, 0xffc928, q.x, q.y + 3, q.z).ball(0.36, 0xff5ca8, q.x, q.y + 6.6, q.z); for (let i = 0; i < 4; i++) k.cyl(0.235, 0.25, 0.5, 0xf4f0ff, q.x, q.y + 0.9 + i * 1.5, q.z); } k.mesh(g);
      for (const back of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 - 0.5, 1.9), new THREE.MeshBasicMaterial({ map: signTex(text, bg, '#ffffff', 1024, 118), toneMapped: false })); m.position.set(p.x + Math.sin(yaw) * (back ? 0.04 : -0.04), p.y + 5.6, p.z + Math.cos(yaw) * (back ? 0.04 : -0.04)); m.rotation.y = yaw + (back ? 0 : PI); g.add(m); }
    }
  }
  /** Through the rock: hoops of ice with roofs between them, and gaps where the sun shines in. */
  private tunnel() {
    const k = new Kit(), roof = new Kit(), glow = new Kit(), [a, b] = TUNNEL, R0 = 10.4;
    for (let s = a, i = 0; s <= b; s += 4.25, i++) {
      const { p, yaw } = runAt(s), y = p.y - 0.6; k.add(new THREE.TorusGeometry(R0, i % 2 ? 0.5 : 0.75, 7, 22, PI), i % 2 ? 0xa8dcf6 : 0xd2ecfb, p.x, y, p.z, { ry: yaw, sy: 0.86 });
      for (let q = 1; q < 9; q++) { const w = (q / 9) * PI, l = 0.7 + ((q * 7 + i * 3) % 5) * 0.32, x = Math.cos(w) * (R0 - 0.7), h = Math.sin(w) * (R0 - 0.7) * 0.86; if (h > 4.5) k.cone(0.16, l, 0xe2f4ff, p.x + Math.cos(yaw) * x, y + h - l / 2, p.z - Math.sin(yaw) * x, { rx: PI }, 6); }
      for (const e of [-1, 1]) glow.ball(0.3, [0xff6fd0, 0x6fe4ff, 0xffe27a, 0x8dff9a][i % 4], p.x + Math.cos(yaw) * e * (R0 - 0.75), y + 3.2, p.z - Math.sin(yaw) * e * (R0 - 0.75));
      if (i % 3 !== 2 && s + 4.25 <= b) { const n = runAt(s + 2.12), g = new THREE.CylinderGeometry(R0 + 0.12, R0 + 0.12, 4.3, 22, 1, true, -PI / 2, PI).rotateX(-PI / 2), inn = g.clone(); { const x = inn.index!.array as Uint16Array; for (let q = 0; q < x.length; q += 3) { const w = x[q]; x[q] = x[q + 1]; x[q + 1] = w; } const m = inn.attributes.normal; for (let q = 0; q < m.count; q++) m.setXYZ(q, -m.getX(q), -m.getY(q), -m.getZ(q)); } for (const [h, c] of [[g, 0xdcebfa], [inn, ICE]] as [THREE.BufferGeometry, number][]) roof.add(h, c, n.p.x, n.p.y - 0.6, n.p.z, { ry: n.yaw, sy: 0.86 }); }
    }
    const g = this.part((a + b) / 2); k.mesh(g, { roughness: 0.25, emissive: 0x2a6f9a, emissiveIntensity: 0.35 }); const m = roof.mesh(g, { roughness: 0.3, emissive: 0x2a6f9a, emissiveIntensity: 0.45 }); m.castShadow = false; g.add(new THREE.Mesh(glow.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
  }
  /** Fluff, as big as a house, who stands over the run and lets everybody ski between their feet. */
  private snowGiant() {
    const { p, yaw } = runAt(GIANT), g = this.giant, k = new Kit(), F = 0xb9d2f2, B = 0xe0eaf8, H = 0x6a7fc4; g.position.copy(p); g.rotation.y = yaw + PI; this.giantAt.copy(p); this.part(GIANT).add(g); g.name = 'snow giant';
    for (const e of [-1, 1]) { const x = e * 10.8, y = -1.2; k.ball(2.5, F, x, y + 1.2, 0.7, { sy: 0.7, sz: 1.35 }).cyl(1.7, 2.1, 8.5, F, e * 9.3, y + 5.4, 0, { rz: e * 0.32 }, 16); for (let i = -1; i < 2; i++) k.ball(0.62, B, x + i * 1.3, y + 0.8, 3.7); }
    k.ball(8.6, F, 0, 15.6, 0, { sy: 0.92, sz: 0.8 }).ball(6.4, B, 0, 14.6, 2.6, { sy: 0.9, sz: 0.75 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, h = 9.4 + (i % 13) * 0.95, w = Math.sqrt(Math.max(0, 1 - ((h - 15.6) / 8) ** 2)) * 8.3; if (Math.cos(a) > 0.35) continue; k.cone(1.1, 2.6, F, Math.sin(a) * w, h, Math.cos(a) * w * 0.8, { rx: PI * 0.8 * Math.cos(a), rz: -Math.sin(a) * PI * 0.65 }, 7); }
    k.add(new THREE.TorusGeometry(5.3, 1.05, 8, 26).rotateX(PI / 2), 0xff4d5e, 0, 21.6, 0.2); k.box(1.9, 6, 0.7, 0xff4d5e, 3.2, 18.4, 5.6, { rx: -0.16, rz: 0.12 }).box(1.95, 0.8, 0.74, 0xffe14d, 3.35, 17, 5.85, { rx: -0.16, rz: 0.12 }); k.mesh(g, { roughness: 0.95 });
    const h = new Kit(); h.ball(5.4, F, 0, 4.2, 0, { sy: 0.92 }).ball(3.6, B, 0, 3.2, 2.4, { sy: 0.72 }); for (const e of [-1, 1]) h.ball(1.35, 0xffffff, e * 2, 5.7, 4.1).ball(0.72, INK, e * 1.9, 5.7, 5.1).ball(0.22, 0xffffff, e * 1.7, 6.05, 5.7).cone(1, 3.4, H, e * 4, 8.6, 0, { rz: -e * 0.5 }, 9).ball(0.8, 0xff9ecb, e * 3.4, 3.7, 3.9, { sz: 0.4 }); h.ball(0.8, H, 0, 4.4, 5.3, { sy: 0.75 }); for (let i = -4; i <= 4; i++) h.ball(0.3, INK, i * 0.42, 2.5 + i * i * 0.055, 5.0 - i * i * 0.05); h.box(0.7, 0.8, 0.25, 0xffffff, -0.8, 2.25, 5.15).box(0.7, 0.8, 0.25, 0xffffff, 0.8, 2.25, 5.15); h.mesh(this.head, { roughness: 0.9 }); this.head.position.set(0, 21.4, 0.8); g.add(this.head);
    for (const e of [-1, 1]) { const q = new Kit(), arm = new THREE.Group(); q.cyl(1.35, 1.7, 7.6, F, 0, 3.8, 0, {}, 14).ball(2.1, 0x3d8bff, 0, 8.6, 0).ball(0.85, 0x3d8bff, -e * 1.7, 8.1, 0.4).cyl(1.75, 1.75, 1, 0xf4f0ff, 0, 7, 0, {}, 14); q.mesh(arm, { roughness: 0.9 }); arm.position.set(e * 7.2, 18.8, 0.4); arm.rotation.z = -e * 0.9; g.add(arm); this.arms.push(arm); }
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  }

  update(dt: number, kid: THREE.Vector3, s: number | null) {
    this.t += dt; const near = s ?? this.guess(kid); if (near == null) { this.starM.visible = this.manM.visible = false; return; }
    this.starM.visible = this.manM.visible = true;
    let ds = false; for (let i = 0; i < this.stars.length; i++) { const q = this.stars[i]; if (!q.got && q.s > near - 14 && q.s < near + 80) { this.star(i); ds = true; } } if (ds) this.starM.instanceMatrix.needsUpdate = true;
    const d = this.giantAt.distanceTo(kid); if (d < 220) { this.head.rotation.set(Math.sin(this.t * 1.1) * 0.05 + (d < 60 ? 0.22 : 0), Math.sin(this.t * 0.6) * 0.2, Math.sin(this.t * 0.9) * 0.06); this.arms.forEach((a, i) => { const e = i ? 1 : -1; a.rotation.z = -e * (0.75 + Math.sin(this.t * (d < 90 ? 4.5 : 1.6) + i) * 0.28); }); this.said -= dt; if (d < 62 && this.said <= 0 && s != null && s < GIANT) { this.said = 40; say(['Hello, tiny friend! Go right under my belly!', 'Wheee! Between my big feet!', 'Do not tickle my toes! Ha ha ha!'][(Math.random() * 3) | 0], { who: 'giant' }); } }
  }
  /** near which part a child is who does not ski (null: far away from all of it) */
  private guess(p: THREE.Vector3) { let b: number | null = null, d = 150 * 150; for (let i = 0; i <= RUN_LEN; i += 22) { const q = RUN_LINE[i], e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (e < d) { d = e; b = i; } } return b; }
}
