// BLOCKO: forty-eight blocks that stand on each other as a tower, and the same forty-eight blocks as
// the body of a giant robot. Everything here is what he looks like and how he bends; what he does is
// in index.ts. All pieces are one skinned mesh with a bone for every piece (three draw calls in all).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../kit';

/** his own meters times this are the world's */ export const U = 1.1;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2;
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const BLUE = 0x2f6fe0, NAVY = 0x23357a, SILVER = 0xc3ccdc, STEEL = 0x8592aa, DARK = 0x323b55, RED = 0xe8413c, GOLD = 0xffc62e, WHITE = 0xf4f1ea, INK = 0x151a30, TEAL = 0x2fc4bb, ORANGE = 0xff8a3a;
const CYAN = 0x7af2ff, WARM = 0xffe08a;

// ---------- shapes ----------
/** a box with cut edges: 44 triangles, and the light catches on every edge */
function cbox(w: number, h: number, d: number, c = 0.3) {
  const X = w / 2, Y = h / 2, Z = d / 2, out: number[] = [], a = V(), b = V(), n = V(), mid = V();
  const tri = (p: number[], q: number[], r: number[]) => { a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); n.crossVectors(a, b); mid.set(p[0] + q[0] + r[0], p[1] + q[1] + r[1], p[2] + q[2] + r[2]); if (n.dot(mid) >= 0) out.push(...p, ...q, ...r); else out.push(...p, ...r, ...q); };
  const quad = (p: number[], q: number[], r: number[], s: number[]) => { tri(p, q, r); tri(p, r, s); };
  /** the corner's point that lies on the face looking along axis k */
  const at = (i: number, j: number, k: number, f: number) => [i * (X - (f === 0 ? 0 : c)), j * (Y - (f === 1 ? 0 : c)), k * (Z - (f === 2 ? 0 : c))], S = [-1, 1];
  for (const s of S) { quad(at(s, -1, -1, 0), at(s, 1, -1, 0), at(s, 1, 1, 0), at(s, -1, 1, 0)); quad(at(-1, s, -1, 1), at(1, s, -1, 1), at(1, s, 1, 1), at(-1, s, 1, 1)); quad(at(-1, -1, s, 2), at(1, -1, s, 2), at(1, 1, s, 2), at(-1, 1, s, 2)); }
  for (const s of S) for (const t of S) { quad(at(-1, s, t, 1), at(1, s, t, 1), at(1, s, t, 2), at(-1, s, t, 2)); quad(at(s, -1, t, 0), at(s, 1, t, 0), at(s, 1, t, 2), at(s, -1, t, 2)); quad(at(s, t, -1, 0), at(s, t, 1, 0), at(s, t, 1, 1), at(s, t, -1, 1)); }
  for (const i of S) for (const j of S) for (const k of S) tri(at(i, j, k, 0), at(i, j, k, 1), at(i, j, k, 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out), 3)); g.computeVertexNormals(); return g;
}
/** what one piece is made of: painted metal, window glass (lit at night), things that shine */
interface Look { m: Kit; g: Kit; l: Kit }
const look = (): Look => ({ m: new Kit(), g: new Kit(), l: new Kit() });

