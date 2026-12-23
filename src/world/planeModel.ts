// The airport's planes, with real shapes: rounded bodies, swept wings with flaps that move,
// engines with fans, cockpits with a seat and a dashboard, wheels on legs, lights and the
// monster face. Built with Kit, so a detailed plane is a handful of draw calls.
import * as THREE from 'three';
import { Kit } from './kit';

/** The parts of the wings and tail that tilt when the plane turns, climbs and dives. */
export interface Flaps { ailL: THREE.Object3D; ailR: THREE.Object3D; elev: THREE.Object3D; rud: THREE.Object3D }
/** How a plane flies: speeds in m/s, sizes in metres. */
export interface PlaneStats {
  cruise: number; turbo: number; accel: number; lift: number; turn: number;
  /** how far back the camera goes, how high the prompt floats, how far to the side the child gets out */
  cam: number; tall: number; out: number;
  /** nose and tail along the body, how wide it is, half the span and the height of the wing tips */
  nose: number; tail: number; wide: number; tip: [number, number, number];
}
export const SMALL_STATS: PlaneStats = { cruise: 28, turbo: 62, accel: 9, lift: 24, turn: 1.3, cam: 9, tall: 4.2, out: 3.5, nose: 2.9, tail: 3.4, wide: 1.1, tip: [4.9, 1.5, 0.4] };
export interface Plane { stats: PlaneStats; /** more things that turn with the engine */ spin: THREE.Object3D[]; /** turbo fire */ flames: THREE.Object3D[]; g: THREE.Group; prop: THREE.Object3D; seat: THREE.Vector3; home: THREE.Vector3; homeYaw: number; flying: boolean; name: string; flaps: Flaps; /** its own life (a timetable, a sleigh ride): `back` puts it there again when the child has left it far away */ host?: { back(): void; taken?(): void }; /** the child took it: it waits where they left it, until they are far away */ mine?: boolean; away?: number; /** eyes that blink, wings that flap */ live?(t: number, v: number): void }
/** for things that fly but have no flaps to tilt */
export const noFlaps = (): Flaps => ({ ailL: new THREE.Object3D(), ailR: new THREE.Object3D(), elev: new THREE.Object3D(), rud: new THREE.Object3D() });
export type SmallStyle = 'racer' | 'biplane' | 'bee';

export const INK = 0x23263a, STEEL = 0xaeb7c6, DARKSTEEL = 0x6b7283, RUBBER = 0x24242c, CREAM = 0xc9c3b6, GOLD = 0xffc928, SEAT = 0x7a4a32;
const paintM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.5 });
export const glassM = new THREE.MeshStandardMaterial({ color: 0xcff0ff, roughness: 0.12, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
export const lightM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

export const made = (k: Kit, parent: THREE.Object3D, m: THREE.Material = paintM) => { const o = new THREE.Mesh(k.geo(), m); o.castShadow = m === paintM; o.receiveShadow = m === paintM; parent.add(o); return o; };
/** A round body from [z, radius] pairs, nose toward +z. */
export const tube = (pts: [number, number][], seg = 28) => new THREE.LatheGeometry(pts.map(([z, r]) => new THREE.Vector2(r, z)), seg).rotateX(Math.PI / 2);
/** A flat plate (wing, fin) from its outline [x, z], soft edged. */
export function plate(pts: [number, number][], thick: number) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), b = thick * 0.4;
  return new THREE.ExtrudeGeometry(s, { depth: thick - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -(thick - b * 2) / 2).rotateX(-Math.PI / 2);
}
export const mir = (pts: [number, number][], s: number) => (s > 0 ? pts : pts.map(([x, z]) => [-x, z] as [number, number]).reverse());
export const rod = (k: Kit, c: number, a: [number, number, number], b: [number, number, number], r: number) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, 7);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  k.add(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};
export const wheel = (k: Kit, x: number, y: number, z: number, r: number, w: number) => {
  k.add(new THREE.TorusGeometry(r * 0.72, r * 0.3, 10, 22), RUBBER, x, y, z, { ry: Math.PI / 2, sz: (w / r) * 1.2 });
  k.cyl(r * 0.62, r * 0.62, w * 0.9, STEEL, x, y, z, { rz: Math.PI / 2 }, 16); k.cyl(r * 0.2, r * 0.2, w * 1.15, GOLD, x, y, z, { rz: Math.PI / 2 }, 10);
};
export const eye = (k: Kit, x: number, y: number, z: number, r: number) => { k.ball(r, 0xffffff, x, y, z, { sz: 0.75 }); k.ball(r * 0.5, 0x1b1b2f, x * 1.02, y, z + r * 0.52, { sz: 0.7 }); k.ball(r * 0.15, 0xffffff, x * 1.02 + r * 0.18, y + r * 0.2, z + r * 0.86); };

