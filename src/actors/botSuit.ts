// The robot suits of Robot Island. The same parts go on the child (an open helmet, the face looks
// out) and on the robots who live there (a closed helmet with a glowing screen face), so a robot
// and its suit look alike. Each part hangs on a joint of the child's body, two meshes at most.
import * as THREE from 'three';
import { Kit } from '../world/kit';
import { flame } from '../world/planeModel';
// @ts-ignore preview code is plain JS
import { rbox } from '../world/v2/core.js';

export type BotId = 'jet' | 'spring' | 'wheel' | 'bubble' | 'giant' | 'disco';
export const BOTS: BotId[] = ['jet', 'spring', 'wheel', 'bubble', 'giant', 'disco'];
/** main colour, second colour, joints, light */
interface Paint { c: number; t: number; d: number; l: number }
export const PAINT: Record<BotId, Paint> = {
  jet: { c: 0xd8343f, t: 0xc9ccd6, d: 0x2c3348, l: 0x6ff0ff }, spring: { c: 0xf2b01e, t: 0x2f7fe0, d: 0x2c3348, l: 0xffffff }, wheel: { c: 0x2f7fe0, t: 0xc9ccd6, d: 0x242c44, l: 0xffe14d },
  bubble: { c: 0x18a89a, t: 0xff7ab8, d: 0x26405a, l: 0x9ffcff }, giant: { c: 0x6a3fc8, t: 0xe0a92e, d: 0x2a2148, l: 0xff9a3c }, disco: { c: 0xe0479a, t: 0x7a5cff, d: 0x2a2148, l: 0xffffff },
};
const PI = Math.PI, INK = 0x1c2136;
type Pair = [Kit, Kit];
interface Parts { torso: Pair; head: Pair; mask: Pair; arm: Pair[]; fore: Pair[]; leg: Pair[]; shin: Pair[] }
const RAINBOW = [0xff5d73, 0xffc928, 0x5cffb0, 0x5ce1e6, 0xb388ff, 0xff7ab8];

