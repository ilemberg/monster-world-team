// The planes that belong to the islands. Each island has its own kind: Robot Island's is a robot
// itself, with a face on a screen and gears for propellers. The same plane comes with wheels (to
// fly yourself) or on floats (the island plane that takes the child there and back by itself).
import * as THREE from 'three';
import { Kit, signTex } from '../kit';
import { made, tube, plate, mir, rod, wheel, flame, lightM, INK, STEEL, GOLD, type Plane } from '../planeModel';
import { base, cockpit, flaps, lights } from '../bigPlanes';
// @ts-ignore preview code is plain JS
import { rbox } from '../v2/core.js';

export type IsleId = 'robot' | 'library' | 'race' | 'dino' | 'giants';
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

/** The Page Turner: a big book that flies with its pages. */
export function makeBookPlane(onFloats = false): IslePlane {
  const g = new THREE.Group(), k = new Kit(), L = new Kit(), Y = onFloats ? 2.2 : 1.8, C = 0xa8323a, P = 0xb8aa84, G = 0xd9a93a, B = 0x2a5fa8;
  // ---- the body is a pencil: a sharp point in front, a rubber behind
  k.cyl(0.92, 0.92, 5.4, 0xe0a52e, 0, Y, -0.1, { rx: PI / 2, ry: PI / 6 }, 6).cyl(0.24, 0.92, 1.5, 0xd9b27a, 0, Y, 3.34, { rx: PI / 2, ry: PI / 6 }, 6).cone(0.25, 0.42, INK, 0, Y, 4.3, { rx: PI / 2, ry: PI / 6 }, 6).cyl(0.95, 0.95, 0.7, STEEL, 0, Y, -3.0, { rx: PI / 2 }, 24).cyl(0.97, 0.97, 0.08, 0x8a94a8, 0, Y, -2.85, { rx: PI / 2 }, 24).cyl(0.97, 0.97, 0.08, 0x8a94a8, 0, Y, -3.15, { rx: PI / 2 }, 24).add(new THREE.SphereGeometry(0.9, 24, 16), 0xd87a8a, 0, Y, -3.5, { sz: 1.15 });
  // ---- a face: two eyes behind reading glasses
  for (const s of [-1, 1]) k.ball(0.34, 0xf0ece2, s * 0.42, Y + 0.62, 2.55).ball(0.17, INK, s * 0.44, Y + 0.66, 2.84).ball(0.06, 0xffffff, s * 0.4, Y + 0.73, 2.98).add(new THREE.TorusGeometry(0.4, 0.06, 8, 26), INK, s * 0.44, Y + 0.64, 2.78); k.box(0.16, 0.06, 0.06, INK, 0, Y + 0.66, 2.8);
  // ---- the tail: bookmarks
  for (const s of [-1, 1]) k.add(plate(mir([[0.3, -2.6], [2.5, -3.0], [2.5, -4.1], [2.05, -3.8], [1.6, -4.1], [0.3, -3.8]], s), 0.12), C, 0, Y + 0.2, 0).add(plate(mir([[0.3, -2.75], [2.3, -3.1], [2.3, -3.3], [0.3, -2.95]], s), 0.15), G, 0, Y + 0.2, 0); k.add(plate([[0, -2.7], [1.7, -3.2], [1.7, -4.3], [1.3, -3.95], [0.8, -4.2], [0, -4.0]], 0.14), B, 0, Y + 0.4, 0, { rz: PI / 2 });
  if (!onFloats) { for (const s of [-1, 1]) { rod(k, STEEL, [s * 0.6, Y - 0.5, 0.6], [s * 1.25, 0.45, 0.7], 0.1); wheel(k, s * 1.3, 0.42, 0.7, 0.42, 0.28); } rod(k, STEEL, [0, Y - 0.5, -3.0], [0, 0.5, -3.3], 0.07); wheel(k, 0, 0.3, -3.3, 0.27, 0.18); } else floats(k, C, G, 1.7, 4.0, 0.1, Y - 0.5);
  cockpit(g, k, Y + 0.72, 0.4, 0.78); made(k, g); lights(g, 6.0, Y + 0.7, 0.2, 0.1, [Y + 1.8, -3.9]);
  // ---- the wings are an open book: cover, a pile of pages, and loose pages on top that flutter
  const wings = [-1, 1].map((s) => { const o = new THREE.Group(); o.position.set(s * 0.55, Y + 0.38, 0.2); g.add(o); const q = new Kit(); q.add(rbox(5.6, 0.14, 3.5, 0.06), C, s * 2.8, 0, 0).add(rbox(5.3, 0.22, 3.24, 0.08), P, s * 2.68, 0.16, 0).box(0.5, 0.17, 0.5, G, s * 5.4, 0, 1.52).box(0.5, 0.17, 0.5, G, s * 5.4, 0, -1.52); for (let i = 0; i < 7; i++) q.box(i === 6 ? 2 : 4.2, 0.02, 0.09, 0x6a6080, s * (i === 6 ? 1.6 : 2.7), 0.285, 1.2 - i * 0.38); made(q, o);
    const pg = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 3.1, 8, 1).rotateX(-PI / 2).translate(s * 2.6, 0, 0), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc4b892 : 0xb8aa84, side: THREE.DoubleSide, roughness: 0.95 })); m.position.y = 0.3 + i * 0.02; m.castShadow = true; o.add(m); return m; }); return { o, pg, s }; });
  for (const s of [-1, 1]) L.ball(0.09, 0xffe2a0, s * 0.5, Y - 0.62, 2.9); made(L, g, lightM);
  const props = [gearProp(g, 0, Y, 3.95, 1.15, G)], f = flaps(g, [3.4, Y + 0.4, -1.6, 2.4, 0.4, 0, 0.02], [0, Y + 0.2, -4.0, 3.4, 0.4], [0, Y + 0.7, -4.2, 0.01, 0.01], C, P);
  const p = base(g, 'Page Turner', new THREE.Vector3(0, Y + 0.84, 0.25), { cruise: 32, turbo: 80, accel: 14, lift: 24, turn: 1.5, cam: 11, tall: 5, out: 3.6, nose: 4.4, tail: 4.4, wide: 1.8, tip: [6, Y + 0.6, 0.2] }, f, [-1, 1].map((s) => flame(g, s * 1.6, Y + 0.1, -1.4, 0.3, 3.2)), props);
  return Object.assign(p, { props, onFloats, live(t: number, v: number) { const go = Math.min(1, v / 14), a = 0.06 + Math.sin(t * (1.4 + go * 3.2)) * (0.03 + go * 0.13); for (const w of wings) { w.o.rotation.z = w.s * a; w.pg.forEach((m, i) => { const u = (t * (0.25 + go * 0.7) + i / 3) % 1; m.rotation.z = w.s * (go > 0.05 ? Math.sin(u * PI) ** 2 * 0.5 : Math.max(0, Math.sin(t * 0.8 + i * 2)) * 0.08); }); } } });
}
/** Captain Flap: a plane that thinks it is a pterodactyl. It beats its wings, blinks and has a wooden saddle for a cockpit. */
export function makeFlapPlane(onFloats = false): IslePlane {
  const g = new THREE.Group(), k = new Kit(), L = new Kit(), Y = onFloats ? 2.25 : 1.8, C = 0x2fa89a, B = 0xf0d9a8, M = 0xff8a4a, D = 0x1f6f78, BONE = 0xefe6cf;
  k.add(tube([[-4.4, 0.08], [-3.6, 0.3], [-2.2, 0.72], [-0.6, 1.02], [0.9, 1.05], [2.0, 0.78], [2.7, 0.6]], 28), C, 0, Y, 0).add(tube([[-2.6, 0.5], [-0.6, 0.93], [0.9, 0.96], [2.0, 0.7]], 24), B, 0, Y - 0.14, 0); for (let i = 0; i < 6; i++) k.add(new THREE.TorusGeometry(0.98 - Math.abs(i - 3.4) * 0.09, 0.07, 6, 20, PI), i % 2 ? M : D, 0, Y + 0.03, 1.2 - i * 0.62);
  // ---- the head: a long beak, a bone crest, a happy face
  k.add(new THREE.SphereGeometry(0.82, 26, 18), C, 0, Y + 0.34, 3.05, { sz: 1.12 }).cone(0.52, 2.5, 0xffc24a, 0, Y + 0.3, 4.85, { rx: PI / 2, sz: 0.62 }, 18).cone(0.42, 2.0, 0xe89a2f, 0, Y - 0.02, 4.55, { rx: PI / 2 + 0.08, sz: 0.5 }, 18).cone(0.42, 2.2, M, 0, Y + 1.3, 2.05, { rx: -1.0, sx: 0.32 }, 14);
  for (const s of [-1, 1]) k.ball(0.32, 0xf0ece2, s * 0.5, Y + 0.72, 3.42).ball(0.17, INK, s * 0.56, Y + 0.76, 3.66).ball(0.06, 0xffffff, s * 0.53, Y + 0.84, 3.79).ball(0.12, 0xff9ab0, s * 0.68, Y + 0.3, 3.55, { sz: 0.6 });
  // ---- tail fins, legs with claws or floats of bone
  for (const s of [-1, 1]) k.add(plate(mir([[0.2, -2.9], [2.2, -3.4], [2.5, -4.3], [1.6, -4.0], [0.9, -4.4], [0.2, -4.0]], s), 0.12), M, 0, Y + 0.16, 0); k.add(plate([[0, -2.9], [1.5, -3.6], [1.7, -4.5], [0.8, -4.2], [0, -4.2]], 0.12), D, 0, Y + 0.2, 0, { rz: PI / 2 });
  if (!onFloats) { for (const s of [-1, 1]) { rod(k, C, [s * 0.5, Y - 0.7, 0.5], [s * 1.1, 0.45, 0.7], 0.14); wheel(k, s * 1.15, 0.42, 0.7, 0.42, 0.28); } rod(k, C, [0, Y - 0.3, -3.2], [0, 0.4, -3.4], 0.08); wheel(k, 0, 0.27, -3.4, 0.25, 0.16); } else floats(k, BONE, 0x9c6a42, 1.7, 4.0, 0.1, Y - 0.6);
  cockpit(g, k, Y + 0.82, 0.3, 0.76); made(k, g); lights(g, 5.6, Y + 0.6, 0.2, 0.1, [Y + 1.9, -4.2]);
  // ---- wings of skin between long finger bones, in two parts that beat
  const skin = new THREE.MeshStandardMaterial({ color: M, side: THREE.DoubleSide, roughness: 0.7 }), sheet = (s: number, p: [number, number][]) => { const h = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x * s, -z))), q = new THREE.ShapeGeometry(h, 6).rotateX(-PI / 2); const m = new THREE.Mesh(q, skin); m.castShadow = true; return m; };
  const wings = [-1, 1].map((s) => { const a = new THREE.Group(), b = new THREE.Group(); a.position.set(s * 0.7, Y + 0.4, 0.7); b.position.set(s * 2.7, 0, 0); g.add(a); a.add(b); a.add(sheet(s, [[0, 0.5], [2.75, 0.45], [2.75, -1.6], [1.6, -1.35], [0, -2.1]])); b.add(sheet(s, [[-0.05, 0.45], [3.6, -0.7], [2.2, -0.95], [1.3, -1.9], [0.7, -1.35], [-0.05, -1.6]])); const q = new Kit(), r = new Kit(); q.cyl(0.13, 0.17, 2.8, C, s * 1.38, 0.02, 0.5, { rz: PI / 2 }, 12).ball(0.2, C, s * 2.7, 0.02, 0.48); r.cyl(0.05, 0.13, 3.75, C, s * 1.8, 0.02, -0.1, { rz: PI / 2, ry: s * 0.31 }, 10); for (const e of [-0.1, 0.1, 0.3]) r.cone(0.05, 0.34, BONE, s * e, 0.02, 0.72, { rx: PI / 2 }, 6); rod(r, D, [0, 0, 0.4], [s * 1.3, 0, -1.8], 0.04); made(q, a); made(r, b); return { a, b, s }; });
  for (const s of [-1, 1]) L.ball(0.1, s > 0 ? 0x5cffb0 : 0xff5d6d, s * 0.5, Y - 0.6, 2.7); made(L, g, lightM);
  const f = flaps(g, [2.0, Y + 0.3, -1.7, 1.0, 0.3, 0, 0], [0, Y + 0.2, -4.3, 2.6, 0.35], [0, Y + 0.7, -4.4, 0.01, 0.01], D, M), p = base(g, 'Captain Flap', new THREE.Vector3(0, Y + 0.92, 0.15), { cruise: 33, turbo: 86, accel: 15, lift: 22, turn: 1.65, cam: 11, tall: 5, out: 3.4, nose: 5.6, tail: 4.6, wide: 1.8, tip: [6, Y + 0.5, 0.2] }, f, [-1, 1].map((s) => flame(g, s * 1.2, Y - 0.1, -1.6, 0.28, 3.2)), []);
  return Object.assign(p, { props: [], onFloats, live(t: number, v: number) { const go = Math.min(1, v / 14), w = t * (1.3 + go * 4.4); for (const q of wings) { q.a.rotation.z = q.s * (0.12 + Math.sin(w) * (0.05 + go * 0.26)); q.b.rotation.z = q.s * (-0.1 + Math.sin(w - 0.7) * (0.06 + go * 0.3)); } } });
}
/** The Paper Plane: folded out of one page. The child lies on it like on a kite. */
export function makePaperPlane(onFloats = false): IslePlane {
  const g = new THREE.Group(), Y = onFloats ? 1.75 : 1.15, c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d')!; x.fillStyle = '#c2b898'; x.fillRect(0, 0, 512, 512); x.fillStyle = 'rgba(60,110,190,.5)'; for (let y = 40; y < 512; y += 34) x.fillRect(0, y, 512, 3); x.fillStyle = 'rgba(200,50,60,.6)'; x.fillRect(60, 0, 4, 512); x.fillStyle = '#2f2850'; x.font = '600 58px Fredoka, sans-serif'; ['2 + 2 = fish', 'I love soup', 'Ha ha ha', 'My pet burps', 'fly fly fly', 'the end'].forEach((t, i) => x.fillText(t, 84, 98 + i * 72)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const P: number[] = [], U: number[] = [], tri = (a: number[], b: number[], d: number[]) => { for (const v of [a, b, d]) { P.push(v[0], v[1] + Y, v[2]); U.push(0.5 - v[0] / 9, v[2] / 9 + 0.5); } }; for (const s of [-1, 1]) { tri([0, 0.62, 4.6], [s * 0.34, 0.55, -3.4], [s * 4.3, 0.95, -3.4]); tri([0, 0.62, 4.6], [s * 4.3, 0.95, -3.4], [s * 4.45, 1.5, -3.3]); tri([0, 0.6, 4.6], [0, -0.55, -3.0], [s * 0.34, 0.55, -3.4]); tri([0, 0.7, 4.4], [s * 0.2, 0.66, -1.4], [s * 1.7, 0.86, -1.4]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.95 })); m.castShadow = m.receiveShadow = true; g.add(m);
  const k = new Kit(), L = new Kit(); if (onFloats) floats(k, 0xe8b33a, 0xd87a8a, 1.5, 3.7, 0.1, Y + 0.1); for (const s of [-1, 1]) { if (!onFloats) { rod(k, 0xb9c2d2, [s * 0.4, Y + 0.3, -1.2], [s * 0.8, 0.3, -1.2], 0.05); k.cyl(0.28, 0.28, 0.14, 0xd87a8a, s * 0.86, 0.28, -1.2, { rz: PI / 2 }, 18); } L.ball(0.1, s > 0 ? 0x5cffb0 : 0xff5d6d, s * 4.4, Y + 1.52, -3.3); } if (!onFloats) { rod(k, 0xb9c2d2, [0, Y + 0.2, 2.6], [0, 0.26, 2.7], 0.05); k.cyl(0.24, 0.24, 0.12, 0xd87a8a, 0, 0.24, 2.7, { rz: PI / 2 }, 18); } k.add(rbox(0.8, 0.12, 1.2, 0.05), 0xe08a9a, 0, Y + 0.72, -0.2).box(1.3, 0.05, 0.08, 0x3a3f52, 0, Y + 0.98, 0.9).box(0.06, 0.34, 0.06, 0x3a3f52, 0, Y + 0.82, 0.95); made(k, g); made(L, g, lightM); lights(g, 4.4, Y + 1.5, -3.2, 0.08, [Y + 0.7, -3.3]);
  const f = flaps(g, [2.6, Y + 0.82, -3.42, 1.6, 0.4, 0, 0.1], [0, Y + 0.6, -3.4, 0.01, 0.01], [0, Y, -3.4, 0.01, 0.01], 0xe08a9a, 0xd8d0b8), p = base(g, 'Paper Plane', new THREE.Vector3(0, Y + 1.5, -0.3), { cruise: 30, turbo: 92, accel: 18, lift: 18, turn: 1.9, cam: 9.5, tall: 3.4, out: 2.6, nose: 4.6, tail: 3.4, wide: 1.2, tip: [4.4, Y + 1.4, -3.2] }, f, [flame(g, 0, Y + 0.2, -3.2, 0.3, 3.4)], []);
  return Object.assign(p, { props: [], onFloats, live(t2: number, v: number) { m.rotation.z = Math.sin(t2 * 2.2) * 0.012 * Math.min(1, v / 8); } });
}

