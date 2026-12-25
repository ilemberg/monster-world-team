// The trains of the three wild coasters: manta rays you lie under, lava dragons you hang from,
// and bats with seats on their wings that turn head over heels.
import * as THREE from 'three';
import { Kit } from '../kit';
import { shine } from './ride';

const PI = Math.PI;
const done = (k: Kit) => { const g = new THREE.Group(); const m = k.mesh(g, { roughness: 0.42, metalness: 0.08 }); (m.material as THREE.Material).userData.water = true; /* they dive: no snow stays on them */ shine(m, 0.45); return g; };
/** a flat wing: its corners seen from above [x, z], thick at the body and thin at the tip; `s` = which side */
function wing(k: Kit, pts: [number, number][], y: number, c: number, s: number, bend: (x: number) => number, thick = 0.12) {
  const pos: number[] = [], n = pts.length, put = (i: number, t: number) => { const [x, z] = pts[i]; pos.push(s * x, y + bend(x) + t, z); };
  for (let i = 1; i < n - 1; i++) for (const t of [thick, -thick]) { const q = (t > 0) === (s > 0) ? [0, i, i + 1] : [0, i + 1, i]; for (const j of q) put(j, t * (pts[j][0] > pts[0][0] + 0.6 ? 0.15 : 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add(g, c);
}

// ---------- MANTA DIVE: everything hangs under the rails (y 0), the riders lie at y -1.75 ----------
export function mantaCars(n: number) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = new Kit(), first = !i, c = [0x2456d6, 0x7a3ff2, 0x1f9fb8, 0xe0479a][i % 4], d = 0x16307f, w = 0xf3f7ff, X = first ? [0] : [-0.95, 0.95];
    k.box(1.3, 0.34, 1.5, 0x39405a, 0, -0.3, 0).ball(1, c, 0, -0.86, 0.1, { sx: first ? 1.0 : 1.5, sy: 0.36, sz: 1.85 }).ball(1, w, 0, -0.98, 0.15, { sx: first ? 0.8 : 1.25, sy: 0.3, sz: 1.6 });
    for (const s of [-1, 1]) {
      const x0 = first ? 0.6 : 1.1; wing(k, [[x0, 1.3], [x0 + 1.3, 0.7], [x0 + 2.5, -0.5], [x0 + 1.2, -0.45], [x0, -1.2]], -0.85, c, s, (x) => (x - x0) * 0.16); wing(k, [[x0 + 0.9, 0.7], [x0 + 1.35, 0.5], [x0 + 2.45, -0.5], [x0 + 1.5, -0.2]], -0.78, w, s, (x) => (x - x0) * 0.17, 0.09);
      if (first) k.cyl(0.13, 0.2, 0.9, d, s * 0.42, -0.95, 2.1, { rx: PI / 2 - 0.2, ry: -s * 0.25 }, 8).ball(0.24, 0xffffff, s * 0.86, -0.7, 1.35).ball(0.12, 0x10131f, s * 0.95, -0.68, 1.5);
    }
    // the cradle: a soft mat, straps, and handles in front
    for (const x of X) { k.box(0.72, 0.1, 0.9, 0xffc928, x, -1.32, 0).box(0.76, 0.06, 0.12, 0xff5ca8, x, -1.92, 0.08); for (const s of [-1, 1]) k.box(0.06, 0.62, 0.12, 0xff5ca8, x + s * 0.38, -1.62, 0.08); }
    if (i === n) k.cyl(0.03, 0.16, 3.2, d, 0, -0.85, -3.1, { rx: -PI / 2 }, 7);
    return done(k);
  });
}

