// The big vehicles: a fire truck with a ladder and a water cannon, an ambulance with doors that open
// at the back, a dump truck that tips its load, and a two-storey monster bus with an open top.
// Built like the small cars (carModel.ts): one mesh for each finish, wheels apart, so they stay cheap.
import * as THREE from 'three';
import { Kit, signTex } from './kit';
import { bar, CHROME, glassM, INK, lampM, siren, slab, trimM, wheels, type CarParts } from './carModel';

export type BigStyle = 'fire' | 'ambulance' | 'truck' | 'bus';
const TOOTH = 0xfff6df, SEAT = 0x4a5a86, PI = Math.PI;
/** white paint: the colours are in the shapes */
const bigPaint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.46, metalness: 0.08, clearcoat: 0.35, clearcoatRoughness: 0.5 });

interface Plan { half: [number, number, number]; r: number; front: number; rear: number; sit: [number, number, number]; roof: number; screen: { y: number; z: number; lean: number }; go: number; turn: number }
const PLAN: Record<BigStyle, Plan> = {
  fire: { half: [1.3, 1.1, 3.9], r: 0.55, front: 2.5, rear: -2.1, sit: [0.5, 1.12, 2.2], roof: 3.0, screen: { y: 1.76, z: 3.72, lean: 0.42 }, go: 1.1, turn: 0.85 },
  ambulance: { half: [1.2, 1.0, 2.95], r: 0.47, front: 1.85, rear: -1.75, sit: [0.45, 0.82, 0.95], roof: 2.85, screen: { y: 1.46, z: 2.08, lean: 0.8 }, go: 1.15, turn: 0.95 },
  truck: { half: [1.3, 1.1, 3.35], r: 0.62, front: 2.1, rear: -1.75, sit: [0.5, 1.14, 1.05], roof: 2.8, screen: { y: 1.84, z: 2.33, lean: 0.5 }, go: 0.9, turn: 0.85 },
  bus: { half: [1.35, 1.2, 4.5], r: 0.55, front: 2.85, rear: -2.75, sit: [0.62, 0.92, 3.1], roof: 3.5, screen: { y: 1.54, z: 4.42, lean: 0.22 }, go: 0.88, turn: 0.75 },
};

/** a heart, `r` big, flat, facing +x or -x */
function heart(r: number) {
  const s = new THREE.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 0.5, -r * 0.45, -r * 1.15, -r * 0.05, -r * 1.05, r * 0.4); s.bezierCurveTo(-r * 0.95, r * 0.95, -r * 0.2, r * 0.95, 0, r * 0.38); s.bezierCurveTo(r * 0.2, r * 0.95, r * 0.95, r * 0.95, r * 1.05, r * 0.4); s.bezierCurveTo(r * 1.15, -r * 0.05, r * 0.5, -r * 0.45, 0, -r);
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 });
}
/** headlamps for eyes, with lids, and a wide mouth full of teeth */
function face(T: Kit, B: Kit, L: Kit, o: { x: number; y: number; z: number; r: number; lid: number; mouth: [number, number, number]; teeth?: number; out?: number }) {
  for (const s of [-1, 1]) {
    L.ball(o.r, 0xfff3cf, s * o.x, o.y, o.z, { sz: 0.6 });
    T.ball(o.r * 0.46, 0x15162e, s * (o.x - 0.02), o.y, o.z + o.r * 0.42, { sz: 0.45 }).ball(o.r * 0.13, 0xffffff, s * (o.x - 0.02) + 0.05, o.y + o.r * 0.2, o.z + o.r * 0.6);
    B.add(new THREE.SphereGeometry(o.r * 1.12, 16, 8, 0, PI * 2, 0, PI / 2.9), o.lid, s * o.x, o.y + 0.02, o.z - 0.02, { sz: 0.7, rz: -s * 0.1 });
  }
  const [w, h, y] = o.mouth, n = o.teeth ?? 8, z = o.z + (o.out ?? 0.1); T.box(w, h, 0.1, INK, 0, y, z + 0.02); T.box(w + 0.1, 0.05, 0.14, CHROME, 0, y + h / 2, z + 0.02).box(w + 0.1, 0.05, 0.14, CHROME, 0, y - h / 2, z + 0.02);
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) T.cone(w / n * 0.42, h * 0.42, TOOTH, (i - (n - 1) / 2) * (w / n) + (e > 0 ? w / n / 2 * 0.9 : 0) * (i < n - 1 ? 1 : 0), y + e * h * 0.27, z + 0.1, { rx: e > 0 ? PI : 0 }, 8);
}
/** a bent horn on the roof */
function horn(k: Kit, x: number, y: number, z: number, s: number, size = 1) { for (let i = 0; i < 6; i++) { const a = s * (0.75 - i * 0.2), r = (0.15 - i * 0.022) * size, p = [0, 0.12, 0.2, 0.25, 0.27, 0.26][i] * size, q = [0, 0.08, 0.18, 0.29, 0.41, 0.53][i] * size; k.cyl(Math.max(0.015, r - 0.022 * size), r, 0.15 * size, i % 2 ? 0xf0dfb8 : TOOTH, x + s * p, y + q, z, { rz: -a }, 10); } }
/** a round bumper */
const bumper = (k: Kit, w: number, y: number, z: number, r = 0.13) => k.cyl(r, r, w, CHROME, 0, y, z, { rz: PI / 2 }, 12).ball(r, CHROME, w / 2, y, z).ball(r, CHROME, -w / 2, y, z).box(w * 0.92, r * 0.5, r * 2.1, INK, 0, y, z);
/** two seats, a dashboard and a steering wheel */
function inside(T: Kit, y: number, z: number, dash: number, belt: number, x = 0.5, wide = 1.9) {
  for (const s of [-1, 1]) T.box(0.62, 0.18, 0.58, SEAT, s * x, y, z).box(0.6, 0.7, 0.15, SEAT, s * x, y + 0.4, z - 0.34, { rx: -0.1 });
  T.box(wide, 0.24, 0.3, INK, 0, belt - 0.06, dash - 0.1).add(new THREE.TorusGeometry(0.2, 0.03, 6, 20), INK, x, belt + 0.06, dash - 0.34, { rx: -0.5 });
}
const mirrors = (T: Kit, B: Kit, c: number, x: number, y: number, z: number) => { for (const s of [-1, 1]) { bar(T, INK, [s * x, y, z], [s * (x + 0.2), y + 0.16, z + 0.12], 0.05); B.box(0.12, 0.36, 0.2, c, s * (x + 0.26), y + 0.22, z + 0.12); T.box(0.1, 0.3, 0.02, 0xbfe0f5, s * (x + 0.26), y + 0.22, z + 0.01); } };

