// The way every game of the Ball Park goes, from "Hello!" to the prize. A monster beside the field knows the game; the
// child who talks to it picks what to play and calls the friend (net/invite.ts). Nobody comes: a monster plays, and the
// friend can still walk up and take its place in the middle. A question for both at the same moment comes before the game
// (who begins) and in the middle (something super for everybody who is right). One browser works the game out (`Table`).
// A game is a `Sim` (what happens, in sums) and a `Game` (how it is shown and what is said about it).
import * as THREE from 'three';
import { say, monsterVoice, type VoiceStyle } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import type { Usable } from '../interiors';
import type { Actions } from '../../engine/input';
import type { Film } from '../beach/house';
import type { Stage } from '../beach/houses';
import { shirt } from '../court/ballers';
import type { Team } from '../../net/team';
import type { Friends } from '../../net/friends';
import type { Invite } from '../../net/invite';
import { Table } from '../../net/table';
import { players } from '../../learn/engine';
import { r2 } from './feed';
import { FLOOR } from './plan';
import { clamp, pick, V, type Body, type Hands, type Setup, type Sim, type Slot, type Snap, type Tools } from './sim';
import type { Crew } from './crew';
import type { Marks } from './marks';
import type { Vests } from './vests';
import type { Shown } from './board';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

/** what the whole park shares */
export interface Park { scene: THREE.Object3D; g: THREE.Group; S: Stage; team: Team; crew: Crew; marks: Marks; vests: Vests; mates: Friends | null; invite: Invite | null; /** a game for the child begins somewhere: monsters who play on their own stop */ clear(but: Game): void }
export interface Mode { id: string; text: string; icon: string; /** said when the friend is called ("soccer against you") */ what: string }
export interface Info {
  id: string; name: string; icon: string; /** where the host stands and looks */ at: [number, number, number]; /** where the child stands afterwards */ out: [number, number, number]; look: Record<string, unknown>; voice: [number, number]; hello: string; hi: string[]; verb: string; modes: Mode[];
  /** [title, icon, note] of the question before the game and of the one in the middle */ first: [string, string, string]; half: [string, string, string]; /** what a right answer in the middle brings: with the keyboard, with a pad */ gift: [string, string]; /** the button line (ui/hud HOW) */ how: string;
  /** what they shout after a point for the child's team */ cheer: string[]; /** prizes: after so many wins, this thing, with these words */ prizes: [number, string, string][]; /** how far from the middle people still count as being there */ near?: number;
}
interface Shared { set: Setup; s: Snap }
const CREWS: [string, string][] = [['The Wobbly Socks', '🧦'], ['The Slime Rockets', '🟢'], ['The Giggle Giants', '🤣'], ['The Pizza Pirates', '🍕'], ['The Jumping Beans', '🫘'], ['The Burping Bears', '🐻'], ['The Sleepy Heads', '🛌'], ['The Moon Monkeys', '🌙'], ['The Pickle Kings', '🥒'], ['The Stinky Cheese', '🧀']];

