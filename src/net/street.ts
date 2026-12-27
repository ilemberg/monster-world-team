// The same monsters on the street for both, and a game with one of them for two.
// While the friends are near each other one browser (`team.leading`) lets the monsters walk and tells the other where
// they are: the near ones five times a second, all of them every two seconds. The other one lets them glide after it.
// Far from each other every browser fills its own street (crowd.ts, `gather`), and nobody notices.
import type { Walker, Silly } from '../actors/crowd';
import type { GameKind } from '../learn/duel';
import type { Friends, Mate } from './friends';
import type { Team } from './team';

const NEAR = 110, FAR = 150, SILLY: Silly[] = ['fart', 'dance', 'wobble', 'flop', 'bounce'];
/** which game, with which monster, where it stands */
export interface Game { n: number; k: GameKind; x: number; z: number; yaw: number; rights: number; asked: number }
export class Street {
  /** the friend's browser lets the monsters walk */ led = false; /** we are near each other */ close: Mate | null = null;
  /** the game the friend plays with a monster now */ game: Game | null = null; private gameT = 0; private near = 0; private whole = 0; private told = new Map<number, number>(); private heard = 0;
  /** monsters who do not walk the street but whose games are for two as well (the crew on the mountain trail) */ more: Walker[] = [];
  who(n: number): Walker | undefined { return this.all[n] ?? this.more[n - this.all.length]; }
  number(w: Walker) { const i = this.all.indexOf(w), j = this.more.indexOf(w); return i >= 0 ? i : j >= 0 ? this.all.length + j : -1; }
  constructor(private team: Team, private mates: Friends, private all: Walker[], private settle: (w: Walker) => void, private unseen: (x: number, y: number, z: number) => boolean) {
    team.on('street', (a: number[], f) => { if (this.close?.f !== f || team.leading) return; this.heard = performance.now(); for (let i = 0; i + 5 < a.length; i += 6) this.put(a[i], a[i + 1] / 20, a[i + 2] / 20, a[i + 3] / 50, a[i + 4] / 20, a[i + 5]); });
    team.on('du', (g: Game | null) => { this.game = g; this.gameT = performance.now(); if (g) this.onGame(g); });
    team.on('du:hit', (g: { rights: number; asked: number; right: boolean }) => this.onHit(g));
  }
  /** the friend's game goes on (also each time it is told again) */ onGame: (g: Game) => void = () => {}; onHit: (g: { rights: number; asked: number; right: boolean }) => void = () => {};
  private put(n: number, x: number, z: number, yaw: number, v: number, silly: number) {
    const w = this.all[n]; if (!w || w.duel) return; const far = Math.hypot(w.pos.x - x, w.pos.z - z);
    // it walks somewhere else in this browser until nobody looks, or a few seconds at most
    if (!w.led && far > 2.5 && !(this.unseen(w.pos.x, w.pos.y + 1, w.pos.z) && this.unseen(x, 1, z))) { w.late = (w.late ?? performance.now()); if (performance.now() - w.late < 5000) return; }
    w.late = undefined; if (!w.led || far > 9) { w.pos.x = x; w.pos.z = z; w.yaw = yaw; w.dog?.pos.copy(w.pos); }
    w.led = { x, z, yaw, v, t: 0 }; if (silly && !w.silly) w.silly = { kind: SILLY[silly - 1], t: 0, dur: 2 };
  }
  private free() { for (const w of this.all) if (w.led) { w.led = null; this.settle(w); } this.led = false; }
  /** Our child plays with monster `n`: the friend sees it and may help. null = over. */
  tell(g: Game | null) { this.team.tell('du', g); }
  hit(rights: number, asked: number, right: boolean) { this.team.tell('du:hit', { rights, asked, right }); }

  /** each frame, before the monsters walk */
  update(outside: boolean, x: number, z: number, speedOf: (w: Walker) => number) {
    const now = performance.now(), team = this.team; let c: Mate | null = null; if (outside) for (const m of this.mates.near) if (!m.f.asleep && Math.hypot(m.pos.x - x, m.pos.z - z) < (this.close === m ? FAR : NEAR)) c = m; this.close = c;
    if (this.game && now - this.gameT > 6000) this.game = null;
    const held = c && this.game ? this.game.n : -1; this.all.forEach((w, i) => { w.held = i === held && !w.duel; }); this.more.forEach((w, i) => { w.held = i + this.all.length === held; });
    const lead = !c || team.leading; if (lead || now - this.heard > 4000) { if (this.led) this.free(); } else this.led = true; if (!c || !lead) return;
    if (now < this.near) return; const slow = !c.f.link.direct; this.near = now + (slow ? 1000 : 200); const every = now > this.whole; if (every) this.whole = now + 2000; const a: number[] = [];
    this.all.forEach((w, i) => { if (!every && Math.hypot(w.pos.x - c!.pos.x, w.pos.z - c!.pos.z) > 70) return; const s = w.silly && w.silly.t < 0.4 && this.told.get(i) !== 1 ? SILLY.indexOf(w.silly.kind) + 1 : 0; this.told.set(i, w.silly ? 1 : 0); a.push(i, Math.round(w.pos.x * 20), Math.round(w.pos.z * 20), Math.round(w.yaw * 50), Math.round((w.duel ? 0 : speedOf(w)) * 20), s); }); if (a.length) team.tell('street', a);
  }
}
