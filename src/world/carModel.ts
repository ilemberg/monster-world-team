// The monster cars: six body styles with real shapes (arches, pillars, bumpers, mirrors, a
// dashboard and seats inside) and the monster face at the front. Everything with the same
// finish is one mesh, so a detailed car costs only seven draw calls.
import * as THREE from 'three';
import { Kit } from './kit';
import { bigCar, type BigStyle } from './bigCars';
import { isRace, raceCar, type RaceStyle } from './isles/race/raceCars';

export type CarStyle = 'bug' | 'sedan' | 'pickup' | 'van' | 'sports' | 'jeep' | 'minivan' | 'police' | 'monster' | BigStyle | RaceStyle;
export interface CarParts {
  style: CarStyle; van: boolean;
  /** half its width, height and length */
  half: { x: number; y: number; z: number };
  /** where the driver sits: to the side, up, forward */
  sit: [number, number, number];
  wheelR: number;
  /** how fast it goes and turns, next to an ordinary car */
  go: number; turn: number;
  /** what it is called on the button */
  name: string;
  /** flashing lights (left, right), and the part that moves: a ladder, a tipper, back doors */
  siren?: THREE.Mesh[]; ladder?: THREE.Group; tip?: THREE.Group; back?: THREE.Group[];
  glass: THREE.Mesh; lamps: THREE.Mesh; body: THREE.Mesh; front: THREE.Mesh[]; rear: THREE.Mesh;
  /** how high the roof is, for things that pop up over the car */
  roof: number;
  /** the foot of the windscreen and how far it leans back, for the wipers */
  screen: { y: number; z: number; lean: number };
}
const COLORS = [0xff5d73, 0x3dbeff, 0xffc928, 0x7bdc6a, 0xb388ff, 0xff8a3c, 0x2ec4b6, 0xff7ac8];
export const INK = 0x20222e, RUBBER = 0x24242c, CHROME = 0xc9d2de, SEAT = 0x6b4a3a, TOOTH = 0xfff6df, PLATE = 0xfff3b0;
const W = 0.92; // half the body's width

export const trimM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
/** every car's lamps: they glow in their own colours at night */
export const lampM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0 });
lampM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); };
/** lamps switched on */
export const litM = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.6, 1.35) });
export const glassM = new THREE.MeshStandardMaterial({ color: 0x35506e, roughness: 0.32, metalness: 0.15 });
/** windows you can see through, for the car the child is driving */
export const clearM = new THREE.MeshStandardMaterial({ color: 0xaecbe4, roughness: 0.45, envMapIntensity: 0.4, transparent: true, opacity: 0.13, depthWrite: false });
export const paints = COLORS.map((c) => new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: 0.5, metalness: 0.1, clearcoat: 0.3, clearcoatRoughness: 0.55 }));

/** A side view (forward, up) pushed out to a width, with rounded edges. */
export function slab(pts: [number, number][], half: number, arches: boolean | [number, number, number][], bevel = 0.09) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  // [where, how high the axle is, how big the arch]
  if (arches) for (const [z, y, r] of arches === true ? [[-1.38, 0.4, 0.53], [1.38, 0.4, 0.53]] : arches) { const a = Math.asin(Math.max(-1, Math.min(1, (pts[0][1] - y) / r))), w = Math.cos(a) * r; s.lineTo(z - w, pts[0][1]); s.absarc(z, y, r, Math.PI - a, a, true); }
  // corners are rounded: stop a little short, curve round, carry on
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[(i + 1) % pts.length], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(0.16, la * 0.45, lc * 0.45);
    s.lineTo(b[0] + ((a[0] - b[0]) / la) * k, b[1] + ((a[1] - b[1]) / la) * k); s.quadraticCurveTo(b[0], b[1], b[0] + ((c[0] - b[0]) / lc) * k, b[1] + ((c[1] - b[1]) / lc) * k);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: half * 2 - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -(half - bevel)); g.rotateY(-Math.PI / 2); return g;
}
export const bar = (k: Kit, c: number, a: number[], b: number[], w: number) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.BoxGeometry(w, l, w);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  k.add(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};

