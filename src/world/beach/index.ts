// The beach front: the boardwalk with its lamps, five beach houses, the octopus hotel with its pool
// garden and the sleepy shell hotel. This puts them in place and carries the child on whatever
// holds them here (the wild surfboard, a hammock, a donut in the pool, the tentacle slide).
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { SMALL } from '../../engine/cull';
import { HOW } from '../../ui/hud';
import { Kit } from '../kit';
import type { Usable } from '../interiors';
import type { Glow } from '../nightGlow';
import { Riders, shine } from '../park/ride';
import { V, PI, WHITE, type BeachTools, type Film, type House } from './house';
import { surfShack, flipHouse, castleHouse, jellyHouse, myHouse, type Stage } from './houses';
import { Hotel } from './hotel';
import { WALK } from './plan';

type World = InstanceType<R['World']>;
Object.assign(HOW, {
  surf: ['Lean with A and D to stay on, E to hop off', 'Lean with the stick to stay on, □ to hop off'],
  donut: ['W floats faster, A and D turn, E hops off', 'Stick up floats faster, left and right turn, □ hops off'],
} as Record<string, [string, string]>);
export interface SeasideTools extends BeachTools { /** black screen, sleep until it is dark (or light) again */ sleep(): void }
export class Seaside {
  readonly group = new THREE.Group(); readonly houses: House[]; readonly hotel: Hotel; readonly S: Stage; readonly riders: Riders; hands: { x: number; y: number; push: boolean; fire?: boolean } = { x: 0, y: 0, push: false }; private bulbs: [number, number, number, number][] = [];
  private offU: Usable = { p: V(), reach: 9, verb: () => this.S.hold?.verb ?? '', use: () => this.bail() }; readonly parts: { surf: House; flip: House; castle: ReturnType<typeof castleHouse>; jelly: House; mine: ReturnType<typeof myHouse> };
  constructor(scene: THREE.Object3D, RAPIER: R, world: World, readonly T: SeasideTools) {
    scene.add(this.group); this.group.name = 'seaside'; this.riders = new Riders(this.group, 20); for (const o of this.group.children) { o.userData.noCollide = true; o.layers.set(SMALL); }
    this.S = { RAPIER, world, T, riders: this.riders, hold: null, flip: false, flipK: 0, push: false, sleep: () => T.sleep() }; const S = this.S;
    this.parts = { surf: surfShack(S), flip: flipHouse(S), castle: castleHouse(S, this.group), jelly: jellyHouse(S), mine: myHouse(S) }; this.houses = Object.values(this.parts); for (const h of this.houses) h.finish(this.group);
    this.hotel = new Hotel(S); this.group.add(this.hotel.g); this.bulbs.push(...this.hotel.bulbs); this.walk(RAPIER, world);
  }
  /** planks along the whole beach front, lamps, benches */
  private walk(RAPIER: R, world: World) {
    const k = new Kit(), { x0, x1, z0, z1, y } = WALK, w = z1 - z0; for (let i = 0; i < Math.round((x1 - x0) / 0.72); i++) k.box(0.68, 0.16, w, [0xc79a6a, 0xbb8d5d, 0xd0a476][i % 3], x0 + (i + 0.5) * 0.72, y - 0.08, (z0 + z1) / 2); k.box(x1 - x0, 0.1, w, 0x7a5236, (x0 + x1) / 2, y - 0.13, (z0 + z1) / 2); for (const z of [z0, z1]) k.box(x1 - x0, 0.26, 0.16, 0x8a5a33, (x0 + x1) / 2, y - 0.1, z);
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); world.createCollider(RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, 0.2, w / 2).setTranslation((x0 + x1) / 2, y - 0.2, (z0 + z1) / 2), b); for (const s of [-1, 1]) world.createCollider(RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, 0.05, 0.6).setTranslation((x0 + x1) / 2, y - 0.2, s > 0 ? z1 + 0.45 : z0 - 0.45).setRotation({ x: Math.sin(s * 0.17), y: 0, z: 0, w: Math.cos(s * 0.17) }), b);
    for (let x = -62; x <= 135; x += 20) { if (Math.abs(x - 40) < 6) continue; k.cyl(0.08, 0.13, 3.4, 0x2a6f7a, x, 1.7, z1 - 0.3, {}, 9).ball(0.34, 0xffe9b0, x, 3.6, z1 - 0.3).cone(0.46, 0.3, 0x2a6f7a, x, 3.95, z1 - 0.3, {}, 10); this.bulbs.push([x, 3.6, z1 - 0.3, 0xffd890]); k.box(2.2, 0.1, 0.6, 0xe8604a, x + 9, 0.55, z0 + 0.5).box(2.2, 0.55, 0.1, 0xe8604a, x + 9, 0.9, z0 + 0.22); for (const s of [-1, 1]) k.box(0.12, 0.5, 0.5, 0x2a6f7a, x + 9 + s * 0.9, 0.3, z0 + 0.5); }
    const m = k.mesh(this.group, { roughness: 0.75 }); shine(m, 0.3); m.userData.noCollide = true; void WHITE;
  }
  lights(put: (kind: Glow, x: number, y: number, z: number, c: number) => void) { for (const [x, y, z, c] of this.bulbs) put('bulb', x, y, z, c); for (const h of this.houses) { const p = h.w(0, 2.9, h.D / 2 + 0.5); put('bulb', p.x, p.y, p.z, 0xffc46a); } }
  /** something here holds the child */ get held() { return !!this.S.hold; }
  /** in one of the houses: no rain on the camera */ get inside() { return this.houses.some((h) => h.in); }
  get flipped() { return this.S.flipK > 0.5; } get how() { return this.S.hold?.how ?? null; }
  /** Esc must not end it: the story behind it would wait for ever */ get stays() { return !!this.S.hold?.stay; }
  bail() { const h = this.S.hold; if (!h) return; this.S.hold = null; h.off(); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.S.hold) { if (!this.S.hold.verb) return null; { const g = this.S.hold.tag?.(); if (g) this.offU.p.copy(g); else this.offU.p.copy(p).setY(p.y + (this.S.hold.lift ?? 2.3)); } return { u: this.offU, d: 0 }; } for (const m of this.more) { const b = m.best(p); if (b) return b; } if (p.x < WALK.x0 - 10 || p.x > WALK.x1 + 20 || p.z < 330 || p.z > 415) return null;
    let u: Usable | null = null, d = Infinity; const see = (q: Usable) => { const e = Math.hypot(q.p.x - p.x, q.p.z - p.z); if (e < q.reach && e < d && q.p.y - p.y < 3 && q.p.y - p.y > 0.2 && q.verb()) { u = q; d = e; } }; if (p.x > 40) for (const q of this.hotel.usables) see(q); for (const h of this.houses) { if (Math.abs(p.x - h.x) > 18) continue; for (const q of h.usables) see(q); } return u ? { u, d } : null;
  }
  /** 60 times a second */
  step(dt: number) { const S = this.S; S.push = this.hands.push; const h = S.hold; if (h && !h.step(dt, this.hands.x, this.hands.y, this.hands.push, this.hands.fire) && S.hold === h) S.hold = null; /* it may have handed the child on to something else */ }
  /** what the camera follows while something holds the child */ get view() { return this.S.hold?.view?.() ?? null; }
  /** down the octopus's arm: the camera goes with the child */ get ride() { return this.hotel.sliding ? this.hotel : null; }
  /** the camera, while a game has it or the world is upside down */
  shot(): Film | null {
    const S = this.S, f = S.hold?.shot?.(); if (f) return f; if (S.flipK < 0.004) return null;
    // the child walks on the ceiling: the same camera behind them, rolled over, looking up a little
    const e = S.flipK * S.flipK * (3 - 2 * S.flipK), a = e * PI, y = this.T.cam.yaw, p = this.T.player.position, pitch = 0.5 - e * 0.42, back = V(Math.sin(y) * Math.cos(pitch), Math.sin(pitch), Math.cos(y) * Math.cos(pitch)), at = p.clone().add(V(0, 1.1 + e * 0.75, 0)), right = V(Math.cos(y), 0, -Math.sin(y)), up = V(0, 1, 0).multiplyScalar(Math.cos(a)).addScaledVector(right, Math.sin(a)); return { eye: at.clone().addScaledVector(back, 6.6), at, up, fov: 50 + e * 8 };
  }
  update(dt: number, t: number, p: THREE.Vector3, night: number) {
    const near = p.x > -160 && p.x < 230 && p.z > 260 && p.z < 520, S = this.S; S.flipK += Math.sign((S.flip ? 1 : 0) - S.flipK) * Math.min(Math.abs((S.flip ? 1 : 0) - S.flipK), dt * 0.9);
    this.riders.begin(); for (const h of this.houses) { if (near) h.update(dt, t, p, night); else { h.shell.visible = true; h.inn.visible = false; } } if (near) this.hotel.update(dt, t, p, night); this.riders.end();
    const h = this.houses.find((q) => q.in), c = this.T.cam; if (h && c.manualT > 2.5 && !S.hold) c.pitch += (0.62 - c.pitch) * Math.min(1, dt * 2.2); else if (!h && this.was && c.manualT > 2.5) c.pitch = 0.36; this.was = !!h;
  }
  /** other places by the sea that share what holds the child (the aquarium) */ readonly more: { best(p: THREE.Vector3): { u: Usable; d: number } | null }[] = [];
  private was = false; readonly box = new THREE.Box3(V(WALK.x0 - 4, -2, 338), V(WALK.x1 + 4, 40, 406));
}
