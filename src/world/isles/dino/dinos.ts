// The dinosaurs. Each one is a single skinned mesh: a smooth body along a row of bones from the tail
// to the neck, and a head, a jaw, eyelids, legs and arms that are part of the same mesh, so a whole
// dinosaur costs one draw call. `SPEC` holds the build of every kind, `pose` moves it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../../kit';

export type DinoKind = 'long' | 'trike' | 'stego' | 'anky' | 'duck' | 'raptor' | 'rex' | 'ptero' | 'plesio';
export interface DinoLook { kind: DinoKind; body: number; belly: number; mark: number; accent: number; eye: number; size: number; pattern?: 'spots' | 'stripes' | 'plain'; crown?: boolean; bow?: number; glasses?: boolean; cute?: number; saddle?: number; /** fewer triangles, for crowds of little ones */ fine?: number; /** the plates of the back are left out, they are made one by one */ bare?: boolean }
export interface DinoPose {
  /** steps per second */ walk?: number; /** where it looks: left is plus, up is plus */ yaw?: number; up?: number; mouth?: number; happy?: number; sleep?: number;
  /** a long neck that comes down to the ground, 0..1 */ low?: number; /** 0 on the ground, 1 in the air */ fly?: number; flap?: number; bank?: number; /** leaning back for a big roar */ roar?: number; /** swings its tail hard to one side, -1..1 */ whip?: number; /** legs folded, on its belly */ sit?: number;
}
const PI = Math.PI, INK = 0x1c1626, WHITE = 0xf2efe6, CLAW = 0xf3ead2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), up = V(0, 1, 0);
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let fine = 1;
const ball = (k: Kit, r: number, c: number, x: number, y: number, z: number, o = {}, n = 20) => { const m = Math.max(6, Math.round(n * fine)); return k.add(new THREE.SphereGeometry(r, m, Math.max(5, Math.round(m * 0.7))), c, x, y, z, o); };
/** a horn or a claw that bends */
function horn(k: Kit, c: number, at: THREE.Vector3, dir: THREE.Vector3, bend: THREE.Vector3, r: number, len: number, n = 6) {
  const p = at.clone(), d = dir.clone().normalize(), l = len / n; for (let i = 0; i < n; i++) { const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d)), a = r * (1 - i / n), b = r * (1 - (i + 1) / n) + 0.004, m = p.clone().addScaledVector(d, l / 2); k.cyl(b, a, l * 1.12, c, m.x, m.y, m.z, { rx: q.x, ry: q.y, rz: q.z }, 10); p.addScaledVector(d, l); d.addScaledVector(bend, 1 / n).normalize(); }
}

/** thick: along the back from the tail to the neck: [z, half the width, half the height, higher or lower] */
interface Spec { y: number; thick: [number, number, number, number?][]; bones: number[]; hip: number; tail: number[]; neck: number[]; lean?: number; head: [number, number]; two?: boolean; /** [x, y, z, thigh, shin, foot, radius] front and back */ legs: [number, number, number, number, number, number, number][]; stride: number }
export const SPEC: Record<DinoKind, Spec> = {
  long: { y: 4.3, hip: 5, stride: 0.34, head: [0.02, 0.5], tail: [0.1, 0.06, 0, -0.06, -0.1], neck: [-0.4, -0.36, -0.22, -0.1, 0.02, 0.12], legs: [[0.98, -0.55, 1.25, 1.95, 1.8, 0, 0.6], [1.02, -0.6, -1.3, 1.95, 1.75, 0, 0.68]],
    thick: [[-10.6, 0.03, 0.03], [-9, 0.12, 0.13], [-7, 0.24, 0.26], [-5, 0.44, 0.48], [-3.5, 0.8, 0.88], [-2.2, 1.3, 1.42], [-0.6, 1.7, 1.78], [0.9, 1.6, 1.68], [2, 1.15, 1.28], [3, 0.82, 0.92], [4.2, 0.63, 0.7], [6, 0.52, 0.56], [8, 0.46, 0.5], [9.8, 0.44, 0.46], [10.2, 0.2, 0.2]], bones: [-9, -7.4, -5.8, -4.2, -2.8, 0, 2.3, 3.7, 5.1, 6.5, 7.9, 9.3] },
  trike: { y: 1.85, hip: 3, stride: 0.5, head: [0.1, 0.55], tail: [0.18, 0.12, -0.05], neck: [0.02], legs: [[0.78, -0.4, 1.0, 0.75, 0.62, 0, 0.36], [0.82, -0.4, -0.95, 0.78, 0.6, 0, 0.42]],
    thick: [[-3.5, 0.04, 0.04], [-2.8, 0.18, 0.18], [-2, 0.45, 0.48], [-1.1, 0.96, 1.0], [0, 1.22, 1.24], [1, 1.12, 1.15], [1.7, 0.84, 0.9], [2.1, 0.6, 0.62], [2.4, 0.2, 0.2]], bones: [-3.1, -2.35, -1.6, 0, 1.5] },
  stego: { y: 2.0, hip: 3, stride: 0.45, head: [-0.02, 0.35], tail: [-0.12, -0.12, -0.04], neck: [0.12, 0.1], legs: [[0.66, -0.5, 1.0, 0.72, 0.68, 0, 0.32], [0.78, -0.35, -0.85, 0.95, 0.62, 0, 0.44]],
    thick: [[-4.5, 0.05, 0.05], [-3.6, 0.17, 0.19], [-2.6, 0.38, 0.45], [-1.6, 0.78, 0.92, 0.06], [-0.4, 1.12, 1.38, 0.16], [0.7, 1.0, 1.16, 0.02], [1.5, 0.66, 0.74, -0.2], [2.2, 0.42, 0.46, -0.4], [2.7, 0.34, 0.36, -0.5], [2.95, 0.1, 0.1, -0.52]], bones: [-3.9, -2.9, -1.9, 0, 1.5, 2.3] },
  anky: { y: 1.25, hip: 3, stride: 0.6, head: [0.02, 0.4], tail: [-0.05, -0.04, -0.02], neck: [0.0], legs: [[1.0, -0.3, 0.85, 0.42, 0.4, 0, 0.3], [1.02, -0.3, -0.75, 0.42, 0.4, 0, 0.34]],
    thick: [[-3.9, 0.16, 0.14], [-3, 0.2, 0.18], [-2, 0.42, 0.36], [-1.2, 1.1, 0.68], [0, 1.5, 0.9], [1, 1.3, 0.8], [1.6, 0.8, 0.58], [1.95, 0.5, 0.42], [2.2, 0.15, 0.12]], bones: [-3.5, -2.6, -1.7, 0, 1.4] },
  duck: { y: 2.55, hip: 3, stride: 0.5, two: true, lean: -0.16, head: [0.06, 0.3], tail: [0.04, 0.05, 0.08], neck: [-0.34, -0.42, 0.1, 0.32], legs: [[0.52, -0.25, 0.1, 1.05, 0.95, 0.62, 0.46]],
    thick: [[-4.4, 0.05, 0.1], [-3.3, 0.16, 0.34], [-2.1, 0.36, 0.62], [-1, 0.7, 0.88], [0, 0.88, 1.02], [0.9, 0.76, 0.92], [1.5, 0.5, 0.62], [2.2, 0.36, 0.4], [2.8, 0.32, 0.35], [3.1, 0.12, 0.12]], bones: [-3.7, -2.7, -1.75, 0, 1.2, 1.8, 2.3, 2.75] },
  raptor: { y: 1.32, hip: 3, stride: 0.72, two: true, lean: -0.1, head: [0.04, 0.16], tail: [0.02, 0.0, -0.04], neck: [-0.62, -0.42, 0.3, 0.6], legs: [[0.28, -0.1, 0.0, 0.56, 0.56, 0.36, 0.2]],
    thick: [[-2.9, 0.03, 0.03], [-2, 0.08, 0.08], [-1.2, 0.17, 0.18], [-0.5, 0.33, 0.37], [0.1, 0.42, 0.47], [0.6, 0.36, 0.4], [1.0, 0.24, 0.26], [1.5, 0.19, 0.2], [1.7, 0.08, 0.08]], bones: [-2.4, -1.75, -1.1, 0, 0.72, 1.0, 1.25, 1.5] },
  rex: { y: 3.75, hip: 4, stride: 0.42, two: true, lean: -0.2, head: [0.12, 0.62], tail: [0.05, 0.06, 0.08, 0.06], neck: [-0.34, -0.3, 0.36], legs: [[0.86, -0.35, -0.05, 1.55, 1.35, 0.92, 0.72]],
    thick: [[-6, 0.06, 0.07], [-4.6, 0.24, 0.28], [-3.1, 0.52, 0.6], [-1.7, 0.94, 1.08], [-0.3, 1.26, 1.44], [0.9, 1.18, 1.36], [1.7, 0.92, 1.06], [2.4, 0.78, 0.86], [2.95, 0.7, 0.74], [3.3, 0.3, 0.3]], bones: [-5.2, -4, -2.9, -1.8, 0, 1.6, 2.2, 2.8] },
  ptero: { y: 1.15, hip: 1, stride: 0.5, head: [0.04, 0.16], tail: [0.1], neck: [-0.55, -0.35, 0.25], legs: [[0.2, -0.2, -0.35, 0.42, 0.42, 0, 0.1]],
    thick: [[-1.1, 0.03, 0.03], [-0.7, 0.2, 0.2], [0, 0.42, 0.42], [0.6, 0.36, 0.37], [1, 0.2, 0.22], [1.5, 0.15, 0.16], [1.65, 0.05, 0.05]], bones: [-0.6, 0, 0.8, 1.1, 1.4] },
  plesio: { y: 0.1, hip: 2, stride: 0.3, head: [0.02, 0.3], tail: [0, 0], neck: [-0.5, -0.36, -0.2, 0.04, 0.26], legs: [],
    thick: [[-3.2, 0.04, 0.04], [-2.4, 0.22, 0.24], [-1.4, 0.8, 0.72], [0, 1.22, 0.98], [1.1, 0.95, 0.8], [1.8, 0.5, 0.5], [3, 0.32, 0.34], [5, 0.27, 0.28], [5.8, 0.24, 0.25], [6.05, 0.08, 0.08]], bones: [-2.5, -1.5, 0, 1.6, 2.6, 3.6, 4.6, 5.5] },
};

