// Chess and checkers: one table for two. Both work the same way: pick a piece, pick one of the marked squares. When
// only one child is there the monster of the table plays; when the other one sits down, a new game begins for the two.
import * as THREE from 'three';
import { sfx } from '../../audio/sfx';
import { say } from '../../audio/voice';
import { chess, checkers, danger, from, inCheck, kind, kingAt, side, think, to, KING, type End, type Pos, type Rules } from './rules';
import { Marks, Pieces, SQ, type Piece } from './pieces';
import { REACH, SPOTS, TOP } from './place';
import { DIR, Host, Spot, V, pick, type Seats, type Tools } from './spot';
import { Kit } from '../kit';
import { shine } from '../park/ride';

interface State extends Seats { /** which game this is */ g: number; /** the chair that plays the light side */ first: 0 | 1; moves: number[]; /** how good the monster is, 0..4 */ lv: number }
const SLIP = { chess: [260, 150, 90, 45, 12], checkers: [150, 80, 45, 20, 5] }, UP = TOP + 0.012;
const WALK = ['', 'The pawn walks one step ahead. It catches sideways!', 'The knight jumps in an L. It can jump over others!', 'The bishop slides sideways, corner to corner.', 'The rook goes straight, as far as it likes.', 'The queen goes everywhere! Take good care of her.', 'The king walks one little step. Keep him safe!'], NAME = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const told = new Map<string, number>(), once = (id: string, line: string, times = 1) => { const n = told.get(id) ?? 0; if (n >= times) return false; told.set(id, n + 1); void say(line); return true; };

export class Board extends Spot<State> {
  private pos: Pos; private g = -1; private n = 0; private end: End | null = null; private pieces: Pieces; private marks: Marks; private cur = 12; private sel = -1; private can: number[] = []; private risk = new Set<number>(); private free = new Set<number>(); private tip = -1; private sent = 0; private brain: Generator<undefined, number> | null = null; private brainT = 0; private mind = -1; private lost: [number, number] = [0, 0]; private told = -1; private asking = false; private list: number[] = []; private moving = true; private wasMine = false; readonly host: Host;
  constructor(T: Tools, readonly G: Rules, host: Host, colors: [number, number], squares: [number, number]) {
    super(T, G.id, SPOTS[G.id], REACH.board, G.id === 'chess' ? 'Play chess' : 'Play checkers', G.id); this.host = host; this.hosts.push(host); this.pos = G.start();
    const k = new Kit(); k.box(SQ * 8.4, 0.02, SQ * 8.4, 0x8a5f3e, 0, TOP - 0.006, 0); for (let q = 0; q < 64; q++) { const [x, z] = this.at0(q, 0); k.box(SQ * 0.985, 0.012, SQ * 0.985, squares[((q >> 3) + q) % 2 ? 0 : 1], x, TOP + 0.005, z); } const m = k.mesh(this.group, { roughness: 0.5 }); shine(m, 0.35); m.castShadow = false; m.userData.noCollide = true;
    this.pieces = new Pieces(this.group, G.id === 'chess', colors); this.marks = new Marks(this.group); this.rebuild();
  }
  fresh(): State { return { seats: [null, null], who: ['', ''], g: (Math.random() * 1e9) | 0, first: 0, moves: [], lv: 1 }; }
  /** the middle of a square, seen from the middle of the table */
  private at0(q: number, first = this.s.first): [number, number] { const d = DIR[first]; return [d * (3.5 - (q >> 3)) * SQ, -d * ((q & 7) - 3.5) * SQ]; }
  private sideOf(i: number) { return (i === this.s.first ? 0 : 1) as 0 | 1; }
  private seatOf(s: 0 | 1) { return s === 0 ? this.s.first : 1 - this.s.first; }
  private get mine() { return this.me >= 0 && !this.end && this.n === this.s.moves.length && this.pos.t === this.sideOf(this.me); }