/** Everything a suit is made of. Index 0 is the right side (x below 0), index 1 the left. */
function build(id: BotId): Parts {
  const P = PAINT[id], two = (): Pair => [new Kit(), new Kit()], both = () => [two(), two()];
  const p: Parts = { torso: two(), head: two(), mask: two(), arm: both(), fore: both(), leg: both(), shin: both() }, big = id === 'giant' ? 1.18 : 1;
  const [T, Tg] = p.torso;
  // ---- the body: a chest shell, a belly of rings, a round light, a collar, hips
  T.add(rbox(0.74 * big, 0.5, 0.6 * big, 0.14), P.c, 0, 0.44, 0).add(rbox(0.62 * big, 0.12, 0.62 * big, 0.05), P.t, 0, 0.23, 0);
  for (let i = 0; i < 3; i++) T.cyl(0.27 - i * 0.012, 0.28 - i * 0.012, 0.075, i % 2 ? P.d : 0x5a6480, 0, 0.14 - i * 0.075, 0, { sz: 0.88 }, 22);
  T.add(rbox(0.6, 0.2, 0.46, 0.08), P.c, 0, -0.05, 0).add(rbox(0.2, 0.16, 0.5, 0.05), P.t, 0, -0.07, 0).add(new THREE.TorusGeometry(0.2, 0.055, 8, 26), P.t, 0, 0.7, 0, { rx: PI / 2 });
  for (const s of [-1, 1]) T.cyl(0.035, 0.035, 0.05, P.t, s * 0.29 * big, 0.62, 0.3 * big, { rx: PI / 2 }, 10).cyl(0.035, 0.035, 0.05, P.t, s * 0.29 * big, 0.3, 0.3 * big, { rx: PI / 2 }, 10);
  if (id === 'disco') { for (const s of [-1, 1]) { T.cyl(0.13, 0.13, 0.05, P.d, s * 0.17, 0.44, 0.3, { rx: PI / 2 }, 22).cyl(0.07, 0.09, 0.07, 0x8a94a8, s * 0.17, 0.44, 0.31, { rx: PI / 2 }, 18); Tg.add(new THREE.TorusGeometry(0.135, 0.018, 6, 24), RAINBOW[s > 0 ? 3 : 1], s * 0.17, 0.44, 0.325); } for (let i = 0; i < 6; i++) Tg.box(0.075, 0.06, 0.02, RAINBOW[i], -0.2 + i * 0.08, 0.255, 0.31); }
  else { T.cyl(0.135, 0.15, 0.06, P.t, 0, 0.45, 0.29 * big, { rx: PI / 2 }, 24); Tg.cyl(0.1, 0.1, 0.05, P.l, 0, 0.45, 0.315 * big, { rx: PI / 2 }, 22); }
  // ---- on the back
  if (id === 'jet') for (const s of [-1, 1]) { T.cyl(0.13, 0.15, 0.56, P.t, s * 0.2, 0.46, -0.44, {}, 18).cone(0.13, 0.22, P.c, s * 0.2, 0.85, -0.44, {}, 18).cyl(0.1, 0.15, 0.14, P.d, s * 0.2, 0.12, -0.44, {}, 18).box(0.62, 0.05, 0.26, P.c, s * 0.52, 0.52, -0.44, { rz: s * 0.35 }).box(0.16, 0.06, 0.28, P.t, s * 0.8, 0.63, -0.44, { rz: s * 0.35 }); Tg.ball(0.045, s > 0 ? 0x5cff8a : 0xff5d5d, s * 0.88, 0.67, -0.36); }
  else if (id === 'bubble') { T.cyl(0.24, 0.26, 0.4, P.t, 0, 0.36, -0.44, {}, 22).cyl(0.27, 0.27, 0.07, P.c, 0, 0.57, -0.44, {}, 22); for (let i = 0; i < 7; i++) Tg.ball(0.05 + (i % 3) * 0.02, [0xb8fbff, 0xffc4e6, 0xffffff][i % 3], Math.sin(i * 2.4) * 0.12, 0.66 + (i % 4) * 0.06, -0.44 + Math.cos(i * 2.4) * 0.12); Tg.add(new THREE.TorusGeometry(0.235, 0.012, 6, 28), P.l, 0, 0.62, -0.44, { rx: PI / 2 }); }
  else if (id === 'spring') { for (let i = 0; i < 5; i++) T.add(new THREE.TorusGeometry(0.15, 0.03, 8, 22), i % 2 ? 0x8a94a8 : P.t, 0, 0.22 + i * 0.1, -0.42, { rx: PI / 2 + 0.12 }); T.add(rbox(0.42, 0.1, 0.3, 0.04), P.c, 0, 0.14, -0.4).add(rbox(0.42, 0.1, 0.3, 0.04), P.c, 0, 0.72, -0.4); }
  else if (id === 'wheel') { T.add(rbox(0.46, 0.42, 0.24, 0.08), P.t, 0, 0.44, -0.4).box(0.06, 0.44, 0.26, P.c, 0, 0.44, -0.41); for (const s of [-1, 1]) { T.cyl(0.07, 0.09, 0.2, P.d, s * 0.14, 0.3, -0.56, { rx: PI / 2 }, 14); Tg.cyl(0.055, 0.055, 0.02, 0xff8a3c, s * 0.14, 0.3, -0.665, { rx: PI / 2 }, 14); } T.add(rbox(0.05, 0.3, 0.34, 0.02), P.c, 0, 0.78, -0.48, { rx: 0.35 }); }
  else if (id === 'giant') { T.add(rbox(0.56, 0.5, 0.3, 0.1), P.d, 0, 0.44, -0.46); for (const s of [-1, 1]) { T.cyl(0.075, 0.09, 0.5, P.t, s * 0.17, 0.78, -0.5, { rx: -0.2 }, 14); Tg.cyl(0.055, 0.055, 0.02, P.l, s * 0.17, 1.035, -0.55, { rx: -0.2 }, 12); } }
  else { T.add(rbox(0.5, 0.46, 0.24, 0.08), P.t, 0, 0.44, -0.4); for (let i = 0; i < 6; i++) Tg.box(0.055, 0.1 + ((i * 7) % 5) * 0.05, 0.02, RAINBOW[i], -0.19 + i * 0.076, 0.36, -0.53); }
  // ---- arms: shoulder, upper arm, a big sleeve, a glove
  for (const i of [0, 1]) {
    const s = i ? 1 : -1, [A] = p.arm[i], [F, Fg] = p.fore[i], fist = id === 'giant' ? 1.55 : 1, cannon = id === 'bubble' && i === 0;
    A.ball(0.19 * (id === 'giant' ? 1.4 : 1), P.c, s * 0.05, 0.02, 0, { sy: 0.94 }).add(new THREE.TorusGeometry(0.15 * (id === 'giant' ? 1.4 : 1), 0.03, 8, 22), P.t, s * 0.05, -0.05, 0, { rx: PI / 2 }).cyl(0.115, 0.115, 0.2, P.d, 0, -0.19, 0, {}, 16);
    if (id === 'giant') for (const z of [-0.12, 0, 0.12]) A.cone(0.05, 0.16, P.t, s * 0.12, 0.27, z, { rz: -s * 0.3 }, 10);
    F.ball(0.12, P.d, 0, 0, 0);
    if (cannon) { F.cyl(0.17, 0.21, 0.36, P.c, 0, -0.2, 0, {}, 22).cyl(0.235, 0.235, 0.07, P.t, 0, -0.39, 0, {}, 24).cyl(0.2, 0.16, 0.12, P.t, 0, -0.45, 0, {}, 24).cyl(0.13, 0.13, 0.02, INK, 0, -0.515, 0, {}, 20); Fg.add(new THREE.TorusGeometry(0.165, 0.022, 8, 26), P.l, 0, -0.515, 0, { rx: PI / 2 }).ball(0.05, 0xffc4e6, 0, -0.2, 0.19).ball(0.035, 0xffffff, 0.07, -0.13, 0.17); }
    else { F.cyl(0.125 * fist, 0.165 * fist, 0.26, P.c, 0, -0.16, 0, {}, 20).cyl(0.17 * fist, 0.17 * fist, 0.05, P.t, 0, -0.28, 0, {}, 20); F.add(rbox(0.2 * fist, 0.2 * fist, 0.19 * fist, 0.07), P.d, 0, -0.36 - (fist - 1) * 0.1, 0.01); for (let q = 0; q < 3; q++) F.add(rbox(0.055 * fist, 0.09 * fist, 0.09 * fist, 0.02), 0x5a6480, (q - 1) * 0.066 * fist, -0.44 - (fist - 1) * 0.2, 0.05 * fist); Fg.box(0.06, 0.12, 0.02, P.l, 0, -0.16, 0.155 * fist); }
    // ---- legs: thigh, knee cap, a wide boot
    const [L] = p.leg[i], [S, Sg] = p.shin[i];
    L.cyl(0.165, 0.145, 0.3, P.c, 0, -0.17, 0, {}, 18).cyl(0.15, 0.15, 0.05, P.t, 0, -0.32, 0, {}, 18); S.ball(0.135, P.t, 0, 0.0, 0.03, { sz: 0.9 });
    if (id === 'spring') { for (let q = 0; q < 5; q++) S.add(new THREE.TorusGeometry(0.13, 0.032, 8, 22), q % 2 ? 0x8a94a8 : P.t, 0, -0.1 - q * 0.062, 0, { rx: PI / 2 + 0.1 }); S.add(rbox(0.36, 0.12, 0.52, 0.05), P.c, 0, -0.45, 0.06).add(rbox(0.38, 0.06, 0.54, 0.02), P.d, 0, -0.505, 0.06); }
    else {
      S.cyl(0.13, 0.19, 0.28, P.c, 0, -0.2, 0, {}, 20).cyl(0.195, 0.195, 0.05, P.t, 0, -0.33, 0, {}, 20).add(rbox(0.33 * big, 0.17, 0.5 * big, 0.07), P.c, 0, -0.42, 0.07).add(rbox(0.35 * big, 0.06, 0.53 * big, 0.02), P.d, 0, -0.505, 0.07);
      if (id === 'wheel') for (const z of [-0.12, 0.24]) { S.add(new THREE.TorusGeometry(0.085, 0.045, 10, 20), INK, s * 0.2, -0.44, z, { ry: PI / 2 }).cyl(0.06, 0.06, 0.09, P.l === 0xffe14d ? 0xe0a92e : P.t, s * 0.2, -0.44, z, { rz: PI / 2 }, 12); }
      if (id === 'jet') { S.cone(0.09, 0.2, P.t, 0, -0.18, -0.2, { rx: 0.2 }, 12); Sg.cyl(0.05, 0.05, 0.02, 0xff8a3c, 0, -0.29, -0.22, {}, 12); }
      if (id === 'disco') Sg.add(new THREE.TorusGeometry(0.2, 0.02, 6, 24), RAINBOW[i ? 2 : 5], 0, -0.29, 0, { rx: PI / 2 });
    }
  }
  // ---- the helmet: a shell round the back of the head, open in front; ears; something on top
  const [H, Hg] = p.head, shell = (c: number, r: number) => H.add(new THREE.SphereGeometry(r, 30, 22, PI * 0.5 + 0.92, PI * 2 - 1.84, 0, PI * 0.8), c, 0, 0.02, 0).add(new THREE.SphereGeometry(r, 26, 8, PI * 0.5 - 0.95, 1.9, 0, 1.0), c, 0, 0.02, 0);
  shell(P.c, 0.6); H.add(new THREE.TorusGeometry(0.5, 0.05, 8, 40), P.t, 0, -0.02, 0.33, { sy: 0.98 }).cyl(0.42, 0.47, 0.13, P.d, 0, -0.49, 0, { sz: 0.95 }, 26);
  for (const s of [-1, 1]) { H.cyl(0.17, 0.19, 0.12, P.t, s * 0.6, 0.0, -0.02, { rz: PI / 2 }, 22).cyl(0.1, 0.1, 0.16, P.d, s * 0.61, 0.0, -0.02, { rz: PI / 2 }, 18); Hg.cyl(0.06, 0.06, 0.02, P.l, s * 0.695, 0, -0.02, { rz: PI / 2 }, 16); }
  if (id === 'jet') { H.add(rbox(0.07, 0.3, 0.7, 0.03), P.t, 0, 0.68, -0.12, { rx: -0.25 }); for (const s of [-1, 1]) H.add(rbox(0.05, 0.16, 0.42, 0.02), P.t, s * 0.68, 0.18, -0.2, { rx: -0.3, rz: -s * 0.3 }); }
  else if (id === 'spring') { for (let i = 0; i < 5; i++) H.add(new THREE.TorusGeometry(0.07 - i * 0.004, 0.018, 6, 16), 0x8a94a8, 0, 0.66 + i * 0.055, 0, { rx: PI / 2 + 0.15 }); H.ball(0.12, P.t, 0, 1.0, 0); }
  else if (id === 'wheel') { H.add(new THREE.TorusGeometry(0.605, 0.07, 6, 26, PI * 0.66), P.t, 0, 0.03, 0, { ry: PI / 2, sz: 1.6 }); H.add(rbox(0.5, 0.05, 0.2, 0.02), P.t, 0, 0.5, -0.56, { rx: 0.4 }); }
  else if (id === 'bubble') { H.cyl(0.03, 0.03, 0.26, P.t, 0.22, 0.7, 0, { rz: -0.3 }, 8).cyl(0.03, 0.03, 0.26, P.t, -0.22, 0.7, 0, { rz: 0.3 }, 8); Hg.ball(0.11, 0xb8fbff, 0.27, 0.88, 0).ball(0.11, 0xffc4e6, -0.27, 0.88, 0); }
  else if (id === 'giant') { for (const s of [-1, 1]) H.cone(0.12, 0.42, P.t, s * 0.42, 0.62, 0, { rz: -s * 0.5 }, 14).add(rbox(0.12, 0.34, 0.3, 0.05), P.t, s * 0.46, -0.36, 0.2); H.add(rbox(0.16, 0.2, 0.5, 0.05), P.t, 0, 0.62, 0.02); }
  else { const g = new THREE.IcosahedronGeometry(0.24, 2), n = g.attributes.position.count / 3; g.dispose(); H.cyl(0.05, 0.08, 0.16, P.t, 0, 0.68, 0, {}, 12); for (let i = 0; i < 70; i++) { const y = 1 - (i / 69) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; (i % 5 ? H : Hg).add(new THREE.BoxGeometry(0.075, 0.075, 0.02), i % 5 ? [0xb9c2d6, 0x8f9ab8, 0xd8dce8][i % 3] : RAINBOW[(i / 5) % 6 | 0], Math.cos(a) * r * 0.25, 0.94 + y * 0.25, Math.sin(a) * r * 0.25, { ry: PI / 2 - a, rx: 0 }); } void n; }
  // ---- a robot's own face: a black screen in the opening
  const [M] = p.mask; M.add(new THREE.SphereGeometry(0.565, 34, 24), INK, 0, 0.02, 0, { sz: 0.94 });
  return p;
}

