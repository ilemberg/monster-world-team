// The snake monsters of the deep. All of them are one drawing: the graphics card bends the same
// body for each (it slithers behind, the front rises up like a cobra's), paints its pattern and
// moves its tongue. Their hats are drawn on top where the head is.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../kit';
import { TAU, V } from '../under/base';
import { deep } from './shape';

/** how long the lying part and the raised part are, before a snake's own size */
const LIE = 2.7, NECK = 1.75;
function shape() {
  // the body: a tube whose place along the snake is kept in aS (0 the tail's tip, 1 the neck's top)
  const N = 46, M = 12, pos: number[] = [], nor: number[] = [], s: number[] = [], kind: number[] = [], ix: number[] = [];
  const rad = (u: number) => 0.27 * Math.min(1, 0.06 + u * 2.4) * (1 - 0.3 * THREE.MathUtils.smoothstep(u, 0.55, 1));
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = i / N, a = (j / M) * TAU, r = rad(u); pos.push(Math.sin(a) * r, Math.cos(a) * r, 0); nor.push(Math.sin(a), Math.cos(a), 0); s.push(u); kind.push(0); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); body.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3)); body.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1)); body.setAttribute('aK', new THREE.Float32BufferAttribute(kind, 1)); body.setIndex(ix);
  // the head (kind 1: its own colours stay, 2: skin, 3: the tongue, 4: the lower jaw), looking along +z
  const part = (k: Kit, kd: number) => { const g = k.geo(), n = g.attributes.position.count; g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(kd), 1)); return g; };
  const skin = new Kit().add(new THREE.SphereGeometry(0.4, 20, 14), 0xffffff, 0, 0.1, 0.06, { sx: 1.02, sy: 0.84, sz: 1.05 }).add(new THREE.SphereGeometry(0.3, 18, 12), 0xffffff, 0, 0.02, 0.4, { sx: 1.05, sy: 0.62, sz: 0.95 }), face = new Kit(), jaw = new Kit().add(new THREE.SphereGeometry(0.29, 16, 10), 0xffffff, 0, -0.11, 0.34, { sx: 1, sy: 0.38, sz: 1 }), tongue = new Kit();
  for (const e of [-1, 1]) { skin.add(new THREE.SphereGeometry(0.2, 14, 10), 0xffffff, e * 0.2, 0.36, 0.14); face.ball(0.165, 0xffffff, e * 0.21, 0.39, 0.23).ball(0.095, 0x1a1230, e * 0.22, 0.4, 0.34, { sx: 0.6 }).ball(0.03, 0xffffff, e * 0.2, 0.45, 0.41).ball(0.03, 0x3a2a4a, e * 0.09, 0.1, 0.66).ball(0.075, 0xff8aa8, e * 0.32, 0.03, 0.4, { sz: 0.7 }); }
  face.add(new THREE.TorusGeometry(0.2, 0.022, 5, 18, 2.5), 0x3a1a3a, 0, -0.02, 0.5, { rx: Math.PI / 2 + 0.25, rz: 0.32 }).cone(0.035, 0.09, 0xffffff, -0.12, -0.08, 0.62, { rx: Math.PI }, 6).cone(0.035, 0.09, 0xffffff, 0.12, -0.08, 0.62, { rx: Math.PI }, 6);
  tongue.box(0.055, 0.02, 0.3, 0xff3a6a, 0, -0.07, 0.2).box(0.035, 0.018, 0.13, 0xff3a6a, -0.035, -0.07, 0.4, { ry: -0.45 }).box(0.035, 0.018, 0.13, 0xff3a6a, 0.035, -0.07, 0.4, { ry: 0.45 });
  return mergeGeometries([body.toNonIndexed(), part(skin, 2), part(face, 1), part(tongue, 3), part(jaw, 4)])!;
}
/** where the neck's top is when a snake is `up` (0 lying, 1 standing tall), before its size: height, forward, and how the head sways */
const crane = (up: number, u: number) => ({ y: 0.24 + up * NECK * 0.86 * (u - Math.sin(u * Math.PI) * 0.12 * 0), z: NECK * u * (1 - up * 0.82) + up * 0.42 * Math.sin(u * Math.PI) });