type Made = { body: THREE.BufferGeometry; trim: THREE.BufferGeometry; glass: THREE.BufferGeometry; lamps: THREE.BufferGeometry; more?: Record<string, THREE.BufferGeometry> };
const made = new Map<BigStyle, Made>();

function fire(): Made {
  const B = new Kit(), T = new Kit(), G = new Kit(), L = new Kit(), RED = 0xd8262f, YEL = 0xffc928, WH = 0xf6f1e4;
  // the cab
  B.add(slab([[1.3, 0.62], [3.7, 0.62], [3.86, 0.92], [3.84, 1.5], [3.74, 1.74], [1.3, 1.74]], 1.2, [[2.5, 0.55, 0.72]]), RED); G.add(slab([[1.46, 1.7], [1.46, 2.6], [3.3, 2.6], [3.7, 1.7]], 1.1, false, 0.05), 0xffffff);
  B.add(slab([[1.3, 2.54], [3.48, 2.54], [3.34, 2.76], [1.4, 2.8]], 1.2, false, 0.07), WH);
  for (const s of [-1, 1]) { bar(B, RED, [s * 1.12, 1.7, 3.68], [s * 1.12, 2.6, 3.28], 0.11); bar(B, RED, [s * 1.13, 1.7, 2.42], [s * 1.13, 2.6, 2.42], 0.12); bar(B, RED, [s * 1.12, 1.7, 1.42], [s * 1.12, 2.6, 1.42], 0.2); T.box(0.03, 0.05, 0.2, CHROME, s * 1.22, 1.5, 2.62).box(0.03, 0.05, 0.2, CHROME, s * 1.22, 1.5, 1.6).box(0.012, 1.0, 0.025, 0x7a141a, s * 1.205, 1.2, 2.44); }
  // the back: roll-up shutters, a pump with dials, stripes
  B.add(slab([[-3.86, 0.7], [1.22, 0.7], [1.22, 2.42], [-3.86, 2.42]], 1.2, [[-2.1, 0.55, 0.72]]), RED); T.box(2.0, 0.3, 7.3, INK, 0, 0.6, -0.1);
  for (const s of [-1, 1]) {
    for (const [z, w, y, h] of [[-0.75, 1.2, 1.45, 1.05], [-2.12, 1.3, 1.78, 0.55], [-3.36, 0.8, 1.45, 1.05]]) { T.box(0.05, h + 0.1, w + 0.1, 0x8e97a6, s * 1.19, y, z).box(0.05, h, w, 0xc5ccd6, s * 1.205, y, z); for (let i = 0; i < h / 0.12 - 1; i++) T.box(0.012, 0.018, w, 0x8a93a2, s * 1.235, y - h / 2 + 0.12 * (i + 1), z); T.box(0.05, 0.05, 0.3, INK, s * 1.24, y - h / 2 + 0.06, z); }
    T.box(0.05, 1.15, 0.92, 0xb9c1cc, s * 1.2, 1.42, 0.58); for (const [y, z, r, c] of [[1.82, 0.38, 0.13, WH], [1.82, 0.76, 0.13, WH], [1.42, 0.57, 0.17, WH]]) { T.cyl(r + 0.03, r + 0.03, 0.05, INK, s * 1.235, y, z, { rz: PI / 2 }, 18).cyl(r, r, 0.06, c, s * 1.24, y, z, { rz: PI / 2 }, 18).box(0.01, r * 0.8, 0.025, 0xd8262f, s * 1.275, y + r * 0.25, z, { rx: 0.6 * s }); }
    for (const [z, c] of [[0.36, 0xffc928], [0.58, 0x3d8bff], [0.8, 0x4fd06a]]) T.cyl(0.07, 0.07, 0.14, c, s * 1.28, 1.05, z, { rz: PI / 2 }, 12);
    B.box(0.03, 0.12, 5.0, WH, s * 1.2, 2.2, -1.3).box(0.03, 0.07, 5.0, YEL, s * 1.2, 2.07, -1.3).box(0.03, 0.12, 2.3, WH, s * 1.2, 1.32, 2.56); T.cyl(0.05, 0.05, 4.9, CHROME, s * 1.24, 2.5, -1.3, { rx: PI / 2 }, 8);
    // flames painted along the door
    for (let i = 0; i < 6; i++) B.cone(0.16, 0.5 - (i % 2) * 0.16, i % 2 ? 0xff8a1f : YEL, s * 1.2, 0.86 + (i % 2) * 0.02, 3.4 - i * 0.24, { sx: 0.14, rx: -0.5 }, 8);
    T.add(new THREE.TorusGeometry(0.72, 0.05, 6, 20, PI), INK, s * 1.2, 0.55, 2.5, { ry: PI / 2 }).add(new THREE.TorusGeometry(0.72, 0.05, 6, 20, PI), INK, s * 1.2, 0.55, -2.1, { ry: PI / 2 });
    L.box(0.26, 0.2, 0.06, 0xff2f3f, s * 0.95, 1.1, -3.96).box(0.26, 0.12, 0.06, 0xffa52f, s * 0.95, 1.34, -3.96).box(0.2, 0.12, 0.06, 0xffa52f, s * 1.0, 0.86, 3.88);
    // dragon horns on the cab, and a bell
    horn(T, s * 0.9, 2.84, 2.4, s);
  }
  T.add(new THREE.TorusGeometry(0.34, 0.12, 9, 22), 0xe8743a, 0, 2.72, 0.72, { ry: PI / 2, sz: 2.2 }).cyl(0.16, 0.16, 1.0, INK, 0, 2.72, 0.72, { rz: PI / 2 }, 12); for (const s of [-1, 1]) T.cyl(0.46, 0.46, 0.05, 0xc5ccd6, s * 0.42, 2.76, 0.72, { rz: PI / 2 }, 20);
  bumper(T, 2.3, 0.66, 4.02, 0.16); bumper(T, 2.2, 0.62, -4.0); T.ball(0.17, 0xffc928, 0.85, 0.92, 4.04, { sy: 0.9 }).cyl(0.18, 0.2, 0.06, 0xffc928, 0.85, 0.82, 4.04, {}, 16);
  T.box(1.5, 0.08, 0.4, INK, 0, 0.8, -4.0); for (let i = 0; i < 3; i++) T.box(0.7, 0.05, 0.1, CHROME, 0, 1.2 + i * 0.36, -4.0); T.box(0.7, 0.18, 0.03, 0xfff3b0, 0, 0.98, -3.97).box(1.2, 0.5, 0.04, 0xffc928, 0, 1.98, -3.95); for (let i = 0; i < 4; i++) T.box(0.14, 0.56, 0.05, 0xd8262f, -0.45 + i * 0.3, 1.98, -3.955, { rz: 0.6 });
  face(T, B, L, { x: 0.78, y: 1.42, z: 3.84, r: 0.33, lid: RED, mouth: [1.36, 0.36, 0.98], teeth: 8 }); mirrors(T, B, RED, 1.16, 1.86, 3.5); inside(T, 1.2, 2.2, 3.52, 1.78);
  T.box(1.3, 0.09, 0.4, CHROME, 0, 2.82, 2.98).cyl(0.62, 0.7, 0.2, 0x8e97a6, 0, 2.52, -2.95, {}, 26);
  // the ladder: turns on its foot at the back
  const D = new Kit(); D.box(0.9, 0.24, 0.8, RED, 0, 0.12, 0).box(1.05, 0.1, 0.5, WH, 0, 0.26, -0.1); for (const s of [-1, 1]) { D.box(0.07, 0.2, 6.3, 0xd7dde6, s * 0.4, 0.4, 2.8).box(0.05, 0.05, 6.3, 0xd7dde6, s * 0.4, 0.62, 2.8); for (let i = 0; i < 8; i++) D.box(0.035, 0.24, 0.035, 0xaab3c0, s * 0.4, 0.52, 0.1 + i * 0.78, { rx: i % 2 ? 0.6 : -0.6 }); } for (let i = 0; i < 17; i++) D.cyl(0.028, 0.028, 0.8, 0xaab3c0, 0, 0.4, -0.2 + i * 0.37, { rz: PI / 2 }, 6);
  const N = new Kit(); for (const s of [-1, 1]) N.box(0.05, 0.16, 5.6, 0xffd9a0, s * 0.29, 0.52, 2.8); for (let i = 0; i < 15; i++) N.cyl(0.024, 0.024, 0.58, 0xaab3c0, 0, 0.52, 0.1 + i * 0.38, { rz: PI / 2 }, 6); N.box(0.95, 0.08, 0.8, RED, 0, 0.42, 5.8).box(0.95, 0.5, 0.05, YEL, 0, 0.68, 6.2).box(0.05, 0.5, 0.8, YEL, 0.46, 0.68, 5.8).box(0.05, 0.5, 0.8, YEL, -0.46, 0.68, 5.8);
  // the water cannon on the cab
  const C = new Kit(); C.cyl(0.17, 0.22, 0.2, 0x5b6070, 0, 0.1, 0, {}, 14).ball(0.17, 0xffc928, 0, 0.28, 0).cyl(0.07, 0.11, 0.85, CHROME, 0, 0.36, 0.42, { rx: PI / 2 - 0.12 }, 12).cyl(0.13, 0.08, 0.16, RED, 0, 0.41, 0.86, { rx: PI / 2 - 0.12 }, 12).cyl(0.03, 0.03, 0.4, INK, 0, 0.32, -0.25, { rz: PI / 2 }, 6);
  return { body: B.geo(), trim: T.geo(), glass: G.geo(), lamps: L.geo(), more: { ladder: D.geo(), inner: N.geo(), cannon: C.geo() } };
}

