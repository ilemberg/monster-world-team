// Mission 9, THE PLUG OF THE SEA. One morning the sea runs out like a bathtub. The child builds pools
// for the stranded fish, rides on Grandma Shell the island over the dry bottom of the sea, slides down
// a whirlpool and finds Gurgle, a lonely monster who keeps every lost thing of the world. The five
// giants of the sea put the plug back in, and the sea comes home with one very big wave. New to learn:
// area and perimeter, numbers shared into equal steps (Logan); words with sh, ch and th (Caleb).
import * as THREE from 'three';
import { monsterVoice, say } from '../../audio/voice';
import { int, Mold, pick, PI, shuffle, TAU, V, type Stage, wordIds } from '../tales/stage';
import { loud, yell } from './babytalk';
import { makeNight } from './props';
import { bank, bsay, btell, dry, F, LOW, mix, on, pool, school, ss, tideTo, wavy } from './seabed';
import { walk } from './m09b';
import { whirl } from './m09c';
import { cellar } from './m09d';
import { plugging } from './m09e';
import { homeward } from './m09f';
import type { Mission, Saga } from './saga';

/** the end of the dock, where the captain looks out */ const DOCK = V(40, 0.55, 553);
/** the captain hops along beside the child */
export function captain(S: Stage) { const a = S.a('barnacle'), p = S.kid; if (!a.show || Math.hypot(a.at.x - p.x, a.at.z - p.z) > 30) { a.put(p.x + 1.8, p.z - 1); a.far = true; } a.show = 1; a.chain = null; a.side = 1.8; a.pose = { free: true }; return a; }

