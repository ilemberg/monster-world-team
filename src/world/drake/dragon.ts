// A dragon: one smooth body from the neck to the tip of the tail that bends like a real one (a
// skinned mesh on a row of bones), a big friendly head with a jaw that opens, folding wings, four
// legs and a saddle. `pose` moves all of it: standing, walking, flying, breathing fire, sleeping.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../kit';
import type { BreathKind } from './breath';

export interface DragonLook {
  body: number; belly: number; wing: number; spike: number; horn: number; eye: number; /** a second colour for the back */ spots?: number; rainbow?: boolean;
  horns: 'curl' | 'long' | 'branch' | 'ram' | 'zig' | 'unicorn'; tail: 'spade' | 'heart' | 'snow' | 'bolt' | 'star' | 'fire'; fire: BreathKind; size: number; saddle?: number; crown?: boolean; beard?: boolean; chubby?: number;
}
export interface DragonPose {
  /** 0 wings folded on the ground, 1 flying */ fly: number; /** how hard the wings beat, 0..1 */ flap: number; /** steps per second while walking */ walk?: number;
  /** where the head looks, from straight ahead (left is plus) and up */ yaw?: number; up?: number; /** mouth open, 0..1 */ mouth?: number; /** lying down with the head on the ground, 0..1 */ sleep?: number;
  happy?: number; /** turning in the air, -1..1 */ bank?: number;
}
const PI = Math.PI, WHITE = 0xe6e2d6, INK = 0x1c1626, up = new THREE.Vector3(0, 1, 0);
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ball = (k: Kit, r: number, c: number, x: number, y: number, z: number, o = {}, n = 22) => k.add(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), c, x, y, z, o);
/** a horn or claw that bends: a row of shorter and shorter pieces */
function horn(k: Kit, c: number, at: THREE.Vector3, dir: THREE.Vector3, bend: THREE.Vector3, r: number, len: number, n = 6) {
  const p = at.clone(), d = dir.clone().normalize(), l = len / n; for (let i = 0; i < n; i++) { const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d)), a = r * (1 - i / n), b = r * (1 - (i + 1) / n) + 0.004, m = p.clone().addScaledVector(d, l / 2); k.cyl(b, a, l * 1.12, c, m.x, m.y, m.z, { rx: q.x, ry: q.y, rz: q.z }, 10); p.addScaledVector(d, l); d.addScaledVector(bend, 1 / n).normalize(); }
}

