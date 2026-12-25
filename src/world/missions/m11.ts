// Mission 11: The copy machine. Somebody made robot copies of the child, and they do silly things all over
// town. They are not bad: they do exactly what they are told, word for word. 1: the copies are everywhere;
// a copy does what the child does, like in a mirror, and can be led into a box. The third one is Two, who
// comes along from now on. 2: Two is programmed with arrows, over the fountain. 3: the race with the IF
// signs. 4: the copy factory under Robot Island, machines that change what goes through them. 5: the dance
// hall. 6: Coppy, who only wanted one friend. Logan: mirrors, what people really mean, steps and turns and
// repeats, if and else, machines for numbers, doubling. Caleb: words he knows by sight, words that tell
// somebody what to do, spelling a way, if, one letter that changes everything, "not".
import * as THREE from 'three';
import { say } from '../../audio/voice';
import { Mold, near, pick, PI, rand, shuffle, TAU, V, type Stage, wordIds } from '../tales/stage';
import { loud } from './babytalk';
import { Copies, robotKid, scrap } from './copykit';
import { mix, ss, yell } from './ghostkit';
import { floating, program } from './m11b';
import { ifRace } from './m11c';
import { factory } from './m11d';
import { dance } from './m11e';
import { coppy } from './m11f';
import { makeNight, picture, sign } from './props';
import type { Mission, Saga } from './saga';

export const TWO = { who: 'two' };
/** the middle of the floor with the mirror line */ const B = V(0, 0, 23.5);
const T = 1.62, GAP = 0.5, COLS = 4, ROWS = 5;
type Cell = [number, number]; const key = (c: Cell) => c[0] * 9 + c[1], same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const DIRS: Cell[] = [[1, 0], [-1, 0], [0, -1], [0, 1]]; // out from the mirror line, back to it, up, down

/** Where the two are after one step: each stops at its own boxes. `flip`: this copy does up and down the wrong way round too. */
interface Level { mine: Set<number>; its: Set<number>; goal: Cell; flip: boolean; c0: Cell; m0: Cell }
const step = (L: Level, c: Cell, m: Cell, d: number): [Cell, Cell] => { const go = (p: Cell, dx: number, dz: number, w: Set<number>): Cell => { const q: Cell = [p[0] + dx, p[1] + dz]; return q[0] < 0 || q[0] >= COLS || q[1] < 0 || q[1] >= ROWS || w.has(key(q)) ? p : q; }, [x, z] = DIRS[d]; return [go(c, x, z, L.mine), go(m, x, L.flip ? -z : z, L.its)]; };
/** the way there in the fewest steps (null = there is none) */
function solve(L: Level, c: Cell, m: Cell): number[] | null { const seen = new Set<number>(), q: { c: Cell; m: Cell; p: number[] }[] = [{ c, m, p: [] }]; while (q.length) { const n = q.shift()!; if (same(n.m, L.goal)) return n.p; const k = key(n.c) * 100 + key(n.m); if (seen.has(k) || n.p.length > 16) continue; seen.add(k); for (let d = 0; d < 4; d++) { const [a, b] = step(L, n.c, n.m, d); q.push({ c: a, m: b, p: [...n.p, d] }); } } return null; }
function level(n: number, math: boolean): { L: Level; signs: Cell[] } {
  for (let i = 0; i < 900; i++) {
    const cell = (): Cell => [(Math.random() * COLS) | 0, (Math.random() * ROWS) | 0], boxes = n === 0 ? 0 : math ? 3 : 2, flip = math && n === 2, c0: Cell = [1, flip ? 2 : 4], m0: Cell = [1, flip ? 2 : 4], L: Level = { mine: new Set(), its: new Set(), goal: cell(), flip, c0, m0 }; for (let k = 0; k < boxes; k++) { const a = cell(), b = cell(); if (!same(a, c0)) L.mine.add(key(a)); if (!same(b, m0) && !same(b, L.goal)) L.its.add(key(b)); }
    if (n > 0 && !flip) L.mine.add(key(L.goal)); if (L.mine.has(key(c0))) continue; const p = solve(L, c0, m0); if (!p || p.length < (n ? 5 : 3) || p.length > (math ? 11 : 9)) continue; const signs: Cell[] = [L.goal]; for (let k = 0; k < 90 && signs.length < 3; k++) { const s = cell(); if (!same(s, m0) && !L.its.has(key(s)) && signs.every((q) => Math.abs(q[0] - s[0]) + Math.abs(q[1] - s[1]) > 1)) signs.push(s); } if (signs.length === 3) return { L, signs };
  }
  const L: Level = { mine: new Set(), its: new Set(), goal: [2, 1], flip: false, c0: [1, 4], m0: [1, 4] }; return { L, signs: [[2, 1], [0, 0], [3, 3]] };
}
interface Task { ask: string; speak: string; pic?: string; right: string; wrong: [string, string][] }
function tasks(math: boolean, S: Stage): Task[] {
  if (math) { const [a, b] = pick([[7, 8], [6, 9], [7, 6], [8, 9], [8, 6]]), p = a * b, h = pick([90, 70, 130, 110]), q = pick([6, 7, 8, 9]), k = pick([6, 7, 8]); return [
    { ask: `Lead the copy to <b>${a} × ${b}</b>!`, speak: `Lead the copy to ${a} times ${b}!`, right: String(p), wrong: [[String(p + a), `${p + a} is ${b + 1} times ${a}. We need ${b} times ${a}!`], [String(p - b), `${p - b} is ${a - 1} times ${b}. We need ${a} times ${b}!`]] },
    { ask: `Lead the copy to <b>half of ${h}</b>!`, speak: `Lead the copy to half of ${h}!`, right: String(h / 2), wrong: [[String(h / 2 + 10), `${h / 2 + 10} and ${h / 2 + 10} make ${h + 20}. Too much!`], [String(h / 2 - 10), `${h / 2 - 10} and ${h / 2 - 10} make ${h - 20}. Not enough!`]] },
    { ask: `Lead the copy to <b>${q * k} ÷ ${q}</b>!`, speak: `Lead the copy to ${q * k} divided by ${q}!`, right: String(k), wrong: [[String(k + 1), `${k + 1} times ${q} is ${(k + 1) * q}. Too much!`], [String(k - 1), `${k - 1} times ${q} is ${(k - 1) * q}. Not enough!`]] }]; }
  let l = shuffle<[string, string, string, string]>([['🐸', 'frog', 'from', 'fog'], ['🚢', 'ship', 'shop', 'chip'], ['🌙', 'moon', 'mom', 'soon'], ['🌳', 'tree', 'three', 'try'], ['🐟', 'fish', 'fist', 'dish'], ['⭐', 'star', 'stir', 'stay'], ['🎂', 'cake', 'came', 'lake'], ['🏠', 'house', 'horse', 'mouse']]); l = S.L.best(l, (q) => q[1]).slice(0, 3);
  return l.map(([pic, w, a, b]) => ({ ask: 'Lead the copy to this word:', speak: 'Lead the copy to the word for this picture!', pic, right: w, wrong: [[a, `This says ${a}. Look for the word: ${w}!`], [b, `This says ${b}. Look for the word: ${w}!`]] as [string, string][] }));
}