const RH = 12.5, W = 12, ROWC = [NAVY, BLUE, BLUE, SILVER, SILVER, DARK, SILVER, RED, RED, RED, BLUE, BLUE];
/** One block of the tower: windows on its two outer sides, machinery on the two that nobody sees until he opens. */
function block(row: number, sx: number, sz: number): Look {
  const q = look(), { m, g, l } = q, c = ROWC[row], trim = row % 2 ? WHITE : GOLD; m.add(cbox(W - 0.1, RH - 0.1, W - 0.1, 0.35), c);
  // a face: x along it, y up, z out of it
  const side = (ry: number, f: () => void) => { for (const k of [m, g, l]) k.at.makeRotationY(ry).multiply(new THREE.Matrix4().makeTranslation(0, 0, W / 2)); f(); for (const k of [m, g, l]) k.at.identity(); };
  const pane = (x: number, y: number, w: number, h: number) => { g.box(w, h, 0.12, 0xffffff, x, y, 0.02); };
  for (const [ry, front] of [[sz > 0 ? 0 : PI, true], [sx > 0 ? PI / 2 : -PI / 2, false]] as const) side(ry, () => {
    if (row === 0) {
      if (front && sz > 0) { // the big front door: half of it on each block
        const e = sx, x = -e * 2.6; /* towards the middle of the tower */ m.box(6.4, 9.6, 0.5, GOLD, x, -1.4, 0.1); g.box(5.4, 8.6, 0.3, 0xffffff, x - e * 0.4, -1.8, 0.32); m.box(0.3, 8.6, 0.2, NAVY, x, -1.8, 0.46).box(5.4, 0.3, 0.2, NAVY, x - e * 0.4, 0.6, 0.46); l.ball(0.42, WARM, x + e * 1.6, -2.4, 0.6); m.add(cbox(7.4, 0.7, 3, 0.2), RED, x, 3.9, 1.3); l.ball(0.85, WARM, e * 3.9, 1.2, 0.3, { sz: 0.6 });
      } else { for (const x of [-2.9, 2.9]) { pane(x, -0.6, 4.4, 6.4); m.box(4.9, 0.5, 0.7, WHITE, x, 2.9, 0.15).box(4.9, 0.4, 0.7, WHITE, x, -4.1, 0.15).box(0.25, 6.4, 0.2, NAVY, x, -0.6, 0.12); } }
      m.add(cbox(W + 0.5, 1.6, 0.9, 0.25), DARK, 0, -5.4, 0.2);
    } else if (row === 5) { // the belt: yellow and black stripes, and air slots
      for (let i = 0; i < 6; i++) m.box(1.15, 3.1, 0.16, i % 2 ? INK : GOLD, -4.9 + i * 1.95, 3.2, 0.06, { rz: -0.5 }); for (let i = 0; i < 4; i++) m.box(9.4, 0.62, 0.5, i % 2 ? STEEL : SILVER, 0, -0.4 - i * 1.25, 0.1, { rx: 0.35 });
    } else if (row === 7 || row === 8) { for (const x of [-3.6, 0, 3.6]) { pane(x, -0.2, 2.7, 9.2); m.box(3.1, 0.4, 0.6, WHITE, x, 4.6, 0.12).box(3.1, 0.35, 0.6, WHITE, x, -5, 0.12); } m.box(11, 0.34, 0.4, WHITE, 0, 0.3, 0.1);
    } else if (row === 9) { m.add(new THREE.TorusGeometry(3.6, 0.55, 8, 28), GOLD, 0, 0, 0.1).cyl(4.3, 4.3, 0.3, WHITE, 0, 0, 0, { rx: PI / 2 }, 28); g.cyl(3.4, 3.4, 0.5, 0xffffff, 0, 0, 0, { rx: PI / 2 }, 28); m.box(7, 0.3, 0.2, RED, 0, 0, 0.3).box(0.3, 7, 0.2, RED, 0, 0, 0.3);
    } else if (row === 3 || row === 4 || row === 6) { for (let i = 0; i < 3; i++) { pane(0, 3.7 - i * 3.8, 10, 1.9); m.box(10.6, 0.4, 0.75, i === 1 ? RED : WHITE, 0, 5 - i * 3.8, 0.2); for (const x of [-2.5, 2.5]) m.box(0.22, 1.9, 0.2, STEEL, x, 3.7 - i * 3.8, 0.12); }
    } else { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { pane(-3.6 + i * 3.6, 3.7 - j * 3.8, 2.5, 2.6); m.box(2.9, 0.32, 0.6, WHITE, -3.6 + i * 3.6, 2.25 - j * 3.8, 0.12); if ((i + j + row) % 4 === 0) m.box(2.7, 0.8, 0.9, [GOLD, TEAL, RED][j], -3.6 + i * 3.6, 2.75 - j * 3.8, 0.3); } }
    m.add(cbox(W + 0.6, 0.75, 0.8, 0.2), trim, 0, RH / 2 - 0.42, 0.12);
  });
  for (const ry of [sz > 0 ? PI : 0, sx > 0 ? -PI / 2 : PI / 2]) side(ry, () => {
    m.add(cbox(10.2, 10.6, 0.5, 0.2), DARK, 0, 0, 0); for (const s of [-1, 1]) { m.cyl(0.62, 0.62, 9.6, STEEL, s * 3.6, 0, 0.35, {}, 10).cyl(0.95, 0.95, 3.4, row % 2 ? ORANGE : TEAL, s * 3.6, s * 1.6, 0.35, {}, 10); }
    m.cyl(2.1, 2.1, 0.7, GOLD, 0, 1.6, 0.35, { rx: PI / 2 }, 14).cyl(1.2, 1.2, 0.9, DARK, 0, 1.6, 0.4, { rx: PI / 2 }, 12); for (let i = 0; i < 3; i++) m.box(3.4, 0.5, 0.4, SILVER, 0, -2 - i * 1.1, 0.35); l.box(3, 0.45, 0.3, CYAN, 0, 4.4, 0.35);
  });
  m.add(cbox(1.3, RH, 1.3, 0.3), trim, sx * (W / 2 - 0.25), 0, sz * (W / 2 - 0.25)); return q;
}