/** where the plates stand along the back of a stegosaurus: z, size, which side it leans to */
export const PLATES: [number, number, number][] = [[1.75, 0.42, 1], [1.25, 0.62, -1], [0.7, 0.84, 1], [0.1, 1.02, -1], [-0.5, 1.08, 1], [-1.1, 0.94, -1], [-1.7, 0.72, 1], [-2.3, 0.5, -1]];
export const plateGeo = () => { const s = new THREE.Shape(); s.moveTo(-0.3, -0.12); s.quadraticCurveTo(-0.62, 0.42, -0.2, 0.86); s.quadraticCurveTo(0, 1.12, 0.2, 0.86); s.quadraticCurveTo(0.62, 0.42, 0.3, -0.12); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10, steps: 1 }).translate(0, 0, -0.04).rotateY(PI / 2); };

const top = (S: Spec, z: number) => { const T = S.thick; let i = 0; while (i < T.length - 2 && z > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], u = ss(0, 1, (z - a[0]) / (b[0] - a[0])), m = (p: number, q: number) => p + (q - p) * u; return { w: m(a[1], b[1]), h: m(a[2], b[2]), y: m(a[3] ?? 0, b[3] ?? 0) }; };
export const backAt = (kind: DinoKind, z: number) => { const q = top(SPEC[kind], z); return q.y + q.h; };

interface Leg { a: THREE.Bone; b: THREE.Bone; c: THREE.Bone | null; s: number; front: boolean }
let hide: THREE.MeshStandardMaterial | null = null;
/** one cloth for all of them */
export const dinoMat = () => (hide ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));

export class Dino {
  readonly g = new THREE.Group(); readonly mesh: THREE.SkinnedMesh; readonly spec: Spec; readonly bones: THREE.Bone[] = []; readonly hip: THREE.Bone; readonly head = new THREE.Bone(); readonly jaw = new THREE.Bone(); private lids = new THREE.Bone(); private brow = new THREE.Bone(); private legs: Leg[] = []; private arms: THREE.Bone[] = []; private wings: { a: THREE.Bone; b: THREE.Bone; s: number }[] = [];
  private t = Math.random() * 9; private step = Math.random() * 6; private beat = 0; private blink = 1 + Math.random() * 3; private s = { yaw: 0, up: 0, mouth: 0, happy: 0, sleep: 0, low: 0, fly: 0, flap: 0, bank: 0, roar: 0, whip: 0, sit: 0 };
  /** how tall it is when it lies down */ private low: number;

