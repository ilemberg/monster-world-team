// Little dragons: a flock that sails round the mountain and babies that chase each other over the
// meadow. Three kinds, each one draw call; the graphics card beats the wings.
import * as THREE from 'three';
import { Kit } from '../kit';
import { CLOUD_MT, GREEN, drakeAt } from './shape';

const PI = Math.PI, WHITE = 0xe6e2d6, INK = 0x1c1626;
const beat = { value: 0 };
function miniGeo(c: number, belly: number, wing: number, spike: number) {
  const k = new Kit(), b = (r: number, col: number, x: number, y: number, z: number, o = {}) => k.add(new THREE.SphereGeometry(r, 12, 9), col, x, y, z, o);
  b(0.5, c, 0, 0.75, 0, { sz: 1.35 }); b(0.42, belly, 0, 0.66, 0.06, { sz: 1.3 }); b(0.27, c, 0, 1.05, 0.62, { sy: 1.5 }); b(0.42, c, 0, 1.48, 0.86); b(0.3, c, 0, 1.38, 1.18, { sy: 0.7, sz: 1.1 });
  for (const s of [-1, 1]) { b(0.17, WHITE, s * 0.22, 1.64, 1.12); b(0.105, INK, s * 0.23, 1.65, 1.23); k.cone(0.075, 0.34, 0xf3dfb8, s * 0.2, 1.92, 0.76, { rx: -0.4, rz: -s * 0.2 }, 6); b(0.05, INK, s * 0.1, 1.46, 1.49); for (const z of [-0.36, 0.36]) k.cyl(0.13, 0.15, 0.46, c, s * 0.3, 0.24, z, {}, 8); }
  for (let i = 0; i < 6; i++) { k.add(new THREE.SphereGeometry(0.3 - i * 0.045, 8, 6), c, 0, 0.68 - i * 0.05 + (i > 3 ? (i - 3) * 0.05 : 0), -0.7 - i * 0.25); if (i < 5) k.cone(0.08, 0.22, spike, 0, 1.02 - i * 0.1, -0.5 - i * 0.24, { rx: -0.4 }, 5); } k.cone(0.2, 0.34, spike, 0, 0.62, -2.2, { rx: -PI / 2, sz: 0.4 }, 4); for (let i = 0; i < 3; i++) k.cone(0.09, 0.24, spike, 0, 1.28 - i * 0.02, 0.16 - i * 0.26 + 0.1, { rx: -0.3 }, 5);
  const body = k.geo(), n0 = body.attributes.position.count, P: number[] = [], C: number[] = [], w = new THREE.Color(wing), e = new THREE.Color(belly);
  for (const s of [-1, 1]) { const pts: [number, number][] = [[1.25, 0.25], [1.9, -0.35], [1.2, -0.5], [0.9, -1.0], [0.55, -0.6], [0, -0.55]], tri = (a: [number, number], b2: [number, number]) => { for (const q of [[0, 0.32] as [number, number], a, b2]) { P.push(s * (0.3 + q[0]), 1.05, q[1]); const m = q[0] / 1.9; C.push(w.r + (e.r - w.r) * m, w.g + (e.g - w.g) * m, w.b + (e.b - w.b) * m); } }; for (let i = 0; i < pts.length - 1; i++) tri(pts[i], pts[i + 1]); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); wg.computeVertexNormals();
  const n = n0 + P.length / 3, g = new THREE.BufferGeometry(), join = (k2: string) => { const a = new Float32Array(n * 3); a.set(body.attributes[k2].array as Float32Array, 0); a.set(wg.attributes[k2].array as Float32Array, n0 * 3); g.setAttribute(k2, new THREE.BufferAttribute(a, 3)); }; join('position'); join('normal'); join('color');
  const a = new Float32Array(n); for (let i = n0; i < n; i++) a[i] = 1; g.setAttribute('aWing', new THREE.BufferAttribute(a, 1)); return g;
}
const mat = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.uBeat = beat; s.vertexShader = 'attribute float aWing; attribute vec2 aFly; uniform float uBeat;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    if (aWing > 0.5) { float d = max(0.0, abs(transformed.x) - 0.3), q = (0.15 + sin(uBeat * aFly.y + aFly.x - d * 0.7) * 0.75), si = sign(transformed.x); transformed.x = si * (0.3 + d * cos(q)); transformed.y += d * sin(q); }`); };
  m.customProgramCacheKey = () => 'mini-dragon'; return m;
};
interface Mini { set: number; i: number; ground: boolean; a: number; r: number; y: number; v: number; ph: number; s: number }
const KINDS: [number, number, number, number][] = [[0xe8603a, 0xffd79a, 0xffa83a, 0xffc23a], [0x4fb8d8, 0xdceefa, 0x9a8bff, 0xff9ecb], [0x7fcf5a, 0xfff0b0, 0x3fae8a, 0xff8a5a]];