// ---------- 1: the things of the three crabs (Caleb) ----------
export type Toy = [word: string, gap: string, make: (q: Mold) => void];
export const TOYS: Toy[][] = [
  [['shell', '__ell', (q) => { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.32; q.ball(0.16, i % 2 ? 0xffb0c8 : 0xff8fb0, Math.sin(a) * 0.45, 0.2 + Math.cos(a) * 0.5, 0, { sy: 2.6, sz: 0.7, rz: -a, seg: 10 }); } q.ball(0.2, 0xff8fb0, 0, 0.14, 0, { sx: 1.4, seg: 10 }); }], ['shoe', '__oe', (q) => { q.ball(0.34, 0xe8344a, 0, 0.22, 0.24, { sy: 0.62, sz: 1.3, seg: 16 }).cyl(0.27, 0.32, 0.5, 0xe8344a, 0, 0.42, -0.24, { seg: 16 }).tor(0.26, 0.06, 0xf2f2ee, 0, 0.68, -0.24, { rx: PI / 2, n: 20 }).box(0.6, 0.1, 1.16, 0xf2f2ee, 0, 0.05, 0.06); for (let i = 0; i < 3; i++) q.box(0.34, 0.05, 0.05, 0xf2f2ee, 0, 0.42 - i * 0.05, 0.12 + i * 0.14, { rz: i % 2 ? 0.3 : -0.3 }); }], ['ship', '__ip', (q) => { q.slab([[-0.7, 0.35], [0.7, 0.35], [0.45, 0], [-0.45, 0]], 0.5, 0x3d8bff, 0, 0.1, 0, { bevel: 0.05 }).box(1.3, 0.07, 0.52, 0xf2e2b8, 0, 0.47, 0).cyl(0.04, 0.04, 1.1, 0x8a5a36, 0, 1.0, 0, { seg: 8 }).slab([[0.06, 0], [0.62, 0], [0.06, 0.85]], 0.04, 0xf4f2ea, 0, 0.58, 0).slab([[-0.06, 0.1], [-0.45, 0.1], [-0.06, 0.7]], 0.04, 0xff5a6e, 0, 0.58, 0); }]],
  [['chair', '__air', (q) => { q.box(0.7, 0.1, 0.66, 0xffb02e, 0, 0.52, 0).box(0.7, 0.75, 0.1, 0xffb02e, 0, 0.92, -0.3); for (const x of [-0.28, 0.28]) for (const z of [-0.27, 0.27]) q.cyl(0.05, 0.05, 0.5, 0xb8742e, x, 0.26, z, { seg: 8 }); q.ball(0.1, 0xff5a6e, 0, 1.0, -0.22, { sz: 0.4, seg: 10 }); }], ['cheese', '__eese', (q) => { q.slab([[-0.6, 0], [0.6, 0], [-0.6, 0.72]], 0.55, 0xffd23f, 0, 0.05, 0, { bevel: 0.05 }); for (const [x, y, z] of [[-0.35, 0.3, 0.3], [0.0, 0.18, 0.3], [-0.42, 0.55, 0.28], [-0.2, 0.2, -0.3]]) q.ball(0.1, 0xd99a1c, x, y, z, { sz: 0.35, seg: 9 }); }], ['cherry', '__erry', (q) => { for (const s of [-1, 1]) q.ball(0.28, 0xe0203c, s * 0.3, 0.3, 0, { seg: 18, g: 0.1 }).tube([[s * 0.3, 0.5, 0], [s * 0.2, 0.85, 0], [0.05, 1.15, 0]], 0.035, 0x4a8a2a, { n: 10, seg: 6 }); q.ball(0.2, 0x5fc04a, 0.24, 1.17, 0, { sx: 1.5, sy: 0.3, seg: 10 }); }]],
  [['three', '__ree', (q) => { q.tube([[-0.3, 1.12, 0], [0.05, 1.22, 0], [0.3, 0.98, 0], [0.12, 0.74, 0], [-0.05, 0.7, 0], [0.16, 0.66, 0], [0.36, 0.4, 0], [0.05, 0.12, 0], [-0.32, 0.24, 0]], 0.12, 0x8a5cf0, { n: 40, seg: 10 }); }], ['tooth', 'too__', (q) => { q.ball(0.4, 0xd8dad4, 0, 0.72, 0, { sy: 0.8, sz: 0.8, seg: 18 }); for (const s of [-1, 1]) q.cone(0.19, 0.6, 0xd8dad4, s * 0.19, 0.28, 0, { rx: PI, seg: 12 }).ball(0.05, 0x1b1430, s * 0.13, 0.76, 0.3, { seg: 8 }); q.tor(0.1, 0.022, 0x7a1030, 0, 0.66, 0.31, { arc: PI, rz: PI, n: 10 }); }], ['bath', 'ba__', (q) => { q.ball(0.62, 0x5cc8ff, 0, 0.36, 0, { sy: 0.55, sz: 0.66, seg: 20 }).tor(0.6, 0.07, 0xf2f2ee, 0, 0.56, 0, { rx: PI / 2, sy: 0.68, n: 30 }).ball(0.56, 0xd8e8f0, 0, 0.54, 0, { sy: 0.2, sz: 0.6, seg: 16 }); for (let i = 0; i < 6; i++) q.ball(0.13, 0xe2eef6, Math.sin(i * 2.4) * 0.35, 0.66, Math.cos(i * 2.4) * 0.2, { seg: 9 }); for (const x of [-0.35, 0.35]) q.ball(0.09, 0xffd23f, x, 0.06, 0.2, { seg: 8 }).ball(0.09, 0xffd23f, x, 0.06, -0.2, { seg: 8 }); }]],
];
const SOUND = ['sh', 'ch', 'th'] as const, CRAB = [['Shelly', 0xff6a5a, 1.7], ['Charlie', 0x4aa8ff, 0.7], ['Theo', 0xffb02e, 1.2]] as const;
/** a crab with eyes on sticks */
export const crab = (c: number) => { const q = new Mold(); q.ball(0.6, c, 0, 0.55, 0, { sy: 0.66, sz: 0.8, seg: 20 }).ball(0.46, 0xffd9b8, 0, 0.42, 0.18, { sy: 0.5, sz: 0.75, seg: 14 }); for (const s of [-1, 1]) { q.cyl(0.05, 0.05, 0.42, c, s * 0.2, 1.02, 0.12, { seg: 8 }).ball(0.16, 0xffffff, s * 0.2, 1.26, 0.14, { seg: 12 }).ball(0.08, 0x15102a, s * 0.19, 1.27, 0.27, { seg: 9 }).ball(0.09, 0xff9ab8, s * 0.32, 0.6, 0.42, { sz: 0.4, seg: 8 }).cyl(0.07, 0.07, 0.4, c, s * 0.68, 0.72, 0.18, { rz: s * -0.9, seg: 8 }).ball(0.24, c, s * 0.92, 0.98, 0.22, { sx: 0.75, seg: 12 }).cone(0.12, 0.34, c, s * 0.84, 1.26, 0.22, { rz: s * 0.35, seg: 8 }).cone(0.12, 0.34, c, s * 1.04, 1.24, 0.22, { rz: s * -0.35, seg: 8 }); for (let i = 0; i < 3; i++) q.cyl(0.045, 0.03, 0.5, c, s * (0.62 + i * 0.03), 0.24, 0.16 - i * 0.24, { rz: s * 0.8, seg: 6 }); } q.tor(0.13, 0.03, 0x7a1030, 0, 0.56, 0.48, { arc: PI, rz: PI, n: 12 }); return q; };
/** Three crabs who only like things with their own sound; the sea has left everything lying about. */
async function crabs(S: Stage, c: THREE.Vector3) {
  const l = CRAB.map(([name, col, pitch], i) => { const x = c.x + (i - 1) * 5.2, z = c.z - 7 - Math.abs(i - 1) * -1.2, y = F(x, z), g = new THREE.Group(); g.position.set(x, y, z); S.group.add(g); S.after(() => g.removeFromParent()); S.mesh(crab(col), 0, 0, 0, 0, g); const q = new Mold(); q.cyl(0.07, 0.07, 2.4, 0x8a5a36, -1.35, 1.2, -0.3, { seg: 8 }).box(1.7, 1.15, 0.12, 0xf4ecd8, -1.35, 2.5, -0.3).box(1.86, 1.3, 0.08, col, -1.35, 2.5, -0.34); S.mesh(q, x, y, z); S.label(SOUND[i], 1.5, 1.05, null, '#23305a', S.group, x - 1.35, y + 2.5, z - 0.21); return { name, g, at: V(x, y, z), v: monsterVoice(31 + i, 0.4 * pitch), joy: 0, home: 0 }; }); let T = 0; S.every((dt) => { T += dt; l.forEach((q, i) => { q.joy = Math.max(0, q.joy - dt); q.g.position.y = q.at.y + Math.abs(Math.sin(T * (q.joy ? 9 : 3) + i)) * (q.joy ? 0.7 : 0.1); q.g.position.x = q.at.x + Math.sin(T * 0.9 + i * 2) * 0.25; q.g.rotation.y = q.joy ? T * 6 : Math.atan2(S.kid.x - q.at.x, S.kid.z - q.at.z); }); });
  const items = shuffle(TOYS.flatMap((t, k) => shuffle(t).slice(0, 2).map((w) => ({ w, k })))).map((q, i) => { const a = (i / 6) * PI * 1.5 - PI * 0.75, p = on(c.x + Math.sin(a) * (9 + (i % 2) * 3.5), c.z + 1 + Math.cos(a) * (8 + (i % 2) * 3.5), 0.02), m = new Mold(); q.w[2](m); const o = S.mesh(m, p.x, p.y, p.z, a); o.scale.setScalar(1.15); return { ...q, o, p, home: false }; });
  void say('Hello! I am Shelly! We only like things with our own sound!', l[0].v); await S.tell(null, '<b>Shelly</b> 🐚 likes <b>sh</b>! &nbsp; <b>Charlie</b> 🧀 likes <b>ch</b>! &nbsp; <b>Theo</b> 🦷 likes <b>th</b>!<br>All their things lie on the sand.', ['I will help you! 🦀'], '🦀', ''); S.aim('Bring everything to the right crab: sh, ch or th!', '🦀', V(c.x, F(c.x, c.z), c.z), 'Pick up a thing, listen to its word, and carry it to the crab with that sound.');
  for (let n = 0; n < items.length; n++) {
    const left = items.filter((q) => !q.home); let got = left[0]; S.show(`🦀 ${'🌟'.repeat(n)}${'⚪'.repeat(6 - n)}`); const i = await S.choose(left.map((q) => ({ p: q.p, verb: 'Pick it up', reach: 2.4, arrow: 2.2, tall: 2 }))); got = left[i]; S.carry(got.o, 0.5); let first = true; void say(`${got.w[0]}!`);
    for (;;) { S.show(`<b>${got.w[1].replace('__', '<span style="color:#e8590c">__</span>')}</b> &nbsp; sh, ch or th?`); const k = await S.choose(l.map((q) => ({ p: q.at, verb: `Give it to ${q.name}`, reach: 2.6, arrow: 3.4, tall: 2.4 })), got.k); if (k === got.k) break; first = false; const t = `${got.w[0]}. ${got.w[0]}. Do you hear ${SOUND[k]} in it? Listen again: ${got.w[0]}!`; void say(t, l[k].v); S.k.ui.toast(`${l[k].name}: Hmm, that is not my sound. Listen again!`, 3); await S.wait(2.6); }
    S.score(first, wordIds(got.w[0])); const q = l[got.k]; S.carry(null); const from = got.o.position.clone(), to = V(q.at.x + 1.1 + q.home * 0.9, q.at.y, q.at.z - 0.6 - q.home * 0.3); q.home++; q.joy = 1.4; got.home = true; let t = 0; const fly = S.every((dt) => { t = Math.min(1, t + dt * 2); got.o.position.lerpVectors(from, to, t); got.o.position.y += Math.sin(t * PI) * 1.4; if (t === 1) fly(); }); S.sparkle(V(q.at.x, q.at.y + 1.4, q.at.z), 24); void say(`${got.w[0]}! ${pick(['My favorite!', 'Yippee!', 'Thank you!'])}`, q.v); S.show(`<b>${got.w[0]}</b> ✅`); await S.wait(1.7);
  }
  S.show(null); for (const q of l) q.joy = 3; S.confetti(V(c.x, F(c.x, c.z) + 2, c.z - 5), 60); void say('Snip snap! Snip snap! You are the best!', l[1].v); await S.wait(2);
}

