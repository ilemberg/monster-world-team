import * as THREE from 'three';
import type { R } from '../../engine/physics';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { Walker } from '../../actors/crowd';
import type { Learner } from '../../learn/engine';
import type { LearnUi } from '../../ui/learnUi';
import type { Sparkles } from '../../fx/sparkles';
import type { Friends, Mate } from '../../net/friends';
import type { Things } from '../../net/things';
import type { Team } from '../../net/team';
import type { Stage } from '../beach/houses';
import type { Car } from '../cars';
import type { Wild } from '../wild';
import type { Breath } from '../drake/breath';
import { monsterVoice, say } from '../../audio/voice';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0], cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
export interface PowerTools {
  RAPIER: R; world: InstanceType<R['World']>; scene: THREE.Scene; team: Team; mates: Friends; things: Things; player: Player; cam: FollowCam; ui: LearnUi; sp: Sparkles; crowd: Walker[]; learner: () => Learner | null;
  /** what holds a child outside (shared with the beach) */ S: Stage; cars: Car[]; wild: Wild;
  /** the first solid thing below */ below: (x: number, y: number, z: number) => number; /** the top of the water here, or null */ water: (x: number, z: number) => number | null;
  /** off the skateboard, the bike and so on */ stopRides: () => void; /** down from the animal the child rides */ offAnimal: () => void; pad: () => boolean;
}
/** what the buttons say in this frame */
export interface Hand { press: boolean; /** F / △ is down, for how long */ fire: boolean; held: number; /** Space / ✕ */ up: boolean; /** Shift / R2 */ down: boolean }

export abstract class Power {
  /** it is doing something right now */ on = false;
  constructor(protected k: PowerTools, protected fx: Breath, readonly group: THREE.Group) {}
  /** once a frame while the child has this power, stands free outside and may use it */ abstract step(dt: number, h: Hand): void;
  /** how many seconds the magic lasts now (set before each `step`) */ secs = 10; /** what was just done used up this much of it (0..1); what goes on (`on`) uses it by itself */ cost = 0;
  /** the magic is used up */ end() { this.stop(); }
  /** everything that has to do with this child stops */ stop() { this.on = false; }
  /** once a frame, whoever has it: what lies about in the world */ always(_dt: number) {}
  protected get p() { return this.k.player.position; }
  /** monsters close to a spot */
  protected near(at: THREE.Vector3, r: number, f: (w: Walker, d: number) => void) { for (const w of this.k.crowd) { if (w.duel || Math.abs(w.pos.y - at.y) > 7) continue; const d = Math.hypot(w.pos.x - at.x, w.pos.z - at.z); if (d < r) f(w, d); } }
  protected silly(w: Walker, kind: 'dance' | 'bounce' | 'flop' | 'wobble', dur: number) { if (!w.silly || w.silly.kind !== kind) w.silly = { kind, t: 0, dur }; }
  private static quiet = 0;
  protected line(w: Walker, l: readonly string[]) { const t = performance.now(); if (t < Power.quiet) return; Power.quiet = t + 5000; say(pick(l), monsterVoice(w.m.seed ?? 3, w.m.size ?? 1)); }
  /** the other players who stand about here with nothing round them */
  protected get free(): Mate[] { return this.k.mates.near.filter((m) => m.look?.room === '' && !m.look.thing && !m.busy); }
}
/** nothing of a power is ever a wall, a shadow of the child or in the way of the camera */
export const airy = <T extends THREE.Object3D>(o: T) => { o.traverse((q) => { q.userData.noCollide = true; q.userData.noHide = true; }); return o; };
