// Mission 11, part 5: COPPY SAYS. Thirty-six copies stand in rows and do what the loudspeaker says, and the child
// has to do the same, so that nobody sees that it is the real one. Only what "Coppy says" counts. Logan: IF
// sentences with sums; Caleb: commands to read, also with NOT. Then the child makes a dance of its own: four moves,
// again and again, that is a loop, and everybody dances it.
import { say } from '../../audio/voice';
import { Mold, pick, PI, shuffle, type Stage } from '../tales/stage';
import { alike, Shared, side, together } from './both';
import { loud } from './babytalk';
import { bendKid, Copies, CYAN, GOLD, METAL } from './copykit';
import { farAway, ss, yell } from './ghostkit';
import { TWO } from './m11';
import { at, under } from './m11d';
import { makeNight } from './props';
import type { Act } from './saga';

export type Move = 'jump' | 'duck' | 'left' | 'right';
const MOVES: Move[] = ['jump', 'duck', 'left', 'right'], HUE: Record<Move, string> = { jump: '#2f9bff', duck: '#1fae72', left: '#f08a24', right: '#8a5cf0' }, r = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1)), COPPY = { who: 'coppy' as const };
/** One order: what it says, what is right (null = stand still) and why. */
interface Order { text: string; aloud: string; want: Move | null; why: string }
const DO: Record<Move, string> = { jump: 'jump', duck: 'duck', left: 'step to the left', right: 'step to the right' };
/** `W`: for two. Everybody does the same moves, and each reads their own sentence for them. */
function orders(math: boolean, W?: Move[]): Order[] {
  const m = () => pick(MOVES), two = () => shuffle(MOVES).slice(0, 2) as Move[], other = (q: Move) => pick(MOVES.filter((n) => n !== q)), C = '<b>Coppy says:</b> ';
  if (math) {
    const sum = (ok: boolean) => { const a = r(3, 9), b = r(3, 9), z = a * b + (ok ? 0 : pick([-a, a, 2, -2, 10])); return { t: `${a} × ${b} = ${z}`, a, b, ok }; }, A = W?.[0] ?? m(), B = W?.[1] ?? m(), [c1, c2] = W ? [other(W[2]), W[2]] : two(), s1 = sum(true), s2 = sum(false), s3 = sum(false), n = r(5, 9), k = r(5, 9), q = n * k, lim = q + pick([-3, 4]), e = r(11, 49), F = m(), trap = m(), [d1, d2] = W ? (q > lim ? [W[3], other(W[3])] : [other(W[3]), W[3]]) : two();
    return [
      { text: `${C}${DO[A]}!`, aloud: `Coppy says: ${DO[A]}!`, want: A, why: `Coppy says: ${DO[A]}!` },
      { text: `${C}IF <b>${s1.t}</b>, ${DO[B]}!`, aloud: 'Coppy says: IF this is true...', want: B, why: `${s1.t}. That is true!` },
      { text: `Now <b>${DO[trap]}</b>! Quick!`, aloud: `Now ${DO[trap]}! Quick!`, want: null, why: 'Coppy did not say "Coppy says"!' },
      { text: `${C}IF <b>${s2.t}</b>, ${DO[m()]}!`, aloud: 'Coppy says: IF this is true...', want: null, why: `${s2.a} × ${s2.b} is ${s2.a * s2.b}. It is not true, so do nothing!` },
      { text: `${C}IF <b>${s3.t}</b>, ${DO[c1]}. ELSE ${DO[c2]}!`, aloud: 'Coppy says: IF... ELSE!', want: c2, why: `${s3.a} × ${s3.b} is ${s3.a * s3.b}. Not true, so ELSE counts!` },
      { text: `${C}IF <b>${n} × ${k}</b> is bigger than <b>${lim}</b>, ${DO[d1]}. ELSE ${DO[d2]}!`, aloud: 'Coppy says: IF... ELSE!', want: q > lim ? d1 : d2, why: `${n} × ${k} is ${q}. That is ${q > lim ? 'bigger' : 'not bigger'} than ${lim}.` },
      { text: `${C}IF <b>${e}</b> is odd, ${DO[F]}!`, aloud: 'Coppy says: IF it is odd...', want: e % 2 ? F : null, why: `${e} is ${e % 2 ? 'odd' : 'even, so do nothing'}!` },
    ].slice(0, W ? 6 : 7) as Order[];
  }
  const w: Record<Move, string> = { jump: 'jump', duck: 'duck', left: 'go left', right: 'go right' }, l = W ?? shuffle(MOVES), a: Order[] = l.slice(0, 3).map((q) => ({ text: `${C}<b>${w[q]}</b>`, aloud: 'Coppy says...', want: q, why: `${w[q]}!` })), n = m(), no = m(), [x, y] = W ? [other(W[3]), W[3]] : two();
  return [a[0], a[1], { text: `<b>${w[n]}</b>`, aloud: 'Hey!', want: null, why: 'Coppy did not say "Coppy says"!' }, { text: `${C}do <b>not</b> ${w[no]}`, aloud: 'Coppy says...', want: null, why: `Do NOT ${w[no]}!` }, a[2], { text: `${C}do <b>not</b> ${w[x]}. <b>${w[y]}</b>`, aloud: 'Coppy says...', want: y, why: `Not ${w[x]}. ${w[y]}!` }];
}

