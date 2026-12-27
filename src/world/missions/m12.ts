// Mission 12: The big Nothing, the last of the ten. Somebody white without a face takes all the colours
// and the words out of the world: it becomes a colouring book. 1: the city turns to paper, nobody knows any
// more who they are; the child gives the words back and paints the plaza while Blank wipes it. 2: Red, on
// Dinosaur Island, where the King thinks he is a chicken. 3: Yellow, in a desert where nobody laughs. 4: Blue,
// on a sea of paper that can be folded. 5: into the Nothing, with all the friends of all the missions in one
// long chain, drawing the way with a giant crayon. 6: Blank is the first empty page and nobody ever drew it.
// The child gives it a face and a name, and together they paint the world. Logan: verbs, nouns, adjectives,
// quarters, points on squared paper, words with two meanings, folding and mirror lines. Caleb: the word that
// fits, more than half, where things are, the end of a joke, first and then, letters in their order.
import * as THREE from 'three';
import { say } from '../../audio/voice';
import { Mold, PI, rand, shuffle, TAU, V, type Actor, type Stage } from '../tales/stage';
import { loud } from './babytalk';
import { alike, Duo, friendAt, mixed, side, stand, together } from './both';
import { paperPlane } from './blank';
import { mix, ss, yell } from './ghostkit';
import { partRed } from './m12b';
import { partYellow } from './m12c';
import { partBlue } from './m12d';
import { intoNothing } from './m12e';
import { aFace } from './m12f';
import { makeNight } from './props';
import type { Mission } from './saga';
import { white, type White } from './white';

export const BLANK = { who: 'blank' };
const COLS = [0xff3b3b, 0xffd21f, 0x2f6bff, 0x5fc84e, 0xff8a1f, 0x8a3fd6];

