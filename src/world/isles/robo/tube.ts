// The WHOOSH TUBE: a glass tube that sucks the child round all three gears of Robot Island. It loops
// over the sea, circles Box City, dives under the water, climbs up to the clouds and winds down
// round MAX's head. Three stations; hold jump to stay in and go on.
import * as THREE from 'three';
import type { R } from '../../../engine/physics';
import { Part, Kit, rbox, botGlow, seeMat, type Put, type RoboTools, type World, PI, TAU, Y, V, clamp, pick, DARK, ORANGE, TEAL, GOLD, SILVER, INK, VIOLET } from './part';
import { board } from '../planes';
import { say, monsterVoice } from '../../../audio/voice';

const T1 = V(44, 0, 1126), T2 = V(-51.5, 0, 1319.5), T3 = V(216, 0, 1315.5), AX = Y + 2.5; // the tube's middle at a station
/** the way round: x, y, z; a station's number, or 'loop' (the sky stays where the loop wants it) */
type Pt = [number, number, number, (number | 'loop')?];
const loop = (x: number, y: number, z: number, dx: number, dz: number, r: number, side: number): Pt[] => { const o: Pt[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU, f = Math.sin(a) * r, k = (i / 10 - 0.5) * side; o.push([x + dx * f - dz * k, y + r - Math.cos(a) * r, z + dz * f + dx * k, 'loop']); } return o; };
const WAY: Pt[] = [
  [50, AX, 1122.5], [T1.x, AX, T1.z, 0], [38, AX, 1129.5], [22, 9, 1144], [2, 22, 1160], [-26, 24, 1168], ...loop(-52, 12, 1168, -1, 0.02, 11, 7), [-84, 13, 1166], [-128, 20, 1172], [-168, 26, 1206], [-182, 18, 1252], [-172, 8, 1296], [-138, 6, 1326], [-96, 5, 1331], [-62, AX, 1323.4],
  [T2.x, AX, T2.z, 1], [-41, AX, 1316], [-20, 0, 1316], [6, -8.5, 1328], [40, -11, 1342], [80, -11, 1346], [118, -11.5, 1336], [152, -8, 1322], [184, 0, 1316], [206, AX, 1315.6],
  [T3.x, AX, T3.z, 2], [227, AX, 1315], [254, 8, 1306], [282, 24, 1278], [290, 42, 1236], [272, 56, 1196], [236, 58, 1172], ...loop(196, 38, 1160, -0.99, -0.14, 13, 8), [160, 40, 1152], [128, 42, 1134], [98, 40, 1124], [70, 38, 1127], [52, 35, 1140], [52, 31, 1158], [70, 27, 1167], [88, 22, 1156], [88, 17, 1136], [74, 11, 1122], [62, AX + 1.6, 1118.5],
];
const NAMES = ['MAX', 'BOX CITY', 'ROBO RUN'];

