// The two ladders from the plan: Logan's math and Caleb's reading.
// A skill is small (one fact, one spelling pattern). Each item has an id the engine
// tracks, a step on the ladder, and makes a question when asked.

import { makeTopic, topicReady, type Sub, type Topic } from './topics';
import { NUMBERS, WORDS, SCIENCE, WORLD } from './grade3';
import { EARS, BUILD, STORY } from './early';
import { written } from '../audio/speech/sounds';

export type Track = 'math' | 'reading';

export interface Question {
  /** which of its topic's questions this is */
  v?: number;
  item: string;            // the skill item this question practises
  step: number;
  /** sort: put `things` in `bins`; match: join the `pairs` */
  kind: 'number' | 'choice' | 'tiles' | 'sort' | 'match';
  prompt: string;          // text shown (math) or a short line (reading)
  say?: string;            // spoken by Chrome's voice (reading track)
  picture?: string;        // an emoji picture shown big
  answer: string;          // the right answer as text
  choices?: { label: string; pic?: string; say?: string }[];
  tiles?: string[];        // letter tiles to build the answer from
  hint: string;            // HTML: a picture that explains it
  example: string;         // HTML: a worked example
  /** big problems: the boxes of the grid, filled in one at a time (the last one is the answer) */
  steps?: { label: string; answer: string }[];
  /** tiles that make the answer, when a tile holds more than one letter (sh, ch) */
  units?: string[];
  /** a short line about this particular mistake ("that's 7 × 7, one more group of 7!") */
  why?: (given: string) => string;
  /** the card that teaches something new, when it says more than the example: what it shows and what is said */
  teach?: { html: string; say: string };
  /** said with the first hint, and after a wrong answer ("/s/" = the sound of the letter) */
  hintSay?: string;
  whySay?: (given: string) => string;
  /** said after a right answer (blending the word back slowly) */
  praise?: string;
  /** a drawing above the answers (clock, graph, map), and a short text to read first */
  art?: string;
  passage?: string;
  /** a new topic's mini lesson, and one line on why this answer is right */
  lesson?: string;
  tip?: string;
  /** tiles that are whole words or lines, and how the finished answer reads */
  words?: boolean;
  shown?: string;
  bins?: string[];
  things?: { label: string; bin: number }[];
  pairs?: [string, string][];
  /** a sentence the pet acts out after a right answer */
  move?: 'hop' | 'spin' | 'run' | 'dig' | 'jump' | 'dance';
}

const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pies = (n: number) => '🥧'.repeat(n);
const rows = (a: number, b: number) => `<div class="rows${a * b > 40 ? ' many' : ''}">${Array.from({ length: a }, () => `<div>${pies(b)}</div>`).join('')}</div>`;

// ---------------- math ----------------
/** Every item on the math ladder, in order. Facts are one item each; bigger skills are families. */
export interface Item { id: string; step: number; sub: Sub }
const MATH_ITEMS: { id: string; step: number }[] = [];
for (let a = 2; a <= 12; a++) for (let b = a; b <= 12; b++) MATH_ITEMS.push({ id: `x:${a}x${b}`, step: 1 });
for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) if (a <= b) MATH_ITEMS.push({ id: `d:${a * b}/${a}`, step: 2 });
['tens', 'hundreds', '2by1', '3by1'].forEach((f) => MATH_ITEMS.push({ id: `m3:${f}`, step: 3 }));
['2by2', '2by2carry'].forEach((f) => MATH_ITEMS.push({ id: `m4:${f}`, step: 4 }));
['rem', 'long'].forEach((f) => MATH_ITEMS.push({ id: `m5:${f}`, step: 5 }));
['equal', 'compare', 'addsame', 'subsame'].forEach((f) => MATH_ITEMS.push({ id: `m6:${f}`, step: 6 }));
['adddiff', 'subdiff', 'times'].forEach((f) => MATH_ITEMS.push({ id: `m7:${f}`, step: 7 }));
['shop', 'share', 'bus', 'save'].forEach((f) => MATH_ITEMS.push({ id: `m8:${f}`, step: 8 }));

/** A way to work a fact out from one you already know (the plan's picture hints, plus a thinking trick). */
function strategy(a: number, b: number) {
  const [s, l] = a < b ? [a, b] : [b, a];
  if (s === 2) return `Double ${l}: ${l} + ${l}.`;
  if (s === 4) return `Double, then double again: ${l} → ${l * 2} → ${l * 4}.`;
  if (s === 5 || l === 5) { const o = s === 5 ? l : s; return `${o} × 10 = ${o * 10}, and half of that is ${o * 5}.`; }
  if (s === 9 || l === 9) { const o = s === 9 ? l : s; return `${o} × 10 = ${o * 10}, take away one ${o}: ${o * 10} − ${o} = ${o * 9}.`; }
  if (s === 10 || l === 10) return `Times 10: put a zero on the end.`;
  if (s === 11 || l === 11) { const o = s === 11 ? l : s; return `${o} × 10 = ${o * 10}, plus one more ${o}.`; }
  if (s === l) return `A square: ${s} rows of ${s}.`;
  if (l - s === 1) return `Start from ${s} × ${s} = ${s * s}, then one more ${s}: ${s * s} + ${s} = ${s * l}.`;
  if (s === 3) return `Double ${l} is ${l * 2}, plus one more ${l}.`;
  if (s === 6) return `5 × ${l} = ${5 * l}, plus one more ${l}.`;
  return `Split it: ${s} × ${l - 2} = ${s * (l - 2)}, plus ${s} × 2 = ${s * 2}.`;
}
/** What a wrong times answer probably was, to say so kindly. */
function timesWhy(a: number, b: number) {
  return (g: string) => {
    const n = Number(g); if (!Number.isFinite(n)) return '';
    if (n === a + b) return `${n} is ${a} + ${b}. Times means ${a} groups of ${b}.`;
    if (n === a * (b - 1)) return `${n} is ${a} × ${b - 1}. Add one more ${a}!`;
    if (n === a * (b + 1)) return `${n} is ${a} × ${b + 1}. That's one ${a} too many.`;
    if (n === (a - 1) * b) return `${n} is ${a - 1} × ${b}. Add one more ${b}!`;
    if (n === (a + 1) * b) return `${n} is ${a + 1} × ${b}. That's one ${b} too many.`;
    if (Math.abs(n - a * b) <= 2) return `So close! Count the last row again.`;
    return '';
  };
}