// ---------- the words that fell out ----------
interface Gap { who: string; line: string; whole: string; need: string; right: string; wrong: [string, string][] }
const gaps = (math: boolean): Gap[] => math ? [
  { who: 'splat', line: 'I am a painter. All day long I ____ pictures!', whole: 'I paint pictures! That is it! I paint!', need: 'We need a <b>verb</b>: a word for something you <b>do</b>.', right: 'paint', wrong: [['painter', 'A painter is a person. We need something you do!'], ['colorful', 'Colorful says how something looks. We need something you do!']] },
  { who: 'momo', line: 'I bake pies. My pies are very ____!', whole: 'My pies are very sweet! And very round! And very mine!', need: 'We need an <b>adjective</b>: a word that says <b>what something is like</b>.', right: 'sweet', wrong: [['sugar', 'Sugar is a thing. We need a word that says what the pies are like!'], ['eat', 'Eat is something you do. We need a word that says what the pies are like!']] },
  { who: 'gus', line: 'Something is missing on my head. I need my ____!', whole: 'My hat! Hello, hat! I missed you so much!', need: 'We need a <b>noun</b>: a word for a <b>person, a place or a thing</b>.', right: 'hat', wrong: [['wear', 'Wear is something you do. We need a thing!'], ['tall', 'Tall says what something is like. We need a thing!']] },
  { who: 'lulu', line: 'Morning is to breakfast as evening is to ____.', whole: 'Dinner! In the evening I eat dinner. And then a second one.', need: 'In the morning we eat breakfast. And in the evening?', right: 'dinner', wrong: [['moon', 'The moon comes in the evening, but you do not eat it. Breakfast is something to eat!'], ['lunch', 'We eat lunch in the middle of the day. What do we eat in the evening?']] },
] : [
  { who: 'splat', line: 'What is this stick with hair? I paint with a ____!', whole: 'A brush! I paint with a brush! Now I know it again!', need: '🖌️', right: 'brush', wrong: [['bush', 'This says bush. A bush is green and has leaves. Look for: brush!'], ['bus', 'This says bus. You can not paint with a bus! Look for: brush!']] },
  { who: 'momo', line: 'It is round and sweet. I bake a ____!', whole: 'A pie! I bake a pie! I am so happy, I bake two!', need: '🥧', right: 'pie', wrong: [['pig', 'This says pig. Oink! Look for: pie!'], ['pin', 'This says pin. Ouch! Look for: pie!']] },
  { who: 'gus', line: 'My head is cold. I want my ____!', whole: 'My hat! Hello, hat! I missed you so much!', need: '🎩', right: 'hat', wrong: [['hot', 'This says hot. Look for: hat!'], ['hit', 'This says hit. Look for: hat!']] },
  { who: 'lulu', line: 'It smells so good. It is a ____!', whole: 'A rose! It smells like a rose, because it is one!', need: '🌹', right: 'rose', wrong: [['nose', 'This says nose. You smell with your nose. Look for: rose!'], ['rope', 'This says rope. Look for: rose!']] },
];
/** a word as a thing: a thick block that can be carried */
export function wordBlock(S: Stage, text: string, h = 0.95) {
  const w = 0.62 * h * text.length * 0.92 + 0.7 * h, g = new THREE.Group(); S.group.add(g); S.after(() => g.removeFromParent()); S.mesh(new Mold().slab([[-w / 2, 0.12], [-w / 2 + 0.12, 0], [w / 2 - 0.12, 0], [w / 2, 0.12], [w / 2, h - 0.12], [w / 2 - 0.12, h], [-w / 2 + 0.12, h], [-w / 2, h - 0.12]], h * 0.5, 0xd8d2c0, 0, 0, 0, { bevel: 0.05 }), 0, 0, 0, 0, g);
  for (const s of [-1, 1]) { const l = S.label(text, w * 0.94, h * 0.86, null, '#23305a', g, 0, h / 2, s * (h * 0.25 + 0.066)); if (s < 0) l.rotation.y = PI; } return Object.assign(g, { w });
}
/** they know again who they are, and have their colours */
const glad = (S: Stage, W: White, a: Actor, n: number) => { W.splash(a.at.x, a.at.z, 2.7, 70); loud(S, n % 2 ? 'SPLASH!' : 'SPLOOSH!'); a.feel('laugh', 6); a.pose = { cheer: 1 }; };
/** Four who lost their words. Two children look at the same time, each for two of them, and see the words of the other one lie there, too. */
async function words(S: Stage, W: White) {
  const y = S.k.ground(0, 18), two = !!S.mate, me = side(S), at: [number, number][] = [[-7.5, 19.5], [-1.5, 23.5], [6.5, 22], [9.5, 17.5], [-9, 14.5]], halves: [number, number][][] = [[[-7.5, 19.5], [-9.2, 14.6], [-4.4, 23.2]], [[2.2, 23.6], [7.6, 20.6], [9.6, 15.8]]];
  const places = (n: number) => (two ? mixed(S, 'words' + n, halves[n % 2]) : shuffle(at).slice(0, 3)), done = [false, false, false, false];
  /** the words come down */ const drop = (n: number, l: string[], a: Actor) => {
    const sp = places(n), bl = l.map((t, i) => { const b = wordBlock(S, t); b.position.set(sp[i][0], y + 14 + i * 3, sp[i][1]); b.rotation.y = Math.atan2(a.at.x - sp[i][0] + rand(-2, 2), a.at.z + 14 - sp[i][1]); return b; });
    let t = 0, down = 0; const fall = S.every((dt) => { t += dt; bl.forEach((b, i) => { const v = Math.max(0, 14 + i * 3 - 13 * Math.max(0, t - i * 0.16) ** 2), k = Math.max(0, t - i * 0.16 - Math.sqrt((14 + i * 3) / 13)); b.position.y = y + (v > 0 ? v : Math.abs(Math.sin(k * 8)) * Math.max(0, 0.5 - k * 0.7)); if (v === 0 && !(down & (1 << i))) { down |= 1 << i; S.k.cam.kick(0.04, 0.2); S.puff(V(b.position.x, y + 0.2, b.position.z), 14); } }); if (t > 1.9) { fall(); bl.forEach((b) => { b.position.y = y; }); } }); return bl; };
  // the friend's two: their words fall here as well, and go when the friend has found the right one
  if (two) { const other = gaps(!S.math), seen: Record<number, THREE.Object3D[]> = {}; S.every(() => { const P = S.pair; if (!P?.here) return; for (const n of [1 - me, 3 - me]) { if (done[n]) continue; if (P.marked('help' + n) > 0 && !seen[n]) seen[n] = drop(n, alike(S, 'blocks' + n, () => shuffle([other[n].right, ...other[n].wrong.map((w) => w[0])])), S.a(other[n].who)); if (P.marked('word' + n) > 0) { done[n] = true; seen[n]?.forEach((b) => (b.visible = false)); const a = S.a(other[n].who); glad(S, W, a, n); void S.wait(3).then(() => { a.pose = {}; }, () => {}); } } }); }
  const L = gaps(S.math), help = async (n: number) => {
    const q = L[n]; done[n] = true; const a = S.a(q.who); a.feel('sad', 40); a.look = 'kid'; S.quiet(); await S.press(V(a.at.x, y, a.at.z), 'Help', { reach: 4, arrow: 3.2 }); S.pair?.mark('help' + n);
    await S.tell(q.who, `${q.line.replace('____', '<b>____</b>')}${S.math ? `<br><span style="font-size:20px;font-weight:600">${q.need}</span>` : ''}`, ['I look for it! 👀'], undefined, S.math ? `${q.line.replace('____', 'mmm')} ${q.need.replace(/<\/?b>/g, '')}` : undefined);
    const l = alike(S, 'blocks' + n, () => shuffle([q.right, ...q.wrong.map((w) => w[0])])), bl = drop(n, l, a);
    loud(S, 'PLOP! PLOP! PLOP!'); S.show(`${a.face} ${q.line.replace('____', '<b style="color:#d6336c">____</b>')}${S.math ? '' : ` <span class="pic">${q.need}</span>`}`); await S.wait(2);
    let first = true, i = -1; for (;;) { i = await S.choose(bl.map((b) => ({ p: V(b.position.x, y, b.position.z), verb: 'Take this word', reach: 2.6, arrow: 0, tall: 1.9 })), l.indexOf(q.right)); if (l[i] === q.right) break; first = false; const h = q.wrong.find((w) => w[0] === l[i])![1]; void say(h); S.k.ui.toast(`👀 ${h}`, 3.6); let u = 0; const b = bl[i], x = b.position.x, off = S.every((dt) => { u += dt; b.position.x = x + Math.sin(u * 42) * 0.09 * Math.max(0, 1 - u * 1.6); }); await S.wait(0.8); off(); b.position.x = x; }
    S.score(first); bl.forEach((b, j) => { if (j !== i) { S.puff(V(b.position.x, y + 0.5, b.position.z), 24); b.visible = false; } }); const b = bl[i]; b.scale.setScalar(0.8); S.carry(b, 0.55); await S.press(V(a.at.x, y, a.at.z), 'Give the word', { reach: 4.2, arrow: 3.2 }); S.carry(null); S.group.attach(b); S.show(null);
    const p0 = b.position.clone(), p1 = V(a.at.x, y + 1.3, a.at.z); let u = 0; await S.until((dt) => { u = Math.min(1, u + dt / 0.55); b.position.lerpVectors(p0, p1, u); b.position.y += Math.sin(u * PI) * 1.4; b.rotation.y += dt * 9; b.scale.setScalar(0.8 * (1 - u * 0.75)); return u === 1; }); b.visible = false;
    S.pair?.mark('word' + n); glad(S, W, a, n); await S.say(a, q.whole); a.pose = {};
  };
  for (const n of [0, 1, 2, 3]) if (!two || n % 2 === me) await help(n);
  if (two) { await together(S, 'words', 20, 80, (n) => `⏳ ${n} is still looking for a word!`); for (const n of [1 - me, 3 - me]) if (!done[n]) { if (S.pair?.here) { done[n] = true; glad(S, W, S.a(L[n].who), n); } else await help(n); } }
}

