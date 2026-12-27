// Poker for children, numbers only: five cards each, one chance to swap some, the best hand gets the chips. The chips are
// only for fun: they stay on this table and have nothing to do with the coins of the game. Seats 0 and 1 are the children,
// 2 and 3 are monsters. Whoever hosts the table changes this state and shares it; everybody else only shows it.
/** 0..51 = suit * 13 + rank, rank 0 = a two, 12 = an ace */
export const rank = (c: number) => c % 13, suit = (c: number) => (c / 13) | 0;
export const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SUIT = ['♥', '♠', '♦', '♣'];
const SAID = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'], MANY = SAID.map((s) => (s === 'six' ? 'sixes' : s + 's')), SUITS = ['hearts', 'spades', 'diamonds', 'clubs'];
export const HANDS = ['Nothing yet', 'A pair', 'Two pairs', 'Three of a kind', 'Five in a row', 'All one suit', 'Full house', 'Four of a kind', 'Super row'];
export interface Hand { /** compare these: the bigger one wins */ v: number; /** 0..8, a place in HANDS */ k: number; /** which of the five cards it is made of */ use: boolean[]; /** short, for the screen */ name: string; say: string }
export function handOf(cs: number[]): Hand {
  const n = new Array(13).fill(0) as number[]; for (const c of cs) n[rank(c)]++;
  const by = [...n.keys()].filter((r) => n[r]).sort((a, b) => n[b] - n[a] || b - a), flush = cs.every((c) => suit(c) === suit(cs[0])), low = by.length === 5 && by.join() === '12,3,2,1,0', row = by.length === 5 && (by[0] - by[4] === 4 || low), top = low ? 3 : by[0];
  const k = row && flush ? 8 : n[by[0]] === 4 ? 7 : n[by[0]] === 3 && n[by[1]] === 2 ? 6 : flush ? 5 : row ? 4 : n[by[0]] === 3 ? 3 : n[by[1]] === 2 ? 2 : n[by[0]] === 2 ? 1 : 0;
  let v = k; for (let i = 0; i < 5; i++) v = v * 13 + (row ? (i ? 0 : top) : by[i] ?? 0);
  const a = by[0], b = by[1], use = cs.map((c) => k >= 4 && k !== 7 ? true : k === 0 ? rank(c) === a : n[rank(c)] > 1);
  const name = [`High ${RANK[a]}`, `A pair: ${RANK[a]} ${RANK[a]}`, `Two pairs: ${RANK[a]} and ${RANK[b]}`, `Three: ${RANK[a]} ${RANK[a]} ${RANK[a]}`, 'Five in a row!', `All ${SUIT[suit(cs[0])]}!`, 'Full house!', `Four: ${RANK[a]} ${RANK[a]} ${RANK[a]} ${RANK[a]}!`, 'SUPER ROW!'][k];
  const say = [`No pair yet. The best card is ${a === 12 || a === 6 ? 'an' : 'a'} ${SAID[a]}.`, `A pair of ${MANY[a]}.`, `Two pairs! ${MANY[a]} and ${MANY[b]}.`, `Three ${MANY[a]}!`, 'Five in a row!', `All ${SUITS[suit(cs[0])]}!`, 'A full house! Three and two!', `Wow! Four ${MANY[a]}!`, 'A super row! The best there is!'][k];
  return { v, k, use, name, say };
}
/** the cards that do not help yet, three at most */
export const useless = (cs: number[]) => { const h = handOf(cs), list = cs.map((c, i) => ({ c, i })).filter((q) => !h.use[q.i]).sort((a, b) => rank(a.c) - rank(b.c)); return list.slice(0, 3).map((q) => q.i); };

export type Phase = 'bet1' | 'swap' | 'bet2' | 'show';
export type Act = 'stay' | 'more' | 'fold';
export interface Poker {
  /** round */ r: number; ph: Phase; seats: [string | null, string | null]; who: [string, string]; chips: number[]; /** put in during this phase */ bet: number[]; pot: number; in: boolean[]; done: boolean[]; turn: number; raises: number;
  cards: number[][]; deck: number[]; /** how many each one swapped, -1 = not yet */ swapped: number[]; win: { who: number[]; sum: number; /** the others folded: nobody has to show */ quiet: boolean } | null; /** the last thing somebody did, `n` counts up */ last: { n: number; s: number; a: Act | 'swap'; pay: number }; ready: boolean[]; lead: number;
}
export const START = 40, ANTE = 1, SWAPS = 3, MOST = 2, STEP: Record<string, number> = { bet1: 2, bet2: 4 };
export const fresh = (): Poker => ({ r: 0, ph: 'show', seats: [null, null], who: ['', ''], chips: [START, START, START, START], bet: [0, 0, 0, 0], pot: 0, in: [false, false, false, false], done: [false, false, false, false], turn: -1, raises: 0, cards: [[], [], [], []], deck: [], swapped: [-1, -1, -1, -1], win: null, last: { n: 0, s: -1, a: 'stay', pay: 0 }, ready: [false, false], lead: 0 });
/** who gets cards: monsters always, a child who sits there */
const plays = (s: Poker, i: number) => i > 1 || !!s.seats[i];
export const need = (s: Poker, i: number) => Math.min(s.chips[i], Math.max(...s.bet) - s.bet[i]);
const pay = (s: Poker, i: number, n: number) => { n = Math.min(n, s.chips[i]); s.chips[i] -= n; s.bet[i] += n; s.pot += n; return n; };
/** round the table: the child on one side, a monster, the other child, a monster */
export const ORDER = [0, 2, 1, 3];
const after = (i: number) => ORDER[(ORDER.indexOf(i) + 1) % 4];

