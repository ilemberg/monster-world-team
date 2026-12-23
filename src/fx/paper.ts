import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import type { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';

// The world as a colouring book (mission 12): white paper with dark outlines, drawn over the finished
// picture, so nothing in the world has to change for it. Three things say where there is colour:
//   the map   = a small picture seen from above (`paint`, `wipe`), one square is a piece of the ground
//   `have`    = red, yellow and blue: how far each of the three first colours is back. Orange needs red
//               and yellow, green needs yellow and blue, so the child sees colours mix in the whole world
//   `sky`     = the colour of the sky on its own
// It costs nothing while `on` is false. `start` and `stop` belong behind a dark screen.
const N = 256;

export class Paper {
  on = false;
  /** 0 = the world as it always is, 1 = all paper */ k = 0; /** another story is played: the world looks as always */ hush = false;
  /** red, yellow, blue: 0 gone, 1 back */ readonly have = new THREE.Vector3();
  sky = 0;
  /** colour outside of the map's square */ outside = 0;
  /** a ring over the whole world from x, z on: `r` how wide, `way` -1 = white inside, 1 = colour inside, 0 = no ring */ readonly ring = { x: 0, z: 0, r: 0, way: 0 };
  readonly pass: ShaderPass; private composer: EffectComposer | null = null;
  private data = new Uint8Array(N * N); private tex = new THREE.DataTexture(this.data, N, N, THREE.RedFormat); private win = { x: 0, z: 0, size: 120 }; private slow = 0; private seen = false;
  constructor() {
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    this.pass = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, tMap: { value: null }, uInv: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2(1, 1) }, uK: { value: 0 }, uHave: { value: new THREE.Vector3() }, uSky: { value: 0 }, uOut: { value: 0 }, uWin: { value: new THREE.Vector3(0, 0, 1 / 120) }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform sampler2D tMap; uniform mat4 uInv; uniform vec2 uPx; uniform float uK; uniform vec3 uHave; uniform float uSky; uniform float uOut; uniform vec3 uWin; uniform vec4 uRing; varying vec2 vUv;
float D(vec2 o){ return texture2D(tDepth, vUv + o * uPx).x; }
vec3 C(vec2 o){ vec3 c = max(texture2D(tDiffuse, vUv + o * uPx).rgb, vec3(0.0)); return c / (1.0 + c); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
/** how much of red, yellow and blue a colour is made of */
vec3 parts(float h){ return vec3(1.0 - smoothstep(0.62, 0.95, h) + smoothstep(4.05, 4.6, h), smoothstep(0.1, 0.35, h) * (1.0 - smoothstep(2.35, 2.95, h)), smoothstep(1.2, 1.65, h) * (1.0 - smoothstep(5.05, 5.6, h))); }
void main(){
  vec4 src = texture2D(tDiffuse, vUv); vec3 c = max(src.rgb, vec3(0.0)); float d = D(vec2(0.0));
  // outlines: 1 / distance is a straight line across every flat thing, so any bend in it is an edge
  float L = D(vec2(-1.0, 0.0)), R = D(vec2(1.0, 0.0)), U = D(vec2(0.0, 1.0)), B = D(vec2(0.0, -1.0));
  float near = max(1.0 - min(d, min(min(L, R), min(U, B))), 1e-7), bend = (abs(L + R - 2.0 * d) + abs(U + B - 2.0 * d)) / near;
  float line = smoothstep(0.012, 0.05, bend);
  vec3 cl = C(vec2(-1.0, 0.0)), cr = C(vec2(1.0, 0.0)), cu = C(vec2(0.0, 1.0)), cb = C(vec2(0.0, -1.0)); float pencil = smoothstep(0.09, 0.3, length(cl - cr) + length(cu - cb));
  vec4 w = uInv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec3 p = w.xyz / w.w; bool sky = abs(w.w) < 0.0006; // farther than 1700 m
  // where is colour? the map from above, with a rough edge like water colour
  vec2 m = (p.xz - uWin.xy) * uWin.z + 0.5; float in1 = step(0.0, m.x) * step(m.x, 1.0) * step(0.0, m.y) * step(m.y, 1.0);
  float spot = mix(uOut, texture2D(tMap, m).x, in1), s0 = 90.0 * uWin.z, rough = (noise(p.xz * 1.7 * s0 + p.y * 0.6) - 0.5) * 0.34 + (noise(p.xz * 6.0 * s0) - 0.5) * 0.12; float here = sky ? uSky : smoothstep(0.42, 0.56, spot + rough * step(0.02, spot) * step(spot, 0.98)), rim = sky ? 0.0 : here * (1.0 - smoothstep(0.56, 0.74, spot + rough));
  // a ring that runs over the whole world: white inside of it (-1), or colour (1)
  if (uRing.w != 0.0) { float r = length(p.xz - uRing.xy) + (noise(p.xz * 0.35) - 0.5) * (1.5 + uRing.z * 0.04) + (sky ? 0.0 : p.y * 0.15), in2 = 1.0 - smoothstep(uRing.z - 0.4, uRing.z + 0.4, r); if (sky) in2 = smoothstep(900.0, 2200.0, uRing.z); here = uRing.w < 0.0 ? here * (1.0 - in2) : max(here, in2); }
  // which colours are back?
  float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), sa = (hi - lo) / max(hi, 1e-4), h = 0.0;
  if (hi - lo > 1e-5) { if (hi == c.r) h = mod((c.g - c.b) / (hi - lo) + 6.0, 6.0); else if (hi == c.g) h = (c.b - c.r) / (hi - lo) + 2.0; else h = (c.r - c.g) / (hi - lo) + 4.0; }
  vec3 n = parts(h); if (h > 5.6) n = vec3(1.0, 0.0, 0.0); vec3 q = mix(vec3(1.0), uHave, n); float all3 = min(uHave.x, min(uHave.y, uHave.z)), back = mix(all3, q.x * q.y * q.z, smoothstep(0.16, 0.4, sa));
  float a = max(here, back);
  // the paper: nearly white, a breath of shadow so that round things stay round
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722)), sh = mix(0.74, 1.0, smoothstep(0.0, 0.36, lum / (1.0 + lum)));
  float grain = noise(vUv / uPx * 0.35) * 0.05; vec3 paper = vec3(2.5, 2.42, 2.2) * (sh * sh - grain);
  float ink = max(line, pencil * 0.62) * (sky ? 0.0 : 1.0); paper *= mix(vec3(1.0), vec3(0.012, 0.011, 0.02), 1.0 - pow(1.0 - ink, 2.2));
  vec3 wet = mix(c, c * c * 1.15 / max(lum, 0.12), rim * 0.55); vec3 o = mix(paper, wet, a);
  gl_FragColor = vec4(min(mix(c, o, uK), vec3(7.0)), 1.0);
}`,
    });
    this.pass.enabled = false; this.pass.uniforms.tMap.value = this.tex;
  }
  /** belongs right behind the picture of the world, before any other pass */ into(c: EffectComposer) { this.composer = c; c.addPass(this.pass); }
  /** white paper must not glow */ bloom: { threshold: number } | null = null;

  /** the distances of the picture are kept as well from now on */
  start() { if (this.on || !this.composer) return; for (const rt of [this.composer.renderTarget1, this.composer.renderTarget2]) { rt.dispose(); rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height, THREE.UnsignedIntType); } this.on = true; if (this.bloom) this.bloom.threshold = 3.2; this.k = 1; this.have.set(0, 0, 0); this.sky = this.outside = 0; this.ring.way = 0; this.wipe(0); }
  stop() { if (!this.on || !this.composer) return; for (const rt of [this.composer.renderTarget1, this.composer.renderTarget2]) { const t = rt.depthTexture; rt.dispose(); rt.depthTexture = null; t?.dispose(); } if (this.bloom) this.bloom.threshold = 1.1; this.on = this.pass.enabled = false; this.k = 0; this.pass.uniforms.tDepth.value = null; }

  /** one picture with it while the loading screen shows, so that the first one in the game does not have to wait */ warm(draw: () => void) { this.start(); draw(); this.stop(); }
  /** which piece of the ground the map shows: its middle and how wide it is (0.5 m a square at 120 m) */
  look(x: number, z: number, size: number, v = 0) { this.win = { x, z, size }; this.pass.uniforms.uWin.value.set(x, z, 1 / size); this.wipe(v); }
  /** the square goes along with somebody; what is painted stays where it is on the ground */
  follow(x: number, z: number) {
    const w = this.win, cell = w.size / N, dx = x - w.x, dz = z - w.z; if (Math.abs(dx) < w.size * 0.2 && Math.abs(dz) < w.size * 0.2) return; const i = Math.round(dx / cell), j = Math.round(dz / cell), v = this.outside * 255, was = this.data.slice();
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const p = a + i, q = b + j; this.data[b * N + a] = p < 0 || q < 0 || p >= N || q >= N ? v : was[q * N + p]; } w.x += i * cell; w.z += j * cell; this.pass.uniforms.uWin.value.set(w.x, w.z, 1 / w.size); this.tex.needsUpdate = true;
  }
  /** everything in the square the same */ wipe(v: number) { this.data.fill(v * 255); this.tex.needsUpdate = true; }
  /** a round spot of colour (v = 1) or of white (v = 0) */
  paint(x: number, z: number, r: number, v = 1) {
    const f = N / this.win.size, cx = ((x - this.win.x) / this.win.size + 0.5) * N - 0.5, cz = ((z - this.win.z) / this.win.size + 0.5) * N - 0.5, R = r * f + 1.5; let hit = false;
    for (let j = Math.max(0, Math.floor(cz - R)); j <= Math.min(N - 1, Math.ceil(cz + R)); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(N - 1, Math.ceil(cx + R)); i++) { const d = Math.hypot(i - cx, j - cz), a = Math.max(0, Math.min(1, (R - d) / Math.max(1.5, R * 0.3))); if (a <= 0) continue; const o = j * N + i, was = this.data[o], w = v > 0.5 ? Math.max(was, a * 255 * v) : Math.min(was, 255 - a * 255 * (1 - v)); if (w !== was) { this.data[o] = w; hit = true; } }
    if (hit) this.tex.needsUpdate = true;
  }
  /** colour goes away by itself: `secs` until a full spot is gone */
  fade(dt: number, secs: number) { this.slow += dt; if (this.slow < 0.1) return; const n = Math.max(1, Math.round((255 * this.slow) / secs)); this.slow = 0; for (let i = 0; i < this.data.length; i++) if (this.data[i]) this.data[i] = Math.max(0, this.data[i] - n); this.tex.needsUpdate = true; }
  /** how much colour there is at a place, 0..1 */
  at(x: number, z: number) { const i = Math.floor(((x - this.win.x) / this.win.size + 0.5) * N), j = Math.floor(((z - this.win.z) / this.win.size + 0.5) * N); return i < 0 || j < 0 || i >= N || j >= N ? this.outside : this.data[j * N + i] / 255; }
  /** how much of the square is coloured, 0..1 */ get share() { let n = 0; for (let i = 0; i < this.data.length; i += 7) if (this.data[i] > 120) n++; return n / Math.ceil(this.data.length / 7); }

  /** once a frame, before the picture is drawn */
  frame(camera: THREE.PerspectiveCamera) {
    const on = this.on && !this.hush && this.k > 0.001; if (on !== this.seen) { this.seen = on; document.body.classList.toggle('mw-white', on); } this.pass.enabled = on; if (!on || !this.composer) return; const u = this.pass.uniforms, rt = this.composer.readBuffer; // the world is drawn into this one, and the passes trade places every frame
    camera.updateMatrixWorld();
    u.tDepth.value = rt.depthTexture; u.uInv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); const px = Math.max(1, rt.height / 760); u.uPx.value.set(px / rt.width, px / rt.height); u.uK.value = this.k; u.uHave.value.copy(this.have); u.uSky.value = this.sky; u.uOut.value = this.outside; u.uRing.value.set(this.ring.x, this.ring.z, this.ring.r, this.ring.way);
  }
}