const fireA = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const fireB = new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const fireG = new THREE.ConeGeometry(1, 1, 14, 1, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2);
/** Turbo fire that shoots out backwards from here: hidden until the turbo is on. */
export function flame(parent: THREE.Object3D, x: number, y: number, z: number, r: number, len: number) {
  const f = new THREE.Group(); f.position.set(x, y, z); f.visible = false; parent.add(f);
  const a = new THREE.Mesh(fireG, fireA), b = new THREE.Mesh(fireG, fireB); a.scale.set(r, r, len); b.scale.set(r * 0.55, r * 0.55, len * 0.6); f.add(a, b); return f;
}

const PI = Math.PI;
/** The pilot's place: a padded seat and a dashboard under a big clear bubble. */
export function cockpit(g: THREE.Group, k: Kit, y: number, z: number, r: number) {
  k.add(new THREE.TorusGeometry(r, 0.1, 8, 30), STEEL, 0, y, z, { rx: PI / 2, sy: 1.3 }); k.add(new THREE.CircleGeometry(r, 28), INK, 0, y + 0.01, z, { rx: -PI / 2, sy: 1.3 });
  k.box(0.74, 0.75, 0.16, SEAT, 0, y + 0.36, z - 0.55, { rx: -0.12 });
  k.box(1.0, 0.34, 0.12, 0x3a3550, 0, y + 0.2, z + 0.72, { rx: -0.35 }); for (const [x, c] of [[-0.3, 0xffffff], [0, GOLD], [0.3, 0x9fe0ff]] as const) k.cyl(0.1, 0.1, 0.04, c, x, y + 0.25, z + 0.65, { rx: PI / 2 - 0.35 }, 14);
  const gl = new Kit(); gl.add(new THREE.SphereGeometry(r, 26, 12, 0, PI * 2, 0, PI / 2), 0xffffff, 0, y, z, { sz: 1.3, sy: 1.75 / r }); made(gl, g, glassM);
}

