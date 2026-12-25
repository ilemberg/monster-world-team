// Small tools for writing questions: pick one, sort into bins, match pairs, put in order; and
// little drawings (clock, graph, ruler, shapes, number line, compass) made with SVG.
import type { Question } from './skills';

export type Sub = 'math' | 'numbers' | 'words' | 'science' | 'world' | 'reading' | 'ears' | 'build' | 'story';
/** What a topic hands out; `makeTopic` fills in the rest. */
export type Draft = Partial<Question> & { kind: Question['kind']; prompt: string; answer: string };
export interface Topic { id: string; sub: Sub; step: number; name: string; /** a mini lesson, shown as the hint */ lesson: string; /** ready-made questions, and makers of random ones (`ok` = the child knows all letters of this word) */ qs: (Draft | ((ok: (w: string) => boolean) => Draft))[];
  /** what the child has to read by itself, question by question ('' = nothing): a question waits until all these letters were met */ reads?: string[]; /** the same for a topic that picks its letters itself: are there enough of them yet? */ ready?: (ok: (w: string) => boolean) => boolean }

export const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
export const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const one = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const some = <T,>(a: T[], n: number) => shuffle([...a]).slice(0, n);
export const plain = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '').replace(/_+/g, ' blank ').replace(/\s+/g, ' ').trim();

/** Pick one answer. `tip` says why, after a miss. */
export const C = (prompt: string, answer: string, wrong: string[], tip = ''): (() => Draft) => () => ({ kind: 'choice', prompt, answer, choices: shuffle([answer, ...some(wrong, 2)]).map((label) => ({ label })), tip });
/** Pick a picture: answers are [emoji, word]. */
export const P = (prompt: string, answer: [string, string], wrong: [string, string][], tip = ''): (() => Draft) => () => ({ kind: 'choice', prompt, answer: answer[1], choices: shuffle([answer, ...some(wrong, 2)]).map(([pic, label]) => ({ label, pic, say: label })), tip });
/** Put things into two or three bins; six at most come up each time. */
export const S = (prompt: string, bins: Record<string, string[]>, n = 5): (() => Draft) => () => {
  const names = Object.keys(bins), first = names.map((b, i) => ({ label: one(bins[b]), bin: i })), rest = shuffle(names.flatMap((b, i) => bins[b].filter((x) => x !== first[i].label).map((label) => ({ label, bin: i })))).slice(0, Math.max(0, n - first.length));
  return { kind: 'sort', prompt, answer: 'sorted', bins: names, things: shuffle([...first, ...rest]) };
};
/** Match pairs: `n` of them each time. */
export const M = (prompt: string, pairs: [string, string][], n = 4): (() => Draft) => () => ({ kind: 'match', prompt, answer: 'matched', pairs: some(pairs, n) });
/** Tap the parts in the right order. */
export const O = (prompt: string, units: string[], show = ' → '): (() => Draft) => () => { let tiles = shuffle([...units]); if (tiles.join() === units.join()) tiles = [...units].reverse(); return { kind: 'tiles', words: true, prompt, answer: units.join(' '), units, tiles, shown: units.join(show) }; };
/** A number to type in. */
export const N = (prompt: string, answer: number, tip = '', art = ''): Draft => ({ kind: 'number', prompt, answer: String(answer), tip, art });