  constructor(readonly look: DinoLook) {
    fine = look.fine ?? 1;
    const L = look, S = (this.spec = SPEC[L.kind]), n = S.bones.length, H = S.hip; for (let i = 0; i < n; i++) this.bones.push(new THREE.Bone()); this.hip = this.bones[H];
    for (let i = 0; i < n; i++) { const p = i === H ? null : i < H ? this.bones[i + 1] : this.bones[i - 1]; this.bones[i].position.set(0, 0, i === H ? S.bones[H] : S.bones[i] - S.bones[i < H ? i + 1 : i - 1]); p?.add(this.bones[i]); } this.hip.position.set(0, S.y, 0);
    const all = [...this.bones], parts: THREE.BufferGeometry[] = [], at = (b: THREE.Bone) => { const p = V(); let q: THREE.Object3D | null = b; while (q && (q as THREE.Bone).isBone) { p.add(q.position); q = q.parent; } return p; };
    const bone = (b: THREE.Bone, parent: THREE.Bone, x: number, y: number, z: number) => { b.position.set(x, y, z); parent.add(b); if (!all.includes(b)) all.push(b); return b; };
    const put = (b: THREE.Bone, f: (k: Kit) => void) => { const k = new Kit(); f(k); if (k.empty) return; const g = k.geo(), p = at(b); g.translate(p.x, p.y, p.z); const c = g.attributes.position.count, si = new Uint16Array(c * 4), sw = new Float32Array(c * 4), id = all.indexOf(b); for (let i = 0; i < c; i++) { si[i * 4] = id; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); parts.push(g); };
    const body = this.trunk(S, L); parts.push(body);
    /** things on the back bend with it */
    const along = (f: (k: Kit) => void) => { const k = new Kit(); f(k); if (k.empty) return; const g = k.geo().translate(0, S.y, 0); this.weigh(g, S); parts.push(g); };
    // ---------- the head ----------
    bone(this.head, this.bones[n - 1], 0, S.head[0], S.head[1]); bone(this.jaw, this.head, 0, 0, 0); bone(this.lids, this.head, 0, 0, 0); bone(this.brow, this.head, 0, 0, 0); this.heads(L, put); this.backs(L, S, along);
    // ---------- legs ----------
    for (const [i, l] of S.legs.entries()) for (const s of [-1, 1]) {
      const [x, y, z, A, B, C, r] = l, a = bone(new THREE.Bone(), this.hip, s * x, y, z), b = bone(new THREE.Bone(), a, 0, -A, 0), c = C ? bone(new THREE.Bone(), b, 0, -B, 0) : null, front = S.legs.length > 1 && i === 0, dark = new THREE.Color(L.body).multiplyScalar(0.86).getHex();
      if (S.two) {
        put(a, (k) => { ball(k, r, L.body, 0, -A * 0.3, 0, { sy: 1.45, sx: 0.78, sz: 1.12 }, 22); k.cyl(r * 0.62, r * 0.42, A * 0.7, L.body, 0, -A * 0.68, 0, {}, 16); }); put(b, (k) => { ball(k, r * 0.46, L.body, 0, 0, 0, {}, 16); k.cyl(r * 0.44, r * 0.26, B, L.body, 0, -B / 2, 0, {}, 16); });
        put(c!, (k) => { ball(k, r * 0.3, dark, 0, 0, 0, {}, 14); k.cyl(r * 0.27, r * 0.3, C * 0.92, dark, 0, -C / 2, 0, {}, 14); const f = -(this.toes(S)), y0 = -C, q = new THREE.Matrix4().makeRotationX(f).setPosition(0, y0, 0); k.at.copy(q); for (const e of [-1, 0, 1]) { ball(k, r * 0.24, dark, e * r * 0.36, r * 0.12, r * (0.5 - Math.abs(e) * 0.08), { sy: 0.62, sz: 1.9 }, 14); k.cone(r * 0.12, r * 0.42, CLAW, e * r * 0.44, r * 0.13, r * (1.05 - Math.abs(e) * 0.1), { rx: PI / 2 + 0.3 }, 8); } if (L.kind === 'raptor') k.cone(r * 0.13, r * 0.7, CLAW, r * 0.1 * -s, r * 0.5, r * 0.5, { rx: 0.6 }, 8); k.origin(0, 0, 0); });
      } else if (L.kind === 'ptero') { put(a, (k) => { ball(k, r * 1.5, L.body, 0, -A * 0.2, 0, { sy: 1.5 }, 12); k.cyl(r, r * 0.7, A, L.body, 0, -A / 2, 0, {}, 10); }); put(b, (k) => { k.cyl(r * 0.7, r * 0.6, B, dark, 0, -B / 2, 0, {}, 10); for (const e of [-1, 0, 1]) k.cone(r * 0.5, r * 3, dark, e * r * 0.8, -B + r * 0.3, r * 1.4, { rx: PI / 2, ry: 0 }, 6); }); }
      else {
        put(a, (k) => { ball(k, r * 1.2, L.body, 0, -A * 0.1, 0, { sy: 1.25, sx: 0.85 }, 22); k.cyl(r * 0.95, r * 0.76, A, L.body, 0, -A * 0.5, 0, {}, 18); ball(k, r * 0.76, L.body, 0, -A, 0, {}, 16); });
        put(b, (k) => { k.cyl(r * 0.76, r * 0.86, B * 0.9, L.body, 0, -B * 0.45, 0, {}, 18); ball(k, r * 0.98, dark, 0, -B + r * 0.3, r * 0.1, { sy: 0.52 }, 18); for (const e of [-1, 0, 1]) ball(k, r * 0.26, CLAW, e * r * 0.52, -B + r * 0.2, r * (0.92 - Math.abs(e) * 0.16), { sy: 0.8, sz: 0.7 }, 10); });
      }
      this.legs.push({ a, b, c, s, front });
    }
    // little arms, flippers or wings
    if (S.two) { const r = S.legs[0][6], X = top(S, S.bones[H + 1] - 0.05), z = S.bones[H + 1] - (L.kind === 'raptor' ? 0.12 : 0.25), tiny = L.kind === 'rex' ? 0.62 : 1; for (const s of [-1, 1]) { const a = bone(new THREE.Bone(), this.hip, s * X.w * 0.82, X.y - X.h * 0.32, z); put(a, (k) => { const l = r * 1.5 * tiny; k.cyl(r * 0.24, r * 0.19, l, L.body, 0, -l / 2, 0, {}, 12); ball(k, r * 0.27, L.body, 0, 0, 0, {}, 12); k.cyl(r * 0.19, r * 0.15, l * 0.85, L.body, 0, -l * 1.02, l * 0.36, { rx: -1.05 }, 12); ball(k, r * 0.2, L.body, 0, -l * 1.2, l * 0.74, {}, 12); for (const e of L.kind === 'rex' ? [-0.5, 0.5] : [-1, 0, 1]) k.cone(r * 0.075, r * 0.36, CLAW, e * r * 0.13, -l * 1.26, l * 0.74 + r * 0.24, { rx: PI / 2 + 0.5 }, 7); if (L.kind === 'raptor') for (let i = 0; i < 5; i++) k.box(0.02, 0.36 - i * 0.03, 0.11, i % 2 ? L.accent : L.mark, s * 0.05, -0.34 - i * 0.045, 0.08 + i * 0.06, { rx: 0.7, rz: s * 0.5 }); }); this.arms.push(a); } }
    if (L.kind === 'plesio') for (const [x, z, l] of [[0.95, 0.75, 1.7], [0.85, -0.85, 1.35]]) for (const s of [-1, 1]) { const a = bone(new THREE.Bone(), this.hip, s * x, -0.25, z); put(a, (k) => { ball(k, 0.5, L.body, s * l * 0.42, 0, -0.1, { sx: l, sy: 0.2, sz: 0.8 }, 18); ball(k, 0.3, L.mark, s * l * 0.82, 0.01, -0.22, { sx: 1.3, sy: 0.22, sz: 0.75 }, 14); }); this.arms.push(a); }
    if (L.kind === 'ptero') for (const s of [-1, 1]) this.wing(s, L, bone, put);
    // ---------- put together ----------
    const geo = mergeGeometries(parts)!; parts.forEach((p) => p.dispose()); this.mesh = new THREE.SkinnedMesh(geo, dinoMat()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.add(this.hip); this.g.add(this.mesh); this.mesh.bind(new THREE.Skeleton(all)); { const r = Math.max(-S.thick[0][0], S.thick[S.thick.length - 1][0]) + 2; this.mesh.boundingSphere = new THREE.Sphere(V(0, S.y, 0), r); }
    this.low = S.legs.length ? S.thick.reduce((m, q) => Math.max(m, q[2] - (q[3] ?? 0)), 0) * 0.93 : 0; this.g.scale.setScalar(L.size); this.pose(0, {});
  }
  /** the way a two-legged one stands: thigh, shin and foot lean to and fro; the toes stay flat */
  private stand(S: Spec): [number, number, number] { void S; return [-0.62, 1.08, -0.72]; }
  private toes(S: Spec) { const q = this.stand(S); return q[0] + q[1] + q[2]; }
  private weigh(g: THREE.BufferGeometry, S: Spec) {
    const P = g.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), B = S.bones, H = S.hip;
    for (let i = 0; i < n; i++) { const z = P.getZ(i); let b = 0; while (b < B.length - 1 && z > B[b + 1]) b++; const f = b < B.length - 1 ? (z - B[b]) / (B[b + 1] - B[b]) : 0, u = b < B.length - 1 ? (b === H ? ss(0.55, 1, f) : b === H - 1 ? ss(0, 0.5, f) : ss(0, 1, f)) : 0; si[i * 4] = b; si[i * 4 + 1] = Math.min(B.length - 1, b + 1); sw[i * 4] = 1 - u; sw[i * 4 + 1] = u; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  }
  private trunk(S: Spec, L: DinoLook) {
    const R = Math.round(30 * fine), N = Math.round(110 * fine), T = S.thick, z0 = T[0][0], z1 = T[T.length - 1][0], pos: number[] = [], col: number[] = [], idx: number[] = [], cb = new THREE.Color(L.body), cy = new THREE.Color(L.belly), cm = new THREE.Color(L.mark), c = new THREE.Color(), len = z1 - z0, W = Math.max(...T.map((q) => q[1]));
    for (let j = 0; j <= N; j++) {
      const z = z0 + len * (j / N), q = top(S, z);
      for (let i = 0; i < R; i++) {
        const a = (i / R) * PI * 2, s = Math.sin(a), k = Math.cos(a); pos.push(s * q.w, S.y + q.y + k * q.h, z); const side = a > PI ? 1 - (a - PI) / PI : a / PI, under = ss(0.62, 0.7, side);
        c.copy(cb); if (L.pattern === 'stripes') { const u = z / W * 1.5, w = Math.sin(u * 2.6 + Math.sin(side * 5) * 0.4); c.lerp(cm, ss(0.42, 0.62, w) * (1 - ss(0.3, 0.52, side + 0.06 * Math.sin(z * 9)))); } else if (L.pattern !== 'plain') { const u = z / W * 2.4, m = Math.sin(u * 1.7 + Math.sin(a * 2 + 1) * 1.6) * Math.sin(a * 4 + u * 1.1 + Math.sin(u) * 1.2); c.lerp(cm, ss(0.38, 0.52, m) * (1 - ss(0.5, 0.62, side))); }
        c.multiplyScalar(1.04 - 0.14 * ss(0.2, 0.6, side)); c.lerp(cy, under); if (under > 0.5) c.multiplyScalar(0.88 + 0.12 * ss(0, 0.2, Math.abs(((z / W * 2.2) % 1 + 1) % 1 - 0.5))); col.push(c.r, c.g, c.b);
        if (j < N) { const p = j * R + i, w = j * R + (i + 1) % R; idx.push(p, p + R, w, w, p + R, w + R); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); this.weigh(g, S); return g.toNonIndexed();
  }

  // ---------- faces ----------
  private eye(put: (b: THREE.Bone, f: (k: Kit) => void) => void, x: number, y: number, z: number, r: number, L: DinoLook, mad = false) {
    for (const s of [-1, 1]) {
      const d = V(s * 0.42, 0.06, 0.9).normalize(), at = (f: number) => V(s * x, y, z).addScaledVector(d, r * f), a = at(0.0), b = at(0.4), e = at(0.62), h = at(0.93); put(this.head, (k) => { ball(k, r * 1.12, L.body, s * x * 0.94, y - r * 0.06, z - r * 0.22, {}, 18); ball(k, r, WHITE, a.x, a.y, a.z, {}, 20); ball(k, r * 0.7, L.eye, b.x, b.y, b.z, {}, 18); ball(k, r * 0.5, INK, e.x, e.y, e.z, {}, 16); ball(k, r * 0.17, 0xffffff, h.x - r * 0.16 * 1, h.y + r * 0.26, h.z, {}, 8); });
      put(this.lids, (k) => ball(k, r * 1.09, new THREE.Color(L.body).multiplyScalar(0.8).getHex(), a.x, a.y, a.z, {}, 18));
      put(this.brow, (k) => { if (mad) k.box(r * 2.1, r * 0.5, r * 0.7, new THREE.Color(L.mark).multiplyScalar(0.75).getHex(), s * x, y + r * 0.86, z + r * 0.72, { rz: s * 0.5, ry: s * 0.35 }); });
    }
  }
  private heads(L: DinoLook, put: (b: THREE.Bone, f: (k: Kit) => void) => void) {
    const b = L.body, K = L.kind, c = L.cute ?? 1, PINK = 0xff9db0; if (c !== 1) this.head.scale.setScalar(c);
    const mouth = (y: number, z: number, w: number, l: number, teeth: number, size = 0.05) => { this.jaw.position.set(0, y, z); put(this.jaw, (k) => { ball(k, w, L.belly, 0, -w * 0.12, l * 0.5, { sy: 0.42, sz: l / w * 0.56 }, 24); ball(k, w * 0.88, 0x8f2440, 0, w * 0.02, l * 0.5, { sy: 0.34, sz: l / w * 0.56 }, 20); ball(k, w * 0.5, 0xff7f9a, 0, w * 0.18, l * 0.52, { sy: 0.34, sz: l / w * 0.8 }, 14); for (const s of [-1, 1]) for (let i = 0; i < teeth; i++) { const u = (i + 0.5) / teeth, zz = l * (0.3 + u * 0.68), xx = w * 0.84 * Math.sqrt(Math.max(0.05, 1 - ((zz - l * 0.5) / (l * 0.56)) ** 2)); k.cone(size, size * 2.8, WHITE, s * xx, w * 0.22, zz, {}, 7); } }); };
    if (K === 'long') { put(this.head, (k) => { ball(k, 0.62, b, 0, 0.1, 0.1, { sy: 0.92 }, 26); ball(k, 0.5, b, 0, -0.02, 0.72, { sy: 0.66, sz: 1.15 }, 24); ball(k, 0.3, b, 0, 0.5, 0.22, { sz: 1.5, sy: 0.8 }, 18); for (const s of [-1, 1]) { ball(k, 0.05, INK, s * 0.16, 0.2, 1.2, {}, 8); ball(k, 0.15, PINK, s * 0.47, -0.02, 0.5, { sx: 0.4 }, 12); } }); this.eye(put, 0.42, 0.26, 0.36, 0.25, L); mouth(-0.2, 0.18, 0.44, 0.95, 0); }
    else if (K === 'trike') {
      put(this.head, (k) => { ball(k, 0.72, b, 0, 0.05, 0.1, { sy: 0.9 }, 26); ball(k, 0.52, b, 0, -0.12, 0.78, { sy: 0.78, sz: 1.2 }, 24); k.cone(0.3, 0.55, 0xd9b98a, 0, -0.2, 1.42, { rx: PI / 2 + 0.5, sx: 0.8 }, 14); for (const s of [-1, 1]) { horn(k, WHITE, V(s * 0.38, 0.5, 0.25), V(s * 0.16, 0.75, 1), V(0, 0.5, 0), 0.17, 1.35, 8); ball(k, 0.05, INK, s * 0.2, 0.08, 1.28, {}, 8); ball(k, 0.17, PINK, s * 0.6, -0.12, 0.52, { sx: 0.4 }, 12); } horn(k, WHITE, V(0, 0.22, 1.02), V(0, 1, 0.5), V(0, 0.2, 0), 0.15, 0.5, 5);
        // the frill: a big plate behind the head, with a scalloped edge and round marks
        const f = new THREE.SphereGeometry(1.35, 34, 14, 0, PI * 2, 0, 1.05); k.add(f, L.mark, 0, 0.0, -0.95, { rx: PI / 2 - 0.42, sy: 0.55, sz: 1.08 }); for (let i = 0; i < 13; i++) { const a = -0.36 + (i / 12) * (PI + 0.72), y = Math.sin(a) * 1.18, x = Math.cos(a) * 1.18; ball(k, 0.19, L.accent, x, 0.26 + y * 0.95, -0.42 - y * 0.42, { sz: 0.6 }, 12); } for (let i = 0; i < 5; i++) { const a = 0.35 + (i / 4) * (PI - 0.7); ball(k, 0.17, L.accent, Math.cos(a) * 0.82, 0.3 + Math.sin(a) * 0.82, -0.12 - Math.sin(a) * 0.32, { sz: 0.4 }, 12); } }); this.eye(put, 0.5, 0.2, 0.42, 0.24, L); mouth(-0.36, 0.3, 0.42, 0.98, 0); }
    else if (K === 'stego') { put(this.head, (k) => { ball(k, 0.42, b, 0, 0.06, 0.05, {}, 22); ball(k, 0.34, b, 0, -0.04, 0.46, { sy: 0.72, sz: 1.25 }, 20); for (const s of [-1, 1]) { ball(k, 0.035, INK, s * 0.12, 0.08, 0.84, {}, 8); ball(k, 0.11, PINK, s * 0.32, -0.04, 0.3, { sx: 0.4 }, 10); } }); this.eye(put, 0.28, 0.2, 0.2, 0.18, L); mouth(-0.14, 0.1, 0.29, 0.66, 0); }
    else if (K === 'anky') { put(this.head, (k) => { ball(k, 0.58, b, 0, 0.05, 0.0, { sy: 0.72, sx: 1.1 }, 24); ball(k, 0.44, b, 0, -0.04, 0.45, { sy: 0.66 }, 20); for (const s of [-1, 1]) { k.cone(0.16, 0.42, L.accent, s * 0.62, 0.18, -0.24, { rz: -s * 1.2 }, 8).cone(0.14, 0.34, L.accent, s * 0.58, -0.16, -0.16, { rz: -s * 1.7 }, 8); ball(k, 0.045, INK, s * 0.14, 0.04, 0.86, {}, 8); ball(k, 0.13, PINK, s * 0.46, -0.06, 0.34, { sx: 0.4 }, 10); } for (let i = 0; i < 6; i++) ball(k, 0.12, L.accent, (i % 3 - 1) * 0.28, 0.42, 0.05 - (i > 2 ? 0.28 : 0), { sy: 0.6 }, 10); }); this.eye(put, 0.33, 0.2, 0.3, 0.19, L); mouth(-0.16, 0.05, 0.42, 0.78, 0); }
    else if (K === 'duck') { put(this.head, (k) => { ball(k, 0.46, b, 0, 0.08, 0.05, {}, 24); ball(k, 0.32, b, 0, -0.02, 0.5, { sy: 0.7, sz: 1.2 }, 20); ball(k, 0.36, 0xf2a93c, 0, -0.06, 0.92, { sy: 0.34, sz: 1.0 }, 20); horn(k, L.accent, V(0, 0.32, 0.18), V(0, 0.75, -1), V(0, -0.45, -0.2), 0.24, 1.75, 9); ball(k, 0.12, L.mark, 0, 0.98, -1.26, {}, 12); for (const s of [-1, 1]) { ball(k, 0.035, INK, s * 0.13, 0.06, 0.98, {}, 8); ball(k, 0.13, PINK, s * 0.36, -0.04, 0.32, { sx: 0.4 }, 10); } }); this.eye(put, 0.3, 0.2, 0.22, 0.21, L); this.jaw.position.set(0, -0.14, 0.3); put(this.jaw, (k) => { ball(k, 0.32, 0xd98a24, 0, -0.03, 0.58, { sy: 0.24, sz: 1.05 }, 18); ball(k, 0.27, 0x8f2440, 0, 0.02, 0.5, { sy: 0.2, sz: 1.15 }, 14); ball(k, 0.28, L.belly, 0, -0.04, 0.2, { sy: 0.5, sz: 1.1 }, 16); }); }
    else if (K === 'raptor') { put(this.head, (k) => { ball(k, 0.34, b, 0, 0.05, 0.02, {}, 22); ball(k, 0.22, b, 0, 0.0, 0.42, { sy: 0.72, sz: 1.55 }, 20); for (let i = 0; i < 6; i++) k.box(0.025, 0.36 - Math.abs(i - 2) * 0.03, 0.12, i % 2 ? L.accent : L.mark, 0, 0.36 - i * 0.05, -0.02 - i * 0.075, { rx: -0.35 - i * 0.24 }); for (const s of [-1, 1]) { ball(k, 0.024, INK, s * 0.09, 0.08, 0.7, {}, 7); ball(k, 0.085, PINK, s * 0.25, -0.03, 0.24, { sx: 0.4 }, 10); for (let i = 0; i < 4; i++) k.cone(0.018, 0.06, WHITE, s * (0.19 - i * 0.022), -0.12, 0.36 + i * 0.1, { rx: PI }, 6); } }); this.eye(put, 0.23, 0.16, 0.14, 0.17, L); mouth(-0.11, 0.08, 0.19, 0.64, 4, 0.02); }
    else if (K === 'rex') {
      put(this.head, (k) => { ball(k, 1.0, b, 0, 0.18, 0.1, { sy: 0.92, sx: 0.95 }, 30); ball(k, 0.78, b, 0, 0.1, 1.15, { sy: 0.74, sz: 1.35 }, 28); ball(k, 0.62, b, 0, 0.16, 1.85, { sy: 0.7 }, 22); for (const s of [-1, 1]) { ball(k, 0.2, b, s * 0.26, 0.44, 2.1, {}, 14); ball(k, 0.08, INK, s * 0.28, 0.46, 2.28, {}, 9); ball(k, 0.24, L.mark, s * 0.86, 0.0, 0.7, { sx: 0.35 }, 12); for (let i = 0; i < 8; i++) k.cone(0.085, 0.3, WHITE, s * (0.7 - (i > 4 ? (i - 4) * 0.13 : 0)), -0.36, 0.66 + i * 0.22, { rx: PI }, 8); } for (let i = 0; i < 5; i++) k.cone(0.14, 0.36, L.accent, 0, 0.72 - i * 0.02, 1.7 - i * 0.24, { rx: -0.2 }, 8); }); this.eye(put, 0.56, 0.72, 0.66, 0.3, L, true); mouth(-0.42, 0.3, 0.68, 2.1, 7, 0.075);
      if (L.crown) put(this.head, (k) => { const y = 1.06, z = -0.12; k.cyl(0.66, 0.58, 0.36, 0xf0b429, 0, y, z, { rx: -0.12, rz: 0.12 }, 26).cyl(0.68, 0.68, 0.08, 0xffd76a, 0.02, y - 0.16, z, { rx: -0.12, rz: 0.12 }, 26); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; k.cone(0.16, 0.5, 0xf0b429, Math.sin(a) * 0.58 - 0.04, y + 0.36, z + Math.cos(a) * 0.58, { rx: -0.12, rz: 0.12 }, 8); ball(k, 0.09, [0xff4d6e, 0x5ce1ff, 0x7bff5c][i % 3], Math.sin(a) * 0.66, y + 0.02, z + Math.cos(a) * 0.66, {}, 10); ball(k, 0.07, 0xffe9a0, Math.sin(a) * 0.58 - 0.07, y + 0.64, z + Math.cos(a) * 0.58, {}, 8); } }); }
    else if (K === 'ptero') { put(this.head, (k) => { ball(k, 0.32, b, 0, 0.06, 0, {}, 22); k.cone(0.2, 1.25, 0xf2a93c, 0, 0.02, 0.82, { rx: PI / 2, sz: 0.62 }, 14); horn(k, L.accent, V(0, 0.24, -0.05), V(0, 0.5, -1), V(0, 0.4, 0), 0.2, 1.05, 7); for (const s of [-1, 1]) ball(k, 0.085, PINK, s * 0.26, -0.03, 0.2, { sx: 0.4 }, 10); }); this.eye(put, 0.22, 0.17, 0.13, 0.17, L); this.jaw.position.set(0, -0.07, 0.12); put(this.jaw, (k) => { k.cone(0.16, 1.05, 0xd98a24, 0, -0.03, 0.6, { rx: PI / 2, sz: 0.4 }, 12); ball(k, 0.1, 0x8f2440, 0, 0.03, 0.3, { sy: 0.4, sz: 2.4 }, 10); }); }
    else { put(this.head, (k) => { ball(k, 0.38, b, 0, 0.05, 0.05, {}, 22); ball(k, 0.28, b, 0, -0.02, 0.45, { sy: 0.7, sz: 1.3 }, 20); for (const s of [-1, 1]) { ball(k, 0.03, INK, s * 0.1, 0.1, 0.76, {}, 8); ball(k, 0.1, PINK, s * 0.3, -0.03, 0.28, { sx: 0.4 }, 10); k.cone(0.07, 0.26, L.accent, s * 0.17, 0.44, -0.06, { rz: -s * 0.3 }, 8); ball(k, 0.07, L.accent, s * 0.21, 0.58, -0.06, {}, 8); } }); this.eye(put, 0.26, 0.2, 0.18, 0.19, L); mouth(-0.13, 0.1, 0.26, 0.66, 0); }
    if (L.bow) put(this.head, (k) => { const y = K === 'long' ? 0.86 : K === 'duck' ? 0.62 : 0.6, z = K === 'long' ? -0.1 : 0.02, r = K === 'long' ? 0.3 : 0.2; for (const s of [-1, 1]) ball(k, r, L.bow!, s * r * 0.95, y, z, { sy: 0.7, sz: 0.5 }, 14); ball(k, r * 0.45, 0xffffff, 0, y, z + r * 0.2, {}, 10); });
    if (L.glasses) put(this.head, (k) => { for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.22, 0.03, 8, 24), 0x23242e, s * 0.33, 0.21, 0.42, { ry: s * 0.4 }); k.box(0.2, 0.04, 0.04, 0x23242e, 0, 0.24, 0.5); });
  }