const metal = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25, clearcoat: 0.4, clearcoatRoughness: 0.35 });
export const botGlow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
type Geo = [THREE.BufferGeometry | null, THREE.BufferGeometry | null];
interface Built { torso: Geo; head: Geo; mask: Geo; arm: Geo[]; fore: Geo[]; leg: Geo[]; shin: Geo[] }
const made = new Map<BotId, Built>();
/** shapes that every suit shares and that must stay on the graphics card */
export const botGeos = new Set<THREE.BufferGeometry>();
function parts(id: BotId): Built {
  let b = made.get(id); if (b) return b;
  const p = build(id), g = ([a, l]: Pair): Geo => { const r: Geo = [a.empty ? null : a.geo(), l.empty ? null : l.geo()]; for (const q of r) if (q) botGeos.add(q); return r; };
  b = { torso: g(p.torso), head: g(p.head), mask: g(p.mask), arm: p.arm.map(g), fore: p.fore.map(g), leg: p.leg.map(g), shin: p.shin.map(g) }; made.set(id, b); return b;
}
/** the joints of a child or a robot */
export interface Rig { torso: THREE.Object3D; head: THREE.Object3D; arms: THREE.Object3D[]; elbows: THREE.Object3D[]; legs: THREE.Object3D[]; knees: THREE.Object3D[] }
const hang = ([a, l]: Geo, to: THREE.Object3D) => { if (a) { const m = new THREE.Mesh(a, metal); m.castShadow = m.receiveShadow = true; to.add(m); } if (l) to.add(new THREE.Mesh(l, botGlow)); };