function ambulance(): Made {
  const B = new Kit(), T = new Kit(), G = new Kit(), L = new Kit(), WH = 0xf6f4ee, PK = 0xff6f91, MINT = 0x49c5b1;
  B.add(slab([[0.8, 0.5], [2.86, 0.5], [2.98, 0.78], [2.88, 1.2], [2.1, 1.44], [0.8, 1.44]], 1.08, [[1.85, 0.47, 0.6]]), WH); G.add(slab([[0.92, 1.4], [0.92, 2.16], [1.34, 2.16], [2.1, 1.4]], 0.98, false, 0.05), 0xffffff);
  B.add(slab([[0.7, 2.1], [1.42, 2.1], [1.3, 2.26], [0.7, 2.28]], 1.06, false, 0.06), WH);
  for (const s of [-1, 1]) { bar(B, WH, [s * 1.0, 1.4, 2.06], [s * 1.0, 2.14, 1.34], 0.1); T.box(0.03, 0.05, 0.18, CHROME, s * 1.1, 1.24, 1.0).box(0.012, 0.86, 0.022, 0xb9b4a6, s * 1.084, 1.0, 1.72); B.box(0.025, 0.2, 1.9, PK, s * 1.08, 1.02, 1.86); }
  // the box at the back is hollow: sides, roof, floor and front, and two doors
  const side: [number, number][] = [[-2.92, 0.56], [0.86, 0.56], [0.86, 2.66], [-2.92, 2.66]]; for (const s of [-1, 1]) { const g = slab(side, 0.07, [[-1.75, 0.47, 0.6]], 0.03); g.translate(s * 1.08, 0, 0); B.add(g, WH); B.box(0.03, 0.24, 3.72, PK, s * 1.15, 1.02, -1.03).box(0.03, 0.07, 3.72, MINT, s * 1.15, 1.2, -1.03); }
  B.add(slab([[-2.94, 2.58], [0.94, 2.58], [0.8, 2.78], [-2.86, 2.8]], 1.15, false, 0.07), WH); B.box(2.1, 2.1, 0.08, WH, 0, 1.6, 0.86); T.box(2.0, 0.12, 3.7, 0xcfd8dc, 0, 0.72, -1.05).box(1.9, 0.26, 5.4, INK, 0, 0.5, 0);
  for (const s of [-1, 1]) {
    // a big heart with a plaster on it, on both sides
    const h = heart(0.5); h.rotateY(s * PI / 2); B.add(h, 0xff3d6e, s * 1.155, 1.88, -0.6); for (const q of [-1, 1]) B.box(0.03, 0.15, 0.62, 0xf3cfa0, s * 1.215, 1.92, -0.6, { rx: q * 0.78 }); B.box(0.034, 0.13, 0.13, 0xe0b27a, s * 1.217, 1.92, -0.6, { rx: 0.78 });
    T.box(0.03, 0.56, 0.86, 0xbfe0f5, s * 1.15, 1.95, -1.9).box(0.04, 0.62, 0.05, 0xd7dde0, s * 1.155, 1.95, -1.9).box(0.04, 0.05, 0.95, CHROME, s * 1.155, 1.64, -1.9);
    T.add(new THREE.TorusGeometry(0.6, 0.045, 6, 18, PI), INK, s * 1.12, 0.47, 1.85, { ry: PI / 2 }).add(new THREE.TorusGeometry(0.6, 0.045, 6, 18, PI), INK, s * 1.14, 0.47, -1.75, { ry: PI / 2 });
    L.box(0.12, 0.34, 0.05, 0xff2f3f, s * 1.05, 0.98, -2.96).box(0.12, 0.14, 0.05, 0xffa52f, s * 1.05, 1.26, -2.96).box(0.16, 0.1, 0.06, 0xffa52f, s * 0.94, 0.8, 2.97).box(0.4, 0.1, 0.05, 0xfff3cf, s * 0.6, 2.52, -2.95);
    
  }
  // a plaster on its nose too
  for (const q of [-1, 1]) B.box(0.44, 0.12, 0.03, 0xf3cfa0, -0.1, 1.33, 2.6, { rz: q * 0.7, rx: -1.25 });
  bumper(T, 2.0, 0.58, 3.04); T.box(2.1, 0.1, 0.34, 0x8e97a6, 0, 0.54, -3.06).box(0.5, 0.16, 0.03, 0xfff3b0, 0, 0.7, -3.0);
  face(T, B, L, { x: 0.66, y: 1.14, z: 2.86, r: 0.28, lid: WH, mouth: [1.0, 0.28, 0.8], teeth: 6, out: 0.17 }); mirrors(T, B, WH, 1.03, 1.5, 1.85); inside(T, 0.86, 0.95, 2.0, 1.46, 0.45, 1.8);
  T.box(1.24, 0.08, 0.36, CHROME, 0, 2.84, 0.5);
  // inside at the back: a bed with a pillow and a blanket, shelves with bottles, a lamp
  T.box(0.72, 0.1, 1.9, CHROME, -0.42, 1.14, -1.3).box(0.7, 0.14, 1.86, 0xffffff, -0.42, 1.25, -1.3).box(0.6, 0.14, 0.36, 0xbfe0f5, -0.42, 1.38, -0.6).box(0.72, 0.07, 1.1, PK, -0.42, 1.35, -1.66); for (const z of [-0.6, -2.0]) for (const x of [-0.7, -0.14]) T.cyl(0.03, 0.03, 0.4, INK, x, 0.95, z, {}, 6);
  T.box(0.34, 0.1, 2.0, MINT, 0.84, 1.3, -1.0).box(0.34, 0.06, 2.0, 0xe0e6ea, 0.84, 1.9, -1.0); for (let i = 0; i < 7; i++) T.cyl(0.07, 0.07, 0.24, [0xff5d73, 0x3d8bff, 0xffc928, 0x4fd06a][i % 4], 0.84, 2.05, -0.2 - i * 0.26, {}, 10).cyl(0.04, 0.04, 0.07, 0xffffff, 0.84, 2.2, -0.2 - i * 0.26, {}, 8); L.box(0.5, 0.05, 1.4, 0xfff6dc, 0, 2.55, -1.2);
  const D = new Kit(); D.box(1.02, 1.86, 0.07, WH, -0.51, 0, 0).box(0.6, 0.5, 0.09, 0xbfe0f5, -0.51, 0.5, 0).box(1.0, 0.22, 0.085, PK, -0.51, -0.42, 0).box(0.06, 0.3, 0.14, CHROME, -0.94, -0.1, -0.02);
  return { body: B.geo(), trim: T.geo(), glass: G.geo(), lamps: L.geo(), more: { door: D.geo() } };
}

