// Mission 9, part 2: Grandma Shell gets up on her flippers, and the child rides an island over the dry
// bottom of the sea. Logan works out how many of her giant steps it is (dividing); Caleb reads a word
// and steers her to that thing. The giants of the sea come along one after the other, and at the end of
// the way there is a hole in the bottom of the sea, and somebody big who cries next to it.
import { say } from '../../audio/voice';
import { pick, PI, shuffle, TAU, V, Mold, type Stage } from '../tales/stage';
import { ba, loud, tears, yell } from './babytalk';
import { captain, TOYS, type Toy } from './m09';
import { footprint } from './nursery';
import { makeNight } from './props';
import { bsay, btell, dry, F, followers, grandma, HOLE, hole, mix, on, plug, ss, type Gran } from './seabed';
import type { Act } from './saga';

/** She walks this many metres, `n` steps long; every step shakes the ground. */
async function stride(S: Stage, G: Gran, dist: number, n: number, each: (k: number) => void, secs = 0.85) {
  const { me } = G, x0 = me.x, z0 = me.z, s0 = me.step, dx = Math.sin(me.yaw), dz = Math.cos(me.yaw), T = n * secs; let t = 0, k = 0;
  await S.until((dt) => { t = Math.min(T, t + dt); const q = t / secs, i = Math.floor(q), f = q - i, u = (i + ss(0, 0.92, f)) / n; me.x = x0 + dx * dist * u; me.z = z0 + dz * dist * u; me.step = s0 + n * u; if (i > k && k < n) { k++; each(k); S.k.cam.kick(0.1, 0.25); S.k.fx.dust(G.W(k % 2 ? 11 : -11, -6, 13), 2); } return t >= T; }); if (k < n) each(n);
}
/** she turns round slowly */
const face = async (S: Stage, G: Gran, yaw: number, secs = 1.4) => { const a = G.me.yaw, d = Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a)); let t = 0; await S.until((dt) => { t = Math.min(secs, t + dt); G.me.yaw = a + d * ss(0, secs, t); G.me.step += dt * 1.1 * Math.min(1, Math.abs(d) * 2); return t >= secs; }); };

