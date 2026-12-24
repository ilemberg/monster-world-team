// The night is full of light. Wherever the child goes something glows: mushrooms and bell
// flowers in the jungle, crystals in the snow, torches on the beach, neon cactuses in the desert,
// lanterns along the paths and on the lakes, fairy lights in the city's trees, neon round the
// roofs, searchlights and paper lanterns in the sky, fireflies, glow bugs to catch, and northern
// lights over the mountains. No real lamps are used (each one would slow the game down): the
// things shine by themselves, and the 10 nearest throw their colour on what stands around
// (`glow` in groundFx.ts). A jump at night sends a ring of light through everything that glows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SMALL } from '../engine/cull';
import { LAMPS, glow } from './groundFx';
import { grassy } from './groundDetail';
import { RUN_LEN, RUN_TOP, runAt } from './pisteLine';
import { atCave, DESERT, LAKES, PARTY, PARTY_ROAD, SKI_BASE, TRAIL_END, byWater, heightAt, inDesert, inWild, mountainness, onRanch, onRun, skiAt, skiNear, slopeAt, snowAt, trailAt, trailNear, wildWater } from './terrain';
import { OCEAN_Y, SEA, seaFloor } from './ocean';
import { BASE } from './spaceBase';
import { PIER } from './megaYacht';
import type { Sparkles } from '../fx/sparkles';

export type Glow = 'shroom' | 'bell' | 'crystal' | 'torch' | 'post' | 'lotus' | 'cactus' | 'shell' | 'stud' | 'bulb' | 'globe' | 'spiral' | 'palm' | 'anemone';
interface Kind { geo: THREE.BufferGeometry; max: number; /** drawn as the real thing this near */ r: number; /** its light on the ground: reach (0 none) and how high it sits */ reach: number; h: number; /** size of the dot it is from far away */ dot: number; im?: THREE.InstancedMesh; n: number }
interface Site { k: Glow; x: number; y: number; z: number; s: number; ry: number; c: number; /** how wide, for the fairy lights round a trunk */ wide?: number; rz?: number }
const CHUNK = 48, NEAR = 72, FAR = 260, DOTS = 2600;
const PINK = 0xff4fb0, BLUE = 0x3fa9ff, MINT = 0x3dffb0, VIOLET = 0xa26bff, GOLD = 0xffb52e, CYAN = 0x35e8ff, LIME = 0xa8ff3d, CORAL = 0xff6a4a;
const JUNGLE = [MINT, CYAN, PINK, VIOLET, LIME], ICE = [CYAN, BLUE, VIOLET, 0x8ffcff], HOT = [PINK, LIME, GOLD, CYAN, CORAL], SEAS = [CYAN, PINK, MINT, VIOLET, GOLD];
const hash = (a: number, b: number, c: number) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };

/** Small shapes with a colour and a glow on every point: glow 0 stays as painted, above that it takes the thing's own colour and shines. `move` 1 flickers like a flame, 2 bobs on the water, 3 sways. */
class Shape {
  private parts: THREE.BufferGeometry[] = [];
  add(g0: THREE.BufferGeometry, color: number, shine = 0, move = 0, m?: THREE.Matrix4) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (m) g.applyMatrix4(m);
    const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3), aG = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); aG[i * 2] = shine; aG[i * 2 + 1] = move; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aG', new THREE.BufferAttribute(aG, 2)); this.parts.push(g); return this;
  }
  ball(r: number, color: number, x: number, y: number, z: number, shine = 0, move = 0, sy = 1, seg = 9) { return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)).scale(1, sy, 1).translate(x, y, z), color, shine, move); }
  cyl(a: number, b: number, h: number, color: number, x: number, y: number, z: number, shine = 0, move = 0, seg = 7) { return this.add(new THREE.CylinderGeometry(a, b, h, seg).translate(x, y, z), color, shine, move); }
  geo() { return mergeGeometries(this.parts)!; }
}
function shapes(): Record<Glow, Kind> {
  const k = (geo: THREE.BufferGeometry, max: number, r: number, reach: number, h: number, dot: number): Kind => ({ geo, max, r, reach, h, dot, n: 0 });
  const shroom = new Shape(); // three mushrooms with bright caps, pale spots and a glowing underside
  for (const [x, z, h, r] of [[0, 0, 0.95, 0.42], [0.46, 0.2, 0.55, 0.27], [-0.32, 0.36, 0.38, 0.2]]) {
    shroom.cyl(r * 0.2, r * 0.3, h, 0xe9e2cf, x, h / 2, z).add(new THREE.SphereGeometry(r, 12, 6, 0, 6.2832, 0, 1.62).scale(1, 0.78, 1).translate(x, h - 0.03, z), 0xffffff, 0.8, 3).cyl(r * 0.96, r * 0.3, 0.05, 0xffffff, x, h - 0.05, z, 1.3, 3, 12);
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + x * 9, q = i % 2 ? 0.62 : 0.84; shroom.ball(r * 0.13, 0xfff6e0, x + Math.cos(a) * r * q, h - 0.03 + r * 0.78 * Math.sqrt(1 - q * q), z + Math.sin(a) * r * q, 0, 3, 1, 5); }
  }
  const bell = new Shape(); // a curled stem with three hanging bells
  for (let s = 0; s < 2; s++) {
    const a0 = s * 2.6, H = s ? 0.85 : 1.25, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, H * 1.25, 0), new THREE.Vector3(Math.cos(a0) * H * 0.62, H * 0.82, Math.sin(a0) * H * 0.62));
    bell.add(new THREE.TubeGeometry(c, 7, 0.028, 4), 0x2f8f4a);
    for (const u of [0.62, 0.8, 1]) { const p = c.getPoint(u); bell.add(new THREE.ConeGeometry(0.13, 0.22, 8, 1, true).translate(p.x, p.y - 0.13, p.z), 0xffffff, 0.9, 3).ball(0.05, 0xfff8d0, p.x, p.y - 0.24, p.z, 1.7, 3, 1, 5); }
    bell.add(new THREE.SphereGeometry(0.3, 7, 4).scale(1, 0.12, 0.42).rotateY(a0).translate(-Math.cos(a0) * 0.22, 0.07, Math.sin(a0) * 0.22), 0x2f8f4a);
  }
  const crystal = new Shape();
  for (const [x, z, h, r, l] of [[0, 0, 1.5, 0.24, 0.1], [0.34, 0.12, 0.95, 0.17, 0.5], [-0.3, 0.16, 0.8, 0.15, -0.45], [0.05, -0.32, 0.7, 0.14, 0.2], [-0.12, 0.36, 0.45, 0.1, -0.2]]) {
    const m = new THREE.Matrix4().makeRotationZ(-l).setPosition(x, -0.08, z); crystal.add(new THREE.CylinderGeometry(r * 0.8, r * 0.62, h, 6).translate(0, h / 2, 0), 0xdffcff, 0.55, 0, m).add(new THREE.ConeGeometry(r * 0.8, h * 0.34, 6).translate(0, h * 1.17, 0), 0xffffff, 0.95, 0, m);
  }
  const torch = new Shape().cyl(0.06, 0.08, 1.9, 0x8a5a33, 0, 0.95, 0).cyl(0.17, 0.08, 0.36, 0x5e3c22, 0, 1.98, 0).cyl(0.19, 0.19, 0.06, 0xd8b06a, 0, 2.12, 0);
  torch.add(new THREE.ConeGeometry(0.15, 0.62, 7).translate(0, 2.44, 0), 0xffffff, 1.5, 1).add(new THREE.ConeGeometry(0.08, 0.36, 6).translate(0.05, 2.33, 0.06), 0xfff2b0, 2, 1);
  const post = new Shape().cyl(0.05, 0.08, 2.1, 0x3a4668, 0, 1.05, 0).cyl(0.16, 0.2, 0.12, 0x3a4668, 0, 0.06, 0).cyl(0.13, 0.17, 0.08, 0x3a4668, 0, 2.12, 0).ball(0.23, 0xffffff, 0, 2.34, 0, 1.15, 0, 1, 12).cyl(0.03, 0.17, 0.12, 0x3a4668, 0, 2.6, 0);
  const lotus = new Shape().add(new THREE.CylinderGeometry(0.62, 0.55, 0.06, 12).translate(0, 0.03, 0), 0x2f8f4a, 0, 2).ball(0.13, 0xfff2c0, 0, 0.24, 0, 1.8, 2, 1.3);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) lotus.add(new THREE.ConeGeometry(0.13, 0.46 - r * 0.08, 4).scale(1, 1, 0.35).translate(0, 0.2, 0), 0xffffff, 0.75, 2, new THREE.Matrix4().makeRotationY((i + r * 0.5) * 0.8976).multiply(new THREE.Matrix4().makeRotationX(0.95 - r * 0.5)).multiply(new THREE.Matrix4().makeTranslation(0, 0.06, 0)));
  const cactus = new Shape(); // a green cactus with neon tubes down its ribs
  { const limb = (r: number, h: number, x: number, y: number) => { cactus.add(new THREE.CapsuleGeometry(r, h, 3, 9).translate(x, y + h / 2, 0), 0x2f8c52); for (let i = 0; i < 6; i++) { const a = i * 1.0472; cactus.add(new THREE.CapsuleGeometry(0.022, h, 1, 4).translate(x + Math.cos(a) * r, y + h / 2, Math.sin(a) * r), 0xffffff, 1.5); } };
    limb(0.26, 1.7, 0, 0.1); limb(0.16, 0.55, 0.62, 1.0); limb(0.15, 0.42, -0.56, 0.72);
    for (const [x, y, w] of [[0.4, 1.02, 0.5], [-0.36, 0.76, 0.44]]) cactus.add(new THREE.CapsuleGeometry(0.13, w, 2, 7).rotateZ(1.571).translate(x, y, 0), 0x2f8c52);
    for (let i = 0; i < 5; i++) cactus.add(new THREE.SphereGeometry(0.1, 5, 3).scale(1, 0.4, 0.6).translate(0.13, 0, 0).rotateY(i * 1.2566).translate(0, 2.08, 0), 0xffffff, 1.1); }
  const shell = new Shape(); // a starfish that glows
  for (let i = 0; i < 5; i++) shell.add(new THREE.ConeGeometry(0.1, 0.36, 5).scale(1, 1, 0.45).rotateX(-1.5708).translate(0, 0.04, -0.18).rotateY(i * 1.2566), 0xffffff, 0.75); shell.ball(0.12, 0xffffff, 0, 0.05, 0, 1.0, 0, 0.5, 7);
  const spiral = new Shape(); for (let i = 0; i < 26; i++) { const u = i / 26, a = u * 6.2832 * 4; spiral.ball(0.1, 0xffffff, Math.cos(a), u, Math.sin(a), 1.6, 0, 0.17, 5); }
  const palm = new Shape(); for (let i = 0; i < 44; i++) { const u = i / 44, a = u * 6.2832 * 7, y = 0.3 + u * 5, x = y < 2.2 ? (y / 2.2) * 0.25 : 0.25 + ((y - 2.2) / 2.4) * 0.5, q = 0.43 - u * 0.11; palm.ball(0.05, 0xffffff, x + Math.cos(a) * q, y, Math.sin(a) * q, 1.6, 0, 1, 5); }
  const anemone = new Shape().cyl(0.16, 0.24, 0.24, 0x7a4a9a, 0, 0.12, 0); for (let i = 0; i < 9; i++) { const a = i * 0.698, l = 0.32 + (i % 3) * 0.1; anemone.add(new THREE.CylinderGeometry(0.022, 0.035, l, 4).translate(0, l / 2, 0), 0xffffff, 0.8, 3, new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationX(0.42)).setPosition(Math.sin(a) * 0.1, 0.2, Math.cos(a) * 0.1)).ball(0.05, 0xffffff, Math.sin(a) * (0.1 + l * 0.41), 0.2 + l * 0.91, Math.cos(a) * (0.1 + l * 0.41), 1.7, 3, 1, 5); }
  return {
    shroom: k(shroom.geo(), 230, 62, 5.5, 1.1, 0.9), bell: k(bell.geo(), 150, 56, 4, 1.0, 0.6), crystal: k(crystal.geo(), 170, 72, 6.5, 0.9, 1.1), torch: k(torch.geo(), 60, 90, 8.5, 2.4, 1.2), post: k(post.geo(), 90, 95, 9, 2.3, 1.1),
    lotus: k(lotus.geo(), 60, 80, 4.5, 0.6, 0.8), cactus: k(cactus.geo(), 120, 80, 6, 1.2, 1.3), shell: k(shell.geo(), 120, 45, 2.4, 0.4, 0.4), stud: k(new Shape().ball(0.13, 0xffffff, 0, 0.08, 0, 1.6, 0, 0.8, 7).geo(), 260, 90, 0, 0, 0.45),
    bulb: k(new Shape().ball(0.085, 0xffffff, 0, 0, 0, 1.7, 0, 1.15, 6).geo(), 420, 80, 0, 0, 0.35), globe: k(new Shape().ball(0.45, 0xffffff, 0, 0, 0, 1.1, 0, 1, 14).geo(), 90, 90, 9.5, 0, 0.9), spiral: k(spiral.geo(), 90, 90, 5.5, 1.8, 1.0), palm: k(palm.geo(), 60, 90, 6, 2.4, 1.2),
    anemone: k(anemone.geo(), 130, 46, 4.5, 0.6, 0),
  };
}

