// What the mission of the stolen songs is made of: notes that fly, songs in jars, and what there is
// to learn about rhythm: how long notes are, as parts of a bar (halves, quarters, eighths), and how
// many beats a word has (but-ter-fly).
import * as THREE from 'three';
import { decoMat } from '../year/deco';
import { say, stopVoice } from '../../audio/voice';
import { int, Mold, pick, PI, rand, shuffle, TAU, V, type Stage } from '../tales/stage';

// ---------- notes in the air ----------
export const TUNE = [0xffd23f, 0xff6ab8, 0x5ce1ff];
/** one note: a head, a stem and a flag (or two heads and a beam) */
export function noteShape(q: Mold, c: number, two = false, s = 1, x = 0, y = 0, z = 0, g = 0.9) {
  const h = (a: number, b: number) => q.ball(0.2 * s, c, x + a * s, y + b * s, z, { sx: 1.25, sy: 0.85, sz: 0.55, rz: 0.35, seg: 12, g }).cyl(0.045 * s, 0.045 * s, 0.85 * s, c, x + (a + 0.19) * s, y + (b + 0.45) * s, z, { seg: 7, g });
  h(two ? -0.32 : 0, 0); if (two) { h(0.32, 0.08); q.box(0.72 * s, 0.15 * s, 0.09 * s, c, x + 0.19 * s, y + 0.9 * s, z, { rz: 0.12, g }); } else q.tube([[x + 0.19 * s, y + 0.86 * s, z], [x + 0.42 * s, y + 0.62 * s, z], [x + 0.4 * s, y + 0.36 * s, z]], 0.05 * s, c, { n: 8, seg: 6, g }); return q;
}
/** Many flying notes, three draw calls. */
export class Notes {
  private m: THREE.InstancedMesh[]; private l: { c: number; t: number; secs: number; a: THREE.Vector3; b: THREE.Vector3 | null; r: number; w: number; s: number; up: number }[] = []; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = V(); private p = V();
  constructor(S: Stage) { this.m = TUNE.map((c, i) => { const o = new THREE.InstancedMesh(noteShape(new Mold(), c, i === 1).geo(), decoMat(), 60); o.count = 0; o.frustumCulled = false; o.userData.noCollide = o.userData.noHide = true; S.group.add(o); return o; }); S.after(() => { for (const o of this.m) { o.removeFromParent(); o.geometry.dispose(); o.dispose(); } }); S.every((dt) => this.step(dt)); }
  /** they pour out of here, whirl about and are gone */
  burst(at: THREE.Vector3, n = 24, up = 6, secs = 2.6) { for (let i = 0; i < n; i++) this.l.push({ c: i % 3, t: -i * 0.035, secs: secs * rand(0.8, 1.2), a: at.clone(), b: null, r: rand(1, 4.5), w: rand(0, TAU), s: rand(0.7, 1.4), up: up * rand(0.6, 1.2) }); }
  /** a ribbon of notes from here to there */
  stream(a: THREE.Vector3, b: THREE.Vector3, n = 30, secs = 2.2, gap = 0.06) { for (let i = 0; i < n; i++) this.l.push({ c: i % 3, t: -i * gap, secs, a: a.clone(), b: b.clone(), r: rand(0.4, 1.3), w: rand(0, TAU), s: rand(0.7, 1.2), up: rand(1.5, 3.5) }); }
  private step(dt: number) {
    const n = [0, 0, 0]; this.l = this.l.filter((o) => (o.t += dt) < o.secs);
    for (const o of this.l) { if (o.t < 0 || n[o.c] >= 60) continue; const u = o.t / o.secs, a = o.w + o.t * 3.4, r = o.r * (o.b ? Math.sin(u * PI) : Math.min(1, u * 2.2)); this.p.copy(o.a); if (o.b) { const k = u * u * (3 - 2 * u); this.p.lerp(o.b, k); this.p.y += Math.sin(u * PI) * o.up; } else this.p.y += o.up * (1 - (1 - u) * (1 - u)); this.p.x += Math.sin(a) * r; this.p.z += Math.cos(a) * r; this.s.setScalar(Math.max(0.01, o.s * Math.min(1, u * 8, (1 - u) * 5))); this.m[o.c].setMatrixAt(n[o.c]++, this.m4.compose(this.p, this.q.setFromEuler(this.e.set(0, Math.sin(a * 0.6) * 0.9, Math.sin(o.t * 6 + o.w) * 0.35)), this.s)); }
    this.m.forEach((o, i) => { o.count = n[i]; if (n[i]) o.instanceMatrix.needsUpdate = true; });
  }
}

