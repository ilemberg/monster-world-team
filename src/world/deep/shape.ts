// The deep sea floor round the bubble city: where each part lies, how high the ground is, and the
// ground itself with its glowing veins. All places are local to the deep (the bubble stands at 0, 0).
import * as THREE from 'three';
import { noise } from '../under/shape';
import { rockTex, uni } from '../under/base';

/** the big bubble: a glass ball standing in the sand */
export const BUBBLE = { r: 50, y: 14, /** where the glass meets the ground */ foot: 48 };
export interface Part { id: string; name: string; x: number; z: number; r: number; c: number; sand: number }
/** the six parts whose algae fell asleep, and the giant snake's nest */
export const PARTS: Part[] = [
  { id: 'forest', name: 'CORKSCREW FOREST', x: 0, z: -112, r: 44, c: 0x3affa0, sand: 0x3a6a72 },
  { id: 'lantern', name: 'LANTERN MEADOW', x: 98, z: -66, r: 36, c: 0xffb84a, sand: 0x6a5a70 },
  { id: 'trench', name: 'THE GLOWING CRACK', x: 120, z: 34, r: 36, c: 0xff4ad8, sand: 0x54407a },
  { id: 'wreck', name: 'THE SUNKEN SHIP', x: 70, z: 112, r: 34, c: 0x5ac8ff, sand: 0x40648a },
  { id: 'vents', name: 'BUBBLE CHIMNEYS', x: -116, z: 14, r: 36, c: 0xff7a3a, sand: 0x6a4660 },
  { id: 'jelly', name: 'JELLY ORCHARD', x: -78, z: 100, r: 38, c: 0xb06aff, sand: 0x4a4a8a },
];
export const NEST = { x: -84, z: -88, r: 26 };
export const DOCK = { x: 0, z: 70, r: 7 };
/** how far one can go */
export const EDGE = 168;
export const part = (id: string) => PARTS.find((p) => p.id === id)!;