interface Shape { low: [number, number][]; cab: [number, number][]; belt: number; roof: number; cabHalf: number }
type Small = Exclude<CarStyle, BigStyle | RaceStyle | 'monster'>;
const SHAPES: Record<Small, Shape> = {
  bug: { low: [[-2.1, 0.4], [2.1, 0.4], [2.18, 0.72], [1.95, 1.0], [1.5, 1.12], [0.9, 1.16], [-1.2, 1.18], [-1.75, 1.08], [-2.1, 0.8]], cab: [[-1.45, 1.12], [-1.1, 1.62], [-0.65, 1.82], [0.1, 1.82], [0.55, 1.62], [0.95, 1.12]], belt: 1.14, roof: 1.84, cabHalf: 0.74 },
  sedan: { low: [[-2.2, 0.38], [2.15, 0.38], [2.24, 0.7], [2.1, 0.92], [0.95, 1.06], [-1.35, 1.1], [-2.1, 1.05], [-2.25, 0.75]], cab: [[-1.55, 1.04], [-1.05, 1.68], [0.2, 1.7], [0.98, 1.04]], belt: 1.08, roof: 1.72, cabHalf: 0.76 },
  pickup: { low: [[-2.25, 0.45], [2.15, 0.45], [2.24, 0.8], [2.1, 1.05], [0.95, 1.14], [-0.75, 1.16], [-0.8, 0.82], [-2.25, 0.82]], cab: [[-0.72, 1.1], [-0.62, 1.78], [0.25, 1.8], [0.92, 1.1]], belt: 1.14, roof: 1.82, cabHalf: 0.78 },
  van: { low: [[-2.2, 0.38], [2.15, 0.38], [2.24, 0.7], [2.08, 1.0], [1.35, 1.12], [-2.18, 1.14]], cab: [[-2.12, 1.08], [-2.06, 2.12], [-1.9, 2.22], [0.6, 2.22], [0.85, 2.1], [1.36, 1.08]], belt: 1.12, roof: 2.24, cabHalf: 0.84 },
  sports: { low: [[-2.2, 0.34], [2.25, 0.34], [2.36, 0.52], [2.1, 0.76], [1.0, 0.98], [-1.2, 1.06], [-2.1, 1.08], [-2.25, 0.8]], cab: [[-1.7, 1.02], [-0.95, 1.56], [0.0, 1.6], [0.98, 0.96]], belt: 1.0, roof: 1.62, cabHalf: 0.72 },
  jeep: { low: [[-2.05, 0.5], [2.05, 0.5], [2.12, 0.78], [2.08, 1.16], [0.95, 1.2], [-2.05, 1.2]], cab: [[-1.9, 1.16], [-1.86, 1.88], [0.55, 1.9], [0.86, 1.16]], belt: 1.18, roof: 1.92, cabHalf: 0.8 },
  minivan: { low: [[-2.3, 0.38], [2.15, 0.38], [2.27, 0.66], [2.1, 0.94], [1.5, 1.08], [-2.26, 1.12]], cab: [[-2.18, 1.06], [-2.02, 1.72], [-1.8, 1.86], [0.35, 1.88], [0.66, 1.76], [1.5, 1.03]], belt: 1.09, roof: 1.9, cabHalf: 0.82 },
  police: { low: [[-2.25, 0.38], [2.2, 0.38], [2.3, 0.7], [2.14, 0.94], [0.95, 1.08], [-1.35, 1.12], [-2.15, 1.08], [-2.3, 0.75]], cab: [[-1.6, 1.06], [-1.1, 1.72], [0.2, 1.75], [0.98, 1.05]], belt: 1.1, roof: 1.77, cabHalf: 0.77 },
};

type Geos = { body: THREE.BufferGeometry; trim: THREE.BufferGeometry; glass: THREE.BufferGeometry; lamps: THREE.BufferGeometry };
const cache = new Map<string, Geos>();
let wheelG: { l: THREE.BufferGeometry; r: THREE.BufferGeometry; rear: THREE.BufferGeometry } | null = null;

