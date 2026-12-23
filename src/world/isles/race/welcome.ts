// How to find the start on Race Island, from anywhere: a giant arrow floats in the sky over the race
// cars and always shows its face, a gate and a glowing carpet lead up from the pier, and all round the
// coast stand big springs with a chequered flag that fling the child right in front of the cars.
import * as THREE from 'three';
import { botGlow } from '../../../actors/botSuit';
import type { Usable } from '../../interiors';
import type { Stage } from '../../beach/houses';
import { Kit } from '../../kit';
import { board } from '../planes';
import { rod } from '../../planeModel';
import { PITS, RACE, groundAt, roadNear } from './plan';
// @ts-ignore preview code is plain JS
import { rbox } from '../../v2/core.js';

const PI = Math.PI, TAU = PI * 2, OX = RACE.x, OZ = RACE.z, Y = 3.04, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RED = 0xc43a3f, WHITE = 0xc9ccd6, INK = 0x1c1d26, GOLD = 0xe0a83a;
/** right in front of a car, near enough to get in: where the arrows lead and the springs land */
export const START_AT = V(OX + PITS.gap / 2, Y, OZ + PITS.z - 5.6);
/** which way from the middle of the island the springs stand (degrees, 0 is east, 90 is south) */
const WAYS = [342, 12, 42, 78, 108, 135, 162, 196, 226];

export class Welcome {
  readonly group = new THREE.Group(); /** where the springs stand */ readonly pads: THREE.Vector3[] = [];
  readonly arrow = new THREE.Group(); private flags: THREE.InstancedMesh; private tops: THREE.InstancedMesh; private chev: THREE.InstancedMesh; private t = 0; private used = -1; private kick = 0;
  private u: Usable = { p: V(), reach: 4, verb: () => 'Fly to the race cars', use: () => this.fly() }; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private col = new THREE.Color();

