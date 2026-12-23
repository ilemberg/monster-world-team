// The submarines in the open sea: their pier on the beach, driving them under the waves, and the
// Deep Hole, where the sea floor falls away and the way down to the bubble city begins.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { staticBox } from '../../engine/physics';
import { thin } from '../../engine/thin';
import { Kit } from '../kit';
import { floats, tide, type Boat } from '../ocean';
import type { Usable } from '../interiors';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';
import { V, dice } from '../under/base';
import { algaeMat, curtain, grass, lantern } from './algae';
import { HOLE, SUB_PIER } from './hole';
import { deep } from './shape';
import { SUBS, Sub, type Water } from './subs';

type World = InstanceType<R['World']>;
export type SubBoat = Boat & { sub: Sub };
const BERTH: [number, number, number][] = [[SUB_PIER.x + 4, 480, 0], [SUB_PIER.x - 4, 490, 0], [SUB_PIER.x + 4, 500, 0]];
export class Fleet {
  readonly subs = SUBS.map((s) => new Sub(s.id)); readonly boats: SubBoat[]; readonly group = new THREE.Group(); /** down the hole */ onDeep: (s: Sub) => void = () => {};
  private t = 0; private puff = 0; private water: Water; private top: number; private rings: THREE.Mesh; private at = V();
  constructor(scene: THREE.Scene, RAPIER: R, world: World, private o: { floor(x: number, z: number): number | null; top: number; sp: Sparkles; fx: Particles }) {
    const g = this.group; g.name = 'subs'; scene.add(g); this.top = o.top + 0.1; this.water = { floor: (x, z) => o.floor(x, z) ?? 2, top: this.top };
    this.subs.forEach((s, i) => { const [x, z, a] = BERTH[i]; s.pos.set(x, this.top, z); s.yaw = a; g.add(s.g); s.beam.visible = false; });
    this.boats = this.subs.map((s) => { const self = this; return { sub: s, g: s.g, prop: s.g, seat: V(), pos: s.pos, get yaw() { return s.yaw; }, set yaw(v) { s.yaw = v; }, get speed() { return s.speed; }, set speed(v) { s.speed = v; }, get driven() { return s.driven; }, set driven(v) { s.driven = v; }, turbo: 27, flames: [], len: 3, max: 11.5, turn: 1.3, draft: 1.4, half: 0, pilot: (dt: number, a: Parameters<NonNullable<Boat['pilot']>>[1], hit: Water['hit']) => self.drive(s, dt, a, hit) } as SubBoat; });
    // ---------- the pier: striped planks, lamps, and a hut like a diver's helmet ----------
    const k = new Kit(), l = new Kit(), { x, z0, z1, y } = SUB_PIER; for (let z = z0; z < z1; z += 1) k.box(4, 0.2, 0.94, Math.floor((z - z0) / 3) % 2 ? 0xffd45a : 0xf6efe0, x, y - 0.1, z + 0.5); { const b = staticBox(RAPIER, world, x, y - 0.12, (z0 + z1) / 2, 2, 0.12, (z1 - z0) / 2); void b; }
    { const L = 5.6, t = 0.17, yc = y - 0.1 - Math.sin(t) * L / 2, zc = z0 + 0.06 - Math.cos(t) * L / 2; for (let i = 0; i < 6; i++) { const u = ((i + 0.5) / 6 - 0.5) * L; k.box(4, 0.2, 0.88, Math.floor(i / 3) % 2 ? 0xffd45a : 0xf6efe0, x, yc + Math.sin(t) * u, zc + Math.cos(t) * u, { rx: -t }); } world.createCollider(RAPIER.ColliderDesc.cuboid(2, 0.1, L / 2).setTranslation(x, yc, zc).setRotation({ x: Math.sin(-t / 2), y: 0, z: 0, w: Math.cos(t / 2) })); } // a ramp up from the sand
    for (let z = z0 + 3; z <= z1; z += 7) for (const s of [-1, 1]) { const f = o.floor(x + s * 2, z) ?? -0.3, h = y + 0.9 - f; k.cyl(0.15, 0.18, h, 0x3a7a9a, x + s * 1.95, f + h / 2, z, {}, 9); if (Math.round((z - z0) / 7) % 2) { l.ball(0.24, 0x9affe8, x + s * 1.95, y + 1.08, z); } else k.ball(0.2, 0xffd45a, x + s * 1.95, y + 0.98, z); }
    for (const s of [-1, 1]) { k.box(0.09, 0.09, z1 - z0 - 40, 0xe8e0d0, x + s * 1.95, y + 0.72, z0 + (z1 - z0 - 40) / 2 + 2); thin.add(staticBox(RAPIER, world, x + s * 1.95, y + 0.5, z0 + (z1 - z0 - 40) / 2 + 2, 0.06, 0.5, (z1 - z0 - 40) / 2).collider(0).handle); }
    { const hx = x - 6, hz = z0 + 3, hy = (o.floor(hx, hz) ?? -0.27); k.add(new THREE.SphereGeometry(2.4, 30, 20), 0xd88a3a, hx, hy + 2.7, hz).cyl(2.3, 2.6, 0.7, 0xb86a2a, hx, hy + 0.35, hz, {}, 30).cyl(1.7, 2.1, 0.6, 0xe8a04a, hx, hy + 0.9, hz, {}, 30); for (const [a, r] of [[Math.PI, 1.05], [Math.PI / 2, 0.7], [-Math.PI / 2, 0.7]]) { const sx = Math.sin(a), cz = Math.cos(a); k.add(new THREE.TorusGeometry(r, 0.17, 9, 28), 0xf0c060, hx + sx * 2.14, hy + 2.8, hz + cz * 2.14, { ry: a }); { const cap = new THREE.SphereGeometry(2.43, 26, 7, 0, Math.PI * 2, 0, Math.asin(r / 2.43)).rotateX(Math.PI / 2); l.add(cap, 0x5ad0e8, hx, hy + 2.76, hz, { ry: a }); } for (let i = 0; i < 8; i++) { const b = (i / 8) * Math.PI * 2; k.ball(0.08, 0xfff0c0, hx + sx * 2.26 + cz * Math.sin(b) * r, hy + 2.8 + Math.cos(b) * r, hz + cz * 2.26 - sx * Math.sin(b) * r); } } k.cyl(0.35, 0.35, 0.4, 0xf0c060, hx, hy + 5.2, hz, {}, 14).ball(0.3, 0xff5a5a, hx, hy + 5.6, hz); world.createCollider(RAPIER.ColliderDesc.cylinder(2.4, 2.3).setTranslation(hx, hy + 2.4, hz)); // a big smiling octopus waves from its top
      k.add(new THREE.SphereGeometry(0.75, 20, 14), 0xff6ab0, hx + 0.9, hy + 5.4, hz - 0.5, { sy: 1.15 }); for (const s of [-1, 1]) k.ball(0.2, 0xffffff, hx + 0.9 + s * 0.27, hy + 5.6, hz - 1.12).ball(0.1, 0x1a1230, hx + 0.9 + s * 0.28, hy + 5.6, hz - 1.28); const o0 = V(0.9, 2.2, -0.5).normalize(); for (let i = 0; i < 7; i++) { const a = Math.PI + (i - 3) * 0.75, d = V(Math.sin(a), 0, Math.cos(a)); for (let j = 0; j < 9; j++) { const q = o0.clone().multiplyScalar(2.4).addScaledVector(d, 0.35 + j * 0.2 + Math.sin(j * 0.9 + i) * 0.03).add(V(0, -j * j * 0.02, 0)).normalize().multiplyScalar(2.48); k.ball(0.19 - j * 0.014, j % 2 ? 0xff6ab0 : 0xff9acb, hx + q.x, hy + 2.7 + q.y, hz + q.z); } } }
    // the arch over the pier: a submarine made of lights
    for (const s of [-1, 1]) k.cyl(0.14, 0.17, 4.4, 0x3a7a9a, x + s * 2.3, y + 2, z0 + 7, {}, 10); k.box(4.9, 0.2, 0.2, 0x3a7a9a, x, y + 4.2, z0 + 7).add(new THREE.SphereGeometry(0.8, 22, 14), 0xffc928, x, y + 5.1, z0 + 7, { sx: 1.7 }).cyl(0.3, 0.36, 0.5, 0xffc928, x + 0.2, y + 6, z0 + 7, {}, 14).cyl(0.05, 0.05, 0.5, 0xf4f0e4, x + 0.3, y + 6.4, z0 + 7, {}, 7).box(0.34, 0.09, 0.09, 0xf4f0e4, x + 0.18, y + 6.62, z0 + 7).add(new THREE.ConeGeometry(0.4, 0.6, 4), 0xff7a3a, x + 1.45, y + 5.1, z0 + 7, { rz: Math.PI / 2, sz: 0.3 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) l.add(new THREE.SphereGeometry(0.2, 12, 9), 0x9affe8, x - 0.75 + i * 0.6, y + 5.15, z0 + 7 + s * 0.68, { sz: 0.6 });
    const m = k.mesh(g), glowM = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.3 }), lm = new THREE.Mesh(l.geo(), glowM); g.add(lm); (glowM as THREE.MeshStandardMaterial & { onNight?: unknown }).name = 'sub lights';
    void m;
    // ---------- the way there: lanterns on the sea floor, and buoys round the hole ----------
    const R = dice(97), one = V(1, 1, 1), q = new THREE.Quaternion(), e = new THREE.Euler(), mt = new THREE.Matrix4(), N = 21, post = new THREE.InstancedMesh(new Kit().cyl(0.07, 0.12, 1.8, 0x2a5a7a, 0, 0.9, 0, {}, 7).add(new THREE.TorusGeometry(0.42, 0.06, 6, 18), 0x2a5a7a, 0, 2.2, 0).geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), N), bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 1.5, 1.35) }), N); const ang = Math.atan2(HOLE.x - x, HOLE.z - z1); for (let i = 0; i < N; i++) { const u = (i + 1) / N * 0.9, px = x + (HOLE.x - x) * u, pz = z1 + 6 + (HOLE.z - z1 - 6) * u, py = o.floor(px, pz) ?? -5; q.setFromEuler(e.set(0, ang, 0)); post.setMatrixAt(i, mt.compose(V(px, py, pz), q, one)); bulb.setMatrixAt(i, mt.compose(V(px, py + 2.2, pz), q, one)); }
    const buoy = new Kit().add(new THREE.SphereGeometry(0.75, 18, 12), 0xff5a4a, 0, 0.1, 0, { sy: 0.8 }).cyl(0.76, 0.76, 0.24, 0xffffff, 0, 0.12, 0, {}, 18).cyl(0.06, 0.09, 1.5, 0xf4f0e4, 0, 1.2, 0, {}, 7), B = 9, bu = new THREE.InstancedMesh(buoy.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), B), bl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 12, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 1.6, 1.4) }), B); this.buoys = [bu, bl];
    for (const im of [post, bulb, bu, bl]) { im.computeBoundingSphere(); im.frustumCulled = false; g.add(im); }
    // glowing algae grow out of the hole: a first look at what lives down there
    const sow = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, r0: number, r1: number, s0: number, s1: number) => { const im = new THREE.InstancedMesh(geo, mat, n), col = new THREE.Color(), cs = [0xffffff, 0xa0ffd8, 0xffb0e8, 0xb0c8ff]; for (let i = 0; i < n; i++) { const a = R() * 6.283, r = r0 + R() * (r1 - r0), px = HOLE.x + Math.sin(a) * r, pz = HOLE.z + Math.cos(a) * r, s = s0 + R() * (s1 - s0); im.setMatrixAt(i, mt.compose(V(px, (o.floor(px, pz) ?? -18) - 0.15, pz), q.setFromEuler(e.set(0, R() * 6.28, 0)), V(s, s, s))); im.setColorAt(i, col.set(cs[(R() * 4) | 0])); } im.computeBoundingSphere(); im.boundingSphere!.radius += 4; g.add(im); };
    sow(lantern(), algaeMat({ sway: 0.05, own: 2.4, double: true }), 34, 22, 40, 0.8, 1.6); sow(curtain(), algaeMat({ sway: 0.07, own: 2, double: true }), 26, 14, 34, 0.7, 1.4); sow(grass(), algaeMat({ sway: 0.12, own: 2.2, double: true }), 150, 16, 48, 0.9, 2.1);
    // rings of light sink into the dark, over and over
    this.rings = new THREE.Mesh(new THREE.CylinderGeometry(HOLE.r * 0.72, HOLE.r * 0.4, 34, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: deep.uT }, vertexShader: 'varying float vY; void main() { vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vY; uniform float uT; void main() { float b = pow(0.5 + 0.5 * sin(vY * 0.9 + uT * 2.4), 18.0); gl_FragColor = vec4(mix(vec3(0.9, 0.3, 1.0), vec3(0.2, 1.0, 0.8), smoothstep(-17.0, 17.0, vY)) * b * 0.55 * smoothstep(17.0, 9.0, vY), 1.0); }' })); this.rings.position.set(HOLE.x, -32, HOLE.z); this.rings.renderOrder = 3; g.add(this.rings);
    g.traverse((c) => { c.userData.noCollide = true; const me = c as THREE.Mesh; if (me.isMesh && !(me as THREE.InstancedMesh).isInstancedMesh && c !== this.rings) c.receiveShadow = true; });
  }
  private buoys: THREE.InstancedMesh[] = [];
  /** the lights it gives after dark */
  lights(put: (kind: any, x: number, y: number, z: number, c: number, k?: number) => void) { const { x, z0, z1, y } = SUB_PIER; for (let z = z0 + 10; z <= z1; z += 14) for (const s of [-1, 1]) put('bulb', x + s * 1.95, y + 1.08, z, 0x9affe8); put('bulb', x, y + 5.1, z0 + 7, 0xffd45a, 2); put('bulb', x - 6, 3, z0 + 3, 0x7ae8f0, 2); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; put('bulb', HOLE.x + Math.sin(a) * (HOLE.r + 4), 1.2, HOLE.z + Math.cos(a) * (HOLE.r + 4), 0x7affe0); } }
  /** the submarine one could step into from here */
  near(p: THREE.Vector3, u: Usable): number | null { let bd = 5.2, hit: SubBoat | null = null; for (const b of this.boats) { if (b.driven) continue; const d = Math.hypot(b.pos.x - p.x, b.pos.z - p.z) - 1.2 + Math.max(0, Math.abs(b.pos.y - p.y) - 3); if (d < bd) { bd = d; hit = b; } } if (!hit) return null; u.p.set(hit.pos.x, Math.max(hit.pos.y + 2, p.y + 1.2), hit.pos.z); this.pick = hit; return bd; }
  pick: SubBoat | null = null;
  /** can the child swim here, or is it too deep: how low one can dive */
  deepest(x: number, z: number, floor: number | null) { return floor != null && floor < -23 ? -23 : floor; }
  /** one step with the child at the wheel; gives the seat */
  private drive(s: Sub, dt: number, a: Parameters<NonNullable<Boat['pilot']>>[1], hit: Water['hit']) {
    this.water.hit = hit; const was = s.pos.y; s.drive(dt, { moveX: a.moveX, moveY: a.moveY, up: !!a.hold, down: !!a.fire, turbo: !!a.boost }, this.water); const wet = s.pos.y < this.top - 0.8, p = this.at;
    if (dt > 0) { this.puff -= dt; if (this.puff < 0) { this.puff = 0.11; if (wet && (Math.abs(s.speed) > 2 || Math.abs(s.vy) > 2)) { s.tail(p); this.o.sp.burst(p, s.speed > 16 ? 5 : 2, [0xffffff, 0xbff8ff, 0x7affe0], s.speed > 16 ? 2.4 : 1, 0.16, 1.4); } else if (!wet && Math.abs(s.speed) > 3) { s.tail(p); this.o.fx.splash(p.setY(this.top + 0.3), this.top + 0.3, 0.4); } }
      if (was >= this.top - 0.8 !== s.pos.y >= this.top - 0.8) { for (let i = 0; i < 4; i++) this.o.fx.splash(p.set(s.pos.x + (i % 2 ? 1 : -1) * 1.2, this.top + 0.3, s.pos.z + (i > 1 ? 1.4 : -1.4)), this.top + 0.3, 1); } s.beam.visible = s.pos.y < this.top - 5;
      { const dx = HOLE.x - s.pos.x, dz = HOLE.z - s.pos.z, d = Math.hypot(dx, dz); if (a.fire && d > 1 && d < HOLE.r && s.pos.y < this.top - 8) { const k = Math.min(1, 5 * dt / d); s.pos.x += dx * k; s.pos.z += dz * k; } } // the hole draws a diving submarine to its middle, so it never lands on the edge
      if (s.pos.y < HOLE.go && Math.hypot(s.pos.x - HOLE.x, s.pos.z - HOLE.z) < HOLE.r) this.onDeep(s); }
    return s.seat(V());
  }
  update(dt: number, focus: THREE.Vector3, indoors: boolean) {
    this.t += dt; if (indoors) return; deep.uT.value = this.t; deep.uKid.value.set(focus.x, focus.y + 0.5, focus.z); const far = Math.hypot(focus.x - 330, focus.z - 620) > 520; this.group.visible = !far; if (far) return; this.rings.visible = Math.hypot(focus.x - HOLE.x, focus.z - HOLE.z) < 130;
    this.subs.forEach((s, i) => { if (s.driven) return; const [x, z, a] = BERTH[i]; s.beam.visible = false; if (Math.hypot(s.pos.x - x, s.pos.z - z) > 8 && Math.hypot(s.pos.x - focus.x, s.pos.z - focus.z) > 150 && Math.hypot(x - focus.x, z - focus.z) > 60) { s.pos.set(x, this.top, z); s.yaw = a; } if (s.pos.y > this.top - 0.8 || s.pos.y > this.top - 3) s.pos.y += (this.top - s.pos.y) * Math.min(1, dt * 1.5); s.sync(dt, s.pos.y > this.top - 0.8 ? 0.07 : 0); if (tide.y < this.top - 1) s.g.position.y = floats(s.pos.x, s.pos.z, this.top, 1.1); });
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1); if (Math.hypot(focus.x - HOLE.x, focus.z - HOLE.z) < 420) { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, x = HOLE.x + Math.sin(a) * (HOLE.r + 4), z = HOLE.z + Math.cos(a) * (HOLE.r + 4), y = this.top + 0.3 + Math.sin(this.t * 1.3 + i) * 0.1; q.setFromEuler(e.set(Math.sin(this.t + i) * 0.1, 0, Math.cos(this.t * 0.9 + i) * 0.1)); this.buoys[0].setMatrixAt(i, mt.compose(V(x, y, z), q, one)); this.buoys[1].setMatrixAt(i, mt.compose(V(0, 2.1, 0).applyQuaternion(q).add(V(x, y, z)), q, one)); } this.buoys.forEach((b) => { b.instanceMatrix.needsUpdate = true; }); }
  }
  /** back up from the deep: the sub sits in the hole again */
  surface(s: Sub, yaw = -2.6) { s.pos.set(HOLE.x, HOLE.go + 12, HOLE.z); s.yaw = yaw; s.speed = 0; s.vy = 6; s.sync(0); }
}
