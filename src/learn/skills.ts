// The two ladders from the plan: Logan's math and Caleb's reading.
// A skill is small (one fact, one spelling pattern). Each item has an id the engine
// tracks, a step on the ladder, and makes a question when asked.

export type Track = 'math' | 'reading';

export interface Question {
  item: string;            // the skill item this question practises
  step: number;
  kind: 'number' | 'choice' | 'tiles';
  prompt: string;          // text shown (math) or a short line (reading)
  say?: string;            // spoken by Chrome's voice (reading track)
  picture?: string;        // an emoji picture shown big
  answer: string;          // the right answer as text
  choices?: { label: string; pic?: string; say?: string }[];
  tiles?: string[];        // letter tiles to build the answer from
  hint: string;            // HTML: a picture that explains it
  example: string;         // HTML: a worked example
}

const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pies = (n: number) => '🥧'.repeat(n);
const rows = (a: number, b: number) => `<div class="rows${a * b > 40 ? ' many' : ''}">${Array.from({ length: a }, () => `<div>${pies(b)}</div>`).join('')}</div>`;

// ---------------- math ----------------
/** Every item on the math ladder, in order. Facts are one item each; bigger skills are families. */
export const MATH_ITEMS: { id: string; step: number }[] = [];
for (let a = 2; a <= 12; a++) for (let b = a; b <= 12; b++) MATH_ITEMS.push({ id: `x:${a}x${b}`, step: 1 });
for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) if (a <= b) MATH_ITEMS.push({ id: `d:${a * b}/${a}`, step: 2 });
['tens', 'hundreds', '2by1', '3by1'].forEach((f) => MATH_ITEMS.push({ id: `m3:${f}`, step: 3 }));
['2by2', '2by2carry'].forEach((f) => MATH_ITEMS.push({ id: `m4:${f}`, step: 4 }));
['rem', 'long'].forEach((f) => MATH_ITEMS.push({ id: `m5:${f}`, step: 5 }));
['equal', 'compare', 'addsame', 'subsame'].forEach((f) => MATH_ITEMS.push({ id: `m6:${f}`, step: 6 }));

function bar(n: number, d: number, color = '#ff8a1f') {
  return `<div class="bar">${Array.from({ length: d }, (_, i) => `<span style="background:${i < n ? color : '#fff'}"></span>`).join('')}</div>`;
}

