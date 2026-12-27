// What stands on the boards: chess pieces and checkers, all instanced (one draw call for each kind), and the coloured
// marks on the squares. A piece looks along +z.
import * as THREE from 'three';
import { Kit } from '../kit';
import { shine } from '../park/ride';

/** one square of a board, in meters */
export const SQ = 0.2;
const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 20), W = 0xffffff;
const foot: [number, number][] = [[0.0, 0], [0.078, 0], [0.08, 0.018], [0.07, 0.03], [0.055, 0.042]];
/** how high the eyes sit, how far in front, how big: for each kind, 0 = none */
const EYES: Record<number, [number, number, number]> = { 1: [0.142, 0.036, 0.017], 2: [0.215, 0.03, 0.018], 3: [0.205, 0.036, 0.017], 4: [0.155, 0.05, 0.018], 5: [0.25, 0.04, 0.018], 6: [0.265, 0.044, 0.019] };
export function pieceGeo(kind: number): THREE.BufferGeometry {
  const k = new Kit();
  if (kind === 1) k.add(lathe([...foot, [0.032, 0.075], [0.028, 0.095], [0.048, 0.102], [0.03, 0.11], [0, 0.112]]), W).ball(0.044, W, 0, 0.14, 0);
  if (kind === 2) k.add(lathe([...foot, [0.05, 0.06], [0.046, 0.075], [0, 0.076]]), W).cyl(0.034, 0.052, 0.15, W, 0, 0.135, -0.012, { rx: 0.16 }, 14).ball(0.046, W, 0, 0.205, 0.006, { sz: 1.1 }).ball(0.034, W, 0, 0.182, 0.055, { sz: 1.5, sy: 0.9, rx: 0.5 }).cone(0.014, 0.045, W, -0.022, 0.255, -0.012, {}, 8).cone(0.014, 0.045, W, 0.022, 0.255, -0.012, {}, 8).box(0.016, 0.13, 0.03, W, 0, 0.175, -0.05, { rx: 0.2 });
  if (kind === 3) k.add(lathe([...foot, [0.032, 0.09], [0.028, 0.14], [0.05, 0.15], [0.03, 0.16], [0.045, 0.19], [0.04, 0.22], [0.018, 0.25], [0, 0.258]]), W).ball(0.015, W, 0, 0.267, 0).box(0.07, 0.012, 0.02, W, 0, 0.232, 0.026, { rz: 0.6 });
  if (kind === 4) { k.add(lathe([...foot, [0.046, 0.08], [0.044, 0.13], [0.06, 0.14], [0.06, 0.178], [0.042, 0.178], [0.042, 0.165], [0, 0.165]]), W); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.box(0.03, 0.028, 0.02, W, Math.sin(a) * 0.051, 0.19, Math.cos(a) * 0.051, { ry: a }); } }
  if (kind === 5) { k.add(lathe([...foot, [0.036, 0.1], [0.03, 0.18], [0.054, 0.192], [0.034, 0.204], [0.042, 0.25], [0.056, 0.275], [0.04, 0.275], [0, 0.265]]), W).ball(0.018, W, 0, 0.292, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.ball(0.011, W, Math.sin(a) * 0.052, 0.284, Math.cos(a) * 0.052); } }
  if (kind === 6) k.add(lathe([...foot, [0.04, 0.1], [0.034, 0.2], [0.058, 0.212], [0.037, 0.224], [0.046, 0.275], [0.056, 0.295], [0.03, 0.31], [0, 0.314]]), W).box(0.017, 0.065, 0.017, W, 0, 0.342, 0).box(0.05, 0.017, 0.017, W, 0, 0.35, 0);
  if (kind === 7) { k.cyl(0.076, 0.08, 0.036, W, 0, 0.018, 0, {}, 28).add(new THREE.TorusGeometry(0.06, 0.007, 6, 28), W, 0, 0.037, 0, { rx: Math.PI / 2 }).add(new THREE.TorusGeometry(0.034, 0.006, 6, 24), W, 0, 0.037, 0, { rx: Math.PI / 2 }); }
  return k.geo();
}
/** a little golden crown for a checkers king */
const crownGeo = () => { const k = new Kit().cyl(0.05, 0.044, 0.026, 0xffc93a, 0, 0.088, 0, {}, 20); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.cone(0.014, 0.034, 0xffc93a, Math.sin(a) * 0.04, 0.116, Math.cos(a) * 0.04, {}, 6).ball(0.008, i % 2 ? 0xff5a6e : 0x4aa3ff, Math.sin(a) * 0.04, 0.134, Math.cos(a) * 0.04); } return k.geo(); };
const eyesGeo = () => { const k = new Kit(); for (const s of [-1, 1]) k.ball(1, 0xffffff, s * 0.98, 0, 0, { sz: 0.7 }).ball(0.52, 0x1a1430, s * 0.9, -0.05, 0.46, { sz: 0.6 }); return k.geo(); };

