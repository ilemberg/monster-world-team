// The algae of the deep: corkscrew trees, lantern stalks, curtain weed, eye fans, brain moss, glow
// grass. They sway in the current, bend away from the child, light up when somebody comes near, and
// light runs up their stems. Each kind is one drawing per map square.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../kit';
import { TAU, V, dice, type Under } from '../under/base';
import { BUBBLE, CHIMNEYS, DOCK, EDGE, NEST, PARTS, SHINE, deep, floorAt, slope, wayDist } from './shape';

/** a plant's shape out of its plain parts and its shining parts */
export function plant(dull: Kit | null, lit: Kit | null) {
  const gs = [dull, lit].map((k, i) => { if (!k || k.empty) return null; const g = k.geo(); g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1)); return g; }).filter(Boolean) as THREE.BufferGeometry[];
  return gs.length > 1 ? mergeGeometries(gs)! : gs[0];
}
/** `sway`: how far the current bends it, `own`: how strongly it shines; `beat`: bells that open and close */
export function algaeMat(o: { sway?: number; own?: number; beat?: number; double?: boolean; clear?: number } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.clear, opacity: o.clear ?? 1, depthWrite: !o.clear });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, deep, { uSway: { value: o.sway ?? 0.05 }, uOwn: { value: o.own ?? 1 }, uBell: { value: o.beat ?? 0 } });
    sh.vertexShader = `attribute float aG; varying float vG, vH, vPh, vSh, vNear; uniform float uSway, uBell;\n${SHINE}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 at = vec3(0.0); float sc = 1.0; vec2 ax = vec2(1.0, 0.0);
      #ifdef USE_INSTANCING
        at = instanceMatrix[3].xyz; sc = length(instanceMatrix[1].xyz); ax = vec2(instanceMatrix[0].x, instanceMatrix[0].z) / max(0.001, length(instanceMatrix[0].xyz));
      #endif
      float ph = at.x * 0.31 + at.z * 0.27, h = max(0.0, transformed.y), hh = h * sc; vG = aG; vPh = ph; vH = hh; vSh = shineAt(at.xz);
      if (uBell > 0.0) { float b = sin(uT * 1.5 + ph) * uBell * smoothstep(0.0, 1.0, h); transformed.xz *= 1.0 + b; transformed.y *= 1.0 - b * 0.5; }
      vec2 w = vec2(sin(uT * 0.75 + ph + hh * 0.2), cos(uT * 0.6 + ph * 1.3 + hh * 0.17)) * uSway * hh * min(1.0, 0.35 + hh * 0.06), d = at.xz - uKid.xz; float l = length(d); vNear = 1.0 - smoothstep(2.5, 11.0, length(vec3(d.x, max(0.0, uKid.y - at.y - hh), d.y)));
      w += d / max(0.3, l) * (1.0 - smoothstep(0.6, 3.6, l)) * min(1.2, hh * 0.5) * step(at.y - 1.0, uKid.y) * step(uKid.y, at.y + hh + 3.0);
      transformed.x += (w.x * ax.x + w.y * ax.y) / sc; transformed.z += (-w.x * ax.y + w.y * ax.x) / sc; }`);
    sh.fragmentShader = `varying float vG, vH, vPh, vSh, vNear; uniform float uT, uOwn;\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float run = 0.5 + 0.5 * sin(vH * 0.9 - uT * 1.9 + vPh * 3.0); totalEmissiveRadiance += vColor.rgb * (mix(0.1, (0.4 + 0.75 * run) * vSh, vG) + vNear * (0.12 + 0.75 * vG)) * uOwn; }`);
  };
  m.customProgramCacheKey = () => 'deep-algae'; return m;
}

// ---------- the shapes, about as big as in life ----------
const tube = (f: (u: number) => THREE.Vector3, r: (u: number) => number, n: number, sides: number) => { // a tube along a line, its thickness changing
  const pts = Array.from({ length: n + 1 }, (_, i) => f(i / n)), c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, n, 1, sides), p = g.attributes.position, m = V(); for (let v = 0; v < p.count; v++) { const u = Math.floor(v / (sides + 1)) / n, k = r(u); c.getPointAt(Math.min(1, u), m); p.setXYZ(v, m.x + (p.getX(v) - m.x) * k, m.y + (p.getY(v) - m.y) * k, m.z + (p.getZ(v) - m.z) * k); } g.computeVertexNormals(); return g; };
