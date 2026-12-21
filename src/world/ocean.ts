// The beach and the sea, south of the city: sand with umbrellas, palms and sunbathing
// monsters, a wooden dock with a boat to drive, fish monsters that leap out of the
// waves, and under the water a reef with coral, seaweed, fish schools, jellyfish,
// a big friendly whale and a treasure chest.
import * as THREE from 'three';
import { thin } from '../engine/thin';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { R } from '../engine/physics';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import type { Usable } from './interiors';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
// @ts-ignore
import { waterMat } from './v2/water.js';
// @ts-ignore
import { RIVER } from './v2/geo.js';

type World = InstanceType<R['World']>;
export const OCEAN_Y = -1.25;
/** The sea floor mesh covers this; the water reaches further out to the horizon. */
export const SEA = { x0: -228, x1: 1600, z0: 390, z1: 1400 };
const CELL = 6;
const std = (color: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });

let seed = 98765;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a: number, b: number) => a + (b - a) * rnd();
const pick = <T,>(a: T[]) => a[(rnd() * a.length) | 0];
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const n2 = (x: number, z: number) => Math.sin(x * 0.07 + Math.sin(z * 0.05) * 2) * Math.cos(z * 0.06 + Math.sin(x * 0.04)) ;

// the river runs on past its last point into the sea
const RIV: [number, number][] = (() => { const a = RIVER[RIVER.length - 2], b = RIVER[RIVER.length - 1], out: [number, number][] = RIVER.slice(-30).map((p: number[]) => [p[0], p[1]] as [number, number]); for (let k = 1; k < 40; k++) out.push([b[0] + (b[0] - a[0]) * k * 2.5, b[1] + (b[1] - a[1]) * k * 2.5]); return out; })();
const riverD = (x: number, z: number) => { let d = 1e9; for (const p of RIV) d = Math.min(d, (p[0] - x) ** 2 + (p[1] - z) ** 2); return Math.sqrt(d); };