export interface Snake { x: number; y: number; z: number; /** where it looks */ h: number; /** tips the whole body, swimming */ pitch: number; size: number; /** 0 lies flat, 1 stands tall */ up: number; /** how fast it goes */ v: number; /** talking 0-1 */ talk: number; /** the head turns by itself */ look: number; nod: number; hide?: boolean; /** where in its waves the body is */ run: number; ph: number }
export interface Skin { a: number; b: number; /** 0 bands, 1 diamonds, 2 dots, 3 stripes along, 4 rainbow */ p: number }
export class Snakes {
  readonly list: Snake[] = []; readonly mesh: THREE.InstancedMesh; private I: THREE.InstancedBufferAttribute; private J: THREE.InstancedBufferAttribute; private mt = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private s = V(); private p = V();
  constructor(parent: THREE.Object3D, readonly skins: Skin[]) {
    const n = skins.length, g = shape(), A = new Float32Array(n * 3), B = new Float32Array(n * 4), c = new THREE.Color(); skins.forEach((k, i) => { c.set(k.a).toArray(A, i * 3); c.set(k.b).toArray(B, i * 4); B[i * 4 + 3] = k.p; });
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); this.I = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.J = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.I.setUsage(THREE.DynamicDrawUsage); this.J.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aI', this.I); g.setAttribute('aJ', this.J);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 });
    const BODY = `attribute float aS, aK; attribute vec3 aA; attribute vec4 aB, aI, aJ; varying float vK, vS, vRnd, vUp; varying vec3 vA; varying vec4 vB; uniform float uT;
      const float LIE = ${LIE.toFixed(2)}; const float NECK = ${NECK.toFixed(2)}; const float CUT = ${(LIE / (LIE + NECK)).toFixed(4)};
      // aI: how high it stands, how wide it waves, how far the waves ran, its own number. aJ: talking, look, nod, -
      vec3 snake(float s) { float up = aI.x; if (s < CUT) { float d = (1.0 - s / CUT) * LIE; return vec3(sin(d * 2.3 - aI.z) * aI.y * min(1.0, d * 0.9), 0.24 * min(1.0, 0.25 + s * 3.0), -d); }
        float u = (s - CUT) / (1.0 - CUT); return vec3(sin(uT * 1.1 + aI.w) * 0.09 * up * u * u, 0.24 + up * NECK * 0.86 * u, NECK * u * (1.0 - up * 0.82) + up * 0.42 * sin(u * 3.14159)); }
      mat3 headM() { float a = aJ.y, b = aJ.z; return mat3(cos(a), 0.0, -sin(a), 0.0, 1.0, 0.0, sin(a), 0.0, cos(a)) * mat3(1.0, 0.0, 0.0, 0.0, cos(b), sin(b), 0.0, -sin(b), cos(b)); }`;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, deep);
      sh.vertexShader = BODY + '\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `vec3 c0 = snake(aS), tg = normalize(snake(min(1.0, aS + 0.012)) - snake(max(0.0, aS - 0.012))), sd = normalize(vec3(1.0, 0.0, 0.0) - tg * tg.x), up2 = cross(tg, sd); mat3 hm = headM();
          vec3 objectNormal = aK < 0.5 ? sd * normal.x + up2 * normal.y : hm * normal;`)
        .replace('#include <begin_vertex>', `vec3 transformed; if (aK < 0.5) transformed = c0 + sd * position.x + up2 * position.y; else { vec3 hp = position; if (aK > 3.5) hp.y -= aJ.x * 0.13 * smoothstep(0.0, 0.6, hp.z); if (aK > 2.5 && aK < 3.5) { float f = smoothstep(0.55, 0.8, sin(uT * 1.7 + aI.w * 3.0)) * (0.8 + 0.2 * sin(uT * 30.0)); hp.z = 0.2 + hp.z * f * 1.6; hp.y += sin(uT * 26.0) * 0.05 * f * hp.z - aJ.x * 0.04; } transformed = snake(1.0) + hm * hp; }
          vK = aK; vS = aK < 0.5 ? aS : 1.0; vA = aA; vB = aB; vUp = aK < 0.5 ? position.y / 0.27 : (position.y - 0.05) / 0.4; vRnd = aK < 0.5 ? atan(position.x, position.y) : atan(position.x, position.z);`);
      sh.fragmentShader = `varying float vK, vS, vRnd, vUp; varying vec3 vA; varying vec4 vB; uniform float uT;\n` + sh.fragmentShader.replace('#include <color_fragment>', `
          float on = 0.0; vec3 mark = vB.rgb; bool skin = vK < 0.5 || vK > 1.5 && vK < 2.5 || vK > 3.5;
          if (skin) { float l = vS * 30.0; if (vB.w < 0.5) on = smoothstep(0.1, 0.25, sin(l * 1.25)); else if (vB.w < 1.5) on = smoothstep(0.1, 0.2, 0.62 - abs(fract(l * 0.28) - 0.5) * 2.0 - abs(vRnd) * 0.42); else if (vB.w < 2.5) { vec2 g = vec2(l * 0.42, vRnd * 1.1); g.y += step(1.0, mod(g.x, 2.0)) * 0.5; on = 1.0 - smoothstep(0.24, 0.32, length(fract(g) - 0.5)); } else if (vB.w < 3.5) on = smoothstep(0.55, 0.7, cos(vRnd * 3.0)); else { on = 1.0; mark = 0.5 + 0.5 * cos(6.283 * (vS * 2.2 + vec3(0.0, 0.33, 0.67))); }
            if (vK > 1.5) on *= vB.w > 3.5 ? 1.0 : 0.0; diffuseColor.rgb = mix(vA, mark, on); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vA, vec3(1.0, 0.95, 0.8), 0.65), smoothstep(-0.25, -0.7, vUp) * (vK < 0.5 || vK > 3.5 ? 1.0 : 0.0)); } else diffuseColor.rgb = vColor.rgb;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += skin ? mark * on * (0.32 + 0.3 * sin(vS * 16.0 - uT * 2.4)) + diffuseColor.rgb * 0.1 : diffuseColor.rgb * 0.18;`);
    };
    m.customProgramCacheKey = () => 'deep-snakes';
    this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.userData.noCollide = true; parent.add(this.mesh);
    for (let i = 0; i < n; i++) this.list.push({ x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1, up: 1, v: 0, talk: 0, look: 0, nod: 0, run: i * 2, ph: i * 1.7 });
  }
  /** where a snake's head is (the hat's place), and how it is turned */
  head(s: Snake, out: THREE.Vector3, q: THREE.Quaternion, t: number, dy = 0, dz = 0) {
    const c = crane(s.up, 1); this.q.setFromEuler(this.e.set(s.pitch, s.h, 0)); q.copy(this.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(s.nod, s.look, 0, 'YXZ')));
    out.set(0, dy, dz).applyEuler(new THREE.Euler(s.nod, s.look, 0, 'YXZ')).add(V(Math.sin(t * 1.1 + s.ph) * 0.09 * s.up, c.y, c.z)).multiplyScalar(s.size).applyQuaternion(this.q); out.x += s.x; out.y += s.y; out.z += s.z; return out;
  }
  update(dt: number) {
    this.list.forEach((s, i) => {
      s.run += dt * (0.5 + s.v * 2.6 / Math.max(0.5, s.size)); this.q.setFromEuler(this.e.set(s.pitch, s.h, 0)); const k = s.hide ? 0.0001 : s.size;
      this.mesh.setMatrixAt(i, this.mt.compose(this.p.set(s.x, s.y, s.z), this.q, this.s.setScalar(k))); this.I.setXYZW(i, s.up, 0.24 + Math.min(0.2, s.v * 0.07), s.run, s.ph); this.J.setXYZW(i, s.talk, s.look, s.nod, 0);
    }); this.mesh.instanceMatrix.needsUpdate = this.I.needsUpdate = this.J.needsUpdate = true;
  }
}

// ---------- the giant one: a body that follows its own way through the water ----------
/** a very long snake that swims along a closed line; the graphics card lays its body along the line */
export class Coil {
  readonly head = new THREE.Group(); readonly mesh: THREE.Mesh; private uAt = { value: 0 }; readonly len: number; at = 0; readonly dir = V(); readonly pos = V(); private jaw = new THREE.Group();
  constructor(parent: THREE.Object3D, readonly line: THREE.CatmullRomCurve3, readonly long = 62, readonly thick = 2.1) {
    const N = 1024; this.len = line.getLength(); line.arcLengthDivisions = 800; line.updateArcLengths(); this.len = line.getLength(); const d = new Float32Array(N * 4), p = V(); for (let i = 0; i < N; i++) { line.getPointAt(i / N, p); d.set([p.x, p.y, p.z, 1], i * 4); }
    const tx = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat, THREE.FloatType); tx.wrapS = THREE.RepeatWrapping; tx.needsUpdate = true; tx.userData.keep = true;
    const S = 150, M = 16, pos: number[] = [], nor: number[] = [], u0: number[] = [], ix: number[] = []; for (let i = 0; i <= S; i++) for (let j = 0; j <= M; j++) { const u = i / S, a = (j / M) * TAU, r = thick * Math.min(1, 0.03 + (1 - u) * 1.7) * (0.86 + 0.14 * Math.min(1, u * 12)); pos.push(Math.sin(a) * r, Math.cos(a) * r, 0); nor.push(Math.sin(a), Math.cos(a), 0); u0.push(u); } for (let i = 0; i < S; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    // fins along the back
    for (let i = 0; i < 34; i++) { const u = 0.05 + (i / 34) * 0.88, h = thick * (0.75 + 0.35 * Math.sin(i * 1.3)) * Math.min(1, (1 - u) * 2.4), w = 0.012, k = pos.length / 3; const r = thick * Math.min(1, 0.03 + (1 - u) * 1.7) * 0.9; for (const [du, y] of [[0, 0], [w * 1.6, 0], [w * 1.9, h]] as const) for (const s of [-0.06, 0.06]) { pos.push(s, r + y, 0); nor.push(Math.sign(s), 0.2, 0); u0.push(-(u + du)); } ix.push(k, k + 2, k + 4, k + 1, k + 5, k + 3, k, k + 4, k + 1, k + 1, k + 4, k + 5, k + 2, k + 3, k + 4, k + 3, k + 5, k + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(u0, 1)); g.setIndex(ix);
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), long2 = this.long / this.len;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, deep, { uLine: { value: tx }, uAt: this.uAt, uLong: { value: long2 }, uThick: { value: thick } });
      sh.vertexShader = `attribute float aU; varying float vU, vA2, vY; uniform sampler2D uLine; uniform float uAt, uLong, uThick; uniform float uT;
        vec3 ln(float u) { float x = fract(u) * 1024.0, i = floor(x); return mix(texelFetch(uLine, ivec2(int(i), 0), 0).xyz, texelFetch(uLine, ivec2(int(mod(i + 1.0, 1024.0)), 0), 0).xyz, x - i); }
        ` + sh.vertexShader.replace('#include <beginnormal_vertex>', `float bu = abs(aU), at2 = uAt - bu * uLong, wv = sin(bu * 22.0 - uT * 1.6) * uThick * 0.55 * smoothstep(0.0, 0.25, bu); vec3 c0 = ln(at2), tg = normalize(ln(at2 + 0.004) - ln(at2 - 0.004)), sd = normalize(cross(vec3(0.0, 1.0, 0.0), tg)), up2 = cross(tg, sd); c0 += sd * wv;
          vec3 objectNormal = sd * normal.x + up2 * normal.y;`).replace('#include <begin_vertex>', `vec3 transformed = c0 + sd * position.x + up2 * position.y; vU = aU; vA2 = atan(position.x, position.y); vY = position.y / uThick;`);
      sh.fragmentShader = `varying float vU, vA2, vY; uniform float uT;\n` + sh.fragmentShader.replace('#include <color_fragment>', `float bu = abs(vU), sc = 0.5 + 0.5 * cos(bu * 420.0) * cos(vA2 * 9.0); vec3 dark = vec3(0.03, 0.2, 0.24), lite = vec3(0.1, 0.5, 0.44); diffuseColor.rgb = vU < 0.0 ? vec3(0.5, 0.12, 0.42) : mix(mix(dark, lite, sc), vec3(0.75, 0.8, 0.55), smoothstep(-0.35, -0.75, vY));
          float band = smoothstep(0.75, 0.95, sin(bu * 90.0)), eye = 1.0 - smoothstep(0.1, 0.16, length(vec2((fract(bu * 26.0) - 0.5) * 1.1, abs(vA2) - 1.25)));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float run = 0.45 + 0.55 * sin(bu * 34.0 - uT * 2.2); totalEmissiveRadiance += vU < 0.0 ? vec3(1.0, 0.3, 0.85) * run * 0.7 : vec3(0.2, 1.0, 0.75) * band * smoothstep(-0.3, 0.2, vY) * run * 0.7 + vec3(1.0, 0.85, 0.3) * eye * (0.5 + 0.5 * run) * 1.3;`);
    };
    m.customProgramCacheKey = () => 'deep-coil'; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.userData.noCollide = true; parent.add(this.mesh);
    // her head: soft, old and friendly, with a crown of glowing feelers
    const k = new Kit(), l = new Kit(), jw = new Kit(), T2 = thick; k.add(new THREE.SphereGeometry(1.32 * T2, 26, 18), 0x147a72, 0, 0.1 * T2, 0.2 * T2, { sy: 0.8, sz: 1.1 }).add(new THREE.SphereGeometry(1.02 * T2, 24, 16), 0x1c9484, 0, -0.02 * T2, 1.35 * T2, { sy: 0.6, sz: 1.15 }); jw.add(new THREE.SphereGeometry(0.98 * T2, 22, 14), 0xc8d8a0, 0, 0, 0.9 * T2, { sy: 0.34, sz: 1.2 });
    for (const e of [-1, 1]) { k.add(new THREE.SphereGeometry(0.55 * T2, 18, 12), 0x1c9484, e * 0.72 * T2, 0.78 * T2, 0.5 * T2).ball(0.47 * T2, 0xffffff, e * 0.78 * T2, 0.82 * T2, 0.72 * T2).ball(0.27 * T2, 0x1a1230, e * 0.82 * T2, 0.84 * T2, 1.05 * T2, { sx: 0.62 }).ball(0.08 * T2, 0xffffff, e * 0.74 * T2, 1 * T2, 1.24 * T2).ball(0.1 * T2, 0x0c3a3a, e * 0.3 * T2, 0.3 * T2, 2.42 * T2); l.ball(0.24 * T2, 0xff9ac0, e * 1.02 * T2, 0.02 * T2, 1.3 * T2, { sz: 1.3, sx: 0.5 });
      for (let i = 0; i < 4; i++) { const a = 0.35 + i * 0.36; let x = e * Math.sin(a) * T2, y = 0.75 * T2 + Math.cos(a) * 0.45 * T2, z = -0.2 * T2; for (let j = 0; j < 5; j++) { l.ball((0.17 - j * 0.02) * T2, j === 4 ? 0xffe070 : 0x4affc8, x, y, z); x += e * 0.2 * T2 * Math.sin(a); y += 0.26 * T2 * Math.cos(a * 0.8); z -= 0.24 * T2; } } }
    k.add(new THREE.TorusGeometry(0.72 * T2, 0.05 * T2, 6, 26, 2.6), 0x0c3a3a, 0, -0.1 * T2, 1.75 * T2, { rx: Math.PI / 2 + 0.2, rz: 0.27 }); this.head.add(new THREE.Mesh(k.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0x0a3a38 })), new THREE.Mesh(l.geo(), new THREE.MeshBasicMaterial({ vertexColors: true })), this.jaw); this.jaw.position.set(0, -0.3 * T2, 0.3 * T2); this.jaw.add(new THREE.Mesh(jw.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }))); this.head.traverse((o) => { o.userData.noCollide = true; }); parent.add(this.head); this.place(0);
  }
  /** put her at a spot along her way (0 to 1) */
  place(at: number, talk = 0) { this.at = at - Math.floor(at); this.uAt.value = this.at; this.line.getPointAt(this.at, this.pos); this.line.getTangentAt(this.at, this.dir); this.head.position.copy(this.pos); this.head.rotation.set(-Math.asin(THREE.MathUtils.clamp(this.dir.y, -1, 1)) * 0.9, Math.atan2(this.dir.x, this.dir.z), 0, 'YXZ'); this.jaw.rotation.x = 0.06 + talk * 0.25; this.head.updateMatrixWorld(true); }
}
