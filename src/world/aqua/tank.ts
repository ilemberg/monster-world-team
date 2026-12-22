// What makes water look like water in the aquarium: light ripples, things far away turn blue, whole
// schools of fish in one draw call that the graphics card moves (they come together where food falls),
// the glass, the top of the water, columns of bubbles, and the big animals.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../kit';
import { dusk } from '../park/ride';
import { fishGeo, tint } from '../reef';
import { FISH, fishGeometry } from '../fish/kinds';

export const PI = Math.PI, L = PI / 2, TAU = PI * 2, INK = 0x15121f, WHITE = 0xf6f4ee;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export interface Water { uT: { value: number }; /** where food falls (xyz) and how hungry they are (w, 0-1) */ uFood: { value: THREE.Vector4 }; /** the front glass, how far the water goes behind it, the top, how blue it gets */ uBox: { value: THREE.Vector4 }; uDeep: { value: THREE.Color }; uDusk: { value: number } }
export const water = (front: number, depth: number, top: number, blue: number, deep = 0x0a4a8c): Water => ({ uT: { value: 0 }, uFood: { value: new THREE.Vector4(0, 0, 0, 0) }, uBox: { value: new THREE.Vector4(front, depth, top, blue) }, uDeep: { value: new THREE.Color(deep) }, uDusk: dusk.uDusk });

/** Wet things: ripples of light on them, blue when far behind the glass. `swim`: a whole school in one shape. */
export function wet<T extends THREE.MeshStandardMaterial>(m: T, w: Water, o: { swim?: boolean; sway?: boolean; glow?: number } = {}): T {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, w, { uOwn: { value: o.glow ?? 0.1 } });
    sh.vertexShader = `uniform float uT; uniform vec4 uFood; varying vec3 vWet; ${o.swim ? 'attribute vec4 aA; attribute vec4 aB; attribute vec2 aC; vec3 swimAt; mat3 swimTn;' : ''}\n` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', o.swim ? `float an = uT * aB.y + aB.z, k = uFood.w * smoothstep(0.0, 1.0, uFood.w * 1.6 - fract(aB.z * 3.7) * 0.6); vec2 d0 = normalize(vec2(-sin(an) * aA.w, cos(an) * aB.x) * sign(aB.y));
        vec3 a0 = vec3(aA.x + cos(an) * aA.w, aA.y + sin(uT * 0.8 + aB.z * 5.0) * aC.x, aA.z + sin(an) * aB.x); float a2 = uT * (2.2 + fract(aB.z * 1.3)) + aB.z * 7.0, r2 = 0.5 + fract(aB.z * 5.1) * 1.5; vec3 a1 = uFood.xyz + vec3(cos(a2) * r2, (fract(aB.z * 9.3) - 0.5) * 2.2, sin(a2) * r2 * 0.8);
        vec2 to = a1.xz - a0.xz; to = to / max(length(to), 0.01); vec2 fw = normalize(mix(mix(d0, to, smoothstep(0.02, 0.2, k)), vec2(-sin(a2), cos(a2)), smoothstep(0.75, 1.0, k)) + vec2(0.0001)); swimAt = mix(a0, a1, k); swimTn = mat3(fw.y, 0.0, -fw.x, 0.0, 1.0, 0.0, fw.x, 0.0, fw.y); vec3 objectNormal = swimTn * vec3(normal);` : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', o.swim ? `vec3 pq = position * aB.w; pq.x += sin(uT * (7.0 + 5.0 * k) + aB.z * 7.0 + position.z * 3.0) * aC.y * aB.w * max(0.0, 0.3 - position.z); vec3 transformed = swimTn * pq + swimAt;`
        : `#include <begin_vertex>\n${o.sway ? '{ float h = max(0.0, position.y - 0.4); transformed.x += sin(uT * 1.1 + position.x * 0.9 + position.z * 0.5 + h * 0.6) * 0.09 * h; transformed.z += cos(uT * 0.8 + position.x * 0.5 + h * 0.5) * 0.06 * h; }' : ''}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n vWet = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `uniform float uT, uOwn, uDusk; uniform vec4 uBox; uniform vec3 uDeep; varying vec3 vWet;
      float wetRip(vec2 p) { float t = uT * 0.55, c = 1.0; vec2 i = p; for (int n = 0; n < 3; n++) { float k = t * (1.0 - 3.2 / float(n + 1)); i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + k) * 200.0), p.y / (cos(i.y + k) * 200.0))); } c /= 3.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.0); }
      ` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 up = normalize(cross(dFdx(vWet), dFdy(vWet))); float d = uBox.z - vWet.y; if (d > 0.0) totalEmissiveRadiance += diffuseColor.rgb * (vec3(0.7, 1.0, 0.95) * min(1.5, wetRip(mod(vWet.xz * 0.85, 6.28318) - 250.0)) * (0.25 + 0.75 * abs(up.y)) * 1.5 + uOwn + uDusk * 0.35); }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, uDeep * (1.0 - 0.35 * uDusk), uBox.w * clamp((uBox.x - vWet.z) / uBox.y, 0.0, 1.0));`);
  };
  m.customProgramCacheKey = () => `aqua|${o.swim ? 1 : 0}${o.sway ? 1 : 0}`; return m;
}
export const wetMat = (w: Water, o: THREE.MeshStandardMaterialParameters = {}, s: Parameters<typeof wet>[2] = {}) => wet(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, ...o }), w, s);

