// Rocket things: roaring fire (one small shader), fat rolling smoke and clouds (one instanced
// mesh of soft balls, drawn in a single go), the big countdown numbers and the white-out while
// flying through a cloud. Used on the launch pad (spaceBase.ts) and on the way up (space.ts).
import * as THREE from 'three';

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

interface Puff { p: THREE.Vector3; v: THREE.Vector3; r: number; life: number; max: number; grow: number; hot: number; drag: number; tone: number }
export class Smoke {
  mesh: THREE.InstancedMesh; private list: Puff[] = []; private next = 0; private live = 0; private m = new THREE.Matrix4(); private s = new THREE.Vector3(); private q = new THREE.Quaternion(); private c = new THREE.Color();
  private cold = new THREE.Color(); private fire = new THREE.Color(0xff9a3a);
  constructor(parent: THREE.Object3D, private n = 240, private color = 0xcfd2dc, glow = 0.12, detail = 3) {
    const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.09 * Math.sin(x * 5 + 1) * Math.cos(y * 6) + 0.07 * Math.sin(z * 7 + y * 3); P.setXYZ(i, x * k, y * k, z * k); const N = new THREE.Vector3(x, y, z).multiplyScalar(1.0).add(new THREE.Vector3(-0.45 * Math.cos(x * 5 + 1) * Math.cos(y * 6), 0.5 * Math.sin(x * 5 + 1) * Math.sin(y * 6), -0.45 * Math.cos(z * 7 + y * 3)).multiplyScalar(0.55)).normalize(); g.attributes.normal.setXYZ(i, N.x, N.y, N.z); }
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 1, emissive: color, emissiveIntensity: glow }), n); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.layers.set(2);
    for (let i = 0; i < n; i++) { this.list.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: 1, life: 0, max: 1, grow: 1, hot: 0, drag: 1, tone: 1 }); this.mesh.setColorAt(i, this.c.set(color)); this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); } this.mesh.visible = false; this.mesh.userData.noCollide = true; parent.add(this.mesh);
  }
  /** One puff: it swells to `r`, slows down, and melts away at the end of its life. `hot` starts it orange. */
  add(p: THREE.Vector3, v: THREE.Vector3, r: number, life: number, hot = 0, drag = 1.1) { const q = this.list[this.next]; this.next = (this.next + 1) % this.n; q.p.copy(p); q.v.copy(v); q.r = r * (0.7 + Math.random() * 0.6); q.life = q.max = life * (0.8 + Math.random() * 0.4); q.hot = hot; q.drag = drag; q.tone = 0.86 + Math.random() * 0.16; this.mesh.visible = true; this.live = 1; }
  clear() { for (const q of this.list) q.life = 0; }
  /** `eye`: puffs right in front of the camera melt away, so they never fill the picture */
  update(dt: number, wind = 0, eye?: THREE.Vector3) {
    if (!this.live) return; let any = 0; this.cold.set(this.color);
    this.list.forEach((q, i) => {
      if (q.life <= 0) { if (q.max) { q.max = 0; this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); } return; } any++; q.life -= dt; const d = Math.exp(-q.drag * dt); q.v.x *= d; q.v.z *= d; q.v.y *= d; q.v.x += wind * dt; q.p.addScaledVector(q.v, dt);
      const u = 1 - q.life / q.max, k = Math.min(1, u * 5) * (0.55 + 0.45 * Math.min(1, u * 1.6)) * Math.min(1, (1 - u) * 2.6) * (eye ? Math.max(0, Math.min(1, (q.p.distanceTo(eye) - q.r * 1.25) / (q.r * 1.1))) : 1); this.m.compose(q.p, this.q.set(0, Math.sin(i), 0, Math.cos(i)), this.s.setScalar(Math.max(0, q.r * k))); this.mesh.setMatrixAt(i, this.m);
      this.c.copy(this.cold).multiplyScalar(q.tone); if (q.hot > 0) { const h = q.hot * Math.max(0, 1 - (q.max - q.life) * 1.5); this.c.lerp(this.fire, h).multiplyScalar(1 + h * 1.4); } this.mesh.setColorAt(i, this.c);
    });
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true; if (!any) { this.live = 0; this.mesh.visible = false; }
  }
}

/** While a film runs the screen is empty: no buttons, no map, no name. */
let filmOn = false;
export function filmMode(on: boolean) {
  if (on === filmOn) return; filmOn = on; if (!document.getElementById('mw-film')) { const st = document.createElement('style'); st.id = 'mw-film'; st.textContent = 'body.film :is(#mw-badge, #mw-mission, #more, #mw-out) { display: none !important; }'; document.head.appendChild(st); } document.body.classList.toggle('film', on);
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
