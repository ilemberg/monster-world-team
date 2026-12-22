// The jets and the giants at the airport, all for the child to fly: Zapper (a needle-nosed speed
// jet), Comet (a sleek little jet), Humongo (a double-deck jumbo with four engines) and Gulp (a
// cargo plane that is really a whale). The child sits under a glass bubble on top.
import * as THREE from 'three';
import { Kit } from './kit';
import { made, tube, plate, mir, rod, wheel, eye, flame, glassM, lightM, INK, type Plane, type PlaneStats } from './planeModel';

const STEEL = 0xaeb7c6, DARK = 0x6b7283, GOLD = 0xffc928, GLASS = 0x263a66, CREAM = 0xa7a398, SEAT = 0x7a4a32, PI = Math.PI;
type P2 = [number, number][];
const radius = (prof: P2) => (z: number) => { for (let i = 1; i < prof.length; i++) if (z <= prof[i][0]) { const [a, ra] = prof[i - 1], [b, rb] = prof[i]; return ra + ((rb - ra) * (z - a)) / (b - a); } return 0; };
/** A painted patch that follows a round body: from z0 to z1, angles a0 to a1 (0 is down, PI is up). */
const skin = (rAt: (z: number) => number, z0: number, z1: number, a0: number, a1: number, off: number) => { const n = 14, p: THREE.Vector2[] = []; for (let i = 0; i <= n; i++) { const z = z0 + ((z1 - z0) * i) / n; p.push(new THREE.Vector2(rAt(z) + off, z)); } return new THREE.LatheGeometry(p, 12, a0, a1 - a0).rotateX(PI / 2); };

/** The pilot's place: a padded seat and a dashboard under a big clear bubble. */
export function cockpit(g: THREE.Group, k: Kit, y: number, z: number, r: number) {
  k.add(new THREE.TorusGeometry(r, 0.1, 8, 30), STEEL, 0, y, z, { rx: PI / 2, sy: 1.3 }); k.add(new THREE.CircleGeometry(r, 28), INK, 0, y + 0.01, z, { rx: -PI / 2, sy: 1.3 });
  k.box(0.74, 0.75, 0.16, SEAT, 0, y + 0.36, z - 0.55, { rx: -0.12 });
  k.box(1.0, 0.34, 0.12, 0x3a3550, 0, y + 0.2, z + 0.72, { rx: -0.35 }); for (const [x, c] of [[-0.3, 0xffffff], [0, GOLD], [0.3, 0x9fe0ff]] as const) k.cyl(0.1, 0.1, 0.04, c, x, y + 0.25, z + 0.65, { rx: PI / 2 - 0.35 }, 14);
  const gl = new Kit(); gl.add(new THREE.SphereGeometry(r, 26, 12, 0, PI * 2, 0, PI / 2), 0xffffff, 0, y, z, { sz: 1.3, sy: 1.75 / r }); made(gl, g, glassM);
}
/** Flaps on the wings and the tail that tilt as it turns: [x, y, z, width, depth, sweep]. */
export function flaps(g: THREE.Group, ail: number[], elev: number[], rud: number[], c: number, trim: number) {
  const make = (x: number, y: number, z: number, w: number, h: number, d: number, col: number, ry = 0, rz = 0) => { const o = new THREE.Group(), i = new THREE.Group(); o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.add(i); g.add(o); const q = new Kit(); q.box(w, h, d, col, 0, 0, -d / 2); made(q, i); return i; };
  const [ax, ay, az, aw, ad, sw, dih] = ail;
  return { ailL: make(ax, ay, az, aw, 0.14, ad, c, sw, dih), ailR: make(-ax, ay, az, aw, 0.14, ad, c, -sw, -dih), elev: make(0, elev[1], elev[2], elev[3], 0.12, elev[4], c), rud: make(0, rud[1], rud[2], 0.16, rud[3], rud[4], trim) };
}
export const lights = (g: THREE.Group, x: number, y: number, z: number, r: number, tail: [number, number]) => { const li = new Kit(); li.ball(r, 0xff3b3b, x, y, z); li.ball(r, 0x3bff6e, -x, y, z); li.ball(r, 0xffffff, 0, tail[0], tail[1]); made(li, g, lightM); };
export const base = (g: THREE.Group, name: string, seat: THREE.Vector3, stats: PlaneStats, f: Plane['flaps'], flames: THREE.Object3D[], spin: THREE.Object3D[] = []): Plane => ({ g, prop: new THREE.Object3D(), spin, flames, stats, seat, home: new THREE.Vector3(), homeYaw: 0, flying: false, name, flaps: f });
/** Fan blades in an engine's mouth. */
function fan(g: THREE.Group, x: number, y: number, z: number, r: number) { const f = new THREE.Group(); f.position.set(x, y, z); g.add(f); const q = new Kit(); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; q.box(r * 0.24, r * 0.76, 0.05, 0xc9d2de, Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.55, 0, { rz: -a, ry: 0.5 }); } q.cone(r * 0.26, r * 0.5, 0xffffff, 0, 0, r * 0.18, { rx: PI / 2 }); made(q, f); return f; }

