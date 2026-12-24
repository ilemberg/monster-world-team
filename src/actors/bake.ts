// Turns a monster (or any thing made of many small meshes) into one plain shape with its colours
// on the points, so that a whole crowd of them costs a single draw call. The crowd moves by the
// place, lean and bounce of each one; the pose itself is fixed when it is baked.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './../world/v2/actors.js';

const pixels = new WeakMap<object, ImageData>();
/** The picture on a material, so its colours can be read point by point. */
function pixelsOf(map: THREE.Texture | null): ImageData | null {
  const im = map?.image as HTMLCanvasElement | undefined; if (!im || !(im instanceof HTMLCanvasElement)) return null;
  let d = pixels.get(im); if (!d) { d = im.getContext('2d')!.getImageData(0, 0, im.width, im.height); pixels.set(im, d); }
  return d;
}

const S = new THREE.Vector3();
/** Fewer triangles for the small round parts: from a few steps away nobody can tell. */
function lighter(me: THREE.Mesh): THREE.BufferGeometry {
  const g = me.geometry as any, k = g.parameters; if (!k) return g.clone();
  const size = S.setFromMatrixScale(me.matrixWorld).length() * 0.58;
  if (g.type === 'SphereGeometry' && k.widthSegments > 12) {
    const p = g.attributes.position; for (const i of [p.count >> 1, p.count >> 2]) if (Math.abs(Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) - k.radius) > 0.01) return g.clone(); // a body, already bent into its own shape
    const w = size * k.radius > 0.3 ? 16 : size * k.radius > 0.1 ? 11 : 7; return new THREE.SphereGeometry(k.radius, w, Math.ceil(w * 0.7), k.phiStart, k.phiLength, k.thetaStart, k.thetaLength);
  }
  if (g.type === 'CapsuleGeometry') return new THREE.CapsuleGeometry(k.radius, k.height ?? k.length, 3, 8);
  if (g.type === 'TorusGeometry') return new THREE.TorusGeometry(k.radius, k.tube, 5, Math.min(18, k.tubularSegments), k.arc);
  return g.clone();
}

/** Everything that can be seen in `root`, as one shape with coloured points. */
export function bakeObject(root: THREE.Object3D): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], c = new THREE.Color(), q = new THREE.Color();
  root.updateMatrixWorld(true);
  const visit = (o: THREE.Object3D) => {
    if (!o.visible) return;
    for (const k of o.children) visit(k);
    const me = o as THREE.Mesh, m = me.material as THREE.MeshStandardMaterial;
    if (!me.isMesh || Array.isArray(m) || (m as any).isShaderMaterial || (m.transparent && m.opacity < 0.6)) return;
    const g = lighter(me), n = g.attributes.position.count, uv = g.attributes.uv, own = m.vertexColors ? g.attributes.color : null, px = uv ? pixelsOf(m.map) : null, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      c.copy(m.color);
      if (px) { const x = Math.min(px.width - 1, Math.floor((((uv.getX(i) % 1) + 1) % 1) * px.width)), y = Math.min(px.height - 1, Math.max(0, Math.floor((1 - uv.getY(i)) * px.height))), k = (y * px.width + x) * 4; c.multiply(q.setRGB(px.data[k] / 255, px.data[k + 1] / 255, px.data[k + 2] / 255, THREE.SRGBColorSpace)); }
      if (own) c.multiply(q.setRGB(own.getX(i), own.getY(i), own.getZ(i)));
      c.toArray(col, i * 3);
    }
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.morphAttributes = {};
    if (!g.index) { const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    g.applyMatrix4(me.matrixWorld);
    if (me.matrixWorld.determinant() < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); } }
    parts.push(g);
  };
  visit(root);
  const out = mergeGeometries(parts)!; parts.forEach((p) => p.dispose()); return out;
}

const standM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
/** The whole monster as one shape, hanging in its own body, for when it is far away: it hops, leans and tips over
 *  with the body, but costs one draw call instead of twenty. The culler swaps the two (`actor` with `stand`). */
export function standIn(m: any): THREE.Mesh {
  poseMonster(m, 0.4, { emo: 'happy' }); m.g.updateMatrixWorld(true);
  const inner = m.inner as THREE.Object3D, geo = bakeObject(inner).applyMatrix4(new THREE.Matrix4().copy(inner.matrixWorld).invert());
  const s = new THREE.Mesh(geo, standM); s.castShadow = s.receiveShadow = true; s.userData.noCollide = true; inner.add(s); return s;
}

/** A monster in one pose. `dress` can put things on it first (skis, a flag). */
export function bakeMonster(spec: Record<string, unknown>, pose: Record<string, unknown> = {}, dress?: (m: any) => void): THREE.BufferGeometry {
  const m = makeMonster(spec); dress?.(m); poseMonster(m, 0.4, pose);
  return bakeObject(m.g);
}

