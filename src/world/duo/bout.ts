// A silly fight in a round ring, for the sword play and for the robot battles: who stands where, who hits whom, what is
// still on. Nobody gets hurt: every hit only knocks a piece of funny armor off, whoever has none left sits down laughing.
// How the two browsers share it:
//   - each child is moved by its own browser (no waiting for anybody), monsters are moved by the host
//   - who swings decides if it hit (that is what this child saw); when a monster swings, the child it swings at decides,
//     so jumping away in time always works
//   - the host counts the pieces and says what comes next (`Shared`); a new host goes on from the last word
import type { Seat, Table } from '../../net/table';
import type { Team } from '../../net/team';

export type MoveId = 'go' | 'wind' | 'swing' | 'dodge' | 'super' | 'hit' | 'down';
const IDS: MoveId[] = ['go', 'wind', 'swing', 'dodge', 'super', 'hit', 'down'];
export type Phase = 'ready' | 'count' | 'fight' | 'half' | 'over';
export type Mode = 'versus' | 'monsters';
export interface Rules {
  /** how big the ring is, and one who fights */ R: number; r: number; speed: number; dash: number;
  /** how far a hit reaches, and how far to the side (radians) */ range: number; arc: number; superR: number;
  pieces: number; dur: Record<MoveId, number>; /** from when to when in a swing it hits */ strike: [number, number];
  /** monsters of each round, for one and for two children; the last round has the boss */ waves: [number[], number[]];
  /** where one side stands at the start, from the middle */ start: number;
}
/** [who, side, what is in the hand, pieces left, star ready, boss] */
type Row = [string, number, number, number, number, number];
export interface Shared { id: number; phase: Phase; /** the shared clock when it began */ t: number; mode: Mode; wave: number; men: Row[]; /** who answered */ ok: string[]; /** the question in the middle was asked */ mid: boolean; win: number }