function truck(): Made {
  const B = new Kit(), T = new Kit(), G = new Kit(), L = new Kit(), OR = 0xff9a1f, TEAL = 0x18a999;
  B.add(slab([[0.72, 0.78], [3.16, 0.78], [3.32, 1.08], [3.2, 1.62], [2.36, 1.82], [0.72, 1.82]], 1.12, [[2.1, 0.62, 0.8]]), OR); G.add(slab([[0.86, 1.78], [0.86, 2.62], [1.88, 2.62], [2.32, 1.78]], 1.02, false, 0.05), 0xffffff);
  B.add(slab([[0.7, 2.56], [2.14, 2.56], [1.96, 2.76], [0.78, 2.8]], 1.12, false, 0.07), OR); for (const s of [-1, 1]) { bar(B, OR, [s * 1.04, 1.78, 2.3], [s * 1.04, 2.6, 1.87], 0.11); bar(B, OR, [s * 1.04, 1.78, 0.84], [s * 1.04, 2.6, 0.84], 0.18); T.box(0.03, 0.05, 0.2, CHROME, s * 1.14, 1.56, 1.02).box(0.012, 0.9, 0.022, 0x8a4c0a, s * 1.124, 1.3, 1.96); T.box(0.3, 0.1, 0.5, INK, s * 1.12, 0.62, 1.1); }
  T.box(1.3, 0.3, 6.1, INK, 0, 0.84, -0.2).cyl(0.1, 0.1, 2.0, CHROME, -0.98, 2.1, 0.5, {}, 12).cyl(0.13, 0.13, 0.9, 0x8e97a6, -0.98, 1.95, 0.5, {}, 12).cyl(0.1, 0.13, 0.12, INK, -0.98, 3.13, 0.5, {}, 12);
  for (const s of [-1, 1]) { T.add(new THREE.TorusGeometry(0.8, 0.055, 6, 20, PI), INK, s * 1.13, 0.62, 2.1, { ry: PI / 2 }); T.box(0.34, 0.06, 1.5, INK, s * 1.05, 1.34, -1.75); L.box(0.26, 0.16, 0.06, 0xff2f3f, s * 0.8, 0.86, -3.28).box(0.2, 0.1, 0.06, 0xffa52f, s * 1.0, 0.98, 3.34); horn(T, s * 0.8, 2.84, 1.3, s, 1.15); T.box(0.36, 0.5, 0.05, INK, s * 0.98, 0.55, -2.5); }
  bumper(T, 2.1, 0.76, 3.42, 0.15);
  for (const x of [-0.6, -0.2, 0.2, 0.6]) L.ball(0.09, 0xffc36a, x, 2.84, 1.9);
  face(T, B, L, { x: 0.74, y: 1.5, z: 3.2, r: 0.34, lid: OR, mouth: [1.3, 0.38, 1.04], teeth: 6 }); mirrors(T, B, OR, 1.1, 1.92, 2.1); inside(T, 1.2, 1.1, 2.2, 1.84);
  // the tipper with its load of giant sweets
  const D = new Kit(), hw = 1.24, z0 = 0, z1 = 3.45; D.box(2.4, 0.12, z1, TEAL, 0, 0.06, z1 / 2); for (const s of [-1, 1]) { D.box(0.1, 1.15, z1, TEAL, s * hw, 0.62, z1 / 2, { rz: -s * 0.12 }); D.box(0.16, 0.1, z1 + 0.1, 0xffc928, s * (hw + 0.07), 1.2, z1 / 2); for (let i = 0; i < 5; i++) D.box(0.1, 1.05, 0.12, 0x0f7d71, s * (hw + 0.07), 0.62, 0.3 + i * 0.72, { rz: -s * 0.12 }); }
  D.box(2.6, 1.35, 0.1, TEAL, 0, 0.7, z1).box(2.7, 0.12, 0.5, 0xffc928, 0, 1.42, z1 + 0.12).box(2.5, 0.12, 0.12, 0xffc928, 0, 0.12, z0 - 0.02);
  const S = new Kit(), C = [0xff5d73, 0x3dbeff, 0xffc928, 0x7bdc6a, 0xb388ff, 0xff7ac8]; for (let i = 0; i < 22; i++) { const r = 0.3 + (i * 7 % 5) * 0.04, x = ((i * 37) % 100 / 100 - 0.5) * 1.7, z = 0.45 + ((i * 61) % 100) / 100 * 2.6, y = 0.42 + ((i * 29) % 3) * 0.28; if (i % 5 === 4) S.cyl(r, r, 0.16, 0xfff6ea, x, y + 0.2, z, { rx: 1 + i, rz: i }, 18).cyl(r * 0.6, r * 0.6, 0.18, C[i % 6], x, y + 0.2, z, { rx: 1 + i, rz: i }, 18); else S.ball(r, C[i % 6], x, y, z).box(r * 2.02, 0.07, 0.07, 0xffffff, x, y + 0.05, z, { ry: i }); }
  return { body: B.geo(), trim: T.geo(), glass: G.geo(), lamps: L.geo(), more: { bed: D.geo(), load: S.geo() } };
}

