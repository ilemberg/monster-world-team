// The rules of chess and checkers, numbers only. A game is nothing but the list of its moves (`from * 64 + to`), so
// every browser that knows the list sees the same board. Square = row * 8 + column, row 0 is where side 0 (light)
// starts, column 0 is on the left of side 0. A piece = its kind, plus 8 for side 1 (dark).
export interface Pos {
  b: Int8Array; /** whose turn */ t: 0 | 1;
  /** chess: who may still castle (1, 2 = light king side, queen side; 4, 8 = dark) */ c: number;
  /** chess: the square a pawn just jumped over; checkers: the piece that has to jump on; -1 = none */ e: number;
  /** moves since something was caught or a pawn (man) walked */ quiet: number; prev: Pos | null;
}
export interface End { /** null = nobody */ win: 0 | 1 | null; why: string }
export interface Rules {
  id: 'chess' | 'checkers'; start(): Pos; moves(p: Pos): number[]; play(p: Pos, m: number): Pos; end(p: Pos): End | null;
  /** how good it looks for side 0, a pawn (man) = 100 */ worth(p: Pos): number;
  /** moves that have to be looked at to the end before counting */ loud(p: Pos): number[]; /** every such move has to be made */ forced: boolean;
  /** how far ahead a monster looks */ depth: number;
}
export const from = (m: number) => m >> 6, to = (m: number) => m & 63, kind = (x: number) => x & 7, side = (x: number) => (x >> 3) as 0 | 1;
const mv = (a: number, b: number) => a * 64 + b;