// ---------- the long body ----------
/** thickness along the back, from the tip of the tail (z -4.9) to the top of the neck (z 3.7) */
const THICK: [number, number][] = [[-4.95, 0.03], [-4.4, 0.1], [-3.4, 0.2], [-2.4, 0.38], [-1.7, 0.66], [-1.0, 0.97], [-0.2, 1.1], [0.6, 1.12], [1.1, 0.98], [1.6, 0.7], [2.1, 0.5], [2.8, 0.42], [3.4, 0.42], [3.75, 0.36]];
const thick = (z: number) => { let i = 0; while (i < THICK.length - 2 && z > THICK[i + 1][0]) i++; const [a, ra] = THICK[i], [b, rb] = THICK[i + 1]; return ra + (rb - ra) * ss(0, 1, (z - a) / (b - a)); };
/** where the bones are: tail ... hips ... neck */
const BONES = [-4.3, -3.5, -2.7, -1.9, -1.15, 0, 1.3, 1.9, 2.5, 3.1], HIP = 5;
function bodyGeo(L: DragonLook) {
  const R = 26, S = 74, z0 = THICK[0][0], z1 = THICK[THICK.length - 1][0], pos: number[] = [], col: number[] = [], idx: number[] = [], fat = L.chubby ?? 1;
  const cb = new THREE.Color(L.body), cy = new THREE.Color(L.belly), cs = new THREE.Color(L.spots ?? L.body), c = new THREE.Color();
  for (let j = 0; j <= S; j++) {
    const z = z0 + (z1 - z0) * (j / S), r = thick(z), mid = ss(-1.9, -0.6, z) * (1 - ss(0.9, 1.8, z)), w = r * (1 + 0.06 * mid) * (1 + (fat - 1) * mid), h = r * (1 + (fat - 1) * mid * 0.7);
    for (let i = 0; i < R; i++) {
      const a = (i / R) * PI * 2, s = Math.sin(a), k = Math.cos(a); // a = 0 is the top of the back
      pos.push(s * w, k * h - 0.12 * mid * (fat - 1), z);
      const under = ss(0.6, 0.68, a > PI ? 1 - (a - PI) / PI : a / PI), plate = 0.86 + 0.14 * ss(0.0, 0.22, Math.abs(((z * 3.1) % 1 + 1) % 1 - 0.5));
      if (L.rainbow) c.setHSL((0.02 + (z - z0) / (z1 - z0) * 0.86) % 1, 0.78, 0.6); else { const n = Math.sin(z * 5.3 + Math.sin(a * 3) * 2) * Math.sin(a * 5 + z * 2.2); c.copy(cb).lerp(cs, L.spots ? ss(0.35, 0.6, n) * 0.85 : 0).multiplyScalar(0.94 + 0.12 * ss(0.1, -0.6, -k)); }
      c.lerp(cy, under); if (under > 0.5) c.multiplyScalar(plate); col.push(c.r, c.g, c.b);
      if (j < S) { const p = j * R + i, q = j * R + (i + 1) % R; idx.push(p, p + R, q, q, p + R, q + R); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  // the spikes down the back and the shape on the end of the tail
  const k = new Kit(); for (let i = 0; i < 17; i++) { const z = -4.1 + i * 0.47, r = thick(z), mid = ss(-1.9, -0.6, z) * (1 - ss(0.9, 1.8, z)), h = 0.16 + 0.34 * Math.min(1, r) + (z > 1.4 ? 0.12 : 0); if (L.saddle && z > -0.75 && z < 0.95) continue; k.cone(h * 0.42, h * 1.25, i % 2 && L.rainbow ? 0xfff2a0 : L.spike, 0, r * (1 + (fat - 1) * mid * 0.7) + h * 0.42, z - 0.06, { rx: -0.42, sx: 0.55, sz: 1.35 }, 10); }
  const t = -4.95, s = L.spike;
  if (L.tail === 'spade') k.cone(0.4, 0.8, s, 0, 0, t - 0.25, { rx: -PI / 2, sx: 1, sz: 0.3 }, 4).cone(0.4, 0.34, s, 0, 0, t + 0.3, { rx: PI / 2, sx: 1, sz: 0.3 }, 4);
  else if (L.tail === 'heart') { for (const e of [-1, 1]) ball(k, 0.27, s, e * 0.19, 0, t - 0.36, { sy: 0.45 }); k.cone(0.44, 0.62, s, 0, 0, t + 0.02, { rx: PI / 2, sz: 0.27 }, 18); }
  else if (L.tail === 'snow') { for (let i = 0; i < 3; i++) k.box(0.1, 1.0, 0.1, s, 0, 0, t - 0.3, { rx: (i / 3) * PI, }); ball(k, 0.15, WHITE, 0, 0, t - 0.3); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; ball(k, 0.09, WHITE, 0, Math.cos(a) * 0.5, t - 0.3 + Math.sin(a) * 0.5, {}, 10); } }
  else if (L.tail === 'bolt') k.box(0.12, 0.2, 0.75, s, 0, 0.12, t - 0.1, { rx: 0.6 }).box(0.12, 0.2, 0.5, s, 0, 0.1, t - 0.5, { rx: -0.6 }).cone(0.2, 0.7, s, 0, 0.18, t - 0.98, { rx: -PI / 2 + 0.6, sx: 0.4 }, 4);
  else if (L.tail === 'star') { for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; k.cone(0.17, 0.5, s, 0, Math.cos(a) * 0.3, t - 0.35 + Math.sin(a) * 0.3, { rx: a, sx: 0.5 }, 4); } ball(k, 0.23, s, 0, 0, t - 0.35, { sx: 0.5 }); }
  else { ball(k, 0.27, 0xff8a2a, 0, 0.02, t - 0.2, { sz: 1.3 }); k.cone(0.22, 0.8, 0xffc23a, 0, 0.2, t - 0.6, { rx: -PI / 2 + 0.5 }, 12).cone(0.14, 0.5, 0xff6a1f, 0, 0.36, t - 0.28, { rx: -0.6 }, 10); }
  const all = mergeGeometries([g.toNonIndexed(), k.geo()])!, P = all.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const z = P.getZ(i); let b = 0; while (b < BONES.length - 1 && z > BONES[b + 1]) b++; const u = b < BONES.length - 1 ? ss(0, 1, (z - BONES[b]) / (BONES[b + 1] - BONES[b])) : 0; si[i * 4] = b; si[i * 4 + 1] = Math.min(BONES.length - 1, b + 1); sw[i * 4] = 1 - u; sw[i * 4 + 1] = u; }
  all.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); all.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return all;
}