export function makeSmallPlane(color: number, trim: number, style: SmallStyle): Plane {
  const g = new THREE.Group(), k = new Kit(), Y = 1.7, bi = style === 'biplane';
  // ---- the body: a round nose with an engine ring, a waist, a slim tail; painted bands
  const prof: [number, number][] = [[-3.9, 0.1], [-3.3, 0.3], [-2.4, 0.5], [-1.4, 0.7], [-0.4, 0.82], [0.8, 0.88], [1.9, 0.88]];
  k.add(tube(prof), color, 0, Y, 0);
  const rAt = (z: number) => { for (let i = 1; i < prof.length; i++) if (z <= prof[i][0]) { const [a, ra] = prof[i - 1], [b, rb] = prof[i]; return ra + ((rb - ra) * (z - a)) / (b - a); } return 0.88; };
  const bands = style === 'bee' ? [[-3.0, 0.45], [-2.0, 0.45], [1.25, 0.4]] : [[-2.3, 0.22], [-1.9, 0.1]];
  for (const [z, w] of bands) k.add(tube([[z, rAt(z) + 0.012], [z + w / 2, rAt(z + w / 2) + 0.016], [z + w, rAt(z + w) + 0.012]]), style === 'bee' ? INK : trim, 0, Y, 0);
  k.add(tube([[1.85, 0.88], [1.9, 0.98], [2.2, 1.02], [2.65, 0.98], [2.86, 0.84], [2.8, 0.7], [2.5, 0.66]]), trim, 0, Y, 0);
  k.cyl(0.7, 0.7, 0.05, INK, 0, Y, 2.52, { rx: Math.PI / 2 }, 24);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; for (let j = 0; j < 4; j++) k.cyl(0.12, 0.12, 0.035, STEEL, Math.sin(a) * (0.32 + j * 0.08), Y + Math.cos(a) * (0.32 + j * 0.08), 2.66, { rz: -a }, 10); k.cyl(0.07, 0.07, 0.36, DARKSTEEL, Math.sin(a) * 0.44, Y + Math.cos(a) * 0.44, 2.66, { rz: -a }, 8); }
  k.cyl(0.2, 0.26, 0.3, DARKSTEEL, 0, Y, 2.72, { rx: Math.PI / 2 }, 16);
  for (const s of [-1, 1]) { rod(k, DARKSTEEL, [s * 0.72, Y - 0.55, 2.0], [s * 0.8, Y - 0.62, 0.9], 0.07); for (let j = 0; j < 3; j++) k.box(0.03, 0.26, 0.09, INK, s * 0.885, Y + 0.15, 1.35 - j * 0.16, { rz: s * -0.15 }); }
  for (const z of [-1.1, 0.95]) k.add(tube([[z, rAt(z) + 0.006], [z + 0.03, rAt(z) + 0.006]]), INK, 0, Y, 0);
  // eyes on top of the nose, a grin of teeth under it
  for (const s of [-1, 1]) eye(k, s * 0.36, Y + 1.0, 2.15, 0.31);
  for (let i = -2; i <= 2; i++) k.cone(0.1, 0.2, 0xfff6df, i * 0.21, Y - 0.86 + Math.abs(i) * 0.06, 2.72, { rx: Math.PI });
  // ---- the cockpit: padded rim, seat back, dashboard with dials, a stick, a windscreen
  k.add(new THREE.TorusGeometry(0.58, 0.085, 8, 26), SEAT, 0, Y + 0.76, -0.25, { rx: Math.PI / 2, sy: 1.25 });
  k.add(new THREE.CircleGeometry(0.58, 24), INK, 0, Y + 0.765, -0.25, { rx: -Math.PI / 2, sy: 1.25 });
  k.box(0.72, 0.6, 0.14, SEAT, 0, Y + 1.0, -0.88, { rx: -0.15 }); k.ball(0.5, color, 0, Y + 0.72, -1.4, { sx: 0.7, sy: 0.75, sz: 1.5 });
  k.box(0.92, 0.3, 0.1, 0x5a3a2a, 0, Y + 0.86, 0.42, { rx: -0.3 }); for (const [x, c] of [[-0.27, 0xffffff], [0, GOLD], [0.27, 0x9fe0ff]] as const) k.cyl(0.095, 0.095, 0.03, c, x, Y + 0.9, 0.36, { rx: Math.PI / 2 - 0.3 }, 14);
  const gl = new Kit(); gl.add(new THREE.SphereGeometry(0.62, 20, 8, Math.PI * 0.1, Math.PI * 0.8, 0.35, 1.2), 0xffffff, 0, Y + 0.72, 0.12, { sz: 0.8 }); made(gl, g, glassM);
  k.add(new THREE.TorusGeometry(0.6, 0.03, 6, 24, Math.PI), STEEL, 0, Y + 0.74, 0.14, { rx: -0.1 });
  // ---- wings: rounded tips, a painted end, a star, a groove line; ailerons hang on the back edge
  const span = bi ? 4.4 : 5.3, wing: [number, number][] = [[0, 1.3], [span - 1.2, 1.15], [span - 0.4, 0.95], [span, 0.5], [span - 0.1, 0.1], [span - 0.6, -0.12], [0, -0.35]];
  const ends: [number, number][] = [[span - 1.15, 1.18], [span - 0.4, 0.98], [span + 0.03, 0.5], [span - 0.08, 0.06], [span - 0.6, -0.15], [span - 1.15, -0.2]];
  const levels = bi ? [Y - 0.45, Y + 2.15] : [Y - 0.3];
  const wc = style === 'bee' ? CREAM : bi ? color : CREAM;
  for (const wy of levels) for (const s of [-1, 1]) {
    const up = wy > Y ? 0.03 : 0.07;
    k.add(plate(mir(wing, s), 0.2), wc, 0, wy, 0.05, { rz: s * up }); k.add(plate(mir(ends, s), 0.225), trim, 0, wy, 0.05, { rz: s * up });
    for (let i = 1; i < 6; i++) k.box(0.025, 0.225, 1.3, style === 'bee' ? INK : 0xb9b2a4, s * (i * (span - 1.2)) / 6 + s * 0.3, wy + Math.abs((i * (span - 1.2)) / 6) * up, 0.5);
  }
  if (bi) for (const s of [-1, 1]) { for (const z of [0.95, 0.05]) { rod(k, GOLD, [s * 3.3, Y - 0.25, z], [s * 3.3, Y + 2.22, z], 0.05); rod(k, GOLD, [s * 0.6, Y + 0.6, z + 0.35], [s * 0.75, Y + 2.15, z], 0.045); } rod(k, STEEL, [s * 0.8, Y - 0.35, 0.5], [s * 3.3, Y + 2.2, 0.5], 0.018); rod(k, STEEL, [s * 3.3, Y - 0.2, 0.5], [s * 0.8, Y + 2.15, 0.5], 0.018); }
  else for (const s of [-1, 1]) rod(k, STEEL, [s * 0.7, Y + 0.5, 0.4], [s * 2.7, Y - 0.05, 0.4], 0.03);
  // ---- the tail
  for (const s of [-1, 1]) k.add(plate(mir([[0, -2.3], [1.3, -2.65], [1.75, -2.95], [1.7, -3.2], [0, -3.25]], s), 0.13), wc, 0, Y + 0.15, 0);
  k.add(plate([[0, -2.2], [0.75, -2.8], [1.35, -3.05], [1.55, -3.35], [0, -3.4]], 0.13), color, 0, Y + 0.2, 0, { rz: Math.PI / 2 });
  k.add(plate([[0.62, -2.72], [1.0, -2.9], [1.0, -3.38], [0.62, -3.38]], 0.15), trim, 0, Y + 0.2, 0, { rz: Math.PI / 2 });
  // ---- legs with streamlined shoes over the wheels, a little tail wheel
  for (const s of [-1, 1]) { rod(k, STEEL, [s * 0.5, Y - 0.6, 0.9], [s * 1.15, 0.5, 1.0], 0.07); rod(k, STEEL, [s * 0.5, Y - 0.65, 0.2], [s * 1.15, 0.5, 0.95], 0.05); wheel(k, s * 1.15, 0.33, 1.0, 0.33, 0.2); k.ball(0.4, trim, s * 1.15, 0.52, 0.92, { sx: 0.5, sy: 0.7, sz: 1.35 }); }
  rod(k, STEEL, [0, Y - 0.35, -3.0], [0, 0.95, -3.3], 0.05); wheel(k, 0, 0.9, -3.35, 0.17, 0.1);
  if (style === 'bee') { for (const s of [-1, 1]) { rod(k, INK, [s * 0.2, Y + 0.95, 1.7], [s * 0.45, Y + 1.75, 2.0], 0.03); k.ball(0.1, GOLD, s * 0.45, Y + 1.8, 2.0); } k.cone(0.16, 0.6, INK, 0, Y, -4.1, { rx: -Math.PI / 2 }); }
  made(k, g);
  const li = new Kit(); li.ball(0.09, 0xff3b3b, -span, levels[0] + span * 0.07, 0.5); li.ball(0.09, 0x3bff6e, span, levels[0] + span * 0.07, 0.5); li.ball(0.08, 0xffffff, 0, Y + 1.75, -3.35); made(li, g, lightM);
  // ---- what moves
  const hinge = (x: number, y: number, z: number, rz = 0) => { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.z = rz; const i = new THREE.Group(); h.add(i); g.add(h); return i; };
  const slatW = span * 0.42, slat = (o: THREE.Object3D, w: number, d: number, c: number) => { const q = new Kit(); q.box(w, 0.12, d, c, 0, 0, -d / 2); q.box(w * 0.98, 0.125, 0.05, trim, 0, 0, -d + 0.06); made(q, o); };
  const wy = levels[levels.length - 1], up = bi ? 0.03 : 0.07, ax = span * 0.58;
  const ailL = hinge(ax, wy + ax * up, -0.2, up), ailR = hinge(-ax, wy + ax * up, -0.2, -up), elev = hinge(0, Y + 0.15, -3.25), rud = hinge(0, Y + 0.95, -3.4);
  slat(ailL, slatW, 0.42, wc); slat(ailR, slatW, 0.42, wc); slat(elev, 3.1, 0.42, wc);
  { const q = new Kit(); q.box(0.11, 1.25, 0.5, trim, 0, 0, -0.25); made(q, rud); }
  const prop = new THREE.Group(); prop.position.set(0, Y, 2.98); g.add(prop);
  { const q = new Kit(); q.cone(0.24, 0.55, trim, 0, 0, 0.2, { rx: Math.PI / 2 }, 20); q.cyl(0.24, 0.24, 0.12, STEEL, 0, 0, -0.1, { rx: Math.PI / 2 }, 20);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; q.add(new THREE.SphereGeometry(0.5, 12, 8), 0x5a4032, Math.sin(a) * 0.72, Math.cos(a) * 0.72, -0.05, { rz: -a, sx: 0.26, sy: 1.25, sz: 0.09 }); q.box(0.2, 0.16, 0.06, GOLD, Math.sin(a) * 1.22, Math.cos(a) * 1.22, -0.05, { rz: -a }); }
    made(q, prop); }
  const flames = [-1, 1].map((q) => flame(g, q * 0.8, Y - 0.62, 0.8, 0.2, 2.6));
  return { stats: SMALL_STATS, spin: [], flames, g, prop, seat: new THREE.Vector3(0, 1.85, -0.3), home: new THREE.Vector3(), homeYaw: 0, flying: false, name: 'Plane', flaps: { ailL, ailR, elev, rud } };
}