/** Logan: so many metres, so long a step. How many steps? */
async function steps(S: Stage, G: Gran, dist: number, step: number) {
  let left = dist, first = true, n = 5; const r = G.ride;
  for (;;) {
    let was = true, wy = 0, go = false, shown = -1; const right = left / step; S.latNow = right; void say(left === dist ? `My step is ${step} meters long. It is ${left} meters. How many steps, dear?` : `Still ${left} meters, dear. How many steps?`, G.b.voice); G.b.talk = 3; r.how = 'stride'; r.far = 0;
    r.play = (_dt, _x, y, push) => { const d = y > 0.5 ? 1 : y < -0.5 ? -1 : 0; if (d && !wy) n = Math.max(1, Math.min(12, n + d)); wy = d; S.fullNow = n; if (n !== shown) { shown = n; S.show(`🐢 One step is <b>${step} m</b>. It is <b>${left} m</b>${left < dist ? ' more' : ''}.<br>⬆️ <b style="font-size:1.35em">${n}</b> ⬇️ steps`); } if (push && !was) go = true; was = push; };
    await S.until(() => go); r.play = null; r.how = undefined; r.cheer = 0.6; r.far = 3; const m = Math.min(n, right); S.score(first && n === right);
    await stride(S, G, m * step, m, (k) => { void say(String(k * step + (dist - left))); S.show(`🐾 ${Array.from({ length: k }, () => step).join(' + ')} = <b>${k * step}</b> m`); });
    left -= m * step; r.cheer = 0; if (n > right) { await bsay(S, 'Grandma Shell', G.b, `Whoa! We are here! That was only ${right} steps, dear. ${right} times ${step} is ${right * step}.`); return; }
    if (!left) { S.show(`🐾 <b>${right} × ${step} = ${right * step}</b> ✅`); r.cheer = 1; S.sparkle(G.seat(), 40); void say(pick(['Exactly right, dear!', 'Clever child! Here we are!']), G.b.voice); await S.wait(1.4); r.cheer = 0; return; }
    first = false; await bsay(S, 'Grandma Shell', G.b, `Hmm, not there yet. ${m} times ${step} is only ${m * step}.`); n = 3;
  }
}
/** Caleb: read the word, and steer the walking island to that thing. */
async function words(S: Stage, G: Gran, dist: number, rounds: { want: Toy; l: Toy[] }[]) {
  const { me, ride: h } = G, x0 = me.x, z0 = me.z, dx = Math.sin(me.yaw), dz = Math.cos(me.yaw), LANE = 13, P = (s: number, lat: number) => ({ x: x0 + dx * s - dz * lat, z: z0 + dz * s + dx * lat }), at = rounds.map((_, i) => 30 + ((dist - 34) * i) / Math.max(1, rounds.length - 1)); let s = 0, lat = 0;
  for (let r = 0; r < rounds.length; r++) {
    const q = rounds[r], k0 = q.l.indexOf(q.want), sh = q.l.map((t, i) => { const p = P(at[r], (i - 1) * LANE), m = new Mold(); t[2](m); const o = S.mesh(m, p.x, F(p.x, p.z), p.z, me.yaw + PI); o.scale.setScalar(6); return o; }); let first = true, tm = 0; S.every((dt) => { tm += dt; sh.forEach((o, i) => { o.rotation.y = me.yaw + PI + Math.sin(tm * 1.3 + i) * 0.35; }); });
    for (;;) {
      const from = s, end = at[r]; let hit = -1, d0 = 0; S.show(`📖 Walk to the <b style="font-size:1.3em">${q.want[0]}</b>`); void say('Read the word, dear! Then turn me to that thing.', G.b.voice); S.latNow = (k0 - 1) * LANE;
      h.how = 'islandsteer'; h.high = 1; h.cheer = 0.3; h.play = (dt, x) => { if (hit >= 0) return; d0 += dt; s += dt * 5.2 * ss(0, 1.5, d0); lat = Math.max(-LANE - 2, Math.min(LANE + 2, lat + x * dt * 9)); S.fullNow = lat; const p = P(s, lat), was = me.step; me.x = p.x; me.z = p.z; me.step += dt * (0.65 + Math.abs(x) * 0.3); if (Math.floor(me.step) !== Math.floor(was)) S.k.cam.kick(0.06, 0.2); if (s >= end - 11) hit = Math.round(lat / LANE) + 1; };
      await S.until(() => hit >= 0); h.play = null; h.how = undefined; h.cheer = hit === k0 ? 1 : 0; if (hit === k0) { S.score(first); const o = sh[k0], a = o.position.clone(), b = G.W(-5 + r * 2.4, 2.6, 2 - r * 3); let t = 0; S.group.attach(o); const f = S.every((dt) => { t = Math.min(1, t + dt * 1.4); o.position.lerpVectors(a, b, t); o.position.y += Math.sin(t * PI) * 9; o.scale.setScalar(mix(6, 0.2, ss(0.55, 1, t))); if (t === 1) { f(); S.drop(o); } }); S.sparkle(V(a.x, a.y + 3, a.z), 50, undefined, 7); S.show(`<b>${q.want[0]}</b> ✅`); void say(`${q.want[0]}! ${pick(['Yes!', 'Well read, dear!', 'Wonderful!'])}`, G.b.voice); await S.wait(1.5); sh.forEach((q2) => { if (q2 !== o) S.drop(q2); }); break; }
      first = false; const w = q.l[hit]?.[0] ?? 'sand'; await bsay(S, 'Grandma Shell', G.b, `Oh no, dear, that is the ${w}! Look at the first letters and the last ones.`); let u = 0; const s1 = s; await S.until((dt) => { u = Math.min(1, u + dt / 1.7); s = mix(s1, from, ss(0, 1, u)); const p = P(s, lat); me.x = p.x; me.z = p.z; me.step -= dt * 1.2; return u === 1; });
    }
  }
  const from = s, l0 = lat; let u = 0; await S.until((dt) => { u = Math.min(1, u + dt / 2.4); s = mix(from, dist, ss(0, 1, u)); lat = l0 * (1 - ss(0, 1, u)); const p = P(s, lat); me.x = p.x; me.z = p.z; me.step += dt * 0.8; return u === 1; }); h.cheer = h.high = 0;
}

