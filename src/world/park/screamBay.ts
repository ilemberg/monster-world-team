// Scream Bay, the sea behind the Fun Park: a hollow volcano with a lava king inside, a giant skull,
// a golden sea serpent bent into a ring, a tower with a bat as big as a house, and under the water
// a sunken ship, a shark that snaps at the train and an octopus that holds the rails. The tracks
// themselves are in wild.ts, the shape of the ground in bay.ts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../kit';
import { seaLit } from '../reef';
import { sfx } from '../../audio/sfx';
import { makeFire, tickFire, Smoke, type Fire } from '../../fx/rocket';
import { BAY, BAY_Y, BOOM, BOOM_IN, BOOM_OUT, CANAL, SKULL, bayAt, bayMesh } from './bay';
import { RING, ringPoint, TOWER } from './wildLines';
import { shine, type ParkTools } from './ride';
import type { TrackRide } from './coasters';
// @ts-ignore preview code is plain JS
import { waterMat, WU } from '../v2/water.js';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, PI = Math.PI, ss = THREE.MathUtils.smoothstep;
const hash = (i: number, k = 1) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
export type Wild = { manta: TrackRide; volcano: TrackRide; bat: TrackRide };

/** things that shine by themselves, day and night */
const lamp = new THREE.MeshBasicMaterial({ vertexColors: true });
/** Rock with round holes in it where the train goes through: up to two of them, each with a middle, a direction, how wide and how long. */
function holed(m: THREE.MeshStandardMaterial, holes: { p: THREE.Vector3; t: THREE.Vector3; r: number; l: number }[]) {
  const H = [0, 1].map((i) => holes[i] ?? { p: V(0, -999, 0), t: V(0, 1, 0), r: 0.1, l: 0.1 }), u = { uHole: { value: H.map((h) => h.p) }, uWay: { value: H.map((h) => h.t) }, uWide: { value: H.map((h) => new THREE.Vector2(h.r, h.l)) } };
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 vRock;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRock = position;'); sh.fragmentShader = 'uniform vec3 uHole[2], uWay[2]; uniform vec2 uWide[2]; varying vec3 vRock;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n for (int i = 0; i < 2; i++) { vec3 q = vRock - uHole[i]; float a = dot(q, uWay[i]); if (abs(a) < uWide[i].y && length(q - uWay[i] * a) < uWide[i].x) discard; }'); };
  m.customProgramCacheKey = () => 'bay-hole'; return m;
}
/** a tube along points, with its own width and colour at every place */
function snake(pts: THREE.Vector3[], n: number, m: number, r: (u: number) => number, col: (u: number, a: number) => number) {
  const c = new THREE.CatmullRomCurve3(pts), F = c.computeFrenetFrames(n), pos: number[] = [], cl: number[] = [], idx: number[] = [], k = new THREE.Color();
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), w = r(i / n); for (let j = 0; j <= m; j++) { const a = (j / m) * TAU, q = p.clone().addScaledVector(F.normals[i], Math.cos(a) * w).addScaledVector(F.binormals[i], Math.sin(a) * w); pos.push(q.x, q.y, q.z); k.set(col(i / n, a)); cl.push(k.r, k.g, k.b); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals(); return g.toNonIndexed();
}

