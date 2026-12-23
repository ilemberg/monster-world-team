// What every new part of Robot Island is built on: a group, one fixed body, and the few words that
// put solid and shining things into it.
import * as THREE from 'three';
import type { R } from '../../../engine/physics';
import { thin } from '../../../engine/thin';
import { clearView } from '../../../engine/clearView';
import { Kit } from '../../kit';
import { botGlow } from '../../../actors/botSuit';
import type { Usable } from '../../interiors';
import type { Hold } from '../../beach/house';
import type { IsleTools } from '../robotIsle';
import type { IsleShape } from '../shape';
import { coast, atSpan, type Gear } from './plan';
// @ts-ignore preview code is plain JS
import { rbox } from '../../v2/core.js';

export type World = InstanceType<R['World']>;
export const PI = Math.PI, TAU = PI * 2, Y = 2.5, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const STEEL = 0x8b96ab, DARK = 0x39425c, ORANGE = 0xe8762e, TEAL = 0x2fb8b0, GOLD = 0xffc928, SILVER = 0xb9c2d2, INK = 0x1c2136, PINK = 0xe0479a, BLUE = 0x2f8fd0, VIOLET = 0x7a4fd0, LIME = 0x5cb85c, RED = 0xe0333f;
export { rbox, Kit, botGlow };
export interface RoboTools extends IsleTools { S: { hold: Hold | null }; /** the plates of the first gear */ plates: THREE.MeshStandardMaterial; gift: (id: string) => boolean; night: () => number }
export type Put = (kind: 'post' | 'bulb', x: number, y: number, z: number, c: number, s?: number) => void;
const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2 });
/** the same, but it fades out where it stands between the camera and the child */ const seeMat = clearView(metalMat.clone());
export { metalMat, seeMat };
let seed = 777; export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; export const rr = (a: number, b: number) => a + (b - a) * rnd();

