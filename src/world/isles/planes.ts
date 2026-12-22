// The planes that belong to the islands. Each island has its own kind: Robot Island's is a robot
// itself, with a face on a screen and gears for propellers. The same plane comes with wheels (to
// fly yourself) or on floats (the island plane that takes the child there and back by itself).
import * as THREE from 'three';
import { Kit, signTex } from '../kit';
import { made, tube, plate, mir, rod, wheel, flame, lightM, INK, STEEL, GOLD, type Plane } from '../planeModel';
import { base, cockpit, flaps, lights } from '../bigPlanes';
// @ts-ignore preview code is plain JS
import { rbox } from '../v2/core.js';

export type IsleId = 'robot' | 'library' | 'race';
export interface IslePlane extends Plane { /** its propellers, turned by the engine */ props: THREE.Object3D[]; /** eyes that blink, wings that flap: called every frame */ live(t: number, v: number): void; onFloats: boolean }
const PI = Math.PI;

/** two long floats on legs, so the plane can stand on the water: its body then sits this much higher */
function floats(k: Kit, c: number, t: number, w: number, len: number, z: number, top: number) {
  for (const s of [-1, 1]) {
    const pts: [number, number][] = [[-len, 0.06], [-len * 0.8, 0.26], [-len * 0.3, 0.42], [len * 0.45, 0.44], [len * 0.8, 0.3], [len, 0.06]];
    k.add(tube(pts, 18), c, s * w, 0.18, z, { sy: 0.85 }).box(0.1, 0.1, len * 1.7, t, s * w, 0.54, z);
    for (const q of [-0.45, 0.4]) { rod(k, STEEL, [s * w, 0.45, z + q * len], [s * w * 0.42, top, z + q * len * 0.7], 0.06); rod(k, STEEL, [s * w, 0.45, z + q * len], [-s * w * 0.1, top - 0.1, z + q * len * 0.7], 0.035); }
    k.box(0.05, 0.4, 0.34, t, s * w, 0.36, z - len * 0.98);
  }
  for (const q of [-0.45, 0.4]) rod(k, STEEL, [-w, 0.42, z + q * len], [w, 0.42, z + q * len], 0.05);
}
/** A propeller that is a gear with three blades. */
function gearProp(g: THREE.Group, x: number, y: number, z: number, r: number, c: number) {
  const o = new THREE.Group(); o.position.set(x, y, z); g.add(o); const q = new Kit();
  q.cyl(r * 0.36, r * 0.36, 0.14, c, 0, 0, 0, { rx: PI / 2 }, 20).cyl(r * 0.16, r * 0.2, 0.3, STEEL, 0, 0, 0.1, { rx: PI / 2 }, 14);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; q.box(r * 0.13, r * 0.14, 0.13, c, Math.sin(a) * r * 0.4, Math.cos(a) * r * 0.4, 0, { rz: -a }); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; q.add(rbox(r * 0.24, r * 0.72, 0.06, 0.03), 0xd8dce8, Math.sin(a) * r * 0.72, Math.cos(a) * r * 0.72, 0.02, { rz: -a, ry: 0.35 }).box(r * 0.24, r * 0.1, 0.07, GOLD, Math.sin(a) * r * 1.02, Math.cos(a) * r * 1.02, 0.02, { rz: -a, ry: 0.35 }); }
  made(q, o); return o;
}