// ---------- chess ----------
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = [...DIAG, ...STRAIGHT], LEAP = [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]];
const WORTH = [0, 100, 310, 320, 500, 900, 0];
/** can side `s` catch something on this square */
export function hits(b: Int8Array, q: number, s: 0 | 1) {
  const r = q >> 3, c = q & 7, o = s * 8, at = (y: number, x: number) => (y < 0 || y > 7 || x < 0 || x > 7 ? 0 : b[y * 8 + x]), back = s ? 1 : -1;
  if (at(r + back, c - 1) === o + P || at(r + back, c + 1) === o + P) return true;
  for (const [y, x] of LEAP) if (at(r + y, c + x) === o + N) return true;
  for (const [y, x] of ALL) if (at(r + y, c + x) === o + K) return true;
  for (const [dirs, k] of [[DIAG, B], [STRAIGHT, R]] as const) for (const [y, x] of dirs) for (let i = 1; i < 8; i++) { const yy = r + y * i, xx = c + x * i; if (yy < 0 || yy > 7 || xx < 0 || xx > 7) break; const w = b[yy * 8 + xx]; if (!w) continue; if (w === o + k || w === o + Q) return true; break; }
  return false;
}
export const kingAt = (b: Int8Array, s: 0 | 1) => b.indexOf(s * 8 + K);
export const inCheck = (p: Pos) => hits(p.b, kingAt(p.b, p.t), (1 - p.t) as 0 | 1);
function rough(p: Pos, only: boolean) {
  const { b, t } = p, out: number[] = [], up = t ? -1 : 1;
  for (let q = 0; q < 64; q++) {
    const w = b[q]; if (!w || side(w) !== t) continue; const r = q >> 3, c = q & 7, k = kind(w);
    if (k === P) {
      const f = q + up * 8; if (!only || r + up === 0 || r + up === 7) if (!b[f]) { out.push(mv(q, f)); if (r === (t ? 6 : 1) && !b[f + up * 8]) out.push(mv(q, f + up * 8)); }
      for (const x of [-1, 1]) { if (c + x < 0 || c + x > 7) continue; const g = f + x; if (b[g] ? side(b[g]) !== t : g === p.e) out.push(mv(q, g)); }
      continue;
    }
    const slide = k === B || k === R || k === Q; for (const [y, x] of k === N ? LEAP : k === B ? DIAG : k === R ? STRAIGHT : ALL) for (let i = 1; i < (slide ? 8 : 2); i++) {
      const yy = r + y * i, xx = c + x * i; if (yy < 0 || yy > 7 || xx < 0 || xx > 7) break; const g = yy * 8 + xx; if (!b[g]) { if (!only) out.push(mv(q, g)); continue; } if (side(b[g]) !== t) out.push(mv(q, g)); break;
    }
    if (k === K && !only) { const o = (1 - t) as 0 | 1, bit = t ? 4 : 1; if (p.c & bit && !b[q + 1] && !b[q + 2] && !hits(b, q, o) && !hits(b, q + 1, o)) out.push(mv(q, q + 2)); if (p.c & (bit * 2) && !b[q - 1] && !b[q - 2] && !b[q - 3] && !hits(b, q, o) && !hits(b, q - 1, o)) out.push(mv(q, q - 2)); }
  }
  return out;
}
const CORNER: Record<number, number> = { 0: 2, 7: 1, 56: 8, 63: 4 };
const legal = (p: Pos, only: boolean) => rough(p, only).filter((m) => { const n = chess.play(p, m); return !hits(n.b, kingAt(n.b, p.t), n.t); });
const BACK = [R, N, B, Q, K, B, N, R];
export const chess: Rules = {
  id: 'chess', depth: 2, forced: false,
  start() { const b = new Int8Array(64); for (let i = 0; i < 8; i++) { b[i] = BACK[i]; b[8 + i] = P; b[48 + i] = 8 + P; b[56 + i] = 8 + BACK[i]; } return { b, t: 0, c: 15, e: -1, quiet: 0, prev: null }; },
  moves: (p) => legal(p, false), loud: (p) => legal(p, true),
  play(p, m) {
    const a = from(m), z = to(m), b = p.b.slice(), w = b[a], k = kind(w); let c = p.c, e = -1; const quiet = k === P || b[z] ? 0 : p.quiet + 1;
    if (k === P) { if (z === p.e) b[z + (p.t ? 8 : -8)] = 0; if (Math.abs(z - a) === 16) e = (a + z) / 2; }
    if (k === K) { c &= p.t ? 3 : 12; if (z - a === 2) { b[a + 1] = b[a + 3]; b[a + 3] = 0; } else if (a - z === 2) { b[a - 1] = b[a - 4]; b[a - 4] = 0; } }
    c &= ~((CORNER[a] ?? 0) | (CORNER[z] ?? 0)); b[z] = k === P && (z < 8 || z > 55) ? p.t * 8 + Q : w; b[a] = 0; // a pawn at the end is always a queen
    return { b, t: (1 - p.t) as 0 | 1, c, e, quiet, prev: p };
  },
  end(p) {
    if (!legal(p, false).length) return inCheck(p) ? { win: (1 - p.t) as 0 | 1, why: 'Checkmate!' } : { win: null, why: 'No more moves!' };
    let n = 0; const big = [0, 0]; for (const w of p.b) if (w && kind(w) !== K) { n++; if (kind(w) !== N && kind(w) !== B) big[0]++; } if (n < 2 && !big[0]) return { win: null, why: 'Only the kings are left!' };
    if (p.quiet >= 100) return { win: null, why: 'Nobody caught anything for so long!' };
    let same = 1; for (let q = p.prev, i = 1; q && i <= p.quiet; q = q.prev, i++) if (q.t === p.t && q.c === p.c && q.b.every((x, j) => x === p.b[j])) same++; return same >= 3 ? { win: null, why: 'The same moves three times!' } : null;
  },
  worth(p) {
    let v = 0; for (let q = 0; q < 64; q++) {
      const w = p.b[q]; if (!w) continue; const s = side(w), k = kind(w), r = s ? 7 - (q >> 3) : q >> 3, c = q & 7, mid = 3.5 - Math.max(Math.abs((q >> 3) - 3.5), Math.abs(c - 3.5));
      v += (s ? -1 : 1) * (WORTH[k] + (k === P ? r * r * 1.6 + (c > 1 && c < 6 ? r * 3 : 0) : k === N ? mid * 11 : k === B ? mid * 6 + (r ? 8 : 0) : k === K ? (r ? -14 : 0) + (c === 6 || c === 2 ? 14 : 0) : mid * 2));
    } return v;
  },
};