function bar(n: number, d: number, color = '#ff8a1f') {
  return `<div class="bar">${Array.from({ length: d }, (_, i) => `<span style="background:${i < n ? color : '#fff'}"></span>`).join('')}</div>`;
}

export function mathQuestion(item: string): Question {
  const [kind, rest] = item.split(':');
  if (kind === 'x') {
    let [a, b] = rest.split('x').map(Number); if (Math.random() < 0.5) [a, b] = [b, a];
    return { item, step: 1, kind: 'number', prompt: `${a} × ${b}`, answer: String(a * b), why: timesWhy(a, b),
      hint: `<p>${a} rows of ${b} pies</p>${a * b <= 60 ? rows(a, b) : rows(Math.min(a, b), Math.max(a, b))}<p class="trick">💡 ${strategy(a, b)}</p>`,
      example: `<p>${a} × ${b} is ${a} groups of ${b}.</p><p>${Array.from({ length: a }, () => b).join(' + ')} = <b>${a * b}</b></p>` };
  }
  if (kind === 'd') {
    let [t, a] = rest.split('/').map(Number), q = t / a; if (Math.random() < 0.5) [a, q] = [q, a]; // 42 ÷ 6 and 42 ÷ 7 are one fact, asked both ways
    return { item, step: 2, kind: 'number', prompt: `${t} ÷ ${a}`, answer: String(q),
      why: (g) => { const n = Number(g); return n * a > t ? `${a} × ${n} = ${n * a}. That's more than ${t}.` : n * a < t ? `${a} × ${n} = ${n * a}. That's less than ${t}.` : ''; },
      hint: `<p>Share ${t} pies with ${a} monsters. How many each?</p>${rows(a, q)}`,
      example: `<p>${t} ÷ ${a} asks: ${a} × what = ${t}?</p><p>${a} × <b>${q}</b> = ${t}</p>` };
  }
  if (kind === 'm3') {
    let a: number, b: number;
    if (rest === 'tens') { a = ri(2, 9); b = ri(2, 9) * 10; }
    else if (rest === 'hundreds') { a = ri(2, 9); b = ri(2, 9) * 100; }
    else if (rest === '2by1') { a = ri(12, 98); b = ri(3, 9); }
    else { a = ri(102, 899); b = ri(3, 9); }
    const t = Math.floor(a / 10) * 10, o = a % 10;
    return { item, step: 3, kind: 'number', prompt: `${a} × ${b}`, answer: String(a * b),
      hint: rest.length < 9 && (rest === 'tens' || rest === 'hundreds')
        ? `<p>${a} × ${b / (rest === 'tens' ? 10 : 100)} = ${a * b / (rest === 'tens' ? 10 : 100)}, then add ${rest === 'tens' ? 'one zero' : 'two zeros'}.</p>`
        : `<div class="area"><div style="flex:${t}">${t} × ${b}</div><div style="flex:${Math.max(o, 2)}">${o} × ${b}</div></div><p>Split ${a} into ${t} and ${o}.</p>`,
      example: rest === 'tens' || rest === 'hundreds' ? `<p>${a} × ${b} = ${a} × ${b / (rest === 'tens' ? 10 : 100)} × ${rest === 'tens' ? 10 : 100} = <b>${a * b}</b></p>`
        : `<p>${t} × ${b} = ${t * b}</p><p>${o} × ${b} = ${o * b}</p><p>${t * b} + ${o * b} = <b>${a * b}</b></p>` };
  }
  if (kind === 'm4') {
    let a: number, b: number;
    do { a = ri(11, 49); b = ri(11, 29); } while (rest === '2by2' ? (a % 10) * (b % 10) >= 10 : (a % 10) * (b % 10) < 10);
    const at = Math.floor(a / 10) * 10, ao = a % 10, bt = Math.floor(b / 10) * 10, bo = b % 10;
    return { item, step: 4, kind: 'number', prompt: `${a} × ${b}`, answer: String(a * b),
      steps: [{ label: `${at} × ${bt}`, answer: String(at * bt) }, { label: `${ao} × ${bt}`, answer: String(ao * bt) }, { label: `${at} × ${bo}`, answer: String(at * bo) }, { label: `${ao} × ${bo}`, answer: String(ao * bo) }, { label: 'add them up', answer: String(a * b) }],
      hint: `<div class="area4"><div>${at}×${bt}</div><div>${ao}×${bt}</div><div>${at}×${bo}</div><div>${ao}×${bo}</div></div><p>Four boxes, then add them up.</p>`,
      example: `<p>${at}×${bt} = ${at * bt}, ${ao}×${bt} = ${ao * bt}</p><p>${at}×${bo} = ${at * bo}, ${ao}×${bo} = ${ao * bo}</p><p>${at * bt} + ${ao * bt} + ${at * bo} + ${ao * bo} = <b>${a * b}</b></p>` };
  }
  if (kind === 'm5') {
    if (rest === 'rem') {
      const d = ri(3, 9), q = ri(3, 9), r = ri(1, d - 1), t = d * q + r;
      return { item, step: 5, kind: 'number', prompt: `${t} ÷ ${d} = ? remainder ${r}`, answer: String(q),
        hint: `<p>${t} pies shared by ${d} monsters, ${r} left over.</p>${rows(d, q)}<p>+ ${pies(r)}</p>`,
        example: `<p>${d} × ${q} = ${d * q}, and ${t} − ${d * q} = ${r} left.</p><p>So ${t} ÷ ${d} = <b>${q}</b> remainder ${r}</p>` };
    }
    const d = ri(3, 9), q = ri(12, 99), t = d * q, qt = Math.floor(q / 10) * 10;
    return { item, step: 5, kind: 'number', prompt: `${t} ÷ ${d}`, answer: String(q),
      steps: [{ label: `${d} × ${qt}`, answer: String(d * qt) }, { label: `${t} − ${d * qt}`, answer: String(t - d * qt) }, { label: `${t - d * qt} ÷ ${d}`, answer: String(q % 10) }, { label: `${qt} + ${q % 10}`, answer: String(q) }],
      hint: `<p>How many ${d}s fit in ${Math.floor(t / 10) * 10}? Then the rest.</p>`,
      example: `<p>${d} × ${Math.floor(q / 10) * 10} = ${d * Math.floor(q / 10) * 10}</p><p>${t} − ${d * Math.floor(q / 10) * 10} = ${t - d * Math.floor(q / 10) * 10}, and ÷ ${d} = ${q % 10}</p><p>${Math.floor(q / 10) * 10} + ${q % 10} = <b>${q}</b></p>` };
  }
  if (kind === 'm7') {
    if (rest === 'times') {
      const d = [3, 4, 5, 6, 8][ri(0, 4)], n = ri(1, d - 1), w = ri(2, 5);
      return { item, step: 7, kind: 'number', prompt: `${w} × ${n}/${d} = ?/${d}`, answer: String(w * n),
        hint: `${Array.from({ length: w }, () => bar(n, d)).join('')}<p>${w} bars, each with ${n} of ${d} pieces. Count all the colored pieces.</p>`,
        example: `<p>${w} × ${n}/${d} = ${Array.from({ length: w }, () => `${n}/${d}`).join(' + ')} = <b>${w * n}/${d}</b></p>` };
    }
    const d = [2, 3, 4, 5][ri(0, 3)], k = ri(2, 3), D = d * k, a = ri(1, d - 1), b = ri(1, D - 1), add = rest === 'adddiff';
    const A = a * k, ans = add ? A + b : A - b;
    if (!add && ans <= 0) return mathQuestion(item);
    return { item, step: 7, kind: 'number', prompt: `${a}/${d} ${add ? '+' : '−'} ${b}/${D} = ?/${D}`, answer: String(ans),
      steps: [{ label: `${a}/${d} = ?/${D}`, answer: String(A) }, { label: `${A}/${D} ${add ? '+' : '−'} ${b}/${D} = ?/${D}`, answer: String(ans) }],
      hint: `${bar(a, d)}${bar(A, D)}<p>Cut each piece of ${a}/${d} into ${k}. Now both have ${D} pieces.</p>`,
      example: `<p>${a}/${d} = ${A}/${D} (times ${k} on top and bottom)</p><p>${A}/${D} ${add ? '+' : '−'} ${b}/${D} = <b>${ans}/${D}</b></p>` };
  }
  if (kind === 'm8') {
    // two-step stories set in the town, with shop prices
    const who = ['Logan', 'Caleb', 'Emma', 'Grumbo', 'Fizz'][ri(0, 4)];
    if (rest === 'shop') {
      const n = ri(2, 6), p = ri(3, 9), pay = Math.ceil((n * p + 1) / 10) * 10 + (Math.random() < 0.5 ? 10 : 0);
      return { item, step: 8, kind: 'number', prompt: `${who} buys ${n} hats. Each hat costs 🪙${p}. ${who} pays 🪙${pay}. How much change?`, answer: String(pay - n * p),
        steps: [{ label: `${n} hats × 🪙${p}`, answer: String(n * p) }, { label: `🪙${pay} − 🪙${n * p}`, answer: String(pay - n * p) }],
        hint: `<p>First: how much do the hats cost? Then: take that away from 🪙${pay}.</p>`, example: `<p>${n} × ${p} = ${n * p}</p><p>${pay} − ${n * p} = <b>${pay - n * p}</b></p>` };
    }
    if (rest === 'share') {
      const k = ri(3, 6), each = ri(3, 9), extra = ri(2, 9), tot = k * each + extra;
      return { item, step: 8, kind: 'number', prompt: `${who} has ${tot} cookies, eats ${extra}, and shares the rest with ${k} monsters. How many does each monster get?`, answer: String(each),
        steps: [{ label: `${tot} − ${extra}`, answer: String(tot - extra) }, { label: `${tot - extra} ÷ ${k}`, answer: String(each) }],
        hint: `<p>First take away the ones ${who} eats. Then share.</p>`, example: `<p>${tot} − ${extra} = ${tot - extra}</p><p>${tot - extra} ÷ ${k} = <b>${each}</b></p>` };
    }
    if (rest === 'bus') {
      const r = ri(3, 8), per = ri(4, 9), off = ri(3, 12);
      return { item, step: 8, kind: 'number', prompt: `The sky train has ${r} cars with ${per} monsters in each. At the park ${off} get off. How many are still on?`, answer: String(r * per - off),
        steps: [{ label: `${r} × ${per}`, answer: String(r * per) }, { label: `${r * per} − ${off}`, answer: String(r * per - off) }],
        hint: `<p>How many monsters at the start? Then some get off.</p>`, example: `<p>${r} × ${per} = ${r * per}</p><p>${r * per} − ${off} = <b>${r * per - off}</b></p>` };
    }
    const wk = ri(3, 8), save = ri(4, 9), cost = ri(20, 60);
    const have = wk * save, more = cost - have;
    if (more <= 0) return mathQuestion(item);
    return { item, step: 8, kind: 'number', prompt: `${who} saves 🪙${save} a week for ${wk} weeks. A toy costs 🪙${cost}. How many more coins are needed?`, answer: String(more),
      steps: [{ label: `${wk} × 🪙${save}`, answer: String(have) }, { label: `🪙${cost} − 🪙${have}`, answer: String(more) }],
      hint: `<p>First: how much is saved? Then: how far from 🪙${cost}?</p>`, example: `<p>${wk} × ${save} = ${have}</p><p>${cost} − ${have} = <b>${more}</b></p>` };
  }
  // fractions
  const d = [2, 3, 4, 5, 6, 8, 10][ri(0, 6)];
  if (rest === 'equal') {
    const n = ri(1, d - 1), k = ri(2, 3);
    return { item, step: 6, kind: 'number', prompt: `${n}/${d} = ?/${d * k}`, answer: String(n * k),
      hint: `${bar(n, d)}${bar(n * k, d * k)}<p>Same amount, cut into smaller pieces.</p>`,
      example: `<p>The bottom was multiplied by ${k}, so the top is too.</p><p>${n} × ${k} = <b>${n * k}</b></p>` };
  }
  if (rest === 'compare') {
    if (d < 3) return mathQuestion(item); // halves have only one piece to compare
    if (Math.random() < 0.5) { // the same top: here the bigger bottom is the smaller piece
      let e = d; while (e === d) e = [3, 4, 5, 6, 8, 10][ri(0, 5)]; const n = ri(1, Math.min(d, e) - 1), lo = Math.min(d, e);
      return { item, step: 6, kind: 'choice', prompt: `Which is bigger?`, answer: `${n}/${lo}`, choices: shuffle([{ label: `${n}/${d}` }, { label: `${n}/${e}` }]),
        why: (g) => (g ? `Cut into ${Math.max(d, e)} pieces, each piece is smaller than when you cut into ${lo}.` : ''),
        hint: `${bar(n, d)}${bar(n, e, '#2ec4b6')}<p>The same number of pieces. Which pieces are bigger?</p>`,
        example: `<p>Both have ${n} ${n === 1 ? 'piece' : 'pieces'}. Fewer cuts make bigger pieces, so <b>${n}/${lo}</b> is bigger.</p>` };
    }
    let a = ri(1, d - 1), b = ri(1, d - 1); while (b === a) b = ri(1, d - 1);
    const big = Math.max(a, b);
    return { item, step: 6, kind: 'choice', prompt: `Which is bigger?`, answer: `${big}/${d}`,
      choices: shuffle([{ label: `${a}/${d}` }, { label: `${b}/${d}` }]),
      hint: `${bar(a, d)}${bar(b, d, '#2ec4b6')}<p>Same size pieces: more pieces is more.</p>`,
      example: `<p>Both are cut into ${d} pieces. ${big} pieces is more, so <b>${big}/${d}</b> is bigger.</p>` };
  }
  const a = ri(1, d - 1), b = rest === 'addsame' ? ri(1, d - a) : ri(1, a);
  const ans = rest === 'addsame' ? a + b : a - b;
  return { item, step: 6, kind: 'number', prompt: `${a}/${d} ${rest === 'addsame' ? '+' : '−'} ${b}/${d} = ?/${d}`, answer: String(ans),
    hint: `${bar(a, d)}${bar(b, d, '#2ec4b6')}<p>Count the pieces. The bottom number stays ${d}.</p>`,
    example: `<p>${a} ${rest === 'addsame' ? '+' : '−'} ${b} = ${ans}, so the answer is <b>${ans}/${d}</b></p>` };
}