// ---------- wings ----------
/** A flat piece of wing between the arm and the finger bones, with a wavy edge and a little sag. */
function skin(edge: [number, number][], cIn: THREE.Color, cOut: THREE.Color, len: number) {
  const pos: number[] = [], col: number[] = [], N = 7, c = new THREE.Color(), y = (x: number, z: number) => -0.035 * (x * x) * 0.5 - 0.02 * z * z; // it curves down to the tip
  const V = (u: number, q: [number, number]) => { const x = q[0] * u, z = q[1] * u; pos.push(x, y(x, z), z); c.copy(cIn).lerp(cOut, Math.min(1, Math.hypot(x, z) / len)); col.push(c.r, c.g, c.b); };
  for (let i = 0; i < edge.length - 1; i++) for (let s = 0; s < N; s++) { const a = s / N, b = (s + 1) / N, p = edge[i], q = edge[i + 1]; V(a, p); V(b, p); V(b, q); if (s) { V(a, p); V(b, q); V(a, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
const wavy = (pts: [number, number][], dip: number) => { const o: [number, number][] = []; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < 6; s++) { const u = s / 6, k = 1 - dip * Math.sin(u * PI); o.push([(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u) * k, (pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u) * k]); } o.push(pts[pts.length - 1]); return o; };

export class Dragon {
  readonly g = new THREE.Group(); readonly hip: THREE.Bone; readonly bones: THREE.Bone[] = []; readonly head = new THREE.Group(); private jaw = new THREE.Group(); private lids: THREE.Mesh; private brow = 0;
  private wings: { a: THREE.Group; b: THREE.Group; s: number }[] = []; private legs: { g: THREE.Group; s: number; front: boolean }[] = []; private t = Math.random() * 9; private beat = 0; private step = 0; private blink = 2; private s = { yaw: 0, up: 0, mouth: 0, fly: 0, flap: 0, sleep: 0, happy: 0, bank: 0 };
  /** the middle of the mouth and the way it points, for the fire (in world space) */ readonly mouth = new THREE.Vector3(); readonly aim = new THREE.Vector3(0, 0, 1);
  constructor(readonly look: DragonLook) {
    const L = look, hide = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: L.rainbow || L.crown ? 0.12 : 0 }), geo = bodyGeo(L);
    BONES.forEach((z) => { const b = new THREE.Bone(); b.userData.z = z; this.bones.push(b); }); this.hip = this.bones[HIP];
    for (let i = 0; i < BONES.length; i++) { const p = i === HIP ? null : i < HIP ? this.bones[i + 1] : this.bones[i - 1]; this.bones[i].position.set(0, 0, p ? BONES[i] - (p.userData.z as number) : 0); p?.add(this.bones[i]); }
    const m = new THREE.SkinnedMesh(geo, hide); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.add(this.hip); this.g.add(m); m.bind(new THREE.Skeleton(this.bones)); this.hip.position.y = 2.05;
    const paint = { roughness: 0.5 }, dark = new THREE.Color(L.body).multiplyScalar(0.72).getHex();
    // ---------- the head ----------
    { const k = new Kit(), h = this.head, b = L.rainbow ? 0xff7ad0 : L.body; this.bones[BONES.length - 1].add(h); h.position.set(0, 0.06, 0.62);
      ball(k, 0.62, b, 0, 0.12, 0, { sy: 0.9 }, 30); ball(k, 0.47, b, 0, -0.02, 0.66, { sx: 0.98, sy: 0.62, sz: 1.2 }, 28); ball(k, 0.5, b, 0, 0.06, 0.34, { sy: 0.75 }, 24);
      for (const s of [-1, 1]) {
        ball(k, 0.13, b, s * 0.19, 0.17, 1.06); ball(k, 0.05, INK, s * 0.2, 0.2, 1.17, { sy: 0.7 }, 10); ball(k, 0.15, L.rainbow ? 0xffd34d : 0xff8fa8, s * 0.5, -0.06, 0.42, { sx: 0.35 }, 14);
        // big eyes that stick up a little out of the head
        ball(k, 0.29, b, s * 0.3, 0.44, 0.26); ball(k, 0.26, WHITE, s * 0.31, 0.47, 0.33); ball(k, 0.195, L.eye, s * 0.32, 0.47, 0.42, {}, 16); ball(k, 0.142, INK, s * 0.322, 0.47, 0.492, {}, 14); ball(k, 0.05, 0xffffff, s * 0.275, 0.55, 0.598, {}, 8);
        // ears like little fans
        for (let i = 0; i < 3; i++) k.cone(0.12, 0.62 - i * 0.1, i === 1 ? L.belly : L.wing, s * (0.66 + i * 0.03), 0.3 - i * 0.16, -0.22, { rz: -s * (0.85 + i * 0.38), ry: s * 0.5, sz: 0.4 }, 8);
        k.cone(0.055, 0.17, WHITE, s * 0.3, -0.25, 0.86, { rx: PI + 0.1 }, 8).cone(0.04, 0.12, WHITE, s * 0.16, -0.27, 1.08, { rx: PI }, 8);
        const at = new THREE.Vector3(s * 0.3, 0.6, -0.16), H = L.horns;
        if (H === 'curl') horn(k, L.horn, at, new THREE.Vector3(s * 0.35, 1, -0.5), new THREE.Vector3(0, -0.4, 1.9), 0.13, 0.95, 9);
        else if (H === 'long') horn(k, L.horn, at, new THREE.Vector3(s * 0.25, 0.7, -1), new THREE.Vector3(0, 0.9, 0), 0.13, 1.25, 8);
        else if (H === 'ram') horn(k, L.horn, at.clone().add(new THREE.Vector3(s * 0.12, -0.1, 0)), new THREE.Vector3(s * 0.9, 0.5, -0.6), new THREE.Vector3(-s * 0.3, -2.6, 1.8), 0.19, 1.5, 12);
        else if (H === 'branch') { horn(k, L.horn, at, new THREE.Vector3(s * 0.5, 1, -0.45), new THREE.Vector3(-s * 0.3, 0.5, 0.1), 0.11, 1.15, 7); horn(k, L.horn, at.clone().add(new THREE.Vector3(s * 0.17, 0.4, -0.18)), new THREE.Vector3(s, 0.5, 0.2), new THREE.Vector3(0, 0.8, 0), 0.07, 0.5, 4); horn(k, L.horn, at.clone().add(new THREE.Vector3(s * 0.24, 0.72, -0.28)), new THREE.Vector3(s * 0.4, 0.7, -0.8), new THREE.Vector3(0, 0.8, 0), 0.055, 0.42, 4); }
        else if (H === 'zig') k.box(0.12, 0.5, 0.16, L.horn, s * 0.36, 0.82, -0.2, { rz: -s * 0.55 }).box(0.11, 0.42, 0.15, L.horn, s * 0.42, 1.14, -0.24, { rz: s * 0.5 }).cone(0.11, 0.5, L.horn, s * 0.5, 1.5, -0.3, { rz: -s * 0.5 }, 5);
      }
      if (L.horns === 'unicorn') { horn(k, L.horn, new THREE.Vector3(0, 0.62, 0.12), new THREE.Vector3(0, 1, 0.5), new THREE.Vector3(0, 0, 0), 0.13, 1.1, 9); for (let i = 0; i < 6; i++) ball(k, 0.2 - i * 0.015, [0xff5a5a, 0xffa03a, 0xffe14d, 0x5fe07a, 0x5a9bff, 0xb06bff][i], (i % 2 ? 0.08 : -0.08), 0.62 - i * 0.12, -0.35 - i * 0.12, {}, 12); }
      if (L.crown) { k.cyl(0.4, 0.36, 0.22, 0xf0b429, 0, 0.72, -0.08, { rx: -0.15 }, 20); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; k.cone(0.1, 0.34, 0xf0b429, Math.sin(a) * 0.36, 0.96, -0.12 + Math.cos(a) * 0.36, { rx: -0.15 }, 8); ball(k, 0.06, [0xff4d6e, 0x5ce1ff, 0x7bff5c][i % 3], Math.sin(a) * 0.4, 0.74, -0.08 + Math.cos(a) * 0.4, {}, 10); } }
      k.mesh(h, paint);
      const j = new Kit(), jw = this.jaw; h.add(jw); jw.position.set(0, -0.17, 0.16); ball(j, 0.44, L.rainbow ? 0xffc0e6 : L.belly, 0, -0.06, 0.46, { sx: 0.92, sy: 0.4, sz: 1.22 }, 26); ball(j, 0.38, 0x8f2440, 0, 0.0, 0.48, { sx: 0.88, sy: 0.32, sz: 1.2 }, 20); ball(j, 0.2, 0xff7f9a, 0, 0.09, 0.6, { sy: 0.4, sz: 1.6 }, 14); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) j.cone(0.04, 0.12, WHITE, s * (0.33 - i * 0.05), 0.12, 0.5 + i * 0.2, {}, 7);
      if (L.beard) { for (let i = 0; i < 7; i++) j.cone(0.12, 0.9 - Math.abs(i - 3) * 0.13, 0xd9dcea, (i - 3) * 0.11, -0.5, 0.5 - Math.abs(i - 3) * 0.05, { rx: PI + 0.1, rz: (i - 3) * 0.08 }, 8); } j.mesh(jw, paint);
      const e = new Kit(); for (const s of [-1, 1]) ball(e, 0.285, L.rainbow ? 0xe05fb4 : dark, s * 0.31, 0.47, 0.335, {}, 18); this.lids = e.mesh(h, paint); this.lids.visible = false; }
    // ---------- wings ----------
    const wi = new THREE.Color(L.wing), wo = new THREE.Color(L.rainbow ? 0x7ae0ff : L.belly).lerp(wi, 0.35), sail = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.0 });
    for (const s of [-1, 1]) {
      const side = new THREE.Group(), a = new THREE.Group(), b = new THREE.Group(); this.hip.add(side); side.position.set(s * 0.72, 0.72, 0.55); side.scale.x = s; side.add(a); a.rotation.order = b.rotation.order = 'YZX'; a.add(b); b.position.set(2.3, 0, 0.35);
      const ka = new Kit(); horn(ka, L.rainbow ? 0xff7ad0 : L.body, new THREE.Vector3(-0.15, 0, 0), new THREE.Vector3(2.45, 0, 0.35), new THREE.Vector3(), 0.26, 2.6, 5); ball(ka, 0.17, L.rainbow ? 0xff7ad0 : L.body, 2.3, 0, 0.35); ka.cone(0.09, 0.42, WHITE, 2.4, 0.1, 0.6, { rx: 1.2 }, 8); ka.mesh(a, paint);
      const in_ = skin(wavy([[2.3, 0.35], [2.05, -1.75], [0.9, -2.05], [-0.05, -1.5]], 0.1), wi, wo, 2.7), M = new THREE.Mesh(in_, sail); M.castShadow = true; a.add(M);
      const kb = new Kit(), tip: [number, number][] = [[3.1, -0.9], [2.35, -2.0], [1.1, -2.45], [-0.25, -2.1]]; tip.forEach(([x, z], i) => { if (i === 3) return; const l = Math.hypot(x, z); horn(kb, L.rainbow ? 0xff7ad0 : L.body, new THREE.Vector3(0, 0, 0), new THREE.Vector3(x, -0.05 * x, z), new THREE.Vector3(0, -0.18, 0), i ? 0.07 : 0.12, l, 5); }); kb.mesh(b, paint);
      const N = new THREE.Mesh(skin(wavy(tip, 0.14), wi, wo, 3.2), sail); N.castShadow = true; b.add(N); this.wings.push({ a, b, s });
    }
    // ---------- legs ----------
    for (const front of [true, false]) for (const s of [-1, 1]) {
      const k = new Kit(), g = new THREE.Group(), c = L.rainbow ? (front ? 0xffa03a : 0x5a9bff) : L.body, r = front ? 0.34 : 0.46; this.hip.add(g); g.position.set(s * (front ? 0.72 : 0.78), -0.35, front ? 0.98 : -0.92);
      ball(k, r, c, 0, 0, 0, { sy: 1.35 }); k.cyl(r * 0.66, r * 0.5, 1.15, c, 0, -0.85, front ? 0.05 : -0.05, {}, 16); ball(k, r * 0.85, c, 0, -1.52, 0.16, { sy: 0.55, sz: 1.35, sx: 1.05 }); for (let i = -1; i <= 1; i++) k.cone(0.085, 0.28, WHITE, i * 0.19, -1.6, 0.16 + r * 1.12 + (i ? 0 : 0.04), { rx: PI / 2 + 0.25 }, 8);
      k.mesh(g, paint); this.legs.push({ g, s, front });
    }
    // ---------- a saddle, tied round the body ----------
    if (L.saddle) { const k = new Kit(), c = L.saddle, f = L.chubby ?? 1; k.add(new THREE.TorusGeometry(1.13 * f, 0.07, 8, 34), 0x6a4030, 0, 0, 0.35, { sy: 0.99 }); ball(k, 0.6, c, 0, 1.0 * (1 + (f - 1) * 0.7), 0.1, { sy: 0.34, sz: 1.3 }); ball(k, 0.5, 0x6a4030, 0, 1.13 * (1 + (f - 1) * 0.7), 0.1, { sy: 0.24, sz: 1.35 }); ball(k, 0.34, c, 0, 1.16 * (1 + (f - 1) * 0.7), -0.52, { sx: 1.35, sz: 0.55, sy: 1.0 }); k.cyl(0.07, 0.09, 0.3, 0xf0b429, 0, 1.3, 0.78, {}, 10); ball(k, 0.12, 0xf0b429, 0, 1.48, 0.78, {}, 12);
      for (const s of [-1, 1]) { k.box(0.06, 0.75, 0.62, c, s * 1.02 * f, 0.42, 0.12, { rz: s * 0.38 }); for (let i = 0; i < 4; i++) ball(k, 0.06, 0xf0b429, s * 1.18 * f, 0.1, -0.12 + i * 0.16, {}, 8); } k.mesh(this.hip, paint); }
    this.g.scale.setScalar(L.size); this.pose(0, { fly: 0, flap: 0 });
  }
  /** Where a rider sits, in world space. */
  seat(out: THREE.Vector3) { this.hip.updateWorldMatrix(true, false); return out.set(0, 1.2 * (1 + ((this.look.chubby ?? 1) - 1) * 0.7), 0.12).applyMatrix4(this.hip.matrixWorld); }

  pose(dt: number, p: DragonPose) {
    const s = this.s, e = (a: number, b: number, r: number) => a + (b - a) * (dt ? Math.min(1, dt * r) : 1); this.t += dt; const t = this.t;
    s.fly = e(s.fly, p.fly, 3.4); s.flap = e(s.flap, p.flap, 4); s.yaw = e(s.yaw, Math.max(-1.3, Math.min(1.3, p.yaw ?? 0)), 4); s.up = e(s.up, Math.max(-0.7, Math.min(0.8, p.up ?? 0)), 4); s.mouth = e(s.mouth, p.mouth ?? 0, 12); s.sleep = e(s.sleep, p.sleep ?? 0, 1.6); s.happy = e(s.happy, p.happy ?? 0, 5); s.bank = e(s.bank, p.bank ?? 0, 3);
    const walk = p.walk ?? 0, w = Math.min(1, walk * 1.4), F = s.fly, G = 1 - F, Z = s.sleep * G; this.step += walk * dt * PI * 2; this.beat += dt * (2.6 + s.flap * 6.4) * (0.35 + 0.65 * Math.max(F, s.happy));
    const down = Math.sin(this.beat), breathe = Math.sin(t * 1.5) * 0.02;
    // up and down with the wings, or with the steps; asleep it lies flat
    this.hip.position.y = 2.05 + (F * -down * 0.16 * (0.4 + s.flap)) + G * (Math.abs(Math.sin(this.step)) * 0.09 * w + breathe * 2 + s.happy * Math.abs(Math.sin(t * 7)) * 0.35) - Z * 0.98; this.hip.rotation.set(F * 0.02 + breathe * 0.6, 0, G * Math.sin(this.step) * 0.035 * w - s.bank * 0.1);
    // the neck: up in a curve on the ground, stretched out in front in the air
    const n0 = HIP + 1, lift = -0.36 * G * (1 - Z) - 0.12 * F; for (let i = n0; i < this.bones.length; i++) { const q = i - n0, b = this.bones[i]; b.rotation.set(lift * (q === 0 ? 1.15 : q === 3 ? 0.55 : 1) - s.up * 0.12 + Math.sin(t * 1.5 - q * 0.6) * 0.018 + F * Math.sin(this.beat - q * 0.5) * 0.03 + Z * 0.06, s.yaw * 0.17 + Math.sin(t * 0.9 - q * 0.5) * 0.03 + s.bank * 0.08 + Z * 0.3, 0); }
    this.head.rotation.set(1.05 * G * (1 - Z) + 0.36 * F - s.up * 0.45 - Z * 0.1 - s.mouth * 0.16, s.yaw * 0.32, Math.sin(t * 1.1) * 0.05 + s.happy * Math.sin(t * 6) * 0.16); this.jaw.rotation.x = 0.06 + s.mouth * 0.62 + Math.max(0, Math.sin(t * 1.5)) * 0.03 + s.happy * 0.22;
    // the tail swings from side to side, and lifts off the ground in the air
    for (let i = 0; i < HIP; i++) { const q = HIP - 1 - i, b = this.bones[i]; b.rotation.set((q === 0 ? 0.3 : q === 1 ? 0.12 : -0.16) * G * (1 - Z * 0.4) * -1 + F * Math.sin(this.beat - 1.2 - q * 0.6) * 0.09, Math.sin(t * (1.3 + s.happy * 4 + walk * 1.5) - q * 0.75) * (0.12 + s.happy * 0.14) - s.bank * 0.14 + Z * 0.34, 0); }
    // wings: spread and beating, or folded up along the back
    for (const { a, b } of this.wings) {
      const amp = 0.22 + s.flap * 0.62, open = Math.max(F, s.happy * 0.6), O = 1 - open;
      a.rotation.set(0, O * 0.62 - open * 0.04, open * (0.16 + down * amp) + O * (0.86 + breathe * 2)); b.rotation.set(O * -0.25, O * 1.72 + open * 0.05, open * (-0.12 + Math.sin(this.beat - 0.9) * amp * 0.85) - O * 0.1); a.scale.setScalar(1 - O * 0.24);
    }
    for (const { g, s: side, front } of this.legs) { const ph = this.step + (front === side > 0 ? 0 : PI); g.rotation.set(G * (Math.sin(ph) * 0.52 * w - Z * (front ? 1.25 : -1.15)) + F * (front ? 0.95 : 1.15) + F * down * 0.06, 0, side * (F * 0.12 + Z * 0.35)); g.position.y = -0.35 + G * Math.max(0, Math.cos(ph)) * 0.16 * w; }
    this.blink -= dt; if (this.blink < 0) this.blink = 2 + Math.random() * 3.5; this.lids.visible = this.blink < 0.13 || Z > 0.5; this.brow = 0;
  }
  /** Works out where the mouth is (call it before breathing). */
  findMouth() { this.head.updateWorldMatrix(true, false); this.mouth.set(0, -0.12, 1.2).applyMatrix4(this.head.matrixWorld); this.aim.set(0, -0.1, 1).transformDirection(this.head.matrixWorld); return this.mouth; }
}

