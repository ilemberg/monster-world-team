// Mission 10: Where is Boo? The helper ghost is gone, because he thinks he is a bad ghost who can not
// scare anybody. Grumbo comes out of the silly jail to help instead (he can not), and a green lamp shows
// what ghosts write. 1: the city at night, invisible ink, the flying bed. 2: ghosts in the Fun Park, the
// cup game and Boo's story in the right order. 3: the ghost school. 4: the ghost train. 5: the shadow
// tower. 6: the park in the dark, and why the world needs a ghost who helps. Logan: riddles about numbers,
// clock words, true and false sums, fractions on a line, all the ways to make a number, solids and their
// shadows, the shortest way. Caleb: opposites, first, next, then, last, sentences that are true, louder
// and loudest, rhymes, words made of shadows, words that show the way.
import * as THREE from 'three';
import { say } from '../../audio/voice';
import { Mold, pick, PI, shuffle, V, type Stage } from '../tales/stage';
import { loud } from './babytalk';
import { oneOf, stand, together } from './both';
import { bedRide, flit, fright, greenLamp, grumbo, ink, mix, ss, theBed, yell, type Lie } from './ghostkit';
import { story } from './m10b';
import { school } from './m10c';
import { train } from './m10d';
import { tower } from './m10e';
import { lights } from './m10f';
import { makeNight } from './props';
import type { Mission } from './saga';

const LETTER = V(2.5, 0, -15.6), JAIL = V(-22, 0, -22), DOOR = V(-19.2, 0, -19.2);
/** where the bed lands in the Fun Park */ export const PARK = V(-1750, 0, -231);
const BOO = { who: 'boo' };

/** `right` and five wrong ones, each with a reason why it is wrong */
interface Riddle { html: string; speak: string; right: string; wrong: [string, string][] }
function riddles(): Riddle[] {
  const T = pick([60, 70, 80]), a = T + pick([-4, -2, 2, 4]), odd = [T - 3, T + 1, T + 3].filter((n) => n !== a), w1: [string, string][] = [...odd.slice(0, 2).map((n) => [String(n), `${n} is odd. You can not share it in two equal parts.`] as [string, string]), [String(T + 6), `${T + 6} rounds up to ${T + 10}.`], [String(T - 6), `${T - 6} rounds down to ${T - 10}.`], [String(T - 30), `${T - 30} is not bigger than 50.`]];
  const H = pick([400, 600, 700]), b = H - pick([45, 35, 25]), w2: [string, string][] = [[String(b + 50 + (b + 50 <= H ? 50 : 0)), `That one is bigger than ${H}.`], [String(H - 65), `${H - 65} rounds down to ${H - 100}.`], [String(b + 3), `${b + 3} does not end with a 5.`], [String(H + 145), `${H + 145} is bigger than ${H}.`], [String(b - 1), `${b - 1} does not end with a 5.`]];
  const [t, c, end, lo] = pick([[7, 56, 6, 40], [8, 48, 8, 20], [6, 54, 4, 30], [9, 63, 3, 30], [7, 42, 2, 20]] as const), w3: [string, string][] = ([[String(c + 10), `${c + 10} is not in the ${t} times table.`], [String(c - 10), `${c - 10} is not in the ${t} times table.`], [String(c + t), `${c + t} is in the ${t} times table, but it does not end with a ${end}.`], [String(c - t), `${c - t} is in the ${t} times table, but it does not end with a ${end}.`], [String(c + 1), `${c + 1} is not in the ${t} times table.`]]);
  return [{ html: `I am <b>even</b>. I am <b>bigger than 50</b>. I round to <b>${T}</b>.`, speak: `I am even. I am bigger than 50. I round to ${T}. Which number am I?`, right: String(a), wrong: w1 },
    { html: `I round to <b>${H}</b>. But I am <b>less than ${H}</b>. I end with a <b>5</b>.`, speak: `To the nearest hundred, I round to ${H}. But I am less than ${H}. And I end with a 5. Which number am I?`, right: String(b), wrong: w2 },
    { html: `I am in the <b>${t} times table</b>. I am <b>bigger than ${lo}</b>. I end with a <b>${end}</b>.`, speak: `I am in the ${t} times table. I am bigger than ${lo}. And I end with a ${end}. Which number am I?`, right: String(c), wrong: w3 }];
}
const OPP: [string, string, string[]][] = [['big', 'small', ['tall', 'red', 'happy', 'fast', 'soft']], ['hot', 'cold', ['warm', 'wet', 'old', 'loud', 'good']], ['up', 'down', ['in', 'under', 'left', 'top', 'far']], ['day', 'night', ['sun', 'light', 'week', 'noon', 'bright']], ['happy', 'sad', ['glad', 'mad', 'sand', 'good', 'said']], ['fast', 'slow', ['run', 'snow', 'last', 'low', 'quick']], ['full', 'empty', ['fill', 'half', 'many', 'fall', 'open']], ['wet', 'dry', ['rain', 'day', 'cry', 'web', 'drip']]];
const words = (): Riddle[] => shuffle(OPP).slice(0, 3).map(([w, o, l]) => ({ html: `I am the opposite of <b style="color:#e8590c">${w}</b>!`, speak: `I am the opposite of ${w}! Which word am I?`, right: o, wrong: l.map((x) => [x, `This says ${x}. The opposite of ${w} is something else!`]) }));