/** one fish that swims an oval round `c` */
export interface Swim { geo: THREE.BufferGeometry; c: THREE.Vector3; rx: number; rz: number; /** turns a second (times 2 pi), the sign is the way round */ sp: number; ph: number; s: number; dy?: number; wag?: number; col?: number }
/** many fish of any kind as one shape */
export function shoal(parent: THREE.Object3D, w: Water, list: Swim[]) {
  const geos = list.map((f) => { const g = f.geo.clone(), n = g.attributes.position.count, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 2), c = new THREE.Color(f.col ?? 0xffffff), q = g.attributes.color; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    for (let i = 0; i < n; i++) { A.set([f.c.x, f.c.y, f.c.z, f.rx], i * 4); B.set([f.rz, f.sp, f.ph, f.s], i * 4); C.set([f.dy ?? 0.4, f.wag ?? 0.3], i * 2); if (f.col != null) q.setXYZ(i, q.getX(i) * c.r, q.getY(i) * c.g, q.getZ(i) * c.b); } g.setAttribute('aA', new THREE.BufferAttribute(A, 4)); g.setAttribute('aB', new THREE.BufferAttribute(B, 4)); g.setAttribute('aC', new THREE.BufferAttribute(C, 2)); return g.index ? g.toNonIndexed() : g; });
  const m = new THREE.Mesh(mergeGeometries(geos)!, wetMat(w, { roughness: 0.4 }, { swim: true, glow: 0.16 })); for (const g of geos) g.dispose(); m.frustumCulled = false; m.userData.noCollide = true; parent.add(m); return m;
}
let light: THREE.BufferGeometry | null = null; export const small = () => (light ??= fishGeo(true));
export const SEA_COL = [0xff5ca8, 0xff7a3d, 0xffc928, 0xa77bff, 0x36e0d0, 0xff5470, 0x8fe04a, 0x4aa8ff];
/** a school of little fish that keep together */
export function school(c: THREE.Vector3, rx: number, rz: number, sp: number, n: number, col: number, s: number, rnd: () => number): Swim[] { const ph = rnd() * 6; return Array.from({ length: n }, () => ({ geo: small(), c: V(c.x, c.y + (rnd() - 0.5) * 1.3, c.z), rx: rx + (rnd() - 0.5) * 1.6, rz: rz + (rnd() - 0.5) * 1.0, sp, ph: ph + rnd() * 1.3, s: s * (0.8 + rnd() * 0.4), dy: 0.3, wag: 0.35, col })); }
/** one of the silly fish you can catch at the pier */
export const silly = (id: string) => fishGeometry(FISH.find((f) => f.id === id)!);