// ---------- colour the plaza ----------
const pot = (c: number) => new Mold().cyl(0.42, 0.34, 0.62, 0xc9c6bc, 0, 0.31, 0, { seg: 22 }).tor(0.42, 0.045, 0xb0ada2, 0, 0.62, 0, { rx: PI / 2, n: 22 }).ball(0.38, c, 0, 0.6, 0, { sy: 0.28, seg: 18, g: 0.35 }).tube([[-0.42, 0.55, 0], [-0.3, 0.98, 0], [0.3, 0.98, 0], [0.42, 0.55, 0]], 0.022, 0x8a8880, { n: 16, seg: 6 }).ball(0.1, c, 0.3, 0.42, 0.24, { sy: 1.9, seg: 10, g: 0.3 });
/** The child runs and leaves colour (two children: both, on the same plaza), Blank walks behind and wipes. Over when enough of the ring round the fountain is coloured. */
async function colour(S: Stage, W: White) {
  const P = W.P, b = S.a('blank'), kid = S.k.player, y = S.k.ground(0, 14), R0 = 8.4, R1 = 18, two = !!S.mate, goal = S.math || two ? 0.75 : 0.6, D = new Duo(S, 'colour'), quick = two ? 1.35 : 1, cells: [number, number][] = []; for (let x = -R1; x <= R1; x += 1.3) for (let z = -R1; z <= R1; z += 1.3) { const r = Math.hypot(x, z); if (r > R0 && r < R1) cells.push([x, z]); }
  const pots = [0.5, 1.9, 3.3, 4.5, 5.7].map((a, i) => ({ x: Math.sin(a) * 13.5, z: Math.cos(a) * 13.5, c: COLS[i], m: S.mesh(pot(COLS[i]), Math.sin(a) * 13.5, y, Math.cos(a) * 13.5), on: true })); for (const q of pots) P.paint(q.x, q.z, 1.1);
  const splashes: { x: number; z: number; r: number; to: number }[] = []; let share = 0, t = 0, tick = 0, said = 0, shown = -1, boo = 0, to: [number, number] = [0, 14], think = 0; W.bubble = 2.7; W.fades = 0; b.fly = false; b.side = b.chain = null; b.speed = 0; b.look = 0;
  const bar = (v: number) => { const n = S.math || two ? 4 : 2; return `<div style="display:flex;gap:4px;width:min(420px,46vw);height:26px;margin:6px auto 0">${Array.from({ length: n }, (_, i) => { const k = Math.max(0, Math.min(1, v * n - i)); return `<div style="flex:1;border:3px solid #23305a;border-radius:8px;overflow:hidden;background:#fff"><div style="height:100%;width:${Math.round(k * 100)}%;background:linear-gradient(90deg,#ff5c5c,#ffd23f,#4f9cff)"></div></div>`; }).join('')}</div>`; };
  await S.until((dt) => {
    t += dt; const p = kid.position, fr = friendAt(S), far = D.step(dt, [b.at.x, b.at.z]); for (const q of pots) if (q.on && (Math.hypot(q.x - p.x, q.z - p.z) < 1.5 || fr && Math.hypot(q.x - fr.x, q.z - fr.z) < 1.5)) { q.on = false; q.m.visible = false; splashes.push({ x: q.x, z: q.z, r: 1, to: 5.6 }); S.sparkle(V(q.x, y + 1, q.z), 110, [q.c, q.c, 0xffffff], 9); S.k.cam.kick(0.05, 0.25); loud(S, 'SPLASH!'); }
    for (const s of splashes) { s.r += (s.to - s.r) * Math.min(1, dt * 7); P.paint(s.x, s.z, s.r); if (s.to - s.r < 0.1) splashes.splice(splashes.indexOf(s), 1); }
    // Blank goes to the colour that is nearest to it, round the fountain, and is afraid of the child
    think -= dt; boo = Math.max(0, boo - dt); if (think <= 0) { think = 0.5; let bd = 1e9; for (const c of cells) { if (P.at(c[0], c[1]) < 0.5) continue; const d = Math.hypot(c[0] - b.at.x, c[1] - b.at.z) + rand(0, 5) - Math.min(9, Math.hypot(c[0] - p.x, c[1] - p.z)) * 0.5; if (d < bd) { bd = d; to = c; } } }
    if ((Math.hypot(b.at.x - p.x, b.at.z - p.z) < 2.6 || fr && Math.hypot(b.at.x - fr.x, b.at.z - fr.z) < 2.6) && boo <= 0) { boo = 2.2; b.feel('scared', 2); say('Oh!', BLANK); }
    let dx = to[0] - b.at.x, dz = to[1] - b.at.z; if (boo > 0) { const w = fr && Math.hypot(b.at.x - fr.x, b.at.z - fr.z) < Math.hypot(b.at.x - p.x, b.at.z - p.z) ? fr : p; dx = b.at.x - w.x; dz = b.at.z - w.z; } const l = Math.hypot(dx, dz) || 1, v = (boo > 0 ? 5.5 : S.math ? 3.7 : 2.9) * Math.min(1, l) * dt; b.at.x += (dx / l) * v * quick; b.at.z += (dz / l) * v * quick; if (far && !S.pair?.lead) { b.at.x += (far[0] - b.at.x) * Math.min(1, dt * 5); b.at.z += (far[1] - b.at.z) * Math.min(1, dt * 5); } const r = Math.hypot(b.at.x, b.at.z); if (r < R0 + 0.6) { b.at.x *= (R0 + 0.6) / r; b.at.z *= (R0 + 0.6) / r; } else if (r > R1) { b.at.x *= R1 / r; b.at.z *= R1 / r; }
    b.look = Math.atan2(dx, dz); b.pose = { walk: 1, step: t * 6.5, wave: 0.3 }; b.lift = Math.abs(Math.sin(t * 6.5)) * 0.12; P.paint(b.at.x, b.at.z, 1.9, 0);
    tick -= dt; if (tick <= 0) { tick = 0.2; let n = 0, best = 1e9; for (const c of cells) { if (P.at(c[0], c[1]) > 0.45) n++; else { const d = Math.hypot(c[0] - p.x, c[1] - p.z) + Math.max(0, 6 - Math.hypot(c[0] - b.at.x, c[1] - b.at.z)) * 2 + (fr ? Math.max(0, 9 - Math.hypot(c[0] - fr.x, c[1] - fr.z)) : 0); if (d < best && d > 1) { best = d; S.spotNow = V(c[0], y, c[1]); } } } share = n / cells.length; const q = Math.round(share * 50); if (q !== shown) { shown = q; S.show(`${S.math ? `Color <b>3/4</b> of the plaza${two ? ' together' : ''}!` : two ? 'Fill <b>three</b> boxes together!' : 'Color <b>more than half</b>!'} 🎨${bar(share)}`); } const k = Math.floor(share * 4); if (k > said) { said = k; void say(['', 'One quarter!', 'One half!', 'Three quarters!', 'All of it!'][k]); } }
    if (share >= goal) S.pair?.mark('colour'); return share >= goal || !!S.pair?.here && S.pair.marked('colour') > 0; });
  S.spotNow = null; S.show(null); b.pose = {}; b.lift = 0; for (const q of pots) { q.m.visible = false; }
}