export abstract class Game<X extends Sim = Sim> {
  readonly table: Table<Shared>; sim: X | null = null; /** the child is in it */ on = false; hype = 0; protected t = 0; /** the middle of the field */ readonly mid: THREE.Vector3;
  protected busy = false; private asking = false; private answers = new Map<string, boolean>(); private quizOn: ((id: string) => void) | null = null; private again = new Set<string>(); private ended = false; private wonBy: 0 | 1 | -1 = 0; private overT = 0; private wait = 0; private firstOnes: string[] = [];
  private keys = { jump: false, act: false, power: false }; private pad = { hold: false, turbo: false }; protected intro = 0; protected cut = true; private shakeK = 0; private eye = V(); private at = V(); private fov = 42; private film: Film = { eye: this.eye, at: this.at, fov: 42 }; private hintT = 0; private sayT = 0; private sumT = 0; private sum = ''; private shown = [0, 0];
  readonly host: any; readonly voice: VoiceStyle; protected talkT = 0; private hiT = 0; private use: Usable; /** monsters who play on their own */ private demoAt = 0; private shareT = 0;
  constructor(readonly P: Park, readonly I: Info, readonly B: { x: number; z: number; l: number; w: number }) {
    this.table = new Table<Shared>(P.team, 'ball:' + I.id, 2); this.mid = V(B.x, 0, B.z); const h = (this.host = makeMonster({ acc: 'cap', ...I.look })); shirt(h, null, 0.5); P.scene.add(h.g); h.g.position.set(I.at[0], FLOOR, I.at[1]); h.g.traverse((o: THREE.Object3D) => { o.userData.noCollide = true; }); this.voice = monsterVoice(...I.voice);
    this.use = { p: V(I.at[0], 2.3, I.at[1]), reach: 3.2, name: I.name, verb: () => { const p = this.table.players; return p.length === 1 && !p[0].me ? `Play with ${p[0].name}` : p.length ? '' : I.verb; }, use: () => { if (this.table.players.length) this.sit(); else void this.ask(); } }; this.wire();
  }
  // ---------- each game says ----------
  protected abstract make(T: Tools, set: Setup, mirror: boolean): X;
  /** the players for this kind of game: `kids` = who sits at the table */ protected abstract cast(mode: string, kids: Slot[], mon: (team: 0 | 1, role?: string) => Slot): { men: Slot[]; goal: number };
  /** the picture: where the camera wants to be */ protected abstract view(m: X, k: Body): { eye: THREE.Vector3; at: THREE.Vector3; fov: number; q: number };
  protected abstract board(b: Shown): void;
  /** everything that moves in the game: `m` is null while nobody plays */ protected abstract draw(dt: number, m: X | null, kid: THREE.Vector3): void;
  /** the numbers on the card at the end */ protected told(_k: Body): [number | undefined, string][] { return []; }
  /** the child's own arms and legs */ protected limbs(_k: Body, _kid: any) {}
  /** the score as the board shows it */ protected face(m: X, sum?: string): Shown { const icon = (t: 0 | 1) => { const k = m.team(t).filter((q) => q.kid); return m.set.mode === 'demo' ? (t ? '👾' : '😺') : k.length > 1 ? '⭐' : k.length ? k[0].name[0] : m.set.icon; }; return { a: m.score[0], b: m.score[1], ai: icon(0), bi: icon(1), sum, goal: m.set.goal }; }
  /** said when a game begins */ protected opening(m: X, foe: string, vs: boolean): string { return `${vs ? `You against ${foe}` : `Your team against ${foe}`}! First to ${m.set.goal} wins!`; }
  /** the words for something else that happens (`T.title` and `scored` are done here) */ protected demoCast(): { men: Slot[]; goal: number } | null { return null; }

