// The lake of stars: a black, still lake in a dark hall, and thousands of glow worms on the roof
// that look like the night sky. They shine back out of the water, so the little boat floats
// between two skies. In the middle of the lake the stars come down and draw: first the child's own
// name, then a puzzle, and the answer comes alive and swims away over the water. Then a wish.
import * as THREE from 'three';
import { Kit } from '../kit';
import { label } from '../tales/stage';
import { O, TAU, V, dice, ease, glowMat, turnTo, type Under } from '../under/base';
import { LAKE, cave, cell, floorAt, roofAt } from './shape';
import { sized, type Hold } from './hold';
import type { Torches } from './torch';

const N = 4600, PW = 24, PH = 12, WL = LAKE.y, NANA = { who: 'granny' as const, pitch: 0.7, rate: 0.84 };
/** where the boat lies and the way it goes: once round the lake */
const DOCK = V(LAKE.x + 19.6, WL, LAKE.z + 1), R0 = 16.5;
type Pic = { p: Float32Array; c: Float32Array; n: number };

/** what a small painting looks like in stars: bright spots everywhere where something is painted */
function stars(draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, max: number, r: () => number): Pic {
  const w = 192, h = 96, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; draw(x, w, h);
  const d = x.getImageData(0, 0, w, h).data, edge: number[] = [], full: number[] = [], a = (i: number, j: number) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : d[(j * w + i) * 4 + 3]), l = (i: number, j: number) => { const k = (j * w + i) * 4; return d[k] + d[k + 1] + d[k + 2]; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (a(i, j) < 120) continue; const e = a(i - 1, j) < 120 || a(i + 1, j) < 120 || a(i, j - 1) < 120 || a(i, j + 1) < 120 || i + 1 < w && Math.abs(l(i, j) - l(i + 1, j)) > 150; (e ? edge : full).push(j * w + i); }
  const n = Math.min(max, edge.length * 2 + full.length), p = new Float32Array(n * 3), col = new Float32Array(n * 3), q = new THREE.Color();
  for (let i = 0; i < n; i++) { const from = full.length && r() > 0.62 ? full : edge.length ? edge : full, k = from[(r() * from.length) | 0], u = (k % w) + r(), v = Math.floor(k / w) + r(); p[i * 3] = (u / w - 0.5) * PW; p[i * 3 + 1] = (0.5 - v / h) * PH; p[i * 3 + 2] = (r() - 0.5) * 0.7; q.setRGB(d[k * 4] / 255, d[k * 4 + 1] / 255, d[k * 4 + 2] / 255, THREE.SRGBColorSpace); const m = Math.max(q.r, q.g, q.b, 0.02); q.multiplyScalar(1 / m).lerp(new THREE.Color(0.7, 0.88, 1), 0.1); q.toArray(col, i * 3); }
  return { p, c: col, n };
}