/** Blank breathes in, and every colour goes to it. */
async function breathe(S: Stage, W: White) {
  const P = W.P, b = S.a('blank'), p = S.k.player.position.clone(); let t = 0; const from = [...W.spots.map((s) => V(s.x, p.y + 1, s.z)), V(p.x, p.y + 1, p.z)]; b.pose = { waveL: 1, waveR: 1, wave: 1 }; loud(S, 'WHOOOOOSH!'); W.spots.length = 0;
  await S.until((dt) => { t += dt; const r = 24 * (1 - ss(0.3, 2.6, t)); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, R = r + 3.6; P.paint(b.at.x + Math.sin(a) * R, b.at.z + Math.cos(a) * R, 3.4, 0); } if (t > 1.6) W.bubble = 2.7 * (1 - ss(1.6, 3.0, t)); P.paint(p.x, p.z, 4, W.bubble > 0.1 ? 1 : 0); if (Math.random() < dt * 40) { const q = from[(Math.random() * from.length) | 0], u = Math.random(); S.k.sp.burst(V(mix(q.x, b.at.x, u), mix(q.y, b.at.y + 1.6, u) + Math.sin(u * PI), mix(q.z, b.at.z, u)), 4, COLS, 1.2, 0.16, -0.5); } S.k.cam.kick(0.02, 0.1); return t > 3.4; });
  W.bubble = 0; P.wipe(0); b.pose = {};
}