/** a ghost who was sitting there all the time, and nobody saw it */
export async function appear(S: Stage, who: string, p: THREE.Vector3) { const a = S.bring(who, p.x, p.z); a.pose = { fade: 1 }; let t = 0; S.puff(V(p.x, p.y + 1, p.z), 24, [0x9dffcb, 0xffffff]); await S.until((dt) => { t = Math.min(1, t + dt * 1.6); a.pose.fade = 1 - t; a.pose.spin = (1 - t) * 6; return t === 1; }); return a; }
export async function vanish(S: Stage, who: string, up = 9) { const a = S.a(who), y0 = a.at.y; a.fly = true; let t = 0; await S.until((dt) => { t = Math.min(1, t + dt / 1.5); a.at.y = y0 + t * t * up; a.pose = { ...a.pose, spin: t * 12, fade: ss(0.5, 1, t) }; if (Math.random() < dt * 40) S.sparkle(V(a.at.x, a.at.y + 0.6, a.at.z), 2, [0x9dffcb, 0xffffff], 1); return t === 1; }); a.show = 0; a.fly = false; a.pose = {}; }

export const M10: Mission = {
  tv: ['BOO IS GONE!', '👻❓', 'Have you seen this ghost?'], news: 'Boo the helper ghost did not come to work today! Nobody shows the way. Monsters walk in circles! There is only a letter, floating by the fountain.', go: 'I will find Boo! 👻',
  win: 'You read invisible ink, flew on a bed, went to ghost school, rode the ghost train, and showed Boo that a friend who helps is worth more than a hundred who scare!',
  calm: (M) => { M.T.noBoo(false); M.T.jail(false, 0); M.T.light(null); M.T.dark(0); M.T.power(1); M.T.park(1); M.away = false; M.T.indoors(false); M.veil = null; const k = M.k.player; if (k.position.y > 200) { k.carry = k.seat = null; k.teleport(PARK.x, 0.2, PARK.z, 0); } },
  acts: [
    async (S, M) => {
      M.T.noBoo(true); M.T.jail(true, 0); void makeNight(S).catch(() => {}); const kid = S.k.player, g0 = S.a('grumbo'); g0.base = g0.scale = 0.78; g0.range = 260; g0.put(JAIL.x, JAIL.z, 0.78, 0.3); g0.show = 1; g0.pose = { waveR: 0 };
      // the letter
      const y = S.k.ground(LETTER.x, LETTER.z), paper = S.mesh(new Mold().box(0.95, 1.25, 0.03, 0xe9e2c8, 0, 0, 0, { g: 0.35 }).box(0.62, 0.05, 0.04, 0x7a6bc4, 0, 0.36, 0, { g: 0.2 }).box(0.7, 0.05, 0.04, 0x7a6bc4, 0, 0.2, 0, { g: 0.2 }).box(0.55, 0.05, 0.04, 0x7a6bc4, -0.06, 0.04, 0, { g: 0.2 }).ball(0.11, 0x7ccdf5, 0.2, -0.3, 0.01, { sz: 0.2, sy: 1.35, g: 0.6 }).ball(0.07, 0x7ccdf5, 0.02, -0.4, 0.01, { sz: 0.2, sy: 1.35, g: 0.6 }), LETTER.x, y + 1.7, LETTER.z); let bob = 0; const fl = S.every((dt) => { bob += dt; paper.position.y = y + 1.7 + Math.sin(bob * 1.8) * 0.16; paper.rotation.set(Math.sin(bob * 1.3) * 0.12, bob * 0.7, Math.sin(bob * 1.1) * 0.14); if (Math.random() < dt * 5) S.sparkle(paper.position, 1, [0xd8c8ff, 0xffffff], 0.8); });
      S.aim('A letter floats in the air. Go and read it!', '💌', V(LETTER.x, y, LETTER.z), 'Follow the arrows to the shining paper near the town TV.'); await S.press(V(LETTER.x, y, LETTER.z), 'Read the letter', { tall: 3.2, arrow: 3.4 }); S.quiet(); const L1 = 'Dear friend. I am a bad ghost. I can not scare anybody. Not even a chicken. So I am going away. Please drink enough water. Your Boo.'; void say(L1, BOO);
      await S.tell(null, 'Dear friend,<br>I am a <b>bad ghost</b>. I can not scare anybody. Not even a chicken.<br>So I am going away.<br><small>Please drink enough water.</small><br>Your <b>Boo</b> 💧', ['Oh no! Poor Boo! 🥺'], '💌', ''); fl(); S.puff(paper.position, 30, [0xd8c8ff, 0xffffff]); paper.visible = false; yell('We have to find him!'); await S.wait(1.6);
      // Grumbo
      void say('Psst! Hey! You there! Over here!', { who: 'grumbo' }); S.k.ui.toast('Grumbo: Psst! Hey! You there! Over here!', 3); g0.pose = { waveR: 1 }; S.aim('Somebody calls from the silly jail!', '🤫', DOOR.clone(), 'Follow the arrows to the pink and yellow jail on the plaza.'); await S.press(DOOR.clone(), 'Talk to Grumbo', { reach: 3.4 }); S.quiet(); g0.pose = {};
      void S.film(999, (t) => ({ eye: V(-12.5 + Math.sin(t * 0.2) * 0.2, 2.4, -19.5), at: V(-20.6, 1.6, -21), fov: 52, wide: 7 })).catch(() => {}); stand(S, -16.9, -20.0, -2.0, 0.15);
      await S.tell('grumbo', 'Boo is gone? <b>My</b> Boo? Every evening he waved at me and asked: Are you okay? Nobody ever asks me that!', ['We will find him! 💪']);
      await S.tell('grumbo', 'But who shows you the way now? I know! <b>ME!</b> I am a GREAT helper! Wait, I am coming out.', ['But you are in jail! 😮']); let k = 0; g0.pose = { cheer: 0.6 }; await S.until((dt) => { k = Math.min(1, k + dt * 0.9); M.T.jail(true, k + Math.sin(k * PI) * 0.15); return k === 1; }); delete g0.pose.cheer; S.k.cam.kick(0.05, 0.3); loud(S, 'BOINGGG!');
      void S.walk(g0, [V(-18.9, 0, -21.6)], 2.4).catch(() => {}); await S.tell('grumbo', 'Oh, these? They are made of <b>rubber</b>. I only stay because I like the polka dots.', ['You could get out ALL the time?! 🤯']);
      await S.tell('grumbo', 'Look what Boo forgot here: a <b>ghost lamp</b>! It is dark and green and spooky, and I am NOT scared of it. Here. YOU carry it. Quick! Take it away!', ['I will take it 🏮']); S.k.hold(null); const G = grumbo(S, M), L = greenLamp(S, M, V(-19.6, 1.8, -19.2)); S.sparkle(V(-19, 1.8, -19), 50, [0x7dffb0, 0xffffff]);
      await S.say('grumbo', 'Ghosts write with invisible ink. Only the green light shows it. Good that you have me!');
      // three times: a riddle on the plaza
      const R = S.math ? riddles() : words(), who = ['eek', 'woo', 'moo'], here = V(0, 0, 0);
      for (let i = 0; i < 3; i++) {
        const r = R[i], all = shuffle([{ t: r.right, why: '' }, ...r.wrong.slice(0, 5).map(([t, why]) => ({ t, why }))]), at: THREE.Vector3[] = []; for (const _ of all) at.push(S.spot(here, 8, 16.5, [...at, V(-10, 0, 16)], 7)); const l = ink(S, L, all.map((q, n) => ({ p: at[n], text: q.t }))), right = all.findIndex((q) => q.t === r.right); let first = true;
        S.aim(i ? 'Find the next secret message!' : 'Find the secret message with the ghost lamp!', '🏮', null, 'Something glitters green on the ground. Walk there, and the lamp will show what it says.'); S.show(`👻 ${r.html}`); void say(S.aloud(r.speak, all.map((q) => q.t))); if (!i) { await S.wait(4.5); void say('It glitters green on the ground! Take the lamp there.'); }
        for (;;) { const c = await S.choose(l.map((q) => ({ p: q.p, verb: 'This one!', reach: 2.5, arrow: 0, tall: 2.2 })), right); if (c === right) break; first = false; void say(all[c].why); S.k.ui.toast(all[c].why, 3.4); l[c].gone = true; S.puff(l[c].p, 20, [0x7dffb0, 0xffffff]); await S.wait(2.6); l[c].gone = false; }
        S.score(first, S.math && i < 2 ? 'n:round' : ''); S.quiet(); S.show(null); l.forEach((q, n) => { q.gone = n !== right; q.show = n === right; }); S.sparkle(V(l[right].p.x, l[right].p.y + 1, l[right].p.z), 40, [0x7dffb0, 0xffffff, 0xffe14d]); void say(`${r.right}! ${pick(['Yes!', 'That is it!', 'Right!'])}`); await S.wait(1.4); l[right].gone = true;
        // two lamps show more: whoever is done first goes and helps
        if (S.mate) { const P = S.pair!, n = S.mate, b = P.friend; if (b && !P.marked(`=ink${i}`)) S.aim(`Help ${n}! Two lamps show more!`, '🏮', P.where(b.f), `Take your lamp to ${n}. In its light ${n} can read the secret words, too.`); }
        const two = await together(S, `ink${i}`, 22, 100, (n) => `🏮 ${n} is still searching. Bring your lamp!`); S.quiet();
        const p = two ? oneOf(S, `ghost${i}`, at) : l[right].p, f = two ? Math.atan2(-p.x, -p.z) : Math.atan2(S.kid.x - p.x, S.kid.z - p.z); if (two) stand(S, p.x + Math.sin(f) * 2.4, p.z + Math.cos(f) * 2.4, f + PI, undefined, 1.7); const sp = V(p.x - Math.sin(f) * 0.8, p.y, p.z - Math.cos(f) * 0.8); void S.film(999, () => ({ eye: V(p.x + Math.sin(f + 0.75) * 6.2, p.y + 2.5, p.z + Math.cos(f + 0.75) * 6.2), at: V(p.x + Math.sin(f) * 0.6, p.y + 1.1, p.z + Math.cos(f) * 0.6), fov: 52, wide: 5 })).catch(() => {}); const a = await appear(S, who[i], sp);
        if (i === 0) { fright(S); void say('AAAH! A GHOST!', { who: 'grumbo' }); loud(S, 'AAAH! A GHOST!'); await S.wait(1.5); a.pose = { scare: 1 }; void say('EEEK! A MONSTER!', a.voice); await S.wait(1.4); a.pose = {}; await S.tell('eek', 'You can <b>see</b> me? Oh! The green lamp! I am Eek. I am hiding. I hide every night. I am very good at it.', ['Have you seen Boo?']); await S.tell('eek', 'He flew away. He was so sad! Drip, drip, drip. His tears are all over the plaza. Look for the next message!', ['Thank you, Eek! 👋']); }
        else if (i === 1) { await S.tell('woo', 'Good evening. My name is Woo. <b>Wooo!</b> Were you frightened? No? What a pity. I practice every day in front of a mirror.', ['A little bit 😄']); fright(S, 1.1); await S.tell('woo', 'Boo said: "Nobody is ever afraid of me. I am not a real ghost." And then he folded his sheet and went to look for his bed.', ['His bed? 🛏️']); }
        else { a.pose = { scare: 1 }; void say('MOOOOO!', a.voice); loud(S, 'MOOOOO!'); await S.wait(1.6); a.pose = {}; await S.tell('moo', 'I am a <b>terrible ghost</b>! Fear me!', ['You said MOO, not BOO 🐮']); await S.tell('moo', 'Did I? Oh no. Not again. I always forget the other word.', ['Where is Boo, please?']); await S.tell('moo', 'He is where the ghosts go at night: in the <b>Fun Park</b>! At night all the rides are free for ghosts. Take his <b>flying bed</b>! It knows the way.', ['A FLYING BED?! 🤩']); }
        S.k.hold(null); await vanish(S, who[i]);
      }
      // the bed
      const B = S.spot(here, 9, 14, [V(-10, 0, 16)], 6), bed = theBed(S, V(B.x, 0.1, B.z), PI / 2); S.puff(V(B.x, 1, B.z), 60, [0x9dffcb, 0xd8c8ff, 0xffffff]); S.sparkle(V(B.x, 2, B.z), 60, [0x9dffcb, 0xffffff, 0xffe14d], 6); let h = 0; const hv = S.every((dt) => { h += dt; bed.position.y = 0.35 + Math.sin(h * 1.7) * 0.18; bed.rotation.z = Math.sin(h * 1.2) * 0.04; });
      S.aim('Climb into the flying bed!', '🛏️', V(B.x, 0, B.z), 'Follow the arrows to the bed that floats on the plaza.'); await S.press(V(B.x, 0, B.z), 'Climb into bed', { reach: 3.8, arrow: 4.2, tall: 3.4 }); S.quiet(); await together(S, 'bed', 16, 60, (n) => `🛏️ Wait for ${n}!`); hv(); L.on = false; void G;
      await S.say('grumbo', 'A blanket! I am not scared of flying. I just like blankets. Over my head.'); void say('To the Fun Park, please! And good night!', { who: 'kid' });
      await fly(S, M, bed, B);
    },
    story,
    school,
    train,
    tower,
    lights,
  ],
};