export function starlake(U: Under, F: Torches): Hold & { water(x: number, z: number): number | null; bed(x: number, z: number): number; ride(): void; readonly at: THREE.Vector3; readonly dock: THREE.Vector3; readonly step: string; readonly right: number } {
  const C = cell('stars'), T = U.T, P = T.player, R = dice(4242), g = new THREE.Group(); U.root.add(g);
  // ================= the stars =================
  const home = new Float32Array(N * 3), to = new Float32Array(N * 4), col = new Float32Array(N * 3), rnd = new Float32Array(N);
  for (let i = 0; i < N; i++) { let x = 0, z = 0; for (let k = 0; k < 30; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 33, m = i % 5 < 2, l = (R() - 0.5) * 62, b = (R() + R() + R() - 1.5) * 7 + Math.sin(l * 0.12) * 4; x = C.x + (m ? l * 0.8 - b * 0.6 : Math.sin(a) * r); z = C.z + (m ? l * 0.6 + b * 0.8 : Math.cos(a) * r); if (cave(x, z).d < -1.2) break; } home[i * 3] = x; home[i * 3 + 1] = roofAt(x, z) - 0.1 - R() * R() * 2.2; home[i * 3 + 2] = z; rnd[i] = i % 5 < 2 ? R() * 0.6 : R(); col[i * 3] = 0.45; col[i * 3 + 1] = 0.85; col[i * 3 + 2] = 1; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(home, 3)); geo.setAttribute('aTo', new THREE.BufferAttribute(to, 4)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aR', new THREE.BufferAttribute(rnd, 1)); geo.boundingSphere = new THREE.Sphere(V(C.x, 0, C.z), 60);
  const u = { uT: { value: 0 }, uMix: { value: 0 }, uPic: { value: new THREE.Matrix4() }, uWake: { value: 0.25 }, uWave: { value: 0 }, uFrom: { value: V() }, uPx: { value: 500 }, uSwim: { value: 0 }, uBurst: { value: 0 }, uHue: { value: 0 }, uEye: { value: V() } };
  const starMat = (flip: boolean) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...u, uFlip: { value: flip ? 1 : 0 }, uWL: { value: WL } },
    vertexShader: `attribute vec4 aTo; attribute vec3 aCol; attribute float aR; uniform float uT, uMix, uWake, uWave, uPx, uFlip, uWL, uSwim, uBurst, uHue; uniform vec3 uFrom, uEye; uniform mat4 uPic; varying vec3 vC;
      vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
      void main() {
        float e = clamp(uMix * 1.7 - aR * 0.7, 0.0, 1.0); e = e * e * (3.0 - 2.0 * e); vec3 q = aTo.xyz;
        q.y += sin(q.x * 0.28 - uT * 2.6) * 0.5 * uSwim; q.z += sin(q.x * 0.22 - uT * 2.6) * 1.2 * uSwim; // what is alive wriggles
        vec3 pic = (uPic * vec4(q, 1.0)).xyz, p = mix(position, pic, e * aTo.w); float fly = sin(e * 3.14159) * aTo.w; p += vec3(sin(aR * 40.0 + e * 5.0), 0.6 * cos(aR * 70.0), cos(aR * 40.0 + e * 5.0)) * fly * 3.0;
        vec3 away = normalize(vec3(fract(aR * 91.7) - 0.5, fract(aR * 37.3) - 0.35, fract(aR * 13.1) - 0.5)); p += away * uBurst * 13.0 * aTo.w * e; p.y -= uBurst * uBurst * 5.0 * aTo.w * e;
        float tw = 0.62 + 0.38 * sin(uT * (0.8 + 2.4 * aR) + aR * 60.0), wave = exp(-pow((distance(position, uFrom) - uWave) * 0.22, 2.0)) * 2.4, k = (mix(uWake, 0.62, e * aTo.w) + wave) * tw * mix(1.0, 0.45, uMix * (1.0 - aTo.w));
        vC = mix(mix(vec3(0.35, 0.75, 1.0), fract(aR * 17.0) < 0.5 ? vec3(0.75, 0.62, 1.0) : vec3(0.5, 1.0, 0.92), fract(aR * 53.0)) * 1.25, aCol, e * aTo.w); vC = mix(vC, hue(aR + uT * 0.1 + position.x * 0.02), uHue); vC *= k * (1.0 - uBurst * 0.75);
        if (uFlip > 0.5) { p.y = 2.0 * uWL - p.y; p.x += sin(p.y * 0.5 + uT * 1.3 + aR * 4.0) * 0.14; p.z += cos(p.y * 0.6 + uT * 1.1) * 0.1; vC *= 0.62; }
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        if (uFlip > 0.5) { vec3 e = uEye, q = mix(e, p, clamp((e.y - uWL - 0.03) / max(0.01, e.y - p.y), 0.0, 1.0)); vec4 h = projectionMatrix * modelViewMatrix * vec4(q, 1.0); gl_Position.z = h.z / h.w * gl_Position.w; } // as far away as the water it shines on
        float s = (0.24 + pow(aR, 6.0) * 0.5 + aR * 0.1) * (1.0 + e * aTo.w * 0.35 + wave * 0.4); gl_PointSize = clamp(uPx * s / -mv.z, 1.6, 70.0);
      }`,
    fragmentShader: `varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float g = pow(1.0 - d, 2.2), c = smoothstep(0.34, 0.1, d); gl_FragColor = vec4(vC * g * 1.1 + vec3(1.0) * c * max(vC.r, max(vC.g, vC.b)) * 0.9, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  for (const flip of [true, false]) { const o = new THREE.Points(geo, starMat(flip)); sized(o, u.uPx); o.renderOrder = flip ? 4 : 5; o.userData.noCollide = true; g.add(o); }
  // silk threads with bright drops, each hanging under a worm
  { const M = 520, tg = new THREE.PlaneGeometry(0.05, 1).translate(0, -0.5, 0), tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: u.uT, uWake: u.uWake },
      vertexShader: 'uniform float uT; varying vec2 vU; varying float vR; void main() { vU = uv; vR = fract(instanceMatrix[3].x * 7.3 + instanceMatrix[3].z * 3.7); vec4 p = instanceMatrix * vec4(position, 1.0); p.x += sin(uT * 0.7 + vR * 20.0) * 0.12 * (1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * p; }',
      fragmentShader: 'varying vec2 vU; varying float vR; uniform float uT, uWake; void main() { float bead = pow(0.5 + 0.5 * cos(vU.y * 60.0 + vR * 9.0), 7.0), side = 1.0 - abs(vU.x - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.35, 0.8, 1.0) * side * (0.1 + bead * 0.9) * (0.25 + uWake * 0.5) * (0.6 + 0.4 * sin(uT * 1.5 + vR * 30.0)), 1.0);\n#include <colorspace_fragment>\n}' });
    const im = new THREE.InstancedMesh(tg, tm, M), m = new THREE.Matrix4(); for (let i = 0; i < M; i++) { const j = (i * 6) % N; m.makeRotationY(R() * 3).scale(V(1, 0.8 + R() * 2.6, 1)).setPosition(home[j * 3], home[j * 3 + 1], home[j * 3 + 2]); im.setMatrixAt(i, m); } im.frustumCulled = false; im.renderOrder = 4; im.userData.noCollide = true; g.add(im); }

  // ================= the water =================
  const w = { uT: u.uT, uBoat: { value: V(0, 0, -99) }, uDrops: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -99)) }, uLight: { value: V() }, uFire: { value: 0 }, uEye: u.uEye };
  const wm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: w, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vP; uniform float uT, uFire; uniform vec3 uBoat, uDrops[6], uLight, uEye;
      void main() { vec2 g = vec2(cos(vP.x * 0.9 + uT * 0.6) + cos(vP.x * 0.5 + vP.z * 1.1 - uT * 0.5), cos(vP.z * 0.8 - uT * 0.7) + cos(vP.z * 1.2 - vP.x * 0.6 + uT * 0.4)) * 0.012; float ring = 0.0;
        for (int i = 0; i < 6; i++) { float a = uT - uDrops[i].z, d = distance(vP.xz, uDrops[i].xy); if (a > 0.0 && a < 5.0) { float r = sin((d - a * 1.5) * 7.0) * exp(-abs(d - a * 1.5) * 1.6) * (1.0 - a / 5.0); ring += r; g += normalize(vP.xz - uDrops[i].xy + 0.001) * r * 0.14; } }
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), v = normalize(uEye - vP), h = normalize(v + normalize(uLight - vP)); float f = pow(1.0 - max(dot(n, v), 0.0), 4.0), s = pow(max(dot(n, h), 0.0), 160.0) * uFire * 9.0 / (1.0 + 0.06 * dot(uLight - vP, uLight - vP));
        gl_FragColor = vec4(vec3(0.003, 0.011, 0.028) + vec3(0.012, 0.035, 0.075) * f + max(ring, 0.0) * vec3(0.05, 0.14, 0.24) + vec3(1.0, 0.6, 0.25) * s, clamp(0.86 + f * 0.1 + s, 0.0, 0.98));
        #include <colorspace_fragment>
      }` }), water = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 4, 64).rotateX(-Math.PI / 2).translate(LAKE.x, WL, LAKE.z), wm); water.renderOrder = 3; water.userData.noCollide = true; g.add(water);
  let di = 0; const drop = (x: number, z: number) => { w.uDrops.value[di++ % 6].set(x, z, U.t); };

  // ================= the shore: glowing reeds, stones, the pier =================
  const { k, lit } = U.zone('stars'); for (let i = 0; i < 150; i++) { const a = (i / 150) * TAU + R() * 0.03, r = LAKE.r + 1.6 + R() * 2.4, x = LAKE.x + Math.sin(a) * r, z = LAKE.z + Math.cos(a) * r, s = cave(x, z); if (s.d > -0.6 || s.y < WL - 0.6 || Math.abs(z - DOCK.z) < 2.6 && x > LAKE.x) continue; const y = floorAt(x, z);
    if (i % 3) { const h = 0.8 + R() * 1.4, l = (R() - 0.5) * 0.3; k.cyl(0.018, 0.035, h, 0x2f5a6a, x, y + h / 2, z, { rz: l }, 5); lit.ball(0.06 + R() * 0.05, [0x5ad8ff, 0x8a9aff, 0x5affd0][i % 3], x - Math.sin(l) * h * 0.5, y + h, z, { sy: 1.8 }); } else k.ball(0.35 + R() * 0.6, 0x4a5578, x, y + 0.05, z, { sy: 0.6, ry: R() * 3 }); }
  const px = LAKE.x + LAKE.r + 1.8, py = Math.max(WL + 0.62, floorAt(px + 1, DOCK.z) + 0.05), pl = px + 1.2 - (DOCK.x + 1.5); for (let i = 0; i < pl / 0.42; i++) k.box(0.36, 0.12, 2.5 + (R() - 0.5) * 0.2, [0x7a5a44, 0x6a4c3a, 0x86654c][i % 3], px + 1 - i * 0.42, py - 0.06, DOCK.z, { rx: (R() - 0.5) * 0.03 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = DOCK.x + 1.8 + i * 2.6; k.cyl(0.13, 0.15, 3, 0x5a4232, x, py - 0.6, DOCK.z + s * 1.25, {}, 9); lit.ball(0.16, 0x7ae0ff, x, py + 1, DOCK.z + s * 1.25); }
  U.solid(DOCK.x + 1.5 + pl / 2, py - 0.2, DOCK.z, pl / 2, 0.2, 1.3); U.lamp(DOCK.x + 2, py + 1.5, DOCK.z, 0x6ac8ff, 0.5); F.add(px + 2.8, DOCK.z + 3.6, { bowl: true, lit: true, k: 0.55, size: 1 });
  for (const [a, c] of [[0.7, 0x5a9aff], [2.5, 0x5ae0e0], [3.9, 0x7a7aff], [5.2, 0x5ab8ff]] as const) U.lamp(LAKE.x + Math.sin(a) * 27, WL + 3, LAKE.z + Math.cos(a) * 27, c, 0.45);
  // nobody walks into the deep by accident: it holds everyone up, and the water is warm
  const afloat = (x: number, z: number) => (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 3 && floorAt(x, z) < WL - 0.3 ? WL : null);

  // ================= the boat, and Nana Glow, the oldest glow worm =================
  const boat = new THREE.Group(); boat.position.copy(DOCK); g.add(boat);
  { const b = new Kit(), hull = new THREE.SphereGeometry(1, 26, 12, 0, TAU, Math.PI / 2, Math.PI / 2); b.add(hull, 0x3a4a8a, 0, 0.42, 0, { sx: 0.86, sy: 0.62, sz: 1.85 }).add(new THREE.TorusGeometry(1, 0.075, 8, 40), 0xe8c47a, 0, 0.42, 0, { rx: Math.PI / 2, sx: 0.88, sy: 1.87 }).box(1.4, 0.09, 0.42, 0x8a6a4c, 0, 0.3, -0.35).cyl(0.62, 0.62, 0.06, 0x5a4a6a, 0, 0.05, 0, { sz: 2.3 }, 20).cyl(0.05, 0.08, 1.7, 0xe8c47a, 0, 1.1, 1.72, { rx: 0.2 }, 9).add(new THREE.TorusGeometry(0.28, 0.05, 7, 18, 4), 0xe8c47a, 0, 2.02, 1.62, { ry: Math.PI / 2 }); const m = b.mesh(boat); m.userData.noCollide = true;
    const l = new Kit().ball(0.24, 0x9af0ff, 0, 1.62, 1.86).ball(0.09, 0xffe89a, 0, 0.55, -1.8), lm = new THREE.Mesh(l.geo(), glowMat(1.6, 0.2)); lm.userData.noCollide = true; boat.add(lm); }
  const nana = new THREE.Group(), NX = px + 1.4, NZ = DOCK.z - 3.1, ny = floorAt(NX, NZ); nana.position.set(NX, ny + 3.3, NZ); g.add(nana); const nb = new THREE.Group(); nana.add(nb);
  { const b = new Kit(), l = new Kit(), S: [number, number, number, number][] = [[0, 0, 0, 0.62], [0, -0.66, -0.12, 0.55], [0, -1.22, -0.1, 0.5], [0, -1.7, 0.08, 0.46], [0, -2.08, 0.36, 0.42]]; S.forEach(([x, y, z, r], i) => { (i > 2 ? l : b).ball(r, i > 2 ? 0x7af0ff : i % 2 ? 0x8a7ad0 : 0x9d8ce0, x, y, z, { sy: 0.92 }); b.add(new THREE.TorusGeometry(r * 0.86, 0.07, 7, 26), 0xc8baf8, x, y - r * 0.5, z, { rx: Math.PI / 2 }); });
    for (const s of [-1, 1]) { b.ball(0.2, 0xffffff, s * 0.24, 0.12, 0.5).ball(0.1, 0x1a1430, s * 0.23, 0.12, 0.66).ball(0.035, 0xffffff, s * 0.23 + 0.04, 0.17, 0.74).ball(0.11, 0xff9ac8, s * 0.44, -0.12, 0.44, { sz: 0.4 }).cyl(0.025, 0.035, 0.6, 0x9d8ce0, s * 0.26, 0.76, 0.1, { rz: -s * 0.35 }, 7); l.ball(0.1, 0xffe89a, s * 0.37, 1.06, 0.1); for (let i = 1; i < 4; i++) b.cyl(0.045, 0.06, 0.3, 0x7a68c0, s * 0.5, -0.5 * i - 0.1, 0.12, { rz: s * 1.1 }, 6); } b.add(new THREE.TorusGeometry(0.17, 0.035, 7, 16, Math.PI), 0x3a2a5a, 0, -0.14, 0.58, { rz: Math.PI }).add(new THREE.TorusGeometry(0.21, 0.026, 6, 22), 0xffd23f, -0.24, 0.12, 0.6).add(new THREE.TorusGeometry(0.21, 0.026, 6, 22), 0xffd23f, 0.24, 0.12, 0.6).box(0.1, 0.03, 0.03, 0xffd23f, 0, 0.14, 0.66);
    b.mesh(nb).userData.noCollide = true; const lm = new THREE.Mesh(l.geo(), glowMat(0.55, 0.4)); lm.userData.noCollide = true; nb.add(lm); const h = roofAt(NX, NZ) - ny - 3.6, th = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, h, 5).translate(0, h / 2 + 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.5 })); th.userData.noCollide = true; nana.add(th); }
  U.lamp(NX - 1.6, ny + 3, NZ + 2, 0x7af0ff, 0.16);
  let line = 0; const says = (s: string, secs?: number) => U.tell('🐛', s, NANA, secs), LINES = ['Hello, little light. Hop in my boat. Then you will float in the middle of the stars.', 'I am Nana Glow. All of these stars are my grandchildren. I know every name!', 'Do you know why we glow? So that nobody in the dark has to feel alone.', 'Sit in my boat, dear. The stars like to draw.'];
  U.use(V(NX, ny + 3.9, NZ + 0.4), 3.2, () => (on ? '' : 'Talk to Nana Glow'), () => says(LINES[line++ % LINES.length]), 'Nana Glow');

  // ================= the ride =================
  let on = false, t = 0, a = 0, step = '', st = 0, wakeTo = 0.45, dark = 0, look = [0, 0], stick = [0, 0], pick = 1, right = -1, wish = false, held = false, won = false, still = 0; const eye = V(), at = V(), boatP = DOCK.clone(), camP = V(), camA = V(); let head = -Math.PI / 2;
  const math = () => !U.easy, name = () => (T.learner()?.p.name ?? 'YOU').toUpperCase();
  const show = (p: Pic) => { to.fill(0); const order = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; } for (let i = 0; i < p.n; i++) { const j = order[i]; to[j * 4] = p.p[i * 3]; to[j * 4 + 1] = p.p[i * 3 + 1]; to[j * 4 + 2] = p.p[i * 3 + 2]; to[j * 4 + 3] = 1; col[j * 3] = p.c[i * 3]; col[j * 3 + 1] = p.c[i * 3 + 1]; col[j * 3 + 2] = p.c[i * 3 + 2]; } geo.attributes.aTo.needsUpdate = geo.attributes.aCol.needsUpdate = true; };
  const text = (s: string, c = ['#7ae8ff', '#ffe27a', '#ff9ad8', '#9affb0', '#c8a8ff']) => stars((x, w, h) => { let f = 64; do { x.font = `700 ${f}px Fredoka, system-ui, sans-serif`; f -= 3; } while (x.measureText(s).width > w * 0.94 && f > 14); const W = x.measureText(s).width; let q = (w - W) / 2; x.textAlign = 'left'; [...s].forEach((ch, i) => { x.fillStyle = c[i % c.length]; x.fillText(ch, q, h / 2); q += x.measureText(ch).width; }); }, 2300, Math.random);
  const face = (e: string) => stars((x, w, h) => { x.font = `${h * 0.86}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; x.fillText(e, w / 2, h / 2 + 4); }, 2500, Math.random);
  const rows = (r: number, c: number) => stars((x, w, h) => { const s = Math.min(w / (c + 0.4), h / (r + 0.2)); for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const X = w / 2 + (i - (c - 1) / 2) * s, Y = h / 2 + (j - (r - 1) / 2) * s; x.fillStyle = ['#7ae8ff', '#ffe27a', '#ff9ad8', '#9affb0', '#c8a8ff', '#ffb27a', '#ffffff'][j % 7]; x.beginPath(); for (let q = 0; q < 10; q++) { const e = (q / 10) * TAU - Math.PI / 2, l = q % 2 ? s * 0.17 : s * 0.4; x.lineTo(X + Math.cos(e) * l, Y + Math.sin(e) * l); } x.fill(); } }, 2600, Math.random);
  const BEASTS: [string, string, string[]][] = [['🐋', 'whale', ['wheel', 'white']], ['🐢', 'turtle', ['table', 'tunnel']], ['🦋', 'butterfly', ['butter', 'button']], ['🐟', 'fish', ['dish', 'fist']], ['🐸', 'frog', ['from', 'dog']], ['🐙', 'octopus', ['October', 'open']]];
  let beast = BEASTS[0], q: { say: string; right: string; opts: string[]; hint: string } = { say: '', right: '', opts: [], hint: '' };
  // three lily lamps with an answer on each
  const lamps = [0, 1, 2].map(() => { const o = new THREE.Group(), b = new Kit(); b.cyl(0.95, 0.8, 0.12, 0x3f9a78, 0, 0.04, 0, {}, 22); for (let i = 0; i < 7; i++) { const e = (i / 7) * TAU; b.ball(0.34, 0xffa8dc, Math.sin(e) * 0.5, 0.22, Math.cos(e) * 0.5, { sy: 0.42, ry: e, sz: 1.35 }); } b.mesh(o).userData.noCollide = true; const l = new THREE.Mesh(new Kit().ball(0.3, 0xffe89a, 0, 0.42, 0).geo(), glowMat(1.5, 0.3)); l.userData.noCollide = true; o.add(l); o.visible = false; g.add(o); return { o, tag: null as THREE.Object3D | null, k: 0 }; });
  const setLamps = () => lamps.forEach((l, i) => { if (l.tag) { l.o.remove(l.tag); l.tag.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); ((m.material as THREE.MeshBasicMaterial).map)?.dispose(); (m.material as THREE.Material).dispose(); } }); } l.tag = label(q.opts[i], 2.5, 1.05, '#10244a', '#ffffff'); l.tag.position.y = 1.55; l.o.add(l.tag); l.o.visible = true; });
  const go = (s: string) => { step = s; st = 0; };
  const goLamp: import('../interiors').Usable = { p: V(), reach: 99, verb: () => (step === 'quiz' ? 'Pick this one' : step === 'wish' ? 'Make a wish' : ''), use: () => choose() };
  const choose = () => {
    if (step === 'wish') { go('wished'); wish = true; u.uBurst.value = 0; show(face(['🌈', '💖', '🦄'][pick])); u.uMix.value = 0; u.uHue.value = pick === 0 ? 0.6 : 0; says(['A rainbow! Look, it is all for you.', 'So much love! The whole lake can feel it.', 'A unicorn! What a magical wish!'][pick], 5); return; }
    if (step !== 'quiz' || st < 0.6) return; const l = lamps[pick]; if (q.opts[pick] === q.right) { go('alive'); won = true; U.burst(l.o.position.clone().add(V(0, 0.8, 0)), 50, [0x7ae8ff, 0xffe27a, 0xffffff], 5, 0.13, -2); drop(l.o.position.x, l.o.position.z); says(math() ? `Yes! ${q.right} stars! Now watch what they can do...` : `Yes! It is a ${q.right}! Look, now it is alive!`, 5); if (math()) { beast = BEASTS[(Math.random() * BEASTS.length) | 0]; u.uBurst.value = 0.001; } }
    else { l.k = -1; still = 1; drop(l.o.position.x, l.o.position.z); says(`Hmm, not quite. ${q.hint}`, 6); }
  };
  const ask = () => {
    if (math()) { const r = 3 + ((Math.random() * 4) | 0), c = 4 + ((Math.random() * 5) | 0), n = r * c, o = new Set([n]); for (const d of [n + r, n - c, n + 10, n - 1]) if (o.size < 3 && d > 0) o.add(d); q = { say: `${r} rows with ${c} stars in every row. How many stars?`, right: String(n), opts: [...o].map(String), hint: `${r} times ${c}. Count it in rows: ${Array.from({ length: r }, (_, i) => c * (i + 1)).slice(0, 3).join(', ')}...` }; show(rows(r, c)); }
    else { beast = BEASTS[(Math.random() * BEASTS.length) | 0]; q = { say: 'What did the stars draw? Read the words on the lamps!', right: beast[1], opts: [beast[1], ...beast[2]], hint: `Say it slowly. It starts like ${beast[1].slice(0, 2)}...` }; show(face(beast[0])); }
    q.opts.sort(() => Math.random() - 0.5); right = q.opts.indexOf(q.right); pick = 1; setLamps(); says(q.say, 9);
  };
  const end = () => { if (!on) return; on = false; step = ''; P.seat = null; P.setSolid(true); P.act = null; P.teleport(O.x + DOCK.x + 2.6, O.y + py + 0.1, O.z + DOCK.z, Math.PI / 2); boatP.copy(DOCK); head = -Math.PI / 2; a = 0; U.film = null; lamps.forEach((l) => (l.o.visible = false)); wakeTo = 0.45; u.uSwim.value = 0; u.uHue.value = 0; if (F.has) F.relight(); };
  const start = () => { if (on) return; on = true; t = a = 0; won = wish = false; look = [0, 0]; P.setSolid(false); P.act = { emo: 'wow' }; go('out'); camP.copy(T.cam.camera.position).sub(O); camA.copy(boatP); if (F.lit) F.blow(); F.says('I will close my eyes for a while. It has to be really dark!', 4); U.film = () => ({ eye: camP.clone().add(O), at: camA.clone().add(O), fov: 58 }); };
  U.use(V(DOCK.x + 1.4, py + 2.1, DOCK.z), 2.6, () => (on ? '' : 'Float under the stars'), start, 'star boat');
  let near = false, pup = 6.7;
  // the banks are steep under water: whoever swims against one is helped up onto it
  let push = 0; const was = V(); U.ticks.push((pl, me) => {
    if (!pl.swimming || pl.script) { push = 0; was.copy(me); return; } const moved = Math.hypot(me.x - was.x, me.z - was.z); was.copy(me); push = Math.hypot(pl.vel.x, pl.vel.z) > 1.5 && moved < 0.03 ? push + 1 / 60 : 0; if (push < 0.2) return; push = 0;
    const n = Math.hypot(pl.vel.x, pl.vel.z), dx = pl.vel.x / n, dz = pl.vel.z / n; for (let k = 0.9; k < 4.5; k += 0.3) { const x = me.x + dx * k, z = me.z + dz * k, y = floorAt(x, z); if (y > WL - 0.2 && y < WL + 2.2 && floorAt(x + dx * 0.5, z + dz * 0.5) > WL - 0.2) { pl.hopTo(V(O.x + x, O.y + y + 0.05, O.z + z), 0.55, 0.9); return; } }
  });
  U.ticks.push(() => {
    if (!on) return; const dt = 1 / 60; t += dt; st += dt;
    // once round, slow while the stars draw
    const wantV = step === 'out' || step === 'home' ? 2.3 : 0.55; held = step === 'quiz'; a = Math.min(TAU, a + ((held ? 0.16 : wantV) / R0) * dt); if (step === 'home' && a > TAU - 0.02) { const first = U.find('starlake'); if (won) T.pay(first ? 12 : 3); T.title?.(first ? '+12 coins' : 'Good night, stars!'); end(); return; }
    const k = Math.min(1, Math.min(a, TAU - a) * 2.2), r = R0 + (1 - ease(k)) * (DOCK.x - LAKE.x - R0), x = LAKE.x + Math.cos(a) * r, z = LAKE.z + 1 * (1 - k) + Math.sin(a) * r, sail = step === 'out' || step === 'home'; if (Math.hypot(x - boatP.x, z - boatP.z) > 1e-4) head = turnTo(head, sail ? Math.atan2(x - boatP.x, z - boatP.z) : Math.atan2(LAKE.x - x, LAKE.z - z), dt * (sail ? 1.6 : 0.7)); boatP.set(x, WL, z);
    const b = Math.sin(U.t * 1.3) * 0.035; P.seat = { x: O.x + x - Math.sin(head) * 0.35, y: O.y + WL + 0.42 + b, z: O.z + z - Math.cos(head) * 0.35, facing: head + THREE.MathUtils.clamp(look[0], -1, 1), legsOut: true };
    if (step === 'out' && st > 7) { go('name'); u.uMix.value = 0; show(text(name())); says(`Look! The stars know you. They write your name!`, 6); T.pay(0); }
    if (step === 'name' && st > 9) go('gone1'); if (step === 'gone1' && st > 2.4) { u.uMix.value = 0; ask(); go('quiz'); }
    if (step === 'alive' && math() && st > 2.2 && u.uBurst.value > 0) { u.uBurst.value = 0; u.uMix.value = 0; show(face(beast[0])); }
    if (step === 'alive' && st > (math() ? 11 : 8)) { go('gone2'); u.uSwim.value = 0; }
    if (step === 'gone2' && st > 2.4) { go('wish'); pick = 1; q = { say: '', right: '', hint: '', opts: ['🌈', '💖', '🦄'] }; right = -1; setLamps(); says('🌠 A falling star! Quick, make a wish!', 6); }
    if (step === 'wished' && st > 9) { go('home'); says('Good night, little light. Come back when you want to dream.', 5); }
  });
  let high = 2.4, moved = 0, dripT = 0, shoot = 0; const shot = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.12).translate(-4.5, 0, 0), new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); shot.userData.noCollide = true; shot.renderOrder = 6; g.add(shot);
  U.steps.push((dt, time, me) => {
    const d = Math.hypot(me.x - C.x, me.z - C.z); g.visible = d < 78; if (!g.visible) return;
    u.uT.value = time; const cam = T.cam.camera; u.uEye.value.copy(cam.position).sub(O); w.uLight.value.copy(F.tip); w.uFire.value = F.lit ? 1 : 0;
    // someone comes in: a wave of light runs over the roof
    const inn = d < 36; if (inn && !near) { u.uFrom.value.set(me.x, 12, me.z); u.uWave.value = -4; } near = inn; if (u.uWave.value < 90) u.uWave.value += dt * 13; dark += ((on ? 1 : 0) - dark) * Math.min(1, dt); wakeTo = on ? (step === 'out' ? Math.min(1, 0.4 + st * 0.1) : 0.85) : F.lit ? 0.5 : 0.8; u.uWake.value += (wakeTo - u.uWake.value) * Math.min(1, dt * 1.2);
    boat.position.set(boatP.x, WL - 0.12 + Math.sin(time * 1.3) * 0.035, boatP.z); boat.rotation.set(Math.sin(time * 1.1) * 0.012, head, Math.sin(time * 0.9) * 0.022);
    nb.rotation.set(Math.sin(time * 0.8) * 0.05, turnTo(nb.rotation.y, d < 50 ? Math.atan2(me.x - NX, me.z - NZ) : 0, dt * 2), Math.sin(time * 0.6) * 0.07); nana.position.y = ny + 3.3 + Math.sin(time * 0.7) * 0.16;
    dripT -= dt; if (dripT < 0) { dripT = 0.9 + Math.random() * 1.6; if (on && Math.random() < 0.6) drop(boatP.x, boatP.z); else { const e = Math.random() * TAU, r = Math.random() * 20; drop(LAKE.x + Math.sin(e) * r, LAKE.z + Math.cos(e) * r); } }
    if (!on) { shot.visible = false; return; }
    // the picture hangs over the middle of the lake and always looks at the boat
    const f = Math.atan2(boatP.x - LAKE.x, boatP.z - LAKE.z), show1 = step === 'name' || step === 'quiz' || step === 'alive' || step === 'wish' && false || step === 'wished', up = (pup += ((step === 'quiz' ? 9 : 6.7) - pup) * Math.min(1, dt)) + Math.sin(time * 0.5) * 0.2, alive = step === 'alive' && u.uBurst.value === 0; u.uMix.value = Math.max(0, Math.min(1, u.uMix.value + (show1 ? dt / 3 : -dt / 2.2)));
    u.uSwim.value += ((alive && u.uMix.value > 0.9 || step === 'wished' ? 1 : 0) * (step === 'wished' ? 0.35 : 1) - u.uSwim.value) * Math.min(1, dt); const q0 = alive ? ease(Math.max(0, Math.min(1, (st - (math() ? 5.6 : 2.6)) / 5.5))) : 0; if (alive && q0 <= 0) moved = 0; if (alive) moved = q0; const sw = alive || step === 'gone2' ? moved : 0; u.uPic.value.makeRotationY(f).setPosition(LAKE.x + Math.sin(f) * (-3 + sw * 5) + Math.cos(f) * -sw * 11, WL + up + Math.sin(sw * Math.PI) * 4, LAKE.z + Math.cos(f) * (-3 + sw * 5) + Math.sin(f) * sw * 11);
    if (step === 'alive' && u.uBurst.value > 0) u.uBurst.value = Math.min(1, u.uBurst.value + dt * 0.7);
    // a falling star
    if (step === 'gone2' || step === 'wish') { shoot = (shoot + dt * 0.45) % 1; const s = shoot; shot.visible = s < 0.35; const v = s / 0.35; shot.position.set(LAKE.x + Math.cos(f) * (14 - v * 28), WL + 16 - v * 7, LAKE.z - Math.sin(f) * (14 - v * 28)); shot.rotation.set(0, f, Math.PI + 0.26); (shot.material as THREE.MeshBasicMaterial).opacity = Math.sin(v * Math.PI) * 0.95; } else shot.visible = false;
    // the lamps with the answers float in front of the boat
    const open = step === 'quiz' || step === 'wish'; if (Math.abs(stick[0]) > 0.5) { if (!still && open) { pick = Math.max(0, Math.min(2, pick + Math.sign(stick[0]))); still = 0.32; } } else if (still < 0.4) still = 0; still = Math.max(0, still - dt);
    lamps.forEach((l, i) => { l.k += ((open ? 1 : 0) - l.k) * Math.min(1, dt * 2.5); l.o.visible = l.k > 0.03; const s = (i - 1) * 4.3, fw = 8.6, big = open && i === pick; l.o.position.set(boatP.x - Math.sin(f) * fw + Math.cos(f) * s, WL + 0.02 + Math.sin(time * 1.6 + i) * 0.03, boatP.z - Math.cos(f) * fw - Math.sin(f) * s); l.o.rotation.y = f; const z0 = l.o.scale.x, z1 = Math.max(0.03, l.k) * (big ? 1.6 + Math.sin(time * 5) * 0.03 : 1.12); l.o.scale.setScalar(z0 + (z1 - z0) * Math.min(1, dt * 9)); });
    goLamp.p.copy(lamps[pick].o.position).add(O).add(V(0, -1.9, 0));
    // the camera low behind the boat; the stick looks about
    look[0] += ((open ? 0 : -stick[0] * 1.3) - look[0]) * Math.min(1, dt * 2.5); look[1] += ((open ? 0 : stick[1] * 0.7) - look[1]) * Math.min(1, dt * 2.5); const e = f + look[0] * 0.25; eye.set(boatP.x + Math.sin(e) * 6.6, WL + (high += ((open ? 3.3 : 2.4) - high) * Math.min(1, dt)), boatP.z + Math.cos(e) * 6.6); const lx = f + Math.PI + look[0] * 1.2; at.set(eye.x + Math.sin(lx) * 12, WL + (open ? 5.3 : 2.9) + look[1] * 9 + (step === 'out' ? Math.max(0, 5 - Math.abs(st - 4) * 2) : 0), eye.z + Math.cos(lx) * 12); const s = Math.min(1, dt * (t < 2 ? 1.6 : 4)); camP.lerp(eye, s); camA.lerp(at, s);
  });
  return { get on() { return on; }, get use() { return step === 'quiz' && st > 0.6 || step === 'wish' ? goLamp : null; }, off: end, steer: (x: number, y: number) => { stick = [x, y]; }, ride: start, water: afloat, bed: (x, z) => Math.max(WL - 5, floorAt(x, z)), at: boatP, dock: V(DOCK.x + 2.6, py, DOCK.z), get step() { return step; }, get right() { return right; } };
}