export function wheels() {
  if (wheelG) return wheelG;
  const one = (k: Kit, x: number, z: number, side: number) => {
    k.add(new THREE.TorusGeometry(0.29, 0.125, 10, 24), RUBBER, x, 0, z, { ry: Math.PI / 2, sz: 1.25 });
    k.cyl(0.27, 0.27, 0.2, 0x3b3e4a, x, 0, z, { rz: Math.PI / 2 }, 20);
    k.cyl(0.24, 0.2, 0.06, CHROME, x + side * 0.12, 0, z, { rz: -side * Math.PI / 2 }, 20);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; k.box(0.05, 0.19, 0.06, 0x5b6070, x + side * 0.15, Math.cos(a) * 0.12, z + Math.sin(a) * 0.12, { rx: a }); }
    k.ball(0.055, 0xffc928, x + side * 0.16, 0, z);
  };
  const L = new Kit(), R = new Kit(), B = new Kit();
  one(L, 0, 0, 1); one(R, 0, 0, -1); one(B, 0.86, 0, 1); one(B, -0.86, 0, -1);
  B.cyl(0.05, 0.05, 1.6, INK, 0, 0, 0, { rz: Math.PI / 2 }, 8);
  return (wheelG = { l: L.geo(), r: R.geo(), rear: B.geo() });
}