/** From the plaza over the roofs and the clouds to the Fun Park, which is full of ghosts tonight. */
async function fly(S: Stage, M: Parameters<Mission['acts'][0]>[1], bed: THREE.Group, B: THREE.Vector3) {
  let far = false; const CUT = 9.4, END = 17.5, sq = (t: number) => t * t;
  const way = (t: number, o: Lie) => {
    if (t < CUT) { const a = -1.2 + t * 0.62, r = 15 * ss(0.5, 3, t), up = 0.4 + 74 * ss(0.4, CUT, t); o.p.set(B.x + (Math.cos(a) - Math.cos(-1.2)) * r, up, B.z + (Math.sin(a) - Math.sin(-1.2)) * r - 0); o.yaw = PI / 2 - (t < 1 ? 0 : 0) - ss(0.6, 3, t) * (PI / 2) - (t - 1) * 0.62 * ss(0.6, 3, t); o.pitch = -0.28 * ss(0.4, 1.5, t); o.roll = 0.22 * ss(0.8, 2, t) + Math.sin(t * 2.6) * 0.03; return; }
    const u = Math.min(1, (t - CUT) / (END - CUT)), e = 1 - sq(1 - u); o.p.set(mix(-1560, PARK.x, e) + Math.sin(u * PI) * -26, mix(74, 0.4, ss(0, 1, u)), mix(-120, PARK.z, e) + Math.sin(u * PI) * 34); const x1 = mix(-1560, PARK.x, Math.min(1, e + 0.02)) + Math.sin(Math.min(1, u + 0.01) * PI) * -26, z1 = mix(-120, PARK.z, Math.min(1, e + 0.02)) + Math.sin(Math.min(1, u + 0.01) * PI) * 34; if (u < 0.93) o.yaw = Math.atan2(x1 - o.p.x, z1 - o.p.z); o.pitch = 0.2 * ss(0, 0.2, u) * ss(1, 0.85, u); o.roll = Math.sin(t * 2.6) * 0.05;
  };
  const ride = flit(S, 42, (i, t, o) => ghostsOfThePark(i, t, o)); for (const m of ride) m.visible = false; let said = 0;
  await bedRide(S, bed, END, way, (t, o) => {
    if (t < 3.6) return { eye: V(B.x + 9, 3.2, B.z + 13), at: V(o.p.x, o.p.y + 1, o.p.z), fov: 56 };
    if (t < CUT) { const a = o.yaw + 2.55 - (t - 3.6) * 0.09; return { eye: V(o.p.x + Math.sin(a) * -5.2, o.p.y + 2.9, o.p.z + Math.cos(a) * -5.2), at: V(o.p.x, o.p.y + 1.6, o.p.z), fov: 58 }; }
    const a = o.yaw + PI + 0.35 - (t - CUT) * 0.04; return { eye: V(o.p.x + Math.sin(a) * 9.5, o.p.y + 5.2, o.p.z + Math.cos(a) * 9.5), at: V(o.p.x + Math.sin(o.yaw) * 5, o.p.y - 0.5, o.p.z + Math.cos(o.yaw) * 5), fov: 62 };
  }, (t) => { if (t > CUT - 0.5 && !far) { far = true; M.T.fade(true); void S.wait(1.3).then(() => { M.T.fade(false); for (const m of ride) m.visible = true; }, () => M.T.fade(false)); } if (t > 1.2 && said === 0) { said = 1; loud(S, 'WHOOOSH!'); void say('Wheee! We are flying!', { who: 'kid' }); } if (t > 5 && said === 1) { said = 2; const l = 'Are we there yet? Do not tell me how high we are!'; void say(l, { who: 'grumbo' }); S.k.ui.toast(`Grumbo: ${l}`, 3.4); } if (t > 12 && said === 2) { said = 3; void say('Wow! Look at all the ghosts!', { who: 'kid' }); } });
  kidOut(S);
}
const kidOut = (S: Stage) => { const y = S.k.ground(PARK.x + 3, PARK.z); S.k.player.teleport(PARK.x + 3, y + 0.1, PARK.z + 1.5, PI / 2); };

