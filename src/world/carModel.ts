// The monster cars: six body styles with real shapes (arches, pillars, bumpers, mirrors, a
// dashboard and seats inside) and the monster face at the front. Everything with the same
// finish is one mesh, so a detailed car costs only seven draw calls.
import * as THREE from 'three';
import { Kit } from './kit';

export type CarStyle = 'bug' | 'sedan' | 'pickup' | 'van' | 'sports' | 'jeep';
export interface CarParts {
  style: CarStyle; van: boolean;
  glass: THREE.Mesh; lamps: THREE.Mesh; body: THREE.Mesh; front: THREE.Mesh[]; rear: THREE.Mesh;
  /** how high the roof is, for things that pop up over the car */
  roof: number;
  /** the foot of the windscreen and how far it leans back, for the wipers */
  screen: { y: number; z: number; lean: number };
}
const COLORS = [0xff5d73, 0x3dbeff, 0xffc928, 0x7bdc6a, 0xb388ff, 0xff8a3c, 0x2ec4b6, 0xff7ac8];
const INK = 0x20222e, RUBBER = 0x24242c, CHROME = 0xc9d2de, SEAT = 0x6b4a3a, TOOTH = 0xfff6df, PLATE = 0xfff3b0;
const W = 0.92; // half the body's width

const trimM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
/** every car's lamps: they glow in their own colours at night */
export const lampM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0 });
lampM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); };
/** lamps switched on */
export const litM = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.6, 1.35) });
const glassM = new THREE.MeshStandardMaterial({ color: 0x35506e, roughness: 0.32, metalness: 0.15 });
/** windows you can see through, for the car the child is driving */
export const clearM = new THREE.MeshStandardMaterial({ color: 0xcfe6ff, roughness: 0.15, transparent: true, opacity: 0.22, depthWrite: false });
const paints = COLORS.map((c) => new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: 0.5, metalness: 0.1, clearcoat: 0.3, clearcoatRoughness: 0.55 }));

/** A side view (forward, up) pushed out to a width, with rounded edges. */
function slab(pts: [number, number][], half: number, arches: boolean, bevel = 0.09) {
  const s = new THREE.Shape(), r = 0.53;
  s.moveTo(pts[0][0], pts[0][1]);
  if (arches) for (const z of [-1.38, 1.38]) { s.lineTo(z - r, pts[0][1]); s.absarc(z, 0.4, r, Math.PI, 0, true); }
  // corners are rounded: stop a little short, curve round, carry on
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[(i + 1) % pts.length], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(0.16, la * 0.45, lc * 0.45);
    s.lineTo(b[0] + ((a[0] - b[0]) / la) * k, b[1] + ((a[1] - b[1]) / la) * k); s.quadraticCurveTo(b[0], b[1], b[0] + ((c[0] - b[0]) / lc) * k, b[1] + ((c[1] - b[1]) / lc) * k);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: half * 2 - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -(half - bevel)); g.rotateY(-Math.PI / 2); return g;
}
const bar = (k: Kit, c: number, a: number[], b: number[], w: number) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.BoxGeometry(w, l, w);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  k.add(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};

interface Shape { low: [number, number][]; cab: [number, number][]; belt: number; roof: number; cabHalf: number }
const SHAPES: Record<CarStyle, Shape> = {
  bug: { low: [[-2.1, 0.4], [2.1, 0.4], [2.18, 0.72], [1.95, 1.0], [1.5, 1.12], [0.9, 1.16], [-1.2, 1.18], [-1.75, 1.08], [-2.1, 0.8]], cab: [[-1.45, 1.12], [-1.1, 1.62], [-0.65, 1.82], [0.1, 1.82], [0.55, 1.62], [0.95, 1.12]], belt: 1.14, roof: 1.84, cabHalf: 0.74 },
  sedan: { low: [[-2.2, 0.38], [2.15, 0.38], [2.24, 0.7], [2.1, 0.92], [0.95, 1.06], [-1.35, 1.1], [-2.1, 1.05], [-2.25, 0.75]], cab: [[-1.55, 1.04], [-1.05, 1.68], [0.2, 1.7], [0.98, 1.04]], belt: 1.08, roof: 1.72, cabHalf: 0.76 },
  pickup: { low: [[-2.25, 0.45], [2.15, 0.45], [2.24, 0.8], [2.1, 1.05], [0.95, 1.14], [-0.75, 1.16], [-0.8, 0.82], [-2.25, 0.82]], cab: [[-0.72, 1.1], [-0.62, 1.78], [0.25, 1.8], [0.92, 1.1]], belt: 1.14, roof: 1.82, cabHalf: 0.78 },
  van: { low: [[-2.2, 0.38], [2.15, 0.38], [2.24, 0.7], [2.08, 1.0], [1.35, 1.12], [-2.18, 1.14]], cab: [[-2.12, 1.08], [-2.06, 2.12], [-1.9, 2.22], [0.6, 2.22], [0.85, 2.1], [1.36, 1.08]], belt: 1.12, roof: 2.24, cabHalf: 0.84 },
  sports: { low: [[-2.2, 0.34], [2.25, 0.34], [2.36, 0.52], [2.1, 0.76], [1.0, 0.98], [-1.2, 1.06], [-2.1, 1.08], [-2.25, 0.8]], cab: [[-1.7, 1.02], [-0.95, 1.56], [0.0, 1.6], [0.98, 0.96]], belt: 1.0, roof: 1.62, cabHalf: 0.72 },
  jeep: { low: [[-2.05, 0.5], [2.05, 0.5], [2.12, 0.78], [2.08, 1.16], [0.95, 1.2], [-2.05, 1.2]], cab: [[-1.9, 1.16], [-1.86, 1.88], [0.55, 1.9], [0.86, 1.16]], belt: 1.18, roof: 1.92, cabHalf: 0.8 },
};

