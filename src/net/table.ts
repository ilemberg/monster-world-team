// A game that several players play together (a match, a race, a board game). One `Table` for each place where it is
// played; every browser makes the same one, with the same key. Whoever joined first is the host: that browser works the
// game out (the ball, the monsters, the score) and shares how it stands; the others show it and tell what they do.
// When the host leaves, the next one goes on from the last state, so nothing a game needs may live only in the host.
//   const t = new Table<State>(team, 'pingpong:park', 2);
//   t.join(); t.host; t.players; t.leave();
//   host, each frame:   t.share(state)            everybody else:   t.onState = (s) => ...
//   anybody:            t.tell('hit', { x, vx })  everybody else:   t.on('hit', (d, from) => ...)
import type { Friend, Team } from './team';

export interface Seat { /** the browser of this player */ id: string; name: string; /** this is the player at this computer */ me: boolean; friend: Friend | null }

export class Table<S = unknown> {
  /** the last state that was shared, also for somebody who only watches */ state: S | null = null;
  onState: (s: S) => void = () => {};
  /** the host left and this browser goes on with the game */ onHost: (s: S | null) => void = () => {};
  /** somebody came or went */ onPlayers: (p: Seat[]) => void = () => {};
  /** all places were taken a moment earlier: this player is out again */ onFull: () => void = () => {};
  private last = ''; private hosted = false; private t = 0; private ears = new Map<string, ((d: any, from: Seat) => void)[]>();
  constructor(private team: Team, readonly key: string, readonly max = 8) {
    team.on('t:' + key, ([m, d]: [string, unknown], f) => {
      if (m === '=') { if (this.host) return; this.state = d as S; this.onState(this.state); return; }
      const s: Seat = { id: f.id, name: f.name, me: false, friend: f }; for (const e of this.ears.get(m) ?? []) e(d, s);
    });
  }
  private get pre() { return `play:${this.key}:`; }
  /** who plays, the first one is the host */
  get players(): Seat[] { return this.team.holders(this.pre).map(({ by }) => { const f = this.team.friends.get(by) ?? null; return { id: by, name: f?.name ?? this.team.me.name, me: !f, friend: f }; }).slice(0, this.max); }
  get playing() { return this.players.some((p) => p.me); }
  get host() { return !!this.players[0]?.me; }
  get full() { return this.players.length >= this.max; }
  /** False when there is no room. */
  join() { if (this.playing) return true; if (this.full) return false; const first = !this.players.length; if (first) this.state = null; this.team.take(this.pre + this.team.me.id); this.hosted = first; return true; }
  leave() { this.team.leave(this.pre + this.team.me.id); this.hosted = false; }
  on(what: string, f: (d: any, from: Seat) => void) { let l = this.ears.get(what); if (!l) this.ears.set(what, (l = [])); l.push(f); }
  /** to everybody, players and those who watch */ tell(what: string, d?: unknown) { this.team.tell('t:' + this.key, [what, d]); }
  /** The host, as often as it likes: it goes out 12 times a second at most (2 when somebody has no direct line). `now` = at once (a point, the end). */
  share(s: S, now = false) { this.state = s; const t = performance.now(); if (!this.host || !now && t < this.t) return; let slow = false; for (const f of this.team.friends.values()) slow ||= !f.link.direct; this.t = t + (slow ? 500 : 83); this.tell('=', s); }
  /** once a frame while the place is near */
  update() {
    const p = this.players, k = p.map((q) => q.id).join(); if (k !== this.last) { this.last = k; this.onPlayers(p); }
    if (!this.team.mine(this.pre + this.team.me.id)) return; if (!p.some((q) => q.me)) { this.leave(); this.onFull(); return; }
    const h = this.host; if (h && !this.hosted) this.onHost(this.state); this.hosted = h;
  }
}
