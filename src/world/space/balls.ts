// The planets as big soft balls: one shader for all of them (rock, stripes, ice), with a day
// side and a night side and a thin glowing edge of air. Seen from the ship, never walked on.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** where the light comes from out here, always the same */
export const SUN = new THREE.Vector3(0.62, 0.42, 0.66).normalize();
const VERT = 'varying vec3 p; varying vec3 n; varying vec3 v; void main(){ p = position; n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); v = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = `varying vec3 p; varying vec3 n; varying vec3 v; uniform float t; uniform float kind; uniform float bands; uniform float storm; uniform vec3 sun; uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform vec3 air;
float h(vec3 q){ q = fract(q * 0.3183099 + 0.1); q *= 17.0; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 x){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * ns(x); x = x * 2.03 + 7.1; a *= 0.5; } return s; }
void main(){
  vec3 q = normalize(p), c; float lit = dot(n, sun);
  if (kind < 0.5) { float a = fb(q * 3.4 + 2.0), b = fb(q * 14.0), d = fb(q * 40.0); c = mix(c0, c1, smoothstep(0.38, 0.62, a)); c = mix(c, c2, smoothstep(0.5, 0.68, b) * 0.6); c *= 0.82 + 0.36 * d; c = mix(c, c3, smoothstep(0.86, 0.93, abs(q.y) + b * 0.08)); }
  else {
    float sw = fb(vec3(q.x * 5.0, q.y * 11.0, q.z * 5.0) + vec3(t * 0.012, 0.0, t * 0.009)), y = q.y + (sw - 0.5) * 0.075, w = 0.0;
    if (storm > 0.5) { vec3 s = normalize(vec3(0.28, -0.3, 0.9)); vec3 e = q - s; e.y *= 1.9; float r = length(e); w = smoothstep(0.34, 0.2, r); float a = atan(e.y, e.x) + r * 22.0 - t * 0.35; y = mix(y, 0.1 + 0.05 * sin(a * 2.0), w); }
    float k = y * bands, f1 = fb(vec3(k, 1.7, 3.1)), f2 = fb(vec3(k * 2.7 + 9.0, 4.2, 0.4)), f3 = fb(q * vec3(16.0, 60.0, 16.0) + sw * 4.0); c = mix(c0, c1, smoothstep(0.36, 0.58, f1)); c = mix(c, c2, smoothstep(0.48, 0.66, f2)); c = mix(c, c3, smoothstep(0.6, 0.72, f1 + (f3 - 0.5) * 0.25)); c *= 0.9 + 0.22 * f3; c = mix(c, vec3(0.80, 0.26, 0.14) * (0.8 + 0.5 * f3), w * 0.85);
  }
  c *= 0.04 + 0.86 * smoothstep(-0.12, 0.95, lit); vec3 V = normalize(v); float rim = pow(1.0 - max(0.0, dot(n, V)), 3.0); c += air * rim * (0.15 + 0.85 * smoothstep(-0.25, 0.5, lit)); gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const HALO = 'varying vec3 n; varying vec3 v; uniform vec3 air; uniform vec3 sun; void main(){ vec3 V = normalize(v); float d = max(0.0, dot(-n, V)); float k = smoothstep(0.0, 0.42, d); gl_FragColor = vec4(air * k * k * 0.9 * (0.25 + 0.75 * smoothstep(-0.4, 0.5, dot(n, sun))), 1.0); }';
export interface BallLook { r: number; kind: 'rock' | 'bands'; cols: [number, number, number, number]; air: number; bands?: number; storm?: boolean }
export const ballTime = { value: 0 };
export function planetBall(o: BallLook) {
  const g = new THREE.Group(), C = (h: number) => ({ value: new THREE.Color(h) }), air = C(o.air), sun = { value: SUN };
  const m = new THREE.Mesh(new THREE.SphereGeometry(o.r, 72, 48), new THREE.ShaderMaterial({ uniforms: { t: ballTime, kind: { value: o.kind === 'rock' ? 0 : 1 }, bands: { value: o.bands ?? 7 }, storm: { value: o.storm ? 1 : 0 }, sun, c0: C(o.cols[0]), c1: C(o.cols[1]), c2: C(o.cols[2]), c3: C(o.cols[3]), air }, vertexShader: VERT, fragmentShader: FRAG })); g.add(m); g.add(airRing(o.r, o.air)); return { g, m };
}
/** the thin glow of air round a planet */
export function airRing(r: number, color: number, k = 1.06) { return new THREE.Mesh(new THREE.SphereGeometry(r * k, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { air: { value: new THREE.Color(color) }, sun: { value: SUN } }, vertexShader: VERT, fragmentShader: HALO })); }