function bus(): Made {
  const B = new Kit(), T = new Kit(), G = new Kit(), L = new Kit(), PU = 0x7a4fe0, LI = 0xa6e22e, YE = 0xffd23f;
  B.add(slab([[-4.4, 0.55], [4.28, 0.55], [4.48, 0.88], [4.42, 1.52], [-4.4, 1.52]], 1.25, [[-2.75, 0.55, 0.72], [2.85, 0.55, 0.72]], 0.12), PU); G.add(slab([[-4.3, 1.48], [-4.3, 2.5], [4.16, 2.5], [4.36, 1.48]], 1.17, false, 0.06), 0xffffff);
  B.add(slab([[-4.42, 2.42], [4.24, 2.42], [4.16, 2.66], [-4.42, 2.66]], 1.27, false, 0.08), PU); B.box(2.3, 0.06, 8.3, 0xd9c7a0, 0, 2.68, -0.1);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) bar(B, PU, [s * 1.2, 1.48, -4.25 + i * 1.32], [s * 1.2, 2.5, -4.25 + i * 1.32], 0.13); bar(B, PU, [s * 1.18, 1.48, 4.32], [s * 1.18, 2.5, 4.12], 0.12);
    B.box(0.03, 0.16, 8.5, LI, s * 1.26, 1.32, 0).box(0.03, 0.07, 8.5, YE, s * 1.26, 1.17, 0); for (let i = 0; i < 9; i++) B.ball(0.13, i % 2 ? YE : LI, s * 1.25, 0.88, -1.8 + i * 0.44, { sx: 0.16 });
    // the open top: low walls with a rail, and seats
    B.box(0.09, 0.5, 8.3, PU, s * 1.2, 2.92, -0.2).box(0.1, 0.09, 8.3, LI, s * 1.2, 3.16, -0.2); T.cyl(0.035, 0.035, 8.2, CHROME, s * 1.2, 3.4, -0.2, { rx: PI / 2 }, 8); for (let i = 0; i < 8; i++) T.cyl(0.03, 0.03, 0.3, CHROME, s * 1.2, 3.28, -4.2 + i * 1.14, {}, 6);
    for (let i = 0; i < 5; i++) { const z = 2.6 - i * 1.35; B.box(0.74, 0.16, 0.56, [0xff7ac8, 0x3dbeff][i % 2], s * 0.68, 2.98, z).box(0.74, 0.62, 0.12, [0xff7ac8, 0x3dbeff][i % 2], s * 0.68, 3.24, z - 0.32); T.cyl(0.05, 0.05, 0.3, INK, s * 0.68, 2.8, z, {}, 6); }
    T.add(new THREE.TorusGeometry(0.72, 0.05, 6, 20, PI), INK, s * 1.25, 0.55, 2.85, { ry: PI / 2 }).add(new THREE.TorusGeometry(0.72, 0.05, 6, 20, PI), INK, s * 1.25, 0.55, -2.75, { ry: PI / 2 });
    L.box(0.24, 0.3, 0.06, 0xff2f3f, s * 0.96, 1.0, -4.54).box(0.24, 0.12, 0.06, 0xffa52f, s * 0.96, 1.26, -4.54).box(0.22, 0.1, 0.06, 0xffa52f, s * 1.02, 0.84, 4.58);
    // frog eyes that look over the top
    B.cyl(0.38, 0.5, 0.5, PU, s * 0.78, 2.82, 3.94, { sz: 0.8 }, 18);
  }
  B.box(2.4, 0.62, 0.09, PU, 0, 2.94, -4.36).box(2.4, 0.42, 0.1, PU, 0, 2.86, 3.96); T.box(0.8, 1.9, 0.06, 0x9fc6e0, 0, 1.5, -4.42).box(0.86, 0.05, 0.08, CHROME, 0, 2.46, -4.43);
  // seats downstairs, a pole to hold, steps
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) T.box(0.7, 0.14, 0.5, 0x3a9d8f, s * 0.72, 1.12, 1.2 - i * 1.35).box(0.7, 0.62, 0.1, 0x3a9d8f, s * 0.72, 1.45, 0.92 - i * 1.35); for (const z of [1.9, -0.8, -3.4]) T.cyl(0.03, 0.03, 1.5, YE, 0.22, 1.72, z, {}, 6); T.box(2.3, 0.1, 8.4, 0x5a4a6a, 0, 0.86, 0).box(2.0, 0.24, 8.4, INK, 0, 0.62, 0);
  face(T, B, L, { x: 0.78, y: 3.2, z: 4.02, r: 0.4, lid: PU, mouth: [0.02, 0.02, 1.0], teeth: 0, out: 0.4 }); T.box(1.98, 0.56, 0.12, INK, 0, 1.0, 4.56).box(2.1, 0.05, 0.16, YE, 0, 1.3, 4.57).box(2.1, 0.05, 0.16, YE, 0, 0.72, 4.59); for (let i = 0; i < 9; i++) for (const e of [-1, 1]) T.cone(0.095, 0.22, TOOTH, (i - 4) * 0.21, 1.0 + e * 0.16, 4.64, { rx: e > 0 ? PI : 0 }, 8);
  T.ball(0.4, 0xff5d73, 0.1, 0.86, 4.62, { sy: 0.3, sz: 0.5, rx: 0.3 }); for (const s of [-1, 1]) L.ball(0.13, 0xfff3cf, s * 1.06, 1.42, 4.5, { sz: 0.5 });
  bumper(T, 2.3, 0.56, 4.66, 0.12); bumper(T, 2.3, 0.6, -4.6, 0.12); T.box(0.6, 0.18, 0.03, 0xfff3b0, 0, 0.84, -4.54); for (let i = 0; i < 4; i++) B.cone(0.2 - i * 0.03, 0.4, i % 2 ? YE : LI, 0, 3.32 - i * 0.62, -4.46 - i * 0.02, { rx: -1.2, sx: 0.5 }, 8); inside(T, 0.96, 3.1, 4.24, 1.5, 0.62, 2.1); mirrors(T, B, YE, 1.2, 1.7, 4.0);
  return { body: B.geo(), trim: T.geo(), glass: G.geo(), lamps: L.geo() };
}
const MAKE: Record<BigStyle, () => Made> = { fire, ambulance, truck, bus };
let board: THREE.MeshStandardMaterial | null = null;
/** where monsters sit on the open top of the bus: to the side, up, forward */
export const BUS_SEATS: [number, number, number][] = [2.6, 1.25, -0.1, -1.45, -2.8].flatMap((z) => [[-0.68, 3.08, z], [0.68, 3.08, z]] as [number, number, number][]);

