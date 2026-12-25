// What is written -> what is said. Splits a text into pieces the voice can say one after the other
// and turns every word into the sounds (phonemes) the voice was trained on. Words the dictionary gets
// wrong (monster noises, letter names, sounds of letters, sums) are listed here by hand.
import { phonemize } from 'phonemizer';
import { CLIP } from './sounds';

/** one piece of speech: its sounds, and where each word of the text starts in them */
export interface Piece { ph: string; words: { at: number; ph: number }[]; /** silence after it, seconds */ gap: number; /** the sound of a letter instead of words */ clip?: string }

// every sign the voice knows, and its number
const SIGNS = ';:,.!?—…"()“” ';
const NUM: Record<string, number> = { ';': 1, ':': 2, ',': 3, '.': 4, '!': 5, '?': 6, '—': 9, '…': 10, '"': 11, '(': 12, ')': 13, '“': 14, '”': 15, ' ': 16, A: 24, I: 25, O: 31, Q: 33, S: 35, T: 36, W: 39, Y: 41, 'ᵊ': 42, a: 43, b: 44, d: 46, e: 47, f: 48, h: 50, i: 51, j: 52, k: 53, l: 54, m: 55, n: 56, o: 57, p: 58, s: 61, t: 62, u: 63, v: 64, w: 65, z: 68, 'ɑ': 69, 'ɒ': 71, 'æ': 72, 'ɔ': 76, 'ð': 81, 'ʤ': 82, 'ə': 83, 'ɛ': 86, 'ɜ': 87, 'ɡ': 92, 'ɪ': 102, 'ŋ': 112, 'θ': 119, 'ɹ': 123, 'ɾ': 125, 'ʃ': 131, 'ʧ': 133, 'ʊ': 135, 'ʌ': 138, 'ʒ': 147, 'ʔ': 148, 'ˈ': 156, 'ˌ': 157, 'ː': 158, 'ᵻ': 177 };
export const toNumbers = (ph: string) => [...ph].map((c) => NUM[c]);
const known = (ph: string) => [...ph].filter((c) => c in NUM).join('');

/** the dictionary's spelling of sounds -> the voice's own */
const tidy = (s: string) => known(s
  .replace(/ʔˌ?n\u0329/g, 'tᵊn').replace(/ʔ/g, 't').replace(/dʒ/g, 'ʤ').replace(/tʃ/g, 'ʧ').replace(/eɪ/g, 'A').replace(/aɪ/g, 'I').replace(/aʊ/g, 'W').replace(/ɔɪ/g, 'Y').replace(/oʊ/g, 'O')
  .replace(/əl(?=$|[^a-zæɑɔəɛɪʊʌAIOWYˈˌ])/g, 'ᵊl').replace(/(\S)\u0329/g, 'ᵊ$1').replace(/ɚ/g, 'əɹ').replace(/ɜːɹ/g, 'ɜɹ').replace(/ɜː/g, 'ɜɹ').replace(/ɪə/g, 'iə').replace(/ɐ/g, 'ə').replace(/r/g, 'ɹ').replace(/g/g, 'ɡ').replace(/[xç]/g, 'k').replace(/ɬ/g, 'l').replace(/ː/g, '').replace(/ɹɹ+/g, 'ɹ'));

/** names of the letters */
const LETTER: Record<string, string> = { a: 'ˈA', b: 'bˈi', c: 'sˈi', d: 'dˈi', e: 'ˈi', f: 'ˈɛf', g: 'ʤˈi', h: 'ˈAʧ', i: 'ˈI', j: 'ʤˈA', k: 'kˈA', l: 'ˈɛl', m: 'ˈɛm', n: 'ˈɛn', o: 'ˈO', p: 'pˈi', q: 'kjˈu', r: 'ˈɑɹ', s: 'ˈɛs', t: 'tˈi', u: 'jˈu', v: 'vˈi', w: 'dˈʌbᵊlju', x: 'ˈɛks', y: 'wˈI', z: 'zˈi' };
/** The sound a letter, or two together, makes in a word: a clip in public/voice/sounds.bin, never "suh" or "muh"
 *  (ilya, 2026-12-25). Any line can hold one: "/s/... sun starts with /s/." */
const SOUND: Record<string, string> = { ...Object.fromEntries('a b d e f g h i j k l m n o p r s t u v w x y z sh ch th qu ar ee oo ai oa'.split(' ').map((x) => [x, x])), c: 'k', ck: 'k', q: 'qu', ll: 'l', mb: 'm', gg: 'g', ss: 's', ff: 'f', zz: 'z', ea: 'ee' };

