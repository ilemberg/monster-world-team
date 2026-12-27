// Rocket things: roaring fire (one small shader), fat rolling smoke and clouds (soft lumpy
// puffs, drawn in a single go), the big countdown numbers and the white-out while
// flying through a cloud. Used on the launch pad (spaceBase.ts) and on the way up (space.ts).
import * as THREE from 'three';
import { blaze } from '../world/groundFx';

const time = { value: 0 };
const VERT = 'varying vec2 vU; varying vec3 vN; varying vec3 vV; uniform float power; uniform float t; void main(){ vU = uv; vec3 p = position; float d = -p.z; p.xy *= 1.0 + 0.10 * sin(d * 2.6 - t * 38.0) * min(1.0, d); p.z *= power * (0.92 + 0.08 * sin(t * 71.0)); vec4 m = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }';
const FRAG = `varying vec2 vU; varying vec3 vN; varying vec3 vV; uniform float t; uniform float core; uniform float power; uniform float day;
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
void main(){
  float k = vU.y, a = abs(dot(normalize(vN), normalize(vV)));              // k: 0 at the engine, 1 at the tip
  float s = n(vec2(vU.x * 14.0, k * 7.0 - t * 15.0)) * 0.6 + n(vec2(vU.x * 30.0, k * 16.0 - t * 27.0)) * 0.4;
  float f = smoothstep(1.02, 0.35, k + (s - 0.5) * 0.75) * smoothstep(0.02, 0.62, a) * min(1.0, power * 3.0);
  vec3 c = mix(vec3(1.0, 0.16, 0.03), vec3(1.0, 0.62, 0.12), smoothstep(0.9, 0.25, k + (s - 0.5) * 0.5)); c = mix(c, vec3(1.0, 0.95, 0.75), smoothstep(0.42, 0.0, k) * 0.9);
  c = mix(c, mix(vec3(0.75, 0.92, 1.0), vec3(1.0, 0.8, 0.25), day), core); gl_FragColor = vec4(c * (0.62 + core * 0.75 + day * mix(0.45, -0.15, core)), f * mix(0.9, 1.0 - day * 0.35, core)); }`;
export interface Fire { g: THREE.Group; /** 0 off .. 1 full, more is longer */ set(power: number): void }
/** Fire that shoots backwards (-z) from the origin: `r` wide, `len` long at full power. `day`: it keeps its colour in front of a bright sky or snow. */
export function makeFire(r: number, len: number, day = false): Fire {
  const g = new THREE.Group(), mats: THREE.ShaderMaterial[] = [];
  for (const core of [0, 1]) {
    const pts: THREE.Vector2[] = [], R = core ? r * 0.55 : r, L = core ? len * 0.5 : len; for (let i = 0; i <= 14; i++) { const k = i / 14; pts.push(new THREE.Vector2(Math.max(0.001, R * (k < 0.18 ? 0.8 + k * 1.9 : 1.14 * Math.pow(Math.max(0, 1 - (k - 0.18) / 0.82), 0.62))), k * L)); }
    const m = new THREE.ShaderMaterial({ uniforms: { t: time, power: { value: 0 }, core: { value: core }, day: { value: day ? 1 : 0 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: day ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide }); mats.push(m);
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 26).rotateX(-Math.PI / 2), m); mesh.frustumCulled = false; mesh.renderOrder = 4 + core; g.add(mesh);
  }
  g.visible = false; return { g, set(p) { g.visible = p > 0.01; for (const m of mats) m.uniforms.power.value = p; } };
}
/** once a frame while any fire burns */
export const tickFire = (dt: number) => { time.value += dt; };