/** the dance hall: tiles that glow, loudspeakers, a mirror ball in the shape of a head */
export function club(S: Stage) {
  const q = new Mold(), W = 13, a = 88, b = 116, C = [0xe0608f, 0x4a86d8, 0xe8b33a, 0x5fbf8a]; for (let v = a; v < b; v += 2) for (let x = -W; x < W - 0.1; x += 2) { const k = Math.round((x + W) / 2) * 7 + Math.round(v / 2) * 5; q.box(1.94, 0.3, 1.94, C[k % 4], x + 1, -0.15, -(v + 1), { g: 0.16 + ((k * 13) % 7) * 0.05 }); }
  for (const v of [a - 0.4, b]) q.box(W * 2 + 1.4, 9.5, 0.6, 0x3c4f78, 0, 4.7, -v, { g: 0.12 }); for (let i = 0; i < 5; i++) q.cyl(1.5 - (i % 2) * 0.5, 1.5 - (i % 2) * 0.5, 0.2, C[i % 4], -10 + i * 5, 5.6 + (i % 2) * 1.2, -b + 0.35, { rx: PI / 2, seg: 30, g: 0.6 }).cyl(0.9 - (i % 2) * 0.3, 0.9 - (i % 2) * 0.3, 0.24, 0x26324f, -10 + i * 5, 5.6 + (i % 2) * 1.2, -b + 0.38, { rx: PI / 2, seg: 26 }); for (const s of [-1, 1]) { q.box(0.6, 9.5, b - a, 0x3c4f78, s * (W + 0.3), 4.7, -(a + b) / 2, { g: 0.12 }); for (let i = 0; i < 4; i++) { const v = a + 4 + i * 7; q.box(0.5, 0.35, 5.6, C[i], s * (W - 0.05), 2.4, -v, { g: 0.9 }).box(0.5, 0.35, 5.6, C[(i + 2) % 4], s * (W - 0.05), 6.2, -v, { g: 0.9 }); } }
  for (const x of [-9, -4.5, 4.5, 9]) q.box(2.4, 3.6, 1.0, 0x232d47, x, 5.0, -a - 0.3, { g: 0.05 }).cyl(0.85, 0.85, 0.12, METAL, x, 4.3, -a - 0.84, { rx: PI / 2, seg: 26 }).cyl(0.55, 0.3, 0.14, 0x10182c, x, 4.3, -a - 0.9, { rx: PI / 2, seg: 22 }).cyl(0.5, 0.5, 0.12, METAL, x, 5.95, -a - 0.84, { rx: PI / 2, seg: 22 }).cyl(0.3, 0.18, 0.14, 0x10182c, x, 5.95, -a - 0.9, { rx: PI / 2, seg: 18 });
  q.box(W * 2 + 1.4, 0.3, b - a, 0x26324f, 0, 9.6, -(a + b) / 2, { g: 0.06 }).cyl(0.05, 0.05, 1.4, METAL, 0, 8.8, -101, { seg: 8 }); const o = at(0, 0, 0); S.mesh(q, o.x, o.y, o.z).castShadow = false; const m = new Mold(); for (let i = 0; i < 60; i++) { const y = 1 - (2 * (i + 0.5)) / 60, k = Math.sqrt(1 - y * y), u = i * 2.4; m.ball(0.17, [CYAN, 0xff9ad0, 0xffe27a, 0xcfe6ea][i % 4], Math.cos(u) * k * 0.95, y * 0.95, Math.sin(u) * k * 0.95, { seg: 6, g: 0.9 }); } m.ball(0.92, 0x7a86a8, 0, 0, 0, { seg: 20, g: 0.2 }); const p = at(0, 7.5, 101), ball = S.mesh(m, p.x, p.y, p.z); S.every((dt) => { ball.rotation.y += dt * 0.8; if (Math.random() < dt * 3) S.k.sp.burst(at(r(-12, 12), 0.6 + Math.random() * 5, r(90, 112)), 2, [CYAN, 0xff9ad0, 0xffe27a], 0.3, 0.16, 0.1); });
}
/** how one move looks at `u` (0 to 1): how high, how low, how far to the side */
const shape = (m: Move | null, u: number) => { const k = Math.sin(Math.min(1, u) * PI); return { hop: m === 'jump' ? k * 1.1 : 0, duck: m === 'duck' ? Math.min(1, k * 1.6) : 0, side: m === 'left' ? -k : m === 'right' ? k : 0 }; };