// ---------- checkers ----------
export const MAN = 1, KING = 2;
function jumps(b: Int8Array, q: number, out: number[]) { const w = b[q], s = side(w), r = q >> 3, c = q & 7; for (const y of kind(w) === KING ? [1, -1] : [s ? -1 : 1]) for (const x of [-1, 1]) { const yy = r + 2 * y, xx = c + 2 * x; if (yy < 0 || yy > 7 || xx < 0 || xx > 7) continue; const o = b[(r + y) * 8 + c + x]; if (o && side(o) !== s && !b[yy * 8 + xx]) out.push(mv(q, yy * 8 + xx)); } return out; }
const mustJump = (p: Pos) => { const out: number[] = []; if (p.e >= 0) return jumps(p.b, p.e, out); for (let q = 0; q < 64; q++) if (p.b[q] && side(p.b[q]) === p.t) jumps(p.b, q, out); return out; };
export const checkers: Rules = {
  id: 'checkers', depth: 5, forced: true,
  start() { const b = new Int8Array(64); for (let q = 0; q < 64; q++) if (((q >> 3) + q) % 2 === 0) { if (q < 24) b[q] = MAN; else if (q > 39) b[q] = 8 + MAN; } return { b, t: 0, c: 0, e: -1, quiet: 0, prev: null }; },
  loud: mustJump,
  moves(p) {
    const j = mustJump(p); if (j.length) return j; const out: number[] = []; for (let q = 0; q < 64; q++) { const w = p.b[q]; if (!w || side(w) !== p.t) continue; const r = q >> 3, c = q & 7; for (const y of kind(w) === KING ? [1, -1] : [p.t ? -1 : 1]) for (const x of [-1, 1]) { const yy = r + y, xx = c + x; if (yy >= 0 && yy < 8 && xx >= 0 && xx < 8 && !p.b[yy * 8 + xx]) out.push(mv(q, yy * 8 + xx)); } } return out;
  },
  play(p, m) {
    const a = from(m), z = to(m), b = p.b.slice(), w = b[a], hop = Math.abs((z >> 3) - (a >> 3)) === 2, crown = kind(w) === MAN && (z >> 3) === (p.t ? 0 : 7); b[a] = 0; b[z] = crown ? w + 1 : w; if (hop) b[(a + z) / 2] = 0;
    const on = hop && !crown && jumps(b, z, []).length > 0; return { b, t: on ? p.t : ((1 - p.t) as 0 | 1), c: 0, e: on ? z : -1, quiet: hop || kind(w) === MAN ? 0 : p.quiet + 1, prev: p };
  },
  end(p) { if (!checkers.moves(p).length) return { win: (1 - p.t) as 0 | 1, why: p.b.some((w) => w && side(w) === p.t) ? 'No more moves!' : 'Everything is caught!' }; return p.quiet >= 60 ? { win: null, why: 'Nobody caught anything for so long!' } : null; },
  worth(p) { let v = 0; for (let q = 0; q < 64; q++) { const w = p.b[q]; if (!w) continue; const s = side(w), r = s ? 7 - (q >> 3) : q >> 3; v += (s ? -1 : 1) * (kind(w) === KING ? 170 + (3.5 - Math.abs((q >> 3) - 3.5)) * 6 : 100 + r * 4 + (r === 0 ? 8 : 0)); } return v; },
};

// ---------- a monster that thinks ----------
const WON = 1e5;
/** how good this is for the one whose turn it is */
function look(G: Rules, p: Pos, d: number, a: number, z: number, deep: number): number {
  const s = p.t ? -1 : 1; let list: number[];
  if (d <= 0) { list = G.loud(p); if (!list.length || deep <= 0) return s * G.worth(p); if (!G.forced) { const v = s * G.worth(p); if (v >= z) return v; if (v > a) a = v; } deep--; }
  else { list = G.moves(p); if (!list.length) return G.id === 'chess' && !inCheck(p) ? 0 : -WON - d; }
  let best = d <= 0 && !G.forced ? a : -Infinity; for (const m of list) { const q = G.play(p, m), v = q.t === p.t ? look(G, q, d - 1, a, z, deep) : -look(G, q, d - 1, -z, -a, deep); if (v > best) best = v; if (v > a) a = v; if (a >= z) break; } return best;
}
/** Finds a good move, a little at a time: call `next()` as long as there is time in this frame. `slip` = how far off it may be (a pawn = 100). */
export function* think(G: Rules, p: Pos, slip: number, rnd = Math.random): Generator<undefined, number> {
  const list = G.moves(p); let best = list[0], top = -Infinity; if (list.length < 2) return best;
  for (const m of list) {
    const q = G.play(p, m), on = q.t === p.t, answers = G.moves(q); let v: number;
    if (!answers.length) v = on || G.id === 'chess' && !inCheck(q) ? 0 : WON; else { v = on ? -Infinity : Infinity; for (const n of answers) { const r = G.play(q, n), w = (r.t === p.t ? 1 : -1) * look(G, r, G.depth - 2, -Infinity, Infinity, 3); v = on ? Math.max(v, w) : Math.min(v, w); yield; } }
    if (Math.abs(v) < WON / 2) v += (rnd() - 0.5) * 2 * slip + rnd() * 3; if (v > top) { top = v; best = m; } yield;
  }
  return best;
}
/** After this move the other side can catch something good: how much is lost, in pawns. */
export function danger(G: Rules, p: Pos, m: number) { const s = p.t ? -1 : 1, q = G.play(p, m); if (q.t === p.t) return 0; const list = G.loud(q); if (!list.length) return 0; return (s * G.worth(q) + look(G, q, 0, -Infinity, Infinity, 4)) / 100; }