// ---------------- reading ----------------
// All 26 letters in the usual phonics order (s a t p i n first, because they already make words). A letter is
// taught by its sound; the first two or three words of each have the clearest pictures. x is heard at the end.
// No little picture shows an igloo or ink, so these two are drawn (only for a card: signs and balloons in the world cannot show them).
const IGLOO = '<svg viewBox="0 0 100 100" style="width:1em;height:1em;vertical-align:-.12em"><path d="M8 82a42 46 0 0 1 84 0z" fill="#dff3ff" stroke="#5aa7d6" stroke-width="4" stroke-linejoin="round"/><path d="M12 64h76M20 48h60M36 38v10M62 38v10M28 48v16M50 48v10M72 48v16M20 64v18M80 64v18M50 36v12" stroke="#8cc7ea" stroke-width="3" fill="none"/><path d="M30 84v-10a20 20 0 0 1 40 0v10z" fill="#eefaff" stroke="#5aa7d6" stroke-width="4"/><path d="M38 84v-9a12 12 0 0 1 24 0v9z" fill="#2c5d86"/><path d="M2 84h96" stroke="#bfe4f7" stroke-width="7" stroke-linecap="round"/></svg>';
const INK = '<svg viewBox="0 0 100 100" style="width:1em;height:1em;vertical-align:-.12em"><path d="M14 86a10 7 0 0 1 12-8q30-6 58 1a9 6 0 0 1-2 12H22a9 6 0 0 1-8-5z" fill="#3b3fb0"/><path d="M36 30h28v12q20 6 20 24v12a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8V66q0-18 20-24z" fill="#e8f1ff" stroke="#4a5a8a" stroke-width="4" stroke-linejoin="round"/><path d="M20 62q30 6 60 0v15a5 5 0 0 1-5 5H25a5 5 0 0 1-5-5z" fill="#3b3fb0"/><rect x="33" y="16" width="34" height="15" rx="4" fill="#6b4a2b"/><rect x="30" y="58" width="40" height="17" rx="3" fill="#fff"/><path d="M50 60q6 7 0 12q-6-5 0-12z" fill="#3b3fb0"/></svg>';
const FIRST: Record<string, [string, string][]> = {
  s: [['sun', '☀️'], ['sock', '🧦'], ['snail', '🐌'], ['seal', '🦭']],
  a: [['apple', '🍎'], ['ant', '🐜'], ['alligator', '🐊']],
  t: [['tiger', '🐯'], ['tent', '⛺'], ['turtle', '🐢'], ['tooth', '🦷']],
  p: [['pig', '🐷'], ['pizza', '🍕'], ['pear', '🍐'], ['penguin', '🐧']],
  i: [['igloo', IGLOO], ['ink', INK]],
  n: [['nose', '👃'], ['nest', '🪺'], ['nut', '🥜'], ['net', '🥅']],
  m: [['moon', '🌙'], ['mouse', '🐭'], ['milk', '🥛'], ['monkey', '🐵']],
  d: [['dog', '🐶'], ['duck', '🦆'], ['door', '🚪'], ['dinosaur', '🦕']],
  g: [['goat', '🐐'], ['gorilla', '🦍'], ['ghost', '👻'], ['guitar', '🎸']],
  o: [['octopus', '🐙'], ['otter', '🦦'], ['olive', '🫒']],
  c: [['cat', '🐱'], ['cow', '🐄'], ['car', '🚗'], ['cake', '🎂']],
  k: [['key', '🔑'], ['kite', '🪁'], ['kangaroo', '🦘'], ['koala', '🐨']],
  e: [['egg', '🥚'], ['elephant', '🐘'], ['elf', '🧝']],
  u: [['umbrella', '☂️'], ['up', '⬆️']],
  r: [['robot', '🤖'], ['rabbit', '🐰'], ['rainbow', '🌈'], ['rocket', '🚀']],
  h: [['hat', '🎩'], ['horse', '🐴'], ['house', '🏠'], ['heart', '❤️']],
  b: [['bear', '🐻'], ['banana', '🍌'], ['bus', '🚌'], ['balloon', '🎈']],
  f: [['fish', '🐟'], ['fox', '🦊'], ['fire', '🔥'], ['foot', '🦶']],
  l: [['lion', '🦁'], ['lemon', '🍋'], ['leaf', '🍃'], ['ladybug', '🐞']],
  j: [['jellyfish', '🪼'], ['jar', '🫙'], ['jacket', '🧥']],
  v: [['volcano', '🌋'], ['violin', '🎻'], ['van', '🚐'], ['vampire', '🧛']],
  w: [['worm', '🪱'], ['watermelon', '🍉'], ['wolf', '🐺'], ['web', '🕸️']],
  y: [['yo-yo', '🪀'], ['yarn', '🧶'], ['yawn', '🥱']],
  z: [['zebra', '🦓'], ['zombie', '🧟'], ['zero', '0️⃣']],
  q: [['queen', '👸'], ['question', '❓'], ['quiet', '🤫']],
  x: [['fox', '🦊'], ['box', '📦'], ['six', '6️⃣']],
};
/** letters that can stand for the same sound: never two of them to pick from */
const SAME = ['ckq', 'xs', 'xk', 'xc'];
const alike = (a: string, b: string) => SAME.some((s) => s.includes(a) && s.includes(b));
export const LETTERS = Object.keys(FIRST);
// three-letter words with clear pictures
export const CVC: [string, string][] = [
  ['cat', '🐱'], ['dog', '🐶'], ['pig', '🐷'], ['sun', '☀️'], ['hat', '🎩'], ['bat', '🦇'], ['bus', '🚌'], ['bed', '🛏️'],
  ['fox', '🦊'], ['map', '🗺️'], ['box', '📦'], ['web', '🕸️'], ['hen', '🐔'], ['net', '🥅'], ['bag', '👜'], ['bug', '🐛'],
  ['rat', '🐀'], ['cap', '🧢'], ['van', '🚐'], ['ant', '🐜'], ['ten', '🔟'], ['leg', '🦵'], ['nut', '🥜'], ['mug', '☕'],
  ['log', '🪵'], ['egg', '🥚'], ['cup', '🥤'], ['pen', '🖊️'], ['hut', '🛖'], ['six', '6️⃣'], ['cot', '🛏️'], ['kid', '🧒'],
  ['pin', '📌'], ['man', '👨'], ['nap', '😴'], ['sad', '😢'], ['mad', '😡'],
];
const cvcPic = Object.fromEntries(CVC);
// close look-alikes, for picking the right picture
const NEAR: Record<string, string[]> = { pin: ['pig', 'pen'], man: ['map', 'mad'], bag: ['bug', 'bat'], hut: ['hat', 'nut'], nap: ['map', 'cap'], sad: ['mad', 'sun'], mad: ['sad', 'map'], cat: ['cap', 'hat'], cap: ['cat', 'map'], hat: ['cat', 'bat'], bat: ['hat', 'rat'], rat: ['bat', 'cat'], pig: ['pen', 'pin'], pen: ['pin', 'hen'], hen: ['pen', 'ten'], ten: ['hen', 'net'], net: ['nut', 'ten'], nut: ['net', 'bug'], dog: ['log', 'fox'], log: ['dog', 'leg'], leg: ['log', 'egg'], fox: ['box', 'dog'], box: ['fox', 'bus'], bus: ['box', 'bug'], bug: ['bus', 'mug'], mug: ['bug', 'cup'], cup: ['mug', 'cap'], sun: ['bus', 'nut'] };