export class WhooshTube extends Part {
  readonly len: number; private P: THREE.Vector3[] = []; private F: THREE.Vector3[] = []; private U: THREE.Vector3[] = []; readonly stops: number[] = [0, 0, 0]; private kids!: { m: THREE.InstancedMesh; l: THREE.InstancedMesh; s: number[] };
  s = 0; v = 0; riding = false; private qq = new THREE.Quaternion(); private seat = V(); private last = -1; private stay = false; private said = 0;
  readonly mouths: { p: THREE.Vector3; at: THREE.Vector3; yaw: number }[] = [];
  constructor(scene: THREE.Scene, R1: R, world: World, k: RoboTools) {
    super(scene, R1, world, k, 'whoosh tube'); const c = new THREE.CatmullRomCurve3(WAY.map((p) => V(p[0], p[1], p[2])), true, 'centripetal'); c.arcLengthDivisions = 3000; this.len = Math.floor(c.getLength()); const n = this.len;
    for (let i = 0; i < n; i++) { this.P.push(c.getPointAt(i / n)); this.F.push(c.getTangentAt(i / n)); }
    // which way is up: carried along the tube and pulled gently back to the sky, except in a loop
    const near = (p: THREE.Vector3) => { let b = 0, d = 1e9; WAY.forEach((q, i) => { const e = (q[0] - p.x) ** 2 + (q[1] - p.y) ** 2 + (q[2] - p.z) ** 2; if (e < d) { d = e; b = i; } }); return WAY[b][3] === 'loop'; }, up = V(0, 1, 0), w = V(), q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) { if (i) up.applyQuaternion(q.setFromUnitVectors(this.F[i - 1], this.F[i])); const f = this.F[i]; if (!near(this.P[i])) { w.set(0, 1, 0).addScaledVector(f, -f.y); if (w.lengthSq() > 0.05) { w.normalize(); if (up.dot(w) < -0.8) up.addScaledVector(V(f.z, 0, -f.x), 0.2); up.lerp(w, 0.16); } } up.addScaledVector(f, -up.dot(f)).normalize(); this.U.push(up.clone()); }
    [T1, T2, T3].forEach((t, k2) => { let b = 0, d = 1e9; this.P.forEach((p, i) => { const e = Math.hypot(p.x - t.x, p.z - t.z) + Math.abs(p.y - AX) * 3; if (e < d) { d = e; b = i; } }); this.stops[k2] = b; });
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }); const tube = new THREE.Mesh(new THREE.TubeGeometry(c, Math.round(n / 1.3), 1.4, 14, true), glass); tube.renderOrder = 3; this.g.add(tube);
    { const at: THREE.Matrix4[] = [], col: number[] = []; for (let i = 0; i < n; i += 7) { this.m4.lookAt(this.P[i], this.a.copy(this.P[i]).sub(this.F[i]), this.U[i]).setPosition(this.P[i]); at.push(this.m4.clone()); col.push([0x7af2ff, 0xff7ab8, 0xffe14d, 0x7affa8][Math.floor(i / 49) % 4]); } const r = new Kit(), l = new Kit(); r.add(new THREE.TorusGeometry(1.47, 0.1, 6, 22), 0xffffff, 0, 0, 0); l.add(new THREE.TorusGeometry(1.5, 0.045, 4, 22), 0xffffff, 0, 0, 0.09).add(new THREE.TorusGeometry(1.5, 0.045, 4, 22), 0xffffff, 0, 0, -0.09); const m = this.many(r.geo(), at), g = this.many(l.geo(), at, botGlow, false), cc = new THREE.Color(); at.forEach((_m, i) => { m.setColorAt(i, cc.setHex([0x5a6684, ORANGE][Math.floor(i / 7) % 2])); g.setColorAt(i, cc.setHex(col[i])); }); }
    this.stations();
    { const q2 = new Kit(), l = new Kit(); q2.add(rbox(0.8, 0.8, 0.8, 0.22), 0xffffff, 0, 0, 0).add(rbox(0.62, 0.42, 0.1, 0.05), INK, 0, 0.05, 0.38).cyl(0.03, 0.03, 0.34, DARK, 0, 0.55, 0); l.ball(0.09, 0xff5d73, 0, 0.76, 0); for (const s of [-1, 1]) l.ball(0.075, 0x7af2ff, s * 0.15, 0.1, 0.43, { sz: 0.4 }); l.add(new THREE.TorusGeometry(0.09, 0.02, 5, 12, PI), 0x7af2ff, 0, -0.02, 0.44, { rz: PI }); const N = 9, m = this.crowd(q2.geo(), N), g = this.crowd(l.geo(), N, botGlow, false), cc = new THREE.Color(); for (let i = 0; i < N; i++) m.setColorAt(i, cc.setHex([0xe8762e, 0x2f8fd0, 0xe0479a, 0x5cb85c, 0xf2b01e][i % 5])); this.kids = { m, l: g, s: Array.from({ length: N }, (_, i) => (i / N) * n) }; }
    this.g.traverse((o) => { o.userData.noCollide = true; });
  }
  private stations() {
    this.stops.forEach((s, i) => {
      const p = this.P[s], f = this.F[s], yaw = Math.atan2(f.x, f.z), rx = f.z, rz = -f.x, mid = i === 0 ? V(70, 0, 1078) : i === 1 ? V(-85, 0, 1250) : V(200, 0, 1255), side = (mid.x - p.x) * rx + (mid.z - p.z) * rz > 0 ? 1 : -1, sx = rx * side, sz = rz * side, k = new Kit(), L = new Kit(), at = V(p.x + sx * 3.5, Y + 0.9, p.z + sz * 3.5), G = (g: THREE.BufferGeometry, c: number, a: number, y: number, b: number, to = k, o: object = {}) => to.add(g, c, p.x + sx * a + f.x * b, y, p.z + sz * a + f.z * b, { ry: yaw, ...o });
      G(new THREE.CylinderGeometry(4.6, 5, 0.9, 40), DARK, 2.2, Y + 0.45, 0); G(new THREE.CylinderGeometry(4.1, 4.1, 0.08, 40), [ORANGE, VIOLET, TEAL][i], 2.2, Y + 0.93, 0); this.round(p.x + sx * 2.2, Y + 0.45, p.z + sz * 2.2, 0.45, 4.8); for (const st of [0, 1]) { G(rbox(3.4, 0.3, 1, 0.08), SILVER, 7.1 + st * 0.8, Y + 0.55 - st * 0.3, 0, k, { ry: yaw + PI / 2 }); } this.solid(p.x + sx * 7.3, Y + 0.3, p.z + sz * 7.3, 1.7, 0.16, 1, yaw + PI / 2); this.solid(p.x + sx * 8, Y + 0.12, p.z + sz * 8, 1.7, 0.16, 1, yaw + PI / 2);
      // a big machine round the tube with a round mouth, and fans that suck
      for (const b of [-2.6, 2.6]) { G(new THREE.TorusGeometry(1.95, 0.5, 14, 36), b < 0 ? GOLD : [ORANGE, VIOLET, TEAL][i], 0, AX, b); G(rbox(1.1, 2.2, 1.0, 0.2), DARK, 0, Y + 0.9, b); G(new THREE.TorusGeometry(2.3, 0.07, 6, 40), b < 0 ? 0xffe14d : 0x7af2ff, 0, AX, b, L); } G(rbox(5.4, 0.7, 0.7, 0.2), SILVER, 0, AX + 2.7, 0, k, { ry: yaw + PI / 2 }); for (const b of [-1.4, 0, 1.4]) G(new THREE.SphereGeometry(0.2, 12, 8), b ? 0x7af2ff : 0xff5d73, 0.35, AX + 2.7, b, L); this.solid(p.x, Y + 1, p.z, 0.9, 1, 3.2, yaw, true);
      this.put(k, L, this.g, seeMat); for (const d of [1, -1]) { const b = board('WHOOSH!', '#2b3350', '#7af2ff', 4.6, 1.15); b.position.set(p.x + sx * d * 0.4, AX + 3.7, p.z + sz * d * 0.4); b.rotation.y = Math.atan2(sx * d, sz * d); this.g.add(b); } this.mouths.push({ p: V(p.x + sx * 1.9, AX, p.z + sz * 1.9), at, yaw });
    });
  }
  private i(s: number) { return ((Math.floor(s) % this.len) + this.len) % this.len; }
  private at(s: number, o: THREE.Vector3) { const f = s - Math.floor(s); return o.copy(this.P[this.i(s)]).lerp(this.P[this.i(s + 1)], f); }
  private q0 = new THREE.Quaternion(); private turnAt(s: number, o: THREE.Quaternion) { const f = s - Math.floor(s), g = (i: number, q: THREE.Quaternion) => q.setFromRotationMatrix(this.m4.lookAt(this.a.set(0, 0, 0), this.b.copy(this.F[i]).negate(), this.U[i])); g(this.i(s), o); g(this.i(s + 1), this.q0); return o.slerp(this.q0, f); }
  /** climb in at a station */
  enter(i: number) {
    const M = this.mouths[i]; this.last = i; this.s = this.stops[i]; this.v = 3; this.stay = false; this.k.player.act = { emo: 'happy', cheer: 1 }; this.k.S.hold = this.hop(this.P[this.stops[i]].clone().setY(AX - 0.9), M.yaw, 0.6, 0.9, () => { this.riding = true; this.k.player.carry = null; this.k.cam.kick(0.2, 0.4); say(pick(['Whoooosh!', 'Hold on to your hat! Whoosh!', 'Three, two, one, whoosh!']), monsterVoice(31, 1.1)); this.k.sp.burst(this.at(this.s, this.b), 40, [0x7af2ff, 0xffffff], 7, 0.12); return this.hold; });
  }
  private arms = (kid: any, t: number) => { for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; kid.arms[i].rotation.set(-2.7 + Math.sin(t * 9 + i) * 0.15, 0, s * 0.25); kid.elbows[i].rotation.set(0, 0, 0); } };
  readonly hold = { verb: '', how: 'whoosh', off: () => { this.seat.copy(this.mouths[this.nextStop()].p); this.leave(this.nextStop()); }, step: (dt: number, _x: number, _y: number, push: boolean) => this.go(dt, push), view: () => this.riding ? { p: this.seat, h: 0, v: 0, far: 0, q: this.qq, fast: clamp((this.v - 14) / 40, 0, 1) } : null };
  /** the station that comes next */ private nextStop() { return (this.last + 1) % 3; }
  private go(dt: number, push: boolean) {
    const P = this.k.player, n = this.nextStop(), to = (this.stops[n] - this.s + this.len) % this.len, slope = this.F[this.i(this.s)].y; const want = to < 34 && !push ? 7 + to * 0.7 : 38 - slope * 14; this.v += (want - this.v) * Math.min(1, dt * (want < this.v ? 2.4 : 1.1)); const st = this.v * dt; this.s = (this.s + st) % this.len;
    this.at(this.s, this.seat); this.turnAt(this.s, this.qq); const up = this.b.set(0, 1, 0).applyQuaternion(this.qq); P.seat = { x: this.seat.x - up.x * 0.35, y: this.seat.y - up.y * 0.35 + 0, z: this.seat.z - up.z * 0.35, facing: 0 } as any; P.orient = this.qq; P.armsSeated = true; P.arms = this.arms; P.act = { emo: 'wow', cheer: 1 };
    if (this.said < this.t && this.seat.y < -4) { this.said = this.t + 20; say('Look! Fish! We are under the sea!', monsterVoice(31, 1.1)); } if (this.said < this.t && this.seat.y > 54) { this.said = this.t + 20; say('Woohoo! We are up in the clouds!', monsterVoice(31, 1.1)); }
    if (to - st <= 0.6 || to < 0.6) { if (push) { this.last = n; this.stay = true; return true; } this.leave(n); return false; } return true;
  }
  private leave(n: number) { const P = this.k.player; this.riding = false; P.seat = null; P.orient = null; P.armsSeated = false; P.arms = null; P.act = null; const M = this.mouths[n]; P.teleport(this.seat.x, this.seat.y - 0.9, this.seat.z, M.yaw); if (this.k.S.hold === this.hold) this.k.S.hold = null; const m = this.mouths.reduce((a, b) => (b.p.distanceTo(this.seat) < a.p.distanceTo(this.seat) ? b : a)); if (m.p.distanceTo(this.seat) < 12) { P.teleport(m.at.x, m.at.y + 0.05, m.at.z, Math.atan2(m.at.x - m.p.x, m.at.z - m.p.z)); this.k.sp.burst(this.a.copy(m.p), 30, [0xffffff, 0x7af2ff], 6, 0.12); this.k.title(NAMES[this.mouths.indexOf(m)]); } }
  best(p: THREE.Vector3) { this.fresh(); if (this.near > 240 || this.riding) return null; this.mouths.forEach((m, i) => { const d = Math.hypot(p.x - m.at.x, p.z - m.at.z); if (d < 4 && Math.abs(p.y - m.at.y) < 2.4) this.set(m.p.x, AX + 1.2, m.p.z, d - 0.5, `Whoosh to ${['Box City', 'Robo Run', 'MAX'][i]}`, () => this.enter(i)); }); return this.offer; }
  update(dt: number, kid: THREE.Vector3, _eye: THREE.Vector3) {
    this.t += dt; this.near = Math.min(...this.mouths.map((m) => Math.hypot(kid.x - m.p.x, kid.z - m.p.z))); if (this.near > 330) return; const K = this.kids; K.s.forEach((s, i) => { s = K.s[i] = (s + dt * (24 - this.F[this.i(s)].y * 8)) % this.len; const d = Math.abs(((s - this.s + this.len * 1.5) % this.len) - this.len / 2), hide = this.riding && d < 9 ? 0 : 1; this.turnAt(s, this.q); this.at(s, this.a); this.m4.compose(this.a, this.q.multiply(this.qz.setFromAxisAngle(this.z, this.t * (i % 2 ? 2 : -2))), this.b.setScalar(hide)); K.m.setMatrixAt(i, this.m4); K.l.setMatrixAt(i, this.m4); }); K.m.instanceMatrix.needsUpdate = K.l.instanceMatrix.needsUpdate = true;
  }
  private qz = new THREE.Quaternion(); private z = V(0, 0, 1);
  lights(put: Put) { for (const m of this.mouths) put('bulb', m.at.x, m.at.y + 3.4, m.at.z, 0x7af2ff); for (let i = 0; i < this.len; i += 40) if (this.P[i].y > 0) put('bulb', this.P[i].x, this.P[i].y - 1.6, this.P[i].z, [0x7af2ff, 0xff7ab8, 0xffe14d][(i / 40) % 3]); }
}
void SILVER;
