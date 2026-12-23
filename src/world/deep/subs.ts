// The submarines: three of them to choose from, how they look and how they drive. One class for
// all of it, used in the open sea and down in the deep.
import * as THREE from 'three';
import { Kit } from '../kit';
import { V } from '../under/base';

export type SubId = 'sunny' | 'chomp' | 'octo';
export const SUBS: { id: SubId; name: string; c: number }[] = [{ id: 'sunny', name: 'Sunny', c: 0xffc928 }, { id: 'chomp', name: 'Chomper the shark', c: 0x5a9ad8 }, { id: 'octo', name: 'Octavia the octopus', c: 0xff6ab0 }];
export interface Stick { moveX: number; moveY: number; up: boolean; down: boolean; turbo: boolean }
export interface Water { floor(x: number, z: number): number; top: number; /** is something solid in the way */ hit?(from: THREE.Vector3, dir: THREE.Vector3, len: number): boolean; /** keeps it inside: changes the place if it has to */ hold?(p: THREE.Vector3): void }
/** where the child sits, and how much room it needs under its keel */
const SEAT = V(0, -0.12, 0.55), KEEL = 1.35;
export class Sub {
  readonly g = new THREE.Group(); readonly pos = V(); yaw = 0; speed = 0; vy = 0; driven = false; private pitch = 0; private roll = 0; private prop = new THREE.Group(); private wave: THREE.Object3D[] = []; private glowM: THREE.MeshBasicMaterial; readonly beam: THREE.Mesh; private t = Math.random() * 9; private jaw: THREE.Object3D | null = null; bumped = 0;
  constructor(readonly id: SubId) {
    const g = this.g, look = SUBS.find((s) => s.id === id)!, c = look.c, k = new Kit(), l = new Kit(), dark = new THREE.Color(c).multiplyScalar(0.55).getHex(), pale = id === 'chomp' ? 0xf0f4f8 : id === 'octo' ? 0xffd0e4 : 0xfff2c8;
    // the hull: round, with a big glass front
    k.add(new THREE.SphereGeometry(1.35, 30, 20, 0, Math.PI * 2, 0, Math.PI), c, 0, 0, -0.45, { sx: 1, sy: 1, sz: 1.4 }); const cut = k.geo(), p = cut.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.5) { const r = Math.hypot(p.getX(i), p.getY(i)) || 1; p.setZ(i, 0.5); const q = Math.min(1.22, r) / r; p.setX(i, p.getX(i) * q); p.setY(i, p.getY(i) * q); } const col = cut.attributes.color, w = new THREE.Color(pale); for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.45) col.setXYZ(i, w.r, w.g, w.b); cut.computeVertexNormals();
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.1, side: THREE.DoubleSide }); const hull = new THREE.Mesh(cut, paint); g.add(hull);
    k.add(new THREE.TorusGeometry(1.2, 0.11, 10, 34), 0xf4f0e4, 0, 0, 0.52); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.ball(0.05, 0xc89a3a, Math.sin(a) * 1.2, Math.cos(a) * 1.2, 0.63); } k.cyl(1.15, 1.15, 0.06, 0x4a3a5a, 0, -0.62, 0.3, { sz: 0.7 }).box(0.62, 0.5, 0.16, dark, 0, -0.18, -0.02, { rx: 0.12 }).box(0.62, 0.14, 0.5, dark, 0, -0.42, 0.28);
    k.box(0.9, 0.18, 0.3, 0x5a4a6a, 0, -0.36, 1.12, { rx: 0.4 }); for (let i = 0; i < 5; i++) l.ball(0.05, [0xff5a5a, 0x5aff8a, 0xffe04a, 0x5ac8ff, 0xff8ae0][i], -0.32 + i * 0.16, -0.24, 1.1); // the dashboard
    for (const s of [-1, 1]) { k.add(new THREE.TorusGeometry(0.3, 0.07, 8, 20), 0xf4f0e4, s * 1.27, 0.1, -0.75, { ry: Math.PI / 2 }); l.add(new THREE.CircleGeometry(0.27, 18), 0xffe8a0, s * 1.3, 0.1, -0.75, { ry: s * Math.PI / 2 }); k.cyl(0.16, 0.24, 0.34, 0xf4f0e4, s * 0.72, -0.98, 0.72, { rx: Math.PI / 2 }); l.add(new THREE.SphereGeometry(0.2, 12, 8), 0xfff6c8, s * 0.72, -0.98, 0.86, { sz: 0.5 }); k.cyl(0.13, 0.13, 2.1, dark, s * 0.95, -1.18, -0.35, { rx: Math.PI / 2 }).ball(0.13, dark, s * 0.95, -1.18, 0.7).ball(0.13, dark, s * 0.95, -1.18, -1.4); } // portholes, lamps, skids
    // round bands with bolts, seen from behind most of the time
    for (const [z, r, w] of [[-1.02, 1.245, 0.07], [-1.86, 0.74, 0.055]]) k.add(new THREE.TorusGeometry(r, w, 8, 34), id === 'sunny' ? 0xf4f0e4 : pale, 0, 0, z); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.3; k.ball(0.06, 0xc89a3a, Math.sin(a) * 1.29, Math.cos(a) * 1.29, -1.02); if (i % 2) l.ball(0.075, 0xffe8a0, Math.sin(a) * 1.0, Math.cos(a) * 1.0, -1.52); }
    if (id === 'sunny') { k.cyl(0.4, 0.5, 0.62, c, 0, 1.4, -0.5, {}, 18).cyl(0.44, 0.44, 0.1, 0xf4f0e4, 0, 1.72, -0.5, {}, 18).cyl(0.05, 0.05, 0.75, 0xf4f0e4, 0.16, 2.05, -0.5, {}, 8).cyl(0.07, 0.07, 0.3, 0xf4f0e4, 0.16, 2.4, -0.4, { rx: Math.PI / 2 }, 8); l.ball(0.075, 0x5ac8ff, 0.16, 2.4, -0.24); for (const s of [-1, 1]) k.box(0.9, 0.1, 0.55, 0xff7a3a, s * 1.55, 0, -1.2, { rz: s * -0.15, ry: s * 0.3 }); k.box(0.1, 0.9, 0.6, 0xff7a3a, 0, 0.75, -2); }
    if (id === 'chomp') { k.add(new THREE.ConeGeometry(0.62, 1.15, 4), c, 0, 1.6, -0.75, { rx: -0.42, sx: 0.2 }).box(1.25, 0.1, 0.6, c, 1.55, -0.3, -0.5, { rz: -0.35, ry: 0.35 }).box(1.25, 0.1, 0.6, c, -1.55, -0.3, -0.5, { rz: 0.35, ry: -0.35 }); for (const s of [-1, 1]) { k.ball(0.26, 0xffffff, s * 0.95, 0.88, -0.02).ball(0.14, 0x1a1230, s * 1.04, 0.92, 0.17); for (let i = 0; i < 3; i++) k.box(0.03, 0.42, 0.06, dark, s * 1.29, -0.1, -1.15 - i * 0.2, { rx: 0.2 }); } for (let i = 0; i < 11; i++) { const a = Math.PI * (0.62 + (i / 10) * 0.76); k.cone(0.11, 0.26, 0xffffff, Math.sin(a) * 1.13, Math.cos(a) * 1.13, 0.68, { rz: -a + Math.PI * 0, rx: Math.PI * 0 }, 5); } for (let i = 0; i < 9; i++) { const a = -0.8 + i * 0.2; k.cone(0.1, 0.24, 0xffffff, Math.sin(a) * 1.12, Math.cos(a) * 1.12, 0.68, { rz: Math.PI - a }, 5); } }
    if (id === 'octo') { k.add(new THREE.SphereGeometry(0.85, 22, 14), c, 0, 1.1, -0.9, { sy: 1.05 }); for (const s of [-1, 1]) k.ball(0.27, 0xffffff, s * 0.4, 1.3, -0.24).ball(0.15, 0x1a1230, s * 0.43, 1.3, -0.02); for (let i = 0; i < 7; i++) l.ball(0.1, 0xfff0a0, Math.sin(i * 2.4) * 0.62, 1.55 + Math.cos(i * 1.9) * 0.3, -1.2 - (i % 3) * 0.14); k.add(new THREE.TorusGeometry(0.2, 0.035, 6, 14, Math.PI), 0x8a2a5a, 0, 1.02, -0.06, { rz: Math.PI }); }
    g.add(new THREE.Mesh(k.geo(), paint)); g.add(new THREE.Mesh(l.geo(), (this.glowM = new THREE.MeshBasicMaterial({ vertexColors: true }))));
    // the glass
    const glass = new THREE.Mesh(new THREE.SphereGeometry(1.2, 30, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xbfeeff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.3, depthWrite: false })); glass.rotation.x = Math.PI / 2; glass.position.z = 0.52; glass.scale.y = 0.95; glass.renderOrder = 3; g.add(glass);
    { const shine = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 6, 20, 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); shine.position.set(-0.05, 0.1, 1.3); shine.rotation.z = 1.9; shine.renderOrder = 4; g.add(shine); }
    // the screw, or what this one swims with
    if (id === 'octo') for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, arm = new THREE.Group(), kk = new Kit(); for (let j = 0; j < 7; j++) kk.ball(0.26 - j * 0.03, j % 2 ? 0xff6ab0 : 0xff8ac4, 0, 0, -j * 0.3); arm.add(new THREE.Mesh(kk.geo(), paint)); arm.position.set(Math.sin(a) * 0.8, Math.cos(a) * 0.8, -1.9); arm.userData.a = a; g.add(arm); this.wave.push(arm); }
    else if (id === 'chomp') { const tail = new THREE.Group(), kk = new Kit().add(new THREE.ConeGeometry(0.72, 1.5, 14), c, 0, 0, -0.55, { rx: -Math.PI / 2 }).add(new THREE.ConeGeometry(0.5, 1.2, 4), c, 0, 0.6, -1.4, { rx: -0.5, sx: 0.18 }).add(new THREE.ConeGeometry(0.42, 1, 4), c, 0, -0.5, -1.4, { rx: Math.PI + 0.5, sx: 0.18 }); tail.add(new THREE.Mesh(kk.geo(), paint)); tail.position.z = -2; g.add(tail); this.wave.push(tail); }
    else { const kk = new Kit().cone(0.24, 0.5, 0xf4f0e4, 0, 0, -0.1, { rx: -Math.PI / 2 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; kk.box(0.28, 0.72, 0.06, 0xf4f0e4, Math.sin(a) * 0.45, Math.cos(a) * 0.45, 0, { rz: -a, ry: 0.5 }); } this.prop.add(new THREE.Mesh(kk.geo(), paint)); this.prop.position.z = -2.45; g.add(this.prop); }
    // the beam of its two lamps
    const bg = new THREE.ConeGeometry(4.2, 17, 26, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 9.4), bp = bg.attributes.position, fade = new Float32Array(bp.count * 3); for (let i = 0; i < bp.count; i++) { const f = Math.max(0, 1 - bp.getZ(i) / 15); fade.set([f, f, f], i * 3); } bg.setAttribute('color', new THREE.BufferAttribute(fade, 3));
    this.beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xfff2c0, vertexColors: true, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.beam.position.set(0, -0.9, 0.7); this.beam.rotation.x = 0.1; this.beam.renderOrder = 5; g.add(this.beam);
    g.traverse((o) => { o.userData.noCollide = true; o.castShadow = (o as THREE.Mesh).isMesh && o !== glass && o !== this.beam; });
  }
  /** one step of driving; W S go and stop, A D turn, up and down are buttons */
  drive(dt: number, a: Stick, w: Water) {
    const max = a.turbo ? 27 : 11.5, f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.bumped = Math.max(0, this.bumped - dt);
    if (a.turbo || a.moveY > 0.15) { const top = a.turbo ? max : max * a.moveY; this.speed += THREE.MathUtils.clamp(top - this.speed, -10 * dt, (a.turbo ? 18 : 10) * dt); } else if (a.moveY < -0.15) this.speed = Math.max(-5, this.speed - 14 * dt); else this.speed *= Math.exp(-0.9 * dt);
    this.yaw -= a.moveX * (1.35 - Math.min(0.45, Math.abs(this.speed) * 0.016)) * dt * (this.speed < -0.5 ? -1 : 1);
    const wantV = (a.up ? 8.5 : 0) - (a.down ? 8.5 : 0); this.vy += (wantV - this.vy) * Math.min(1, dt * 2.6);
    const nx = this.pos.x + f.x * this.speed * dt, nz = this.pos.z + f.z * this.speed * dt, dir = Math.sign(this.speed) || 1, len = 2 + Math.abs(this.speed) * 0.12, fl = w.floor(nx, nz) + KEEL, ahead = w.floor(nx + f.x * dir * 2.2, nz + f.z * dir * 2.2) + KEEL;
    if (w.hit?.(this.pos, f.clone().multiplyScalar(dir), len)) { if (Math.abs(this.speed) > 5) this.bumped = 0.4; this.speed *= -0.25; } else if (Math.max(fl, ahead) > w.top + 0.3 && Math.max(fl, ahead) > Math.max(w.floor(this.pos.x, this.pos.z), w.floor(this.pos.x + f.x * dir * 2.2, this.pos.z + f.z * dir * 2.2)) + KEEL) this.speed = 0; else { this.pos.x = nx; this.pos.z = nz; }
    // it glides over the ground by itself, and never sticks its nose in
    this.pos.y += this.vy * dt; const lo = Math.max(w.floor(this.pos.x, this.pos.z) + KEEL, w.floor(this.pos.x + f.x * dir * 2.2, this.pos.z + f.z * dir * 2.2) + KEEL); if (this.pos.y < lo) { this.pos.y += Math.min(lo - this.pos.y, (6 + Math.abs(this.speed)) * dt * 1.4); if (this.pos.y < lo - 2.2) this.pos.y = lo - 2.2; this.vy = Math.max(0, this.vy); }
    if (this.pos.y > w.top) { this.pos.y += (w.top - this.pos.y) * Math.min(1, dt * 6); this.vy = Math.min(0, this.vy); } w.hold?.(this.pos);
    this.pitch += (THREE.MathUtils.clamp(-this.vy * 0.045, -0.4, 0.4) - this.pitch) * Math.min(1, dt * 4); this.roll += (a.moveX * Math.min(1, Math.abs(this.speed) / 10) * 0.28 - this.roll) * Math.min(1, dt * 4); this.sync(dt);
  }
  /** put the shape where the sub is; `bob`: it rocks at the surface */
  sync(dt: number, bob = 0) {
    this.t += dt; const t = this.t, s = Math.abs(this.speed); this.g.position.set(this.pos.x, this.pos.y + Math.sin(t * 1.4) * (0.05 + bob), this.pos.z); this.g.rotation.set(this.pitch + Math.sin(t * 1.1) * 0.015, this.yaw, this.roll + Math.sin(t * 0.9) * (0.015 + bob * 0.2), 'YXZ'); this.prop.rotation.z += dt * (2 + this.speed * 1.6) * (this.driven ? 1 : 0.15);
    this.wave.forEach((m, i) => { if (this.id === 'octo') { const k = Math.sin(t * (2 + s * 0.25) - 0.5 * i); m.rotation.set(-Math.cos(m.userData.a) * k * 0.3, Math.sin(m.userData.a) * k * 0.3, 0); } else m.rotation.y = Math.sin(t * (2 + s * 0.5)) * (0.18 + s * 0.012); });
    this.g.updateMatrixWorld(true);
  }
  seat(out: THREE.Vector3) { return out.copy(SEAT).applyMatrix4(this.g.matrixWorld); }
  /** behind it: where its bubbles come out */
  tail(out: THREE.Vector3) { return out.set(0, 0, -2.6).applyMatrix4(this.g.matrixWorld); }
}