  // ---------- backs ----------
  private backs(L: DinoLook, S: Spec, along: (f: (k: Kit) => void) => void) {
    const K = L.kind, a = L.accent, y = (z: number) => { const q = top(S, z); return q.y + q.h; };
    if (K === 'long') along((k) => { for (let z = -8.6; z < 9; z += 0.72) { const h = 0.16 + 0.16 * ss(-9, -2, z) * (1 - 0.5 * ss(2, 6, z)); k.cone(h * 0.7, h * 2.1, a, 0, y(z) + h * 0.6, z, { rx: -0.3, sx: 0.5 }, 9); } });
    if (K === 'stego') along((k) => { if (!L.bare) { const g = plateGeo(); for (const [z, s, e] of PLATES) k.add(g, a, e * 0.2 * Math.min(1, s), y(z) - 0.08, z, { rz: -e * 0.24, sx: s, sy: s, sz: s }); } for (const s of [-1, 1]) for (const z of [-3.7, -4.2]) horn(k, WHITE, V(s * 0.1, 0.05, z), V(s, 0.55, -0.5), V(0, 0.3, 0), 0.1, 0.85, 6); });
    if (K === 'anky') along((k) => { for (let r = -2; r <= 2; r++) for (let i = 0; i < 6; i++) { const z = -1.35 + i * 0.52 + (r % 2 ? 0.26 : 0), q = top(S, z), an = r * 0.42; ball(k, 0.2, i % 2 ? a : L.mark, Math.sin(an) * q.w, Math.cos(an) * q.h, z, { sy: 0.7 }, 12); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -1.4 + i * 0.52, q = top(S, z); k.cone(0.15, 0.55, WHITE, s * (q.w + 0.12), -0.02, z, { rz: -s * 1.45 }, 8); } ball(k, 0.52, a, 0, 0.05, -4.2, { sy: 0.72, sz: 1.1 }, 20); for (const s of [-1, 1]) ball(k, 0.36, a, s * 0.42, 0.05, -4.12, { sy: 0.8 }, 16); });
    if (K === 'rex') along((k) => { for (let z = -5.2; z < 2.6; z += 0.5) { const h = 0.12 + 0.2 * ss(-5.5, -1, z); k.cone(h * 0.8, h * 2, a, 0, y(z) + h * 0.55, z, { rx: -0.35, sx: 0.55 }, 9); } });
    if (K === 'raptor') along((k) => { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.box(0.42 - i * 0.035, 0.018, 0.13, i % 2 ? a : L.mark, s * (0.2 - i * 0.012), 0.02, -2.75 + i * 0.13, { ry: s * 0.75 }); for (let i = 0; i < 8; i++) k.box(0.025, 0.2, 0.12, i % 2 ? a : L.mark, 0, y(0.95 - i * 0.2) + 0.05, 0.95 - i * 0.2, { rx: -0.8 }); });
    if (K === 'plesio') along((k) => { for (let z = -2; z < 5.4; z += 0.55) ball(k, 0.11 + 0.08 * (1 - ss(1, 3, Math.abs(z))), a, 0, y(z), z, { sy: 0.7 }, 9); });
    if (L.saddle) along((k) => { const z = K === 'ptero' ? 0.15 : K === 'trike' ? 0.1 : 0.4, q = top(S, z), r = q.w * 0.62; ball(k, r, L.saddle!, 0, q.h - r * 0.08, z, { sy: 0.36, sz: 1.2 }, 20); ball(k, r * 0.8, 0x6a4030, 0, q.h + r * 0.06, z, { sy: 0.3, sz: 1.25 }, 18); ball(k, r * 0.55, L.saddle!, 0, q.h + r * 0.2, z - r * 1.05, { sz: 0.5 }, 16); k.add(new THREE.TorusGeometry(1, 0.045, 8, 32), 0x6a4030, 0, 0, z + r * 0.3, { sx: q.w * 1.03, sy: q.h * 1.03 }); });
  }