  // ---------- the host ----------
  private anew(first: 0 | 1) { const w = this.s.seats.filter(Boolean).length; this.s.g++; this.s.first = first; this.s.moves = []; if (w === 1) { const L = this.T.S.T.learner(); this.s.lv = Math.min(4, L?.p.scores?.['desk-' + this.G.id] ?? (L?.track === 'reading' ? 0 : 1)); } this.brain = null; this.mind = -1; }
  protected came(i: number, back: boolean) { const both = this.s.seats[0] && this.s.seats[1]; if (back && this.s.moves.length && !this.over() && (!both || this.s.who[1 - i])) return; if (!both) this.s.who[1 - i] = ''; this.anew(this.s.first); }
  protected left() { /* the monster takes the chair and the game goes on */ }
  private over() { return this.n === this.s.moves.length && this.g === this.s.g ? this.end : null; }
  protected asked(i: number, d: unknown) {
    const q = d as { g: number; n?: number; m?: number; again?: boolean }; if (q.g !== this.s.g) return; if (q.again) { if (this.end) { const w = this.end.win; this.anew(w === null ? ((1 - this.s.first) as 0 | 1) : (this.seatOf((1 - w) as 0 | 1) as 0 | 1)); this.send(); } return; } // whoever lost begins
    if (q.n !== this.s.moves.length || this.n !== q.n || this.pos.t !== this.sideOf(i) || !this.G.moves(this.pos).includes(q.m!)) return; this.s.moves.push(q.m!); this.send();
  }
  protected work(dt: number) {
    if (this.g !== this.s.g || this.end || this.n !== this.s.moves.length || this.s.seats[this.seatOf(this.pos.t)] || !this.s.seats.some(Boolean)) return;
    if (this.mind !== this.n) { this.mind = this.n; this.brainT = 0; this.brain = think(this.G, this.pos, SLIP[this.G.id][this.s.lv]); } this.brainT += dt; if (!this.brain || this.brainT < 0.7) return;
    const t = performance.now(); let r: IteratorResult<undefined, number>; do r = this.brain.next(); while (!r.done && performance.now() - t < 1.5); if (r.done) { this.brain = null; this.s.moves.push(r.value); this.send(); }
  }

  // ---------- the pieces ----------
  private rebuild() {
    this.g = this.s.g; this.pos = this.G.start(); this.lost = [0, 0]; this.pieces.list = []; for (let q = 0; q < 64; q++) if (this.pos.b[q]) this.pieces.list.push(this.piece(q)); this.n = 0; while (this.n < this.s.moves.length) this.apply(this.s.moves[this.n], true); this.end = this.G.end(this.pos); if (this.end) this.told = this.g; this.moving = true; this.sel = -1; this.turn();
  }
  private piece(q: number): Piece { const w = this.pos.b[q], [x, z] = this.at0(q), p = V(x, UP, z); return { k: this.G.id === 'chess' ? kind(w) : 7, s: side(w), q, crown: false, p, a: p.clone(), b: p.clone(), u: 1, hop: 0, wait: 0 }; }
  private go(p: Piece, x: number, y: number, z: number, hop: number, now: boolean, wait = 0) { p.a.copy(p.p); p.b.set(x, y, z); p.u = now ? 1 : 0; p.hop = hop; p.wait = wait; if (now) p.p.copy(p.b); }
  private apply(m: number, now: boolean) {
    const a = from(m), z = to(m), L = this.pieces.list, p = L.find((q) => q.q === a); if (!p) return; const was = this.pos, next = this.G.play(was, m); this.pos = next; this.n++;
    // whatever is not on the board any more goes to the side of the one who caught it
    let caught: Piece | null = null; for (const o of L) if (o !== p && o.q >= 0 && !(next.b[o.q] && side(next.b[o.q]) === o.s) && was.b[o.q]) { if (o.s === p.s) { const c = z > a ? z - 1 : z + 1; o.q = c; const [x, y] = this.at0(c); this.go(o, x, UP, y, 0.1, now, 0.15); continue; } o.q = -1; caught = o; const i = this.lost[o.s]++, e = DIR[this.seatOf(p.s)]; this.go(o, e * (3.4 - (i % 8) * 0.95) * SQ, TOP, -e * (4.9 + (i >> 3) * 0.75) * SQ, 0.35, now, 0.28); }
    p.q = z; const [x, y] = this.at0(z), leap = p.k === 2 || p.k === 7 && Math.abs((z >> 3) - (a >> 3)) > 1; this.go(p, x, UP, y, leap ? 0.22 : p.k === 7 ? 0.03 : 0.07, now); const w = next.b[z]; if (this.G.id === 'chess') { if (kind(w) !== p.k) { p.k = kind(w); if (!now) { this.pop(z); this.host.say('A new queen! Wow!', 1); } } } else if (!p.crown && kind(w) === KING) { p.crown = true; if (!now) { this.pop(z); this.host.say('A king! Now it can walk back, too!', 1); } }
    if (now) return; const e = this.G.end(next); sfx(leap ? 'hop' : 'tap', { at: this.c, vol: 0.7 }); this.moving = true; if (caught) sfx('pop', { at: this.c, wait: 0.35 }); this.end = e;
    const seat = this.seatOf(p.s), bot = !this.s.seats[seat]; if (e) return; if (this.G.id === 'chess' && inCheck(next)) this.host.say('Check!', 1); else if (caught && (this.on || this.near) && Math.random() < 0.5) { const n = this.G.id === 'chess' ? NAME[caught.k] : 'piece'; this.host.say(bot ? pick([`Yum! I got your ${n}!`, `Ha ha! Got the ${n}!`]) : this.s.seats[1 - seat] ? pick([`Bye bye, ${n}!`, 'What a catch!', 'Oooh! Did you see that?']) : pick([`Hey! My ${n}!`, 'Oh no! Good move!'])); if (bot) this.host.joy = 1.2; else if (!this.s.seats[1 - seat]) this.host.sad = 1.6; }
  }
  private pop(q: number) { const [x, z] = this.at0(q); this.T.S.T.sp.burst(V(this.c.x + x, this.c.y + UP + 0.25, this.c.z + z), 26, [0xffe14d, 0xffffff, 0xff8fc0], 1.4, 0.05, -1); sfx('sparkle', { at: this.c }); }
  /** what may be done now */
  private turn() { this.list = this.end ? [] : this.G.moves(this.pos); this.free = new Set(this.list.map(from)); this.can = []; this.tip = -1; this.sel = -1; if (this.pos.e >= 0 && this.G.id === 'checkers' && this.mine) this.grab(this.pos.e, true); }