  // ---------- before a game ----------
  protected get me() { return this.P.team.me.id; }
  protected get T() { return this.P.S.T; }
  get far() { return this.I.near ?? 30; }
  private get wins() { return this.T.learner()?.p.scores?.['ball-' + this.I.id] ?? 0; }
  connect() { const I = this.I; this.P.invite!.add('ball:' + I.id, { place: { name: I.name, icon: I.icon, p: V(I.at[0], 0, I.at[1] + (I.at[1] > this.B.z ? 2 : -2)), off: 2 }, come: () => this.sit() }); }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { if (this.busy || this.on) return null; const d = Math.hypot(p.x - this.use.p.x, p.z - this.use.p.z); return d < this.use.reach && this.use.verb() ? { u: this.use, d } : null; }
  press(a: Actions) { if (!this.on) return; this.pad = { hold: a.hold, turbo: a.boost }; if (a.jump) this.keys.jump = true; if (a.action) this.keys.act = true; if (a.fire) this.keys.power = true; }
  /** what the monster beside the field says */
  protected talk(text: string, secs = 2) { say(text, this.voice); this.talkT = secs; this.sayT = Math.max(this.sayT, secs); }
  async ask() {
    const T = this.T, I = this.I, inv = this.P.invite; if (this.busy || !T.learner()) return; this.busy = true; try {
      const i = I.modes.length < 2 ? 0 : await T.ui.story(I.icon, `<p style="font-size:34px;font-weight:700;margin:0">${I.name}!</p>`, I.modes.map(({ text, icon }) => ({ text, face: icon, color: '#cfe6ff' })), I.hello, 'KeyB'); if (i < 0) return; const mode = I.modes[i];
      if (!this.table.join()) return; const yes = inv?.friend ? await inv.call('ball:' + I.id, mode.what) : false; if (yes == null) { this.table.leave(); return; }
      if (yes) await inv!.waitFor(this.table); await this.begin(mode.id);
    } finally { this.busy = false; }
  }
  private sit() { if (!this.table.join()) this.T.ui.toast('Two are playing already!', 2); }
  private async begin(mode: string) { const ids = this.table.players.map((p) => p.id), first = await this.quiz('first', ids); if (!this.table.host) { this.table.leave(); return; } this.P.clear(this); this.build(this.setup(mode), false); this.firstOnes = first; this.wait = 2.6; }
  /** Everybody at the table gets a question of their own at the same moment. The ones who were right, the fastest first. */
  private async quiz(kind: 'first' | 'half', ids: string[]) { this.answers.clear(); const order: string[] = []; this.quizOn = (id) => { if (this.answers.get(id)) order.push(id); }; this.table.tell('quiz', kind); void this.question(kind); const t0 = performance.now(); while (performance.now() - t0 < 60_000 && this.table.players.some((p) => ids.includes(p.id) && !this.answers.has(p.id) && !(p.friend ?? this.P.team).asleep)) await new Promise((r) => setTimeout(r, 100)); this.quizOn = null; this.table.tell('late'); this.late(); return order; }
  private late() { if (this.asking) this.T.ui.onQuit?.(); }
  private async question(kind: 'first' | 'half') {
    const T = this.T, I = this.I; if (kind === 'half') { T.title(I.half[0]); this.talk(I.half[0]); await new Promise((r) => setTimeout(r, 900)); } const was = this.busy; this.busy = this.asking = true;
    const ok = await T.ask(...I[kind]); this.busy = was; this.asking = false; const o = this.table.players.find((p) => !p.me); if (o && !this.answers.has(o.id)) T.ui.toast(`Waiting for ${o.name}...`, 5);
    if (ok) { T.pay(1); if (kind === 'half') T.ui.toast(I.gift[T.pad() ? 1 : 0], 4); } this.answer(this.me, !!ok); this.table.tell('answer', !!ok);
  }
  private answer(id: string, ok: boolean) { this.answers.set(id, ok); this.quizOn?.(id); const m = this.sim; if (ok && m && m.phase === 'pause' && !m.mirror) { const k = m.men.find((q) => q.id === id); if (k) { k.star = 1; this.T.sp.burst(k.p.clone().add(V(0, 1.2, 0)), 90, undefined, 6, 0.13, -1); } } }
  protected small(name: string) { return players().find((p) => p.name === name)?.track === 'reading' ? 1 : 0; }
  private setup(mode: string): Setup {
    const kids = this.table.players.map((p): Slot => ({ team: 0, kid: p.id, name: p.name, kind: this.small(p.name) })), pool = this.P.crew.pick(8), [name, icon] = pick(CREWS); return { n: 1 + ((Math.random() * 1e9) | 0), mode, hard: clamp(this.wins * 0.12, 0, 1), name, icon, ...this.cast(mode, kids, (team, role) => ({ team, mon: pool.shift()!, ...(role ? { role } : {}) })) };
  }
  private wire() {
    const t = this.table; t.onState = (x) => { if (this.sim?.set.n !== x.set.n) { const p = this.sim?.me?.p, on = this.on; if (t.playing) this.P.clear(this); this.build(x.set, true, undefined, on ? p : undefined); } this.sim!.feed.add(x.s); };
    t.on('quiz', (k: 'first' | 'half') => { if (t.playing) { this.answers.clear(); void this.question(k); } }); t.on('late', () => this.late()); t.on('answer', (ok: boolean, f) => this.answer(f.id, ok));
    t.on('do', ([what, d]: [string, unknown[]], f) => this.sim?.got(f.id, what, d)); t.on('fx', (d: unknown[]) => this.effect(d)); t.on('again', (_, f) => { this.again.add(f.id); this.oncemore(); });
    t.onPlayers = () => { if (this.sim && !this.sim.mirror && this.sim.set.mode !== 'demo') this.recast(); this.oncemore(); };
    t.onHost = (x) => { const o = this.sim; if (!x || !o || !o.mirror || o.set.mode === 'demo' || x.s.ph === 'over') return; this.build(this.swap(o.set), false, x.s, o.me?.p); if (x.s.ph === 'pause') this.sim!.resume(); if (x.s.ph === 'ready') this.wait = 1; };
    t.onFull = () => this.T.ui.toast('Two are playing already!', 2);
    this.P.team.on('ball:demo:' + this.I.id, (x: Shared) => { if (t.players.length || this.on) return; this.demoAt = performance.now(); if (this.sim?.set.n !== x.set.n) this.build(x.set, true); this.sim!.feed.add(x.s); });
  }
  /** somebody came or went in the middle of a game: a child for a monster, a monster for a child */
  private swap(set: Setup): Setup {
    const at = this.table.players, men = set.men.map((m): Slot => (m.kid && !at.some((p) => p.id === m.kid) ? { team: m.team, mon: this.P.crew.pick(1, set.men.map((q) => q.mon ?? ''))[0] } : m));
    for (const p of at) if (!men.some((m) => m.kid === p.id)) { const to = set.mode === 'one' && men.some((m) => m.kid && m.team === 0) ? 1 : 0; /* (against each other stays against each other) */ let i = men.findIndex((m) => m.mon && !m.role && m.team === to); if (i < 0) i = men.findIndex((m) => m.mon && !m.role); if (i >= 0) men[i] = { team: men[i].team, kid: p.id, name: p.name, kind: this.small(p.name) }; }
    return { ...set, men, n: set.n + 1 };
  }
  private recast() { const m = this.sim!; if (m.phase === 'over') return; const set = this.swap(m.set); if (JSON.stringify(set.men) === JSON.stringify(m.set.men)) return; const ph = m.phase; this.build(set, false, m.snap(), m.me?.p); this.sim!.phase = ph === 'pause' ? 'play' : ph; }

