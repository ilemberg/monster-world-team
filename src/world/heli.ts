// Helicopters: two at the airport and one on the big yacht. They go straight up, stand still in
// the air, fly any way you like and land on anything: a roof, a mountain, the yacht's deck, the sea.
// Landing is easy on purpose: a ring on the ground shows where it comes down. E (or going down until
// it is low) makes it stop, look for a flat place right there and set itself down; the stick moves the
// ring, up breaks it off. On water big yellow floats come out.
import * as THREE from 'three';
import { Kit } from './kit';
import { made, glassM, lightM, rod, eye, INK, STEEL, CREAM, GOLD, SEAT } from './planeModel';
import type { Usable } from './interiors';
import type { Actions } from '../engine/input';
import type { R } from '../engine/physics';

type World = InstanceType<R['World']>;
/** Something a helicopter can stand on that moves (the big yacht). */
export interface Deck { g: THREE.Object3D; yaw: number }
export interface Heli {
  name: string; g: THREE.Group; rotor: THREE.Object3D; tail: THREE.Object3D; blur: THREE.Mesh; seat: THREE.Vector3;
  home: THREE.Vector3; homeYaw: number; /** its home is on this deck */ homeOn: Deck | null;
  flying: boolean; /** how fast the rotor turns, 0..1 */ spin: number;
  /** standing on something that moves: where, in its own space */
  on: { deck: Deck; at: THREE.Vector3; yaw: number } | null;
  /** swim rings that come out on water, 0..1 */ floats: THREE.Object3D; float: number; wet: boolean;
  body: InstanceType<R['RigidBody']>; tilt: number; bank: number; awayT: number;
}
/** The state while the child flies one (the same record the planes use). */
export interface HeliFlight { pos: THREE.Vector3; yaw: number; pitch: number; speed: number; vy: number; landing: boolean; /** which hands were still busy when the landing began (they do not call it off), and how long it takes */ busy?: { up: boolean; stick: boolean; t: number } | null }
export interface HeliEnv {
  /** how far to something solid */
  ahead: (from: THREE.Vector3, dir: THREE.Vector3, len: number) => number | null;
  /** the ground (or a roof, or a deck) under a point, and whether it is open water */
  below: (x: number, y: number, z: number) => { y: number; wet: boolean };
}

