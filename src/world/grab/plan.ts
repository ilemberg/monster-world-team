// THE BIG GRAB, the claw machine as big as a house: only numbers and rules, so that every browser works out the same.
// Everything counts from the middle of the machine on the ground (x right, z towards the city).

/** the middle, in the world: the free meadow north of the city, east of the road to the desert */
export const AT = { x: 20, y: -0.3, z: -285 };
/** half the width and depth of the glass, the floor the prizes lie on, the top of the glass */
export const W = 13, D = 10, FLOOR = 4, TOP = 26;
/** the hole the prizes fall into, and where they roll out of the mouth */
export const CHUTE = { x: -10, z: 7, half: 3 }, OUT = { x: -10, y: 2.2, z: 17 };
/** where the driver sits, the claw at rest */
export const CHAIR = { x: 4, y: 1.45, z: 15.4 }, REST = { x: 0, y: 20, z: 0 };
/** how far the claw can go */
export const REACH = { x: W - 2.4, z: D - 2.4 };
/** from the hub down to the middle of a prize in the claw */
export const HANG = 3.1;

// ---------- the prizes: one letter for each kind ----------
export type Kind = { id: string; /** how many of a hundred */ many: number; name: string; icon: string };
export const KINDS: Record<string, Kind> = {
  a: { id: 'sack', many: 20, name: 'a sack of coins', icon: '💰' }, b: { id: 'chest', many: 10, name: 'a treasure chest', icon: '🪙' }, c: { id: 'pig', many: 2.5, name: 'THE GOLDEN PIG', icon: '🐷' },
  d: { id: 'grab-claw', many: 3, name: 'the claw hat', icon: '🦾' }, e: { id: 'grab-disco', many: 3, name: 'the disco hat', icon: '🪩' }, f: { id: 'grab-gum', many: 3, name: 'the gumball hat', icon: '🍬' }, g: { id: 'grab-gift', many: 3, name: 'the surprise hat', icon: '🎁' },
  h: { id: 'grab-eyes', many: 3, name: 'the googly eyes', icon: '👀' }, i: { id: 'grab-arms', many: 3, name: 'the robot arms', icon: '🤖' }, j: { id: 'grab-wings', many: 3, name: 'the coin wings', icon: '🪽' },
  k: { id: 'duck', many: 3, name: 'the golden duck truck', icon: '🦆' }, l: { id: 'rocket', many: 3, name: 'the flying rocket car', icon: '🚀' }, m: { id: 'disco', many: 3, name: 'the disco bus', icon: '🚌' },
  n: { id: 'toy', many: 8, name: 'a new toy', icon: '🧸' }, o: { id: 'plush', many: 7, name: 'a cuddly toy', icon: '🧸' }, p: { id: 'plush', many: 7, name: 'a cuddly toy', icon: '🧸' }, q: { id: 'egg', many: 9, name: 'a magic egg', icon: '🥚' }, r: { id: 'pethat', many: 5, name: 'a hat for your pet', icon: '🎩' },
};
export const LETTERS = Object.keys(KINDS);

// ---------- the heap: fixed places in two layers ----------
/** the same number between 0 and 1 for the same n, everywhere */
export const dice = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export interface Slot { x: number; y: number; z: number; ry: number; tilt: number; /** the places on top of it that must be empty first */ under: number[] }
export const SLOTS: Slot[] = (() => {
  const low: Slot[] = [], high: Slot[] = [], hole = (x: number, z: number) => x < CHUTE.x + CHUTE.half + 1.4 && z > CHUTE.z - CHUTE.half - 1.4;
  const put = (l: Slot[], x: number, y: number, z: number) => { if (hole(x, z)) return; const n = low.length + high.length * 3 + 7; l.push({ x: x + (dice(n) - 0.5) * 0.4, y: y + dice(n + 0.3) * 0.2, z: z + (dice(n + 0.6) - 0.5) * 0.4, ry: (dice(n + 0.8) - 0.5) * 1.6, tilt: (dice(n + 0.9) - 0.5) * 0.5, under: [] }); };
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) put(low, -11.2 + i * 3.2, FLOOR + 1.45, -8 + j * 3.2);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) put(high, -9.6 + i * 3.2, FLOOR + 3.95, -6.4 + j * 3.2);
  low.forEach((s) => high.forEach((h, i) => { if (Math.hypot(h.x - s.x, h.z - s.z) < 2.75) s.under.push(low.length + i); }));
  return [...low, ...high];
})();
const LOW = SLOTS.filter((s) => s.y < FLOOR + 3).length;
/** which prize comes to an empty place. The golden pigs always lie at the bottom. */
function pick(slot: number, r: number) { const l = LETTERS.filter((k) => k !== 'c' || slot < LOW), all = l.reduce((s, k) => s + KINDS[k].many, 0); let q = r * all; for (const k of l) if ((q -= KINDS[k].many) <= 0) return k; return 'a'; }
export const freshPile = () => SLOTS.map((_, i) => (i === 19 || i === 28 ? 'c' : pick(i, dice(i * 3.7 + 2)))).join('');
export const refill = (pile: string, r: () => number = Math.random) => [...pile].map((k, i) => (KINDS[k] ? k : pick(i, r()))).join('');
export const goodPile = (p: unknown): p is string => typeof p === 'string' && p.length === SLOTS.length;
export const free = (pile: string, i: number) => pile[i] !== ' ' && SLOTS[i].under.every((u) => pile[u] === ' ');
/** The prizes the claw gets here: the nearest one, or three when it is golden. There is always one. */
export function under(pile: string, x: number, z: number, n = 1): number[] {
  const l = SLOTS.map((s, i) => ({ i, d: Math.hypot(s.x - x, s.z - z) })).filter((q) => free(pile, q.i)).sort((a, b) => a.d - b.d); return l.filter((q, k) => k === 0 || k < n && q.d < 4.6).map((q) => q.i);
}
/** how high the hub stops over the heap at this place */
export function stopAt(pile: string, x: number, z: number) { const i = under(pile, x, z)[0]; return (i == null ? FLOOR + 1.5 : SLOTS[i].y) + HANG; }

// ---------- one game ----------
export type Phase = 'ask' | 'move' | 'drop' | 'close' | 'up' | 'carry' | 'let' | 'win' | 'end';
export interface State {
  /** which grab, how far it is, since when (the family's clock) */ n: number; ph: Phase; t: number;
  /** who drives and who rides on the claw */ d: string; r: string;
  x: number; y: number; z: number; /** where the drop began */ x0: number; z0: number;
  /** the answers: -1 not yet, 0 wrong, 1 right */ a: Record<string, number>; /** 0 to 2, 2 = the golden claw */ pw: number;
  /** in the claw: [place, letter] */ h: [number, string][]; g: number; /** how often something slipped out */ sl: number; pile: string; /** all that was won in this game */ won: string;
}
export const GRABS = { one: 5, two: 4 }, MOVE_TIME = 20;
