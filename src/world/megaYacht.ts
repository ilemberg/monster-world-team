// THE GOLDEN GULP: the biggest, richest yacht in Monster World, 66 metres long, at its own pier with
// a red carpet. You walk all over it: a pool at the back, a golden hall with a piano, a bar and a
// dance floor, a grand staircase, a cinema, a bedroom with a round bed to jump on, a hot tub, the
// wheel at the top (drive it anywhere) and a helicopter on the front. Its own space: +z is the front, y 0 the water.
import * as THREE from 'three';
import { flame, lightM, glassM } from './planeModel';
import type { R } from '../engine/physics';
import type { Usable } from './interiors';
import type { YachtHooks } from './yacht';
import { Kit, signTex } from './kit';
import { thin, noClimb } from '../engine/thin';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type World = InstanceType<R['World']>;
/** the three floors, and the pool's water */
const MD = 3.2, UD = 6.5, TD = 9.8, POOL = MD + 0.45;
const W = 6.6, AFT = -32, BOW = 34.4;
const PEARL = 0xcfccc5, NAVY = 0x1d2a55, TEAK = 0xb98a58, DARKTEAK = 0x8a6038, GOLD = 0xe0a92e, MARBLE = 0xc9c5cc, VEIN = 0xa9a4b4, RED = 0xb8203a, PLUM = 0x5a3a8c, STEEL = 0xb4bcc9, INK = 0x1f2338, CREAM = 0xd8cdb8, AQUA = 0x5ce1e6, PINK = 0xff5ca8;
/** how wide the hull is at z */
const wide = (z: number) => (z > 10 ? W * Math.sqrt(Math.max(0, 1 - ((z - 10) / (BOW - 10)) ** 2)) : W * (1 - Math.max(0, -z - 20) * 0.011));
/** where the red-carpet pier is, in the world: the yacht lies along its east side */
export const PIER = { x: 150, half: 2, z0: 402, z1: 568, y: 0.55 };
export const BERTH = new THREE.Vector3(159.4, 0, 533);
const LINES: Record<string, string[]> = {
  captain: ['Welcome aboard the Golden Gulp! Take the wheel, boss!', 'This boat is so big, I have never found the kitchen.', 'She does 80 miles an hour with the turbo. Hold your hat!'],
  pianist: ['La la laaa! I only know one song, but I know it very well.', 'These keys are made of teeth. My own!', 'Play with me! Just hit everything!'],
  barman: ['One slime shake with extra bubbles, coming up!', 'Try the pickle fizz. It fizzes back.', 'On the house! I mean, on the boat!'],
  dancer: ['Dance with us! Shake your tail!', 'My feet are on fire! Wait, no, they are just orange.', 'I have been dancing since Tuesday!'],
  floater: ['I live in this pool now.', 'My donut is my best friend.', 'Splash me and I will splash you!'],
};

export class MegaYacht {
  readonly g = new THREE.Group();
  readonly prop = new THREE.Group();
  readonly pos: THREE.Vector3; yaw = 0; speed = 0; driven = false; readonly turbo = 36; readonly flames: THREE.Object3D[];
  readonly seat = new THREE.Vector3(0, TD + 0.68, 6.2);
  readonly len = 33.5; readonly max = 18; readonly turn = 0.42; readonly draft = 2.0; readonly half = 5.6;
  readonly big = true; readonly title = 'golden yacht'; readonly camUp = 10; readonly camFar = 44; readonly high = 16;
  readonly handles = new Set<number>();
  hooks: YachtHooks | null = null;
  /** more things to do on board, set by the game */
  onLook: () => void = () => {}; onBounce: () => void = () => {}; onDrink: () => void = () => {};
  private body: InstanceType<R['RigidBody']>;
  /** people, fish and lights that only show when you are close */
  private readonly inner = new THREE.Group();
  /** the child, while on foot */
  kid: { position: THREE.Vector3; grounded: boolean; bounce(v: number): void; act: any } | null = null;
  private folk: { id: string; m: any; at: THREE.Vector3; ry: number; ph: number; talk: number }[] = [];
  private t = 0; private danceT = 0; private awayT = 0;
  private tiles: THREE.InstancedMesh; private screen: { c: HTMLCanvasElement; t: THREE.CanvasTexture; last: number };
  private water: THREE.Mesh[] = []; private fish: THREE.InstancedMesh; private bar: THREE.Group; private donut: THREE.Group;
  private slideC: THREE.CatmullRomCurve3;
  private spots: { u: Usable; at: THREE.Vector3 }[] = [];
  readonly bed = new THREE.Vector3(0, UD + 0.75, 8.1);

