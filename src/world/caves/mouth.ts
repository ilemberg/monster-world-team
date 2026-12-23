// Outside in the mountains: a giant stone monster lies in the slope, and its open mouth is the way
// into the caves. Its eyes follow the child, it blinks and yawns a word or two. High above, on the
// mountain's top, the hot spring from the caves blows out into the sky.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { staticBox } from '../../engine/physics';
import { noClimb, thin } from '../../engine/thin';
import { say } from '../../audio/voice';
import type { Sparkles } from '../../fx/sparkles';
import { Kit } from '../kit';
import { shine } from '../park/ride';
import { CAVE, heightAt } from '../terrain';
import { drop, flameMat, flameTime } from './torch';

type World = InstanceType<R['World']>;
export { CAVE };
/** where the hot spring comes out */
export const VENT = { x: -797, z: -415 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5; return s - Math.floor(s); };
const smooth = (x: number, y: number, z: number) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), L = THREE.MathUtils.lerp; return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1; };

export class CaveMouth {
  readonly group = new THREE.Group(); readonly box: THREE.Box3; readonly b: any; private eyes: THREE.Group[] = []; private lids: THREE.Mesh[] = []; private flames: THREE.InstancedMesh; private jet: THREE.Mesh; private t = 0; private blink = 3; private hello = 0; private puff = 0; private blow = 0; private look = V(0, 0, 1);
  readonly vent: THREE.Vector3;
  constructor(scene: THREE.Scene, RAPIER: R, world: World, private sp: Sparkles, private toast: (t: string, s: number) => void) {
    const { x, y, z } = CAVE, g = this.group; g.name = 'cave mouth'; g.position.set(x, y, z); scene.add(g);
    // ---- the head: one big stone, pushed in where the mouth is ----
    const head = new THREE.SphereGeometry(1, 110, 80), p = head.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color(), a = new THREE.Color(0x8d8378), b = new THREE.Color(0x6f665e), moss = new THREE.Color(0x5f7d45), red = new THREE.Color(0x3a1016), ss = THREE.MathUtils.smoothstep, MY = 1.9;
    for (let i = 0; i < p.count; i++) {
      let px = p.getX(i) * 11.5, py = p.getY(i) * 11.4 + 1.6, pz = p.getZ(i) * 8.6 - 7.9; const front = p.getZ(i), wide = 1 + ss(py, -4, 3) * 0.05 - ss(py, 6, 13) * 0.22; px *= wide;
      // brows, cheeks, a flat chin
      const brow = Math.exp(-(((Math.abs(px) - 4.2) / 3.2) ** 2) - ((py - 9.6 - Math.abs(px) * 0.12) / 1.1) ** 2) * 1.7, cheek = Math.exp(-(((Math.abs(px) - 6.4) / 2) ** 2) - ((py - 3.6) / 2.1) ** 2) * 1.1, eye = Math.exp(-(((Math.abs(px) - 3.9) / 1.75) ** 2) - ((py - 7.4) / 1.6) ** 2) * 1.3; if (front > 0) pz += (brow + cheek - eye) * ss(front, 0.1, 0.5);
      const m = Math.sqrt((px / 3.7) ** 2 + ((py - MY) / 3.05) ** 2), lip = Math.exp(-(((m - 1.16) / 0.17) ** 2)) * 0.75, hole = 1 - ss(m, 0.86, 1.08); if (front > 0) { pz += lip; pz -= hole * 3.4; }
      const n1 = smooth(px * 0.35, py * 0.35, pz * 0.35), n2 = smooth(px * 1.1 + 9, py * 1.1, pz * 1.1); const q = (n1 * 0.7 + n2 * 0.24) * (1 - hole); px += p.getX(i) * q; py += p.getY(i) * q * 0.8; pz += front * q * 0.5; p.setXYZ(i, px, py, pz);
      c.copy(a).lerp(b, THREE.MathUtils.clamp(0.5 + n2 * 0.7, 0, 1)).lerp(moss, ss(p.getY(i) / 13 + n1 * 0.5, 0.55, 0.85) * 0.8); if (front > 0) { c.multiplyScalar(1 - Math.min(0.5, eye * 0.5)); c.lerp(red, hole); if (hole > 0.9) c.multiplyScalar(0.25); } c.toArray(col, i * 3);
    }
    head.setAttribute('color', new THREE.BufferAttribute(col, 3)); head.computeVertexNormals(); const hm = new THREE.Mesh(head, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); g.add(hm);
    // ---- teeth, nose, horns, stone ears, crystals between the horns ----
    const k = new Kit(), tooth = 0xeee4cc; for (let i = -2; i <= 2; i++) { const u = i / 2.6, h = i % 2 ? 1.5 : i ? 1.15 : 0.95; k.cone(0.52, h + 0.5, tooth, i * 1.18, MY + 3.05 * Math.sqrt(1 - u * u) - h / 2 + 0.1, 1.0 - Math.abs(i) * 0.12, { rx: Math.PI + 0.1 }, 10); }
    for (const s of [-1, 1]) { k.cone(0.62, 2.5, tooth, s * 2.75, 0.75, 1.15, { rz: s * 0.1 }, 10).ball(0.75, 0x7d7268, s * 1.0, 5.75, 1.35, { sy: 0.8 }).ball(0.3, 0x2a2024, s * 1.05, 5.72, 1.98, { sy: 0.8, sz: 0.5 }); for (let i = 0; i < 12; i++) { const u = i / 11, w = u * 1.9; k.cyl(1.15 * (1 - u * 0.86), 1.28 * (1 - u * 0.8), 1.15, i % 2 ? 0xd8c8a4 : 0xc8b48c, s * (6.2 + Math.sin(w) * 4.6), 10.2 + (1 - Math.cos(w)) * 4.4, -5, { rz: -s * (Math.PI / 2 - w * 0.98 + 0.0) }, 12); } k.cone(1.7, 3.6, 0x857a70, s * 11.4, 6.4, -6.5, { rz: -s * 1.15, sz: 0.5 }, 9); }
    for (let i = 0; i < 26; i++) { const w = i * 2.4, r = 9.5 + (i % 5) * 1.3, px = Math.sin(w) * r * 1.25, pz = -4 + Math.cos(w) * r * 0.7; if (Math.abs(px) < 4.6 && pz > -2) continue; const gy = heightAt(x + px, z + pz) - y; k.ball(0.6 + hash(i, 1, 2) * 1.3, [0x8d8378, 0x7a7168, 0x9a9084][i % 3], px, gy + 0.2, pz, { sy: 0.7, ry: i }); }
    // ---- the terrace with its steps, and the tongue: the carpet to the door ----
    const slab = [0x9a9084, 0x8a8076, 0xa89c8c]; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) k.box(1.94, 0.5, 1.72, slab[(i * 5 + j * 3) % 3], -5 + i * 2, -0.25 - ((i + j) % 2) * 0.012, 0.2 + j * 1.75); const Z1 = 6.35;
    for (let s = 0; s < 3; s++) for (let i = 0; i < 6; i++) k.box(1.94, 0.6, 0.72, slab[(i * 2 + s) % 3], -5 + i * 2, -0.65 - s * 0.35, Z1 + 0.34 + s * 0.7); k.box(12, 3, 7, 0x6f665e, 0, -2.02, 2.9);
    const tg = new THREE.BufferGeometry(), P: number[] = [], C: number[] = [], I: number[] = [], pink = new THREE.Color(0xd8506a), deep = new THREE.Color(0xa83048); { const N = 64, M = 14; for (let j = 0; j <= N; j++) { const u = j / N, tz = -2.6 + u * 11.4, ty = tz < -0.4 ? 0.74 + (-tz - 0.4) * 0.05 - Math.max(0, tz + 1.4) * 0.62 : tz < Z1 ? 0.12 : 0.12 - (tz - Z1) * 0.53, w = 1.75 * (u > 0.86 ? Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : 1); for (let i = 0; i <= M; i++) { const q = (i / M) * 2 - 1; P.push(q * w, ty + (1 - q * q) * 0.1 - (Math.abs(q) < 0.15 ? 0.06 : 0) - (Math.abs(q) > 0.98 ? 0.2 : 0) + Math.sin(tz * 1.1) * 0.02, tz); c.copy(pink).lerp(deep, Math.abs(q) < 0.15 ? 0.7 : u < 0.2 ? 0.8 - u * 3 : Math.abs(q) ** 4 * 0.5); C.push(c.r, c.g, c.b); } } for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const q = j * (M + 1) + i; I.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); } }
    tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); tg.setIndex(I); tg.computeVertexNormals(); const tongue = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide })); g.add(tongue);
    // two fire bowls
    for (const s of [-1, 1]) { k.cyl(0.24, 0.5, 1.3, 0x7a7484, s * 4.9, 0.6, 5.2, {}, 9).cyl(0.8, 0.38, 0.5, 0x5a5566, s * 4.9, 1.4, 5.2, {}, 16).add(new THREE.TorusGeometry(0.79, 0.08, 7, 22), 0xc99a4a, s * 4.9, 1.63, 5.2, { rx: Math.PI / 2 }); for (let i = 0; i < 5; i++) k.cyl(0.08, 0.08, 0.9, 0x4a3020, s * 4.9, 1.6, 5.2, { rz: Math.PI / 2 - 0.25, ry: i * 1.26 }, 6); }
    // bones of an old lunch, and a stone with a bat on it: this is the place!
    for (const [bx, bz, r] of [[5.4, 8.6, 0.4], [-6.3, 7.4, 1.3], [7.3, 6.2, 2.2]]) { const gy = heightAt(x + bx, z + bz) - y + 0.12; k.add(new THREE.CapsuleGeometry(0.1, 0.9, 4, 8), 0xf0e6cc, bx, gy, bz, { rz: Math.PI / 2, ry: r }); for (const s of [-1, 1]) for (const d of [-0.1, 0.1]) k.ball(0.15, 0xf0e6cc, bx + s * Math.cos(r) * 0.52 + d * Math.sin(r), gy, bz - s * Math.sin(r) * 0.52 + d * Math.cos(r)); }
    k.box(7.6, 1.6, 3.2, 0x6a2430, 0, -0.14, -2.75).box(7.6, 0.9, 0.5, 0x7a2c3a, 0, -0.08, -1.05, { rx: 0.5 }); // the gums: no meadow inside the mouth
    k.mesh(g, { roughness: 0.9 }); const ck = new Kit(); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; ck.cyl(0.32, 0.26, 2.2 - Math.abs(u) * 0.9, [0xff9a4a, 0xffc86a, 0xff7a5a][i % 3], u * 3.6, 12.6 - Math.abs(u) * 0.9, -4.4, { rz: -u * 0.5, rx: 0.12 }, 6).cone(0.32, 0.55, [0xff9a4a, 0xffc86a, 0xff7a5a][i % 3], u * 3.6 + Math.sin(u * 0.5) * (1.36 - Math.abs(u) * 0.45), 12.6 - Math.abs(u) * 0.9 + 1.36 - Math.abs(u) * 0.45, -4.24, { rz: -u * 0.5, rx: 0.12 }, 6); } shine(ck.mesh(g, { roughness: 0.3 }), 0.9);
    // ---- the eyes ----
    const ball = new THREE.SphereGeometry(1, 26, 18), glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 0.95, 0.35) }), ink = new THREE.MeshBasicMaterial({ color: 0x1c0f14 }), lidM = new THREE.MeshStandardMaterial({ color: 0x7d7268, roughness: 0.95 });
    for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 3.75, 7.4, -0.75); const w = new THREE.Mesh(ball, glow); w.scale.setScalar(1.45); const q = new THREE.Mesh(ball, ink); q.scale.set(0.42, 0.95, 0.3); q.position.z = 1.28; const spark = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: 0xffffff })); spark.scale.setScalar(0.17); spark.position.set(0.3, 0.45, 1.5); e.add(w, q, spark); g.add(e); this.eyes.push(e); const lid = new THREE.Mesh(new THREE.SphereGeometry(1.62, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM); lid.position.copy(e.position); lid.rotation.x = -0.9; g.add(lid); this.lids.push(lid); }
    g.traverse((o) => { o.castShadow = o.receiveShadow = true; o.userData.noCollide = true; });
    // ---- solid ----
    const solid = (sx: number, sy: number, sz: number, hx: number, hy: number, hz: number, climb = false) => { const h = staticBox(RAPIER, world, x + sx, y + sy, z + sz, hx, hy, hz).collider(0).handle; if (!climb) noClimb.add(h); return h; };
    solid(0, 6, -8.6, 9.6, 7.5, 6.6); for (const s of [-1, 1]) solid(s * 6.7, 4, -1.6, 2.9, 5, 1.7); solid(0, 9, -1.6, 9, 3, 1.6); thin.add(solid(0, -1.5, 2.85, 6, 1.5, 3.5, true)); for (let i = 0; i < 3; i++) thin.add(solid(0, -1.85 - i * 0.35, Z1 + 0.34 + i * 0.7, 6, 1.5, 0.36, true)); for (const s of [-1, 1]) thin.add(solid(s * 4.9, 0.8, 5.2, 0.5, 0.9, 0.5));
    // ---- fire ----
    this.flames = new THREE.InstancedMesh(drop(), flameMat(), 2); [-1, 1].forEach((s, i) => { this.flames.setMatrixAt(i, new THREE.Matrix4().compose(V(s * 4.9, 1.6, 5.2), new THREE.Quaternion(), V(1.7, 2.2, 1.7))); this.flames.setColorAt(i, new THREE.Color(1.25, 0.72, 0.25)); }); this.flames.frustumCulled = false; this.flames.userData.noCollide = this.flames.userData.noHide = true; g.add(this.flames);
    // ---- the hot spring's hole at the top of the mountain ----
    const vy = heightAt(VENT.x, VENT.z), vg = new THREE.Group(); this.vent = V(VENT.x, vy, VENT.z); vg.position.copy(this.vent); scene.add(vg); vg.name = 'hot spring'; const vk = new Kit(); for (let i = 0; i < 15; i++) { const w = (i / 15) * Math.PI * 2, r = 2.3 + (i % 3) * 0.2; vk.ball(0.65 + (i % 4) * 0.12, [0xe8d8b0, 0xd8a870, 0xf0e8d0][i % 3], Math.sin(w) * r, heightAt(VENT.x + Math.sin(w) * r, VENT.z + Math.cos(w) * r) - vy + 0.25, Math.cos(w) * r, { sy: 0.8 }); } vk.cyl(2.1, 1.6, 0.3, 0x3ad8c8, 0, 0.42, 0, {}, 26); vk.mesh(vg, { roughness: 0.7 });
    this.jet = new THREE.Mesh(new Kit().cyl(0.9, 1.35, 1, 0xffffff, 0, 0.5, 0, {}, 20).geo(), new THREE.MeshStandardMaterial({ color: 0xd8fff8, transparent: true, opacity: 0.6, roughness: 0.2, depthWrite: false })); this.jet.position.y = 0.4; this.jet.scale.y = 0.01; vg.add(this.jet); vg.traverse((o) => { o.userData.noCollide = true; o.receiveShadow = true; }); thin.add(staticBox(RAPIER, world, VENT.x, vy, VENT.z, 1.9, 0.5, 1.9).collider(0).handle);
    this.box = new THREE.Box3(V(x - 16, y - 6, z - 20), V(x + 16, y + 20, z + 12)); this.b = { name: 'MONSTER CAVES', color: 0xff9a4a, y, door: [x, z - 0.5], nx: 0, nz: 1, ry: 0, panelM: null, plain: true, H: 9, own: { kind: 'caves' } };
  }
  /** fires and eyes shine after dark */
  lights(put: (kind: any, x: number, y: number, z: number, c: number, k?: number) => void) { const { x, y, z } = CAVE; for (const s of [-1, 1]) { put('bulb', x + s * 4.9, y + 1.7, z + 5.2, 0xff9a3c); put('bulb', x + s * 3.6, y + 12.2, z - 4.2, 0xffb060); } }
  /** the hot spring blows somebody out */
  whoosh() { this.blow = 2.6; for (let i = 0; i < 5; i++) this.sp.burst(this.vent.clone().add(V(0, 2 + i * 3, 0)), 40, [0xffffff, 0xc8fff4], 7, 0.24, -8); }
  update(dt: number, p: THREE.Vector3) {
    const { x, y, z } = CAVE, d = Math.hypot(p.x - x, p.z - z); this.t += dt; const t = this.t;
    if (d < 330) {
      flameTime(t); this.blink -= dt; if (this.blink < -0.24) this.blink = 2.5 + Math.random() * 4; const shut = this.blink < 0 ? Math.sin((-this.blink / 0.24) * Math.PI) : 0, wide = d < 16 ? 0.35 : 0; this.lids.forEach((l) => { l.rotation.x += (-0.9 - wide + shut * 1.5 - l.rotation.x) * Math.min(1, dt * 22); });
      const near = d < 70; this.eyes.forEach((e) => { this.look.set(near ? p.x - x - e.position.x : Math.sin(t * 0.3) * 9, near ? p.y + 1 - y - e.position.y : -3, near ? Math.max(4, p.z - z + 1) : 16); const h = THREE.MathUtils.clamp(Math.atan2(this.look.x, this.look.z), -0.7, 0.7), v = THREE.MathUtils.clamp(-Math.atan2(this.look.y, Math.hypot(this.look.x, this.look.z)), -0.3, 0.6); e.rotation.y += (h - e.rotation.y) * Math.min(1, dt * 5); e.rotation.x += (v - e.rotation.x) * Math.min(1, dt * 5); });
      this.hello -= dt; if (d < 15 && p.y - y < 4 && this.hello < 0) { this.hello = 90; const w = ['Aaaaah! Come in, come in! Walk on my tongue. It tickles!', 'Aaaaah! It is dark in my tummy. Take a fire stick!', 'Aaaaah! Did I brush my teeth? Go in and look!'][Math.floor(Math.random() * 3)]; this.toast(`🗿 ${w}`, 4.5); void say(w, { pitch: 0.2, rate: 0.8, who: 'giant' }); } if (d > 120 && this.hello > 20) this.hello = Math.min(this.hello, 0);
      if (Math.random() < dt * 5 && d < 60) this.sp.burst(V(x + (Math.random() < 0.5 ? -4.9 : 4.9), y + 3, z + 5.2), 1, [0xffc060, 0xff8a3c], 0.8, 0.09, 1.4);
    }
    // the spring: steam all the time, a jet now and then
    const dv = this.vent.distanceTo(p); this.blow = Math.max(0, this.blow - dt); const auto = Math.max(0, Math.sin(t * 0.21) - 0.9) * 70, H = this.blow > 0 ? 17 * Math.sin((this.blow / 2.6) * Math.PI) ** 0.5 : auto; this.jet.scale.set(1 + Math.sin(t * 23) * 0.06, Math.max(0.01, H), 1 + Math.cos(t * 19) * 0.06); this.puff -= dt; if (dv < 160 && this.puff < 0) { this.puff = H > 1 ? 0.05 : 0.35; this.sp.burst(this.vent.clone().add(V((Math.random() - 0.5) * 2, 0.8 + H, (Math.random() - 0.5) * 2)), H > 1 ? 4 : 1, [0xffffff, 0xe8fffb], H > 1 ? 3.4 : 1, 0.3, H > 1 ? -4 : 1.6); }
  }
}