export function bigCar(style: BigStyle): THREE.Group {
  if (!made.has(style)) made.set(style, MAKE[style]()); const M = made.get(style)!, P = PLAN[style], g = new THREE.Group(), wh = wheels(), s = P.r / 0.415, x = P.half[0] - 0.24;
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, px = 0, y = 0, z = 0, to: THREE.Object3D = g) => { const o = new THREE.Mesh(geo, m); o.position.set(px, y, z); o.castShadow = true; o.receiveShadow = true; to.add(o); return o; };
  const body = add(M.body, bigPaint); add(M.trim, trimM); const glass = add(M.glass, glassM), lamps = add(M.lamps, lampM); glass.castShadow = lamps.castShadow = false;
  const front = [add(wh.l, trimM, x, P.r, P.front), add(wh.r, trimM, -x, P.r, P.front)], rear = add(wh.rear, trimM, 0, P.r, P.rear); for (const w of front) w.scale.set(1.35, s, s); rear.scale.set(x / 0.86, s, s);
  const parts: CarParts = { style, van: true, glass, lamps, body, front, rear, roof: P.roof, screen: P.screen, half: { x: P.half[0], y: P.half[1], z: P.half[2] }, sit: P.sit, wheelR: P.r, go: P.go, turn: P.turn, name: style };
  if (style === 'fire') {
    parts.siren = siren(g, 2.95, 2.98, 1.05); const l = parts.ladder = new THREE.Group(); l.position.set(0, 2.6, -2.95); g.add(l); add(M.more!.ladder, bigPaint, 0, 0, 0, l); l.userData.inner = add(M.more!.inner, bigPaint, 0, 0, 0, l);
    const c = new THREE.Group(); c.position.set(0, 2.78, 1.95); g.add(c); add(M.more!.cannon, trimM, 0, 0, 0, c); g.userData.cannon = c;
  }
  if (style === 'ambulance') { parts.siren = siren(g, 2.97, 0.5, 1.0); parts.back = [-1, 1].map((q) => { const d = new THREE.Group(); d.position.set(q * 1.08, 1.62, -2.95); g.add(d); add(M.more!.door, bigPaint, 0, 0, 0, d).scale.x = q; return d; }); }
  if (style === 'truck') { const t = parts.tip = new THREE.Group(); t.position.set(0, 1.2, -3.1); g.add(t); add(M.more!.bed, bigPaint, 0, 0, 0, t); t.userData.load = add(M.more!.load, trimM, 0, 0, 0, t); }
  if (style === 'bus') { board ??= (() => { const t = signTex('MONSTER BUS', '#1d1a2a', '#ffd23f', 512, 80); return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.6 }); })(); const b = add(new THREE.PlaneGeometry(1.7, 0.27), board, 0, 2.55, 4.25); b.rotation.x = -0.05; b.castShadow = false; }
  g.userData.car = parts; return g;
}