  /** arm, hand and two skins; each side is one bone for the arm and one for the long finger */
  private wing(s: number, L: DinoLook, bone: (b: THREE.Bone, p: THREE.Bone, x: number, y: number, z: number) => THREE.Bone, put: (b: THREE.Bone, f: (k: Kit) => void) => void) {
    const a = bone(new THREE.Bone(), this.hip, s * 0.34, 0.16, 0.42), b = bone(new THREE.Bone(), a, s * 1.75, 0, 0.22); this.wings.push({ a, b, s });
    const skin = (pts: [number, number][], hub: [number, number]) => { const P: number[] = [], n = 9, y = (x: number, z: number) => -0.03 * x * x - 0.03 * z * z; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const at = (u: number, q: [number, number]) => { const x = hub[0] + (q[0] - hub[0]) * u, z = hub[1] + (q[1] - hub[1]) * u; return [x * s, y(x, z), z]; }, u0 = j / n, u1 = (j + 1) / n, p = pts[i], q = pts[i + 1], A = at(u0, p), B = at(u1, p), C = at(u1, q), D = at(u0, q); for (const f of [[A, B, C, A, C, D], [A, C, B, A, D, C]]) for (const v of f) P.push(...v); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
    const curve = (p: [number, number][], dip: number, hub: [number, number]) => { const o: [number, number][] = []; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < 7; j++) { const u = j / 7, k = 1 - dip * Math.sin(u * PI); o.push([hub[0] + (p[i][0] + (p[i + 1][0] - p[i][0]) * u - hub[0]) * k, hub[1] + (p[i][1] + (p[i + 1][1] - p[i][1]) * u - hub[1]) * k]); } o.push(p[p.length - 1]); return o; };
    const h1: [number, number] = [0, 0], in_ = curve([[1.75, 0.22], [1.55, -1.0], [0.0, -1.35]], 0.1, h1), out = curve([[2.9, -0.7], [1.5, -1.0], [-0.2, -1.22]], 0.13, h1);
    put(a, (k) => { k.add(skin(in_, h1), L.mark); k.add(new THREE.CapsuleGeometry(0.09, 1.7, 4, 10).rotateZ(PI / 2), L.body, s * 0.88, 0.02, 0.11, { ry: -s * 0.125 }); ball(k, 0.13, L.body, s * 1.75, 0.01, 0.22, {}, 12); for (const e of [-1, 0, 1]) k.cone(0.035, 0.24, CLAW, s * (1.75 + e * 0.07), 0.02, 0.42, { rx: PI / 2 + 0.3 }, 6); });
    put(b, (k) => { k.add(skin(out, h1), L.mark); k.add(new THREE.CapsuleGeometry(0.065, 2.8, 4, 10).rotateZ(PI / 2), L.body, s * 1.45, 0, -0.33, { ry: s * 0.236 }); for (let i = 1; i < 4; i++) k.box(2.0 - i * 0.3, 0.012, 0.05, L.accent, s * (1.05 - i * 0.1), -0.015 - i * 0.02, -0.42 - i * 0.2, { ry: s * (0.3 + i * 0.09) }); });
  }