export class ScreamBay {
  readonly group = new THREE.Group(); /** what moves by itself */ readonly alive = new THREE.Group(); readonly box = new THREE.Box3(V(BAY.x0, -30, BAY.z0 - 50), V(BAY.x1, 180, BAY.z1)); readonly water: THREE.Mesh; readonly underside: THREE.Mesh;
  private wet = new THREE.Group(); private hall = new THREE.Group(); private lavaU = { uT: { value: 0 }, fogColor: WU.fogColor, fogDensity: WU.fogDensity }; private t = 0; private eyes: { g: THREE.Group; still: THREE.Quaternion }[] = []; private king = new THREE.Group(); private hands: THREE.Object3D[] = [];
  private jets: { f: Fire; t: number }[] = []; private burst: Fire; private hot = 0; private smoke: Smoke; private puffT = 0; private bombs: { p: THREE.Vector3; v: THREE.Vector3; on: boolean }[] = []; private bombM: THREE.InstancedMesh; private shark = new THREE.Group(); private tail = new THREE.Group(); private snap = 0; private batHead = new THREE.Group(); private wings: THREE.Group[] = []; private skimT = 0; private m = new THREE.Matrix4();
  constructor(parent: THREE.Object3D, private k: ParkTools, private T: Wild) {
    const G = this.group; parent.add(G); G.name = 'scream-bay'; G.add(this.wet, this.hall, this.alive); this.alive.name = 'scream-alive';
    // ---------- the floor and the water ----------
    { const { pos, idx } = bayMesh(), g = new THREE.BufferGeometry(), n = pos.length / 3, col = new Float32Array(n * 3), c = new THREE.Color(), dry = new THREE.Color(0xe9d3a0), wet = new THREE.Color(0xc9ac78), low = new THREE.Color(0x7fa99a), deep = new THREE.Color(0x2f6f86), grass = new THREE.Color(0x7fbf5a), ash = new THREE.Color(0x5a4a55);
      for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], e = Math.min(x - BAY.x0, BAY.x1 - x, z - BAY.z0, BAY.z1 - z); c.copy(dry).lerp(grass, ss(9 - e, 0, 9)).lerp(wet, ss(-y, 0.9, 1.4)).lerp(low, ss(-y, 1.4, 4)).lerp(deep, ss(-y, 6, 20)); const v = Math.hypot(x - BOOM.x, z - BOOM.z); c.lerp(ash, 0.75 * ss(148 - v, 0, 30)).multiplyScalar(0.94 + hash(i) * 0.12); col.set([c.r, c.g, c.b], i * 3); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); const f = new THREE.Mesh(g, seaLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { glow: 0.05 })); f.receiveShadow = true; G.add(f); k.shape(pos, idx); }
    /** pieces under 60 m: the mirror picture is only made while one of them is in view */ const plane = () => new THREE.PlaneGeometry(BAY.x1 - BAY.x0 - 2, BAY.z1 - BAY.z0 - 2, 16, 16), at = V((BAY.x0 + BAY.x1) / 2, BAY_Y, (BAY.z0 + BAY.z1) / 2);
    this.water = new THREE.Mesh(plane(), waterMat({ worldUv: true, uvScale: [0.045, 0.045], flow: [0.006, 0.014], bump: 0.55, deep: 0x074a86, shallow: 0x18a6c6, alpha: 0.72 })); this.water.rotation.x = -PI / 2; this.water.position.copy(at); this.water.renderOrder = 2; G.add(this.water);
    this.underside = new THREE.Mesh(plane(), new THREE.MeshBasicMaterial({ color: 0x8fe0ff, transparent: true, opacity: 0.6, side: THREE.BackSide, depthWrite: false, fog: true })); this.underside.rotation.x = -PI / 2; this.underside.position.copy(at).setY(BAY_Y - 0.01); G.add(this.underside);
    const lava = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.lavaU, vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT, fogDensity; uniform vec3 fogColor; varying vec2 vU; varying vec3 vW; float n(vec2 p){ return sin(p.x + sin(p.y * 1.7)) * sin(p.y + sin(p.x * 1.3)); }
        void main(){ vec2 q = vec2(vU.x, vU.y - uT); float v = 0.5 + 0.5 * n(q + n(q * 1.8 + uT * 0.4)); vec3 c = mix(vec3(0.42, 0.03, 0.01), vec3(1.0, 0.3, 0.03), smoothstep(0.15, 0.6, v)); c = mix(c, vec3(1.0, 0.78, 0.22), smoothstep(0.72, 1.0, v));
          float d = length(cameraPosition - vW); gl_FragColor = vec4(mix(c, fogColor, (1.0 - exp(-fogDensity * fogDensity * d * d)) * 0.7), 1.0); }` });
    this.volcano(lava); this.skull(); this.serpent(); this.tower(); this.deep(); this.shore();
    this.smoke = new Smoke(this.alive, 80, 0x6d6470, 0.1, 2, -1e4, 0.75); this.burst = makeFire(11, 62, true); this.burst.g.rotation.x = PI / 2; this.burst.g.position.set(BOOM.x, BOOM.top - 14, BOOM.z); this.alive.add(this.burst.g);
    const bg = new Kit(true); bg.ball(1, 0xff7a22, 0, 0, 0).ball(0.75, 0xffd24a, 0.45, 0.4, 0.2).ball(0.7, 0x5a1a10, -0.4, -0.3, 0.3); this.bombM = new THREE.InstancedMesh(bg.geo(), lamp, 26); this.bombM.frustumCulled = false; this.bombM.count = 0; this.bombM.visible = false; this.bombM.userData.noCollide = true; this.alive.add(this.bombM); for (let i = 0; i < 26; i++) this.bombs.push({ p: V(0, 0, 0), v: V(0, 0, 0), on: false });
    const sp = T.volcano.track; sp.events.push({ i: sp.at('blast') + 6, f: () => this.erupt() });
    for (const o of [this.wet, this.hall, this.alive]) o.traverse((q) => { q.userData.noCollide = true; });
  }
  /** a big round eye that looks at the child */
  private eye(parent: THREE.Object3D, x: number, y: number, z: number, r: number, c: number, slit = false) { const k = new Kit(); k.ball(r, 0xf4f1e4, 0, 0, 0).ball(r * 0.62, c, 0, 0, r * 0.5).ball(r * 0.4, 0x120a14, 0, 0, r * 0.82, { sx: slit ? 0.4 : 1, sy: 0.95 }).ball(r * 0.13, 0xffffff, r * 0.2, r * 0.24, r * 1.12); const g = new THREE.Group(); k.mesh(g, { roughness: 0.18, emissive: 0x333333 }).castShadow = false; g.position.set(x, y, z); parent.add(g); this.eyes.push({ g, still: new THREE.Quaternion() }); return g; }

  // ---------- the volcano ----------
  private volcano(lava: THREE.Material) {
    const t = this.T.volcano.track, G = this.group, S = 88, c = new THREE.Color(), rock = new THREE.Color(0x4a3a48), dark = new THREE.Color(0x2c2230), red = new THREE.Color(0xb4452a), green = new THREE.Color(0x5f8f4a);
    const turn = (prof: [number, number][], rough: number, per: number, colour: (h: number, a: number, n: number) => void, flip: boolean) => {
      const P: [number, number][] = []; prof.forEach(([r, y], i) => { const q = prof[i + 1]; if (!q) { P.push([r, y]); return; } for (let j = 0; j < per; j++) P.push([r + (q[0] - r) * j / per, y + (q[1] - y) * j / per]); }); const pos: number[] = [], col: number[] = [], idx: number[] = [];
      P.forEach(([r, y], i) => { for (let j = 0; j <= S; j++) { const a = (j % S) / S * TAU, e = Math.min(1, i / 3, (P.length - 1 - i) / 3), n = Math.sin(a * 9 + y * 0.05) * 0.5 + Math.sin(a * 17 - y * 0.12) * 0.3 + (hash(j % S, i) - 0.5) * 0.7, R = r + n * rough * e; pos.push(BOOM.x + Math.sin(a) * R, y, BOOM.z + Math.cos(a) * R); colour(y / BOOM.top, a, n); col.push(c.r, c.g, c.b); } });
      for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; if (flip) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const holes = [{ p: V(CANAL, 1.4, 186), t: V(0, 0, 1), r: 6.4, l: 36 }];
    const out = turn(BOOM_OUT, 3.4, 3, (h, _a, n) => { c.copy(rock).lerp(dark, 0.5 + n * 0.4).lerp(green, (1 - ss(h, 0.04, 0.16)) * 0.7).lerp(red, ss(h, 0.82, 1) * 0.8); }, false), shell = new THREE.Mesh(out, holed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), holes)); shell.castShadow = shell.receiveShadow = true; shell.material.userData.water = true; /* too hot for snow */ G.add(shell);
    this.k.shape(new Float32Array(out.attributes.position.array), new Uint32Array(out.index!.array)); this.k.round(BOOM.x, BOOM.top - 2, BOOM.z, 18, 1); // nobody falls in
    // inside it glows from the lava below
    const inn = turn(BOOM_IN, 2.2, 4, (h, a, n) => { const g = 1 - ss(h, 0, 0.5), v = Math.max(0, Math.sin(a * 6 + h * 26 + Math.sin(a * 4) * 2) - 0.7) * 2.6; c.setRGB(0.13 + g * 0.5 + v * 0.8, 0.055 + g * 0.13 + v * 0.3, 0.12 + g * 0.02); c.multiplyScalar(0.7 + 0.45 * (n + 0.8)); }, false); // seen from within
    const im = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.FrontSide }), iw = new THREE.Mesh(inn, im); { const p = inn.attributes.position, id = inn.index!.array, keep: number[] = []; for (let i = 0; i < id.length; i += 3) { const x = (p.getX(id[i]) + p.getX(id[i + 1]) + p.getX(id[i + 2])) / 3, y = (p.getY(id[i]) + p.getY(id[i + 1]) + p.getY(id[i + 2])) / 3, z = (p.getZ(id[i]) + p.getZ(id[i + 1]) + p.getZ(id[i + 2])) / 3; if (z < BOOM.z && Math.hypot(x - CANAL, y - 1.6) < 6.6) continue; keep.push(id[i], id[i + 1], id[i + 2]); } inn.setIndex(keep); } this.hall.add(iw);
    // the way in: a tunnel over the water, with rings of light
    const a = t.at('mouth') + 11, b = t.at('mouth') + 66, ring = Array.from({ length: 18 }, (_, j) => { const g = j / 18 * TAU; return [Math.cos(g) * (6.1 + Math.sin(j * 5) * 0.35), -1.9 + Math.sin(g) * (6.1 + Math.cos(j * 7) * 0.35)] as [number, number]; }), tube = new THREE.Mesh(t.sweep(ring, true, 2, a, b), new THREE.MeshStandardMaterial({ color: 0x4a2c3a, roughness: 0.95, side: THREE.DoubleSide, emissive: 0x3a1208, emissiveIntensity: 0.8 })); tube.material.userData.water = true; this.hall.add(tube);
    const l = new Kit(true); for (let i = a + 4; i < b; i += 7) { t.on(l, i, -1.9); for (let q = 0; q < 14; q++) { const g = q / 14 * TAU; l.ball(0.26, [0xff6a1a, 0xffc928, 0xff3d3d][q % 3], Math.cos(g) * 5.6, Math.sin(g) * 5.6, 0); } } l.at.identity();
    for (let y = 40; y < 92; y += 9) for (let q = 0; q < 12; q++) { const g = q / 12 * TAU; l.ball(0.34, [0xffc928, 0xff6a1a][q % 2], BOOM.x + Math.sin(g) * (y < 52 ? 20 : 12.2), y, BOOM.z + Math.cos(g) * (y < 52 ? 20 : 12.2)); } this.hall.add(new THREE.Mesh(l.geo(), lamp));
    { const L = new THREE.CircleGeometry(48, 40).rotateX(-PI / 2), uv = L.attributes.uv, p = L.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * 0.34, p.getZ(i) * 0.34); const o = new THREE.Mesh(L, lava); o.position.set(BOOM.x, 2.1, BOOM.z); this.hall.add(o); }
    // streams of lava down the outside, never over the way in
    const strips: THREE.BufferGeometry[] = []; [0.5, 1.35, 2.5, 4.4, 5.5].forEach((g0, q) => { const pos: number[] = [], uv: number[] = [], idx: number[] = [], N = 34, end = [1, 0.72, 1, 0.86, 1][q], at = (u: number) => { const k = (1 - u * end) * (BOOM_OUT.length - 1), i = Math.min(BOOM_OUT.length - 2, Math.floor(k)), f = k - i; return [BOOM_OUT[i][0] + (BOOM_OUT[i + 1][0] - BOOM_OUT[i][0]) * f, BOOM_OUT[i][1] + (BOOM_OUT[i + 1][1] - BOOM_OUT[i][1]) * f]; };
      for (let i = 0; i <= N; i++) { const [r, y] = at(i / N), w = (1.3 + 2.6 * i / N) * (i === N ? 0.4 : 1), g = g0 + Math.sin(i * 0.45 + q) * 0.09; for (const s of [-1, 0, 1]) { const a = g + s * w / r, R = r + 1.7 + (s ? 0 : 1.1); pos.push(BOOM.x + Math.sin(a) * R, y + 0.5, BOOM.z + Math.cos(a) * R); uv.push(s * 1.6 + q * 7, -i * 1.1); } } for (let i = 0; i < N; i++) for (const j of [0, 1]) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); strips.push(g); });
    const st = new THREE.Mesh(mergeGeometries(strips)!, lava); st.userData.noCollide = true; G.add(st);
    // the front is a giant face: the train flies into its mouth
    const f = new Kit(), z = 158; f.origin(CANAL, 1.4, z, PI); for (let q = 0; q < 18; q++) { const g = q / 18 * TAU; f.add(new THREE.IcosahedronGeometry(2.1 + hash(q) * 0.8, 1), q % 2 ? 0x5a4456 : 0x40303f, Math.cos(g) * 8, Math.sin(g) * 7.6, 0.4, { sz: 1.7 }); if (Math.sin(g) > 0.25) f.cone(0.9, 3.4, 0xfff2d8, Math.cos(g) * 5.9, Math.sin(g) * 6.0, 2.4, { rz: g + PI / 2 }, 8); }
    for (const s of [-1, 1]) f.box(6.4, 1.7, 2.6, 0x33262f, s * 5.4, 16.6, -4.2, { rz: s * 0.42, rx: -0.3 }).cone(1.8, 9, 0xffc928, s * 9.5, 20, -8, { rz: -s * 0.5, rx: 0.1 }, 10); shine(f.mesh(G, { roughness: 0.85 }), 0.4); for (const s of [-1, 1]) this.eye(G, CANAL + s * 5, 14.6, 163.2, 2.7, 0xff7a1a, true);
    // the lava king: he bathes in the middle and turns after you
    const K = this.king, kk = new Kit(), hot = 0xff5a1a, crust = 0x4a1c18; K.position.set(BOOM.x - 14, 0, BOOM.z + 14); kk.ball(5, hot, 0, 3.2, 0, { sy: 1.1 }).ball(4.4, crust, 0, 3.4, -1.0, { sy: 1.12 }).box(5, 0.9, 1, 0x2a0d0d, 0, 3.4, 4.5).box(4.2, 0.5, 0.6, 0xffd24a, 0, 3.4, 4.75); for (let q = 0; q < 7; q++) kk.cone(0.7, 2.4, 0xffd24a, Math.sin((q - 3) * 0.5) * 3, 8.8 - Math.abs(q - 3) * 0.4, Math.cos((q - 3) * 0.5) * 2 - 1.6, { rz: -(q - 3) * 0.12 }, 6); for (const s of [-1, 1]) kk.box(2.1, 0.6, 0.7, crust, s * 1.8, 6.9, 3.9, { rz: s * 0.35 }); for (let q = -2; q <= 2; q++) kk.cone(0.34, 0.9, 0xfff2d8, q * 0.95, 3.6, 5.0, { rx: PI }, 6);
    K.add(new THREE.Mesh(kk.geo(), lamp)); for (const s of [-1, 1]) this.eye(K, s * 1.8, 5.7, 3.6, 1.15, 0xffe14d, true); this.hall.add(K);
    for (const s of [-1, 1]) { const h = new Kit(true); h.ball(1.6, hot, 0, 0, 0, { sy: 0.8 }); for (let q = -1; q <= 1; q++) h.ball(0.7, hot, q * 1.0, 1.4, 0.2, { sy: 1.6 }); h.ball(0.6, crust, -s * 1.5, 0.5, 0); const o = new THREE.Mesh(h.geo(), lamp); o.position.set(s * 6.6, 3, 2); K.add(o); this.hands.push(o); }
    for (const [x, z2] of [[24, -14], [18, 26], [-20, -26], [30, 8]]) { const F = makeFire(1.7, 15, true); F.g.rotation.x = PI / 2; F.g.position.set(BOOM.x + x, 2, BOOM.z + z2); this.hall.add(F.g); this.jets.push({ f: F, t: x * 0.1 }); }
  }
  /** the train is blown out: fire, smoke, glowing rocks */
  private erupt() {
    const c = this.k.player.mesh.position; if (Math.hypot(c.x - BOOM.x, c.z - BOOM.z) > 500) return; this.hot = 1; sfx('boom', { at: V(BOOM.x, 60, BOOM.z), near: 90, vol: 1, rate: 0.7 });
    this.bombs.forEach((b, i) => { const a = i / this.bombs.length * TAU + hash(i) * 0.4, s = 9 + hash(i, 3) * 17; b.on = true; b.p.set(BOOM.x + Math.sin(a) * 9, BOOM.top, BOOM.z + Math.cos(a) * 9); b.v.set(Math.sin(a) * s, 24 + hash(i, 5) * 26, Math.cos(a) * s); });
    for (let i = 0; i < 22; i++) { const a = i * 2.4; this.smoke.add(V(BOOM.x + Math.sin(a) * 8, BOOM.top + 2, BOOM.z + Math.cos(a) * 8), V(Math.sin(a) * 9, 14 + (i % 5) * 5, Math.cos(a) * 9), 13, 6, 0.9, 0.7); }
  }

  // ---------- the skull, in at the ear and out of the eye ----------
  private skull() {
    const G = this.group, C = V(SKULL.x + 1, 21, SKULL.z - 2), t = this.T.volcano.track, F = (i: number) => t.frame(i), bone = new THREE.Color(0xf2e6cc), old = new THREE.Color(0xb79f86), c = new THREE.Color(), dark = 0x2a1a30;
    const inside = (p: THREE.Vector3) => ((p.x - C.x) / 26) ** 2 + ((p.y - C.y) / 24) ** 2 + ((p.z - C.z) / 25) ** 2 < 1; let a = t.at('skull'), b = t.at('home2'); while (a < b && !inside(t.P[a])) a++; while (b > a && !inside(t.P[b])) b--;
    const holes = [a, b].map((i, n) => ({ p: F(i).p.clone().addScaledVector(F(i).U, -1.3), t: F(i).T.clone(), r: n ? 6.6 : 5.6, l: 14 }));
    const g = new THREE.SphereGeometry(1, 60, 44), p = g.attributes.position, col = new Float32Array(p.count * 3), v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 5) * Math.sin(v.y * 6 + 1) * Math.sin(v.z * 5), jaw = ss(-v.y, 0.25, 0.8), cheek = Math.exp(-(((v.y + 0.25) / 0.22) ** 2)) * ss(-v.z, 0.1, 0.7) * Math.abs(v.x) * 0.16, k = 1 + n * 0.025 + cheek - jaw * 0.12; p.setXYZ(i, C.x + v.x * 26 * k * (1 - jaw * 0.18), C.y + v.y * 24 * k, C.z + v.z * 25 * k); c.copy(bone).lerp(old, 0.3 + n * 0.5 + jaw * 0.3); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const o = new THREE.Mesh(g, holed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), holes)); o.castShadow = o.receiveShadow = true; o.userData.noCollide = true; G.add(o); this.k.round(C.x, 14, C.z, 21, 18);
    // inside: a purple hall with glowing teeth marks all along the track
    const ig = g.clone(), im = new THREE.MeshStandardMaterial({ color: 0x6a3f8f, roughness: 0.9, side: THREE.BackSide, emissive: 0x3a1560, emissiveIntensity: 0.9 }); im.vertexColors = true; im.userData.water = true; const iw = new THREE.Mesh(ig, holed(im, holes)); iw.userData.noCollide = true; G.add(iw);
    const l = new Kit(true); for (let i = a; i < b; i += 7) { t.on(l, i, -1.3); for (let q = 0; q < 14; q++) { const u = q / 14 * TAU; l.ball(0.24, [0x7bff5c, 0xb06cff, 0x5ce1e6][(q + i) % 3], Math.cos(u) * 5.2, Math.sin(u) * 5.2, 0); } }
    // glowing rims round the two holes, and an ember in the other eye
    holes.forEach((h, n) => { t.on(l, n ? b : a, -1.3); for (let q = 0; q < 26; q++) { const u = q / 26 * TAU; l.ball(0.42, n ? 0xff3d3d : 0x7bff5c, Math.cos(u) * (h.r + 0.2), Math.sin(u) * (h.r + 0.2), 0); } }); l.at.identity();
    const e = holes[1].p, X = C.x * 2 - e.x + 1, k = new Kit(); k.ball(6.6, dark, X, e.y + 0.5, e.z + 1, { sz: 0.45 }); for (const s of [-1, 1]) k.cone(2.0, 6, dark, C.x + s * 1.7, C.y - 6.5, C.z - 24.6, { sz: 0.4, rz: s * 0.24 }, 10).ball(3, 0xd9c5a6, C.x + s * 17, C.y - 8, C.z - 18, { sx: 1.5 }).box(13, 3, 4, 0xe0cfae, C.x + s * 11.5, C.y + 14.8, C.z - 21.3, { rz: s * 0.26 });
    for (let q = -4; q <= 4; q++) k.box(3.2, 5.2, 2.6, q % 3 ? 0xfff6e2 : 0xe8d7b4, C.x + q * 3.5, C.y - 15.5, C.z - 20.6 + q * q * 0.32, { ry: q * 0.06 }).box(3.2, 4.4, 2.6, q % 4 ? 0xf6ead0 : 0xe0cba0, C.x + q * 3.5, C.y - 20.6, C.z - 20 + q * q * 0.32, { ry: q * 0.06 }); k.ball(17, 0xcdb994, C.x, C.y - 22.4, C.z - 8, { sy: 0.3 });
    // a pirate's hat? no: vines, and palms round it
    for (let i = 0; i < 26; i++) { const u = hash(i, 21) * TAU, r = SKULL.r * (0.72 + hash(i, 22) * 0.5), x = SKULL.x + Math.sin(u) * r, z = SKULL.z + Math.cos(u) * r, y = bayAt(x, z)!; if (y < 0.2 || Math.min(...t.P.filter((_, j) => j % 6 === 0).map((q) => Math.hypot(q.x - x, q.z - z))) < 9) continue; this.palm(k, x, y, z, i); }
    shine(k.mesh(G, { roughness: 0.75 }), 0.35).userData.noCollide = true; G.add(new THREE.Mesh(l.geo(), lamp)); this.eye(G, X, e.y + 0.5, e.z - 1.4, 2.2, 0xff3d3d, true);
  }
  private palm(k: Kit, x: number, y: number, z: number, i: number) { const h = 6 + hash(i, 31) * 4, a = hash(i, 32) * TAU, w = 1.6; for (let q = 0; q < 5; q++) { const u = q / 5; k.cyl(0.24 - u * 0.08, 0.3 - u * 0.08, h / 5 + 0.1, q % 2 ? 0x9a7348 : 0x8a6438, x + Math.sin(a) * w * u * u, y + h * (u + 0.1), z + Math.cos(a) * w * u * u, {}, 7); } const X = x + Math.sin(a) * w * 0.85, Z = z + Math.cos(a) * w * 0.85; for (let q = 0; q < 7; q++) { const b = q / 7 * TAU; k.add(new THREE.ConeGeometry(0.62, 3.6, 4), q % 2 ? 0x3f9f4a : 0x58b85a, X + Math.sin(b) * 1.6, y + h + 0.15 - (q % 2) * 0.3, Z + Math.cos(b) * 1.6, { rx: PI / 2 + 0.35, ry: 0, rz: 0, sy: 1 }); } }

  // ---------- the golden serpent that the train winds round ----------
  private serpent() {
    const G = this.group, a0 = 0.72, a1 = TAU - 0.72, pts: THREE.Vector3[] = []; for (let i = 0; i <= 26; i++) pts.push(ringPoint(a0 + (a1 - a0) * i / 26)); const w = (u: number) => 2.3 * Math.pow(Math.min(1, u * 3.4), 0.7) * (u > 0.93 ? 1 - (u - 0.93) * 4 : 1) + 0.05;
    const body = snake(pts, 130, 14, w, (u, a) => Math.floor(u * 65) % 2 ? 0xffc21a : Math.cos(a) > 0.2 ? 0xe8740f : 0xf6a313), k = new Kit(), hub = V(RING.x, RING.y + RING.R, RING.z).add(V(-Math.cos(RING.h), 0, Math.sin(RING.h)).multiplyScalar(RING.off / 2));
    const m = new THREE.Mesh(body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.55 })); m.castShadow = true; m.userData.noCollide = true; shine(m, 0.6); G.add(m);
    const h = pts[26], d = pts[26].clone().sub(pts[25]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d); k.at.makeRotationFromQuaternion(q).setPosition(h.x, h.y, h.z); k.ball(2.5, 0xffc21a, 0, 0, 0.6, { sy: 0.7, sz: 1.35 }).ball(1.9, 0xe8740f, 0, -0.3, 2.9, { sy: 0.5, sz: 1.2 }).box(0.5, 0.12, 3, 0xff3d5e, 0, -0.5, 5.6); for (const s of [-1, 1]) k.ball(0.75, 0xffffff, s * 1.4, 1.2, 1.5).ball(0.36, 0x120a14, s * 1.6, 1.3, 2.1).cone(0.4, 2.2, 0xfff2d8, s * 1.1, 1.9, -0.6, { rx: -0.7 }, 8).cone(0.22, 1.1, 0xffffff, s * 0.9, -1.1, 4.2, { rx: PI }, 6);
    k.at.identity(); const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, c: number) => { const v = b.clone().sub(a), l = v.length(), g = new THREE.CylinderGeometry(r, r, l, 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize())); k.add(g, c, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
    // it is held by a mast with a star of beams, with one more watching eye in the middle
    const base = hub.clone().setY(bayAt(hub.x, hub.z)! - 1); rod(base, hub, 1.5, 0x3a2f55); this.k.round(hub.x, hub.y / 2, hub.z, 1.6, hub.y / 2); for (const a of [1.79, 2.55, TAU - 2.55, TAU - 1.79]) rod(hub, ringPoint(a), 0.55, 0x5b4a80); k.ball(5.2, 0x3a2f55, hub.x, hub.y, hub.z + 0.6, { sz: 0.6 }).ball(5.2, 0x3a2f55, hub.x, hub.y, hub.z - 0.6, { sz: 0.6 });
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; k.add(new THREE.IcosahedronGeometry(3 + hash(i, 41) * 2.4, 1), i % 2 ? 0x6b5b7a : 0x574866, base.x + Math.sin(a) * 4, BAY_Y - 1.2, base.z + Math.cos(a) * 4, { sy: 0.8 }); } shine(k.mesh(G, { roughness: 0.5 }), 0.4).userData.noCollide = true; this.eye(G, hub.x, hub.y, hub.z, 4.4, 0x7bff5c, true);
  }

  // ---------- the tower of the bat, and the mouth it dives into ----------
  private tower() {
    const G = this.group, k = new Kit(), { x, z } = TOWER, H = 119, c = 0x2c2147, d = 0x4a3a78, t = this.T.bat.track;
    for (const s of [-1, 1]) { const X = x + s * 8.6, by = bayAt(X, z)!; for (const [u, w] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) k.box(0.7, H - by, 0.7, c, X + u, (H + by) / 2, z + w); for (let y = BAY_Y + 4; y < H; y += 6) { k.box(3.7, 0.4, 3.7, d, X, y, z).box(0.3, 7, 0.3, d, X - 1.5, y + 3, z, { rx: 0.45 }).box(0.3, 7, 0.3, d, X + 1.5, y + 3, z, { rx: -0.45 }); } k.cone(3.2, 6, 0x7bff5c, X, H + 3, z, {}, 4); this.k.solid(X, H / 2 - 10, z, 2, H / 2 + 10, 2); }
    k.box(24, 1.4, 1.4, c, x, H - 0.6, z + 1.5); shine(k.mesh(G, { roughness: 0.6 }), 0.5).userData.noCollide = true;
    // the giant bat sits on top and spreads its wings when a train tips
    const B = this.batHead, b = new Kit(), fur = 0x3b2470, pink = 0xff8fc7; B.position.set(x, H, z + 1.5); b.ball(4.4, fur, 0, 4.2, 0, { sy: 1.15 }).ball(3, 0x8d6fd0, 0, 3.6, -2.0, { sy: 1.05 }).ball(3.3, fur, 0, 10, -0.6, { sy: 0.92 }).ball(1.5, 0x8d6fd0, 0, 9, -3.2, { sy: 0.7 }).ball(0.4, 0x120a14, 0, 9.5, -4.4); for (const s of [-1, 1]) b.cone(1.7, 5, fur, s * 2.3, 14.2, -0.3, { rz: -s * 0.3 }, 10).cone(0.95, 3.4, pink, s * 2.25, 13.8, -1.1, { rz: -s * 0.3 }, 10).cone(0.3, 1.5, 0xffffff, s * 0.7, 7.9, -3.9, { rx: PI }, 7).ball(1.3, 0x24143f, s * 1.7, 0.3, -1.4, { sz: 1.4, sy: 0.6 });
    shine(b.mesh(B, { roughness: 0.7 }), 0.35); for (const s of [-1, 1]) { this.eye(B, s * 1.35, 10.9, -3.2, 0.95, 0xffe14d, true); const w = new THREE.Group(), q = new Kit(), tri = (p: number[], col: number) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p, p[0], p[1], p[2] - 0.05, p[6], p[7], p[8] - 0.05, p[3], p[4], p[5] - 0.05], 3)); g.computeVertexNormals(); q.add(g, col); };
      const P: [number, number][] = [[0, 0], [9, 7], [20, 9.5], [27, 4], [24, -3], [20.5, 0.5], [16, -5.5], [12, -0.5], [7, -6], [4.5, -1.5]]; for (let i = 1; i < P.length - 1; i++) tri([0, 0, 0, s * P[i][0], P[i][1], 0, s * P[i + 1][0], P[i + 1][1], 0], i % 2 ? 0x7b4fd0 : 0x6a3fbd); for (const e of [[9, 7], [20, 9.5], [24, -3], [16, -5.5], [7, -6]]) { const l = Math.hypot(e[0], e[1]); q.cyl(0.14, 0.34, l, fur, s * e[0] / 2, e[1] / 2, 0, { rz: -s * Math.atan2(e[0], e[1]) }, 6); } w.position.set(s * 3.2, 6, 0.6); q.mesh(w, { roughness: 0.7, side: THREE.DoubleSide }); B.add(w); this.wings.push(w); }
    this.alive.add(B);
    // where it dives in: a sea monster's open mouth
    const m = new Kit(), i = t.at('splash') - 3, F = t.frame(i); m.at.makeBasis(F.S, F.U, F.T).setPosition(F.p.x, F.p.y, F.p.z); for (let q = 0; q < 20; q++) { const g = q / 20 * TAU; m.add(new THREE.IcosahedronGeometry(2.9, 1), q % 2 ? 0x1f8f8a : 0x2fb5a4, Math.cos(g) * 11, 0.8 + Math.sin(g) * 11, 1.4, { sz: 1.6 }).cone(0.85, q % 2 ? 3.4 : 2.5, 0xfffaf0, Math.cos(g) * 9.0, 0.8 + Math.sin(g) * 9.0, -1.6, { rz: g + PI / 2 }, 7); } m.at.identity(); { const o = shine(m.mesh(G, { roughness: 0.45 }), 0.5); o.userData.noCollide = true; (o.material as THREE.Material).userData.water = true; }
    for (const s of [-1, 1]) this.eye(G, F.p.x + s * 9.5, 7.5, F.p.z + 9, 3, 0xffc928);
  }

  // ---------- under the water ----------
  private deep() {
    const W = this.wet, M = this.T.manta.track, B = this.T.bat.track, sea = (o: { glow?: number } = {}) => seaLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { glow: 0.16, ...o });
    // rings of light show the way
    const l = new Kit(true), ring = (t: typeof M, a: number, b: number, y: number, r: number) => { for (let i = a; i < b; i += 13) { t.on(l, i, y); for (let q = 0; q < 16; q++) { const g = q / 16 * TAU; l.ball(0.17, [0x5ce1e6, 0x7bff9c, 0xff8fc7, 0xffe14d][(q + i) % 4], Math.cos(g) * r, Math.sin(g) * r, 0); } } }; ring(M, M.at('splash') + 12, M.at('out') - 4, -0.9, 4.9); ring(B, B.at('splash') + 10, B.at('out') - 4, 0.8, 6); l.at.identity();
    // the ship: its ribs and planks stand round the track itself
    const a = M.at('wreck') - 5, b = M.at('wreck1') + 4, k = new Kit(), wood = 0x7a5236, old = 0x5f4230, plank = (g0: number, g1: number, r: number) => M.sweep([[Math.cos(g0) * r, -1 + Math.sin(g0) * r], [Math.cos(g1) * r, -1 + Math.sin(g1) * r], [Math.cos(g1) * (r + 0.3), -1 + Math.sin(g1) * (r + 0.3)], [Math.cos(g0) * (r + 0.3), -1 + Math.sin(g0) * (r + 0.3)]], true, 2, a, b, (u) => 0.55 + 0.45 * Math.sin(Math.min(1, u * 2.2, (1 - u) * 3) * PI / 2), -1);
    for (let q = 0; q < 17; q++) { if (q === 4 || q === 9 || q === 13) continue; const g0 = PI * 0.92 + q / 17 * PI * 1.16; k.add(plank(g0, g0 + 0.19, 6.2), q % 2 ? wood : old); } for (const q of [0.15, 0.42, 0.62, 0.86]) k.add(plank(q * PI, q * PI + 0.13, 6), old);
    for (let i = a + 4; i < b - 2; i += 5) { M.on(k, i, -1); for (let q = 0; q < 12; q++) { const g = q / 12 * TAU; if (hash(i, q) < 0.12) continue; k.box(0.5, 3.5, 0.6, old, Math.cos(g) * 6.5, Math.sin(g) * 6.5, 0, { rz: g }); } }
    for (const [i, h] of [[a + 12, 9], [b - 14, 6.5]] as const) { M.on(k, i, 5.4); k.cyl(0.35, 0.5, h, wood, 0, h / 2, 0, { rz: 0.12 }).box(7, 0.35, 0.35, wood, -0.5, h * 0.7, 0, { rz: 0.2 }); } k.at.identity();
    // chests that have fallen out of it
    for (let q = 0; q < 5; q++) { const f = M.frame(a + 6 + q * 8), x = f.p.x + Math.sin(q * 2) * 9, z = f.p.z + 9 + (q % 2) * 4, y = bayAt(x, z)!; k.origin(x, y, z, q); k.box(2.2, 1.1, 1.4, 0x8a5a33, 0, 0.5, 0).box(2.3, 0.22, 1.5, 0xffc928, 0, 1.0, 0).cyl(0.7, 0.7, 2.2, 0x9a6a3a, 0, 1.15, -0.5, { rz: PI / 2, rx: 0 }, 12); for (let j = 0; j < 12; j++) l.ball(0.17, 0xffd23a, x + Math.sin(j * 2.4) * 0.9, y + 1.2 + (j % 3) * 0.12, z + Math.cos(j * 2.4) * 0.5); }
    // the octopus: its arms go over the rails
    const i0 = M.at('arms'), f0 = M.frame((i0 + M.at('arms1')) >> 1), hx = f0.p.x - 17, hz = f0.p.z, hy = bayAt(hx, hz)! + 5.5; k.at.identity(); k.ball(6.4, 0xd8437a, hx - 1.5, hy + 3.6, hz, { sy: 1.25 }).ball(5.4, 0xe8608f, hx + 0.6, hy - 1.4, hz, { sy: 0.7 }); for (let q = 0; q < 9; q++) k.ball(0.7 + hash(q) * 0.5, 0xb52d62, hx - 1.5 + Math.sin(q * 2.1) * 4.4, hy + 6 + Math.cos(q * 1.7) * 3.2, hz + Math.cos(q * 2.1) * 4.6, { sy: 0.7 }); k.ball(1.1, 0x5a1030, hx + 5.6, hy - 1, hz, { sz: 1.6, sx: 0.5 });
    const arms: THREE.BufferGeometry[] = []; for (let q = 0; q < 7; q++) { const p = M.P[i0 - 3 + q * 6], y = p.y, s = q % 2 ? 1 : -1; arms.push(snake([V(hx + 2, hy - 2, hz + (q - 3) * 1.4), V(p.x - 9.5, y - 3, p.z - s), V(p.x - 6.6, y + 5, p.z), V(p.x, y + 7.4, p.z + s * 0.6), V(p.x + 6.6, y + 4.4, p.z + s), V(p.x + 9, y - 1.5, p.z + s * 2), V(p.x + 9.6, y - 7, p.z + s * 3.4)], 40, 9, (u) => 1.35 * (1 - u) + 0.28, (u, g) => Math.cos(g * 1) > 0.55 && Math.floor(u * 34) % 2 ? 0xffd9e6 : q % 2 ? 0xd8437a : 0xc93a72)); }
    const O = new THREE.Mesh(mergeGeometries([k.geo(), ...arms.map((g) => { g.deleteAttribute('uv'); return g; })])!, sea()); O.castShadow = true; W.add(O); for (const s of [-1, 1]) this.eye(W, hx + 3.4, hy + 2.6, hz + s * 2.9, 1.7, 0xffe14d, true);
    W.add(new THREE.Mesh(l.geo(), lamp));
    // the shark: he waits in the dark and snaps at the train
    const s = new Kit(), grey = 0x5f7690, pale = 0xe8eef2; s.ball(2.7, grey, 0, 0, 0, { sz: 3, sy: 1.0 }).ball(2.45, pale, 0, -0.55, 0.3, { sz: 2.9, sy: 0.85 }).ball(2.0, 0x7a1830, 0, -0.7, 6.2, { sy: 0.75, sz: 0.9 }).cone(1.0, 4, grey, 0, 3.4, -0.8, { rx: -0.5, sx: 0.3 }, 8).ball(2.0, grey, 0, 1.0, 6.4, { sy: 0.55, sz: 1.3 }); for (const q of [-1, 1]) { s.cone(1.0, 5.4, grey, q * 3.6, -1.2, 0.6, { rz: q * 1.95, rx: 0.3, sx: 1, sz: 0.35 }, 8).ball(0.42, 0x10131f, q * 1.85, 1.0, 6.2); for (let j = 0; j < 3; j++) s.box(0.1, 1.6, 0.18, 0x3f5268, q * 2.5, 0, 3.2 - j * 0.6); } for (let q = 0; q < 11; q++) { const g = (q / 10 - 0.5) * 2.7; s.cone(0.24, 0.85, 0xffffff, Math.sin(g) * 1.75, 0.1, 5.9 + Math.cos(g) * 1.9, { rx: PI }, 6).cone(0.22, 0.7, 0xffffff, Math.sin(g) * 1.65, -1.7, 5.8 + Math.cos(g) * 1.7, {}, 6); }
    const sm = sea(); this.shark.add(new THREE.Mesh(s.geo(), sm)); const tk = new Kit(); tk.ball(1.5, grey, 0, 0, -1.6, { sz: 2.1, sx: 0.7 }).cone(0.9, 4.4, grey, 0, 1.9, -4.6, { rx: -0.6, sx: 0.3 }, 8).cone(0.8, 3.2, grey, 0, -1.3, -4.3, { rx: PI + 0.6, sx: 0.3 }, 8); this.tail.position.z = -6.4; this.tail.add(new THREE.Mesh(tk.geo(), sm)); this.shark.add(this.tail); W.add(this.shark);
  }
  private shore() {
    const k = new Kit(), t = [this.T.manta, this.T.volcano, this.T.bat].flatMap((r) => r.track.P.filter((_, i) => i % 5 === 0)); let n = 0;
    for (let i = 0; i < 260 && n < 34; i++) { const side = i % 3, x = side ? (side > 1 ? BAY.x0 + 8 + hash(i, 51) * 9 : BAY.x1 - 8 - hash(i, 51) * 9) : BAY.x0 + 20 + hash(i, 52) * (BAY.x1 - BAY.x0 - 40), z = side ? BAY.z0 + 20 + hash(i, 53) * (BAY.z1 - BAY.z0 - 40) : BAY.z0 + 4 + hash(i, 54) * 6; if (t.some((p) => Math.hypot(p.x - x, p.z - z) < 8)) continue; const y = bayAt(x, z)!; if (y < BAY_Y + 0.35) continue; n++; this.palm(k, x, y, z, i + 70); }
    // black rocks round the foot of the volcano
    for (let i = 0; i < 40; i++) { const a = hash(i, 61) * TAU, r = 104 + hash(i, 62) * 26, x = BOOM.x + Math.sin(a) * r, z = BOOM.z + Math.cos(a) * r; if (t.some((p) => Math.hypot(p.x - x, p.z - z) < 11) || Math.abs(x - CANAL) < 14 && z < BOOM.z) continue; k.add(new THREE.IcosahedronGeometry(1.6 + hash(i, 63) * 3, 0), i % 2 ? 0x3a2f3a : 0x4c3f4a, x, bayAt(x, z)! + 0.4, z, { ry: i, sy: 0.8 }); }
    k.mesh(this.group, { roughness: 0.85 }).userData.noCollide = true;
  }

  // ---------- once a frame ----------
  private v = V(0, 0, 0); private q = new THREE.Quaternion(); private o = new THREE.Object3D();
  /** `near`: how far the child is from the bay */
  update(dt: number, cam: THREE.Vector3, near: number, night: number) {
    const on = near < 480; this.group.visible = on; if (!on) return; const t = this.t += dt; this.lavaU.uT.value = t * 0.5; void night;
    const kid = this.k.player.mesh.position, V3 = this.v; this.wet.visible = cam.y < 24 && Math.hypot(cam.x + 1580, cam.z - 170) < 190 || Math.hypot(cam.x - TOWER.x, cam.z - TOWER.z - 40) < 70 && cam.y < 10; const dv = Math.hypot(cam.x - BOOM.x, cam.z - BOOM.z); this.hall.visible = dv < 60 || Math.abs(cam.x - CANAL) < 40 && cam.z < BOOM.z && cam.z > 0 || cam.y > 95 && dv < 160;
    for (const e of this.eyes) { e.g.getWorldPosition(V3); if (V3.distanceToSquared(cam) > 160 * 160) continue; this.o.position.copy(V3); this.o.lookAt(kid); e.g.parent!.getWorldQuaternion(this.q); this.o.quaternion.premultiply(this.q.invert()); e.g.quaternion.slerp(this.o.quaternion, Math.min(1, dt * 4)); }
    if (this.hall.visible) {
      this.king.rotation.y = Math.atan2(kid.x - this.king.position.x, kid.z - this.king.position.z); this.king.position.y = Math.sin(t * 1.3) * 0.7 - 0.4; this.hands.forEach((h, i) => { h.position.y = 3.2 + Math.sin(t * 3 + i * PI) * 1.6; h.rotation.z = Math.sin(t * 5 + i) * 0.3; });
      for (const j of this.jets) { j.t += dt; const u = j.t % 4.2; j.f.set(u < 1.8 ? Math.sin(u / 1.8 * PI) : 0); } tickFire(dt);
    }
    // the crater smokes all the time
    this.puffT -= dt; if (this.puffT < 0) { this.puffT = 0.22; const a = Math.random() * TAU; this.smoke.add(V(BOOM.x + Math.sin(a) * 7, BOOM.top - 2, BOOM.z + Math.cos(a) * 7), V(Math.sin(a) * 1.5 + 1.5, 7 + Math.random() * 3, Math.cos(a) * 1.5), 11, 8, 0.5, 0.25); } this.smoke.update(dt, 0.8);
    if (this.hot > 0) { this.hot = Math.max(0, this.hot - dt / 3.2); this.burst.set(this.hot > 0.05 ? Math.min(1, this.hot * 1.5) : 0); if (!this.hall.visible) tickFire(dt); }
    let n = 0; const one = V(1, 1, 1); for (const b of this.bombs) { if (!b.on) continue; b.v.y -= 20 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < BAY_Y) { b.on = false; if (b.p.distanceTo(cam) < 130) { b.p.y = BAY_Y; this.k.fx.splash(b.p, BAY_Y, 1.6); } continue; } this.bombM.setMatrixAt(n++, this.m.compose(b.p, this.q.setFromAxisAngle(one.clone().normalize(), t * 6 + b.v.x), V3.setScalar(1 + (n % 3) * 0.5))); } this.bombM.count = n; this.bombM.visible = n > 0; if (n) this.bombM.instanceMatrix.needsUpdate = true;
    // the bat on the tower
    const bt = this.T.bat.track, open = bt.hanging && bt.tip < 1.01 && bt.s < bt.at('pull') ? 1 : 0; this.spread += (open - this.spread) * Math.min(1, dt * 3); this.wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.y = -s * (0.6 - this.spread * 0.5 + Math.sin(t * 1.6) * 0.06); w.rotation.z = s * (Math.sin(t * (1.6 + this.spread * 5)) * (0.05 + this.spread * 0.14)); }); this.batHead.rotation.x = -0.05 - this.spread * 0.16;
    if (this.wet.visible) {
      const M = this.T.manta.track, a = M.at('roll'), d = M.s - a, u = d > -30 && d < 26 ? ss(d, -26, -3) * (1 - ss(d, 8, 26)) : 0, f = M.frame(a + 7), far = 27 - u * 19.5; if (u > 0.85 && this.snap <= 0) { this.snap = 1; if (M.kid) sfx('crash', { vol: 0.7, rate: 0.6 }); } if (!u) this.snap = 0;
      this.shark.position.set(f.p.x + far, f.p.y - 1 + Math.sin(t * 0.8) * 0.8, f.p.z + (1 - u) * Math.sin(t * 0.5) * 8); this.shark.rotation.set(Math.sin(t * 0.8 + 1) * 0.06, -PI / 2 + (1 - u) * Math.sin(t * 0.5 + 1.2) * 0.5, u * 0.3); this.tail.rotation.y = Math.sin(t * (3 + u * 9)) * (0.35 + u * 0.3);
    }
    this.skim(dt);
  }
  private spread = 0;
  /** a train that runs low over the water tears it open; one that dives in or bursts out throws up a wall of it */
  private skim(dt: number) {
    this.skimT -= dt; const S = this.k; for (const r of [this.T.manta, this.T.volcano, this.T.bat]) {
      const p = r.track.seat, w = r as TrackRide & { wetNow?: boolean }, g = bayAt(p.x, p.z), inn = p.y < BAY_Y; if (g == null || g > BAY_Y) { w.wetNow = inn; continue; }
      if (inn !== !!w.wetNow) { w.wetNow = inn; const at = V(p.x, BAY_Y, p.z); if (at.distanceTo(S.cam.camera.position) < 220) { S.fx.splash(at, BAY_Y, 3.4); S.sp.burst(at, 70, [0x9fe6ff, 0xffffff, 0x5cc4f5], 13, 0.34, -13); if (r.track.kid) S.cam.kick(0.4, 0.6); } }
      else if (!inn && p.y < BAY_Y + 7.5 && r.track.speed > 14 && this.skimT < 0 && p.distanceTo(S.cam.camera.position) < 120) { const f = r.track.pose(r.track.s - 2); for (const s of [-1, 1]) S.sp.burst(V(p.x + f.S.x * s * 1.6 - f.T.x * 2, BAY_Y + 0.2, p.z + f.S.z * s * 1.6 - f.T.z * 2), 5, [0xffffff, 0x9fe6ff], 6, 0.2, -11); }
    }
    if (this.skimT < 0) this.skimT = 0.05;
  }
}