const crate = () => { const q = new Mold(), W = 0xc98f4a, D = 0x9a6430; q.box(1.16, 1.0, 1.16, W, 0, 0.5, 0); for (const y of [0.08, 0.92]) q.box(1.24, 0.14, 1.24, D, 0, y, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) q.box(0.14, 0.9, 0.14, D, a * 0.56, 0.5, b * 0.56); return q; };
/** the box that falls over a copy: brown paper, with a hole for each eye */
const bigBox = () => { const q = new Mold(), C = 0xc79a62; q.box(1.45, 2.15, 1.35, C, 0, 1.08, 0).box(0.3, 2.17, 1.37, 0xe0bd86, 0, 1.08, 0); for (const s of [-1, 1]) q.box(1.45, 0.05, 0.62, 0xb58850, 0, 2.2, s * 0.5, { rx: s * 0.5 }).ball(0.17, 0x2a1c10, s * 0.3, 1.5, 0.67, { sz: 0.25, seg: 14 }).ball(0.09, 0xffffff, s * 0.3, 1.5, 0.7, { sz: 0.4, seg: 10, g: 0.5 }).ball(0.05, 0x1b1420, s * 0.29, 1.5, 0.735, { sz: 0.4, seg: 8 }); return q; };
const pie = (q: Mold, x: number, y: number, z: number, s = 1) => q.at(x, y, z, 0, s, () => { q.cyl(0.5, 0.36, 0.2, 0xd99a4a, 0, 0.1, 0, { seg: 22 }).tor(0.5, 0.07, 0xe8b060, 0, 0.2, 0, { rx: PI / 2, n: 22 }).ball(0.46, 0xd8402f, 0, 0.18, 0, { sy: 0.3, seg: 18 }); for (let i = -1; i < 2; i++) q.box(0.9 - Math.abs(i) * 0.2, 0.05, 0.09, 0xf0c27a, 0, 0.31 - Math.abs(i) * 0.035, i * 0.25).box(0.09, 0.05, 0.9 - Math.abs(i) * 0.2, 0xf0c27a, i * 0.25, 0.32 - Math.abs(i) * 0.035, 0); });
export const pieShape = () => pie(new Mold(), 0, 0, 0) as Mold;