export class Part {
  readonly g = new THREE.Group(); readonly body: InstanceType<R['RigidBody']>; near = 1e9; t = 0;
  protected m4 = new THREE.Matrix4(); protected q = new THREE.Quaternion(); protected e = new THREE.Euler(); protected a = V(); protected b = V(); protected one = V(1, 1, 1);
  private pool: Usable[] = []; private used = 0; protected offer: { u: Usable; d: number } | null = null;
  constructor(readonly scene: THREE.Scene, readonly RAPIER: R, readonly world: World, readonly k: RoboTools, name: string) { this.g.name = name; scene.add(this.g); this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); }
  /** a box you bump into; `soft` = the camera looks past it */
  solid(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0, soft = false, rx = 0) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), c = this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }), this.body); if (soft) thin.add(c.handle); return c; }
  round(x: number, y: number, z: number, h: number, r: number, soft = false) { const c = this.world.createCollider(this.RAPIER.ColliderDesc.cylinder(h, r).setTranslation(x, y, z), this.body); if (soft) thin.add(c.handle); return c; }
  /** the kit as one mesh, its glowing kit with it */
  put(k: Kit, L: Kit | null = null, to: THREE.Object3D = this.g, mat: THREE.Material = metalMat) { const m = new THREE.Mesh(k.geo(), mat); m.castShadow = m.receiveShadow = true; to.add(m); if (L && !L.empty) m.add(new THREE.Mesh(L.geo(), botGlow)); return m; }
  many(geo: THREE.BufferGeometry, at: THREE.Matrix4[], mat: THREE.Material = metalMat, shadow = true) { const m = new THREE.InstancedMesh(geo, mat, at.length); at.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = m.receiveShadow = shadow; m.computeBoundingSphere(); this.g.add(m); return m; }
  /** things that move, drawn many at once */
  crowd(geo: THREE.BufferGeometry, n: number, mat: THREE.Material = metalMat, shadow = true) { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = m.receiveShadow = shadow; m.frustumCulled = false; m.userData.noHide = true; for (let i = 0; i < n; i++) m.setMatrixAt(i, this.m4.makeScale(0, 0, 0)); this.g.add(m); return m; }
  spot(x: number, y: number, z: number, s = 1, ry = 0, rx = 0, rz = 0) { return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s)); }

  /** The ground of one of the smaller gears: sand, metal plates that light up at night, a rim. */
  gear(o: Gear, shape: IsleShape, tint: number, rimA: number, rimB: number, light: number) {
    const { pos, idx } = shape.mesh(), n = pos.length / 3, col = new Float32Array(n * 3), c = new THREE.Color(), sand = new THREE.Color(0xd9c9a4), wet = new THREE.Color(0x8f8a86), plate = new THREE.Color(0x77829a);
    for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1]; c.copy(wet).lerp(sand, ss(-3, -0.6, y)).lerp(plate, ss(1.7, 2.4, y)); col.set([c.r, c.g, c.b], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = true; this.g.add(m); this.world.createCollider(this.RAPIER.ColliderDesc.trimesh(pos, idx)!, this.body);
    const N = o.teeth * 24, at = (i: number) => { const a = (i / N) * TAU, r = coast(o, a) - 12.5; return [Math.cos(a) * r, Math.sin(a) * r]; }, sh = new THREE.Shape(); for (let i = 0; i < N; i++) { const [a, b] = at(i); if (i) sh.lineTo(a, -b); else sh.moveTo(a, -b); }
    const pg = new THREE.ShapeGeometry(sh).rotateX(-PI / 2), uv = pg.attributes.uv, pp = pg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 26, pp.getZ(i) / 26);
    const pm = this.k.plates.clone(); pm.color.set(tint); this.k.nightMats.push([pm, 1.1]); const top = new THREE.Mesh(pg, pm); top.position.set(o.x, Y + 0.03, o.z); top.receiveShadow = true; this.g.add(top);
    const rim = new Kit(), rl = new Kit(); for (let i = 0; i < N; i++) { const [a, b] = at(i), [c1, d] = at(i + 1), len = Math.hypot(c1 - a, d - b), ry = Math.atan2(c1 - a, d - b), X = o.x + (a + c1) / 2, Z = o.z + (b + d) / 2; if (atSpan(X, Z, -1.4)) continue; rim.box(0.7, 0.34, len + 0.12, Math.floor(i / 6) % 2 ? rimA : rimB, X, Y + 0.12, Z, { ry }); if (i % 6 === 2) rl.box(0.2, 0.06, 0.8, light, X, Y + 0.3, Z, { ry }); } this.put(rim, rl);
  }

  /** a card with somebody's name on it; gives the number of the button */
  protected talk(icon: string, name: string, color: string, text: string, buttons: string[], speak = text) { return this.k.ui.story(icon, `<span class="news" style="background:${color}">${name}</span><p style="font-size:24px;font-weight:600;line-height:1.4;margin:12px 0 4px">${text}</p>`, buttons.map((q) => ({ text: q })), speak); }

  // ---------- the action button ----------
  /** start asking: forget the last offers */
  protected fresh() { this.used = 0; this.offer = null; }
  /** the nearest one wins; `d` = how far away it is */
  protected set(x: number, y: number, z: number, d: number, verb: string, use: () => void, name = '') { if (this.offer && this.offer.d <= d) return; const u = this.pool[this.used] ??= { p: V(), reach: 9, verb: () => '', use: () => {} }; this.used++; u.p.set(x, y, z); u.verb = () => verb; u.use = use; u.name = name; this.offer = { u, d }; }
  best(_p: THREE.Vector3): { u: Usable; d: number } | null { return null; }
  step(_dt: number) {}
  update(_dt: number, _kid: THREE.Vector3, _eye: THREE.Vector3) {}
  lights(_put: Put) {}
  /** the child flies from here to there in an arc; what holds the child afterwards comes from `then` */
  hop(to: THREE.Vector3, face: number, dur: number, high: number, then: () => Hold | null, flip = 0) {
    const P = this.k.player, from = P.position.clone(); let t = 0; const h: Hold = { verb: '', off: () => { P.carry = null; P.orient = null; }, step: (dt) => { t = Math.min(1, t + dt / dur); const e = t * t * (3 - 2 * t); P.carry = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e + Math.sin(PI * t) * high, z: from.z + (to.z - from.z) * e, facing: face }; if (flip) P.roll = 0; if (t < 1) return true; const n = then(); if (n) { this.k.S.hold = n; return true; } P.carry = null; P.teleport(to.x, to.y, to.z, face); return false; } }; this.k.S.hold = h; return h;
  }
}