export const M12: Mission = {
  tv: ['GOOD MOR', '⬜⬜⬜', 'The ____ is gone!'], news: 'Good morning! Today in Monster City the... the... oh. I forgot the word! Something takes our words away. And the colors. And the...', go: 'And the WHAT? 😮',
  win: 'You gave the words back, told a king that he is not a chicken, made a whole desert laugh, folded the sea, and drew a bridge over nothing at all. And you gave a face to somebody who never had one. All the colors are back!',
  calm: (M) => { M.T.paper.stop(); M.T.square(false); M.T.fade(false); M.away = false; M.T.indoors(false); M.veil = null; const k = M.k.player; if (k.position.y > 200) { k.carry = k.seat = null; k.teleport(0, 0.3, 16, 0); } },
  acts: [
    async (S, M) => {
      void makeNight(S, true).catch(() => {}); const kid = S.k.player, y = S.k.ground(0, 16), P = M.T.paper, at = V(1.8, y, 16.4); M.T.noBoo(true); M.T.square(true); S.after(() => { M.T.noBoo(false); M.T.square(false); kid.act = null; });
      const splat = S.bring('splat', -1.1, 14.6), momo = S.bring('momo', 0.9, 14.2), gus = S.bring('gus', 2.7, 13.8), lulu = S.bring('lulu', 4.4, 13.8), b = S.a('blank'); b.put(0, 0, 0, 60); b.show = 0; splat.feel('sad', 90);
      const easel = S.mesh(new Mold().box(0.07, 2.1, 0.07, 0x8a5a34, -0.45, 1, 0.12, { rz: -0.13 }).box(0.07, 2.1, 0.07, 0x8a5a34, 0.45, 1, 0.12, { rz: 0.13 }).box(0.07, 2.1, 0.07, 0x8a5a34, 0, 0.98, -0.3, { rx: 0.24 }).box(1.35, 0.08, 0.16, 0x8a5a34, 0, 0.72, 0.2).box(1.25, 1.0, 0.05, 0xd8d4c8, 0, 1.28, 0.2, { rx: -0.08 }), -3.1, y, 14.5, 0.35), pots = COLS.map((_, i) => S.mesh(pot(0xd8d4c8), -4.3 + (i % 3) * 0.95, y, 15.7 + (i > 2 ? 0.9 : 0), i)); void easel; void pots;
      S.aim('Splat the painter is crying next to the fountain!', '🎨', at, 'Follow the arrows to the painter by the fountain.'); await S.press(at, 'Ask', { reach: 5, arrow: 3.4 }); S.quiet();
      const us = () => { stand(S, 5.9, 16.2, -2.2, y + 0.1); void S.film(999, () => ({ eye: V(4.2, y + 2.6, 22.4), at: V(3.9, y + 1.2, 14.4), fov: 50, wide: 7 })).catch(() => {}); }; us();
      await S.tell('splat', 'My red is white. My blue is white. <b>All my paints are white!</b> And my picture is... nothing!', ['Who did that? 😮']);
      await S.tell('momo', 'My shoes were green this morning. I think. What was green?', ['Look! The street! 👀']);
      // the white runs over the whole world
      await together(S, 'white');
      P.start(); P.look(kid.position.x, kid.position.z, 120); S.k.hold(null); void S.film(999, () => { const u = ss(0, 5, wt); return { eye: V(3, y + 2.6 + u * 1.2, 30), at: V(1.5, y + 3.6 + u, 0), fov: 56, wide: 7 }; }).catch(() => {}); let wt = 0; const tick = S.every((dt) => { wt += dt; }); const W = white(S, M, [0, 0, 0]); W.bubble = 1.9; for (const a of [momo, gus, lulu, splat]) a.feel('wow', 9);
      S.k.cam.kick(0.05, 0.4); void say('Oh! What is that?', { who: 'kid' }); await W.ring(-3.1, 14.5, -1, 0.62); tick(); await S.wait(0.8); loud(S, 'EVERYTHING IS WHITE!'); await S.wait(1.6); us();
      for (const a of [splat, momo, gus, lulu]) a.feel('sad', 90); await S.tell('momo', 'Who... who are you? And who am <b>I</b>?', ['You are Momo! 😮']);
      await S.tell('gus', 'I had a thing. On my... on my... What is the word? All my words fell out!', ['I find your words! 💪']); S.k.hold(null); W.fades = 7;
      await words(S, W);
      // Blank
      S.quiet(); W.fades = 0; us(); await S.tell('lulu', 'We know who we are! And we have colors again! Thank you! But... who is <b>that</b>?', ['Where? 👀']); S.k.hold(null); b.put(-15, 22.5, 1.9, y); b.fly = false; b.show = 1; b.look = PI / 2; void S.walk(b, [V(-9, 0, 20), V(-3.4, 0, 17.4)], 2.3).catch(() => {});
      await S.film(4.2, (q) => ({ eye: V(-6 + q * 0.6, y + 1.9, 26.5), at: V(b.at.x + 1.2, y + 1.6, b.at.z), fov: 48, wide: 7 })); yell('Hello? Who are you?'); b.look = 0.5; void S.film(999, () => ({ eye: V(1.6, y + 2.3, 23.2), at: V(-0.2, y + 1.55, 16.4), fov: 50, wide: 7 })).catch(() => {}); stand(S, S.mate && side(S) ? 2.6 : 1.6, S.mate && side(S) ? 16.7 : 17.6, -PI / 2, y + 0.1, 0); await S.wait(1.5);
      await S.tell(null, 'It has no eyes. It has no mouth. It says... nothing.', ['Hello? 👋'], '⬜'); b.pose = { waveR: 1 }; await S.wait(1.1); b.pose = {}; b.look = V(momo.at.x, 0, momo.at.z); void S.walk(b, [V(-0.3, 0, 15.6)], 2).catch(() => {}); await S.wait(1.5); b.pose = { point: 1 }; momo.feel('wow', 5); { const s = W.spots.splice(0), P2 = W.P; let t = 0; await S.until((dt) => { t += dt; for (const q of s) P2.paint(q.x, q.z, 3.4 * ss(0, 0.8, t), 0); return t > 0.9; }); } S.puff(V(1, y + 1.4, 14.4), 60); for (const a of [momo, gus, lulu, splat]) a.feel('sad', 30); b.pose = {};
      await S.tell('momo', 'My colors! It touched me and they are <b>gone</b> again!', ['Hey! Stop that! 😤']);
      await S.tell(null, S.mate ? `You and ${S.mate} are still full of color. Everywhere you <b>run</b>, color stays! ${S.math ? 'Color <b>three quarters</b> of the plaza together.' : 'Color the plaza together and fill <b>three</b> of the four boxes.'} Jump into the paint pots!` : S.math ? 'You are still full of color. Everywhere you <b>run</b>, color stays! Color <b>three quarters</b> of the plaza. Jump into the paint pots!' : 'You are still full of color. Everywhere you <b>run</b>, color stays! Color <b>more than half</b> of the plaza. Jump into the paint pots!', ['Run! 🏃'], '🎨'); S.k.hold(null); await together(S, 'run'); stand(S, 5, 18, 0, y + 0.1, 3); b.put(-9, 9, 0, y); b.fly = false; b.show = 1; for (const [a, x, z] of [[splat, -11.5, 22], [momo, -10, 23.2], [gus, 10.5, 22.5], [lulu, 12, 21]] as const) a.put(x, z, undefined, undefined); for (const o of [easel, ...pots]) o.visible = false;
      S.alone = { at: V(0, y, 17), r: 60 }; await colour(S, W); S.alone = null;
      loud(S, 'SO MANY COLORS!'); for (const a of [momo, gus, lulu, splat]) { a.pose = { cheer: 1 }; a.feel('laugh', 6); } S.confetti(V(kid.position.x, y + 3, kid.position.z)); await S.wait(1.6);
      b.put(-1.8, 17.2, 0.35, y); b.fly = false; for (const a of [momo, gus, lulu, splat]) a.pose = {}; stand(S, S.mate && side(S) ? 0.95 : 2.0, S.mate && side(S) ? 16.5 : 17.6, -PI / 2, y + 0.1, 0); P.paint(0, 17, 8); S.k.hold(null); void S.film(999, () => ({ eye: V(1.9, y + 2.3, 23.6), at: V(0.9, y + 1.45, 17), fov: 48, wide: 7 })).catch(() => {});
      if (S.math) { await S.quiz({ pic: '🎨', text: 'You have colored <b>3/4</b> of the plaza. How much is still white?', choices: ['1/4', '1/2', '3/4'], right: 0, hint: 'All of it is four quarters. Three of them have color. How many are left?' }); }
      b.feel('sad', 30); await S.quiz(S.math ? { pic: '⬜', text: 'Blank stops. Its top hangs down, and it looks at all the colors. How does it feel, do you think?', choices: ['It is lonely.', 'It is hungry.', 'It is proud.'], right: 0, hint: 'Look: it stands alone, very small, and everybody is cheering without it.' } : { pic: '⬜', text: 'It stops. It looks at all the colors. Its head hangs down. It is...', choices: ['sad', 'sand', 'said'], right: 0, hint: 'S, a, d. Sad!', mute: true, big: true });
      await together(S, 'sad'); S.k.hold(null); void S.film(999, () => ({ eye: V(1.9, y + 2.3, 23.6), at: V(0.9, y + 1.45, 17), fov: 48, wide: 7 })).catch(() => {}); yell('Wait... do not be sad!'); await S.wait(1.5); await breathe(S, W); kid.act = { emo: 'wow' }; await S.wait(0.7); yell('My colors! Now I am white, too!'); await S.wait(2.4);
      // it folds itself into a plane
      b.pose = { curl: 2.4 }; b.spin = 20; await S.wait(0.8); b.show = 0; b.spin = 0; S.puff(V(b.at.x, y + 1.6, b.at.z), 50); const pl = S.mesh(paperPlane(), b.at.x, y + 1.6, b.at.z); pl.rotation.order = 'YXZ'; let ft = 0; void say('Swish!', BLANK); S.k.hold(null); const off = S.every((dt) => { ft += dt; const a = ft * 1.5, r = Math.min(9, ft * 5), x = Math.sin(a) * r, z = 17 + r - Math.cos(a) * r * 0.4 - r * 0.6; const nx = ft < 4 ? x : x + (ft - 4) * 22, nz = ft < 4 ? z : z + (ft - 4) * 26, ny = y + 1.6 + ft * 1.9; pl.rotation.y = Math.atan2(nx - pl.position.x, nz - pl.position.z); pl.rotation.x = -0.25; pl.rotation.z = Math.sin(ft * 2) * 0.35; pl.position.set(nx, ny, nz); });
      await S.film(5.2, () => ({ eye: V(4, y + 2.2, 25.5), at: V(pl.position.x * 0.8, pl.position.y * 0.85 + 0.6, pl.position.z), fov: 56, wide: 6 })); off(); S.drop(pl); pl.visible = false;
      // the three first colours
      const boo = S.bring('boo', -0.6, 16.4, undefined, y + 0.5); boo.look = 0.5; splat.put(-2.8, 15.6, 0.4); for (const a of [momo, gus, lulu]) a.look = 'kid'; kid.act = null; void S.film(999, () => ({ eye: V(1.9, y + 2.3, 23.0), at: V(0.7, y + 1.4, 16.4), fov: 48, wide: 7 })).catch(() => {});
      await S.tell('boo', 'Hello! Did something happen? I look like always.', ['Boo! EVERYTHING is white! 😱']); boo.feel('wow', 5); await S.tell('boo', 'Oh! I thought you all dressed up as me! How nice, I thought.', ['What do we do now? 😟']);
      await S.tell('splat', 'All the colors of the world are made of only <b>three</b>: <b>red, yellow and blue</b>. With those three I can mix all the others!', ['Where are they? 🔍']);
      await S.tell('boo', 'They ran away when the white came. Each of them hides where it feels at home. I will tell you a riddle!', ['I love riddles! 🧩']);
      await S.quiz({ who: 'boo', text: S.math ? 'The first one is <b>hot</b>. It likes fire, and somebody who roars very loud. The ground there spits lava. Where is <b>Red</b>?' : '<b>Red</b> is hot. It likes fire. It likes a very loud ROAR! Where is Red?', choices: ['Dinosaur Island 🦖', 'The ski hill ⛷️', 'The library 📚'], right: 0, hint: 'Hot, with fire and a loud roar. Who roars the loudest of all?' });
      await S.tell('boo', 'Go to the King! And be careful. When the words fell out, he forgot that he is a king. He thinks he is... well. You will see.', ['He is WHAT? 😂']); boo.show = 0; S.k.hold(null);
    },
    partRed,
    partYellow,
    partBlue,
    intoNothing,
    aFace,
  ],
};