/** Height of the sand / sea floor. Dry sand near the city, a gentle wading slope, then deeper and deeper. */
function floorShape(x: number, z: number) {
  const t = z - SEA.z0;
  let y = t < 60 ? -0.27 - 1.5 * ss(0, 60, t) : t < 140 ? -1.77 - 5.5 * ss(60, 140, t) : t < 280 ? -7.3 - 9 * ss(140, 280, t) : -16.3 - 4 * ss(280, 600, t);
  y += n2(x, z) * Math.min(1, t / 80) * 0.6 + Math.sin(x * 0.9) * Math.sin(z * 0.7) * 0.05;
  // a reef: a ridge of rock and coral rising near the dock
  const reef = Math.exp(-(((x - 70) / 140) ** 2) - (((z - 660) / 60) ** 2));
  y += reef * 6;
  // the river's channel into the sea
  if (z < 480) { const rd = riverD(x, z); if (rd < 16) y = Math.min(y, -2.85 + 1.4 * ss(8, 16, rd)); }
  // the coast bends inland at both ends so the sea floor meets the land
  const side = Math.max(ss(-110, -228, x), ss(1450, SEA.x1, x));
  return y + (-0.27 - y) * side;
}
let grid: Float32Array | null = null;
const NX = Math.round((SEA.x1 - SEA.x0) / CELL), NZ = Math.round((SEA.z1 - SEA.z0) / CELL);
function ensure() {
  if (grid) return grid;
  grid = new Float32Array((NX + 1) * (NZ + 1));
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) grid[j * (NX + 1) + i] = floorShape(SEA.x0 + i * CELL, SEA.z0 + j * CELL);
  return grid;
}
/** Sea floor (or sand) height; null outside the beach area. */
export function seaFloor(x: number, z: number): number | null {
  if (x <= SEA.x0 || x >= SEA.x1 || z <= SEA.z0 || z >= SEA.z1) return null;
  const g = ensure(), fx = (x - SEA.x0) / CELL, fz = (z - SEA.z0) / CELL;
  const i = Math.min(NX - 1, Math.floor(fx)), j = Math.min(NZ - 1, Math.floor(fz)), u = fx - i, v = fz - j;
  const a = g[j * (NX + 1) + i], b = g[j * (NX + 1) + i + 1], c = g[(j + 1) * (NX + 1) + i], d = g[(j + 1) * (NX + 1) + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** Is there sea here (the floor under the surface)? */
export function oceanAt(x: number, z: number) { const f = seaFloor(x, z); return f != null && f < OCEAN_Y - 0.02; }

// ---------- little builders ----------
function eyes(parent: THREE.Object3D, y: number, z: number, r: number, gap: number) {
  const w = std(0xffffff, { roughness: 0.2 }), p = std(0x1b1b2f, { roughness: 0.2 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), w); e.position.set(s * gap, y, z); parent.add(e); const pp = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 10, 8), p); pp.position.set(s * gap, y, z + r * 0.62); parent.add(pp); }
}
function makeFish(color: number, size: number) {
  const g = new THREE.Group(), m = std(color, { roughness: 0.35 }), fin = std(new THREE.Color(color).offsetHSL(0.08, 0, 0.1).getHex(), { roughness: 0.4, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 12), m); body.scale.set(0.7, 0.85, 1.2); g.add(body);
  const tail = new THREE.Group(); tail.position.z = -0.55; g.add(tail);
  const t = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 3), fin); t.rotation.x = Math.PI / 2; t.scale.set(0.2, 1, 1.2); t.position.z = -0.2; t.rotation.z = Math.PI / 2; tail.add(t);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 3), fin); top.position.set(0, 0.45, -0.05); top.scale.z = 0.3; g.add(top);
  eyes(g, 0.15, 0.42, 0.16, 0.2);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 10, Math.PI), std(0x3a1f3a)); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.12, 0.58); g.add(mouth);
  g.scale.setScalar(size);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return { g, tail };
}
function makeWhale() {
  const g = new THREE.Group(), blue = std(0x4a7fd8, { roughness: 0.5 }), belly = std(0xdfe9ff, { roughness: 0.6 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 20), blue); b.scale.set(1, 0.85, 2.3); g.add(b);
  const be = new THREE.Mesh(new THREE.SphereGeometry(2.6, 28, 16), belly); be.scale.set(0.95, 0.6, 2.1); be.position.y = -0.9; g.add(be);
  const tail = new THREE.Group(); tail.position.z = -6.4; g.add(tail);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 8), blue); f.scale.set(1.3, 0.18, 0.7); f.position.set(s * 1.4, 0, -0.8); f.rotation.y = s * 0.5; tail.add(f); }
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), blue); f.scale.set(1.6, 0.15, 0.7); f.position.set(s * 2.9, -1.2, 1.8); f.rotation.z = s * 0.4; g.add(f); }
  eyes(g, 0.6, 5.6, 0.45, 1.3);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.12, 8, 24, Math.PI), std(0x1b1b2f)); smile.rotation.z = Math.PI; smile.position.set(0, -0.3, 6.1); smile.rotation.x = -0.3; g.add(smile);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return { g, tail };
}
function makeBoat() {
  const g = new THREE.Group(), hullM = std(0xff7a59, { roughness: 0.4 }), white = std(0xfffbef), wood = std(0xb07a4a, { roughness: 0.8 }), dark = std(0x2a2440);
  // a hull: a squashed half-capsule, a white rim, benches, a motor at the back
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), hullM); hull.scale.set(1.5, 0.9, 3.4); hull.position.y = 0.55; g.add(hull);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 8, 40), white); rim.rotation.x = Math.PI / 2; rim.scale.set(1.5, 3.4, 1); rim.position.y = 0.58; g.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 28), wood); floor.rotation.x = -Math.PI / 2; floor.scale.set(1.3, 3.1, 1); floor.position.y = 0.12; g.add(floor);
  for (const z of [-1.2, 0.6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.5), wood); b.position.set(0, 0.42, z); g.add(b); }
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.5), dark); motor.position.set(0, 0.8, -3.3); g.add(motor);
  const prop = new THREE.Group(); prop.position.set(0, -0.2, -3.4); g.add(prop);
  for (const a of [0, 2.1, 4.2]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.05), dark); bl.position.y = 0.18; bl.rotation.z = a; const h = new THREE.Group(); h.rotation.z = a; h.add(bl); prop.add(h); }
  eyes(g, 0.85, 3.25, 0.22, 0.42);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return { g, prop, seat: new THREE.Vector3(0, 0.55, -1.2) };
}

export class Ocean {
  readonly group = new THREE.Group();
  readonly dockBase = new THREE.Vector3(40, 0, 405);
  /** the dock's deck: x, z extents and height */
  readonly deck = { x0: 38, x1: 42, z0: 400, z1: 560, y: 0.55, tx0: 30, tx1: 50, tz0: 548, tz1: 566 };
  readonly boat: ReturnType<typeof makeBoat> & { yaw: number; pos: THREE.Vector3; speed: number; driven: boolean };
  private jumpers: { g: THREE.Group; tail: THREE.Object3D; t: number; dur: number; a: THREE.Vector3; b: THREE.Vector3; h: number; on: boolean }[] = [];
  private schools: { im: THREE.InstancedMesh; c: THREE.Vector3; r: number; n: number; sp: number; ph: number }[] = [];
  private whale: ReturnType<typeof makeWhale>;
  private jellies: { g: THREE.Group; base: THREE.Vector3; ph: number }[] = [];
  private chest: { lid: THREE.Object3D; p: THREE.Vector3; open: number; t: number };
  private balls: { body: InstanceType<R['RigidBody']>; m: THREE.Mesh }[] = [];
  private sunbathers: { m: any; ph: number; p: THREE.Vector3 }[] = [];
  private t = 0;
  private jumpT = 2;
  private voiceCool = 0;
  readonly underside: THREE.Mesh;
  readonly water: THREE.Mesh;
  private sway = { value: 0 };

