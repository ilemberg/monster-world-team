// The roller coaster: it starts on the roof of the child's building and climbs far higher than
// any tower, so you can see the whole world. Then it falls straight down into the fields south
// of the city, splashes through a pond, flies upside down through two giant loops and a
// monster's mouth, twists through glowing rings, loops once more over the rooftops, and races
// round the building back into the station.
import * as THREE from 'three';
import { Run, TICK, pack, together, unpack, type Place } from './park/together';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

import { Kit } from './kit';
import { fuse } from './fuse';
import { heightAt } from './terrain';

const G = 9.81;
type Block = { x0: number; z0: number; x1: number; z1: number; H: number };

export class Coaster {
  group = new THREE.Group();
  /** riding (or slowing back into the station) */
  running = false;
  speed = 0;
  private P: THREE.Vector3[] = [];
  private T: THREE.Vector3[] = [];
  private U: THREE.Vector3[] = [];
  private n = 0;            // one sample per metre
  private s = 0;            // metres along the track
  private stop = 0;
  private top = 0;          // where the climb ends
  private topY = 0;
  private car = new THREE.Group();
  private pals: any[] = [];
  private t = 0;
  readonly q = new THREE.Quaternion();
  readonly seat = new THREE.Vector3();
  /** called once back in the station */
  onDone: () => void = () => {};
  /** called at the big moments: climb, top, drop, splash, loop, mouth, twist, loop2, twist2 */
  onMoment: (m: string) => void = () => {};
  private said = new Set<string>();
  private spots: [string, number][] = [];
  private loops: number[][] = [];
  private rolls: number[][] = [];
  /** where the pond is, for the splash */
  readonly pond = new THREE.Vector3();

