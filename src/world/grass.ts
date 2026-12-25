// Thick grass round the child: about 45,000 little clumps in one draw call. The land is cut into
// squares of 8 m; the ones near the child are filled a few at a time (never all in one frame), the
// ones left behind give their place back. Everything else happens on the graphics card: wind, blades
// that bend away from the child, and growing short towards the edge so the end is never seen.
import * as THREE from 'three';
import { sky, winterHere, year } from './groundFx';

/** how far the grass reaches, one square, clumps along one side of it, squares at most */
const R = 38, CH = 8, SIDE = 24, PER = SIDE * SIDE, SLOTS = 100, BLADES = 5;
const hash = (x: number, z: number, k: number) => { let h = (x * 374761393 + z * 668265263 + k * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16; return ((h >>> 0) % 100000) / 100000; };

/** The colours of the ground, so the grass fits what it grows on: a terrain with a colour per corner of its grid. */
type Tint = { x0: number; z0: number; cell: number; nx: number; nz: number; col: Float32Array; /** grass on every colour (lilac meadows) */ all?: boolean };
const tints: Tint[] = [];
export const groundTint = (t: Tint) => { tints.push(t); };
/** the big flat meadow (the middle colour of its picture) */ const PLAIN = new THREE.Color(0x81c651);
/** the colour of the ground, or false where nothing green grows (earth, rock, snow) */
function tintAt(x: number, z: number, c: THREE.Color) {
  for (const t of tints) { const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell); if (i >= 0 && j >= 0 && i <= t.nx && j <= t.nz) { c.fromArray(t.col, (j * (t.nx + 1) + i) * 3); return t.all || c.g > c.r * 1.02 && c.g > c.b * 1.02; } }
  c.copy(PLAIN); return true;
}

/** what grows at a place: 0 = nothing, else how high (1 = as high as in the wild), and how high the ground is */
export type Grows = { at: (x: number, z: number) => number; y: (x: number, z: number) => number };

const VERT = `attribute vec4 iPos; attribute vec4 iTint; attribute vec3 aRoot;
uniform vec3 uKid; uniform vec2 uMid; uniform vec4 uGr; varying vec3 vTint;
`;
const PLACE = `
float gT = aRoot.z, gD = distance(iPos.xz, uMid) / uGr.y, gSd = iPos.w;
float gKeep = step(fract(gSd * 57.31), uGr.w * (1.0 - 0.7 * smoothstep(0.4, 1.0, gD)));
float gH = iTint.a * uGr.z * gKeep * (1.0 - smoothstep(0.72, 1.0, gD));
float gA = gSd * 6.2832, gC = cos(gA), gS = sin(gA); mat2 gM = mat2(gC, gS, -gS, gC);
vec2 gRoot = gM * aRoot.xy, gOff = gM * (position.xz - aRoot.xy) * (1.0 + 1.1 * gD);
vec3 gP = vec3(iPos.x + gRoot.x + gOff.x * step(0.001, gH), iPos.y + position.y * gH, iPos.z + gRoot.y + gOff.y * step(0.001, gH));
float gWave = sin(dot(gP.xz, vec2(0.21, 0.13)) - uGr.x * 1.5) * 0.6 + sin(dot(gP.xz, vec2(-0.5, 0.83)) + uGr.x * 2.3 + gSd * 4.0) * 0.4;
gP.xz += vec2(0.16, 0.1) * gWave * gT * gT * gH * 2.2;
vec2 gAway = gP.xz - uKid.xz; float gNear = length(gAway), gPush = (1.0 - smoothstep(0.15, 0.85, gNear)) * step(abs(iPos.y - uKid.y), 1.3);
gP.xz += gAway / max(gNear, 0.05) * gPush * gT * 0.32; gP.y -= position.y * gH * gPush * 0.55;
transformed = gP;
vec3 gG = iTint.rgb * iTint.rgb; vTint = mix(gG * 0.62, gG * vec3(1.32, 1.22, 1.0) + vec3(0.02, 0.03, 0.0), gT) * (0.84 + 0.32 * fract(gSd * 91.7));
`;