/** does this word have none of the letters that are still to come? */
const met = (left: string[]) => (w: string) => { const s = w.toLowerCase(); return !left.some((l) => s.includes(l)); };
/** Can a child who has not met the letters in `left` do this topic? At least three of its questions, else always the same one comes. */
export function topicReady(t: Topic, left: string[]) { const ok = met(left); return !left.length || (t.ready ? t.ready(ok) : !t.reads || t.reads.filter(ok).length >= 3); }
/** Every ready-made question of a topic comes up once before any repeats. */
export const topicQueue: Record<string, number[]> = {};
export function makeTopic(t: Topic, /** exactly this question */ want?: number, /** letters the child has not met yet */ left: string[] = []): Question {
  const q = (topicQueue[t.id] ??= []), ok = met(left), can = (i: number) => !left.length || !t.reads || ok(t.reads[i]); if (!q.some(can)) q.splice(0, q.length, ...shuffle(t.qs.map((_, i) => i)));
  if (want != null && want < t.qs.length) { const i = q.indexOf(want); if (i >= 0) q.splice(i, 1); q.unshift(want); }
  const v = q.splice(want != null && want < t.qs.length ? 0 : Math.max(0, q.findIndex(can)), 1)[0], pick = t.qs[v], d = typeof pick === 'function' ? pick(ok) : pick;
  const tip = d.tip ?? '';
  return { say: plain(d.prompt), hint: t.lesson, example: tip ? `<p>${tip}</p>${t.lesson}` : t.lesson, ...d, v, item: t.id, step: t.step, lesson: `<p style="font-size:32px"><b>${t.name}</b></p>${t.lesson}`, why: d.why ?? (tip ? () => tip : undefined) };
}

