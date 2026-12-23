// Things to roll and fly on, each built as one or a few merged meshes: a skateboard, a pair of
// roller skates, a bike, a motorcycle, a jetpack, an e-bike, an e-scooter, a hoverboard, a quad bike and
// a snowmobile. All face +z.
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

/** The parts that light up by themselves: battery bars, light strips, headlights. */
const lightM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const lit = (g: THREE.Group, k: Kit) => { const m = new THREE.Mesh(k.geo(), lightM); g.add(m); return m; };
let fatWheel: THREE.BufferGeometry | null = null, smallWheel: THREE.BufferGeometry | null = null;
/** An e-bike: fat tyres, a big battery that glows, foot rests instead of pedals, and a face with eyes for a headlight. */
export function ebikeModel(color = 0x2ec4b6): RideModel {
  if (!fatWheel) { const k = new Kit(); k.add(new THREE.TorusGeometry(0.3, 0.085, 12, 28), RUBBER, 0, 0, 0, { ry: P / 2 }).cyl(0.22, 0.22, 0.07, 0xe6e2d6, 0, 0, 0, { rz: P / 2 }, 22).cyl(0.1, 0.1, 0.14, 0x3a2f55, 0, 0, 0, { rz: P / 2 }, 16); for (let i = 0; i < 6; i++) { const a = (i / 6) * P * 2; k.cyl(0.035, 0.035, 0.08, 0x3a2f55, 0, Math.sin(a) * 0.155, Math.cos(a) * 0.155, { rz: P / 2 }, 10); } fatWheel = k.geo(); }
  const g = new THREE.Group(), k = new Kit(), l = new Kit(), mat = paint();
  // one thick swooping frame, with the battery in the middle of it
  bar(k, color, 0.07, [0, 0.42, -0.1], [0, 0.4, 0.22]); bar(k, color, 0.065, [0, 0.4, 0.22], [0, 0.95, 0.44]); bar(k, color, 0.055, [0, 0.42, -0.1], [0, 0.88, -0.28]);
  for (const x of [-0.12, 0.12]) { bar(k, color, 0.03, [x, 0.39, -0.58], [x * 0.4, 0.44, -0.08]); bar(k, color, 0.028, [x, 0.39, -0.58], [x * 0.3, 0.76, -0.24]); bar(k, STEEL, 0.03, [x, 0.39, 0.6], [x * 0.7, 0.98, 0.43]); }
  k.box(0.2, 0.24, 0.42, 0x3a2f55, 0, 0.58, 0.06).ball(0.17, 0x3a2f55, 0, 0.94, -0.3, { sy: 0.42, sz: 1.45 }).box(0.26, 0.03, 0.5, 0x3a2f55, 0, 0.84, -0.66).box(0.2, 0.03, 0.34, color, 0, 0.8, 0.62, { rx: -0.12 }).box(0.2, 0.03, 0.4, color, 0, 0.79, -0.6, { rx: 0.1 });
  bar(k, STEEL, 0.03, [0, 0.95, 0.42], [0, 1.1, 0.36]); bar(k, 0x3a2f55, 0.028, [-0.33, 1.13, 0.27], [0.33, 1.13, 0.27]); for (const x of [-0.31, 0.31]) k.cyl(0.042, 0.042, 0.15, color, x, 1.13, 0.27, { rz: P / 2 });
  for (const s of [-1, 1]) k.box(0.16, 0.035, 0.1, RUBBER, s * 0.17, 0.36, 0.02);
  // the face
  k.ball(0.15, color, 0, 0.98, 0.52, { sz: 0.8 }); for (const s of [-1, 1]) k.ball(0.062, 0xe6e2d6, s * 0.065, 1.03, 0.62).ball(0.032, 0x20182c, s * 0.065, 1.03, 0.674).cone(0.035, 0.11, 0xffe14d, s * 0.1, 1.13, 0.5, { rz: -s * 0.35 });
  l.ball(0.05, 0xfff3b0, 0, 0.93, 0.63, { sx: 1.7, sz: 0.5 }).box(0.16, 0.05, 0.03, 0xff3b4e, 0, 0.84, -0.93); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) l.box(0.015, 0.12, 0.055, i < 3 ? 0x5cffb0 : 0xffe14d, s * 0.105, 0.58, -0.07 + i * 0.09); l.box(0.02, 0.025, 0.5, 0x5ce1ff, s * 0.075, 0.35, 0.06); }
  k.mesh(g, { roughness: 0.35 }); lit(g, l);
  const wheels = [-0.58, 0.6].map((z) => { const w = new THREE.Mesh(fatWheel!, mat); w.position.set(0, 0.385, z); w.castShadow = true; g.add(w); return w; });
  return { g, wheels };
}
/** An e-scooter to stand on: a deck with light under it, and a post with a little monster face and ears. */
export function scooterModel(color = 0x22c9a0): RideModel {
  if (!smallWheel) { const k = new Kit(); k.add(new THREE.TorusGeometry(0.11, 0.05, 10, 22), RUBBER, 0, 0, 0, { ry: P / 2 }).cyl(0.085, 0.085, 0.08, 0xffe14d, 0, 0, 0, { rz: P / 2 }, 14).box(0.09, 0.15, 0.03, 0x3a2f55, 0, 0, 0).box(0.09, 0.03, 0.15, 0x3a2f55, 0, 0, 0); smallWheel = k.geo(); }
  const g = new THREE.Group(), k = new Kit(), l = new Kit(), mat = paint();
  k.box(0.3, 0.07, 0.86, color, 0, 0.17, -0.06).box(0.26, 0.015, 0.8, 0x2b2440, 0, 0.212, -0.06).box(0.2, 0.05, 0.3, color, 0, 0.32, -0.53, { rx: 0.25 }).box(0.16, 0.06, 0.26, color, 0, 0.27, 0.42, { rx: -0.75 });
  for (let i = 0; i < 3; i++) k.box(0.2, 0.004, 0.04, 0xffe14d, 0, 0.222, -0.3 + i * 0.2);
  bar(k, color, 0.05, [0, 0.16, 0.58], [0, 0.5, 0.5]); bar(k, 0x3a2f55, 0.036, [0, 0.45, 0.51], [0, 1.16, 0.35]); bar(k, 0x3a2f55, 0.026, [-0.28, 1.17, 0.32], [0.28, 1.17, 0.32]); for (const x of [-0.26, 0.26]) k.cyl(0.04, 0.04, 0.14, 0xff5ca8, x, 1.17, 0.32, { rz: P / 2 });
  k.ball(0.13, color, 0, 1.0, 0.45, { sy: 1.1, sz: 0.75 }); for (const s of [-1, 1]) k.ball(0.055, 0xe6e2d6, s * 0.052, 1.05, 0.535).ball(0.028, 0x20182c, s * 0.052, 1.05, 0.583).ball(0.05, color, s * 0.11, 1.14, 0.44);
  l.ball(0.045, 0xfff3b0, 0, 0.95, 0.545, { sx: 1.5, sz: 0.5 }).box(0.12, 0.04, 0.03, 0xff3b4e, 0, 0.27, -0.66); for (const s of [-1, 1]) l.box(0.02, 0.03, 0.82, 0x5ce1ff, s * 0.152, 0.15, -0.06); bar(l, 0x5ce1ff, 0.012, [0, 0.52, 0.532], [0, 0.86, 0.455]);
  k.mesh(g, { roughness: 0.35 }); lit(g, l);
  const wheels = [-0.52, 0.6].map((z) => { const w = new THREE.Mesh(smallWheel!, mat); w.position.set(0, 0.16, z); w.castShadow = true; g.add(w); return w; });
  return { g, wheels };
}
const beamM = new THREE.MeshBasicMaterial({ color: 0x5ce1ff, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
const beamG = new THREE.CylinderGeometry(0.13, 0.26, 0.3, 18, 1, true).translate(0, -0.15, 0);
/** A hoverboard: it floats a hand above the ground on two blue beams. */
export function hoverModel(color = 0x7a5cff): RideModel {
  const g = new THREE.Group(), k = new Kit(), l = new Kit(), y = 0.38;
  k.box(0.4, 0.07, 0.8, color, 0, y, 0).cyl(0.2, 0.2, 0.07, color, 0, y, 0.4, {}, 22).cyl(0.2, 0.2, 0.07, color, 0, y, -0.4, {}, 22).box(0.32, 0.014, 0.9, 0x2b2440, 0, y + 0.04, 0);
  k.cone(0.1, 0.3, 0xffe14d, 0, y + 0.02, 0.66, { rx: P / 2 }, 14); for (const s of [-1, 1]) { k.box(0.03, 0.2, 0.22, 0xff5ca8, s * 0.17, y + 0.12, -0.48, { rx: -0.4, rz: -s * 0.25 }).ball(0.055, 0xe6e2d6, s * 0.09, y + 0.05, 0.52).ball(0.028, 0x20182c, s * 0.09, y + 0.075, 0.558); }
  for (const z of [-0.36, 0.36]) { k.cyl(0.17, 0.13, 0.08, 0x5b6480, 0, y - 0.07, z, {}, 20); l.cyl(0.12, 0.12, 0.03, 0x9ff0ff, 0, y - 0.115, z, {}, 20); }
  for (const s of [-1, 1]) l.box(0.025, 0.03, 0.8, s > 0 ? 0xff5ca8 : 0x5ce1ff, s * 0.205, y, 0); l.box(0.05, 0.016, 0.6, 0x5cffb0, 0, y + 0.043, 0);
  k.mesh(g, { roughness: 0.3 }); lit(g, l);
  for (const z of [-0.36, 0.36]) { const b = new THREE.Mesh(beamG, beamM); b.position.set(0, y - 0.12, z); b.renderOrder = 3; g.add(b); }
  return { g, wheels: [] };
}
/** Where e-scooters stand: a glowing mat with a rail and a post with a picture, for n scooters side by side. */
export function dockModel(n: number): THREE.Group {
  const g = new THREE.Group(), k = new Kit(), l = new Kit(), w = n * 0.95 + 0.5;
  k.box(w, 0.05, 1.7, 0x3a3f5c, 0, 0.025, 0).box(w, 0.09, 0.1, 0x6d7690, 0, 0.42, -0.86); for (let i = 0; i <= n; i++) k.cyl(0.035, 0.035, 0.42, 0x6d7690, -w / 2 + 0.25 + i * 0.95, 0.21, -0.86);
  for (let i = 0; i < n; i++) l.box(0.5, 0.012, 1.3, [0x5cffb0, 0x5ce1ff, 0xff8ac4][i % 3], -w / 2 + 0.72 + i * 0.95, 0.056, -0.05);
  k.cyl(0.05, 0.06, 2.3, 0x6d7690, w / 2 - 0.1, 1.15, -0.86).cyl(0.42, 0.42, 0.09, 0x2ec4b6, w / 2 - 0.1, 2.45, -0.86, { rx: P / 2 }, 26); l.add(new THREE.TorusGeometry(0.42, 0.035, 8, 30), 0x5cffb0, w / 2 - 0.1, 2.45, -0.86);
  // a lightning bolt on the sign, on both sides
  for (const s of [-1, 1]) l.box(0.1, 0.3, 0.02, 0xffe14d, w / 2 - 0.05, 2.55, -0.86 + s * 0.055, { rz: -0.4 }).box(0.24, 0.07, 0.02, 0xffe14d, w / 2 - 0.1, 2.45, -0.86 + s * 0.055).box(0.1, 0.3, 0.02, 0xffe14d, w / 2 - 0.15, 2.35, -0.86 + s * 0.055, { rz: -0.4 });
  k.mesh(g, { roughness: 0.6 }); lit(g, l); return g;
}
/** Shapes that many of one colour share: made once, then copied. */
const once = new Map<string, RideModel>();
function shared(key: string, make: () => RideModel): RideModel {
  let m = once.get(key); if (!m) once.set(key, m = make());
  const g = m.g.clone(); return { g, wheels: g.children.filter((o) => o.userData.wheel) };
}
let bigWheel: THREE.BufferGeometry | null = null;
/** A quad bike: four big soft tyres that roll over anything, a grinning face, horns, and a rack with a flag at the back. */
export const quadModel = (color = 0xff8a1f): RideModel => shared('quad' + color, () => {
  if (!bigWheel) { const k = new Kit(); k.add(new THREE.TorusGeometry(0.25, 0.15, 12, 24), RUBBER, 0, 0, 0, { ry: P / 2, sx: 1.25 }).cyl(0.17, 0.17, 0.2, 0xffe14d, 0, 0, 0, { rz: P / 2 }, 18).cyl(0.07, 0.07, 0.24, 0x3a2f55, 0, 0, 0, { rz: P / 2 }, 12); for (let i = 0; i < 12; i++) { const a = (i / 12) * P * 2; k.box(0.32, 0.07, 0.09, 0x353042, 0, Math.sin(a) * 0.39, Math.cos(a) * 0.39, { rx: -a }); } for (let i = 0; i < 5; i++) { const a = (i / 5) * P * 2; k.cyl(0.03, 0.03, 0.22, 0x3a2f55, 0, Math.sin(a) * 0.12, Math.cos(a) * 0.12, { rz: P / 2 }, 8); } bigWheel = k.geo(); }
  const g = new THREE.Group(), k = new Kit(), l = new Kit(), D = 0x3a2f55, mat = paint();
  // the belly, the seat, the fenders over the tyres
  k.box(0.42, 0.26, 1.3, D, 0, 0.56, 0).ball(0.3, color, 0, 0.82, 0.36, { sx: 1.0, sy: 0.62, sz: 1.5 }).ball(0.2, D, 0, 0.9, -0.26, { sx: 1.2, sy: 0.5, sz: 2.2 });
  for (const s of [-1, 1]) {
    for (const z of [-0.62, 0.62]) k.add(new THREE.CylinderGeometry(0.5, 0.5, 0.42, 18, 1, true, P * 0.17, P * 0.66), color, s * 0.52, 0.45, z, { rz: P / 2 }).cyl(0.05, 0.05, 0.5, STEEL, s * 0.3, 0.44, z, { rz: P / 2 }, 8);
    k.box(0.22, 0.05, 0.62, D, s * 0.4, 0.46, 0).box(0.1, 0.06, 0.6, color, s * 0.54, 0.47, 0);
    bar(k, STEEL, 0.035, [s * 0.06, 0.95, 0.5], [s * 0.4, 1.16, 0.3]); k.cyl(0.05, 0.05, 0.17, RUBBER, s * 0.42, 1.165, 0.29, { rz: P / 2, ry: 0 });
    // eyes, horns, bumper
    k.ball(0.13, color, s * 0.16, 1.0, 0.72).ball(0.105, 0xf4f0e6, s * 0.17, 1.03, 0.79).ball(0.052, 0x20182c, s * 0.165, 1.035, 0.885).cone(0.055, 0.2, 0xffe14d, s * 0.25, 1.17, 0.68, { rz: -s * 0.5 });
    bar(k, STEEL, 0.03, [s * 0.24, 0.52, 0.66], [s * 0.2, 0.62, 1.1]); bar(k, STEEL, 0.025, [s * 0.28, 0.98, -0.42], [s * 0.28, 0.98, -0.98]);
    l.box(0.14, 0.05, 0.03, 0xff3b4e, s * 0.2, 0.74, -0.92); l.ball(0.055, 0xfff3b0, s * 0.27, 0.8, 0.92, { sz: 0.6 });
  }
  bar(k, STEEL, 0.035, [-0.34, 0.62, 1.12], [0.34, 0.62, 1.12]); bar(k, STEEL, 0.03, [-0.26, 0.5, 1.1], [0.26, 0.5, 1.1]);
  for (const z of [-0.5, -0.72, -0.96]) bar(k, STEEL, 0.02, [-0.28, 0.98, z], [0.28, 0.98, z]);
  // the grin
  k.box(0.38, 0.09, 0.05, 0x20182c, 0, 0.8, 0.86, { rx: -0.35 }); for (let i = 0; i < 5; i++) k.cone(0.032, 0.075, 0xffffff, -0.14 + i * 0.07, 0.815, 0.885, { rx: P });
  k.cyl(0.014, 0.014, 1.0, STEEL, 0.26, 1.48, -0.94).add(new THREE.ConeGeometry(0.13, 0.34, 3), 0xff5ca8, 0.26, 1.88, -1.1, { rx: -P / 2, sx: 0.18 });
  (k.mesh(g, { roughness: 0.38 }).material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; lit(g, l);
  for (const z of [-0.62, 0.62]) for (const s of [-1, 1]) { const w = new THREE.Mesh(bigWheel!, mat); w.position.set(s * 0.54, 0.41, z); w.castShadow = true; w.userData.wheel = true; g.add(w); }
  return { g, wheels: [] };
});
/** A snowmobile: two skis in front, a wide track behind, and a little yeti's face behind the wind shield. */
export const sledModel = (color = 0x18b5a6): RideModel => shared('sled' + color, () => {
  const g = new THREE.Group(), k = new Kit(), l = new Kit(), D = 0x3a2f55, F = 0xf4f7ff;
  // the track, with ribs
  k.box(0.52, 0.2, 1.0, RUBBER, 0, 0.15, -0.5).cyl(0.17, 0.17, 0.52, RUBBER, 0, 0.17, 0.02, { rz: P / 2 }, 16).cyl(0.17, 0.17, 0.52, RUBBER, 0, 0.17, -1.02, { rz: P / 2 }, 16);
  for (let i = 0; i < 9; i++) k.box(0.54, 0.035, 0.05, 0x4a4560, 0, 0.035, 0.0 - i * 0.125);
  // the body: a long nose, a seat, foot boards
  k.ball(0.42, color, 0, 0.56, 0.45, { sx: 0.95, sy: 0.7, sz: 1.75 }).box(0.46, 0.24, 1.1, color, 0, 0.42, -0.5).ball(0.2, D, 0, 0.72, -0.45, { sx: 1.15, sy: 0.6, sz: 2.7 }).box(0.36, 0.2, 0.12, color, 0, 0.78, -1.02, { rx: -0.3 });
  for (const s of [-1, 1]) {
    k.box(0.16, 0.05, 1.0, D, s * 0.33, 0.33, -0.25); bar(k, STEEL, 0.035, [s * 0.2, 0.45, 0.72], [s * 0.45, 0.14, 0.78]); bar(k, STEEL, 0.03, [s * 0.2, 0.36, 0.45], [s * 0.45, 0.14, 0.7]);
    k.box(0.17, 0.045, 1.05, 0xffe14d, s * 0.46, 0.05, 0.75).box(0.17, 0.045, 0.34, 0xffe14d, s * 0.46, 0.13, 1.38, { rx: -0.55 }).box(0.05, 0.09, 0.3, D, s * 0.46, 0.11, 0.76);
    bar(k, STEEL, 0.03, [s * 0.05, 0.86, 0.34], [s * 0.36, 1.02, 0.2]); k.cyl(0.045, 0.045, 0.16, RUBBER, s * 0.38, 1.025, 0.19, { rz: P / 2 });
    // the face: fur, eyes
    k.ball(0.115, F, s * 0.17, 0.78, 0.98).ball(0.085, 0xffffff, s * 0.165, 0.81, 1.06).ball(0.042, 0x20182c, s * 0.155, 0.81, 1.135).ball(0.1, F, s * 0.33, 0.74, 0.72);
    l.ball(0.05, 0xfff3b0, s * 0.27, 0.6, 1.07, { sz: 0.6 }).box(0.14, 0.05, 0.03, 0xff3b4e, s * 0.13, 0.5, -1.06);
  }
  k.ball(0.16, F, 0, 0.62, 1.1, { sx: 1.5, sy: 0.6, sz: 0.7 }).box(0.2, 0.05, 0.05, 0x20182c, 0, 0.6, 1.2); for (const x of [-0.05, 0.05]) k.cone(0.026, 0.06, 0xffffff, x, 0.6, 1.225, { rx: P });
  k.add(new THREE.CylinderGeometry(0.34, 0.42, 0.34, 18, 1, true, -P * 0.4, P * 0.8), 0xaee4ff, 0, 1.0, 0.26, { rx: -0.35 });
  const m = k.mesh(g, { roughness: 0.35 }); (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; lit(g, l);
  return { g, wheels: [] };
});