interface Puff { p: THREE.Vector3; v: THREE.Vector3; r: number; life: number; max: number; hot: number; drag: number; tone: number; rot: number; spin: number; far: number }
/** Four lumpy puffs in one small picture: red and green say which way the surface faces, blue is how deep it lies, alpha how thick it is. Made once. */
let puffs: THREE.DataTexture | null = null;
function puffTex() {
  if (puffs) return puffs; const T = 160, W = T * 2, d = new Uint8Array(W * W * 4); let s = 77; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 4; k++) {
    const balls: [number, number, number, number][] = [[0, 0, 0, 0.52]]; for (let i = 0; i < 54; i++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * 0.58, r = 0.13 + rnd() * rnd() * 0.27 * (1.2 - q); balls.push([Math.cos(a) * q, Math.sin(a) * q, Math.sqrt(Math.max(0, 0.42 - q * q)) * (0.7 + rnd() * 0.4), r]); }
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const u = ((x + 0.5) / T) * 2 - 1, v = ((y + 0.5) / T) * 2 - 1; let top = -9, nx = 0, ny = 0, w = 0, thick = 0;
      for (const [bx, by, bz, r] of balls) { const dx = u - bx, dy = v - by, q = r * r - dx * dx - dy * dy; if (q <= 0) continue; const h = bz + Math.sqrt(q), g = Math.exp(h * 11); nx += (dx / r) * g; ny += (dy / r) * g; w += g; top = Math.max(top, h); thick = Math.max(thick, q / (r * r)); }
      const i = ((y + (k >> 1) * T) * W + x + (k & 1) * T) * 4, e = Math.hypot(u, v); if (w > 0) { nx = nx / w * 0.75 + u * 0.35; ny = ny / w * 0.75 + v * 0.35; }
      d[i] = 127.5 + 127 * Math.max(-1, Math.min(1, nx)); d[i + 1] = 127.5 + 127 * Math.max(-1, Math.min(1, ny)); d[i + 2] = 255 * Math.max(0, Math.min(1, top * 1.15)); d[i + 3] = 255 * Math.min(1, thick * 1.15) * Math.max(0, Math.min(1, (0.98 - e) * 3.2));
    }
  }
  puffs = new THREE.DataTexture(d, W, W); puffs.magFilter = THREE.LinearFilter; puffs.minFilter = THREE.LinearMipmapLinearFilter; puffs.generateMipmaps = true; puffs.needsUpdate = true; return puffs;
}
const SMOKE_V = `attribute vec4 iP; attribute vec4 iQ; uniform vec3 uSun; varying vec2 vUv; varying vec2 vR; varying vec4 vI; varying vec3 vL; varying vec3 vUp; varying vec3 vB; varying float vY;
#include <fog_pars_vertex>
uniform vec4 uBlaze;
void main(){
  float c = cos(iQ.x), s = sin(iQ.x), tile = floor(iQ.y), r = iP.w; vR = vec2(c, s); vUv = (uv * 0.98 + 0.01) * 0.5 + vec2(mod(tile, 2.0), floor(tile * 0.5)) * 0.5;
  vec4 wp = modelMatrix * vec4(iP.xyz, 1.0), mvPosition = viewMatrix * wp; float near = length(mvPosition.xyz);
  vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y) * r; vI = vec4(fract(iQ.y), iQ.z, iQ.w, smoothstep(r * 0.45, r * 1.7 + 0.6, near));
  vY = wp.y + q.x * viewMatrix[1][0] + q.y * viewMatrix[1][1]; mvPosition.xy += q; vL = mat3(viewMatrix) * uSun; vUp = vec3(viewMatrix[1][0], viewMatrix[1][1], viewMatrix[1][2]); vB = (viewMatrix * vec4(uBlaze.xyz, 1.0)).xyz - mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition; if (vI.w < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  #include <fog_vertex>
}`;
const SMOKE_F = `uniform sampler2D uTex; uniform vec3 uCol; uniform vec3 uSunC; uniform vec3 uSky; uniform vec3 uGnd; uniform float uGlow; uniform float uFloor; uniform float uSoft; uniform vec4 uBlaze; varying vec2 vUv; varying vec2 vR; varying vec4 vI; varying vec3 vL; varying vec3 vUp; varying vec3 vB; varying float vY;
#include <fog_pars_fragment>
void main(){
  vec4 t = texture2D(uTex, vUv); float age = vI.y, e = 0.72 * smoothstep(0.3, 1.0, age), a = smoothstep(e, e + uSoft, t.a) * smoothstep(0.0, 0.07, age) * (1.0 - smoothstep(0.72, 1.0, age)) * vI.w * smoothstep(uFloor, uFloor + 1.4, vY); if (a < 0.01) discard;
  vec2 m = t.rg * 2.0 - 1.0; vec3 n = vec3(vR.x * m.x - vR.y * m.y, vR.y * m.x + vR.x * m.y, 0.0); n.z = sqrt(max(0.05, 1.0 - dot(n.xy, n.xy)));
  vec3 col = uCol * (vI.x * 1.12), c = col * (mix(uGnd, uSky, dot(n, vUp) * 0.5 + 0.5) + uSunC * smoothstep(-0.45, 1.0, dot(n, vL)) + uGlow) * mix(0.5, 1.06, smoothstep(0.15, 0.85, t.b));
  float q = dot(vB, vB); c += col * vec3(1.0, 0.44, 0.13) * uBlaze.w * (0.3 + 0.9 * max(0.0, dot(n, vB) * inversesqrt(q + 0.01))) / (1.0 + q / 260.0);
  c = mix(c, mix(vec3(1.5, 0.34, 0.05), vec3(2.6, 1.5, 0.5), t.b) * (0.6 + 0.6 * n.z), clamp(vI.z, 0.0, 1.0)); gl_FragColor = vec4(c, a * mix(0.94, 1.0, vI.z));
  #include <fog_fragment>
}`;
/** Soft rolling smoke, steam and clouds: many puffs in one draw, lit by the sun, the sky and the rocket's own fire. */
export class Smoke {
  mesh: THREE.Mesh; private list: Puff[] = []; private next = 0; private live = 0; private P: Float32Array; private Q: Float32Array; private g: THREE.InstancedBufferGeometry; private u: Record<string, { value: any }>; private eye = new THREE.Vector3(); private lamps: { sun: THREE.DirectionalLight | null; sky: THREE.HemisphereLight | null } | null = null; private order: Puff[] = [];
  /** `floor`: the smoke melts away softly where it touches the ground at this height; `soft`: how blurred the edges are (clouds 0.95) */
  constructor(parent: THREE.Object3D, private n = 240, color = 0xcfd2dc, glow = 0.12, _detail = 3, floor = -1e4, soft = 0.55) {
    const g = this.g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(2, 2); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); this.P = new Float32Array(n * 4); this.Q = new Float32Array(n * 4);
    for (const [k, a] of [['iP', this.P], ['iQ', this.Q]] as const) { const b = new THREE.InstancedBufferAttribute(a, 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.instanceCount = 1; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTex: { value: puffTex() }, uCol: { value: new THREE.Color(color) }, uSun: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() }, uSunC: { value: new THREE.Color(0.8, 0.76, 0.7) }, uSky: { value: new THREE.Color(0.4, 0.45, 0.55) }, uGnd: { value: new THREE.Color(0.26, 0.25, 0.27) }, uGlow: { value: glow * 0.5 }, uFloor: { value: floor }, uSoft: { value: soft }, uBlaze: blaze };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: SMOKE_V, fragmentShader: SMOKE_F, transparent: true, depthWrite: false, fog: true })); this.mesh.frustumCulled = false; this.mesh.layers.set(2); this.mesh.renderOrder = 3; this.mesh.visible = false; this.mesh.userData.noCollide = true; parent.add(this.mesh);
    this.mesh.onBeforeRender = (_r, _s, cam) => { this.eye.setFromMatrixPosition(cam.matrixWorld).sub(this.at); };
    for (let i = 0; i < n; i++) this.list.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: 1, life: 0, max: 1, hot: 0, drag: 1, tone: 1, rot: 0, spin: 0, far: 0 });
  }
  private at = new THREE.Vector3();
  /** One puff: it swells to `r`, slows down, and melts away at the end of its life. `hot` starts it as fire. */
  add(p: THREE.Vector3, v: THREE.Vector3, r: number, life: number, hot = 0, drag = 1.1) { const q = this.list[this.next]; this.next = (this.next + 1) % this.n; q.p.copy(p); q.v.copy(v); q.r = r * (0.75 + Math.random() * 0.6) * 1.25; q.life = q.max = life * (0.8 + Math.random() * 0.4); q.hot = hot; q.drag = drag; q.tone = 0.84 + Math.random() * 0.14; q.rot = Math.random() * 6.28; q.spin = (Math.random() - 0.5) * 0.7; this.mesh.visible = true; this.live = 1; }
  clear() { for (const q of this.list) q.life = 0; }
  /** the sun and the sky of the scene the smoke is in */
  private light() {
    if (!this.lamps) { let s: THREE.Object3D = this.mesh; while (s.parent) s = s.parent; const l: NonNullable<Smoke['lamps']> = { sun: null, sky: null }; s.traverse((o) => { if ((o as any).isDirectionalLight && !l.sun) l.sun = o as THREE.DirectionalLight; if ((o as any).isHemisphereLight && !l.sky) l.sky = o as THREE.HemisphereLight; }); this.lamps = l; }
    const { sun, sky } = this.lamps; if (sun) { this.u.uSun.value.copy(sun.position).sub(sun.target.position).normalize(); const c = this.u.uSunC.value as THREE.Color; c.copy(sun.color); const w = (c.r + c.g + c.b) / 3; c.lerp(new THREE.Color(w, w, w), 0.55).multiplyScalar(sun.intensity * 0.27); } if (sky) { this.u.uSky.value.copy(sky.color).multiplyScalar(sky.intensity * 0.36); this.u.uGnd.value.copy(sky.groundColor).multiplyScalar(sky.intensity * 0.36).lerp(this.u.uSky.value, 0.35); }
  }
  update(dt: number, wind = 0, _eye?: THREE.Vector3) {
    if (!this.live) return; this.light(); this.at.setFromMatrixPosition(this.mesh.matrixWorld); const L = this.order; L.length = 0;
    for (const q of this.list) { if (q.life <= 0) continue; q.life -= dt; if (q.life <= 0) continue; const d = Math.exp(-q.drag * dt); q.v.multiplyScalar(d); q.v.x += wind * dt; q.p.addScaledVector(q.v, dt); q.rot += q.spin * dt; q.far = q.p.distanceToSquared(this.eye); L.push(q); }
    L.sort((a, b) => b.far - a.far); // the far ones first
    for (let i = 0; i < L.length; i++) { const q = L[i], u = 1 - q.life / q.max, k = i * 4, P = this.P, Q = this.Q, w = 1 - u; P[k] = q.p.x; P[k + 1] = q.p.y; P[k + 2] = q.p.z; P[k + 3] = q.r * (0.32 + 0.68 * (1 - w * w * Math.sqrt(w))); Q[k] = q.rot; Q[k + 1] = (((q.spin * 1e4) | 0) & 3) + Math.min(0.99, q.tone * 0.9); Q[k + 2] = u; Q[k + 3] = q.hot > 0 ? q.hot * Math.max(0, 1 - (q.max - q.life) * 1.5) : 0; }
    for (const k of ['iP', 'iQ']) { const a = this.g.attributes[k] as THREE.InstancedBufferAttribute; a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(4, L.length * 4)); a.needsUpdate = true; } this.g.instanceCount = Math.max(1, L.length);
    if (!L.length) { this.live = 0; this.mesh.visible = false; }
  }
}

