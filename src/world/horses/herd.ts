// Many horses as one shape: the wild herd that gallops round the trail, the ponies of the riding school and
// the lost foals. Their legs are moved by the graphics card; every horse only says where it is, how far
// through its stride and how fast it goes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shine } from '../park/ride';
import { Skin, INK } from '../zoo/rig';

/** four numbers a point: which leg (its place in the stride; -1 body, -2 head), where its hip is, below the knee, how much of the horse's own colour */
function mark(k: Skin, off: number, hip: number, knee: number, tint: number) { const g = k.geo(), n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([off, hip, knee, tint], i * 4); g.setAttribute('aLeg', new THREE.BufferAttribute(a, 4)); return g; }
function shape() {
  const P: THREE.BufferGeometry[] = [], W = 0xffffff, H = 0x5a3a2a, S = () => new Skin();
  P.push(mark(S().s(0.48, W, 0, 1.22, 0, { sx: 0.94, sy: 0.96, sz: 1.6 }, 16).s(0.44, W, 0, 1.27, 0.5, {}, 14).s(0.47, W, 0, 1.27, -0.5, {}, 14).tube([[0, 1.3, 0.5], [0, 1.65, 0.62], [0, 2.0, 0.76], [0, 2.3, 0.85]], 0.34, 0.2, W, 8, 10), -1, 0, 0, 1)); P.push(mark(S().s(0.36, 0xf3e6d2, 0, 1.06, 0.02, { sx: 0.9, sz: 1.8 }, 12), -1, 0, 0, 0.3));
  { const k = S(); for (let i = 0; i < 7; i++) { const u = i / 6; k.s(0.17, i % 2 ? 0xf6efe2 : 0xe2d6c4, Math.sin(i * 1.7) * 0.05, 1.5 + u * 0.82, 0.24 + u * 0.36, { sy: 1.25 }, 9); } for (let i = 0; i < 4; i++) k.s(0.15 - i * 0.015, i % 2 ? 0xf6efe2 : 0xe2d6c4, 0, 1.5 - i * 0.2, -0.98 - i * 0.12, { sy: 1.4 }, 9); P.push(mark(k, -1, 0, 0, 0)); }
  P.push(mark(S().s(0.32, W, 0, 2.41, 0.87, { sz: 1.08 }, 14).s(0.25, W, 0, 2.31, 1.1, { sz: 1.15 }, 12).cone(0.095, 0.32, W, -0.19, 2.78, 0.78, { rz: 0.28 }, 8).cone(0.095, 0.32, W, 0.19, 2.78, 0.78, { rz: -0.28 }, 8), -2, 0, 0, 1));
  P.push(mark(S().s(0.245, 0xffe0cc, 0, 2.23, 1.29, { sx: 1.05, sy: 0.86 }, 12).eyes(0.175, 2.5, 1.06, 0.13, 0.45).s(0.04, INK, -0.1, 2.3, 1.5, {}, 6).s(0.04, INK, 0.1, 2.3, 1.5, {}, 6).s(0.15, 0xf6efe2, 0, 2.74, 0.86, {}, 9).s(0.13, 0xe2d6c4, 0.02, 2.7, 1.0, {}, 9), -2, 0, 0, 0));
  ([[-0.26, 0.5, 0], [0.26, 0.5, 0.13], [-0.27, -0.56, 0.55], [0.27, -0.56, 0.68]] as const).forEach(([x, z, o]) => { const b = z < 0; P.push(mark(S().s(b ? 0.23 : 0.19, W, x, 1.02, z, { sy: 1.35 }, 10).cyl(b ? 0.17 : 0.15, 0.125, 0.5, W, x, 0.78, z, {}, 9), o, z, 0, 1)); P.push(mark(S().cyl(0.125, 0.115, 0.42, W, x, 0.35, z, {}, 9), o, z, 1, 1)); P.push(mark(S().s(0.14, 0xf6efe2, x, 0.21, z, { sy: 0.7 }, 8).cyl(0.13, 0.17, 0.15, H, x, 0.075, z + 0.02, {}, 9), o, z, 1, 0)); });
  const g = mergeGeometries(P)!; P.forEach((p) => p.dispose()); return g;
}
export class Herd {
  readonly mesh: THREE.InstancedMesh; private go: THREE.InstancedBufferAttribute; private col: THREE.InstancedBufferAttribute; private n = 0; private m = new THREE.Matrix4(); private s = new THREE.Vector3(); private c = new THREE.Color();
  constructor(parent: THREE.Object3D, max: number) {
    const g = shape(); this.go = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.go.setUsage(THREE.DynamicDrawUsage); this.col.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aGo', this.go); g.setAttribute('aCol', this.col);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }); shine({ material: mat } as unknown as THREE.Mesh, 0.38); const was = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { was.call(mat, sh, r); sh.vertexShader = 'attribute vec4 aLeg, aGo; attribute vec3 aCol;\nvec3 bend(vec3 p, float y, float z, float a) { float c = cos(a), s = sin(a), dy = p.y - y, dz = p.z - z; return vec3(p.x, y + dy * c - dz * s, z + dy * s + dz * c); }\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= mix(vec3(1.0), aCol, aLeg.w);').replace('#include <begin_vertex>', `#include <begin_vertex>
      { float G = aGo.y, mv = aGo.z; if (aLeg.x > -0.5) { float q = aGo.x + aLeg.x * 6.28318, kn = max(0.0, cos(q + 0.5)) * mv * (0.4 + G * 1.0); if (aLeg.z > 0.5) transformed = bend(transformed, 0.54, aLeg.y, kn); transformed = bend(transformed, 1.04, aLeg.y, -sin(q) * mv * mix(0.42, 0.9, G)); }
        else if (aLeg.x < -1.5) { transformed = (transformed - vec3(0.0, 2.15, 0.85)) * (1.0 + aGo.w * 0.5) + vec3(0.0, 2.15, 0.85); transformed.y += sin(aGo.x + 2.4) * -0.07 * mv; }
        transformed.y += mv * mix(abs(sin(aGo.x)) * 0.05, sin(aGo.x) * 0.09 + 0.07, G); transformed = bend(transformed, 1.0, -0.4, sin(aGo.x + 0.9) * 0.07 * G * mv); }`); }; mat.customProgramCacheKey = () => 'horse-herd';
    this.mesh = new THREE.InstancedMesh(g, mat, max); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.count = 0; this.mesh.userData.noCollide = this.mesh.userData.keep = true; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(this.mesh);
  }
  begin() { this.n = 0; }
  /** `ph` = how far through the stride (radians), `v` = metres a second, `baby` = a foal's big head */
  put(p: THREE.Vector3, q: THREE.Quaternion, size: number, ph: number, v: number, col: number, baby = 0) { const i = this.n; if (i >= this.mesh.instanceMatrix.count) return; this.n++; this.mesh.setMatrixAt(i, this.m.compose(p, q, this.s.setScalar(size))); const u = v / size; this.go.setXYZW(i, ph, Math.min(1, Math.max(0, (u - 5) / 5)), Math.min(1, u / 1.4), baby); this.c.setHex(col); this.col.setXYZ(i, this.c.r, this.c.g, this.c.b); }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = this.go.needsUpdate = this.col.needsUpdate = true; }
}
/** metres to go for one stride, for horses of this size at this speed */
export const stride = (v: number, size = 1) => size * (1.5 + v * 0.26);