  /** a spot on the back in world space, for a rider */
  onBack(z: number, out: THREE.Vector3, more = 0) { this.hip.updateWorldMatrix(true, false); const q = top(this.spec, z); return out.set(0, q.y + q.h + more, z).applyMatrix4(this.hip.matrixWorld); }
  mouthAt(out: THREE.Vector3) { this.head.updateWorldMatrix(true, false); return out.set(0, this.jaw.position.y, this.jaw.position.z + (this.look.kind === 'rex' ? 2 : 0.8)).applyMatrix4(this.head.matrixWorld); }

  pose(dt: number, p: DinoPose) {
    const s = this.s, S = this.spec, K = this.look.kind, H = S.hip, e = (a: number, b: number, r: number) => a + (b - a) * (dt ? Math.min(1, dt * r) : 1), cl = (v: number, m: number) => Math.max(-m, Math.min(m, v)); this.t += dt; const t = this.t;
    s.yaw = e(s.yaw, cl(p.yaw ?? 0, 1.2), 4); s.up = e(s.up, cl(p.up ?? 0, 0.8), 4); s.mouth = e(s.mouth, p.mouth ?? 0, 13); s.happy = e(s.happy, p.happy ?? 0, 5); s.sleep = e(s.sleep, p.sleep ?? 0, 1.8); s.low = e(s.low, p.low ?? 0, 1.6); s.fly = e(s.fly, p.fly ?? 0, 4); s.flap = e(s.flap, p.flap ?? 0, 4); s.bank = e(s.bank, p.bank ?? 0, 3); s.roar = e(s.roar, p.roar ?? 0, 6); s.whip = e(s.whip, p.whip ?? 0, 9); s.sit = e(s.sit, p.sit ?? 0, 2.4);
    const walk = p.walk ?? 0, w = Math.min(1, walk * 1.6), Z = Math.max(s.sleep, s.sit), F = s.fly, G = 1 - F; this.step += walk * dt * PI * 2; this.beat += dt * (2.2 + s.flap * 7); const two = !!S.two, st = this.step, breathe = Math.sin(t * (s.sleep > 0.5 ? 1 : 1.7)) * 0.018 * (1 + s.sleep * 1.6), jump = s.happy * Math.abs(Math.sin(t * 6.4)) * S.y * 0.13;
    this.hip.position.y = S.y - (S.y - this.low) * Z * G + G * (Math.abs(Math.sin(st)) * w * S.y * 0.035 + breathe * S.y * 0.35 + jump) + F * -Math.sin(this.beat) * 0.12 * (0.4 + s.flap); this.hip.position.z = two ? Z * 0.1 : 0;
    const lean = S.lean ?? 0; this.hip.rotation.set(lean * (1 - Z) - s.roar * (two ? 0.2 : 0.06) + breathe * 0.5 + (K === 'ptero' ? -0.55 * G * (1 - Z) : 0), 0, G * Math.sin(st) * 0.045 * w - s.bank * 0.5 * F + s.happy * Math.sin(t * 6.4) * 0.05);
    // neck and tail
    const nn = S.neck.length, flat = 1 - Z * 0.85, neckY = s.yaw / (nn + 1); for (let i = 0; i < nn; i++) { const b = this.bones[H + 1 + i], down = K === 'long' ? s.low * [0.62, 0.6, 0.36, 0.1, -0.12, -0.3][i] + Z * [0.2, 0.12, 0, -0.06, -0.1, -0.06][i] : s.low * 0.45 + Z * (two ? 0.1 : 0.04); b.rotation.set(S.neck[i] * flat * (1 - F * 0.8) + down - (s.up * 0.32) / nn - s.roar * 0.14 + Math.sin(t * 1.4 - i * 0.6) * 0.016 + Math.sin(st * 2 - i * 0.4) * 0.018 * w, neckY + Math.sin(t * 0.8 - i * 0.5) * 0.02 + Z * s.sleep * (K === 'long' ? 0.24 : 0.12), 0); }
    const sum = S.neck.reduce((a, b) => a + b, 0) + lean; this.head.rotation.set((-sum * 0.82) * flat * (1 - F) + (K === 'long' ? -s.low * 0.42 : -s.low * 0.2) + (K === 'ptero' ? 0.45 * G * (1 - Z) : 0) - s.up * 0.45 + s.roar * 0.22 + s.mouth * -0.12, neckY + s.happy * Math.sin(t * 5) * 0.08, Math.sin(t * 1.1) * 0.04 + s.happy * Math.sin(t * 6.4) * 0.14);
    this.jaw.rotation.x = 0.04 + s.mouth * (K === 'rex' ? 0.72 : 0.55) + Math.max(0, Math.sin(t * 1.7)) * 0.02 + s.happy * 0.24;
    for (let i = 0; i < H; i++) { const q = H - 1 - i, b = this.bones[i]; b.rotation.set(S.tail[i] * (1 - Z * 0.4) - s.roar * 0.07 + (two ? -lean * (q === 0 ? 0.8 : 0) * (1 - Z) : 0), Math.sin(t * (1.2 + s.happy * 5) + st * (w ? 1 : 0) - q * 0.7) * (0.09 + 0.07 * w + s.happy * 0.14) * (1 - Math.abs(s.whip)) + s.whip * 0.42 + s.sleep * 0.22, 0); }
    // legs
    const A = S.stride * w; if (two) { const q = this.stand(S), nod = this.hip.rotation.x; for (const l of this.legs) { const ph = st + (l.s > 0 ? 0 : PI), sw = Math.sin(ph) * A, lift = Math.max(0, Math.cos(ph)) * w; l.a.rotation.x = (q[0] - sw - lift * 0.34) * (1 - Z) - nod + Z * -1.55; l.b.rotation.x = (q[1] + lift * 0.85) * (1 - Z) + Z * 2.5; l.c!.rotation.x = (q[2] + sw * 0.55 - lift * 0.25) * (1 - Z) + Z * -0.95 - 0; } }
    else for (const l of this.legs) { const ph = st + (l.front === (l.s > 0) ? 0 : PI), sw = Math.sin(ph) * A, lift = Math.max(0, Math.cos(ph)) * w, nod = this.hip.rotation.x; l.a.rotation.x = (-sw - lift * 0.3) * G - nod * G + Z * (l.front ? -1.42 : 1.42) * G + F * 1.35; l.b.rotation.x = lift * 0.75 * G + F * 0.2; l.a.rotation.z = Z * l.s * 0.28 * G; }
    this.arms.forEach((a, i) => { if (K === 'plesio') { const f = i < 2, q = i % 2 ? 1 : -1; a.rotation.set(Math.sin(t * 2.2 + (f ? 0 : 1.4)) * 0.3, q * -0.3, q * (Math.sin(t * 2.2 + (f ? 0.8 : 2.2)) * 0.38 - 0.1)); } else { const q = i ? 1 : -1; a.rotation.set(0.3 + Math.sin(st + (i ? PI : 0)) * 0.3 * w - s.happy * (0.9 + Math.sin(t * 11 + i) * 0.4) - s.roar * 0.7, 0, q * (0.12 + s.happy * 0.5 + s.roar * 0.5)); } });
    // wings: folded up on the ground, spread and beating in the air
    for (const { a, b, s: q } of this.wings) { const d = Math.sin(this.beat), d2 = Math.sin(this.beat - 0.8), f = 0.18 + 0.62 * s.flap, open = Math.max(F, s.happy * 0.55); a.rotation.set(0, q * (1 - open) * 0.75, q * ((d * f + 0.1) * open + (1 - open) * 0.62), 'YXZ'); b.rotation.set(0, q * (1 - open) * 1.75, q * ((d2 * f * 0.8 - 0.05) * open - (1 - open) * 0.2), 'YXZ'); }
    // eyes
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.6 + Math.random() * 3.4; const shut = s.sleep > 0.55 || this.blink < 0; this.lids.scale.setScalar(shut ? 1 : 0.001); this.brow.scale.setScalar(s.happy > 0.3 && K === 'rex' ? 0.001 : 1); this.brow.position.y = -s.happy * -0.1 + (s.sleep > 0.5 ? 0.06 : 0);
  }
  /** one still picture of it, as a plain shape for a crowd */
  bake() {
    this.g.updateMatrixWorld(true); this.mesh.skeleton.update(); const src = this.mesh.geometry, P = src.attributes.position, n = P.count, pos = new Float32Array(n * 3), v = V(), k = this.look.size; for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); this.mesh.applyBoneTransform(i, v); pos.set([v.x * k, v.y * k, v.z * k], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', src.attributes.color.clone()); g.computeVertexNormals(); return g;
  }
}