/** Ten copies march round the fountain like ducks, one behind the other, and some stand about where nobody should stand. */
export function march(S: Stage, n = 10) {
  const c = new Copies(S.group, [{ walk: 1, step: 1.1 }, { walk: 1, step: 3.45 }, { cheer: 1 }, { out: 1 }, { duck: 1 }], 16, 16); let t = 0; let away = 0; const o = { on: true, /** they run off to the beach, one after the other */ run: false, c }, y = S.k.ground(0, 13); S.after(() => c.free());
  const f = (dt: number) => { t += dt; c.begin(); if (o.on) { if (o.run) away += dt; for (let i = 0; i < n; i++) { const gone = Math.max(0, away - i * 0.16), a = -t * (o.run ? 0.5 : 0.24) - i * 0.135, s = t * (o.run ? 6 : 3.4) + i * 0.5; if (gone > 1.8) continue; const up = Math.abs(Math.sin(s * PI)) * 0.12; c.set(Math.floor(s) % 2, Math.sin(a) * 12.6, y + up, Math.cos(a) * 12.6, a - PI / 2, gone ? Math.max(0.05, 1 - ss(1.2, 1.8, gone)) : 1, 0, 0, Math.sin(s * PI) * 0.05); } } c.done(); }; f(0); S.every(f); return o;
}