const READ_ITEMS: { id: string; step: number }[] = [];
LETTERS.forEach((l) => READ_ITEMS.push({ id: `first:${l}`, step: 1 }));
const STEP_WORDS = CVC.filter(([w]) => w !== 'cot' && w !== 'six' && w !== 'kid').map(([w]) => w);
STEP_WORDS.forEach((w) => READ_ITEMS.push({ id: `last:${w}`, step: 2 }));
STEP_WORDS.forEach((w) => READ_ITEMS.push({ id: `read:${w}`, step: 3 }));
STEP_WORDS.forEach((w) => READ_ITEMS.push({ id: `spell:${w}`, step: 4 }));

// step 5: sh, ch, th and blends; a tile can hold two letters
const DIG: [string, string, string[]][] = [
  ['ship', '🚢', ['sh', 'i', 'p']], ['shop', '🏪', ['sh', 'o', 'p']], ['fish', '🐟', ['f', 'i', 'sh']], ['shell', '🐚', ['sh', 'e', 'll']],
  ['chick', '🐤', ['ch', 'i', 'ck']], ['chips', '🍟', ['ch', 'i', 'p', 's']], ['bath', '🛁', ['b', 'a', 'th']], ['thumb', '👍', ['th', 'u', 'mb']],
  ['frog', '🐸', ['f', 'r', 'o', 'g']], ['crab', '🦀', ['c', 'r', 'a', 'b']], ['drum', '🥁', ['d', 'r', 'u', 'm']], ['flag', '🚩', ['f', 'l', 'a', 'g']],
  ['star', '⭐', ['s', 't', 'ar']], ['sled', '🛷', ['s', 'l', 'e', 'd']], ['swan', '🦢', ['s', 'w', 'a', 'n']], ['clock', '🕐', ['c', 'l', 'o', 'ck']],
];
const digPic = Object.fromEntries(DIG.map(([w, p]) => [w, p]));
const digUnits = Object.fromEntries(DIG.map(([w, , u]) => [w, u]));
/** the sounds of a word, one after the other: "c... a... t" (gg is one sound) */
const unitsOf = (w: string): string[] => digUnits[w] ?? w.match(/(.)\1|./g)!;
/** The letters a child needs to have met before this word can be read or spelled (sentences and tricky words need none: they come after all the letters). */
export function lettersIn(item: string): string[] { const [k, w] = item.split(':'); return /^(last|read|spell|read2|spell2)$/.test(k) ? [...new Set(w)] : []; }
const DIG_NEAR: Record<string, string[]> = { ship: ['shop', 'chips'], shop: ['ship', 'chips'], fish: ['dish', 'ship'], shell: ['sled', 'ship'], chick: ['chips', 'clock'], chips: ['ship', 'chick'], bath: ['bat', 'thumb'], thumb: ['drum', 'bath'], frog: ['flag', 'crab'], crab: ['drum', 'frog'], drum: ['crab', 'thumb'], flag: ['frog', 'sled'], star: ['swan', 'sled'], sled: ['shell', 'star'], swan: ['star', 'sled'], clock: ['chick', 'crab'] };
DIG.forEach(([w]) => { READ_ITEMS.push({ id: `read2:${w}`, step: 5 }); READ_ITEMS.push({ id: `spell2:${w}`, step: 5 }); });
// step 6: tricky words; the odd part is coloured
export const TRICK: [string, number[]][] = [['the', [2]], ['said', [1, 2]], ['was', [1]], ['you', [1, 2]], ['they', [2, 3]], ['are', [2]], ['to', [1]], ['do', [1]], ['of', [1]], ['one', [0, 1, 2]], ['come', [1, 3]], ['some', [1, 3]], ['have', [3]], ['what', [2]], ['who', [1, 2]], ['my', [1]]];
TRICK.forEach(([w]) => READ_ITEMS.push({ id: `trick:${w}`, step: 6 }));
// step 7: short sentences; the matching picture becomes the pet's move
const SENT: [string, string, Question['move']][] = [
  ['hop on the log', '🐸🪵', 'hop'], ['a cat in a hat', '🐱🎩', 'dance'], ['the dog can run', '🐶💨', 'run'], ['a fox in a box', '🦊📦', 'jump'],
  ['the pig can dig', '🐷⛏️', 'dig'], ['a bug on a rug', '🐛🟫', 'spin'], ['the sun is hot', '☀️🔥', 'dance'], ['a hen on a bed', '🐔🛏️', 'hop'],
  ['the fish can swim', '🐟🌊', 'spin'], ['jump up high', '🦘⬆️', 'jump'], ['a duck in the mud', '🦆🟤', 'dance'], ['spin and spin', '🌀🌀', 'spin'],
];
SENT.forEach((x, i) => READ_ITEMS.push({ id: `sent:${i}`, step: 7 }));
const hl = (w: string, odd: number[]) => w.split('').map((c, i) => (odd.includes(i) ? `<b class="hl">${c}</b>` : c)).join('');