function build(style: Small, acc: number): Geos {
  const key = style + acc, was = cache.get(key); if (was) return was;
  const S = SHAPES[style], P = 0xffffff, body = new Kit(), trim = new Kit(), glass = new Kit(), lamps = new Kit();
  body.add(slab(S.low, W, true), P);
  // the cabin: glass all round, a painted roof and pillars, a darker belt line under the windows
  glass.add(slab(S.cab, S.cabHalf, false, 0.05), P);
  const c = S.cab, n = c.length, front = c[n - 1], fTop = c[n - 2], back = c[0], bTop = c[1], h = S.cabHalf + 0.005;
  const top = c.filter((p) => p[1] > S.roof - 0.25), z0 = Math.min(...top.map((p) => p[0])), z1 = Math.max(...top.map((p) => p[0]));
  body.add(slab([[z0 - 0.04, S.roof - 0.09], [z1 + 0.06, S.roof - 0.09], [z1 - 0.06, S.roof + 0.03], [z0 + 0.1, S.roof + 0.03]], S.cabHalf + 0.03, false, 0.04), P);
  for (const s of [-1, 1]) {
    bar(body, P, [s * h, front[1], front[0]], [s * (h - 0.02), fTop[1], fTop[0]], 0.09);
    if (fTop[1] < S.roof - 0.1) bar(body, P, [s * (h - 0.02), fTop[1], fTop[0]], [s * (h - 0.03), S.roof - 0.05, z1], 0.09);
    bar(body, P, [s * h, back[1], back[0] + 0.05], [s * (h - 0.02), bTop[1], bTop[0] + 0.05], 0.13);
    if (bTop[1] < S.roof - 0.1) bar(body, P, [s * (h - 0.02), bTop[1], bTop[0] + 0.05], [s * (h - 0.03), S.roof - 0.05, z0], 0.12);
    const mid = style === 'pickup' ? -0.55 : -0.42;
    if (style !== 'pickup') bar(body, P, [s * h, S.belt - 0.04, mid], [s * (h - 0.01), S.roof - 0.06, mid], 0.1);
    if (style === 'van') body.box(0.05, 0.95, 1.5, P, s * (h + 0.0), S.belt + 0.5, -1.3); // the van's closed back
    trim.box(0.02, 0.035, 2.7, CHROME, s * (W + 0.005), S.belt - 0.12, -0.2);                 // chrome line
    trim.box(0.05, 0.1, 1.7, INK, s * (W - 0.02), 0.42, 0);                                      // side step
    for (const z of [0.86, mid + 0.02]) trim.box(0.012, S.belt - 0.62, 0.02, 0x3a3440, s * (W + 0.004), S.belt / 2 + 0.24, z); // door edges
    trim.box(0.035, 0.045, 0.17, CHROME, s * (W + 0.02), S.belt - 0.2, mid + 0.2);            // handle
    // wing mirrors
    bar(trim, INK, [s * (W - 0.06), S.belt + 0.02, 0.8], [s * (W + 0.14), S.belt + 0.12, 0.76], 0.05);
    body.ball(0.12, P, s * (W + 0.17), S.belt + 0.14, 0.77, { sx: 0.8, sz: 0.6 });
    trim.box(0.15, 0.13, 0.02, CHROME, s * (W + 0.17), S.belt + 0.14, 0.7);
    // arches edged in dark rubber
    for (const z of [-1.38, 1.38]) trim.add(new THREE.TorusGeometry(0.53, 0.035, 6, 18, Math.PI), INK, s * (W - 0.005), 0.4, z, { ry: Math.PI / 2 });
  }
  const nose = Math.max(...S.low.map((p) => p[0])), tail = Math.min(...S.low.map((p) => p[0])), low = S.low[0][1];
  // bumpers, plates, exhaust pipes, the dark underside
  trim.box(1.7, 0.16, 0.16, CHROME, 0, low + 0.06, nose + 0.02); trim.box(1.7, 0.16, 0.16, CHROME, 0, low + 0.08, tail - 0.04);
  trim.box(0.46, 0.16, 0.03, PLATE, 0, low + 0.24, tail - 0.07); trim.box(1.5, 0.12, 3.9, INK, 0, low - 0.02, 0);
  for (const s of acc % 2 ? [-1, 1] : [1]) trim.cyl(0.055, 0.055, 0.22, CHROME, s * 0.55, low - 0.02, tail - 0.08, { rx: Math.PI / 2 }, 10);
  // the monster face: big eyes on the bonnet, a dark grille mouth full of teeth
  const ey = style === 'sports' ? 0.92 : style === 'jeep' || style === 'pickup' ? 1.18 : 1.04, ez = nose - 0.18;
  for (const s of [-1, 1]) {
    lamps.ball(0.27, 0xfff3cf, s * 0.56, ey, ez, { sz: 0.72 });
    trim.ball(0.12, 0x15162e, s * 0.55, ey, ez + 0.17, { sz: 0.45 }); trim.ball(0.035, 0xffffff, s * 0.55 + 0.04, ey + 0.05, ez + 0.22);
    body.add(new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.5), P, s * 0.56, ey + 0.015, ez - 0.02, { sz: 0.8, rz: s * 0.14 });
    lamps.box(0.34, 0.14, 0.06, 0xff2f3f, s * 0.6, S.low[S.low.length - 1][1] + (style === 'pickup' ? -0.12 : 0.02), tail - 0.02);
    lamps.box(0.12, 0.09, 0.06, 0xffa52f, s * 0.8, low + 0.26, nose - 0.01);
  }
  trim.box(1.0, 0.24, 0.1, INK, 0, low + 0.27, nose - 0.03);
  for (let i = 0; i < 6; i++) trim.cone(0.075, 0.16, TOOTH, (i - 2.5) * 0.16, low + 0.27 + (i % 2 ? -0.05 : 0.05), nose + 0.03, { rx: i % 2 ? 0 : Math.PI }, 8);
  // inside: seats, dashboard, steering wheel, a rear-view mirror
  const sy = 0.66, seat = [SEAT, 0x4a5a86, 0x8a3f55][acc % 3];
  for (const s of [-1, 1]) { trim.box(0.56, 0.16, 0.56, seat, s * 0.38, sy, style === 'van' ? 0.22 : -0.22); trim.box(0.54, 0.62, 0.14, seat, s * 0.38, sy + 0.34, style === 'van' ? -0.12 : -0.56, { rx: -0.12 }); }
  if (style !== 'pickup') trim.box(1.3, 0.5, 0.2, seat, 0, sy + 0.24, -1.16);
  trim.box(1.4, 0.2, 0.26, INK, 0, S.belt - 0.06, front[0] - 0.3);
  trim.add(new THREE.TorusGeometry(0.16, 0.025, 6, 18), INK, 0.4, S.belt + 0.04, front[0] - 0.5, { rx: -0.4 });
  trim.box(0.24, 0.07, 0.03, INK, 0, S.roof - 0.16, z1 - 0.02);
  // each style's own extras
  if (style === 'pickup') {
    for (const s of [-1, 1]) body.box(0.12, 0.42, 1.45, P, s * (W - 0.07), 0.98, -1.5); body.box(1.7, 0.42, 0.1, P, 0, 0.98, -2.2);
    trim.box(1.55, 0.06, 1.4, INK, 0, 0.84, -1.5); trim.box(0.6, 0.4, 0.5, 0xc98a4a, -0.3, 1.05, -1.7); trim.ball(0.28, 0x9be15d, 0.35, 1.1, -1.3);
    for (const s of [-1, 1]) trim.cyl(0.05, 0.05, 0.75, CHROME, s * 0.78, 1.45, -0.86, {}, 8); trim.cyl(0.05, 0.05, 1.56, CHROME, 0, 1.82, -0.86, { rz: Math.PI / 2 }, 8);
  }
  if (style === 'sports') { for (const s of [-1, 1]) body.box(0.07, 0.24, 0.16, P, s * 0.66, 1.18, -2.0); body.box(1.8, 0.06, 0.36, P, 0, 1.32, -2.04, { rx: -0.12 }); for (const s of [-0.2, 0.2]) body.box(0.16, 0.012, 1.0, 0xfff7e6, s, 0.93, 1.45, { rx: 0.17 }); }
  if (style === 'jeep') {
    trim.add(new THREE.TorusGeometry(0.29, 0.125, 10, 24), RUBBER, 0, 0.98, tail - 0.18); trim.cyl(0.22, 0.22, 0.12, CHROME, 0, 0.98, tail - 0.18, { rx: Math.PI / 2 }, 16);
    for (const x of [-0.6, 0.6]) trim.cyl(0.03, 0.03, 2.0, INK, x, S.roof + 0.12, -0.7, { rx: Math.PI / 2 }, 6); for (const z of [-1.5, -0.7, 0.1]) trim.cyl(0.03, 0.03, 1.3, INK, 0, S.roof + 0.12, z, { rz: Math.PI / 2 }, 6);
    for (const x of [-0.45, -0.15, 0.15, 0.45]) lamps.cyl(0.1, 0.1, 0.08, 0xfff3cf, x, S.roof + 0.15, 0.5, { rx: Math.PI / 2 }, 12);
  }
  if (style === 'minivan') { // a sliding door rail, a roof box, surfboards and a row of stick monsters on the back
    for (const s of [-1, 1]) { trim.box(0.02, 0.035, 1.5, INK, s * (W + 0.004), 0.98, -1.35); trim.cyl(0.03, 0.03, 2.2, INK, s * 0.6, S.roof + 0.08, -0.8, { rx: Math.PI / 2 }, 6); bar(body, P, [s * h, S.belt - 0.04, -1.45], [s * (h - 0.01), S.roof - 0.06, -1.45], 0.09); }
    trim.box(0.86, 0.3, 1.25, 0x3f9d8f, -0.12, S.roof + 0.26, -0.95).box(0.9, 0.06, 1.29, 0x2c6f66, -0.12, S.roof + 0.3, -0.95);
    trim.ball(0.17, 0xffb347, 0.52, S.roof + 0.2, -0.75, { sy: 0.3, sz: 6.2 }).ball(0.17, 0xff6fa3, 0.52, S.roof + 0.3, -0.75, { sy: 0.3, sz: 5.4 });
    for (let i = 0; i < 4; i++) trim.box(0.05, 0.16 - i * 0.025, 0.02, 0xffffff, -0.45 + i * 0.13, 1.28, tail - 0.012 + 0.1).ball(0.04, 0xffffff, -0.45 + i * 0.13, 1.39 - i * 0.012, tail + 0.09, { sz: 0.4 });
  }
  if (style === 'police') { // white doors with a gold star, a push bar in front, an aerial
    for (const s of [-1, 1]) {
      trim.box(0.014, 0.6, 1.62, 0xf3f0e6, s * (W + 0.003), 0.76, 0.02); const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.11 : 0.25; if (i) st.lineTo(Math.sin(a) * r, Math.cos(a) * r); else st.moveTo(0, r * (0.25 / r)); }
      trim.add(new THREE.ExtrudeGeometry(st, { depth: 0.02, bevelEnabled: false }), 0xffc928, s * (W + 0.01), 0.76, 0.14, { ry: s * Math.PI / 2 });
      trim.cyl(0.05, 0.05, 0.62, INK, s * 0.46, 0.62, nose + 0.2, {}, 8); trim.box(0.05, 0.05, 0.3, INK, s * 0.46, 0.5, nose + 0.08);
    }
    trim.cyl(0.05, 0.05, 1.2, INK, 0, 0.86, nose + 0.2, { rz: Math.PI / 2 }, 8).cyl(0.05, 0.05, 1.2, INK, 0, 0.62, nose + 0.2, { rz: Math.PI / 2 }, 8); trim.cyl(0.012, 0.012, 0.9, INK, -0.6, 1.55, -1.75, {}, 5).ball(0.04, 0xff5d73, -0.6, 2.0, -1.75);
    trim.box(1.24, 0.07, 0.34, CHROME, 0, S.roof + 0.06, -0.38);
  }
  if (style === 'van') { trim.box(0.9, 0.12, 0.5, INK, 0, S.roof + 0.08, -1.2); trim.box(0.04, 0.9, 0.03, INK, 0, 1.6, tail - 0.01); }
  // monster bits on the roof: horns, a row of back spikes, or a curly tail
  const ry = S.roof + 0.02;
  if (acc === 0 && style !== 'jeep' && style !== 'police') for (const s of [-1, 1]) { trim.cone(0.12, 0.34, TOOTH, s * 0.56, ry + 0.14, -0.2, { rz: -s * 0.5 }); trim.cone(0.075, 0.26, TOOTH, s * 0.7, ry + 0.36, -0.2, { rz: s * 0.1 }); }
  if (acc === 1 && style !== 'jeep' && style !== 'police' && style !== 'minivan') for (let k = 0; k < 5; k++) body.cone(0.1, 0.32 - Math.abs(k - 2) * 0.04, P, 0, ry + 0.12, 0.05 - k * 0.24, { sz: 1.4 });
  if (acc === 2 && style !== 'sports' && style !== 'jeep') { bar(body, P, [0, 0.9, tail], [0, 1.15, tail - 0.4], 0.16); bar(body, P, [0, 1.12, tail - 0.38], [0, 1.6, tail - 0.5], 0.13); body.cone(0.16, 0.34, P, 0, 1.76, tail - 0.5); }
  const out = { body: body.geo(), trim: trim.geo(), glass: glass.geo(), lamps: lamps.geo() };
  cache.set(key, out); return out;
}