/** clear glass: bright at the edges, a soft stripe of light */
export function glassMat(tintC = 0x9fe4ff, a = 0.07, both = false) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: both ? THREE.DoubleSide : THREE.FrontSide, uniforms: { uC: { value: new THREE.Color(tintC) }, uA: { value: a }, uDusk: dusk.uDusk },
    vertexShader: 'varying vec3 vN, vV, vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying vec3 vN, vV, vP; uniform vec3 uC; uniform float uA, uDusk; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))), st = smoothstep(0.93, 1.0, sin((vP.x + vP.y * 0.8 + vP.z) * 0.55)); gl_FragColor = vec4(uC * (1.0 - uDusk * 0.45) * (0.75 + f * 0.6), uA + pow(f, 3.0) * 0.45 + st * 0.07); }' });
}
/** the top of the water, seen from both sides */
export function surfaceMat(w: Water, a = 0.62) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: w.uT, uA: { value: a }, uDusk: dusk.uDusk },
    vertexShader: 'varying vec3 vP; uniform float uT; void main() { vec4 p = modelMatrix * vec4(position, 1.0); p.y += sin(p.x * 0.9 + uT * 1.7) * 0.05 + cos(p.z * 1.1 + uT * 1.3) * 0.05; vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 vP; uniform float uT, uA, uDusk; void main() { vec2 p = vP.xz; float a = sin(p.x * 1.6 + uT + sin(p.y * 1.3 + uT * 0.7) * 1.4), b = sin(p.y * 1.9 - uT * 0.8 + sin(p.x * 1.1 - uT * 0.5) * 1.5); float r = pow(1.0 - abs(a * 0.5 + b * 0.5), 6.0); vec3 c = mix(vec3(0.07, 0.42, 0.68), vec3(0.16, 0.62, 0.8), a * 0.25 + b * 0.25 + 0.5) + vec3(0.6, 0.85, 0.9) * r * 0.5; gl_FragColor = vec4(c * (1.0 - uDusk * 0.3), uA + r * 0.2); }` });
}
/** bubbles going up all the time from these places: one draw call */
export function bubbles(parent: THREE.Object3D, w: Water, from: { p: THREE.Vector3; n: number; h: number; r: number; s?: number }[]) {
  const N = from.reduce((a, f) => a + f.n, 0), im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: w.uT },
    vertexShader: 'attribute vec4 aP; attribute vec2 aH; varying vec3 vN, vV; uniform float uT; void main() { float u = fract(uT * (0.16 + aP.w * 0.1) + aP.w * 7.3), s = aH.y * (0.5 + u * 0.8) * smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.97, u); vec3 p = position * s + aP.xyz + vec3(sin(uT * 2.0 + aP.w * 40.0) * 0.12, u * aH.x, cos(uT * 1.7 + aP.w * 30.0) * 0.12); vec4 m = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying vec3 vN, vV; void main() { float d = max(0.0, dot(normalize(vN), normalize(vV))), f = 1.0 - d; gl_FragColor = vec4(vec3(0.75, 0.95, 1.0) + pow(max(0.0, dot(normalize(vN), normalize(vec3(-0.4, 0.7, 0.6)))), 12.0), 0.12 + f * f * 0.7); }' }), N), A = new Float32Array(N * 4), H = new Float32Array(N * 2), id = new THREE.Matrix4(); let k = 0;
  for (const f of from) for (let i = 0; i < f.n; i++, k++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * f.r; A.set([f.p.x + Math.cos(a) * r, f.p.y, f.p.z + Math.sin(a) * r, Math.random()], k * 4); H.set([f.h, (f.s ?? 1) * (0.5 + Math.random() * 1.1)], k * 2); im.setMatrixAt(k, id); }
  im.geometry.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); im.geometry.setAttribute('aH', new THREE.InstancedBufferAttribute(H, 2)); im.frustumCulled = false; im.userData.noCollide = true; im.renderOrder = 2; parent.add(im); return im;
}

