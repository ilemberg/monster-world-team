// The small fast boats: a speedboat with a monster face. Its own space: +z is the bow, y 0 the water.
import * as THREE from 'three';
import { Kit } from './kit';
import { flame } from './planeModel';

const WHITE = 0xd8d4ca, INK = 0x1f2338, STEEL = 0xb4bcc9, TEAK = 0xb98a58;
/** half the hull's width at z */
const wide = (z: number) => (z > 0.2 ? 1.32 * Math.sqrt(Math.max(0, 1 - ((z - 0.2) / 3.9) ** 2)) : 1.32 - Math.max(0, -z - 1) * 0.05);
/** a skin over cross sections between two heights */
function skin(prof: [number, number][]) {
  const rows = 26, P: number[] = [], pt = (r: number, i: number, s: number) => { const z = -3.3 + (r / rows) * 7.4, w = Math.max(0.015, wide(z)), [u, y] = prof[i], bow = Math.max(0, (z - 1.2) / 2.9); return [s * w * u * (1 - bow * 0.3 * (1 - Math.max(0, Math.min(1, y)))), y > 0 ? y * (1 + bow * bow * 0.32) : y * (1 - bow * bow * 0.9), z + Math.max(0, y) * bow * 0.35]; };
  for (const s of [-1, 1]) for (let i = 0; i < prof.length - 1; i++) {
    for (let r = 0; r < rows; r++) { const a = pt(r, i, s), b = pt(r + 1, i, s), c = pt(r + 1, i + 1, s), d = pt(r, i + 1, s); if (s > 0) P.push(...a, ...c, ...b, ...a, ...d, ...c); else P.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const a = pt(0, i, s), d = pt(0, i + 1, s), m0 = [0, a[1], a[2]], m1 = [0, d[1], d[2]]; if (s > 0) P.push(...a, ...m0, ...m1, ...a, ...m1, ...d); else P.push(...a, ...m1, ...m0, ...a, ...d, ...m1);
  }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.computeVertexNormals(); return h;
}
function deck(y: number, inset: number, z0: number, z1: number) { const s = new THREE.Shape(), pts: [number, number][] = []; for (let i = 0; i <= 26; i++) { const z = z0 + ((z1 - z0) * i) / 26; pts.push([Math.max(0.02, wide(z) - inset), z]); } pts.forEach(([a, b], i) => (i ? s.lineTo(a, -b) : s.moveTo(a, -b))); [...pts].reverse().forEach(([a, b]) => s.lineTo(-a, -b)); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0); }

let glass: THREE.MeshStandardMaterial | null = null;
export function makeSpeedBoat(color: number, trim: number) {
  const g = new THREE.Group(), k = new Kit();
  k.add(skin([[0, -0.5], [0.6, -0.36], [0.92, 0.05]]), INK).add(skin([[0.92, 0.05], [0.97, 0.3]]), trim).add(skin([[0.97, 0.3], [1.02, 0.62], [1, 0.9]]), color);
  // the front deck with two stripes, the open part with a wooden floor, the back deck
  k.add(deck(0.9, 0, 0.9, 4.1), WHITE).box(0.26, 0.02, 2.3, trim, -0.24, 0.915, 2.1).box(0.26, 0.02, 2.3, trim, 0.24, 0.915, 2.1).add(deck(0.22, 0.04, -2.4, 1.0), TEAK).add(deck(0.9, 0, -3.3, -2.2), WHITE).box(2.5, 0.68, 0.06, WHITE, 0, 0.56, -2.2).box(2.5, 0.68, 0.06, WHITE, 0, 0.56, 0.9);
  for (const s of [-1, 1]) for (let z = -2.2; z < 0.9; z += 0.62) k.box(0.13, 0.09, 0.64, WHITE, s * (wide(z + 0.31) - 0.04), 0.92, z + 0.31, { ry: s * Math.atan2(wide(z + 0.62) - wide(z), 0.62) });
  // the driver's seat, a bench at the back, the dashboard and the wheel
  k.box(0.86, 0.2, 0.66, trim, 0, 0.5, -0.5).box(0.86, 0.66, 0.16, trim, 0, 0.88, -0.9, { rx: -0.14 }).box(0.5, 0.3, 0.4, INK, 0, 0.32, -0.5); k.box(2.1, 0.18, 0.6, trim, 0, 0.52, -1.85).box(2.1, 0.45, 0.14, trim, 0, 0.78, -2.12);
  k.box(2.3, 0.3, 0.42, INK, 0, 0.84, 0.72, { rx: 0.35 }); for (const [x, c] of [[-0.85, 0xffffff], [-0.6, 0xffc928], [0.6, 0x9fe0ff], [0.85, 0xff5d73]]) k.cyl(0.09, 0.09, 0.04, c, x, 1.0, 0.56, { rx: 1.0 }, 12);
  k.add(new THREE.TorusGeometry(0.24, 0.035, 8, 20), TEAK, 0, 0.95, 0.28, { rx: -0.45 }).cyl(0.03, 0.03, 0.4, STEEL, 0, 0.88, 0.44, { rx: 1.1 });
  // the wing over the back and two motors
  for (const s of [-1, 1]) k.box(0.1, 0.95, 0.42, color, s * 0.98, 1.35, -2.75, { rx: -0.25 }).cyl(0.26, 0.22, 0.75, INK, s * 0.5, 0.98, -3.45, {}, 14).ball(0.27, color, s * 0.5, 1.36, -3.45, { sy: 0.6 }).box(0.14, 1.1, 0.28, INK, s * 0.5, 0.2, -3.5); k.box(2.3, 0.09, 0.6, trim, 0, 1.83, -2.88, { rx: 0.1 });
  k.cyl(0.03, 0.03, 0.9, STEEL, 0, 1.2, 3.35).ball(0.08, 0xffc928, 0, 1.68, 3.35); for (const s of [-1, 1]) k.cyl(0.028, 0.028, 1.9, STEEL, s * 0.6, 1.14, 2.55, { rx: Math.PI / 2 - 0.02, rz: s * 0.24 }, 6);
  // the face: two eyes over the bow, a row of teeth
  for (const s of [-1, 1]) { const z = 3.05, x = wide(z) * 0.78; k.ball(0.33, 0xffffff, s * x, 0.95, z, { sx: 0.8 }).ball(0.16, INK, s * (x + 0.16), 0.97, z + 0.19, { sx: 0.7 }).ball(0.05, 0xffffff, s * (x + 0.23), 1.05, z + 0.3); for (let i = 0; i < 5; i++) { const zz = 3.75 - i * 0.24; k.cone(0.075, 0.17, 0xfff6df, s * (wide(zz) * 0.86 + 0.03), 0.3, zz + 0.1, { rx: Math.PI, sx: 0.6 }, 6); } }
  const m = k.mesh(g, { roughness: 0.38 }); m.castShadow = true; glass ??= new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35, depthWrite: false, roughness: 0.1 });
  const w = new Kit(); w.box(1.75, 0.5, 0.03, 0xffffff, 0, 1.2, 0.98, { rx: -0.6 }); for (const s of [-1, 1]) w.box(0.03, 0.4, 0.9, 0xffffff, s * 1.05, 1.1, 0.55, { ry: s * -0.12 }); const wm = new THREE.Mesh(w.geo(), glass); g.add(wm);
  const prop = new THREE.Group(); prop.position.set(0, -0.2, -3.6); g.add(prop);
  return { g, prop, seat: new THREE.Vector3(0, 0.72, -0.5), flames: [-0.5, 0.5].map((x) => flame(g, x, 0.25, -3.75, 0.24, 2.8)) };
}