/** Zapper: the fastest thing in the sky. */
export function makeZapper(): Plane {
  const g = new THREE.Group(), k = new Kit(), Y = 1.9, C = 0x5a4bd0, T = 0xffc928, B = 0x2a2440;
  const prof: P2 = [[-6.2, 0.72], [-4.5, 0.86], [-1, 0.95], [2, 0.88], [4, 0.68], [6, 0.38], [7.4, 0.12], [7.9, 0.02]], r = radius(prof);
  k.add(tube(prof, 30), C, 0, Y, 0, { sx: 1.25 }); k.add(tube([[6.6, r(6.6) + 0.02], [7.4, 0.14], [8.0, 0.0]], 20), T, 0, Y, 0, { sx: 1.25 });
  // delta wings with a golden front edge and a lightning bolt on each
  for (const s of [-1, 1]) {
    k.add(plate(mir([[0.8, 2.6], [1.6, 1.4], [5.6, -3.4], [5.7, -4.6], [4.9, -4.9], [0.8, -4.7]], s), 0.2), C, 0, Y - 0.1, 0);
    k.add(plate(mir([[0.8, 2.75], [1.65, 1.5], [5.65, -3.3], [5.65, -3.75], [1.5, 1.0], [0.8, 2.2]], s), 0.23), T, 0, Y - 0.1, 0);
    k.add(plate(mir([[2.5, -1.0], [3.5, -2.1], [3.1, -2.4], [4.1, -3.9], [2.6, -2.8], [3.0, -2.4]], s), 0.24), T, 0, Y - 0.09, 0);
    // tail fins leaning out, little wings at the nose
    k.add(plate([[0, -3.4], [2.1, -5.2], [2.1, -6.1], [0, -5.9]], 0.15), B, s * 1.0, Y + 0.45, 0, { rz: PI / 2 - s * 0.32 }); k.add(plate([[1.35, -4.5], [2.14, -5.15], [2.14, -6.13], [1.35, -6.05]], 0.17), T, s * 1.0, Y + 0.45, 0, { rz: PI / 2 - s * 0.32 });
    k.add(plate(mir([[0.5, 4.3], [1.9, 3.3], [1.9, 2.9], [0.5, 3.1]], s), 0.12), T, 0, Y + 0.12, 0);
    // air mouths and the two burners
    k.box(0.62, 0.85, 3.4, B, s * 1.12, Y - 0.1, 0.2, { ry: s * 0.03 }); k.box(0.5, 0.7, 0.06, INK, s * 1.12, Y - 0.1, 1.92); k.box(0.68, 0.08, 0.14, STEEL, s * 1.12, Y + 0.34, 1.88);
    k.add(tube([[-6.9, 0.36], [-6.7, 0.46], [-5.6, 0.52], [-5, 0.5]], 22), DARK, s * 0.52, Y, 0); k.cyl(0.35, 0.35, 0.05, 0xff8a3c, s * 0.52, Y, -6.72, { rx: PI / 2 }, 20);
    eye(k, s * 0.42, Y + 0.42, 4.75, 0.27);
    rod(k, STEEL, [s * 1.0, Y - 0.6, -1.6], [s * 1.35, 0.4, -1.7], 0.08); wheel(k, s * 1.38, 0.36, -1.7, 0.36, 0.22);
  }
  // a zigzag grin under the nose
  for (let i = -3; i <= 3; i++) k.cone(0.1, 0.2, 0xfff6df, i * 0.13, Y - r(5.4 - Math.abs(i) * 0.12) + 0.05, 5.4 - Math.abs(i) * 0.16, { rx: PI });
  rod(k, STEEL, [0, Y - 0.5, 4.0], [0, 0.4, 4.2], 0.07); wheel(k, 0, 0.32, 4.2, 0.32, 0.2);
  cockpit(g, k, Y + 0.72, 1.3, 0.72); k.ball(0.62, C, 0, Y + 0.7, -0.4, { sz: 2.6, sy: 0.75 });
  made(k, g); lights(g, 5.65, Y - 0.05, -4.2, 0.09, [Y + 0.9, -6.1]);
  const f = flaps(g, [3.1, Y - 0.1, -4.75, 2.6, 0.5, 0, 0], [0, Y + 0.02, -5.3, 1.4, 0.4], [0, Y + 0.8, -5.9, 0.01, 0.01], C, T);
  return base(g, 'Zapper', new THREE.Vector3(0, Y + 0.82, 1.15), { cruise: 46, turbo: 118, accel: 20, lift: 30, turn: 1.6, cam: 11, tall: 5.2, out: 4, nose: 7, tail: 6, wide: 1.8, tip: [5.6, Y - 0.1, -4.4] }, f, [-1, 1].map((s) => flame(g, s * 0.52, Y, -6.8, 0.42, 5)));
}