/** noises and names, by how they are written (small letters, three or more of a letter made two) */
const NOISE: [RegExp, string][] = [
  [/^h+m+$/, 'hˈʌm'], [/^mm+$/, 'mˌmːm'], [/^s+h+$/, 'ʃˈʌʃ'], [/^p+s+t+$/, 'pˈɪst'], [/^b+r+$/, 'bɹˈɜɹ'], [/^g+r+$/, 'ɡɹˈɜɹ'], [/^zz+$/, 'zˈɪz'], [/^p+f+[frt]*t?$/, 'pˈɪft'], [/^pshh+$/, 'pʃˈʌʃ'], [/^b+z+t+$/, 'bˈɪzt'], [/^b+z+$/, 'bˈʌz'], [/^h+r+$/, 'hˈɜɹ'],
  [/^a+h+$/, 'ˈɑː'], [/^wa+h+$/, 'wˈɑː'], [/^oo+h*$/, 'ˈuː'], [/^oh+$/, 'ˈO'], [/^u+g+h+$/, 'ˈʌɡ'], [/^e+k+$/, 'ˈiːk'], [/^e+w+$/, 'ˈiːju'], [/^a+w+$/, 'ˈɔː'], [/^e+$/, 'ˈiː'], [/^wh?e+$/, 'wˈiː'], [/^ya+y$/, 'jˈA'], [/^yee?$/, 'jˈiː'], [/^hee+$/, 'hˈi'], [/^ha+$/, 'hˈɑ'], [/^ho+$/, 'hˈO'], [/^nee+$/, 'nˈiː'], [/^a+r+$/, 'ˈɑɹ'],
  [/^whoo?a+$/, 'wˈOː'], [/^woo+$/, 'wˈuː'], [/^woo+hoo+$/, 'wˈuhˈuː'], [/^wa+hoo+$/, 'wɑhˈuː'], [/^yippee+$/, 'jˈɪpˈi'], [/^geronimo+$/, 'ʤəɹˈɑnəmˈOː'], [/^r+a+h+$/, 'ɹˈɑː'], [/^[gr]*r+o+a+r+$/, 'ɹˈɔːɹ'], [/^b+u+r+p+$/, 'bˈɜːɹp'], [/^achoo+$/, 'əʧˈuː'], [/^nyah+$/, 'njˈæ'], [/^phwee+t$/, 'fwˈiːt'], [/^tweet$/, 'twˈiːt'], [/^skraa+$/, 'skɹˈɑː'], [/^boiing$/, 'bˈYːŋ'], [/^mwah+$/, 'mwˈɑ'], [/^phew$/, 'fjˈu'], [/^nah$/, 'nˈæ'], [/^vroo+m$/, 'vɹˈuːm'], [/^moo+$/, 'mˈuː'], [/^boo+$/, 'bˈuː'],
  [/^caleb$/, 'kˈAləb'], [/^logan$/, 'lˈOɡən'], [/^ilya$/, 'ˈɪljə'], [/^octo$/, 'ˈɑktO'], [/^geyser(s?)$/, 'ɡˈIzəɹ'], [/^rex$/, 'ɹˈɛks'],
];
const LONG_OK = /(oo|ee|ss|ll|zz|ff|tt|pp|gg|bb|dd|nn|mm|rr)/;
const FRACTION: Record<string, [string, string]> = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 8: ['eighth', 'eighths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'], 100: ['hundredth', 'hundredths'] };
const KEEP = /^(TV|DJ|USA|UFO|ABC|OK|BFF|SUV)$/;

/** signs and sums in words */
const wordy = (s: string) => s
  .replace(/(\d),(?=\d{3})/g, '$1').replace(/\$(\d+)(?:\.(\d\d))?/g, (_, d, c) => `${d} dollar${d === '1' ? '' : 's'}${c && +c ? ` and ${+c} cent${+c === 1 ? '' : 's'}` : ''}`)
  .replace(/\b(\d{1,2}):(\d\d)\b/g, (_, h, m) => (m === '00' ? `${h} o'clock` : +m < 10 ? `${h} oh ${+m}` : `${h} ${m}`))
  .replace(/\b(\d+)\/(\d+)\b/g, (m, a, b) => (FRACTION[b] ? `${a === '1' ? 'one' : a} ${FRACTION[b][a === '1' ? 0 : 1]}` : `${a} over ${b}`)).replace(/(\d)\.(\d+)/g, (_, a, b) => `${a} point ${[...b].join(' ')}`)
  .replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/\+/g, ' plus ').replace(/=/g, ' equals ').replace(/^[−-]$|[−-](?=\d)|(?<=\d)[−-]/g, ' minus ').replace(/%/g, ' percent').replace(/&/g, ' and ').replace(/°/g, ' degrees ').replace(/[→]/g, ' ').replace(/_+/g, ' blank ').replace(/</g, ' is less than ').replace(/>/g, ' is more than ')
  .replace(/[-/–]/g, ' ').replace(/\s+/g, ' ').trim();

