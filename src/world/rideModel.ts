// Things to roll and fly on, each built as one or a few merged meshes: a skateboard, a pair of
// roller skates, a bike, a motorcycle and a jetpack. All face +z.
import * as THREE from 'three';
import { Kit } from './kit';

const P = Math.PI, RUBBER = 0x23202c, STEEL = 0xc9ced8;
export interface RideModel { g: THREE.Group; wheels: THREE.Object3D[]; pedals?: THREE.Object3D; flames?: THREE.Object3D[] }

export function boardModel(color = 0x7a5cff, wheel = 0xffe14d): RideModel {
  const g = new THREE.Group(), k = new Kit();
  k.box(0.36, 0.045, 0.72, color, 0, 0.16, 0).box(0.36, 0.045, 0.24, color, 0, 0.2, 0.45, { rx: -0.38 }).box(0.36, 0.045, 0.24, color, 0, 0.2, -0.45, { rx: 0.38 });
  k.box(0.32, 0.012, 0.7, 0x2b2440, 0, 0.19, 0).box(0.05, 0.014, 0.7, 0xff5ca8, 0, 0.193, 0);
  for (const z of [-0.3, 0.3]) { k.box(0.24, 0.05, 0.08, STEEL, 0, 0.11, z); for (const x of [-0.16, 0.16]) k.cyl(0.07, 0.07, 0.08, wheel, x, 0.07, z, { rz: P / 2 }); }
  k.mesh(g, { roughness: 0.5 });
  return { g, wheels: [] };
}
/** A snowboard with turned-up ends and two bindings. */
export function snowboardModel(color = 0x22c9a0): THREE.Group {
  const g = new THREE.Group(), k = new Kit();
  k.box(0.4, 0.04, 1.2, color, 0, 0.05, 0).box(0.38, 0.04, 0.26, color, 0, 0.09, 0.7, { rx: -0.4 }).box(0.38, 0.04, 0.26, color, 0, 0.09, -0.7, { rx: 0.4 }).cyl(0.19, 0.19, 0.04, color, 0, 0.135, 0.8, { rx: -0.4 }, 18).cyl(0.19, 0.19, 0.04, color, 0, 0.135, -0.8, { rx: 0.4 }, 18);
  k.box(0.08, 0.045, 1.2, 0xffe14d, 0.09, 0.053, 0).box(0.05, 0.045, 1.2, 0xff5ca8, -0.06, 0.053, 0);
  for (const z of [-0.3, 0.3]) k.box(0.4, 0.05, 0.22, 0x2b2440, 0, 0.09, z).box(0.42, 0.1, 0.06, 0xff8a3c, 0, 0.14, z + 0.02);
  k.mesh(g, { roughness: 0.35 }); return g;
}
/** Two skis side by side, tips turned up. */
export function skisModel(color = 0xff4d5e): THREE.Group {
  const g = new THREE.Group(), k = new Kit();
  for (const x of [-0.14, 0.14]) k.box(0.13, 0.035, 1.7, color, x, 0.04, 0.05).box(0.12, 0.035, 0.3, color, x, 0.1, 1.0, { rx: -0.45 }).box(0.13, 0.04, 0.3, 0xffe14d, x, 0.042, 0.6).box(0.13, 0.04, 0.2, 0xffffff, x, 0.042, -0.6).box(0.16, 0.09, 0.36, 0x2b2440, x, 0.09, 0);
  k.mesh(g, { roughness: 0.35 }); return g;
}
/** A ski pole, held in a hand (hangs from the lower arm). */
export function poleModel(): THREE.Group {
  const g = new THREE.Group(), k = new Kit(); k.cyl(0.02, 0.014, 0.95, 0xc9ced8, 0, -0.3, -0.42, { rx: 1.15 }).cyl(0.035, 0.035, 0.16, 0x2b2440, 0, -0.29, -0.02, { rx: 1.15 }).cyl(0.08, 0.08, 0.02, 0xff8a3c, 0, -0.46, -0.78, { rx: 1.15 }, 12);
  k.mesh(g, { roughness: 0.4 }); return g;
}
/** One skate: goes on the end of a shin. */
export function skateModel(color = 0xff5ca8): THREE.Group {
  const g = new THREE.Group(), k = new Kit();
  k.box(0.24, 0.2, 0.42, color, 0, -0.42, 0.06).box(0.22, 0.14, 0.24, color, 0, -0.27, -0.01).box(0.2, 0.05, 0.42, 0xffffff, 0, -0.53, 0.06).ball(0.06, 0xffe14d, 0, -0.5, 0.29);
  for (const z of [-0.09, 0.2]) for (const x of [-0.09, 0.09]) k.cyl(0.065, 0.065, 0.06, 0x5ce1e6, x, -0.6, z, { rz: P / 2 });
  k.mesh(g, { roughness: 0.45 });
  return g;
}
function spokes(r: number, w: number, hub: number, n: number) {
  const k = new Kit(); k.add(new THREE.TorusGeometry(r - w, w, 8, 26), RUBBER, 0, 0, 0, { ry: P / 2 }).cyl(0.06, 0.06, 0.14, hub, 0, 0, 0, { rz: P / 2 });
  for (let i = 0; i < n; i++) k.box(0.02, (r - w) * 2, 0.025, STEEL, 0, 0, 0, { rx: (i / n) * P });
  return k.geo();
}
const paint = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, ...o });
/** A tube from one point to another. */
function bar(k: Kit, c: number, r: number, a: [number, number, number], b: [number, number, number]) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())), m = A.add(B).multiplyScalar(0.5);
  k.cyl(r, r, d.length(), c, m.x, m.y, m.z, { rx: e.x, ry: e.y, rz: e.z }, 8);
}
let bikeWheel: THREE.BufferGeometry | null = null, motoWheel: THREE.BufferGeometry | null = null;
export function bikeModel(color = 0x3d8bff): RideModel {
  bikeWheel ??= spokes(0.36, 0.04, 0xffe14d, 6);
  const g = new THREE.Group(), k = new Kit(), mat = paint();
  bar(k, color, 0.035, [0, 0.4, -0.02], [0, 0.86, -0.22]); bar(k, color, 0.035, [0, 0.4, -0.02], [0, 0.78, 0.4]); bar(k, color, 0.035, [0, 0.8, -0.19], [0, 0.82, 0.38]);
  for (const x of [-0.06, 0.06]) { bar(k, color, 0.02, [x, 0.36, -0.55], [0, 0.82, -0.2]); bar(k, color, 0.02, [x, 0.36, -0.55], [0, 0.4, -0.02]); bar(k, STEEL, 0.025, [x, 0.36, 0.55], [0, 0.85, 0.38]); }
  bar(k, STEEL, 0.03, [0, 0.8, 0.4], [0, 1.08, 0.33]); bar(k, STEEL, 0.025, [-0.3, 1.1, 0.26], [0.3, 1.1, 0.26]);
  for (const x of [-0.3, 0.3]) k.cyl(0.035, 0.035, 0.12, 0xff5ca8, x, 1.1, 0.26, { rz: P / 2 });
  k.ball(0.15, 0x3a2f55, 0, 0.92, -0.24, { sy: 0.4, sz: 1.35 }).box(0.3, 0.2, 0.22, 0xe8c08a, 0, 0.98, 0.52).ball(0.05, 0xfff3b0, 0, 0.84, 0.47);
  for (let i = 0; i < 3; i++) for (const x of [-0.34, 0.34]) k.box(0.018, 0.16, 0.018, [0xff5ca8, 0xffe14d, 0x5ce1e6][i], x, 1.02, 0.24 + i * 0.02, { rz: x * 0.6, rx: i * 0.3 });
  k.mesh(g, { roughness: 0.4 });
  const wheels = [-0.55, 0.55].map((z) => { const w = new THREE.Mesh(bikeWheel!, mat); w.position.set(0, 0.36, z); w.castShadow = true; g.add(w); return w; });
  const pk = new Kit(); pk.cyl(0.11, 0.11, 0.03, STEEL, 0.05, 0, 0, { rz: P / 2 }, 14); bar(pk, STEEL, 0.018, [0.09, 0, 0], [0.09, 0.17, 0]); bar(pk, STEEL, 0.018, [-0.09, 0, 0], [-0.09, -0.17, 0]); pk.box(0.12, 0.03, 0.1, RUBBER, 0.15, 0.17, 0).box(0.12, 0.03, 0.1, RUBBER, -0.15, -0.17, 0);
  const pedals = new THREE.Group(); pedals.position.set(0, 0.4, -0.02); pk.mesh(pedals); g.add(pedals);
  return { g, wheels, pedals };
}
export function motoModel(color = 0xff4d5e): RideModel {
  if (!motoWheel) { const k = new Kit(); k.add(new THREE.TorusGeometry(0.31, 0.1, 10, 26), RUBBER, 0, 0, 0, { ry: P / 2 }).cyl(0.2, 0.2, 0.1, STEEL, 0, 0, 0, { rz: P / 2 }, 16); for (let i = 0; i < 5; i++) k.box(0.115, 0.07, 0.36, 0x6d7690, 0, 0, 0, { rx: (i / 5) * P }); motoWheel = k.geo(); }
  const g = new THREE.Group(), k = new Kit(), mat = paint();
  k.ball(0.27, color, 0, 0.88, 0.22, { sz: 1.35, sy: 0.85 }).ball(0.2, 0x2b2440, 0, 0.84, -0.3, { sz: 2.0, sy: 0.5, sx: 1.15 }).box(0.3, 0.12, 0.4, color, 0, 0.86, -0.72, { rx: 0.35 }).ball(0.06, 0xff3030, 0, 0.93, -0.93);
  k.box(0.34, 0.34, 0.46, 0x6d7690, 0, 0.5, 0.02); for (let i = 0; i < 4; i++) k.box(0.4, 0.03, 0.42, STEEL, 0, 0.4 + i * 0.08, 0.04);
  for (const s of [-1, 1]) { bar(k, STEEL, 0.06, [s * 0.22, 0.36, 0.05], [s * 0.24, 0.42, -0.95]); k.cyl(0.085, 0.07, 0.28, STEEL, s * 0.24, 0.42, -0.95, { rx: P / 2 }); bar(k, STEEL, 0.035, [s * 0.13, 0.4, 0.86], [s * 0.13, 1.02, 0.5]); bar(k, STEEL, 0.03, [s * 0.12, 1.05, 0.48], [s * 0.42, 1.12, 0.3]); k.cyl(0.045, 0.045, 0.14, RUBBER, s * 0.42, 1.12, 0.29, { rz: P / 2 }); k.cone(0.06, 0.2, 0xffe14d, s * 0.16, 1.2, 0.56, { rz: -s * 0.4 }); bar(k, RUBBER, 0.03, [s * 0.1, 0.4, 0.05], [s * 0.34, 0.4, 0.1]); bar(k, 0x6d7690, 0.04, [s * 0.12, 0.42, -0.1], [s * 0.12, 0.4, -0.75]); }
  // a grinning face round the headlight
  k.ball(0.17, color, 0, 1.0, 0.56).ball(0.11, 0xfff3b0, 0, 1.0, 0.68).box(0.3, 0.04, 0.44, color, 0, 0.82, 0.86, { rx: 0.1 }).box(0.3, 0.04, 0.4, color, 0, 0.83, -0.86, { rx: -0.1 });
  k.mesh(g, { roughness: 0.3, metalness: 0.15 });
  const wheels = [-0.76, 0.86].map((z) => { const w = new THREE.Mesh(motoWheel!, mat); w.position.set(0, 0.41, z); w.castShadow = true; g.add(w); return w; });
  return { g, wheels };
}
const flameG = new THREE.ConeGeometry(0.11, 0.6, 10).rotateX(P).translate(0, -0.3, 0), flameM = new THREE.MeshBasicMaterial({ color: 0xffa02e, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }), flameIn = new THREE.MeshBasicMaterial({ color: 0xfff3a0, toneMapped: false });
/** Worn on the back: the middle sits at the shoulder blades. */
export function jetModel(color = 0xff7a3d): RideModel {
  const g = new THREE.Group(), k = new Kit();
  for (const s of [-1, 1]) k.cyl(0.13, 0.13, 0.5, color, s * 0.15, 0, 0).ball(0.13, 0xffffff, s * 0.15, 0.25, 0).cyl(0.07, 0.12, 0.12, 0x5b6480, s * 0.15, -0.31, 0).box(0.27, 0.05, 0.27, 0xffffff, s * 0.15, 0.08, 0).box(0.22, 0.2, 0.03, 0xffe14d, s * 0.36, -0.12, 0, { rz: s * 0.5 });
  k.box(0.12, 0.34, 0.14, 0x5b6480, 0, 0, 0.02).ball(0.055, 0x5cffb0, 0, 0.08, -0.08).ball(0.055, 0xff5ca8, 0, -0.06, -0.08);
  k.mesh(g, { roughness: 0.35 });
  const flames = [-1, 1].map((s) => { const f = new THREE.Group(); f.position.set(s * 0.15, -0.36, 0); const a = new THREE.Mesh(flameG, flameM), b = new THREE.Mesh(flameG, flameIn); b.scale.set(0.5, 0.6, 0.5); f.add(a, b); f.visible = false; g.add(f); return f; });
  return { g, wheels: [], flames };
}
