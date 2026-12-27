// THE BIG GRAB: a claw machine as big as a house, made for two. Both get a question of their own at the same moment
// (both right = the golden claw takes two prizes). Then one drives with the giant stick and the other one rides on the
// claw, drops it, leans to the best prize and holds it tight; after every prize they change places. Everybody gets
// every prize. Alone the child does all of it. The first player's browser works the game out (net/table.ts), only
// the place of the claw comes from whoever moves it; everything else is worked out from the state (`State` in plan.ts).
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { hum, sfx } from '../../audio/sfx';
import { say } from '../../audio/voice';
import { Table } from '../../net/table';
import type { Mate } from '../../net/friends';
import type { Team } from '../../net/team';
import { HOW } from '../../ui/hud';
import { topCard } from '../../ui/topCard';
import type { Film } from '../beach/house';
import type { Stage } from '../beach/houses';
import type { Usable } from '../interiors';
import type { SnackId } from '../stores/snacks';
import { AT, CHAIR, CHUTE, D, FLOOR, freshPile, goodPile, GRABS, HANG, MOVE_TIME, OUT, REACH, refill, REST, SLOTS, stopAt, TOP, under, type State } from './plan';
import { Machine, type Loose } from './machine';
import { give, type Won } from './prizes';

type World = InstanceType<R['World']>;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), PI = Math.PI, GRABBO = { who: 'bigbot' };
Object.assign(HOW, { grab: ['W A S D drives the claw, Space drops it and holds tight, Esc ends the game', 'The stick drives the claw, ✕ drops it and holds tight, ○ ends the game'] } as Record<string, [string, string]>);
export interface GrabTools { S: Stage; team: Team; /** the garage shows its cars again */ garage(): void; /** eat this now */ snack(id: SnackId): void; /** ask the friend to come: yes, no, or null = this child does not want to play any more */ call(): Promise<boolean | null>; /** the friend as this browser shows them */ mate(id: string): Mate | undefined }
/** how long each part takes, in seconds */
const SECS = { hello: 2.4, answer: 90, shut: 0.7, let: 0.9, win: 5, end: 3.6 };

export class Grab {
  readonly machine: Machine; readonly table: Table<State>; state: State | null = null; /** the child plays */ on = false; private S: Stage; private team: Team;
  private c = { ...REST, open: 0.6, gold: false, sway: 0.4 }; /** the claw where this child has moved it */ private own = { x: 0, z: 0, vx: 0, vz: 0 }; private ownT = 0; private hand = { x: 0, y: 0 }; private push = false; private was = true; private pressT = 0;
  private seen = ''; private pile = ''; private idle = ''; private fall = new Map<number, { p: THREE.Vector3; t: number; d: number }>(); private asked = -1; private got: Won[] = []; private won: Won[] = []; private egg: SnackId | null = null; private joy = 0; private t = 0; private slips = 0; private near = false; private hiT = 0;
  private spot = ''; private hopP = V(); private hopT = 1; private eye = V(); private at = V(); private fov = 50; private cut = true; private film: Film = { eye: this.eye, at: this.at, fov: 50 }; private use: Usable;
  constructor(scene: THREE.Object3D, RAPIER: R, world: World, private T: GrabTools) {
    this.S = T.S; this.team = T.team; this.machine = new Machine(scene, RAPIER, world); this.idle = freshPile(); const t = (this.table = new Table<State>(T.team, 'grab', 2));
    t.onState = (s) => { this.state = s; }; t.onHost = (s) => { if (s) this.state = s; }; t.onFull = () => { this.S.T.ui.toast('😅 Somebody was faster!', 2.4); this.leave(); };
    t.on('at', (d: [number, number], from) => { const s = this.state; if (!s || !t.host || from.id !== this.mover(s)) return; s.x = clamp(d[0], -REACH.x, REACH.x); s.z = clamp(d[1], -REACH.z, REACH.z); });
    t.on('do', (what: string, from) => { if (t.host) this.act(what, from.id); }); t.on('ans', (ok: number, from) => { if (t.host && this.state) this.state.a[from.id] = ok; });
    this.use = { p: this.machine.w(CHAIR.x, 3.4, CHAIR.z), reach: 5, name: 'THE BIG GRAB', verb: () => { const n = this.table.players.length; return this.calling || n >= 2 || this.state?.ph === 'end' ? '' : n ? 'Ride on the giant claw' : 'Play THE BIG GRAB'; }, use: () => void this.begin() };
  }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { if (this.on) return null; const d = Math.hypot(p.x - this.use.p.x, p.z - this.use.p.z); return d < this.use.reach && p.y < 4 && this.use.verb() ? { u: this.use, d } : null; }
  private get me() { return this.team.me.id; }
  private secs(s: State) { return (this.team.now() - s.t) / 1000; }
  /** who moves the claw now: the driver, and while it goes down the one who rides on it */
  private mover(s: State) { return s.ph === 'move' ? s.d : s.ph === 'drop' ? s.r || s.d : ''; }
  private name(id: string) { return this.table.players.find((p) => p.id === id)?.name ?? 'your friend'; }