/** a chequered band round a body: little tiles, black and white by turns */
function checks(k: Kit, r: (z: number) => number, y: number, z0: number, z1: number, rows: number, n = 20) { const w = (z1 - z0) / rows; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * PI * 2, z = z0 + (j + 0.5) * w, R = r(z) + 0.012; k.box((2 * PI * R) / n + 0.01, 0.03, w + 0.01, (i + j) % 2 ? 0x1b1c26 : 0xb9bec8, Math.sin(a) * R, y + Math.cos(a) * R, z, { rz: -a }); } }
/** The Zoom Racer: a fat little racing plane, all engine, with a grin full of teeth. */
export function makeZoomPlane(onFloats = false): IslePlane {
  const g = new THREE.Group(), k = new Kit(), L = new Kit(), Y = onFloats ? 2.35 : 1.85, R = 0xc8262e, W = 0xbfc4ce, D = 0x23242e, G = 0xe8b33a;
  const body: [number, number][] = [[-4.1, 0.1], [-3.4, 0.36], [-2.2, 0.74], [-0.8, 1.06], [0.8, 1.22], [2.0, 1.26], [2.5, 1.2]], rad = (z: number) => { for (let i = 1; i < body.length; i++) if (z <= body[i][0]) { const [a, p] = body[i - 1], [b, q] = body[i]; return p + ((z - a) / (b - a)) * (q - p); } return 1.2; };
  k.add(tube(body, 30), R, 0, Y, 0).add(tube([[2.3, 1.2], [2.45, 1.31], [3.3, 1.31], [3.62, 1.16], [3.66, 1.0]], 30), W, 0, Y, 0).cyl(1.0, 1.0, 0.1, D, 0, Y, 3.5, { rx: PI / 2 }, 28); checks(k, rad, Y, -2.5, -1.3, 3); k.add(new THREE.TorusGeometry(1.29, 0.05, 8, 34), G, 0, Y, 2.42);
  // the engine behind the propeller: nine cylinders like a flower
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; k.cyl(0.17, 0.17, 0.5, 0x8a93a4, Math.sin(a) * 0.68, Y + Math.cos(a) * 0.68, 3.56, { rz: -a }, 12); for (let j = 0; j < 3; j++) k.cyl(0.21, 0.21, 0.04, STEEL, Math.sin(a) * (0.55 + j * 0.13), Y + Math.cos(a) * (0.55 + j * 0.13), 3.56, { rz: -a }, 12); }
  // a grin under the engine, angry eyes on top
  for (const s of [-1, 1]) { k.ball(0.33, 0xf0ece2, s * 0.44, Y + 1.12, 2.62).ball(0.17, INK, s * 0.42, Y + 1.15, 2.9).ball(0.055, 0xffffff, s * 0.38, Y + 1.22, 3.03).add(new THREE.SphereGeometry(0.36, 16, 8, 0, PI * 2, 0, PI * 0.42), R, s * 0.44, Y + 1.12, 2.62, { rx: 0.35, rz: -s * 0.4 }); }
  for (let i = 0; i < 11; i++) { const a = PI - 1.05 + (i / 10) * 2.1; k.cone(0.12, 0.3, 0xe8e2d0, Math.sin(a) * 1.3, Y + Math.cos(a) * 1.3, 3.2 - Math.abs(i - 5) * 0.05, { rx: PI / 2, rz: 0 }, 6); }
  // short fat wings with chequered ends, wires over and under
  for (const s of [-1, 1]) {
    k.add(plate(mir([[0.9, 1.5], [4.0, 1.25], [4.9, 0.85], [5.0, 0.2], [4.6, -0.35], [0.9, -0.6]], s), 0.2), R, 0, Y - 0.1, 0.4, { rz: s * 0.06 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) k.box(0.32, 0.235, 0.34, (i + j) % 2 ? 0x1b1c26 : 0xb9bec8, s * (3.3 + i * 0.32), Y - 0.1 + (3.3 + i * 0.32) * 0.06, 1.35 - j * 0.34, { rz: s * 0.06 });
    k.cyl(0.62, 0.62, 0.03, W, s * 2.2, Y + 0.15, 0.85, { rz: s * 0.06 }, 28).add(new THREE.TorusGeometry(0.62, 0.05, 6, 30), D, s * 2.2, Y + 0.15, 0.85, { rx: PI / 2 }).box(0.13, 0.04, 0.72, D, s * 2.2, Y + 0.17, 0.85); rod(k, STEEL, [s * 0.5, Y + 1.05, 0.9], [s * 3.9, Y + 0.24, 0.8], 0.018); rod(k, STEEL, [s * 0.5, Y - 1.1, 0.9], [s * 3.9, Y + 0.05, 0.8], 0.018);
    k.add(plate(mir([[0.2, -2.9], [1.7, -3.25], [1.9, -3.7], [1.6, -4.05], [0.2, -4.0]], s), 0.12), W, 0, Y + 0.12, 0); for (let i = 0; i < 4; i++) k.cyl(0.07, 0.08, 0.55, 0x8a93a4, s * (1.16 + i * 0.03), Y - 0.5 - i * 0.16, 2.1 - i * 0.12, { rx: PI / 2 - 0.35 }, 10);
    if (!onFloats) { k.add(tube([[-0.75, 0.05], [-0.4, 0.3], [0.2, 0.36], [0.62, 0.2], [0.75, 0.04]], 18), W, s * 1.35, 0.52, 1.35, { sy: 1.15 }); rod(k, R, [s * 0.75, Y - 0.8, 1.35], [s * 1.33, 0.7, 1.35], 0.13); wheel(k, s * 1.35, 0.4, 1.35, 0.4, 0.26); }
  }
  k.add(plate([[0, -2.7], [0.9, -3.05], [1.75, -3.7], [1.8, -4.2], [0, -4.25]], 0.14), W, 0, Y + 0.3, 0, { rz: PI / 2 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) k.box(0.17, 0.26, 0.26, (i + j) % 2 ? 0x1b1c26 : 0xb9bec8, 0, Y + 1.2 + j * 0.26, -3.55 - i * 0.26);
  if (!onFloats) { rod(k, STEEL, [0, Y - 0.2, -3.5], [0, 0.36, -3.8], 0.06); wheel(k, 0, 0.26, -3.8, 0.24, 0.14); } else floats(k, W, R, 1.75, 4.1, 0.4, Y - 0.7);
  cockpit(g, k, Y + 1.02, -0.35, 0.72); made(k, g); for (const s of [-1, 1]) L.ball(0.1, s > 0 ? 0x5cffb0 : 0xff5d6d, s * 5.0, Y + 0.22, 0.6); made(L, g, lightM); lights(g, 5.0, Y + 0.35, 0.3, 0.1, [Y + 1.9, -4.1]);
  // the propeller: a chequered nose and three wide blades
  const prop = new THREE.Group(); prop.position.set(0, Y, 3.86); g.add(prop); const q = new Kit(); q.add(tube([[-0.2, 0.42], [0.1, 0.4], [0.45, 0.22], [0.62, 0.02]], 20), R, 0, 0, 0); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; q.add(rbox(0.34, 1.25, 0.07, 0.03), D, Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0, { rz: -a, ry: 0.4 }).box(0.34, 0.2, 0.08, G, Math.sin(a) * 1.44, Math.cos(a) * 1.44, 0, { rz: -a, ry: 0.4 }); } made(q, prop);
  const f = flaps(g, [3.0, Y + 0.08, -0.5, 1.9, 0.4, 0, 0.06], [0, Y + 0.12, -4.02, 3.0, 0.4], [0, Y + 1.0, -4.3, 0.01, 0.01], W, D);
  const p = base(g, 'Zoom Racer', new THREE.Vector3(0, Y + 1.08, -0.5), { cruise: 42, turbo: 108, accel: 22, lift: 26, turn: 1.75, cam: 10.5, tall: 5, out: 3.4, nose: 4.6, tail: 4.4, wide: 1.8, tip: [5, Y + 0.3, 0.5] }, f, [-1, 1].map((s) => flame(g, s * 1.2, Y - 0.9, 1.4, 0.26, 3.2)), [prop]);
  return Object.assign(p, { props: [prop], onFloats, live() { /* it only roars */ } });
}
/** Lightning: a rocket with wings, for whoever likes it really fast. */
export function makeRocketPlane(): IslePlane {
  const g = new THREE.Group(), k = new Kit(), L = new Kit(), Y = 1.7, C = 0x3a2a8a, B = 0xe8b81f, S = 0xaeb6c6, D = 0x1d1a34;
  k.add(tube([[-4.2, 0.72], [-3.6, 0.86], [-1.5, 0.95], [1.2, 0.86], [3.4, 0.56], [5.2, 0.22], [5.9, 0.02]], 30), C, 0, Y, 0, { sy: 0.92 }).add(tube([[4.4, 0.385], [5.2, 0.235], [5.95, 0.03]], 24), B, 0, Y, 0, { sy: 0.94 }).add(new THREE.TorusGeometry(0.93, 0.06, 8, 32), B, 0, Y, -1.2).add(new THREE.TorusGeometry(0.89, 0.06, 8, 32), B, 0, Y, 0.8);
  const bolt = (s: number, x: number, y: number, z: number, h: number) => { const q = new THREE.Shape(); [[0.9, 0.55], [-0.3, 0.1], [0.05, 0.05], [-0.95, -0.5], [0.25, -0.12], [-0.1, -0.04]].forEach(([a, b], i) => (i ? q.lineTo(a * h, b * h) : q.moveTo(a * h, b * h))); k.add(new THREE.ExtrudeGeometry(q, { depth: 0.05, bevelEnabled: false }).rotateY((s * PI) / 2), B, x, y, z); };
  for (const s of [-1, 1]) { bolt(s, s * (s > 0 ? 0.9 : 0.9), Y + 0.05, -0.2, 1.35); k.add(plate(mir([[0.6, 1.7], [4.6, -2.4], [4.9, -3.4], [3.9, -3.2], [0.6, -3.0]], s), 0.18), C, 0, Y - 0.15, 0, { rz: s * 0.05 }).add(plate(mir([[0.75, 1.75], [4.62, -2.3], [4.72, -2.75], [0.75, 1.15]], s), 0.21), B, 0, Y - 0.15, 0, { rz: s * 0.05 }).add(plate([[0, -2.4], [1.7, -3.5], [1.8, -4.3], [0, -4.1]], 0.12), B, s * 1.5, Y - 0.05, 0, { rz: PI / 2 - s * 0.25 });
    k.add(tube([[-4.4, 0.4], [-4.0, 0.46], [-2.2, 0.48], [-0.9, 0.36], [-0.4, 0.22]], 20), S, s * 1.35, Y - 0.1, 0).cyl(0.34, 0.4, 0.4, D, s * 1.35, Y - 0.1, -4.4, { rx: PI / 2 }, 20); k.ball(0.3, 0xf0ece2, s * 0.42, Y + 0.52, 3.0).ball(0.15, 0x2f9fe8, s * 0.45, Y + 0.56, 3.24).ball(0.08, INK, s * 0.46, Y + 0.57, 3.35).add(new THREE.SphereGeometry(0.33, 16, 8, 0, PI * 2, 0, PI * 0.42), C, s * 0.42, Y + 0.52, 3.0, { rx: 0.4, rz: -s * 0.55 });
    rod(k, STEEL, [s * 0.7, Y - 0.6, -1.4], [s * 1.2, 0.45, -1.5], 0.09); wheel(k, s * 1.25, 0.38, -1.5, 0.38, 0.24); L.ball(0.1, s > 0 ? 0x5cffb0 : 0xff5d6d, s * 4.85, Y + 0.1, -3.2); }
  k.cyl(0.62, 0.74, 0.5, D, 0, Y, -4.3, { rx: PI / 2 }, 26); rod(k, STEEL, [0, Y - 0.4, 2.6], [0, 0.4, 2.8], 0.07); wheel(k, 0, 0.32, 2.8, 0.31, 0.18); k.add(new THREE.TorusGeometry(0.26, 0.045, 6, 18, PI * 0.8), INK, 0, Y - 0.08, 4.35, { rx: 0.5, rz: PI * 1.1 });
  L.cyl(0.5, 0.5, 0.03, 0xff9a2f, 0, Y, -4.56, { rx: PI / 2 }, 22); for (const s of [-1, 1]) L.cyl(0.27, 0.27, 0.03, 0x7ad8ff, s * 1.35, Y - 0.1, -4.61, { rx: PI / 2 }, 18);
  cockpit(g, k, Y + 0.6, 0.7, 0.68); made(k, g); made(L, g, lightM); lights(g, 4.8, Y + 0.15, -3.1, 0.1, [Y + 1.6, -4.1]);
  const f = flaps(g, [2.8, Y - 0.02, -3.2, 1.8, 0.45, 0, 0.05], [0, Y, -4.1, 0.01, 0.01], [0, Y, -4.1, 0.01, 0.01], B, D);
  const p = base(g, 'Lightning', new THREE.Vector3(0, Y + 0.62, 0.55), { cruise: 54, turbo: 150, accel: 34, lift: 28, turn: 1.6, cam: 11.5, tall: 4.2, out: 3.2, nose: 6, tail: 4.8, wide: 1.7, tip: [4.85, Y + 0.1, -3.2] }, f, [flame(g, 0, Y, -4.6, 0.5, 6), ...[-1, 1].map((s) => flame(g, s * 1.35, Y - 0.1, -4.6, 0.3, 4))], []);
  return Object.assign(p, { props: [], onFloats: false, live() { /* it only roars */ } });
}

/** A name board for a berth or a gate. */
export function board(text: string, bg: string, fg: string, w: number, h: number) { const t = signTex(text, bg, fg, Math.round(w * 160), Math.round(h * 160)), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.6 })); return m; }
