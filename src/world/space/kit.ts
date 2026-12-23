// What every place in space is built with: the shared things, and what a place has to offer.
import type * as THREE from 'three';
import type { Usable } from '../interiors';
import type { SpaceTools } from '../space';
import type { Ship } from '../spaceBase';
import type { Shot } from '../../fx/rocket';
import type { Hands } from './round';

/** What the places share. `root` stands at `O` in the world; everything is counted from there. */
export interface Sky {
  T: SpaceTools; root: THREE.Group; O: THREE.Vector3; ship: Ship; sun: THREE.DirectionalLight; hands: Hands; t: number; busy: boolean;
  /** a place in the world */ W(p: THREE.Vector3, up?: number): THREE.Vector3;
  /** done for the first time ever? */ find(id: string): boolean; has(id: string): boolean;
  /** what holds the child now, or null: the ship flies */ stay: Stay | null;
  /** back into the ship: it takes off from this place */ takeOff(from: Place): void;
}
/** somewhere to land */
export interface Place { id: string; name: string; icon: string; color: number; at: THREE.Vector3; r: number; /** what the button says */ verb: string; /** the ship arrives: take over */ land(): void; update(dt: number, eye: THREE.Vector3): void }
/** the child is there: it moves them, points the camera and says what the button does */
export interface Stay { step(dt: number): void; shot(dt: number): Shot | null; use(): Usable | null; how: string | null; /** Esc or ○ */ off(): void; /** the child still sits in the ship */ inShip: boolean }