/** the monster truck's body rides this much higher */
const LIFT = 0.86;
/** the two halves of a flashing light bar */
let domes: THREE.BufferGeometry[] | null = null;
export function siren(g: THREE.Group, y: number, z: number, wide = 1, twin: [number, number] = [0xff2f3f, 0x2f7dff]) {
  domes ??= []; const key = twin[0] === twin[1] ? 2 : 0;
  if (!domes[key]) twin.forEach((c, i) => { const k = new Kit(), s = i ? -1 : 1; k.box(0.5, 0.17, 0.24, c, s * 0.3, 0, 0).cyl(0.12, 0.12, 0.17, c, s * 0.55, 0, 0, {}, 14).box(0.03, 0.18, 0.26, 0xffffff, s * 0.3, 0, 0); domes![key + i] = k.geo(); });
  return [0, 1].map((i) => { const m = new THREE.Mesh(domes![key + i], lampM); m.position.set(0, y, z); m.scale.x = wide; g.add(m); return m; });
}
const NAMES: Record<Exclude<CarStyle, RaceStyle>, string> = { bug: 'car', sedan: 'car', sports: 'sports car', jeep: 'jeep', pickup: 'pickup truck', van: 'van', minivan: 'minivan', police: 'police car', monster: 'monster truck', fire: 'fire truck', ambulance: 'ambulance', truck: 'dump truck', bus: 'monster bus' };
/** the paint of a police car */
const NAVY = new THREE.MeshPhysicalMaterial({ color: 0x2747b8, vertexColors: true, roughness: 0.45, metalness: 0.1, clearcoat: 0.4, clearcoatRoughness: 0.5 });

