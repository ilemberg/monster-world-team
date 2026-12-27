// Stars along the track of a roller coaster: lean to the side they are on, or put your hands up for
// the ones overhead, just as you fly past. Where they hang comes from riding the track once in
// sums while the game loads, so that at any speed there is time to change sides.
import * as THREE from 'three';
import type { RideTrack } from './track';

interface Star { i: number; /** -1 left, 1 right (as the rider sees it), 0 overhead */ side: number; got: boolean; run: number }
const SIDES = [1, -1, 0, -1, 1, 0, 1, 0, -1], N = 5, GAP = 0.3, REST = 2.1;
let geo: THREE.BufferGeometry | null = null, mat: THREE.MeshStandardMaterial | null = null;
function shape() {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.3 : 0.66; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 1 }); g.translate(0, 0, -0.08); return g;
}

export class Stars {
  readonly list: Star[] = []; got = 0; private o: THREE.InstancedMesh; private pops: { t: number; side: number }[] = []; private t = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private z = new THREE.Vector3(0, 1, 0); private b = new THREE.Matrix4();
  /** hears every catch, and every row of five caught whole */ onGot: (whole: boolean) => void = () => {};
  /** `skip`: stretches (from, to in metres) with no stars; `where`: how far from the rails they hang */
  /** the rider sits on the other side of the train (-1), and where they sit if it is not the front seat */ flip = 1; seat: THREE.Vector3 | null = null;
  constructor(parent: THREE.Object3D, private track: RideTrack, skip: [number, number][], private where = { x: 0, side: 2.15, y: 1.7, up: 3.55, hand: 0.7 }) {
    const T = track.times(), L = track.length; let t = T[skip[0][1]] + 0.1, i = 0, run = 0; // the first of `skip` is the start of the ride
    while (true) { while (i < L && T[i] < t) i++; if (i > L - 60) break; const end = t + GAP * (N - 1); let j = i; while (j < L - 1 && T[j] < end) j++; const bad = skip.find(([a, b]) => j > a && i < b); if (bad) { t = T[Math.min(L - 1, bad[1])] + 0.3; if (bad[1] >= L - 1) break; continue; }
      const side = SIDES[run % SIDES.length]; let k = i; for (let n = 0; n < N; n++) { while (k < L - 1 && T[k] < t + n * GAP) k++; this.list.push({ i: k, side, got: false, run }); } run++; t = end + REST; }
    geo ??= shape(); mat ??= new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0xffa200, emissiveIntensity: 0.75, roughness: 0.3, metalness: 0.1 }); mat.userData.water = true;
    this.o = new THREE.InstancedMesh(geo, mat, 40); this.o.count = 0; this.o.visible = false; this.o.frustumCulled = false; this.o.userData.noCollide = true; this.o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(this.o);
  }
  reset() { this.got = 0; this.pops = []; for (const s of this.list) s.got = false; }
  /** the front car went from metre `a` to `b`: what did the child reach? */
  pass(a: number, b: number, lean: number, up: number) {
    for (const s of this.list) { if (s.i + 1 < a || s.i + 1 >= b || s.got) continue; if (s.side ? lean * s.side > 0.45 : up > 0.5) { s.got = true; this.got++; this.pops.push({ t: 0, side: s.side }); const row = this.list.filter((q) => q.run === s.run); this.onGot(row[N - 1] === s && row.every((q) => q.got)); } }
  }
  draw(dt: number, on: boolean) {
    const o = this.o; if (!on) { o.visible = false; return; } this.t += dt; let n = 0; const tr = this.track, from = tr.s - 0.6, to = tr.s + 90 + tr.speed * 2.6;
    const put = (x: number, y: number, z: number, f: { p: THREE.Vector3; S: THREE.Vector3; U: THREE.Vector3; T: THREE.Vector3 }, size: number, spin: number) => { if (n >= 40) return; this.q.setFromRotationMatrix(this.b.makeBasis(f.S, f.U, f.T)).multiply(new THREE.Quaternion().setFromAxisAngle(this.z, spin)); this.p.copy(f.p).addScaledVector(f.S, x).addScaledVector(f.U, y).addScaledVector(f.T, z); o.setMatrixAt(n++, this.m.compose(this.p, this.q, this.s.setScalar(size))); };
    const w = this.where; for (const s of this.list) if (!s.got && s.i > from && s.i < to) put(w.x * this.flip - s.side * w.side, s.side ? w.y : w.up, 0, tr.frame(s.i), 1, this.t * 2.6 + s.i * 0.05);
    const f = tr.frame(tr.s); f.p = this.seat ?? tr.seat; for (const e of this.pops) { e.t += dt / 0.55; const k = Math.min(1, e.t); put(-e.side * 1.4 * (1 - k), 0.7 + k * 1.3, 0.5, f, (1 - k * k) * 0.8, k * 9); } this.pops = this.pops.filter((e) => e.t < 1);
    o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true;
  }
}