export class Grass {
  readonly mesh: THREE.Mesh;
  /** 0..1: how many of the clumps are drawn (fewer on a graphics card that is slow) */ share = 1;
  private pos: THREE.InstancedBufferAttribute; private tint: THREE.InstancedBufferAttribute;
  private slots = new Map<string, { i: number; n: number }>(); private free: number[] = []; private queue: [number, number][] = [];
  private cx = 1e9; private cz = 1e9; private stale = new Set<string>(); private c = new THREE.Color(); private low = 0;
  private u = { uKid: { value: new THREE.Vector3(0, -99, 0) }, uMid: { value: new THREE.Vector2() }, /** time, reach, height, share */ uGr: { value: new THREE.Vector4(0, R, 1, 1) } };
  constructor(scene: THREE.Scene, private grows: Grows) {
    const P: number[] = [], A: number[] = [], N: number[] = [], I: number[] = [];
    for (let b = 0; b < BLADES; b++) {
      const a = b * 2.4 + 0.4, r = b ? 0.1 + 0.035 * b : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, f = b * 1.9, dx = Math.cos(f), dz = Math.sin(f), h = 0.27 + 0.05 * ((b * 3) % 5), l = 0.09 + 0.03 * (b % 3), w = 0.026, v = P.length / 3;
      const put = (s: number, t: number, wide: number) => { const o = l * t * t; P.push(x + dx * w * s * wide + dz * o, h * t, z + dz * w * s * wide - dx * o); A.push(x, z, t); N.push(dz * 0.25, 1, -dx * 0.25); };
      put(-1, 0, 1); put(1, 0, 1); put(-1, 0.55, 0.78); put(1, 0.55, 0.78); put(0, 1, 0); I.push(v, v + 1, v + 2, v + 2, v + 1, v + 3, v + 2, v + 3, v + 4);
    }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aRoot', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(SLOTS * PER * 4), 4); this.tint = new THREE.InstancedBufferAttribute(new Uint8Array(SLOTS * PER * 4), 4, true);
    for (const a of [this.pos, this.tint]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPos', this.pos); g.setAttribute('iTint', this.tint); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); // it is always round the child, so the culler leaves it alone
    const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.95 }); m.userData.plant = 1;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = VERT + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + PLACE);
      // both sides of a blade take the light like the ground it stands on
      sh.fragmentShader = 'varying vec3 vTint;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vTint;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    m.customProgramCacheKey = () => 'grass';
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'grass'; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.castShadow = false; this.mesh.userData.detail = true; this.mesh.userData.noCollide = true; this.mesh.layers.set(1); scene.add(this.mesh);
    for (let i = SLOTS - 1; i >= 0; i--) this.free.push(i);
  }
  /** something here changed (mown, or free again): fill these squares anew */
  again(x: number, z: number, r: number) { for (const k of this.slots.keys()) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + 0.5) * CH - x) < r + CH / 2 && Math.abs((b + 0.5) * CH - z) < r + CH / 2) this.stale.add(k); } this.cx = 1e9; }

  update(dt: number, at: THREE.Vector3, show: boolean) {
    const g = this.mesh.geometry as THREE.InstancedBufferGeometry, u = this.u.uGr.value; u.x += dt;
    if (!show) { this.mesh.visible = false; return; }
    this.u.uKid.value.copy(at); this.u.uMid.value.set(at.x, at.z);
    // only the tips look out of deep snow
    const snow = Math.max(sky.snow.value, winterHere(at.x, at.z) ? year.winter.value : 0); this.low += (THREE.MathUtils.smoothstep(snow, 0.15, 0.9) - this.low) * Math.min(1, dt * 2); u.z = 1 - 0.6 * this.low; u.w = this.share * (1 - 0.45 * this.low);
    const cx = Math.floor(at.x / CH), cz = Math.floor(at.z / CH);
    if (cx !== this.cx || cz !== this.cz) {
      this.cx = cx; this.cz = cz; const n = Math.ceil(R / CH) + 1, want = new Set<string>(); this.queue.length = 0;
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        // the middle of the child's own square is up to half a square away from the child
        if (Math.hypot(Math.max(0, Math.abs(i) - 0.5), Math.max(0, Math.abs(j) - 0.5)) * CH > R - 2) continue; const k = `${cx + i},${cz + j}`; want.add(k); if (!this.slots.has(k) || this.stale.has(k)) this.queue.push([cx + i, cz + j]);
      }
      for (const [k, s] of this.slots) if (!want.has(k)) { this.clear(s.i); this.free.push(s.i); this.slots.delete(k); this.stale.delete(k); }
      this.queue.sort((a, b) => Math.hypot(b[0] - cx, b[1] - cz) - Math.hypot(a[0] - cx, a[1] - cz)); // the nearest is taken from the end
    }
    if (this.queue.length) { const t0 = performance.now(), most = this.queue.length > 40 ? 4 : 1.2; do { const [a, b] = this.queue.pop()!; this.fill(a, b); } while (this.queue.length && performance.now() - t0 < most); }
    let top = 0, any = 0; for (const s of this.slots.values()) if (s.n) { any += s.n; top = Math.max(top, s.i + 1); }
    g.instanceCount = top * PER; this.mesh.visible = any > 0;
  }
  private clear(i: number) { const a = this.tint.array as Uint8Array, o = i * PER * 4; a.fill(0, o, o + PER * 4); this.tint.addUpdateRange(o, PER * 4); this.tint.needsUpdate = true; }
  private fill(a: number, b: number) {
    const k = `${a},${b}`; let s = this.slots.get(k); if (!s) { const i = this.free.pop(); if (i == null) return; this.slots.set(k, s = { i, n: 0 }); } this.stale.delete(k); s.n = 0;
    const P = this.pos.array as Float32Array, T = this.tint.array as Uint8Array, c = this.c, o = s.i * PER * 4, st = CH / SIDE; T.fill(0, o, o + PER * 4);
    // is there grass? asked once for each metre; the clumps themselves are strewn
    for (let mz = 0; mz < CH; mz++) for (let mx = 0; mx < CH; mx++) {
      const X = a * CH + mx, Z = b * CH + mz, high = this.grows.at(X + 0.5, Z + 0.5); if (!high || !tintAt(X + 0.5, Z + 0.5, c)) continue; const per = SIDE / CH;
      const lush = 0.72 + 0.32 * Math.sin(X * 0.31 + Math.sin(Z * 0.17) * 2) * Math.sin(Z * 0.27) + 0.3 * hash(X, Z, 9);
      for (let q = 0; q < per * per; q++) {
        const h1 = hash(X, Z, q * 3 + 20), h2 = hash(X, Z, q * 3 + 21), h3 = hash(X, Z, q * 3 + 22), x = X + ((q % per) + h1) * st, z = Z + (((q / per) | 0) + h2) * st, w = o + s.n++ * 4;
        P[w] = x; P[w + 1] = this.grows.y(x, z) - 0.03; P[w + 2] = z; P[w + 3] = h3;
        T[w] = Math.sqrt(c.r) * 255; T[w + 1] = Math.sqrt(c.g) * 255; T[w + 2] = Math.sqrt(c.b) * 255; T[w + 3] = Math.min(255, high * lush * (0.75 + 0.5 * h1) * 205);
      }
    }
    this.pos.addUpdateRange(o, PER * 4); this.tint.addUpdateRange(o, PER * 4); this.pos.needsUpdate = this.tint.needsUpdate = true;
  }
}