  constructor(parent: THREE.Object3D, RAPIER: R, world: World, private sea: number) {
    this.pos = BERTH.clone().setY(sea); parent.add(this.g); this.g.add(this.inner); const g = this.g, inn = this.inner, k = new Kit(), au = new Kit(), gl = new Kit(), L = new Kit(), ce = new Kit();
    this.flames = [-3.4, 0, 3.4].map((x) => flame(g, x, 0.9, AFT - 0.4, 0.9, 9));
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    /** solid; `look`: the camera looks past it (rails, small things), else it stops at it like at a wall */
    const solid = (w: number, h: number, d: number, x: number, y: number, z: number, look = true, rx = 0, ry = 0) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), id = world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }), this.body).handle; this.handles.add(id); noClimb.add(id); if (look) thin.add(id); };

    // ---------- the hull: dark blue below, pearl above, two golden lines ----------
    {
      const rows = 52, prof = [[0, -1.7], [0.5, -1.45], [0.84, -0.7], [0.93, 0.1], [0.935, 0.4], [0.965, 1.9], [0.968, 2.08], [1, MD + 0.05]], cols = [NAVY, NAVY, NAVY, GOLD, NAVY, GOLD, PEARL, PEARL].map((c) => new THREE.Color(c)); cols[4] = new THREE.Color(PEARL);
      const P: number[] = [], C: number[] = [], pt = (r: number, i: number, s: number) => { const zz = AFT + (r / rows) * (BOW - AFT), w = Math.max(0.02, wide(zz)), [u, y] = prof[i], b = Math.max(0, (zz - 14) / (BOW - 14)), yy = y > 0 ? y * (1 + b * b * 0.34) : y * (1 - b * b * 0.75); return [s * w * (y < 2.5 ? u * (1 - b * 0.4 * (1 - Math.max(0, y) / MD)) : u), yy, zz + (y > 0 ? b * y * 0.55 : 0)]; };
      const tri = (a: number[], b: number[], c: number[], col: THREE.Color) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) C.push(col.r, col.g, col.b); };
      for (const s of [-1, 1]) for (let i = 0; i < prof.length - 1; i++) {
        for (let r = 0; r < rows; r++) { const a = pt(r, i, s), b = pt(r + 1, i, s), c = pt(r + 1, i + 1, s), d = pt(r, i + 1, s); if (s > 0) { tri(a, c, b, cols[i]); tri(a, d, c, cols[i]); } else { tri(a, b, c, cols[i]); tri(a, c, d, cols[i]); } }
        const a = pt(0, i, s), d = pt(0, i + 1, s), m0 = [0, a[1], a[2]], m1 = [0, d[1], d[2]]; if (s > 0) { tri(a, m0, m1, cols[i]); tri(a, m1, d, cols[i]); } else { tri(a, m1, m0, cols[i]); tri(a, d, m1, cols[i]); }
      }
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); h.computeVertexNormals();
      const m = new THREE.Mesh(h, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 })); m.castShadow = m.receiveShadow = true; g.add(m);
    }
    // portholes with gold rims and lights along the water
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const z = -27 + i * 2.7, x = s * wide(z) * 0.965; au.add(new THREE.TorusGeometry(0.34, 0.06, 6, 18), GOLD, x, 1.25, z, { ry: Math.PI / 2 }); k.cyl(0.32, 0.32, 0.06, 0x2c4a80, x, 1.25, z, { rz: Math.PI / 2 }, 16); }
    for (const s of [-1, 1]) for (let z = AFT; z < 31; z += 1.5) { const a = wide(z), b = wide(z + 1.5); L.box(0.05, 0.07, 1.52, 0x5cc8ff, s * (a + b) / 2 * 0.985, 2.62 + Math.max(0, (z - 14) / 20.4) ** 2 * 0.9, z + 0.75 + Math.max(0, (z - 14) / 20.4) * 1.4, { ry: Math.atan2(s * (b - a), 1.5) }); }
    // the face: huge eyes and golden teeth at the bow
    for (const s of [-1, 1]) { const z = 26.5, x = wide(z) * 0.9; k.ball(1.35, 0xffffff, s * x, 2.5, z + 1, { sx: 0.55, ry: s * 0.5 }).ball(0.68, INK, s * (x + 0.55), 2.5, z + 1.5, { sx: 0.5, ry: s * 0.5 }).ball(0.2, 0xffffff, s * (x + 0.86), 2.85, z + 1.75); for (let i = 0; i < 8; i++) { const zz = 31.4 - i * 0.95; au.cone(0.26, 0.55, i % 3 ? 0xd8d0bc : GOLD, s * (wide(zz) * 0.77 + 0.12), 0.95, zz + 0.4, { rx: Math.PI, sx: 0.6 }, 7); } }

    // ---------- the main deck: teak planks, golden rails, a pool ----------
    const sheet = (y: number, inset: number, za: number, zb: number) => { const s = new THREE.Shape(), pts: [number, number][] = []; const n = Math.max(6, Math.round((zb - za) / 0.8)); for (let i = 0; i <= n; i++) { const zz = za + ((zb - za) * i) / n; pts.push([Math.max(0.05, wide(zz) - inset), zz]); } pts.forEach(([a, b], i) => (i ? s.lineTo(a, -b) : s.moveTo(a, -b))); [...pts].reverse().forEach(([a, b]) => s.lineTo(-a, -b)); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0); };
    k.add(sheet(MD, 0, -21.4, BOW - 0.2), TEAK).add(sheet(MD, 0, AFT, -29.6), TEAK); for (const s of [-1, 1]) k.box(W - 3.35, 0.02, 8.4, TEAK, s * (3.3 + (W - 3.35) / 2 - 0.25), MD - 0.01, -25.5);
    for (let i = -14; i <= 14; i++) { const x = i * 0.45; if (Math.abs(x) > 3.4) k.box(0.03, 0.012, 9, DARKTEAK, x, MD + 0.006, -25.5); let zb = 33; while (zb > 0 && wide(zb) < Math.abs(x) + 0.1) zb -= 0.3; if (zb > 14) k.box(0.03, 0.012, zb - 13.2, DARKTEAK, x, MD + 0.006, (zb + 13.2) / 2); k.box(0.03, 0.012, 8, DARKTEAK, x, MD + 0.006, -17.2); }
    const gate = (s: number, z: number) => s < 0 && z > -21.4 && z < -18.6, back = 1.6;
    for (const s of [-1, 1]) for (let z = AFT; z < BOW - 0.6; z += 1.1) {
      if (gate(s, z + 0.55)) continue; const a = wide(z) - 0.08, b = Math.max(0, wide(z + 1.1) - 0.08), l = Math.hypot(b - a, 1.1), ry = Math.atan2(s * (b - a), 1.1), x = (s * (a + b)) / 2;
      k.box(0.14, 0.42, l + 0.04, PEARL, x, MD + 0.2, z + 0.55, { ry }); au.box(0.1, 0.07, l + 0.04, GOLD, x, MD + 1.02, z + 0.55, { ry }).cyl(0.03, 0.03, 0.62, GOLD, s * a, MD + 0.7, z, {}, 6); solid(0.14, 1.05, l, x, MD + 0.52, z + 0.55, true, 0, ry);
    }
    // the back edge, open at both stairs; the swim deck and stairs down to it
    k.box(W * 2 - 5.2, 0.42, 0.14, PEARL, 0, MD + 0.2, AFT + 0.05); au.box(W * 2 - 5.2, 0.07, 0.1, GOLD, 0, MD + 1.02, AFT + 0.05); solid(W * 2 - 5.2, 1.05, 0.14, 0, MD + 0.52, AFT + 0.05);
    k.box(11.4, 0.2, 5.2, TEAK, 0, 0.4, AFT - 2.6).box(11.5, 0.12, 5.3, PEARL, 0, 0.26, AFT - 2.6); solid(11.4, 0.3, 5.2, 0, 0.35, AFT - 2.6);
    for (const s of [-1, 1]) { const n = 10, x = s * (W * 0.86 - back + 0.75); for (let i = 0; i < n; i++) k.box(1.5, 0.14, 0.5, i % 2 ? TEAK : DARKTEAK, x, 0.5 + ((MD - 0.5) * (i + 1)) / n - 0.07, AFT - 4.6 + (i * 4.6) / n + 0.23); solid(1.5, 0.12, Math.hypot(4.7, MD - 0.5), x, (MD + 0.5) / 2 - 0.06, AFT - 2.3, true, -Math.atan2(MD - 0.5, 4.6)); }
    // solid floors (the pool is a hole)
    solid(W * 2 - 0.3, 3, 34, 0, MD - 1.5, -4.4); solid(W * 1.9, 3, 2.2, 0, MD - 1.5, -30.7); for (const s of [-1, 1]) solid(W - 3.4, 3, 8.4, s * (3.2 + (W - 3.4) / 2), MD - 1.5, -25.5); solid(6.6, 0.5, 8.4, 0, MD - 1.0, -25.5);
    for (const [z, hw] of [[14.6, 6.2], [18.4, 5.8], [22.2, 5.1], [26, 4.2], [29.4, 3.0]]) solid(hw * 2, 3, 4, 0, MD - 1.5, z);
    // the pool: marble rim, blue tiles, a golden monster that spits water, loungers
    for (const [w, d, x, z] of [[7.4, 0.5, 0, -21.2], [7.4, 0.5, 0, -29.8], [0.5, 8.2, -3.45, -25.5], [0.5, 8.2, 3.45, -25.5]]) { k.box(w, 0.6, d, MARBLE, x, MD + 0.3, z); solid(w, 0.6, d, x, MD + 0.3, z); }
    k.box(6.5, 0.1, 8.2, 0x2f8fd0, 0, MD - 0.72, -25.5); for (let i = 0; i < 40; i++) k.box(0.7, 0.02, 0.7, i % 2 ? 0x3fb0e8 : 0x2a7fc4, -2.8 + (i % 8) * 0.8, MD - 0.66, -29 + Math.floor(i / 8) * 1.7);
    au.ball(0.75, GOLD, 0, MD + 1.15, -20.95).cone(0.2, 0.5, GOLD, -0.45, MD + 1.9, -20.95, { rz: 0.3 }).cone(0.2, 0.5, GOLD, 0.45, MD + 1.9, -20.95, { rz: -0.3 }).cyl(0.2, 0.26, 0.4, GOLD, 0, MD + 1.05, -21.7, { rx: Math.PI / 2 }); k.ball(0.17, 0xffffff, -0.27, MD + 1.35, -21.55).ball(0.17, 0xffffff, 0.27, MD + 1.35, -21.55).ball(0.09, INK, -0.27, MD + 1.35, -21.7).ball(0.09, INK, 0.27, MD + 1.35, -21.7);
    const wm = new THREE.MeshStandardMaterial({ color: 0x49c8f2, emissive: 0x0a5f96, emissiveIntensity: 0.5, roughness: 0.08, transparent: true, opacity: 0.78 });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 8.2).rotateX(-Math.PI / 2), wm); pool.position.set(0, POOL, -25.5); g.add(pool); this.water.push(pool);
    { const c = new THREE.CatmullRomCurve3([[0, MD + 1.05, -21.9], [0, MD + 1.0, -22.5], [0, POOL, -23.1]].map((p) => new THREE.Vector3(...(p as [number, number, number])))); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.11, 8), wm)); }
    const lounger = (x: number, y: number, z: number, ry: number, c: number) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).premultiply(new THREE.Matrix4()); k.at.copy(m); k.box(0.85, 0.12, 1.7, c, 0, 0.4, -0.1).box(0.85, 0.12, 0.9, c, 0, 0.66, 1.05, { rx: -0.7 }).box(0.9, 0.3, 1.5, PEARL, 0, 0.18, -0.1).ball(0.2, 0xffffff, 0, 0.92, 1.15, { sx: 1.7, sy: 0.6 }); k.at.identity(); };
    for (const s of [-1, 1]) for (const z of [-23.6, -26.6]) lounger(s * 4.9, MD, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? RED : PLUM);

    // ---------- walls of glass: a helper for both floors ----------
    const wallZ = (x: number, za: number, zb: number, y: number, h: number) => { const s = Math.sign(x), l = zb - za, zc = (za + zb) / 2; k.box(0.16, 0.5, l, PEARL, x, y + 0.25, zc).box(0.18, 0.75, l, PEARL, x, y + h - 0.38, zc); au.box(0.2, 0.06, l + 0.1, GOLD, x + s * 0.01, y + 0.52, zc).box(0.2, 0.06, l + 0.1, GOLD, x + s * 0.01, y + h - 0.76, zc); const n = Math.round(l / 2.6); for (let i = 0; i <= n; i++) k.box(0.2, h, 0.22, PEARL, x, y + h / 2, za + (l * i) / n); gl.box(0.04, h - 1.25, l, 0xffffff, x, y + 0.5 + (h - 1.25) / 2, zc); solid(0.16, h, l, x, y + h / 2, zc, false); };
    const wallX = (z: number, xa: number, xb: number, y: number, h: number, glass = true) => { const l = xb - xa, xc = (xa + xb) / 2; if (glass) { k.box(l, 0.5, 0.16, PEARL, xc, y + 0.25, z).box(l, 0.75, 0.18, PEARL, xc, y + h - 0.38, z); au.box(l, 0.06, 0.2, GOLD, xc, y + 0.52, z).box(l, 0.06, 0.2, GOLD, xc, y + h - 0.76, z); gl.box(l, h - 1.25, 0.04, 0xffffff, xc, y + 0.5 + (h - 1.25) / 2, z); } else k.box(l, h, 0.16, CREAM, xc, y + h / 2, z); for (const x of [xa, xb]) k.box(0.22, h, 0.22, PEARL, x, y + h / 2, z); solid(l, h, 0.16, xc, y + h / 2, z, false); };
    const H = UD - MD - 0.2, X1 = 5.0, X2 = 4.2;
    wallZ(-X1, -13, 13, MD, H); wallZ(X1, -13, 13, MD, H); wallX(13, -X1, X1, MD, H); wallX(-13, -X1, -1.8, MD, H); wallX(-13, 1.8, X1, MD, H); k.box(3.6, 0.5, 0.18, PEARL, 0, UD - 0.45, -13);
    wallZ(-X2, -11, 11, UD, H); wallZ(X2, -11, 11, UD, H); wallX(11, -X2, X2, UD, H); wallX(-11, -X2, -0.9, UD, H); wallX(-11, 0.9, X2, UD, H); k.box(1.8, 0.5, 0.18, PEARL, 0, TD - 0.45, -11);
    // floors above: the upper floor has a hole for the stairs
    const slab = (y: number, hw: number, za: number, zb: number, xa = -hw, xb = hw) => { const l = zb - za, w = xb - xa, x = (xa + xb) / 2, z = (za + zb) / 2; k.box(w, 0.2, l, PEARL, x, y - 0.12, z).box(w - 0.02, 0.02, l - 0.02, TEAK, x, y - 0.008, z); solid(w, 0.2, l, x, y - 0.1, z, false); };
    slab(UD, 5.7, -18.8, -2.6); slab(UD, 5.7, 3.2, 14.6); slab(UD, 5.7, -2.6, 3.2, -5.7, -1.35); slab(UD, 5.7, -2.6, 3.2, 1.35, 5.7); slab(TD, 4.7, -11.3, 11.6);
    au.box(11.5, 0.12, 0.12, GOLD, 0, UD - 0.1, -18.8).box(11.5, 0.12, 0.12, GOLD, 0, UD - 0.1, 14.6); for (const s of [-1, 1]) { au.box(0.12, 0.12, 33.4, GOLD, s * 5.72, UD - 0.1, -2.1).box(0.12, 0.12, 22.9, GOLD, s * 4.72, TD - 0.1, 0.15); L.box(0.06, 0.06, 33, 0xffd9a0, s * 5.6, UD - 0.27, -2.1).box(0.06, 0.06, 22.6, 0xffd9a0, s * 4.6, TD - 0.27, 0.15); }
    const rail = (x0: number, za: number, x1: number, zb: number, y: number) => { const l = Math.hypot(x1 - x0, zb - za), ry = Math.atan2(x1 - x0, zb - za), x = (x0 + x1) / 2, z = (za + zb) / 2; for (const q of [0.5, 1.0]) au.box(0.06, 0.06, l, GOLD, x, y + q, z, { ry }); const n = Math.max(1, Math.round(l / 1.6)); for (let i = 0; i <= n; i++) au.cyl(0.035, 0.035, 1.0, GOLD, x0 + ((x1 - x0) * i) / n, y + 0.5, za + ((zb - za) * i) / n, {}, 6); gl.box(0.02, 0.8, l, 0xffffff, x, y + 0.45, z, { ry }); solid(0.08, 1.05, l, x, y + 0.52, z, true, 0, ry); };
    for (const s of [-1, 1]) { rail(s * 5.6, -18.7, s * 5.6, 14.5, UD); } rail(-5.6, 14.5, 5.6, 14.5, UD); rail(-5.6, -18.7, 5.6, -18.7, UD);
    rail(-4.6, -11.2, -4.6, 11.5, TD); rail(4.6, -11.2, 4.6, -8.3, TD); rail(4.6, -6.7, 4.6, 11.5, TD); rail(-4.6, 11.5, 4.6, 11.5, TD); rail(-2.7, -11.2, 4.6, -11.2, TD);
    for (const x of [-1.35, 1.35]) rail(x, -2.6, x, 3.2, UD); rail(-1.35, -2.6, 1.35, -2.6, UD);

    // bright ceilings with golden squares, so no room is ever dark
    for (const [y, w, za, zb] of [[UD - 0.23, 9.8, -12.9, -2.7], [UD - 0.23, 9.8, 3.3, 12.9], [TD - 0.23, 8.2, -10.9, 10.9]]) { ce.box(w, 0.02, zb - za, 0xd8ccb8, 0, y, (za + zb) / 2); for (const x of [-w / 4, w / 4]) au.box(0.06, 0.03, zb - za, GOLD, x, y - 0.012, (za + zb) / 2); const n = Math.round((zb - za) / 2.5); for (let i = 1; i < n; i++) au.box(w, 0.03, 0.06, GOLD, 0, y - 0.012, za + ((zb - za) * i) / n); }
    for (const s of [-1, 1]) ce.box(3.4, 0.02, 6, 0xd8ccb8, s * 3.2, UD - 0.23, 0.3);
    // ---------- the golden hall ----------
    k.box(X1 * 2, 0.02, 26, MARBLE, 0, MD + 0.012, 0); for (let i = 0; i < 9; i++) k.box(X1 * 2, 0.006, 0.05, VEIN, 0, MD + 0.024, -12 + i * 3); for (const x of [-3.3, 0, 3.3]) k.box(0.05, 0.006, 26, VEIN, x, MD + 0.024, 0);
    k.box(2.6, 0.03, 9.6, RED, 0, MD + 0.03, -8.2); au.box(0.08, 0.035, 9.6, GOLD, -1.25, MD + 0.032, -8.2).box(0.08, 0.035, 9.6, GOLD, 1.25, MD + 0.032, -8.2);
    // the grand stairs, red carpet and golden sides
    { const n = 14, za = -3.2, zb = 3.2, r = UD - MD; for (let i = 0; i < n; i++) { const y = MD + (r * (i + 1)) / n, z = za + ((zb - za) * (i + 0.5)) / n; k.box(2.6, 0.16, 0.48, MARBLE, 0, y - 0.08, z).box(1.7, 0.02, 0.5, RED, 0, y + 0.01, z); } const l = Math.hypot(zb - za, r), a = Math.atan2(r, zb - za); for (const s of [-1, 1]) { k.box(0.14, 0.35, l, PEARL, s * 1.32, (MD + UD) / 2 - 0.12, 0, { rx: -a }); au.box(0.1, 0.09, l, GOLD, s * 1.32, (MD + UD) / 2 + 0.95, 0, { rx: -a }); for (let i = 0; i <= 8; i++) au.cyl(0.035, 0.035, 0.95, GOLD, s * 1.32, MD + (r * i) / 8 + 0.5, za + ((zb - za) * i) / 8, {}, 6); solid(0.1, 1.1, l, s * 1.32, (MD + UD) / 2 + 0.5, 0, true, -a); au.ball(0.2, GOLD, s * 1.32, MD + 1.2, za - 0.05); } solid(2.6, 0.12, l, 0, (MD + UD) / 2 - 0.06, 0, true, -a); }
    // chandeliers: gold rings hung with crystals (they glow, they are not lamps)
    for (const [x, y, z, r] of [[0, UD - 0.95, -8, 1.0], [0, UD - 0.95, 8, 1.0], [0, TD - 0.8, -0.4, 0.8]]) { au.add(new THREE.TorusGeometry(r, 0.05, 8, 30), GOLD, x, y, z, { rx: Math.PI / 2 }).add(new THREE.TorusGeometry(r * 0.55, 0.05, 8, 24), GOLD, x, y + 0.3, z, { rx: Math.PI / 2 }).cyl(0.03, 0.03, 0.85, GOLD, x, y + 0.45, z, {}, 6); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; L.ball(0.085, 0xffe9b8, x + Math.cos(a) * r, y - 0.1, z + Math.sin(a) * r); if (i % 2) L.ball(0.07, 0xffe9b8, x + Math.cos(a) * r * 0.55, y + 0.18, z + Math.sin(a) * r * 0.55); L.add(new THREE.OctahedronGeometry(0.07), 0xbfe6ff, x + Math.cos(a) * r * 0.8, y - 0.22, z + Math.sin(a) * r * 0.8, { sy: 1.8 }); } }
    // the bar: marble top, golden front, bottles on lit shelves, stools
    k.box(0.9, 1.05, 6, PLUM, 3.4, MD + 0.53, -9).box(1.1, 0.08, 6.2, MARBLE, 3.4, MD + 1.1, -9); au.box(0.05, 0.08, 6.1, GOLD, 2.92, MD + 0.95, -9).box(0.05, 0.08, 6.1, GOLD, 2.92, MD + 0.12, -9); for (let i = 0; i < 7; i++) au.box(0.04, 0.75, 0.06, GOLD, 2.93, MD + 0.52, -11.8 + i * 0.93); solid(1.0, 1.15, 6, 3.4, MD + 0.57, -9);
    for (const y of [0.9, 1.45]) { k.box(0.35, 0.05, 5.4, CREAM, 4.75, MD + y, -9); L.box(0.03, 0.03, 5.4, 0xffb8e8, 4.6, MD + y - 0.05, -9); for (let i = 0; i < 13; i++) k.cyl(0.05, 0.075, 0.3 + (i % 3) * 0.08, [0xff5ca8, 0x9be15d, AQUA, 0xffc928, 0xb388ff, 0xff7a3d][(i * 5 + (y > 1 ? 2 : 0)) % 6], 4.74, MD + y + 0.2, -11.4 + i * 0.4, {}, 9); }
    for (let i = 0; i < 4; i++) { const z = -11.2 + i * 1.5; au.cyl(0.05, 0.28, 0.7, GOLD, 2.2, MD + 0.35, z, {}, 12); k.cyl(0.3, 0.3, 0.14, RED, 2.2, MD + 0.75, z, {}, 18); }
    // sofas round a low table with a treasure bowl, on a round rug
    k.cyl(2.5, 2.5, 0.03, 0x7a5cb8, -2.55, MD + 0.03, -8.6, {}, 40).cyl(2.2, 2.2, 0.035, CREAM, -2.55, MD + 0.032, -8.6, {}, 40);
    for (const z of [-10.7, -6.5]) { const s = z < -8 ? -1 : 1; k.box(3.0, 0.42, 0.95, PEARL, -2.9, MD + 0.28, z).box(3.0, 0.65, 0.28, PEARL, -2.9, MD + 0.68, z + s * 0.42); for (let i = 0; i < 3; i++) k.box(0.92, 0.16, 0.75, CREAM, -3.85 + i * 0.95, MD + 0.55, z - s * 0.08); au.ball(0.2, GOLD, -4.1, MD + 0.8, z + s * 0.15, { sz: 0.5 }).ball(0.2, GOLD, -1.7, MD + 0.8, z + s * 0.15, { sz: 0.5 }); solid(3.0, 0.7, 1.0, -2.9, MD + 0.35, z); }
    k.cyl(0.8, 0.8, 0.07, MARBLE, -2.6, MD + 0.48, -8.6, {}, 26); au.cyl(0.08, 0.4, 0.45, GOLD, -2.6, MD + 0.23, -8.6).cyl(0.36, 0.2, 0.16, GOLD, -2.6, MD + 0.6, -8.6, {}, 18); for (let i = 0; i < 9; i++) L.add(new THREE.OctahedronGeometry(0.08), [0xff5d73, 0x5ce1ff, 0x9be15d, 0xffd23f][i % 4], -2.6 + Math.cos(i * 2.4) * 0.2, MD + 0.72 + (i % 3) * 0.04, -8.6 + Math.sin(i * 2.4) * 0.2);
    // the grand piano
    { const s = new THREE.Shape(); s.moveTo(-0.95, 0); s.lineTo(0.95, 0); s.lineTo(0.95, 0.9); s.bezierCurveTo(0.95, 1.9, 0.2, 1.5, 0.1, 2.3); s.bezierCurveTo(0, 2.8, -0.95, 2.8, -0.95, 2.1); s.closePath(); const body = new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: false }).rotateX(-Math.PI / 2), lid = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }).rotateX(-Math.PI / 2); k.origin(-3.0, MD, 7.6, Math.PI * 0.75); au.origin(-3.0, MD, 7.6, Math.PI * 0.75); k.add(body, INK, 0, 0.75, 0).add(lid, INK, 0, 1.12, 0, { rz: 0.42 }).box(1.7, 0.05, 0.3, 0xe8e4da, 0, 0.98, 0.12); for (let i = 0; i < 12; i++) k.box(0.06, 0.05, 0.18, INK, -0.75 + i * 0.137, 1.02, 0.07); for (const [x, z] of [[-0.75, -0.3], [0.75, -0.3], [-0.5, -2.2]]) au.cyl(0.05, 0.08, 0.75, GOLD, x, 0.37, z); k.box(2.3, 0.14, 0.6, RED, 0, 0.5, 1.0).box(2.0, 0.44, 0.4, INK, 0, 0.23, 1.0); k.at.identity(); au.at.identity(); solid(1.9, 1.2, 2.6, -3.85, MD + 0.6, 8.45, true, 0, Math.PI * 0.75); }
    // the aquarium wall at the front, and a golden statue of a monster under the stairs
    k.box(4.4, 0.7, 1.0, INK, 2.4, MD + 0.35, 11.9).box(4.4, 0.2, 1.0, INK, 2.4, MD + 2.65, 11.9).box(4.3, 0.1, 0.9, 0xd9c48a, 2.4, MD + 0.74, 11.9); for (let i = 0; i < 9; i++) k.cone(0.12, 0.5 + (i % 3) * 0.3, [0x3fbf7a, 0xff7ab8, 0xffa53d][i % 3], 0.6 + i * 0.44, MD + 1.0, 11.9 + ((i % 2) - 0.5) * 0.4, {}, 6); solid(4.4, 2.8, 1.0, 2.4, MD + 1.4, 11.9);
    { const m = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.85, 0.9), new THREE.MeshStandardMaterial({ color: 0x38b8e8, emissive: 0x0c6ca8, emissiveIntensity: 0.7, transparent: true, opacity: 0.42, roughness: 0.05, depthWrite: false })); m.position.set(2.4, MD + 1.66, 11.9); g.add(m); }
    this.fish = new THREE.InstancedMesh(new Kit().ball(0.16, 0xffffff, 0, 0, 0, { sx: 0.55, sz: 1.3 }).cone(0.12, 0.2, 0xffffff, 0, 0, -0.26, { rx: Math.PI / 2, sx: 0.4 }, 5).ball(0.035, INK, 0.07, 0.04, 0.13).ball(0.035, INK, -0.07, 0.04, 0.13).geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), 10); this.fish.frustumCulled = false; for (let i = 0; i < 10; i++) this.fish.setColorAt(i, new THREE.Color([0xff7a3d, 0xffd23f, 0xff5ca8, 0x9be15d, 0xb388ff][i % 5])); inn.add(this.fish);
    // the dance floor of lit tiles
    this.tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.72, 0.05, 0.72), new THREE.MeshBasicMaterial({ toneMapped: false }), 20); { const m4 = new THREE.Matrix4(); for (let i = 0; i < 20; i++) { this.tiles.setMatrixAt(i, m4.makeTranslation(1.6 + (i % 4) * 0.78, MD + 0.04, 5.3 + Math.floor(i / 4) * 0.78)); this.tiles.setColorAt(i, new THREE.Color(0x553388)); } } inn.add(this.tiles);
    au.ball(0.38, 0xd8dce8, 2.8, UD - 0.75, 6.9).cyl(0.02, 0.02, 0.4, GOLD, 2.8, UD - 0.35, 6.9, {}, 5);

    // ---------- upstairs: the cinema, the landing, the bedroom ----------
    k.box(X2 * 2, 0.02, 22, 0x6a4c9a, 0, UD + 0.004, 6.4 - 6.4).box(X2 * 2, 0.024, 6.4, RED, 0, UD + 0.004, -7.6);
    wallX(-4.2, -X2, 1.6, UD, H, false); wallX(-4.2, 3.2, X2, UD, H, false); wallX(4.7, -X2, -0.95, UD, H, false); wallX(4.7, 0.95, X2, UD, H, false);
    for (const [z, y] of [[-8.9, 0.0], [-7.2, 0.0]]) for (let i = 0; i < 4; i++) { const x = -3.2 + i * 1.35; k.box(1.05, 0.4, 0.8, RED, x, UD + 0.35 + y, z).box(1.05, 0.95, 0.24, RED, x, UD + 0.75 + y, z - 0.45, { rx: -0.12 }).box(0.16, 0.6, 0.85, 0x7a1428, x - 0.56, UD + 0.35 + y, z).box(0.16, 0.6, 0.85, 0x7a1428, x + 0.56, UD + 0.35 + y, z); solid(1.1, 0.7, 0.9, x, UD + 0.35, z - 0.1); }
    k.box(5.2, 2.25, 0.1, INK, -1.5, UD + 1.65, -4.34); au.box(5.4, 0.1, 0.14, GOLD, -1.5, UD + 2.82, -4.35).box(5.4, 0.1, 0.14, GOLD, -1.5, UD + 0.5, -4.35);
    { const c = document.createElement('canvas'); c.width = 384; c.height = 164; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.screen = { c, t, last: -1 }; const m = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.1), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(-1.5, UD + 1.65, -4.41); m.rotation.y = Math.PI; inn.add(m); }
    // a red-and-white popcorn cart in the cinema
    k.box(0.8, 0.9, 0.6, RED, 3.5, UD + 0.55, -10.3).box(0.75, 0.6, 0.55, 0xf0dfa0, 3.5, UD + 1.3, -10.3).box(0.9, 0.12, 0.7, RED, 3.5, UD + 1.7, -10.3); for (let i = 0; i < 12; i++) k.ball(0.09, 0xfff2c0, 3.25 + (i % 4) * 0.17, UD + 1.62, -10.5 + Math.floor(i / 4) * 0.2);
    // the round bed under a golden crown, a mirror, a wardrobe full of colours, a golden bath
    k.cyl(1.75, 1.85, 0.4, PLUM, 0, UD + 0.22, 8.1, {}, 40).cyl(1.68, 1.72, 0.3, 0xe2dcd2, 0, UD + 0.56, 8.1, {}, 40).cyl(1.5, 1.7, 0.1, PINK, 0, UD + 0.72, 7.9, {}, 36); for (const x of [-0.6, 0.6]) k.ball(0.38, 0xffffff, x, UD + 0.9, 9.3, { sy: 0.5, sz: 0.7 }); au.ball(0.24, GOLD, 0, UD + 0.95, 9.05, { sy: 0.7 }); solid(3.2, 0.75, 3.2, 0, UD + 0.37, 8.1);
    for (const m of [1, -1]) k.add(new THREE.CylinderGeometry(1.9, 1.9, 1.5, 24, 1, true, -Math.PI * 0.28, Math.PI * 0.56).scale(m, 1, 1), PLUM, 0, UD + 1.0, 8.1); au.add(new THREE.TorusGeometry(0.8, 0.08, 8, 26), GOLD, 0, TD - 0.5, 8.6, { rx: Math.PI / 2 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; au.cone(0.11, 0.3, GOLD, Math.cos(a) * 0.8, TD - 0.34, 8.6 + Math.sin(a) * 0.8); L.ball(0.06, i % 2 ? 0xff5d73 : 0x5ce1ff, Math.cos(a) * 0.86, TD - 0.5, 8.6 + Math.sin(a) * 0.86); }
    k.box(0.7, 2.0, 3.0, TEAK, -3.8, UD + 1.0, 7.2); for (let i = 0; i < 8; i++) k.box(0.4, 1.2, 0.2, [PINK, AQUA, 0xffc928, 0x9be15d, 0xff7a3d, 0xb388ff, RED, 0x3d8bff][i], -3.5, UD + 1.1, 5.95 + i * 0.35); solid(0.7, 2, 3, -3.8, UD + 1, 7.2);
    au.ball(0.9, GOLD, 3.2, UD + 0.5, 6.6, { sy: 0.6, sz: 1.35 }); k.ball(0.8, 0xf2f6ff, 3.2, UD + 0.72, 6.6, { sy: 0.4, sz: 1.3 }); for (let i = 0; i < 10; i++) k.ball(0.14 + (i % 3) * 0.05, 0xffffff, 3.2 + Math.cos(i * 2.2) * 0.45, UD + 1.0, 6.6 + Math.sin(i * 1.7) * 0.75); solid(1.6, 0.9, 2.3, 3.2, UD + 0.45, 6.6);
    // the balcony at the back: a golden telescope and loungers
    au.cyl(0.05, 0.3, 1.0, GOLD, 4.4, UD + 0.5, -16.1).cyl(0.1, 0.16, 1.1, GOLD, 4.4, UD + 1.25, -16.1, { rx: -1.2 }); lounger(1.0, UD, -14.4, Math.PI, PINK); lounger(-0.6, UD, -14.4, Math.PI, AQUA);
    // stairs from the balcony to the top
    { const n = 12, za = -16.6, zb = -11.2, r = TD - UD, x = -3.7; for (let i = 0; i < n; i++) k.box(1.3, 0.12, 0.48, i % 2 ? TEAK : DARKTEAK, x, UD + (r * (i + 1)) / n - 0.06, za + ((zb - za) * (i + 0.5)) / n); const l = Math.hypot(zb - za, r), a = Math.atan2(r, zb - za); for (const s of [-1, 1]) { k.box(0.1, 0.25, l, PEARL, x + s * 0.68, (UD + TD) / 2 - 0.15, (za + zb) / 2, { rx: -a }); au.box(0.07, 0.07, l, GOLD, x + s * 0.68, (UD + TD) / 2 + 0.95, (za + zb) / 2, { rx: -a }); solid(0.08, 1.0, l, x + s * 0.68, (UD + TD) / 2 + 0.5, (za + zb) / 2, true, -a); } solid(1.3, 0.12, l, x, (UD + TD) / 2 - 0.06, (za + zb) / 2, true, -a); }

    // ---------- the top: wheel, hot tub, sun beds, mast ----------
    k.box(4.6, 1.0, 0.7, PEARL, 0, TD + 0.5, 8.3).box(4.7, 0.1, 1.0, INK, 0, TD + 1.02, 8.15, { rx: 0.2 }); solid(4.6, 1.1, 0.7, 0, TD + 0.55, 8.3); for (const [x, c] of [[-1.8, AQUA], [-1.3, 0x9be15d], [-0.85, 0xffc928], [0.85, 0xff5d73], [1.3, AQUA], [1.8, 0xffffff]] as const) L.cyl(0.16, 0.16, 0.05, c, x, TD + 1.1, 8.05, { rx: 0.2 }, 16);
    au.add(new THREE.TorusGeometry(0.45, 0.06, 8, 28), GOLD, 0, TD + 1.12, 7.35, { rx: -0.35 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; au.box(0.05, 0.26, 0.05, GOLD, Math.sin(a) * 0.52, TD + 1.12 + Math.cos(a) * 0.49, 7.35 + Math.cos(a) * 0.17, { rz: -a }); }
    k.box(0.95, 0.2, 0.85, RED, 0, TD + 0.56, 6.2).box(0.95, 1.05, 0.18, RED, 0, TD + 1.1, 5.76, { rx: -0.12 }); au.cyl(0.1, 0.32, 0.5, GOLD, 0, TD + 0.25, 6.2);
    gl.box(5.6, 0.9, 0.04, 0xffffff, 0, TD + 1.55, 9.0, { rx: -0.35 }); for (const s of [-1, 1]) k.box(0.16, 2.7, 0.2, PEARL, s * 3.3, TD + 1.35, 8.6, { rx: -0.12 }).box(0.16, 2.7, 0.2, PEARL, s * 3.3, TD + 1.35, 3.4, { rx: 0.12 }); k.box(7.0, 0.16, 6.6, PEARL, 0, TD + 2.75, 6.0); au.box(7.1, 0.08, 6.7, GOLD, 0, TD + 2.66, 6.0); for (const s of [-1, 1]) L.box(0.08, 0.05, 6.2, 0xffd9a0, s * 3.2, TD + 2.6, 6.0);
    k.cyl(0.12, 0.3, 4.2, PEARL, 0, TD + 4.6, 4.2).ball(0.55, 0xffffff, -1.1, TD + 3.5, 4.2).ball(0.55, 0xffffff, 1.1, TD + 3.5, 4.2).box(2.6, 0.16, 0.2, INK, 0, TD + 4.6, 4.2); L.ball(0.16, 0xff3b4e, 0, TD + 6.8, 4.2);
    this.bar = new THREE.Group(); this.bar.position.set(0, TD + 5.5, 4.2); g.add(this.bar); new Kit().box(2.2, 0.16, 0.26, INK, 0, 0, 0).mesh(this.bar);
    au.cyl(1.55, 1.65, 0.62, GOLD, 0, TD + 0.31, -4.6, {}, 34); k.add(new THREE.TorusGeometry(1.5, 0.13, 8, 36), MARBLE, 0, TD + 0.64, -4.6, { rx: Math.PI / 2 }).box(1.1, 0.3, 0.5, TEAK, 0, TD + 0.15, -2.75); solid(2.9, 0.45, 2.9, 0, TD + 0.12, -4.6);
    const tub = new THREE.Mesh(new THREE.CircleGeometry(1.42, 32).rotateX(-Math.PI / 2), wm); tub.position.set(0, TD + 0.67, -4.6); g.add(tub); this.water.push(tub);
    for (const x of [2.4, 3.6]) lounger(x, TD, 0.6, Math.PI, x > 3 ? PINK : 0xffc928);
    // the helicopter's spot on the front deck
    k.cyl(5.1, 5.1, 0.06, 0x343c52, 0, MD + 0.03, 20.4, {}, 44); au.add(new THREE.RingGeometry(4.5, 4.9, 48).rotateX(-Math.PI / 2), GOLD, 0, MD + 0.07, 20.4); for (const s of [-1, 1]) k.box(0.45, 0.02, 3.4, 0xaab2c0, s * 1.1, MD + 0.065, 20.4); k.box(1.9, 0.02, 0.45, 0xaab2c0, 0, MD + 0.066, 20.4);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; L.ball(0.1, i % 2 ? 0x5cff9a : 0xffd23f, Math.cos(a) * 4.98, MD + 0.12, 20.4 + Math.sin(a) * 4.98); }
    au.cyl(0.35, 0.35, 0.7, GOLD, 0, MD + 0.4, 29, { rz: Math.PI / 2 }); k.box(0.5, 0.4, 0.8, NAVY, 0, MD + 0.2, 29);

    // ---------- the slide: from the very top round into the sea ----------
    const S = this.slideC = new THREE.CatmullRomCurve3([[4.3, TD + 0.3, -7.5], [5.6, TD + 0.05, -7.5], [8.0, 8.6, -7.9], [9.9, 7.2, -10.4], [9.4, 5.9, -13.8], [7.9, 4.9, -16.4], [8.3, 3.8, -19.4], [9.6, 2.5, -22.4], [9.4, 1.3, -25.6], [9.2, 0.85, -28.4]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    {
      const N = 90, M = 10, P: number[] = [], C: number[] = [], up = new THREE.Vector3(0, 1, 0), c0 = new THREE.Color(PINK), c1 = new THREE.Color(0xffc928), ring = (i: number) => { const p = S.getPointAt(i / N), t = S.getTangentAt(i / N), s = new THREE.Vector3().crossVectors(t, up).normalize(), u = new THREE.Vector3().crossVectors(s, t); return Array.from({ length: M + 1 }, (_, j) => { const a = Math.PI + (j / M) * Math.PI; return p.clone().addScaledVector(s, Math.cos(a) * 0.7).addScaledVector(u, Math.sin(a) * 0.6 + 0.28); }); };
      for (let i = 0; i < N; i++) { const a = ring(i), b = ring(i + 1), c = Math.floor(i / 5) % 2 ? c0 : c1; for (let j = 0; j < M; j++) for (const v of [a[j], b[j], a[j + 1], a[j + 1], b[j], b[j + 1]]) { P.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); sg.computeVertexNormals();
      const m = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, side: THREE.DoubleSide })); m.castShadow = true; g.add(m);
      for (const u of [0.3, 0.48, 0.66, 0.84]) { const p = S.getPointAt(u), x = wide(p.z) - 0.1; k.box(p.x - x, 0.1, 0.1, STEEL, (p.x + x) / 2, p.y - 0.4, p.z); if (p.y - 0.4 > MD) k.box(0.1, p.y - 0.4 - MD, 0.1, STEEL, x, (p.y - 0.4 + MD) / 2, p.z); }
    }
    k.mesh(g, { roughness: 0.5 }); { const m = au.mesh(g, { roughness: 0.28, metalness: 0.75 }); m.castShadow = false; } { const m = ce.mesh(g, { roughness: 0.9, emissive: 0xffdcc4, emissiveIntensity: 0.42 }); m.castShadow = false; } { const m = new THREE.Mesh(gl.geo(), glassM); g.add(m); } { const m = new THREE.Mesh(L.geo(), lightM); g.add(m); }
    { const t = signTex('THE GOLDEN GULP', '#1d2a55', '#ffd23f', 1024, 110), m = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 0.82), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); m.position.set(0, 2.55, AFT - 0.03); m.rotation.y = Math.PI; g.add(m); }
    this.prop.position.set(0, -1.1, AFT - 0.4); g.add(this.prop);

    // ---------- who is on board ----------
    const who = (id: string, o: any, x: number, y: number, z: number, ry: number) => { const m = makeMonster({ teeth: 'grin', ...o }); m.g.position.set(x, y, z); m.g.rotation.y = ry; inn.add(m.g); this.folk.push({ id, m, at: new THREE.Vector3(x, y, z), ry, ph: this.folk.length * 2.3, talk: 0 }); return m; };
    { const m = who('captain', { color: 0x2f6fd0, shape: 'pear', eyes: 1, top: 'tuft', size: 0.72 }, -1.7, TD, 6.0, 0.7), h = new Kit(); h.cyl(0.5, 0.42, 0.26, 0xffffff, 0, 0.18, 0, {}, 20).cyl(0.44, 0.46, 0.12, INK, 0, 0.02, 0, {}, 20).box(0.56, 0.05, 0.34, INK, 0, 0, 0.42).ball(0.09, GOLD, 0, 0.14, 0.47); const q = h.mesh(inn); q.position.set(-1.7, TD + m.top * 0.72 + 0.02, 6.0); q.rotation.y = 0.7; }
    who('pianist', { color: 0xb388ff, shape: 'drop', eyes: 2, top: 'floppy', size: 0.62, acc: 'bow', accColor: 0xff5d73 }, -1.88, MD + 0.5, 7.3, Math.PI * 1.75);
    who('barman', { color: 0x9be15d, shape: 'bean', eyes: 3, top: 'antenna', size: 0.8, acc: 'bow', accColor: 0x1f2338 }, 4.2, MD, -9.2, -Math.PI / 2);
    who('dancer', { color: 0xff8a3c, shape: 'round', eyes: 2, top: 'horns', size: 0.62 }, 2.2, MD + 0.06, 6.3, 2.6); who('dancer', { color: 0xff7ab8, shape: 'egg', eyes: 1, top: 'spikes', size: 0.66 }, 3.6, MD + 0.06, 7.6, -2.2);
    who('floater', { color: 0xffd23f, shape: 'squat', eyes: 2, top: 'ears', size: 0.55, acc: 'shades', accColor: 0x1f2338 }, 1.5, POOL - 0.15, -27.2, 0.4);
    this.donut = new THREE.Group(); new Kit().add(new THREE.TorusGeometry(0.72, 0.28, 12, 28).rotateX(Math.PI / 2), 0xe0a060).add(new THREE.TorusGeometry(0.72, 0.29, 10, 28).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(0, 0.13, 0), PINK).mesh(this.donut); inn.add(this.donut);

    this.place();
    // ---------- what you can do on board ----------
    const add = (at: [number, number, number], reach: number, verb: string, use: () => void) => this.spots.push({ at: new THREE.Vector3(...at), u: { p: new THREE.Vector3(), reach, verb: () => verb, use } });
    const sit = (at: [number, number, number], verb: string, s: [number, number, number], face: number, name: string, cam: number, reach = 1.3) => add(at, reach, verb, () => this.hooks?.sit(this.world(...s), this.yaw + face, name, this.yaw + cam));
    add([0, TD, 6.7], 1.7, 'Drive the golden yacht', () => this.hooks?.drive());
    add([3.9, TD, -7.5], 1.5, 'Slide into the sea', () => { const m = this.g.matrixWorld; this.hooks?.slide(new THREE.CatmullRomCurve3(this.slideC.getPoints(44).map((p) => p.applyMatrix4(m)))); });
    sit([0, TD, -2.9], 'Get in the hot tub', [0.4, TD + 0.42, -4.4], 0.3, 'hot tub', 0, 1.6); sit([2.4, TD, 1.3], 'Lie in the sun', [2.4, TD + 0.52, 0.5], 0, 'sun bed', Math.PI); sit([-0.6, UD, -13.7], 'Lie in the sun', [-0.6, UD + 0.52, -14.5], 0, 'sun bed', Math.PI);
    for (const s of [-1, 1]) sit([s * 4.6, MD, -23.6], 'Lie in the sun', [s * 4.9, MD + 0.52, -23.6], -s * Math.PI / 2, 'sun bed', s * Math.PI / 2, 1.4);
    sit([-2.6, MD, -7.3], 'Sit on the sofa', [-2.9, MD + 0.72, -6.8], Math.PI, 'sofa', 0); for (const x of [-3.2, -0.5]) sit([x, UD, -6.4], 'Watch the movie', [x, UD + 0.65, -7.2], 0, 'cinema', Math.PI);
    add([1.6, MD, -9.7], 1.4, 'Get a slime shake', () => { this.speak('barman'); this.onDrink(); }); add([1.7, MD, 5.6], 1.6, 'Dance', () => { this.danceT = 5; this.speak('dancer'); });
    sit([-2.0, MD, 5.9], 'Play the piano', [-2.7, MD + 0.72, 6.48], Math.PI * 1.75, 'piano', Math.PI * 0.6, 1.5); add([4.4, UD, -15.6], 1.3, 'Look through the telescope', () => this.onLook());
    add([-1.7, TD, 5.6], 1.3, 'Talk to the captain', () => this.speak('captain')); add([1.6, MD, -21.9], 1.6, 'Say hi', () => this.speak('floater'));
  }
  private world(x: number, y: number, z: number) { return new THREE.Vector3(x, y, z).applyMatrix4(this.g.matrixWorld); }
  private speak(id: string) { const f = this.folk.find((q) => q.id === id)!, l = LINES[id]; f.talk = 4; say(l[Math.floor(this.t) % l.length], monsterVoice(f.m.seed ?? 11, f.m.size ?? 1)); }
  /** Is this spot on (or right by) the yacht? */
  near(p: THREE.Vector3, d = 0) { const q = this.g.worldToLocal(p.clone()); return q.z > AFT - 5.3 - d && q.z < BOW + 1 + d && Math.abs(q.x) < W + 0.4 + d; }
  /** the water of the pool, if this spot is in it */
  waterAt(x: number, z: number, y: number) { if (this.driven || Math.abs(x - this.pos.x) > 40 || Math.abs(z - this.pos.z) > 40) return null; const q = this.g.worldToLocal(new THREE.Vector3(x, y, z)); return Math.abs(q.x) < 3.2 && q.z > -29.5 && q.z < -21.5 && q.y > MD - 1.2 && q.y < POOL + 0.5 ? this.sea + POOL : null; }
  best(p: THREE.Vector3) {
    if (this.driven || p.y < this.sea + 1 || !this.near(p, 1)) return null;
    let b: { u: Usable; d: number } | null = null;
    for (const s of this.spots) { const q = this.world(s.at.x, s.at.y, s.at.z), d = Math.hypot(q.x - p.x, q.z - p.z); if (Math.abs(q.y - p.y) < 1.2 && d < s.u.reach && (!b || d < b.d)) { s.u.p.copy(q); s.u.p.y += 2.1; b = { u: s.u, d }; } }
    return b;
  }
  /** where you stand after letting go of the wheel, and where you climb on from the water */
  helm() { return this.world(1.2, TD + 0.05, 6.4); }
  stern() { return this.world(0.6, 0.6, AFT - 3); }
  /** left far out at sea: after a minute the captain sails it home */
  sailHome(dt: number, d: number) { if (this.driven || d < 420 || Math.hypot(this.pos.x - BERTH.x, this.pos.z - BERTH.z) < 45) { this.awayT = 0; return; } if ((this.awayT += dt) > 60) { this.pos.set(BERTH.x, this.sea, BERTH.z); this.yaw = 0; this.place(); } }
  /** let go near the pier: it slides back into its place by itself */
  moor() { if (Math.hypot(this.pos.x - BERTH.x, this.pos.z - BERTH.z) < 45) { this.pos.set(BERTH.x, this.sea, BERTH.z); this.yaw = 0; } }
  place() {
    const a = this.yaw / 2;
    // under way nobody stands on it, so its solid parts only have to keep up roughly
    const b = this.body.translation(); if (this.driven && Math.hypot(b.x - this.pos.x, b.z - this.pos.z) < 6) return;
    this.body.setTranslation({ x: this.pos.x, y: this.sea, z: this.pos.z }, true); this.body.setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, true);
    if (!this.driven) { this.g.position.set(this.pos.x, this.sea, this.pos.z); this.g.rotation.set(0, this.yaw, 0, 'YXZ'); this.g.updateMatrixWorld(true); }
  }
  update(dt: number, d: number) {
    this.t += dt; const t = this.t, kid = this.kid; this.bar.rotation.y = t * 1.4; this.inner.visible = d < 110;
    if (d > 110) return;
    for (const f of this.folk) {
      f.talk = Math.max(0, f.talk - dt); const T = t + f.ph, o: any = { emo: f.talk > 0 ? 'laugh' : 'happy', talk: f.talk > 0 ? 1 : 0 };
      if (f.id === 'dancer') { o.hop = Math.abs(Math.sin(T * 4.4)) * 0.22; o.tilt = Math.sin(T * 4.4) * 0.22; o.cheer = 0.5 + 0.5 * Math.sin(T * 2.2); f.m.g.rotation.y = f.ry + Math.sin(T * 1.1) * 1.2; }
      else if (f.id === 'pianist') { o.tilt = Math.sin(T * 2) * 0.16; o.lean = 0.12; o.waveL = 0.35 + 0.3 * Math.sin(T * 9); o.waveR = 0.35 + 0.3 * Math.sin(T * 7 + 1); o.eyesClosed = Math.sin(T * 0.8) > 0; }
      else if (f.id === 'floater') { f.m.g.position.set(1.0 + Math.sin(t * 0.21) * 1.3, POOL - 0.12 + Math.sin(t * 1.6) * 0.05, -26 + Math.cos(t * 0.17) * 2.2); f.m.g.rotation.y = t * 0.12; this.donut.position.copy(f.m.g.position).add(new THREE.Vector3(0, 0.3, 0)); this.donut.rotation.y = -t * 0.12; }
      else if (f.id === 'barman') { o.waveR = 0.5 + 0.5 * Math.sin(T * 6); o.tilt = Math.sin(T * 1.7) * 0.08; } else o.waveR = Math.max(0, Math.sin(T * 0.5));
      poseMonster(f.m, T, o);
    }
    if (d > 60) return;
    for (const [i, w] of this.water.entries()) w.position.y = (i ? TD + 0.67 : POOL) + Math.sin(t * (i ? 6 : 1.8)) * 0.015;
    // the lit tiles, the fish and the movie, a few times a second
    const beat = Math.floor(t * 4), sc = this.screen; if (beat !== sc.last) {
      sc.last = beat; const c = new THREE.Color(); for (let i = 0; i < 20; i++) this.tiles.setColorAt(i, c.setHSL((((i * 7 + beat * 3) % 20) / 20), 0.75, (i + beat) % 3 ? 0.3 : 0.52)); this.tiles.instanceColor!.needsUpdate = true; this.film(sc.c, t); sc.t.needsUpdate = true;
    }
    { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(); for (let i = 0; i < 10; i++) { const a = t * (0.35 + (i % 4) * 0.12) + i * 1.9, s = Math.cos(a); p.set(2.4 + Math.sin(a) * 1.8, MD + 1.1 + (i % 5) * 0.26 + Math.sin(t * 1.3 + i) * 0.05, 11.9 + Math.sin(i * 3) * 0.25); q.setFromEuler(e.set(0, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0)); this.fish.setMatrixAt(i, m.compose(p, q, one)); } this.fish.instanceMatrix.needsUpdate = true; }
    if (!kid) { this.danceT = 0; return; }
    if (this.danceT > 0) { this.danceT -= dt; const u = t * 5; kid.act = this.danceT > 0 ? { emo: 'laugh', cheer: 0.5 + 0.5 * Math.sin(u), hop: Math.abs(Math.sin(u)) * 0.25, spin: Math.floor(this.danceT) % 2 ? u * 1.2 : 0 } : null; }
    if (kid.grounded && !this.driven) { const q = this.g.worldToLocal(kid.position.clone()); if (Math.hypot(q.x - this.bed.x, q.z - this.bed.z) < 1.6 && Math.abs(q.y - this.bed.y) < 0.35) { kid.bounce(9.5); this.onBounce(); } }
  }
  /** The movie in the cinema: a tiny monster runs from a very big pizza. */
  private film(c: HTMLCanvasElement, t: number) {
    const x = c.getContext('2d')!, w = c.width, h = c.height, s = Math.floor(t / 9) % 3; x.fillStyle = ['#8fd8ff', '#2a1b52', '#ffd9a0'][s]; x.fillRect(0, 0, w, h);
    if (s === 1) { x.fillStyle = '#fff'; for (let i = 0; i < 24; i++) x.fillRect((i * 73) % w, (i * 41) % (h - 40), 2, 2); x.beginPath(); x.arc(320, 34, 18, 0, 7); x.fill(); } else { x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const cx = ((i * 120 - t * 22) % 480 + 480) % 480 - 40; x.beginPath(); x.ellipse(cx, 28 + (i % 2) * 16, 26, 10, 0, 0, 7); x.fill(); } }
    x.fillStyle = ['#6cc24a', '#4a3a86', '#e0b060'][s]; x.fillRect(0, h - 34, w, 34); x.fillStyle = '#0003'; for (let i = 0; i < 9; i++) x.fillRect(((i * 60 - t * 150) % 540 + 540) % 540 - 60, h - 20, 26, 5);
    const bx = 100 + Math.sin(t * 1.3) * 24, by = h - 66 + Math.abs(Math.sin(t * 6)) * -14, r = 42; x.save(); x.translate(bx, by); x.rotate(t * 4); x.fillStyle = '#e8a33c'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.fillStyle = '#ffd75a'; x.beginPath(); x.arc(0, 0, r - 6, 0, 7); x.fill(); x.fillStyle = '#d8402c'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(Math.cos(i) * 22, Math.sin(i * 1.9) * 22, 7, 0, 7); x.fill(); } x.restore();
    const kx = 250 + Math.sin(t * 0.9) * 40, ky = h - 48 - Math.abs(Math.sin(t * 9)) * 18; x.fillStyle = ['#ff5ca8', '#9be15d', '#7a5cff'][s]; x.beginPath(); x.ellipse(kx, ky, 17, 20, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(kx - 4, ky - 6, 8, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(kx - 6, ky - 6, 4, 0, 7); x.fill(); x.fillStyle = '#5a1230'; x.beginPath(); x.ellipse(kx, ky + 8, 7, 5, 0, 0, 7); x.fill();
  }
}

