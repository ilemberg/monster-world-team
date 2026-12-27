// Mission 11, part 3: the five fastest copies are on Race Island, and they only tell their secret to somebody
// who is faster. One round, with five signs over the road that are little programs: IF this is so, take that
// door, or ELSE take the other one. Logan reads conditions about numbers, Caleb about things in a picture.
import * as THREE from 'three';
import { say } from '../../audio/voice';
import type { RaceStory } from '../isles/race/race';
import { RACERS } from '../isles/race/raceCars';
import { START_AT } from '../isles/race/welcome';
import { pick, PI, shuffle, V, type Stage } from '../tales/stage';
import { alike, Duo, figure, side, stand as put2, together } from './both';
import { Copies } from './copykit';
import { loud } from './babytalk';
import { sit, yell } from './ghostkit';
import { TWO } from './m11';
import type { Act } from './saga';

const DOORS = [290, 646, 1036, 1437, 1842], r = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
type Sign = ReturnType<RaceStory['ask']> & { /** why, for the card of a wrong door */ why: string };
/** the five signs of one race */
export function signs(math: boolean): Sign[] {
  const P = () => shuffle(['⭐', '🌙', '☀️', '❤️', '🍀']).slice(0, 3), line = (w: string, c: string, d: string) => `${w} <b>${c}</b> ➜ ${d}`, make = (picture: string | undefined, prompt: string, l: string[], right: string, sayIt: string, why: string, secs: number): Sign => { const o = shuffle(l); return { prompt, picture, answers: o.map((p) => ({ label: p, pic: p })), right: o.indexOf(right), say: sayIt, why, secs }; };
  if (math) {
    const a = P(), b = P(), c = P(), d = P(), e = P(), n1 = r(12, 98), n2 = pick([r(52, 98), r(23, 48), r(3, 18)]), n3 = pick([r(6, 48) * 2, r(26, 48) * 2 + 1, r(3, 23) * 2 + 1]), x = r(4, 9), y = r(4, 9), z = x * y, near = pick([-4, -2, 3, 5]), n5 = pick([r(2, 14) * 2, r(16, 48) * 2, r(5, 48) * 2 + 1]), even = (n: number) => n % 2 === 0;
    return [
      make(undefined, `Your number: <b>${n1}</b><br>${line('IF', 'it is even', a[0])}<br>${line('ELSE', '', a[1])}`, a, even(n1) ? a[0] : a[1], `Your number is ${n1}. Is it even?`, `${n1} is ${even(n1) ? 'even, so the IF line counts' : 'odd, so the ELSE line counts'}.`, 11),
      make(undefined, `Your number: <b>${n2}</b><br>${line('IF', 'bigger than 50', b[0])}<br>${line('ELSE IF', 'bigger than 20', b[1])}<br>${line('ELSE', '', b[2])}`, b, n2 > 50 ? b[0] : n2 > 20 ? b[1] : b[2], `Your number is ${n2}. Read from the top!`, n2 > 50 ? `${n2} is bigger than 50. The first line that is true counts!` : n2 > 20 ? `${n2} is not bigger than 50, but it is bigger than 20.` : `${n2} is not bigger than 20. So ELSE counts.`, 13),
      make(undefined, `Your number: <b>${n3}</b><br>${line('IF', 'it is even', c[0])}<br>${line('ELSE IF', 'bigger than 50', c[1])}<br>${line('ELSE', '', c[2])}`, c, even(n3) ? c[0] : n3 > 50 ? c[1] : c[2], `Your number is ${n3}. The first true line counts!`, even(n3) ? `${n3} is even. The first true line counts!` : n3 > 50 ? `${n3} is odd, but it is bigger than 50.` : `${n3} is odd, and not bigger than 50. So ELSE.`, 13),
      make(undefined, `${line('IF', `${x} × ${y} = ${z + near}`, d[0])}<br>${line('ELSE IF', `${x} × ${y} = ${z}`, d[1])}<br>${line('ELSE', '', d[2])}`, d, d[1], `What is ${x} times ${y}?`, `${x} × ${y} = ${z}. So the second line is true.`, 14),
      make(undefined, `Your number: <b>${n5}</b><br>${line('IF', 'even AND bigger than 30', e[0])}<br>${line('ELSE IF', 'even', e[1])}<br>${line('ELSE', '', e[2])}`, e, !even(n5) ? e[2] : n5 > 30 ? e[0] : e[1], `Your number is ${n5}. AND means: both things must be true!`, !even(n5) ? `${n5} is odd. So ELSE.` : n5 > 30 ? `${n5} is even AND bigger than 30. Both are true!` : `${n5} is even, but not bigger than 30. AND needs both!`, 15),
    ];
  }
  const T: [string, string, boolean, string][] = shuffle([['🐸', 'it can hop', true, 'A frog can hop.'], ['🐟', 'it can hop', false, 'A fish can not hop.'], ['🐦', 'it can fly', true, 'A bird can fly.'], ['🐢', 'it can fly', false, 'A turtle can not fly.'], ['🦆', 'it can swim', true, 'A duck can swim.'], ['🐔', 'it can swim', false, 'A hen can not swim.'], ['🍎', 'it is red', true, 'The apple is red.'], ['🍌', 'it is red', false, 'A banana is not red.'], ['🐘', 'it is big', true, 'An elephant is big.'], ['🐜', 'it is big', false, 'An ant is not big.'], ['🔥', 'it is hot', true, 'Fire is hot.'], ['❄️', 'it is hot', false, 'Snow is not hot.']]), yes = T.filter((q) => q[2]), no = T.filter((q) => !q[2]), two = shuffle([yes[0], no[0], pick([yes[1], no[1]])]);
  const l = two.map(([pic, c, ok, why]) => { const p = P(); return make(pic, `${line('If', c, p[0])}<br>${line('If', 'not', p[1])}`, p, ok ? p[0] : p[1], 'Look at the picture. Read the sign!', why, 13); });
  const D: [string, string, string, 0 | 1 | 2, string][] = shuffle([['🐘', 'it is red', 'it is big', 1, 'An elephant is not red. But it is big!'], ['🍎', 'it is red', 'it can hop', 0, 'The apple is red. The first line is true!'], ['🐸', 'it can fly', 'it can hop', 1, 'A frog can not fly. But it can hop!'], ['🐌', 'it can fly', 'it is big', 2, 'A snail can not fly. It is not big. So: if not!'], ['🐧', 'it can fly', 'it can swim', 1, 'A penguin can not fly. But it can swim!'], ['🐜', 'it is big', 'it can bark', 2, 'An ant is not big. It can not bark. So: if not!']] as [string, string, string, 0 | 1 | 2, string][]);
  for (const [pic, c1, c2, k, why] of D.slice(0, 2)) { const p = P(); l.push(make(pic, `${line('If', c1, p[0])}<br>${line('If', c2, p[1])}<br>${line('If', 'not', p[2])}`, p, p[k], 'Read from the top!', why, 16)); }
  return l;
}