export class Minis {
  readonly group = new THREE.Group(); private sets: THREE.InstancedMesh[]; private list: Mini[] = []; private t = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private wow = 0;
  constructor(parent: THREE.Object3D) {
    parent.add(this.group); this.group.name = 'little dragons'; const N = 9, M = mat();
    this.sets = KINDS.map((k, set) => { const g = miniGeo(...k), fly = new Float32Array(N * 2), im = new THREE.InstancedMesh(g, M, N); for (let i = 0; i < N; i++) { const ground = i >= 6, ph = set * 2.1 + i * 1.7; fly[i * 2] = ph * 3; fly[i * 2 + 1] = ground ? 9 : 4.6 + (i % 3); this.list.push({ set, i, ground, a: ph, r: ground ? 7 + i * 1.6 : 60 + ((i * 37 + set * 23) % 90), y: 34 + ((i * 13 + set * 17) % 44), v: (ground ? 3.4 : 13 + (i % 4) * 2) * (set === 1 ? -1 : 1), ph, s: ground ? 0.62 : 1.5 + (i % 3) * 0.35 }); } g.setAttribute('aFly', new THREE.InstancedBufferAttribute(fly, 2)); im.frustumCulled = false; im.castShadow = true; im.userData.noCollide = im.userData.noHide = true; this.group.add(im); return im; });
  }
  /** where they are, for the binoculars */
  *out(eye: THREE.Vector3): Generator<[number, number, number]> { if (!this.group.visible) return; for (const d of this.list) { this.sets[d.set].getMatrixAt(d.i, this.m); const e = this.m.elements; if (Math.hypot(e[12] - eye.x, e[14] - eye.z) < 160) yield [e[12], e[13], e[14]]; } }
  /** Something exciting happened: the babies jump up and down. */
  cheer() { this.wow = 3; }
  update(dt: number, near: number) {
    this.group.visible = near < 320; if (!this.group.visible) return; this.t += dt; beat.value = this.t; this.wow = Math.max(0, this.wow - dt); const t = this.t;
    for (const d of this.list) {
      d.a += (d.v / d.r) * dt; const { p, e, s } = this, sg = Math.sign(d.v);
      if (d.ground) { // chasing each other in wobbly rings over the meadow, with a hop now and then
        const cx = GREEN.x + 12 + d.set * 14 - 14, cz = GREEN.z + 20 - d.set * 17, r = d.r * (0.62 + 0.16 * Math.sin(t * 0.4 + d.ph)), hop = Math.abs(Math.sin(t * (this.wow ? 9 : 6) + d.ph)) * (this.wow ? 1.1 : 0.28) + Math.max(0, Math.sin(t * 0.5 + d.ph * 2) - 0.8) * 9; p.set(cx + Math.cos(d.a) * r, 0, cz + Math.sin(d.a) * r); p.y = drakeAt(p.x, p.z) + hop; e.set(-hop * 0.12, Math.atan2(-Math.sin(d.a) * sg, Math.cos(d.a) * sg), 0);
      } else { const c = d.set === 1 ? GREEN : CLOUD_MT, ex = 1 + 0.25 * Math.sin(d.ph); p.set(c.x + Math.cos(d.a) * d.r * ex, d.y + Math.sin(t * 0.3 + d.ph) * 7, c.z + Math.sin(d.a) * d.r); e.set(-Math.cos(t * 0.3 + d.ph) * 0.16, Math.atan2(-Math.sin(d.a) * sg * ex, Math.cos(d.a) * sg), sg * 0.32); }
      this.sets[d.set].setMatrixAt(d.i, this.m.compose(p, this.q.setFromEuler(e), s.setScalar(d.s)));
    }
    for (const m of this.sets) m.instanceMatrix.needsUpdate = true;
  }
}