// ---------- plants and stones for any tank ----------
export function corals(k: Kit, soft: Kit, x: number, y: number, z: number, s: number, seed: number) {
  const c = SEA_COL[seed % 8], c2 = SEA_COL[(seed * 3 + 2) % 8]; switch (seed % 5) {
    case 0: for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (0.2 + (i % 3) * 0.26) * s, h = (0.7 + (i % 4) * 0.4) * s; k.cyl(0.07 * s, 0.14 * s, h, c, x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r, { rz: Math.cos(a) * -0.22, rx: Math.sin(a) * 0.22 }, 7).ball(0.15 * s, c2, x + Math.cos(a) * r * 1.3, y + h, z + Math.sin(a) * r * 1.3); } break;
    case 1: for (let i = 0; i < 5; i++) k.ball((0.55 - i * 0.06) * s, i % 2 ? c : c2, x + Math.cos(i * 1.9) * 0.55 * s, y + 0.15 * s, z + Math.sin(i * 1.9) * 0.5 * s, { sy: 0.75 }); break;
    case 2: for (let i = 0; i < 7; i++) { const a = i * 0.9, r = (0.15 + (i % 3) * 0.24) * s; for (let j = 0; j < 7; j++) soft.add(new THREE.ConeGeometry((0.15 - j * 0.013) * s, 0.85 * s, 4), j % 2 ? 0x3fae5a : 0x63cf70, x + Math.cos(a) * r + Math.sin(j * 0.9 + a) * 0.1 * s, y + (0.3 + j * 0.48) * s, z + Math.sin(a) * r, { ry: a, sz: 0.35, rz: Math.cos(j * 0.9 + a) * -0.2 }); } break;
    case 3: k.cyl(0.12 * s, 0.2 * s, 0.7 * s, c, x, y + 0.35 * s, z, {}, 9); for (let i = 0; i < 3; i++) k.cyl((0.85 - i * 0.22) * s, (0.3 - i * 0.05) * s, 0.14 * s, i % 2 ? c2 : c, x, y + (0.65 + i * 0.4) * s, z, { rx: 0.08, rz: i * 0.07 }, 18); break;
    default: for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.32 * Math.sqrt(i / 16) * 1.5 * s; soft.cyl(0.03 * s, 0.05 * s, 0.75 * s, c, x + Math.cos(a) * r, y + 0.36 * s, z + Math.sin(a) * r, { rz: -Math.cos(a) * r * 0.6, rx: Math.sin(a) * r * 0.6 }, 5).ball(0.075 * s, c2, x + Math.cos(a) * r * 1.5, y + 0.76 * s, z + Math.sin(a) * r * 1.5); } }
}
export function stone(k: Kit, x: number, y: number, z: number, r: number, c = 0x6d6a94, ry = 0) { k.add(new THREE.DodecahedronGeometry(r, 1), c, x, y, z, { sy: 0.7, ry, rz: ry * 0.3 }); }