/** One race against five copies, or against four and the friend, who sits in one of the cars (each browser runs its own race and
 * tells where its car is). What one reads right is a turbo for both. Gives back the place, or 0 when the child got out of the car. */
function race(S: Stage, M: Parameters<Act>[1], car: number, crew: Copies) {
  const R = M.T.race(), l = signs(S.math), D = new Duo(S, 'race'); let good = 0, theirs = 0, pal: (typeof R.cars)[number] | null = null, ps = -1, last = performance.now(), seen = 0; const at = new THREE.Vector3(), turn = new THREE.Quaternion(); S.group.userData.race = R;
  const turbo = () => { const me = R.cars.find((c) => c.me); if (me && R.phase === 'run') me.boost = Math.max(me.boost, 1.3); }; D.on((ok: number) => { if (!ok) return; theirs++; turbo(); if (R.asked) return; /* our child reads its own sign: no words over it */ const w = `${S.mate ?? 'Your friend'} read it! Turbo for both!`; S.k.ui.toast(`🚀 ${w}`, 2); void say(w); });
  const off = figure(S, (_m, g) => { if (!pal || performance.now() - seen > 400) return false; sit(g, at, turn); return true; });
  return new Promise<number>((done) => {
    const story: RaceStory = { doors: DOORS, ask: (n) => l[n], answered: (n, ok) => { D.tell(ok ? 1 : 0); if (ok) { good++; void say(pick(['Yes! Turbo!', 'Right!', 'You read it!'])); } else { S.k.ui.toast(`🧠 ${l[n].why}`, 4.2); void say(l[n].why); } }, low: () => { const w = 'Battery... is... low...'; void say(w, { ...TWO, rate: 0.7 }); S.k.ui.toast('🔋 The copies: Battery... is... low...', 3); },
      riders: (o) => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), me = R.cars.find((c) => c.me); last = now;
        if (me) { D.step(dt, [me.s, me.x, me.v * me.slow, me.h, me.boost > 0 ? 1 : 0, me.i]); const f = D.raw; if (f) { if (!pal || !R.cars.includes(pal)) { pal = R.cars.find((c) => !c.me && c.i === f[5]) ?? R.cars.find((c) => !c.me) ?? null; ps = f[0]; } if (pal) { ps += f[2] * dt; ps += (f[0] - ps) * Math.min(1, Math.abs(f[0] - ps) > 30 ? 1 : dt * 3); pal.s = ps; pal.x += (f[1] - pal.x) * Math.min(1, dt * 8); pal.v = f[2]; pal.h = f[3]; pal.boost = f[4] ? 0.2 : 0; pal.spin = pal.goo = 0; } } else pal = null; }
        crew.begin(); for (const q of o) if (pal && q.i === pal.i) { at.copy(q.p); turn.copy(q.q); seen = now; } else crew.put(q.boost || q.spin > 0.2 ? 1 : 0, q.p, q.q, 0.96); crew.done(); }, over: (p) => { off(); crew.begin(); crew.done(); if (theirs && p) S.k.ui.toast(`🤝 Together you read ${good + theirs} signs right!`, 3.4); S.score(good >= 4); done(p); } };
    void R.start(car, false, story);
  });
}