export const dance: Act = async (S, M) => {
  const kid = S.k.player, math = S.math, two = S.a('two'); await under(S, M, '🤖', 'Coppy waits under the plaza of Robot Island!'); void makeNight(S, true).catch(() => {}); M.T.noBoo(true); S.after(() => { M.T.noBoo(false); kid.carry = null; kid.act = null; kid.arms = null; }); farAway(S, M, 0x2c3a60, 0.008, 0x18213c, 0x3a4a7a, 0); club(S); kid.seat = kid.orient = null;
  // six rows of six; two places in the first row are for the child and Two. Everybody looks at the loudspeakers, and so at us
  const G: [number, number][] = []; for (let k = 0; k < 36; k++) { const c = k % 6, w = Math.floor(k / 6); if (w === 0 && (c === 1 || c === 2 || c === 3 && S.pair)) continue; G.push([(c - 2.5) * 2.1, 97 + w * 2.1]); } const ME: [number, number] = [side(S) && S.pair ? 1.05 : -3.15, 97], TW: [number, number] = [-1.05, 97];
  const row = new Copies(S.group, [{}, { arms: [1, 1], hop: 0 }, { duck: 1 }, { side: -1 }, { side: 1 }], 36, 40).all(); S.after(() => row.free());
  let t = 0, all: Move | null = null, u = 1, mine: Move | null = null, um = 1, stare = 0, party = 0; const D = 0.62; two.fly = true; two.side = two.chain = null; two.show = 1; two.scale = 1;
  // everybody looks at the camera: left is left in the picture
  S.every((dt) => { t += dt; u = Math.min(1, u + dt / D); um = Math.min(1, um + dt / D); const s = shape(all, u), q = shape(mine, um), P = at(ME[0] + q.side * 0.75, q.hop, ME[1]), b = party ? Math.abs(Math.sin(t * 5)) * 0.07 : 0; kid.carry = { x: P.x, y: P.y + b, z: P.z, facing: 0 }; kid.act = { emo: party || um < 1 ? 'laugh' : 'happy', cheer: mine === 'jump' && um < 1 ? 1 : 0 }; kid.arms = um < 1 && mine && mine !== 'jump' ? (k) => bendKid(k, q.duck, q.side) : null; const T = at(TW[0] + s.side * 0.75, s.hop + b, TW[1]); two.at.copy(T); two.look = two.yaw = stare > 0.5 ? -PI / 2 : 0; two.pose = all && u < 1 ? (all === 'jump' ? { cheer: 1 } : { duck: s.duck, side: s.side }) : {};
    row.begin(); G.forEach(([x, v], i) => { const k = u < 1 && all ? (all === 'jump' ? 1 : all === 'duck' ? 2 : all === 'left' ? 3 : 4) : 0, to = Math.atan2(ME[0] - x, v - ME[1] + 0.001), w = at(x + s.side * 0.75, s.hop + b, v); row.set(k, w.x, w.y, w.z, stare * to + (party ? Math.sin(t * 5 + i) * 0.1 : 0)); }); row.done(); });
  const CAM = { eye: at(-0.4, 4.1, 88.7), at: at(-0.2, 1.35, 98.4), fov: 57 }, TALK = { eye: at(-0.2, 2.9, 89.4), at: at(0.6, 1.4, 98), fov: 54, wide: 8 }; void S.film(999, () => TALK).catch(() => {}); await S.wait(0.5); M.T.fade(false); await S.wait(1.0);
  void say('Good morning, copies! Now we do what Coppy says!', COPPY); await S.tell('coppy', math ? 'Good morning, copies! We play <b>Coppy says</b>! IF I say “Coppy says”, THEN do it. ELSE do <b>nothing</b>!' : 'Good morning, copies! We play <b>Coppy says</b>! Do it only when I say “Coppy says”. If not, <b>do not move</b>!', ['(Do not laugh!) 🤐'], '📢', 'Good morning, copies! We play: Coppy says!'); await S.tell('two', 'Up is <b>jump</b>. Down is <b>duck</b>. And left and right. If it is wrong, they all look at you.', ['Okay! 😬']); S.k.hold(null);
  const W = S.pair ? alike(S, 'moves', () => [shuffle(MOVES), pick(MOVES)] as const) : null, l = orders(math, W ? [...W[0].slice(0, 3), W[1]] : undefined); let slips = 0; for (let i = 0; i < l.length; i++) {
    await together(S, 'says' + i, 8, 20); const O = l[i], LONG = S.pair ? 9.5 : math ? (i ? 9.5 : 6) : 7.5; let c = 0, got: Move | null = null, state: 'read' | 'do' | 'look' = 'read', wait = 0, was = true; void say(O.aloud, COPPY); S.group.userData.order = { want: O.want, n: i }; const show = (n: number) => S.show(`📢 ${O.text}<br><span style="letter-spacing:.2em;color:#3f8fb0">${'●'.repeat(n)}<span style="opacity:.25">${'●'.repeat(6 - n)}</span></span>`); let dots = 6; show(6); let ok = true;
    await S.held({ how: 'says11', lift: 99, shot: () => CAM, step: (dt, x, y) => {
      c += dt; const d: Move | null = Math.abs(x) > 0.5 && Math.abs(x) >= Math.abs(y) ? (x > 0 ? 'right' : 'left') : Math.abs(y) > 0.5 ? (y > 0 ? 'jump' : 'duck') : null, press = d && !was ? d : null; was = !!d;
      if (state === 'read') { const n = Math.max(0, 6 - Math.floor((c / LONG) * 6)); if (n !== dots) show(dots = n); if (press && c > 0.35 && !got) { got = press; mine = got; um = 0; } if (got || c > LONG) S.pair?.mark('said' + i); if ((got || c > LONG) && (c > LONG || !S.mate || !!S.pair?.marked('said' + i) && um === 1)) { state = 'do'; wait = 0; ok = got === O.want; if (!got || ok) { all = O.want; u = 0; if (O.want && !got) ok = false; } else { all = O.want; u = 0; } S.group.userData.order = null; } }
      else if (state === 'do') { wait += dt; if (wait > D + 0.15) { if (ok) { S.k.ui.toast(pick(['Good copy! ✅', 'Same, same! ✅', 'Nobody sees it! ✅']), 1.2); S.sparkle(at(ME[0], 2.4, ME[1]), 22); wait = -9; state = 'look'; } else { state = 'look'; wait = 0; slips++; void say(O.why, TWO); S.k.ui.toast(`👀 ${O.why}`, 3.6); } } }
      else { wait += dt; if (ok) return wait < -8.3; stare = ss(0, 0.25, wait) * (1 - ss(2.7, 3.1, wait)); return wait < 3.2; } return true; } });
    S.score(ok); stare = 0; S.show(null); if (!ok && slips === 1) await S.tell('coppy', 'Hmm. One of you is <b>different</b>. No. That can not be. All my copies are the same.', ['(Phew!) 😅'], '📢'); if (!ok && !S.pair && l.length < (math ? 9 : 8)) l.push(orders(math)[i]);
  }
  // the child's own dance: four moves, and round again
  S.k.hold(null); void S.film(999, () => TALK).catch(() => {}); await S.tell('coppy', 'Very good! All the same! Now copy number... that one there! Show us a <b>new dance</b>!', ['Me? 😳'], '📢'); await S.tell('two', math ? 'Give us <b>4 moves</b>. We do them again and again. That is a <b>loop</b>!' : 'Give us <b>4 moves</b>. Then we dance them again and again!', ['Watch this! 🕺']); S.k.hold(null);
  await together(S, 'dance'); let mv: Move[] = [], was = true, w2 = 0, own = 0, late = 0; const note = (now = -1, n = 0) => S.show(`🕺 ${n ? `Round <b>${n}</b> of 3` : `${S.mate ? `Your dance with ${S.mate}: <b>2 moves</b> from each of you` : 'Your dance: <b>4 moves</b>'}!`}<br>${[0, 1, 2, 3].map((k) => (mv[k] ? `<span style="display:inline-block;min-width:3.1em;padding:.12em .3em;margin:.1em;border-radius:.42em;color:#fff;background:${HUE[mv[k]]};${k === now ? 'box-shadow:0 0 0 .15em #ffd23f;transform:scale(1.12)' : ''}">${mv[k]}</span>` : `<span style="display:inline-block;min-width:3.1em;padding:.12em .3em;margin:.1em;border-radius:.42em;border:.1em dashed #b9c4d8">&nbsp;</span>`)).join('')}`); note();
  const DG = new Shared<{ m: Move[] }, Move>(S, 'dance', { m: [] }, (s, d) => { if (s.m.length < 4) s.m.push(d); }, (d, who) => { mv = [...DG.st.m]; late = 0; if (d) { void say(d); if (who === side(S)) own++; else { all = d; u = 0; } } note(); });
  await S.held({ how: 'move11', lift: 99, shot: () => CAM, step: (dt, x, y) => { const d: Move | null = Math.abs(x) > 0.5 && Math.abs(x) >= Math.abs(y) ? (x > 0 ? 'right' : 'left') : Math.abs(y) > 0.5 ? (y > 0 ? 'jump' : 'duck') : null; DG.step(); late += dt; if (mv.length < 4) { if (d && !was && um > 0.7 && !DG.busy) { if (own < 2 || !S.mate || late > 8) { mine = d; um = 0; DG.do(d); } else S.k.ui.toast(`🕺 Now ${S.mate}! 2 moves from each of you.`, 2); } } else { w2 += dt; } was = !!d; return w2 < 1.0; } });
  if (math) { const c = shuffle([12, 7, 16]); void S.film(999, () => TALK).catch(() => {}); await S.quiz({ who: 'two', text: '<b>4 moves</b>, and we dance them <b>3 times</b>. How many moves is that?', choices: c.map(String), right: c.indexOf(12), hint: '4 and 4 and 4. That is 3 times 4!' }); }
  else { const c = shuffle([...MOVES.filter((q) => q !== mv[0]).slice(0, 2), mv[0]]); void S.film(999, () => TALK).catch(() => {}); await S.quiz({ who: 'two', text: 'Which word is the <b>first</b> move of your dance?', choices: c, right: c.indexOf(mv[0]), hint: `First you did this: ${mv[0]}.`, big: true }); }
  await together(S, 'party'); S.k.hold(null); party = 1; loud(S, 'DANCE!'); let b = -1, tb = 0; await S.held({ lift: 99, shot: () => { const a = Math.sin(tb * 0.35) * 0.35; return { eye: at(-0.6 + Math.sin(a) * 10, 4.6 + tb * 0.16, 98 - Math.cos(a) * 11), at: at(-0.2, 1.1, 99.5), fov: 58 }; }, step: (dt) => { tb += dt; const k = Math.floor(tb / 0.74); if (k !== b && k < 12) { b = k; all = mine = mv[k % 4]; u = um = 0; note(k % 4, Math.floor(k / 4) + 1); S.k.sp.burst(at(r(-9, 9), 5, r(94, 106)), 20, [CYAN, 0xff9ad0, 0xffe27a, GOLD], 3, 0.18, -2); if (k % 4 === 0) void say(['One!', 'Two!', 'Three!'][k / 4]); } return tb < 12 * 0.74 + 0.6; } });
  S.show(null); S.confetti(at(-1, 5, 97)); S.k.sp.burst(at(1, 5, 97), 20, [GOLD], 3, 0.18, -2); void S.film(999, () => TALK).catch(() => {}); yell('That was fun!'); await S.wait(1.3); party = 0;
  await S.tell('coppy', 'That was... <b>new</b>. I did not know that dance. Copies never make something new. Who... <b>who are you?</b>', ['Oh oh! 😬'], '📢'); await S.tell('two', 'The door to Coppy is open. Come. I am a little bit afraid. That is also new.', ['I am with you, Two. 💛']); M.T.fade(true); await S.wait(0.6);
};