/** Comet: a small shiny jet with its engines at the back. */
export function makeComet(): Plane {
  const g = new THREE.Group(), k = new Kit(), Y = 2.05, C = 0xa9b3be, T = 0xff5a4d, B = 0x15a7a0;
  const prof: P2 = [[-7.8, 0.1], [-6.6, 0.45], [-4.6, 0.85], [-2.6, 1.02], [3.4, 1.02], [5.2, 0.86], [6.5, 0.55], [7.2, 0.24], [7.45, 0.0]], r = radius(prof);
  k.add(tube(prof, 32), C, 0, Y, 0); k.add(skin(r, -7.4, 7.1, -0.85, 0.85, 0.02), B, 0, Y, 0);
  for (const s of [-1, 1]) {
    k.add(skin(r, -7.2, 7, Math.min(s * 0.98, s * 1.2), Math.max(s * 0.98, s * 1.2), 0.03), T, 0, Y, 0);
    for (let i = 0; i < 5; i++) { const z = 1.4 - i * 1.05; k.cyl(0.3, 0.3, 0.1, STEEL, s * 0.97, Y + 0.3, z, { rz: PI / 2 }, 18); k.cyl(0.23, 0.23, 0.14, GLASS, s * 0.97, Y + 0.3, z, { rz: PI / 2 }, 18); }
    k.add(plate(mir([[0.7, 1.4], [6.9, -1.6], [7.1, -2.2], [6.6, -2.6], [0.7, -1.2]], s), 0.22), C, 0, Y - 0.62, 0, { rz: s * 0.05 }); k.add(plate(mir([[5.6, -0.95], [6.95, -1.58], [7.13, -2.2], [6.6, -2.63], [5.6, -2.35]], s), 0.25), T, 0, Y - 0.62, 0, { rz: s * 0.05 });
    k.add(plate([[0, -1.7], [1.1, -2.6], [1.1, -3.1], [0, -2.6]], 0.12), T, s * 6.95, Y - 0.28, 0, { rz: PI / 2 - s * 0.2 });
    // engines on the back, an arm to hold each
    k.add(tube([[-6.0, 0.3], [-5.8, 0.4], [-4.8, 0.52], [-3.6, 0.56], [-3.2, 0.52], [-3.15, 0.42]], 24), T, s * 1.5, Y + 0.55, 0); k.add(tube([[-3.3, 0.53], [-3.05, 0.52], [-3.0, 0.45], [-3.3, 0.41]], 24), STEEL, s * 1.5, Y + 0.55, 0); k.box(0.7, 0.14, 1.6, C, s * 1.05, Y + 0.5, -4.4); k.cyl(0.4, 0.4, 0.04, INK, s * 1.5, Y + 0.55, -3.45, { rx: PI / 2 }, 20);
    eye(k, s * 0.4, Y + 0.72, 5.35, 0.32); rod(k, STEEL, [s * 1.2, Y - 0.6, -0.6], [s * 1.3, 0.4, -0.7], 0.08); wheel(k, s * 1.3, 0.36, -0.7, 0.36, 0.22);
    k.add(plate(mir([[0, -6.5], [2.5, -7.5], [2.5, -8.0], [0, -7.7]], s), 0.13), T, 0, Y + 2.75, 0);
  }
  k.add(plate([[0.4, -4.6], [2.85, -6.6], [2.85, -7.7], [0.2, -7.0]], 0.2), B, 0, Y, 0, { rz: PI / 2 });
  k.add(new THREE.TorusGeometry(0.4, 0.045, 8, 22, PI), INK, 0, Y - 0.05, 6.88, { rz: PI, rx: 0.4 }); k.ball(0.17, T, 0, Y + 0.05, 7.42);
  rod(k, STEEL, [0, Y - 0.7, 4.6], [0, 0.35, 4.7], 0.07); wheel(k, 0, 0.3, 4.7, 0.3, 0.2);
  cockpit(g, k, Y + 0.86, 3.1, 0.76); made(k, g); lights(g, 7.0, Y - 0.2, -2.0, 0.09, [Y + 2.85, -8.0]);
  const spin = [-1, 1].map((s) => fan(g, s * 1.5, Y + 0.55, -3.3, 0.42));
  const f = flaps(g, [4.4, Y - 0.4, -2.0, 2.3, 0.4, 0.2, 0.05], [0, Y + 2.75, -7.85, 4.2, 0.35], [0, Y + 1.6, -7.35, 1.8, 0.4], C, T);
  return base(g, 'Comet', new THREE.Vector3(0, Y + 0.96, 2.95), { cruise: 38, turbo: 92, accel: 14, lift: 28, turn: 1.4, cam: 12, tall: 5.4, out: 4, nose: 7, tail: 7, wide: 1.6, tip: [7.0, Y - 0.2, -2.0] }, f, [-1, 1].map((s) => flame(g, s * 1.5, Y + 0.55, -5.9, 0.34, 4)), spin);
}