// ---------- VOLCANO BLAST: seats hang down, feet in the air (hips at y -2.35) ----------
export function lavaCars(n: number) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = new Kit(), c = i % 2 ? 0xff7a2a : 0xd3321f, d = 0x3a2230, y = -2.35; k.box(1.3, 0.34, 1.3, 0x39405a, 0, -0.3, 0).ball(1, c, 0, -0.95, 0, { sx: 0.62, sy: 0.42, sz: 1.5 });
    for (let q = 0; q < 4; q++) k.cone(0.16, 0.42, 0xffc928, 0, -0.52, -0.9 + q * 0.6, {}, 6);
    for (const s of [-1, 1]) {
      const x = s * 0.55; k.box(0.12, 1.3, 0.14, d, x, -1.5, -0.42).box(0.14, 0.9, 0.12, c, x - 0.34, y + 0.35, -0.36).box(0.14, 0.9, 0.12, c, x + 0.34, y + 0.35, -0.36).box(0.8, 0.14, 0.12, 0xffc928, x, y + 0.8, -0.36).box(0.84, 0.14, 0.62, 0xffc928, x, y - 0.16, -0.05).box(0.12, 0.5, 0.1, 0xffc928, x, y + 0.32, 0.3, { rx: 0.25 }).box(0.66, 0.1, 0.1, 0xffc928, x, y + 0.12, 0.36);
      wing(k, [[0.4, 0.5], [1.7, 0.9], [2.3, -0.3], [1.5, -0.1], [1.0, -0.7], [0.4, -0.7]], -0.9, i % 2 ? 0xffc928 : 0xff8a3c, s, (q) => (q - 0.4) * 0.34, 0.06);
    }
    if (!i) { // the dragon's head looks out in front, high enough to see under it
      k.cyl(0.42, 0.6, 1.3, c, 0, -0.75, 1.6, { rx: PI / 2 - 0.25 }).ball(0.72, c, 0, -0.45, 2.4, { sy: 0.8, sz: 1.05 }).ball(0.52, 0xff7a2a, 0, -0.55, 3.05, { sy: 0.62, sz: 1.1 });
      for (const s of [-1, 1]) k.ball(0.25, 0xffe14d, s * 0.45, -0.1, 2.6).ball(0.11, 0x1b1b2f, s * 0.5, -0.08, 2.82).cone(0.16, 0.9, 0xfff2d8, s * 0.42, 0.15, 2.0, { rx: -0.9, rz: -s * 0.3 }, 8).ball(0.1, d, s * 0.2, -0.35, 3.55); for (let q = -2; q <= 2; q++) k.cone(0.07, 0.24, 0xffffff, q * 0.17, -0.9, 3.35 - Math.abs(q) * 0.06, { rx: PI }, 6);
    }
    if (i === n) for (let q = 0; q < 5; q++) k.ball(0.42 - q * 0.07, c, Math.sin(q) * 0.15, -0.9, -1.7 - q * 0.5);
    return done(k);
  });
}

// ---------- BAT FLIP: the rails run under the belly, the seats sit on the wings (hips at x 2.75, y 0.9) ----------
export const WING = { x: 2.75, y: 0.9, z: 0.3 };
export function batCars(n: number) {
  const flips: THREE.Group[] = [], cars = Array.from({ length: n + 1 }, (_, i) => {
    const k = new Kit(), c = i % 2 ? 0x5b3a9e : 0x3b2470, d = 0x24143f, skin = i % 2 ? 0xb06cff : 0x7bff5c; k.box(1.2, 0.3, 1.8, 0x39405a, 0, 0.22, 0).ball(1, c, 0, 0.72, 0, { sx: 0.8, sy: 0.56, sz: 1.45 }).ball(0.6, 0x8d6fd0, 0, 0.52, 0.3, { sx: 0.9, sy: 0.6, sz: 1.4 });
    for (const s of [-1, 1]) {
      k.cyl(0.09, 0.14, 1.9, d, s * 1.45, 0.98, 0.3, { rz: PI / 2 + s * 0.06 }, 8); // the bone that carries the seat
      wing(k, [[0.6, 0.3], [1.9, 0.15], [1.8, -1.1], [1.25, -0.85], [0.6, -1.35]], 0.86, skin, s, (x) => (x - 0.6) * 0.08, 0.05);
      k.ball(0.2, 0xffc928, s * 2.18, 0.94, 0.3);
    }
    if (!i) { k.ball(0.78, c, 0, 1.05, 1.75, { sy: 0.92 }).ball(0.32, 0x8d6fd0, 0, 0.88, 2.42, { sy: 0.7 }); for (const s of [-1, 1]) k.cone(0.4, 1.15, c, s * 0.52, 1.95, 1.6, { rz: -s * 0.35 }, 8).cone(0.22, 0.75, 0xff8fc7, s * 0.52, 1.88, 1.78, { rz: -s * 0.35 }, 8).ball(0.24, 0xffe14d, s * 0.34, 1.24, 2.33).ball(0.1, 0x1b1b2f, s * 0.35, 1.24, 2.54).cone(0.08, 0.34, 0xffffff, s * 0.18, 0.58, 2.42, { rx: PI }, 6); }
    if (i === n) k.cone(0.3, 1.2, d, 0, 0.7, -1.9, { rx: -PI / 2 }, 8);
    const g = done(k), f = new Kit(); for (const s of [-1, 1]) { const x = s * WING.x; f.box(0.8, 1.05, 0.14, 0xff5ca8, x, 0.3, -0.34).ball(0.34, 0xff5ca8, x, 0.92, -0.34, { sy: 0.7, sz: 0.5 }).box(0.8, 0.16, 0.7, 0xffc928, x, -0.18, -0.02).box(0.12, 0.62, 0.1, 0x5ce1e6, x - 0.22, 0.3, 0.32).box(0.12, 0.62, 0.1, 0x5ce1e6, x + 0.22, 0.3, 0.32).box(0.62, 0.1, 0.12, 0x5ce1e6, x, 0.05, 0.36).box(0.6, 0.08, 0.3, 0x39405a, x, -0.92, 0.42); for (const q of [-1, 1]) f.box(0.08, 0.86, 0.08, 0x39405a, x + q * 0.38, -0.52, 0.24, { rx: -0.35 }); }
    const w = done(f); w.position.set(0, WING.y, WING.z); g.add(w); flips.push(w); return g;
  });
  return { cars, flips };
}