type Geos = { body: THREE.BufferGeometry; trim: THREE.BufferGeometry; glass: THREE.BufferGeometry; lamps: THREE.BufferGeometry };
const cache = new Map<string, Geos>();
let wheelG: { l: THREE.BufferGeometry; r: THREE.BufferGeometry; rear: THREE.BufferGeometry } | null = null;

function wheels() {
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

function build(style: CarStyle, acc: number): Geos {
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
  if (style === 'van') { trim.box(0.9, 0.12, 0.5, INK, 0, S.roof + 0.08, -1.2); trim.box(0.04, 0.9, 0.03, INK, 0, 1.6, tail - 0.01); }
  // monster bits on the roof: horns, a row of back spikes, or a curly tail
  const ry = S.roof + 0.02;
  if (acc === 0 && style !== 'jeep') for (const s of [-1, 1]) { trim.cone(0.12, 0.34, TOOTH, s * 0.56, ry + 0.14, -0.2, { rz: -s * 0.5 }); trim.cone(0.075, 0.26, TOOTH, s * 0.7, ry + 0.36, -0.2, { rz: s * 0.1 }); }
  if (acc === 1 && style !== 'jeep') for (let k = 0; k < 5; k++) body.cone(0.1, 0.32 - Math.abs(k - 2) * 0.04, P, 0, ry + 0.12, 0.05 - k * 0.24, { sz: 1.4 });
  if (acc === 2 && style !== 'sports' && style !== 'jeep') { bar(body, P, [0, 0.9, tail], [0, 1.15, tail - 0.4], 0.16); bar(body, P, [0, 1.12, tail - 0.38], [0, 1.6, tail - 0.5], 0.13); body.cone(0.16, 0.34, P, 0, 1.76, tail - 0.5); }
  const out = { body: body.geo(), trim: trim.geo(), glass: glass.geo(), lamps: lamps.geo() };
  cache.set(key, out); return out;
}

const ORDER: CarStyle[] = ['bug', 'sedan', 'sports', 'van', 'jeep', 'pickup', 'sedan', 'van'];
/** Build car number i. The parts are on `userData.car`. */
export function makeCar(i: number): THREE.Group {
  const g = new THREE.Group(), style = ORDER[i % ORDER.length], G = build(style, i % 3), wh = wheels();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  const body = add(G.body, paints[(i * 3 + (i >> 3)) % paints.length]); add(G.trim, trimM);
  const glass = add(G.glass, glassM), lamps = add(G.lamps, lampM); glass.castShadow = lamps.castShadow = false;
  const front = [add(wh.l, trimM, 0.86, 0.4, 1.38), add(wh.r, trimM, -0.86, 0.4, 1.38)], rear = add(wh.rear, trimM, 0, 0.4, -1.38);
  const c = SHAPES[style].cab, f = c[c.length - 1], u = c[c.length - 2];
  g.userData.car = { screen: { y: f[1] + 0.07, z: f[0] + 0.05, lean: Math.atan2(f[0] - u[0], u[1] - f[1]) }, style, van: style === 'van', glass, lamps, body, front, rear, roof: SHAPES[style].roof } as CarParts;
  return g;
}
