// What only Logan's and Caleb's characters do with each other (ilya, 2026-12-27). Everything here is made for exactly
// these two: each browser moves its own child, both work out the rest from the shared clock (src/net).
//   shakes.ts = the secret handshake
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import type { Mate } from '../../net/friends';
import type { Team } from '../../net/team';
import type { BeachTools, Hold } from '../beach/house';
import type { Usable } from '../interiors';
import { Shakes } from './shakes';

export interface DuoTools extends BeachTools {
  RAPIER: R; world: InstanceType<R['World']>; scene: THREE.Scene; team: Team;
  /** what holds the child, shared with the beach */ S: { hold: Hold | null };
  /** the other child when they are in the same place and awake */ mate(): Mate | null;
  /** nothing else is going on: the child stands outside on their own feet */ foot(): boolean;
  ground(x: number, y: number, z: number): number;
  /** wave at the friend */ wave(m: Mate): void;
}
type Offer = { u: Usable; d: number } | null;

export class Duo {
  readonly shakes: Shakes;
  constructor(readonly T: DuoTools) { this.shakes = new Shakes(T); }
  /** what cannot wait: the friend asked for something (goes before everything else nearby) */
  readonly urgent = { best: (p: THREE.Vector3): Offer => this.shakes.answer(p) };
  /** what is offered when nothing else is near */
  readonly calm = { best: (p: THREE.Vector3): Offer => this.shakes.offer(p) };
  /** once a frame, after the friends were put in their places */
  update(dt: number) { this.shakes.update(dt); }
}
