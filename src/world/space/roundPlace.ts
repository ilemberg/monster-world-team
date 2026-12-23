// A little planet to land on: the ship comes down on its round ground, the child hops out and
// can run all the way round. What there is to do is in the planets' own files (mars.ts, pluto.ts).
import * as THREE from 'three';
import type { Usable } from '../interiors';
import type { Shot } from '../../fx/rocket';
import type { Place, Sky, Stay } from './kit';
import { SUN, groundMat, roundLump } from './balls';
import { RoundWalk, type Body, type Bump } from './round';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ez = (u: number) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
/** something to press E at; `p` counted from the middle of the planet */
export interface Use { p: THREE.Vector3; reach: number; name?: string; verb(): string; go(): void; up?: number }
/** somebody who walks about on the round ground */
export interface Mover { n: THREE.Vector3; f: THREE.Vector3; g: THREE.Object3D; turn: number; lift: number }

export abstract class RoundPlace implements Place, Stay {
  readonly g = new THREE.Group(); readonly walk: RoundWalk; readonly uses: Use[] = []; readonly pad = V(); readonly padN = V(); phase: 'down' | 'walk' | 'up' = 'walk'; pt = 0; inShip = false; private q0 = new THREE.Quaternion(); private p0 = V(); private q1 = new THREE.Quaternion(); private side = V(); private usable: Usable; private pick: Use | null = null; dt = 0.016; /** a film of its own, or something else that holds the camera */ film: (() => Shot) | null = null;
  abstract id: string; abstract name: string; abstract icon: string; abstract color: number; verb = 'Land'; how: string | null = 'round';
  constructor(protected k: Sky, readonly at: THREE.Vector3, readonly r: number, bodies: Body[], protected bumps: Bump[], pad: THREE.Vector3) {
    this.g.position.copy(at); k.root.add(this.g); this.walk = new RoundWalk(bodies, bumps); this.padN.copy(pad).normalize(); this.pad.copy(this.walk.spot(0, this.padN)); this.side.crossVectors(this.padN, V(0, 1, 0)).normalize(); if (this.side.lengthSq() < 0.1) this.side.set(1, 0, 0); this.q1.copy(RoundWalk.stand(this.padN, this.side.clone().multiplyScalar(0.8).add(V(0, 0.5, 0))));
    this.usable = { p: V(), reach: 99, verb: () => this.pick?.verb() ?? '', use: () => this.pick?.go() }; this.uses.push({ p: this.pad.clone(), reach: 6.0, up: 5.6, name: 'spaceship', verb: () => 'Fly on', go: () => this.leave() }); bumps.push({ p: this.pad.clone(), r: 2.6, h: 5 });
  }
  /** a place of the planet in the root's space, and in the world */ L(p: THREE.Vector3) { return p.clone().add(this.at); } W(p: THREE.Vector3, up = 0) { const w = this.k.W(this.at).add(p); return up ? w.addScaledVector(p.clone().normalize(), up) : w; }
  get kid() { return this.k.T.player; }
  // ---------- arriving and leaving ----------
  land() { const { k } = this; k.stay = this; this.phase = 'down'; this.pt = 0; this.inShip = true; this.q0.copy(k.ship.g.quaternion); this.p0.copy(k.ship.g.position); this.arrive(); }
  /** the words when the ship comes down */ protected abstract arrive(): void;
  /** every frame while the child is on the planet */ protected abstract live(dt: number): void;
  /** things that go on even when nobody is there */ protected idle(_dt: number) {}
  leave() { if (this.phase !== 'walk') return; const { k } = this; k.T.player.carry = null; k.T.player.orient = null; k.T.player.act = null; this.film = null; this.gone(); this.phase = 'up'; this.pt = 0; this.inShip = true; }
  /** put away what the child was doing */ protected gone() {}
  off() { this.leave(); }
  step(dt: number) {
    const { k } = this, s = k.ship; this.dt = dt; this.pt += dt; const top = this.L(this.pad).addScaledVector(this.padN, 16);
    if (this.phase === 'down') {
      const u = this.pt / 3.1, a = ez(u / 0.62), b = ez((u - 0.45) / 0.55); s.g.position.lerpVectors(this.p0, top, a).lerp(this.L(this.pad), b); s.g.quaternion.slerpQuaternions(this.q0, this.q1, ez(u / 0.8)); s.fold(1 - ez((u - 0.3) / 0.4)); s.burn(0.5 + 0.9 * Math.min(1, u * 1.4) * (1 - ez((u - 0.9) / 0.1))); if (u > 0.62 && u < 1.05) this.dust(dt); this.light(this.L(this.pad), this.padN);
      if (u >= 1.12) { this.phase = 'walk'; this.inShip = false; s.burn(0); k.T.player.seat = null; const side = this.pad.clone().addScaledVector(this.side, -1).addScaledVector(V().crossVectors(this.side, this.padN), 6.6); this.walk.put(0, side, this.side.clone()); this.walk.toss(5); k.T.cam.kick(0.04, 0.2); this.out(); } return;
    }
    if (this.phase === 'up') { const u = this.pt / 2.3; s.g.position.copy(this.L(this.pad)).addScaledVector(this.padN, 44 * u * u); s.g.quaternion.copy(this.q1); s.fold(ez((u - 0.2) / 0.5)); s.burn(1.3); if (u < 0.5) this.dust(dt); this.light(s.g.position, this.padN); if (u >= 1) { k.stay = null; this.inShip = false; k.takeOff(this); } return; }
    const h = k.busy ? { ...k.hands, x: 0, y: 0, tap: false, hold: false, run: false, fire: false } : k.hands; if (!this.film) this.move(dt, h); if (this.walk.thud > 6) k.T.sp.burst(this.W(this.walk.p), 10, [0xffffff, this.color], 3, 0.16, -2); this.live(dt); this.light(this.L(this.walk.p), this.walk.n); if (this.phase === 'walk') this.show();
  }
  /** just out of the ship */ protected out() {}
  /** walking; a ride does something else */ protected move(dt: number, h: Sky['hands']) { this.walk.step(dt, h); }
  /** draw the child */ protected show() { this.walk.carry(this.kid, this.k.W(this.at)); }
  private dust(dt: number) { if (Math.random() < dt * 60) { const a = Math.random() * 6.28, d = V().addScaledVector(this.side, Math.cos(a)).addScaledVector(V().crossVectors(this.side, this.padN), Math.sin(a)); this.k.T.sp.burst(this.W(this.pad.clone().addScaledVector(d, 3 + Math.random() * 4), 0.3), 3, [0xffffff, this.color, this.color], 5, 0.3, 1); } }
  /** it is always bright where the child is */ private light(p: THREE.Vector3, n: THREE.Vector3) { const { sun } = this.k; sun.target.position.copy(this.k.W(p)); sun.position.copy(sun.target.position).addScaledVector(V().addScaledVector(n, 0.95).addScaledVector(SUN, 0.75).addScaledVector(this.side, 0.35).normalize(), 60); }
  use(): Usable | null { if (this.phase !== 'walk' || this.film || this.k.busy) return null; let b: Use | null = null, bd = 1e9; for (const u of this.uses) { const d = u.p.distanceTo(this.walk.p); if (d < u.reach && d < bd && u.verb()) { b = u; bd = d; } } this.pick = b; if (!b) return null; this.usable.p.copy(this.W(b.p, b.up ?? 2.2)); this.usable.name = b.name; return this.usable; }
  shot(dt: number): Shot | null {
    if (this.phase === 'walk') return this.film?.() ?? this.walk.shot(this.k.W(this.at), dt, this.zoom, this.tall);
    const s = this.k.ship.g.position, c = V().crossVectors(this.side, this.padN), e = this.L(this.pad).addScaledVector(this.padN, 13).addScaledVector(c, 27).addScaledVector(this.side, 12); return { eye: this.k.W(e), at: this.k.W(s.clone().lerp(this.L(this.pad), 0.5).addScaledVector(this.padN, 1)), up: this.padN.clone(), fov: 62, shake: 0.03 };
  }
  zoom = 1; tall = 1;
  update(dt: number, eye: THREE.Vector3) { const d = eye.distanceTo(this.at); this.g.visible = d < 1500; if (d < 200) this.idle(dt); }
  // ---------- helpers for those who build a planet ----------
  /** a round ground with hills, coloured by `paint` */
  protected ground(b: Body, detail: number, paint: (d: THREE.Vector3, hill: number, c: THREE.Color) => void, rough = 0.95, grain = 1) { const geo = roundLump(detail), p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), d = V(); for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const h = b.hill?.(d) ?? 0; paint(d, h, c); col.set([c.r, c.g, c.b], i * 3); d.multiplyScalar(b.r + h); p.setXYZ(i, d.x, d.y, d.z); } geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, groundMat(rough, grain)); m.position.copy(b.a); m.receiveShadow = true; this.g.add(m); return m; }
  /** stand something up on the ground in this direction */
  protected stand(o: THREE.Object3D, dir: THREE.Vector3, look = V(0.2, 1, 0.3), lift = 0, body = 0) { const p = this.walk.spot(body, dir, lift); o.position.copy(p); const n = V(); this.walk.probe(body, p, n); o.quaternion.copy(RoundWalk.stand(n, look)); this.g.add(o); return p; }
  /** walk on: `v` metres a second along f, turning by itself; `away` = from here, `to` = there */
  protected roam(m: Mover, v: number, dt: number, to: THREE.Vector3 | null = null, sign = 1, body = 0) { const b = this.walk.bodies[body]; if (to) { const w = to.clone().sub(b.a).normalize().sub(m.n).multiplyScalar(sign); w.addScaledVector(m.n, -w.dot(m.n)); if (w.lengthSq() > 1e-6) m.f.lerp(w.normalize(), Math.min(1, dt * 3)); } else if (m.turn) m.f.applyAxisAngle(m.n, m.turn * dt); m.f.addScaledVector(m.n, -m.f.dot(m.n)).normalize(); const ax = V().crossVectors(m.n, m.f), a = (v * dt) / b.r; m.n.applyAxisAngle(ax, a); m.f.applyAxisAngle(ax, a); m.g.position.copy(this.walk.spot(body, m.n, m.lift)); m.g.quaternion.copy(RoundWalk.stand(m.n, m.f)); }
}