const way = (ax: number, az: number, bx: number, bz: number) => Math.atan2(bx - ax, bz - az);
export const walk: Act = async (S, M) => {
  dry(M); M.T.whales.free(); void makeNight(S, true).catch(() => {}); const kid = S.k.player, y1 = way(250, 652, 212, 682), D = M.dump.calm(), G = grandma(S, M, 250, 652, y1), cap = captain(S), f = followers(S, M, G, [[188, 572], [196, 590], [214, 612]]), h = hole(S); void h; f.gap = 34;
  D.floor = F; S.after(() => { D.floor = (x, z) => S.k.ground(x, z); }); D.put(HOLE.x + 27, F(HOLE.x + 27, HOLE.z - 6), HOLE.z - 6, -PI / 2 - 0.2, 'sit'); D.cry = 1; tears(S, D); const pl = S.mesh(plug(), HOLE.x - 34, F(HOLE.x - 34, HOLE.z + 18) + 5.6, HOLE.z + 18, 0.4); pl.rotation.set(0.42, 0.4, 0.1);
  const T = V(238.5, F(238, 661), 661.5), wall = S.solid(S.k.RAPIER.ColliderDesc.cylinder(5, 12.5).setTranslation(250, F(250, 652) + 5, 652)); S.aim('Find Grandma Shell, the island that is a turtle!', '🐢', T, 'Follow the arrows over the bottom of the sea.');
  await S.press(T, 'Talk to Grandma Shell', { reach: 9, tall: 6, arrow: 7 }); S.quiet(); const e0 = G.W(17, 1.2, 33), a0 = G.W(-1, 1.6, 11); void S.film(999, (t) => ({ eye: V(e0.x, e0.y + Math.min(2, t * 0.2), e0.z), at: V(a0.x, a0.y + G.me.up * 1.4, a0.z), fov: 58, wide: 10 })).catch(() => {});
  await btell(S, 'Grandma Shell', '🐢', G.b, 'Oh my! Good morning, dear. I fell asleep in the water, and I woke up in a sandbox!', ['Somebody pulled the plug!']);
  await btell(S, 'Grandma Shell', '🐢', G.b, 'The plug of the sea? It is far out, where it is deepest. Your feet are too small for that. But mine are not! I have not walked for one hundred years...', ['Can you still walk? 😮']);
  G.me.want = 1; S.k.cam.kick(0.2, 2.4); void bsay(S, 'Grandma Shell', G.b, 'Hooo... and... UP!').catch(() => {}); let dustT = 0; const du = S.every((dt) => { dustT += dt; if (Math.random() < dt * 12) S.k.fx.dust(G.W((Math.random() - 0.5) * 28, -4.5, (Math.random() - 0.5) * 28), 2); if (dustT > 2.4) du(); }); await S.wait(3.4); await btell(S, 'Grandma Shell', '🐢', G.b, 'Ha! I can still do it! Climb on my back, dear. Next stop: the deepest part of the sea!', ['Yippee! 🏝️']);
  const from = S.kid.clone(); kid.act = null; await S.fly(1.8, (u) => S.arc(from, G.seat(), 6)(u), 1, () => ({ eye: G.W(17, 9, 26), at: G.W(0, 2, 10), fov: 58, wide: 8 })); wall.setEnabled(false); cap.side = cap.chain = null; cap.path = []; cap.pose = { free: true, cheer: 0.4 }; const cp = V(); S.every(() => { G.W(-2.6, 1.55, 9.6, cp); cap.fly = true; cap.at.copy(cp); cap.look = G.me.yaw; }); G.mount();
  const all = TOYS.flat(), by = (w: string) => all.find((t) => t[0] === w)!, mk = (w: string, a: string, b: string) => { const l = shuffle([w, a, b]).map(by); return { want: by(w), l }; }, easy = shuffle([mk('ship', 'chair', 'tooth'), mk('cheese', 'shoe', 'three'), mk('bath', 'shell', 'cherry')]), hard = shuffle([mk('shell', 'ship', 'tooth'), mk('chair', 'cherry', 'shoe'), mk('three', 'tooth', 'ship')]);
  // the first stretch, to Inky
  const ix = 176, iz = 711, ink = f.inky(ix, iz, 1); S.aim('Ride to Inky the octopus!', '🐙', V(ix, F(ix, iz), iz), S.math ? 'Choose the number of steps with up and down, then press the button.' : 'Read the word and steer the island to that thing with left and right.');
  if (S.math) await steps(S, G, 48, 8); else await words(S, G, 48, [easy[0]]); S.show(null); void S.film(999, () => ({ eye: V(ix + 26, F(ix, iz) + 13, iz + 6), at: V(ix - 2, F(ix, iz) + 1.5, iz), fov: 60, wide: 10 })).catch(() => {}); const iv = ink.b;
  await btell(S, 'Inky', '🐙', iv, 'Help! HELP! My arms are stuck! Without water my suckers stick to the sand like chewing gum! All EIGHT of them!', ['I will pull you loose! 💪']); S.k.hold(null); { const a = G.seat(), b = V(ix + 15, F(ix + 15, iz - 8) + 0.1, iz - 8); await S.fly(1.5, S.arc(a, b, 5), 1); }
  S.aim('Pull Inky’s arms off the sand!', '🐙', V(ix, F(ix, iz), iz), 'Go to the end of an arm and press the button.'); let loose = 0; S.show(`🐙 ${'💜'.repeat(8)}`); await S.visit([0, 2, 4, 6].map((k) => { const a = ((k + 1) / 8) * TAU + PI, r = 16.5, x = ix + Math.sin(a) * r, z = iz + Math.cos(a) * r; return { p: on(x, z), verb: 'Pull', reach: 3.4, arrow: 2.6, tall: 2.4, on: async () => { kid.act = { emo: 'wow', cheer: 0.3 }; let t = 0; const w = S.every((dt) => { t += dt; for (const i of [k, k + 1]) ink.stuck[i] = t < 0.7 ? 1 - Math.abs(Math.sin(t * 14)) * 0.06 : Math.max(0, 1 - (t - 0.7) * 5); if (t > 1) w(); }); await S.wait(0.75); loose += 2; loud(S, pick(['PLOP!', 'SCHLUPP!', 'POP POP!'])); S.k.cam.kick(0.12, 0.3); S.sparkle(V(x, F(x, z) + 1.5, z), 30, [0xd9a6ff, 0xffffff, 0xff9fd8], 6); S.k.fx.dust(V(x, F(x, z) + 0.2, z), 4); iv.say(pick(['Hee hee! That tickles!', 'Plop! More!', 'Ahh, free!'])); S.show(`🐙 ${'✅'.repeat(loose)}${'💜'.repeat(8 - loose)}`); kid.act = null; } }; }));
  S.show(null); await S.wait(0.7); await btell(S, 'Inky', '🐙', iv, 'Free! All eight! Thank you! And look: I can walk on them! Tip, tap, tip, tap... I am coming with you!', ['Let’s go, Inky! 🎉']); f.inkOn = true;
  const back = async () => { const a = S.kid.clone(); S.aim('Jump back on Grandma Shell!', '🐢', V(G.me.x, F(G.me.x, G.me.z), G.me.z), 'Go to Grandma Shell and press the button.'); if (S.k.held()) return; await S.press(V(G.me.x, F(G.me.x, G.me.z), G.me.z), 'Climb on', { reach: 19, tall: 8, arrow: 12 }); a.copy(S.kid); await S.fly(1.5, (u) => S.arc(a, G.seat(), 7)(u), 1); G.mount(); };
  await back();
  // the second one, to Jilly and the footprint
  await face(S, G, way(G.me.x, G.me.z, 236, 733)); const y2 = G.me.yaw, jx = G.me.x + Math.sin(y2) * 84, jz = G.me.z + Math.cos(y2) * 84, jl = f.jilly(jx, jz); S.aim('Something glows up there!', '🪼', V(jx, F(jx, jz), jz), S.math ? 'Choose the number of steps, then press the button.' : 'Read the word and steer the island.'); const px = G.me.x + Math.sin(y2) * 77, pz = G.me.z + Math.cos(y2) * 77, fo = new Mold(); footprint(fo, 0x9c7b48, 0xe9d3a0); const fp = S.mesh(fo, px, F(px, pz) + 0.05, pz, y2 + 0.5); fp.scale.setScalar(1.6);
  if (S.math) await steps(S, G, 56, 7); else await words(S, G, 56, [easy[1], hard[0]]); S.show(null); void S.film(999, (t) => ({ eye: V(jx + 26, F(jx, jz) + 7 + Math.min(4, t * 0.5), jz - 22), at: V(jx - 4, F(jx, jz) + 9, jz), fov: 62, wide: 10 })).catch(() => {});
  await btell(S, 'Jilly', '🪼', jl.b, 'Hiii! I am the only happy one today! I do not need any water, I float! Wobble, wobble!', ['Hi, Jilly! Did you see somebody?']); void S.film(999, (t) => ({ eye: V(px + 7 - t * 0.1, F(px, pz) + 10, pz - 9), at: V(px, F(px, pz), pz), fov: 58, wide: 10 })).catch(() => {});
  await btell(S, 'Jilly', '🪼', jl.b, 'Somebody very big and very little! With one curl on the head! And look what is under me!', ['A footprint! 🦶']); yell('I know this foot! That is Dumpling, the giant baby!'); await S.wait(2.6); f.jilOn = true; S.k.hold(null); G.mount(); await bsay(S, 'Grandma Shell', G.b, 'A baby? All alone out here? Then we have to hurry!');
  // the last one, to the hole
  await face(S, G, way(G.me.x, G.me.z, 205, 806)); S.aim('Hurry to the deepest part of the sea!', '🕳️', V(HOLE.x, HOLE.y, HOLE.z), S.math ? 'Choose the number of steps, then press the button.' : 'Read the word and steer the island.'); if (S.math) await steps(S, G, 81, 9); else await words(S, G, 81, [hard[1], hard[2]]); S.show(null); S.quiet(); await face(S, G, way(G.me.x, G.me.z, HOLE.x, HOLE.z), 0.9);
  void S.film(999, (t) => { const u = ss(0, 7, t); return { eye: V(HOLE.x - mix(12, 26, u), HOLE.y + mix(9, 30, u), HOLE.z - mix(34, 44, u)), at: V(HOLE.x + mix(2, 5, u), HOLE.y + 1, HOLE.z + 2), fov: 60, wide: 10 }; }).catch(() => {}); loud(S, 'The hole in the sea!'); await S.wait(2.4); yell('The whole sea ran down there!'); await S.wait(2.6);
  D.see = G.W(0, 5, 20); void S.film(999, (t) => ({ eye: V(D.at.x - 13, D.at.y + 5.5 + t * 0.08, D.at.z - 12), at: V(D.at.x, D.at.y + 4.2, D.at.z), fov: 52, wide: 8 })).catch(() => {}); await ba(S, D, 'Waaah! Ducky! Ducky gone!', 2.4); yell('Dumpling! What happened?'); await S.wait(1.6); await ba(S, D, 'Ducky... plop! Hole! Ba pull. Glug glug glug!', 3);
  await S.tell(null, 'Now it is clear! His <b>rubber duck</b> fell into the drain. He pulled out the <b>golden plug</b> to look for it. And then the whole sea ran after the duck!', ['Poor Dumpling! 🥺'], '🦆', 'Now it is clear! His rubber duck fell into the drain. He pulled out the golden plug to look for it. And then the whole sea ran after the duck!');
  D.cry = 0.35; S.k.hold(null); G.mount(); G.ride.far = 4; await btell(S, 'Grandma Shell', '🐢', G.b, 'Poor little one! But the hole is too small for him, and much too small for me. Somebody <b>small and brave</b> has to go down there...', ['That is me! 🤿']); S.cheer(3); await bsay(S, 'Inky', iv, 'Hooray for the smallest hero of the sea!'); S.k.hold(null); { const a = G.seat(), b = on(HOLE.x + 2, HOLE.z - 34, 0.1); await S.fly(1.4, S.arc(a, b, 5), 1); }
};
