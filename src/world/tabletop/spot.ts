// What every table here has in common: who sits where, sitting down and standing up, the camera over the table, the
// buttons, the monster who runs it. The browser of whoever sat down first is the host: it alone changes the state
// `s`; the other one asks (`ask`) and shows what comes back.
import * as THREE from 'three';
import type { Actions } from '../../engine/input';
import type { Team } from '../../net/team';
import type { Invite } from '../../net/invite';
import { Table } from '../../net/table';
import type { Usable } from '../interiors';
import type { Film, Hold } from '../beach/house';
import type { Stage } from '../beach/houses';
import { say, monsterVoice, type VoiceStyle } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { topCard } from '../../ui/topCard';
import { DECK, SEAT, TOP } from './place';
import { Bar } from './bar';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

export interface Seats { /** the browser on each chair, null = a monster (or nobody) */ seats: [string | null, string | null]; /** the last child on it: whoever comes back goes on */ who: [string, string] }
export interface Tools { team: Team; S: Stage; camera: THREE.Camera; bar: Bar; track(): 'math' | 'reading'; /** calls the other child over */ invite: Invite | null }
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0];
/** chair 0 is on the east side of its table, chair 1 on the west side */
export const DIR = [1, -1];
/** a game left alone waits this long for them to come back, ms */
const KEEP = 15 * 60e3;

export class Host {
  readonly m: any; readonly g: THREE.Group; talk = 0; joy = 0; sad = 0; private t = Math.random() * 9; private v: VoiceStyle; private quietT = 0; mood: string | null = null; look: THREE.Vector3 | null = null;
  constructor(readonly name: string, o: object, seed: number, readonly home: THREE.Vector3, readonly ry: number, size: number) { this.m = makeMonster({ teeth: 'grin', size, ...o }); this.g = this.m.g; this.g.traverse((q) => { q.userData.noCollide = true; }); this.g.position.copy(home); this.g.rotation.y = ry; this.v = monsterVoice(seed, size); }
  say(s: string, wait = 0) { if (this.quietT > 0 && !wait) return; this.quietT = 2.5; this.talk = 1 + s.length * 0.05; void say(s, this.v); }
  update(dt: number, to: THREE.Vector3, ry: number, wave: boolean, up = 0) {
    this.t += dt; this.talk = Math.max(0, this.talk - dt); this.joy = Math.max(0, this.joy - dt); this.sad = Math.max(0, this.sad - dt); this.quietT = Math.max(0, this.quietT - dt); const p = this.g.position, d = Math.hypot(to.x - p.x, to.z - p.z), k = Math.min(1, (dt * 2.4) / Math.max(d, 1e-3)); p.x += (to.x - p.x) * k; p.z += (to.z - p.z) * k; p.y += (to.y + up - p.y) * Math.min(1, dt * 8); const want = d > 0.15 ? Math.atan2(to.x - p.x, to.z - p.z) : ry; let a = (want - this.g.rotation.y) % (Math.PI * 2); if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; this.g.rotation.y += a * Math.min(1, dt * 7);
    poseMonster(this.m, this.t, { emo: this.joy > 0 ? 'laugh' : this.sad > 0 ? 'sad' : this.mood ?? 'happy', step: d > 0.15 ? this.t * 12 + 9 : 0, talk: this.talk > 0 ? 1 : 0, cheer: this.joy > 0 ? 1 : 0, waveR: wave && this.joy <= 0 ? 0.55 + 0.45 * Math.sin(this.t * 6) : 0, look: this.look ? [this.look.x, this.look.y, this.look.z] : undefined });
  }
}

