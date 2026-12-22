// Grand fronts for the special buildings (museums and other places with rooms of their own):
// each one covers the lower part of its building's street side with stone, columns, banners and
// something big to spot from far away. Listed in SPECIAL in v2/city.js. One or two draw calls each.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { Kit, signTex } from './kit';
import { shine } from './park/ride';

type World = InstanceType<R['World']>;
interface B { own: { kind: string; name: string; h: number }; door: [number, number]; nx: number; nz: number; ry: number; x0: number; x1: number; z0: number; z1: number }
const INK = 0x1d1a2a;

export function buildFronts(scene: THREE.Scene, S: { nightMats: [THREE.Material, number][] }, buildings: B[], RAPIER: R, world: World) {
  let t = 0; const steps: ((t: number, dt: number) => void)[] = [], groups: { g: THREE.Group; box: THREE.Box3 }[] = [];
  const lights: { x: number; y: number; z: number; c: number }[] = [];
  for (const b of buildings) if (b.own && FRONT[b.own.kind]) {
    const g = new THREE.Group(), W = b.nx ? b.z1 - b.z0 : b.x1 - b.x0; g.position.set(b.door[0] + b.nx * 0.25, 0, b.door[1] + b.nz * 0.25); g.rotation.y = b.ry; g.updateMatrixWorld(true); scene.add(g);
    const k = new Kit(), at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld);
    FRONT[b.own.kind]({ g, k, W, h: b.own.h, steps, light: (x, y, z, c) => { const p = at(x, y, z); lights.push({ x: p.x, y: p.y, z: p.z, c }); },
      solid: (x, y, z, hx, hy, hz) => { const p = at(x, y, z); world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(p.x, p.y, p.z).setRotation({ x: 0, y: Math.sin(b.ry / 2), z: 0, w: Math.cos(b.ry / 2) })); },
      sign: (text, bg, fg, w, h, x, y, z) => { const t = signTex(text, bg, fg, Math.round(w * 96), Math.round(h * 96)), m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: 0.6 }); S.nightMats.push([m, 1.3]); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); g.add(p); } });
    shine(k.mesh(g, { roughness: 0.7 }), 0.32);
    g.traverse((o) => { o.userData.noCollide = true; });
    groups.push({ g, box: new THREE.Box3().setFromObject(g) });
  }
  return { groups, lights, update: (dt: number, eye: THREE.Vector3) => { t += dt; for (const q of groups) q.g.visible = q.box.distanceToPoint(eye) < 230; for (const f of steps) f(t, dt); } };
}

interface Tools { g: THREE.Group; k: Kit; W: number; h: number; steps: ((t: number, dt: number) => void)[]; light(x: number, y: number, z: number, c: number): void; solid(x: number, y: number, z: number, hx: number, hy: number, hz: number): void; sign(text: string, bg: string, fg: string, w: number, h: number, x: number, y: number, z: number): void }
/** the skin on the wall, with a hole for the door */
function skin(k: Kit, W: number, h: number, c: number, dw = 1.9, dh = 3.6) { const s = (W / 2 - dw) / 2; for (const e of [-1, 1]) k.box(s * 2, h, 0.6, c, e * (dw + s), h / 2, 0.05); k.box(dw * 2, h - dh, 0.6, c, 0, dh + (h - dh) / 2, 0.05); }
const eye = (k: Kit, x: number, y: number, z: number, r: number, iris: number) => k.ball(r, 0xe8e4d6, x, y, z, { sz: 0.6 }).ball(r * 0.6, iris, x, y, z + r * 0.36, { sz: 0.5 }).ball(r * 0.3, INK, x, y, z + r * 0.62, { sz: 0.4 });

