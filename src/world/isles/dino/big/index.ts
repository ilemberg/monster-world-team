// THUNDER VALLEY, the second footprint of Dinosaur Island, put together: Colossa who carries the child,
// the stampede, the jeep with Mama Rex behind it, and surfing down the lava.
import * as THREE from 'three';
import type { R } from '../../../../engine/physics';
import type { Usable } from '../../../interiors';
import { V, type Part, type Put, type RoboTools, type World } from '../../robo/part';
import type { DinoLand } from '../land';
import { Valley, BX, BZ, by } from './land';
import { Colossa } from './colossa';
import { Stampede } from './stampede';
import { RexChase } from './chase';
import { LavaSurf } from './surf';
import { GEYSER, HORN, HUT, MAMA, ROPE } from './plan';

export class DinoMore {
  readonly valley: Valley; readonly colossa: Colossa; readonly herd: Stampede; readonly chase: RexChase; readonly surf: LavaSurf; readonly parts: Part[];
  /** where each one is, to leave it out when the child is far away */ readonly zones: [Part, THREE.Box3][];
  constructor(scene: THREE.Scene, RAPIER: R, world: World, k: RoboTools, old: DinoLand, birds: THREE.BufferGeometry[]) {
    this.valley = new Valley(scene, RAPIER, world, k, old); this.colossa = new Colossa(scene, RAPIER, world, k, this.valley, birds); this.herd = new Stampede(scene, RAPIER, world, k, () => this.valley.erupt(6)); this.chase = new RexChase(scene, RAPIER, world, k); this.surf = new LavaSurf(scene, RAPIER, world, k, this.valley); this.parts = [this.valley, this.colossa, this.herd, this.chase, this.surf];
    const all = new THREE.Box3(V(ROPE.x0 - 30, -26, BZ - 190), V(BX + 190, 110, BZ + 190)); this.zones = [this.valley, this.herd, this.chase, this.surf].map((p) => [p, all]);
    const f = (x: number, z: number) => V(BX + x, by(x, z), BZ + z); this.spots = { colossa: this.colossa.p, herd: V(), hut: f(HUT.x + 8.5, HUT.z + 5.5), jeep: f(HUT.x, HUT.z), nest: f(MAMA.x, MAMA.z + 16), surf: f(GEYSER.x - 6.5, GEYSER.z + 3), horn: f(HORN.x + 3, HORN.z - 2), bridge: V(ROPE.x0 - 14, 0, ROPE.z0 - 2) }; this.move();
  }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { let b: { u: Usable; d: number } | null = null; for (const q of this.parts) { const o = q.best(p); if (o && (!b || o.d < b.d)) b = o; } return b; }
  step(dt: number) { for (const p of this.parts) p.step(dt); }
  update(dt: number, kid: THREE.Vector3, eye: THREE.Vector3) { for (const p of this.parts) p.update(dt, kid, eye); this.move(); }
  /** the places on the island's map */ readonly spots: { colossa: THREE.Vector3; herd: THREE.Vector3; hut: THREE.Vector3; jeep: THREE.Vector3; nest: THREE.Vector3; surf: THREE.Vector3; horn: THREE.Vector3; bridge: THREE.Vector3 };
  /** THUNDER runs with the herd now and then */
  private move() { const h = this.herd.th; this.spots.herd.set(BX + h.x, by(h.x, h.z), BZ + h.z); }
  lights(put: Put) { for (const [x, y, z, c, s] of this.valley.lamps) put('bulb', BX + x, y, BZ + z, c, s); }
}
