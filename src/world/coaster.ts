// The roller coaster: it starts on the roof of the child's building, climbs higher than
// any tower so you can see the whole world, then drops, twists all the way round, and
// loops around the building before it brakes back into the station.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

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
  /** called at the big moments: 'climb', 'top', 'drop', 'twist' */
  onMoment: (m: string) => void = () => {};
  private said = new Set<string>();
  private twist: [number, number] = [0, 0];

  constructor(scene: THREE.Scene, y0: number, zS: number, blocks: Block[]) {
    scene.add(this.group); this.group.name = 'coaster';
    const pts: [number, number, number][] = [
      // the station on the roof, heading west
      [-54, y0, zS], [-62, y0, zS], [-70, y0, zS], [-79, y0 + 0.4, zS],
      // the long climb out over the west side
      [-94, y0 + 9, zS + 1], [-116, y0 + 28, 88], [-142, 90, 102], [-166, 124, 124], [-180, 147, 150], [-181, 154, 172],
      // over the top and down the big drop
      [-170, 146, 190], [-152, 104, 202], [-130, 58, 206], [-104, 42, 205], [-78, 58, 201], [-56, 72, 192],
      // the twist
      [-34, 70, 178], [-16, 64, 160], [-6, 62, 138],
      // all the way round the building, coming down
      [-10, 66, 108], [-8, 68, 76], [-14, 67, 44], [-34, 66, 20], [-64, 64, 10], [-96, 62, 20], [-116, 60, 44], [-120, 58, 72], [-108, 56, 100], [-84, 53, 114], [-56, 50, 114], [-30, 46, 104],
      // the last turn, then the brakes
      [-14, 42, 92], [-12, 38, 81], [-24, 34.5, zS - 2], [-40, y0 + 1, zS],
    ];
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true, 'centripetal');
    curve.arcLengthDivisions = 3000;
    const L = Math.round(curve.getLength()); this.n = L;
    for (let i = 0; i < L; i++) { this.P.push(curve.getPointAt(i / L)); this.T.push(curve.getTangentAt(i / L).normalize()); }
    const nearest = (x: number, y: number, z: number) => { let b = 0, bd = Infinity; this.P.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
    this.stop = nearest(-68, y0, zS);
    this.P.forEach((p, i) => { if (p.y > this.topY) { this.topY = p.y; this.top = i; } });
    this.twist = [nearest(-60, 71, 194), nearest(-10, 63, 148)];
    // lean into the turns, and roll all the way over in the twist
    const lean: number[] = [];
    for (let i = 0; i < L; i++) {
      const a = this.T[(i - 6 + L) % L], b = this.T[(i + 6) % L], turn = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / 12;
      lean.push(Math.max(-1.05, Math.min(1.05, turn * 34)));
    }
    const near = (i: number) => { let k = 0; for (let j = -14; j <= 14; j++) k += lean[(i + j + L) % L]; return k / 29; };
    for (let i = 0; i < L; i++) {
      const T = this.T[i], side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), T).normalize(), up = new THREE.Vector3().crossVectors(T, side);
      const w = Math.max(0, Math.min(1, (i - this.twist[0]) / (this.twist[1] - this.twist[0]))), roll = w > 0 && w < 1 ? w * w * (3 - 2 * w) * Math.PI * 2 : 0;
      const flat = Math.abs(this.P[i].z - zS) < 1.5 && this.P[i].y < y0 + 2 ? 0 : 1;
      this.U.push(up.applyAxisAngle(T, near(i) * flat + roll));
    }
    this.track(y0, blocks);
    this.buildCar();
    this.s = this.stop; this.place();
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
      const p = this.P[i]; if (i - last < 16 || p.y < y0 + 2) continue;
      const b = blocks.find((q) => p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1);
      if (this.U[i].y < 0.5 || (!b && road(p.x, p.z))) continue;
      posts.push({ x: p.x, z: p.z, y0: b ? b.H + 1 : 0, y1: p.y - 0.6 }); last = i;
    }
    const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 1, 10), whiteM, posts.length), foot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 1.1, 0.5, 12), spineM, posts.length);
    posts.forEach((p, i) => { post.setMatrixAt(i, M.makeScale(1, p.y1 - p.y0, 1).setPosition(p.x, (p.y0 + p.y1) / 2, p.z)); foot.setMatrixAt(i, M.makeScale(1, 1, 1).setPosition(p.x, p.y0 + 0.2, p.z)); });
    post.castShadow = true; this.group.add(post, foot);
    // little lights along the rails that chase up the climb
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe066, toneMapped: false }), Math.floor(L / 5));
    for (let k = 0; k < bulbs.count; k++) { const f = this.frame(k * 5); bulbs.setMatrixAt(k, M.makeTranslation(f.p.x + f.S.x * 0.8, f.p.y + f.S.y * 0.8, f.p.z + f.S.z * 0.8)); }
    this.group.add(bulbs);
  }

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
    this.group.add(this.car);
  }

  private place() {
    const L = this.n, i0 = Math.floor(this.s) % L, i1 = (i0 + 1) % L, k = this.s - Math.floor(this.s);
    const p = this.P[i0].clone().lerp(this.P[i1], k), T = this.T[i0].clone().lerp(this.T[i1], k).normalize(), U = this.U[i0].clone().lerp(this.U[i1], k); U.addScaledVector(T, -U.dot(T)).normalize();
    const S = new THREE.Vector3().crossVectors(U, T);
    this.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(S, U, T));
    this.car.position.copy(p); this.car.quaternion.copy(this.q);
    this.seat.copy(p).addScaledVector(U, 0.72).addScaledVector(T, -0.3);
    this.facing = Math.atan2(T.x, T.z);
  }
  facing = 0;
  get height() { return this.P[Math.floor(this.s) % this.n].y; }
  /** 0..1 round the track since the station */
  get progress() { return (((this.s - this.stop) % this.n) + this.n) % this.n / this.n; }

  start() { this.running = true; this.speed = 0; this.said.clear(); }

  step(dt: number) {
    this.t += dt;
    if (this.running) {
      const go = ((this.s - this.stop) % this.n + this.n) % this.n, left = this.n - go, top = this.top - this.stop, y = this.height;
      const once = (k: string) => { if (!this.said.has(k)) { this.said.add(k); this.onMoment(k); } };
      if (go < top) { // the chain pulls it up: quick at first, slow and shivery near the top
        const want = go < 14 ? 5 : top - go < 14 ? 5 : 13; this.speed += Math.sign(want - this.speed) * Math.min(Math.abs(want - this.speed), 5 * dt);
        if (go > 20) once('climb'); if (top - go < 12) once('top');
      } else {
        const past = go - top; if (past > 12) once('drop'); if (this.s % this.n > this.twist[0] - 8 && this.s % this.n < this.twist[1]) once('twist');
        // falling turns height into speed; a little is lost to the wind
        const want = Math.max(11, Math.min(36, Math.sqrt(25 + 2 * G * Math.max(0, this.topY - 0.03 * past - y)) * 0.86));
        this.speed += (want - this.speed) * Math.min(1, dt * 2.4);
        if (left < 70) this.speed = Math.min(this.speed, Math.max(1.2, left * 0.42));
      }
      this.s = (this.s + this.speed * dt) % this.n;
      if (go > this.n * 0.5 && left < 0.7) { this.s = this.stop; this.running = false; this.speed = 0; this.place(); this.onDone(); }
      this.place();
    }
  }
  /** once a frame: the monsters behind throw their arms up on the way down */
  animate() { const wild = this.running && this.speed > 14; for (const p of this.pals) poseMonster(p, this.t, { cheer: wild ? 1 : 0, emo: wild ? 'laugh' : 'happy' }); }
}
