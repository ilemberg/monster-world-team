// Everything a giant baby needs in mission 7, as big as a car or bigger: his footprint, the dummy he
// lost, a tower of real cars, the milk cannon and his bottle with a scale on it, wooden blocks, rubber
// ducks with numbers or words, the cradle, and the balance that hangs over it.
import * as THREE from 'three';
import { bakeObject } from '../../actors/bake';
import { makeStyle, paints, type CarStyle } from '../carModel';
import { decoMat } from '../year/deco';
import { Mold, PI, TAU, V, type Stage } from '../tales/stage';

// ---------- the clues ----------
/** a bare foot pressed into the ground, 3 m from the heel (-z) to the tip of the big toe (+z) */
export function footprint(q: Mold, c = 0x6b4a36, rim = 0x9a7254) {
  // the outline of the sole: half as wide as long at the ball of the foot, narrow in the middle, a round heel
  const side = (z: number, inner: boolean) => { const u = (z + 1.5) / 2.55, heel = 0.5 * Math.sqrt(Math.max(0, 1 - ((u - 0.2) / 0.2) ** 2)), mid = 0.5 + (inner ? -0.17 : -0.02) * Math.sin(Math.min(1, Math.max(0, (u - 0.2) / 0.42)) * PI) + 0.26 * Math.max(0, Math.min(1, (u - 0.35) / 0.4)); return u < 0.2 ? heel : u > 0.82 ? 0.76 * Math.sqrt(Math.max(0, 1 - ((u - 0.82) / 0.18) ** 2)) : mid; };
  const sole = (w: number) => { const l: number[][] = [], n = 30; for (let i = 0; i <= n; i++) { const z = -1.5 + i / n * 2.55; l.push([-side(z, true) - w, -z]); } for (let i = n; i >= 0; i--) { const z = -1.5 + i / n * 2.55; l.push([side(z, false) + w, -z]); } return l; };
  q.slab(sole(0.07), 0.03, rim, 0, 0.025, 0, { rx: -PI / 2 }).slab(sole(0), 0.03, c, 0, 0.045, 0, { rx: -PI / 2 });
  for (let i = 0; i < 5; i++) { const x = [-0.5, -0.06, 0.26, 0.54, 0.77][i], z = [1.33, 1.36, 1.24, 1.05, 0.82][i], r = [0.29, 0.18, 0.165, 0.15, 0.135][i]; q.cyl(r + 0.05, r + 0.05, 0.03, rim, x, 0.025, z, { seg: 20 }).cyl(r, r, 0.03, c, x, 0.045, z, { seg: 20 }); }
  return q;
}
/** his dummy, lying on its back */
export const dummy = (q = new Mold()) => q.cyl(0.95, 0.95, 0.18, 0xff6fa8, 0, 0.3, 0, { seg: 34 }).tor(0.95, 0.1, 0xffa8cc, 0, 0.3, 0, { rx: PI / 2, n: 38 }).cyl(0.4, 0.4, 0.26, 0xffd23f, 0, 0.47, 0, { seg: 26 }).tor(0.52, 0.11, 0xffd23f, 0, 0.62, 0.42, { n: 30, rx: PI / 2 - 0.35 }).ball(0.34, 0xf0c49a, 0, 0.1, 0, { seg: 18 });
export const CARS: [CarStyle, number, string][] = [['pickup', 0, 'red'], ['bug', 2, 'yellow'], ['sedan', 1, 'blue'], ['jeep', 3, 'green'], ['van', 4, 'purple'], ['sports', 5, 'orange']];
/** a real car in one shape; made one after the other, so that the game does not wait */
export function carShape(i: number) { const [style, c] = CARS[i], g = makeStyle(style, i % 3, paints[c]), geo = bakeObject(g), n = geo.attributes.position.count; if (!geo.attributes.aG) geo.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); geo.computeBoundingBox(); const b = geo.boundingBox!; geo.translate(0, -b.min.y, 0); return { geo, h: b.max.y - b.min.y }; }