  // ---------- what is seen and heard, here and in the other browser ----------
  private effect(d: unknown[]) {
    const m = this.sim, T = this.T; if (!m) return; const [what, a, b, c, e] = d as [string, any, any, any, any], mine = this.on;
    if (what === 'burst') T.sp.burst(V(...(a as [number, number, number])), b[0], c ?? undefined, b[1], b[2], b[3]);
    else if (what === 'sfx') sfx(a, { at: V(...(b as [number, number, number])), vol: c, rate: e });
    else if (what === 'say') { const o = m.men[a]; if (!o?.rig || this.sayT > 0 || !mine && T.player.position.distanceTo(this.mid) > this.far) return; this.sayT = 3.2; o.talk = 1.4; say(b, o.rig.voice); }
    else if (what === 'title') { if (mine && (b < 0 || m.men[b]?.own)) T.title(a); } else if (what === 'shake') { if (mine) this.shakeK = Math.max(this.shakeK, a * 0.16); } else if (what === 'hype') this.hype = Math.max(this.hype, mine ? a : a * 0.5);
    else if (what === 'score') {
      const team = a as 0 | 1, by = m.men[c]; let had = m.score[team]; if (m.mirror) { const s = Math.max(m.feed.last?.sc[team] ?? 0, had); had = s === this.shown[team] ? s + b : s; } this.sum = `${had - b} + ${b} = ${had}`; this.sumT = 2.4; const f = this.face(m, this.sum); if ('a' in f) f[team ? 'b' : 'a'] = had; this.board(f); this.shown = [...m.score]; if (!mine) return; this.point(m, team, by, e);
    } else if (what === 'over') this.over(a); else this.more(what, d.slice(1), m, mine);
  }
  /** the words after a point */
  protected point(m: X, team: 0 | 1, by: Body | undefined, how: string) { const T = this.T; if (team === m.me!.team) { const line = pick(this.I.cheer); T.title(how || (by && !by.own && by.kid ? `${by.name}: ${line}` : line)); this.talk(line, 1.6); } else if (by?.kid) T.title(how || `${by.name} scores!`); else { if (how) T.title(how); if (by?.rig && Math.random() < 0.6) { say(pick(by.spec.lines), by.rig.voice); by.talk = 1.4; this.sayT = 2.6; } } }
  /** effects of one game only (`T.fx`) */ protected more(_what: string, _d: any[], _m: X, _mine: boolean) {}
  private over(won: 0 | 1 | -1) { if (this.ended) return; const m = this.sim!; this.ended = true; this.wonBy = won; this.overT = this.on ? 3.4 : 7; if (!this.on) return; const T = this.T, good = m.me!.team === won, vs = this.versus(m); T.title(won < 0 ? 'A tie!' : good ? 'YOU WIN!' : vs ? `${m.team(won as 0 | 1)[0].name} wins!` : 'So close!'); if (good || vs) for (let i = 0; i < 6; i++) T.sp.firework(V(this.B.x - 8 + i * 3.2, 7 + (i % 3) * 1.4, this.B.z - this.B.w)); this.talk(good ? 'You win! You win! What a team!' : vs ? 'What a game! High five, you two!' : 'What a game! They got lucky! Play again?', 3); }
  protected versus(m: X) { return m.kids.some((q) => q.team === 0) && m.kids.some((q) => q.team === 1); }
  private tools(host: boolean): Tools {
    const at = (m?: Body | null) => (m ? this.sim!.men.indexOf(m) : -1), P = (p: THREE.Vector3) => [r2(p.x), r2(p.y), r2(p.z)], fx = (d: unknown[], far = true) => { if (host && far && this.P.team.friends.size && this.sim?.set.mode !== 'demo') this.table.tell('fx', d); this.effect(d); };
    return {
      me: this.me, rig: (id) => this.P.crew.get(id), where: (id) => { const m = this.P.mates?.mates.get(id); return m?.here ? { p: m.pos, face: m.facing } : null; }, out: (what, d) => { if (this.P.team.friends.size) this.table.tell('do', [what, d]); },
      burst: (p, n, cols, v, size, g) => fx(['burst', P(p), [n, v, size, g], cols ?? null], n > 5), say: (m, s) => fx(['say', at(m), s]), title: (s, m) => fx(['title', s, at(m)], !m?.own), sound: (n, p, vol = 1, rate = 1, here = false) => fx(['sfx', n, P(p), r2(vol), r2(rate)], !here), shake: (k) => fx(['shake', k]), hype: (k) => fx(['hype', k]),
      scored: (t, pts, by, how) => fx(['score', t, pts, at(by), how]), over: (won) => fx(['over', won]), half: () => void this.halfTime(), fx: (what, ...d) => fx([what, ...d]),
    };
  }
  private async halfTime() { const m = this.sim!; if (m.set.mode === 'demo') { m.resume(); return; } await this.quiz('half', m.kids.map((k) => k.id!)); this.sim?.resume(); }