/** Saturn's rings from afar: hundreds of thin stripes, and the planet's shadow across them. */
export function saturnRings(r: number, r0: number, r1: number, col = 0xf0d8a8) {
  return new THREE.Mesh(new THREE.RingGeometry(r0, r1, 128, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { c: { value: new THREE.Color(col) }, r: { value: new THREE.Vector3(r, r0, r1) }, sun: { value: SUN } }, vertexShader: 'varying vec3 p; varying vec3 w; uniform vec3 r; void main(){ p = position; w = mat3(modelMatrix) * position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 p; varying vec3 w; uniform vec3 c; uniform vec3 r; uniform vec3 sun;
float h(float x){ return fract(sin(x * 127.1) * 43758.5); } float ns(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main(){ float d = length(p), u = (d - r.y) / (r.z - r.y); float b = ns(u * 26.0) * 0.5 + ns(u * 90.0) * 0.3 + ns(u * 260.0) * 0.2; float a = smoothstep(0.0, 0.04, u) * smoothstep(1.0, 0.95, u) * (0.45 + 0.6 * b); a *= 1.0 - 0.94 * smoothstep(0.02, 0.0, abs(u - 0.66) - 0.025);
  float along = dot(w, sun), off = length(w - sun * along); float sh = along < 0.0 ? smoothstep(r.x * 0.96, r.x * 1.03, off) : 1.0; gl_FragColor = vec4(c * (0.55 + 0.6 * b) * (0.08 + 0.92 * sh), clamp(a, 0.0, 0.95));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
}

/** Rock and ice underfoot: the vertex colours, with fine grain and pebbles drawn on by the graphics card. */
export function groundMat(rough: number, grain = 1) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }), g = { value: grain }, old = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) { old.call(m, s, r); s.uniforms.uGrain = g; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRock;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRock; uniform float uGrain; float rkH(vec3 q){ q = fract(q * 0.3183099 + 0.1); q *= 17.0; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }
float rkN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(rkH(i), rkH(i + vec3(1,0,0)), f.x), mix(rkH(i + vec3(0,1,0)), rkH(i + vec3(1,1,0)), f.x), f.y), mix(mix(rkH(i + vec3(0,0,1)), rkH(i + vec3(1,0,1)), f.x), mix(rkH(i + vec3(0,1,1)), rkH(i + vec3(1,1,1)), f.x), f.y), f.z); }`).replace('#include <color_fragment>', `#include <color_fragment>
{ float a = rkN(vRock * 0.55) * 0.5 + rkN(vRock * 1.7 + 3.0) * 0.3 + rkN(vRock * 5.0) * 0.2, b = rkN(vRock * 14.0), p = smoothstep(0.72, 0.8, rkN(vRock * 3.3 + 9.0)); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62 + 0.66 * a) * (0.9 + 0.2 * b) * (1.0 - 0.28 * p), uGrain); }`); };
  m.customProgramCacheKey = () => 'space-ground'; return m;
}

/** a soft pillar of light over something worth finding (for an open cylinder) */
export const lightBeam = (color: number) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) } }, vertexShader: 'varying vec2 u; varying vec3 n; varying vec3 v; void main(){ u = uv; n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); v = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec2 u; varying vec3 n; varying vec3 v; uniform vec3 c; void main(){ float f = abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(c * pow(1.0 - u.y, 1.6) * f * f * 0.55, 1.0); }' });

/** Clouds of coloured light far behind everything: soft spots on the inside of a ball, one draw. */
export function nebula(r: number) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const pos: number[] = [], uv: number[] = [], col: number[] = [], C = new THREE.Color(), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let s = 9; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) { const u = R() * 6.283, band = (R() + R() + R() - 1.5) * 0.36; d.set(Math.cos(u), band + Math.cos(u + 0.6) * 0.42, Math.sin(u)).normalize(); a.crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(); b.crossVectors(a, d); const z = r * (0.12 + R() * 0.34), w = R() * 6.28, ca = Math.cos(w) * z, sa = Math.sin(w) * z; C.setHSL([0.62, 0.72, 0.83, 0.55, 0.92, 0.68][i % 6], 0.75, 0.055 + R() * 0.05); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const px = (p * ca - q * sa), py = (p * sa + q * ca) * 0.6; pos.push(d.x * r + a.x * px + b.x * py, d.y * r + a.y * px + b.y * py, d.z * r + a.z * px + b.z * py); uv.push(p * 0.5 + 0.5, q * 0.5 + 0.5); col.push(C.r, C.g, C.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.renderOrder = -5; m.frustumCulled = false; return m;
}

/** a ball whose corners are shared, so that it stays smooth when it is pushed out of shape */
export function roundLump(detail: number) { const g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return mergeVertices(g, 1e-4); }