// ---------- drawings ----------
const INK = '#23305a';
export const svg = (w: number, h: number, inner: string, px = w) => `<svg viewBox="0 0 ${w} ${h}" width="${px}" height="${(px * h) / w}" style="display:block;margin:4px auto" font-family="Fredoka,system-ui" text-anchor="middle">${inner}</svg>`;
export function clock(h: number, m: number, px = 190) {
  const at = (deg: number, r: number) => [100 + Math.sin((deg * Math.PI) / 180) * r, 100 - Math.cos((deg * Math.PI) / 180) * r];
  let s = `<circle cx="100" cy="100" r="94" fill="#fff" stroke="#ff8a1f" stroke-width="9"/>`;
  for (let i = 0; i < 60; i++) { const [x, y] = at(i * 6, 86), [x2, y2] = at(i * 6, i % 5 ? 82 : 77); s += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${i % 5 ? 1.5 : 4}"/>`; }
  for (let i = 1; i <= 12; i++) { const [x, y] = at(i * 30, 63); s += `<text x="${x}" y="${y + 7}" font-size="20" font-weight="700" fill="${INK}">${i}</text>`; }
  const [hx, hy] = at((h % 12) * 30 + m / 2, 38), [mx, my] = at(m * 6, 70);
  s += `<line x1="100" y1="100" x2="${hx}" y2="${hy}" stroke="#ff5d73" stroke-width="10" stroke-linecap="round"/><line x1="100" y1="100" x2="${mx}" y2="${my}" stroke="#3d8bff" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="100" r="8" fill="${INK}"/>`;
  return svg(200, 200, s, px);
}
export const COLORS = ['#ff8a1f', '#2ec4b6', '#7a5cff', '#ff5ca8', '#ffc928'];
export function barGraph(title: string, rows: [string, number][], step = 1) {
  const max = Math.ceil(Math.max(...rows.map((r) => r[1])) / step) * step, H = 150, W = 60 + rows.length * 78; let s = `<text x="${W / 2}" y="16" font-size="16" font-weight="700" fill="${INK}">${title}</text>`;
  for (let v = 0; v <= max; v += step) { const y = 180 - (v / max) * H; s += `<line x1="40" y1="${y}" x2="${W - 6}" y2="${y}" stroke="#23305a22" stroke-width="1.5"/><text x="24" y="${y + 5}" font-size="14" fill="${INK}">${v}</text>`; }
  rows.forEach(([l, v], i) => { const x = 54 + i * 78, h = (v / max) * H; s += `<rect x="${x}" y="${180 - h}" width="48" height="${h}" rx="5" fill="${COLORS[i % 5]}"/><text x="${x + 24}" y="205" font-size="24">${l}</text>`; });
  return svg(W, 214, s, Math.min(400, W * 1.15));
}
/** A picture graph: each picture stands for `key` votes. */
export const picGraph = (rows: [string, number][], key: number) => `<div style="display:table;margin:4px auto;text-align:left;background:#fff;border-radius:12px;padding:6px 16px;font-size:26px;line-height:1.35">${rows.map(([l, n]) => `<div>${l} <span style="opacity:.4">|</span> ${'⭐'.repeat(n)}</div>`).join('')}<div style="font-size:18px;font-weight:700">⭐ = ${key} votes</div></div>`;
export function rect(w: number, h: number, squares: boolean, unit = '') {
  const u = Math.min(36, 230 / w, 130 / h); let s = `<rect x="40" y="26" width="${w * u}" height="${h * u}" fill="#ffd8a8" stroke="${INK}" stroke-width="3"/>`;
  if (squares) for (let i = 1; i < Math.max(w, h); i++) { if (i < w) s += `<line x1="${40 + i * u}" y1="26" x2="${40 + i * u}" y2="${26 + h * u}" stroke="${INK}" stroke-width="1.5"/>`; if (i < h) s += `<line x1="40" y1="${26 + i * u}" x2="${40 + w * u}" y2="${26 + i * u}" stroke="${INK}" stroke-width="1.5"/>`; }
  s += `<text x="${40 + (w * u) / 2}" y="18" font-size="17" font-weight="700" fill="${INK}">${w}${unit}</text><text x="20" y="${32 + (h * u) / 2}" font-size="17" font-weight="700" fill="${INK}">${h}${unit}</text>`;
  return svg(60 + w * u, 36 + h * u, s, (60 + w * u) * 1.15);
}
export function numberLine(from: number, to: number, ticks: number, labels: (string | null)[], dot?: number) {
  const X = (v: number) => 24 + ((v - from) / (to - from)) * 352; let s = `<line x1="14" y1="40" x2="386" y2="40" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  for (let i = 0; i <= ticks; i++) { const v = from + ((to - from) * i) / ticks; s += `<line x1="${X(v)}" y1="${labels[i] ? 26 : 32}" x2="${X(v)}" y2="${labels[i] ? 54 : 48}" stroke="${INK}" stroke-width="3"/>`; if (labels[i]) s += `<text x="${X(v)}" y="76" font-size="19" font-weight="700" fill="${INK}">${labels[i]}</text>`; }
  if (dot != null) s += `<circle cx="${X(dot)}" cy="40" r="11" fill="#ff5d73" stroke="#fff" stroke-width="3"/><text x="${X(dot)}" y="18" font-size="20">👾</text>`;
  return svg(400, 84, s, 420);
}
const poly = (pts: [number, number][], c: string) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${c}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
export const SHAPES: Record<string, string> = {
  square: poly([[25, 25], [95, 25], [95, 95], [25, 95]], '#ff8a1f'), rectangle: poly([[10, 35], [110, 35], [110, 85], [10, 85]], '#2ec4b6'), rhombus: poly([[60, 12], [98, 60], [60, 108], [22, 60]], '#ff5ca8'),
  trapezoid: poly([[38, 32], [82, 32], [108, 88], [12, 88]], '#7a5cff'), parallelogram: poly([[36, 34], [112, 34], [84, 86], [8, 86]], '#ffc928'), triangle: poly([[60, 18], [106, 96], [14, 96]], '#5ce1e6'),
  pentagon: poly([[60, 12], [108, 48], [90, 104], [30, 104], [12, 48]], '#9be15d'), hexagon: poly([[34, 16], [86, 16], [112, 60], [86, 104], [34, 104], [8, 60]], '#ff7a59'), octagon: poly([[40, 12], [80, 12], [108, 40], [108, 80], [80, 108], [40, 108], [12, 80], [12, 40]], '#ff5d73'),
};
export const shape = (n: string, px = 110) => svg(120, 120, SHAPES[n], px);
export function ruler(len: number, icon: string) {
  let s = `<rect x="16" y="52" width="370" height="46" rx="6" fill="#ffe08a" stroke="${INK}" stroke-width="3"/>`;
  for (let i = 0; i <= 12; i++) { const x = 26 + i * 29; s += `<line x1="${x}" y1="52" x2="${x}" y2="70" stroke="${INK}" stroke-width="3"/><text x="${x}" y="90" font-size="16" font-weight="700" fill="${INK}">${i}</text>`; if (i < 12) s += `<line x1="${x + 14.5}" y1="52" x2="${x + 14.5}" y2="62" stroke="${INK}" stroke-width="2"/>`; }
  s += `<rect x="26" y="24" width="${len * 29}" height="20" rx="10" fill="#7a5cff"/><text x="${26 + len * 29 - 14}" y="42" font-size="24">${icon}</text>`;
  return svg(402, 104, s, 430);
}
export function cup(ml: number) {
  let s = `<path d="M40 14 L46 150 L134 150 L140 14" fill="#eef7ff" stroke="${INK}" stroke-width="4"/>`; const y = 146 - (ml / 1000) * 126;
  s += `<path d="M${40.5 + ((y - 14) / 136) * 6} ${y} L46 148 L134 148 L${139.5 - ((y - 14) / 136) * 6} ${y} Z" fill="#7bd84f"/>`;
  for (let v = 0; v <= 1000; v += 100) { const yy = 146 - (v / 1000) * 126; s += `<line x1="46" y1="${yy}" x2="${v % 200 ? 62 : 74}" y2="${yy}" stroke="${INK}" stroke-width="2.5"/>`; if (v % 200 === 0 && v) s += `<text x="98" y="${yy + 5}" font-size="14" font-weight="700" fill="${INK}">${v} mL</text>`; }
  return svg(180, 160, s, 190);
}
/** A little treasure map: places on a grid with a compass rose. */
export function gridMap(places: { x: number; y: number; icon: string }[], n = 5) {
  let s = `<rect x="4" y="4" width="${n * 40}" height="${n * 40}" fill="#cdebb8" stroke="${INK}" stroke-width="4"/>`;
  for (let i = 1; i < n; i++) s += `<line x1="${4 + i * 40}" y1="4" x2="${4 + i * 40}" y2="${4 + n * 40}" stroke="#23305a22"/><line x1="4" y1="${4 + i * 40}" x2="${4 + n * 40}" y2="${4 + i * 40}" stroke="#23305a22"/>`;
  for (const p of places) s += `<text x="${24 + p.x * 40}" y="${34 + p.y * 40}" font-size="28">${p.icon}</text>`;
  const cx = n * 40 + 54, cy = 74; s += `<circle cx="${cx}" cy="${cy}" r="24" fill="#fff" stroke="${INK}" stroke-width="3"/><polygon points="${cx},${cy - 21} ${cx + 7},${cy} ${cx - 7},${cy}" fill="#ff5d73"/><polygon points="${cx},${cy + 21} ${cx + 7},${cy} ${cx - 7},${cy}" fill="#9aa3b8"/>`;
  for (const [t, dx, dy] of [['N', 0, -32], ['S', 0, 44], ['E', 37, 6], ['W', -37, 6]] as const) s += `<text x="${cx + dx}" y="${cy + dy}" font-size="18" font-weight="700" fill="${INK}">${t}</text>`;
  return svg(n * 40 + 104, n * 40 + 8, s, 330);
}
const COIN: Record<number, [string, number, string]> = { 1: ['#c9793f', 17, '1¢'], 5: ['#b9c0cc', 20, '5¢'], 10: ['#cfd5df', 16, '10¢'], 25: ['#c3cad6', 24, '25¢'] };
export function coins(list: number[]) { let x = 8, s = ''; for (const c of list) { const [f, r, t] = COIN[c]; s += `<circle cx="${x + r}" cy="30" r="${r}" fill="${f}" stroke="#23305a88" stroke-width="2.5"/><text x="${x + r}" y="35" font-size="13" font-weight="700" fill="${INK}">${t}</text>`; x += r * 2 + 8; } return svg(x, 60, s, Math.min(460, x * 1.5)); }