const pickOther = (pool: string[], not: string[], n: number) => shuffle(pool.filter((x) => !not.includes(x))).slice(0, n);
const big = (s: string) => `<div class="pic">${s}</div>`;

export function readingQuestion(item: string): Question {
  const [kind, x] = item.split(':');
  if (kind === 'read2') {
    const opts = shuffle([x, ...(DIG_NEAR[x] ?? pickOther(DIG.map((d) => d[0]), [x], 2)).filter((w) => digPic[w] || cvcPic[w]).slice(0, 2)]);
    while (opts.length < 3) opts.push(pickOther(DIG.map((d) => d[0]), opts, 1)[0]);
    const u = digUnits[x];
    return { item, step: 5, kind: 'choice', prompt: x, say: 'Read the word. Pick its picture.', answer: x,
      choices: opts.map((w) => ({ label: w, pic: digPic[w] ?? cvcPic[w] ?? '❓', say: '', hideLabel: true } as any)),
      hint: `<p class="word">${u.map((p) => (p.length > 1 ? `<b class="hl">${p}</b>` : p)).join(' ')}</p><p>The colored letters make one sound together.</p>`, hintSay: u.map((p) => `/${p}/`).join(' '),
      example: `<p class="word">${x}</p>${big(digPic[x])}<p>${u.join('… ')}… ${x}!</p>`,
      praise: `${u.join('... ')}... ${x}!`,
      why: (g) => (g && g !== x ? `That picture is ${g}. This word is ${x}: ${u.join('… ')}.` : '') };
  }
  if (kind === 'spell2') {
    const u = digUnits[x], extra = shuffle(['sh', 'ch', 'th', 'a', 'e', 'o', 'r', 'l', 't', 's'].filter((t) => !u.includes(t))).slice(0, 3);
    return { item, step: 5, kind: 'tiles', prompt: '', say: `${x}. Spell ${x}.`, picture: digPic[x], answer: x, units: u, tiles: shuffle([...u, ...extra]),
      hint: `${big(digPic[x])}<p>Say it slowly: ${u.join('… ')}</p><p>Some tiles have two letters for one sound.</p>`, hintSay: `${u.join('... ')}... ${x}!`, praise: `${u.join('... ')}... ${x}!`,
      example: `${big(digPic[x])}<p class="word">${u.map((p) => (p.length > 1 ? `<b class="hl">${p}</b>` : p)).join('')}</p>` };
  }
  if (kind === 'trick') {
    const odd = TRICK.find((t) => t[0] === x)![1];
    const opts = shuffle([x, ...pickOther(TRICK.map((t) => t[0]), [x], 2)]);
    return { item, step: 6, kind: 'choice', prompt: '', say: `${x}. Find the word ${x}.`, answer: x,
      choices: opts.map((w) => ({ label: w, say: w })),
      hint: `<p class="word">${hl(x, odd)}</p><p>A tricky word: the colored part doesn't sound the way it looks. Remember its shape.</p>`,
      example: `<p class="word">${hl(x, odd)}</p><p>This says <b>${x}</b>.</p>`,
      praise: `${x}. Yes, ${x}!`,
      why: (g) => (g && g !== x ? `That word says ${g}. ${x} looks like this: ${x.split('').join(' ')}.` : '') };
  }
  if (kind === 'sent') {
    const i = Number(x), [text, pic, move] = SENT[i];
    const others = shuffle(SENT.map((_, k) => k).filter((k) => k !== i)).slice(0, 2);
    const opts = shuffle([i, ...others]);
    return { item, step: 7, kind: 'choice', prompt: text, say: 'Read it. Then pick the picture.', answer: text, move,
      choices: opts.map((k) => ({ label: SENT[k][0], pic: SENT[k][1], say: '', hideLabel: true } as any)),
      hint: `<p>Read one word at a time: ${text.split(' ').map((w) => `<b>${w}</b>`).join(' · ')}</p>`,
      example: `<p class="word" style="font-size:40px">${text}</p>${big(pic)}`,
      praise: `${text}!` };
  }
  if (kind === 'first') {
    const end = x === 'x', at = LETTERS.indexOf(x), words = FIRST[x], [word, pic] = words[ri(0, words.length - 1)];
    // only letters taught before this one to pick from (the first four letters come as a group)
    const met = LETTERS.slice(0, Math.max(4, at)).filter((l) => l !== x && !alike(l, x)), other = pickOther(met, [], 2);
    const mark = (w: string) => (end ? `${w.slice(0, -1)}<b class="hl">${w.slice(-1)}</b>` : `<b class="hl">${x === 'q' ? 'qu' : w[0]}</b>${w.slice(x === 'q' ? 2 : 1)}`), does = end ? 'ends with' : 'starts with';
    const base = { item, step: 1, kind: 'choice' as const, answer: x,
      teach: { html: `<div class="letter">${x === 'q' ? 'qu' : x}</div><div class="pic">${words[0][1]} ${words[1][1]}</div><p style="font-size:34px">${mark(words[0][0])} &nbsp; ${mark(words[1][0])}</p>`,
        say: x === 'q' ? `This is q. Q always brings its friend u. Together they say /q/. ${words[0][0]}. ${words[1][0]}.` : `This is ${x}. It says /${x}/. /${x}/... ${words[0][0]}. /${x}/... ${words[1][0]}.`.replace(end ? /\/x\/\.\.\. /g : /$^/, '') },
      hint: `${big(pic)}<p>Say it slowly and listen to the ${end ? 'end' : 'start'}: ${mark(word)}</p>`, hintSay: end ? `${word}... /x/.` : `/${x}/... ${word}.`,
      example: `${big(pic)}<p>${mark(word)} ${does} <b>${x}</b></p>`,
      why: (g: string) => (g && g !== x ? `${word} ${does} ${x}. ${FIRST[g] ? `${g} says “${written(g)}”.` : ''}` : ''),
      whySay: (g: string) => `${word} ${does} /${x}/.${FIRST[g] && g !== x ? ` That was ${g}: /${g}/.` : ''}`,
      praise: `/${x}/... ${word}!` };
    const letters = shuffle([x, ...other]).map((label) => ({ label })), way = Math.random();
    // hear the sound, find the letter
    if (way < 0.35) return { ...base, prompt: '', picture: '👂', say: `Which letter says /${x}/?`, choices: letters };
    // see the letter, find a picture that starts with it
    if (way < 0.6 && !end && ![x, ...other].includes('i')) {
      const [w, p] = words[ri(0, 1)], wrong = other.map((l) => FIRST[l][ri(0, 1)]), name = (l: string) => [[w, p], ...wrong].find((c) => c[0] === l);
      return { ...base, prompt: x, say: `Which one starts with /${x}/?`, answer: w, choices: shuffle([[w, p], ...wrong]).map(([label, q]) => ({ label, pic: q, say: '', hideLabel: true } as any)), hint: `<p class="word">${x}</p><p>Say the name of each picture. Listen to the start.</p>`, hintSay: `/${x}/.`,
        example: `${big(p)}<p>${mark(w)} starts with <b>${x}</b></p>`, praise: `/${x}/... ${w}!`, why: (g) => (g !== w && name(g) ? `That is ${g}. It starts with ${g[0]}.` : ''), whySay: (g) => (g !== w && name(g) ? `That is ${g}. It starts with /${g[0]}/.` : '') };
    }
    return { ...base, prompt: '', picture: pic, say: end ? `${word}. Which letter is at the end of ${word}?` : `${word}. What does ${word} start with?`, choices: letters };
  }
  const pic = cvcPic[x], slow = `${unitsOf(x).join('... ')}... ${x}!`;
  if (kind === 'last') {
    const pos = Math.random() < 0.5 ? 2 : 1, letter = x[pos];
    const shown = x.split('').map((c, i) => (i === pos ? '_' : c)).join('');
    const pool = pos === 1 ? ['a', 'e', 'i', 'o', 'u'] : 'tgnpdbxsm'.split('');
    const opts = shuffle([letter, ...pickOther(pool, [letter], 2)]);
    return { item, step: 2, kind: 'choice', prompt: shown, say: `${x}. Which letter is missing?`, picture: pic, answer: letter,
      choices: opts.map((l) => ({ label: l, say: l })),
      hint: `${big(pic)}<p>Say it slowly: ${unitsOf(x).join('… ')}</p>`, hintSay: slow, praise: slow,
      example: `${big(pic)}<p>${x.split('').map((c, i) => (i === pos ? `<b class="hl">${c}</b>` : c)).join('')}</p>` };
  }
  if (kind === 'read') {
    const near = (NEAR[x] ?? pickOther(STEP_WORDS, [x], 2)).slice(0, 2);
    const opts = shuffle([x, ...near]);
    return { item, step: 3, kind: 'choice', prompt: x, say: 'Read the word. Pick its picture.', answer: x,
      choices: opts.map((w) => ({ label: '', pic: cvcPic[w] ?? '❓', say: '' })).map((c, i) => ({ ...c, label: opts[i], hideLabel: true } as any)),
      hint: `<p class="word">${x.split('').join(' ')}</p><p>Say each sound, then blend them.</p>`, hintSay: unitsOf(x).map((u) => `/${u}/`).join(' '),
      example: `<p class="word">${x}</p>${big(pic)}<p>${unitsOf(x).join('… ')}… ${x}!</p>`,
      praise: slow,
      why: (g) => { if (!g || g === x) return ''; const k = [0, 1, 2].find((j) => g[j] !== x[j]); return k == null ? '' : `That picture is ${g}. Look at the ${['first', 'middle', 'last'][k]} letter: ${x[k]}, not ${g[k]}.`; } };
  }
  // spell with tiles
  const tiles = shuffle([...x.split(''), ...pickOther('abcdefghijklmnoprstuvw'.split(''), x.split(''), 2)]);
  return { item, step: 4, kind: 'tiles', prompt: '', say: `${x}. Spell ${x}.`, picture: pic, answer: x, tiles,
    hint: `${big(pic)}<p>Say it slowly: ${x.split('').join('… ')}</p>`, hintSay: slow, praise: slow,
    example: `${big(pic)}<p class="word">${x}</p>` };
}

