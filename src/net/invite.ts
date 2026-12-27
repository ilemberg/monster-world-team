// "Come and play!": one player picks a game, the friend gets a card wherever they are in the world, hops over and is
// in. For every game that has a `Table`:
//   invite.add('tennis', { place, come: (data, from) => table.join() });          every browser, once
//   const yes = await invite.call('tennis', 'ping pong', data);                   the one who starts it
// `yes`: true = the friend is on the way (wait for them at the table: `waitFor`), false = nobody comes now, start with a
// monster in the free place (the friend may still say yes later, so let them join in the middle), null = this child
// does not want to play any more.
import type { LearnUi } from '../ui/learnUi';
import type { Place } from '../ui/map';
import type { Friend, Team } from './team';
import type { Table } from './table';
import { say } from '../audio/voice';
import { sfx } from '../audio/sfx';

export interface Game { /** where it is played: the friend hops there. A game in a room: the spot in front of its door. */ place: Place; /** the friend said yes and stands there now (or stood there already) */ come: (data: any, from: Friend) => void; /** what is said when the friend can not come (always: "A monster plays!") */ alone?: string }
export interface InviteTools {
  ui: LearnUi;
  /** nothing holds this child right now: a card may come up, and the child may leave */ free: () => boolean;
  /** how far this child is from there */ far: (p: Place) => number;
  hop: (p: Place) => void;
}
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
export class Invite {
  private games = new Map<string, Game>(); private n = 0; private answer: ((yes: boolean) => void) | null = null; /** the card with this question is on the screen */ private open = 0; private stopped = new Set<number>();
  constructor(private team: Team, private T: InviteTools) {
    team.on('come', (d: { n: number; id: string; what: string; data: unknown }, f) => void this.asked(d, f));
    team.on('come!', (d: { n: number; yes: boolean }) => { if (d.n === this.n) this.answer?.(d.yes); });
    team.on('come-', (n: number) => { this.stopped.add(n); if (this.open === n) { this.open = 0; this.shut(); } });
  }
  add(id: string, g: Game) { this.games.set(id, g); }
  /** the friend who could be asked */
  get friend(): Friend | null { for (const f of this.team.friends.values()) if (!f.asleep) return f; return null; }
  /** Ask the friend to play `what` ("ping pong"); `data` comes out at the other side in `come`. */
  async call(id: string, what: string, data?: unknown): Promise<boolean | null> {
    const f = this.friend, icon = this.games.get(id)!.place.icon; if (!f) return false; const n = (this.n = 1 + ((Math.random() * 1e9) | 0)); let on = true; this.team.tell('come', { n, id, what, data }, f);
    const card = this.T.ui.story(icon, `<p style="font-size:32px;font-weight:700;margin:0">Calling ${f.name}...</p>`, [{ text: 'Start now', face: '▶️', color: '#9be15d' }, { text: 'Stop', face: '✖️', color: '#ffb3b3' }], `Calling ${f.name}!`).then((i) => { on = false; return i === 0 ? false : null; });
    const yes = await Promise.race([card, new Promise<boolean>((r) => { this.answer = r; })]); this.answer = null;
    if (on) { this.shut(); await card; if (!yes) this.T.ui.toast(`${icon} ${f.name} can not come now. ${this.games.get(id)!.alone ?? 'A monster plays!'}`.trim(), 2.6); } else if (yes == null) this.team.tell('come-', n, f);
    return yes;
  }
  /** until the friend sits at the table too, `secs` at most */
  async waitFor(t: Table<any>, n = 2, secs = 9) { for (let i = 0; i < secs * 10 && t.players.length < n; i++) await wait(0.1); return t.players.length >= n; }
  private shut() { document.querySelector<HTMLButtonElement>('#mw-card .mw-story button[data-i="0"]')?.click(); }
  private async asked(d: { n: number; id: string; what: string; data: unknown }, f: Friend) {
    const g = this.games.get(d.id), tell = (yes: boolean) => this.team.tell('come!', { n: d.n, yes }, f); if (!g) return tell(false); const icon = g.place.icon;
    for (let i = 0; !this.T.free(); i++) { if (i === 0) this.T.ui.toast(`${icon} ${f.name} wants to play ${d.what} with you!`, 3.5); if (i > 30) return tell(false); await wait(0.5); if (this.stopped.has(d.n)) return; }
    this.open = d.n; sfx('pop'); const i = await this.T.ui.story(icon, `<p style="font-size:32px;font-weight:700;margin:0">${f.name} wants to play ${d.what} with you!</p>`, [{ text: "Let's play!", face: '🙌', color: '#9be15d', good: true }, { text: 'Not now', face: '✋', color: '#ffd9a0' }], `${f.name} wants to play ${d.what} with you! Do you want to play?`);
    if (this.open !== d.n) return; this.open = 0; if (i !== 0) return tell(false); tell(true);
    if (this.T.far(g.place) > 16) { this.T.hop(g.place); for (let k = 0; k < 60 && this.T.far(g.place) > 22; k++) await wait(0.1); if (this.T.far(g.place) > 22) { say('Come over when you are done!'); return; } for (let k = 0; k < 40 && !this.T.free(); k++) await wait(0.1); }
    g.come(d.data, f);
  }
}