export interface NightWorld {
  S: any; sp: Sparkles; train: { trim: THREE.MeshStandardMaterial }; deck: { x0: number; x1: number; z0: number; z1: number; y: number };
  /** a glow bug was caught: how many of this set of 8 */ onBug: (n: number, at: THREE.Vector3) => void;
}
interface Bug { p: THREE.Vector3; home: THREE.Vector3; ph: number; c: number; gone: number }

export class NightGlow {
  readonly group = new THREE.Group(); private kinds = shapes(); private chunks = new Map<string, Site[]>(); private fixed = new Map<string, Site[]>(); private want: [number, number][] = []; private near: Site[] = [];
  private u = { uN: { value: 0 }, uT: { value: 0 }, uKid: { value: new THREE.Vector3() }, uWave: { value: new THREE.Vector4(0, 0, 99, 0) } };
  private dots: THREE.Points; private flies: THREE.Points; private beams: THREE.InstancedMesh; private lanterns: THREE.InstancedMesh; private star: THREE.Mesh; private bugs: Bug[] = []; private bugM: THREE.InstancedMesh; private caught = 0;
  private cx = 1e9; private cz = 1e9; private stale = 0; private air = 0; private starT = 4; private starAt = new THREE.Vector3(); private starV = new THREE.Vector3(); private wild = 0; private lampAt = new THREE.Vector3(1e9, 0, 0);
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color();
  private spots: { x: number; y: number; z: number; c: number; h: number; v: number; tilt: number; r: number }[];