// ---------- a song in a jar ----------
/** A jar with a song in it: it glows, hums and jumps a little. `k` is its size. */
export function jar(S: Stage, at: THREE.Vector3, k = 1, i = 0) {
  const g = new THREE.Group(); g.position.copy(at); g.scale.setScalar(k); S.group.add(g); S.after(() => g.removeFromParent()); const c = TUNE[i % 3], q = new Mold(), R = 0xb9d4e6; // the glass is only its shine: rings, edges and two bright strips
  q.cyl(0.5, 0.54, 0.12, 0x8a5a34, 0, 0.06, 0, { seg: 24 }).tor(0.55, 0.035, R, 0, 0.16, 0, { rx: PI / 2, n: 30, g: 0.35 }).tor(0.6, 0.025, R, 0, 0.6, 0, { rx: PI / 2, n: 30, g: 0.35 }).tor(0.52, 0.03, R, 0, 1.0, 0, { rx: PI / 2, n: 28, g: 0.35 }).tor(0.36, 0.05, R, 0, 1.17, 0, { rx: PI / 2, n: 24, g: 0.35 });
  for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, w = j === 1 || j === 5 ? 0.05 : 0.018; q.tube([[Math.sin(a) * 0.53, 0.14, Math.cos(a) * 0.53], [Math.sin(a) * 0.6, 0.6, Math.cos(a) * 0.6], [Math.sin(a) * 0.52, 1.0, Math.cos(a) * 0.52], [Math.sin(a) * 0.36, 1.17, Math.cos(a) * 0.36]], w, R, { n: 10, seg: 5, g: 0.3 }); }
  S.mesh(q, 0, 0, 0, 0, g); const cork = S.mesh(new Mold().cyl(0.36, 0.31, 0.28, 0xc98a4a, 0, 0.1, 0, { seg: 20 }).cyl(0.42, 0.42, 0.1, 0xa86c34, 0, 0.24, 0, { seg: 20 }), 0, 1.15, 0, 0, g), song = S.mesh(noteShape(noteShape(noteShape(new Mold().ball(0.16, c, 0, 0, 0, { g: 1.6 }), TUNE[(i + 1) % 3], false, 0.42, -0.24, -0.2, 0.1, 1.3), c, true, 0.44, 0.12, 0.06, -0.08, 1.4), 0xffffff, false, 0.3, 0.02, -0.34, 0.2, 0.8), 0, 0.58, 0, 0, g); song.castShadow = false; let t = rand(0, 9);
  const J = { g, cork, song, k, /** how much it jumps */ wild: 1, full: true, /** the cork flies off and the song comes out */ async pop(N: Notes, n = 34) { J.full = false; J.wild = 0; const p = g.getWorldPosition(V()); p.y += k * 1.3; S.k.cam.kick(0.05, 0.25); N.burst(p, n, 7); S.sparkle(p, 50, TUNE, 6); let v = 6, s = 0; const off = S.every((dt) => { s += dt; v -= 14 * dt; cork.position.y += v * dt; cork.position.x += dt * 1.6; cork.rotation.z -= dt * 9; song.scale.setScalar(Math.max(0.01, 1 - s * 3)); song.position.y += dt * 3; if (s > 1.3) { off(); cork.visible = song.visible = false; } }); await S.wait(0.9); } };
  S.every((dt) => { t += dt; song.rotation.y += dt * 2.6; if (J.full) { song.position.y = 0.58 + Math.sin(t * 4) * 0.05; const h = Math.max(0, Math.sin(t * 2.2 + i)) ** 6 * J.wild; g.rotation.z = Math.sin(t * 34) * 0.06 * h; cork.position.y = 1.15 + h * 0.05; } }); return J;
}
export type Jar = ReturnType<typeof jar>;