export class Man {
  side = 0; kind = 0; left = 5; star = 0; boss = false; x = 0; z = 0; face = 0; vx = 0; vz = 0; move: MoveId = 'go'; t = 0; /** counts the moves, so the others see each one */ n = 0; safe = 0; /** a swing from the other side every time */ flip = false;
  done = new Set<string>(); tx = 0; tz = 0; tf = 0; age = 0; fresh = true; ai = { wait: 1, turn: 1, side: 1 }; /** down: seconds until up again */ rest = 0; goal: { x: number; z: number } | null = null; clang = 0;
  constructor(readonly who: string) {}
  get kid() { return !this.who.startsWith('m:'); }
  get size() { return this.boss ? 1.5 : 1; }
}
export interface Hands { x: number; y: number; swing: boolean; dodge: boolean; power: boolean }
export interface View {
  phase(p: Phase, s: Shared): void; swing(m: Man): void; hit(a: Man | undefined, v: Man, pieces: number): void; clang(a: Man, b: Man): void; miss(m: Man): void;
  /** pieces fell off (or came back) */ pieces(m: Man, was: number): void; came(m: Man): void; gone(m: Man): void; /** a new round of monsters */ round(n: number, last: boolean): void;
}
const TAU = Math.PI * 2, wrap = (a: number) => a - TAU * Math.round(a / TAU), r2 = (x: number) => Math.round(x * 100) / 100, clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class Bout {
  s: Shared | null = null; readonly men = new Map<string, Man>(); /** how good the monsters are, 0..1 */ hard = 0; private seen = 0; private sendT = 0; private sent = ''; private press = { swing: 0, dodge: 0, power: 0 }; private waitT = 0; private last = '';
  constructor(readonly team: Team, readonly table: Table<Shared>, readonly K: Rules, private view: View) {
    table.onState = (s) => this.take(s); table.onHost = (s) => { if (s) { this.s = structuredClone(s); this.take(this.s); this.seats(table.players); } };
    table.onPlayers = (p) => this.seats(p);
    table.on('f', (l: [string, number, number, number, number, number, number, number][]) => { for (const [who, x, z, f, mv, n, vx, vz] of l) { const m = this.men.get(who); if (!m || this.mine(m)) continue; m.tx = x; m.tz = z; m.tf = f; m.vx = vx; m.vz = vz; m.age = 0; if (m.fresh) { m.x = x; m.z = z; m.face = f; m.fresh = false; } if (m.n !== n) { m.n = n; m.move = IDS[mv] ?? 'go'; m.t = 0.05; m.done.clear(); if (m.move === 'swing' || m.move === 'super') { m.flip = !m.flip; this.view.swing(m); } } } });
    table.on('hit', (d) => this.onHit(d)); table.on('clang', (d) => this.onClang(d));
    table.on('ok', ([kind, right]: [number, boolean], from) => this.answered(from.id, kind, right));
  }
  /** somebody plays, and it was heard of lately */ get live() { return !!this.s && (this.table.playing || performance.now() - this.seen < 4000) && this.table.players.length > 0; }
  get me() { return this.men.get(this.team.me.id) ?? null; }
  /** this browser moves it */ mine(m: Man) { return m.kid ? m.who === this.team.me.id && this.table.playing : this.table.host; }
  /** seconds since this part began */ get since() { return this.s ? (this.team.now() - this.s.t) / 1000 : 0; }
  foes(m: Man) { return [...this.men.values()].filter((o) => o.side !== m.side && o.left > 0 && o.move !== 'down'); }

  // ---------- the host ----------
  /** a new match with everybody at the table */
  begin(mode: Mode, hard: number) {
    if (!this.table.host) return; this.hard = hard; const p = this.table.players, m = p.length < 2 ? 'monsters' : mode, men: Row[] = p.map((q, i) => [q.id, m === 'versus' ? i : 0, this.men.get(q.id)?.kind ?? 0, this.K.pieces, 0, 0]);
    this.men.clear(); this.say({ id: (Math.random() * 1e9) | 0, phase: 'ready', t: this.team.now(), mode: m, wave: 0, men: m === 'monsters' ? [...men, ...this.monsters(0, p.length)] : men, ok: [], mid: false, win: -1 });
  }
  private monsters(w: number, kids: number): Row[] { const list = this.K.waves[kids > 1 ? 1 : 0], boss = w === list.length - 1; return Array.from({ length: list[w] }, (_, i) => [`m:${w}${i}`, 1, (w * 3 + i * 5 + 1) % 8, boss && i === 0 ? this.K.pieces + 2 : 2 + Math.min(w, 1) + (this.hard > 0.5 ? 1 : 0), 0, boss && i === 0 ? 1 : 0] as Row); }
  private say(s: Shared, now = true) { this.s = s; this.take(s); this.table.share(s, now); }
  private go(phase: Phase, more: Partial<Shared> = {}) { this.say({ ...this.s!, ...more, phase, t: this.team.now() }); }
  /** somebody came or left in the middle */
  private seats(p: Seat[]) {
    const s = this.s; if (!s || !this.table.host || !p.length) return; const ids = p.map((q) => q.id); let men = s.men.filter(([w]) => w.startsWith('m:') || ids.includes(w)), mode = s.mode; const lost = men.length < s.men.length;
    // whoever is left alone in a duel plays on against a monster, a second child helps against the monsters
    if (lost && mode === 'versus' && s.phase !== 'over') { mode = 'monsters'; men = men.map((r) => [r[0], 0, r[2], r[3], r[4], r[5]]); men.push(...this.monsters(0, 1)); return this.say({ ...s, mode, men, wave: 0 }); }
    for (const id of ids) if (!men.some((r) => r[0] === id) && s.phase !== 'over') { men.unshift([id, mode === 'versus' ? 1 - (men[0]?.[1] ?? 1) : 0, 0, this.K.pieces, 0, 0]); }
    if (JSON.stringify(men) !== JSON.stringify(s.men)) this.say({ ...s, men }); if (s.phase === 'ready' || s.phase === 'half') this.check();
  }
  /** a child picked and answered (also this one) */
  answer(kind: number, right: boolean) { if (this.table.host) this.answered(this.team.me.id, kind, right); else this.table.tell('ok', [kind, right]); }
  private answered(id: string, kind: number, right: boolean) { const s = this.s; if (!s || !this.table.host || s.phase !== 'ready' && s.phase !== 'half' || s.ok.includes(id)) return; this.say({ ...s, ok: [...s.ok, id], men: s.men.map((r) => (r[0] === id ? [r[0], r[1], kind, r[3], right ? 1 : r[4], r[5]] : r)) }); this.check(); }
  private check() { const s = this.s!; if ((s.phase === 'ready' || s.phase === 'half') && s.men.every((r) => r[0].startsWith('m:') || s.ok.includes(r[0]) || this.since > 6 && this.dozes(r[0]))) this.go('count'); }
  /** the window of this player is covered: nobody waits for an answer from there */ private dozes(id: string) { return id === this.team.me.id ? this.team.asleep : !!this.team.friends.get(id)?.asleep; }
  private rule(dt: number) {
    const s = this.s!, up = (side: number) => s.men.filter((r) => r[1] === side && r[3] > 0).length;
    if (s.phase === 'ready' || s.phase === 'half') { if (this.since > 75) return this.go('count'); this.check(); if (this.s !== s) return; } if (s.phase === 'count' && this.since > 3) return this.go('fight', { men: s.men.map((r) => [r[0], r[1], r[2], r[3], 0, r[5]] as Row) }); if (s.phase !== 'fight') return;
    if (s.mode === 'versus') { const l = s.men.find((r) => r[3] <= 0); if (l) return this.go('over', { win: 1 - l[1] }); if (!s.mid && s.men.some((r) => r[3] <= Math.ceil(this.K.pieces / 2) - 1)) return this.go('half', { mid: true, ok: [] }); return; }
    // the children get up again after a moment: nobody is out
    for (const m of this.men.values()) if (m.kid && m.left <= 0 && (m.rest += dt) > 3.5) { m.rest = 0; return this.say({ ...s, men: s.men.map((r) => (r[0] === m.who ? [r[0], r[1], r[2], 3, r[4], r[5]] : r)) }); }
    if (up(1)) { this.waitT = 0; return; } if ((this.waitT += dt) < 1.3) return; this.waitT = 0; const kids = s.men.filter((r) => !r[0].startsWith('m:')), list = this.K.waves[kids.length > 1 ? 1 : 0], w = s.wave + 1;
    if (w >= list.length) return this.go('over', { win: 0 }); const men = [...kids, ...this.monsters(w, kids.length)]; if (w === list.length - 1 && !s.mid) this.go('half', { mid: true, ok: [], wave: w, men }); else this.say({ ...s, wave: w, men });
  }

  // ---------- everybody ----------
  private take(s: Shared) {
    const o = this.last, isNew = !!s && !o.startsWith(s.id + ':'); this.seen = performance.now(); this.s = s; if (isNew) for (const m of [...this.men.values()]) { this.men.delete(m.who); this.view.gone(m); }
    const n = [0, 0], all = [0, 0]; for (const r of s.men) all[r[1]]++;
    for (const [who, side, kind, left, star, boss] of s.men) {
      let m = this.men.get(who); const k = n[side]++; if (!m) { m = new Man(who); m.side = side; m.left = left; m.boss = !!boss; m.kind = kind; this.men.set(who, m); const a = this.home(side, k, all[side]); m.x = m.tx = a.x; m.z = m.tz = a.z; m.face = m.tf = a.f; m.ai.wait = 1 + Math.random(); if (s.phase === 'fight') { m.x *= 1.5; m.tx = m.x; } this.view.came(m); }
      m.side = side; m.kind = kind; m.boss = !!boss; if (s.phase === 'count' && star) m.star = 1; if (left !== m.left) { const was = m.left; m.left = left; this.view.pieces(m, was); if (this.mine(m)) { if (left <= 0) this.set(m, 'down'); else if (was <= 0) this.set(m, 'go'); } }
    }
    for (const m of [...this.men.values()]) if (!s.men.some((r) => r[0] === m.who)) { this.men.delete(m.who); this.view.gone(m); }
    const now = `${s.id}:${s.phase}:${s.t}`; if (now !== o) { this.last = now; const w = `${s.id}:${s.wave}`; if (s.phase === 'count') { const c = [0, 0]; for (const r of s.men) { const m = this.men.get(r[0])!, h = this.home(m.side, c[m.side]++, all[m.side]); if (this.mine(m)) { m.goal = h; if (m.left > 0) this.set(m, 'go'); } } } this.view.phase(s.phase, s); this.wave = w; }
    else if (this.wave !== `${s.id}:${s.wave}`) { this.wave = `${s.id}:${s.wave}`; this.view.round(s.wave, s.wave === this.K.waves[0].length - 1); }
  }
  private wave = '';
  home(side: number, k: number, of: number) { const s = side ? 1 : -1, z = (k - (of - 1) / 2) * Math.min(this.K.R * 0.55, this.K.r * 5); return { x: s * this.K.start, z, f: side ? -Math.PI / 2 : Math.PI / 2 }; }
  set(m: Man, id: MoveId) { m.move = id; m.t = 0; m.n = (m.n + 1) % 1000; m.done.clear(); if (id === 'swing' || id === 'super') { m.flip = !m.flip; this.view.swing(m); } this.sendT = 0; }
  private tell(what: string, d: any) { this.table.tell(what, d); if (what === 'hit') this.onHit(d); else this.onClang(d); }
  private onHit(d: { a: string; v: string; x: number; z: number; p: number }) {
    const v = this.men.get(d.v), s = this.s; if (!v || !s || s.phase !== 'fight' || v.safe > 0 || v.left <= 0) return; v.safe = v.kid ? 1.15 : 0.7; const a = this.men.get(d.a); this.view.hit(a, v, d.p); if (this.mine(v)) { this.set(v, 'hit'); const k = (v.boss ? 0.5 : 1) * (d.p > 1 ? 1.5 : 1) * this.K.dash; v.vx = d.x * k; v.vz = d.z * k; }
    if (this.table.host) this.say({ ...s, men: s.men.map((r) => (r[0] === d.v ? [r[0], r[1], r[2], Math.max(0, r[3] - d.p), r[4], r[5]] : r)) });
  }
  private onClang(d: { a: string; b: string }) { const a = this.men.get(d.a), b = this.men.get(d.b); if (!a || !b || a.clang > 0 || b.clang > 0) return; a.clang = b.clang = 0.5; this.view.clang(a, b); const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; for (const [m, s] of [[a, -1], [b, 1]] as const) if (this.mine(m)) { this.set(m, 'go'); m.vx = (x / l) * s * this.K.dash * 0.7; m.vz = (z / l) * s * this.K.dash * 0.7; m.safe = Math.max(m.safe, 0.25); } }

  /** one step (60 a second for who plays, once a frame for who watches) */
  step(dt: number, h: Hands | null) {
    const s = this.s; if (!s) return; if (h) for (const k of ['swing', 'dodge', 'power'] as const) this.press[k] = h[k] ? 0.18 : Math.max(0, this.press[k] - dt); if (this.table.host) this.rule(dt); const me = this.me;
    for (const m of this.men.values()) {
      m.safe = Math.max(0, m.safe - dt); m.clang = Math.max(0, m.clang - dt); m.t += dt; if (m.t > this.K.dur[m.move] && m.move !== 'go') { if (this.mine(m)) { if (m.move === 'wind') this.set(m, 'swing'); else if (m.move !== 'down') this.set(m, 'go'); } }
      if (!this.mine(m)) { m.age += dt; const q = Math.min(1, dt * 13), a = Math.min(m.age, 0.25); m.x += (m.tx + m.vx * a - m.x) * q; m.z += (m.tz + m.vz * a - m.z) * q; m.face += wrap(m.tf - m.face) * q; }
      else if (m === me) this.child(m, dt, h); else this.monster(m, dt);
    }
    if (s.phase === 'fight') this.strikes(me); this.send();
  }
  private child(m: Man, dt: number, h: Hands | null) {
    if (this.s!.phase === 'over') m.face -= wrap(m.face) * Math.min(1, dt * 5); // to the camera
    const K = this.K, on = this.s!.phase === 'fight'; let x = on && h ? h.x : 0, y = on && h ? h.y : 0; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    if (on && m.move === 'go') {
      m.goal = null; const foe = this.near(m);
      if (this.press.power > 0 && m.star >= 1) { this.press.power = 0; m.star = 0; this.set(m, 'super'); }
      else if (this.press.dodge > 0) { this.press.dodge = 0; const back = l < 0.2; let dx = x, dz = -y; if (back) { dx = -Math.sin(m.face); dz = -Math.cos(m.face); } else { const q = Math.hypot(dx, dz); dx /= q; dz /= q; } this.set(m, 'dodge'); m.vx = dx * K.dash; m.vz = dz * K.dash; m.safe = Math.max(m.safe, K.dur.dodge * 0.9); }
      else if (this.press.swing > 0) { this.press.swing = 0; if (foe && foe.d < K.range * 2.2) m.face = Math.atan2(foe.m.x - m.x, foe.m.z - m.z); this.set(m, 'swing'); if (foe && foe.d > K.range * 0.6 && foe.d < K.range * 2) { m.vx = Math.sin(m.face) * K.speed * 1.2; m.vz = Math.cos(m.face) * K.speed * 1.2; } }
    }
    const walk = m.move === 'go' && on, k = walk ? 12 : m.move === 'super' ? 5 : 5, sp = m.move === 'super' ? K.speed * 0.9 : walk ? K.speed : 0; if (m.goal) this.toGoal(m, dt); else { const q = 1 - Math.exp(-k * dt), keep = m.move === 'dodge' ? 1 - Math.exp(-2.4 * dt) : q; m.vx += (x * sp - m.vx) * keep; m.vz += (-y * sp - m.vz) * keep; }
    if (walk) { const foe = this.near(m), v = Math.hypot(m.vx, m.vz), f = foe && foe.d < K.range * 2.6 ? Math.atan2(foe.m.x - m.x, foe.m.z - m.z) : v > 0.6 ? Math.atan2(m.vx, m.vz) : m.face; m.face += wrap(f - m.face) * Math.min(1, dt * 11); }
    this.slide(m, dt);
  }
  /** back to the start place before the bell */
  private toGoal(m: Man, dt: number) { const g = m.goal!, x = g.x - m.x, z = g.z - m.z, d = Math.hypot(x, z), v = Math.min(this.K.speed * 1.3, d * 5); m.vx = d > 0.02 ? (x / d) * v : 0; m.vz = d > 0.02 ? (z / d) * v : 0; const f = d > 0.5 ? Math.atan2(x, z) : m.side ? -Math.PI / 2 : Math.PI / 2; m.face += wrap(f - m.face) * Math.min(1, dt * 9); }
  near(m: Man) { let b: { m: Man; d: number } | null = null; for (const o of this.foes(m)) { const d = Math.hypot(o.x - m.x, o.z - m.z); if (!b || d < b.d) b = { m: o, d }; } return b; }
  private monster(m: Man, dt: number) {
    const K = this.K, A = m.ai, on = this.s!.phase === 'fight'; if (m.move === 'go' && !on && m.goal) { this.toGoal(m, dt); this.slide(m, dt); return; } let wx = 0, wz = 0; const foe = on ? this.near(m) : null;
    if (on) m.goal = null; if (foe && m.move === 'go') {
      const x = foe.m.x - m.x, z = foe.m.z - m.z, d = foe.d || 1, reach = K.range * (m.boss ? 1.1 : 0.85), sp = K.speed * (0.5 + this.hard * 0.22) * (m.boss ? 0.85 : 1); A.wait -= dt; if ((A.turn -= dt) <= 0) { A.turn = 1 + Math.random() * 1.6; A.side = Math.random() < 0.5 ? -1 : 1; }
      const want = A.wait > 0 ? reach * 1.65 : reach * 0.8, k = clamp((d - want) / 1.2, -1, 1), o = A.wait > 0 ? 0.55 * A.side : 0; wx = ((x / d) * k - (z / d) * o) * sp; wz = ((z / d) * k + (x / d) * o) * sp; m.face += wrap(Math.atan2(x, z) - m.face) * Math.min(1, dt * 7);
      // it hops away now and then; only one winds up at a time
      if (foe.m.move === 'swing' && foe.m.t < 0.1 && d < K.range * 1.3 && Math.random() < (0.05 + this.hard * 0.12) * dt * 60 * 0.4) { this.set(m, 'dodge'); m.vx = (-x / d) * K.dash; m.vz = (-z / d) * K.dash; m.safe = K.dur.dodge; }
      else if (A.wait <= 0 && d < reach && ![...this.men.values()].some((q) => q !== m && (q.move === 'wind' || q.move === 'swing') && !q.kid)) { A.wait = (1.5 - this.hard * 0.7) + Math.random() * 1.4; this.set(m, 'wind'); }
    }
    const q = 1 - Math.exp(-(m.move === 'dodge' ? 2.4 : 6) * dt); m.vx += (wx - m.vx) * q; m.vz += (wz - m.vz) * q; if (m.move === 'swing' && m.t < 0.12) { m.vx = Math.sin(m.face) * K.speed; m.vz = Math.cos(m.face) * K.speed; } this.slide(m, dt);
  }
  private slide(m: Man, dt: number) {
    m.x += m.vx * dt; m.z += m.vz * dt; for (const o of this.men.values()) if (o !== m && o.move !== 'down' && m.move !== 'dodge') { const x = m.x - o.x, z = m.z - o.z, d = Math.hypot(x, z) || 0.01, r = this.K.r * (m.size + o.size); if (d < r) { m.x += (x / d) * (r - d) * 0.5; m.z += (z / d) * (r - d) * 0.5; } }
    const d = Math.hypot(m.x, m.z), R = this.K.R - this.K.r * m.size; if (d > R) { const nx = m.x / d, nz = m.z / d, v = m.vx * nx + m.vz * nz; m.x = nx * R; m.z = nz * R; if (v > 0) { m.vx -= nx * v * 1.6; m.vz -= nz * v * 1.6; } } // the pillows push back
  }
  private reach(a: Man, v: Man, round: boolean) { const K = this.K, x = v.x - a.x, z = v.z - a.z, d = Math.hypot(x, z), lost = a.kid ? K.pieces - a.left : 0, far = (round ? K.superR : K.range * (1 + lost * 0.07)) * (a.boss ? 1.25 : 1) + K.r * (v.size - 1); return d < far && (round || d < K.r * 2.2 || Math.abs(wrap(Math.atan2(x, z) - a.face)) < K.arc) ? { x: x / (d || 1), z: z / (d || 1) } : null; }
  private strikes(me: Man | null) {
    const K = this.K; for (const a of this.men.values()) {
      const big = a.move === 'super'; if (!big && (a.move !== 'swing' || a.t < K.strike[0] || a.t > K.strike[1] + 0.06)) continue; if (big && (a.t < 0.15 || a.t > K.dur.super - 0.1)) continue;
      // a child's own swing is looked at here; a monster's swing by the child it could hit
      if (a.kid ? a !== me : !me) continue; for (const v of a.kid ? this.foes(a) : a.side !== me!.side && me!.left > 0 ? [me!] : []) {
        if (a.done.has(v.who)) continue; const q = this.reach(a, v, big); if (!q) continue; a.done.add(v.who);
        if (v.move === 'dodge') { this.view.miss(v); continue; } if (v.safe > 0) continue;
        if (!big && v.move === 'swing' && v.t < K.strike[1] + 0.05 && Math.abs(wrap(Math.atan2(-q.x, -q.z) - v.face)) < K.arc) { this.tell('clang', { a: a.who, b: v.who }); return; }
        this.tell('hit', { a: a.who, v: v.who, x: r2(q.x), z: r2(q.z), p: big ? 2 : 1 });
      }
    }
  }
  private send() {
    const l = [...this.men.values()].filter((m) => this.mine(m)).map((m) => [m.who, r2(m.x), r2(m.z), r2(m.face), IDS.indexOf(m.move), m.n, r2(m.vx), r2(m.vz)]); if (!l.length) return; const now = performance.now(); if (now < this.sendT) return; const j = JSON.stringify(l); let slow = false; for (const f of this.team.friends.values()) slow ||= !f.link.direct;
    this.sendT = now + (slow ? 400 : j === this.sent ? 500 : 70); this.sent = j; this.table.tell('f', l);
  }
  /** this child leaves the ring */ out() { this.table.leave(); if (!this.table.players.length) this.forget(); }
  forget() { for (const m of [...this.men.values()]) { this.men.delete(m.who); this.view.gone(m); } this.s = null; this.last = this.wave = ''; }
}