/** how long the fence round a pool is */ const round = (w: number, h: number) => 2 * (w + h);
const fits = (area: number, rope: number | null, unit: string) => (w: number, h: number) => (w * h !== area ? (w * h < area ? `That is ${w * h}. Too small! ${area} ${unit} need ${area} squares. Make it bigger.` : `That is ${w * h}. Too big! We need exactly ${area} squares.`) : rope != null && round(w, h) !== rope ? `${area} squares, good! But the rope is ${rope} long, and round this pool it is ${w} and ${h} and ${w} and ${h}: ${round(w, h)}. Try another shape!` : null);

export const M09: Mission = {
  tv: ['WHERE IS THE SEA?', '🌊❓', 'Glug... glug... glug...'], news: 'The fish are worried! Since this morning the sea makes a very strange noise. Glug, glug, glug! Just like a bathtub. Captain Barnacle is on the dock and calls for help.', go: 'I will help the sea! 🌊',
  win: 'You saved the fish, rode on an island, slid down a whirlpool, found Gurgle and his lost things, and brought the whole sea back home!', calm: (M) => { { const k = M.k.player, p = k.position; if (p.x < -300 && p.z > 3000) { k.carry = null; k.teleport(41, 1.2, 540, 0); } } M.T.whales.free(); dry(M, false); M.dump.calm(); M.home(); M.away = false; M.veil = null; },
  acts: [
    // ---------- the sea runs away ----------
    async (S, M) => {
      const kid = S.k.player; dry(M, false); M.T.whales.free(); M.dump.g.visible = false; const b = S.bring('barnacle', DOCK.x, DOCK.z, PI); b.pose = { free: true }; void makeNight(S, true).catch(() => {});
      S.aim('Captain Barnacle calls for help at the end of the dock!', '🏴‍☠️', DOCK.clone(), 'Follow the arrows to the beach and walk to the end of the dock.'); await S.press(DOCK.clone(), 'Talk to Captain Barnacle'); S.quiet();
      await S.tell('barnacle', 'Shhh! Be very quiet! Do you hear that? Glug... glug... glug...', ['I hear it! 👂']); const f0 = S.kid.clone(); kid.teleport(43, 0.6, 561, 0); void f0; tideTo(S, M, LOW, 7); S.k.cam.kick(0.12, 7);
      await S.film(8.6, (t) => { const u = ss(0, 8, t); return { eye: V(mix(37, 24, u), mix(3.4, 11, u), mix(549, 541, u)), at: V(mix(52, 74, u), mix(-1, -9, u), mix(590, 640, u)), fov: 62 }; }); kid.act = { emo: 'wow' };
      await S.say('barnacle', 'The sea! THE SEA! Somebody has stolen my sea!'); kid.act = null; yell('It ran out like a bathtub!'); await S.wait(1.6); await S.tell('barnacle', 'Look! All the little fish are lying on the sand. They cannot breathe! Quick, down to them!', ['Let’s jump! 🤸']);
      const G = V(92, 0, 562), y = bank(S, G.x, G.z, 11.5), N = S.math ? pick([8, 10, 12]) : 6, fish = school(S, N, (i) => { const a = -0.4 + i * (PI * 1.5) / N; return V(G.x + Math.sin(a) * 10, y, G.z + Math.cos(a) * 10); });
      S.aim('Jump down to the bottom of the sea!', '🤸', V(49, 0.55, 557), 'Go to the corner of the dock and press the button.'); await S.press(V(48.6, 0.55, 557), 'Jump'); const from = S.kid.clone(); void say('Wheee!', { who: 'kid' }); b.show = 0; await S.fly(2.2, S.arc(from, V(G.x - 9.6, y, G.z - 1), 9), 2); b.show = 1; const cap = captain(S); void cap;
      // the first pool: as many squares as fish
      const g0 = V(G.x - 6, y, G.z - 5); S.aim('Build a pool for the fish!', '🐟', V(G.x, y, G.z), 'Walk over the squares to draw the pool. Then dig!');
      await S.tell('barnacle', S.math ? `Every fish needs <b>1 square</b> of water. There are <b>${N} fish</b>! Walk over the sand, and I will draw your pool.` : `Every fish needs <b>1 square</b> of water. Count the fish! Then walk over the sand and make a pool for them.`, ['I can do that! ⛏️']);
      const p1 = await pool(S, { at: g0, cols: 6, rows: 5, cell: 2, room: 10.8, nums: !S.math, html: S.math ? `🐟 <b>${N} fish</b>. 1 square for every fish!` : `${'🐟'.repeat(N)}<br>1 square for every fish!`, speak: S.math ? `${N} fish. One square for every fish!` : 'One square for every fish. How many squares?', ok: fits(N, null, 'fish') }); await fish.into(p1.c, p1.w / 2 - 0.6, p1.h / 2 - 0.6); S.cheer(2, 5); await S.wait(1);
      if (S.math) { // the second one also has to fit the rope
        const x2 = 82, z2 = 592, y2 = bank(S, x2, z2, 11.5), area = 12, rope = pick([14, 16]), more = school(S, 12, (i) => { const a = i * 0.5; return V(x2 + Math.sin(a) * 9.6, y2, z2 + Math.cos(a) * 9.6); }); S.aim('There are more fish!', '🐟', V(x2, y2, z2), 'Follow the arrows over the sand.'); await S.reach(V(x2, y2, z2), 11); await S.tell('barnacle', `<b>12 fish</b>! And these are naughty, they hop out! We need a <b>rope all the way round</b>. My rope is <b>${rope}</b> long. It must fit exactly!`, ['12 squares, and the rope! 🪢']);
        const p2 = await pool(S, { at: V(x2 - 6, y2, z2 - 5), cols: 6, rows: 5, cell: 2, room: 10.8, html: `🐟 <b>12 squares</b> &nbsp; 🪢 rope round it: <b>${rope}</b>`, speak: `12 squares. And the rope round the pool is ${rope} long.`, ok: fits(area, rope, 'fish') }); await more.into(p2.c, p2.w / 2 - 0.6, p2.h / 2 - 0.6); S.cheer(2, 5); await S.wait(1);
      } else { const c = V(82, F(82, 592), 592); S.aim('Three crabs wave at you!', '🦀', c, 'Follow the arrows over the sand.'); await S.reach(c, 9); await crabs(S, c); }
      // Wavy, the wet noodle
      const w = wavy(S, M), W = V(100, 0, 612), yw = bank(S, W.x, W.z, 11.5); w.lie([[113, 601], [118, 594], [126, 591], [134, 588], [139, 580], [148, 577], [156, 581], [163, 584], [170, 580], [178, 574], [188, 572]], PI + 0.7); w.b.open = 0.12;
      S.aim('Wavy the sea serpent needs help!', '🐉', V(112, F(112, 600), 603), 'Follow the arrows to the biggest noodle in the world.'); await S.press(V(110.6, F(110, 603), 603.6), 'Talk to Wavy', { reach: 6, tall: 5.4, arrow: 5 });
      const noodle = S.film(999, (t) => ({ eye: V(104 + t * 0.5, F(110, 603) + 6.5 + Math.min(5, t * 0.5), 616 - t * 0.2), at: V(126, F(126, 591) + 1, 592), fov: 64, wide: 12 })); void noodle.catch(() => {});
      await btell(S, 'Wavy', '🐉', w.b, 'Bluuuh... Hello, little shrimp with shoes. Without water I am just... a very long noodle.', ['Poor Wavy! 🥺']); const rope = S.math ? pick([20, 22]) : null, A = S.math ? 24 : 12;
      await btell(S, 'Wavy', '🐉', w.b, S.math ? `Please, can you make a pool for me? I need <b>24 squares</b>. And there are <b>${rope}</b> of seaweed rope to go round it.` : 'Please, can you make a pool for me? I am big. I need <b>12 squares</b>!', ['A pool for a giant! 💪']); S.k.hold(null); S.aim('Build a pool for Wavy!', '🐉', V(W.x, yw, W.z), 'Walk over the squares to draw the pool. Then dig!');
      const p3 = await pool(S, { at: V(W.x - (S.math ? 8 : 6), yw, W.z - (S.math ? 6 : 5)), cols: S.math ? 8 : 4, rows: S.math ? 6 : 4, cell: S.math ? 2 : 2.6, room: 10.8, nums: !S.math, html: S.math ? `🐉 <b>24 squares</b> &nbsp; 🪢 round it: <b>${rope}</b>` : '🐉 Wavy needs <b>12</b> squares', speak: S.math ? `24 squares, and ${rope} all the way round.` : 'Wavy needs 12 squares!', ok: fits(A, rope, 'squares') });
      w.b.open = 0; w.b.say('Woohoooo! Water!'); void S.film(4.4, (t) => ({ eye: V(p3.c.x - 15 - t, p3.c.y + 7 + t, p3.c.z - 13), at: V(p3.c.x + 3 - t * 0.6, p3.c.y + 3 + t * 0.5, p3.c.z), fov: 62 })).catch(() => {}); await w.coil(p3.c, p3.w, p3.h, PI + 0.8); S.k.cam.kick(0.2, 0.6); await S.wait(0.8);
      const me = S.kid; const look = () => { const a = Math.atan2(me.x - p3.c.x, me.z - p3.c.z); void a; return { eye: V(p3.c.x - 13, p3.c.y + 6.5, p3.c.z - 16), at: V(p3.c.x - 1.5, p3.c.y + 8, p3.c.z - 1), fov: 58 }; }; void S.film(999, look).catch(() => {});
      await btell(S, 'Wavy', '🐉', w.b, 'Ahhh! Thank you! And listen: <b>I saw who did it!</b> There was a hand. A hand as big as a boat! It pulled something round and <b>golden</b> out of the bottom of the sea. And then... glug, glug, glug!', ['A golden plug! 😮']);
      await btell(S, 'Wavy', '🐉', w.b, 'It was far out, where the sea is deepest. Too far for small feet. Ask <b>Grandma Shell</b>! She is faster than you think.', ['Thank you, Wavy! 👋']); S.k.hold(null); S.score(true); S.cheer(2); await S.say('barnacle', 'Arr! A golden plug! I will come with you, captain!');
    },
    walk,
    whirl,
    cellar,
    plugging,
    homeward,
  ],
};