/** The same shape with far fewer corners: all that lie in one little cube become one. */
export function coarse(g: THREE.BufferGeometry, cell: number) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, n = P.count, ids = new Map<number, number>(), of = new Uint32Array(n), sum = new Float64Array(n * 9), hits = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) { // one number for each cube: 17 bits a side
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = ((Math.round(x / cell) + 65536) * 131072 + Math.round(y / cell) + 65536) * 131072 + Math.round(z / cell) + 65536; let q = ids.get(k); if (q === undefined) ids.set(k, q = m++);
    const o = q * 9; sum[o] += x; sum[o + 1] += y; sum[o + 2] += z; sum[o + 3] += N.getX(i); sum[o + 4] += N.getY(i); sum[o + 5] += N.getZ(i); if (C) { sum[o + 6] += C.getX(i); sum[o + 7] += C.getY(i); sum[o + 8] += C.getZ(i); } hits[q]++; of[i] = q;
  }
  const idx: number[] = [], seen = new Set<number>(), len = g.index ? g.index.count : n; for (let i = 0; i < len; i += 3) {
    const a = of[g.index ? g.index.getX(i) : i], b = of[g.index ? g.index.getX(i + 1) : i + 1], c = of[g.index ? g.index.getX(i + 2) : i + 2]; if (a === b || b === c || a === c) continue;
    const lo = Math.min(a, b, c), hi = Math.max(a, b, c), k = (lo * 131072 + (a + b + c - lo - hi)) * 131072 + hi; if (seen.has(k)) continue; seen.add(k); idx.push(a, b, c);
  }
  const p = new Float32Array(m * 3), v = new Float32Array(m * 3), c = new Float32Array(m * 3);
  for (let i = 0; i < m; i++) { const o = i * 9, l = Math.hypot(sum[o + 3], sum[o + 4], sum[o + 5]) || 1; for (let q = 0; q < 3; q++) { p[i * 3 + q] = sum[o + q] / hits[i]; v[i * 3 + q] = sum[o + 3 + q] / l; c[i * 3 + q] = sum[o + 6 + q] / hits[i]; } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(v, 3)); if (C) o.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.setIndex(idx); return o;
}

/** How each one of a crowd stands: place, turn, and a stretch for bounces. */
export class Flock {
  /** where the camera is (main.ts keeps it) */ static readonly eye = new THREE.Vector3();
  readonly mesh: THREE.InstancedMesh; private far: THREE.InstancedMesh | null = null; private all: Float32Array | null = null; private from = 0;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private s = new THREE.Vector3(); private p = new THREE.Vector3();
  constructor(geo: THREE.BufferGeometry, public n: number, parent: THREE.Object3D, mat?: THREE.Material) {
    this.mesh = new THREE.InstancedMesh(geo, mat ?? flockM, n); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(this.mesh);
  }
  /** from `dist` metres away each one gets a simple shape (corners closer than `cell` become one); then `set` and `done` every frame */
  light(dist = 34, cell = 0.07) { const o = this.mesh, f = this.far = new THREE.InstancedMesh(coarse(o.geometry, cell), o.material, this.n); f.castShadow = o.castShadow; f.receiveShadow = true; f.frustumCulled = false; f.count = 0; f.layers.mask = o.layers.mask; Object.assign(f.userData, o.userData); f.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.parent!.add(f); this.all = new Float32Array(this.n * 16); this.from = dist * dist; return this; }
  /** Turn is [pitch, yaw, roll]; `squash` above 0 is flatter, below 0 is taller. */
  set(i: number, x: number, y: number, z: number, pitch: number, yaw: number, roll: number, size = 1, squash = 0) {
    this.q.setFromEuler(this.e.set(pitch, yaw, roll)); this.m.compose(this.p.set(x, y, z), this.q, this.s.set(size * (1 + squash * 0.5), size * (1 - squash), size * (1 + squash * 0.5))); if (this.all) this.m.toArray(this.all, i * 16); else this.mesh.setMatrixAt(i, this.m);
  }
  /** the same, with a turn that is known already */
  put(i: number, p: THREE.Vector3, q: THREE.Quaternion, size = 1) { this.m.compose(p, q, this.s.setScalar(size)); if (this.all) this.m.toArray(this.all, i * 16); else this.mesh.setMatrixAt(i, this.m); }
  /** take it out of the world, with its shapes */
  free() { for (const m of [this.mesh, this.far]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } }
  /** the places are set: `count` of them (all of them when left out) */
  done(count = this.n) {
    const o = this.mesh, f = this.far, A = this.all; if (f && A) { let a = 0, b = 0; const e = Flock.eye; for (let i = 0; i < count; i++) { const k = i * 16, w = (A[k + 12] - e.x) ** 2 + (A[k + 13] - e.y) ** 2 + (A[k + 14] - e.z) ** 2 > this.from, to = (w ? f : o).instanceMatrix.array, at = (w ? b++ : a++) * 16; for (let q = 0; q < 16; q++) to[at + q] = A[k + q]; } o.count = a; f.count = b; o.visible = a > 0; f.visible = b > 0; f.instanceMatrix.needsUpdate = true; }
    o.instanceMatrix.needsUpdate = true;
  }
}
const flockM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 });
