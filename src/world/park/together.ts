// Rides for everybody at the same time. A ride is never sent over the line: every browser works it out by itself, in
// steps of exactly 1/60 s that are counted by the family's clock, so the train is on the same metre everywhere.
// Only when somebody does something (gets in, lets it go, pushes for more speed) does that browser tell the
// others the few numbers that say all about the ride, and at which step it was. Each ride has two seats.
//   seat:<ride>:<n>  who has the seat (from the moment they climb in)     sit:<ride>:<n>  who really sits in it
import * as THREE from 'three';
import type { Team } from '../../net/team';
import type { Friends, Mate } from '../../net/friends';

export const HZ = 60, TICK = 1 / HZ, SEATS = 2;
/** a ride that is worked out in steps */
export interface Shared {
  /** all the numbers it needs to go on from here */ save(): number[]; load(s: number[]): void;
  /** exactly 1/60 of a second; `quiet`: nobody hears or sees it (catching up) */ tick(quiet: boolean): void;
}
export interface Place { p: THREE.Vector3; h: number; q: THREE.Quaternion | null }
type Told = [id: string, tick: number, stamp: number, numbers: number[]];
export interface TogetherTools { toast: (text: string, secs: number) => void; /** this child is in the game and free to be asked */ here: () => boolean }

/** `save` and `load` for a ride whose numbers are fields with these names (numbers, switches, or lists of numbers) */
export function pack(o: any, keys: readonly string[]) { return keys.flatMap((k) => (Array.isArray(o[k]) ? o[k] : [Number(o[k])])) as number[]; }
export function unpack(o: any, keys: readonly string[], s: number[]) { let i = 0; for (const k of keys) { const v = o[k]; if (Array.isArray(v)) for (let j = 0; j < v.length; j++) v[j] = s[i++]; else { const n = s[i++]; o[k] = typeof v === 'boolean' ? n > 0 : n; } } }

/** One ride, as this browser knows it. */
export class Run {
  tick = 0; stamp = 0; /** this child's seat, -1 = none */ seat = -1; private sat = false; private t = 0; private asked = false; private held = false; private pushT = 0;
  /** where a friend in seat n is right now, in the scene they are in; false = leave them alone */ where: (n: number, o: Place) => boolean = () => false;
  /** where it stands, to know who is near */ at = new THREE.Vector3();
  constructor(readonly id: string, readonly name: string, private ride: Shared, private T: Together) { this.tick = T.tick; const w = T.heard.get(id); if (w) this.hear(w, true); T.runs.set(id, this); }

  // ---------- the clock ----------
  /** once for every step of the game: as many steps as the family's clock says (nearly always one) */
  step(quiet = false) { if (this.room) this.T.runs.set(this.id, this); const n = this.T.tick - this.tick; if (n <= 0) return; for (let i = 0; i < n; i++) this.ride.tick(quiet || n > HZ); this.tick = this.T.tick; }
  /** it does not move here (broken) */ rest() { this.tick = this.T.tick; }
  /** it stands in a room that is built new each time */ room = false;
  /** something is different from now on, for everybody */
  change(f: () => void) { f(); this.stamp = Math.max(this.T.now(), this.stamp + 1); this.T.tell(this.told()); }
  told(): Told { return [this.id, this.tick, this.stamp, this.ride.save()]; }
  hear([, tick, stamp, s]: Told, all = false) { if (stamp < this.stamp || stamp === this.stamp && !all) return; this.stamp = stamp; const n = this.tick - tick; this.ride.load(s); this.tick = tick; if (n > HZ * 900 || n < -HZ * 5) { this.tick = this.T.tick; return; } this.step(n > HZ); }
  /** a button that changes the ride while it is held: told when it changes, never more than eight times a second */
  press(is: boolean, f: () => void) { this.pushT -= TICK; if (is || this.pushT > 0) return; this.pushT = 0.125; this.change(f); }

  // ---------- the seats ----------
  private key(kind: 'seat' | 'sit', n: number) { return `${kind}:${this.id}:${n}`; }
  /** the seat this child would get, -1 = full */ free() { if (this.seat >= 0) return this.seat; for (let n = 0; n < SEATS; n++) if (!this.T.team?.whose(this.key('seat', n))) return n; return -1; }
  board() { const n = this.free(); if (n < 0 || this.T.team && !this.T.team.take(this.key('seat', n))) return -1; this.seat = n; return n; }
  /** the child sits */ sit() { if (this.seat < 0) this.board(); this.sat = true; this.t = 0; this.asked = false; this.held = true; if (this.seat >= 0) this.T.team?.take(this.key('sit', this.seat)); }
  off() { if (this.seat < 0) return; this.T.team?.leave(this.key('sit', this.seat)); this.T.team?.leave(this.key('seat', this.seat)); this.seat = -1; this.sat = false; }
  /** a child sits in seat n (this one or a friend) */ sits(n: number) { return this.seat === n ? this.sat : !!this.T.team?.whose(this.key('sit', n)); }
  /** the friend in the ride, once they sit */ get friend(): Mate | null { return this.mate('sit'); }
  /** ... or are just getting in */ get coming(): Mate | null { return this.mate('seat'); }
  private mate(kind: 'seat' | 'sit') { const T = this.T; for (let n = 0; n < SEATS; n++) { const f = n === this.seat ? null : T.team?.whose(this.key(kind, n)); if (f) return T.mates?.mates.get(f.id) ?? null; } return null; }
  /** somebody took the same seat a moment earlier: over to the other one. False = no seat left */
  keep() { const T = this.T.team; if (this.seat < 0 || !T || T.mine(this.key('seat', this.seat))) return this.seat >= 0; const s = this.sat; T.leave(this.key('sit', this.seat)); this.seat = -1; this.sat = false; if (this.board() < 0) return false; this.sat = s; if (s) T.take(this.key('sit', this.seat)); return true; }

