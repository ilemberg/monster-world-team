// One sky train for everybody. One browser runs it: the one whose child drives it, else the one that leads. The others
// follow what it says (where the train is, how fast, doors) and only send their wishes: come here, wait for me, hold
// the doors. Children on board are told as seen from their car, so nobody slides about in it (friends.ts).
import type { Train } from '../world/train';
import type { Team } from './team';

interface Wish { hold: boolean; wait: boolean; on: boolean; /** the stop to go straight to, -1 = none */ to: number }
export interface TrainState { s: number; v: number; at: number; doors: number; next: number; dwell: number; called: number; t: number }
export class Railway {
  private wishes = new Map<string, Wish & { t: number }>(); private said = ''; private sayT = 0; private tellT = 0; private was = '';
  constructor(private team: Team, private train: Train) {
    team.on('train', (s: TrainState, f) => { if (this.runs) return; void f; train.remote = s; });
    team.on('train?', (w: Wish, f) => this.wishes.set(f.id, { ...w, t: performance.now() }));
    team.on('train!', (n: number) => { const st = train.stations[n]; if (st && this.runs) train.call(st); });
    train.asks = (st) => { if (this.runs) return false; team.tell('train!', train.stations.indexOf(st)); return true; };
  }
  /** this browser runs the train */ get runs() { return !this.team.friends.size || this.team.mine('train') || !this.team.whose('train') && this.team.leading; }
  /** who drives it, when it is a friend */ get driver() { return this.team.whose('train'); }
  /** Our child wants to drive: false when the friend does already. */
  drive(on: boolean) { if (!on) { this.team.leave('train'); return true; } return this.team.take('train'); }
  /** before the train moves; `on` = our child is on board */
  update(on: boolean) {
    const T = this.train, team = this.team, now = performance.now(); if (!T.driver && team.mine('train')) team.leave('train');
    if (!team.friends.size) { T.remote = null; T.guest.hold = T.guest.wait = T.guest.on = false; this.wishes.clear(); return; }
    if (this.runs) {
      if (T.remote) T.takeOver(); const g = T.guest; g.hold = g.wait = g.on = false; for (const [id, w] of this.wishes) { if (!team.friends.has(id) || now - w.t > 3500) { this.wishes.delete(id); continue; } g.hold ||= w.hold; g.wait ||= w.wait; g.on ||= w.on; if (w.to >= 0 && !on) T.express(T.stations[w.to]); }
      const key = `${T.at?.name}|${T.called?.name}|${Math.round(T.doors)}|${team.friends.size}`; if (key !== this.was || now > this.tellT) { this.was = key; this.tellT = now + (T.at ? 1000 : 400); team.tell('train', T.state(team.now())); }
    } else {
      const w: Wish = { hold: T.hold, wait: T.wait, on, to: T.wish }, s = JSON.stringify(w); if (s !== this.said || on && now > this.sayT) { this.said = s; this.sayT = now + 1000; team.tell('train?', w); }
      if (T.remote) T.clock = team.now();
    }
  }
}