  // ---------- a game ----------
  /** A game with these players. `mirror`: another browser works it out. `from` = go on from there. */
  private build(set: Setup, mirror: boolean, from?: Snap, at?: THREE.Vector3) {
    const was = this.sim?.set.mode === set.mode && this.on; this.clear(); this.ended = false; this.again.clear(); for (const q of set.men) if (q.mon) this.P.crew.take(this.P.crew.get(q.mon), this); const m = (this.sim = this.make(this.tools(!mirror), set, mirror)); if (from) m.load(from); if (at && m.me) m.me.p.copy(at).setY(0); if (m.me) this.enter(!was || !from && !at); else if (this.on) this.leave(); this.redraw();
  }
  protected redraw(sum?: string) { const m = this.sim; if (!m) { this.board({ text: this.I.name.toUpperCase() }); return; } this.shown = [...m.score]; this.board(this.face(m, sum)); }
  private enter(fresh: boolean) {
    const T = this.T, m = this.sim!; this.on = true; if (fresh) { this.intro = 2.6; this.cut = true; this.hintT = 0; this.hype = 1; const vs = this.versus(m), foe = m.team(m.me!.team ? 0 : 1), who = vs ? foe.find((q) => q.kid)!.name : m.set.name; T.title(vs ? `Against ${who}!` : `${who}!`); this.talk(this.opening(m, who, vs), 3); } this.keys = { jump: false, act: false, power: false };
    this.P.S.hold = { verb: '', how: this.I.how, off: () => this.leave(), shot: () => this.film, step: (dt, x, y) => { const q = this.sim; if (!this.on || !q?.me) return false; const a = this.keys, busy = T.ui.open || this.intro > 0; q.hands = { x: busy ? 0 : x, z: busy ? 0 : -y, hold: this.pad.hold && !busy, jump: a.jump && !busy, act: a.act && !busy, turbo: this.pad.turbo, power: a.power && !busy }; this.steer(q.hands, q.me); this.keys = { jump: false, act: false, power: false }; this.intro = Math.max(0, this.intro - dt); this.run(q, dt); this.carry(q.me); return true; } };
  }
  /** a game seen from another side turns the stick */ protected steer(_h: Hands, _k: Body) {}
  private run(m: X, dt: number) { if (!m.mirror && m.phase === 'ready' && (this.wait -= dt) <= 0) { m.phase = 'play'; m.begin(this.firstOnes); } m.step(dt); }
  /** the child stands where the game says, and moves the arms the way the game says */
  private carry(k: Body) {
    const P = this.T.player, air = !k.grounded, q = k.q; P.carry = { x: k.p.x, y: k.p.y + FLOOR, z: k.p.z, facing: k.face, vx: air ? 0 : k.vx, vz: air ? 0 : k.vz }; P.act = { emo: q.emo, cheer: q.cheer, scale: k.size };
    P.arms = (kid) => { if (q.flip) { kid.inner.rotation.x = q.flip; const c = 1; kid.inner.position.y = c - Math.cos(q.flip) * c; kid.inner.position.z = -Math.sin(q.flip) * c; } if (q.spin) kid.inner.rotation.y = q.spin; if (q.tilt) kid.inner.rotation.z = q.tilt; if (air) { for (const i of [0, 1]) kid.arms[i].rotation.set(-2.7, 0, (i ? 1 : -1) * 0.25); kid.legs[0].rotation.x = -0.9; kid.legs[1].rotation.x = 0.25; kid.knees[0].rotation.x = 1.3; kid.knees[1].rotation.x = 0.7; } this.limbs(k, kid); };
  }
  private clear() { this.sim = null; this.P.crew.free(this); if (this.on) { this.P.marks.off(); this.P.vests.off(); } }
  /** monsters who play on their own make room */
  stopDemo() { if (!this.on && this.sim?.set.mode === 'demo') { this.clear(); this.redraw(); } }
  /** the child is far away */ rest() { if (this.on) return; if (this.sim) { this.clear(); this.redraw(); } if (this.table.playing && !this.busy) this.table.leave(); }
  leave() {
    if (!this.on) return; const T = this.T, P = T.player, o = this.I.out; this.clear(); this.on = false; this.P.S.hold = null; P.carry = null; P.arms = null; P.act = null; this.table.leave(); P.teleport(o[0], FLOOR + 0.2, o[1], o[2]); T.cam.yaw = o[2]; T.cam.pitch = 0.36; this.redraw();
  }
  private async finish() {
    const T = this.T, I = this.I, L = T.learner(), m = this.sim!, me = m.me!, won = me.team === this.wonBy, vs = this.versus(m); let coins = won ? 6 + Math.round(m.set.hard * 6) : vs ? 5 : 3, line = '';
    if (L) { const sc = (L.p.scores ??= {}), f = (L.p.found ??= []), id = `ball:${I.id}:${m.set.mode}`; if (won && !f.includes(id)) { f.push(id); coins += 5; } if (won) { const n = (sc['ball-' + I.id] = (sc['ball-' + I.id] ?? 0) + 1); for (const [at, thing, text] of I.prizes) if (n >= at && !L.p.owned.includes(thing)) { L.p.owned.push(thing); line = text; } } T.pay(coins); L.save(); }
    const told = this.told(me).filter(([n]) => n).map(([n, w]) => `${n} ${w}${n === 1 ? '' : 's'}`).join(' · '), a = m.score[me.team], b = m.score[1 - me.team];
    this.busy = true; const j = await T.ui.story(won ? '🏆' : vs ? '🤝' : I.icon, `<p style="font-size:40px;font-weight:700;margin:0">${this.endLine(m, `${a} : ${b}`)}</p>${told ? `<p style="font-size:26px;margin:6px 0 0">${told}</p>` : ''}<p style="font-size:26px;margin:6px 0 0">🪙 +${coins}${line ? '<br>' + line : ''}</p>`, [{ text: 'Play again', face: I.icon, color: '#9be15d', good: true }, { text: 'Done', face: '👋', color: '#ffd9a0' }], `${won ? `You win ${a} to ${b}!` : 'Good game!'} ${line.replace(/[^\w !.:,']/g, '')}`); this.busy = false;
    if (!this.on) return; if (j !== 0) { this.leave(); return; } this.again.add(this.me); this.table.tell('again'); const o = this.table.players.find((p) => !p.me); if (o && !this.again.has(o.id)) T.ui.toast(`Waiting for ${o.name}...`, 4); this.oncemore();
  }
  protected endLine(_m: X, score: string) { return score; }
  /** once everybody at the table wants to, the next game starts: the same kind, other monsters */
  private oncemore() { const m = this.sim, p = this.table.players; if (!m || m.phase !== 'over' || !this.on || this.busy || !this.table.host || !p.every((q) => this.again.has(q.id))) return; this.again.clear(); void this.begin(m.set.mode); }