const FACES = [0xff7a59, 0xb388ff, 0x9be15d, 0xffc44d, 0x5ce1e6, 0xff8fab];
/** Round windows down a side, with monsters looking out of some of them. */
function windows(k: Kit, x: (z: number) => number, y: number, z0: number, n: number, gap: number, s: number) {
  for (let i = 0; i < n; i++) {
    const z = z0 + i * gap, X = s * x(z); k.cyl(0.46, 0.46, 0.12, STEEL, X, y, z, { rz: PI / 2 }, 16); k.cyl(0.37, 0.37, 0.17, GLASS, X, y, z, { rz: PI / 2 }, 16);
    if ((i * 5 + (s > 0 ? 2 : 0)) % 3 !== 0) { k.ball(0.3, FACES[(i * 7 + (s > 0 ? 3 : 0)) % 6], X + s * 0.05, y - 0.05, z, { sx: 0.4 }); for (const e of [-1, 1]) { k.ball(0.11, 0xffffff, X + s * 0.14, y + 0.05, z + e * 0.12, { sx: 0.5 }); k.ball(0.055, INK, X + s * 0.19, y + 0.05, z + e * 0.12, { sx: 0.5 }); } }
  }
}

/** Humongo: two decks, four engines, fifty metres of plane. */
export function makeHumongo(sign: (t: string, w: number, h: number, bg?: string, fg?: string) => THREE.Mesh): Plane {
  const g = new THREE.Group(), k = new Kit(), Y = 5.6, C = CREAM, T = 0x2f7de0, B = 0xff8a3c;
  const prof: P2 = [[-27, 0.25], [-25.5, 0.8], [-22, 1.7], [-17, 2.7], [-12, 3.2], [15, 3.2], [18.5, 3.0], [21, 2.5], [22.8, 1.75], [24, 0.9], [24.4, 0.0]], r = radius(prof);
  k.add(tube(prof, 44), C, 0, Y, 0); k.add(skin(r, -25, 23.4, -0.95, 0.95, 0.04), T, 0, Y, 0);
  const hp: P2 = [[-6, 0.1], [-3, 1.5], [1, 2.35], [14, 2.35], [17.5, 1.95], [19.6, 1.1], [20.4, 0.1]], hr = radius(hp); k.add(tube(hp, 34), C, 0, Y + 1.75, 0);
  for (const s of [-1, 1]) {
    k.add(skin(r, -25.5, 23, Math.min(s * 1.0, s * 1.14), Math.max(s * 1.0, s * 1.14), 0.05), B, 0, Y, 0); k.add(skin(r, -25.5, 22.8, Math.min(s * 1.2, s * 1.25), Math.max(s * 1.2, s * 1.25), 0.05), GOLD, 0, Y, 0);
    windows(k, (z) => r(z) * 0.985 - 0.05, Y + 0.45, -15.5, 21, 1.6, s); windows(k, (z) => Math.sqrt(Math.max(0, hr(z) ** 2 - 1.05 ** 2)) - 0.03, Y + 2.8, 1.6, 9, 1.6, s);
    for (const z of [19.3, -17.6]) { const X = s * (r(z) - 0.05); k.box(0.12, 2.7, 1.6, STEEL, X, Y - 0.2, z); k.box(0.18, 2.45, 1.35, B, X, Y - 0.2, z); }
    // wings, winglets, two engines on each
    k.add(plate(mir([[2, 7.5], [24, -7.2], [24.8, -8.8], [23.8, -9.6], [9.5, -4.2], [2, -4.2]], s), 0.7), C, 0, Y - 1.8, 0, { rz: s * 0.07 }); k.add(plate(mir([[2, 7.75], [24.1, -7.0], [24.1, -7.7], [2, 6.9]], s), 0.75), STEEL, 0, Y - 1.8, 0, { rz: s * 0.07 });
    k.add(plate(mir([[20.4, -4.75], [24.05, -7.22], [24.83, -8.8], [23.8, -9.63], [20.4, -8.35]], s), 0.74), T, 0, Y - 1.79, 0, { rz: s * 0.07 }); k.add(plate([[0, -7.4], [2.9, -10], [2.9, -11.2], [0, -9.5]], 0.3), B, s * 24.3, Y - 0.2, 0, { rz: PI / 2 - s * 0.2 });
    for (const [ex, ez] of [[8.2, 4.6], [15.6, 0.0]]) {
      const ey = Y - 3.1 + ex * 0.07, X = s * ex;
      k.add(tube([[-2.7, 0.7], [-2.5, 0.9], [-0.8, 1.35], [1.2, 1.5], [2.3, 1.42]], 30), B, X, ey, ez); k.add(tube([[2.25, 1.43], [2.65, 1.36], [2.75, 1.22], [2.6, 1.1], [1.6, 1.1]], 30), STEEL, X, ey, ez); k.add(tube([[0.2, 1.46], [0.75, 1.5], [0.8, 1.5]], 30), T, X, ey, ez);
      k.cone(0.55, 1.6, DARK, X, ey, ez - 3.0, { rx: -PI / 2 }); k.cyl(1.1, 1.1, 0.05, INK, X, ey, ez + 1.9, { rx: PI / 2 }, 26); k.box(0.3, 1.3, 3.6, C, X, ey + 1.5, ez - 0.7);
    }
    k.add(plate(mir([[0.8, -19], [8.6, -23.6], [8.9, -24.9], [0.8, -23.4]], s), 0.4), C, 0, Y + 0.9, 0, { rz: s * 0.08 }); k.add(plate(mir([[6.8, -22.5], [8.65, -23.6], [8.93, -24.92], [6.8, -24.5]], s), 0.43), B, 0, Y + 0.9, 0, { rz: s * 0.08 });
    for (const z of [-3.4, 1.2]) { rod(k, STEEL, [s * 3.2, Y - 2, z], [s * 3.2, 0.8, z], 0.2); for (const wx of [-0.42, 0.42]) for (const wz of [-0.85, 0.85]) wheel(k, s * 3.2 + wx, 0.7, z + wz, 0.7, 0.42); k.box(0.24, 0.24, 2, DARK, s * 3.2, 0.7, z); }
    eye(k, s * 1.35, Y + 1.7, 22.3, 0.95);
  }
  rod(k, STEEL, [0, Y - 2.4, 17], [0, 0.7, 17], 0.18); for (const x of [-0.4, 0.4]) wheel(k, x, 0.65, 17, 0.65, 0.36);
  k.add(plate([[2, -16.5], [10.4, -23.2], [10.8, -24.4], [10.4, -25.9], [1.4, -24.4]], 0.5), T, 0, Y, 0, { rz: PI / 2 }); k.add(plate([[8.2, -21.45], [9.3, -22.3], [9.3, -25.65], [8.2, -25.45]], 0.54), GOLD, 0, Y, 0, { rz: PI / 2 });
  // the face: a grin with big teeth and a round nose
  k.add(new THREE.TorusGeometry(1.35, 0.12, 8, 32, PI), INK, 0, Y - 0.35, 23.45, { rz: PI, rx: 0.2 }); for (const x of [-0.62, 0, 0.62]) k.box(0.46, 0.42, 0.14, 0xfff6df, x, Y - 1.42 + Math.abs(x) * 0.2, 23.4); k.ball(0.52, B, 0, Y + 0.1, 24.35);
  cockpit(g, k, Y + 3.95, 13.2, 1.0); made(k, g); lights(g, 24.3, Y + 0.1, -8.2, 0.2, [Y, -27.1]);
  const spin: THREE.Object3D[] = [], fl: THREE.Object3D[] = []; for (const s of [-1, 1]) for (const [ex, ez] of [[8.2, 4.6], [15.6, 0]]) { const ey = Y - 3.1 + ex * 0.07; spin.push(fan(g, s * ex, ey, ez + 2.1, 1.1)); fl.push(flame(g, s * ex, ey, ez - 2.8, 0.85, 8)); }
  for (const s of [-1, 1]) { const l = sign('HUMONGO AIR', 11, 1.4, '#e8e4da', '#2f7de0'); l.position.set(s * 3.02, Y + 1.72, -7); l.rotation.set(0, s * PI / 2, 0); l.rotateX(-0.5); g.add(l); }
  const f = flaps(g, [15.4, Y - 0.72, -6.4, 7, 0.9, 0.36, 0.07], [0, Y + 1.2, -24.2, 7, 0.7], [0, Y + 6, -25.2, 6.5, 1.0], C, B);
  return base(g, 'Humongo', new THREE.Vector3(0, Y + 4.05, 13), { cruise: 36, turbo: 78, accel: 8, lift: 30, turn: 0.75, cam: 40, tall: 12.5, out: 6.5, nose: 23, tail: 24, wide: 3.2, tip: [24.3, Y, -8.4] }, f, fl, spin);
}