const FRONT: Record<string, (T: Tools) => void> = {
  // sandstone, columns, a pointed gable, and a T. rex who has broken through the wall over the door
  nature({ g, k, W, h, steps, light, solid, sign }) {
    const S1 = 0xd2bf94, S2 = 0xe0d0aa, S3 = 0xa8926a, w = W - 0.6; skin(k, w, 11.4, S1);
    k.box(w + 0.4, 0.5, 1.6, S3, 0, 10.0, 0.7).box(w + 0.1, 1.5, 1.2, S2, 0, 10.9, 0.55).box(w + 0.6, 0.4, 1.8, S3, 0, 11.8, 0.8);
    const tri = new THREE.Shape(); tri.moveTo(-w / 2 - 0.2, 0); tri.lineTo(w / 2 + 0.2, 0); tri.lineTo(0, 4.4); tri.closePath(); k.add(new THREE.ExtrudeGeometry(tri, { depth: 1.2, bevelEnabled: false }), S2, 0, 12.0, -0.1); const L = Math.hypot(w / 2 + 0.3, 4.4), a = Math.atan2(4.4, w / 2 + 0.3); for (const s of [-1, 1]) k.box(L + 0.4, 0.5, 1.9, S3, s * (w / 4 + 0.1), 14.35, 0.8, { rz: -s * a });
    // the gable: a sun of bones with an ammonite in the middle
    for (let i = 0; i < 9; i++) { const q = (i / 8) * Math.PI; k.cyl(0.08, 0.13, 1.1, 0xf0e4c4, Math.cos(q) * 1.9, 13.0 + Math.sin(q) * 1.7, 1.2, { rz: q - Math.PI / 2 }, 6); } for (let i = 0; i < 26; i++) { const q = i * 0.42, r = 0.12 + i * 0.043; k.ball(0.12 + i * 0.011, i % 2 ? 0xb8653a : 0xc97a48, Math.cos(q) * r, 13.3 + Math.sin(q) * r, 1.2, { sz: 0.7 }); }
    // eight columns
    for (let i = 0; i < 8; i++) { const x = (i - 3.5) * (w - 2.4) / 7; if (Math.abs(x) < 1.8) continue; k.cyl(0.5, 0.6, 8.4, S2, x, 5.1, 1.0, {}, 14).box(1.5, 0.5, 1.5, S3, x, 0.25, 1.0).cyl(0.68, 0.72, 0.4, S2, x, 0.7, 1.0, {}, 14).box(1.4, 0.5, 1.4, S3, x, 9.5, 1.0).cyl(0.7, 0.52, 0.35, S2, x, 9.1, 1.0, {}, 14); for (let j = 0; j < 9; j++) { const q = (j / 9) * Math.PI - Math.PI * 0.02; k.cyl(0.05, 0.06, 8.2, S1, x + Math.cos(q) * 0.55, 5.0, 1.0 + Math.sin(q) * 0.55, {}, 4); } solid(x, 3, 1.0, 0.6, 3, 0.6); }
    // tall windows with warm light, and banners between the columns
    for (let i = 0; i < 7; i++) { const x = (i - 3) * (w - 2.4) / 7; if (i === 3) continue; k.box(1.7, 5.2, 0.12, 0x7fb4cf, x, 4.4, 0.38).box(0.12, 5.2, 0.2, S3, x, 4.4, 0.42).box(1.9, 0.18, 0.26, S3, x, 1.8, 0.42).box(1.9, 0.2, 0.26, S3, x, 7.0, 0.42).box(1.7, 0.1, 0.2, S3, x, 4.8, 0.42); }
    for (const [x, c, d] of [[-7.4, 0x2f7d5b, 0], [7.4, 0xb8483a, 1]] as const) { k.box(2.5, 5.2, 0.12, c, x, 6.2, 1.72).cyl(0.07, 0.07, 2.9, 0xc9a24a, x, 8.9, 1.72, { rz: Math.PI / 2 }).box(2.5, 0.25, 0.14, 0xe0b84a, x, 3.75, 1.72); if (d) { for (const s of [-1, 1]) k.ball(0.62, 0xf0c04a, x + s * 0.55, 6.8, 1.8, { sz: 0.1, sy: 1.2, rz: s * -0.4 }).ball(0.42, 0xe8743a, x + s * 0.45, 5.7, 1.8, { sz: 0.1, rz: s * 0.4 }); k.ball(0.14, INK, x, 6.3, 1.86, { sy: 5.5, sz: 0.6 }); } else k.ball(0.75, 0xe9dcb4, x - 0.1, 5.4, 1.8, { sz: 0.1, sy: 0.7 }).cyl(0.16, 0.22, 1.7, 0xe9dcb4, x + 0.5, 6.4, 1.8, { rz: -0.25, sz: 0.4 }, 8).ball(0.34, 0xe9dcb4, x + 0.85, 7.3, 1.8, { sz: 0.2, sy: 0.7 }).box(0.22, 0.8, 0.1, 0xe9dcb4, x - 0.45, 4.7, 1.8).box(0.22, 0.8, 0.1, 0xe9dcb4, x + 0.2, 4.7, 1.8).cone(0.22, 1.1, 0xe9dcb4, x - 0.95, 5.6, 1.8, { rz: 1.2, sz: 0.3 }, 8); }
    sign('NATURAL HISTORY MUSEUM', '#e0d0aa', '#4a3a22', 17, 1.25, 0, 10.92, 1.17);
    // the door: a stone arch made of two giant tusks
    for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(2.35, 0.26, 9, 18, Math.PI * 0.56), 0xefe6cc, s * 0.32, 2.1, 1.2, { ry: s > 0 ? 0 : Math.PI, rz: -0.18 }); k.box(0.5, 0.7, 0.6, S3, -2.05, 0.35, 1.2).box(0.5, 0.7, 0.6, S3, 2.05, 0.35, 1.2);
    // T. rex says hello from a hole in the wall
    const hd = new THREE.Group(); hd.position.set(0, 6.6, 0.4); g.add(hd); const q = new Kit(), G1 = 0x5f8f4a, G2 = 0x86b05c; k.add(new THREE.CircleGeometry(1.9, 11), 0x2a2030, 0, 6.6, 0.37); for (let i = 0; i < 13; i++) { const r = (i / 13) * Math.PI * 2; k.box(0.8, 0.6, 0.5, i % 2 ? S3 : S1, Math.cos(r) * 1.95, 6.6 + Math.sin(r) * 1.95, 0.5, { rz: r + (i % 3) * 0.4 }); }
    q.cyl(1.0, 1.35, 1.6, G1, 0, -0.1, 0.4, { rx: 1.4 }, 14).ball(1.12, G1, 0, 0.35, 1.4, { sz: 1.1, sy: 0.85 }).box(1.35, 0.62, 1.5, G2, 0, 0.2, 2.3).ball(0.66, G2, 0, 0.25, 3.0, { sy: 0.65 }); for (const s of [-1, 1]) { eye(q, s * 0.68, 0.98, 1.75, 0.34, 0xf0a020); q.ball(0.09, INK, s * 0.26, 0.5, 3.52); for (let i = 0; i < 7; i++) q.cone(0.1, 0.36, 0xf3ecd6, s * 0.58, -0.22, 1.75 + i * 0.24, { rx: Math.PI }, 6); for (let i = 0; i < 3; i++) q.cone(0.07, 0.24, 0xf3ecd6, s * (1.25 + i * 0.2), -1.55, 0.9, { rx: 2.6 }, 5); q.cyl(0.2, 0.24, 0.9, G1, s * 1.4, -1.35, 0.5, { rx: 1.2 }, 8); } for (let i = 0; i < 4; i++) q.cone(0.17, 0.45, 0xe8843a, 0, 1.3 - i * 0.06, 1.4 - i * 0.45, { rx: -0.3 }, 5); shine(q.mesh(hd), 0.4);
    const jaw = new THREE.Group(); jaw.position.set(0, -0.15, 1.2); hd.add(jaw); const j = new Kit().box(1.2, 0.3, 1.85, G1, 0, -0.2, 0.95).ball(0.58, G1, 0, -0.2, 1.8, { sy: 0.32 }).box(0.8, 0.1, 1.5, 0xd8606e, 0, -0.02, 1.0); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) j.cone(0.08, 0.28, 0xf3ecd6, s * 0.5, 0.06, 0.6 + i * 0.24, {}, 6); shine(j.mesh(jaw), 0.4);
    steps.push((t) => { if (!g.visible) return; const u = t % 13, r = u < 2 ? Math.sin(u / 2 * Math.PI) : 0; hd.rotation.y = Math.sin(t * 0.45) * 0.3 * (1 - r); hd.rotation.x = Math.sin(t * 0.8) * 0.05 - r * 0.2; jaw.rotation.x = 0.08 + Math.max(0, Math.sin(t * 1.7)) * 0.06 + r * 0.65; });
    // lamps and flower tubs by the door
    for (const s of [-1, 1]) { k.cyl(0.42, 0.32, 0.7, 0x8a5c40, s * 3.1, 0.35, 1.6).ball(0.55, 0x4f9a4c, s * 3.1, 0.95, 1.6).ball(0.12, 0xe8587a, s * 3.0, 1.35, 1.9).ball(0.12, 0xf0c04a, s * 3.35, 1.2, 1.95).ball(0.3, 0xffd9a0, s * 2.75, 3.9, 0.95); light(s * 2.75, 3.9, 1.3, 0xffc873); light(s * 9.5, 8, 2.2, 0xffd9a0); } light(0, 8.8, 3.2, 0x9be07a); void h;
  },
  // a wild one: a rainbow gate, a giant eye that follows nothing in particular, turning gears and glowing jars
  wonders({ g, k, W, h, steps, light, solid, sign }) {
    const w = W - 0.6, P1 = 0x4b3f9e, P2 = 0x6a5acd, GOLD = 0xd9a93a, RB = [0xe0484f, 0xe88a34, 0xe8c840, 0x55b862, 0x3f8fd8, 0x8a5fd0]; skin(k, w, 13.6, P1); for (let i = 0; i < 13; i++) { const x = (i - 6) * w / 13; if (Math.abs(x) < 2.2) continue; k.box(w / 26, 13.4, 0.12, P2, x, 6.8, 0.38); }
    // the wavy top with balls on it
    for (let i = 0; i <= 28; i++) { const x = (i / 28 - 0.5) * w, y = 13.6 + Math.sin(i * 0.9) * 0.6; k.cyl(0.62, 0.62, 1.3, i % 2 ? GOLD : 0xc4538a, x, y, 0.25, { rx: Math.PI / 2 }, 12); if (i % 4 === 0) k.ball(0.5, RB[(i / 4) % 6], x, y + 1.1, 0.25); }
    // the rainbow gate round the door
    RB.forEach((c, i) => { const r = 5.0 - i * 0.42; k.add(new THREE.TorusGeometry(r, 0.23, 8, 34, Math.PI), c, 0, 3.0, 0.75 + i * 0.05).cyl(0.23, 0.23, 3.0, c, r, 1.5, 0.75 + i * 0.05, {}, 8).cyl(0.23, 0.23, 3.0, c, -r, 1.5, 0.75 + i * 0.05, {}, 8); }); for (const s of [-1, 1]) solid(s * 3.95, 1.6, 0.8, 1.3, 1.6, 0.4);
    // the eye over the door
    const e = new THREE.Group(); e.position.set(0, 5.4, 0.9); g.add(e); const q = new Kit().ball(1.35, 0xe6e2d8, 0, 0, 0, { sz: 0.7 }); shine(q.mesh(e, { roughness: 0.3 }), 0.5); const ir = new THREE.Group(); e.add(ir); const i2 = new Kit().ball(0.75, 0x35c0b0, 0, 0, 0.62, { sz: 0.45 }).ball(0.42, INK, 0, 0, 0.86, { sz: 0.35 }).ball(0.12, 0xffffff, 0.2, 0.22, 1.0); shine(i2.mesh(ir, { roughness: 0.2 }), 0.6); const lid = new THREE.Mesh(new THREE.SphereGeometry(1.45, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc4538a, roughness: 0.6, side: THREE.DoubleSide })); lid.scale.z = 0.76; e.add(lid);
    // turning gears
    const gear = (r: number, n: number, c: number) => { const o = new Kit().cyl(r, r, 0.35, c, 0, 0, 0, { rx: Math.PI / 2 }, 24).cyl(r * 0.35, r * 0.35, 0.45, 0x2c2560, 0, 0, 0, { rx: Math.PI / 2 }, 14); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.box(r * 0.3, r * 0.34, 0.35, c, Math.cos(a) * r * 1.06, Math.sin(a) * r * 1.06, 0, { rz: a }); } for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; o.cyl(r * 0.14, r * 0.14, 0.42, 0x2c2560, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66, 0, { rx: Math.PI / 2 }, 10); } const m = o.mesh(g, { metalness: 0.35, roughness: 0.4 }); shine(m, 0.35); return m; };
    const gs = ([[-8.8, 9.6, 1.9, 14, GOLD, 1], [-11.6, 7.6, 1.2, 9, 0xb8653a, -1.55], [9.0, 9.4, 1.7, 12, 0x3fa8a0, -1], [11.6, 11.2, 1.15, 8, GOLD, 1.5], [11.4, 7.4, 1.0, 8, 0xc4538a, 1.6]] as const).map(([x, y, r, n, c, v]) => { const m = gear(r, n, c); m.position.set(x, y, 0.7); return { m, v }; });
    // shelves of jars with things that glow
    const jars = new Kit(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (7.2 + i * 2.6), y = 2.0; k.box(2.0, 0.2, 1.1, GOLD, x, 0.95, 0.75).cyl(0.62, 0.62, 0.3, 0x8a5a36, x, 3.15, 0.8); jars.cyl(0.68, 0.68, 1.9, RB[(i + (s > 0 ? 3 : 0)) % 6], x, y, 0.8, {}, 16).ball(0.16, 0xffffff, x - 0.2, y + 0.3, 1.45).ball(0.16, 0xffffff, x + 0.2, y + 0.3, 1.45).ball(0.08, INK, x - 0.2, y + 0.3, 1.58).ball(0.08, INK, x + 0.2, y + 0.3, 1.58); solid(x, 1.6, 0.75, 1.0, 1.6, 0.6); light(x, y, 1.6, RB[(i + (s > 0 ? 3 : 0)) % 6]); } shine(jars.mesh(g, { roughness: 0.15 }), 0.9);
    sign('MUSEUM OF MONSTER WONDERS', '#2c2560', '#ffd23f', 18.5, 1.5, 0, 11.6, 0.75); k.box(19, 0.22, 0.5, GOLD, 0, 12.45, 0.6).box(19, 0.22, 0.5, GOLD, 0, 10.75, 0.6);
    light(0, 5.4, 2.4, 0x7fe8d8); light(-8.8, 9.6, 2, 0xffc850); light(9, 9.4, 2, 0x7fe8d8);
    steps.push((t) => { if (!g.visible) return; for (const o of gs) o.m.rotation.z = t * 0.35 * o.v; const u = t % 5.3, bl = u < 0.3 ? Math.sin(u / 0.3 * Math.PI) : 0; lid.rotation.x = -0.75 + bl * 1.5; ir.rotation.set(Math.sin(t * 0.7) * 0.25, Math.sin(t * 0.43) * 0.6, 0); }); void h;
  },
  // a giant game controller over the door, bricks that light up, and a yellow muncher running after its dots
  games({ g, k, W, h, steps, light, solid, sign }) {
    const w = W - 0.6, P1 = 0x2c2262, P2 = 0x3b2f7a; skin(k, w, 12.4, P1); const C = [0xff5d73, 0xffc928, 0x35d8e8, 0x58d68d, 0xb388ff, 0xff9b4a], half = w / 2;
    for (let i = 0; i < 12; i++) { const x = (i - 5.5) * w / 12; k.box(w / 12 - 0.16, 0.5, 0.2, C[i % 6], x, 12.1, 0.4).box(w / 12 - 0.16, 0.5, 0.2, C[(i + 3) % 6], x + 0.3 * (i % 2 ? 1 : -1), 11.5, 0.36); } k.box(w, 0.5, 0.9, P2, 0, 0.25, 0.3);
    // two show windows with machines in them
    for (const s of [-1, 1]) { const x = s * (half / 2 + 1.4); k.box(6.6, 3.6, 0.1, 0x120c2c, x, 2.4, 0.36).box(6.9, 0.25, 0.5, 0x35d8e8, x, 4.3, 0.5).box(6.9, 0.25, 0.6, 0x35d8e8, x, 0.6, 0.55); for (const q of [-1, 1]) k.box(0.25, 3.9, 0.5, 0x35d8e8, x + q * 3.4, 2.45, 0.5); for (let i = 0; i < 3; i++) { const c = C[(i + (s > 0 ? 3 : 0)) % 6], a = x + (i - 1) * 2.0; k.box(1.2, 2.7, 0.3, c, a, 2.1, 0.5).box(0.95, 0.8, 0.06, 0x9ff5ff, a, 2.55, 0.68).box(1.0, 0.3, 0.3, 0x1d1a2a, a, 1.75, 0.72).ball(0.1, 0xff4d5d, a - 0.25, 2.0, 0.8).ball(0.07, 0xffc928, a + 0.2, 1.95, 0.82); } solid(x, 1.2, 0.4, 3.5, 1.2, 0.4); light(x, 3, 1.8, s > 0 ? 0xff5d9a : 0x35d8e8); }
    // the controller
    const p = new THREE.Group(); p.position.set(0, 8.3, 1.0); g.add(p); const q = new Kit().box(5.2, 2.3, 0.9, 0xe9ecf6, 0, 0, 0); for (const s of [-1, 1]) q.ball(1.55, 0xe9ecf6, s * 2.8, -0.15, 0, { sz: 0.4 }).ball(1.0, 0xe9ecf6, s * 3.4, -1.3, 0, { sz: 0.45, sy: 1.2 }).cyl(0.62, 0.7, 0.3, 0x3a3f58, s * 1.25, -0.72, 0.5, { rx: Math.PI / 2 }, 20).ball(0.5, 0x23263a, s * 1.25, -0.72, 0.72, { sz: 0.5 }); q.box(1.5, 0.48, 0.3, 0x3a3f58, -2.8, 0.25, 0.6).box(0.48, 1.5, 0.3, 0x3a3f58, -2.8, 0.25, 0.6); ([[0, 0.55, 0x58d68d], [0.55, 0, 0xff5d73], [0, -0.55, 0x4db8ff], [-0.55, 0, 0xffc928]] as const).forEach(([a, b, c]) => q.ball(0.3, c, 2.8 + a, 0.25 + b, 0.62, { sz: 0.5 })); for (const s of [-1, 1]) eye(q, s * 0.62, 0.5, 0.5, 0.5, 0x7a5cf0); shine(q.mesh(p, { roughness: 0.35 }), 0.5);
    sign('GAME ON!', '#120c2c', '#ffd23f', 8.4, 1.5, 0, 5.35, 0.55); k.box(8.8, 0.18, 0.3, 0xff5d9a, 0, 6.18, 0.5).box(8.8, 0.18, 0.3, 0xff5d9a, 0, 4.52, 0.5);
    // the muncher on its way along the wall
    const M = [0, 1].map((o) => { const m = new Kit().add(new THREE.CylinderGeometry(0.75, 0.75, 0.4, 26, 1, false, Math.PI / 2 + (o ? 0.12 : 0.62), Math.PI * 2 - (o ? 0.24 : 1.24)).rotateX(Math.PI / 2), 0xffd23f, 0, 0, 0).ball(0.12, INK, 0.05, 0.42, 0.22).mesh(g, { side: THREE.DoubleSide }); shine(m, 0.6); return m; }), gh = [0xff5d73, 0x35d8e8].map((c) => { const m = new Kit().ball(0.62, c, 0, 0.1, 0, { sz: 0.35 }).box(1.24, 0.6, 0.42, c, 0, -0.25, 0).ball(0.17, 0xffffff, -0.2, 0.2, 0.2).ball(0.17, 0xffffff, 0.24, 0.2, 0.2).ball(0.08, INK, -0.14, 0.2, 0.34).ball(0.08, INK, 0.3, 0.2, 0.34).mesh(g); shine(m, 0.6); return m; }), dots = new THREE.InstancedMesh(new Kit(true).ball(0.15, 0xfff2b0, 0, 0, 0).geo(), M[0].material as THREE.Material, 16);
    for (let i = 0; i < 16; i++) dots.setMatrixAt(i, new THREE.Matrix4().makeTranslation((7.5 - i) * w / 16, 10.6, 0.6)); dots.frustumCulled = false; dots.userData.noCollide = true; g.add(dots);
    steps.push((t) => { if (!g.visible) return; const x = ((t * 2.4) % (w + 9)) - half - 1.5; M.forEach((m, i) => { m.visible = (Math.floor(t * 7) % 2 === i) && x < half - 0.8 && x > -half + 0.8; m.position.set(x, 10.6, 0.75); }); gh.forEach((m, i) => { const a = x - 2.4 - i * 1.8; m.visible = a > -half + 0.8 && a < half - 0.8; m.position.set(a, 10.6 + Math.sin(t * 5 + i) * 0.1, 0.75); }); dots.count = Math.max(0, Math.min(16, Math.floor(7.5 - x * 16 / w) + 1)); dots.visible = dots.count > 0; p.rotation.z = Math.sin(t * 1.3) * 0.05; p.position.y = 8.3 + Math.sin(t * 1.7) * 0.12; }); light(0, 8.3, 3, 0xb388ff); light(0, 5.3, 2, 0xffd23f); void h;
  },
};