  // ---------- every frame ----------
  /** monsters begin to play on their own (only one game of the park at a time) */
  demo() { const d = this.demoCast(); if (!d || this.sim || this.on || this.busy || this.table.players.length) return false; this.build({ n: 1 + ((Math.random() * 1e9) | 0), mode: 'demo', hard: 0.6, name: '', icon: '', ...d }, false); this.wait = 0.5; return true; }
  update(dt: number, kid: THREE.Vector3, play: boolean, /** this browser decides what monsters do on their own */ boss: boolean, /** the friend is about */ near: boolean) {
    this.t += dt; const t = this.t, T = this.T; this.hype = Math.max(0, this.hype - dt * 0.55); this.sayT = Math.max(0, this.sayT - dt); this.talkT = Math.max(0, this.talkT - dt); if (this.sumT > 0 && (this.sumT -= dt) <= 0) this.redraw(); this.table.update();
    let m = this.sim; const demo = m?.set.mode === 'demo', at = this.table.players.length; if (m && !this.on && (demo ? at > 0 || m.mirror && (boss || performance.now() - this.demoAt > 1500) : !at)) { this.clear(); this.redraw(); m = null; }
    if (m) {
      if (!this.on) this.run(m, Math.min(dt, 0.05)); if (m.mirror && (m.score[0] !== this.shown[0] || m.score[1] !== this.shown[1])) this.redraw(this.sumT > 0 ? this.sum : undefined);
      if (!m.mirror) { if (!demo && this.table.host) this.table.share({ set: m.set, s: m.snap() }); else if (demo && near && (this.shareT -= dt) <= 0) { this.shareT = 0.09; this.P.team.tell('ball:demo:' + this.I.id, { set: m.set, s: m.snap() }); } }
      if (this.overT > 0 && (this.overT -= dt) <= 0) { if (this.on) void this.finish(); else if (demo) { this.clear(); this.redraw(); m = null; } }
    }
    if (m) {
      m.pose(dt, t); if (this.on) { const k = m.me!; this.P.marks.show(t, m.men, k, this.intro <= 0 && this.arrow(m)); m.kids.slice(0, 2).forEach((q, i) => this.P.vests.put(i, q.own ? T.player.kid : this.P.mates?.mates.get(q.id!)?.kid, q.team)); if (k.star >= 1 && m.phase === 'play' && this.superNow(m, k) && (this.hintT -= dt) <= 0) { this.hintT = 6; T.ui.toast(this.I.gift[T.pad() ? 1 : 0], 2.4); } }
    }
    this.draw(dt, m, kid); if (this.on && m) this.camera(dt, m); this.stand(dt, t, kid, play);
  }
  protected arrow(_m: X) { return true; }
  /** the super thing can be used at this moment (else no hint) */ protected superNow(_m: X, _k: Body) { return true; }
  private camera(dt: number, m: X) {
    const k = m.me!; let { eye, at, fov, q } = this.view(m, k); if (this.intro > 0.35) { const u = 1 - (this.intro - 0.35) / 2.25, f = m.team(k.team ? 0 : 1), c = V(); for (const b of f) c.addScaledVector(b.p, 1 / f.length); const s = Math.sign(this.B.x - c.x) || 1; eye = V(c.x + s * (6.4 - u * 1.2), 1.7, c.z + 4.4 - u * 3.4); at = V(c.x, 1.15, c.z); fov = 50; q = 30; }
    if (this.cut) { this.eye.copy(eye); this.at.copy(at); this.fov = fov; this.cut = false; } const s = 1 - Math.exp(-q * dt); this.eye.lerp(eye, s); this.at.lerp(at, s); this.fov += (fov - this.fov) * s; this.shakeK = Math.max(0, this.shakeK - dt * 0.35); this.film = { eye: this.eye, at: this.at, fov: this.fov, ...(this.shakeK > 0 ? { shake: this.shakeK } : {}) };
  }
  /** the monster beside the field */
  private stand(dt: number, t: number, kid: THREE.Vector3, play: boolean) {
    const [x, z, ry] = this.I.at, d = Math.hypot(kid.x - x, kid.z - z), near = !this.on && d < 11, b = this.sim?.eye; this.host.g.rotation.y = near ? Math.atan2(kid.x - x, kid.z - z) : ry; poseMonster(this.host, t, { emo: 'happy', talk: this.talkT > 0 ? 1 : 0, waveR: near ? 0.55 + 0.45 * Math.sin(t * 6) : 0, cheer: this.hype * 0.8, hop: this.hype > 0.4 ? Math.abs(Math.sin(t * 9)) * 0.2 : 0, lookAt: near ? [kid.x, kid.y + 1.3, kid.z] : b ? [b.x, b.y + FLOOR, b.z] : undefined });
    if (near && play && !this.table.players.length && (this.hiT -= dt) <= 0) { this.hiT = 60; this.talk(pick(this.I.hi)); }
  }
}