/** Gulp: the cargo whale, with its wings on top and four propellers. */
export function makeGulp(): Plane {
  const g = new THREE.Group(), k = new Kit(), Y = 4.7, C = 0x2b6fb0, L = 0xc9d8e4, T = 0xff6fa3;
  const prof: P2 = [[-21, 0.3], [-18, 0.95], [-13, 2.0], [-8, 3.1], [-3, 3.75], [6, 3.95], [11, 3.8], [14.5, 3.2], [16.6, 2.2], [17.8, 1.0], [18.1, 0.0]], r = radius(prof);
  k.add(tube(prof, 44), C, 0, Y, 0); k.add(skin(r, -18, 17.4, -1.05, 1.05, 0.05), L, 0, Y, 0);
  for (let i = -5; i <= 5; i++) k.add(skin(r, -6, 16.6, i * 0.16 - 0.012, i * 0.16 + 0.012, 0.075), 0x8aa3b8, 0, Y, 0);
  for (let i = 0; i < 9; i++) { const a = PI + (((i * 37) % 11) / 11 - 0.5) * 2.2, z = -11 + i * 2.6; k.ball(0.55 + (i % 3) * 0.2, 0x5b9bd6, Math.sin(a) * r(z) * 0.985, Y - Math.cos(a) * r(z) * 0.985, z, { sx: 0.55, sy: 0.55, sz: 1 }); }
  for (const s of [-1, 1]) {
    // the long whale smile, a rosy cheek, a sleepy eye
    k.add(skin(r, 3.2, 17.6, Math.min(s * 1.05, s * 1.12), Math.max(s * 1.05, s * 1.12), 0.09), INK, 0, Y, 0); k.ball(0.62, T, s * 3.55, Y - 0.6, 4.2, { sx: 0.3 }); eye(k, s * 2.35, Y + 1.75, 14.2, 0.85); k.add(new THREE.SphereGeometry(0.9, 18, 8, 0, PI * 2, 0, 1.1), C, s * 2.36, Y + 1.8, 14.25, { sz: 0.85 });
    windows(k, (z) => r(z) * 0.985 - 0.05, Y + 0.7, -4.5, 6, 1.7, s);
    // high wings with a pink edge, engines hung under them
    k.add(plate(mir([[0, 4.2], [19, 1.2], [20.4, 0.2], [20.2, -1.2], [0, -2.4]], s), 0.7), C, 0, Y + 3.75, 0, { rz: -s * 0.03 }); k.add(plate(mir([[16.6, 1.62], [19.05, 1.24], [20.45, 0.2], [20.23, -1.25], [16.6, -1.5]], s), 0.74), T, 0, Y + 3.76, 0, { rz: -s * 0.03 });
    for (const ex of [6.6, 12.6]) { const X = s * ex, ey = Y + 3.2; k.add(tube([[-3, 0.2], [-1.5, 0.75], [1, 0.95], [4.2, 0.95], [5.0, 0.7]], 24), L, X, ey, 0); k.add(tube([[3.6, 0.96], [3.9, 0.98], [4.0, 0.97]], 24), T, X, ey, 0); k.box(0.5, 0.35, 0.06, INK, X, ey - 0.55, 4.6); }
    // flippers with the wheels under them, and the tail flukes
    k.add(plate(mir([[3.2, 1.6], [6.2, -1.0], [6.2, -2.4], [3.2, -1.6]], s), 0.45), C, 0, Y - 2.2, 0, { rz: -s * 0.28 });
    k.ball(1.0, C, s * 3.3, 1.7, -0.8, { sy: 0.75, sz: 2.4 }); for (const z of [-2.2, -0.4, 1.2]) wheel(k, s * 3.4, 0.7, z, 0.7, 0.5);
    k.add(plate(mir([[0, -16.4], [3.4, -19.0], [8.2, -21.6], [8.6, -23.0], [4.6, -22.2], [0, -20.6]], s), 0.5), C, 0, Y + 0.6, 0, { rz: s * 0.1 }); k.add(plate(mir([[6.2, -20.5], [8.25, -21.6], [8.65, -23.05], [6.2, -22.55]], s), 0.54), T, 0, Y + 0.6, 0, { rz: s * 0.1 });
  }
  k.add(plate([[2, -12.5], [6.6, -17.4], [6.8, -19.4], [0.6, -19.2]], 0.45), C, 0, Y, 0, { rz: PI / 2 }); k.add(plate([[5.2, -15.9], [6.62, -17.4], [6.83, -19.42], [5.2, -19.35]], 0.49), T, 0, Y, 0, { rz: PI / 2 });
  // the blow hole's spout, stiff and shiny
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; rod(k, 0x9fdcf5, [0, Y + 3.7, -4.4], [Math.sin(a) * 0.5, Y + 5.0, -4.4 + Math.cos(a) * 0.5], 0.12); k.ball(0.28, 0x9fdcf5, Math.sin(a) * 0.75, Y + 5.0, -4.4 + Math.cos(a) * 0.75); }
  rod(k, STEEL, [0, Y - 3, 11.5], [0, 0.7, 11.5], 0.2); for (const x of [-0.4, 0.4]) wheel(k, x, 0.65, 11.5, 0.65, 0.4);
  cockpit(g, k, Y + 3.62, 9.6, 1.0); made(k, g); lights(g, 20.3, Y + 3.3, -0.5, 0.18, [Y + 0.6, -21]);
  const spin: THREE.Object3D[] = [], fl: THREE.Object3D[] = [];
  for (const s of [-1, 1]) for (const ex of [6.6, 12.6]) { const p = new THREE.Group(), q = new Kit(); p.position.set(s * ex, Y + 3.2, 5.15); g.add(p); q.cone(0.5, 1.1, T, 0, 0, 0.45, { rx: PI / 2 }, 18); for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2; q.box(0.36, 2.0, 0.1, 0x3a3550, Math.sin(a) * 1.2, Math.cos(a) * 1.2, 0, { rz: -a, ry: 0.35 }); q.box(0.37, 0.34, 0.11, GOLD, Math.sin(a) * 2.05, Math.cos(a) * 2.05, 0, { rz: -a, ry: 0.35 }); } made(q, p); spin.push(p); fl.push(flame(g, s * ex, Y + 3.2, -2.8, 0.6, 6)); }
  const f = flaps(g, [15, Y + 3.35, -1.9, 6, 0.8, 0, -0.03], [0, Y + 0.7, -20.6, 5, 0.7], [0, Y + 3.8, -19.3, 4.6, 0.9], C, T);
  return base(g, 'Gulp', new THREE.Vector3(0, Y + 3.72, 9.4), { cruise: 32, turbo: 66, accel: 8, lift: 26, turn: 0.85, cam: 34, tall: 11.5, out: 7, nose: 17, tail: 18, wide: 3.9, tip: [20.2, Y + 3.2, -0.6] }, f, fl, spin);
}