  constructor(scene: THREE.Scene, y0: number, zS: number, blocks: Block[]) {
    scene.add(this.group); this.group.name = 'coaster';
    const pts: [number, number, number][] = [], mark: Record<string, number> = {}, go = (...p: [number, number, number][]) => pts.push(...p);
    /** a full circle standing up: from (x, y, z), heading `h`, radius r, coming out `off` metres to the side */
    const loop = (name: string, x: number, y: number, z: number, h: number, r: number, off: number) => {
      const fx = Math.sin(h), fz = Math.cos(h); mark[name] = pts.length;
      for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI * 2, f = Math.sin(a) * r * (0.92 - 0.1 * Math.cos(a)), o = (off * k) / 12; pts.push([x + fx * f + fz * o, y + r * (1 - Math.cos(a)) * 1.08, z + fz * f - fx * o]); }
      mark[name + '1'] = pts.length - 1;
    };
    // the station on the roof, heading west, then the long climb
    go([-54, y0, zS], [-62, y0, zS], [-70, y0, zS], [-79, y0 + 0.4, zS], [-95, y0 + 10, zS + 1], [-120, 74, 84], [-152, 130, 98], [-182, 188, 124], [-198, 230, 154], [-202, 247, 178], [-202, 248, 190]);
    // over the edge: straight down, and through the pond at the bottom
    go([-201, 236, 201], [-200, 200, 206.5], [-199.5, 150, 209], [-199, 100, 211], [-198, 55, 216], [-194, 24, 230]); mark.splash = pts.length; go([-184, 9, 252], [-168, 5.5, 276], [-146, 7, 298]);
    // two giant loops across the fields
    loop('loopA', -112, 9, 312, Math.PI / 2, 24, -7); loop('loopB', -58, 10, 321, Math.PI / 2, 18, -7);
    // a hill, the monster's mouth, a wide turn back toward the city
    go([-30, 16, 328], [-6, 34, 326], [16, 40, 316], [34, 30, 300]); mark.mouth = pts.length; go([40, 17, 280], [36, 16, 260], [20, 24, 246], [-4, 36, 240]);
    // the corkscrew: rolling right over twice through the rings
    mark.cork = pts.length; go([-34, 44, 239], [-66, 48, 240], [-98, 51, 240], [-130, 55, 238]); mark.cork1 = pts.length - 1;
    // up over the city wall, one more loop over the rooftops, and round the building
    go([-156, 64, 226], [-166, 76, 206], [-160, 84, 186], [-140, 82, 172], [-116, 76, 168]); loop('loopC', -88, 76, 168, Math.PI / 2, 14, 6);
    go([-62, 77, 160], [-36, 76, 152], [-14, 73, 134], [-8, 70, 106], [-8, 69, 76], [-14, 68, 44], [-34, 67, 20]);
    mark.roll = pts.length - 1; go([-64, 65, 10], [-96, 62, 20]); mark.roll1 = pts.length - 1;
    go([-116, 60, 44], [-120, 57, 72], [-108, 54, 100], [-84, 52, 114], [-56, 50, 114], [-30, 46, 104], [-14, 42, 92], [-12, 38, 81], [-24, 34.5, zS - 2], [-40, y0 + 1, zS]);
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true, 'centripetal');
    curve.arcLengthDivisions = 6000;
    const L = Math.round(curve.getLength()), lens = curve.getLengths(); this.n = L;
    for (let i = 0; i < L; i++) { this.P.push(curve.getPointAt(i / L)); this.T.push(curve.getTangentAt(i / L).normalize()); }
    /** metres along the track to a marked point */
    const at = (k: string) => Math.round((lens[Math.round((mark[k] / pts.length) * 6000)] / lens[6000]) * L);
    const nearest = (x: number, y: number, z: number) => { let b = 0, bd = Infinity; this.P.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
    this.stop = nearest(-68, y0, zS);
    this.P.forEach((p, i) => { if (p.y > this.topY) { this.topY = p.y; this.top = i; } });
    this.spots = [['splash', at('splash') + 24], ['loop', at('loopA')], ['mouth', at('mouth')], ['twist', at('cork')], ['loop2', at('loopC')], ['twist2', at('roll')]];
    this.loops = ['loopA', 'loopB', 'loopC'].map((k) => [at(k), at(k + '1')]);
    this.rolls = [[at('cork'), at('cork1'), 2], [at('roll'), at('roll1'), 1]];
    // which way is up: carried along the track (so it goes upside down in a loop), leaning into the
    // turns and easing back upright on the flat
    const lean: number[] = [];
    for (let i = 0; i < L; i++) { const a = this.T[(i - 6 + L) % L], b = this.T[(i + 6) % L], turn = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / 12; lean.push(Math.hypot(a.x, a.z) < 0.35 || Math.hypot(b.x, b.z) < 0.35 ? 0 : Math.max(-1.15, Math.min(1.15, turn * 38))); }
    const near = (i: number) => { let k = 0; for (let j = -14; j <= 14; j++) k += lean[(i + j + L) % L]; return k / 29; };
    let U = new THREE.Vector3(0, 1, 0); const up = new THREE.Vector3(0, 1, 0), base: THREE.Vector3[] = [];
    for (let i = 0; i < L; i++) {
      const T = this.T[i]; U = U.clone().addScaledVector(T, -U.dot(T)).normalize();
      const inLoop = this.loops.some(([a, b]) => i > a - 2 && i < b + 2), flat = 1 - Math.abs(T.y);
      if (!inLoop && flat > 0.12) {
        const side = new THREE.Vector3().crossVectors(up, T).normalize(), w = new THREE.Vector3().crossVectors(T, side), station = Math.abs(this.P[i].z - zS) < 1.5 && this.P[i].y < y0 + 2;
        w.applyAxisAngle(T, station ? 0 : near(i)); U.lerp(w, station ? 0.25 : 0.09 * Math.min(1, flat * 2)).addScaledVector(T, -U.dot(T)).normalize();
      }
      base.push(U);
    }
    for (let i = 0; i < L; i++) { let roll = 0; for (const [a, b, n] of this.rolls) { const w = (i - a) / (b - a); if (w > 0 && w < 1) roll = w * w * (3 - 2 * w) * Math.PI * 2 * n; } this.U.push(base[i].clone().applyAxisAngle(this.T[i], roll)); }
    this.track(y0, blocks); this.scenery();
    this.buildCar();
    this.s = this.stop; this.place();
    this.run = new Run('big-scream', 'THE BIG SCREAM', this, together); this.run.at.copy(this.seat); this.run.where = (n, o) => { this.seatOf(n, o); return true; };
  }

  /** where the track is, for checks */
  get samples() { return this.P; }
  get length() { return this.n; }

  private frame(i: number) { const T = this.T[i], U = this.U[i]; return { p: this.P[i], T, U, S: new THREE.Vector3().crossVectors(U, T) }; }

  private track(y0: number, blocks: Block[]) {
    const L = this.n, tube = (sx: number, uy: number, r: number, sides: number, step: number) => {
      const pos: number[] = [], nor: number[] = [], idx: number[] = []; const N = Math.floor(L / step);
      for (let k = 0; k <= N; k++) { const f = this.frame((k * step) % L); for (let j = 0; j < sides; j++) { const a = (j / sides) * Math.PI * 2, n = f.S.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.U, Math.sin(a)); pos.push(f.p.x + f.S.x * sx + f.U.x * uy + n.x * r, f.p.y + f.S.y * sx + f.U.y * uy + n.y * r, f.p.z + f.S.z * sx + f.U.z * uy + n.z * r); nor.push(n.x, n.y, n.z); } }
      for (let k = 0; k < N; k++) for (let j = 0; j < sides; j++) { const a = k * sides + j, b = k * sides + (j + 1) % sides, c = a + sides, d = b + sides; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
    };
    const railM = new THREE.MeshStandardMaterial({ color: 0xff4fa3, roughness: 0.35, metalness: 0.35, side: THREE.DoubleSide }), spineM = new THREE.MeshStandardMaterial({ color: 0x7a5cff, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }), whiteM = new THREE.MeshStandardMaterial({ color: 0xf4f1ff, roughness: 0.6 });
    const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; this.group.add(o); };
    add(mergeGeometries([tube(-0.62, 0, 0.09, 6, 1), tube(0.62, 0, 0.09, 6, 1)])!, railM); add(tube(0, -0.55, 0.24, 7, 2), spineM);
    // cross ties
    const N = Math.floor(L / 2), tie = new THREE.InstancedMesh(new THREE.BoxGeometry(1.35, 0.1, 0.22), whiteM, N), leg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.55, 0.16), whiteM, N), M = new THREE.Matrix4();
    for (let k = 0; k < N; k++) { const f = this.frame(k * 2); M.makeBasis(f.S, f.U, f.T).setPosition(f.p.clone().addScaledVector(f.U, -0.08)); tie.setMatrixAt(k, M); M.setPosition(f.p.clone().addScaledVector(f.U, -0.32)); leg.setMatrixAt(k, M); }
    tie.castShadow = true; this.group.add(tie, leg);
    // tall posts down to the ground or to the roof below, kept off the roads
    const posts: { x: number; z: number; y0: number; y1: number }[] = [];
    const road = (x: number, z: number) => { const d = (v: number) => Math.abs(v - Math.round(v / 44) * 44); return d(x) < 5.5 || d(z) < 5.5; };
    let last = -99;
    for (let i = 0; i < L; i++) {
      const p = this.P[i]; if (i - last < 18 || (p.y < y0 + 2 && p.z < 222) || p.y < 3 || Math.abs(this.T[i].y) > 0.8) continue;
      const b = blocks.find((q) => p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1);
      if (this.U[i].y < 0.5 || (!b && road(p.x, p.z))) continue;
      if (this.P.some((q, j) => j % 2 === 0 && q.y < p.y - 4 && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 9)) continue; // it would stand on the track below
      posts.push({ x: p.x, z: p.z, y0: b ? b.H + 1 : (p.x < -228 || p.z > 222 ? heightAt(p.x, p.z) : 0) - 0.2, y1: p.y - 0.6 }); last = i;
    }
    const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 1, 10), whiteM, posts.length), foot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 1.1, 0.5, 12), spineM, posts.length);
    posts.forEach((p, i) => { post.setMatrixAt(i, M.makeScale(1, p.y1 - p.y0, 1).setPosition(p.x, (p.y0 + p.y1) / 2, p.z)); foot.setMatrixAt(i, M.makeScale(1, 1, 1).setPosition(p.x, p.y0 + 0.2, p.z)); });
    post.castShadow = true; this.group.add(post, foot);
    // little lights along the rails that chase up the climb
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe066, toneMapped: false }), Math.floor(L / 5));
    for (let k = 0; k < bulbs.count; k++) { const f = this.frame(k * 5); bulbs.setMatrixAt(k, M.makeTranslation(f.p.x + f.S.x * 0.8, f.p.y + f.S.y * 0.8, f.p.z + f.S.z * 0.8)); }
    this.group.add(bulbs);
  }

  /** The things you fly through: a pond, a giant monster's mouth, glowing rings. */
  private scenery() {
    const k = new Kit(), gl = new Kit(), at = (i: number) => this.frame(((i % this.n) + this.n) % this.n), q = new THREE.Quaternion(), pt = (n: string) => this.spots.find((s) => s[0] === n)![1];
    const put = (i: number, off = 0) => { const f = at(i), m = new THREE.Matrix4().makeBasis(f.S, f.U, f.T).setPosition(f.p.clone().addScaledVector(f.U, off)); k.at.copy(m); gl.at.copy(m); };
    // the pond: the cars skim over it
    let low = pt('splash'); for (let i = low - 40; i < low + 60; i++) if (this.P[i].y < this.P[low].y) low = i;
    const p = this.P[low], gy = heightAt(p.x, p.z); this.pond.set(p.x, gy + 0.5, p.z);
    const water = new THREE.Mesh(new THREE.CircleGeometry(15, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x35b8e8, roughness: 0.12, metalness: 0.1 })); water.material.userData.water = true; water.position.copy(this.pond); this.group.add(water);
    k.origin(p.x, gy, p.z); for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.283; k.ball(1.5, [0xb9b4d8, 0x9d98c4, 0xd6d2ea][i % 3], Math.cos(a) * 15.2, 0.2, Math.sin(a) * 15.2, { sy: 0.7, ry: a }); }
    // the monster: you ride in through its mouth and out at the back of its head
    { const i0 = pt('mouth') + 12, SK = 0x7ed957, DK = 0x4fae3a; put(i0);
      const ring = (z: number, r: number, t: number, c: number) => k.add(new THREE.TorusGeometry(r, t, 14, 36), c, 0, 0.8, z, { sy: 0.95 });
      ring(-1.5, 6.2, 1.9, 0xff5d73); ring(0, 7, 2.6, SK); ring(3.5, 7.4, 2.9, SK); ring(7, 7.0, 2.8, SK); ring(10, 6.0, 2.4, DK);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; k.cone(0.75, 2.3, 0xfff6df, Math.cos(a) * 4.5, 0.8 + Math.sin(a) * 4.3, -2.2, { rz: a + Math.PI / 2 }, 8); }
      for (const s of [-1, 0, 1]) { const y = s ? 9.6 : 11.4; k.ball(2.4, 0xffffff, s * 4.4, y, -0.6); k.ball(1.15, 0x1b1b2f, s * 4.2, y - 0.2, -2.35); k.ball(0.36, 0xffffff, s * 4.2 + 0.4, y + 0.45, -3.2); }
      for (const s of [-1, 1]) { k.cone(1.3, 5, 0xffc928, s * 7.6, 11.5, 4, { rz: -s * 0.5 }); for (let j = 0; j < 3; j++) k.ball(1.0 - j * 0.15, 0xff8fc7, s * (9.6 - j * 0.4), 0.5 + j * 2.4, 2 + j * 2.4, { sx: 0.5 }); }
      // big hands holding on to the ground
      const f = at(i0 + 4), g0 = heightAt(f.p.x, f.p.z); k.origin(f.p.x, g0, f.p.z, Math.atan2(f.T.x, f.T.z)); for (const s of [-1, 1]) { k.cyl(1.6, 2.1, Math.max(3, f.p.y - g0), SK, s * 9, (f.p.y - g0) / 2 - 1, 0, {}, 14); for (let j = -1; j <= 1; j++) k.ball(1.2, DK, s * 9 + j * 1.6, 0.4, -1.6, { sz: 1.5 }); } }
    // rings of light all along the corkscrew, and at the way in and out of every loop
    const C = [0xff4fa3, 0xffd23f, 0x5ce1e6, 0x9be15d, 0xb388ff], rings: number[] = []; for (const [a, b] of this.rolls) for (let i = a; i <= b; i += 13) rings.push(i); for (const [a, b] of this.loops) rings.push(a - 6, b + 6); for (let i = this.top + 34; i < this.top + 190; i += 26) rings.push(i);
    rings.forEach((i, n) => { put(i, 0.9); gl.add(new THREE.TorusGeometry(3.3, 0.16, 8, 30), C[n % 5]); });
    void q; k.mesh(this.group, { roughness: 0.55 });
    this.lamp = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.group.add(new THREE.Mesh(gl.geo(), this.lamp));
  }
  private lamp!: THREE.MeshBasicMaterial;

  private buildCar() {
    const m = (c: number, r = 0.35) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.7 }), add = (g: THREE.BufferGeometry, mt: THREE.Material, x: number, y: number, z: number, rx = 0) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; this.car.add(o); return o; };
    const pink = m(0xff5d73), teal = m(0x2ec4b6), gold = m(0xffd23f, 0.25), dark = m(0x2a2f45, 0.6), white = m(0xffffff), ink = m(0x15162e);
    for (let k = 0; k < 3; k++) { // three little cars, a monster face in front
      const z = -k * 2.1, col = [pink, teal, gold][k];
      add(new THREE.BoxGeometry(1.5, 0.28, 1.8), col, 0, 0.32, z); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.14, 0.62, 1.7), col, s * 0.72, 0.68, z); add(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 12), dark, s * 0.62, 0.12, z + 0.5).rotation.z = Math.PI / 2; add(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 12), dark, s * 0.62, 0.12, z - 0.5).rotation.z = Math.PI / 2; }
      add(new THREE.BoxGeometry(1.3, 0.8, 0.16), dark, 0, 0.9, z - 0.8, -0.12); add(new THREE.BoxGeometry(1.25, 0.14, 0.7), dark, 0, 0.52, z - 0.35);
      const bar = add(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), gold, 0, 1.02, z + 0.32); bar.rotation.z = Math.PI / 2;
    }
    const nose = add(new THREE.SphereGeometry(0.78, 18, 12), pink, 0, 0.55, 1.0); nose.scale.set(1, 0.72, 0.7);
    for (const s of [-1, 1]) { add(new THREE.SphereGeometry(0.22, 14, 10), white, s * 0.32, 0.98, 1.22); add(new THREE.SphereGeometry(0.11, 10, 8), ink, s * 0.31, 1.0, 1.4); const h = add(new THREE.ConeGeometry(0.13, 0.42, 10), m(0xfff1d0), s * 0.5, 1.22, 0.98); h.rotation.z = -s * 0.4; for (const q of [0.15, 0.38]) add(new THREE.ConeGeometry(0.07, 0.18, 6), white, s * q, 0.42, 1.5, Math.PI); }
    for (const [k, spec] of [[1, { shape: 'round', color: 0x58c86a, size: 0.5, horns: 'cone', seed: 71 }], [2, { shape: 'round', color: 0x9f7bff, size: 0.5, eyes: 1, seed: 72 }]] as [number, any][]) { const p = makeMonster(spec); p.g.position.set(0, 0.55, -k * 2.1 - 0.2); this.car.add(p.g); this.pals.push(p); }
    fuse(this.car, this.pals.map((p) => p.g)); this.group.add(this.car);
  }

  place() {
    const L = this.n, i0 = Math.floor(this.s) % L, i1 = (i0 + 1) % L, k = this.s - Math.floor(this.s);
    const p = this.P[i0].clone().lerp(this.P[i1], k), T = this.T[i0].clone().lerp(this.T[i1], k).normalize(), U = this.U[i0].clone().lerp(this.U[i1], k); U.addScaledVector(T, -U.dot(T)).normalize();
    const S = new THREE.Vector3().crossVectors(U, T);
    this.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(S, U, T));
    this.car.position.copy(p); this.car.quaternion.copy(this.q);
    this.seat.copy(p).addScaledVector(U, 0.72).addScaledVector(T, -0.3 - (this.run?.seat === 1 ? 2.1 : 0));
    this.facing = Math.atan2(T.x, T.z);
  }
  facing = 0;
  get height() { return this.P[Math.floor(this.s) % this.n].y; }
  /** 0..1 round the track since the station */
  get progress() { return (((this.s - this.stop) % this.n) + this.n) % this.n / this.n; }

  // ---------- the same in every browser (park/together.ts): seat 0 is the front car, seat 1 the one behind it ----------
  readonly run: Run; /** it waits in the station, with a child in it */ held = false; private wait = 0; private go = 0; private static KEYS = ['s', 'speed', 'running', 'held', 'wait', 'go'] as const;
  save() { return pack(this, Coaster.KEYS); }
  load(l: number[]) { const go = this.go; unpack(this, Coaster.KEYS, l); if (go !== this.go) { this.said.clear(); const m = this.s % this.n; if (this.running) for (const [k, a] of this.spots) if (m > a) this.said.add(k); } this.place(); }
  hold() { if (!this.running) { this.held = true; this.wait = 0; } }
  free() { this.held = false; }
  start() { this.running = true; this.held = false; this.speed = 0; this.go++; this.said.clear(); }
  seatOf(n: number, o: Place) { o.h = this.facing; (o.q ??= new THREE.Quaternion()).copy(this.q); o.p.set(0, 0.72, -0.3 - n * 2.1).applyQuaternion(this.q).add(this.car.position); }
  step() { this.run.step(); this.place(); }

  tick(quiet = false) {
    const dt = TICK; if (this.held && (this.wait += dt) > 30) this.held = false;
    if (this.running) {
      const go = ((this.s - this.stop) % this.n + this.n) % this.n, left = this.n - go, top = this.top - this.stop, y = this.height;
      const once = (k: string) => { if (!this.said.has(k)) { this.said.add(k); if (!quiet) this.onMoment(k); } };
      if (go < top) { // the chain pulls it up: quick at first, slow and shivery near the top
        const want = go < 14 ? 6 : top - go < 14 ? 6 : 27; this.speed += Math.sign(want - this.speed) * Math.min(Math.abs(want - this.speed), 9 * dt);
        if (go > 20) once('climb'); if (top - go < 12) once('top');
      } else {
        const past = go - top; if (past > 12) once('drop'); const m = this.s % this.n; for (const [k, a] of this.spots) if (m > a - 8 && m < a + 30) once(k);
        // falling turns height into speed; a little is lost to the wind
        const want = Math.max(16, Math.min(58, Math.sqrt(36 + 2 * G * Math.max(0, this.topY - 0.065 * past - y)) * 0.86));
        this.speed += (want - this.speed) * Math.min(1, dt * 2.4);
        if (left < 110) this.speed = Math.min(this.speed, Math.max(1.2, left * 0.42));
      }
      this.s = (this.s + this.speed * dt) % this.n;
      if (go > this.n * 0.5 && left < 0.7) { this.s = this.stop; this.running = false; this.speed = 0; this.place(); if (!quiet) this.onDone(); }
    }
  }
  /** once a frame: the monsters behind throw their arms up on the way down */
  animate(dt: number) { this.t += dt; this.pals[0].g.visible = !this.run.sits(1); this.lamp.color.setScalar(1 + 0.35 * Math.sin(this.t * 9)); const wild = this.running && this.speed > 14; for (const p of this.pals) poseMonster(p, this.t, { cheer: wild ? 1 : 0, emo: wild ? 'laugh' : 'happy' }); }
}