export function mathQuestion(item: string): Question {
  const [kind, rest] = item.split(':');
  if (kind === 'x') {
    let [a, b] = rest.split('x').map(Number); if (Math.random() < 0.5) [a, b] = [b, a];
    return { item, step: 1, kind: 'number', prompt: `${a} × ${b}`, answer: String(a * b),
      hint: `<p>${a} rows of ${b} pies</p>${a * b <= 60 ? rows(a, b) : rows(Math.min(a, b), Math.max(a, b))}`,
      example: `<p>${a} × ${b} is ${a} groups of ${b}.</p><p>${Array.from({ length: a }, () => b).join(' + ')} = <b>${a * b}</b></p>` };
  }
  if (kind === 'd') {
    const [t, a] = rest.split('/').map(Number), q = t / a;
    return { item, step: 2, kind: 'number', prompt: `${t} ÷ ${a}`, answer: String(q),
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
    const d = ri(3, 9), q = ri(12, 99), t = d * q;
    return { item, step: 5, kind: 'number', prompt: `${t} ÷ ${d}`, answer: String(q),
      hint: `<p>How many ${d}s fit in ${Math.floor(t / 10) * 10}? Then the rest.</p>`,
      example: `<p>${d} × ${Math.floor(q / 10) * 10} = ${d * Math.floor(q / 10) * 10}</p><p>${t} − ${d * Math.floor(q / 10) * 10} = ${t - d * Math.floor(q / 10) * 10}, and ÷ ${d} = ${q % 10}</p><p>${Math.floor(q / 10) * 10} + ${q % 10} = <b>${q}</b></p>` };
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
// words with a picture; the first eight letters come first, as in the plan
const FIRST: Record<string, [string, string][]> = {
  s: [['sun', '☀️'], ['sock', '🧦'], ['snail', '🐌'], ['seal', '🦭']],
  a: [['apple', '🍎'], ['ant', '🐜'], ['alligator', '🐊']],
  t: [['tiger', '🐯'], ['tent', '⛺'], ['turtle', '🐢'], ['tooth', '🦷']],
  p: [['pig', '🐷'], ['pizza', '🍕'], ['pear', '🍐'], ['penguin', '🐧']],
  i: [['igloo', '🛖'], ['ink', '🖋️']],
  n: [['nose', '👃'], ['nest', '🪺'], ['nut', '🥜'], ['net', '🥅']],
  m: [['moon', '🌙'], ['mouse', '🐭'], ['milk', '🥛'], ['monkey', '🐵']],
  d: [['dog', '🐶'], ['duck', '🦆'], ['door', '🚪'], ['dinosaur', '🦕']],
};
export const LETTERS = Object.keys(FIRST);
// three-letter words with clear pictures
export const CVC: [string, string][] = [
  ['cat', '🐱'], ['dog', '🐶'], ['pig', '🐷'], ['sun', '☀️'], ['hat', '🎩'], ['bat', '🦇'], ['bus', '🚌'], ['bed', '🛏️'],
  ['fox', '🦊'], ['map', '🗺️'], ['box', '📦'], ['web', '🕸️'], ['hen', '🐔'], ['net', '🥅'], ['pan', '🍳'], ['bug', '🐛'],
  ['rat', '🐀'], ['cap', '🧢'], ['van', '🚐'], ['ant', '🐜'], ['ten', '🔟'], ['leg', '🦵'], ['nut', '🥜'], ['mug', '☕'],
  ['log', '🪵'], ['egg', '🥚'], ['cup', '🥤'], ['pen', '🖊️'], ['jam', '🍯'], ['six', '6️⃣'], ['cot', '🛏️'], ['kid', '🧒'],
];
const cvcPic = Object.fromEntries(CVC);
// close look-alikes, for picking the right picture
const NEAR: Record<string, string[]> = { cat: ['cap', 'hat'], cap: ['cat', 'map'], hat: ['cat', 'bat'], bat: ['hat', 'rat'], rat: ['bat', 'cat'], pig: ['pen', 'pan'], pan: ['pen', 'pig'], pen: ['pan', 'hen'], hen: ['pen', 'ten'], ten: ['hen', 'net'], net: ['nut', 'ten'], nut: ['net', 'bug'], dog: ['log', 'fox'], log: ['dog', 'leg'], leg: ['log', 'egg'], fox: ['box', 'dog'], box: ['fox', 'bus'], bus: ['box', 'bug'], bug: ['bus', 'mug'], mug: ['bug', 'cup'], cup: ['mug', 'cap'], sun: ['bus', 'nut'] };

export const READ_ITEMS: { id: string; step: number }[] = [];
LETTERS.forEach((l) => READ_ITEMS.push({ id: `first:${l}`, step: 1 }));
const STEP_WORDS = CVC.filter(([w]) => w !== 'cot' && w !== 'six' && w !== 'kid').map(([w]) => w);
STEP_WORDS.forEach((w) => READ_ITEMS.push({ id: `last:${w}`, step: 2 }));
STEP_WORDS.forEach((w) => READ_ITEMS.push({ id: `read:${w}`, step: 3 }));
STEP_WORDS.forEach((w) => READ_ITEMS.push({ id: `spell:${w}`, step: 4 }));

const pickOther = (pool: string[], not: string[], n: number) => shuffle(pool.filter((x) => !not.includes(x))).slice(0, n);
const big = (s: string) => `<div class="pic">${s}</div>`;

export function readingQuestion(item: string): Question {
  const [kind, x] = item.split(':');
  if (kind === 'first') {
    const [word, pic] = FIRST[x][ri(0, FIRST[x].length - 1)];
    const letters = shuffle([x, ...pickOther(LETTERS, [x], 2)]);
    return { item, step: 1, kind: 'choice', prompt: '', say: `${word}. What does ${word} start with?`, picture: pic, answer: x,
      choices: letters.map((l) => ({ label: l, say: l })),
      hint: `${big(pic)}<p>Say it slowly: <b>${word[0]}</b>…${word.slice(1)}</p>`,
      example: `${big(pic)}<p><b class="hl">${word[0]}</b>${word.slice(1)} starts with <b>${word[0]}</b></p>` };
  }
  const pic = cvcPic[x];
  if (kind === 'last') {
    const pos = Math.random() < 0.5 ? 2 : 1, letter = x[pos];
    const shown = x.split('').map((c, i) => (i === pos ? '_' : c)).join('');
    const pool = pos === 1 ? ['a', 'e', 'i', 'o', 'u'] : 'tgnpdbxsm'.split('');
    const opts = shuffle([letter, ...pickOther(pool, [letter], 2)]);
    return { item, step: 2, kind: 'choice', prompt: shown, say: `${x}. Which letter is missing?`, picture: pic, answer: letter,
      choices: opts.map((l) => ({ label: l, say: l })),
      hint: `${big(pic)}<p>Say it slowly: ${x.split('').join('… ')}</p>`,
      example: `${big(pic)}<p>${x.split('').map((c, i) => (i === pos ? `<b class="hl">${c}</b>` : c)).join('')}</p>` };
  }
  if (kind === 'read') {
    const near = (NEAR[x] ?? pickOther(STEP_WORDS, [x], 2)).slice(0, 2);
    const opts = shuffle([x, ...near]);
    return { item, step: 3, kind: 'choice', prompt: x, say: 'Read the word. Pick its picture.', answer: x,
      choices: opts.map((w) => ({ label: '', pic: cvcPic[w] ?? '❓', say: '' })).map((c, i) => ({ ...c, label: opts[i], hideLabel: true } as any)),
      hint: `<p class="word">${x.split('').join(' ')}</p><p>Say each sound, then blend them.</p>`,
      example: `<p class="word">${x}</p>${big(pic)}<p>${x.split('').join('… ')}… ${x}!</p>` };
  }
  // spell with tiles
  const tiles = shuffle([...x.split(''), ...pickOther('abcdefghijklmnoprstuvw'.split(''), x.split(''), 2)]);
  return { item, step: 4, kind: 'tiles', prompt: '', say: `${x}. Spell ${x}.`, picture: pic, answer: x, tiles,
    hint: `${big(pic)}<p>Say it slowly: ${x.split('').join('… ')}</p>`,
    example: `${big(pic)}<p class="word">${x}</p>` };
}

export function makeQuestion(track: Track, item: string) { return track === 'math' ? mathQuestion(item) : readingQuestion(item); }
export const ITEMS = (t: Track) => (t === 'math' ? MATH_ITEMS : READ_ITEMS);

/** The same question with three answers to pick from (Balloon pop). */
export function asChoices(q: Question): Question {
  if (q.kind === 'choice') return q;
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
