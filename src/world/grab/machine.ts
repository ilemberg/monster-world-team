// What stands there: Grabbo the machine with his eyes and his mouth, the glass, the driver's seat with the giant stick,
// the claw on its rails and the heap of prizes. It only shows what it is told (`Show`); the game is in index.ts.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { noClimb } from '../../engine/thin';
import { Kit, signTex } from '../kit';
import { bulbs, shine } from '../park/ride';
import type { Glow } from '../nightGlow';
import { AT, CHAIR, CHUTE, D, FLOOR, OUT, SLOTS, TOP, W } from './plan';
import { shapes } from './prizes';

type World = InstanceType<R['World']>;
const PI = Math.PI, L = PI / 2, PINK = 0xe23a8a, PURPLE = 0x5b3bc4, YELLOW = 0xffc82e, CREAM = 0xe9dfc8, INK = 0x23263a, STEEL = 0xb4bed2, BULB = [0xffe14d, 0xff5ca8, 0x5ce1e6, 0x5cffb0];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export interface Claw { x: number; y: number; z: number; /** 0 shut .. 1 wide open */ open: number; gold: boolean; sway: number }
/** one prize that is not lying in its place: in the claw, falling, rolling out */
export interface Loose { k: string; p: THREE.Vector3; ry: number; rx: number; s: number }

