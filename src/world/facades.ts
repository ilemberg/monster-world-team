// Real depth on every building: window surrounds with sills, balconies, shutters, flower
// boxes, air conditioners, fire escapes, corner stones, brackets under the roof, drain
// pipes, awnings and door lamps, and roof gardens, solar panels and vents up top. Now and
// then a neighbour looks out of a window. Everything is instanced per city block, and
// blocks far from the camera hide their small parts, so it stays quick to draw.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SMALL } from '../engine/cull';
// @ts-ignore preview code is plain JS
import { roofKind, special } from './v2/city.js';

interface F { x0: number; z0: number; x1: number; z1: number; w: number; d: number; H: number; gf: number; fh: number; floors: number; nS: number; nF: number; style: 'deco' | 'brick' | 'eye' | 'glass' | 'stucco'; color: number; win: number[]; street: boolean; shop: boolean }

const NEAR = 85;             // small parts show within this many metres
const FAR = 650;             // what stands on the roofs shows within this many
const FACE: [number, number, number][] = [[1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2], [0, 1, 0], [0, -1, Math.PI]];

/** a part of a kit: white takes the building's trim colour, anything else keeps its own */
function part(g: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const n = g.index ? g.toNonIndexed() : g;
  n.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
  const c = new THREE.Color(color), k = n.attributes.position.count, a = new Float32Array(k * 3);
  for (let i = 0; i < k; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv');
  return n;
}
const B = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const Sp = (r: number, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
const Cy = (a: number, b: number, h: number, s = 8) => new THREE.CylinderGeometry(a, b, h, s);
const Co = (r: number, h: number, s = 7) => new THREE.ConeGeometry(r, h, s);
const kit = (...p: THREE.BufferGeometry[]) => mergeGeometries(p)!;

export function buildFacades(scene: THREE.Scene, list: F[], buildings: any[]) {
  const doors = buildings.map((o) => ({ x: o.door[0] + o.nx * 0.25, z: o.door[1] + o.nz * 0.25 }));
  let seed = 9173; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const W = 0xffffff, IRON = 0x2f3546, LEAF = 0x4fae6a, POT = 0xc96a43;

  // ---------- the kits, each facing +z with the wall at z = 0 ----------
  const flowers = (n: number, w: number, y: number, z: number) => {
    const o: THREE.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * w; o.push(part(Sp(0.13, 6, 4), i % 2 ? LEAF : 0x3b9657, x, y, z)); o.push(part(Sp(0.075, 6, 4), [0xff5d73, 0xffd23f, 0xff8fc7, 0xffffff][i % 4], x + 0.03, y + 0.13, z + 0.07)); }
    return o;
  };
  const eyebrow = () => { // a thick lid over an eye-shaped window, 1 wide
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.54, 0, 0.06), new THREE.Vector3(0, 0.72, 0.16), new THREE.Vector3(0.54, 0, 0.06));
    const u = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.5, -0.02, 0.05), new THREE.Vector3(0, -0.62, 0.1), new THREE.Vector3(0.5, -0.02, 0.05));
    return kit(part(new THREE.TubeGeometry(c, 10, 0.055, 5), W), part(new THREE.TubeGeometry(u, 10, 0.03, 4), W), ...[-0.3, 0, 0.3].map((x) => part(Co(0.03, 0.14, 5), 0x23263a, x, 0.35 - Math.abs(x) * 0.35, 0.17, 0.9, 0, -x)));
  };
  const railing = (w: number, h: number, y: number, z: number) => { const o = [part(B(w, 0.07, 0.07), IRON, 0, y + h, z)]; const n = Math.round(w / 0.28); for (let i = 0; i <= n; i++) o.push(part(B(0.035, h, 0.035), IRON, (i / n - 0.5) * w, y + h / 2, z)); return o; };
  const K: Record<string, { g: THREE.BufferGeometry; near: boolean; shadow?: boolean }> = {
    // window surrounds are 1 wide and 1 tall around the middle of the window; they stretch to fit
    frame: { near: true, g: kit(part(B(1.16, 0.07, 0.3), W, 0, -0.54, 0.15), part(B(1.2, 0.09, 0.24), W, 0, 0.55, 0.12), part(B(1.26, 0.035, 0.32), W, 0, 0.61, 0.16), part(B(0.055, 1.02, 0.15), W, -0.53, 0, 0.075), part(B(0.055, 1.02, 0.15), W, 0.53, 0, 0.075), part(B(0.05, 0.1, 0.16), W, -0.45, -0.62, 0.08), part(B(0.05, 0.1, 0.16), W, 0.45, -0.62, 0.08)) },
    arch: { near: true, g: kit(part(B(1.24, 0.07, 0.3), W, 0, -0.54, 0.15), part(new THREE.TorusGeometry(0.55, 0.07, 4, 10, Math.PI), W, 0, 0.24, 0.07), part(B(0.07, 0.78, 0.14), W, -0.55, -0.13, 0.07), part(B(0.07, 0.78, 0.14), W, 0.55, -0.13, 0.07), part(B(0.16, 0.2, 0.24), W, 0, 0.82, 0.1)) },
    lid: { near: true, g: eyebrow() },
    fin: { near: true, g: kit(part(B(0.1, 1, 0.28), W, 0, 0, 0.14)) },
    ledge: { near: true, g: kit(part(B(1, 0.14, 0.2), W, 0, 0, 0.1)) },
    shutters: { near: true, g: kit(...[-1, 1].flatMap((s) => [part(B(0.3, 1, 0.07), W, s * 0.72, 0, 0.06), ...[0, 1, 2, 3, 4].map((k) => part(B(0.24, 0.05, 0.04), 0xd8d8d8, s * 0.72, -0.36 + k * 0.18, 0.11))])) },
    // these keep their real size, in metres
    flowerbox: { near: true, g: kit(part(B(1.7, 0.26, 0.34), POT, 0, 0, 0.36), ...flowers(9, 1.5, 0.2, 0.38)) },
    aircon: { near: true, g: kit(part(B(0.85, 0.55, 0.5), 0xdfe3ea, 0, 0, 0.36), part(Cy(0.2, 0.2, 0.03, 12), 0x4a5164, -0.12, 0, 0.62, Math.PI / 2), part(B(0.12, 0.34, 0.02), 0x9aa2b2, 0.3, 0, 0.62), part(B(0.05, 0.3, 0.45), IRON, -0.32, -0.36, 0.25), part(B(0.05, 0.3, 0.45), IRON, 0.32, -0.36, 0.25)) },
    balcony: { near: true, shadow: true, g: kit(part(B(2.8, 0.16, 1.25), W, 0, 0, 0.62), part(B(0.14, 0.4, 0.8), W, -1.1, -0.24, 0.4), part(B(0.14, 0.4, 0.8), W, 1.1, -0.24, 0.4), ...railing(2.7, 0.95, 0.08, 1.19), part(B(0.06, 0.07, 1.2), IRON, -1.35, 1.03, 0.6), part(B(0.06, 0.07, 1.2), IRON, 1.35, 1.03, 0.6), ...[-1.35, 1.35].flatMap((x) => [0.2, 0.5, 0.8].map((z) => part(B(0.035, 0.95, 0.035), IRON, x, 0.55, z))), part(Cy(0.17, 0.13, 0.28), POT, 1.02, 0.22, 0.85), part(Sp(0.26), LEAF, 1.02, 0.55, 0.85), part(Cy(0.17, 0.17, 0.04, 10), 0xffd23f, -0.85, 0.5, 0.75), part(Cy(0.02, 0.02, 0.45, 5), IRON, -0.85, 0.28, 0.75)) },
    neighbor: { near: true, g: kit(part(Sp(0.5, 12, 9), W, 0, 0, 0.12), ...[-1, 1].flatMap((s) => [part(Co(0.11, 0.32), 0xfff1d0, s * 0.27, 0.52, 0.1, 0, 0, -s * 0.35), part(Sp(0.16, 8, 6), 0xffffff, s * 0.18, 0.12, 0.52), part(Sp(0.075, 6, 5), 0x15162e, s * 0.17, 0.12, 0.66), part(Sp(0.15, 7, 5), W, s * 0.48, -0.42, 0.42)]), part(new THREE.TorusGeometry(0.16, 0.03, 4, 8, Math.PI), 0x15162e, 0, -0.12, 0.58, 0, 0, Math.PI)) },
    quoin: { near: true, g: kit(part(B(0.62, 0.42, 0.62), W), part(B(0.46, 0.42, 0.46), W, 0, 0.45, 0)) },
    bracket: { near: true, g: kit(part(B(0.24, 0.5, 0.42), W, 0, 0, 0.2), part(B(0.2, 0.22, 0.24), W, 0, -0.34, 0.11)) },
    pipe: { near: true, g: kit(part(Cy(0.09, 0.09, 1, 7), W, 0, 0, 0.16)) },
    clamp: { near: true, g: kit(part(B(0.3, 0.1, 0.3), IRON, 0, 0, 0.12)) },
    escape: { near: true, shadow: true, g: kit(part(B(3.4, 0.08, 1.15), IRON, 0, 0, 0.6), ...railing(3.4, 0.9, 0.04, 1.15), part(B(0.05, 0.05, 1.1), IRON, -1.7, 0.94, 0.6), part(B(0.05, 0.05, 1.1), IRON, 1.7, 0.94, 0.6), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => part(B(0.32, 0.05, 0.5), IRON, -1.2 + k * 0.26, 0.2 + k * 0.33, 0.62)), part(B(4.15, 0.07, 0.05), IRON, 0.02, 1.7, 0.36, 0, 0, 0.9), part(B(4.15, 0.07, 0.05), IRON, 0.02, 1.7, 0.88, 0, 0, 0.9)) },
    pilaster: { near: true, shadow: true, g: kit(part(B(0.42, 3.5, 0.3), W, 0, 1.75, 0.1), part(B(0.62, 0.5, 0.42), W, 0, 0.25, 0.14), part(B(0.6, 0.18, 0.42), W, 0, 3.42, 0.14), part(B(0.7, 0.14, 0.5), W, 0, 3.58, 0.16), part(Sp(0.14, 8, 6), 0xffd98a, 0, 3.05, 0.3)) },
    awning: { near: true, shadow: true, g: (() => { const o: THREE.BufferGeometry[] = []; for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 0.5; o.push(part(B(0.5, 0.06, 1.45), i % 2 ? 0xffffff : 0xfff8ea, x, 0, 0.68, 0.42)); if (i % 2 === 0) { const s = o[o.length - 1]; const c = s.attributes.color as THREE.BufferAttribute; for (let k = 0; k < c.count; k++) c.setXYZ(k, 1, 1, 1); } o.push(part(Cy(0.25, 0.25, 0.05, 10), i % 2 ? 0xffffff : W, x, -0.36, 1.33, Math.PI / 2)); } return kit(...o); })() },
    stripe: { near: true, g: (() => { const o: THREE.BufferGeometry[] = []; for (let i = 0; i < 4; i++) { o.push(part(B(0.5, 0.08, 1.47), W, (i * 2 - 3.5) * 0.5, 0.01, 0.68, 0.42)); o.push(part(Cy(0.26, 0.26, 0.07, 10), W, (i * 2 - 3.5) * 0.5, -0.36, 1.34, Math.PI / 2)); } return kit(...o); })() },
    doorway: { near: true, shadow: true, g: kit(part(B(0.3, 3.2, 0.42), W, -1.22, 1.6, 0.2), part(B(0.3, 3.2, 0.42), W, 1.22, 1.6, 0.2), part(B(3.0, 0.34, 0.6), W, 0, 3.32, 0.28), part(B(3.3, 0.14, 0.8), W, 0, 3.54, 0.34), part(Co(0.16, 0.34), 0xfff1d0, -1.3, 3.8, 0.35), part(Co(0.16, 0.34), 0xfff1d0, 1.3, 3.8, 0.35), ...[-1, 1].flatMap((s) => [part(Sp(0.17, 9, 7), 0xffe3a0, s * 1.22, 2.45, 0.58), part(B(0.08, 0.1, 0.3), IRON, s * 1.22, 2.45, 0.42), part(Cy(0.36, 0.27, 0.6, 10), POT, s * 1.62, 0.3, 0.75), part(Sp(0.42, 10, 7), LEAF, s * 1.62, 0.9, 0.75), part(Sp(0.3, 9, 7), 0x3b9657, s * 1.62, 1.35, 0.75)])) },
    // roofs
    solar: { near: false, g: kit(part(B(2.0, 0.06, 1.2), 0x24407a, 0, 0.62, 0, 0.5), part(B(2.08, 0.04, 1.28), 0xc9d2e0, 0, 0.58, -0.01, 0.5), part(B(0.06, 0.95, 0.06), 0x8a93a6, -0.8, 0.45, -0.45), part(B(0.06, 0.95, 0.06), 0x8a93a6, 0.8, 0.45, -0.45), part(B(0.02, 0.07, 1.2), 0x9fc3ff, 0, 0.63, 0, 0.5)) },
    vent: { near: false, g: kit(part(Cy(0.26, 0.26, 1.0, 9), 0xb9c0cc, 0, 0.5, 0), part(Sp(0.42, 9, 6), 0xd4dae4, 0, 1.12, 0), part(Cy(0.44, 0.44, 0.1, 9), 0x8a93a6, 0, 0.95, 0)) },
    garden: { near: false, g: kit(part(B(3.4, 0.45, 1.5), 0x8a5a36, 0, 0.22, 0), part(B(3.2, 0.06, 1.3), 0x4a3324, 0, 0.45, 0), ...[-1.3, -0.65, 0, 0.65, 1.3].flatMap((x, i) => [part(Sp(0.38 + (i % 2) * 0.12, 8, 6), i % 2 ? LEAF : 0x6cc26a, x, 0.72, (i % 2) * 0.3 - 0.15), part(Sp(0.12, 6, 5), [0xff5d73, 0xffd23f, 0xff8fc7, 0xffffff, 0x9f7bff][i], x + 0.1, 1.05 + (i % 2) * 0.1, 0.1)])) },
    skylight: { near: false, g: kit(part(B(2.4, 0.4, 2.0), 0xe8e4da, 0, 0.2, 0), part(B(2.1, 0.06, 1.05), 0x6fb4e0, 0, 0.62, 0.48, 0.45), part(B(2.1, 0.06, 1.05), 0x5a9ccc, 0, 0.62, -0.48, -0.45)) },
    dish: { near: false, g: kit(part(Cy(0.07, 0.07, 1.2, 6), IRON, 0, 0.6, 0), part(new THREE.SphereGeometry(0.75, 12, 5, 0, Math.PI * 2, 0, 0.95), 0xf2f4f8, 0, 1.0, 0.5, -0.9), part(Sp(0.09, 6, 5), 0xff5d73, 0, 1.75, 0.62)) },
    hut: { near: false, shadow: true, g: kit(part(B(3, 2.5, 2.6), W, 0, 1.25, 0), part(B(3.4, 0.2, 3.0), 0x5d6374, 0, 2.6, 0), part(B(0.95, 1.9, 0.08), 0x5a4a6a, -0.5, 0.95, 1.31), part(Sp(0.1, 6, 5), 0xffe3a0, 0.35, 2.0, 1.36)) },
    chairs: { near: false, g: kit(...[-1, 1].flatMap((s) => [part(B(0.7, 0.12, 1.5), s < 0 ? 0xff8fc7 : 0x7fd8ff, s * 0.9, 0.35, 0.1), part(B(0.7, 0.12, 0.8), s < 0 ? 0xff8fc7 : 0x7fd8ff, s * 0.9, 0.62, -0.95, -0.9)]), part(Cy(0.04, 0.04, 2.3, 6), W, 0, 1.15, -0.3), part(Co(1.5, 0.6, 8), 0xffd23f, 0, 2.4, -0.3)) },
    parapet: { near: false, g: kit(part(B(1, 0.55, 0.28), W, 0, 0.27, 0), part(B(1, 0.12, 0.42), W, 0, 0.6, 0)) },
  };

  // ---------- place them, collected per block ----------
  type Put = { m: THREE.Matrix4; c: THREE.Color };
  const blocks = new Map<string, { x: number; z: number; put: Record<string, Put[]> }>();
  const white = new THREE.Color(W), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const ACC = [0xff5d73, 0x2ec4b6, 0xffb347, 0x7a5cff, 0x3d8bff, 0x58c86a], NEIGH = [0xff8a4a, 0x58c86a, 0x9f7bff, 0xff7eb6, 0x3fc4e8, 0xffd23f];
  for (const f of list) {
    const cx = (f.x0 + f.x1) / 2, cz = (f.z0 + f.z1) / 2, bk = `${Math.floor(cx / 44)},${Math.floor(cz / 44)}`;
    let blk = blocks.get(bk); if (!blk) blocks.set(bk, blk = { x: cx, z: cz, put: {} });
    const base = new THREE.Color(f.color), trim = base.clone().lerp(white, 0.62), dark = base.clone().multiplyScalar(0.62), acc = new THREE.Color(ACC[(R() * 6) | 0]);
    const put = (k: string, x: number, y: number, z: number, ry: number, c: THREE.Color = white, sx = 1, sy = 1, sz = 1) => { (blk!.put[k] ??= []).push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, ry), new THREE.Vector3(sx, sy, sz)), c }); };
    const clear = !!roofKind(cx, cz); // the child walks on this roof
    const own = special(cx, cz), ownDoor = own && buildings.find((b) => b.own === own); // this front is drawn by fronts.ts
    const lived = f.style === 'brick' || f.style === 'stucco' || f.style === 'deco';
    const escape = f.style === 'brick' && f.H > 9 && f.H < 45 ? (R() * 4) | 0 : -1;
    FACE.forEach(([fx, fz, ry], side) => {
      const len = fx ? f.d : f.w, half = fx ? f.w / 2 : f.d / 2, n = fx ? f.nS : f.nF, tx = Math.cos(ry), tz = -Math.sin(ry), bay = len / n;
      const on = (k: string, u: number, y: number, c?: THREE.Color, sx = 1, sy = 1, sz = 1, out = 0) => (own && y < own.h && ownDoor.face === side && k !== 'pipe' ? undefined : put(k, cx + fx * (half + out) + tx * u, y, cz + fz * (half + out) + tz * u, ry, c, sx, sy, sz));
      const ww = (f.win[2] - f.win[0]) * bay, wh = (f.win[3] - f.win[1]) * f.fh, mid = (1 - (f.win[1] + f.win[3]) / 2) * f.fh;
      const midBay = Math.floor(n / 2), balconies = lived && f.style !== 'brick' && R() < 0.75;
      for (let k = 0; k < f.floors; k++) for (let i = 0; i < n; i++) {
        const u = (i + 0.5 - n / 2) * bay, y = f.gf + k * f.fh + mid;
        if (f.style === 'glass') { on('fin', u - bay / 2, f.gf + (k + 0.5) * f.fh, trim, 1, f.fh, 1); if (i === n - 1) on('fin', u + bay / 2, f.gf + (k + 0.5) * f.fh, trim, 1, f.fh, 1); continue; }
        if (f.style === 'eye') { on('lid', u, y, k % 2 ? trim : dark, ww, wh * 1.35, 1.6); continue; }
        on(f.style === 'brick' ? 'arch' : 'frame', u, y, trim, ww, wh, 1);
        if (escape === side && i === midBay) { if (k < f.floors - 1) on('escape', u, y - wh / 2 - 0.35, white, 1, f.fh / 3.5, 1); continue; }
        const r = R(), sill = y - wh / 2;
        if (balconies && i % 2 === (k + side) % 2 && k > 0) on('balcony', u, sill - 0.35, trim, Math.min(1.15, (bay - 0.3) / 2.8), 1, 1);
        else if (r < 0.2) on('flowerbox', u, sill - 0.02, white, Math.min(1.1, ww / 1.75), 1, 1);
        else if (r < 0.27) on('aircon', u, sill + 0.24);
        else if (r < 0.31 && k < 7) on('neighbor', u, sill + 0.3, new THREE.Color(NEIGH[(R() * 6) | 0]));
        if (f.style === 'stucco') on('shutters', u, y, acc, ww, wh, 1);
      }
      // a ledge between floors, brackets under the roof edge
      if (f.style !== 'glass') for (let k = 1; k < f.floors; k += f.style === 'deco' ? 1 : 3) on('ledge', 0, f.gf + k * f.fh, trim, len + 0.4, 1, 1);
      { const nb = Math.max(3, Math.round(len / 1.5)); for (let i = 0; i <= nb; i++) on('bracket', (i / nb - 0.5) * (len - 0.4), f.H - 0.42, trim); }
      // the edge wall round the roof (roofs to walk on have their own railing)
      if (!clear) { put('parapet', cx + fx * (half - 0.25), f.H + 1.1, cz + fz * (half - 0.25), ry, trim, len - 0.1, 1, 1); }
      // drain pipe down one corner
      if (lived) { const u = len / 2 - 0.55, h = f.H - 0.6; on('pipe', u, h / 2, dark, 1, h, 1); for (let y = 2; y < h; y += 4) on('clamp', u, y); }
      // street level: pillars between the shop windows, awnings, a proper doorway
      if (f.street) {
        const np = Math.max(1, Math.round(len / 5));
        const hasDoor = doors.some((d) => Math.abs(d.x - (cx + fx * half)) < 1.2 && Math.abs(d.z - (cz + fz * half)) < 1.2);
        for (let i = 0; i <= np; i++) { const u = (i / np - 0.5) * (len - 0.5); if (hasDoor && Math.abs(u) < 5.4) continue; on('pilaster', u, 0, trim, 1, 1, 1, -0.2); }
        if (!f.shop) for (let i = 0; i < np; i++) { const u = ((i + 0.5) / np - 0.5) * (len - 0.5); if ((hasDoor && Math.abs(u) < 7) || (i + side) % 2) continue; on('awning', u, 3.65, white, 1, 1, 1, -0.2); on('stripe', u, 3.65, acc, 1, 1, 1, -0.2); }
        if (hasDoor) on('doorway', 0, 0, trim, 1, 1, 1, -0.25);
      }
    });
    // big corner stones
    if (f.style === 'brick' || f.style === 'stucco') for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = f.gf + 0.6; y < f.H - 1.2; y += 0.95) put('quoin', cx + sx * (f.w / 2 - 0.2), y, cz + sz * (f.d / 2 - 0.2), 0, trim);
    // the roof
    if (!clear && f.w > 8) {
      const ty = f.H + 1.16, kinds = f.H > 62 ? ['vent', 'dish'] : ['solar', 'solar', 'vent', 'garden', 'garden', 'skylight', 'dish', 'chairs', 'vent'];
      const nx = Math.floor((f.w - 3) / 4.4), nz = Math.floor((f.d - 3) / 4.4);
      let hut = f.H < 62;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (R() < 0.42) continue;
        const x = cx + (i + 0.5 - nx / 2) * 4.4, z = cz + (j + 0.5 - nz / 2) * 4.4;
        if (hut) { put('hut', x, ty, z, ((R() * 4) | 0) * Math.PI / 2, trim); hut = false; continue; }
        const k = kinds[(R() * kinds.length) | 0]; put(k, x, ty, z, k === 'solar' ? 0 : ((R() * 4) | 0) * Math.PI / 2);
      }
    }
  }

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }), MIRRORED = new Set(['ledge', 'balcony', 'awning', 'parapet', 'hut']);
  const near: { x: number; z: number; g: THREE.Group; big: THREE.Group }[] = [];
  const all = new THREE.Group(); all.name = 'facades'; scene.add(all);
  for (const b of blocks.values()) {
    const small = new THREE.Group(), big = new THREE.Group(); all.add(small, big);
    for (const [k, puts] of Object.entries(b.put)) {
      const im = new THREE.InstancedMesh(K[k].g, material, puts.length);
      puts.forEach((p, i) => { im.setMatrixAt(i, p.m); im.setColorAt(i, p.c); });
      im.castShadow = !!K[k].shadow && k !== 'pilaster'; im.receiveShadow = true; im.matrixAutoUpdate = false; im.computeBoundingSphere();
      if (!MIRRORED.has(k)) im.layers.set(SMALL); // too fine for the rippling water
      (K[k].near ? small : big).add(im);
    }
    near.push({ x: b.x, z: b.z, g: small, big });
  }
  /** Small parts only near the camera; from high up they would be specks anyway. The roofs' things go too when the city is a picture on the horizon. */
  const update = (cam: THREE.Vector3) => { const up = Math.max(0, cam.y - 40); for (const n of near) { const d = Math.hypot(n.x - cam.x, n.z - cam.z, up); n.g.visible = d < NEAR; n.big.visible = d < FAR; } };
  return { update, near };
}
