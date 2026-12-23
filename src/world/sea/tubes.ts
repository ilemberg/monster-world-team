// Long soft bodies: arms, necks, sea serpents. Many tubes share one mesh (one draw call); every frame a
// tube gets new points to go through and the skin is laid round them.
import * as THREE from 'three';

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), T = new THREE.Vector3();
export class Tubes {
  readonly mesh: THREE.Mesh; private P: Float32Array; private N: Float32Array; private cos: number[] = []; private sin: number[] = [];
  /** the points of the tube that is being bent right now: fill them, then call `skin` */ readonly pts: THREE.Vector3[];
  /** `col(tube, along 0..1, around 0..1)`: around 0 is where the first side vector points (the back, if that is up) */
  constructor(count: number, readonly rings: number, readonly sides: number, col: (k: number, u: number, a: number, ring: number) => number, mat: THREE.Material) {
    const n = count * rings * (sides + 1), c = new Float32Array(n * 3), I: number[] = [], q = new THREE.Color(); this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); this.pts = Array.from({ length: rings }, () => new THREE.Vector3());
    for (let j = 0; j <= sides; j++) { this.cos.push(Math.cos((j / sides) * Math.PI * 2)); this.sin.push(Math.sin((j / sides) * Math.PI * 2)); }
    for (let k = 0; k < count; k++) for (let i = 0; i < rings; i++) for (let j = 0; j <= sides; j++) { const v = (k * rings + i) * (sides + 1) + j; q.set(col(k, i / (rings - 1), (j % sides) / sides, i)).toArray(c, v * 3); if (i < rings - 1 && j < sides) { const w = v + sides + 1; I.push(v, v + 1, w, w, v + 1, w + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60); // it is made of nothing yet: its size for the culler
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.userData.noCollide = true;
  }
  /** lays the skin of tube `k` round `pts`; `r` = how thick, `bump` = more in one direction (a row of fins), `up` = where around 0 points at the start */
  skin(k: number, r: (u: number, ring: number) => number, up: THREE.Vector3, bump?: (u: number, ring: number, j: number) => number) {
    const { pts, rings, sides, P, N } = this; A.copy(up);
    for (let i = 0; i < rings; i++) {
      T.subVectors(pts[Math.min(rings - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); A.addScaledVector(T, -A.dot(T)); if (A.lengthSq() < 1e-6) A.set(T.y, -T.x, 0.01); A.normalize(); B.crossVectors(T, A);
      const u = i / (rings - 1), rr = r(u, i);
      for (let j = 0; j <= sides; j++) { const o = ((k * rings + i) * (sides + 1) + j) * 3, q = rr * (bump ? bump(u, i, j % sides) : 1); C.copy(A).multiplyScalar(this.cos[j]).addScaledVector(B, this.sin[j]); N[o] = C.x; N[o + 1] = C.y; N[o + 2] = C.z; P[o] = pts[i].x + C.x * q; P[o + 1] = pts[i].y + C.y * q; P[o + 2] = pts[i].z + C.z * q; }
    }
  }
  /** after all tubes got their new shape */
  done() { this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.normal.needsUpdate = true; }
}