  constructor(scene: THREE.Scene, RAPIER: R, world: World, private sp: Sparkles, private fx: Particles) {
    scene.add(this.group);
    const g = ensure();
    // ---------- sand and sea floor ----------
    {
      const n = (NX + 1) * (NZ + 1), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      const dry = new THREE.Color(0xf6e3ae), wet = new THREE.Color(0xd8bd85), under = new THREE.Color(0xe6d6a6), deep = new THREE.Color(0x7fb8b0), grass = new THREE.Color(0x86c96c), c = new THREE.Color();
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
        const k = j * (NX + 1) + i, x = SEA.x0 + i * CELL, z = SEA.z0 + j * CELL, y = g[k];
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = x / 4; uv[k * 2 + 1] = z / 4;
        c.copy(dry).lerp(grass, ss(16, 0, z - SEA.z0)).lerp(wet, ss(-0.9, -1.3, y)).lerp(under, ss(-1.3, -2.5, y)).lerp(deep, ss(-6, -18, y));
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      }
      const idx = new Uint32Array(NX * NZ * 6); let q = 0;
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c2 = a + NX + 1, d = c2 + 1; idx[q++] = a; idx[q++] = c2; idx[q++] = b; idx[q++] = b; idx[q++] = c2; idx[q++] = d; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = true; this.group.add(m);
      world.createCollider(RAPIER.ColliderDesc.trimesh(pos, idx)!);
    }
    // ---------- the sea: see-through near you, a mirror far away; and its underside seen from below ----------
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4200, 2400, 1, 1), waterMat({ worldUv: true, uvScale: [0.045, 0.045], flow: [0.006, 0.014], bump: 0.55, deep: 0x074a86, shallow: 0x18a6c6, alpha: 0.72 }));
    water.rotation.x = -Math.PI / 2; water.position.set(700, OCEAN_Y, SEA.z0 + 1200 - 22); water.renderOrder = 2; this.group.add(water); this.water = water;
    this.underside = new THREE.Mesh(new THREE.PlaneGeometry(4200, 2400), new THREE.MeshBasicMaterial({ color: 0x8fe0ff, transparent: true, opacity: 0.6, side: THREE.BackSide, depthWrite: false, fog: true }));
    this.underside.rotation.x = -Math.PI / 2; this.underside.position.copy(water.position); this.underside.position.y -= 0.01; this.group.add(this.underside);

    this.beach(RAPIER, world);
    this.dock(RAPIER, world);
    const b = makeBoat();
    this.boat = Object.assign(b, { yaw: Math.PI / 2, pos: new THREE.Vector3(47, OCEAN_Y, 538), speed: 0, driven: false });
    this.group.add(b.g);
    this.reef();
    this.whale = makeWhale(); this.group.add(this.whale.g);
    // treasure on the reef
    {
      const cg = new THREE.Group(), wood = std(0x8a5a2b, { roughness: 0.8 }), gold = std(0xffc928, { metalness: 0.8, roughness: 0.3 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.0), wood); box.position.y = 0.45; cg.add(box);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.15, 1.05), gold); band.position.y = 0.6; cg.add(band);
      const lid = new THREE.Group(); lid.position.set(0, 0.9, -0.5); cg.add(lid);
      const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.6, 16, 1, false, 0, Math.PI), wood); lm.rotation.z = Math.PI / 2; lm.position.z = 0.5; lid.add(lm);
      const coins = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), std(0xffd23f, { metalness: 0.9, roughness: 0.2, emissive: 0x6a4a00 })); coins.scale.set(1.1, 0.35, 0.7); coins.position.y = 0.85; cg.add(coins);
      const p = new THREE.Vector3(10, 0, 640); p.y = seaFloor(p.x, p.z)!; cg.position.copy(p); cg.rotation.y = 0.4; this.group.add(cg);
      this.chest = { lid, p, open: 0, t: 0 };
    }
    // fish that leap out of the waves
    for (let k = 0; k < 6; k++) { const f = makeFish(pick([0xff7a59, 0xffc928, 0x5ce1e6, 0xff5ca8, 0x9be15d, 0xb388ff]), rr(0.9, 1.5)); f.g.visible = false; this.group.add(f.g); this.jumpers.push({ g: f.g, tail: f.tail, t: 0, dur: 1, a: new THREE.Vector3(), b: new THREE.Vector3(), h: 4, on: false }); }
  }

  private beach(RAPIER: R, world: World) {
    const sandY = (x: number, z: number) => seaFloor(x, z) ?? -0.27;
    // palm trees: a leaning trunk and a crown of fronds
    const trunkG = new THREE.CylinderGeometry(0.22, 0.38, 7, 8, 6); { const p = trunkG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 3.5; p.setX(i, p.getX(i) + (y / 7) ** 2 * 1.4); p.setY(i, y); } trunkG.computeVertexNormals(); }
    const frond = (a: number) => { const f = new THREE.PlaneGeometry(0.9, 3.6, 1, 6); f.translate(0, 1.8, 0); const p = f.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 3.6; p.setZ(i, -v * v * 1.6); p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, v * 1.1 + 0.05))); } f.rotateX(-1.25); f.rotateY(a); f.translate(1.4, 7, 0); return f; };
    const crown = mergeGeometries([0, 1, 2, 3, 4, 5, 6].map((k) => frond(k * 0.9)));
    const nuts = mergeGeometries([0, 2, 4].map((k) => new THREE.SphereGeometry(0.22, 8, 6).translate(1.4 + Math.cos(k) * 0.3, 6.7, Math.sin(k) * 0.3)));
    const palms: THREE.Matrix4[] = [];
    for (let k = 0; k < 70; k++) {
      const x = rr(-100, 700), z = rr(SEA.z0 + 4, SEA.z0 + 30);
      if (Math.abs(x - 40) < 8 || riverD(x, z) < 22) continue;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, sandY(x, z) - 0.2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0)), new THREE.Vector3().setScalar(rr(0.9, 1.3)));
      palms.push(m); thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(2, 0.4).setTranslation(x, sandY(x, z) + 2, z)).handle);
    }
    const frondM = std(0x3fae4a, { side: THREE.DoubleSide, roughness: 0.7 });
    frondM.onBeforeCompile = (sh) => { sh.uniforms.uSway = this.sway; sh.vertexShader = 'uniform float uSway;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float h = max(0.0, position.y - 6.5); float ph = instanceMatrix[3][0] * 0.3 + instanceMatrix[3][2] * 0.2; transformed.x += sin(uSway * 1.4 + ph) * 0.08 * h * h; transformed.z += cos(uSway * 1.1 + ph) * 0.05 * h * h; }'); };
    for (const [geo, mat] of [[trunkG, std(0x9a7650, { roughness: 0.95 })], [crown, frondM], [nuts, std(0x6a4a2a)]] as const) {
      const im = new THREE.InstancedMesh(geo, mat, palms.length); palms.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.computeBoundingSphere(); this.group.add(im);
    }
    // umbrellas, towels, a sandcastle, a lifeguard tower
    const cols = [0xff5ca8, 0xffc928, 0x5ce1e6, 0x9be15d, 0xff7a59, 0xb388ff];
    for (let k = 0; k < 14; k++) {
      const x = -60 + k * 34 + rr(-6, 6), z = SEA.z0 + rr(10, 26), y = sandY(x, z), c = pick(cols);
      if (Math.abs(x - 40) < 8 || riverD(x, z) < 22) continue;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), std(0xffffff)); pole.position.set(x, y + 1.3, z); this.group.add(pole);
      const top = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.7, 12, 1, true), std(c, { side: THREE.DoubleSide, roughness: 0.6 })); top.position.set(x, y + 2.6, z); top.castShadow = true; this.group.add(top);
      const towel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 2.0), std(pick(cols), { roughness: 0.9 })); towel.position.set(x + 1.2, y + 0.04, z + 0.5); towel.rotation.y = rr(-0.3, 0.3); this.group.add(towel);
      if (k % 2 === 0) {
        const m = makeMonster({ color: pick(cols), shape: pick(['round', 'pear', 'egg', 'bean']), eyes: 1 + (k % 3), top: pick(['horns', 'antenna', 'ears', 'tuft']), size: 0.7 });
        m.g.position.set(x + 1.2, y + 0.3, z + 0.5); m.g.rotation.set(-1.35, towel.rotation.y + Math.PI, 0, 'YXZ'); this.group.add(m.g);
        this.sunbathers.push({ m, ph: k, p: m.g.position.clone() });
      }
    }
    const sand = std(0xf0d89a, { roughness: 1 });
    { const x = 0, z = SEA.z0 + 34, y = sandY(x, z); const c = new THREE.Group(); c.position.set(x, y, z); this.group.add(c);
      for (const [px, pz, r, h] of [[0, 0, 1.2, 1.6], [-1.6, -1.6, 0.6, 2.2], [1.6, -1.6, 0.6, 2.2], [-1.6, 1.6, 0.6, 2.2], [1.6, 1.6, 0.6, 2.2]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 12), sand); t.position.set(px, h / 2, pz); c.add(t); const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 1.15, r * 1.3, 12), sand); cap.position.set(px, h + r * 0.65, pz); c.add(cap); }
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), std(0xff5ca8, { side: THREE.DoubleSide })); flag.position.set(0.3, 3.1, 0); c.add(flag); }
    { const x = 120, z = SEA.z0 + 18, y = sandY(x, z), w = std(0xffffff), r = std(0xff4d6d);
      for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.5, 0.2), w); l.position.set(x + px, y + 1.75, z + pz); this.group.add(l); }
      const hut = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2.6), r); hut.position.set(x, y + 4.4, z); hut.castShadow = true; this.group.add(hut);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.1, 4), w); roof.rotation.y = Math.PI / 4; roof.position.set(x, y + 5.9, z); this.group.add(roof);
      world.createCollider(RAPIER.ColliderDesc.cuboid(1.3, 2.6, 1.3).setTranslation(x, y + 2.6, z)); }
    // beach balls you can kick about
    for (let k = 0; k < 3; k++) {
      const x = -20 + k * 30, z = SEA.z0 + 22, y = sandY(x, z) + 1;
      const c = document.createElement('canvas'); c.width = 256; c.height = 64; const cx = c.getContext('2d')!; ['#ff5ca8', '#ffffff', '#ffc928', '#ffffff', '#5ce1e6', '#ffffff'].forEach((s, i) => { cx.fillStyle = s; cx.fillRect(i * 43, 0, 43, 64); });
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), std(0xffffff, { map: tx, roughness: 0.35 })); m.castShadow = true; this.group.add(m);
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinearDamping(0.3).setAngularDamping(0.3));
      world.createCollider(RAPIER.ColliderDesc.ball(0.55).setRestitution(0.75).setDensity(0.08), body);
      this.balls.push({ body, m });
    }
  }

  private dock(RAPIER: R, world: World) {
    const d = this.deck, wood = std(0xb07a4a, { roughness: 0.85 }), post = std(0x7a5236, { roughness: 0.9 });
    const plank = (x0: number, x1: number, z0: number, z1: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.25, z1 - z0), wood); m.position.set((x0 + x1) / 2, d.y - 0.125, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; this.group.add(m);
      world.createCollider(RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, 0.125, (z1 - z0) / 2).setTranslation((x0 + x1) / 2, d.y - 0.125, (z0 + z1) / 2));
    };
    plank(d.x0, d.x1, d.z0, d.tz0); plank(d.tx0, d.tx1, d.tz0, d.tz1);
    // planks lines
    for (let z = d.z0; z < d.tz0; z += 0.9) { const l = new THREE.Mesh(new THREE.BoxGeometry(4, 0.02, 0.05), post); l.position.set(40, d.y + 0.005, z); this.group.add(l); }
    const pg = new THREE.CylinderGeometry(0.16, 0.18, 1, 8);
    const addPost = (x: number, z: number, rail = true) => {
      const fy = seaFloor(x, z) ?? -0.27, h = d.y + (rail ? 1.0 : 0) - fy;
      const p = new THREE.Mesh(pg, post); p.scale.y = h; p.position.set(x, fy + h / 2, z); p.castShadow = true; this.group.add(p);
      if (rail) world.createCollider(RAPIER.ColliderDesc.cylinder(0.5, 0.18).setTranslation(x, d.y + 0.5, z));
    };
    for (let z = d.z0 + 2; z < d.tz0; z += 6) { addPost(d.x0, z); addPost(d.x1, z); }
    for (let x = d.tx0; x <= d.tx1; x += 5) { addPost(x, d.tz1); }
    addPost(d.tx0, d.tz0); addPost(d.tx1, d.tz0);
    // rope rails along the walkway (solid, so you don't fall off by accident; the end is open for diving)
    const rope = std(0xe8d9b0);
    for (const x of [d.x0, d.x1]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, d.tz0 - d.z0 - 2, 6), rope); r.rotation.x = Math.PI / 2; r.position.set(x, d.y + 0.9, (d.z0 + 2 + d.tz0) / 2); this.group.add(r);
      world.createCollider(RAPIER.ColliderDesc.cuboid(0.06, 0.5, (d.tz0 - d.z0 - 2) / 2).setTranslation(x, d.y + 0.5, (d.z0 + 2 + d.tz0) / 2));
    }
    const sign = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#23305a'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#ffc928'; x.font = '700 64px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⚓ MONSTER DOCK', 256, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false })); })();
    sign.position.set(40, 3.2, d.z0 + 1); sign.rotation.y = Math.PI; this.group.add(sign);
    for (const x of [d.x0, d.x1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 8), post); p.position.set(x, 1.6 + (seaFloor(x, d.z0 + 1) ?? 0) * 0, d.z0 + 1); this.group.add(p); }
  }

  private reef() {
    const cols = [0xff5ca8, 0xff7a59, 0xffc928, 0xb388ff, 0x5ce1e6, 0xff8fab, 0x9be15d];
    const branch = mergeGeometries([[0, 0, 0, 0.18, 1.6], [0.35, 0.8, 0.5, 0.12, 1.0], [-0.4, 0.7, -0.6, 0.12, 1.1], [0.1, 1.2, -0.7, 0.1, 0.8]].map(([x, y, rz, r, h]) => new THREE.CylinderGeometry(r * 0.7, r, h, 7).translate(0, h / 2, 0).rotateZ(rz).translate(x, y * 0.5, 0)));
    const brain = new THREE.SphereGeometry(0.8, 14, 10).scale(1, 0.7, 1);
    const fan = new THREE.CircleGeometry(1, 16, 0, Math.PI).translate(0, 0.1, 0);
    const weed = (() => { const g = new THREE.PlaneGeometry(0.35, 3, 1, 8); g.translate(0, 1.5, 0); return g; })();
    const lists: Record<string, { m: THREE.Matrix4; c: number }[]> = { branch: [], brain: [], fan: [], weed: [] };
    for (let k = 0; k < 2600; k++) {
      const x = rr(-160, 420), z = rr(480, 900), y = seaFloor(x, z);
      if (y == null || y > OCEAN_Y - 1.5) continue;
      const reef = Math.exp(-(((x - 70) / 140) ** 2) - (((z - 660) / 60) ** 2));
      const r = rnd();
      const kind = r < 0.45 ? 'weed' : rnd() > reef + 0.15 ? null : r < 0.7 ? 'branch' : r < 0.88 ? 'brain' : 'fan';
      if (!kind) continue;
      // everything stays under the surface
      const s = Math.min(kind === 'weed' ? rr(0.7, 1.8) : rr(0.6, 1.8), (OCEAN_Y - y - 0.6) / (kind === 'weed' ? 3 : 1.6));
      if (s < 0.35) continue;
      lists[kind].push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.1, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0)), new THREE.Vector3(s, s, s)), c: kind === 'weed' ? pick([0x2f9e44, 0x3fae4a, 0x6bbf3a]) : pick(cols) });
    }
    const weedM = std(0xffffff, { side: THREE.DoubleSide, roughness: 0.8 });
    weedM.onBeforeCompile = (sh) => { sh.uniforms.uSway = this.sway; sh.vertexShader = 'uniform float uSway;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float h = position.y; float ph = instanceMatrix[3][0] * 0.5 + instanceMatrix[3][2] * 0.3; transformed.x += sin(uSway * 1.2 + ph + h) * 0.12 * h; transformed.z += cos(uSway * 0.9 + ph) * 0.08 * h; }'); };
    const mats: Record<string, THREE.Material> = { branch: std(0xffffff, { roughness: 0.6 }), brain: std(0xffffff, { roughness: 0.8 }), fan: std(0xffffff, { side: THREE.DoubleSide, roughness: 0.6 }), weed: weedM };
    const geos: Record<string, THREE.BufferGeometry> = { branch, brain, fan, weed };
    const c = new THREE.Color();
    for (const k of Object.keys(lists)) { const L = lists[k]; const im = new THREE.InstancedMesh(geos[k], mats[k], L.length); L.forEach((o, i) => { im.setMatrixAt(i, o.m); im.setColorAt(i, c.set(o.c)); }); im.computeBoundingSphere(); this.group.add(im); }
    // schools of little fish
    const fishG = mergeGeometries([new THREE.SphereGeometry(0.2, 8, 6).scale(0.6, 0.8, 1.3), new THREE.ConeGeometry(0.15, 0.25, 3).rotateX(-Math.PI / 2).translate(0, 0, -0.3)]);
    for (let k = 0; k < 10; k++) {
      const x = rr(-100, 300), z = rr(560, 820), fl = seaFloor(x, z) ?? -10;
      if (fl > OCEAN_Y - 3) continue;
      const im = new THREE.InstancedMesh(fishG, std(pick(cols), { roughness: 0.3, emissive: 0x111111 }), 14); im.frustumCulled = false; this.group.add(im);
      this.schools.push({ im, c: new THREE.Vector3(x, (fl + OCEAN_Y) / 2, z), r: rr(3, 8), n: 14, sp: rr(0.3, 0.6) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * 6 });
    }
    // glowing jellyfish
    const jm = new THREE.MeshStandardMaterial({ color: 0xff9ee8, emissive: 0xff5cd0, emissiveIntensity: 0.6, transparent: true, opacity: 0.7, roughness: 0.2 });
    for (let k = 0; k < 14; k++) {
      const x = rr(-80, 260), z = rr(560, 820), fl = seaFloor(x, z) ?? -10; if (fl > OCEAN_Y - 3) continue;
      const g = new THREE.Group(); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), jm); g.add(dome);
      for (let t = 0; t < 5; t++) { const te = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.01, 1.2, 4), jm); te.position.set(Math.cos(t * 1.3) * 0.25, -0.6, Math.sin(t * 1.3) * 0.25); g.add(te); }
      eyes(g, 0.2, 0.42, 0.08, 0.14);
      const base = new THREE.Vector3(x, rr(fl + 1.5, OCEAN_Y - 1.5), z); g.position.copy(base); this.group.add(g); this.jellies.push({ g, base, ph: rnd() * 6 });
    }
  }

  // ---------- talking ----------
  private speak(text: string, seed: number, size: number) { if (this.voiceCool > 0) return; this.voiceCool = 2.5; say(text, monsterVoice(seed, size)); }

  /** E under the water and on the beach: open the treasure, say hi to the whale. */
  private uChest: Usable = { p: new THREE.Vector3(), reach: 2.6, verb: () => 'Open', name: 'Treasure chest', use: () => this.openChest() };
  private uWhale: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Say hi', name: 'Blubbo the whale', use: () => { this.speak('Hellooo, little friend! Want to swim with me?', 3, 3); this.sp.burst(this.whale.g.position.clone().add(new THREE.Vector3(0, 3, 0)), 30, [0x9fe0ff, 0xffffff], 2, 0.12, 1); } };
  private uSun: Usable = { p: new THREE.Vector3(), reach: 2.4, verb: () => 'Say hi', use: () => {} };
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (p.z < SEA.z0 - 30) return null;
    let best: { u: Usable; d: number } | null = null;
    const consider = (u: Usable, d: number) => { if (d < u.reach && (!best || d < best.d)) best = { u, d }; };
    const c = this.chest.p; consider(this.uChest, Math.hypot(c.x - p.x, c.z - p.z) + Math.max(0, Math.abs(p.y - c.y) - 2));
    const w = this.whale.g.position; if (Math.hypot(w.x - p.x, w.z - p.z, w.y - p.y) < 12) { this.uWhale.p.copy(w).add(new THREE.Vector3(0, 4, 0)); consider(this.uWhale, Math.hypot(w.x - p.x, w.z - p.z, w.y - p.y) - 5); }
    this.uChest.p.copy(c).add(new THREE.Vector3(0, 2, 0));
    for (const s of this.sunbathers) { const d = Math.hypot(s.p.x - p.x, s.p.z - p.z); if (d < 2.4 && (!best || d < best.d)) { this.uSun.p.copy(s.p).add(new THREE.Vector3(0, 1.6, 0)); this.uSun.use = () => { this.speak(pick(['Ahh, so sunny!', 'Want to build a sandcastle?', 'The water is warm today!', 'I love the beach!']), s.ph * 5, 0.7); s.ph += 0.01; }; best = { u: this.uSun, d }; } }
    return best;
  }
  private openChest() {
    const c = this.chest; if (c.open > 0.5) return;
    c.t = 20;
    this.sp.burst(c.p.clone().add(new THREE.Vector3(0, 1.2, 0)), 60, [0xffd23f, 0xffc928, 0xffffff], 4, 0.14, 1.5);
    this.speak('Treasure! Shiny gold!', 11, 0.8);
  }

  /** Launch a fish out of the water near a point (it arcs over and splashes back in). */
  private leap(near: THREE.Vector3) {
    const j = this.jumpers.find((x) => !x.on); if (!j) return;
    for (let k = 0; k < 8; k++) {
      const a = rnd() * 6.28, r = rr(6, 18), x = near.x + Math.cos(a) * r, z = near.z + Math.sin(a) * r, f = seaFloor(x, z);
      if (f == null || f > OCEAN_Y - 1.8) continue;
      const d = rr(4, 8), b = rnd() * 6.28;
      j.a.set(x, OCEAN_Y - 0.4, z); j.b.set(x + Math.cos(b) * d, OCEAN_Y - 0.4, z + Math.sin(b) * d);
      j.h = rr(2.5, 4.5); j.dur = rr(1.0, 1.5); j.t = 0; j.on = true; j.g.visible = true;
      this.fx.splash(j.a, OCEAN_Y, 0.7);
      if (rnd() < 0.35) this.speak(pick(['Wheee!', 'Splash!', 'Hi there!', 'Boing!']), 21 + k, 0.5);
      return;
    }
  }

  /** Each frame. focus = the child (or the boat). */
  update(dt: number, focus: THREE.Vector3) {
    this.t += dt; this.voiceCool -= dt; this.sway.value = this.t;
    if (focus.z < SEA.z0 - 120) return;
    // fish leap now and then when you are in or by the sea
    this.jumpT -= dt;
    if (this.jumpT <= 0 && focus.z > SEA.z0 + 40) { this.leap(focus); this.jumpT = rr(1.2, 3.5); }
    for (const j of this.jumpers) {
      if (!j.on) continue;
      j.t += dt; const u = Math.min(1, j.t / j.dur), p = new THREE.Vector3().lerpVectors(j.a, j.b, u); p.y += 4 * j.h * u * (1 - u);
      const v = new THREE.Vector3(j.b.x - j.a.x, 4 * j.h * (1 - 2 * u) * 1, j.b.z - j.a.z);
      j.g.position.copy(p); j.g.lookAt(p.clone().add(v)); j.tail.rotation.y = Math.sin(this.t * 20) * 0.5;
      if (u >= 1) { j.on = false; j.g.visible = false; this.fx.splash(j.b, OCEAN_Y, 0.8); }
    }
    // schools swirl round their spot
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    for (const s of this.schools) {
      if (Math.abs(s.c.x - focus.x) > 120 || Math.abs(s.c.z - focus.z) > 120) continue;
      for (let i = 0; i < s.n; i++) {
        const a = this.t * s.sp + (i / s.n) * Math.PI * 2 + s.ph, rr2 = s.r * (0.6 + 0.4 * Math.sin(i * 1.7));
        p.set(s.c.x + Math.cos(a) * rr2, s.c.y + Math.sin(i * 2.3 + this.t) * 0.8, s.c.z + Math.sin(a) * rr2);
        m4.compose(p, q.setFromEuler(e.set(0, -a + (s.sp > 0 ? 0 : Math.PI), 0)), one); s.im.setMatrixAt(i, m4);
      }
      s.im.instanceMatrix.needsUpdate = true;
    }
    // the whale cruises round the reef
    { const a = this.t * 0.05, w = this.whale.g; w.position.set(90 + Math.cos(a) * 70, -9 + Math.sin(this.t * 0.3) * 1.2, 700 + Math.sin(a) * 45); w.rotation.y = -a + Math.PI; this.whale.tail.rotation.x = Math.sin(this.t * 1.5) * 0.35; }
    for (const j of this.jellies) { j.g.position.set(j.base.x + Math.sin(this.t * 0.2 + j.ph) * 2, j.base.y + Math.sin(this.t * 0.9 + j.ph) * 0.8, j.base.z + Math.cos(this.t * 0.17 + j.ph) * 2); j.g.scale.set(1 + Math.sin(this.t * 3 + j.ph) * 0.1, 1 - Math.sin(this.t * 3 + j.ph) * 0.1, 1 + Math.sin(this.t * 3 + j.ph) * 0.1); }
    // the treasure chest opens, sparkles, then closes up for next time
    const c = this.chest; c.t = Math.max(0, c.t - dt); const want = c.t > 0 ? 1 : 0; c.open += (want - c.open) * Math.min(1, dt * 3); c.lid.rotation.x = -c.open * 1.9;
    if (c.t > 0 && Math.random() < dt * 6) this.sp.burst(c.p.clone().add(new THREE.Vector3(0, 1.0, 0)), 3, [0xffd23f, 0xffffff], 1, 0.1, 1.2);
    for (const s of this.sunbathers) poseMonster(s.m, this.t + s.ph, { emo: 'happy', eyesClosed: Math.sin(this.t * 0.3 + s.ph) > -0.3 });
    for (const b of this.balls) { const t = b.body.translation(), r = b.body.rotation(); b.m.position.set(t.x, t.y, t.z); b.m.quaternion.set(r.x, r.y, r.z, r.w); if (t.y < -30) { b.body.setTranslation({ x: 0, y: 2, z: SEA.z0 + 22 }, true); b.body.setLinvel({ x: 0, y: 0, z: 0 }, true); } }
    // the boat bobs when nobody drives it
    const bt = this.boat;
    if (!bt.driven) { bt.g.position.set(bt.pos.x, OCEAN_Y + Math.sin(this.t * 1.3) * 0.08, bt.pos.z); bt.g.rotation.set(Math.sin(this.t * 1.1) * 0.03, bt.yaw, Math.sin(this.t * 0.9) * 0.04, 'YXZ'); }
  }

  /** Drive the boat one step: up goes, left/right steers; it stops at the shore and at posts. */
  driveBoat(dt: number, a: { moveX: number; moveY: number; run: boolean }, blocked: (from: THREE.Vector3, dir: THREE.Vector3, len: number) => boolean) {
    const b = this.boat;
    const max = a.run ? 16 : 10;
    if (a.moveY > 0.2) b.speed = Math.min(max, b.speed + 6 * a.moveY * dt); else if (a.moveY < -0.2) b.speed = Math.max(-3, b.speed - 8 * dt); else b.speed *= Math.exp(-0.8 * dt);
    b.yaw -= a.moveX * 1.2 * dt * Math.min(1, 0.25 + Math.abs(b.speed) / 5) * Math.sign(b.speed || 1);
    const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), dir = Math.sign(b.speed) || 1;
    const nx = b.pos.x + fx * b.speed * dt, nz = b.pos.z + fz * b.speed * dt;
    const tipX = nx + fx * 3.4 * dir, tipZ = nz + fz * 3.4 * dir, fl = seaFloor(tipX, tipZ);
    const shallow = fl == null || fl > OCEAN_Y - 0.7;
    if (shallow || blocked(new THREE.Vector3(b.pos.x, OCEAN_Y + 0.6, b.pos.z), new THREE.Vector3(fx * dir, 0, fz * dir), 3.6 + Math.abs(b.speed) * 0.2)) b.speed = 0;
    else { b.pos.x = nx; b.pos.z = nz; }
    const sp = Math.abs(b.speed);
    b.g.position.set(b.pos.x, OCEAN_Y + Math.sin(this.t * 1.6) * 0.06 + sp * 0.012, b.pos.z);
    b.g.rotation.set(-sp * 0.012 + Math.sin(this.t * 1.3) * 0.02, b.yaw, a.moveX * sp * 0.012, 'YXZ');
    b.prop.rotation.z += dt * b.speed * 6;
    if (sp > 3 && Math.random() < dt * 12) this.fx.splash(new THREE.Vector3(b.pos.x - fx * 3.5, OCEAN_Y, b.pos.z - fz * 3.5), OCEAN_Y, 0.25 + sp / 40);
    b.g.updateMatrixWorld(true);
    return b.seat.clone().applyMatrix4(b.g.matrixWorld);
  }
  /** Closest point on the dock's deck to a spot, and how far it is. */
  nearDeck(p: THREE.Vector3) {
    const d = this.deck;
    const inWalk = (x: number, z: number) => new THREE.Vector3(Math.max(d.x0 + 0.6, Math.min(d.x1 - 0.6, x)), d.y, Math.max(d.z0, Math.min(d.tz0, z)));
    const inT = (x: number, z: number) => new THREE.Vector3(Math.max(d.tx0 + 0.6, Math.min(d.tx1 - 0.6, x)), d.y, Math.max(d.tz0 + 0.6, Math.min(d.tz1 - 0.6, z)));
    const a = inWalk(p.x, p.z), b = inT(p.x, p.z);
    const da = Math.hypot(a.x - p.x, a.z - p.z), db = Math.hypot(b.x - p.x, b.z - p.z);
    return da < db ? { p: a, d: da } : { p: b, d: db };
  }
}