const speakOne = async (s: string) => tidy((await phonemize(s, 'en-us')).join(' ')).trim();
/** one written word (no punctuation round it) -> plain words for the dictionary, or ready sounds */
function plainWord(w: string): string | { ph: string } {
  let s = w.replace(/[’‘]/g, "'"); if (!KEEP.test(s) && /[A-Z]{2}/.test(s)) s = s.toLowerCase();
  const low = s.toLowerCase(); for (const [re, ph] of NOISE) if (re.test(low)) return { ph };
  if (/([a-z])\1\1/i.test(s)) { const two = low.replace(/([a-z])\1{2,}/g, '$1$1'), one = low.replace(/([a-z])\1{2,}/g, '$1'), o = /oo/.test(two) && /^(zoom|boom|vroom|splosh|sploosh|shoo|moo|cool|spooky|igloo|whoosh|woof|choo|bloop|gloop|goo|poof)/.test(two); s = o || /ee(?!.*[aiou])/.test(two) && !/y/.test(two) && LONG_OK.test(two) && !/^(hee?y|ye+s)/.test(low) ? two : one; for (const [re, ph] of NOISE) if (re.test(s)) return { ph }; }
  return s;
}

interface Tok { at: number; pre: string; say: string | { ph: string } | null; post: string }
const END = /[.!?…]/;
const cleanUp = (t: string) => t.replace(/<[^>]+>/g, (m) => ' '.repeat(m.length)).replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u20e3«»♪♫★☆•·|*#~^\\[\]{}@]/gu, (m) => ' '.repeat(m.length));

