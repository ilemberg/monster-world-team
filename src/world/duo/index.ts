// What only Logan's and Caleb's characters do with each other (ilya, 2026-12-27). Everything here is made for exactly
// these two: each browser moves its own child, both work out the rest from the shared clock (src/net).
//   shakes.ts = the secret handshake
//   bout.ts = the rules of a silly fight in a ring, ring.ts = a place for it, swords.ts = the pillow castle,
//   robots.ts = the giant robots on Robot Island
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import type { Mate } from '../../net/friends';
import type { Invite } from '../../net/invite';
import type { Team } from '../../net/team';
import type { BeachTools, Hold } from '../beach/house';
import type { Usable } from '../interiors';
import type { Actions } from '../../engine/input';
import type { Ring } from './ring';
import { Shakes } from './shakes';
import { Swords } from './swords';
import { Robots } from './robots';
// @ts-ignore preview code is plain JS
import { poseKid } from '../v2/actors.js';

export interface DuoTools extends BeachTools {
  RAPIER: R; world: InstanceType<R['World']>; scene: THREE.Scene; team: Team;
  /** what holds the child, shared with the beach */ S: { hold: Hold | null };
  /** the other child when they are in the same place and awake */ mate(): Mate | null;
  /** nothing else is going on: the child stands outside on their own feet */ foot(): boolean;
  invite(): Invite;
  ground(x: number, y: number, z: number): number;
  poseKid(kid: any, t: number, p: object): void;
  /** wave at the friend */ wave(m: Mate): void;
}
type Offer = { u: Usable; d: number } | null;

export class Duo {
  readonly shakes: Shakes; readonly swords: Swords; readonly bots: Robots; readonly rings: Ring[]; readonly T: DuoTools;
  constructor(T: Omit<DuoTools, 'poseKid'>) { this.T = { ...T, poseKid } as DuoTools; this.shakes = new Shakes(this.T); this.swords = new Swords(this.T); this.bots = new Robots(this.T); this.rings = [this.swords, this.bots]; }
  /** once the invitations are there */
  init() { for (const r of this.rings) r.init(); }
  /** what cannot wait: the friend asked for something (goes before everything else nearby) */
  readonly urgent = { best: (p: THREE.Vector3): Offer => this.shakes.answer(p) };
  /** a place of ours is near */
  readonly places = { best: (p: THREE.Vector3): Offer => { for (const r of this.rings) { const b = r.best(p); if (b) return b; } return null; } };
  /** what is offered when nothing else is near */
  readonly calm = { best: (p: THREE.Vector3): Offer => this.shakes.offer(p) };
  /** what moves by itself: no snow lies on it */ get moving() { return this.rings.flatMap((r) => r.moving); }
  lights(put: (kind: 'bulb', x: number, y: number, z: number, c: number) => void) { for (const r of this.rings) r.lights(put); }
  zones(zone: (g: THREE.Object3D, box: THREE.Box3, far: number) => void, actor: (g: THREE.Object3D, far: number) => void) { for (const r of this.rings) { zone(r.group, r.box, 240); for (const a of r.actors) actor(a, 130); } }
  press(a: Actions) { for (const r of this.rings) r.press(a); }
  /** once a frame, after the friends were put in their places */
  update(dt: number) { this.shakes.update(dt); for (const r of this.rings) r.update(dt, this.T.player.position); }
}