// ---------- the big ones, each a body with a tail that swings ----------
export interface Beast { g: THREE.Group; tail: THREE.Group; fins: THREE.Group[] }
const part = (parent: THREE.Object3D, k: Kit, m: THREE.Material) => { const q = new THREE.Mesh(k.geo(), m); q.castShadow = true; q.userData.noCollide = true; parent.add(q); return q; };
/** a body from nose (+z) to tail: `r(u)` how thick, colours from a function */
export function torpedo(len: number, w: number, h: number, col: (x: number, y: number, z: number) => number, taper = 0.72, nose = 0.35) { const g = new THREE.SphereGeometry(0.5, 40, 28).rotateX(L), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = z < nose - 0.2 ? 1 - ((nose - 0.2 - z) / (0.3 + nose)) ** 1.5 * taper : 1; p.setXYZ(i, p.getX(i) * w * k, p.getY(i) * h * k, z * len); } g.computeVertexNormals(); return tint(g, col); }
/** Kit paints one colour: this puts a painted shape in as it is */
export function painted(k: Kit, g: THREE.BufferGeometry, x = 0, y = 0, z = 0) { const was = g.attributes.color.array.slice(); k.add(g, 0xffffff, x, y, z); const l = (k as unknown as { parts: THREE.BufferGeometry[] }).parts; (l[l.length - 1].attributes.color.array as Float32Array).set(was as Float32Array); return k; }
/** the giant who carries the child: a whale shark full of dots */
export function whaleShark(m: THREE.Material): Beast {
  const g = new THREE.Group(), tail = new THREE.Group(), k = new Kit(), B = 0x2f6fa8, dots = (x: number, y: number, z: number) => (y < -0.28 ? 0xf2f4ea : Math.sin(z * 5.2) * Math.sin(Math.atan2(x, y) * 7 + Math.floor(z * 1.65) * 1.6) > 0.62 ? 0xfff6c8 : B); painted(k, torpedo(7.4, 2.5, 1.9, dots, 0.75, 0.5));
  k.add(new THREE.TorusGeometry(0.95, 0.1, 8, 30, PI), 0x173a5c, 0, -0.18, 3.18, { rx: L + 0.25, rz: PI, sy: 0.55 }); for (const s of [-1, 1]) { k.ball(0.27, 0xffffff, s * 1.05, 0.28, 2.55).ball(0.14, INK, s * 1.22, 0.32, 2.7).ball(0.05, 0xffffff, s * 1.3, 0.4, 2.8).ball(0.2, 0xff9ab8, s * 1.12, -0.1, 2.75, { sz: 0.7, sy: 0.6 }); for (let i = 0; i < 4; i++) k.box(0.05, 0.55, 0.06, 0x1d4a74, s * (1.19 - i * 0.01), 0.0, 1.75 - i * 0.2, { rx: 0.3 }); } k.cone(0.62, 1.2, B, 0, 1.2, -0.9, { rx: -0.55, sx: 0.2 }, 16);
  const fins = [-1, 1].map((s) => { const f = new THREE.Group(); f.position.set(s * 1.0, -0.35, 1.0); g.add(f); part(f, new Kit().ball(1, B, s * 0.8, 0, -0.35, { sx: 1.0, sy: 0.1, sz: 0.42, ry: s * 0.5 }), m); return f; }); part(g, k, m); tail.position.z = -2.9; g.add(tail);
  part(tail, new Kit().add(new THREE.ConeGeometry(0.36, 1.6, 14).rotateX(-L), B, 0, 0, -0.5).ball(1, B, 0, 0.75, -1.25, { sx: 0.1, sy: 0.95, sz: 0.36, rx: -0.55 }).ball(1, B, 0, -0.45, -1.1, { sx: 0.1, sy: 0.6, sz: 0.3, rx: 0.6 }), m); return { g, tail, fins };
}
/** a friendly shark with a big grin; also the one at the dentist (`open`: its jaw) */
export function shark(m: THREE.Material, c = 0x7f93ad): Beast {
  const g = new THREE.Group(), tail = new THREE.Group(), k = new Kit(); painted(k, torpedo(3.4, 0.95, 0.95, (_x, y) => (y < -0.12 ? 0xf4f6f2 : c), 0.75)); k.cone(0.36, 0.8, c, 0, 0.62, 0.05, { rx: -0.5, sx: 0.2 }, 12).add(new THREE.TorusGeometry(0.34, 0.05, 8, 24, PI), 0x3a2a3a, 0, -0.12, 1.24, { rz: PI, rx: 0.5 }); for (let i = 0; i < 6; i++) k.cone(0.05, 0.12, 0xffffff, (i - 2.5) * 0.105, -0.16 - Math.cos((i - 2.5) * 0.5) * 0.22 + 0.06, 1.36 - Math.abs(i - 2.5) * 0.035, { rx: PI }, 6);
  for (const s of [-1, 1]) k.ball(0.14, 0xffffff, s * 0.34, 0.16, 1.02).ball(0.075, INK, s * 0.4, 0.18, 1.11); const fins = [-1, 1].map((s) => { const f = new THREE.Group(); f.position.set(s * 0.38, -0.2, 0.4); g.add(f); part(f, new Kit().ball(0.5, c, s * 0.42, 0, -0.18, { sy: 0.1, sz: 0.42, ry: s * 0.6 }), m); return f; }); part(g, k, m); tail.position.z = -1.35; g.add(tail);
  part(tail, new Kit().add(new THREE.ConeGeometry(0.16, 0.7, 10).rotateX(-L), c, 0, 0, -0.2).ball(0.5, c, 0, 0.4, -0.55, { sx: 0.1, sy: 0.95, sz: 0.36, rx: -0.6 }).ball(0.5, c, 0, -0.22, -0.48, { sx: 0.1, sy: 0.55, sz: 0.3, rx: 0.6 }), m); return { g, tail, fins };
}
/** a ray that flies through the water, smiling underneath */
export function ray(m: THREE.Material, c = 0x5a5ac8): Beast {
  const g = new THREE.Group(), tail = new THREE.Group(), k = new Kit(); k.ball(0.8, c, 0, 0.02, 0, { sx: 0.75, sy: 0.24, sz: 1.05 }).ball(0.78, 0xf2f0ff, 0, -0.05, 0.02, { sx: 0.72, sy: 0.2, sz: 1.0 }).add(new THREE.TorusGeometry(0.2, 0.03, 6, 18, PI), 0x3a2a5a, 0, -0.19, 0.36, { rx: L }); for (const s of [-1, 1]) k.ball(0.11, 0xffffff, s * 0.26, 0.2, 0.55).ball(0.06, INK, s * 0.27, 0.24, 0.63).ball(0.05, INK, s * 0.14, -0.2, 0.5).cone(0.09, 0.4, c, s * 0.26, 0, 0.88, { rx: L - 0.2 }, 8); part(g, k, m);
  const fins = [-1, 1].map((s) => { const f = new THREE.Group(); f.position.set(s * 0.35, 0, 0); g.add(f); part(f, new Kit().ball(1, c, s * 0.75, 0.015, -0.1, { sx: 0.95, sy: 0.07, sz: 0.55, ry: s * 0.25 }).ball(1, 0xf2f0ff, s * 0.73, -0.02, -0.1, { sx: 0.92, sy: 0.06, sz: 0.52, ry: s * 0.25 }), m); return f; }); tail.position.z = -0.75; g.add(tail); part(tail, new Kit().cyl(0.015, 0.06, 1.5, c, 0, 0, -0.75, { rx: L }, 7), m); return { g, tail, fins };
}
/** move one along: nose first along `q`, tail and fins going */
export function swimBeast(b: Beast, p: THREE.Vector3, to: THREE.Vector3, t: number, speed: number, flap = 0.12) { b.g.position.copy(p); b.g.rotation.set(-Math.asin(Math.max(-0.5, Math.min(0.5, to.y))), Math.atan2(to.x, to.z), 0, 'YXZ'); b.tail.rotation.y = Math.sin(t * speed) * 0.42; b.fins.forEach((f, i) => { f.rotation.z = (i ? 1 : -1) * Math.sin(t * speed * 0.55) * flap; }); }