/** All the ghosts of the city are in the park tonight: round the big wheel, over the carousel and in long rows through the air. */
export function ghostsOfThePark(i: number, t: number, o: { x: number; y: number; z: number; yaw: number; tilt: number; roll: number; s: number }) {
  if (i < 14) { const a = (i / 14) * PI * 2 + t * 0.16, r = 37; o.x = -1880; o.y = 40 + Math.sin(a) * r; o.z = -290 + Math.cos(a) * r; o.yaw = PI / 2; o.roll = Math.sin(t * 2 + i) * 0.25; o.s = 1.9; return; }
  if (i < 26) { const a = ((i - 14) / 12) * PI * 2 - t * 0.42; o.x = -1760 + Math.sin(a) * 17; o.y = 6.2 + Math.sin(t * 2 + i * 1.7) * 1.1; o.z = -290 + Math.cos(a) * 17; o.yaw = a - PI / 2; o.tilt = 0.4; o.s = 1.15; return; }
  const k = i - 26, a = t * 0.17 - k * 0.062; o.x = -1745 + Math.sin(a) * 62; o.y = 15 + Math.sin(a * 3) * 7; o.z = -262 + Math.sin(a * 2) * 38; const b = a + 0.02; o.yaw = Math.atan2(Math.sin(b) * 62 - Math.sin(a) * 62, Math.sin(b * 2) * 38 - Math.sin(a * 2) * 38); o.tilt = 0.5; o.s = 1.2 + (k === 0 ? 0.5 : 0);
}