// ---------------- every subject ----------------
/** The subjects each child gets, in the order the grown-ups' page lists them. */
export const SUBJECTS: Record<Track, { sub: Sub; name: string; topics?: Topic[] }[]> = {
  math: [{ sub: 'math', name: 'Times, divide, fractions' }, { sub: 'numbers', name: 'Everyday math', topics: NUMBERS }, { sub: 'words', name: 'Reading and language', topics: WORDS }, { sub: 'science', name: 'Science', topics: SCIENCE }, { sub: 'world', name: 'Social studies', topics: WORLD }],
  reading: [{ sub: 'reading', name: 'Letters to sentences' }, { sub: 'ears', name: 'Rhymes and sounds', topics: EARS }, { sub: 'build', name: 'Building words and sentences', topics: BUILD }, { sub: 'story', name: 'Stories and meaning', topics: STORY }],
};
export const TOPIC: Record<string, Topic> = {};
const ALL = Object.fromEntries((['math', 'reading'] as Track[]).map((t) => [t, SUBJECTS[t].flatMap((s) => { s.topics?.forEach((x) => (TOPIC[x.id] = x)); return (s.topics ?? (t === 'math' ? MATH_ITEMS : READ_ITEMS)).map((x) => ({ id: x.id, step: x.step, sub: s.sub })); })])) as Record<Track, Item[]>;
export const isTopic = (id: string) => id in TOPIC;
export const topicName = (id: string) => TOPIC[id]?.name;