function model(color: number, trim: number, stripes = false) {
  const g = new THREE.Group(), k = new Kit(), gl = new Kit(), L = new Kit();
  // the cabin: an egg cut open at the front for the glass bubble
  k.add(new THREE.SphereGeometry(1.45, 30, 20, 0, Math.PI * 2, 0, Math.PI).scale(1, 1, 1.2), color, 0, 1.95, -0.5);
  k.ball(1.4, color, 0, 1.45, 0.45, { sy: 0.55, sz: 1.35 }).ball(1.18, CREAM, 0, 1.2, 0.35, { sy: 0.5, sz: 1.35 });
  if (stripes) for (const z of [-1.55, -0.95]) k.add(new THREE.TorusGeometry(z < -1.2 ? 1.02 : 1.38, 0.13, 8, 32), INK, 0, 1.95, z);
  gl.add(new THREE.SphereGeometry(1.4, 26, 18, 0, Math.PI, 0.1, Math.PI * 0.72).scale(1, 1, 1.35), 0xffffff, 0, 1.95, 0.35);
  k.add(new THREE.TorusGeometry(1.4, 0.07, 8, 34, Math.PI), trim, 0, 1.95, 0.42).box(0.07, 0.07, 1.8, trim, 0, 3.3, 0.9, { rx: 0.52 });
  // the tail: a tapering boom, a fin, little wings
  k.cyl(0.5, 0.16, 4.8, color, 0, 2.45, -4.0, { rx: -Math.PI / 2 - 0.09 }, 14).box(0.16, 1.7, 0.9, trim, 0, 3.35, -6.3, { rx: -0.35 }).box(2.0, 0.1, 0.55, trim, 0, 2.72, -5.4);
  if (stripes) for (const z of [-3.2, -4.3, -5.3]) k.cyl(0.47 + z * 0.055 + 0.12, 0.43 + z * 0.055 + 0.12, 0.4, INK, 0, 2.45 - (z + 4) * 0.09, z, { rx: -Math.PI / 2 }, 14);
  // skids to stand on
  for (const s of [-1, 1]) { rod(k, STEEL, [s * 1.25, 0.1, -1.9], [s * 1.25, 0.1, 1.9], 0.09); rod(k, STEEL, [s * 1.25, 0.1, 1.9], [s * 1.2, 0.42, 2.3], 0.09); for (const z of [-1.0, 1.0]) rod(k, STEEL, [s * 1.25, 0.1, z], [s * 0.75, 1.0, z * 0.85], 0.07); k.box(0.42, 0.06, 1.2, STEEL, s * 1.32, 0.5, 0.35); }
  // the engine on the roof and the mast
  k.cyl(0.55, 0.7, 0.6, trim, 0, 3.4, -0.65, {}, 16).cyl(0.2, 0.26, 0.6, STEEL, 0, 3.85, -0.65, {}, 12); for (const s of [-1, 1]) k.cyl(0.17, 0.2, 0.9, INK, s * 0.62, 3.2, -1.35, { rx: Math.PI / 2 - 0.2 }, 12);
  // a friendly face: frog eyes on top and a wide smile under the glass
  for (const s of [-1, 1]) { k.ball(0.46, color, s * 0.72, 3.18, 0.62); eye(k, s * 0.74, 3.24, 0.8, 0.4); }
  for (let i = 0; i <= 20; i++) { const q = (i / 20) * Math.PI, x = Math.cos(q) * 0.82, y = 1.42 - Math.sin(q) * 0.34, z = 0.45 + 1.89 * Math.sqrt(Math.max(0, 1 - (x / 1.4) ** 2 - ((y - 1.45) / 0.77) ** 2)); k.ball(0.075, INK, x, y, z, { sz: 0.5 }); } for (const s of [-1, 1]) k.ball(0.17, 0xff8fb0, s * 0.95, 1.45, 1.95, { sz: 0.4 });
  // inside: a seat, a stick, a dashboard with dials
  k.box(0.9, 0.18, 0.8, SEAT, 0, 1.22, 0.25).box(0.9, 1.1, 0.18, SEAT, 0, 1.75, -0.2, { rx: -0.12 }).box(1.3, 0.4, 0.35, INK, 0, 1.45, 1.3, { rx: -0.35 }).cyl(0.04, 0.04, 0.6, STEEL, 0, 1.5, 0.95, { rx: 0.2 }, 8).ball(0.09, 0xff4d5e, 0, 1.82, 1.02);
  for (const [x, c] of [[-0.4, 0x5ce1ff], [-0.14, 0x9be15d], [0.14, 0xffc928], [0.4, 0xff7ab8]] as const) L.cyl(0.09, 0.09, 0.03, c, x, 1.6, 1.12, { rx: Math.PI / 2 - 0.35 }, 14);
  L.ball(0.12, 0xff3b4e, 1.4, 1.9, -0.9).ball(0.12, 0x3bff7a, -1.4, 1.9, -0.9).ball(0.1, 0xffffff, 0, 4.15, -6.65).ball(0.2, 0xfff2c8, 0, 0.85, 1.6);
  made(k, g); made(L, g, lightM); const G = made(gl, g, glassM); G.castShadow = G.receiveShadow = false;
  // the rotors
  const rotor = new THREE.Group(), rk = new Kit(); rotor.position.set(0, 4.2, -0.65); g.add(rotor);
  rk.cyl(0.32, 0.38, 0.26, GOLD, 0, 0, 0, {}, 14).ball(0.24, trim, 0, 0.2, 0);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); rk.box(4.5, 0.06, 0.36, INK, c * 2.5, 0, -s * 2.5, { ry: a, rx: 0.08 }).box(0.6, 0.075, 0.38, trim, c * 4.5, 0, -s * 4.5, { ry: a, rx: 0.08 }); }
  made(rk, rotor);
  const blur = new THREE.Mesh(new THREE.RingGeometry(0.4, 4.85, 48, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xdfe6f2, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); blur.position.copy(rotor.position); blur.visible = false; g.add(blur);
  const tail = new THREE.Group(), tk = new Kit(); tail.position.set(0.24, 3.55, -6.5); g.add(tail); for (let i = 0; i < 3; i++) tk.box(0.05, 1.5, 0.2, INK, 0, 0, 0, { rx: (i / 3) * Math.PI }); tk.cyl(0.1, 0.1, 0.16, GOLD, 0, 0, 0, { rz: Math.PI / 2 }, 10); made(tk, tail);
  const floats = new THREE.Group(), fk = new Kit(); g.add(floats); for (const s of [-1, 1]) { fk.add(new THREE.CapsuleGeometry(0.46, 3.4, 8, 18).rotateX(Math.PI / 2), GOLD, s * 1.3, 0.12, 0); for (const z of [-1.1, 0, 1.1]) fk.add(new THREE.TorusGeometry(0.47, 0.05, 6, 20), INK, s * 1.3, 0.12, z); } made(fk, floats); floats.visible = false;
  return { g, rotor, tail, blur, floats, seat: new THREE.Vector3(0, 1.62, 0.25) };
}