export function deal(s: Poker, rnd = Math.random) {
  const d = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
  s.r++; s.win = null; s.pot = 0; s.bet = [0, 0, 0, 0]; s.swapped = [-1, -1, -1, -1]; s.ready = [false, false]; s.in = [0, 1, 2, 3].map((i) => plays(s, i));
  s.cards = s.in.map((on) => (on ? d.splice(0, 5).sort((a, b) => rank(b) - rank(a)) : [])); s.deck = d; for (let i = 2; i < 4; i++) if (s.chips[i] < 5) s.chips[i] += 30; // monsters always find some more
  s.in.forEach((on, i) => { if (on) pay(s, i, ANTE); }); s.lead = after(s.lead); begin(s, 'bet1');
}
function begin(s: Poker, ph: 'bet1' | 'bet2') { s.ph = ph; s.bet = [0, 0, 0, 0]; s.raises = 0; s.done = s.in.map((on, i) => !on || s.chips[i] <= 0); if (s.done.filter((d) => !d).length < 2) { next(s); return; } s.turn = s.lead; if (s.done[s.turn]) step(s); }
function step(s: Poker) { for (let i = after(s.turn), k = 0; k < 4; k++, i = after(i)) if (!s.done[i]) { s.turn = i; return; } next(s); }
function next(s: Poker) { s.turn = -1; if (s.ph === 'bet1') { s.ph = 'swap'; s.done = s.in.map((on) => !on); } else show(s); }
export function act(s: Poker, i: number, a: Act) {
  if (s.turn !== i || s.ph !== 'bet1' && s.ph !== 'bet2') return false; let n = need(s, i); if (a === 'more' && (s.raises >= MOST || s.chips[i] <= n)) a = 'stay';
  if (a === 'fold') { s.in[i] = false; n = 0; } else { if (a === 'more') { n += STEP[s.ph]; s.raises++; s.done = s.in.map((on, j) => !on || s.chips[j] <= 0); } n = pay(s, i, n); }
  s.done[i] = true; s.last = { n: s.last.n + 1, s: i, a, pay: n }; if (s.in.filter(Boolean).length === 1) show(s); else step(s); return true;
}
/** throw these away (places 0..4) and get new ones: everybody at the same time */
export function swap(s: Poker, i: number, out: number[]) {
  if (s.ph !== 'swap' || s.done[i]) return false; out = [...new Set(out)].filter((q) => q >= 0 && q < 5).slice(0, SWAPS); for (const q of out) s.cards[i][q] = s.deck.pop()!; s.swapped[i] = out.length; s.done[i] = true; s.last = { n: s.last.n + 1, s: i, a: 'swap', pay: out.length }; if (s.done.every(Boolean)) begin(s, 'bet2'); return true;
}
function show(s: Poker) {
  s.ph = 'show'; s.turn = -1; const list = [0, 1, 2, 3].filter((i) => s.in[i]), v = list.map((i) => handOf(s.cards[i]).v), top = Math.max(...v), who = list.filter((_, k) => v[k] === top), each = Math.floor(s.pot / who.length);
  who.forEach((i, k) => { s.chips[i] += each + (k ? 0 : s.pot - each * who.length); }); s.win = { who, sum: s.pot, quiet: list.length === 1 };
}
/** a child stood up: the hand is out, the others go on */
export function gone(s: Poker, i: number) { if (s.in[i] && s.ph !== 'show') { if (s.turn === i) act(s, i, 'fold'); else { s.in[i] = false; s.done[i] = true; if (s.in.filter(Boolean).length === 1) show(s); else if (s.ph === 'swap' && s.done.every(Boolean)) begin(s, 'bet2'); } } }

/** how sure somebody can be of these cards, 0..1 */
export const sure = (cs: number[]) => { if (!cs.length) return 0; const h = handOf(cs); return h.k ? Math.min(1, [0, 0.42, 0.68, 0.8, 0.88, 0.92, 0.95, 0.98, 1][h.k] + (h.k === 1 ? Math.max(...cs.filter((_, i) => h.use[i]).map(rank)) * 0.016 : 0)) : 0.08 + Math.max(...cs.map(rank)) * 0.014; };
/** what a monster does. `bold` 0..1 = how often it pretends */
export function wish(s: Poker, i: number, bold: number, rnd = Math.random): Act {
  const n = need(s, i), k = sure(s.cards[i]) + (rnd() - 0.5) * 0.2 + (rnd() < bold * 0.3 ? 0.5 : 0); if (n > 0 && k < 0.24 + n * 0.012 && rnd() < 0.7) return 'fold'; return k > 0.66 && rnd() < 0.65 ? 'more' : 'stay';
}
