// What drifts through the air and lies on the ground in each season. Only snow falls everywhere: petals and
// leaves come down under the trees, and the festive things (hearts, confetti, clover, stars, bats) stay at the
// feast on the square (ilya, 2026-12-23: not all over the sky). The graphics card moves all of it. Leaves on the ground fly up when
// the child runs through them, and piles of them burst when somebody jumps in.
import * as THREE from 'three';
import { SMALL } from '../../engine/cull';
import { PIC, type Month } from './months';

const TAU = Math.PI * 2, hash = (a: number, b: number, c: number) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };

/** One sheet with sixteen little pictures. */
function sheet() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S * 4; const x = c.getContext('2d')!;
  const at = (i: number, draw: () => void) => { x.save(); x.translate((i % 4 + 0.5) * S, (Math.floor(i / 4) + 0.5) * S); draw(); x.restore(); };
  const leaf = (a: string, b: string) => () => { const g = x.createLinearGradient(-40, -40, 40, 40); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.moveTo(0, 56); for (const [px, py, qx, qy] of [[-18, 30, -52, 26], [-34, 6, -50, -16], [-26, -12, -26, -44], [-8, -26, 0, -58], [8, -26, 26, -44], [26, -12, 50, -16], [34, 6, 52, 26], [18, 30, 0, 56]]) x.quadraticCurveTo(px, py, qx, qy); x.fill(); x.strokeStyle = 'rgba(90,30,0,.55)'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 58); x.lineTo(0, -34); for (const s of [-1, 1]) { x.moveTo(0, 20); x.lineTo(s * 32, 4); x.moveTo(0, -4); x.lineTo(s * 24, -26); } x.stroke(); };
  at(PIC.leafO, leaf('#ffa02e', '#dd4a12')); at(PIC.leafR, leaf('#f0452a', '#a81414')); at(PIC.leafY, leaf('#ffe04a', '#e09a18')); at(PIC.leafB, leaf('#c47a34', '#7a3c14'));
  const petal = (a: string, b: string) => () => { const g = x.createRadialGradient(0, 24, 4, 0, 0, 60); g.addColorStop(0, b); g.addColorStop(1, a); x.fillStyle = g; x.beginPath(); x.moveTo(0, 50); x.bezierCurveTo(-52, 22, -44, -44, -12, -50); x.quadraticCurveTo(0, -38, 12, -50); x.bezierCurveTo(44, -44, 52, 22, 0, 50); x.fill(); };
  at(PIC.petal, petal('#ffc4dc', '#ff7fb2')); at(PIC.petalW, petal('#ffffff', '#ffd0e2'));
  at(PIC.flake, () => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 56); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-60, -60, 120, 120); x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.rotate(TAU / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -48); x.moveTo(-13, -40); x.lineTo(0, -26); x.lineTo(13, -40); x.stroke(); } });
  const heart = (a: string, b: string) => () => { const g = x.createLinearGradient(-30, -40, 30, 40); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.moveTo(0, 48); x.bezierCurveTo(-70, 0, -46, -54, 0, -24); x.bezierCurveTo(46, -54, 70, 0, 0, 48); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-22, -18, 8, 13, 0.6, 0, TAU); x.fill(); };
  at(PIC.heart, heart('#ff6b8a', '#d81e3e')); at(PIC.heartP, heart('#ffc0da', '#ff6fa8'));
  at(PIC.clover, () => { x.fillStyle = '#3fb552'; for (let i = 0; i < 4; i++) { x.rotate(TAU / 4); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-44, -18, -30, -60, 0, -40); x.bezierCurveTo(30, -60, 44, -18, 0, 0); x.fill(); } x.strokeStyle = '#2a8a3c'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(10, 40, 26, 54); x.stroke(); });
  at(PIC.confetti, () => { x.rotate(0.4); x.fillStyle = '#fff'; x.fillRect(-26, -36, 52, 72); });
  const star = (a: string) => () => { x.fillStyle = a; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 22 : 54, q = (i / 10) * TAU - Math.PI / 2; x.lineTo(Math.cos(q) * r, Math.sin(q) * r); } x.closePath(); x.fill(); };
  at(PIC.star, star('#ffd84a')); at(PIC.starB, star('#ffffff'));
  at(PIC.fluff, () => { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2.5; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(Math.cos(a) * 46, Math.sin(a) * 46, 4, 0, TAU); x.fill(); } });
  at(PIC.bat, () => { x.fillStyle = '#2a1a3e'; x.beginPath(); x.moveTo(0, 22); x.quadraticCurveTo(-14, 6, -28, 18); x.quadraticCurveTo(-38, 0, -58, 10); x.quadraticCurveTo(-52, -26, -16, -20); x.lineTo(-12, -34); x.lineTo(0, -22); x.lineTo(12, -34); x.lineTo(16, -20); x.quadraticCurveTo(52, -26, 58, 10); x.quadraticCurveTo(38, 0, 28, 18); x.quadraticCurveTo(14, 6, 0, 22); x.fill(); x.fillStyle = '#ffd84a'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 6, -10, 4, 0, TAU); x.fill(); } });
  at(PIC.candy, () => { x.fillStyle = '#ffd1e6'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 20, 0); x.lineTo(s * 56, -24); x.lineTo(s * 48, 0); x.lineTo(s * 56, 24); x.fill(); } x.fillStyle = '#ff5ca8'; x.beginPath(); x.arc(0, 0, 28, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 7; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(-36 + i * 24, 0, 26, -0.9, 0.9); x.stroke(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t;
}

const FRAG = `uniform sampler2D tA; uniform float uDay; varying vec4 vQ; varying vec2 vF; varying vec3 vT;
  void main(){ if (vQ.w < 0.01) discard; vec2 q = gl_PointCoord - 0.5; q = mat2(vQ.x, -vQ.y, vQ.y, vQ.x) * q; q.x /= vF.x; if (max(abs(q.x), abs(q.y)) > 0.49) discard;
    vec4 c = texture2D(tA, (vec2(mod(vQ.z, 4.0), floor(vQ.z / 4.0)) + 0.5 + q) / 4.0); if (c.a < 0.02) discard; gl_FragColor = vec4(c.rgb * vT * uDay * (0.72 + 0.28 * vF.y), c.a * vQ.w); }`;
const BOX = [34, 13, 34], N = 300, BURSTS = 7, EACH = 90;
/** the nearest trees that drop something, and where the feast is (x, z, how wide, how high) */
const TREES = 14, FEAST = new THREE.Vector4(8, 5, 17, 8);
const SNOW = new Set<number>([PIC.flake]), GROWN = new Set<number>([PIC.leafO, PIC.leafR, PIC.leafY, PIC.leafB, PIC.petal, PIC.petalW, PIC.fluff]);
const TINT = [0xff5ca8, 0xffc928, 0x3d8bff, 0x7bdc6a, 0xb388ff, 0xff8a3c];

export class Air {
  private u = { tA: { value: sheet() as THREE.Texture }, uT: { value: 0 }, uPx: { value: 800 }, uDay: { value: 1 }, uEye: { value: new THREE.Vector3() }, uFall: { value: 1 }, uSize: { value: 0.15 }, uCell: { value: new THREE.Vector4() }, uGo: { value: 0 }, uDrop: { value: 0 }, /** where each of the four pictures belongs: 0 everywhere, 1 under trees, 2 at the feast */ uKind: { value: new THREE.Vector4() }, uTree: { value: Array.from({ length: TREES }, () => new THREE.Vector4()) }, uTop: { value: new Float32Array(TREES) }, uIn: { value: new Float32Array(TREES) }, uFeast: { value: FEAST } };
  /** the crowns of all trees: the middle, how wide, and how high over the ground */ readonly crowns: { x: number; y: number; z: number; r: number; h: number }[] = []; private look = 0; private slots: (Air['crowns'][number] | null)[] = Array(TREES).fill(null);
  private drift: THREE.Points; private bits: THREE.Points; private slot = 0;
  /** what lies on the ground */
  private flat: THREE.InstancedMesh; private mounds: Record<'leaf' | 'petal', THREE.InstancedMesh>;
  private g = { uKid: { value: new THREE.Vector4(1e6, 0, 0, 0) }, uT: { value: 0 }, uGrow: { value: 0 } };
  private cells = new Map<string, { x: number; y: number; z: number; ry: number; s: number; h: number }[]>(); private piles = new Map<string, { p: THREE.Vector3; ry: number; s: number; down: number } | null>();
  private near: { p: THREE.Vector3; ry: number; s: number; down: number }[] = [];
  private cx = 1e9; private cz = 1e9; private todo: [number, number][] = []; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private p = new THREE.Vector3(); private c = new THREE.Color();
  private month!: Month; private next: Month | null = null; /** no piles here for now: a story needs the room */ away: { x: number; z: number; r: number } | null = null; /** the child jumped into a pile */ onPile: ((p: THREE.Vector3, kind: 'leaf' | 'petal') => void) | null = null;

  constructor(scene: THREE.Scene, private groundAt: (x: number, z: number) => number | null, private free: (x: number, z: number) => boolean) {
    const g = new THREE.BufferGeometry(), a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 4));
    const pts = (geo: THREE.BufferGeometry, vs: string) => { const p = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: vs, fragmentShader: FRAG })); p.frustumCulled = false; p.layers.set(SMALL); p.renderOrder = 4; p.userData.noCollide = true; scene.add(p); return p; };
    const HEAD = `uniform float uT, uPx, uFall, uSize, uGo, uDrop; uniform vec3 uEye; uniform vec4 uCell; uniform vec4 uKind, uFeast, uTree[${TREES}]; uniform float uTop[${TREES}], uIn[${TREES}]; varying vec4 vQ; varying vec2 vF; varying vec3 vT;`;
    this.drift = pts(g, `attribute vec4 aR; ${HEAD}
      void main(){ vec3 b = vec3(${BOX.map((v) => v.toFixed(1)).join()}), p = aR.xyz * b; float s = 0.65 + 0.7 * aR.w, t = uT + aR.x * 40.0, i = floor(aR.w * 3.999), cell = i < 0.5 ? uCell.x : i < 1.5 ? uCell.y : i < 2.5 ? uCell.z : uCell.w, kind = i < 0.5 ? uKind.x : i < 1.5 ? uKind.y : i < 2.5 ? uKind.z : uKind.w, see;
        if (kind < 0.5) { p.y -= uDrop * s; p.x += sin(t * 0.7 * s) * 1.3 + uT * 0.45; p.z += cos(t * 0.53 * s) * 1.3; p = uEye + mod(p - uEye + b * 0.5, b) - b * 0.5; p.y += 2.2; see = smoothstep(17.0, 12.0, length(p.xz - uEye.xz)); }
        else { // out of the crown of a tree and down to the ground, or round the feast on the square
          float k = min(floor(fract(aR.w * 91.7) * ${TREES}.0), ${TREES - 1}.0), a = aR.x * 6.2832, q = sqrt(aR.z); vec4 o = kind < 1.5 ? uTree[int(k)] : uFeast; float top = kind < 1.5 ? uTop[int(k)] : uFeast.w, y = mod(aR.y * o.w - uDrop * s, o.w), low = (o.w - y) / o.w;
          p = vec3(o.x + cos(a) * q * o.z + (sin(t * 0.7 * s) * 0.9 + 0.8) * low, top - o.w + y, o.y + sin(a) * q * o.z + cos(t * 0.53 * s) * 0.9 * low); see = smoothstep(0.0, 0.08, low) * smoothstep(1.0, 0.94, low) * smoothstep(60.0, 42.0, length(p.xz - uEye.xz)) * (kind < 1.5 ? uIn[int(k)] : 1.0); }
        float d = distance(p, cameraPosition), a = t * (0.6 + aR.y) * (aR.z > 0.5 ? 1.0 : -1.0);
        vQ = vec4(cos(a), sin(a), cell, uGo * smoothstep(1.2, 3.2, d) * see); float f = abs(cos(t * (1.1 + aR.y))); vF = vec2(cell == ${PIC.flake}.0 || cell == ${PIC.fluff}.0 ? 1.0 : 0.22 + 0.78 * f, f);
        vT = cell == ${PIC.confetti}.0 ? 0.5 + 0.5 * cos(6.28 * (aR.y + vec3(0.0, 0.33, 0.67))) : vec3(1.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_PointSize = vQ.w > 0.01 ? clamp(uPx * uSize * (0.7 + 0.6 * aR.z) / d, 2.0, 60.0) : 0.0; }`);
    const bg = new THREE.BufferGeometry(), n = BURSTS * EACH, at = (k: string, w: number) => bg.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * w), w)); at('position', 3); at('aV', 3); at('aT', 4); at('aC', 3); (bg.attributes.aT.array as Float32Array).fill(-99); // when, which picture, how big, a number of its own
    this.bits = pts(bg, `attribute vec3 aV; attribute vec4 aT; attribute vec3 aC; ${HEAD}
      void main(){ float t = uT - aT.x; vec3 p = position + aV * (1.0 - exp(-2.2 * t)) / 2.2; p.y -= 0.9 * t + 1.1 * t * t * 0.5; p.xz += vec2(sin(t * 3.0 + aT.w), cos(t * 2.6 + aT.w)) * 0.22 * min(1.0, t); float life = 2.6 + fract(aT.w) * 0.8, a = aT.w + t * (2.0 + 3.0 * fract(aT.w * 7.0)), d = distance(p, cameraPosition), f = abs(cos(t * 5.0 + aT.w));
        vQ = vec4(cos(a), sin(a), aT.y, t < 0.0 || t > life ? 0.0 : smoothstep(life, life - 0.6, t)); vF = vec2(0.25 + 0.75 * f, f); vT = aC; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_PointSize = vQ.w > 0.01 ? clamp(uPx * aT.z / d, 2.0, 90.0) : 0.0; }`);
    // seven leaves in a cluster, each a bent diamond, a little lighter or darker than the next
    const pos: number[] = [], col: number[] = [], ctr: number[] = [];
    const leaf = (x: number, y: number, z: number, r: number, l: number, up: [number, number], k: number, P: number[], C: number[], O?: number[]) => { const v = [[0, 0, -l], [l * 0.5, 0.05 * l, 0], [0, 0.1 * l, l * 0.1], [-l * 0.5, 0.05 * l, 0], [0, 0, l]].map(([a, b, c]) => new THREE.Vector3(a, b, c).applyEuler(new THREE.Euler(up[0], r, up[1], 'YXZ')).add(new THREE.Vector3(x, y, z))); for (const [a, b, c] of [[0, 2, 1], [0, 3, 2], [4, 1, 2], [4, 2, 3]]) for (const i of [a, b, c]) { P.push(v[i].x, v[i].y, v[i].z); C.push(k, k, k); O?.push(x, z, r); } };
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.15 + i * 0.13; leaf(Math.cos(a) * r, 0.02 + (i % 3) * 0.012, Math.sin(a) * r, i * 1.9, 0.12 + (i % 3) * 0.02, [0.12 * ((i % 3) - 1), 0.14 * ((i % 2) * 2 - 1)], 0.78 + 0.28 * hash(i, 1, 1), pos, col, ctr); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); lg.setAttribute('aO', new THREE.Float32BufferAttribute(ctr, 3)); lg.computeVertexNormals();
    const lm = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 });
    lm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, this.g); sh.vertexShader = 'attribute vec3 aO; uniform vec4 uKid; uniform float uT, uGrow;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 o = (instanceMatrix * vec4(aO.x, 0.0, aO.y, 1.0)).xyz; float k = smoothstep(1.25, 0.2, distance(o.xz, uKid.xz)) * step(abs(o.y - uKid.y), 1.2) * uKid.w, ph = aO.z * 3.0 + o.x * 5.0; vec3 r = transformed - vec3(aO.x, 0.0, aO.y); float w = uT * 14.0 + ph; r.yz = mat2(cos(w * k), -sin(w * k), sin(w * k), cos(w * k)) * r.yz;
        transformed = (vec3(aO.x, 0.0, aO.y) + r) * uGrow; transformed.y += k * (0.35 + 0.35 * sin(ph)) * (0.7 + 0.3 * sin(uT * 9.0 + ph)); transformed.xz += k * 0.3 * vec2(sin(ph * 1.7), cos(ph * 2.3)); }`); };
    lm.customProgramCacheKey = () => 'litter';
    this.flat = new THREE.InstancedMesh(lg, lm, 420); this.flat.setColorAt(0, this.c.set(0xffffff)); this.flat.count = 0; this.flat.frustumCulled = false; this.flat.receiveShadow = true; this.flat.layers.set(SMALL); this.flat.userData.noCollide = true; scene.add(this.flat);
    // a heap covered in leaves (or petals)
    const heap = (cols: number[], small: number) => { const P: number[] = [], C: number[] = [], dome = new THREE.SphereGeometry(1, 11, 5, 0, TAU, 0, Math.PI / 2).toNonIndexed(), dp = dome.attributes.position, base = new THREE.Color(cols[3 % cols.length]).multiplyScalar(0.62); for (let i = 0; i < dp.count; i++) { P.push(dp.getX(i) * 0.92, dp.getY(i) * 0.5, dp.getZ(i) * 0.92); C.push(base.r, base.g, base.b); }
      const n = Math.round(95 / small); for (let i = 0; i < n; i++) { const v = 1 - Math.pow((i + 0.5) / n, 0.8), r = Math.sqrt(1 - v * v), a = i * 2.39996, A = [] as number[], k = new THREE.Color(cols[Math.floor(hash(i, 3, 1) * cols.length)]).multiplyScalar(0.8 + 0.35 * hash(i, 2, 2)); leaf(Math.cos(a) * r * 0.96, v * 0.53 + 0.01, Math.sin(a) * r * 0.96, i * 1.7, (0.15 + 0.07 * hash(i, 1, 4)) * small, [0.75 * r * Math.sin(i * 1.7 - a), 0.75 * r * Math.cos(i * 1.7 - a)], 1, P, A); for (let j = 0; j < A.length; j += 3) C.push(k.r, k.g, k.b); }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.computeVertexNormals(); const im = new THREE.InstancedMesh(G, hm, 34); im.count = 0; im.visible = false; im.frustumCulled = false; im.receiveShadow = im.castShadow = true; im.userData.noCollide = true; scene.add(im); return im; };
    const hm = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 });
    this.mounds = { leaf: heap([0xe0641a, 0xc92f1c, 0xf0b428, 0xb5541c, 0xe88a24], 1), petal: heap([0xff8fb8, 0xffb0cc, 0xff6fa3, 0xffc6d8], 0.7) };
  }
  /** Everything that comes through here can be shown before play (warm.ts looks for what is visible). */
  warm() { const l = [this.mounds.leaf, this.mounds.petal, this.flat]; l.forEach((m) => { m.visible = true; }); return () => { this.mounds.leaf.visible = this.mounds.petal.visible = false; }; }

  /** The month changes: what was there fades out, the new things fade in. */
  set(m: Month, now: boolean) { if (now || !this.month) { this.month = m; this.fit(); this.u.uGo.value = 1; this.g.uGrow.value = 1; this.next = null; } else this.next = m; }
  private fit() { const a = this.month.air; this.u.uCell.value.set(a.pics[0], a.pics[1 % a.pics.length], a.pics[2 % a.pics.length], a.pics[3 % a.pics.length]); { const K = (n: number) => (SNOW.has(n) ? 0 : GROWN.has(n) ? 1 : 2), c = this.u.uCell.value; this.u.uKind.value.set(K(c.x), K(c.y), K(c.z), K(c.w)); } this.u.uFall.value = a.fall; this.u.uSize.value = a.size; this.drift.geometry.setDrawRange(0, Math.min(N, a.n)); this.cx = 1e9; }

  /** A handful of pictures flies up from here. */
  burst(at: THREE.Vector3, pics: number[], n = 60, up = 4, wide = 3, size = 0.2) {
    const g = this.bits.geometry, P = g.attributes.position as THREE.BufferAttribute, V = g.attributes.aV as THREE.BufferAttribute, T = g.attributes.aT as THREE.BufferAttribute, C = g.attributes.aC as THREE.BufferAttribute, i0 = this.slot * EACH; this.slot = (this.slot + 1) % BURSTS;
    for (let i = 0; i < EACH; i++) { const j = i0 + i, a = Math.random() * TAU, r = Math.sqrt(Math.random()), pic = pics[i % pics.length]; P.setXYZ(j, at.x + Math.cos(a) * r * 0.5, at.y + Math.random() * 0.4, at.z + Math.sin(a) * r * 0.5); V.setXYZ(j, Math.cos(a) * r * wide * 2, up * (0.7 + Math.random() * 1.6), Math.sin(a) * r * wide * 2); T.setXYZW(j, i < n ? this.u.uT.value + Math.random() * 0.12 : -99, pic, size * (0.7 + Math.random() * 0.7), Math.random() * 6.28); this.c.set(pic === PIC.confetti ? TINT[i % 6] : 0xffffff); C.setXYZ(j, this.c.r, this.c.g, this.c.b); }
    for (const b of [P, V, T, C]) { b.addUpdateRange(i0 * b.itemSize, EACH * b.itemSize); b.needsUpdate = true; }
  }

  update(dt: number, kid: THREE.Vector3, speed: number, eye: THREE.Vector3, o: { out: boolean; day: number; landed: boolean; dry: boolean }) {
    const u = this.u; u.uT.value += dt; u.uDrop.value += dt * u.uFall.value; u.uDay.value = 0.42 + 0.58 * o.day; u.uPx.value = innerHeight * 1.1 * Math.min(devicePixelRatio, 1.5); this.g.uT.value += dt; const show = o.out && !o.dry;
    if (this.next) { const k = Math.max(0, u.uGo.value - dt * 1.6); u.uGo.value = k; this.g.uGrow.value = k; if (k === 0) { this.month = this.next; this.next = null; this.fit(); } }
    else { u.uGo.value = Math.min(1, u.uGo.value + dt * 0.7); this.g.uGrow.value = Math.min(1, this.g.uGrow.value + dt * 0.8); }
    this.drift.visible = show && this.month.air.n > 0; this.bits.visible = o.out; u.uEye.value.copy(eye).lerp(kid, 0.6);
    if ((this.look -= dt) < 0 && this.drift.visible) { // the trees nearest to the child
      this.look = 0.4; const best: { d: number; c: Air['crowns'][number] }[] = []; for (const c of this.crowns) { const dx = Math.abs(c.x - kid.x), dz = Math.abs(c.z - kid.z); if (dx > 58 || dz > 58 || Math.abs(c.y - c.h - kid.y) > 25) continue; const d = Math.hypot(dx, dz) + c.r * 0.2; if (best.length === TREES && d >= best[TREES - 1].d) continue; let i = best.length; while (i > 0 && best[i - 1].d > d) i--; best.splice(i, 0, { d, c }); if (best.length > TREES) best.pop(); }
      // a tree keeps its place in the list as long as it is near, so its leaves don't jump to another one
      const has = new Set(best.map((b) => b.c)); this.slots.forEach((c, i) => { if (c && !has.has(c)) this.slots[i] = null; else if (c) has.delete(c); }); for (const c of has) { const i = this.slots.indexOf(null); if (i < 0) break; this.slots[i] = c; u.uIn.value[i] = 0; u.uTree.value[i].set(c.x, c.z, c.r, c.h); u.uTop.value[i] = c.y; }
    }
    for (let i = 0; i < TREES; i++) u.uIn.value[i] = this.slots[i] ? Math.min(1, u.uIn.value[i] + dt * 0.8) : 0;
    const k4 = this.g.uKid.value; k4.set(kid.x, kid.y, kid.z, k4.w + (Math.min(1, speed / 6) - k4.w) * Math.min(1, dt * (speed > k4.w * 6 ? 12 : 2.5)));
    this.flat.visible = show && this.month.litter.n > 0; const im = this.month.litter.pile ? this.mounds[this.month.litter.pile] : null; for (const m of Object.values(this.mounds)) if (m !== im) m.visible = false;
    if (!show || !this.month.litter.n) { if (im) im.visible = false; return; }
    this.lay(kid);
    if (im) { im.visible = true; let n = 0;
      for (const h of this.near) { if (this.away && Math.hypot(h.p.x - this.away.x, h.p.z - this.away.z) < this.away.r) continue;
        const d = Math.hypot(h.p.x - kid.x, h.p.z - kid.z); if (h.down <= 0 && d < 1.0 * h.s + 0.25 && Math.abs(h.p.y - kid.y) < 1 && (o.landed || speed > 5)) { h.down = 26; this.burst(h.p, this.month.air.pics.filter((v) => v !== PIC.bat), 85, 4.4, 2.2, this.month.litter.pile === 'petal' ? 0.17 : 0.26); this.onPile?.(h.p, this.month.litter.pile!); }
        if (h.down > 0) h.down -= dt; const f = h.down > 24 ? 1 - (26 - h.down) * 0.38 : h.down > 2 ? 0.24 : h.down > 0 ? 0.24 + (2 - h.down) * 0.38 : 1, g = this.g.uGrow.value * h.s, w = g * (1 + (1 - f) * 0.35); if (n < 34) im.setMatrixAt(n++, this.m.compose(h.p, this.q.setFromEuler(this.e.set(0, h.ry, 0)), this.s.set(w, g * f, w)));
      }
      im.count = n; im.instanceMatrix.needsUpdate = true; }
  }
  /** Places leaves round the child: always the same ones in the same spot, a few new squares each frame. */
  private lay(at: THREE.Vector3) {
    const C = 2.5, R = 9, cx = Math.floor(at.x / C), cz = Math.floor(at.z / C); let fresh = false;
    if (Math.abs(cx - this.cx) + Math.abs(cz - this.cz) > 1) { this.cx = cx; this.cz = cz; fresh = true; this.todo = []; if (this.cells.size > 6000) { this.cells.clear(); this.piles.clear(); } for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (i * i + j * j <= R * R + 4 && !this.cells.has(cx + i + ',' + (cz + j))) this.todo.push([cx + i, cz + j]); this.todo.sort((a, b) => Math.hypot(b[0] - cx, b[1] - cz) - Math.hypot(a[0] - cx, a[1] - cz)); }
    for (let k = 0; k < 14 && this.todo.length; k++) {
      const [i, j] = this.todo.pop()!, key = i + ',' + j, out: { x: number; y: number; z: number; ry: number; s: number; h: number }[] = []; fresh ||= this.todo.length === 0 || k === 0 && this.todo.length % 5 === 0;
      const x = (i + 0.2 + hash(i, j, 1) * 0.6) * C, z = (j + 0.2 + hash(i, j, 2) * 0.6) * C, v = (q: number) => Math.abs(q - Math.round(q / 44) * 44), town = Math.abs(x) < 232 && Math.abs(z) < 232, road = town && (v(x) < 4.4 || v(z) < 4.4) && Math.hypot(x, z) > 26, h = hash(i, j, 3) + (road ? 0.55 : 0), y = h < 1 && this.free(x, z) ? this.groundAt(x, z) : null;
      if (y != null && Math.abs(y - at.y) < 6) { out.push({ x, y: y + 0.012, z, ry: hash(i, j, 4) * TAU, s: 0.9 + hash(i, j, 5) * 0.5, h }); if (!road && hash(i, j, 6) < 0.042) this.piles.set(key, { p: new THREE.Vector3(x, y - 0.02, z), ry: hash(i, j, 7) * TAU, s: 0.85 + hash(i, j, 8) * 0.45, down: 0 }); }
      this.cells.set(key, out);
    }
    if (!fresh) return;
    let n = 0; const L = this.month.litter; this.near = [];
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const key = this.cx + i + ',' + (this.cz + j), l = this.cells.get(key); if (!l) continue; const p = this.piles.get(key); if (p && L.pile) this.near.push(p);
      for (const s of l) if (n < 420 && (L.feast ? s.h < L.n * 3 && Math.hypot(s.x - FEAST.x, s.z - FEAST.y) < FEAST.z : s.h < L.n)) { this.flat.setMatrixAt(n, this.m.compose(this.p.set(s.x, s.y, s.z), this.q.setFromEuler(this.e.set(0, s.ry, 0)), this.s.setScalar(s.s))); this.flat.setColorAt(n++, this.c.set(L.cols[Math.floor(hash(s.x, s.z, 9) * L.cols.length)])); } }
    this.flat.count = n; this.flat.instanceMatrix.needsUpdate = true; this.flat.instanceColor!.needsUpdate = true;
  }
}
