// Caleb's tree house: a hollow tree as wide as a house. The leaf in the middle carries the child up to the lookout
// over the crown; from there a slide winds two and a quarter times round the tree, down to the grass.
import * as THREE from 'three';
import { V, PI, TAU, INK, WHITE, pick, say } from '../beach/house';
import { Kit } from '../kit';
import { sfx } from '../../audio/sfx';
import { LAND, ROOM } from './plan';
import { Home, type HomeTools } from './home';

const BARK = 0x9a6a3f, BARK2 = 0x7f5530, YEL = 0xffc93a, RED = 0xe8434f;
/** the lookout: how high over the floor, how wide */ const TOP = 16, DECK = 3.9, TURNS = 2.25, END = -0.95, START = END - TURNS * TAU, N = 260;
const smooth = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
/** the slide's middle line (0 to 1), from the house's middle */
const along = (u: number) => { const a = START + u * TURNS * TAU, r = DECK - 0.2 + 6.4 * smooth(u * 5), y = TOP + 0.1 - (TOP - 0.15) * (u < 0.94 ? u * 1.03 : 0.9682 + (u - 0.94) * 0.53); return V(Math.sin(a) * r, y, Math.cos(a) * r); };
export class Tree extends Home {
  private leaf = new THREE.Group(); private line = Array.from({ length: N + 1 }, (_, i) => along(i / N)); private far: number[] = [0];
  constructor(H0: HomeTools) {
    super('Caleb', H0); const { S } = H0, o = this.out, T = this.T, kid = T.player, gap = ROOM.door / 7.7, pt = (l: [number, number][]) => l.map(([x, y]) => new THREE.Vector2(x, y));
    // the trunk, its roots, ridges in the bark
    const trunk = new Kit().add(new THREE.LatheGeometry(pt([[8.3, -0.6], [7.75, 1], [7.55, 3.2]]), 44, gap, TAU - gap * 2), BARK, 0, 0, 0).add(new THREE.LatheGeometry(pt([[7.55, 3.2], [7.4, 5.8], [6.2, 8]]), 44), BARK, 0, 0, 0), tm = this.part(trunk, this.shell, { side: THREE.DoubleSide, roughness: 0.9 }); void tm;
    for (let i = 0; i < 26; i++) { const a = 0.42 + (i / 25) * (TAU - 0.84); o.cyl(0.16, 0.3, 6.2, i % 2 ? BARK2 : 0xa97848, Math.sin(a) * 7.65, 2.9, Math.cos(a) * 7.65, { ry: a, rx: -0.03 }, 6); } for (let i = 0; i < 9; i++) { const a = 0.62 + (i / 8) * (TAU - 1.24); o.ball(1.3, BARK, Math.sin(a) * 8.2, -0.4, Math.cos(a) * 8.2, { sx: 0.8, sy: 0.75, sz: 1.5, ry: a }); }
    // a friendly face over the door, round windows, a door frame of branches
    for (const s of [-1, 1]) o.ball(0.75, WHITE, s * 1.7, 5.7, 7.25, { sz: 0.6 }).ball(0.38, INK, s * 1.6, 5.65, 7.68, { sz: 0.4 }).ball(0.13, WHITE, s * 1.6 + 0.14, 5.82, 7.84); o.ball(0.62, 0xc98a55, 0, 5.1, 7.5);
    for (const a of [1.1, 2.0, PI, -2.0, -1.1]) { const m = o.at.clone(); o.at.makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 3.1, 7.75)); o.add(new THREE.TorusGeometry(0.85, 0.16, 8, 22), YEL, 0, 0, 0.1).cyl(0.85, 0.85, 0.2, 0xbdf0ff, 0, 0, 0, { rx: PI / 2 }, 22).box(0.09, 1.7, 0.14, YEL, 0, 0, 0.08).box(1.7, 0.09, 0.14, YEL, 0, 0, 0.08); o.at.copy(m); }
    for (const s of [-1, 1]) o.cyl(0.24, 0.3, 3.4, BARK2, s * (ROOM.door + 0.1), 1.6, 7.6, { rz: s * 0.04 }, 9); o.cyl(0.26, 0.26, ROOM.door * 2 + 1, BARK2, 0, 3.3, 7.65, { rz: PI / 2 }, 9); this.sign('CALEB’S TREE HOUSE', '#6a4526', '#fff1c8', 6.4, 1.05, 0, 4.2, 8.1, 0, this.shell);
    // the crown takes the owner's colour
    const crown = new Kit(), leaf = (x: number, y: number, z: number, r: number, c: number) => crown.add(new THREE.IcosahedronGeometry(r, 2), c, x, y, z, { sy: 0.86 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; leaf(Math.sin(a) * 5.3, 9.5 + (i % 2) * 0.8, Math.cos(a) * 5.3, 3.8, [0xffffff, 0xdcdcdc, 0xededed][i % 3]); } leaf(0, 12, 0, 3.6, 0xf4f4f4); const cm = new THREE.Mesh(crown.geo(), this.paint); cm.castShadow = cm.receiveShadow = true; this.shell.add(cm); for (let i = 0; i < 16; i++) { const a = i * 2.4; o.ball(0.3, i % 2 ? RED : YEL, Math.sin(a) * 8.9, 8.2 + (i % 4) * 0.8, Math.cos(a) * 8.9); }
    // the lookout (part of the outside: from the room nobody sees it)
    const b = this.out; b.cyl(DECK, DECK - 0.3, 0.3, 0xc99a68, 0, TOP - 0.16, 0, {}, 30).cyl(1.0, 1.0, 0.03, 0x8fe05a, 0, TOP + 0.01, 0, {}, 22).cyl(0.5, 0.7, 4, BARK2, 0, TOP - 2.2, 0, {}, 10); const posts = 16, sgap = (((START % TAU) + TAU) % TAU); for (let i = 0; i < posts; i++) { const a = (i / posts) * TAU, d = Math.abs(Math.atan2(Math.sin(a + PI / posts - sgap - 0.12), Math.cos(a + PI / posts - sgap - 0.12))), w = TAU * DECK / posts; b.cyl(0.07, 0.07, 1.1, BARK2, Math.sin(a) * (DECK - 0.15), TOP + 0.5, Math.cos(a) * (DECK - 0.15), {}, 7); if (d < 0.36) continue; const c = a + PI / posts; for (const y of [0.55, 1.02]) b.box(w, 0.09, 0.09, 0xe2bd85, Math.sin(c) * (DECK - 0.18), TOP + y, Math.cos(c) * (DECK - 0.18), { ry: c }); this.hard(this.solid(Math.sin(c) * DECK, TOP + 0.6, Math.cos(c) * DECK, w / 2 + 0.06, 0.7, 0.1, c, false)); }
    this.solid(0, TOP - 0.2, 0, DECK * 0.72, 0.2, DECK * 0.72, 0, false); this.solid(0, TOP - 0.2, 0, DECK * 0.72, 0.2, DECK * 0.72, PI / 4, false); b.cyl(0.05, 0.05, 4, 0x8a5a33, -1.9, TOP + 2, -1.9, {}, 7).box(1.5, 0.9, 0.05, RED, -1.15, TOP + 3.5, -1.9).ball(0.12, YEL, -1.9, TOP + 4, -1.9);
    { const a = sgap + PI, x = Math.sin(a) * 2.9, z = Math.cos(a) * 2.9; b.cyl(0.06, 0.1, 1.1, 0xb8bccb, x, TOP + 0.55, z, {}, 8).cyl(0.13, 0.19, 0.9, 0x2f7de1, x, TOP + 1.25, z, { rx: PI / 2 - 0.15, ry: a }, 14); this.use(x * 0.8, TOP + 2.2, z * 0.8, 1.5, () => (S.hold ? '' : 'Look through the telescope'), () => T.look(a), 'telescope'); }
    // the slide: a gutter of wood round the tree, on posts
    { const P: number[] = [], I: number[] = [], M = 8, w = V(), up = V(0, 1, 0), side = V(); for (let i = 0; i <= N; i++) { const p = this.line[i], q = this.line[Math.min(N, i + 1)], r = this.line[Math.max(0, i - 1)]; if (i) this.far.push(this.far[i - 1] + p.distanceTo(r)); side.crossVectors(up, w.subVectors(q, r)).normalize(); for (let j = 0; j <= M; j++) { const a = (j / M) * PI; P.push(p.x + side.x * Math.cos(a) * 0.85, p.y + 0.55 - Math.sin(a) * 0.6, p.z + side.z * Math.cos(a) * 0.85); if (i < N && j < M) { const k = i * (M + 1) + j; I.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = this.part(new Kit().add(g, 0xffb02e, 0, 0, 0), this.shell, { side: THREE.DoubleSide, roughness: 0.4 }); void m;
      for (let i = 60; i < N - 20; i += 15) { const p = this.line[i], a = Math.atan2(p.x, p.z), dy = p.y; if (Math.abs(a) < 0.42) continue; const x = Math.sin(a) * (Math.hypot(p.x, p.z) + 0.95), z = Math.cos(a) * (Math.hypot(p.x, p.z) + 0.95); b.cyl(0.09, 0.12, dy + 1.1, BARK2, x, (dy + 0.5) / 2 - 0.3, z, {}, 7).box(0.12, 0.12, 1.1, BARK2, Math.sin(a) * (Math.hypot(p.x, p.z) + 0.45), dy - 0.1, Math.cos(a) * (Math.hypot(p.x, p.z) + 0.45), { ry: a }); } }
    const s0 = this.line[0]; this.use(s0.x * 0.8, TOP + 2.3, s0.z * 0.8, 1.7, () => (S.hold ? '' : 'Slide down'), () => this.slide(), 'slide');
    // the leaf that goes up and down
    this.part(new Kit().cyl(1.0, 0.8, 0.14, 0x6fcf4a, 0, 0.07, 0, {}, 22).cyl(0.09, 0.09, 0.03, 0xb8f08a, 0, 0.15, 0).box(1.7, 0.03, 0.07, 0xb8f08a, 0, 0.15, 0).box(0.07, 0.03, 1.7, 0xb8f08a, 0, 0.15, 0), this.leaf); this.inn.add(this.leaf); this.k.add(new THREE.TorusGeometry(1.15, 0.09, 8, 30), YEL, 0, 0.05, 0, { rx: PI / 2 });
    this.use(0, 2.4, 0, 1.6, () => (S.hold || this.holding ? '' : 'Go up to the lookout'), () => this.ride(1), 'leaf'); this.use(0, TOP + 2.4, 0, 1.3, () => (S.hold ? '' : 'Go down into the house'), () => this.ride(0), 'leaf'); void kid;
  }
  /** on the leaf: 1 = up to the lookout, 0 = down into the house */
  private ride(to: number) {
    const { S } = this.H0, T = this.T, kid = T.player, dir = to ? 1 : -1; let u = 1 - to; sfx('hop'); say(to ? pick(['Up, up, up!', 'To the top!']) : 'Down we go!', { pitch: 1.4 }); kid.setSolid(false); const end = () => { kid.carry = null; kid.act = null; kid.setSolid(true); this.leaf.position.y = 0; const p = this.w(0, to ? TOP + 0.08 : 0.2, to ? 0.2 : 1.8); kid.teleport(p.x, p.y, p.z, 0); }, at = () => { const y = smooth(u) * TOP; this.leaf.position.y = y; return this.w(0, y + 0.16, 0); };
    S.hold = { verb: '', off: end, step: (dt) => { u += (dir * dt) / 2.8; if (u <= 0 || u >= 1) { end(); if (to) T.sp.burst(this.w(0, TOP + 1.5, 0), 30, undefined, 4, 0.13, -2); return false; } const p = at(); kid.carry = { x: p.x, y: p.y, z: p.z, facing: 0 }; kid.act = { emo: 'laugh', cheer: 0.8 }; return true; }, shot: () => { const p = at(); return { eye: V(this.x + 7 + u * 5, p.y + 5 + u * 1.5, this.z + 12 + u * 9), at: V(this.x, p.y + 1, this.z), wide: 4 }; } };
  }
  private slide() {
    const { S } = this.H0, T = this.T, kid = T.player, all = this.far[N], up = V(); let s = 0, v = 3, i = 0; const p = V(), d = V(); let h = 0; sfx('slide'); say(pick(['Wheeeee!', 'Here I come!', 'Woo hoo!']), { pitch: 1.5, rate: 1.05 }); kid.setSolid(false);
    const at = () => { while (i < N - 1 && this.far[i + 1] < s) i++; const k = Math.min(1, (s - this.far[i]) / (this.far[i + 1] - this.far[i])); p.lerpVectors(this.line[i], this.line[i + 1], k); d.subVectors(this.line[Math.min(N, i + 2)], this.line[i]); h = Math.atan2(d.x, d.z); };
    const end = (ok: boolean) => { kid.seat = null; kid.act = null; kid.setSolid(true); const q = ok ? this.w(p.x + Math.sin(h) * 1.6, 0.1, p.z + Math.cos(h) * 1.6) : this.w(this.line[N].x, 0.1, this.line[N].z + 2); kid.teleport(q.x, q.y, q.z, h); if (ok) { T.sp.burst(q.setY(1), 40, [0x8fe05a, 0xffffff, 0xffc93a], 5, 0.13, -4); sfx('land'); } }; at();
    S.hold = { verb: '', how: 'homeslide', off: () => end(false), step: (dt, _x, _y, push) => { v += ((push ? 15 : 11) - v) * Math.min(1, dt * 0.9); s += v * dt; if (s >= all - 0.1) { s = all - 0.1; at(); end(true); return false; } at(); const q = this.w(p.x, p.y + 0.72, p.z); up.copy(q); kid.seat = { x: q.x, y: q.y, z: q.z, facing: h, legsOut: true }; kid.act = { emo: 'laugh', cheer: 0.9 }; return true; }, view: () => ({ p: up, h, v, far: 1.5, chase: true }) };
  }
  static readonly land = LAND;
}