/** Put a suit on: over the child's clothes, or on a robot's bones. */
export function wearBot(r: Rig, id: BotId, mask = false) {
  const b = parts(id); hang(b.torso, r.torso); hang(b.head, r.head); if (mask) hang(b.mask, r.head);
  for (const i of [0, 1]) { hang(b.arm[i], r.arms[i]); hang(b.fore[i], r.elbows[i]); hang(b.leg[i], r.legs[i]); hang(b.shin[i], r.knees[i]); }
}
/** Rocket fire for the jet suit: two on the back, one behind each boot. */
export function botFlames(r: Rig) { return [flame2(r.torso, 0.2, 0.04, -0.44, 0.13), flame2(r.torso, -0.2, 0.04, -0.44, 0.13), flame2(r.knees[0], 0, -0.3, -0.22, 0.06), flame2(r.knees[1], 0, -0.3, -0.22, 0.06)]; }
/** a flame that points down */
function flame2(to: THREE.Object3D, x: number, y: number, z: number, r: number) { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.x = -PI / 2; to.add(h); const f = flame(h, 0, 0, 0, r, r * 7); f.userData.hold = h; return f; }

// ---------- the robots themselves ----------
export type Mood = 'happy' | 'laugh' | 'sleepy' | 'wow' | 'love';
const eyeG = new THREE.CapsuleGeometry(0.075, 0.07, 6, 14), mouthG = new THREE.TorusGeometry(0.13, 0.026, 8, 22, PI).rotateZ(PI), roundG = new THREE.SphereGeometry(0.09, 16, 12);
/** A robot who lives on Robot Island: the suit on a skeleton, with eyes that blink on a dark screen. */
export function makeBot(id: BotId, size = 1.2) {
  const g = new THREE.Group(), inner = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(), P = PAINT[id], arms: THREE.Group[] = [], elbows: THREE.Group[] = [], legs: THREE.Group[] = [], knees: THREE.Group[] = [];
  g.add(inner); torso.position.y = 0.95; inner.add(torso); head.position.y = 1.02; head.scale.setScalar(0.8); torso.add(head);
  for (const s of [-1, 1]) { const a = new THREE.Group(), e = new THREE.Group(), l = new THREE.Group(), k = new THREE.Group(); a.position.set(0.32 * s, 0.55, 0); e.position.y = -0.3; a.add(e); torso.add(a); l.position.set(0.16 * s, 0.95, 0); k.position.y = -0.42; l.add(k); inner.add(l); arms.push(a); elbows.push(e); legs.push(l); knees.push(k); }
  const rig: Rig = { torso, head, arms, elbows, legs, knees }; wearBot(rig, id, true); { const k = new Kit(); k.cyl(0.13, 0.13, 0.3, P.d, 0, 0.72, 0, {}, 14); k.mesh(torso, { roughness: 0.4 }); }
  // the face: two eyes and a mouth of light
  const face = new THREE.Group(), lit = new THREE.MeshBasicMaterial({ color: P.l, toneMapped: false }), eyes = [-1, 1].map((s) => { const m = new THREE.Mesh(eyeG, lit); m.position.set(s * 0.18, 0.07, 0.51); m.rotation.y = s * 0.33; face.add(m); return m; });
  const smile = new THREE.Mesh(mouthG, lit), open = new THREE.Mesh(roundG, lit); smile.position.set(0, -0.12, 0.535); smile.rotation.x = 0.2; open.position.set(0, -0.17, 0.5); open.scale.set(1.2, 0.9, 0.4); open.visible = false; face.add(smile, open); head.add(face);
  g.scale.setScalar(size); const ghost = () => new THREE.Object3D();
  /** the bones that poseKid (v2/actors.js) moves, and a face of its own */
  return { id, g, inner, torso, legs, knees, arms, elbows, head, pack: ghost(), tufts: ghost(), eyeParts: [] as never[], smile: ghost(), open: ghost(), cream: ghost(), seed: id.length * 3.7 + 1, rig, lit, flames: id === 'jet' ? botFlames(rig) : [],
    look(t: number, mood: Mood, talk = 0) { const b = (t + id.length) % 3.4 < 0.12 ? 0.12 : 1, wide = mood === 'wow' ? 1.35 : mood === 'sleepy' ? 0.28 : 1; for (const e of eyes) { e.scale.set(mood === 'laugh' ? 1.25 : 1, wide * (mood === 'laugh' ? 0.45 : b), 0.5); } const o = talk * Math.abs(Math.sin(t * 13)) + (mood === 'wow' ? 0.8 : 0); open.visible = o > 0.15; smile.visible = !open.visible; if (open.visible) open.scale.set(1.2, 0.35 + o * 0.9, 0.4); } };
}
export type Bot = ReturnType<typeof makeBot>;