/** something that stands on the board. `k` 1..6 chess, 7 a checker, `crown` = it is a king there */
export interface Piece { k: number; s: 0 | 1; q: number; crown: boolean; p: THREE.Vector3; a: THREE.Vector3; b: THREE.Vector3; /** 0..1 along the way, 1 = there */ u: number; hop: number; wait: number }
const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
export class Pieces {
  private kinds = new Map<number, THREE.InstancedMesh>(); private eyes: THREE.InstancedMesh | null = null; private crowns: THREE.InstancedMesh | null = null; list: Piece[] = [];
  constructor(parent: THREE.Object3D, chess: boolean, private colors: [number, number]) {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.38 }), own = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }), make = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const o = new THREE.InstancedMesh(g, m, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; o.userData.noCollide = true; parent.add(shine(o, 0.35)); return o; };
    for (const k of chess ? [1, 2, 3, 4, 5, 6] : [7]) { const o = make(pieceGeo(k), mat, k === 7 ? 24 : k === 1 ? 16 : 10); o.setColorAt(0, col.setHex(0xffffff)); this.kinds.set(k, o); } if (chess) { this.eyes = make(eyesGeo(), own, 32); this.eyes.castShadow = false; } else this.crowns = make(crownGeo(), own, 24);
  }
  /** `ry` = which way side 0 looks; `pick` = the piece in the hand floats */
  draw(ry: number, pick: Piece | null, t: number) {
    const n = new Map<number, number>(); let e = 0, c = 0; for (const p of this.list) {
      const o = this.kinds.get(p.k)!, i = n.get(p.k) ?? 0; n.set(p.k, i + 1); const small = p.q < 0 ? 0.72 : 1, up = p === pick ? 0.05 + Math.sin(t * 5) * 0.012 : 0; qt.setFromAxisAngle(UP, ry + (p.s ? Math.PI : 0)); v3.copy(p.p).y += up; o.setMatrixAt(i, m4.compose(v3, qt, s3.setScalar(small))); o.setColorAt(i, col.setHex(this.colors[p.s]));
      if (this.eyes) { const [y, z, r] = EYES[p.k]; s3.set(0, y, z).multiplyScalar(small).applyQuaternion(qt).add(v3); v3.copy(s3); this.eyes.setMatrixAt(e++, m4.compose(v3, qt, s3.setScalar(r * small))); } if (this.crowns && p.crown) this.crowns.setMatrixAt(c++, m4.compose(v3, qt, s3.setScalar(small)));
    }
    for (const [k, o] of this.kinds) { o.count = n.get(k) ?? 0; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; } if (this.eyes) { this.eyes.count = e; this.eyes.instanceMatrix.needsUpdate = true; } if (this.crowns) { this.crowns.count = c; this.crowns.instanceMatrix.needsUpdate = true; }
  }
}
/** marks on the squares: `spot` a round one, `frame` round the edge of a square */
export class Marks {
  private spot: THREE.InstancedMesh; private frame: THREE.InstancedMesh; private n = [0, 0];
  constructor(parent: THREE.Object3D, max = 64) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.82, depthWrite: false }), make = (g: THREE.BufferGeometry) => { const o = new THREE.InstancedMesh(g.rotateX(-Math.PI / 2), mat, max); o.setColorAt(0, col.setHex(0xffffff)); o.frustumCulled = false; o.count = 0; o.renderOrder = 2; o.userData.noCollide = true; parent.add(o); return o; };
    this.spot = make(new THREE.CircleGeometry(0.5, 24)); this.frame = make(new THREE.RingGeometry(0.58, 0.7, 4, 1).rotateZ(Math.PI / 4));
  }
  begin() { this.n = [0, 0]; }
  put(frame: boolean, x: number, y: number, z: number, size: number, c: number) { const o = frame ? this.frame : this.spot, i = this.n[frame ? 1 : 0]++; if (i >= o.instanceMatrix.count) return; o.setMatrixAt(i, m4.compose(v3.set(x, y, z), qt.identity(), s3.setScalar(size))); o.setColorAt(i, col.setHex(c)); }
  end() { [this.spot, this.frame].forEach((o, i) => { const n = Math.min(this.n[i], o.instanceMatrix.count); if (!n && !o.count) return; o.count = n; o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; }); }
}