const HOT = 0xffd9a0;
/** Everyone who lives here. The first six can be ridden. */
export const LOOKS: Record<string, DragonLook> = {
  ember: { body: 0xe8503a, belly: 0xffcf8a, wing: 0xff9a3a, spike: 0xffb52e, horn: 0xf3dfb8, eye: 0xffa81f, spots: 0xc93a34, horns: 'curl', tail: 'fire', fire: 'fire', size: 0.86, saddle: 0x3d6fd8 },
  glacia: { body: 0x58a9e8, belly: 0xdceefa, wing: 0x9ad8f5, spike: 0xc8f0ff, horn: 0xbfe8ff, eye: 0x3a6cff, spots: 0x3f86d8, horns: 'branch', tail: 'snow', fire: 'ice', size: 0.88, saddle: 0xd8486a },
  bubbles: { body: 0x3fc9a8, belly: 0xffd3e6, wing: 0xff9ecb, spike: 0xff7ab8, horn: 0xffe6a8, eye: 0xb05cff, spots: 0x2fae98, horns: 'ram', tail: 'heart', fire: 'bubbles', size: 0.84, saddle: 0x7a5cff, chubby: 1.14 },
  zapp: { body: 0x7a55d8, belly: 0xffe98a, wing: 0xffd23f, spike: 0xffe14d, horn: 0xffe14d, eye: 0x35d6ff, spots: 0x5a3ab8, horns: 'zig', tail: 'bolt', fire: 'bolt', size: 0.84, saddle: 0x2ec4b6 },
  prisma: { body: 0xff7ad0, belly: 0xfff3d8, wing: 0xb98aff, spike: 0xffffff, horn: 0xffe9a0, eye: 0x5a9bff, rainbow: true, horns: 'unicorn', tail: 'star', fire: 'rainbow', size: 0.9, saddle: 0xf0b429 },
  king: { body: 0x4a3a86, belly: 0xe8c06a, wing: 0x8a4fd0, spike: 0xf0b429, horn: 0xf0d79a, eye: 0xffb52e, spots: 0x3a2c70, horns: 'long', tail: 'spade', fire: 'royal', size: 1.6, saddle: 0xc9384a, crown: true, beard: true },
  puff: { body: 0xb9b4dc, belly: 0xe6e2d6, wing: 0xd9b8ea, spike: 0xf2b8d4, horn: HOT, eye: 0x7a5cff, horns: 'curl', tail: 'heart', fire: 'bubbles', size: 1.05, chubby: 1.28, saddle: 0xff7a5c },
};