export abstract class Spot<St extends Seats> {
  readonly group = new THREE.Group(); readonly table: Table<St>; s: St; /** this child sits here */ on = false; readonly usables: Usable[]; protected tap = false; protected hint = false; protected t = 0; protected near = false; /** a card or a question is open for this child */ protected busy = false;
  private hold: Hold; private wishes = new Map<string, number>(); private since = new Map<string, number>(); private beat = 0; private kept = 0; private wait = 0; private rep = 0; private was = [0, 0]; private yaw = 0; private eye = V(); private at = V(); private cut = true; private film: Film; /** the last thing the child touched was the mouse */ protected byMouse = false; protected get pointer() { return this.mouse; } private mouse = { x: 0, y: 0, moved: false, down: false }; private ray = new THREE.Raycaster();
  constructor(readonly T: Tools, readonly key: string, readonly c: THREE.Vector3, readonly reach: number, readonly verb: string, how: string, /** as in "wants to play ... with you" */ private game = how) {
    this.group.position.copy(c); this.table = new Table<St>(T.team, 'desk:' + key, 2); this.s = this.fresh(); this.film = { eye: this.eye, at: this.at, fov: 56 };
    this.table.onState = (s) => { this.s = s; this.kept = performance.now(); }; this.table.onHost = (s) => { if (s) this.s = s; };
    this.table.onFull = () => { if (this.on) { T.S.T.ui.toast('😅 Somebody was faster!', 2.4); this.stand(); } };
    this.table.on('sit', (i: number, f) => { this.wishes.set(f.id, i); }); this.table.on('ask', (d: unknown, f) => { if (this.table.host) { const i = this.s.seats.indexOf(f.id); if (i >= 0) this.asked(i, d); } });
    this.usables = DIR.map((d, i) => ({ p: V(c.x + d * (reach + 0.1), c.y + 2.0, c.z), reach: 1.9, verb: () => (this.on || this.taken(i) ? '' : this.other ? `${verb} with ${this.other}` : verb), use: () => this.sit(i) }));
    this.hold = { verb: '', how, off: () => { if (this.back()) T.S.hold = this.hold; else this.stand(); }, shot: () => this.film, step: (dt, x, y) => this.step(dt, x, y) };
    addEventListener('pointermove', (e) => { if (!this.on) return; const m = this.mouse; m.x = (e.clientX / innerWidth) * 2 - 1; m.y = 1 - (e.clientY / innerHeight) * 2; m.moved = true; }); addEventListener('pointerdown', (e) => { if (!this.on || e.button || (e.target as HTMLElement)?.tagName !== 'CANVAS') return; const m = this.mouse; m.x = (e.clientX / innerWidth) * 2 - 1; m.y = 1 - (e.clientY / innerHeight) * 2; m.moved = m.down = true; });
  }
  abstract fresh(): St;
  /** host: a child sat down (`back` = the one who sat here before) */ protected abstract came(i: number, back: boolean): void;
  /** host: a child stood up */ protected abstract left(i: number): void;
  /** host: a child wants to do something */ protected abstract asked(i: number, d: unknown): void;
  /** host, each frame */ protected abstract work(dt: number): void;
  /** the stick was pushed one step (x to the right, y away from the child) */ protected abstract steer(x: number, y: number): void;
  /** the button, or a click */ protected abstract press(): void; protected abstract help(): void;
  /** the mouse is over this spot of the table (seen from its middle) */ protected abstract point(x: number, z: number): void;
  /** ○ / Esc: something smaller to undo first */ protected back() { return false; }
  protected abstract show(dt: number): void; protected abstract view(i: number, eye: THREE.Vector3, at: THREE.Vector3): number;
  /** words at the top, for the one who plays */ protected abstract words(): [string | null, string | null];
  /** the monster's chair or place */ protected abstract folk(dt: number, kid: THREE.Vector3): void;
  readonly hosts: Host[] = [];

  /** the chair of this child, -1 = none yet */ get me() { return this.on ? this.s.seats.indexOf(this.T.team.me.id) : -1; }
  /** the name of the other child at this table */ get other() { return this.table.players.find((p) => !p.me)?.name ?? null; }
  protected taken(i: number) { const w = this.s.seats[i]; return !!w && this.table.players.some((p) => p.id === w && !p.me); }
  /** a wish goes to the host, wherever that is */ protected ask(d: unknown) { const i = this.me; if (i < 0) return; if (this.table.host) this.asked(i, d); else this.table.tell('ask', d); }
  /** host: everybody sees it now */ protected send() { this.table.share(this.s, true); this.beat = 2; }