  constructor(parent: THREE.Object3D, private S: Stage, private k: { /** a race is on: the arrow is out of the way */ out: () => boolean; cheer: () => void; nightMats: [THREE.Material, number][] }) {
    const g = this.group; g.name = 'race welcome'; parent.add(g); const K = new Kit(), L = new Kit(); K.origin(OX, 0, OZ);
    // the gate at the foot of the ramp: chequered posts, a beam with a sign, a gold cup on each side
    const gz = -209.4, W = 5.2, top = 8.4; for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) for (let n = 0; n < 2; n++) K.box(0.62, 0.9, 0.62, (i + j + n) % 2 ? WHITE : INK, s * W + (j - 0.5) * 0.62, 0.85 + i * 0.9, gz + (n - 0.5) * 0.62);
      K.add(rbox(1.9, 1.2, 1.9, 0.2), RED, s * W, 0.7, gz).add(rbox(1.7, 0.5, 1.7, 0.16), GOLD, s * W, top + 0.6, gz).cyl(0.62, 0.26, 1.1, GOLD, s * W, top + 1.75, gz, {}, 20).cyl(0.2, 0.42, 0.5, GOLD, s * W, top + 1.05, gz, {}, 16).add(new THREE.TorusGeometry(0.42, 0.1, 8, 20), GOLD, s * W - 0.62, top + 1.85, gz).add(new THREE.TorusGeometry(0.42, 0.1, 8, 20), GOLD, s * W + 0.62, top + 1.85, gz);
    }
    K.add(rbox(W * 2 + 1.6, 2.6, 1.1, 0.3), RED, 0, top - 0.6, gz); for (let i = 0; i < 24; i++) for (const s of [-1, 1]) K.box(0.44, 0.24, 0.05, i % 2 ? WHITE : INK, -5.06 + i * 0.44, top + 0.52, gz + s * 0.56).box(0.44, 0.24, 0.05, i % 2 ? INK : WHITE, -5.06 + i * 0.44, top - 1.72, gz + s * 0.56);
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) L.ball(0.13, i % 2 ? 0xffe2a0 : 0xff9ad0, OX - 5 + i * 0.91, top + 0.86, OZ + gz + s * 0.34);
    for (const s of [-1, 1]) { const b = board('🏁 RACE 🏁', '#c43a3f', '#fff3c8', 9.4, 1.9); b.position.set(OX, top - 0.6, OZ + gz + s * 0.565); b.rotation.y = s > 0 ? 0 : PI; k.nightMats.push([b.material as THREE.Material, 0.9]); g.add(b); }
    // the springs
    for (const a of WAYS) { const u = Math.cos((a / 180) * PI), v = Math.sin((a / 180) * PI); for (let r = 250; r > 90; r -= 3) { const x = OX + u * r, z = OZ + v * r, y = groundAt(x, z), n = roadNear(x, z); if (y < 1.7 || (n && n.d < 16) || y > 16) continue; let flat = true; for (let i = 0; i < 8; i++) if (Math.abs(groundAt(x + Math.cos(i * 0.785) * 3, z + Math.sin(i * 0.785) * 3) - y) > 1.3) flat = false; if (!flat) continue; this.pads.push(V(x, y, z)); break; } }
    const P = new Kit(), G = new Kit(); // one spring, made once
    P.cyl(2.5, 2.8, 0.7, INK, 0, 0.1, 0, {}, 32); for (let i = 0; i < 24; i++) P.box(0.66, 0.34, 0.12, i % 2 ? WHITE : RED, Math.sin((i / 24) * TAU) * 2.66, 0.12, Math.cos((i / 24) * TAU) * 2.66, { ry: (i / 24) * TAU }); for (let i = 0; i < 3; i++) P.add(new THREE.TorusGeometry(1.5, 0.13, 8, 26), GOLD, 0, 0.62 + i * 0.24, 0, { rx: PI / 2 });
    rod(P, WHITE, [0, 0, -3.3], [0, 11, -3.3], 0.13); P.ball(0.34, GOLD, 0, 11.2, -3.3).cyl(0.5, 0.6, 0.5, RED, 0, 0.1, -3.3, {}, 18); G.add(new THREE.TorusGeometry(2.55, 0.09, 6, 44), 0xffd86a, 0, 0.46, 0, { rx: PI / 2 });
    const M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), n = this.pads.length, many = (geo: THREE.BufferGeometry, mat: THREE.Material) => { const o = new THREE.InstancedMesh(geo, mat, n); o.castShadow = true; g.add(o); return o; }, face = (p: THREE.Vector3) => Math.atan2(START_AT.x - p.x, START_AT.z - p.z);
    const feet = many(P.geo(), M), ring = many(G.geo(), botGlow); ring.castShadow = false;
    const T = new Kit(); T.cyl(1.9, 1.9, 0.16, WHITE, 0, 0, 0, {}, 32); for (let i = 0; i < 3; i++) { const z = -0.95 + i * 0.75; for (const s of [-1, 1]) T.box(1.05, 0.05, 0.3, RED, s * 0.4, 0.1, z, { ry: s * 0.75 }); } this.tops = many(T.geo(), M);
    const F = new THREE.PlaneGeometry(4.6, 2.8, 12, 4).translate(2.3, 0, 0).toNonIndexed(), fc = new Float32Array(F.attributes.position.count * 3); { const p = F.attributes.position; for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 + 1.4, c = this.col.set((Math.floor(x / 0.767) + Math.floor(y / 0.7)) % 2 ? WHITE : INK); for (let j = 0; j < 3; j++) c.toArray(fc, (i + j) * 3); } F.setAttribute('color', new THREE.BufferAttribute(fc, 3)); }
    const flag = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), wave = { value: 0 }; this.wave = wave; flag.onBeforeCompile = (s) => { s.uniforms.uWave = wave; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWave;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(position.x * 1.9 - uWave * 5.0) * 0.1 * position.x;'); }; flag.customProgramCacheKey = () => 'race-flag'; this.flags = many(F, flag);
    this.pads.forEach((p, i) => { const f = face(p); this.q.setFromEuler(this.e.set(0, f, 0)); for (const o of [feet, ring]) { this.m4.compose(p, this.q, V(1, 1, 1)); o.setMatrixAt(i, this.m4); } this.m4.compose(p.clone().add(V(0, 1.22, 0)), this.q, V(1, 1, 1)); this.tops.setMatrixAt(i, this.m4); this.m4.compose(V(0, 9.5, -3.3).applyQuaternion(this.q).add(p), this.q, V(1, 1, 1)); this.flags.setMatrixAt(i, this.m4); this.S.world.createCollider(this.S.RAPIER.ColliderDesc.cylinder(0.6, 2.4).setTranslation(p.x, p.y - 0.15, p.z)); });
    for (const o of [feet, ring, this.tops, this.flags]) o.computeBoundingSphere();
    // the carpet: glowing arrows from the pier up to the cars
    const C = new Kit(); for (const s of [-1, 1]) C.box(1.5, 0.05, 0.42, 0xffffff, s * 0.52, 0, 0, { ry: s * 0.7 }); this.chev = new THREE.InstancedMesh(C.geo(), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 14); g.add(this.chev);
    for (let i = 0; i < 14; i++) { const z = -232 + i * 3.9, up = z < -207.8 ? 1.02 : z < -198.8 ? 1.02 + ((z + 207.8) / 9) * (Y - 0.98) : Y + 0.05; this.q.setFromEuler(this.e.set(z > -207.8 && z < -198.8 ? -0.235 : 0, 0, 0)); this.m4.compose(V(OX, up, OZ + z), this.q, V(1, 1, 1)); this.chev.setMatrixAt(i, this.m4); this.chev.setColorAt(i, this.col.set(0xffd23f)); } this.chev.computeBoundingSphere();
    // the giant arrow in the sky
    const sh = new THREE.Shape(); sh.moveTo(-4.4, 9); sh.lineTo(4.4, 9); sh.lineTo(4.4, 0); sh.lineTo(8.6, 0); sh.lineTo(0, -9.6); sh.lineTo(-8.6, 0); sh.lineTo(-4.4, 0); sh.closePath();
    const solid = (c: number, d: number, grow: number) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.5 + grow, bevelThickness: 0.5, bevelSegments: 4, curveSegments: 4 }).translate(0, 0, -d / 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, emissive: c, emissiveIntensity: 0.25 })); this.arrow.add(m); k.nightMats.push([m.material, 0.9]); return m; };
    solid(0xf2f2f4, 1.4, 0.55); solid(0xd8353c, 2.6, 0);
    for (const s of [-1, 1]) { const b = board('START', '#d8353c', '#fff6dc', 8.2, 3.0); b.position.set(0, 4.6, s * 1.86); b.rotation.y = s > 0 ? 0 : PI; k.nightMats.push([b.material as THREE.Material, 0.9]); this.arrow.add(b); for (let i = 0; i < 3; i++) { const n = 5 - i * 2; for (let j = 0; j < n; j++) { const q = new THREE.Mesh(this.sq ??= new THREE.PlaneGeometry(1.5, 1.5), (i + j) % 2 ? this.ink ??= new THREE.MeshStandardMaterial({ color: INK, roughness: 0.6 }) : this.pale ??= new THREE.MeshStandardMaterial({ color: 0xf2f2f4, roughness: 0.6 })); q.position.set((j - (n - 1) / 2) * 1.5, -1.2 - i * 1.5, s * 1.86); q.rotation.y = s > 0 ? 0 : PI; this.arrow.add(q); } } }
    this.arrow.position.set(OX, 64, OZ + PITS.z - 3); this.arrow.scale.setScalar(1.9); g.add(this.arrow);
    const m = new THREE.Mesh(K.geo(), M); m.castShadow = m.receiveShadow = true; g.add(m, new THREE.Mesh(L.geo(), botGlow)); for (const s of [-1, 1]) this.S.world.createCollider(this.S.RAPIER.ColliderDesc.cuboid(0.8, 4.5, 0.8).setTranslation(OX + s * W, 4.6, OZ + gz));
    g.traverse((o) => { o.userData.noCollide = true; });
  }
  private wave: { value: number }; private sq?: THREE.PlaneGeometry; private ink?: THREE.Material; private pale?: THREE.Material;

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.S.hold || this.k.out() || Math.hypot(p.x - OX, p.z - OZ) > 270) return null;
    for (let i = 0; i < this.pads.length; i++) { const q = this.pads[i], d = Math.hypot(p.x - q.x, p.z - q.z); if (d < 4 && Math.abs(p.y - q.y) < 4) { this.at = i; this.u.p.copy(q).setY(p.y + 2.3); return { u: this.u, d: d * 0.4 }; } } return null;
  }
  private at = 0;
  /** down goes the spring, and up goes the child: over the island, right to the cars */
  private fly() {
    const S = this.S, T = S.T, kid = T.player, pad = this.pads[this.at], a = pad.clone().add(V(0, 1.4, 0)), b = START_AT.clone().add(V(0, 0.1, 0)), far = a.distanceTo(b), h = Math.max(26, far * 0.2), secs = 1.9 + far / 150, p = V(), q = V(), dir = V(), eye = V(), at = V(), Q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), f = Math.atan2(b.x - a.x, b.z - a.z), from = kid.position.clone(); let t = -0.75, gone = false; this.used = this.at;
    const pos = (u: number, o: THREE.Vector3) => o.lerpVectors(a, b, u).setY(a.y + (b.y - a.y) * u + 4 * h * u * (1 - u)), off = () => { S.hold = null; kid.seat = null; kid.orient = null; kid.act = null; kid.setSolid(true); kid.teleport(b.x, b.y, b.z, 0); };
    kid.setSolid(false); T.title('3, 2, 1...');
    S.hold = { verb: '', how: 'dinofly', off, step: (dt) => {
      t += dt; if (t < 0) { const k = Math.min(1, (t + 0.75) / 0.25), d = -0.5 * Math.min(1, (t + 0.75) / 0.6); this.kick = d; p.lerpVectors(from, a, k).setY(a.y + d + Math.sin(k * PI) * 0.8); kid.seat = { x: p.x, y: p.y, z: p.z, facing: f }; kid.act = { emo: 'happy', cheer: 0 }; return true; }
      if (!gone) { gone = true; this.kick = 0.9; T.title('BOOOING!'); T.cam.kick(0.1, 0.4); T.sp.burst(a.clone(), 60, [0xffd23f, 0xffffff, 0xff5a5a], 7, 0.16, -3); }
      const u = Math.min(1, t / secs); pos(u, p); pos(Math.min(1, u + 0.02), q); dir.copy(q).sub(p); const pitch = -Math.atan2(dir.y, Math.hypot(dir.x, dir.z)), over = u > 0.42 && u < 0.62 ? ((u - 0.42) / 0.2) * TAU : 0; e.set(Math.max(-1, Math.min(0.9, pitch)) * Math.sin(u * PI) + over, f, 0); Q.setFromEuler(e); kid.seat = { x: p.x, y: p.y, z: p.z, facing: f }; kid.orient = Q; kid.act = { emo: 'laugh', cheer: 1 }; if (Math.random() < dt * 24) T.sp.burst(p.clone(), 2, undefined, 1, 0.12, -1);
      if (u >= 1) { off(); T.fx.dust(b.clone(), 1.6, 0xffffff); T.cam.kick(0.06, 0.3); T.sp.burst(b.clone().add(V(0, 1, 0)), 50, undefined, 5, 0.14, -2); this.k.cheer(); return false; } return true; },
      shot: () => { const u = Math.max(0, Math.min(1, t / secs)); if (t < 0) at.copy(p).add(V(0, 1.2, 0)); else pos(u, at); dir.set(b.x - a.x, 0, b.z - a.z).normalize(); eye.copy(at).addScaledVector(dir, -9).add(V(-dir.z * 3, 3.6, dir.x * 3)); eye.y = Math.max(eye.y, groundAt(eye.x, eye.z) + 1.6); at.addScaledVector(dir, 3); return { eye, at, fov: 62 }; } };
  }
  update(dt: number, eye: THREE.Vector3) {
    const far = Math.hypot(eye.x - OX, eye.z - OZ); if (far > 900) return; this.t += dt; const t = this.t, a = this.arrow; this.wave.value = t % 1000;
    a.visible = !this.k.out(); a.position.y = 60 + Math.abs(Math.sin(t * 1.7)) * 8; const want = Math.atan2(eye.x - a.position.x, eye.z - a.position.z), d = Math.atan2(Math.sin(want - a.rotation.y), Math.cos(want - a.rotation.y)); a.rotation.y += d * Math.min(1, dt * 4); if (far < 330) { for (let i = 0; i < 14; i++) this.chev.setColorAt(i, this.col.setRGB(1, 0.72, 0.12).multiplyScalar(0.5 + 0.9 * Math.pow(Math.max(0, Math.sin(t * 5 - i * 0.7)), 2))); this.chev.instanceColor!.needsUpdate = true; }
    if (this.used >= 0) { if (!this.S.hold) { this.kick *= Math.exp(-dt * 3); if (Math.abs(this.kick) < 0.004) { this.kick = 0; } } const p = this.pads[this.used], f = Math.atan2(START_AT.x - p.x, START_AT.z - p.z); this.m4.compose(V(p.x, p.y + 1.22 + this.kick * Math.cos(this.kick > 0 ? t * 30 : 0), p.z), this.q.setFromEuler(this.e.set(0, f, 0)), V(1, 1, 1)); this.tops.setMatrixAt(this.used, this.m4); this.tops.instanceMatrix.needsUpdate = true; if (!this.kick && !this.S.hold) this.used = -1; }
  }
  lights(put: (kind: 'post' | 'bulb' | 'crystal' | 'torch', x: number, y: number, z: number, c: number, s?: number) => void) { for (const p of this.pads) put('bulb', p.x, p.y + 1.6, p.z, 0xffd86a, 1.4); for (const s of [-1, 1]) put('bulb', OX + s * 5.2, 8.6, OZ - 209.4, 0xffb0c0, 1.2); }
}