// ---------- how he is put together ----------
type Limb = 'foot' | 'shin' | 'thigh' | 'upper' | 'fore' | 'hand';
export type Part = 'pelvis' | 'belly' | 'chest' | 'head' | `${Limb}${0 | 1}` | `rod${0 | 1}` | `f${number}`;
interface Bone { part: Part; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; tp: THREE.Vector3; ts: THREE.Vector3; via: THREE.Vector3; t0: number; t1: number; grow: boolean; bone: THREE.Bone; click: boolean }
/** side 0 = his right (-x when he looks along +z), side 1 = his left */
export const SD = [-1, 1];
export const THIGH = 27, SHIN = 27, ANKLE = 8, UP = 19, FORE = 22, HIP = 61.5, HIPX = 8, STANCE = 11, SHX = 23, SHY = 19, TOWER = 12 * RH;
/** where the child sits, in the frame of the chest: on his right shoulder */ export const SEAT = V(-SHX - 1, 30.85, 1.6);
/** the middle of his open hand, where the child stands, in the frame of the hand */ export const PALM = V(0, -6.4, 2.75);

export interface Foot { p: THREE.Vector3; yaw: number; pitch: number }
export interface Arm { /** where the wrist is, in the frame of the chest */ to: THREE.Vector3; /** 0 = the hand goes on along the arm, 1 = it lies flat, palm up */ flat: number; /** how far the hand has come down out of the arm */ rod: number; /** 0 open .. 1 fist */ grip: number }
export class Body {
  readonly g = new THREE.Group(); readonly glass: THREE.MeshStandardMaterial; private bones: Bone[] = []; private M = new Map<Part, THREE.Matrix4>(); private Q = new Map<Part, THREE.Quaternion>();
  // where he is and how he stands (world for the feet and the root, his own meters for the rest)
  readonly pos = V(); yaw = 0; /** height of the hips over pos.y */ hip = HIP; sway = 0; hipZ = 0; lean = 0; twist = 0; roll = 0; readonly feet: Foot[] = SD.map(() => ({ p: V(), yaw: 0, pitch: 0 })); readonly arms: Arm[] = SD.map((s) => ({ to: V(s * 4, -36, 5), flat: 0, rod: 0, grip: 0.35 }));
  headYaw = 0; headPitch = 0; /** eyelids, 1 = shut */ lid = 1; talk = 0; look = V(); heart = 1; /** 0 = a tower .. 1 = a robot */ k = 0; /** every time a piece snaps into its place */ onClick: ((p: THREE.Vector3) => void) | null = null;
  private meshes: THREE.SkinnedMesh[] = [];
  constructor() {
    const geos: [Kit[], number[]][] = [[[], []], [[], []], [[], []]];
    const add = (part: Part, L: Look, p: THREE.Vector3, o: Partial<Bone> = {}) => { const i = this.bones.length; for (const [j, k] of [L.m, L.g, L.l].entries()) if (!k.empty) { geos[j][0].push(k); geos[j][1].push(i); } const b: Bone = { part, p, q: new THREE.Quaternion(), s: V(1, 1, 1), tp: V(), ts: V(1, 1, 1), via: V(), t0: 0, t1: 1, grow: false, click: false, bone: new THREE.Bone(), ...o }; b.bone.matrixAutoUpdate = false; this.bones.push(b); return b; };
    // the forty-eight blocks: [part, place, size] on the robot, and when each one moves
    for (let r = 0; r < 12; r++) for (const i of [0, 1] as const) for (const sz of [-1, 1]) {
      const s = SD[i], z = sz; let part: Part, p: THREE.Vector3, d: [number, number, number], t: [number, number], via = V();
      if (r === 0) { part = `foot${i}`; p = z > 0 ? V(0, 3.7, 8.3) : V(0, 4.4, -3.6); d = z > 0 ? [12.4, 7.4, 12.6] : [11, 8.8, 11.4]; t = [0.06, 0.2]; }
      else if (r < 3) { part = `shin${i}`; p = V(0, r === 2 ? -7.4 : -19.6, z * 3.7); d = r === 2 ? [11.8, 12.4, 7.4] : [13.6, 12.4, 8]; t = [0.1 + r * 0.03, 0.24 + r * 0.03]; }
      else if (r < 5) { part = `thigh${i}`; p = V(0, r === 4 ? -6.6 : -18, z * 3.1); d = [10.4, 11.6, 6.2]; t = [0.15 + r * 0.02, 0.29 + r * 0.02]; }
      else if (r === 5) { part = 'pelvis'; p = V(s * 6.1, 0, z * 4.4); d = [12, 9.4, 8.8]; t = [0.28, 0.42]; via = V(s * 5, 0, z * 6); }
      else if (r === 6) { part = 'belly'; p = V(s * 4.7, 5, z * 3.7); d = [9.4, 10.6, 7.4]; t = [0.33, 0.47]; via = V(0, 0, z * 8); }
      else if (r < 9) { part = 'chest'; p = r === 7 ? V(s * 7.4, 5.8, z * 4.6) : V(s * 8.4, 18.2, z * 4.9 + 0.5); d = r === 7 ? [14.8, 12.4, 9.4] : [16.8, 13, 10.8]; t = [0.36 + (r - 7) * 0.05, 0.52 + (r - 7) * 0.05]; via = V(s * 12, 0, z * 8); }
      else if (r === 9) { part = z > 0 ? 'chest' : `upper${i}`; p = z > 0 ? V(s * (SHX + 1), SHY + 2.6, 0) : V(0, -10.4, 0); d = z > 0 ? [13, 13.4, 14.6] : [8.6, 15.4, 9]; t = z > 0 ? [0.46, 0.62] : [0.5, 0.68]; via = V(s * 22, 8, 0); }
      else if (r === 10) { part = `fore${i}`; p = V(0, -11.2, z * 2.9); d = [10.6, 19, 5.8]; t = [0.56, 0.76]; via = V(s * 46, 6, z * 6); }
      else if (z > 0) { part = `hand${i}`; p = V(0, -4.4, 0); d = [10.4, 7.4, 5.2]; t = [0.64, 0.84]; via = V(s * 58, 4, 14); }
      else { part = 'chest'; p = V(s * 7.6, 14, -14.4); d = [11, 23, 9]; t = [0.6, 0.8]; via = V(s * 10, 12, -44); }
      add(part, block(r, s, z), p, { s: V(d[0] / W, d[1] / RH, d[2] / W), tp: V(s * W / 2, RH * (r + 0.5), z * W / 2), via, t0: t[0], t1: t[1], click: true });
    }
    this.head(add); this.joints(add);
    // one skeleton for the three meshes; the bones are put straight into the world, so nothing here has a place of its own
    const sk = new THREE.Skeleton(this.bones.map((b) => b.bone), this.bones.map(() => new THREE.Matrix4())); this.glass = new THREE.MeshStandardMaterial({ color: 0x8fc9f2, roughness: 0.12, metalness: 0.35, emissive: 0xffd27a, emissiveIntensity: 0 });
    const mats = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.22 }), this.glass, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })];
    geos.forEach(([ks, ids], j) => {
      const parts = ks.map((k, n) => { const g = k.geo(), c = g.attributes.position.count, si = new Uint16Array(c * 4), sw = new Float32Array(c * 4); for (let i = 0; i < c; i++) { si[i * 4] = ids[n]; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g; }), geo = mergeGeometries(parts)!; parts.forEach((g) => g.dispose());
      if (j === 1) geo.deleteAttribute('color'); geo.boundingSphere = new THREE.Sphere(V(), 1e5); const mesh = new THREE.SkinnedMesh(geo, mats[j]); mesh.bind(sk, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = j === 0; mesh.receiveShadow = j < 2; mesh.userData.noCollide = mesh.userData.noHide = true; mesh.name = `blocko ${j}`; this.meshes.push(mesh); this.g.add(mesh);
    }); this.g.name = 'blocko'; this.g.userData.noCollide = true; this.solve(0);
  }
  private hb!: { lids: Bone[]; pupils: Bone[]; mouth: Bone; heart: Bone; rods: Bone[] };
  /** the glass house on the roof is his head: two round windows with the shutters down are his eyes */
  private head(add: (part: Part, L: Look, p: THREE.Vector3, o?: Partial<Bone>) => Bone) {
    const H = look(), t = { t0: 0.7, t1: 0.88 }, up = (y: number, s = 1.3): Partial<Bone> => ({ tp: V(0, TOWER + y * s, 0), ts: V(s, s, s), via: V(0, 26, 10), ...t }); const { m, l } = H;
    m.add(cbox(17, 15, 14.6, 1.4), BLUE, 0, 9, 0).add(cbox(14.2, 11, 2, 0.8), INK, 0, 8.6, 7).add(cbox(17.8, 2.4, 15.6, 0.7), WHITE, 0, 1.6, 0).add(cbox(18, 2.2, 16, 0.8), GOLD, 0, 15.4, 0).add(cbox(4, 5, 17, 0.8), RED, 0, 17, -0.4).add(cbox(9, 3.4, 3, 0.8), SILVER, 0, 1.9, 7.2);
    for (const s of SD) { m.cyl(4, 4, 2.2, RED, s * 9.3, 9, 0, { rz: PI / 2 }, 22).cyl(2.5, 2.5, 1.2, GOLD, s * 10.6, 9, 0, { rz: PI / 2 }, 18).cyl(0.35, 0.55, 9, STEEL, s * 10.4, 15.5, -1, {}, 8); l.ball(1, 0xff5d73, s * 10.4, 20.4, -1).cyl(1.4, 1.4, 0.3, CYAN, s * 11.2, 9, 0, { rz: PI / 2 }, 16); m.add(new THREE.TorusGeometry(2.95, 0.5, 8, 26), SILVER, s * 3.5, 9.6, 8.05); l.cyl(2.7, 2.7, 0.3, 0xe9fdff, s * 3.5, 9.6, 8, { rx: PI / 2 }, 26); }
    for (let i = 0; i < 4; i++) m.box(1.1, 2, 0.4, DARK, -2.7 + i * 1.8, 1.9, 8.7); // the grille under the mouth
    const base = V(0, 0, 0), at: Partial<Bone> = { ...up(0), click: true }; add('head', H, base, at);
    const bit = (f: (k: Look) => void, x: number, y: number, z: number, o: Partial<Bone> = {}) => { const k = look(); f(k); return add('head', k, V(x, y, z), { ...up(0), tp: V(x * 1.3, TOWER + y * 1.3, z * 1.3), ...o }); };
    const pupils = SD.map((s) => bit((k) => { k.m.cyl(1.35, 1.35, 0.3, INK, 0, 0, 0, { rx: PI / 2 }, 20); k.l.ball(0.42, 0xffffff, -0.45, 0.5, 0.16, { sz: 0.3 }); }, s * 3.5, 9.6, 8.25)); // his eyes look about
    const lids = SD.map((s) => bit((k) => { k.m.add(cbox(6.3, 6.4, 0.7, 0.25), BLUE, 0, -3.2, 0); for (let i = 0; i < 3; i++) k.m.box(5.6, 0.28, 0.2, NAVY, 0, -1.6 - i * 1.5, 0.4); k.m.add(cbox(6.7, 0.9, 1, 0.25), GOLD, 0, -6.2, 0.1); }, s * 3.5, 12.9, 8.7));
    const mouth = bit((k) => { for (let i = -4; i <= 4; i++) k.l.box(0.86, 0.95, 0.3, CYAN, i * 0.92, i * i * 0.085, 0); }, 0, 4.6, 8.15, { grow: true, t0: 0.9, t1: 0.96 }); this.hb = { lids, pupils, mouth, heart: null!, rods: [] };
  }
  /** what is hidden inside the tower and comes out: joints, fingers, his heart, the seat */
  private joints(add: (part: Part, L: Look, p: THREE.Vector3, o?: Partial<Bone>) => Bone) {
    const grow = (part: Part, p: THREE.Vector3, t: number, f: (k: Look) => void) => { const k = look(); f(k); return add(part, k, p, { grow: true, t0: t, t1: t + 0.09 }); };
    grow('pelvis', V(0, 0.4, 8.9), 0.46, (k) => { k.m.add(cbox(9, 7, 1.8, 0.6), GOLD).add(cbox(6.4, 4.4, 1, 0.4), RED, 0, 0, 0.8); k.l.cyl(1.5, 1.5, 0.4, WARM, 0, 0, 1.3, { rx: PI / 2 }, 20); });
    grow('belly', V(0, 5, 0), 0.4, (k) => { k.m.cyl(5.6, 6.2, 15, DARK, 0, 0, 0, {}, 20); });
    this.hb.heart = grow('chest', V(0, 18, 11), 0.86, (k) => { k.m.cyl(5, 5.6, 1.6, GOLD, 0, 0, 0, { rx: PI / 2 }, 28); k.l.ball(1.55, 0xff6f91, -1.25, 0.9, 0.9, { sz: 0.4 }).ball(1.55, 0xff6f91, 1.25, 0.9, 0.9, { sz: 0.4 }).cone(2.62, 3.5, 0xff6f91, 0, -1.35, 0.85, { rx: PI, sz: 0.24 }, 16); });
    grow('chest', V(0, 25.5, 1), 0.66, (k) => { k.m.cyl(4.6, 6, 6, DARK, 0, 0, 0, {}, 18).add(new THREE.TorusGeometry(5, 0.7, 8, 24), SILVER, 0, 0.8, 0, { rx: PI / 2 }); });
    for (const i of [0, 1] as const) {
      const s = SD[i], hinge = (r: number, w: number, c: number) => (k: Look) => { k.m.cyl(r, r, w, c, 0, 0, 0, { rz: PI / 2 }, 20).cyl(r * 0.62, r * 0.62, w + 0.9, DARK, 0, 0, 0, { rz: PI / 2 }, 16); k.l.cyl(r * 0.3, r * 0.3, w + 1.2, CYAN, 0, 0, 0, { rz: PI / 2 }, 12); };
      grow(`thigh${i}`, V(0, 0, 0), 0.24, (k) => { k.m.ball(5.6, STEEL, 0, 0, 0); }); grow(`shin${i}`, V(0, 0, 0.6), 0.22, hinge(4.6, 11.4, GOLD)); grow(`shin${i}`, V(0, -1.5, 6.6), 0.3, (k) => { k.m.add(cbox(9, 9.5, 3, 1.1), RED); k.l.box(5, 0.7, 0.4, CYAN, 0, 1.4, 1.5); }); grow(`foot${i}`, V(0, ANKLE + 0.4, 0), 0.2, (k) => { k.m.ball(5.2, STEEL, 0, 0, 0); });
      grow(`foot${i}`, V(0, 1.6, 14), 0.3, (k) => { k.m.add(cbox(13.2, 3.2, 3, 0.8), GOLD); for (const x of [-3.6, 3.6]) k.l.cyl(1, 1, 0.4, WARM, x, 3.6, 1, { rx: PI / 2 }, 14); });
      grow('chest', V(s * (SHX + 1), SHY + 9.6, 0), 0.7, (k) => { k.m.add(cbox(14, 1.8, 15.6, 0.6), NAVY).add(cbox(12.6, 0.5, 14.2, 0.2), BLUE, 0, 0.85, 0); }); grow(`upper${i}`, V(), 0.6, (k) => { k.m.ball(6.2, STEEL, 0, 0, 0); }); grow(`fore${i}`, V(), 0.72, hinge(4.4, 9.8, GOLD)); grow(`fore${i}`, V(s * 5.7, -9, 0), 0.8, (k) => { k.m.add(cbox(1.8, 13, 7, 0.6), RED); k.l.box(0.4, 8, 0.8, CYAN, s * 0.95, 0, 0); }); grow(`fore${i}`, V(0, -FORE + 0.4, 0), 0.78, (k) => { k.m.cyl(3.7, 3.7, 2.4, DARK, 0, 0, 0, {}, 18); });
      grow('chest', V(s * 7.6, 1.4, -14.6), 0.84, (k) => { k.m.cyl(3.4, 4.6, 4.4, DARK, 0, 0, 0, {}, 20).add(new THREE.TorusGeometry(4.4, 0.5, 8, 24), GOLD, 0, -2.1, 0, { rx: PI / 2 }); k.l.cyl(3.6, 3.6, 0.2, 0xffa24a, 0, -2.25, 0, {}, 20); }); grow('chest', V(s * 15, 24, -15.5), 0.86, (k) => { k.m.add(cbox(1.6, 9, 17, 0.6), RED, 0, 0, 0, { rx: -0.5, rz: -s * 0.55 }).add(cbox(1.9, 3, 17.4, 0.6), GOLD, s * 0.05, 4.4, -2.3, { rx: -0.5, rz: -s * 0.55 }); });
      this.hb.rods.push(grow(`rod${i}`, V(), 0.8, (k) => { k.m.cyl(2.2, 2.2, 1, SILVER, 0, 0.5, 0, {}, 18).cyl(2.5, 2.5, 0.06, RED, 0, 0.35, 0, {}, 18).cyl(2.5, 2.5, 0.06, RED, 0, 0.7, 0, {}, 18); }));
      // three fingers and a thumb, two bones each
      for (let f = 0; f < 4; f++) for (const j of [0, 1]) grow(`f${i * 8 + f * 2 + j}`, V(0, j ? -2.1 : -2.4, 0), 0.82 + f * 0.012, (k) => { const w = f === 3 ? 3 : 2.8, len = j ? 4.4 : 5; k.m.add(cbox(w, len, 3, 0.55), j ? SILVER : DARK).cyl(1.5, 1.5, w + 0.3, GOLD, 0, len / 2, 0, { rz: PI / 2 }, 12); if (j) k.m.add(cbox(w + 0.15, 1.5, 3.2, 0.4), RED, 0, -1.6, 0); });
    }
    // the seat on his shoulder: a red bench with a rail all round, made for somebody small
    grow('chest', V(SEAT.x, SEAT.y - 0.72, SEAT.z), 0.92, (k) => { const m = k.m; m.add(cbox(4.6, 0.5, 5.2, 0.12), GOLD, 0, -0.3, 0.2).add(cbox(1.7, 0.42, 0.95, 0.12), RED, 0, 0.42, 0.05).add(cbox(1.7, 0.7, 0.26, 0.1), RED, 0, 0.75, -0.5, { rx: -0.12 }).box(1.4, 0.4, 0.7, DARK, 0, 0.12, 0); for (const [x, z] of [[-2.1, 2.6], [2.1, 2.6], [-2.1, -2.2], [2.1, -2.2], [-2.1, 0.2], [2.1, 0.2]]) { m.cyl(0.07, 0.07, 1.1, SILVER, x, 0.5, z, {}, 8); k.l.ball(0.13, WARM, x, 1.12, z); } for (const x of [-2.1, 2.1]) m.cyl(0.06, 0.06, 4.8, SILVER, x, 0.95, 0.2, { rx: PI / 2 }, 8); m.cyl(0.06, 0.06, 4.2, SILVER, 0, 0.95, 2.6, { rz: PI / 2 }, 8); });
  }

  // ---------- bending ----------
  private a = V(); private b = V(); private c = V(); private x = V(); private y = V(); private z = V(); private m = new THREE.Matrix4(); private root = new THREE.Matrix4(); private rootQ = new THREE.Quaternion(); private e = new THREE.Euler(); private q1 = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private one = V(1, 1, 1);
  private set(part: Part, p: THREE.Vector3, q: THREE.Quaternion) { let m = this.M.get(part); if (!m) { this.M.set(part, (m = new THREE.Matrix4())); this.Q.set(part, new THREE.Quaternion()); } m.compose(p, q, this.one); this.Q.get(part)!.copy(q); return m; }
  /** from the frame of a part to the world */
  world(part: Part, o: THREE.Vector3) { return o.applyMatrix4(this.M.get(part)!).applyMatrix4(this.root); }
  /** how a part is turned in the world */
  turn(part: Part, o: THREE.Quaternion) { return o.copy(this.rootQ).multiply(this.Q.get(part)!); }
  /** from the world to the frame of the chest */
  toChest(o: THREE.Vector3) { return o.applyMatrix4(this.m.copy(this.root).multiply(this.M.get('chest')!).invert()); }
  /** a limb of two bones from `a` to `c` (moved nearer when it is too far), the joint bends towards `pole`; both bones hang along -y */
  private limb(p1: Part, p2: Part, a: THREE.Vector3, c: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
    const { x, y, z, b } = this; y.subVectors(c, a); let d = y.length(); const far = (l1 + l2) * 0.9995; if (d > far) { y.multiplyScalar(far / d); d = far; c.copy(a).add(y); } const near = Math.abs(l1 - l2) + 0.6; if (d < near) { y.setLength(near); d = near; c.copy(a).add(y); } y.divideScalar(d);
    z.copy(pole).addScaledVector(y, -pole.dot(y)).normalize(); const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along)); b.copy(a).addScaledVector(y, along).addScaledVector(z, out);
    const put = (part: Part, from: THREE.Vector3, to: THREE.Vector3) => { y.subVectors(from, to).normalize(); x.crossVectors(y, z).normalize(); const w = this.c.crossVectors(x, y); this.m.makeBasis(x, y, w); this.set(part, from, this.q1.setFromRotationMatrix(this.m)); }; put(p1, a, b); put(p2, b, c);
  }
  private A = V(); private C = V(); private P = V();
  /** Work out where every piece is. `t` = the clock, for breathing and blinking. */
  solve(t: number) {
    const { e, q1, q2, A, C, P } = this; this.rootQ.setFromAxisAngle(V(0, 1, 0), this.yaw); this.root.compose(this.pos, this.rootQ, this.a.set(U, U, U)); const inv = this.m.copy(this.root).invert().clone(), rest = this.k;
    const breathe = rest >= 1 ? Math.sin(t * 1.3) * 0.25 : 0; q1.setFromEuler(e.set(this.lean * 0.35, this.twist * -0.4, this.roll * 0.6, 'YXZ')); this.set('pelvis', A.set(this.sway, this.hip, this.hipZ), q1); const pm = this.M.get('pelvis')!, pq = this.Q.get('pelvis')!;
    q2.copy(pq).multiply(q1.setFromEuler(e.set(this.lean * 0.3, this.twist * 0.6, -this.roll * 0.6, 'YXZ'))); this.set('belly', A.set(0, 4, 0).applyMatrix4(pm), q2); q2.multiply(q1.setFromEuler(e.set(this.lean * 0.35, this.twist * 0.8, -this.roll * 0.7, 'YXZ'))); this.set('chest', A.set(0, 10.6 + breathe, 0).applyMatrix4(this.M.get('belly')!), q2); const cm = this.M.get('chest')!, cq = this.Q.get('chest')!;
    q2.copy(cq).multiply(q1.setFromEuler(e.set(this.headPitch, this.headYaw, 0, 'YXZ'))); this.set('head', A.set(0, 27, 1).applyMatrix4(cm), q2);
    for (const i of [0, 1] as const) {
      const s = SD[i], f = this.feet[i], arm = this.arms[i]; // the leg: from the hip to the ankle over the foot
      q1.setFromEuler(e.set(f.pitch, f.yaw - this.yaw, 0, 'YXZ')); A.copy(f.p).applyMatrix4(inv); C.set(0, ANKLE, 0).applyQuaternion(q1).add(A); const hipAt = P.set(s * HIPX, -2.4, 0).applyMatrix4(pm).clone(), pole = P.set(s * 0.16, 0.05, 1).applyQuaternion(q2.setFromAxisAngle(this.a.set(0, 1, 0), (f.yaw - this.yaw) * 0.6)).clone(), want = C.clone(); this.set(`foot${i}`, A, q1); this.limb(`thigh${i}`, `shin${i}`, hipAt, C, THIGH, SHIN, pole); A.add(C).sub(want); this.set(`foot${i}`, A.clone(), this.Q.get(`foot${i}`)!.clone());
      // the arm
      const sh = V(s * SHX, SHY, 0).applyMatrix4(cm), w = arm.to.clone().add(V(s * SHX, SHY, 0)).applyMatrix4(cm), up = clamp((arm.to.y + 6) / 26, 0, 1), pv = V(s * (0.35 + up), -0.25 - up * 0.6, -1 + up * 0.7).applyQuaternion(cq); this.limb(`upper${i}`, `fore${i}`, sh, w, UP, FORE, pv);
      const hq = this.Q.get(`fore${i}`)!.clone(), flat = this.q2.setFromEuler(e.set(-PI / 2, 0, 0)); hq.slerp(flat, arm.flat); const hp = w.clone(); if (arm.rod > 0.05) hp.y -= arm.rod; this.set(`hand${i}`, hp, hq); this.set(`rod${i}`, hp, new THREE.Quaternion()); this.hb.rods[i].s.set(1, Math.max(0.01, arm.rod + 1.4), 1);
      const hm = this.M.get(`hand${i}`)!, gr = arm.grip; for (let n = 0; n < 4; n++) { const th = n === 3, base = th ? V(-s * 5.6, -3.4, 1) : V((n - 1) * 3.45, -8, 0), bq = hq.clone().multiply(q1.setFromEuler(e.set(-0.12 - gr * (th ? 0.9 : 1.45), 0, th ? -s * (0.85 - gr * 0.7) : (n - 1) * 0.07 * (1 - gr), 'ZYX'))); const m0 = this.set(`f${i * 8 + n * 2}`, base.applyMatrix4(hm), bq), tip = V(0, -5, 0).applyMatrix4(m0); this.set(`f${i * 8 + n * 2 + 1}`, tip, bq.clone().multiply(q1.setFromEuler(e.set(-0.15 - gr * 1.5, 0, 0)))); }
    }
    // the face
    const h = this.hb, blink = rest >= 1 && this.lid < 0.5 && (t * 0.23) % 1 < 0.028 ? 1 : 0, lid = Math.max(this.lid, blink); for (const i of [0, 1]) { h.lids[i].s.set(1, 0.1 + lid * 0.9, 1); h.lids[i].ts.set(1.3, 1.3 * (0.1 + lid * 0.9), 1.3); h.pupils[i].p.set(SD[i] * 3.5 + clamp(this.look.x, -1, 1) * 1.05, 9.6 + clamp(this.look.y, -1, 1) * 1, 8.25); h.pupils[i].tp.set(h.pupils[i].p.x * 1.3, TOWER + h.pupils[i].p.y * 1.3, 8.25 * 1.3); }
    h.mouth.s.set(1, 1 + this.talk * (1.2 + Math.sin(t * 23) * 0.9), 1); h.heart.s.setScalar(1 + Math.max(0, Math.sin(t * 5.2)) ** 6 * 0.12 * this.heart);
    this.place();
  }
  private tq = new THREE.Quaternion(); private ts = V(); private was = 0;
  /** every piece: from its place in the tower to its place on the robot */
  private place() {
    const k = this.k, { a, b, c, tq, ts } = this, w = this.was; this.was = k;
    for (const o of this.bones) {
      const mw = o.bone.matrixWorld, u = o.t0 >= o.t1 ? 1 : clamp((k - o.t0) / (o.t1 - o.t0), 0, 1), M = this.M.get(o.part)!, Q = this.Q.get(o.part)!;
      if (o.grow) { const g = u < 1 ? u * u * (3 - 2 * u) * (1 + 0.35 * Math.sin(u * PI)) : 1; a.copy(o.p).applyMatrix4(M); mw.compose(a, Q, ts.copy(o.s).multiplyScalar(Math.max(0.001, g))); }
      else if (u <= 0) mw.compose(o.tp, tq.identity(), o.ts);
      else { a.copy(o.p).applyMatrix4(M); if (u >= 1) mw.compose(a, Q, o.s); else { // out of the wall in an arc, over, and in with a little too much swing
          const v = u * u * (3 - 2 * u), arc = Math.sin(v * PI); b.copy(o.tp).lerp(a, v).addScaledVector(o.via, arc); tq.identity().slerp(Q, ss(0.15, 0.85, u)); ts.copy(o.ts).lerp(o.s, ss(0.4, 0.95, u)); mw.compose(b, tq, ts); } }
      if (o.click && this.onClick && k > w && ((w < o.t1 && k >= o.t1))) { c.setFromMatrixPosition(mw).applyMatrix4(this.root); this.onClick(c); }
      mw.premultiply(this.root);
    }
  }
}