  sit(i: number) {
    const S = this.T.S; if (this.on || S.hold) return; if (!this.table.join()) { S.T.ui.toast('😅 Somebody was faster!', 2.4); return; } if (performance.now() - this.kept > KEEP && this.table.host) this.s = this.fresh();
    this.on = true; this.wait = 0; this.tap = this.hint = false; this.cut = true; this.mouse.moved = this.mouse.down = false; this.wishes.set(this.T.team.me.id, i); this.table.tell('sit', i); this.yaw = S.T.cam.yaw; S.hold = this.hold; sfx('tap'); if (this.table.host) this.seat(); void this.call();
  }
  private called = -1e9;
  /** alone at the table: the other child gets a card, wherever they are */
  private async call() {
    const I = this.T.invite; if (!I?.friend || this.table.players.length > 1 || performance.now() - this.called < 60e3) return; this.called = performance.now(); this.busy = true; const seen = setInterval(() => { if (this.table.players.length > 1) document.querySelector<HTMLButtonElement>('#mw-card .mw-story button[data-i="0"]')?.click(); }, 300); /* came over without being asked: the card goes away */ try { const yes = await I.call(this.key, this.game).finally(() => clearInterval(seen)); if (yes === null) this.stand(); else if (yes) await I.waitFor(this.table); } finally { this.busy = false; }
  }
  /** the other child said yes to a call */ come() { if (this.T.S.hold) return; const i = this.s.seats.findIndex((_, k) => !this.taken(k)); this.sit(i < 0 ? 0 : i); }
  stand() {
    if (!this.on) return; const i = this.me, P = this.T.S.T.player; this.on = false; this.kept = performance.now(); if (this.T.S.hold === this.hold) this.T.S.hold = null; this.table.leave(); this.wishes.delete(this.T.team.me.id); if (i >= 0) this.s.seats[i] = null;
    P.seat = null; this.showFace(); if (i >= 0) P.teleport(this.c.x + DIR[i] * (this.reach + 0.75), DECK.y + 0.1, this.c.z + 0.5, DIR[i] > 0 ? -Math.PI / 2 : Math.PI / 2); this.T.S.T.cam.yaw = this.yaw; topCard.clear(); this.T.bar.show(null); this.up();
  }
  /** the own head would be in the picture: only this browser leaves it out */ private face: THREE.Object3D | null = null;
  private showFace() { if (this.face) this.face.visible = true; this.face = null; }
  /** where the row of buttons stands; `how` = the line about the buttons is there */ protected barAt(how: boolean): number { return how ? 21 : 4.5; }
  /** this child just stood up */ protected up() {}
  /** the host gives everybody a chair */
  private seat() {
    const p = this.table.players, s = this.s; let change = false; for (let i = 0; i < 2; i++) if (s.seats[i] && !p.some((q) => q.id === s.seats[i])) { s.seats[i] = null; this.left(i); change = true; }
    for (const q of p) {
      if (s.seats.includes(q.id)) continue; const w = this.wishes.get(q.id); if (w === undefined) { const t = this.since.get(q.id) ?? performance.now(); this.since.set(q.id, t); if (performance.now() - t < 500) continue; }
      const own = s.who.indexOf(q.name), i = own >= 0 && !s.seats[own] ? own : w !== undefined && !s.seats[w] ? w : s.seats.indexOf(null); if (i < 0) continue; this.since.delete(q.id); s.seats[i] = q.id; const back = s.who[i] === q.name; s.who[i] = q.name; if (s.who[1 - i] === q.name) s.who[1 - i] = ''; this.came(i, back); change = true;
    }
    if (change) this.send();
  }
  buttons(a: Actions) { if (!this.on || this.T.S.T.ui.open) return; if (a.jump || a.action) this.tap = true; if (a.help) this.hint = true; }
  private step(dt: number, x: number, y: number) {
    if (!this.on) return false; const P = this.T.S.T.player, i = this.me; if (i < 0) { if ((this.wait += dt) > 6) this.stand(); return this.on; } this.wait = Math.max(this.wait, 0) + dt;
    if (P.kid.head !== this.face) { this.showFace(); this.face = P.kid.head; this.face!.visible = false; } this.T.bar.lift(this.barAt(this.wait < 7));
    P.seat = { x: this.c.x + DIR[i] * this.reach, y: DECK.y + SEAT + 0.08, z: this.c.z, facing: DIR[i] > 0 ? -Math.PI / 2 : Math.PI / 2 };
    const open = this.T.S.T.ui.open || this.busy; if (open || this.wait < 0.25) { this.tap = this.hint = false; return true; }
    const sx = Math.abs(x) > 0.5 ? Math.sign(x) : 0, sy = Math.abs(y) > 0.5 ? Math.sign(y) : 0; if (sx !== this.was[0] || sy !== this.was[1]) { this.was = [sx, sy]; this.rep = 0.32; if (sx || sy) { this.byMouse = false; this.steer(sx, sy); } } else if ((sx || sy) && (this.rep -= dt) <= 0) { this.rep = 0.13; this.steer(sx, sy); }
    if (this.tap) { this.tap = false; this.byMouse = false; this.press(); } if (this.hint) { this.hint = false; this.help(); } return this.on;
  }
  update(dt: number, kid: THREE.Vector3) {
    this.t += dt; this.table.update(); this.near = Math.hypot(kid.x - this.c.x, kid.z - this.c.z) < 70; if (this.on && this.T.S.hold !== this.hold) this.stand();
    if (this.table.playing && this.table.host) { this.seat(); this.work(dt); if ((this.beat -= dt) <= 0) this.send(); } else if (!this.table.players.length && this.s.seats.some(Boolean)) this.s.seats = [null, null];
    if (!this.near && !this.on) return; const i = this.me;
    if (this.on && i >= 0) {
      const eye = V(), at = V(), fov = this.view(i, eye, at); eye.add(this.c); at.add(this.c); const k = this.cut ? 1 : 1 - Math.exp(-6 * dt); this.cut = false; this.eye.lerp(eye, k); this.at.lerp(at, k); this.film.fov = fov;
      if (this.mouse.moved && !this.busy && !this.T.S.T.ui.open) { this.mouse.moved = false; this.byMouse = true; this.ray.setFromCamera(new THREE.Vector2(this.mouse.x, this.mouse.y), this.T.camera); const o = this.ray.ray.origin, d = this.ray.ray.direction, h = this.c.y + TOP; if (d.y < -0.01) { const l = (h - o.y) / d.y; this.point(o.x + d.x * l - this.c.x, o.z + d.z * l - this.c.z); } if (this.mouse.down) { this.mouse.down = false; this.press(); } }
      topCard.show(...this.words());
    } else if (this.on) { this.eye.copy(this.T.camera.position); this.at.copy(this.c).y += 1; }
    this.show(dt); this.folk(dt, kid);
  }
}
