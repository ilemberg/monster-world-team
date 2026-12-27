// Powers that build something everybody can walk on: ice on the water and rainbow bridges. Only the few numbers that
// say where it is go to the other player; every browser builds the same thing from them, solid for its own child.
import * as THREE from 'three';
import { Power, V, cl, pick, airy, TAU, type Hand } from './tools';
import { thin } from '../../engine/thin';
import { say } from '../../audio/voice';
import { sfx } from '../../audio/sfx';

type Body = InstanceType<import('../../engine/physics').R['RigidBody']>;
const AWAY = -400;

// ---------- ice ----------
/** the plates lie on a honeycomb: `A` meters from one to the next */
const A = 2.5, ROW = A * 0.866, PLATES = 260, /** ms until one melts */ MELT = 26000, TOP = 0.3;
interface Plate { key: string; x: number; y: number; z: number; t: number; s: number; body: Body; live: boolean }
export class Ice extends Power {
  private im: THREE.InstancedMesh; private plates: Plate[] = []; private at = new Map<string, Plate>(); private next = 0; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = V(); private a = V();
  private news: number[][] = []; private newsT = 0; private frost = 0; private c = new THREE.Color(); private said = 0;
  constructor(...a: ConstructorParameters<typeof Power>) {
    super(...a); const g = new THREE.CylinderGeometry(A / Math.sqrt(3) + 0.03, A / Math.sqrt(3) - 0.25, 0.5, 6).translate(0, -0.25, 0); this.im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0.05, emissive: 0x3fa8e0, emissiveIntensity: 0.22, flatShading: true }), PLATES); this.im.frustumCulled = false; this.im.count = 0; this.im.receiveShadow = true; (this.im.material as THREE.Material).userData.water = true; // (snow does not cover it)
    for (let i = 0; i < PLATES; i++) this.im.setColorAt(i, this.c.set(0xdff6ff)); this.group.add(airy(this.im)); const { RAPIER, world } = this.k;
    for (let i = 0; i < PLATES; i++) { const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(i * 4, AWAY, 0)); thin.add(world.createCollider(RAPIER.ColliderDesc.cylinder(0.25, A * 0.62), body).handle); body.setEnabled(false); this.plates.push({ key: '', x: 0, y: 0, z: 0, t: 0, s: 0, body, live: false }); }
    this.k.team.on('pw:ice', (l: number[][]) => { for (const [i, j, y] of l) this.lay(i, j, y / 100, false); });
  }
  private lay(i: number, j: number, y: number, tell: boolean) {
    const key = i + ',' + j, now = this.k.team.now(); let q = this.at.get(key); if (!q) { q = this.plates[this.next]; this.next = (this.next + 1) % PLATES; if (q.live) this.at.delete(q.key); q.key = key; q.x = (i + (j & 1) * 0.5) * A; q.z = j * ROW; q.y = y + TOP; q.s = 0; q.live = true; q.body.setEnabled(true); q.body.setTranslation({ x: q.x, y: q.y - 0.25, z: q.z }, false); this.at.set(key, q); } q.t = now; if (tell) this.news.push([i, j, Math.round(y * 100)]);
  }
  /** plates round a spot that are missing or soon gone */
  private round(x: number, z: number, r: number, feet: number, make: boolean) {
    const now = this.k.team.now(), j0 = Math.round(z / ROW), n = Math.ceil(r / ROW) + 1; for (let j = j0 - n; j <= j0 + n; j++) { const i0 = Math.round(x / A - (j & 1) * 0.5); for (let i = i0 - n; i <= i0 + n; i++) {
      const px = (i + (j & 1) * 0.5) * A, pz = j * ROW; if (Math.hypot(px - x, pz - z) > r) continue; const q = this.at.get(i + ',' + j); if (q && now - q.t < MELT * 0.6 || !q && !make) continue; const w = q ? q.y - TOP : this.k.water(px, pz); if (w == null || feet < w - 0.3 || feet > w + 2.6 || !q && this.k.below(px, w + 3, pz) > w - 0.12) continue; this.lay(i, j, w, true); if (!q && Math.random() < 0.35) this.k.sp.burst(V(px, w + 0.4, pz), 6, [0xffffff, 0xbfeaff, 0x7fd4ff], 2.4, 0.11, -3); } }
  }
  step(dt: number, h: Hand) {
    const P = this.k.player, p = this.p; if (h.press) { this.on = !this.on; if (this.on) { this.k.stopRides(); this.breath(p); if (P.swimming) P.bounce(10); const near = [0, 3, 6, 10].some((d) => [0, 1, 2, 3, 4, 5].some((i) => this.k.water(p.x + Math.sin(i * TAU / 6) * d, p.z + Math.cos(i * TAU / 6) * d) != null)); if (!near) this.k.ui.toast('❄️ Ice feet! Now run over some water!', 3); if (performance.now() > this.said) { this.said = performance.now() + 9000; say(pick(['Freeze!', 'Ice, ice, baby!', 'So cool!']), { pitch: 1.35, rate: 1 }); } } else sfx('puff'); }
    if (!this.on) return; if (P.swimming) { if (P.vel.y < 2) P.bounce(10); return; } // fell in: up onto the ice again
    const v = Math.hypot(P.vel.x, P.vel.z), k = Math.min(3.2, v * 0.3), s = Math.max(v, 0.1); this.round(p.x + P.vel.x / s * k, p.z + P.vel.z / s * k, 3.4, p.y, true);
    if ((this.frost -= dt) <= 0 && v > 1) { this.frost = 0.09; this.fx.burst(V(p.x, p.y + 0.15, p.z), 'ice', 1, 0.35); }
  }
  /** cold air all round: monsters shiver and laugh */
  private breath(p: THREE.Vector3) { this.fx.burst(V(p.x, p.y + 0.8, p.z), 'ice', 40, 1.6); sfx('shimmer', { at: p }); this.near(p, 9, (w) => { this.silly(w, 'wobble', 3); this.line(w, ['Brrr! I am a popsicle!', 'So c-c-cold!', 'I am a snow cone!', 'Hee hee! My nose is frozen!']); }); }
  always(dt: number) {
    const now = this.k.team.now(), P = this.k.player; if (this.at.size && !P.swimming && P.grounded) { const p = this.p; this.round(p.x, p.z, 1.8, p.y, false); } // it never melts under anybody's feet
    if (this.news.length && (this.newsT -= dt) <= 0) { this.newsT = 0.12; this.k.team.tell('pw:ice', this.news.splice(0, 60)); }
    if (!this.at.size) { this.im.count = 0; return; } let n = 0; for (const q of this.plates) { if (!q.live) continue; const old = now - q.t; if (old > MELT) { q.live = false; this.at.delete(q.key); q.body.setEnabled(false); continue; } q.s = Math.min(1, q.s + dt * 6); const u = q.s * cl((MELT - old) / 1200, 0, 1); this.im.setColorAt(n, this.c.setHSL(0.54, 0.75, 0.78 + ((q.x * 7 + q.z * 13) % 1) * 0.08)); this.im.setMatrixAt(n++, this.m4.compose(this.a.set(q.x, q.y, q.z), this.q, this.s.set(u, 1, u))); }
    this.im.count = n; this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor!.needsUpdate = true;
  }
}