// ---------- how long a note is: parts of a bar ----------
export const COL: Record<number, string> = { 1: '#b9a6ff', 2: '#ffa3d2', 4: '#ffdc5e', 8: '#7fe3c6' };
/** a note as a picture: 1 = whole, 2 = half, 4 = quarter, 8 = eighth */
export const noteSvg = (d: number, h = 34) => `<svg viewBox="0 0 26 40" height="${h}" style="vertical-align:middle"><ellipse cx="10" cy="32" rx="8" ry="5.6" transform="rotate(-20 10 32)" fill="${d > 2 ? '#23305a' : '#fffbef'}" stroke="#23305a" stroke-width="2.6"/>${d > 1 ? '<path d="M17.3 29V4" stroke="#23305a" stroke-width="2.6" fill="none"/>' : ''}${d > 4 ? '<path d="M17.3 4c1 6 7 7 5.4 14" stroke="#23305a" stroke-width="2.6" fill="none"/>' : ''}</svg>`;
const part = (v: number) => (v === 8 ? '1 whole' : v === 6 ? '3/4' : v === 4 ? '1/2' : v === 2 ? '1/4' : `${v}/8`), den = (v: number) => (v === 8 ? 1 : v === 4 ? 2 : v === 2 ? 4 : 8);
/** in eighths: 4 is a half */ export const name8 = part;
/** a bar (one whole long) with its parts, counted in eighths; -n = an empty place of n eighths */
export const bar = (l: number[], w = 380, goal = 8) => `<span style="display:inline-flex;width:${w}px;height:58px;border:4px solid #23305a;border-radius:14px;overflow:hidden;background:#e7e9f5;vertical-align:middle;position:relative">${l.map((v) => `<span style="box-sizing:border-box;width:${Math.abs(v) / 8 * 100}%;border-right:3px solid #23305a55;background:${v < 0 ? 'repeating-linear-gradient(45deg,#fff,#fff 7px,#dfe3f3 7px,#dfe3f3 14px)' : COL[den(v)] ?? '#ffdc5e'};display:flex;align-items:center;justify-content:center;gap:2px;font-size:${Math.abs(v) > 1 ? 22 : 16}px">${v < 0 ? '?' : `${Math.abs(v) > 1 ? noteSvg(den(v), 32) : ''}${part(v)}`}</span>`).join('')}${goal < 8 ? `<span style="position:absolute;left:${goal / 8 * 100}%;top:0;bottom:0;width:5px;margin-left:-3px;background:#ff3d6e"></span>` : ''}</span>`;
/** a question about one bar for the older child: `lv` 0 what is missing, 1 the same length, 2 which is longer */
export function barQ(lv: number): { text: string; choices: string[]; right: number; hint: string } {
  if (lv === 0) { const l = pick([[4, 2, 2], [4, 4], [2, 2, 4], [4, 2, 1, 1], [2, 4, 2]]), i = int(0, l.length - 1), v = l[i], c = shuffle([4, 2, 1].map(part)); return { text: `${bar(l.map((q, j) => (j === i ? -q : q)))}<br>Which note fits into the gap?`, choices: c, right: c.indexOf(part(v)), hint: `All together it has to be 1 whole. ${l.filter((_, j) => j !== i).map(part).join(' plus ')}, and then ${part(v)} is missing!` }; }
  if (lv === 1) { const [a, n, b] = pick([[4, 2, 2], [4, 4, 1], [2, 2, 1], [8, 2, 4], [8, 4, 2]] as const), c = shuffle([...new Set([n, n + 1, n * 2, n + 2])]).slice(0, 3); if (!c.includes(n)) c[0] = n; const w = shuffle(c.slice()).map(String); return { text: `${bar([a], 300)}<br>How many ${part(b)} notes are as long as ${a === 8 ? 'a whole note' : `one ${part(a)} note`}?`, choices: w, right: w.indexOf(String(n)), hint: `Cut it into pieces of ${part(b)}. You get ${n} pieces!` }; }
  const [a, b] = pick([[4, 2], [4, 3], [2, 1], [6, 4], [3, 2]] as const), c = shuffle([part(a), part(b)]); return { text: `${bar([a], 300)}<br>${bar([b], 300)}<br>Which note is longer?`, choices: c, right: c.indexOf(part(a)), hint: `Look at the two bars. ${part(b)} is the smaller piece!` };
}