export const ifRace: Act = async (S, M) => {
  const kid = S.k.player, two = S.a('two'), P = V(START_AT.x, START_AT.y, START_AT.z), crew = new Copies(S.group, [{ sit: 1 }, { sit: 1, cheer: 1, emo: 'laugh' }, {}, { cheer: 1, emo: 'laugh' }, { point: 1 }], 6, 60); S.after(() => crew.free()); if (!two.show) two.put(kid.position.x + 1, kid.position.z, 0); two.show = 1; two.fly = false; two.side = 1.2;
  S.aim('The fastest copies are on Race Island. They know where the machine is!', '🏁', P, 'Go to Race Island: with the Hopper, or with the racing plane from the pier on the beach.'); await S.reach(P, 13);
  // five copies in front of the cars, all of them the first
  S.quiet(); const y = P.y, X = (i: number) => P.x + 3.2 - i * 1.35, Z = P.z + 1.6; let t = 0, how = 2, stand = true; S.every((dt) => { t += dt; if (!stand || S.k.held() && M.T.race().phase) return; crew.begin(); for (let i = 0; i < 5; i++) { const w = how === 4 ? (Math.floor(t * 1.6) % 5 === i ? 4 : 2) : how; crew.set(w, X(i), y + (w === 3 ? Math.abs(Math.sin(t * 7 + i)) * 0.3 : 0), Z, PI + Math.sin(t * 0.8 + i) * 0.1); } crew.done(); });
  const us = () => { kid.carry = null; put2(S, P.x + 5.6, P.z - 0.9, -1.0, y + 0.1); two.side = null; two.put(P.x + 6.9, P.z + 0.3, -1.2, y); two.look = -1.2; two.yaw = -1.2; void S.film(999, () => ({ eye: V(P.x + 1.2, y + 2.8, P.z - 8.4), at: V(P.x + 0.1, y + 1.15, P.z + 1), fov: 52, wide: 8 })).catch(() => {}); }; us(); how = 4;
  await S.tell('two', 'There they are. They are all <b>first</b>. Ask who is first!', ['Who is first? 🏆']); for (const [i, l] of ['I am first.', 'No. I am first.', 'No. I am first.', 'We are all first.'].entries()) { S.k.ui.toast(`Copy ${i + 1}: ${l}`, 1.3); void say(l, TWO); await S.wait(1.15); } how = 2;
  await S.tell('two', S.math ? 'They think like me: with rules. <b>IF</b> you are faster, <b>THEN</b> they tell you the secret. <b>ELSE</b> they tell you nothing.' : 'They have a rule. <b>If</b> you win, they tell you the secret. <b>If not</b>, they tell you nothing.', ['Then I must win! 🏎️']);
  await S.tell('two', S.math ? 'On the road there are <b>signs</b>. Read from the top. The <b>first line that is true</b> tells you which door is right!' : 'On the road there are <b>signs</b>. Look at the picture. Read the sign. Take the door that is right!', ['Got it! 🚦']); if (S.mate) await S.tell('two', `${S.mate} drives, too! When one of you reads a sign right, you <b>both</b> get turbo.`, ['Teamwork! 🚀']);
  const l = alike(S, 'cars', () => shuffle([0, 1, 2, 3, 4, 5])).slice(side(S) * 3, side(S) * 3 + 3); let car = l[await S.tell(null, 'Which car do you want?', l.map((i) => `${RACERS[i].icon} ${RACERS[i].name}`), '🏎️')], place = 0;
  for (let n = 0; ; n++) { await together(S, 'race' + n, 14, 40); S.k.hold(null); stand = false; two.show = 0; place = await S.other(race(S, M, car, crew)); two.show = 1; stand = true; if (place) break; us(); how = 3; const c2 = await S.tell('two', 'You got out! The copies are happy. They still know the secret, and you do not.', ['Race again! 🏁', 'Another car 🏎️']); how = 2; if (c2) car = (car + 1) % 6; }
  us(); how = 3; loud(S, 'YOU ARE FAST!'); S.confetti(V(P.x, y + 3, P.z)); await S.wait(1.4); how = 2;
  const ask = 'IF you are faster. THEN we tell. You are faster.'; void say(ask, TWO); S.k.ui.toast(`Copies: ${ask}`, 3.2); how = 4; await S.wait(2.8); how = 2;
  await S.tell(null, 'We come from the <b>copy machine</b>. It is deep under the plaza of <b>Robot Island</b>. The door opens for everybody who is a copy.', ['But I am the real one! 🤔'], '🤖');
  await S.tell('two', 'That is no problem. You look <b>exactly</b> like us!', ['Ha! That is true! 😄']);
  M.T.wave(P.x, P.z); S.k.cam.kick(0.05, 0.4); loud(S, 'BEEP BEEP BEEP!'); const c = 'All copies come home! I need more copies! More! More!'; void say(c, { who: 'coppy' }); S.k.ui.toast(`📢 ${c}`, 4); S.k.hold(null); yell('It sounds sad, not mean.');
  let u = 0; stand = false; await S.until((dt) => { u += dt; crew.begin(); for (let i = 0; i < 5; i++) { const g = Math.max(0, u - 0.8 - i * 0.25); if (g < 2) crew.set(2, X(i), y + g * g * 9, Z, PI + g * 12); if (g > 0 && g < 2 && Math.random() < dt * 30) S.k.sp.burst(V(X(i), y + g * g * 9, Z), 3, [0xffd23f, 0xff8a1f], 1.4, 0.16, -2); } crew.done(); return u > 4; }); two.side = 1.2;
};