/** A chubby island hopper full of monsters on holiday: they look out of every window. The child does not fly this one. */
export function makeHopper(color: number, trim: number, crowd: number[]): { g: THREE.Group; props: THREE.Object3D[]; door: THREE.Vector3; hatch: THREE.Group } {
  const g = new THREE.Group(), k = new Kit(), Y = 2.75;
  const prof: P2 = [[-9.4, 0.2], [-8.4, 0.62], [-6, 1.12], [-3.4, 1.62], [-1, 1.85], [3, 1.88], [5, 1.7], [6.6, 1.2], [7.5, 0.6], [7.8, 0]], r = radius(prof);
  k.add(tube(prof, 34), color, 0, Y, 0); k.add(skin(r, -8.2, 7.4, -1.0, 1.0, 0.04), CREAM, 0, Y, 0);
  // a tropical shirt pattern: big flowers all over the back
  for (let i = 0; i < 14; i++) { const z = -7.4 + (i % 7) * 1.0, a = PI + (i % 2 ? 1 : -1) * (0.35 + ((i * 5) % 7) * 0.17), R = r(z); for (let j = 0; j < 5; j++) { const q = (j / 5) * PI * 2; k.ball(0.17, trim, Math.sin(a) * R + Math.cos(q) * 0.2 * Math.cos(a), Y - Math.cos(a) * R + Math.sin(q) * 0.02, z + Math.sin(q) * 0.2, { sx: 0.8, sy: 0.35 }); } k.ball(0.12, GOLD, Math.sin(a) * (R + 0.03), Y - Math.cos(a) * (R + 0.03), z, { sy: 0.6 }); }
  for (const s of [-1, 1]) {
    // six round windows with a face in each
    for (let i = 0; i < 6; i++) {
      const z = 4.0 - i * 1.32; if (s < 0 && i === 1) continue; const X = s * (r(z) * 0.965), c = crowd[(i * 2 + (s > 0 ? 1 : 0)) % crowd.length];
      k.add(new THREE.TorusGeometry(0.44, 0.09, 8, 22), GOLD, X, Y + 0.42, z, { ry: PI / 2 }).cyl(0.42, 0.42, 0.05, GLASS, X - s * 0.01, Y + 0.42, z, { rz: PI / 2 }, 20).ball(0.33, c, X - s * 0.02, Y + 0.34, z, { sx: 0.5 });
      const n = 1 + ((i + (s > 0 ? 1 : 0)) % 2); for (let e = 0; e < n; e++) { const ez = z + (n === 1 ? 0 : (e - 0.5) * 0.28); k.ball(n === 1 ? 0.15 : 0.11, 0xffffff, X + s * 0.13, Y + 0.44, ez, { sx: 0.5 }).ball(0.06, INK, X + s * 0.2, Y + 0.44, ez, { sx: 0.5 }); } k.ball(0.09, INK, X + s * 0.135, Y + 0.24, z, { sx: 0.3, sy: 0.5, sz: 1.5 });
    }
    // high wings with round tips, one propeller engine each
    k.add(plate(mir([[0, 3.2], [8.2, 2.3], [9.4, 1.5], [9.3, 0.4], [8, 0], [0, -0.4]], s), 0.42), color, 0, Y + 1.78, 0, { rz: s * 0.03 }); k.add(plate(mir([[7.4, 2.44], [8.25, 2.34], [9.46, 1.52], [9.36, 0.36], [7.4, -0.06]], s), 0.46), trim, 0, Y + 1.79, 0, { rz: s * 0.03 });
    k.add(tube([[-1.6, 0.18], [-0.4, 0.6], [2.2, 0.72], [3.4, 0.66], [3.7, 0.4]], 22), CREAM, s * 4.2, Y + 1.66, 0.6); k.add(tube([[3.2, 0.68], [3.4, 0.7], [3.55, 0.66]], 22), trim, s * 4.2, Y + 1.66, 0.6);
    eye(k, s * 0.72, Y + 1.0, 6.05, 0.5); k.ball(0.28, 0xff8fb0, s * 0.95, Y - 0.12, 6.35, { sz: 0.5 });
    k.add(plate(mir([[0, -7.2], [3.5, -8.4], [3.6, -9.4], [0, -9.2]], s), 0.24), trim, 0, Y + 2.75, 0);
    k.ball(0.55, color, s * 1.75, 1.2, -0.4, { sz: 1.7 }); wheel(k, s * 1.85, 0.55, -0.4, 0.55, 0.36);
  }
  k.add(plate([[0.2, -5.4], [2.6, -7.4], [2.9, -9.3], [0.2, -9.1]], 0.3), color, 0, Y, 0, { rz: PI / 2 });
  for (let i = 0; i <= 12; i++) { const a = -0.95 + (i / 12) * 1.9, z = 7.15; k.ball(0.075, INK, Math.sin(a) * r(z) * 1.05, Y - 0.05 - Math.cos(a) * r(z) * 0.8, z + 0.05); }
  rod(k, STEEL, [0, Y - 1, 5.2], [0, 0.5, 5.3], 0.1); wheel(k, 0, 0.45, 5.3, 0.45, 0.3);
  made(k, g); lights(g, 9.3, Y + 2.1, 1, 0.14, [Y + 2.9, -9.4]);
  // the door is a stair that folds down on the side
  const door = new THREE.Vector3(-1.75, Y - 0.6, 2.68), hatch = new THREE.Group(); hatch.position.set(-1.72, Y - 0.75, 2.68); g.add(hatch); { const q = new Kit(); q.box(0.12, 2.0, 1.0, color, 0, 1.0, 0); for (let i = 0; i < 6; i++) q.box(0.26, 0.08, 0.9, GOLD, 0.12, 0.25 + i * 0.3, 0); made(q, hatch); }
  const props = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 4.2, Y + 1.66, 4.35); g.add(p); const q = new Kit(); q.cone(0.32, 0.6, trim, 0, 0, 0.15, { rx: PI / 2 }, 18); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; q.box(0.26, 1.5, 0.06, INK, -Math.sin(a) * 0.85, Math.cos(a) * 0.85, 0, { rz: a, ry: 0.3 }).box(0.27, 0.25, 0.07, GOLD, -Math.sin(a) * 1.5, Math.cos(a) * 1.5, 0, { rz: a, ry: 0.3 }); } made(q, p); return p; });
  return { g, props, door, hatch };
}