  // ---------- in and out ----------
  /** the first one calls the friend; when nobody comes now the game starts, and the friend may still come later */
  private calling = false; private who = '';
  private async begin() {
    if (this.calling || this.on) return; if (this.table.players.length) { this.start(); return; } this.calling = true; const yes = await this.T.call();
    if (yes) for (let i = 0; i < 120 && !this.table.players.length; i++) await new Promise((r) => setTimeout(r, 100)); this.calling = false; if (yes != null && this.near && !this.S.hold && !this.S.T.ui.open) this.start();
  }
  start() {
    if (this.on) return; const T = this.S.T; if (!this.table.join()) { T.ui.toast('😅 Two are playing now!', 2.4); return; } this.on = true; this.who = T.learner()?.p.name ?? ''; this.cut = true; this.spot = ''; this.asked = -1; this.was = true; this.won = []; this.got = []; T.player.arms = null;
    if (this.table.host) { this.pile = goodPile(this.team.get('claw:pile')) ? this.team.get<string>('claw:pile')! : this.idle; this.state = { n: -1, ph: 'ask', t: this.team.now(), d: this.me, r: '', x: 0, y: REST.y, z: 0, x0: 0, z0: 0, a: {}, pw: 0, h: [], g: 0, sl: 0, pile: this.pile, won: '' }; this.next(this.state); }
    this.S.hold = { verb: '', how: 'grab', off: () => this.leave(), shot: () => this.film, step: (dt, x, y, push) => { if (!this.on) return false; this.hand.x = x; this.hand.y = y; this.push = push; this.steer(dt); return true; } };
  }
  private leave() {
    if (!this.on) return; const T = this.S.T, P = T.player, s = this.state, last = this.table.players.length < 2; if (s && last) this.keep(s); else if (s && this.table.host) this.table.share(s, true); this.on = false; this.S.hold = null; this.table.leave(); if (last) this.state = null; topCard.clear();
    P.seat = null; P.carry = null; P.act = null; const p = this.machine.w(CHAIR.x + 3, 0.5, CHAIR.z + 4); P.teleport(p.x, p.y, p.z, PI); T.cam.yaw = 0; T.cam.pitch = 0.3; const L = T.learner(); if (L && this.won.length) { const sc = (L.p.scores ??= {}); sc.grab = Math.max(sc.grab ?? 0, this.won.length); L.save(); }
  }
  /** the heap is filled up again and stays like that, for everybody */
  private keep(s: State) { let p = s.pile; for (const [i, k] of s.h) p = put(p, i, k); this.team.put('claw:pile', refill(p)); }