// ---------- the rainbow bridge ----------
const BOW = [0xff4d4d, 0xff9a3c, 0xffe14d, 0x4fd06a, 0x3d8bff, 0x9b5cff], SEG = 26, HALF = 2.9, BRIDGES = 3, /** ms, at most */ STAY = 60000;
interface Span { a: THREE.Vector3; b: THREE.Vector3; h: number; t: number; until: number; live: boolean; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; puffs: THREE.Mesh[]; bodies: Body[]; n: number }
/** the arch: how high it is at `u` 0..1 */
const arch = (ya: number, yb: number, h: number, u: number) => ya + (yb - ya) * u + 4 * h * u * (1 - u);
export class Rainbow extends Power {
  private spans: Span[] = []; private cool = 0;
  constructor(...a: ConstructorParameters<typeof Power>) {
    super(...a); const { RAPIER, world } = this.k, puff = new THREE.IcosahedronGeometry(1, 2), white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 });
    for (let k = 0; k < BRIDGES; k++) {
      const g = new THREE.BufferGeometry(), C = new Float32Array((SEG + 1) * 36), I: number[] = [], c = new THREE.Color(); for (let i = 0; i <= SEG; i++) for (let s = 0; s < 6; s++) { c.set(BOW[s]); for (let e = 0; e < 2; e++) c.toArray(C, (i * 12 + s * 2 + e) * 3); if (i < SEG) { const v = i * 12 + s * 2, w = v + 12; I.push(v, v + 1, w, w, v + 1, w + 1); } }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 36), 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.88, side: THREE.DoubleSide })); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 4;
      const puffs = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(puff, white); m.visible = false; return m; }), bodies = Array.from({ length: SEG }, (_, i) => { const b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(i * 9, AWAY - 20 - k * 20, 0)); b.setEnabled(false); return b; }); this.group.add(airy(mesh), ...puffs.map(airy)); this.spans.push({ a: V(), b: V(), h: 0, t: 0, until: 0, live: false, mesh, puffs, bodies, n: 0 });
    }
    this.k.team.on('pw:bow', (d: number[]) => this.build(V(d[0], d[1], d[2]), V(d[3], d[4], d[5]), d[6], d[7], d[8]));
  }
  step(dt: number, h: Hand) {
    this.cool -= dt; this.on = false; if (!h.press || this.cool > 0) return; const P = this.k.player; if (P.swimming) P.bounce(10); this.cool = 1; const p = this.p, w = this.k.water(p.x, p.z), a = V(p.x, Math.max(this.k.below(p.x, p.y + 0.6, p.z), w != null ? w + 0.35 : -99), p.z), { b, h: high } = this.aim(a, P.facing);
    this.k.stopRides(); const r = (v: number) => Math.round(v * 100) / 100, d = [a.x, a.y, a.z, b.x, b.y, b.z, high].map(r); d.push(Math.round(this.k.team.now()), this.secs); this.cost = 1; this.build(V(d[0], d[1], d[2]), V(d[3], d[4], d[5]), d[6], d[7], d[8]); this.k.team.tell('pw:bow', d); say(pick(['A rainbow bridge!', 'Follow the rainbow!', 'So many colors!']), { pitch: 1.35, rate: 1 });
    P.act = { throwArm: -2.6, emo: 'laugh' }; const act = P.act; setTimeout(() => { if (P.act === act) P.act = null; }, 700); this.near(b, 12, (q) => this.silly(q, 'dance', 4));
  }
  /** Where it goes: the best place straight ahead, up onto a roof when one is near enough, over water to the other side. */
  private aim(a: THREE.Vector3, f: number) {
    const sx = Math.sin(f), sz = Math.cos(f), D = 64, tops: number[] = [], wet: boolean[] = []; for (let d = 0; d <= D; d += 2) { const x = a.x + sx * d, z = a.z + sz * d, g = this.k.below(x, a.y + 34, z), w = this.k.water(x, z); wet.push(w != null && g < w + 0.1); tops.push(w != null && g < w + 0.1 ? w + 0.35 : g); }
    let best: { b: THREE.Vector3; h: number } | null = null, score = -1; for (let d = D; d >= 14; d -= 2) {
      const i = d / 2, y = tops[i], up = y - a.y; if (up > d * 0.4 || up < -d * 0.6 || wet[i]) continue; const flat = [i - 1, i + 1].every((q) => tops[q] == null || Math.abs(tops[q] - y) < 0.8) && [-2, 2].every((o) => Math.abs(this.k.below(a.x + sx * d + sz * o, y + 3, a.z + sz * d - sx * o) - y) < 0.9); if (!flat) continue; const h = Math.max(Math.abs(up) * 0.27, d * 0.06);
      let clear = true; for (let q = 1; q < i && clear; q++) clear = tops[q] < arch(a.y, y, h, q / i) + 0.25; if (!clear) continue; const over = wet.slice(0, i).filter(Boolean).length; const s = d * 0.3 + Math.max(0, up) * 2 + over; if (s > score) { score = s; best = { b: V(a.x + sx * d, y, a.z + sz * d), h }; } }
    if (best) return best; // nowhere to land (open sea, a wall right ahead): as far as there is room, and from its end the next one goes on
    let n = 1; while (n < 24 && tops[n] < a.y + 2.5) n++; const d = Math.max(8, n * 2 - 2); return { b: V(a.x + sx * d, Math.max(a.y, tops[Math.round(d / 2)]), a.z + sz * d), h: d * 0.05 };
  }
  private build(a: THREE.Vector3, b: THREE.Vector3, h: number, t: number, secs: number) {
    const q = this.spans.find((o) => !o.live) ?? this.spans.reduce((m, o) => (o.t < m.t ? o : m)), { RAPIER, world } = this.k; this.drop(q); Object.assign(q, { a, b, h, t, until: t + Math.min(STAY, secs * 1000), live: true, n: 0 });
    const L = Math.hypot(b.x - a.x, b.z - a.z), sx = (b.x - a.x) / L, sz = (b.z - a.z) / L, yaw = Math.atan2(sx, sz), at = (u: number) => V(a.x + (b.x - a.x) * u, arch(a.y, b.y, h, u) + 0.06, a.z + (b.z - a.z) * u), P = q.mesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= SEG; i++) { const c = at(i / SEG); for (let s = 0; s < 6; s++) for (let e = 0; e < 2; e++) { const o = ((s + e) / 6 - 0.5) * 2 * HALF; P.setXYZ(i * 12 + s * 2 + e, c.x + sz * o, c.y, c.z - sx * o); } if (!i) continue; const l = at((i - 1) / SEG), len = l.distanceTo(c), tip = -Math.asin((c.y - l.y) / len), r = new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, yaw, 0, 'YXZ')), body = q.bodies[i - 1]; for (let k = body.numColliders() - 1; k >= 0; k--) { const old = body.collider(k); thin.delete(old.handle); world.removeCollider(old, false); }
      thin.add(world.createCollider(RAPIER.ColliderDesc.cuboid(HALF, 0.15, len / 2 + 0.12).setTranslation(0, -0.15, 0), body).handle); body.setTranslation({ x: (l.x + c.x) / 2, y: (l.y + c.y) / 2, z: (l.z + c.z) / 2 }, false); body.setRotation(r, false); body.setEnabled(false); }
    P.needsUpdate = true; q.mesh.geometry.setDrawRange(0, 0); q.mesh.visible = true; q.puffs.forEach((m, i) => { const e = i < 5 ? a : b, o = ((i % 5) - 2) * 1.35; m.position.set(e.x + sz * o, e.y - 0.42, e.z - sx * o).addScaledVector(b.clone().sub(a).setY(0).normalize(), i < 5 ? -0.7 : 0.7); m.userData.r = 0.75 + ((i * 7) % 5) * 0.08; m.visible = true; m.scale.setScalar(0.01); });
    if (a.distanceTo(this.p) < 90) sfx('harp', { at: a, near: 14, vol: 0.8 });
  }
  private drop(q: Span) { q.live = false; q.mesh.visible = false; for (const m of q.puffs) m.visible = false; for (const b of q.bodies) b.setEnabled(false); }
  always(dt: number) {
    const now = this.k.team.now(), p = this.k.player.mesh.position; for (const q of this.spans) { if (!q.live) continue; const age = Math.max(0, now - q.t) / 1000, n = Math.min(SEG, Math.floor(age * 30) + 1); while (q.n < n) { q.bodies[q.n].setEnabled(true); q.n++; const u = q.n / SEG; this.k.sp.burst(V(q.a.x + (q.b.x - q.a.x) * u, arch(q.a.y, q.b.y, q.h, u) + 0.3, q.a.z + (q.b.z - q.a.z) * u), 5, BOW, 3, 0.13, -2); } q.mesh.geometry.setDrawRange(0, q.n * 36);
      // as long as somebody is on it, it stays
      const on = [p, ...this.k.mates.near.map((m) => m.pos)].some((c) => { const L2 = (q.b.x - q.a.x) ** 2 + (q.b.z - q.a.z) ** 2, u = ((c.x - q.a.x) * (q.b.x - q.a.x) + (c.z - q.a.z) * (q.b.z - q.a.z)) / L2; return u > -0.02 && u < 1.02 && Math.hypot(c.x - q.a.x - (q.b.x - q.a.x) * u, c.z - q.a.z - (q.b.z - q.a.z) * u) < HALF + 0.6 && Math.abs(c.y - arch(q.a.y, q.b.y, q.h, cl(u, 0, 1))) < 2.5; }); if (on) q.until = Math.max(q.until, now + 6000);
      const fade = cl((q.until - now) / 2500, 0, 1); if (fade <= 0) { this.drop(q); continue; } q.mesh.material.opacity = 0.88 * fade; q.puffs.forEach((m, i) => { const k = (i < 5 ? Math.min(1, age * 4) : cl(age * 4 - 3.4, 0, 1)) * fade; const r = Math.max(0.01, m.userData.r * k * (1 + Math.sin(now / 600 + i) * 0.04)); m.scale.set(r, r * 0.75, r); }); }
    void dt;
  }
}