/** Build a car of this kind. The parts are on `userData.car`. */
export function makeStyle(style: CarStyle, acc = 0, paint: THREE.Material = paints[acc % paints.length]): THREE.Group {
  if (isRace(style)) return raceCar(style);
  if (style === 'fire' || style === 'ambulance' || style === 'truck' || style === 'bus') { const g = bigCar(style); (g.userData.car as CarParts).name = NAMES[style]; return g; }
  const g = new THREE.Group(), up = style === 'monster' ? LIFT : 0, form: Small = style === 'monster' ? 'pickup' : style, G = build(form, acc % 3), wh = wheels(), r = up ? 2.3 : 1;
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  const body = add(G.body, style === 'police' ? NAVY : paint, 0, up); add(G.trim, trimM, 0, up);
  const glass = add(G.glass, glassM, 0, up), lamps = add(G.lamps, lampM, 0, up); glass.castShadow = lamps.castShadow = false;
  const x = up ? 1.02 : 0.86, wy = 0.415 * r - 0.015, z = up ? 1.5 : 1.38, front = [add(wh.l, trimM, x, wy, z), add(wh.r, trimM, -x, wy, z)], rear = add(wh.rear, trimM, 0, wy, -z);
  if (up) { for (const w of front) w.scale.set(2.1, r, r); rear.scale.set(1.24, r, r); add(monsterBits(), trimM); }
  const c = SHAPES[form].cab, f = c[c.length - 1], u = c[c.length - 2], van = form === 'van' || form === 'minivan', roof = SHAPES[form].roof + up;
  g.userData.car = {
    screen: { y: f[1] + 0.07 + up, z: f[0] + 0.05, lean: Math.atan2(f[0] - u[0], u[1] - f[1]) }, style, van, glass, lamps, body, front, rear, roof, name: NAMES[style],
    half: { x: up ? 1.3 : 0.98, y: up ? 0.95 : 0.5, z: up ? 2.4 : 2.2 }, sit: [van ? 0.42 : 0.4, 0.62 + up, van ? 0.3 : -0.15], wheelR: 0.42 * r, go: style === 'police' ? 1.2 : style === 'sports' ? 1.12 : 1, turn: 1,
  } as CarParts;
  if (style === 'police') g.userData.car.siren = siren(g, roof + 0.17, -0.38, 0.92);
  return g;
}
let bits: THREE.BufferGeometry | null = null;
/** springs, big shiny pipes and a chassis for the monster truck */
function monsterBits() {
  if (bits) return bits; const k = new Kit();
  k.box(0.9, 0.18, 4.2, INK, 0, 1.0, 0); for (const z of [-1.5, 1.5]) { k.cyl(0.09, 0.09, 2.0, CHROME, 0, 0.94, z, { rz: Math.PI / 2 }, 10).ball(0.26, 0x4a4f60, 0, 0.94, z); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(0.12, 0.03, 6, 14), 0xffc928, s * 0.62, 0.98 + i * 0.09, z, { rx: Math.PI / 2 }); k.cyl(0.05, 0.05, 0.5, CHROME, s * 0.62, 1.15, z, {}, 8); } }
  for (const s of [-1, 1]) { k.cyl(0.09, 0.09, 1.3, CHROME, s * 0.72, 2.45, -0.95, {}, 12).cyl(0.13, 0.09, 0.16, CHROME, s * 0.72, 3.12, -0.95, {}, 12); for (let i = 0; i < 3; i++) k.box(0.21, 0.04, 0.21, 0x5b6070, s * 0.72, 2.1 + i * 0.25, -0.95); }
  return (bits = k.geo());
}

const ORDER: CarStyle[] = ['bug', 'sedan', 'sports', 'van', 'jeep', 'pickup', 'minivan', 'truck', 'sedan', 'minivan', 'bug', 'van'];
/** who drives round on their own (car number i of the traffic) */
const TRAFFIC: CarStyle[] = ['sedan', 'bus', 'bug', 'minivan', 'truck', 'van', 'sports', 'pickup', 'bus', 'jeep', 'minivan', 'bug', 'truck', 'sedan', 'bus', 'van'];
/** Build car number i, parked or in traffic. */
export function makeCar(i: number, moving = false): THREE.Group {
  const style = moving ? TRAFFIC[i % TRAFFIC.length] : ORDER[i % ORDER.length], n = (i * 3 + (i >> 3)) % paints.length, g = makeStyle(style, i % 3, paints[n]);
  // what the car shop starts from
  g.userData.look = { style, acc: i % 3, ...(style === 'bus' || style === 'truck' || style === 'fire' || style === 'ambulance' || style === 'police' ? {} : { paint: ['red', 'sky', 'yellow', 'lime', 'purple', 'orange', 'teal', 'pink'][n] }) }; return g;
}