export class Machine {
  readonly group = new THREE.Group(); readonly box = new THREE.Box3(V(AT.x - 20, -1, AT.z - 14), V(AT.x + 20, 42, AT.z + 46));
  /** a thing the whole claw hangs from */ readonly hub = new THREE.Group(); private bridge: THREE.Mesh; private trolley: THREE.Mesh; private rope: THREE.Mesh; private arms: THREE.Mesh[] = []; private clawM: THREE.MeshStandardMaterial; private stick = new THREE.Group(); private pupils: THREE.Mesh[] = []; private lids: THREE.Mesh[] = []; private ring: THREE.Mesh; private beam: THREE.Mesh; private tongue: THREE.Mesh; private button: THREE.Mesh;
  private heap = new THREE.Group(); private kinds = new Map<string, THREE.InstancedMesh>(); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = V(); private p = V(); private gold = new THREE.Color(1.6, 1.15, 0.25); private plain = new THREE.Color(1, 1, 1); private look = V(0, 0, 60); private said = '';
  constructor(scene: THREE.Object3D, RAPIER: R, world: World) {
    const g = this.group; g.name = 'the big grab'; g.position.set(AT.x, AT.y, AT.z); scene.add(g); g.userData.noCollide = true;
    const k = new Kit(), b = new Kit(true), H = W + 0.7, T = D + 0.7;
    // the ground around it and the candy path from the city
    k.cyl(21, 21.4, 0.34, 0xc9b6ea, 0, 0.16, 3, {}, 56).cyl(19.6, 19.6, 0.36, 0xe4d8f6, 0, 0.17, 3, {}, 56); for (let i = 0; i < 12; i++) k.box(6, 0.32, 2, i % 2 ? CREAM : PINK, 3, 0.15, 24.4 + i * 2);
    // the cabinet: the body under the glass, four posts, the roof
    k.box(H * 2, FLOOR - 0.2, 0.7, PURPLE, 0, FLOOR / 2, -T).box(0.7, FLOOR - 0.2, T * 2, PURPLE, H, FLOOR / 2, 0).box(0.7, FLOOR - 0.2, T * 2, PURPLE, -H, FLOOR / 2, 0).box(H * 2 - 7.2, FLOOR - 0.2, 0.7, PURPLE, 3.6, FLOOR / 2, T).box(H * 2 + 1.2, 0.5, 0.9, YELLOW, 0, FLOOR - 0.05, T).box(H * 2 + 1.2, 0.5, 0.9, YELLOW, 0, FLOOR - 0.05, -T).box(0.9, 0.5, T * 2 + 1.2, YELLOW, H, FLOOR - 0.05, 0).box(0.9, 0.5, T * 2 + 1.2, YELLOW, -H, FLOOR - 0.05, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl(0.6, 0.6, TOP + 0.4, PINK, x * H, TOP / 2, z * T, {}, 14).ball(0.95, YELLOW, x * H, 0.6, z * T).ball(0.95, YELLOW, x * H, TOP + 1.9, z * T);
    k.box(H * 2 + 1.4, 2.2, T * 2 + 1.4, PURPLE, 0, TOP + 1.3, 0).box(H * 2 + 2, 0.5, T * 2 + 2, YELLOW, 0, TOP + 2.5, 0).box(W * 2, 0.2, D * 2, 0x3a2a7a, 0, TOP + 0.1, 0);
    // inside: the floor, a back wall with stripes, the low wall round the hole
    k.box(W * 2 - 6, 0.3, D * 2, 0x7a5cff, 3, FLOOR - 0.15, 0).box(6, 0.3, D * 2 - 6, 0x7a5cff, -W + 3, FLOOR - 0.15, -3); for (let i = 0; i < 13; i++) k.box(2, TOP - FLOOR, 0.1, i % 2 ? 0x86c8ee : 0xa9dbf5, -W + 1 + i * 2, (TOP + FLOOR) / 2, -D - 0.1);
    k.box(0.3, 3.4, 6.3, YELLOW, CHUTE.x + CHUTE.half, FLOOR + 1.6, CHUTE.z).box(6.1, 3.4, 0.3, YELLOW, CHUTE.x, FLOOR + 1.6, CHUTE.z - CHUTE.half);
    // the mouth: dark inside, teeth, lips; the tongue is the slide the prizes come out on
    k.box(6, FLOOR - 0.4, 0.2, 0x3a0f2a, CHUTE.x, FLOOR / 2, CHUTE.z - 2.9).box(0.2, FLOOR - 0.4, 6, 0x3a0f2a, CHUTE.x + 3, FLOOR / 2, CHUTE.z).box(0.2, FLOOR - 0.4, 6, 0x3a0f2a, CHUTE.x - 3, FLOOR / 2, CHUTE.z); for (let i = 0; i < 5; i++) k.cone(0.52, 0.95, 0xfffaf0, CHUTE.x - 2.3 + i * 1.15, FLOOR - 0.75, T + 0.35, { rx: PI }, 8);
    k.add(new THREE.TorusGeometry(3.1, 0.45, 10, 30, PI), PINK, CHUTE.x, 1.1, T + 0.25, { sy: 0.98 }).ball(0.5, PINK, CHUTE.x - 3.1, 0.9, T + 0.25).ball(0.5, PINK, CHUTE.x + 3.1, 0.9, T + 0.25);
    // the face on the roof: eyes, horns, two little arms that hold the sign
    for (const s of [-1, 1]) { k.ball(3, 0xf4f6ff, s * 4.2, TOP + 6.6, T - 2.4).add(new THREE.TorusGeometry(3.0, 0.4, 8, 28), PURPLE, s * 4.2, TOP + 6.6, T - 2.3); for (let i = 0; i < 6; i++) k.cyl(1.15 - i * 0.19, 1.3 - i * 0.19, 1.3, i % 2 ? CREAM : YELLOW, s * (10.2 + Math.sin(i * 0.4) * 1.6), TOP + 3.2 + i * 1.15, 0, { rz: -s * i * 0.12 }, 12); }
    // the driver's place: a box with the giant stick and the giant button, a chair
    k.box(7.6, 1.5, 2.2, PINK, CHAIR.x, 0.9, 12.7).box(8, 0.3, 2.6, YELLOW, CHAIR.x, 1.75, 12.7).cyl(1.05, 1.25, 0.4, INK, CHAIR.x - 1.5, 2, 12.7, {}, 22).cyl(1.0, 1.15, 0.36, CREAM, CHAIR.x + 2, 2, 12.7, {}, 22);
    k.cyl(0.3, 0.55, 0.8, STEEL, CHAIR.x, 0.7, CHAIR.z, {}, 14).cyl(0.85, 0.85, 0.3, YELLOW, CHAIR.x, 1.2, CHAIR.z, {}, 22).box(1.5, 1.7, 0.28, PINK, CHAIR.x, 2.1, CHAIR.z + 0.85, { rx: 0.1 });
    shine(k.mesh(g, { roughness: 0.5 }), 0.34);
    // light bulbs along the roof, the posts, the path
    for (let i = 0; i <= 27; i++) for (const z of [-1, 1]) b.ball(0.3, BULB[i % 4], -H + i * (H * 2 / 27), TOP + 1.3, z * (T + 0.75)); for (let i = 1; i < 21; i++) for (const x of [-1, 1]) b.ball(0.3, BULB[i % 4], x * (H + 0.75), TOP + 1.3, -T + i * (T * 2 / 21)); for (const x of [-1, 1]) for (let i = 0; i < 17; i++) b.ball(0.24, BULB[i % 4], x * (H + 0.1), FLOOR + 1 + i * 1.3, T + 0.62); for (let i = 0; i < 9; i++) for (const x of [-1, 1]) b.ball(0.3, BULB[i % 4], 3 + x * 3.3, 0.5, 24.4 + i * 2.75);
    { const m = b.mesh(g); m.material = bulbs.m; m.castShadow = false; }
    { const t = signTex('THE BIG GRAB', '#5b3bc4', '#ffe14d', 1024, 160), s = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.1), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: 0xe8e8e8 })); s.position.set(0, TOP + 3.4, T + 1.3); s.rotation.x = -0.06; g.add(s); const f = new Kit(); f.box(20.8, 3.8, 0.3, YELLOW, 0, TOP + 3.4, T + 1.1, { rx: -0.06 }); shine(f.mesh(g, { roughness: 0.5 }), 0.5); }
    // the glass
    { const gm = new THREE.MeshStandardMaterial({ color: 0xcdf0ff, transparent: true, opacity: 0.1, roughness: 0.06, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }), y = (FLOOR + TOP) / 2, h = TOP - FLOOR, add = (w: number, x: number, z: number, ry: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); q.position.set(x, y, z); q.rotation.y = ry; q.renderOrder = 4; g.add(q); }; add(W * 2, 0, T, 0); add(D * 2, H, 0, L); add(D * 2, -H, 0, L); }
    // what moves
    const part = (kit: Kit, to: THREE.Object3D, k0 = 0.3) => shine(kit.mesh(to, { roughness: 0.4 }), k0), at = (o: THREE.Object3D, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
    this.bridge = part(new Kit().box(0.9, 0.7, D * 2, YELLOW, 0, 0, 0).box(0.3, 0.9, D * 2, INK, 0, 0, 0), g); this.bridge.position.y = TOP - 0.7; this.trolley = part(new Kit().box(2.4, 0.9, 2.4, PINK, 0, 0, 0).cyl(0.6, 0.6, 0.7, STEEL, 0, -0.6, 0), g); this.trolley.position.y = TOP - 1.4;
    this.rope = part(new Kit().cyl(0.12, 0.12, 1, STEEL, 0, -0.5, 0, {}, 8), g, 0.1); this.rope.castShadow = false; { const r = new Kit(); for (const z of [-1, 1]) r.box(W * 2, 0.4, 0.5, STEEL, 0, TOP - 0.3, z * (D - 0.4)); part(r, g, 0.1); }
    g.add(this.hub); this.clawM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.25 }); { const h = new Kit(); h.cyl(1.5, 1.75, 0.5, STEEL, 0, 0, 0, {}, 26).cyl(1.62, 1.62, 0.16, PINK, 0, 0.3, 0, {}, 26).cyl(0.75, 1.1, 0.9, INK, 0, -0.6, 0, {}, 18).cyl(0.8, 0.86, 0.22, YELLOW, 0, 0.44, 0, {}, 20).add(new THREE.TorusGeometry(1.55, 0.14, 8, 26, PI), STEEL, 0, 0.3, 0, { sy: 1.95 }).ball(0.32, YELLOW, 0, 3.35, 0); const m = h.mesh(this.hub); m.material = this.clawM; }
    { const a = new Kit(); a.ball(0.36, YELLOW, 0, 0, 0).cyl(0.22, 0.28, 2.0, STEEL, 0.8, -0.55, 0, { rz: 0.95 }, 10).ball(0.32, YELLOW, 1.62, -1.12, 0).cyl(0.26, 0.2, 2.3, STEEL, 1.42, -2.2, 0, { rz: -0.18 }, 10).ball(0.27, STEEL, 1.2, -3.3, 0).cone(0.26, 1.0, YELLOW, 0.88, -3.62, 0, { rz: 2.2 }, 10); const geo = a.geo(); for (let i = 0; i < 4; i++) { const pv = new THREE.Group(); pv.rotation.y = (i / 4) * PI * 2 + PI / 4; const m = new THREE.Mesh(geo, this.clawM); m.castShadow = true; m.position.set(0.95, -0.45, 0); pv.add(m); this.hub.add(pv); this.arms.push(m); } }
    { const s = new Kit(); s.cyl(0.17, 0.2, 2.2, STEEL, 0, 1.0, 0, {}, 10).ball(0.62, 0xe8343f, 0, 2.3, 0); part(s, this.stick, 0.5); at(this.stick, CHAIR.x - 1.5, 2.1, 12.7); g.add(this.stick); } this.button = part(new Kit().cyl(0.8, 0.8, 0.5, 0x3fd06a, 0, 0, 0, {}, 24), g, 0.7); at(this.button, CHAIR.x + 2, 2.35, 12.7);
    for (const s of [-1, 1]) { const m = part(new Kit().ball(1.25, INK, 0, 0, 0, { sz: 0.5 }).ball(0.4, 0xffffff, 0.35, 0.45, 0.5, { sz: 0.4 }), g, 0); m.castShadow = false; this.pupils.push(m); const l = part(new Kit().add(new THREE.SphereGeometry(3.12, 22, 9, 0, PI * 2, 0, L), PINK, 0, 0, 0), g, 0.3); at(l, s * 4.2, TOP + 6.6, T - 2.4); this.lids.push(l); }
    { const t = new Kit(); t.box(3.6, 0.35, 6.4, 0xff6f86, 0, 0, 0).cyl(1.8, 1.8, 0.35, 0xff6f86, 0, 0, 3.2, {}, 22).box(0.16, 0.37, 5.6, 0xd94a68, 0, 0.01, 0); this.tongue = part(t, g, 0.4); at(this.tongue, OUT.x, 0.98, 12.4); this.tongue.rotation.x = 0.17; }
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.13, 8, 34).rotateX(L), new THREE.MeshBasicMaterial({ color: 0x7dff5c, toneMapped: false, transparent: true, depthTest: false })); this.ring.renderOrder = 7; g.add(this.ring);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 8, 1, true).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: 0x7dff5c, toneMapped: false, transparent: true, opacity: 0.6, depthWrite: false })); this.beam.renderOrder = 6; g.add(this.beam);
    // the heap: one instanced shape for each kind of prize
    g.add(this.heap); const pm = shine(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })), 0.5).material; for (const [l, geo] of shapes()) { const im = new THREE.InstancedMesh(geo, pm, SLOTS.length); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.count = 0; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.kinds.set(l, im); this.heap.add(im); }
    g.traverse((o) => { o.userData.noCollide = true; });
    this.solids(RAPIER, world);
  }
  private solids(RAPIER: R, world: World) {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(AT.x, AT.y, AT.z)), box = (hx: number, hy: number, hz: number, x: number, y: number, z: number) => noClimb.add(world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z), body).handle);
    box(W + 1.2, (TOP + 3) / 2, D + 1.2, 0, (TOP + 3) / 2, 0); box(4, 1, 1.3, CHAIR.x, 1, 12.7); box(0.8, 1.2, 0.95, CHAIR.x, 1.2, CHAIR.z + 0.1); box(1.9, 0.6, 3.6, OUT.x, 0.6, 13.2); world.createCollider(RAPIER.ColliderDesc.cylinder(0.17, 21.2).setTranslation(0, 0.17, 3), body); world.createCollider(RAPIER.ColliderDesc.cuboid(3, 0.16, 12).setTranslation(3, 0.15, 35.4), body);
  }
  lights(put: (kind: Glow, x: number, y: number, z: number, c: number) => void) { for (const x of [-12, 0, 12]) put('bulb', AT.x + x, TOP - 1, AT.z + D + 2, 0xffc0e0); put('bulb', AT.x + CHAIR.x, 5, AT.z + 17, 0xffd890); for (let i = 0; i < 4; i++) put('bulb', AT.x + 3 + (i % 2 ? 3.3 : -3.3), 1.2, AT.z + 26 + i * 6, 0xff9ad0); }
  /** from here to the world */ w(x: number, y: number, z: number, o = V()) { return o.set(AT.x + x, AT.y + y, AT.z + z); }

  /** the claw and everything that moves with it; `mark` = the ring over the prize it would get */
  claw(c: Claw, mark: { x: number; y: number; z: number } | null, t: number) {
    this.bridge.position.x = c.x; this.trolley.position.x = c.x; this.trolley.position.z = c.z; this.hub.position.set(c.x, c.y, c.z); this.hub.rotation.set(Math.sin(t * 2.1) * 0.03 * c.sway, 0, Math.cos(t * 1.7) * 0.03 * c.sway); this.rope.position.set(c.x, TOP - 2.2, c.z); this.rope.scale.y = Math.max(0.1, TOP - 2.2 - c.y - 3.4);
    for (const a of this.arms) a.rotation.z = -0.12 + c.open * 0.62; this.clawM.color.lerp(c.gold ? this.gold : this.plain, 0.1);
    this.ring.visible = this.beam.visible = !!mark; if (mark) { this.ring.position.set(mark.x, mark.y + 1.3 + Math.sin(t * 6) * 0.15, mark.z); this.beam.position.set(c.x, c.y - 2, c.z); this.beam.scale.y = Math.max(0.1, c.y - 2 - mark.y); }
  }
  /** the stick follows the driver's hand; the eyes follow the claw or whoever comes by; the mouth and the tongue */
  face(dt: number, t: number, hand: { x: number; y: number }, press: boolean, at: THREE.Vector3, joy: number) {
    this.stick.rotation.z += (-hand.x * 0.5 - this.stick.rotation.z) * Math.min(1, dt * 12); this.stick.rotation.x += (-hand.y * 0.5 - this.stick.rotation.x) * Math.min(1, dt * 12); this.button.position.y = press ? 2.18 : 2.35; this.look.lerp(at, Math.min(1, dt * 4));
    const blink = Math.sin(t * 0.9) > 0.985 || Math.sin(t * 0.53 + 2) > 0.99; this.pupils.forEach((m, i) => { const x = (i ? 1 : -1) * 4.2, y = TOP + 6.6, z = D + 0.7 - 2.4; this.p.set(this.look.x - x, this.look.y - y, Math.max(9, this.look.z - z)).normalize(); this.p.x = Math.max(-0.5, Math.min(0.5, this.p.x)); this.p.y = Math.max(-0.45, Math.min(0.4, this.p.y)); this.p.z = Math.sqrt(1 - this.p.x ** 2 - this.p.y ** 2); m.position.set(x + this.p.x * 2.75, y + this.p.y * 2.75, z + this.p.z * 2.75); m.rotation.set(-this.p.y, this.p.x, 0); const l = this.lids[i]; l.rotation.x += ((blink ? 1.35 : -0.35 - joy * 0.35) - l.rotation.x) * Math.min(1, dt * 16); });
    this.tongue.position.y = 0.98 + Math.sin(t * 9) * 0.05 * joy;
  }
  /** where every prize is. `off` = places whose prize is on its way */
  prizes(pile: string, off: Set<number>, loose: Loose[], hop: number, t: number) {
    const key = off.size || loose.length || hop >= 0 ? '' : pile; if (key && key === this.said) return; this.said = key; for (const m of this.kinds.values()) m.count = 0;
    const put = (k: string, p: THREE.Vector3, rx: number, ry: number, s: number) => { const m = this.kinds.get(k); if (!m) return; m.setMatrixAt(m.count++, this.m.compose(p, this.q.setFromEuler(this.e.set(rx, ry, 0, 'YXZ')), this.s.setScalar(s))); };
    for (let i = 0; i < SLOTS.length; i++) { const k = pile[i], s = SLOTS[i]; if (k === ' ' || off.has(i)) continue; const h = i === hop ? 1 : 0; put(k, this.p.set(s.x, s.y + h * (0.12 + Math.sin(t * 7) * 0.1), s.z), s.tilt, s.ry + h * Math.sin(t * 3) * 0.25, 1 + h * 0.06); }
    for (const l of loose) put(l.k, l.p, l.rx, l.ry, l.s); for (const m of this.kinds.values()) m.instanceMatrix.needsUpdate = true;
  }
  /** the prizes are only drawn from near by */ set full(on: boolean) { this.heap.visible = on; }
}