/** The pier: white planks, a red carpet between golden posts, an arch, and the steps up to the yacht's deck. */
export function buildPier(parent: THREE.Object3D, RAPIER: R, world: World) {
  const k = new Kit(), au = new Kit(), L = new Kit(), { x, half, z0, z1, y } = PIER, len = z1 - z0, zc = (z0 + z1) / 2;
  const solid = (w: number, h: number, d: number, px: number, py: number, pz: number, rx = 0) => { const h2 = world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(px, py, pz).setRotation({ x: Math.sin(rx / 2), y: 0, z: 0, w: Math.cos(rx / 2) })).handle; thin.add(h2); };
  k.box(half * 2, 0.25, len, 0xc4bfb4, x, y - 0.125, zc); solid(half * 2, 0.25, len, x, y - 0.125, zc); k.box(1.9, 0.03, len - 1, RED, x, y + 0.016, zc); for (const s of [-1, 1]) au.box(0.07, 0.035, len - 1, GOLD, x + s * 0.93, y + 0.018, zc);
  for (let z = z0 + 6; z < z1; z += 9) for (const s of [-1, 1]) k.cyl(0.22, 0.22, 12, 0x9a948a, x + s * 1.6, y - 6.1, z, {}, 9);
  for (let z = z0 + 3, i = 0; z < z1; z += 4.4, i++) for (const s of [-1, 1]) { if (s > 0 && z > 503 && z < 516) continue; au.cyl(0.05, 0.16, 1.0, GOLD, x + s * 1.8, y + 0.5, z, {}, 10).ball(0.11, GOLD, x + s * 1.8, y + 1.05, z); for (let q = 0; q < 6; q++) { const u = (q + 0.5) / 6; if (z + 4.4 < z1 && !(s > 0 && z + 4.4 > 503 && z < 516)) k.ball(0.06, RED, x + s * 1.8, y + 0.98 - Math.sin(u * Math.PI) * 0.32, z + u * 4.4, { sz: 6.2 }); } if (i % 4 === 0) { k.cyl(0.06, 0.09, 3.2, 0x2a3358, x + s * 1.88, y + 1.6, z, {}, 8); L.ball(0.3, 0xffe2a8, x + s * 1.88, y + 3.35, z); } }
  // a ramp from the sand, the arch
  k.box(half * 2, 0.2, 5, 0xc4bfb4, x, (y - 0.35) / 2 - 0.02, z0 - 2.2, { rx: -0.18 }); solid(half * 2, 0.2, 5, x, (y - 0.35) / 2 - 0.02, z0 - 2.2, -0.18);
  for (const s of [-1, 1]) { au.cyl(0.24, 0.3, 4.6, GOLD, x + s * 2.4, 2.3, z0 + 1, {}, 14).ball(0.42, GOLD, x + s * 2.4, 4.8, z0 + 1); solid(0.5, 4.6, 0.5, x + s * 2.4, 2.3, z0 + 1); }
  // the steps up, along the pier, and the landing at the yacht's gate
  const zs = 504.6, ze = 511.4, X = x + 1.1, n = 12, top = MD - 1.25; for (let i = 0; i < n; i++) { const yy = y + ((top - y) * (i + 1)) / n, zz = zs + ((ze - zs) * (i + 0.5)) / n; k.box(1.7, 0.14, 0.62, 0xc9c5cc, X, yy - 0.07, zz).box(1.2, 0.02, 0.64, RED, X, yy + 0.01, zz); }
  { const r = top - y, l = Math.hypot(ze - zs, r), a = Math.atan2(r, ze - zs); solid(1.7, 0.12, l, X, (y + top) / 2 - 0.06, (zs + ze) / 2, -a); for (const s of [-1, 1]) { au.box(0.08, 0.08, l, GOLD, X + s * 0.85, (y + top) / 2 + 0.95, (zs + ze) / 2, { rx: -a }); for (let i = 0; i <= 6; i++) au.cyl(0.035, 0.035, 0.95, GOLD, X + s * 0.85, y + (r * i) / 6 + 0.5, zs + ((ze - zs) * i) / 6, {}, 6); } }
  k.box(3.3, 0.16, 2.6, 0xc9c5cc, x + 1.85, top - 0.08, 512.7).box(3.3, 0.02, 1.5, RED, x + 1.85, top + 0.01, 513); solid(3.3, 0.16, 2.6, x + 1.85, top - 0.08, 512.7); for (const s of [-1, 1]) k.cyl(0.14, 0.14, top - y, 0xc9c5cc, x + 1 + s * 0.6, (top + y) / 2, 513.6);
  k.mesh(parent, { roughness: 0.7 }); au.mesh(parent, { roughness: 0.3, metalness: 0.7 }); parent.add(new THREE.Mesh(L.geo(), lightM));
  const t = signTex('★ GOLDEN MARINA ★', '#8a1530', '#ffd23f', 1024, 190), sg = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.0), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.6 })); sg.position.set(x, 4.5, z0 + 1); sg.rotation.y = Math.PI; parent.add(sg);
}