/** One round on the floor with the mirror line: the child on the right half, the copy on the left. */
async function mirror(S: Stage, n: number, task: Task) {
  const { L, signs } = level(n, S.math), y0 = S.k.ground(B.x, B.z) + 0.08, g = new THREE.Group(); g.position.set(B.x, y0, B.z); S.group.add(g); S.after(() => g.removeFromParent()); const X = (c: Cell, s: number) => s * (GAP / 2 + (c[0] + 0.5) * T), Z = (c: Cell) => (c[1] - (ROWS - 1) / 2) * T;
  const q = new Mold(); for (const s of [-1, 1]) for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) q.box(T - 0.07, 0.1, T - 0.07, s > 0 ? ((i + j) % 2 ? 0x57b4e8 : 0x3f98d4) : (i + j) % 2 ? 0xf0a35a : 0xe08a3f, X([i, j], s), 0, Z([i, j]), { g: 0.08 }); q.box(0.16, 0.14, ROWS * T, 0xe8f6ff, 0, 0.02, 0, { g: 0.9 }); for (const z of [-1, 1]) q.cyl(0.12, 0.16, 2.6, 0x9aa6bc, 0, 1.3, z * (ROWS * T / 2 + 0.2), { seg: 14 }).ball(0.24, 0x4fe3ff, 0, 2.7, z * (ROWS * T / 2 + 0.2), { seg: 16, g: 1.1 }); S.mesh(q, 0, 0, 0, 0, g);
  const crates: THREE.Mesh[] = [], put = (w: Set<number>, s: number) => { for (const k of w) crates.push(S.mesh(crate(), X([Math.floor(k / 9), k % 9], s), 0.05, Z([0, k % 9]), 0, g)); }; put(L.mine, 1); put(L.its, -1); const tidy = () => { for (const o of crates) { S.drop(o); o.visible = false; } }; const names = [task.right, ...task.wrong.map((w) => w[0])]; signs.forEach((c, i) => { const m = sign(T - 0.2, T - 0.2, (x, W) => { x.fillStyle = '#fff8e2'; x.beginPath(); x.roundRect(W * 0.03, W * 0.03, W * 0.94, W * 0.94, W * 0.16); x.fill(); x.lineWidth = W * 0.05; x.strokeStyle = '#d6336c'; x.stroke(); let s = W * 0.5; const f = () => { x.font = `700 ${s}px Fredoka, system-ui, sans-serif`; }; f(); const w = x.measureText(names[i]).width; if (w > W * 0.82) { s *= (W * 0.82) / w; f(); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#23305a'; x.fillText(names[i], W / 2, W * 0.53); }, 256, false); m.position.set(X(c, -1), 0.075, Z(c)); m.rotation.x = -PI / 2; g.add(m); S.after(() => { m.removeFromParent(); m.geometry.dispose(); const t = m.material as THREE.MeshBasicMaterial; t.map?.dispose(); t.dispose(); }); });
  const box = S.mesh(bigBox(), 0, 40, 0, 0, g); box.visible = false; const two = S.a('two'), kid = S.k.player; let c = L.c0, m = L.m0, c1 = c, m1 = m, t = 1, face = PI, face2 = PI, was = 5, rest = 0, st: 'go' | 'box' | 'end' = 'go', T1 = 0, first = true, told = -1, over = false, idle = 0; S.show(`${task.ask}${task.pic ? ` <span class="pic">${task.pic}</span>` : ''}`); void say(S.aloud(task.speak, names)); two.fly = true; two.path = []; two.chain = two.side = null; two.show = 1;
  await S.held({ how: 'mirror11', lift: 99, off: () => { kid.carry = null; kid.act = null; }, shot: () => ({ eye: V(B.x, y0 + 9.9, B.z + 9.0), at: V(B.x, y0 + 0.2, B.z + 0.35), fov: 55, wide: 8 }), step: (dt, x, y) => {
    T1 += dt; idle += dt; t = Math.min(1, t + dt / 0.24); const e = ss(0, 1, t), pos = (a: Cell, b: Cell, s: number) => V(B.x + mix(X(a, s), X(b, s), e), y0 + 0.05 + Math.sin(e * PI) * (same(a, b) ? 0.12 : 0.34), B.z + mix(Z(a), Z(b), e));
    if (st === 'go' && t === 1) {
      c = c1; m = m1; const d = Math.abs(x) > 0.5 && Math.abs(x) >= Math.abs(y) ? (x > 0 ? 0 : 1) : Math.abs(y) > 0.5 ? (y > 0 ? 2 : 3) : 5; const p = solve(L, c, m); S.quizNow = p?.length ? p[0] : null; S.fullNow = p?.length ?? 99;
      if (same(m, L.goal) && rest > 0.12) { st = 'box'; T1 = 0; box.visible = true; S.quizNow = null; S.score(first, S.math ? '' : wordIds(task.right)); }
      else if (d < 4 && (d !== was || rest > 0.1)) { [c1, m1] = step(L, c, m, d); t = 0; rest = 0; idle = 0; face = [PI / 2, -PI / 2, PI, 0][d]; face2 = [-PI / 2, PI / 2, L.flip ? 0 : PI, L.flip ? PI : 0][d]; if (same(c1, c)) { S.k.cam.kick(0.02, 0.1); } was = d; } else { rest += dt; if (d === 5) was = 5; const w = signs.findIndex((s, i) => i > 0 && same(s, m)); if (w > 0 && rest > 0.9 && told !== w) { told = w; first = false; const l = task.wrong[w - 1][1]; void say(l); S.k.ui.toast(`👀 ${l}`, 3); } if (w < 0) told = -1; if (n > 0 && idle > 9) { idle = 0; const l = 'Walk against a box! You stop, but the copy goes on.'; void say(l); S.k.ui.toast(`💡 ${l}`, 3.4); } }
    }
    const a = pos(c, c1, 1), b = pos(m, m1, -1); kid.carry = { x: a.x, y: a.y, z: a.z, facing: face }; kid.act = { emo: st === 'go' ? 'happy' : 'laugh', cheer: st === 'go' ? 0 : 1 }; two.at.copy(b); two.look = face2; two.yaw = face2; two.pose = t < 1 ? { walk: 1, step: T1 * 9 } : st === 'go' ? {} : { duck: ss(0.15, 0.4, T1), emo: 'wow' };
    if (st === 'box') { const h = 9 * (1 - ss(0, 0.45, T1) ** 2); box.position.set(X(m, -1), 0.05 + Math.max(0, h) + (T1 > 0.45 ? Math.abs(Math.sin((T1 - 0.45) * 9)) * Math.max(0, 0.35 - (T1 - 0.45) * 0.5) : 0), Z(m)); if (T1 > 0.42 && !over) { over = true; loud(S, 'BONK!'); S.k.cam.kick(0.09, 0.35); S.puff(V(b.x, y0 + 0.4, b.z), 36, [0xe8d2a8, 0xffffff]); S.sparkle(V(b.x, y0 + 2.4, b.z), 40); two.show = 0; } if (T1 > 1.9) st = 'end'; } return st !== 'end'; } });
  S.show(null); kid.teleport(kid.position.x, y0 + 0.05, kid.position.z, PI); return { g, box, tidy, at: V(B.x + X(m, -1), y0, B.z + Z(m)) };
}

/** What Two does with the words the child says. */
async function wordForWord(S: Stage) {
  const two = S.a('two'), kid = S.k.player, y = two.at.y; let r = null as ReturnType<typeof robotKid> | null; S.after(() => { if (r) scrap(r); });
  // the hand
  yell('Can you give me a hand?'); S.k.ui.toast('You: Can you give me a hand?', 2.4); await S.wait(2.0); const hand = S.mesh(new Mold().cyl(0.085, 0.095, 0.3, 0x8f9bb2, 0, 0.1, 0, { seg: 14 }).cyl(0.11, 0.11, 0.06, 0x5f6b84, 0, -0.06, 0, { seg: 14 }).ball(0.13, 0x8f9bb2, 0, 0.32, 0, { sy: 1.1, sz: 0.75, seg: 14 }).ball(0.05, 0x8f9bb2, 0.12, 0.3, 0.04, { sy: 1.6, rz: -0.5, seg: 9 }), two.at.x, y + 0.9, two.at.z + 0.3); for (let i = 0; i < 3; i++) { const f = S.mesh(new Mold().ball(0.05, 0x8f9bb2, 0, 0, 0, { sy: 2, seg: 9 }), (i - 1) * 0.08, 0.47, 0, 0, hand); void f; } two.pose = { off: 1, waveL: 1 }; loud(S, 'PLOP!'); let t = 0; const f0 = V(two.at.x + 0.4, y + 1.0, two.at.z + 0.2), f1 = V(kid.position.x - 0.75, y + 1.25, kid.position.z + 0.35); void say('Here you are. One hand. I have two of them.', TWO); S.k.ui.toast('Two: Here you are. One hand. I have two of them.', 3.4); const off = S.every((dt) => { t += dt; const e = ss(0, 0.8, t); hand.position.lerpVectors(f0, f1, e); hand.position.y += Math.sin(e * PI) * 0.7 + (t > 0.8 ? Math.sin(t * 5) * 0.04 : 0); hand.rotation.set(0, t * 1.2, t > 0.8 ? Math.sin(t * 7) * 0.4 : e * TAU); }); await S.wait(3.2);
  if (S.math) await S.quiz({ pic: '🤚', text: 'You said: <b>“Give me a hand!”</b> Two took off its hand. What did you really mean?', choices: ['Please help me.', 'I want a new hand.', 'Please wave at me.'], right: 0, hint: 'When your hands are full and you say: Give me a hand! You want somebody to help you.' }); else await S.tell(null, 'You wanted <b>help</b>. But Two does what you <b>say</b>, word for word!', ['Oh! Take it back! 😂'], '🤚'); off(); S.drop(hand); hand.visible = false; two.pose = {}; S.sparkle(V(two.at.x + 0.3, y + 1.1, two.at.z), 24);
  if (S.math) {
    yell('This will be a piece of cake!'); S.k.ui.toast('You: This will be a piece of cake!', 2.4); await S.wait(2.0); const q = new Mold().slab([[0, 0], [1.5, -0.42], [1.5, 0.42]], 0.5, 0xffd9a0, 0, 0.35, 0, { rx: PI / 2 }).slab([[0, 0], [1.56, -0.45], [1.56, 0.45]], 0.12, 0xff8fc0, 0, 0.66, 0, { rx: PI / 2 }).slab([[0.1, 0], [1.5, -0.41], [1.5, 0.41]], 0.1, 0xff5c7a, 0, 0.36, 0, { rx: PI / 2 }).ball(0.17, 0xff2f4e, 1.2, 0.86, 0, { seg: 14, g: 0.2 }); const cake = S.mesh(q, (two.at.x + kid.position.x) / 2 - 0.7, y + 8, two.at.z + 0.7); let u = 0; const g0 = S.every((dt) => { u += dt; cake.position.y = y + 8 * Math.max(0, 1 - (u / 0.55) ** 2); if (u > 0.55 && u - dt <= 0.55) { loud(S, 'FLOMP!'); S.k.cam.kick(0.06, 0.25); S.puff(V(cake.position.x + 0.7, y + 0.5, cake.position.z), 30, [0xffd9ec, 0xffffff]); } }); void say('Cake! One piece. As you wish.', TWO); S.k.ui.toast('Two: Cake! One piece. As you wish.', 3); two.pose = { cheer: 1 }; await S.wait(2.6);
    await S.quiz({ pic: '🍰', text: 'You said: <b>“This will be a piece of cake!”</b> What did you really mean?', choices: ['It will be very easy.', 'I am hungry.', 'It is your birthday.'], right: 0, hint: 'Eating a piece of cake is not hard at all! So we say it when something is easy.' }); g0(); two.pose = {};
    yell('Tell me your secret. Spill the beans!'); S.k.ui.toast('You: Tell me your secret. Spill the beans!', 2.6); await S.wait(2.4); const can = S.mesh(new Mold().cyl(0.42, 0.42, 0.95, 0xb9c4d4, 0, 0, 0, { seg: 22 }).cyl(0.43, 0.43, 0.55, 0xe0483a, 0, 0, 0, { seg: 22, g: 0.15 }).tor(0.42, 0.035, 0xdfe6f0, 0, 0.47, 0, { rx: PI / 2, n: 22 }).tor(0.42, 0.035, 0xdfe6f0, 0, -0.47, 0, { rx: PI / 2, n: 22 }), two.at.x + 0.35, y + 2.5, two.at.z + 0.75), beans = new THREE.InstancedMesh(new Mold().ball(0.075, 0x8a3a1e, 0, 0, 0, { sx: 1.6, seg: 9 }).geo(), (can.material as THREE.Material), 150); beans.frustumCulled = false; beans.userData.noCollide = true; S.group.add(beans); S.after(() => { beans.removeFromParent(); beans.geometry.dispose(); beans.dispose(); }); const D = Array.from({ length: 150 }, (_, i) => ({ t0: 0.5 + i * 0.011, a: rand(0, TAU), r: rand(0.1, 1.5), s: rand(0.8, 1.3) })), o3 = new THREE.Object3D(); let w = 0; two.pose = { point: 1 }; void say('Beans. All of them. Is that enough?', TWO); S.k.ui.toast('Two: Beans. All of them. Is that enough?', 3.2); const h0 = S.every((dt) => { w += dt; can.rotation.z = -2.3 * ss(0.2, 0.6, w); D.forEach((b, i) => { const k = Math.max(0, w - b.t0), h = Math.max(0.06, 2.2 - 6 * k * k), v = Math.min(1, k / 0.6); o3.position.set(two.at.x + 0.8 + Math.sin(b.a) * b.r * v, y + h + (h > 0.07 ? 0 : (i % 5) * 0.03), two.at.z + 0.9 + Math.cos(b.a) * b.r * v * 0.7); o3.rotation.set(b.a, b.a * 2 + k * (h > 0.07 ? 9 : 0), 0); o3.scale.setScalar(w > b.t0 ? b.s : 0.001); o3.updateMatrix(); beans.setMatrixAt(i, o3.matrix); }); beans.instanceMatrix.needsUpdate = true; }); await S.wait(3.4);
    await S.quiz({ pic: '🥫', text: 'You said: <b>“Spill the beans!”</b> What did you really mean?', choices: ['Tell me the secret.', 'Cook me some beans.', 'Clean the floor.'], right: 0, hint: 'Beans that fall out of the can are not hidden any more. Like a secret when you tell it!' }); h0(); S.puff(V(two.at.x + 1, y + 0.4, two.at.z + 0.9), 40, [0xe8c8a8, 0xffffff]); S.drop(can); can.visible = false; beans.visible = false; S.puff(V(cake.position.x + 0.7, y + 0.6, cake.position.z), 30, [0xffd9ec, 0xffffff]); S.drop(cake); cake.visible = false; two.pose = {};
  } else {
    await S.tell('two', 'I can only do what I <b>read</b>. Show me a word!', ['Okay! 📖']);
    const L: { pic: string; text: string; w: string[]; hint: string; run: (t: number) => Record<string, unknown>; secs: number; line: string }[] = [{ pic: '🐸', text: 'A frog can do this. Show Two the word!', w: ['jump', 'jam', 'pump'], hint: 'J, u, m, p. Jump!', run: (t) => ({ cheer: 1, hop: Math.abs(Math.sin(t * 5)) * 1.1 }), secs: 2.4, line: 'Jump. Jump. Jump.' }, { pic: '🌪️', text: 'The wind goes round and round. Show Two the word!', w: ['spin', 'pin', 'spoon'], hint: 'S, p, i, n. Spin!', run: () => ({ out: 1 }), secs: 2.6, line: 'Spin. I see everything two times!' }, { pic: '🛏️', text: 'You do this in bed. Show Two the word!', w: ['sleep', 'sheep', 'slip'], hint: 'S, l, e, e, p. Sleep!', run: (t) => ({ tilt: 0.25 + Math.sin(t * 2) * 0.05, emo: 'neutral', eyesClosed: true, nod: 0.4 }), secs: 2.8, line: 'Zzzz. Zzzz.' }];
    for (const q of L) { await S.quiz({ pic: q.pic, text: q.text, choices: q.w, right: 0, hint: q.hint, mute: true, big: true }); void say(q.line, TWO); S.k.ui.toast(`Two: ${q.line}`, 2.6); let t = 0; if (q.w[0] === 'spin') two.spin = 14; await S.until((dt) => { t += dt; two.pose = q.run(t); return t > q.secs; }); two.spin = 0; two.pose = {}; }
  }
}

export const M11: Mission = {
  tv: ['WAS IT YOU?', '🥧❓', 'All the pies are gone!'], news: 'All the pies of Monster City are gone! Somebody painted a car pink and said good morning to the same lady forty times. And everybody says... it was YOU!', go: 'That was not me! 😮',
  win: 'You led your own copies through a mirror, wrote programs, read IF signs at full speed, turned a robot into a hat, and showed a lonely machine that a friend is somebody who is not the same as you!',
  calm: (M) => { M.T.fade(false); M.away = false; M.veil = null; const k = M.k.player; if (k.position.y > 200) { k.carry = k.seat = null; k.teleport(0, 0.3, 16, 0); } },
  acts: [
    async (S, M) => {
      void makeNight(S, true).catch(() => {}); const kid = S.k.player, y = S.k.ground(0, 16), at = V(3, 0, 15.5); S.aim('Everybody looks at you. They are cross! Go and ask what happened.', '😠', V(at.x, y, at.z), 'Follow the arrows to the three monsters by the fountain.');
      const momo = S.bring('momo', 0.4, 14.4), gus = S.bring('gus', 2.2, 13.6), lulu = S.bring('lulu', 4.1, 13.6); for (const a of [momo, gus, lulu]) a.feel('angry', 90); const row = march(S); row.on = false; const two = S.a('two'); two.put(0, 0, 0, 40); two.show = 0;
      await S.press(V(at.x, y, at.z), 'Ask', { reach: 4, arrow: 3.4 }); S.quiet(); const us = () => { kid.teleport(5.6, y + 0.1, 15.9, -2.2); void S.film(999, () => ({ eye: V(4.6, y + 2.5, 21.2), at: V(4.9, y + 1.25, 14.6), fov: 48, wide: 7 })).catch(() => {}); }; us();
      await S.tell('momo', 'There you are! You ate my <b>pie</b>! The whole pie! With the plate!', ['That was not me! 😮']);
      await S.tell('gus', 'You sat on my <b>hat</b>! Then you wore it. Then you sat on it again!', ['Me? No! 😮']);
      await S.tell('lulu', 'And you said good morning to me. <b>Forty times!</b>', ['That was NOT me! 😤']); for (const a of [momo, gus, lulu]) a.feel('wow', 60);
      await S.tell('momo', 'You were here all the time? But then... who is <b>THAT</b>?', ['Where?! 👀']);
      // the copies
      row.on = true; const pies = new Mold(); for (let i = 0; i < 6; i++) pie(pies, Math.sin(i * 2.4) * 0.05, i * 0.3, Math.cos(i * 2.4) * 0.05, 1); const P0 = V(-9.2, 0, 16.2), stack = S.mesh(pies, P0.x + 1.0, y, P0.z + 0.3), eat = S.mesh(pie(new Mold(), 0, 0, 0, 0.9), 0, 0, 0); two.put(P0.x, P0.z, 0.3, y); two.fly = true; two.show = 1; let t = 0; const munch = S.every((dt) => { t += dt; const k = (t % 1.1) / 1.1; two.pose = { point: 0.8, talk: k > 0.5 ? 1 : 0, emo: 'laugh' }; eat.position.set(P0.x + 0.16, y + 1.55, P0.z + 0.62); eat.scale.setScalar(1 - k * 0.6); eat.rotation.x = 1.1; stack.scale.y = 1; }); loud(S, 'MUNCH! MUNCH!');
      S.k.hold(null); await S.film(3.6, (q) => ({ eye: V(P0.x + 1.9 - q * 0.1, y + 1.9, P0.z + 4.4), at: V(P0.x + 0.3, y + 1.15, P0.z), fov: 44, wide: 6 })); yell('That is... ME?!'); await S.film(4.4, (q) => ({ eye: V(-3 + q * 0.5, y + 2.2, 20.6), at: V(-1.5 + q * 0.4, y + 1.0, 12), fov: 58, wide: 8 }));
      us();
      await S.tell('lulu', 'There are <b>TWELVE</b> of you! And they all have a key in their back!', ['They are robots! 🤖']); for (const a of [momo, gus, lulu]) a.feel(null); await S.tell('gus', 'Sorry that we were cross. Can you catch them? Nobody knows you better than you!', ['I will catch me! 💪']); S.k.hold(null); munch(); eat.visible = false;
      // the mirror floor
      yell('Hey, you! Stop!'); two.look = 'kid'; two.pose = {}; await S.wait(1.2); void say('Hey, you! Stop!', TWO); S.k.ui.toast('Copy: Hey, you! Stop!', 2.2); await S.wait(1.8); await S.tell(null, 'It says what you say. It does what you do. Like a <b>mirror</b>!<br>Then you can lead it into a trap. 📦', ['Good idea! 😏'], '🪞'); S.puff(V(B.x, y + 0.5, B.z), 60, [0xbfe6ff, 0xffffff]); for (const a of [momo, gus, lulu]) void S.walk(a, [V(a.at.x + 9, 0, a.at.z + 3)], 3).catch(() => {}); S.drop(stack); stack.visible = false; row.on = false;
      const l = tasks(S.math, S), boxes: THREE.Object3D[] = []; let last = null as Awaited<ReturnType<typeof mirror>> | null;
      for (let i = 0; i < 3; i++) {
        if (S.math && i === 2) await S.tell(null, 'Careful! This copy does <b>everything</b> the wrong way round. You go <b>up</b>, it goes <b>down</b>!', ['Up is down. Got it! 🙃'], '🙃'); else if (i === 1) await S.tell(null, 'Now there are <b>boxes</b> in the way. When you walk against a box, you stop. But the copy goes on!', ['Aha! 💡'], '📦');
        if (last) { last.g.visible = false; } last = await mirror(S, i, l[i]);
        if (i < 2) { const b = last.box, w = V(); b.getWorldPosition(w); S.group.attach(b); boxes.push(b); const ln = ['I am not here. I am a box.', 'Me too. Two boxes. Nothing to see.'][i]; void say(ln, TWO); S.k.ui.toast(`📦 ${ln}`, 2.8); let u = 0; const to = V(-9.5 - i * 2, w.y, 17 + i * 1.2), from = w.clone(); void S.until((dt) => { u = Math.min(1, u + dt / 2.4); b.position.lerpVectors(from, to, u); b.position.y = w.y + Math.abs(Math.sin(u * 26)) * 0.22; b.rotation.z = Math.sin(u * 26) * 0.09; return u === 1; }).catch(() => {}); await S.wait(2.6); }
      }
      // Two
      const L = last!; await S.wait(0.4); L.tidy(); const by = L.at, K = V(by.x + 2.3, by.y, by.z + 0.3), Y = S.k.ground(by.x, by.z); void S.film(999, () => ({ eye: V(by.x + 2.3, Y + 2.2, by.z + 6.0), at: V(by.x + 1.9, Y + 1.15, by.z), fov: 46, wide: 7 })).catch(() => {}); kid.teleport(K.x, K.y + 0.1, K.z, -PI / 2 + 0.35); two.put(by.x, by.z, 0.35, by.y + 0.05); two.fly = true; two.pose = {}; let u = 0; await S.until((dt) => { u = Math.min(1, u + dt / 0.8); L.box.position.y = 0.05 + ss(0, 1, u) * 1.2; L.box.rotation.z = -ss(0, 1, u) * 0.5; if (u > 0.3) two.show = 1; return u === 1; }); L.box.visible = false; S.puff(V(by.x, Y + 2.4, by.z), 26, [0xe8d2a8, 0xffffff]); void say('Hello! I am you, too!', TWO); two.pose = { waveR: 1 };
      await S.tell('two', 'Hello! I am you, <b>too</b>!', ['You are me, Two? Then I call you TWO! 😄']); two.pose = { cheer: 1 }; await S.tell('two', 'I have a name! None of the others has a name. What shall I do? I do <b>everything</b> you say!', ['Everything? 🤔']); two.pose = {};
      await wordForWord(S);
      two.look = 'kid'; await S.tell('two', 'The others took all the pies. We were told: <b>put the pies up high, so nobody can eat them</b>. So we put them up high. Look!', ['Up where? 👀']); floating(S); S.k.hold(null); await S.film(3.4, (q) => ({ eye: V(3, y + 2.2, 26), at: V(0, mix(y + 3, y + 13, ss(0.2, 1.8, q)), 0), fov: 52, wide: 6 })); yell('Oh no! How do we get up there?'); await S.wait(1.6);
      await S.tell('two', 'You do not. <b>I</b> do. You only have to tell me the way. Step by step.', ['Come on, Two! 🤖']); kid.carry = null; two.fly = false; two.side = 1.2; void M;
    },
    program,
    ifRace,
    factory,
    dance,
    coppy,
  ],
};
export { near, picture };
