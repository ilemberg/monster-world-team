// "Come and play!": one player picks a game, the friend gets a card wherever they are in the world, hops over and is
// in. For every game that has a `Table`:
//   invite.add('tennis', { place, come: (data, from) => table.join() });          every browser, once
//   const yes = await invite.call('tennis', 'ping pong', data);                   the one who starts it
// `yes`: true = the friend is on the way (wait for them at the table: `waitFor`), false = nobody comes now, start with a
// monster in the free place (the friend may still say yes later, so let them join in the middle), null = this child
// does not want to play any more, or both called at the same moment and this child goes over to the friend's game.
import type { LearnUi } from '../ui/learnUi';
import type { Place } from '../ui/map';
import type { Friend, Team } from './team';
import type { Table } from './table';
import { say } from '../audio/voice';
import { sfx } from '../audio/sfx';

export interface Game { /** where it is played: the friend hops there. A game in a room: the spot in front of its door. */ place: Place; /** the friend said yes and stands there now (or stood there already) */ come: (data: any, from: Friend) => void; /** what is said when the friend can not come (always: "A monster plays!") */ alone?: string }
export interface InviteTools {
  ui: LearnUi;
  /** nothing holds this child right now: a card may come up, and the child may leave for this game */ free: (id: string) => boolean;
  /** how far this child is from there */ far: (p: Place) => number;
  hop: (p: Place) => void;
  /** a game holds this child, or its card is open */ plays: () => boolean;
}
interface Call { n: number; id: string; what: string; data: unknown }
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
export class Invite {
  private games = new Map<string, Game>(); /** the call this child makes right now, and one of the friend that came meanwhile */ private mine: Call | null = null; private other: Call | null = null; /** what the friend answered */ private said: boolean | null = null; /** calls that are off, and those where the friend began to play already */ private stopped = new Set<number>(); private started = new Set<number>(); private going = false; private since = 0;
  constructor(private team: Team, private T: InviteTools) {
    team.on('come', (d: Call, f) => void this.asked(d, f));
    team.on('come!', (d: { n: number; yes: boolean }) => { if (d.n === this.mine?.n) this.said = d.yes; });
    team.on('come-', (n: number) => { this.stopped.add(n); if (this.other?.n === n) this.other = null; });
    team.on('come+', (n: number) => { this.started.add(n); });
  }
  add(id: string, g: Game) { this.games.set(id, g); }
  /** the friend who could be asked */
  get friend(): Friend | null { for (const f of this.team.friends.values()) if (!f.asleep) return f; return null; }
  /** Ask the friend to play `what` ("ping pong"); `data` comes out at the other side in `come`. */
  async call(id: string, what: string, data?: unknown): Promise<boolean | null> {
    const f = this.friend, icon = this.games.get(id)!.place.icon; if (!f) return false; const c: Call = { n: 1 + ((Math.random() * 1e9) | 0), id, what, data }; this.mine = c; this.other = null; this.said = null; this.team.tell('come', c, f);
    try {
      for (;;) {
        const i = await this.card(icon, `Calling ${f.name}...`, [{ text: 'Start now', face: '▶️', color: '#9be15d' }, { text: 'Stop', face: '✖️', color: '#ffb3b3' }], `Calling ${f.name}!`, () => this.said !== null || this.turn(c, f)), o = this.other as Call | null;
        if (i >= 0) { this.team.tell(i ? 'come-' : 'come+', c.n, f); if (o) { this.other = null; if (i && o.id !== c.id) void this.asked(o, f); else if (o.id !== c.id) this.tell(o, false, f); } return i ? null : false; }
        if (this.said) { if (o && o.id !== c.id) this.tell(o, false, f); return true; }
        // both called at the same moment, the same game: one of the two comes over to the other one
        if (o && o.id === c.id && this.turn(c, f)) return this.over(c, o, f);
        // two different games: one of the two is asked first, and only when they would rather not, the other one is
        if (o && (await this.want(o, f))) return this.over(c, o, f);
        if (o) { this.tell(o, false, f); if (this.other === o) this.other = null; }
        if (this.said === false) { this.T.ui.toast(`${icon} ${f.name} can not come now. ${this.games.get(id)!.alone ?? 'A monster plays!'}`.trim(), 2.6); return false; }
      }
    } finally { if (this.mine === c) this.mine = null; }
  }
  /** Both call at the same moment: is it this child who gives way? (The same answer in both browsers; whoever has started already stays.) */
  private turn(c: Call, f: Friend) { const o = this.other; return !!o && (o.id === c.id && this.started.has(o.n) || this.team.me.id > f.id); }
  /** the own call is off, this child goes to the friend's game */
  private over(c: Call, o: Call, f: Friend) { this.team.tell('come-', c.n, f); this.other = null; void this.go(o, f, true); return null; }
  private tell(o: Call, yes: boolean, f: Friend) { this.team.tell('come!', { n: o.n, yes }, f); }
  /** A card that also goes away by itself, as soon as `gone` says so: then -1. */
  private async card(icon: string, text: string, b: { text: string; face: string; color: string; good?: boolean }[], aloud: string, gone: () => boolean) {
    let by = false; const t = setInterval(() => { const b = !by && gone() ? document.querySelector<HTMLButtonElement>('#mw-card .mw-story button[data-i="0"]') : null; if (b) { by = true; b.click(); } }, 50); try { const i = await this.T.ui.story(icon, `<p style="font-size:32px;font-weight:700;margin:0">${text}</p>`, b, aloud); return by ? -1 : i; } finally { clearInterval(t); }
  }
  /** the friend's question: does this child want to? */
  private async want(o: Call, f: Friend) {
    if (this.stopped.has(o.n)) return false; sfx('pop'); const t = `${f.name} wants to play ${o.what} with you!`; return (await this.card(this.games.get(o.id)!.place.icon, t, [{ text: "Let's play!", face: '🙌', color: '#9be15d', good: true }, { text: 'Not now', face: '✋', color: '#ffd9a0' }], `${t} Do you want to play?`, () => this.stopped.has(o.n))) === 0;
  }
  /** until the friend sits at the table too, `secs` at most */
  async waitFor(t: Table<any>, n = 2, secs = 9) { for (let i = 0; i < secs * 10 && t.players.length < n; i++) await wait(0.1); return t.players.length >= n; }
  private async asked(d: Call, f: Friend) {
    const g = this.games.get(d.id); if (!g) return this.tell(d, false, f); const icon = g.place.icon;
    for (let i = 0; this.mine || !this.T.free(d.id); i++) { if (this.mine) { this.other = d; return; } if (i === 0) this.T.ui.toast(`${icon} ${f.name} wants to play ${d.what} with you!`, 3.5); if (i > 30) return this.tell(d, false, f); await wait(0.5); if (this.stopped.has(d.n)) return; }
    const yes = await this.want(d, f); if (this.stopped.has(d.n)) return; if (!yes) return this.tell(d, false, f); void this.go(d, f, false);
  }
  /** Yes! This child goes there. `first` = an own game has to be put away before (its place at the table, its card). */
  private async go(d: Call, f: Friend, first: boolean) {
    const g = this.games.get(d.id)!; this.since = performance.now(); this.going = true; if (first) { await wait(0.2); for (let k = 0; k < 40 && !this.T.free(d.id); k++) await wait(0.1); } this.tell(d, true, f);
    if (this.T.far(g.place) > 16) { this.T.hop(g.place); for (let k = 0; k < 60 && this.T.far(g.place) > 22; k++) await wait(0.1); if (this.T.far(g.place) > 22) { this.going = false; say('Come over when you are done!'); return; } for (let k = 0; k < 40 && !this.T.free(d.id); k++) await wait(0.1); }
    this.since = performance.now(); g.come(d.data, f);
  }
  /** This child said yes to a call and is on the way there or plays: a mission or story of their own waits until they are out of it. */
  get away() { const now = performance.now(); if (!this.going) return false; if (this.team.sits() && this.T.plays()) this.since = Math.max(this.since, now - 12000); else if (now - this.since > 15000) this.going = false; return this.going; }
}
