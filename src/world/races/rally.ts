// A race that Logan and Caleb run against each other, each in their own browser: who is in it, the common start, where
// the others are, and who came in when. Every race of the game (cars, dinosaurs, horses, skis) has one `Rally`.
//   - Each browser drives its own child and tells the others "at this moment I was at metre s, that far to the side, so
//     fast" (`say`). The others work out from it where that racer is right now (`heard`, `follow`), so nobody lags behind.
//   - The first one to come is the host: that browser also moves the monsters (`bots`). When the host leaves, the next one does.
//   - The start is a moment on the family's clock, so the lights turn green for everybody at once.
//   - Who was first is settled by the times at the line, never by the picture on one of the screens.
import { Table, type Seat } from '../../net/table';
import type { Team } from '../../net/team';

/** what is known about a race by everybody */
interface Heat { /** a new number for each race */ n: number; /** when it starts, on the family's clock; 0 = still waiting */ go: number; /** who races with what: the browser, the number of the car (-1 = still choosing) */ seats: [string, number][]; bots: number[][]; /** when `bots` was true */ at: number; /** who came in, and after how many seconds */ fins: [string, number][] }
export interface Heard { t: number; v: number[]; name: string }
/** how long a friend is waited for, how long they may choose, and how long the lights count down (seconds) */
const CHOOSE = 25, LIGHTS = 3.6;
const round = (v: number) => Math.round(v * 100) / 100;

export class Rally {
  readonly table: Table<Heat>;
  /** where every friend was when they last said so, also of somebody who only drives about for fun */ readonly heard = new Map<string, Heard>();
  /** the times at the line, by racer */ readonly fins = new Map<string, number>();
  /** in this race, or waiting for it */ in = false; /** what this child races with */ private mine = -1; private n = 0; private till = 0; private sayT = 0; private pickT = 0; private going = 0;
  /** somebody came, chose or left before the start: the line-up is another one */ onSeats: () => void = () => {};
  /** a racer is out of the race */ onOut: (id: string, name: string) => void = () => {};
  /** the others began without this child, who was still choosing */ onMissed: () => void = () => {};
  private was = '';

  constructor(readonly team: Team, key: string, /** how many places there are */ max = 2) {
    const t = (this.table = new Table<Heat>(team, 'race:' + key, max));
    t.on('me', ([at, v]: [number, number[]], f) => { const o = this.heard.get(f.id); if (!o || at > o.t) this.heard.set(f.id, { t: at, v, name: f.name }); });
    t.on('no', () => { this.till = 0; });
    t.on('off', (_d, f) => { this.heard.delete(f.id); });
    t.on('pick', ([n, i]: [number, number], f) => { const h = t.state; if (!t.host || !h || h.go || n && n !== h.n) return; const s = h.seats.find(([id]) => id === f.id), gone = i >= 0 && h.seats.some(([id, k]) => id !== f.id && k === i), v = gone ? this.free(h, i) : i; if (s) { if (s[1] === v || gone && s[1] >= 0) return; s[1] = v; } else h.seats.push([f.id, v]); this.changed(); });
    t.on('fin', ([n, id, at]: [number, string, number]) => { if (n === this.n) this.fins.set(id, at); });
    t.onState = (h) => { if (this.in && this.n && h.n !== this.n && !h.go) { this.n = h.n; this.fins.clear(); } if (h.n === this.n || !this.in) for (const [id, at] of h.fins) this.fins.set(id, at); if (this.in) this.look(); };
    t.onHost = () => { const h = t.state; if (h && this.in) { this.till = this.team.now() + 8000; h.seats = h.seats.filter(([id]) => t.players.some((p) => p.id === id)); this.changed(); } };
    t.onPlayers = (p) => {
      const h = t.state; if (!h) return; for (const [id] of [...h.seats]) if (!p.some((q) => q.id === id) && this.in) { h.seats = h.seats.filter(([k]) => k !== id); const name = this.heard.get(id)?.name ?? ''; this.heard.delete(id); this.onOut(id, name); if (t.host) this.changed(); }
      if (!p.length) t.state = null;
    };
    t.onFull = () => { this.quit(); this.onMissed(); };
  }
  /** another car, when the one somebody wants is taken */ private free(h: Heat, i: number) { for (let k = 1; k < 6; k++) if (!h.seats.some(([, q]) => q === (i + k) % 6)) return (i + k) % 6; return i; }
  get me() { return this.team.me.id; } get host() { return this.in && this.table.host; }
  /** the family's clock has the start of this race, 0 while they wait */ get go() { return this.in ? this.table.state?.go ?? 0 : 0; }
  /** seconds since the start; below 0 while the lights count */ get clock() { const g = this.table.state?.go; return g ? (this.team.now() - g) / 1000 : -LIGHTS; }
  /** who races with what, in the same order in every browser */ get seats() { return (this.table.state?.seats ?? []).filter(([, i]) => i >= 0); }
  /** the friends who are in this race with the child */ get friends(): Seat[] { return this.in ? this.table.players.filter((p) => !p.me) : []; }
  /** a race that goes on without this child */ get running() { const h = this.table.state; return !this.in && !!h?.go && this.table.players.length ? h : null; }
  /** a friend who waits at the start for this child */ get waiting(): string | null { const h = this.table.state; if (this.in || !h || h.go || !this.table.players.length || this.table.full) return null; return this.table.players[0].name; }
  /** somebody who could come along */ private get awake() { return [...this.team.friends.values()].filter((f) => !f.asleep); }
  /** what is taken by a friend already */ taken(i: number) { if (this.table.state?.seats.some(([id, k]) => k === i && id !== this.me) && this.table.players.length) return true; return false; }