  // ---------- the child ----------
  private grab(q: number, quiet = false) {
    this.sel = q; this.can = this.list.filter((m) => from(m) === q).map(to); this.risk = new Set(this.can.filter((z) => danger(this.G, this.pos, q * 64 + z) > (this.G.id === 'chess' ? 1.4 : 0.8))); if (quiet) return; sfx('click', { vol: 0.5 }); const small = this.T.track() === 'reading';
    if (this.G.id === 'chess') { const k = kind(this.pos.b[q]); if (once('walk' + k, WALK[k], small ? 3 : 1)) return; } else if (once('checkers', Math.abs((this.can[0] >> 3) - (q >> 3)) > 1 ? 'You can jump! Jump over it and it is yours!' : 'Slide one step to a corner. Get to the other side and you are a king!', small ? 2 : 1)) return; if (this.risk.size) once('risk', 'Red means: somebody can catch you there!', small ? 2 : 1);
  }
  protected steer(x: number, y: number) {
    if (this.end) { if (x) this.T.bar.move(x); return; } const d = this.sideOf(this.me) ? -1 : 1, r = Math.max(0, Math.min(7, (this.cur >> 3) + y * d)), c = Math.max(0, Math.min(7, (this.cur & 7) + x * d)); this.cur = r * 8 + c;
  }
  protected point(x: number, z: number) { const d = DIR[this.s.first], r = Math.floor(4 - (x * d) / SQ), c = Math.floor(4 - (z * d) / SQ); this.cur = r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 8 + c; }
  protected press() {
    if (this.end) { if (!this.byMouse) this.T.bar.press(); return; } const q = this.cur; if (!this.mine || q < 0 || performance.now() - this.sent < 900) return; const w = this.pos.b[q];
    if (this.sel >= 0 && this.can.includes(q)) { const m = this.sel * 64 + q; this.sent = performance.now(); this.can = []; this.sel = -1; this.tip = -1; this.ask({ g: this.s.g, n: this.n, m }); return; }
    if (w && side(w) === this.pos.t) { if (this.sel === q) { this.back(); return; } if (this.free.has(q)) { this.grab(q); return; } sfx('blop', { vol: 0.5 }); if (this.G.id === 'checkers' && this.list.some((m) => Math.abs((to(m) >> 3) - (from(m) >> 3)) > 1)) once('must', 'Somebody has to jump first! Take one with a ring.', 3); else if (this.G.id === 'chess' && inCheck(this.pos)) once('save', 'Your king is in danger! Help him first!', 3); return; } this.back();
  }
  protected back() { if (this.sel < 0 || this.end || this.G.id === 'checkers' && this.pos.e >= 0) return false; this.sel = -1; this.can = []; return true; }
  /** a question first, then a really good move shines */
  protected help() { if (!this.mine || this.asking || this.tip >= 0) return; this.asking = this.busy = true; const g = this.s.g, n = this.n; void (async () => { try { const ok = await this.T.S.T.ask('Magic hint', '💡', 'Answer right and see a good move!'); if (!ok || !this.on || g !== this.s.g || n !== this.n) return; const it = think(this.G, this.pos, 0); let r = it.next(), t = performance.now(); while (!r.done) { if (performance.now() - t > 4) { await new Promise((f) => setTimeout(f, 8)); t = performance.now(); } r = it.next(); } if (g !== this.s.g || n !== this.n || !this.on) return; this.tip = r.value; this.grab(from(r.value), true); this.cur = to(r.value); sfx('shimmer'); } finally { this.asking = this.busy = false; } })(); }
  protected up() { this.sel = -1; this.can = []; this.tip = -1; }
  protected words(): [string | null, string | null] {
    if (this.g !== this.s.g) return [null, null]; const o = this.other ?? this.host.name; if (this.end) { const w = this.end.win; return [w === null ? '🤝 Nobody wins, nobody loses!' : this.seatOf(w) === this.me ? '🏆 You win!' : `🏆 ${o} wins!`, this.end.why]; } const ck = this.G.id === 'chess' && inCheck(this.pos);
    return this.pos.t === this.sideOf(this.me) ? ['👉 Your turn!', ck ? '👑 Check! Save your king!' : this.G.id === 'checkers' && this.pos.e >= 0 ? '🦘 Jump again!' : null] : [`${o}'s turn`, ck ? '👑 Check!' : null];
  }
  private async finish() {
    const T = this.S, e = this.end!, me = this.me, won = e.win !== null && this.seatOf(e.win) === me, bot = !this.s.seats[1 - me], L = T.learner(); sfx(won ? 'win' : 'cheer'); if (won) for (let i = 0; i < 4; i++) T.sp.firework(V(this.c.x - 5 + i * 3.3, 7 + (i % 2) * 1.5, this.c.z - 4));
    if (this.s.moves.length > 7 && L) { const f = (L.p.found ??= []); if (!f.includes('desk:' + this.G.id)) f.push('desk:' + this.G.id); if (won && bot) { const sc = (L.p.scores ??= {}), k = 'desk-' + this.G.id; sc[k] = Math.min(4, Math.max(sc[k] ?? 0, this.s.lv + 1)); } T.pay(won ? 6 : 4); L.save(); } // both get coins: a whole game is a lot of thinking
  }
  private get S() { return this.T.S.T; }