// ---------- how many beats a word has ----------
export type Word = [string[], string];
export const WORDS: Word[][] = [
  [[['cat'], '🐱'], [['fish'], '🐟'], [['frog'], '🐸'], [['sun'], '☀️'], [['moon'], '🌙'], [['bee'], '🐝']],
  [[['rab', 'bit'], '🐰'], [['ro', 'bot'], '🤖'], [['drag', 'on'], '🐉'], [['ti', 'ger'], '🐯'], [['mon', 'key'], '🐵'], [['pen', 'guin'], '🐧'], [['cook', 'ie'], '🍪'], [['rock', 'et'], '🚀'], [['piz', 'za'], '🍕'], [['spi', 'der'], '🕷️']],
  [[['but', 'ter', 'fly'], '🦋'], [['ba', 'nan', 'a'], '🍌'], [['el', 'e', 'phant'], '🐘'], [['oc', 'to', 'pus'], '🐙'], [['um', 'brel', 'la'], '☂️'], [['di', 'no', 'saur'], '🦕'], [['to', 'ma', 'to'], '🍅'], [['vol', 'ca', 'no'], '🌋']],
  [[['wa', 'ter', 'mel', 'on'], '🍉'], [['cat', 'er', 'pil', 'lar'], '🐛'], [['hel', 'i', 'cop', 'ter'], '🚁'], [['al', 'li', 'ga', 'tor'], '🐊']],
];
export const word = (w: Word) => w[0].join('');
/** The child claps a word: Space for every beat, and then stop. True when the number was right at once. */
export async function clap(S: Stage, w: Word, at: THREE.Vector3): Promise<boolean> {
  const kid = S.k.player, [syl, pic] = w, W = word(w); let first = true; S.quizNow = syl.length;
  for (;;) {
    let n = 0, rest = 0, was = false, beat = 0; const paint = (end = '') => S.show(`<span style="font-size:44px;vertical-align:middle">${pic}</span> <b>${W}</b> &nbsp; ${'👏'.repeat(n)}${end}`); paint(); void say(W); await S.wait(0.7);
    await S.held({ how: 'clap', off: () => { kid.carry = null; kid.act = null; }, step: (dt, _x, _y, push) => { beat = Math.max(0, beat - dt * 4); kid.carry = { x: at.x, y: at.y, z: at.z, facing: kid.facing, vx: 0, vz: 0 }; kid.act = { emo: beat > 0 ? 'laugh' : 'happy', cheer: beat }; if (push && !was) { n++; rest = 0; beat = 1; stopVoice(); void say(syl[n - 1] ?? 'hm?', { rate: 1.1, pitch: 1.2 }); S.k.sp.burst(V(at.x, at.y + 2.1, at.z), 14, TUNE, 3, 0.16, -2); S.k.cam.kick(0.015, 0.1); paint(); } was = push; rest += dt; return n < 7 && !(n && rest > 1.25); } });
    if (n === syl.length) { S.quizNow = null; S.score(first); paint(' ✅'); void say(`${W}! ${n === 1 ? 'One beat' : `${n} beats`}!`); S.sparkle(V(at.x, at.y + 2, at.z), 40); await S.wait(1.4); return first; }
    first = false; paint(' ❌'); const t = `Listen: ${syl.join('... ')}!`; void say(t, { rate: 0.8 }); S.k.ui.toast(`👂 ${syl.join(' · ')}`, 2.8); await S.wait(2.6);
  }
}