// ---------- milk ----------
/** the town's milk pump: a churn as tall as a door with a handle */
export function pump(S: Stage, at: THREE.Vector3, ry: number) {
  const g = new THREE.Group(); g.position.copy(at); g.rotation.y = ry; S.group.add(g); S.after(() => g.removeFromParent());
  S.mesh(new Mold().spin([[0.02, 0], [1.0, 0], [1.05, 0.2], [1.05, 1.9], [0.62, 2.45], [0.6, 2.75], [0.76, 2.95], [0.02, 2.95]], 0xc3cad6, 0, 0, 0, { seg: 36 }).tor(1.06, 0.07, 0x5cb8ff, 0, 0.55, 0, { rx: PI / 2, n: 40 }).tor(1.06, 0.07, 0x5cb8ff, 0, 1.75, 0, { rx: PI / 2, n: 40 }).cyl(0.5, 0.5, 0.05, 0xffffff, 0, 1.15, 1.04, { rx: PI / 2, seg: 26 }).ball(0.2, 0x2b2b3a, -0.18, 1.3, 1.08, { sz: 0.2 }).ball(0.17, 0x2b2b3a, 0.22, 1.0, 1.08, { sz: 0.2 }).tube([[0, 2.9, 0], [0, 3.35, 0], [0, 3.5, 0.5], [0, 3.3, 1.2], [0, 3.0, 1.35]], 0.13, 0xffc928, { n: 24, seg: 10 }), 0, 0, 0, 0, g);
  const arm = S.mesh(new Mold().tube([[0, 0, 0], [0.7, 0.1, 0], [1.5, -0.1, 0]], 0.075, 0xffc928, { n: 14, seg: 8 }).ball(0.2, 0xff4f7a, 1.55, -0.1, 0, { seg: 16 }), 0.55, 2.35, 0.2, 0, g); S.solid(new S.k.RAPIER.ColliderDesc(new S.k.RAPIER.Cylinder(1.5, 1.05)).setTranslation(at.x, at.y + 1.5, at.z));
  let k = 0; S.every((dt) => { k = Math.max(0, k - dt * 3); arm.rotation.z = 0.45 - Math.sin(k * PI) * 0.95; }); return { g, push() { k = 1; }, spout: () => g.localToWorld(V(0, 3.0, 1.4)) };
}
/** a cannon that shoots milk */
export function cannon(S: Stage, at: THREE.Vector3, ry: number) {
  const g = new THREE.Group(), top = new THREE.Group(); g.position.copy(at); g.rotation.y = ry; top.position.y = 1.15; g.add(top); S.group.add(g); S.after(() => g.removeFromParent());
  S.mesh(new Mold().cyl(0.95, 1.05, 0.3, 0x3f6fd8, 0, 0.3, 0, { seg: 30 }).cyl(0.5, 0.7, 0.7, 0x5c8cf0, 0, 0.75, 0, { seg: 26 }), 0, 0, 0, 0, g); { const q = new Mold(); for (const s of [-1, 1]) q.tor(0.5, 0.13, 0x2b2f42, s * 0.95, 0.5, 0, { ry: PI / 2, n: 26 }).cyl(0.36, 0.36, 0.1, 0xffc928, s * 0.95, 0.5, 0, { rz: PI / 2, seg: 20 }); S.mesh(q, 0, 0, 0, 0, g); }
  { const q = new Mold(); q.spin([[0.02, -0.7], [0.4, -0.62], [0.52, -0.2], [0.44, 0.5], [0.36, 1.5], [0.46, 1.62], [0.46, 1.85], [0.3, 1.85], [0.3, 1.6]], 0xf4f0e2, 0, 0.35, 0, { rx: PI / 2 - 0.42, seg: 30 }); for (let i = 0; i < 7; i++) { const a = i * 2.4, u = -0.3 + i * 0.27; q.at(0, 0.35, 0, 0, 1, () => { q.ball(0.17, 0x2b2b3a, Math.sin(a) * 0.42, u, Math.cos(a) * 0.42, { sy: 1.2, seg: 10 }); }, { rx: PI / 2 - 0.42 }); } S.mesh(q, 0, 0, 0, 0, top); }
  return { g, top, /** where the milk comes out */ nose: () => top.localToWorld(V(0, 0.35 + Math.sin(0.42) * 1.8, Math.cos(0.42) * 1.8)) };
}
/** faces that look inwards, for a glass that is open to the front */
function innerHalf(r0: number, r1: number, h: number, a0: number, al: number) { const g = new THREE.CylinderGeometry(r0, r1, h, 26, 1, true, a0, al).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const a of [p, n]) for (let c = 0; c < 3; c++) { const v = a.array as Float32Array, j = (i + 1) * 3 + c, k = (i + 2) * 3 + c, t = v[j]; v[j] = v[k]; v[k] = t; } for (let i = 0; i < n.array.length; i++) (n.array as Float32Array)[i] *= -1; return g; }
export const BOTTLE = { r: 1.0, h: 3.1 };
/** His bottle. The front (+z) is open, so one sees how full it is; `max` is what fits in, `marks` the
 *  lines on it: how much, how long the line is, and what is written next to it. */