  // ---------- every frame ----------
  protected view(_i: number, eye: THREE.Vector3, at: THREE.Vector3) { const d = DIR[this.me]; eye.set(d * 1.42, 2.5, 0); at.set(d * -0.02, 0.86, 0); return 55; }
  protected show(dt: number) {
    const s = this.s; if (s.g !== this.g || s.moves.length < this.n) { this.rebuild(); this.sent = 0; if (this.on && this.me >= 0) this.cur = this.sideOf(this.me) ? 51 : 12; if (!this.n && s.seats[0] && s.seats[1] && this.on) this.host.say(`${s.who[s.first]} against ${s.who[1 - s.first]}! ${s.who[s.first]} begins!`, 1); } if (this.n < s.moves.length) { if (s.moves.length - this.n > 3) { this.rebuild(); } else if (!this.pieces.list.some((p) => p.u < 0.75)) { this.apply(s.moves[this.n], false); this.sent = 0; this.turn(); } }
    if (this.moving) { this.moving = false; for (const p of this.pieces.list) { if (p.u >= 1) continue; this.moving = true; if (p.wait > 0) { p.wait -= dt; continue; } p.u = Math.min(1, p.u + dt / (p.q < 0 ? 0.5 : 0.42)); const k = p.u * p.u * (3 - 2 * p.u); p.p.lerpVectors(p.a, p.b, k); p.p.y += Math.sin(p.u * Math.PI) * p.hop; } }
    const mine = this.mine; if (mine && !this.wasMine) { sfx('ding', { vol: 0.45 }); if (!this.byMouse && this.cur < 0) this.cur = 12; } this.wasMine = mine;
    const held = this.sel >= 0 ? this.pieces.list.find((p) => p.q === this.sel) ?? null : null; if (this.near) this.pieces.draw(DIR[s.first] > 0 ? -Math.PI / 2 : Math.PI / 2, held, this.t);
    const M = this.marks, sq = (frame: boolean, q: number, size: number, c: number, y = 0) => { const [x, z] = this.at0(q); M.put(frame, x, TOP + 0.016 + y, z, SQ * size, c); }, beat = 1 + Math.sin(this.t * 6) * 0.06; M.begin();
    if (this.n && this.n === s.moves.length) { const l = s.moves[this.n - 1]; sq(true, from(l), 0.98, 0xffd35c); sq(true, to(l), 0.98, 0xffd35c); } if (this.G.id === 'chess' && inCheck(this.pos)) sq(false, kingAt(this.pos.b, this.pos.t), 0.95 * beat, 0xff3b3b);
    if (mine) { if (this.sel < 0 && this.G.id === 'checkers') for (const q of this.free) sq(false, q, 0.98 * beat, 0x8dff9a); if (this.sel >= 0) sq(false, this.sel, 0.9, 0x8dff9a); for (const q of this.can) { const c = this.risk.has(q) ? 0xff5a4d : 0x5cff7a; if (this.pos.b[q]) sq(true, q, 1.02 * beat, this.risk.has(q) ? 0xff5a4d : 0xffb01f, 0.002), sq(false, q, 0.92, 0xffe08a); else sq(false, q, 0.42 * (this.risk.has(q) ? 1 : beat), c); } if (this.tip >= 0) { sq(false, to(this.tip), 0.95 * beat, 0xffe14d, 0.001); sq(false, from(this.tip), 0.95 * beat, 0xffe14d, 0.001); } }
    if (this.me >= 0 && !this.end && this.cur >= 0 && (mine || !this.byMouse)) sq(true, this.cur, 1.12, mine ? 0xffffff : 0xb8c4e8, 0.004); M.end();
    if (this.end && this.n === s.moves.length && this.told !== this.g && !this.moving) { this.told = this.g; const w = this.end.win; if (w !== null && !s.seats[this.seatOf(w)]) { this.host.joy = 3; this.host.say('I won! But that was close! Again?', 1); } else { if (s.seats.some((q) => !q)) this.host.sad = 2; else this.host.joy = 2.5; this.host.say(w === null ? 'Nobody wins! You are both so clever!' : `${this.end.why} ${s.who[this.seatOf(w)]} wins! What a game!`, 1); } if (this.me >= 0) void this.finish(); }
    if (this.me >= 0) this.T.bar.show(this.end && !this.moving ? [{ id: 'again', text: '🔁 Again' }, { id: 'up', text: '👋 Stand up' }] : null, (id) => { if (id === 'up') this.stand(); else this.ask({ g: this.s.g, again: true }); });
  }
  protected folk(dt: number, kid: THREE.Vector3) {
    const s = this.s, h = this.host, one = s.seats.some(Boolean), i = one ? s.seats.indexOf(null) : 1, d = DIR[i < 0 ? 0 : i]; h.look = null; if (i < 0) { h.look = V(this.c.x, this.c.y + 1.2, this.c.z); h.update(dt, h.home, h.ry, false); return; } // both chairs are taken: it watches
    const near = !one && Math.hypot(kid.x - this.c.x, kid.z - this.c.z) < 9; h.mood = one && !this.end && this.seatOf(this.pos.t) === i ? 'think' : null; h.look = near ? kid : V(this.c.x, this.c.y + 0.9, this.c.z); h.update(dt, V(this.c.x + d * (REACH.board + 0.22), this.c.y, this.c.z), d > 0 ? -Math.PI / 2 : Math.PI / 2, near, 0.1);
  }
  /** tests */ get test() { return { pos: this.pos, list: this.list, n: this.n, end: this.end, mine: this.mine, sel: this.sel, can: this.can, cur: this.cur, set: (q: number) => { this.cur = q; this.byMouse = false; }, press: () => this.press(), at: (q: number) => { const [x, z] = this.at0(q); return V(this.c.x + x, this.c.y + TOP, this.c.z + z); } }; }
}
export const chessTable = (T: Tools) => new Board(T, chess, new Host('Sir Hops', { color: 0x7a5cff, shape: 'pear', eyes: 2, top: 'horns', acc: 'bowtie' }, 41, V(SPOTS.chess.x - 0.4, SPOTS.chess.y, SPOTS.chess.z - 2.35), 0.1, 0.82), [0xfff1cf, 0x9a78f0], [0xf3dcae, 0x7fcfae]);
export const checkersTable = (T: Tools) => new Board(T, checkers, new Host('Dotty', { color: 0xff8a3c, shape: 'round', eyes: 1, top: 'antenna', acc: 'cap', accColor: 0x3d8bff }, 57, V(SPOTS.checkers.x - 0.4, SPOTS.checkers.y, SPOTS.checkers.z - 2.35), 0.1, 0.8), [0xfff1cf, 0xe8334a], [0xf0cf96, 0x3c5a86]);