/** Bolt: a flying robot. */
export function makeRobotPlane(onFloats = false): IslePlane {
  const g = new THREE.Group(), k = new Kit(), C = 0xe8762e, S = 0xb9c2d2, D = 0x3a4560, T = 0x2fb8b0, L = new Kit(), Y = onFloats ? 2.35 : 1.95;
  // ---- a body of rounded boxes with rivets, a round-cornered head in front, a boxy tail
  k.add(rbox(1.9, 1.7, 3.6, 0.35), S, 0, Y, 0.4).add(rbox(1.6, 1.4, 2.0, 0.35), C, 0, Y + 0.02, -2.0).add(rbox(1.1, 1.0, 1.9, 0.28), S, 0, Y + 0.12, -3.6).add(rbox(1.98, 0.34, 3.0, 0.12), C, 0, Y - 0.2, 0.4);
  for (const z of [-0.9, 0.3, 1.5]) k.add(rbox(1.96, 1.76, 0.12, 0.05), D, 0, Y, z);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.cyl(0.045, 0.045, 0.05, 0x8a94a8, s * 0.97, Y + 0.5, -0.65 + i * 0.42, { rz: PI / 2 }, 8);
  // ---- the head: a big screen with a face, ears that are dishes, two antennas
  k.add(rbox(2.15, 1.75, 1.5, 0.42), C, 0, Y + 0.12, 2.9).add(rbox(1.8, 1.3, 0.3, 0.14), INK, 0, Y + 0.16, 3.56).add(rbox(1.95, 1.45, 0.2, 0.12), S, 0, Y + 0.16, 3.5);
  for (const s of [-1, 1]) { k.cyl(0.36, 0.28, 0.22, T, s * 1.15, Y + 0.2, 2.9, { rz: PI / 2 }, 24).cyl(0.12, 0.12, 0.4, D, s * 1.2, Y + 0.2, 2.9, { rz: PI / 2 }, 14); rod(k, D, [s * 0.5, Y + 0.9, 2.7], [s * 0.75, Y + 1.7, 2.6], 0.04); L.ball(0.13, s > 0 ? 0x5cffb0 : 0xff7ab8, s * 0.75, Y + 1.75, 2.6); }
  for (let i = 0; i < 5; i++) L.box(0.14, 0.1, 0.03, [0xff5d5d, 0xffc928, 0x5cffb0, 0x5ce1e6, 0xff7ab8][i], -0.44 + i * 0.22, Y - 0.62, 3.67);
  // ---- square wings with a strip of light, an engine box on each
  for (const s of [-1, 1]) {
    k.add(plate(mir([[0.8, 1.5], [5.4, 1.2], [5.9, 0.9], [5.9, -0.3], [5.4, -0.55], [0.8, -0.7]], s), 0.26), S, 0, Y + 0.35, 0.1, { rz: s * 0.04 }).add(plate(mir([[4.6, 1.27], [5.4, 1.22], [5.95, 0.9], [5.95, -0.32], [5.4, -0.58], [4.6, -0.6]], s), 0.29), C, 0, Y + 0.35, 0.1, { rz: s * 0.04 });
    for (let i = 0; i < 8; i++) L.box(0.3, 0.03, 0.07, i % 2 ? 0x5ce1e6 : 0xffffff, s * (1.5 + i * 0.4), Y + 0.53 + (1.5 + i * 0.4) * 0.04, 1.05);
    k.add(rbox(0.9, 0.85, 1.5, 0.25), T, s * 2.5, Y + 0.32, 1.1).add(rbox(0.98, 0.16, 1.2, 0.06), D, s * 2.5, Y + 0.32, 1.1).cyl(0.2, 0.26, 0.2, D, s * 2.5, Y + 0.32, 1.92, { rx: PI / 2 }, 16);
    k.add(plate(mir([[0.3, -3.5], [2.2, -3.7], [2.2, -4.5], [0.3, -4.5]], s), 0.16), C, 0, Y + 0.3, 0).add(plate([[0, -3.5], [1.5, -3.9], [1.5, -4.7], [0, -4.6]], 0.16), T, s * 2.1, Y - 0.1, 0, { rz: PI / 2 });
    if (!onFloats) { rod(k, STEEL, [s * 0.7, Y - 0.7, 0.6], [s * 1.3, 0.45, 0.7], 0.1); wheel(k, s * 1.35, 0.42, 0.7, 0.42, 0.3); }
  }
  if (!onFloats) { rod(k, STEEL, [0, Y - 0.4, -3.6], [0, 0.6, -3.9], 0.07); wheel(k, 0, 0.32, -3.9, 0.28, 0.18); } else floats(k, S, C, 1.75, 4.2, 0.1, Y - 0.5);
  // a wind-up key on its back
  k.cyl(0.07, 0.07, 0.5, GOLD, 0, Y + 0.95, -2.0, {}, 12); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.24, 0.07, 8, 22), GOLD, s * 0.24, Y + 1.4, -2.0);
  cockpit(g, k, Y + 0.82, 0.35, 0.78); made(k, g); made(L, g, lightM); lights(g, 5.9, Y + 0.6, 0.3, 0.1, [Y + 1.55, -4.6]);
  const props = [-1, 1].map((s) => gearProp(g, s * 2.5, Y + 0.32, 2.1, 1.05, GOLD));
  // the face
  const lit = new THREE.MeshBasicMaterial({ color: 0x7af2ff, toneMapped: false }), eyes = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.14, 6, 14), lit); m.position.set(s * 0.42, Y + 0.32, 3.72); m.scale.z = 0.25; g.add(m); return m; });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 24, PI).rotateZ(PI), lit); smile.position.set(0, Y - 0.02, 3.72); smile.scale.z = 0.3; g.add(smile);
  const f = flaps(g, [3.6, Y + 0.5, -0.55, 2.4, 0.45, 0, 0.04], [0, Y + 0.3, -4.5, 3.6, 0.45], [0, Y + 0.7, -4.6, 0.01, 0.01], C, D);
  const p = base(g, 'Bolt', new THREE.Vector3(0, Y + 0.92, 0.2), { cruise: 34, turbo: 84, accel: 14, lift: 26, turn: 1.4, cam: 11, tall: 5.4, out: 3.8, nose: 4.2, tail: 4.8, wide: 1.9, tip: [5.9, Y + 0.6, 0.2] }, f, [-1, 1].map((s) => flame(g, s * 2.5, Y + 0.32, 0.3, 0.34, 3.6)), props);
  return Object.assign(p, { props, onFloats, live(t: number) { const b = t % 3.7 < 0.13 ? 0.12 : 1; for (const e of eyes) e.scale.y = b; } });
}

/** A name board for a berth or a gate. */
export function board(text: string, bg: string, fg: string, w: number, h: number) { const t = signTex(text, bg, fg, Math.round(w * 160), Math.round(h * 160)), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.6 })); return m; }