/** The Monster Air jet. */
export function makeJet(sign: (text: string, w: number, h: number, bg?: string, fg?: string) => THREE.Mesh) {
  const g = new THREE.Group(), k = new Kit(), WHITE = 0xc9c5bc, PINK = 0xff5ca8, BLUE = 0x3d7fe8, R = 2.1, Y = 3.6;
  const prof: [number, number][] = [[-20.2, 0.18], [-19.4, 0.55], [-17, 1.15], [-14.5, 1.68], [-12, 2.0], [-10, R], [11.5, R], [13.2, 2.0], [14.6, 1.72], [15.6, 1.3], [16.2, 0.8], [16.45, 0.0]];
  const rAt = (z: number) => { for (let i = 1; i < prof.length; i++) if (z <= prof[i][0]) { const [a, ra] = prof[i - 1], [b, rb] = prof[i]; return ra + ((rb - ra) * (z - a)) / (b - a); } return 0; };
  k.add(tube(prof, 40), WHITE, 0, Y, 0);
  // a pink belt along the side, a blue belly, thin lines where the panels meet
  const side = (z0: number, z1: number, a0: number, a1: number, off: number) => { const n = 16, pts: THREE.Vector2[] = []; for (let i = 0; i <= n; i++) { const z = z0 + ((z1 - z0) * i) / n; pts.push(new THREE.Vector2(rAt(z) + off, z)); } return new THREE.LatheGeometry(pts, 10, a0, a1 - a0).rotateX(Math.PI / 2); };
  // (angle 0 of the lathe points down once the body lies flat, a quarter turn is its left side)
  k.add(side(-17, 15, -0.75, 0.75, 0.04), BLUE, 0, Y, 0);
  for (const s of [-1, 1]) { const a = s * 1.18; k.add(side(-18.5, 15.6, Math.min(a - 0.13, a + 0.13), Math.max(a - 0.13, a + 0.13), 0.055), PINK, 0, Y, 0); k.add(side(-18.5, 15.4, a - s * 0.2 - 0.03, a - s * 0.2 + 0.03, 0.055), GOLD, 0, Y, 0); }
  for (const z of [-13, -9.4, -4.8, 4.6, 8, 11.4]) k.add(tube([[z, rAt(z) + 0.006], [z + 0.035, rAt(z + 0.035) + 0.006]], 40), 0xa9a499, 0, Y, 0);
  // windows: dark glass in a frame, some blinds half down
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) {
    const z = -10 + i * 1.5, x = s * (R - 0.05), y = Y + 0.52;
    if (s < 0 && Math.abs(z - 9) < 1.2) continue;
    k.cyl(0.4, 0.4, 0.1, STEEL, x, y, z, { rz: Math.PI / 2, sz: 0.85 }, 20); k.cyl(0.32, 0.32, 0.14, 0x263a66, x, y, z, { rz: Math.PI / 2, sz: 0.85 }, 20);
    if ((i * 7 + (s > 0 ? 3 : 0)) % 5 === 0) k.box(0.15, 0.26, 0.5, CREAM, x, y + 0.16, z);
    // a passenger with their nose against the glass
    else if (i % 2) { const c = [0xff7a59, 0xb388ff, 0x9be15d, 0xffc44d, 0x5ce1e6, 0xff8fab][(i + (s > 0 ? 2 : 0)) % 6]; k.ball(0.27, c, x + s * 0.03, y - 0.04, z, { sx: 0.4 }); for (const e of [-1, 1]) { k.ball(0.1, 0xffffff, x + s * 0.11, y + 0.05, z + e * 0.11, { sx: 0.5 }); k.ball(0.05, 0x1b1b2f, x + s * 0.155, y + 0.05, z + e * 0.11, { sx: 0.5 }); } }
  }
  // doors with a frame, a porthole and a handle; the pilot's windscreen
  for (const [s, z] of [[-1, 9], [1, 9], [-1, -11.6], [1, -11.6]]) { const x = s * (rAt(z) - 0.02); k.box(0.1, 2.3, 1.4, STEEL, x, Y - 0.15, z); k.box(0.14, 2.1, 1.2, GOLD, x, Y - 0.15, z); k.cyl(0.24, 0.24, 0.17, 0x263a66, x, Y + 0.45, z, { rz: Math.PI / 2 }, 16); k.box(0.2, 0.08, 0.32, INK, x, Y - 0.3, z + 0.35); }
  for (const [a, w] of [[-1.0, 0.36], [-0.5, 0.42], [0, 0.42], [0.5, 0.42], [1.0, 0.36]]) { k.add(side(13.5, 14.9, Math.PI + a * 0.9 - w / 2, Math.PI + a * 0.9 + w / 2, 0.03), 0x223054, 0, Y, 0); }
  // the face: big eyes in front of the windscreen, a wide smile, a round nose
  for (const s of [-1, 1]) eye(k, s * 0.85, Y + 1.05, 15.35, 0.58);
  k.add(new THREE.TorusGeometry(0.85, 0.08, 8, 28, Math.PI), INK, 0, Y - 0.2, 15.98, { rz: Math.PI, rx: 0.12 }); k.ball(0.34, PINK, 0, Y + 0.05, 16.45);
  for (const x of [-0.38, 0.38]) k.box(0.26, 0.24, 0.1, 0xfff6df, x, Y - 0.86, 16.0);
  // wings: swept back, a silver front edge, winglets, fairings under them
  for (const s of [-1, 1]) {
    k.add(plate(mir([[1.2, 3.2], [14.2, -3.6], [14.6, -4.6], [13.9, -5.1], [5.2, -2.6], [1.2, -2.6]], s), 0.42), WHITE, 0, 2.55, 0, { rz: s * 0.06 });
    k.add(plate(mir([[1.2, 3.35], [14.25, -3.45], [14.25, -3.8], [1.2, 2.85]], s), 0.46), STEEL, 0, 2.55, 0, { rz: s * 0.06 });
    k.add(plate(mir([[11.6, -2.35], [14.2, -3.65], [14.62, -4.6], [13.9, -5.12], [11.6, -4.45]], s), 0.44), PINK, 0, 2.555, 0, { rz: s * 0.06 });
    k.add(plate([[0, -3.7], [1.7, -5.2], [1.7, -5.9], [0, -5.0]], 0.2), PINK, s * 14.3, 3.4, 0, { rz: Math.PI / 2 - s * 0.2 });
    for (const x of [4.2, 7.4, 10.2]) k.ball(0.28, STEEL, s * x, 2.42 + x * 0.06, -2.6 - (x - 5) * 0.27, { sx: 0.7, sz: 3.4 });
    k.box(9.6, 0.02, 0.05, 0x8d887d, s * 8.6, 2.8 + 8.6 * 0.06, -2.05, { ry: s * 0.27, rz: s * 0.06 });
    // engines: a polished lip, a coloured shell, the hot end, and the arm that holds it
    const ex = s * 5.6;
    k.add(tube([[-2.0, 0.5], [-1.9, 0.62], [-0.6, 0.98], [0.9, 1.08], [1.7, 1.02]]), BLUE, ex, 1.55, 1.4); k.add(tube([[1.65, 1.03], [1.95, 0.98], [2.05, 0.88], [1.95, 0.8], [1.2, 0.8]]), STEEL, ex, 1.55, 1.4); k.add(tube([[0.2, 1.05], [0.55, 1.085], [0.6, 1.085]]), PINK, ex, 1.55, 1.4);
    k.cone(0.4, 1.2, DARKSTEEL, ex, 1.55, -0.95, { rx: -Math.PI / 2 }); k.cyl(0.8, 0.8, 0.04, INK, ex, 1.55, 2.55, { rx: Math.PI / 2 }, 24); k.box(0.22, 0.9, 2.6, WHITE, ex, 2.45, 0.7);
    // the tail's little wings
    k.add(plate(mir([[0.6, -14.0], [5.4, -17.0], [5.6, -17.8], [0.6, -16.9]], s), 0.26), WHITE, 0, Y + 0.7, 0, { rz: s * 0.08 }); k.add(plate(mir([[4.3, -16.3], [5.42, -17.0], [5.62, -17.82], [4.3, -17.6]], s), 0.28), PINK, 0, Y + 0.7, 0, { rz: s * 0.08 });
    // main wheels: two pairs on a leg
    rod(k, STEEL, [s * 2.2, 2.5, -1], [s * 2.2, 0.6, -1], 0.13); rod(k, DARKSTEEL, [s * 2.2, 1.0, -1], [s * 2.2, 2.4, 0.3], 0.07); for (const wx of [-0.3, 0.3]) for (const wz of [-1.6, -0.4]) wheel(k, s * 2.2 + wx, 0.5, wz, 0.5, 0.32); k.box(0.16, 0.16, 1.4, DARKSTEEL, s * 2.2, 0.5, -1);
  }
  rod(k, STEEL, [0, 2.0, 10.5], [0, 0.5, 10.5], 0.11); for (const x of [-0.25, 0.25]) wheel(k, x, 0.45, 10.5, 0.45, 0.26);
  // the tail fin with stripes and a monster eye on it
  k.add(plate([[1.2, -12.2], [6.4, -16.4], [6.7, -17.3], [6.5, -18.2], [1.0, -17.3]], 0.34), PINK, 0, Y, 0, { rz: Math.PI / 2 }); k.add(plate([[4.9, -15.15], [5.6, -15.75], [5.6, -17.95], [4.9, -17.85]], 0.36), GOLD, 0, Y, 0, { rz: Math.PI / 2 });
  for (const s of [-1, 1]) { k.cyl(0.85, 0.85, 0.05, 0xffffff, s * 0.19, Y + 3.3, -15.9, { rz: Math.PI / 2 }, 28); k.cyl(0.42, 0.42, 0.06, 0x12b5a6, s * 0.2, Y + 3.3, -15.7, { rz: Math.PI / 2 }, 24); k.cyl(0.2, 0.2, 0.07, INK, s * 0.21, Y + 3.3, -15.65, { rz: Math.PI / 2 }, 18); }
  k.box(0.06, 0.5, 0.35, STEEL, 0, Y + R + 0.2, 5); k.box(0.06, 0.4, 0.3, STEEL, 0, Y + R + 0.15, -3);
  cockpit(g, k, Y + R - 0.12, 10.2, 1.0); // the captain's bubble on top: here the child flies it
  made(k, g);
  const li = new Kit(); li.ball(0.16, 0xff3b3b, 14.4, 3.5, -4.0); li.ball(0.16, 0x3bff6e, -14.4, 3.5, -4.0); li.ball(0.15, 0xffffff, 0, Y, -20.3); li.ball(0.18, 0xff5050, 0, Y + R + 0.06, 1); made(li, g, lightM);
  // fans that turn
  const fans: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * 5.6, 1.55, 2.75); g.add(f); const q = new Kit(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; q.box(0.2, 0.62, 0.04, 0xc9d2de, Math.sin(a) * 0.45, Math.cos(a) * 0.45, 0, { rz: -a, ry: 0.5 }); } q.cone(0.2, 0.4, 0xffffff, 0, 0, 0.14, { rx: Math.PI / 2 }, 16); q.box(0.05, 0.16, 0.03, PINK, 0.08, 0, 0.2); made(q, f); fans.push(f); }
  for (const s of [-1, 1]) { const l = sign('MONSTER AIR', 8, 1.0, '#ff5ca8', '#ffffff'); l.position.set(s * (R * Math.cos(0.52) + 0.09), Y + 1.3, 1.2); l.rotation.set(0, s * Math.PI / 2, 0); l.rotateX(-0.62); g.add(l); }
  const flames = [-1, 1].map((s) => flame(g, s * 5.6, 1.55, -1.5, 0.6, 6));
  return { g, fans, flames, pilot: new THREE.Vector3(0, Y + R - 0.02, 10.0), seat: new THREE.Vector3(-(R - 0.9), 2.95, 6), door: new THREE.Vector3(-(R + 0.3), 2.45, 9) };
}
