// One engine for everything that runs on a track in the theme park: three roller coasters and the
// log ride. A layout is a list of points; from that come the rails (or the water channel), the
// posts, which way is up at every metre (so it can go upside down), and a train whose speed is
// worked out from falling and climbing, like a real one.
import { pack, unpack } from './together';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Kit } from '../kit';

type P3 = [number, number, number];
/** Draw a track with points: `mark` remembers a place by name. */
export class Layout {
  pts: P3[] = []; marks: Record<string, number> = {};
  go(...p: P3[]) { this.pts.push(...p); return this; }
  mark(name: string) { this.marks[name] = this.pts.length; return this; }
  /** a full circle standing up: from (x, y, z), heading `h`, radius r, coming out `off` metres to the side */
  loop(name: string, x: number, y: number, z: number, h: number, r: number, off: number) {
    const fx = Math.sin(h), fz = Math.cos(h); this.mark(name);
    for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI * 2, f = Math.sin(a) * r * (0.92 - 0.1 * Math.cos(a)), o = (off * k) / 12; this.pts.push([x + fx * f + fz * o, y + r * (1 - Math.cos(a)) * 1.08, z + fz * f - fx * o]); }
    this.marks[name + '1'] = this.pts.length - 1; return this;
  }
}
export interface TrackLook { rail: number; spine: number; post: number; tie: number; flume?: boolean; /** the train hangs under the rails */ hang?: boolean }
export interface TrackSpec {
  lay: Layout; look: TrackLook; ground: (x: number, z: number) => number;
  /** names of loops, and of rolls with how many turns: both have a second mark, name + '1' */ loops?: string[]; rolls?: [string, number][];
  /** from mark to mark the track turns about itself by so many turns, and stays turned (up a shaft, say) */ twists?: [string, string, number][];
  /** from mark to mark the way up is told, not worked out */ aims?: { from: string; to: string; up: (p: THREE.Vector3, u: number) => THREE.Vector3 }[];
  /** a piece of track that tips over: the train stops on it at mark `at` (level, `len` metres), it swings down until it points at the ground, and lets go */ tilt?: { at: string; len: number; secs: number };
  /** from mark to mark there is no track at all: the train flies */ gaps?: [string, string][];
  /** the chain or motor: from mark a to mark b the train is taken to this speed (m/s), gaining `acc` a second */ pulls: [string, string, number, number?][];
  /** how far apart the posts stand, how tall they get at most, and where none may */ every?: number; tall?: number; clear?: (x: number, z: number) => boolean;
  /** each car: the front one first */ cars: THREE.Object3D[]; gap: number; /** the front car runs so much further ahead of the others */ lead?: number; seat: THREE.Vector3; top?: number; low?: number; drag?: number; rest?: number;
}
export interface Frame { p: THREE.Vector3; T: THREE.Vector3; U: THREE.Vector3; S: THREE.Vector3 }

export class RideTrack {
  readonly group = new THREE.Group(); readonly P: THREE.Vector3[] = []; private T: THREE.Vector3[] = []; private U: THREE.Vector3[] = []; private n = 0;
  s = 0; speed = 0; running = false; private rest: number; private pulls: { a: number; b: number; v: number; acc: number }[]; readonly stop = 0;
  /** the rails glow at night */ readonly neon: THREE.MeshStandardMaterial[] = [];
  readonly q = new THREE.Quaternion(); readonly seat = new THREE.Vector3(); facing = 0; private fired = new Set<number>();
  /** things that happen when the front car gets somewhere */ events: { i: number; f: () => void }[] = [];
  private M = new THREE.Matrix4(); private qa = new THREE.Quaternion();
  /** the child sits in the front car */ kid = false; onHome: () => void = () => {};
  readonly at: (name: string) => number;
  /** 0..1: the child holds the button, so the motor gives a bit extra where it shoots the train off */ boost = 0;