/** may this topic be asked while the letters in `left` are still to come? */
export const readable = (id: string, left: string[]) => topicReady(TOPIC[id], left);
export function makeQuestion(track: Track, item: string, want?: number, left?: string[]) { return TOPIC[item] ? makeTopic(TOPIC[item], want, left) : track === 'math' ? mathQuestion(item) : readingQuestion(item); }
export const ITEMS = (t: Track) => ALL[t];

/** The same question with three answers to pick from (Balloon pop). */
export function asChoices(q: Question): Question {
  if (q.kind === 'choice') return q.choices!.length <= 3 ? q : { ...q, choices: shuffle([q.choices!.find((c) => c.label === q.answer)!, ...shuffle(q.choices!.filter((c) => c.label !== q.answer)).slice(0, 2)]) };
  if (q.kind === 'sort') {
    const t = q.things![ri(0, q.things!.length - 1)];
    return { ...q, kind: 'choice', prompt: `${t.label}: which one?`, say: `${t.label.replace(/\p{Extended_Pictographic}/gu, '')}. ${q.bins!.join(', or ')}?`, answer: q.bins![t.bin], choices: q.bins!.map((label) => ({ label, say: label })) };
  }
  if (q.kind === 'match') {
    const [p, ...o] = shuffle([...q.pairs!]);
    return { ...q, kind: 'choice', prompt: `Which one goes with “${p[0]}”?`, say: `Which one goes with ${p[0].replace(/\p{Extended_Pictographic}/gu, '')}?`, answer: p[1], choices: shuffle([p, ...o.slice(0, 2)]).map((x) => ({ label: x[1], say: x[1] })) };
  }
  if (q.words) {
    const line = q.units!.join(' ');
    return { ...q, kind: 'choice', words: false, prompt: `${q.prompt} Which one is <b>first</b>?`, say: `${q.say} Which one is first?`, answer: q.units![0], choices: shuffle([q.units![0], ...shuffle(q.units!.slice(1).filter((u) => u !== q.units![0])).slice(0, 2)]).map((label) => ({ label })), tip: line };
  }
  if (q.kind === 'tiles') {
    const near = (NEAR[q.answer] ?? pickOther(STEP_WORDS, [q.answer], 2)).slice(0, 2);
    return { ...q, kind: 'choice', say: `${q.answer}. Find the word ${q.answer}.`, choices: shuffle([q.answer, ...near]).map((w) => ({ label: w })), tiles: undefined };
  }
  const n = Number(q.answer), m = /(\d+) × (\d+)/.exec(q.prompt);
  const cands = m ? [Number(m[1]) * (Number(m[2]) + 1), (Number(m[1]) - 1) * Number(m[2]), n + Number(m[1]), n - Number(m[2])] : [];
  cands.push(n + 1, n - 1, n + 2, n + 10, n - 10);
  const opts = [...new Set(cands.filter((v) => v > 0 && v !== n))];
  const picked = shuffle(opts.slice(0, 4)).slice(0, 2);
  return { ...q, kind: 'choice', choices: shuffle([n, ...picked]).map((v) => ({ label: String(v) })) };
}