const SPOTS: [string, number, number, number, number, number][] = [['Froggy', 0x4fd07a, 0xffe14d, 330, -262, Math.PI / 2], ['Bumble', 0xffc928, 0xff7a3d, 330, -284, Math.PI / 2]];

export class Helis {
  readonly group = new THREE.Group();
  readonly list: Heli[] = [];
  private u: Usable = { p: new THREE.Vector3(), reach: 4.6, verb: () => 'Fly', use: () => {} };
  onFly: (h: Heli) => void = () => {};
  /** the ring on the ground under a flying helicopter, and the line of light down to it */
  private mark = new THREE.Group(); private ring: THREE.Mesh; private beam: THREE.Mesh; private markT = 0;
  /** where it is going to stand; `vx`, `vz` how it slides there */
  spot: { x: number; y: number; z: number; wet: boolean; vx: number; vz: number; moved: boolean } | null = null;

  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, ground: number) {
    this.group.name = 'helis'; scene.add(this.group);
    const pads = new Kit();
    for (const [name, c, t, x, z, yaw] of SPOTS) {
      this.add(name, c, t, new THREE.Vector3(x, ground + 0.06, z), yaw, null, name === 'Bumble');
      pads.cyl(7, 7, 0.05, 0x3c4356, x, ground + 0.03, z, {}, 40).add(new THREE.RingGeometry(6.1, 6.6, 48).rotateX(-Math.PI / 2), 0xffc928, x, ground + 0.065, z);
      for (const s of [-1, 1]) pads.box(0.55, 0.02, 4.4, 0xaab2c0, x + s * 1.4, ground + 0.06, z); pads.box(2.4, 0.02, 0.55, 0xaab2c0, x, ground + 0.06, z);
    }
    const ink = () => new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false, fog: false }), hk = new Kit(true).add(new THREE.RingGeometry(2.7, 3.25, 48).rotateX(-Math.PI / 2), 0xffffff, 0, 0, 0).add(new THREE.PlaneGeometry(0.45, 2.6).rotateX(-Math.PI / 2), 0xffffff, -0.8, 0, 0).add(new THREE.PlaneGeometry(0.45, 2.6).rotateX(-Math.PI / 2), 0xffffff, 0.8, 0, 0).add(new THREE.PlaneGeometry(1.2, 0.45).rotateX(-Math.PI / 2), 0xffffff, 0, 0, 0);
    this.ring = new THREE.Mesh(hk.geo(), ink()); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 8, 1, true).translate(0, 0.5, 0), ink()); (this.beam.material as THREE.MeshBasicMaterial).opacity = 0.35; this.ring.renderOrder = this.beam.renderOrder = 6; this.mark.add(this.ring, this.beam); this.mark.visible = false; this.mark.userData.noCollide = true; this.group.add(this.mark);
    const m = pads.mesh(this.group, { roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.castShadow = false;
  }
  add(name: string, color: number, trim: number, home: THREE.Vector3, homeYaw: number, homeOn: Deck | null = null, stripes = false) {
    const b = this.world.createRigidBody(this.RAPIER.RigidBodyDesc.fixed()); this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(1.2, 1.5, 1.7).setTranslation(0, 1.6, -0.1), b); this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(0.3, 0.5, 2.2).setTranslation(0, 2.5, -4.1), b);
    const h: Heli = { ...model(color, trim, stripes), name, home, homeYaw, homeOn, flying: false, spin: 0, on: null, body: b, tilt: 0, bank: 0, awayT: 0, float: 0, wet: false };
    this.group.add(h.g); this.list.push(h); this.goHome(h); return h;
  }
  goHome(h: Heli) { if (h.homeOn) h.on = { deck: h.homeOn, at: h.home.clone(), yaw: h.homeYaw }; else { h.on = null; h.g.position.copy(h.home); h.g.rotation.set(0, h.homeYaw, 0); } h.flying = false; h.awayT = 0; h.wet = false; this.stand(h); }
  /** Solid where it stands; not while it flies, and not on a deck that sails along. */
  private stand(h: Heli) {
    if (h.on) { const d = h.on, c = Math.cos(d.deck.yaw), s = Math.sin(d.deck.yaw), p = d.deck.g.position; h.g.position.set(p.x + d.at.x * c + d.at.z * s, p.y + d.at.y, p.z - d.at.x * s + d.at.z * c); h.g.rotation.set(0, d.deck.yaw + d.yaw, 0); }
    h.body.setTranslation(h.g.position, false); const a = h.g.rotation.y / 2; h.body.setRotation({ x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }, false); h.body.setEnabled(!h.flying);
  }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    let b: { u: Usable; d: number } | null = null;
    for (const h of this.list) { if (h.flying || Math.abs(h.g.position.y - p.y) > 2.5) continue; const d = Math.hypot(h.g.position.x - p.x, h.g.position.z - p.z) - 1.2; if (d > this.u.reach || (b && d > b.d)) continue; this.u.p.copy(h.g.position).add(new THREE.Vector3(0, 4.9, 0)); this.u.name = h.name; this.u.use = () => this.onFly(h); b = { u: this.u, d }; }
    return b;
  }
  takeOff(h: Heli) { this.spot = null; h.wet = false; h.flying = true; h.on = null; h.body.setEnabled(false); h.awayT = 0; }
  /** Down on the ground (or on a deck). */
  land(h: Heli, deck: Deck | null) {
    h.flying = false; h.tilt = h.bank = 0; h.g.rotation.set(0, h.g.rotation.y, 0);
    if (deck) { const p = deck.g.position, dx = h.g.position.x - p.x, dz = h.g.position.z - p.z, c = Math.cos(deck.yaw), s = Math.sin(deck.yaw); h.on = { deck, at: new THREE.Vector3(dx * c - dz * s, h.g.position.y - p.y, dx * s + dz * c), yaw: h.g.rotation.y - deck.yaw }; } else h.on = null;
    this.stand(h);
  }
  seatAt(h: Heli, out = new THREE.Vector3()) { h.g.updateMatrixWorld(true); return out.copy(h.seat).applyMatrix4(h.g.matrixWorld); }

  /** A good place to stand close to (x, z): flat, nothing high around it, dry if there is dry ground near; a helipad close by is best. */
  private place(x: number, y: number, z: number, env: HeliEnv, far: number) {
    for (const h of this.list) { if (h.homeOn || h.flying) continue; const d = Math.hypot(h.home.x - x, h.home.z - z); if (d < 16 && !this.list.some((o) => o !== h && !o.flying && Math.hypot(o.g.position.x - h.home.x, o.g.position.z - h.home.z) < 8)) return { x: h.home.x, y: env.below(h.home.x, y, h.home.z).y, z: h.home.z, wet: false }; }
    let best = { x, y: 0, z, wet: false }, bs = Infinity;
    const look = (px: number, pz: number, d: number) => {
      const c = env.below(px, y, pz); let s = d * 0.5 + (c.wet ? 40 : 0); if (s >= bs) return;
      if (!c.wet) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + (i % 2) * 0.2, out = i % 2 === 0, r = out ? 3.8 : 1.7, q = env.below(px + Math.sin(a) * r, y, pz + Math.cos(a) * r), up = q.y - c.y; s += out ? Math.max(0, up - 0.9) * 9 : Math.max(0, Math.abs(up) - 0.25) * 12; if (s >= bs) return; }
      for (const o of this.list) if (!o.flying && Math.hypot(o.g.position.x - px, o.g.position.z - pz) < 8) s += 60;
      if (s < bs) { bs = s; best = { x: px, y: c.y, z: pz, wet: c.wet }; }
    };
    look(x, z, 0); for (let r = 2.5; r <= far && bs > r * 0.5; r += r < 12 ? 2.5 : 5) { const n = Math.max(6, Math.round(r * 1.1)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r; look(x + Math.sin(a) * r, z + Math.cos(a) * r, r); } }
    return best;
  }
  /** One step in the air. Space goes up, Shift down, the stick flies and turns; let go of everything and it stops and just hangs there. True once it is down. */
  fly(h: Heli, f: HeliFlight, dt: number, a: Actions, env: HeliEnv): boolean {
    const gd = env.below(f.pos.x, f.pos.y + 1, f.pos.z), high = f.pos.y - gd.y, cl = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
    // going down until it is low: it lands by itself; going up breaks a landing off
    if (!f.landing && a.boost && !a.hold && high < 6 && f.vy < 0) f.landing = true; if (!f.landing) f.busy = null; else { const b = f.busy ??= { up: a.hold, stick: Math.hypot(a.moveX, a.moveY) > 0.25, t: 0 }; b.t += dt; if (!a.hold) b.up = false; if (Math.hypot(a.moveX, a.moveY) < 0.2) b.stick = false; if (b.t > 7) b.stick = true; } if (f.landing && a.hold && !f.busy?.up) { f.landing = false; f.vy = Math.max(f.vy, 3); } if (!f.landing) this.spot = null;
    let fx = Math.sin(f.yaw), fz = Math.cos(f.yaw), touch = false;
    if (f.landing) {
      if (!this.spot) { const go = cl(f.speed * 0.4, -8, 16); this.spot = { ...this.place(f.pos.x + fx * go, f.pos.y + 1, f.pos.z + fz * go, env, gd.wet ? 26 : 13), vx: fx * f.speed, vz: fz * f.speed, moved: false }; }
      const s = this.spot;
      if (Math.hypot(a.moveX, a.moveY) > 0.25 && !f.busy?.stick) { s.x += (fx * a.moveY - fz * a.moveX) * 10 * dt; s.z += (fz * a.moveY + fx * a.moveX) * 10 * dt; const q = env.below(s.x, f.pos.y + 1, s.z); s.y = q.y; s.wet = q.wet; s.moved = true; }
      else if (s.moved) { Object.assign(s, this.place(s.x, f.pos.y + 1, s.z, env, s.wet ? 26 : 8)); s.moved = false; }
      const dx = s.x - f.pos.x, dz = s.z - f.pos.z, d = Math.hypot(dx, dz), v = Math.min(15, d * 1.7), k = Math.min(1, dt * 3.2); s.vx += (dx / (d || 1) * v - s.vx) * k; s.vz += (dz / (d || 1) * v - s.vz) * k; f.pos.x += s.vx * dt; f.pos.z += s.vz * dt;
      const base = s.y + (s.wet ? 0.28 : 0), left = f.pos.y - base, wait = d > 2.2 ? Math.max(5, gd.y - base + 4) : 0, vy = left < wait ? (wait - left) * 2 : -Math.min(17, 1.5 + (left - wait) * 1.05); f.vy += (vy - f.vy) * Math.min(1, dt * 4); f.pos.y += f.vy * dt; f.speed = s.vx * fx + s.vz * fz; h.wet = s.wet && left < 14;
      if (f.pos.y <= base + 0.06 && d < 1.2) { f.pos.y = base; touch = true; } else f.pos.y = Math.max(f.pos.y, base);
    } else {
      const slow = a.boost ? cl((high - 6) / 40, 0, 1) : 1, fast = 13 + 27 * slow, want = a.moveY > 0 ? a.moveY * fast : a.moveY * 16;
      f.speed += (want - f.speed) * Math.min(1, dt * (Math.abs(want) > Math.abs(f.speed) && want * f.speed >= 0 ? 0.95 : 2.3)); f.yaw -= a.moveX * 1.5 * dt; fx = Math.sin(f.yaw); fz = Math.cos(f.yaw);
      let vy = a.hold ? 15 : a.boost ? -Math.min(15, 3 + high * 0.6) : 0;
      // a wall or a mountain ahead: up and over it
      const s = Math.sign(f.speed) || 1, look = Math.abs(f.speed) * 1.1 + 6, hit = env.ahead(new THREE.Vector3(f.pos.x, f.pos.y + 1.2, f.pos.z), new THREE.Vector3(fx * s, 0, fz * s), look);
      if (hit != null) { vy = Math.max(vy, 17); if (hit < 9) f.speed *= Math.exp(-dt * 7); }
      if (high < 3 && vy <= 0 && !a.boost) vy = Math.max(vy, (3 - high) * 3);
      f.vy += (vy - f.vy) * Math.min(1, dt * 2.6); f.pos.x += fx * f.speed * dt; f.pos.z += fz * f.speed * dt; f.pos.y = Math.min(420, f.pos.y + f.vy * dt); if (f.pos.y < gd.y + 0.02) f.pos.y = gd.y + 0.02; h.wet = false;
    }
    f.pos.x = Math.max(-2400, Math.min(2400, f.pos.x)); f.pos.z = Math.max(-2200, Math.min(2200, f.pos.z));
    if (touch) { h.g.position.copy(f.pos); h.g.rotation.set(0, f.yaw, 0); this.spot = null; f.speed = 0; this.mark.visible = false; return true; }
    h.tilt += (f.speed / 40 * 0.3 - h.tilt) * Math.min(1, dt * 3.5); h.bank += ((f.landing ? 0 : a.moveX * 0.12 + a.moveX * Math.min(1, Math.abs(f.speed) / 25) * 0.26) - h.bank) * Math.min(1, dt * 3.5); f.pitch = h.tilt;
    const t = performance.now() / 1000; h.g.position.copy(f.pos); h.g.position.y += Math.sin(t * 1.9) * 0.08; h.g.rotation.set(h.tilt, f.yaw, -h.bank, 'YXZ');
    // the ring: where it would come down now, or where it is going to stand
    { const s = this.spot, go = f.speed * 0.4, q = s ?? { ...(Math.abs(go) > 1 ? env.below(f.pos.x + fx * go, f.pos.y + 1, f.pos.z + fz * go) : gd), x: f.pos.x + fx * go, z: f.pos.z + fz * go }, up = f.pos.y - q.y; this.mark.visible = up > 1.2; this.markT = 0.2; const p = this.mark.position; p.set(q.x, q.y + 0.15, q.z); this.ring.rotation.y = f.yaw; this.ring.scale.setScalar((1 + Math.min(1.6, Math.max(0, up - 12) / 60)) * (s ? 1 + Math.sin(t * 9) * 0.06 : 1)); const c = q.wet ? 0x5cc8ff : s ? 0x4fe06a : 0xffd23f; for (const m of [this.ring, this.beam]) (m.material as THREE.MeshBasicMaterial).color.setHex(c); this.beam.position.set(0, 0, 0); const D = new THREE.Vector3(f.pos.x - p.x, f.pos.y + 0.4 - p.y, f.pos.z - p.z), L = D.length() || 1; this.beam.scale.set(1, L, 1); this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.multiplyScalar(1 / L)); }
    return false;
  }

  update(dt: number, eye: THREE.Vector3) {
    this.markT -= dt; if (this.markT <= 0) this.mark.visible = false;
    for (const h of this.list) {
      const far = h.g.position.distanceTo(eye); h.float += ((h.wet ? 1 : 0) - h.float) * Math.min(1, dt * 5); h.floats.visible = h.float > 0.02; if (h.floats.visible) h.floats.scale.setScalar(h.float);
      h.spin += ((h.flying ? 1 : 0) - h.spin) * Math.min(1, dt * (h.flying ? 1.6 : 0.55)); if (h.spin < 0.004) h.spin = 0;
      if (h.on) this.stand(h);
      // left somewhere far away: after a while it flies home by itself
      if (!h.flying) { const hp = h.homeOn ? h.homeOn.g.position : h.home; if (h.g.position.distanceTo(hp) > (h.homeOn ? 45 : 6) && far > 260) { h.awayT += dt; if (h.awayT > 60) this.goHome(h); } else h.awayT = 0; }
      if (!h.spin || far > 420) continue;
      h.rotor.rotation.y += dt * h.spin * 27; h.tail.rotation.x += dt * h.spin * 34; h.blur.visible = h.spin > 0.5; (h.blur.material as THREE.MeshBasicMaterial).opacity = (h.spin - 0.45) * 0.3;
    }
  }
}