export function bottle(S: Stage, max: number, marks: { v: number; w: number; t?: string }[]) {
  const g = new THREE.Group(), { r, h } = BOTTLE; S.group.add(g); S.after(() => g.removeFromParent()); const q = new Mold(); q.add(innerHalf(r, r, h, PI * 0.5, PI), 0x9fc8e8, 0, h / 2 + 0.12, 0, { g: 0.12 }).add(new THREE.CylinderGeometry(r + 0.05, r + 0.05, h, 26, 1, true, PI * 0.5, PI), 0x7fb4e0, 0, h / 2 + 0.12, 0).cyl(r + 0.1, r + 0.1, 0.16, 0x3f8fe0, 0, 0.08, 0, { seg: 34 }).tor(r + 0.05, 0.09, 0x3f8fe0, 0, h + 0.12, 0, { rx: PI / 2, n: 38 }); for (const s of [-1, 1]) q.tube([[s * (r + 0.03), 0.1, 0], [s * (r + 0.03), h + 0.1, 0]], 0.06, 0x3f8fe0, { n: 3, seg: 8 }); S.mesh(q, 0, 0, 0, 0, g);
  const milk = S.mesh(new Mold().cyl(r - 0.08, r - 0.08, 1, 0xd3d5ce, 0, 0.5, 0, { seg: 34 }), 0, 0.17, 0, 0, g); milk.castShadow = false; const lines = new Mold(), y = (v: number) => 0.17 + v / max * (h - 0.1); for (const m of marks) lines.box(m.w, 0.05, 0.05, 0x1f3f7a, -r + 0.12 + m.w / 2, y(m.v), Math.sqrt(Math.max(0.01, r * r - (r - 0.12 - m.w * 0.5) ** 2)) + 0.03); S.mesh(lines, 0, 0, 0, 0, g);
  for (const m of marks) if (m.t) S.label(m.t, 0.34 + m.t.length * 0.24, 0.52, '#fffbef', '#1f3f7a', g, -r - 0.32 - m.t.length * 0.12, y(m.v), 0.1);
  const o = { g, level: 0, max }; S.every(() => { const k = Math.max(0.001, o.level / max * (h - 0.1)); milk.scale.y = k; milk.visible = o.level > 0; }); return o;
}
/** many little drops, thrown along any way: `n` of them from 0 to 1 */
export function drops(S: Stage, n: number, r: number, c = 0xd8dad2) { const o = new THREE.InstancedMesh(new Mold().ball(r, c, 0, 0, 0, { seg: 9 }).geo(), decoMat(), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(); o.count = 0; o.frustumCulled = false; o.userData.noCollide = o.userData.noHide = true; S.group.add(o); S.after(() => { o.removeFromParent(); o.geometry.dispose(); o.dispose(); }); return { o, set(f: ((u: number, i: number) => THREE.Vector3) | null, t = 0, s = 1) { o.count = f ? n : 0; if (!f) return; for (let i = 0; i < n; i++) { const u = ((i + t * n) % n) / n, k = s * (0.75 + ((i * 7) % 5) * 0.12); o.setMatrixAt(i, m.compose(f(u, i), q, V(k, k, k))); } o.instanceMatrix.needsUpdate = true; } }; }