  /** The ride stands still with this child in it: is it time to go? It waits for a friend who is close by; jump = don't wait. Only the one who got in first says go. */
  leave(push: boolean) {
    const T = this.T, me = T.team?.me.id, first = T.team?.holders(`sit:${this.id}:`)[0]; this.t += TICK; if (first && first.by !== me) return false; if (!push) this.held = false; if (this.t < 0.7) return false;
    if (this.friend) return this.t > 1.2; if (this.coming) return this.t > 12; const m = T.mates?.near.find((q) => !q.busy && q.pos.distanceTo(this.at) < 45); if (!m || this.t > 9 || push && !this.held) return true;
    if (!this.asked) { this.asked = true; T.tools?.toast(`⏳ Waiting for ${m.name}. Jump to go now!`, 5); T.team!.tell('ride-ask', this.name, m.f); } return false;
  }
  /** a friend is close enough to see it */ get watched() { return !!this.T.mates?.near.some((m) => m.pos.distanceTo(this.at) < 250); }
  /** "Ride X" or "Ride X with Logan" */ verb(v: string) { const m = this.coming; return m ? `${v} with ${m.name}` : v; }
}

export class Together {
  private ears: [string, (d: any) => void][] = [];
  /** small things a ride tells the others itself */ listen(what: string, f: (d: any) => void) { this.ears.push([what, f]); this.team?.on(what, f); } say(what: string, d: unknown) { this.team?.tell(what, d); }
  /** jump is held */ push = false; tick = Math.floor(Date.now() / 1000 * HZ); team: Team | null = null; mates: Friends | null = null; tools: TogetherTools | null = null;
  readonly runs = new Map<string, Run>(); /** told while the ride was not built yet (rooms) */ readonly heard = new Map<string, Told>(); private known = new Set<string>(); private riders = new Set<Mate>(); private turn = new THREE.Quaternion(); private o: Place = { p: new THREE.Vector3(), h: 0, q: null };
  private Y = new THREE.Vector3(0, 1, 0); private u = new THREE.Vector3(); private slow = 0; private count = 0;
  connect(team: Team, mates: Friends, tools: TogetherTools) {
    this.team = team; this.mates = mates; this.tools = tools; this.tick = this.want;
    for (const [w, f] of this.ears) team.on(w, f); const take = (w: Told, all: boolean) => { const o = this.heard.get(w[0]); if (!o || o[2] <= w[2]) this.heard.set(w[0], w); this.runs.get(w[0])?.hear(w, all); };
    team.on('ride', (w: Told) => take(w, false)); team.on('rides', (l: Told[]) => { for (const w of l) take(w, true); });
    team.on('ride-ask', (name: string, f) => { if (tools.here()) tools.toast(`🎢 ${f.name} is waiting for you: ${name}!`, 5); });
  }
  now() { return this.team?.now() ?? Date.now(); }
  private get want() { return Math.floor(this.now() / 1000 * HZ); }
  tell(w: Told) { this.heard.set(w[0], w); this.team?.tell('ride', w); }
  /** Once for every step of the game, before the rides. One step each time; two or none only when the clocks have drifted apart, so nothing ever jerks. */
  step() {
    const d = this.want - this.tick; if (d > HZ / 2 || d < -HZ * 2) { this.tick = this.want; return; }
    if (Math.abs(d) > 4) this.slow = Math.sign(d); else if (d * this.slow <= 0) this.slow = 0; // (4 steps = 67 ms)
    this.tick += this.slow && ++this.count % 8 === 0 ? 1 + this.slow : 1;
  }
  /** once a frame, before the friends are drawn: who sits in a ride is put exactly into its seat */
  update() {
    for (const [id, r] of this.runs) if (r.room && this.tick - r.tick > HZ * 2) { r.off(); this.heard.set(id, r.told()); this.runs.delete(id); } // the child left the room
    const T = this.team, M = this.mates; if (!T || !M) return;
    for (const id of T.friends.keys()) if (!this.known.has(id)) { this.known.add(id); if (T.leading) T.tell('rides', [...new Set([...this.runs.keys(), ...this.heard.keys()])].map((k) => this.runs.get(k)?.told() ?? this.heard.get(k)), T.friends.get(id)); } for (const id of this.known) if (!T.friends.has(id)) this.known.delete(id);
    const now = new Set<Mate>(); for (const h of T.holders('sit:')) { if (h.by === T.me.id) continue; const [, id, n] = h.key.split(':'), r = this.runs.get(id), m = M.mates.get(h.by); if (!r || !m) continue; now.add(m); m.place = (q) => { if (!q.here || !q.kid || !r.where(+n, this.o)) return; const o = this.o, g = q.kid.g as THREE.Object3D, pet = q.pet?.stage === 'baby' ? q.pet.m.g as THREE.Object3D : null; if (pet) { this.u.copy(g.position); this.turn.copy(g.quaternion).invert(); pet.position.sub(this.u).applyQuaternion(this.turn); pet.quaternion.premultiply(this.turn); } if (o.q) g.quaternion.copy(o.q); else g.quaternion.setFromAxisAngle(this.Y, o.h); g.position.copy(o.p).addScaledVector(this.u.copy(this.Y).applyQuaternion(g.quaternion), -0.82); q.pos.copy(g.position); if (pet) { pet.position.applyQuaternion(g.quaternion).add(g.position); pet.quaternion.premultiply(g.quaternion); } }; /* the baby in the backpack comes along */ }
    for (const m of this.riders) if (!now.has(m)) m.place = null; this.riders = now;
  }
}
export const together = new Together();