  /** Into the race: the first one opens it and waits `wait` seconds for a friend. -1 = still choosing. False when it is running or full. */
  join(i: number, wait = 20): boolean {
    const t = this.table, h = t.state; if (!this.in) { if (t.players.length && (!h || h.go) || !t.join()) return false; this.in = true; this.fins.clear(); this.going = 0; if (t.host) { t.state = { n: 1 + Math.floor(Math.random() * 1e9), go: 0, seats: [], bots: [], at: 0, fins: [] }; this.till = this.team.now() + wait * 1000; } this.n = t.state?.n ?? 0; }
    this.mine = i; this.pick(); return true;
  }
  private pick() { const t = this.table, h = t.state; this.pickT = 0.4; if (!t.host) { t.tell('pick', [this.n, this.mine]); return; } if (!h) return; if (this.mine >= 0 && h.seats.some(([id, k]) => id !== this.me && k === this.mine)) this.mine = this.free(h, this.mine); const s = h.seats.find(([id]) => id === this.me); if (s) { if (s[1] === this.mine) return; s[1] = this.mine; } else h.seats.push([this.me, this.mine]); this.changed(); }
  /** the host has news about the line-up */ private changed() { const h = this.table.state; if (h) this.table.share(h, true); this.look(); }
  private look() { const h = this.table.state; if (!h) return; const k = `${h.n} ${h.go} ${this.seats}`; if (k === this.was) return; this.was = k; if (h.go && !h.seats.some(([id, i]) => id === this.me && i >= 0)) { this.quit(); this.onMissed(); return; } if (h.go) this.n = h.n; this.onSeats(); }
  /** Do not wait any longer: the monsters take the empty places. */
  now() { if (this.host && !this.go && !this.table.state!.seats.some(([, i]) => i < 0)) this.till = 0; }
  /** This child does not come: nobody has to wait. */
  no() { this.quit(); this.table.tell('no'); }
  /** Out of it, at any moment. */
  quit() { if (!this.in) return; this.in = false; this.was = ''; this.table.leave(); this.table.tell('off'); this.table.state = this.table.players.length ? this.table.state : null; this.mine = -1; }

  /** Where this child is, about 15 times a second: metre and metres to the side first, then how fast both change. */
  say(v: number[], dt: number) { this.sayT -= dt; if (this.sayT > 0 || !this.team.friends.size) return; this.sayT = [...this.team.friends.values()].some((f) => !f.link.direct) ? 0.35 : 0.066; this.table.tell('me', [Math.round(this.team.now()), v.map(round)]); }
  /** not on the road any more (somebody who drove for fun) */ silent() { this.table.tell('off'); }
  /** the host: how the monsters stand */ bots(v: number[][]) { const h = this.table.state; if (!h || !this.host || !h.go) return; h.bots = v.map((b) => b.map(round)); h.at = Math.round(this.team.now()); h.fins = [...this.fins].map(([k, t]) => [k, Math.round(t * 1000) / 1000]); this.table.share(h); }
  /** how the monsters stood, and when */ get herd() { const h = this.table.state; return h ? { at: h.at, bots: h.bots } : null; }
  /** a racer is over the line, `at` seconds after the start */ finish(id: string, at: number) { if (this.fins.has(id)) return; at = Math.round(at * 1000) / 1000; /* the same number in every browser */ this.fins.set(id, at); if (id === this.me) this.table.tell('fin', [this.n, id, at]); }
  /** everybody who came in, the fastest first */ get order() { return [...this.fins].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)).map(([id]) => id); }
  /** 1 = first; 0 = not in yet */ placeOf(id: string) { return this.order.indexOf(id) + 1; }
  /** all children are in (or gone) */ get allIn() { return this.seats.every(([id]) => this.fins.has(id)); }
  /** so old is something that was true at `t` (seconds) */ age(t: number) { return Math.max(0, Math.min(1, (this.team.now() - t) / 1000)); }

  /** once a frame, also when nobody races */
  update(dt: number) {
    const t = this.table; t.update(); const h = t.state;
    for (const [id, o] of this.heard) if (!this.team.friends.has(id) || this.team.now() - o.t > 6000 && !t.players.some((p) => p.id === id)) this.heard.delete(id);
    if (!this.in) return; if (!t.host) { if ((this.pickT -= dt) < 0 && !h?.go) this.pick(); return; } if (!h || h.go) return;
    // the host waits: for friends who are here at all, and for somebody who still chooses
    if ((this.pickT -= dt) < 0) { this.pickT = 0.5; t.share(h, true); } const now = this.team.now(), choosing = h.seats.some(([, i]) => i < 0) || t.players.length > h.seats.length;
    if (choosing) { this.going ||= now + CHOOSE * 1000; if (now < this.going) return; } else this.going = 0;
    if (!h.seats.some(([id, i]) => id === this.me && i >= 0)) return; if (!choosing && h.seats.length < 2 && this.awake.length && now < this.till) return;
    h.seats = h.seats.filter(([, i]) => i >= 0); h.go = Math.round(now + LIGHTS * 1000); this.n = h.n; this.fins.clear(); h.fins = []; h.at = Math.round(now); this.changed();
  }
}
/** What is told about a racer moves on at the speed it had, and small mistakes are taken back softly. `o.s`, `o.x` = metre and side. */
export function follow(o: { s: number; x: number; v: number; vx: number }, v: number[], age: number, dt: number) {
  o.v = v[2]; o.vx = v[3]; o.s += o.v * dt; o.x += o.vx * dt; const s = v[0] + v[2] * age, x = v[1] + v[3] * Math.min(age, 0.25), k = 1 - Math.exp(-dt * 7); if (Math.abs(s - o.s) > 18) { o.s = s; o.x = x; return; } o.s += (s - o.s) * k; o.x += (x - o.x) * (1 - Math.exp(-dt * 11));
}
export { LIGHTS };