  // ---------- the game, worked out by the first player's browser ----------
  private go(s: State, ph: State['ph']) { s.ph = ph; s.t = this.team.now(); this.table.share(s, true); }
  private next(s: State) { const l = this.table.players.map((p) => p.id); if (!l.length) l.push(this.me); s.n++; s.d = (s.n && l.find((i) => i !== s.d)) || l[0]; s.r = l.find((i) => i !== s.d) ?? ''; s.a = Object.fromEntries(l.map((i) => [i, -1])); s.pw = 0; s.h = []; s.sl = 0; this.go(s, 'ask'); }
  private act(what: string, by: string) {
    const s = this.state; if (!s) return; if (what === 'drop' && s.ph === 'move' && by === (s.r || s.d) && this.secs(s) > 0.8) this.drop(s); if (what === 'hold' && (s.ph === 'up' || s.ph === 'carry')) s.g = Math.min(1.1, s.g + 0.07);
  }
  private drop(s: State) { s.x0 = s.x; s.z0 = s.z; this.go(s, 'drop'); }
  private host(dt: number) {
    const s = this.state!, ids = this.table.players.map((p) => p.id), e = this.secs(s); if (!ids.length) return;
    // somebody left or came in the middle: the others go on
    if (!ids.includes(s.d)) s.d = ids.find((i) => i !== s.r) ?? ids[0]; if (s.r && (!ids.includes(s.r) || s.r === s.d)) s.r = ''; if (!s.r) s.r = ids.find((i) => i !== s.d) ?? ''; for (const i of Object.keys(s.a)) if (!ids.includes(i)) delete s.a[i];
    const to = (x: number, z: number, v: number) => { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), k = Math.min(1, (v * dt) / (d || 1)); s.x += dx * k; s.z += dz * k; return d < 0.05; };
    switch (s.ph) {
      case 'ask': {
        to(REST.x, REST.z, 9); if (e < SECS.hello) for (const i of ids) s.a[i] ??= -1; const l = Object.values(s.a); if (l.length && e > SECS.hello && (l.every((v) => v >= 0) || e > SECS.answer)) { const r = l.filter((v) => v === 1).length; s.pw = r === l.length ? 2 : r ? 1 : 0; this.go(s, 'move'); } break; }
      case 'move': if (e > MOVE_TIME) this.drop(s); break;
      case 'drop': { const y = stopAt(s.pile, s.x, s.z); s.y = Math.max(y, s.y - 7.5 * dt); if (s.y <= y + 0.02) this.go(s, 'close'); break; }
      case 'close': if (e > SECS.shut) { for (const i of under(s.pile, s.x, s.z, s.pw === 2 ? 2 : 1)) { s.h.push([i, s.pile[i]]); s.pile = put(s.pile, i, ' '); } s.g = s.sl ? 1 : [0.42, 0.72, 1][s.pw]; this.go(s, 'up'); } break;
      case 'up': case 'carry': {
        if (s.pw < 2 && !s.sl) s.g -= dt * (s.h.some(([, k]) => k === 'c') ? 0.26 : 0.2);
        if (s.g <= 0 && s.h.length) { for (const [i, k] of s.h) s.pile = put(s.pile, i, k); s.h = []; s.sl++; s.y = Math.max(s.y, 14); s.ph = 'move'; s.t = this.team.now() - (MOVE_TIME - 12) * 1000; this.table.share(s, true); break; } // out it slips: once more, and now it holds
        if (s.ph === 'up') { s.y = Math.min(REST.y, s.y + 6 * dt); if (s.y >= REST.y) this.go(s, 'carry'); } else if (to(CHUTE.x + 1, CHUTE.z, 8)) this.go(s, 'let'); break; }
      case 'let': if (e > SECS.let) { s.won += s.h.map(([, k]) => k).join(''); this.go(s, 'win'); } break;
      case 'win': if (e > SECS.win) { s.h = []; if (s.n + 1 >= (ids.length > 1 ? GRABS.two : GRABS.one)) this.go(s, 'end'); else this.next(s); } break;
      case 'end': break;
    }
    if (s.ph === 'move' && s.y < REST.y) s.y = Math.min(REST.y, s.y + 6 * dt); this.table.share(s);
  }

  // ---------- what this child does ----------
  private tell(what: string) { if (this.table.host) this.act(what, this.me); else this.table.tell('do', what); }
  /** the physics step: the stick and the button */
  private steer(dt: number) {
    const s = this.state, edge = this.push && !this.was; this.was = this.push; if (!s) return; if (edge) { this.pressT = 0.2; if (s.ph === 'move' && this.me === (s.r || s.d)) this.tell('drop'); else if (s.ph === 'up' || s.ph === 'carry') { this.tell('hold'); sfx('click', { vol: 0.6 }); } }
    const o = this.own; if (this.mover(s) !== this.me) { o.x = s.x; o.z = s.z; o.vx = o.vz = 0; return; }
    const v = s.ph === 'drop' ? 3.4 : 8, k = 1 - Math.exp(-dt * 7); o.vx += (this.hand.x * v - o.vx) * k; o.vz += (-this.hand.y * v - o.vz) * k; o.x += o.vx * dt; o.z += o.vz * dt; if (s.ph === 'drop') { o.x = clamp(o.x, s.x0 - 2.6, s.x0 + 2.6); o.z = clamp(o.z, s.z0 - 2.6, s.z0 + 2.6); } o.x = clamp(o.x, -REACH.x, REACH.x); o.z = clamp(o.z, -REACH.z, REACH.z);
    if (this.table.host) { s.x = o.x; s.z = o.z; } else if ((this.ownT -= dt) <= 0) { this.ownT = 0.07; this.table.tell('at', [Math.round(o.x * 100) / 100, Math.round(o.z * 100) / 100]); }
  }
  /** everybody's question at the same moment, each on their own screen */
  private async question(s: State) {
    this.asked = s.n; const T = this.S.T, ok = await T.ask('Power for the claw!', '🕹️', s.r ? 'Both right: the GOLDEN claw takes two!' : 'Right: the GOLDEN claw takes two!'); if (!this.on || this.state?.ph !== 'ask' || this.state.n !== this.asked) return; if (ok) T.pay(1); const v = ok ? 1 : 0; if (this.table.host) this.state.a[this.me] = v; else { this.state.a[this.me] = v; this.table.tell('ans', v); }
  }
  /** something new begins: what is said, what is heard, who gets what */
  private begins(s: State, slip: boolean) {
    const T = this.S.T, at = this.machine.w(this.c.x, this.c.y, this.c.z), talk = (x: string) => { if (this.on || this.near) void say(x, GRABBO); }, two = !!s.r, drive = s.d === this.me, ride = s.r === this.me;
    switch (s.ph) {
      case 'ask': sfx('ding', { at }); if (this.on) T.title(two ? (drive ? '🕹️ You drive!' : '🪝 You ride the claw!') : `🎁 ${s.n + 1}`); talk(s.n === 0 ? 'I am Grabbo! Hungry for prizes? Give me power!' : two && this.on ? (drive ? 'Change! Now you drive!' : 'Change! Now you ride on the claw!') : 'Again! Again! More power!'); break;
      case 'move': if (slip) { sfx('boing', { at }); talk('Oopsie! It was slippery! Try again, now I hold it tight!'); if (this.on) T.title('Oops! Once more!'); } else { sfx('go', { at }); if (s.pw === 2) { T.sp.burst(at, 90, [0xffe14d, 0xffffff, 0xffa81f], 7, 0.16, -2); if (this.on) T.title('✨ GOLDEN CLAW! ✨'); } talk(s.pw === 2 ? 'Golden claw! Golden claw!' : 'Which one do you want?'); } break;
      case 'drop': sfx('whistle', { at, vol: 0.5 }); talk('Dooown we go!'); break; case 'close': sfx('close', { at }); break;
      case 'up': sfx('thump', { at }); if (s.pw < 2 && !s.sl) talk('Hold it tight! Tight, tight, tight!'); break; case 'let': sfx('open', { at }); talk('Yum!'); break;
      case 'win': {
        const o = this.machine.w(OUT.x, 4, OUT.z); this.joy = 1; sfx('win', { at: o }); sfx('cheer', { at: o, vol: 0.7 }); T.sp.burst(o, 110, undefined, 8, 0.16, -3); for (let i = 0; i < 3; i++) T.sp.firework(this.machine.w(OUT.x - 8 + i * 8, 12 + i * 2, OUT.z)); this.got = [];
        if (!this.on) break; s.h.forEach(([i, k]) => { const w = give(k, s.n * 5 + i, { learner: () => T.learner(), pay: (n) => T.pay(n), garage: () => this.T.garage(), later: (id) => { this.egg = id; }, rainbow: () => { T.sp.rainbow(this.machine.w(0, 0, 20), 0, 10, 1.6); T.sp.rain(this.machine.w(OUT.x, 6, OUT.z), 160, 6); } }); if (w) { this.got.push(w); this.won.push(w); } }); talk(`Burp! ${this.got.map((w) => w.text).join(' ')}`); break; }
      case 'end': sfx('harp', { at }); if (this.on) { const n = this.won.length, c = this.won.reduce((a, w) => a + w.coins, 0); T.title(`🎁 ${n} prizes!`); topCard.show(this.won.map((w) => w.icon).join(' '), c ? `🪙 ${c}` : null); talk(`${n} prizes! What a team! Come back soon!`); } break;
    }
  }

  // ---------- every frame ----------
  update(dt: number, p: THREE.Vector3, idle: boolean) {
    if (this.on && this.S.T.learner()?.p.name !== this.who) this.leave(); // the other child was picked
    this.table.update(); const T = this.S.T, M = this.machine, far = Math.hypot(p.x - AT.x, p.z - AT.z); this.near = far < 60; if (!this.table.players.length) this.state = null; else if (this.on && this.state && this.table.host) this.host(dt);
    if (!this.on && this.egg && idle) { const e = this.egg; this.egg = null; this.T.snack(e); }
    this.friend(dt); M.full = far < 240; if (far > 260 && !this.on) { this.seen = ''; this.pile = ''; return; } this.t += dt; const s = this.state, e = s ? this.secs(s) : 0, c = this.c; this.joy = Math.max(0, this.joy - dt * 0.25); this.pressT -= dt;
    // the heap: what is new in it falls down from the roof, what slipped falls out of the claw
    const word = this.team.get('claw:pile'), pile = s ? s.pile : goodPile(word) ? word : this.idle; if (pile !== this.pile) { if (this.pile) for (let i = 0; i < pile.length; i++) if (pile[i] !== ' ' && this.pile[i] === ' ') { const q = SLOTS[i]; this.fall.set(i, s ? { p: V(c.x, c.y - HANG, c.z), t: 0, d: 0 } : { p: V(q.x, TOP - 2, q.z), t: 0, d: 0.6 + Math.random() * 1.6 }); } this.pile = pile; }
    const slip = !!s && s.sl > this.slips, key = s ? `${s.n}${s.ph}${s.sl}` : ''; if (key !== this.seen) { if (s && (this.near || this.on)) this.begins(s, slip); this.seen = key; } this.slips = s?.sl ?? 0;
    // the claw
    const mine = !!s && this.on && this.mover(s) === this.me, k = 1 - Math.exp(-dt * 13); if (s) { c.x += ((mine ? this.own.x : s.x) - c.x) * (mine ? 1 - Math.exp(-dt * 30) : k); c.z += ((mine ? this.own.z : s.z) - c.z) * (mine ? 1 - Math.exp(-dt * 30) : k); c.y += (s.y - c.y) * k; } else { const q = this.team.now() / 1000; c.x += (Math.sin(q * 0.23) * 7 - c.x) * Math.min(1, dt); c.z += (Math.sin(q * 0.31) * 5 - c.z) * Math.min(1, dt); c.y += (REST.y - c.y) * Math.min(1, dt * 2); }
    const wide = !s ? 0.5 + Math.sin(this.t * 1.3) * 0.2 : s.ph === 'drop' || s.ph === 'let' ? 1 : s.ph === 'move' ? 0.65 : s.ph === 'close' || s.ph === 'up' || s.ph === 'carry' ? 0.12 : 0.4; c.open += (wide - c.open) * Math.min(1, dt * 7); c.gold = !!s && s.pw === 2 && s.ph !== 'ask' && s.ph !== 'win' && s.ph !== 'end'; c.sway = s?.ph === 'carry' ? 2.2 : 0.8;
    const aim = s && (s.ph === 'move' || s.ph === 'drop') ? under(pile, c.x, c.z)[0] ?? -1 : -1, a = SLOTS[aim]; M.claw(c, a ?? null, this.t);
    if (s && (this.near || this.on) && ['move', 'drop', 'up', 'carry'].includes(s.ph)) hum('motor', 0.22, s.ph === 'drop' ? 0.8 : s.ph === 'up' ? 1.2 : 1, M.w(c.x, c.y, c.z));
    // prizes that are on their way
    const loose: Loose[] = [], off = new Set<number>(); for (const [i, f] of this.fall) { f.d -= dt; if (f.d > 0) { off.add(i); continue; } f.t += dt; const q = SLOTS[i], u = Math.min(1, (f.t / 0.75) ** 2); off.add(i); loose.push({ k: pile[i], p: f.p.clone().lerp(V(q.x, q.y, q.z), u), rx: q.tilt + (1 - u) * 2, ry: q.ry + (1 - u) * 3, s: 1 }); if (u >= 1) { this.fall.delete(i); if (this.near && Math.random() < 0.4) sfx('thump', { at: M.w(q.x, q.y, q.z), vol: 0.3 }); } }
    if (s) s.h.forEach(([, k2], i) => {
      const side = s.h.length > 1 ? (i ? 1 : -1) : 0, shake = s.pw < 2 && !s.sl ? Math.max(0, 0.7 - s.g) * 0.35 : 0; if (s.ph === 'up' || s.ph === 'carry') loose.push({ k: k2, p: V(c.x + side * 1.1 + Math.sin(this.t * 31) * shake, c.y - HANG, c.z + Math.cos(this.t * 27) * shake), rx: Math.sin(this.t * 2) * 0.1, ry: i * 2 + this.t * 0.4, s: 1 });
      if (s.ph === 'let') { const y = c.y - HANG - Math.max(0, e - 0.1) ** 2 * 26; if (y > 1) loose.push({ k: k2, p: V(CHUTE.x + side * 0.9, y, CHUTE.z), rx: e * 3, ry: i * 2, s: 1 }); }
      if (s.ph === 'win') { const u = clamp((e - 0.15) / 0.8, 0, 1), gone = clamp((SECS.win - 0.3 - e) / 0.4, 0, 1); loose.push({ k: k2, p: V(OUT.x + side * 1.9 * u, 1.6 + (OUT.y + 0.4) * u + Math.sin(u * PI) * 1.6 + (u >= 1 ? Math.abs(Math.sin(e * 5)) * 0.35 : 0), 9 + (OUT.z - 9) * u), rx: (1 - u) * -4, ry: e * 1.7, s: (0.7 + 0.3 * u) * gone }); }
    }); M.prizes(pile, off, loose, aim, this.t);
    const w = s ? (s.ph === 'win' ? V(OUT.x, 3, OUT.z) : V(c.x, c.y, c.z)) : far < 90 ? V(p.x - AT.x, 1, p.z - AT.z) : V(0, 10, 90); M.face(dt, this.t, s && (s.ph === 'move' || s.ph === 'drop') ? (s.d === this.me ? this.hand : { x: clamp((s.x - c.x) * 2, -1, 1), y: clamp((c.z - s.z) * 2, -1, 1) }) : { x: 0, y: 0 }, this.pressT > 0 || s?.ph === 'close', w, this.joy);
    if (!s && this.near && idle && (this.hiT -= dt) <= 0) { this.hiT = 70; void say('Hello, hello! I am Grabbo! My tummy is full of prizes!', GRABBO); }
    if (!this.on || !s) return; if (s.ph === 'end' && e > SECS.end) { this.leave(); return; }
    if (s.ph === 'ask' && e > SECS.hello && this.asked !== s.n && s.a[this.me] === -1 && !T.ui.open) void this.question(s);
    this.child(dt, s); this.words(s, e); this.camera(dt, s);
  }
  /** a friend on the claw sits exactly on this browser's claw, not where they were a moment ago */
  private rider = ''; private riderT = 0; private sits = (m: Mate) => { m.kid?.g.position.copy(this.machine.w(this.c.x, this.c.y - 0.07, this.c.z)); };
  private friend(dt: number) {
    const s = this.state, r = s && s.r !== this.me && s.ph !== 'win' && s.ph !== 'end' ? s.r : ''; if (r !== this.rider) { const m = this.T.mate(this.rider); if (m?.place === this.sits) m.place = null; this.rider = r; this.riderT = 0; } if (!r) return;
    this.riderT += dt; const m = this.T.mate(r); if (m && this.riderT > 1.2 && !m.place) m.place = this.sits;
  }
  /** where the child is: on the chair, on the claw, or beside the prize */
  private child(dt: number, s: State) {
    const P = this.S.T.player, M = this.machine, i = this.table.players.findIndex((p) => p.me), show = s.ph === 'win' || s.ph === 'end', ride = s.r === this.me, spot = show ? 'show' : ride ? 'claw' : 'chair', c = this.c; if (spot !== this.spot) { this.spot = spot; this.hopP.copy(P.mesh.position); this.hopT = 0; sfx('jump'); }
    const to = show ? M.w(OUT.x + (i ? 4.6 : -4.6), 0.35, OUT.z + 1.4) : ride ? M.w(c.x, c.y + 0.75 - 0.05, c.z) : M.w(CHAIR.x, CHAIR.y - 0.05, CHAIR.z), face = show ? (i ? -0.35 : 0.35) : PI; this.hopT = Math.min(1, this.hopT + dt / 0.85);
    if (this.hopT < 1) { const u = this.hopT, y = show ? to.y : to.y + 0.05 - 0.82 + 0.4; P.seat = null; P.act = { emo: 'laugh', cheer: 1 }; P.carry = { x: this.hopP.x + (to.x - this.hopP.x) * u, y: this.hopP.y + (y - this.hopP.y) * u + Math.sin(u * PI) * 3, z: this.hopP.z + (to.z - this.hopP.z) * u, facing: face }; return; }
    if (show) { P.seat = null; P.act = { emo: 'laugh', cheer: 1, hop: Math.abs(Math.sin(this.t * 6)) * 0.35 }; P.carry = { x: to.x, y: to.y, z: to.z, facing: face }; return; }
    P.carry = null; P.act = null; const up = ride && (s.ph === 'drop' || s.ph === 'up' || s.ph === 'carry'), hand = this.hand, press = this.pressT > 0;
    P.seat = { x: to.x, y: to.y + 0.05, z: to.z, facing: face, pose: (kid) => { for (const j of [0, 1]) { const q = j ? 1 : -1; if (ride) { kid.arms[j].rotation.set(up ? -2.8 + Math.sin(this.t * 9 + j) * 0.12 : -0.5, 0, q * (up ? 0.35 : 0.5)); kid.elbows[j].rotation.set(up ? -0.1 : -0.7, 0, 0); } else { kid.arms[j].rotation.set(-1.15 + (j ? (press ? 0.25 : 0) : hand.y * -0.25), 0, q * (0.35 + (j ? 0 : hand.x * 0.2))); kid.elbows[j].rotation.set(-0.35, 0, 0); } } if (ride && s.ph === 'drop') kid.inner.rotation.z = -hand.x * 0.3; } };
  }
  /** the card at the top: one short line for what this child can do now */
  private words(s: State, e: number) {
    const T = this.S.T, key = T.pad() ? '✕' : 'Space', drive = s.d === this.me, two = !!s.r, n = `🎁 ${s.n + 1} / ${this.table.players.length > 1 ? GRABS.two : GRABS.one}`, left = Math.max(0, Math.ceil(MOVE_TIME - e)), dropper = !two || !drive;
    if (T.ui.open) { topCard.clear(); return; }
    switch (s.ph) {
      case 'ask': topCard.show(s.a[this.me] >= 0 && two ? `🤔 ${this.name(drive ? s.r : s.d)} is thinking...` : null, n); break;
      case 'move': topCard.show(!two ? `🕹️ Drive! ${key} = DROP` : drive ? `🕹️ Drive! ${this.name(s.r)} drops it` : `🪝 ${key} = DROP!`, `⏱ ${left} · ${n}`); break;
      case 'drop': topCard.show(dropper ? '👈 Lean to the best one! 👉' : `👀 ${this.name(s.r)} aims!`); break;
      case 'up': case 'carry': topCard.show(s.pw === 2 ? '✨ GOLDEN CLAW! ✨' : s.sl ? '💪 Now it holds!' : `Hold tight! ${key} ${key} ${key}!`, s.pw === 2 || s.sl ? null : `💪 ${'🟩'.repeat(clamp(Math.ceil(s.g * 8), 0, 8))}${'⬜'.repeat(8 - clamp(Math.ceil(s.g * 8), 0, 8))}`); break;
      case 'win': topCard.show(e > 0.9 && this.got.length ? this.got.map((w) => `<div>${w.icon} ${w.text}</div>`).join('') : null); break;
      case 'end': break; default: topCard.clear();
    }
  }
  private camera(dt: number, s: State) {
    const c = this.c, ride = s.r === this.me, eye = V(), at = V(); let fov = 48, q = 4;
    if (s.ph === 'win' || s.ph === 'end') { eye.set(OUT.x + 1, 5.6, OUT.z + 14.5); at.set(OUT.x, 3.4, OUT.z); fov = 46; q = 5; }
    else if (ride) { const low = s.ph === 'drop' || s.ph === 'close' || s.ph === 'up'; eye.set(c.x, c.y + (low ? 5.4 : 5), Math.min(c.z + 10.5, D + 7)); at.set(c.x, c.y - (low ? 2 : 3.2), c.z - 1.6); fov = 62; q = 7; }
    else if (s.ph === 'ask' || s.ph === 'move') { eye.set(c.x * 0.45, 24, D + 21.5); at.set(c.x * 0.55, FLOOR + 7.6, c.z * 0.4 - 0.5); fov = 54; }
    else { eye.set(c.x * 0.7, clamp(c.y + 3, 14, 22), D + 17); at.set(c.x * 0.92, c.y - 2.4, c.z); fov = 46; }
    eye.x += AT.x; eye.y += AT.y; eye.z += AT.z; at.x += AT.x; at.y += AT.y; at.z += AT.z; if (this.cut) { this.eye.copy(eye); this.at.copy(at); this.fov = fov; this.cut = false; } const k = 1 - Math.exp(-q * dt); this.eye.lerp(eye, k); this.at.lerp(at, k); this.fov += (fov - this.fov) * k; this.film.fov = this.fov;
  }
}
const put = (p: string, i: number, k: string) => p.slice(0, i) + k + p.slice(i + 1);