function tokens(text: string): Tok[] {
  const out: Tok[] = [];
  for (const m of cleanUp(text).matchAll(/\S+/g)) {
    const [, pre, core, post] = m[0].match(/^((?:["“”'(‘’]|\.{2,}|…)*)(.*?)([^\p{L}\p{N}$%°×÷+=_<>−-]*)$/u)!; const at = m.index!;
    const mark = (s: string) => s.replace(/\.{2,}/g, '…').replace(/[’‘']/g, '').replace(/[^;:,.!?—…"“”()]/g, '');
    if (!core) { if (out.length) out[out.length - 1].post += /^[–—-]+$/.test(m[0]) ? ' —' : mark(m[0]); continue; }
    if (/^[–—]+$|^-{2,}$/.test(core) || (core === '-' && !/\d$/.test(text.slice(0, at).trimEnd()))) { if (out.length) out[out.length - 1].post += ' —'; continue; }
    // "wait...what" and "one,two" are more than one word
    const parts = core.split(/(\.{2,}|…|[,;!?](?=\p{L})|—)/u); let off = at + pre.length;
    parts.forEach((p, i) => { if (i % 2) { out[out.length - 1].post += mark(p === '—' ? '—' : p); off += p.length; return; } if (p) { const w = wordy(p); out.push({ at: off, pre: i ? '' : mark(pre), say: w ? plainWord(w) : null, post: '' }); } off += p.length; });
    out[out.length - 1].post += mark(post);
  }
  // "T. rex", "Dr. Slime": no stop after these
  out.forEach((t, i) => { const n = out[i + 1]; if (t.post === '.' && n && typeof t.say === 'string' && (/^(Mr|Mrs|Ms|Dr|St|vs)$/i.test(t.say) || (/^[A-Z]$/.test(t.say) && /^[a-z]/.test(text.slice(n.at))))) t.post = ''; });
  return out.filter((t) => t.say);
}

/** the sounds of every token of a stretch without a stop in it */
async function sounds(run: Tok[]): Promise<string[]> {
  const res: string[] = new Array(run.length).fill('');
  for (let i = 0; i < run.length;) {
    if (typeof run[i].say !== 'string') { res[i] = (run[i].say as { ph: string }).ph; i++; continue; }
    let j = i; while (j < run.length && typeof run[j].say === 'string') j++;
    const words = run.slice(i, j).map((t) => t.say as string), last = j === run.length;
    // a letter standing alone is called by its name; "a" and "I" only at the end of a stretch
    const named = words.map((w, k) => /^[a-zA-Z]$/.test(w) && w !== 'I' && (w !== 'a' && w !== 'A' || (last && k === words.length - 1)) ? LETTER[w.toLowerCase()] : null);
    for (let a = 0; a < words.length;) {
      if (named[a]) { res[i + a] = named[a]!; a++; continue; }
      let b = a; while (b < words.length && !named[b]) b++;
      const part = words.slice(a, b), all = (await speakOne(part.join(' '))).split(/\s+/), count = part.map((w) => w.split(' ').length);
      if (all.length === count.reduce((x, y) => x + y, 0)) { let n = 0; count.forEach((c, k) => { res[i + a + k] = all.slice(n, n + c).join(' '); n += c; }); }
      else { // some words ran together ("of the") or came apart ("56"): share the sounds out by the length of the words
        const total = part.reduce((s, w) => s + w.length, 0); let n = 0, len = 0; part.forEach((w, k) => { len += w.length; const to = k === part.length - 1 ? all.length : Math.min(all.length, Math.max(n, Math.round((len / total) * all.length))); res[i + a + k] = all.slice(n, to).join(' '); n = to; });
      }
      a = b;
    }
    i = j;
  }
  return res;
}

/** Cut a text into pieces, with their sounds. `fast`: the first one is short, so that it can begin soon while the rest is still being made. */
export async function pieces(text: string, fast = false): Promise<Piece[]> {
  const t = text.trim();
  // sounding a word out: "c... a... t... cat!", and a tile with two letters on it
  const blend = t.match(/^((?:[a-z]{1,2}(?:\.\.\.|…) )+)([a-z]+)!?$/), u = blend?.[1].trim().split(/(?:\.\.\.|…) ?/).filter(Boolean);
  if (u?.every((x) => SOUND[x])) return pieces(`${u.map((x) => `/${x}/`).join(' ')} ${blend![2]}!`, fast);
  if (/^[a-z]{2}$/.test(t) && SOUND[t] && !/^(am|an|as|at|be|by|do|go|he|hi|if|in|is|it|me|my|no|of|on|or|so|to|up|us|we|ha|ho|oh|ah)$/.test(t)) return pieces(`/${t}/`);
  const clips = [...text.matchAll(CLIP)].filter((m) => SOUND[m[1]]);
  if (clips.length) { // words, a letter's sound, words ...
    const all: Piece[] = []; let from = 0;
    const words = async (to: number) => { const part = text.slice(from, to); if (/[\p{L}\p{N}]/u.test(part)) { if (all.length) all[all.length - 1].gap = 0.22; for (const p of await pieces(part, fast && !all.length)) all.push({ ...p, words: p.words.map((w) => ({ ...w, at: w.at + from })) }); all[all.length - 1].gap = 0.12; } };
    for (const m of clips) { await words(m.index!); from = m.index! + m[0].length; const then = text.slice(from); all.push({ ph: '', words: [{ at: m.index!, ph: 0 }], gap: /^(\.\.|…)/.test(then) ? 0.25 : /^[.!?]/.test(then) ? 0.45 : 0.12, clip: SOUND[m[1]] }); }
    await words(text.length); all[all.length - 1].gap = 0; return all;
  }
  const tk = tokens(text), out: Piece[] = []; if (!tk.length) return out;
  const ph: string[] = []; for (let i = 0; i < tk.length;) { let j = i; while (j < tk.length - 1 && !/[;:,.!?—…]/.test(tk[j].post)) j++; ph.push(...await sounds(tk.slice(i, j + 1))); i = j + 1; }
  let cur: Piece = { ph: '', words: [], gap: 0 };
  tk.forEach((k, i) => {
    if (cur.ph && !cur.ph.endsWith(' ')) cur.ph += ' '; cur.words.push({ at: k.at, ph: cur.ph.length }); cur.ph += k.pre + ph[i] + k.post.replace(/([.!?…])[.!?…]+/g, (m) => (m.includes('?') ? '?' : m.includes('!') ? '!' : m[0]));
    const stop = END.test(k.post), small = /[,;:—]/.test(k.post), n = cur.ph.length, first = !out.length, left = ph.slice(i + 1).reduce((s, x) => s + x.length + 1, 0);
    // a full stop ends a piece once there is enough to sound natural; a comma only when it gets long
    if (!left || (stop && n >= (first ? (fast ? 10 : 22) : 60) && left > 8) || (small && n >= (first ? (fast ? 30 : 48) : 130) && left > 14) || n > 300) { if (!left && !/[.!?…,;:]["”)]*$/.test(cur.ph)) cur.ph += '.'; cur.gap = left ? (stop ? 0.2 : 0.07) : 0; out.push(cur); cur = { ph: '', words: [], gap: 0 }; }
  });
  return out;
}
export const isSign = (c: string) => SIGNS.includes(c);
