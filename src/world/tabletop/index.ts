// The game garden in the park: chess, checkers and poker for the two children, with monsters on the empty chairs.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import type { Actions } from '../../engine/input';
import type { Team } from '../../net/team';
import type { Invite } from '../../net/invite';
import type { Usable } from '../interiors';
import type { Stage } from '../beach/houses';
import { HOW } from '../../ui/hud';
import { Bar } from './bar';
import { chessTable, checkersTable, type Board } from './boards';
import { PokerTable } from './poker';
import { box, buildPlace, DECK, lights } from './place';
import type { Tools } from './spot';

type World = InstanceType<R['World']>;
Object.assign(HOW, {
  chess: ['Arrows and Space or the mouse move a piece, H shows a good move, Esc stands up', 'Stick and ✕ move a piece, △ shows a good move, ○ stands up'], checkers: ['Arrows and Space or the mouse move a piece, H shows a good move, Esc stands up', 'Stick and ✕ move a piece, △ shows a good move, ○ stands up'],
  poker: ['Arrows and Space or the mouse choose, H shows which cards are good, Esc stands up', 'Stick and ✕ choose, △ shows which cards are good, ○ stands up'],
} as Record<string, [string, string]>);
export class Tabletop {
  readonly group = new THREE.Group(); readonly box = box; readonly chess: Board; readonly checkers: Board; readonly poker: PokerTable; readonly bar = new Bar(); readonly all: (Board | PokerTable)[]; readonly actors: THREE.Object3D[];
  private T: Tools; readonly lights = lights; readonly middle = new THREE.Vector3(DECK.x + DECK.hx + 1.6, 0, DECK.z);
  constructor(scene: THREE.Object3D, RAPIER: R, world: World, S: Stage, team: Team, camera: THREE.Camera) {
    scene.add(this.group); this.group.name = 'tabletop'; buildPlace(this.group, RAPIER, world); const T: Tools = this.T = { invite: null, team, S, camera, bar: this.bar, track: () => S.T.learner()?.track ?? 'math' };
    this.chess = chessTable(T); this.checkers = checkersTable(T); this.poker = new PokerTable(T); this.all = [this.chess, this.checkers, this.poker]; for (const t of this.all) this.group.add(t.group); this.actors = this.all.flatMap((t) => t.hosts.map((h) => h.g)); for (const g of this.actors) scene.add(g);
  }
  /** the two can call each other over to a table */
  calling(invite: Invite) { this.T.invite = invite; const icon: Record<string, string> = { chess: '♟️', checkers: '🔴', poker: '🃏' }; for (const t of this.all) invite.add(t.key, { place: { name: 'Chess and cards', icon: icon[t.key], p: new THREE.Vector3(this.middle.x, 0, t.c.z) }, come: () => t.come() }); }
  get on() { return this.all.some((t) => t.on); }
  buttons(a: Actions) { for (const t of this.all) t.buttons(a); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { if (Math.abs(p.x - DECK.x) > 12 || Math.abs(p.z - DECK.z) > 16 || Math.abs(p.y - DECK.y) > 2) return null; let u: Usable | null = null, d = Infinity; for (const t of this.all) for (const q of t.usables) { const e = Math.hypot(q.p.x - p.x, q.p.z - p.z); if (e < q.reach && e < d && q.verb()) { u = q; d = e; } } return u ? { u, d } : null; }
  update(dt: number, kid: THREE.Vector3) { for (const t of this.all) t.update(dt, kid); }
}