/** a flat ribbon along a line */
const ribbon = (f: (u: number) => THREE.Vector3, w: (u: number) => number, dir: (u: number) => THREE.Vector3, n: number) => { const pos: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const u = i / n, p = f(u), d = dir(u).multiplyScalar(w(u)); pos.push(p.x - d.x, p.y - d.y, p.z - d.z, p.x + d.x, p.y + d.y, p.z + d.z); if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const corkscrew = () => { // 18 m: a stem and a glowing ribbon winding round it, a curl on top
  const d = new Kit(), l = new Kit(), stem = (u: number) => V(Math.sin(u * 3) * 0.7, u * 17, Math.sin(u * 2.2) * 0.5), q = V();
  d.add(tube(stem, (u) => 0.62 * (1 - u * 0.75), 16, 8), 0x1f6a6a); for (let i = 0; i < 5; i++) { const a = i * 1.26; d.add(tube((u) => V(Math.sin(a) * u * 2.4, 0.9 * (1 - u) ** 2 + 0.05, Math.cos(a) * u * 2.4), (u) => 0.3 * (1 - u * 0.8), 5, 6), 0x1f6a6a); }
  l.add(ribbon((u) => { const a = u * TAU * 4.2, r = 0.85 + Math.sin(u * Math.PI) * 1.5; q.copy(stem(u)); return V(q.x + Math.sin(a) * r, q.y + 0.5, q.z + Math.cos(a) * r); }, (u) => 0.5 * Math.sin(Math.min(1, u * 6 + 0.1) * Math.PI / 2) * (1 - u * 0.55), (u) => { const a = u * TAU * 4.2; return V(Math.sin(a) * 0.55, 0.8, Math.cos(a) * 0.55); }, 90), 0x4affb8);
  l.add(tube((u) => { const a = u * 7, r = 1.1 * (1 - u * 0.85); return V(stem(1).x + 1.1 - Math.cos(a) * r, 17 + Math.sin(a) * r + u * 0.4, stem(1).z); }, (u) => 0.16 * (1 - u * 0.5), 22, 6), 0xd8ff7a); for (let i = 0; i < 14; i++) { const u = 0.12 + i / 16, a = i * 2.2; q.copy(stem(u)); l.ball(0.17, 0xeaffb0, q.x + Math.sin(a) * 0.6, q.y, q.z + Math.cos(a) * 0.6); }
  return plant(d, l);
};
export const lantern = () => { // 6 m: a bent stalk with three lanterns
  const d = new Kit(), l = new Kit(), stem = (u: number) => V(u * u * 1.6, Math.sin(u * 1.75) * 5.6, 0); d.add(tube(stem, (u) => 0.16 * (1 - u * 0.6), 12, 6), 0x4a7a4a); for (let i = 0; i < 4; i++) { const a = i * 1.6; d.add(ribbon((u) => V(Math.sin(a) * u * 1.5, Math.sin(u * 2) * 0.9, Math.cos(a) * u * 1.5), (u) => 0.2 * Math.sin(u * 3 + 0.14), () => V(Math.cos(a), 0, -Math.sin(a)), 6), 0x5a9a5a); }
  for (const [u, s] of [[1, 1], [0.76, 0.72], [0.54, 0.55]]) { const p = stem(u); d.cyl(0.03, 0.03, 0.7 * s, 0x4a7a4a, p.x, p.y - 0.35 * s, 0, {}, 5).add(new THREE.SphereGeometry(0.34 * s, 10, 5, 0, TAU, 0, 1.3), 0x7a4a2a, p.x, p.y - 0.74 * s, 0); l.add(new THREE.SphereGeometry(0.42 * s, 12, 9), 0xffc860, p.x, p.y - 1.05 * s, 0, { sy: 1.25 }).cone(0.09 * s, 0.3 * s, 0xfff0b0, p.x, p.y - 1.68 * s, 0, { rx: Math.PI }, 6); } return plant(d, l);
};
export const curtain = () => { // 8 m: three wide ribbons with bright edges
  const d = new Kit(), l = new Kit(); for (let i = 0; i < 3; i++) { const a = i * 2.1, h = 8 - i * 1.6, x0 = Math.sin(a) * 0.8, z0 = Math.cos(a) * 0.8, f = (u: number) => V(x0 + Math.sin(u * 5 + i) * 0.7, u * h, z0 + Math.cos(u * 4 + i * 2) * 0.5), w = (u: number) => 0.95 * Math.sin(0.35 + u * 2.6), dir = (u: number) => V(Math.cos(a + u * 1.6), 0, -Math.sin(a + u * 1.6)); d.add(ribbon(f, w, dir, 22), [0x7a2a9a, 0x9a3a8a, 0x5a3ab0][i]);
    for (const s of [-1, 1]) l.add(ribbon((u) => { const p = f(u), q = dir(u).multiplyScalar(w(u) * s); return p.add(q); }, () => 0.09, dir, 22), 0xff6ae0); } return plant(d, l);
};
const fan = () => { // 3 m: a round fan with rings of eyes that seem to look at you
  const d = new Kit(), l = new Kit(); d.cyl(0.09, 0.14, 1, 0x3a5a8a, 0, 0.5, 0, {}, 7).add(new THREE.CircleGeometry(1.25, 26), 0x2a4a9a, 0, 2, 0.02).add(new THREE.CircleGeometry(1.25, 26), 0x2a4a9a, 0, 2, -0.02, { ry: Math.PI });
  for (const [n, r, s] of [[1, 0, 0.3], [7, 0.62, 0.17], [13, 1.05, 0.11]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.sin(a) * r, y = 2 + Math.cos(a) * r; l.add(new THREE.SphereGeometry(s, 9, 6), 0x5affd8, x, y, 0, { sz: 0.45 }); d.add(new THREE.SphereGeometry(s * 0.45, 7, 5), 0x140c2a, x, y, s * 0.36).add(new THREE.SphereGeometry(s * 0.45, 7, 5), 0x140c2a, x, y, -s * 0.36); } l.add(new THREE.TorusGeometry(1.27, 0.05, 5, 34), 0x5ac8ff, 0, 2, 0); return plant(d, l);
};
const brain = () => { // 1.6 m wide: a soft dome with glowing worms of light on it
  const d = new Kit(), l = new Kit(); d.add(new THREE.SphereGeometry(0.8, 18, 9, 0, TAU, 0, Math.PI / 2), 0x5a2a6a, 0, -0.05, 0, { sy: 0.8 }); for (let i = 0; i < 7; i++) { const a = i * 0.9; l.add(tube((u) => { const t = 0.25 + u * 1.15, b = a + Math.sin(u * 9 + i) * 0.16; return V(Math.sin(b) * Math.sin(t) * 0.81, Math.cos(t) * 0.65 - 0.04, Math.cos(b) * Math.sin(t) * 0.81); }, () => 0.045, 12, 4), 0xff7ac8); } return plant(d, l);
};
export const grass = () => { // a tuft of blades with lights on their tips
  const d = new Kit(), l = new Kit(true); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, h = 0.8 + (i % 3) * 0.35, x = Math.sin(a) * 0.12, z = Math.cos(a) * 0.12, lx = Math.sin(a) * h * 0.35, lz = Math.cos(a) * h * 0.35; d.add(ribbon((u) => V(x + lx * u * u, h * u, z + lz * u * u), (u) => 0.045 * (1 - u * 0.8), () => V(Math.cos(a), 0, -Math.sin(a)), 4), 0x2a9a8a); l.ball(0.055, 0x9affe0, x + lx, h, z + lz); } return plant(d, l);
};

export interface Plants { count: number }
/** plant everything */
export function grow(U: Under): Plants {
  const R = dice(8181), root = U.root, col = new THREE.Color(), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), SQ = 84; let count = 0;
  const free = (x: number, z: number, r: number, way = 2.6) => { const d = Math.hypot(x, z); return d > BUBBLE.foot + 3 + r && d < EDGE + 2 && wayDist(x, z) > way + r * 0.6 && Math.hypot(x - DOCK.x, z - DOCK.z) > DOCK.r + 3 + r && CHIMNEYS.every((c) => Math.hypot(x - c[0], z - c[1]) > c[2] * 0.8 + r) && Math.hypot(x - NEST.x, z - NEST.z) > 13 + r && !(Math.hypot((x - PARTS[3].x) / 1.7, z - PARTS[3].z) < 9 + r); };
  const sow = (geo: THREE.BufferGeometry, mat: THREE.Material, list: { x: number; z: number; s: number; c?: number; tilt?: number }[], solid = 0) => { // one drawing per square of the map
    const squares = new Map<string, typeof list>(); for (const p of list) { const k = `${Math.floor(p.x / SQ)},${Math.floor(p.z / SQ)}`; (squares.get(k) ?? squares.set(k, []).get(k)!).push(p); }
    for (const l of squares.values()) { const im = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((p, i) => { im.setMatrixAt(i, mt.compose(V(p.x, floorAt(p.x, p.z) - 0.08 * p.s, p.z), q.setFromEuler(e.set(p.tilt ?? 0, R() * TAU, 0)), V(p.s, p.s, p.s))); im.setColorAt(i, col.set(p.c ?? 0xffffff)); if (solid) U.round(p.x, floorAt(p.x, p.z) + 3, p.z, solid * p.s, 3.4); }); im.computeBoundingSphere(); im.boundingSphere!.radius += 3; im.userData.noCollide = true; im.castShadow = false; im.receiveShadow = true; root.add(im); count += l.length; }
  };
  /** spots in a part of the sea floor, or anywhere */
  const spots = (n: number, r: number, where: { x: number; z: number; r: number } | null, gap: number, flat = 0.9) => { const out: { x: number; z: number }[] = []; for (let t = 0; t < n * 14 && out.length < n; t++) { const a = R() * TAU, d = Math.sqrt(R()) * (where ? where.r * 1.15 : EDGE), x = (where?.x ?? 0) + Math.sin(a) * d, z = (where?.z ?? 0) + Math.cos(a) * d; if (!free(x, z, r) || slope(x, z) > flat || out.some((o) => Math.hypot(o.x - x, o.z - z) < gap)) continue; out.push({ x, z }); } return out; };
  const P = Object.fromEntries(PARTS.map((p) => [p.id, p]));
  // the forest is full of corkscrews, a few stand elsewhere
  sow(corkscrew(), algaeMat({ sway: 0.022, own: 0.9, double: true }), [...spots(30, 1.6, P.forest, 7).map((p) => ({ ...p, s: 0.7 + R() * 0.75 })), ...spots(16, 1.6, null, 26).map((p) => ({ ...p, s: 0.45 + R() * 0.5, c: [0xffffff, 0xffb0e0, 0xb0c8ff][(R() * 3) | 0] }))], 0.6);
  sow(lantern(), algaeMat({ sway: 0.05, own: 1.15, double: true }), [...spots(46, 0.6, P.lantern, 3.6).map((p) => ({ ...p, s: 0.7 + R() * 0.8, c: [0xffffff, 0xffd0a0, 0xffa0a0][(R() * 3) | 0] })), ...spots(34, 0.6, null, 14).map((p) => ({ ...p, s: 0.6 + R() * 0.7, c: [0xffffff, 0xa0ffd8, 0xc8b0ff, 0xffa0d8][(R() * 4) | 0] }))]);
  sow(curtain(), algaeMat({ sway: 0.075, own: 0.95, double: true }), [...spots(34, 1.2, P.trench, 4.4, 1.6).map((p) => ({ ...p, s: 0.8 + R() * 0.8 })), ...spots(16, 1.2, P.wreck, 6).map((p) => ({ ...p, s: 0.6 + R() * 0.6, c: 0x9ac8ff })), ...spots(24, 1.2, null, 18).map((p) => ({ ...p, s: 0.5 + R() * 0.7, c: [0xffffff, 0x8affd0, 0xffd890][(R() * 3) | 0] }))]);
  sow(fan(), algaeMat({ sway: 0.03, own: 0.9 }), [...spots(26, 0.8, P.wreck, 4).map((p) => ({ ...p, s: 0.7 + R() * 0.8 })), ...spots(20, 0.8, P.jelly, 5).map((p) => ({ ...p, s: 0.6 + R() * 0.7, c: 0xd8b0ff })), ...spots(44, 0.8, null, 9).map((p) => ({ ...p, s: 0.5 + R() * 0.9, c: [0xffffff, 0xffb0c8, 0xc8ffb0][(R() * 3) | 0] }))]);
  sow(brain(), algaeMat({ sway: 0, own: 0.8 }), [...PARTS.flatMap((p) => spots(16, 0.6, p, 2.6, 1.4).map((s) => ({ ...s, s: 0.5 + R() * 1.4, c: [0xffffff, 0xffd8a0, 0xa0e8ff, 0xb8ffb0][(R() * 4) | 0] }))), ...spots(70, 0.6, null, 5).map((p) => ({ ...p, s: 0.5 + R() * 1.1, c: [0xffffff, 0xa0ffe8, 0xffe0a0][(R() * 3) | 0] }))]);
  sow(grass(), algaeMat({ sway: 0.12, own: 1, double: true }), spots(1500, 0, null, 0, 1.3).map((p) => ({ ...p, s: 0.7 + R() * 1.1, c: [0xffffff, 0xb8d0ff, 0xffc8f0, 0xd8ffb0][Math.abs(Math.floor(p.x / 26) + Math.floor(p.z / 31)) % 4] })));
  return { count };
}