  constructor(scene: THREE.Scene, private w: NightWorld) {
    this.group.name = 'night'; scene.add(this.group);
    const mat = this.material();
    for (const k of Object.keys(this.kinds) as Glow[]) { const K = this.kinds[k]; K.im = this.inst(K.geo, mat, K.max); K.im.name = 'glow-' + k; }
    this.places(mat);
    // every light has a soft shine round it, and from far away that is all you see of it
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DOTS * 3), 3)); dg.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(DOTS * 4), 4)); dg.setDrawRange(0, 0);
    this.dots = this.points(dg, 'attribute vec4 aC;', `p = position; float d = length(p - cameraPosition); vC = aC.rgb * uN * (0.3 + 0.7 * smoothstep(${(NEAR * 0.35).toFixed(1)}, ${(NEAR * 0.8).toFixed(1)}, d)) * smoothstep(1.5, 5.0, d) * exp(-d * 0.0028); vC *= 0.8 + 0.2 * sin(uT * 1.7 + p.x * 3.1 + p.z); vC += rainbow(p.xz) * uN; size = clamp(aC.a * 1500.0 / d, 2.4, 150.0);`);
    // fireflies all round the child, wherever it is green
    const N = 170, fg = new THREE.BufferGeometry(), a = new Float32Array(N * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random(); fg.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.flies = this.points(fg, 'uniform float uY;', `vec3 b = vec3(56.0, 5.5, 56.0); p = position * b + vec3(sin(uT * 0.31 + position.y * 40.0) * 2.6, sin(uT * 0.5 + position.x * 50.0) * 0.7, cos(uT * 0.27 + position.x * 40.0) * 2.6);
      p.xz = uKid.xz + mod(p.xz - uKid.xz, b.xz) - b.xz * 0.5; p.y += uY + 0.2; float d = length(p - cameraPosition); float on = smoothstep(0.1, 0.9, sin(uT * (0.7 + position.z) + position.x * 60.0) * 0.5 + 0.5);
      vC = mix(vec3(0.75, 1.0, 0.25), vec3(1.0, 0.8, 0.25), position.z) * on * uN * 1.5 * smoothstep(28.0, 20.0, length(p.xz - uKid.xz)); size = clamp(110.0 / d, 2.0, 18.0);`, { uY: { value: 0 } });
    // big glow bugs to catch
    const bug = new Shape().ball(0.13, 0xffffff, 0, 0, 0, 1.8, 0, 0.9, 9).ball(0.09, 0x2a2440, 0, 0.02, 0.15, 0, 0, 1, 8).ball(0.035, 0xffffff, 0.045, 0.06, 0.22, 0.4, 0, 1, 5).ball(0.035, 0xffffff, -0.045, 0.06, 0.22, 0.4, 0, 1, 5);
    for (const s of [-1, 1]) bug.add(new THREE.SphereGeometry(0.16, 7, 4).scale(1, 0.1, 0.55).rotateZ(s * 0.5).translate(s * 0.17, 0.12, -0.02), 0xcfe6ff, 0.5, 1);
    this.bugM = this.inst(bug.geo(), mat, 6); for (let i = 0; i < 6; i++) this.bugs.push({ p: new THREE.Vector3(0, -99, 0), home: new THREE.Vector3(1e6, 0, 0), ph: i * 1.7, c: [LIME, CYAN, PINK, GOLD, VIOLET, MINT][i], gone: i * 0.6 });
    // paper lanterns drifting up into the sky
    const lan = new Shape().add(new THREE.CylinderGeometry(0.62, 0.46, 1.1, 10, 1, true), 0xffffff, 0.75).add(new THREE.SphereGeometry(0.62, 10, 4, 0, 6.2832, 0, 1.5708).scale(1, 0.35, 1).translate(0, 0.55, 0), 0xffffff, 0.6).cyl(0.46, 0.46, 0.05, 0x8a5a33, 0, -0.55, 0).ball(0.13, 0xfff2b0, 0, -0.42, 0, 2, 0, 1.3, 6);
    this.lanterns = this.inst(lan.geo(), mat, 34); for (let i = 0; i < 34; i++) this.lanterns.setColorAt(i, this.c.set([GOLD, 0xff8a3c, PINK, GOLD, 0xffd36a, CORAL][i % 6]));
    // searchlights: one or two over every big place, so you always see where to go
    const Y = 0.4, B = (x: number, z: number, c: number, h = 230, y = Y, v = 0.12, tilt = 0.2, r = 1) => ({ x, y, z, c, h, v, tilt, r });
    this.spots = [B(-17, -17, PINK), B(17, -17, CYAN, 230, Y, -0.1), B(322, -110, 0xdfe9ff, 200, 14, 0.7, 0.75), B(BASE.x0 + 12, BASE.z0 + 10, MINT, 260, 11, 0.21, 0.3), B(480, 186, MINT, 260, 11, -0.17, 0.34), B(RUN_TOP.x - 10, RUN_TOP.z - 4, CYAN, 260, RUN_TOP.y + 0.5, 0.15, 0.26), B(SKI_BASE.x - 14, SKI_BASE.z + 12, BLUE, 220, SKI_BASE.y, -0.12), B(PARTY.x - 34, PARTY.z - 26, VIOLET, 280, Y, 0.3, 0.32), B(PARTY.x + 34, PARTY.z - 26, PINK, 280, Y, -0.34, 0.32), B(28, 408, GOLD, 220, Y, 0.1), B(-610, 300, LIME, 240, heightAt(-610, 300), 0.11), B(-470, 474, MINT, 200, heightAt(-470, 474), -0.13)];
    const cone = new THREE.CylinderGeometry(8, 0.5, 1, 20, 1, true).translate(0, 0.5, 0);
    this.beams = new THREE.InstancedMesh(cone, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { uN: this.u.uN },
      vertexShader: 'varying float vH; varying float vE; varying vec3 vC; void main() { vH = position.y; vC = instanceColor; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(instanceMatrix) * vec3(normal.x, 0.0, normal.z)); vE = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float uN; varying float vH; varying float vE; varying vec3 vC; void main() { gl_FragColor = vec4(vC * pow(1.0 - vH, 1.5) * smoothstep(0.0, 0.03, vH) * vE * vE * 0.34 * uN, 1.0); }' }), this.spots.length);
    this.spots.forEach((s, i) => this.beams.setColorAt(i, this.c.set(s.c))); this.beams.frustumCulled = false; this.beams.renderOrder = 4; this.group.add(this.beams);
    // a shooting star
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.03, 0, 1, 0.03, 0, 1], 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0, 1.6, 1.7, 2, 1.6, 1.7, 2], 3));
    this.star = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); this.star.visible = false; this.star.frustumCulled = false; this.group.add(this.star);
    // the sky train's line is a glowing ribbon, its light runs right across the world
    w.train.trim.emissive.set(0x2f7dff); w.S.nightMats.push([w.train.trim, 1.5]);
  }

  private inst(g: THREE.BufferGeometry, m: THREE.Material, n: number) { const im = new THREE.InstancedMesh(g, m, n); im.setColorAt(0, this.c.set(0xffffff)); im.count = 0; im.frustumCulled = false; im.layers.set(SMALL); im.userData.detail = true; im.userData.noCollide = true; this.group.add(im); return im; }
  private rainbow = 'vec3 rainbow(vec2 p) { float d = length(p - uWave.xy), r = uWave.z * 17.0; float w = exp(-pow((d - r) / 3.2, 2.0)) * max(0.0, 1.0 - uWave.z / 2.6); return w * 2.4 * (0.55 + 0.45 * cos(6.2832 * (d * 0.045 + uWave.w + vec3(0.0, 0.33, 0.67)))); }\n';
  private material() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = 'attribute vec2 aG; uniform float uN, uT; uniform vec3 uKid; uniform vec4 uWave; varying vec3 vGlow;\n' + this.rainbow + sh.vertexShader
        .replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = aG.x > 0.01 ? vColor.rgb : color.rgb;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
          { vec3 ip = instanceMatrix[3].xyz; float ph = ip.x * 1.3 + ip.z * 2.1, close = smoothstep(3.4, 0.6, distance(ip, uKid)); vec3 rb = rainbow(ip.xz); float hit = max(rb.r, max(rb.g, rb.b));
            if (aG.y > 0.5 && aG.y < 1.5) { transformed.y += (transformed.y - 2.13) * 0.22 * sin(uT * 13.0 + ph + transformed.x * 9.0); transformed = mix(vec3(0.0, 2.1, 0.0), transformed, smoothstep(0.05, 0.3, uN)); }
            else if (aG.y > 2.5) transformed.xz += vec2(sin(uT * 1.3 + ph), cos(uT * 1.1 + ph)) * 0.05 * transformed.y;
            else if (aG.y > 1.5) transformed.y += sin(uT * 1.4 + ph) * 0.045;
            if (aG.y > 2.5) transformed *= 1.0 + 0.16 * close + 0.12 * min(1.0, hit);
            vGlow = instanceColor * color.rgb * aG.x * (uN * (0.86 + 0.2 * sin(uT * 1.6 + ph)) * (1.0 + 0.8 * close)) + rb * aG.x * max(uN, 0.25); }
          #else
          vGlow = vec3(0.0);
          #endif`);
      sh.fragmentShader = 'varying vec3 vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vGlow * 1.25;');
    };
    m.customProgramCacheKey = () => 'night-glow'; return m;
  }
  private points(g: THREE.BufferGeometry, head: string, body: string, extra: Record<string, THREE.IUniform> = {}) {
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { ...this.u, ...extra },
      vertexShader: `uniform float uN, uT; uniform vec3 uKid; uniform vec4 uWave; varying vec3 vC; varying float vK; ${head}\n${this.rainbow} void main() { vec3 p; float size; ${body} gl_PointSize = size; vK = smoothstep(30.0, 14.0, size); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); if (max(vC.r, max(vC.g, vC.b)) < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: 'varying vec3 vC; varying float vK; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - d); gl_FragColor = vec4(vC * (a * a * 0.8 + vK * smoothstep(0.35, 0.1, d)), 1.0); }' }));
    p.frustumCulled = false; p.layers.set(SMALL); p.renderOrder = 5; p.userData.noCollide = true; this.group.add(p); return p;
  }

  // ---------- where the lights are ----------
  /** One light that always stands in the same place. */
  put(k: Glow, x: number, y: number, z: number, c: number, s = 1, ry = 0, o: Partial<Site> = {}) {
    const key = Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK); let l = this.fixed.get(key); if (!l) this.fixed.set(key, (l = [])); l.push({ k, x, y, z, s, ry, c, ...o });
  }
  /** Bulbs on a hanging wire between two points. */
  string(a: THREE.Vector3, b: THREE.Vector3, sag = 0.7, every = 1.1, cols = [GOLD, PINK, CYAN, LIME]) {
    const n = Math.max(3, Math.round(a.distanceTo(b) / every)); for (let i = 0; i <= n; i++) { const u = i / n, p = a.clone().lerp(b, u); this.put('bulb', p.x, p.y - Math.sin(u * Math.PI) * sag, p.z, cols[i % cols.length]); }
    this.wires.push([a, b, sag]);
  }
  private wires: [THREE.Vector3, THREE.Vector3, number][] = [];
  private places(mat: THREE.Material) {
    const S = this.w.S, put = this.put.bind(this);
    // the city: a band of neon round two roofs in three, fairy lights round the palms and the park's trees
    const tubes = this.inst(new Shape().add(new THREE.BoxGeometry(1, 0.13, 0.13), 0xffffff, 1.5).geo(), mat, S.buildings.length * 4);
    S.buildings.forEach((b: any, i: number) => {
      if (i % 3 === 2) return; const c = [PINK, CYAN, VIOLET, GOLD, MINT, CORAL, BLUE][(i * 5) % 7], y = b.H + 0.42, X = (b.x0 + b.x1) / 2, Z = (b.z0 + b.z1) / 2, W = b.x1 - b.x0 + 0.86, D = b.z1 - b.z0 + 0.86;
      for (const [x, z, long, ry] of [[X, b.z0 - 0.42, W, 0], [X, b.z1 + 0.42, W, 0], [b.x0 - 0.42, Z, D, Math.PI / 2], [b.x1 + 0.42, Z, D, Math.PI / 2]]) { tubes.setMatrixAt(tubes.count, this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(0, ry, 0)), this.s.set(long, 1, 1))); tubes.setColorAt(tubes.count++, this.c.set(c)); }
    });
    (S.palmSpots as any[]).forEach((p, i) => put('palm', p.x, 0, p.z, [GOLD, PINK, CYAN, LIME, 0xffd08a][i % 5], p.s, p.ry, { rz: p.rz }));
    let t = 0; for (const l of S.treeSpots.values()) for (const p of l) if (t++ % 2 === 0 && Math.abs(p.x) < 230 && Math.abs(p.z) < 230) put('spiral', p.x, (p.y ?? 0) + 0.15, p.z, [MINT, PINK, GOLD, VIOLET, CYAN][t % 5], 2.2 * p.s, t, { wide: 0.42 });
    // the beach: torches along the sand, lanterns and bulbs down both docks
    for (let x = -96; x < 700; x += 15) { const z = SEA.z0 + 9 + Math.sin(x * 0.21) * 4, y = seaFloor(x, z); if (y == null || y < -0.7 || Math.abs(x - 40) < 6 || Math.abs(x - PIER.x) < 6) continue; put('torch', x, y - 0.1, z, 0xff8a2a, 1.05); }
    for (const D of [this.w.deck, { x0: PIER.x - PIER.half, x1: PIER.x + PIER.half, z0: PIER.z0, z1: PIER.z1, y: PIER.y }]) {
      const tops: THREE.Vector3[][] = [[], []];
      for (let z = D.z0 + 2; z < D.z1; z += 13) [D.x0 + 0.12, D.x1 - 0.12].forEach((x, i) => { put('post', x, D.y, z, i ? 0xffd9a0 : 0xffc070, 0.95); tops[i].push(new THREE.Vector3(x, D.y + 2.25, z)); });
      for (const l of tops) for (let i = 1; i < l.length; i++) this.string(l[i - 1], l[i], 0.55, 1.3);
    }
    // the space base's fence, the airport's taxi ways and the front of its terminal
    for (let x = BASE.x0 + 2; x < BASE.x1; x += 10) for (const z of [BASE.z0 + 1.5, BASE.z1 - 1.5]) put('stud', x, 0.05, z, MINT, 1.5);
    for (let z = -430; z < -80; z += 12) for (const x of [421, 446]) put('stud', x, 0.0, z, BLUE, 1.4);
    for (let z = -204; z < -22; z += 14) for (const s of [-1, 1]) put('post', 290 + s * 8.6, -0.1, z, s > 0 ? 0x8fd0ff : 0xffc070);
    { const v = (x: number, z: number, y = 8.9) => new THREE.Vector3(x, y, z), X = 318, Z = -214; for (let k = 0; k < 8; k++) { const z = Z - 34 + k * 8.5; this.string(v(X - 13.2, z), v(X + 13.2, z + 8.5), 1.6, 1.5); }
      for (const s of [-1, 1]) this.string(v(X + s * 15, Z - 37, 9.0), v(X + s * 15, Z + 37, 9.0), 0, 1.6, [PINK, CYAN, GOLD]);
      put('stud', 300, 26.8, -300, 0xff4040, 5); }
    // the way to the desert, the mission trail, the ski run and its lift
    for (let z = PARTY_ROAD.z0; z > PARTY_ROAD.z1; z -= 13) for (const s of [-1, 1]) put('post', PARTY_ROAD.x + s * 7, heightAt(PARTY_ROAD.x + s * 7, z) - 0.05, z, s > 0 ? PINK : VIOLET);
    for (let s = 6, i = 0; s < TRAIL_END - 4; s += 13, i++) { const p = trailAt(s), e = i % 2 ? 2.6 : -2.6, x = p.x + Math.cos(p.dir) * e, z = p.z - Math.sin(p.dir) * e; put('post', x, heightAt(x, z) - 0.06, z, 0xffb060, 0.8); }
    { const a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 1; i < 44; i++) { const u = i / 45; skiAt(u, a); skiAt(u + 0.01, b); const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; for (const s of [-1, 1]) { const x = a.x - (dz / l) * s * 9.4, z = a.z + (dx / l) * s * 9.4; if (i % 3 === 0) put('post', x, heightAt(x, z) - 0.05, z, s > 0 ? CYAN : PINK); else put('stud', x, heightAt(x, z), z, s > 0 ? CYAN : PINK, 1.6); } } }
    { const c = (e: number) => (e > 0 ? CYAN : PINK); for (let s = 18, i = 0; s < RUN_LEN - 8; s += 9, i++) for (const e of [-1, 1]) { const { p } = runAt(s, e * 10.7); if (i % 3 === 0) put('post', p.x, p.y - 0.1, p.z, c(e)); else put('stud', p.x, p.y, p.z, c(e), 1.6); } }
    // lotus lights on the lakes
    for (const l of LAKES) { const n = Math.round(l.r / 2.6); for (let i = 0; i < n; i++) { const a = i * 2.4, r = l.r * (0.42 + 0.46 * hash(i, l.x, 3)); put('lotus', l.x + Math.cos(a) * r, l.y + 0.03, l.z + Math.sin(a) * r, [PINK, GOLD, CYAN, VIOLET][i % 4], 0.8 + hash(i, l.z, 1) * 0.5, a); } }
    { const pos: number[] = []; for (const [a, b, sag] of this.wires) { let was: THREE.Vector3 | null = null; for (let i = 0; i <= 8; i++) { const p = a.clone().lerp(b, i / 8); p.y -= Math.sin((i / 8) * Math.PI) * sag - 0.08; if (was) pos.push(was.x, was.y, was.z, p.x, p.y, p.z); was = p; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a2f45 })); l.layers.set(SMALL); this.group.add(l); }
  }
  /** What grows here: worked out once for every square of 48 m. */
  private grow(cx: number, cz: number) {
    const out: Site[] = [...(this.fixed.get(cx + ',' + cz) ?? [])], C = 6;
    for (let i = 0; i < CHUNK / C; i++) for (let j = 0; j < CHUNK / C; j++) {
      const gi = cx * (CHUNK / C) + i, gj = cz * (CHUNK / C) + j, h = hash(gi, gj, 1), x = (gi + 0.15 + hash(gi, gj, 2) * 0.7) * C, z = (gj + 0.15 + hash(gi, gj, 3) * 0.7) * C, v = hash(gi, gj, 4), ry = hash(gi, gj, 5) * 6.28;
      // they grow in patches: glades full of light, with dark woods between
      const patch = Math.sin(x * 0.031 + Math.sin(z * 0.017) * 2) * Math.sin(z * 0.029 + 1.3) * 0.5 + 0.5, near = <T,>(l: T[]) => l[Math.floor((Math.sin(x * 0.02) * Math.cos(z * 0.023) * 0.5 + 0.5) * l.length * 0.999 + v * 1.4) % l.length];
      if (atCave(x, z, 1) || onRun(x, z, 14)) continue; // the stone terrace before the caves, the ski run
      const f = seaFloor(x, z);
      if (f != null) { if (f > OCEAN_Y + 0.12) { if (h < 0.16) out.push({ k: 'shell', x, y: f + 0.02, z, s: 0.8 + v * 0.6, ry, c: near(SEAS) }); } else if (f < -3.2 && f > -30 && h < 0.2) out.push({ k: 'anemone', x, y: f - 0.03, z, s: 0.9 + v * 1.1, ry, c: near(SEAS) }); continue; }
      if (inDesert(x, z)) { if (h < 0.1 && Math.hypot(x - PARTY.x, z - PARTY.z) > 72 && Math.abs(x - PARTY_ROAD.x) > 11 && wildWater(x, z) == null && !byWater(x, z) && x > DESERT.x0 + 20 && x < DESERT.x1 - 20) out.push({ k: 'cactus', x, y: heightAt(x, z) - 0.05, z, s: 0.8 + v * 0.8, ry, c: near(HOT) }); continue; }
      const wet = inWild(x, z) && byWater(x, z);
      if (inWild(x, z) && wildWater(x, z) == null && mountainness(x, z) > 0.25) {
        if (h < 0.22 && (skiNear(x, z)?.d ?? 99) > 11 && (x > -700 && x < -540 && z > -680 && z < -280 ? trailNear(x, z).d > 4 : true) && snowAt(x, z) > 0.35 && slopeAt(x, z) < 0.9) { out.push({ k: 'crystal', x, y: heightAt(x, z), z, s: 0.7 + v * v * 1.5, ry, c: near(ICE) }); continue; }
      }
      if (h < 0.08 + patch * patch * 0.5 + (wet ? 0.18 : 0) && grassy(x, z) && !onRanch(x, z)) out.push({ k: v < 0.62 ? 'shroom' : 'bell', x, y: heightAt(x, z) - 0.03, z, s: v < 0.62 ? 0.65 + hash(gi, gj, 6) * 1.15 : 0.8 + hash(gi, gj, 6) * 0.6, ry, c: near(JUNGLE) });
    }
    return out;
  }

  // ---------- every frame ----------
  /** A ring of rainbow light rolls away from here through everything that glows. */
  wave(x: number, z: number) { if (this.u.uWave.value.z < 0.7) return; this.u.uWave.value.set(x, z, 0, Math.random()); }

  update(dt: number, at: THREE.Vector3, cam: THREE.Camera, o: { night: number; foot: boolean; grounded: boolean; under: boolean }) {
    const u = this.u, n = THREE.MathUtils.smoothstep(o.night, 0.25, 0.85), t = (u.uT.value += dt), dark = n > 0.01; u.uN.value = n; u.uKid.value.copy(at); u.uWave.value.z += dt;
    // jump: a wave of light when the feet come down again
    if (!o.foot) this.air = 0; else if (o.grounded) { if (this.air > 0.25 && n > 0.3) this.wave(at.x, at.z); this.air = 0; } else this.air += dt;
    // new squares, a few at a time
    const cx = Math.floor(at.x / CHUNK), cz = Math.floor(at.z / CHUNK), R = Math.ceil(FAR / CHUNK);
    if (Math.abs(at.x - this.cx) + Math.abs(at.z - this.cz) > 7) {
      this.cx = at.x; this.cz = at.z; this.want = []; if (this.chunks.size > 900) this.chunks.clear();
      for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (Math.hypot(i, j) <= R && !this.chunks.has(cx + i + ',' + (cz + j)) && (dark || Math.hypot(i, j) < 2.5)) this.want.push([cx + i, cz + j]);
      this.want.sort((a, b) => Math.hypot(b[0] - cx, b[1] - cz) - Math.hypot(a[0] - cx, a[1] - cz)); this.stale = 0.001;
    }
    for (let i = 0; i < 2 && this.want.length; i++) { const [a, b] = this.want.pop()!; this.chunks.set(a + ',' + b, this.grow(a, b)); if (!this.stale) this.stale = 0.4; }
    if (this.stale) { this.stale -= dt; if (this.stale <= 0) { this.stale = 0; this.fill(at, cx, cz, R); this.lampAt.x = 1e9; } }
    this.dots.visible = dark && !o.under; this.beams.visible = dark; this.lamps(at, n);
    this.wild += ((o.under || Math.abs(at.x) < 236 && Math.abs(at.z) < 236 && !(Math.abs(at.x) < 50 && at.z > 88 && at.z < 134) || inDesert(at.x, at.z) || seaFloor(at.x, at.z) != null || (inWild(at.x, at.z) && snowAt(at.x, at.z) > 0.5) ? 0 : 1) - this.wild) * Math.min(1, dt * 0.8);
    this.flies.visible = dark && this.wild > 0.05; const fu = (this.flies.material as THREE.ShaderMaterial).uniforms; fu.uY.value += (at.y - fu.uY.value) * Math.min(1, dt * 2); this.flies.geometry.setDrawRange(0, Math.round(170 * this.wild));
    this.w.S.aurora = 0.45 + 0.75 * (inWild(at.x, at.z) ? mountainness(at.x, at.z) : 0);
    if (dark) this.spots.forEach((s, i) => { const a = t * s.v + i, k = s.tilt * (0.6 + 0.4 * Math.sin(t * s.v * 0.7 + i * 2)); this.beams.setMatrixAt(i, this.m.compose(this.p.set(s.x, s.y, s.z), this.q.setFromEuler(this.e.set(Math.cos(a) * k, 0, Math.sin(a) * k)), this.s.set(s.r, s.h, s.r))); }), (this.beams.count = this.spots.length), (this.beams.instanceMatrix.needsUpdate = true);
    this.sky(dt, t, at, cam, n, o.under); this.catch(dt, t, at, n, o);
  }
  private fill(at: THREE.Vector3, cx: number, cz: number, R: number) {
    for (const K of Object.values(this.kinds)) K.n = 0; this.near = []; const P = this.dots.geometry.attributes.position as THREE.BufferAttribute, C = this.dots.geometry.attributes.aC as THREE.BufferAttribute; let d = 0;
    // nearest squares first, so what is close never has to wait for a free place
    const order: [number, number][] = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (Math.hypot(i, j) <= R) order.push([i, j]); order.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    for (const [i, j] of order) for (const s of this.chunks.get(cx + i + ',' + (cz + j)) ?? []) {
      const K = this.kinds[s.k], r = Math.hypot(s.x - at.x, s.z - at.z); this.c.set(s.c);
      if (r < K.r && K.n < K.max) { const w = s.k === 'spiral' ? s.wide! : s.s; K.im!.setMatrixAt(K.n, this.m.compose(this.p.set(s.x, s.y, s.z), this.q.setFromEuler(this.e.set(0, s.ry, s.rz ?? 0)), this.s.set(w, s.s, w))); K.im!.setColorAt(K.n++, this.c); }
      if (r < 60 && K.reach) this.near.push(s);
      if (K.dot && d < DOTS) { P.setXYZ(d, s.x, s.y + K.h * s.s, s.z); C.setXYZW(d++, this.c.r, this.c.g, this.c.b, K.dot * (s.k === 'spiral' ? 1 : s.s) * 0.4); }
    }
    for (const K of Object.values(this.kinds)) { K.im!.count = K.n; K.im!.visible = K.n > 0; K.im!.instanceMatrix.needsUpdate = true; if (K.im!.instanceColor) K.im!.instanceColor.needsUpdate = true; }
    P.needsUpdate = C.needsUpdate = true; this.dots.geometry.setDrawRange(0, d);
  }
  /** The nearest lights shine on the ground; the farthest of them fade so none ever pops in. */
  /** a lamp the child has with them: it shines also when nothing else does */ own: THREE.Vector3 | null = null; /** the colour of its light */ ownC: [number, number, number] = [1, 0.8, 0.46]; private lampN = 1;
  private lamps(at: THREE.Vector3, n: number) {
    const own = this.own; glow.k.value = own ? 1 : n; if (own) { const A = glow.at.value, o = (LAMPS - 1) * 8; A[o] = own.x; A[o + 1] = own.y; A[o + 2] = own.z; A[o + 3] = 11; A[o + 4] = this.ownC[0]; A[o + 5] = this.ownC[1]; A[o + 6] = this.ownC[2]; if (n < 0.01) glow.all.value.set(at.x, at.y, at.z, 40); }
    if (own ? n === this.lampN && at.distanceToSquared(this.lampAt) < 0.5 : this.lampN === 1 && (n < 0.01 || at.distanceToSquared(this.lampAt) < 0.5)) return; this.lampAt.copy(at); this.lampN = own ? n : 1; const N = own ? LAMPS - 1 : LAMPS, dim = own ? n : 1;
    const l = this.near.map((s) => ({ s, d: Math.hypot(s.x - at.x, s.z - at.z, (s.y - at.y) * 0.7) - this.kinds[s.k].reach * 0.5 })).sort((a, b) => a.d - b.d), end = Math.min(34, l[N]?.d ?? 34), A = glow.at.value; glow.all.value.set(at.x, at.y, at.z, end + 12);
    for (let i = 0; i < N; i++) { const q = l[i], o = i * 8; if (!q) { A[o + 3] = 0.001; A[o + 4] = A[o + 5] = A[o + 6] = 0; A[o] = 1e6; continue; }
      const K = this.kinds[q.s.k], k = THREE.MathUtils.clamp((end - q.d) / 7, 0, 1) * 1.25 * dim, z = q.s.k === 'spiral' ? 1 : q.s.s; this.c.set(q.s.c);
      A[o] = q.s.x; A[o + 1] = q.s.y + K.h * z; A[o + 2] = q.s.z; A[o + 3] = K.reach * (0.6 + z * 0.4); A[o + 4] = this.c.r * k; A[o + 5] = this.c.g * k; A[o + 6] = this.c.b * k; }
  }
  private sky(dt: number, t: number, at: THREE.Vector3, cam: THREE.Camera, n: number, under: boolean) {
    const L = this.lanterns; L.visible = n > 0.05 && !under;
    if (L.visible) { const W = 300, mod = (a: number, b: number) => ((a % b) + b) % b; for (let i = 0; i < 34; i++) { const h = mod(t * (0.9 + hash(i, 1, 1) * 0.8) + hash(i, 2, 2) * 130, 130), x = at.x + mod(hash(i, 3, 3) * W + t * 0.5 - at.x, W) - W / 2, z = at.z + mod(hash(i, 4, 4) * W - at.z, W) - W / 2, k = n * Math.min(1, h / 10, (130 - h) / 14) * (Math.hypot(x - at.x, z - at.z) < 14 ? 0 : 1); L.setMatrixAt(i, this.m.compose(this.p.set(x + Math.sin(t * 0.4 + i) * 1.5, 14 + h, z), this.q.setFromEuler(this.e.set(Math.sin(t * 0.7 + i) * 0.1, i, 0)), this.s.setScalar(k * 1.15 + 1e-4))); } L.count = 34; L.instanceMatrix.needsUpdate = true; }
    this.starT -= dt; if (n > 0.6 && !under && this.starT < 0 && this.starT > -1.1) {
      const k = -this.starT / 1.1; if (!this.star.visible) { const a = Math.random() * 6.28, e = 0.35 + Math.random() * 0.5; this.starAt.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(1400); this.starV.set(-Math.sin(a), -0.35, Math.cos(a)).normalize().multiplyScalar(Math.random() < 0.5 ? -720 : 720).setY(-240); this.star.visible = true; }
      this.star.position.copy(cam.position).add(this.starAt).addScaledVector(this.starV, k); this.star.lookAt(this.p.copy(this.star.position).add(this.starV)); this.star.scale.set(90, 1, 210 * Math.sin(Math.PI * Math.min(1, k * 1.05)) + 0.01);
    } else { this.star.visible = false; if (this.starT < -1) this.starT = 4 + Math.random() * 8; }
  }
  /** Glow bugs: they hover near the child at night and love to be caught. */
  private catch(dt: number, t: number, at: THREE.Vector3, n: number, o: { foot: boolean; under: boolean }) {
    const on = n > 0.4 && !o.under && (this.wild > 0.4 || at.z > SEA.z0 - 4 || inDesert(at.x, at.z)); this.bugM.visible = n > 0.05; if (!this.bugM.visible) { this.bugM.count = 0; return; }
    this.bugs.forEach((b, i) => {
      b.gone -= dt; const far = Math.hypot(b.home.x - at.x, b.home.z - at.z);
      if (b.gone < 0 && on && far > 34) { const a = Math.random() * 6.28, r = 9 + Math.random() * 16, x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r, f = seaFloor(x, z), y = f ?? heightAt(x, z); if (Math.abs(y - at.y) < 5 && !(f != null && f < OCEAN_Y - 0.6)) { b.home.set(x, y + 1.15, z); b.p.copy(b.home); } }
      const live = b.gone < 0 && far < 40; this.p.set(b.home.x + Math.sin(t * 0.6 + b.ph) * 2.2, b.home.y + Math.sin(t * 1.9 + b.ph * 3) * 0.35, b.home.z + Math.cos(t * 0.47 + b.ph * 2) * 2.2); b.p.lerp(this.p, Math.min(1, dt * 3));
      if (live && o.foot && Math.hypot(b.p.x - at.x, b.p.z - at.z) < 1.0 && b.p.y - at.y > -0.4 && b.p.y - at.y < 2.6) { this.w.sp.burst(b.p.clone(), 34, [b.c, 0xffffff, GOLD], 3.2, 0.09, -1); b.gone = 5 + Math.random() * 6; b.home.x = 1e6; this.caught = (this.caught % 8) + 1; this.wave(at.x, at.z); this.w.onBug(this.caught, b.p); }
      const k = live && on ? n * 1.5 : 0; this.bugM.setMatrixAt(i, this.m.compose(b.p, this.q.setFromEuler(this.e.set(0, -t * 0.6 - b.ph, 0)), this.s.set(k + 1e-4, k * (1 + 0.1 * Math.sin(t * 30 + i)) + 1e-4, k + 1e-4))); this.bugM.setColorAt(i, this.c.set(b.c));
    });
    this.bugM.count = 6; this.bugM.instanceMatrix.needsUpdate = true; if (this.bugM.instanceColor) this.bugM.instanceColor.needsUpdate = true;
  }
  /** the nearest bug, for Boo's idea */
  bug(at: THREE.Vector3) { let b: THREE.Vector3 | null = null, d = 40; for (const x of this.bugs) { const q = x.p.distanceTo(at); if (x.gone < 0 && q < d) { d = q; b = x.p; } } return b; }
  get stats(): Record<string, number> { const o: Record<string, number> = { dots: this.dots.geometry.drawRange.count, chunks: this.chunks.size }; for (const k of Object.keys(this.kinds) as Glow[]) o[k] = this.kinds[k].n; return o; }
}