/** While a film runs the screen is empty: no buttons, no map, no name. */
let filmOn = false;
export function filmMode(on: boolean) {
  if (on === filmOn) return; filmOn = on; if (!document.getElementById('mw-film')) { const st = document.createElement('style'); st.id = 'mw-film'; st.textContent = 'body.film :is(#mw-badge, #mw-mission, #mw-way, #more, #mw-out) { display: none !important; }'; document.head.appendChild(st); } document.body.classList.toggle('film', on);
}

// ---------- on the screen: big numbers, and white all over inside a cloud ----------
let countEl: HTMLDivElement | null = null, whiteEl: HTMLDivElement | null = null;
/** A huge number (or a short shout) that pops in; '' takes it away. */
export function bigText(t: string) {
  if (!t && !countEl) return;
  if (!countEl) { countEl = document.createElement('div'); countEl.style.cssText = 'position:fixed;left:0;right:0;top:4vh;text-align:center;font:700 170px Fredoka,system-ui,sans-serif;color:#ffd23f;-webkit-text-stroke:12px #23305a;paint-order:stroke fill;z-index:13;pointer-events:none;line-height:1'; document.body.appendChild(countEl); }
  countEl.textContent = t; countEl.style.fontSize = t.length > 2 ? '104px' : '170px'; if (t) countEl.animate([{ transform: 'scale(2.1)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: 0.5 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'ease-out' });
}
export function whiteOut(k: number) {
  if (!whiteEl) { if (k <= 0) return; whiteEl = document.createElement('div'); whiteEl.style.cssText = 'position:fixed;inset:0;background:#eef4fb;z-index:11;pointer-events:none;opacity:0'; document.body.appendChild(whiteEl); }
  whiteEl.style.opacity = String(Math.max(0, Math.min(1, k))); whiteEl.style.display = k > 0 ? '' : 'none';
}
/** A film shot: where the camera is, what it looks at, how wide, how much it shakes, which way is up. */
export interface Shot { eye: THREE.Vector3; at: THREE.Vector3; fov?: number; shake?: number; up?: THREE.Vector3 }