  constructor(parent: THREE.Object3D, private o: TrackSpec) {
    parent.add(this.group); const { pts, marks } = o.lay, curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true, 'centripetal'); curve.arcLengthDivisions = 5000;
    const L = this.n = Math.round(curve.getLength()), lens = curve.getLengths(); for (let i = 0; i < L; i++) { this.P.push(curve.getPointAt(i / L)); this.T.push(curve.getTangentAt(i / L).normalize()); }
    this.at = (name) => name === 'end' ? L - 1 : Math.min(L - 1, Math.round((lens[Math.round((marks[name] / pts.length) * 5000)] / lens[5000]) * L));
    this.pulls = o.pulls.map(([a, b, v, acc]) => ({ a: this.at(a), b: this.at(b), v, acc: acc ?? 9 })); this.rest = o.rest ?? 7;
    this.ups(); if (o.tilt) { // level up to the hinge, then straight down
      const a = this.hinge = this.at(o.tilt.at), h = new THREE.Vector3(...pts[marks[o.tilt.at]]), t = this.T[a - 6].clone().setY(0).normalize(), up = new THREE.Vector3(0, 1, 0), down = up.clone().negate();
      for (let k = 0; k <= o.tilt.len + 2; k++) { this.P[a - k] = h.clone().addScaledVector(t, -k); this.T[a - k] = t; this.U[a - k] = up; } for (let k = 1; k < 16; k++) { this.P[a + k].set(h.x, h.y - k, h.z); this.T[a + k] = down; } let u = t; for (let k = 1; k < 60; k++) { const T = this.T[a + k]; u = u.clone().addScaledVector(T, -u.dot(T)).normalize(); this.U[a + k] = u; }
    }
    if (o.look.flume) this.flume(); else this.rails(); this.posts();
    for (const c of o.cars) this.group.add(c); this.place();
  }
  frame(i: number): Frame { i = ((Math.floor(i) % this.n) + this.n) % this.n; const T = this.T[i], U = this.U[i]; return { p: this.P[i], T, U, S: new THREE.Vector3().crossVectors(U, T) }; }
  get length() { return this.n; }
  /** put a Kit's next things on the track at metre i, `off` above it (x to the side, y up, z along) */
  on(k: Kit, i: number, off = 0) { const f = this.frame(i); k.at.makeBasis(f.S, f.U, f.T).setPosition(f.p.clone().addScaledVector(f.U, off)); }

  private ups() {
    const L = this.n, o = this.o, loops = (o.loops ?? []).map((k) => [this.at(k), this.at(k + '1')]), rolls = (o.rolls ?? []).map(([k, n]) => [this.at(k), this.at(k + '1'), n]), lean: number[] = [];
    for (let i = 0; i < L; i++) { const a = this.T[(i - 6 + L) % L], b = this.T[(i + 6) % L], turn = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z) / 12; lean.push(o.look.flume || Math.hypot(a.x, a.z) < 0.35 || Math.hypot(b.x, b.z) < 0.35 ? 0 : THREE.MathUtils.clamp(turn * 30, -1.15, 1.15)); }
    const near = (i: number) => { let k = 0; for (let j = -12; j <= 12; j++) k += lean[(i + j + L) % L]; return k / 25; }, up = new THREE.Vector3(0, 1, 0), base: THREE.Vector3[] = []; let U = up.clone();
    const twists = (o.twists ?? []).map(([a, b, n]) => [this.at(a), this.at(b), n]), ease = (w: number) => { w = Math.max(0, Math.min(1, w)); return w * w * (3 - 2 * w); };
    for (let i = 0; i < L; i++) {
      const T = this.T[i]; for (const [a, b, n] of twists) if (i > a && i <= b) U = U.clone().applyAxisAngle(T, (ease((i - a) / (b - a)) - ease((i - 1 - a) / (b - a))) * Math.PI * 2 * n); U = U.clone().addScaledVector(T, -U.dot(T)).normalize(); const flat = 1 - Math.abs(T.y);
      if (!loops.some(([a, b]) => i > a - 2 && i < b + 2) && flat > 0.12) { const side = new THREE.Vector3().crossVectors(up, T).normalize(), w = new THREE.Vector3().crossVectors(T, side).applyAxisAngle(T, near(i)); U.lerp(w, 0.1 * Math.min(1, flat * 2)).addScaledVector(T, -U.dot(T)).normalize(); }
      for (const q of o.aims ?? []) { const a = this.at(q.from), b = this.at(q.to); if (i >= a && i <= b) { const u = q.up(this.P[i], (i - a) / (b - a)).clone(); U = u.addScaledVector(T, -u.dot(T)).normalize(); } }
      base.push(U);
    }
    for (let i = 0; i < L; i++) { let roll = 0; for (const [a, b, n] of rolls) { const w = (i - a) / (b - a); if (w > 0 && w < 1) roll = w * w * (3 - 2 * w) * Math.PI * 2 * n; } this.U.push(base[i].clone().applyAxisAngle(this.T[i], roll)); }
  }
  /** Pull an outline along the whole track. `shut` joins its last point to its first; `size` makes it wider and narrower on the way (0..1), round the height `cy`. */
  sweep(shape: [number, number][], shut: boolean, step = 1, from = 0, to = this.n, size?: (u: number) => number, cy = 0) {
    const N = Math.floor((to - from) / step), m = shape.length, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let k = 0; k <= N; k++) { const f = this.frame(from + k * step), w = size?.(k / N) ?? 1; shape.forEach(([x0, y0], j) => { const x = x0 * w, y = cy + (y0 - cy) * w; pos.push(f.p.x + f.S.x * x + f.U.x * y, f.p.y + f.S.y * x + f.U.y * y, f.p.z + f.S.z * x + f.U.z * y); uv.push(j / (m - 1), k * step); }); }
    for (let k = 0; k < N; k++) for (let j = 0; j < (shut ? m : m - 1); j++) { const a = k * m + j, b = k * m + (j + 1) % m; idx.push(a, b, a + m, b, b + m, a + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  private put(g: THREE.BufferGeometry, m: THREE.Material) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; this.group.add(o); return o; }
  /** the stretches that have rails */
  private pieces() { const out: [number, number][] = []; let a = 0; for (const [p, q] of [...(this.o.gaps ?? []).map((g) => [this.at(g[0]), this.at(g[1])]), ...(this.o.tilt ? [[this.hinge - this.o.tilt.len, this.hinge]] : [])].sort((x, y) => x[0] - y[0])) { out.push([a, p]); a = q; } out.push([a, this.n]); return out; }
  // ---------- the piece that tips ----------
  private hinge = -9; /** 0 level .. 1 pointing straight down */ tip = 0; private tipT = -1; private flap: THREE.Group | null = null; private Q = new THREE.Quaternion();
  /** waiting on it: 0 not, else how far the wait has come (0..1) */ get hanging() { return this.tipT < 0 ? 0 : Math.min(1, this.tipT / this.o.tilt!.secs); }
  private onFlap(i: number) { return this.hinge >= 0 && i > this.hinge - this.o.tilt!.len - 0.01 && i <= this.hinge; }
  private swing(f: Frame): Frame { const h = this.P[this.hinge], S = f.S.clone(), q = this.Q.setFromAxisAngle(S, this.tip * Math.PI / 2); return { p: f.p.clone().sub(h).applyQuaternion(q).add(h), T: f.T.clone().applyQuaternion(q), U: f.U.clone().applyQuaternion(q), S }; }
  /** where the train is at metre s, between the points, with the tipping piece where it is now */
  pose(s: number): Frame {
    s = ((s % this.n) + this.n) % this.n; const i = Math.floor(s), f = s - i, a = this.frame(i), h = this.hinge;
    if (h >= 0 && this.tip > 0 && s > h - this.o.tilt!.len && s <= h) return this.swing({ ...a, p: this.P[h].clone().addScaledVector(this.T[h], s - h) });
    if (h >= 0 && i === h) return this.tip > 0.5 ? this.frame(i + 1) : a; const b = this.frame(i + 1), T = a.T.clone().lerp(b.T, f).normalize(), U = a.U.clone().lerp(b.U, f); U.addScaledVector(T, -U.dot(T)).normalize(); return { p: a.p.clone().lerp(b.p, f), T, U, S: new THREE.Vector3().crossVectors(U, T) };
  }
  /** no track here: the train is in the air */ gone(i: number) { return this.onFlap(i) || (this.o.gaps ?? []).some((g) => i > this.at(g[0]) && i < this.at(g[1])); }
  private rails() {
    const { look } = this.o, ring = (x: number, y: number, r: number, n: number) => Array.from({ length: n }, (_, j) => [x + Math.cos((j / n) * 6.2832) * r, y + Math.sin((j / n) * 6.2832) * r] as [number, number]);
    const M = (c: number, r = 0.4, m = 0.3) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide });
    const cut = this.pieces(); this.put(mergeGeometries(cut.flatMap(([a, b]) => [this.sweep(ring(-0.62, 0, 0.09, 6), true, 1, a, b), this.sweep(ring(0.62, 0, 0.09, 6), true, 1, a, b)]))!, M(look.rail)); this.neon.push(this.put(mergeGeometries(cut.map(([a, b]) => this.sweep(ring(0, look.hang ? 0.55 : -0.55, 0.24, 6), true, 2, a, b)))!, M(look.spine)).material as THREE.MeshStandardMaterial, (this.group.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial); for (const m of this.neon) m.emissive.copy(m.color);
    const N = Math.floor(this.n / 2), tie = new THREE.InstancedMesh(new THREE.BoxGeometry(1.35, 0.1, 0.22), M(look.tie, 0.7, 0), N), m = this.M;
    const k1 = look.hang ? -0.2 : 0.1; let n = 0; for (let k = 0; k < N; k++) { if (this.gone(k * 2)) continue; const f = this.frame(k * 2); tie.setMatrixAt(n++, m.makeBasis(f.S, f.U, f.T).setPosition(f.p.x - f.U.x * k1, f.p.y - f.U.y * k1, f.p.z - f.U.z * k1)); } tie.count = n; tie.castShadow = true; tie.frustumCulled = false; this.group.add(tie);
    if (this.o.tilt) { const L = this.o.tilt.len, h = this.hinge, g = this.flap = new THREE.Group(), f = this.frame(h - 2), tube = (x: number, y: number, r: number) => new THREE.CylinderGeometry(r, r, L, 8).rotateX(Math.PI / 2).translate(x, y, -L / 2), add = (q: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(q, m); o.castShadow = true; g.add(o); };
      add(mergeGeometries([tube(-0.62, 0, 0.09), tube(0.62, 0, 0.09)])!, M(look.rail)); add(mergeGeometries([tube(-1.0, -0.6, 0.22), tube(1.0, -0.6, 0.22), ...Array.from({ length: L / 2 }, (_, k) => new THREE.BoxGeometry(2.3, 0.16, 0.3).translate(0, -0.3, -1 - k * 2))])!, M(look.tie, 0.7, 0)); this.home0.setFromRotationMatrix(m.makeBasis(f.S, f.U, f.T)); g.position.copy(this.P[h]); g.quaternion.copy(this.home0); this.group.add(g); }
  }
  private home0 = new THREE.Quaternion();
  /** the water in the channel; its picture runs along */ water: THREE.Texture | null = null;
  private flume() {
    const { look } = this.o, M = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide });
    this.put(this.sweep([[-1.55, 0.75], [-1.3, 0.75], [-1.2, -0.3], [1.2, -0.3], [1.3, 0.75], [1.55, 0.75], [1.45, -0.5], [-1.45, -0.5]], true), M(look.rail));
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#39b7ea'; x.fillRect(0, 0, 64, 256); x.strokeStyle = '#d8f6ffcc'; x.lineCap = 'round';
    for (let i = 0; i < 34; i++) { x.lineWidth = 1 + (i % 3); const a = (i * 37) % 64, b = (i * 71) % 256; for (const o of [-256, 0, 256]) { x.beginPath(); x.moveTo(a, b + o); x.quadraticCurveTo(a + 5, b + 14 + o, a, b + 26 + (i % 4) * 8 + o); x.stroke(); } }
    const t = this.water = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 0.14); t.colorSpace = THREE.SRGBColorSpace;
    const wm = new THREE.MeshStandardMaterial({ map: t, emissive: 0x2f9fe0, emissiveMap: t, emissiveIntensity: 0, roughness: 0.34, metalness: 0, side: THREE.DoubleSide }); wm.userData.water = true; this.neon.push(wm); this.put(this.sweep([[-1.22, 0.22], [1.22, 0.22]], false), wm).castShadow = false;
  }
  private posts() {
    const { ground, clear, every = 16, look } = this.o, list: { x: number; z: number; a: number; b: number }[] = [], arms: [number, number, number, number][] = [], m = this.M; let last = -99;
    for (let i = 0; i < this.n; i++) {
      const p = this.P[i], gy = ground(p.x, p.z); if (i - last < every || this.gone(i) || p.y - gy < 2.2 || p.y - gy > (this.o.tall ?? 1e9) || Math.abs(this.T[i].y) > 0.8 || this.U[i].y < 0.5 || clear && !clear(p.x, p.z)) continue;
      if (this.P.some((q, j) => j % 2 === 0 && q.y < p.y - 3 && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 9)) continue; // it would stand on the track below
      if (look.hang) { const S = this.frame(i).S, l = Math.hypot(S.x, S.z) || 1, x = p.x + (S.x / l) * 4.2, z = p.z + (S.z / l) * 4.2; if (this.P.some((q, j) => j % 2 === 0 && q.y < p.y + 1 && Math.abs(j - i) > 12 && (q.x - x) ** 2 + (q.z - z) ** 2 < 25)) continue; list.push({ x, z, a: ground(x, z) - 0.4, b: p.y + 1.5 }); arms.push([p.x, p.y + 1.25, p.z, Math.atan2(S.x, S.z)]); }
      else list.push({ x: p.x, z: p.z, a: gy - 0.4, b: p.y - 0.6 }); last = i;
    }
    if (!list.length) return; const M = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }), post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.4, 1, 9), M(look.post), list.length), foot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.8, 1, 0.6, 10), M(look.spine), list.length);
    list.forEach((p, i) => { post.setMatrixAt(i, m.makeScale(1, p.b - p.a, 1).setPosition(p.x, (p.a + p.b) / 2, p.z)); foot.setMatrixAt(i, m.makeTranslation(p.x, p.a + 0.5, p.z)); }); post.castShadow = true; if (arms.length) { const g = mergeGeometries([new THREE.BoxGeometry(0.5, 0.5, 4.6).translate(0, 0, 2.1), new THREE.BoxGeometry(0.4, 0.7, 0.4).translate(0, -0.4, 0)])!, o = new THREE.InstancedMesh(g, M(look.post), arms.length); arms.forEach(([x, y, z, h], i) => o.setMatrixAt(i, m.makeRotationY(h).setPosition(x, y, z))); o.castShadow = true; o.frustumCulled = false; this.group.add(o); } for (const o of [post, foot]) { o.frustumCulled = false; this.group.add(o); }
  }

  // ---------- the train ----------
  place() {
    this.o.cars.forEach((c, k) => {
      const { p, T, U, S } = this.pose(this.s - k * this.o.gap - (k ? this.o.lead ?? 0 : 0)); c.position.copy(p); c.quaternion.setFromRotationMatrix(this.M.makeBasis(S, U, T));
      if (!k) { this.q.copy(c.quaternion); this.seat.copy(this.o.seat).applyQuaternion(this.q).add(c.position); if (Math.hypot(T.x, T.z) > 0.05) this.facing = Math.atan2(T.x, T.z); }
    });
    if (this.flap) this.flap.quaternion.copy(this.home0).multiply(this.Q.setFromAxisAngle(this.X, this.tip * Math.PI / 2));
  }
  private X = new THREE.Vector3(1, 0, 0);
  /** a place `back` metres behind the front car, over the track */
  behind(back: number, y = this.o.seat.y + 0.42 * back, x = 0) { const f = this.pose(this.s - back); return f.p.clone().addScaledVector(f.U, y).addScaledVector(f.S, x); }
  get height() { return this.P[Math.floor(this.s) % this.n].y; }
  /** sitting in the station with the doors open */ get home() { return !this.running && this.s < 0.5; }
  start() { this.running = true; this.speed = 0; this.fired.clear(); this.go++; this.wait = 0; this.tip = 0; this.tipT = -1; this.held = this.called = false; }
  /** a child is waiting: the train comes round the last bend at once, and then it stays */
  call() { this.called = true; if (!this.running) { this.held = true; this.wait = 0; } else if (this.n - this.s > 45) { this.s = this.n - 45; this.speed = 11; for (const [i, e] of this.events.entries()) if (e.i <= this.s) this.fired.add(i); } }
  /** a child stands beside it: it does not leave without them */ stay() { this.held = true; this.wait = 0; } get stands() { return this.held && this.wait < 20; }
  /** nobody comes any more: the monsters go */ free() { this.held = this.called = false; this.wait = 3; }
  private wait = 3; /** it stands in the station and waits for somebody (never longer than half a minute) */ held = false; called = false; /** how many times it has left */ private go = 0; /** who holds the button, by seat */ push = [0, 0];
  // ---------- the same in every browser (together.ts) ----------
  private static KEYS = ['s', 'speed', 'running', 'wait', 'held', 'called', 'go', 'boost', 'tip', 'tipT', 'push'] as const;
  save() { return pack(this, RideTrack.KEYS); }
  load(l: number[]) {
    const go = this.go, was = this.running; unpack(this, RideTrack.KEYS, l); if (was && (!this.running || go !== this.go)) this.onHome();
    if (go !== this.go) { this.fired.clear(); this.events.forEach((e, i) => { if (e.i <= this.s) this.fired.add(i); }); this.tips.forEach((e, i) => { if (e.t <= this.tipT) this.fired.add(-1 - i); }); } this.place();
  }
  private once(i: number, f: () => void, quiet: boolean) { if (this.fired.has(i)) return; this.fired.add(i); if (!quiet) f(); }
  /** the motor that has hold of the train at metre s */
  private pull(s: number) { return this.pulls.find((p) => s >= p.a && s < p.b); }
  /** the motor shoots it off right now: time for fire */ get burning() { const p = this.running ? this.pull(this.s) : undefined; return !!p && p.v > 28 && this.speed < p.v * (1 + 0.14 * this.boost) + 4; }
  private faster(s: number, v: number, dt: number, boost: number) {
    const o = this.o, pull = this.pull(s), left = this.n - s;
    if (pull) { const want = pull.v * (pull.v > 28 ? 1 + 0.14 * boost : 1); v += THREE.MathUtils.clamp(want - v, -pull.acc * dt * 1.6, pull.acc * dt); }
    else v = THREE.MathUtils.clamp(v - (9.81 * this.T[Math.floor(s) % this.n].y * 0.92 + v * v * (o.drag ?? 0.0016) + 0.12) * dt, this.hinge >= 0 && s > this.hinge - 1 && s < this.hinge + 30 ? 1 : o.low ?? 8, o.top ?? 60);
    return Math.min(v, Math.sqrt(2 * 7 * left) + 0.6);
  }
  /** when the train gets to each metre, in seconds from the start */
  times() { const out: number[] = []; let s = 0, v = 0, t = 0; const dt = 1 / 60; while (out.length < this.n) { while (out.length <= s && out.length < this.n) { if (out.length === this.hinge + 1) t += this.o.tilt!.secs; out.push(t); } if (s >= this.n - 0.05 || t > 400) break; v = this.faster(s, v, dt, 0); s += v * dt; t += dt; } while (out.length < this.n) out.push(t); return out; }
  /** things that happen while it hangs, by seconds */ tips: { t: number; f: () => void }[] = [];
  /** one step of 1/60 s; standing in the station it leaves by itself after a while, with monsters only */
  tick(quiet = false) {
    const dt = 1 / 60; if (!this.running) { this.wait += this.held ? dt : -dt; if (this.held ? this.wait > 30 : this.wait < 0) this.start(); return; }
    this.boost += (Math.min(1, this.push[0] + this.push[1]) - this.boost) * Math.min(1, dt * 11);
    if (this.hinge >= 0) { // on the piece that tips: wait, hang, fall
      const h = this.hinge, tl = this.o.tilt!, stop = h - 0.4, n = this.o.cars.length * this.o.gap;
      if (this.tipT >= 0 && this.tipT < tl.secs) { this.tipT += dt; const w = Math.max(0, Math.min(1, (this.tipT - 1) / (tl.secs - 2.2))), shake = w > 0 && w < 1 ? Math.sin(this.tipT * 31) * 0.004 : 0; this.tip = w * w * (3 - 2 * w) + shake; if (this.tipT >= tl.secs) { this.tip = 1; this.speed = 1; } this.tips.forEach((e, i) => { if (this.tipT >= e.t) this.once(-1 - i, e.f, quiet); }); return; }
      if (this.tipT < 0 && this.s + this.speed * dt >= stop && this.s < h) { this.s = stop; this.speed = 0; this.tipT = 0; return; }
      if (this.tipT >= tl.secs && this.s > h + n + 6 && this.tip > 0) this.tip = Math.max(0, this.tip - dt * 0.35);
    }
    this.speed = this.faster(this.s, this.speed, dt, this.boost); this.s += this.speed * dt;
    this.events.forEach((e, i) => { if (this.s >= e.i) this.once(i, e.f, quiet); });
    if (this.s >= this.n - 0.05) { this.s = 0; this.running = false; this.speed = 0; this.held = this.called; this.wait = this.held ? 0 : this.rest; this.push.fill(0); this.boost = 0; this.place(); this.onHome(); }
  }
  /** where the front car's seat number n is (`k` cars back), turned like its car */
  spot(o: { p: THREE.Vector3; q: THREE.Quaternion }, x: number, y: number, z: number, k = 0) { const c = this.o.cars[k]; o.q.copy(c.quaternion); o.p.set(x, y, z).applyQuaternion(c.quaternion).add(c.position); }
}