/** lit ways over the sand, from the gates to every part */
export const WAYS: [number, number][][] = [
  [[0, 47], [0, 70]], [[0, -47], [0, -72], [-2, -96]], [[0, 70], [30, 88], [56, 100]], [[0, 70], [-32, 84], [-60, 92]],
  [[0, -72], [44, -74], [78, -66]], [[92, -40], [104, -18], [104, 8]], [[78, -66], [92, -40]], [[-60, 92], [-94, 62], [-104, 34]], [[0, -72], [-40, -78], [-62, -82]],
];
const SEG = WAYS.flatMap((w) => w.slice(1).map((b, i) => [w[i][0], w[i][1], b[0], b[1]]));
export function wayDist(x: number, z: number) { let d = 1e9; for (const [ax, az, bx, bz] of SEG) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; }
const ss = THREE.MathUtils.smoothstep;
/** the chimneys that blow bubbles: x, z, how high they are */
export const CHIMNEYS: [number, number, number][] = [[-116, 14, 7], [-104, 2, 4.6], [-128, 26, 5.4], [-122, -4, 5], [-103, 28, 4.2], [-134, 8, 6]];
function height(x: number, z: number) {
  const r = Math.hypot(x, z), out = ss(r, BUBBLE.foot + 1, BUBBLE.foot + 16), way = 1 - ss(wayDist(x, z), 2.4, 8);
  let y = (noise(x * 0.028, z * 0.028, 4) * 5 + noise(x * 0.08, z * 0.08, 8) * 1.4 + 0.6) * out * (1 - way * 0.75);
  // the crack: a winding valley with steps going down
  { const p = PARTS[2], cz = z - p.z, cx = x - p.x - Math.sin(cz * 0.06) * 9, e = Math.hypot(cx / 17, cz / 40), k = 1 - ss(e, 0.35, 1.05); y -= k * 21 + Math.sin(k * 14) * 0.9 * (k > 0.02 && k < 0.98 ? 1 : 0); }
  // mounds under the chimneys, a bowl for the nest, a flat place for the ship and the dock
  for (const [cx, cz, h] of CHIMNEYS) y += Math.exp(-(((x - cx) ** 2 + (z - cz) ** 2) / (h * h * 1.6))) * h * 0.55;
  { const e = Math.hypot(x - NEST.x, z - NEST.z); y += Math.exp(-(((e - 24) / 7) ** 2)) * 4 - (1 - ss(e, 8, 22)) * 3; }
  for (const [px, pz, pr] of [[PARTS[3].x, PARTS[3].z, 20], [DOCK.x, DOCK.z, 11]]) { const k = 1 - ss(Math.hypot(x - px, z - pz), pr * 0.6, pr * 1.3); y = y * (1 - k) + k * (pz === DOCK.z ? 0.1 : -1); }
  // cliffs all round
  y += ss(r, EDGE - 6, EDGE + 34) ** 1.5 * (62 + noise(x * 0.05, z * 0.05, 2) * 22) + ss(r, EDGE - 10, EDGE + 6) * noise(x * 0.13, z * 0.13, 5) * 3;
  return y;
}
const C = 2.5, H0 = -205, N = 164; let H: Float32Array | null = null;
const ready = () => { if (H) return H; H = new Float32Array((N + 1) * (N + 1)); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = height(H0 + i * C, H0 + j * C); return H; };
/** how high the ground is */
export function floorAt(x: number, z: number) {
  const g = ready(), fx = Math.max(0, Math.min(N - 0.001, (x - H0) / C)), fz = Math.max(0, Math.min(N - 0.001, (z - H0) / C)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = g[j * (N + 1) + i], b = g[j * (N + 1) + i + 1], c = g[(j + 1) * (N + 1) + i], d = g[(j + 1) * (N + 1) + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** steep ground: how much it rises per metre */
export const slope = (x: number, z: number) => Math.hypot(floorAt(x + 1.2, z) - floorAt(x - 1.2, z), floorAt(x, z + 1.2) - floorAt(x, z - 1.2)) / 2.4;

// ---------- light that runs through everything down here ----------
/** each part (x, z, size, how awake: 0 asleep, 1 shining), a ring of light running outwards (x, z, how far, how strong), and where the child is */
export const deep = { uZ: { value: PARTS.map((p) => new THREE.Vector4(p.x, p.z, p.r, 0)) }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) }, uKid: { value: new THREE.Vector3() }, uT: uni.uT };
/** how brightly things shine at a spot (GLSL): asleep things still have a little light */
export const SHINE = `uniform vec4 uZ[6]; uniform vec4 uRing; uniform vec3 uKid; uniform float uT;
  float shineAt(vec2 p) { float w = 0.0; for (int i = 0; i < 6; i++) { float d = length(p - uZ[i].xy) / uZ[i].z; w += uZ[i].w * (1.0 - smoothstep(0.8, 1.7, d)); }
    float rd = length(p - uRing.xy) - uRing.z; return 0.3 + 0.7 * min(1.0, w) + uRing.w * exp(-rd * rd * 0.012); }`;

/** the ground: sand with ripples, and veins through which the light runs out from the bubble */
export function bedMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, deep, { uN: { value: rockTex() } });
    sh.vertexShader = `varying vec3 vRp, vRn, vGl; varying float vSh; attribute vec3 aGlow;\n${SHINE}\n` + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRp = position; vRn = normal; vGl = aGlow; vSh = shineAt(position.xz);');
    sh.fragmentShader = `varying vec3 vRp, vRn, vGl; varying float vSh; uniform sampler2D uN; uniform vec3 uKid; uniform float uT;\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 nA = texture2D(uN, vRp.xz * 0.021).rgb, nB = texture2D(uN, vRp.xz * 0.083 + 0.37).rgb, nC = texture2D(uN, vRp.xz * 0.3).rgb; float steep = 1.0 - abs(normalize(vRn).y);
        float rip = 0.5 + 0.5 * sin(vRp.x * 2.6 + nA.r * 14.0 + sin(vRp.z * 0.7) * 1.6), rh = nB.r * 0.6 + nC.r * 0.4 + rip * 0.22 * (1.0 - smoothstep(0.1, 0.3, steep));
        diffuseColor.rgb *= 0.35 + rh * 1.05;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition); float bx = dFdx(rh), by = dFdy(rh); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection; vec3 gr = sign(dt) * (bx * r1 + by * r2) * 1.1; normal = normalize(abs(dt) * normal + gr); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rr = length(vRp.xz), run = pow(0.5 + 0.5 * sin(rr * 0.2 - uT * 1.4 + nA.b * 5.0), 3.0), vein = (1.0 - smoothstep(0.0, 0.03, abs(nA.b - 0.5 + (nB.r - 0.5) * 0.1))) * smoothstep(0.3, 0.55, nB.b + 0.12), fine = (1.0 - smoothstep(0.0, 0.035, abs(nB.b - 0.5))) * 0.35;
        float feet = 1.0 - smoothstep(0.5, 7.0, length(vRp - uKid)); totalEmissiveRadiance += vGl * (vein + fine * (feet + 0.25 * vSh)) * vSh * (0.3 + 0.9 * run + feet * 0.9);
        vec2 gc = floor(vRp.xz * 3.0); float gh = fract(sin(dot(gc, vec2(12.99, 78.23))) * 43758.55); vec2 gf = fract(vRp.xz * 3.0) - 0.5; totalEmissiveRadiance += (vGl + 0.2) * step(0.985, gh) * (1.0 - smoothstep(0.06, 0.22, length(gf))) * pow(0.5 + 0.5 * sin(uT * 1.7 + gh * 900.0), 4.0) * 1.3 * vSh;`);
  };
  m.customProgramCacheKey = () => 'deep-bed'; return m;
}
/** the ground as one shape, and what is solid about it */
let kept: { geo: THREE.BufferGeometry; v: Float32Array; i: Uint32Array } | null = null;
export function ground() {
  if (kept) return kept; const g = ready(), M = N + 1, pos = new Float32Array(M * M * 3), col = new Float32Array(M * M * 3), glo = new Float32Array(M * M * 3), ix = new Uint32Array(N * N * 6), c = new THREE.Color(), e = new THREE.Color(), base = new THREE.Color(0x44608a), town = new THREE.Color(0x8a86b0), way = new THREE.Color(0x9ab0c8), cliff = new THREE.Color(0x33406a), blue = new THREE.Color(0x2ad0ff), t = new THREE.Color();
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const k = j * M + i, x = H0 + i * C, z = H0 + j * C, r = Math.hypot(x, z); pos.set([x, g[k], z], k * 3); c.copy(base); e.copy(blue);
    for (const p of PARTS) { const w = 1 - ss(Math.hypot(x - p.x, z - p.z), p.r * 0.7, p.r * 1.5); c.lerp(t.set(p.sand), w); e.lerp(t.set(p.c), w); }
    { const w = 1 - ss(Math.hypot(x - NEST.x, z - NEST.z), 18, 36); c.lerp(t.set(0x4a7a5a), w); e.lerp(t.set(0xc8ff4a), w); }
    c.lerp(way, (1 - ss(wayDist(x, z), 1.6, 5)) * 0.55); c.lerp(town, 1 - ss(r, 47, 52)); c.lerp(cliff, ss(r, EDGE - 8, EDGE + 14)); if (r < BUBBLE.foot + 1) e.setRGB(0, 0, 0); e.multiplyScalar(1 - ss(r, EDGE + 8, EDGE + 30) * 0.75);
    c.toArray(col, k * 3); e.toArray(glo, k * 3);
  }
  let q = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * M + i; ix.set([a, a + M, a + 1, a + 1, a + M, a + M + 1], q); q += 6; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aGlow', new THREE.BufferAttribute(glo, 3)); geo.setIndex(new THREE.BufferAttribute(ix, 1)); geo.computeVertexNormals();
  return (kept = { geo, v: pos, i: ix });
}
