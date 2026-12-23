// The King T. rex. He is not so nice: he took Mabel's five eggs, he snores in his court, and every
// now and then he wakes up and stomps round his island. Hide in a giant fern, or he roars so hard that
// you fly through the air (it never hurts). The eggs are brought back by sneaking: walk while he
// snores, stand still while one of his eyes is open. When he is out on his walk nobody guards them.
// An egg in the backpack is safe, whatever happens. Every egg brought home hatches after a question.
import * as THREE from 'three';
import type { Usable } from '../../interiors';
import { Kit } from '../../kit';
import { botGlow } from '../../../actors/botSuit';
import { say, type VoiceStyle } from '../../../audio/voice';
import type { DinoIsle } from './dinoIsle';
import { Dino, dinoMat, type DinoPose } from './dinos';
import { gy } from './land';
import { DINO, KING, LAGOON, NEST, RING, VOLC, coast, river } from './plan';

const PI = Math.PI, TAU = PI * 2, X0 = DINO.x, Z0 = DINO.z, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), turn = (d: number) => ((((d + PI) % TAU) + TAU) % TAU) - PI;
const VOICE: VoiceStyle = { pitch: 0.1, rate: 0.8, who: 'rex' }, BED: [number, number] = [KING.x, KING.z + 1];
const MEAN = ['This is MY island! Go away!', 'I am the King! You are as small as a flea!', 'Get off my grass! ROAR!', 'Nobody walks on my path but ME!', 'I do not like visitors! I do not like anybody!', 'My arms are NOT small! Who said that?'];
/** where the eggs lie: round the sleeping King, one of them right under his nose */
const EGGS: [number, number, number][] = [[-5.6, -84.6, 0xffb0d0], [11.2, -86, 0xffd9a0], [2.2, -78.6, 0xbfe6ff], [-6.4, -95.5, 0xd9c2ff], [11.6, -97, 0xc4f2b0]];
const WAY: [number, number][] = (() => { const o: [number, number][] = [BED, [KING.x, -76], [3, -56]]; for (let i = 0; i <= 16; i++) { const a = PI - 0.02 - (i / 16) * (PI - 0.35); o.push([VOLC.x + Math.sin(a) * RING, VOLC.z + Math.cos(a) * RING]); } return o; })();
const LEN = WAY.map((p, i) => (i ? Math.hypot(p[0] - WAY[i - 1][0], p[1] - WAY[i - 1][1]) : 0)), TOTAL = LEN.reduce((a, b) => a + b, 0);
const onWay = (s: number): [number, number] => { let i = 1; while (i < WAY.length - 1 && s > LEN[i]) s -= LEN[i++]; const u = cl(s / LEN[i], 0, 1); return [WAY[i - 1][0] + (WAY[i][0] - WAY[i - 1][0]) * u, WAY[i - 1][1] + (WAY[i][1] - WAY[i - 1][1]) * u]; };

export class King {
  readonly d: Dino; mode: 'sleep' | 'wake' | 'out' | 'home' | 'lie' = 'sleep'; private t = 0; private s = 0; private f = 0; private v = 0; private x = BED[0]; private z = BED[1]; next = 70; private act = 0; private seen = 0; private cool = 0; private roarT = 0; private talk = 0; private sniff = 0; private foot = 0; private roared = false;
  /** sneaking: snoring, or one eye open */ stir = 0; private snore = 5; private freeze = 0; private inside = false; private twinkle = 0; private was = 0; /** how often he was woken by this child: he gets sleepier */ private tired = 0; bag: number[] = []; hatching = -1; private hid: [number, number] | null = null; private eggs: THREE.Mesh[] = []; private zs: THREE.Mesh[] = []; private eye: THREE.Mesh; private told = false;
  constructor(readonly I: DinoIsle) {
    const G = I.group; this.d = new Dino({ kind: 'rex', body: 0x8a3f4a, belly: 0xe0c08a, mark: 0x4a1f38, accent: 0x2f2436, eye: 0xffc21f, size: 1.7, pattern: 'stripes', crown: true }); this.d.pose(0, { sleep: 1 }); G.add(this.d.g); this.place();
    for (const [x, z, c] of EGGS) { const k = new Kit(); k.ball(0.42, c, 0, 0.5, 0, { sy: 1.32 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.2 + (i / 9) * 0.68, r = 0.42 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.5) / 0.555) ** 2)); k.ball(0.09, 0xffffff, Math.sin(a) * r * 0.94, y, Math.cos(a) * r * 0.94, { sx: 0.7, sz: 0.7 }); } for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.cyl(0.05, 0.06, 0.6, 0xb08850, Math.sin(a) * 0.42, 0.08, Math.cos(a) * 0.42, { rz: PI / 2, ry: a }, 6); } const m = new THREE.Mesh(k.geo(), dinoMat()); m.position.copy(I.at(x, z)); m.castShadow = true; m.userData.noCollide = m.userData.noHide = true; G.add(m); this.eggs.push(m); }
    { const k = new Kit(), z = (s: number) => k.box(0.62 * s, 0.13 * s, 0.1, 0xffffff, 0, 0.3 * s, 0).box(0.62 * s, 0.13 * s, 0.1, 0xffffff, 0, -0.3 * s, 0).box(0.74 * s, 0.13 * s, 0.1, 0xffffff, 0, 0, 0, { rz: 0.78 }); z(1); const g = k.geo(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(g, botGlow); m.userData.noCollide = m.userData.noHide = true; G.add(m); this.zs.push(m); } }
    // a big glowing eye over him while he listens: stand still!
    { const k = new Kit(); k.ball(0.9, 0xffffff, 0, 0, 0, { sy: 0.62, sz: 0.3 }).ball(0.42, 0xff8a1f, 0, 0, 0.16, { sz: 0.5 }).ball(0.2, 0x241630, 0, 0, 0.32, { sz: 0.6 }); this.eye = new THREE.Mesh(k.geo(), botGlow); this.eye.userData.noCollide = this.eye.userData.noHide = true; this.eye.visible = false; G.add(this.eye); }
  }
  /** he is up: everybody hides */ get awake() { return this.mode === 'wake' || this.mode === 'out' || this.mode === 'home'; }
  private place() { const g = this.d.g; g.position.set(X0 + this.x, gy(this.x, this.z), Z0 + this.z); g.rotation.y = this.f; }
  shout(text: string, secs = 4) { this.talk = 1 + text.length * 0.07; say(text, VOICE); this.I.T.ui.toast('👑 ' + text, secs); }
  private inCourt(x: number, z: number) { return z < KING.z0 - 6 && Math.abs(x - KING.x) < 24; }
  /** somewhere to land that is not hot, wet or steep */
  private safe(x: number, z: number, away: number, far: number) { for (const r of [far, far * 0.7, far * 1.3, far * 0.4]) for (const q of [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.6, -2.6]) { const a = away + q, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (coast(X, Z) < -6 && Math.hypot(X - VOLC.x, Z - VOLC.z) > VOLC.r + 2 && river(X, Z)[0] > 6 && Math.hypot(X - LAGOON.x, Z - LAGOON.z) > LAGOON.r + 3 && !this.I.land.posts.some((p) => Math.hypot(p[0] - X, p[1] - Z) < p[2] + 0.8)) return this.I.at(X, Z, 0.15); } return this.I.at(0, 60, 0.15); }
  private blow(gate = false) {
    const I = this.I, [kx, kz] = I.kid, a = Math.atan2(kx - this.x, kz - this.z), to = gate ? I.at(3, -36, 0.15) : this.safe(kx, kz, a, 17); this.roared = true; I.T.cam.kick(0.16, 0.9); const m = this.d.mouthAt(V()); for (let i = 0; i < 5; i++) I.T.sp.burst(m.clone().lerp(I.T.player.position, i / 5), 26, [0xffffff, 0xffe0b0, 0xc9b8a8], 5, 0.2, -1);
    I.arc(to, gate ? 13 : 7, gate ? 2.2 : 1.6, gate ? 2 : 1, () => { I.T.player.knock(0, 0); say(pick(['Phew! What a loud mouth!', 'Eww! Dino breath!', 'Whoa! That was windy!']), { pitch: 1.5, rate: 1.05 }); }, undefined, 'dinofly', true);
  }
  /** face to face: the child looks up at him while he takes a deep breath */
  private stare() {
    const I = this.I, kid = I.T.player, p = kid.position.clone(), eye = V(), at = V(), m = V(); let t = 0; I.S.hold = { verb: '', off: () => { kid.act = null; }, step: (dt) => { t += dt; kid.act = { emo: 'wow' }; kid.facing = Math.atan2(this.x + X0 - p.x, this.z + Z0 - p.z); return t < 6; },
      shot: () => { this.d.g.updateMatrixWorld(true); this.d.mouthAt(m); const d = V(p.x - m.x, 0, p.z - m.z), l = d.length() || 1; d.divideScalar(l); eye.copy(p).addScaledVector(d, 4.6).add(V(-d.z * 2.1, 0.9, d.x * 2.1)); eye.y = Math.max(eye.y, gy(eye.x - X0, eye.z - Z0) + 0.7); at.copy(p).lerp(m, 0.72).add(V(0, 0.4, 0)); return { eye, at, fov: 60 }; } };
  }
  /** into the giant fern */
  hide(x: number, z: number) {
    const I = this.I, T = I.T, kid = T.player, p = I.at(x, z), eye = V(), at = V(); this.hid = [x, z]; kid.setSolid(false); let t = 0;
    I.S.hold = { verb: 'Come out', how: 'dinohide', off: () => { this.hid = null; I.S.hold = null; kid.seat = null; kid.act = null; kid.setSolid(true); const a = kid.facing; kid.teleport(p.x + Math.sin(a) * 2.6, gy(x + Math.sin(a) * 2.6, z + Math.cos(a) * 2.6) + 0.1, p.z + Math.cos(a) * 2.6, a); }, step: (dt) => { t += dt; const dx = this.x - x, dz = this.z - z, a = Math.atan2(dx, dz); kid.seat = { x: p.x, y: p.y + 0.55 + Math.sin(t * 9) * (Math.hypot(dx, dz) < 20 ? 0.012 : 0), z: p.z, facing: a, legsOut: false }; kid.act = { emo: 'wow' }; if (!this.awake && t > 1.5) { T.ui.toast('😌 The King is asleep again. You can come out!', 3); I.S.hold!.off(); return false; } return true; },
      shot: () => { const dx = this.x - x, dz = this.z - z, d = Math.hypot(dx, dz) || 1; at.set(p.x + dx / d * Math.min(5, d * 0.3), p.y + 1.6 + Math.min(3, 26 / d), p.z + dz / d * Math.min(5, d * 0.3)); eye.set(p.x - dx / d * 7.5 + dz / d * 2.5, p.y + 3.4, p.z - dz / d * 7.5 - dx / d * 2.5); eye.y = Math.max(eye.y, gy(eye.x - X0, eye.z - Z0) + 1.4); return { eye, at, fov: 58 }; } };
  }

  // ---------- Mabel and her eggs ----------
  get missing() { return EGGS.map((_, i) => i).filter((i) => !this.I.has('egg' + i)); }
  async mabel() {
    const I = this.I, M = I.who('mabel'), T = I.T, L = I.L; if (!L) return; M.joy = 0; const left = this.missing;
    if (I.has('eggs')) { M.joy = 2; I.tell(M, pick([...M.lines, 'Look at my five little ones! Thank you, thank you, brave monster!'])); return; }
    if (!this.bag.length) {
      const first = !this.told; this.told = true; I.tell(M, left.length === 5 ? 'Boo hoo! The King took my five eggs! He keeps them by his bed. Can you bring them back?' : `${left.length === 1 ? 'One egg is' : `${left.length} eggs are`} still with the King. Please be careful!`, 6); if (first || left.length === 5) setTimeout(() => { if (this.bag.length || I.S.hold) return; T.ui.toast('🥚 Sneak to the King\'s bed. Walk while he snores. When you see the big eye, FREEZE!', 7); this.point?.(); }, 5200); return;
    }
    let open = true; const g = I.at(NEST.x, NEST.z), eye = g.clone().add(V(-3.5, 3.6, 7.5)), at = g.clone().add(V(1.5, 0.9, 0)); I.S.hold = { verb: '', off: () => { open = false; }, step: () => open, shot: () => ({ eye, at, fov: 48 }) }; I.tell(M, 'My eggs! You found them! Help me wake them up!', 3); await wait(1.6);
    for (const i of [...this.bag]) { if (!open) break; this.hatching = i; const m = this.eggs[i], q = g.clone().add(V(Math.sin(i * 1.3) * 1.1, 0.25, Math.cos(i * 1.3) * 1.1)); m.visible = true; m.position.copy(q); m.scale.setScalar(1); T.sp.burst(q.clone().add(V(0, 0.6, 0)), 24, undefined, 3, 0.1, -2);
      const ok = await T.ask('Wake up the egg!', '🥚', 'Answer right and the egg hatches!'); if (ok === null) { this.hatching = -1; m.visible = false; break; } if (!ok) { this.wob = 0.6; I.tell(M, 'It is still sleeping. Talk to me again and we try once more!', 3); await wait(1.6); this.hatching = -1; m.visible = false; continue; }
      this.wob = 2; await wait(1.5); T.sp.burst(q.clone().add(V(0, 0.6, 0)), 90, [0xffffff, EGGS[i][2], 0xffd23f], 6, 0.17, -5); this.bag.splice(this.bag.indexOf(i), 1); this.hatching = -1; m.visible = false; I.find('egg' + i); I.pay(3); M.joy = 1.5; say(pick(['Peep! Mama!', 'Honk! Hello!', 'Peep peep! I am hungry!']), { pitch: 2, rate: 1.15 }); T.ui.toast('🐣 It hatched! +3 coins', 2.4); await wait(1.7);
    }
    const was = open; open = false; if (I.S.hold && was) I.S.hold = null; if (!this.missing.length && !I.has('eggs')) { I.find('eggs'); const got = I.H.gift('suit-rex'); I.pay(25); for (const f of I.folk) f.joy = 6; for (const r of I.raptors) r.joy = 6; for (let i = 0; i < 4; i++) setTimeout(() => T.sp.firework(g.clone().add(V((i - 1.5) * 5, 8 + (i % 2) * 3, -4))), i * 500); T.ui.toast(got ? '👑 All five are home! +25 coins and a King T. rex costume! It is in your closet.' : '👑 All five are home! +25 coins', 7); I.tell(M, 'You are the bravest monster I know! Take this. Now YOU look like a king!', 6); } I.H.coins();
  }
  /** shows the way to the court on the map */ point: (() => void) | null = null; /** and back to Mabel */ lead: (() => void) | null = null; private wob = 0;
  private egg: Usable = { p: V(), reach: 2.7, name: 'egg', verb: () => 'Take the egg', use: () => this.take() }; private close = -1;
  best(p: THREE.Vector3): { u: Usable; d: number } | null { if (!this.inCourt(p.x - X0, p.z - Z0)) return null; let d = 2.7; this.close = -1; for (const i of this.missing) { if (this.bag.includes(i)) continue; const e = Math.hypot(EGGS[i][0] + X0 - p.x, EGGS[i][1] + Z0 - p.z); if (e < d) { d = e; this.close = i; } } if (this.close < 0) return null; this.egg.p.copy(this.eggs[this.close].position).setY(p.y + 1.6); return { u: this.egg, d: d * 0.2 }; }
  private take() { const i = this.close, T = this.I.T; if (i < 0 || this.bag.includes(i)) return; this.bag.push(i); T.sp.burst(this.eggs[i].position.clone().add(V(0, 0.6, 0)), 30, [EGGS[i][2], 0xffffff], 3, 0.1, -2); const n = this.bag.length, all = this.missing.length; T.ui.toast(n === all ? '🥚 You have them all! Bring them to Mabel!' : `🥚 ${n} in your backpack! ${all - n} more!`, 3); if (n === all) this.lead?.(); }
  /** seconds until one eye opens again */ private nap() { return 6.5 + Math.random() * 3 + this.tired * 3.5; }
  private caught() { this.tired = Math.min(5, this.tired + 1); this.snore = this.nap(); const n = this.bag.length; this.stir = 0; this.act = 2.6; this.roared = false; this.stare(); this.shout(pick(n ? ['MY eggs! Give them back! ROAR!', 'A thief! In MY bed room!'] : ['Who wakes the King?!', 'GET OUT of my court!']), 3.5); setTimeout(() => this.I.T.ui.toast(n ? `🥚 ${n} safe in your backpack! Sneak back in for the others.` : '👁️ When the big eye opens, let go and stand still!', 4), 5600); this.seen = 0; }

  update(dt: number, kx: number, kz: number, near: boolean) {
    this.t += dt; const I = this.I, T = I.T, P = T.player, t = this.t, dx = kx - this.x, dz = kz - this.z, d = Math.hypot(dx, dz), a = turn(Math.atan2(dx, dz) - this.f), court = near && this.inCourt(kx, kz), free = near && !I.S.hold && I.H.free(); this.cool -= dt; this.talk = Math.max(0, this.talk - dt); this.act = Math.max(0, this.act - dt); const p: DinoPose = {};
    if (this.mode === 'sleep') {
      if (this.act > 0) { // woken up: the big roar
        p.sleep = 0; p.sit = this.act > 2.1 ? 0.6 : 0; p.yaw = cl(a, -0.9, 0.9); const k = 2.6 - this.act; p.roar = k > 1.3 ? 1 : 0; p.mouth = k > 1.3 ? 1 : 0.4; if (k > 1.6 && !this.roared) { if (near && I.S.hold && d < 40) this.blow(true); this.roared = true; }
      } else if (court && free) {
        const speed = Math.hypot(P.vel.x, P.vel.z), low = 1; if (this.stir > 0) { this.stir -= dt; this.freeze += dt; p.sleep = 0.5; p.up = 0.35; p.yaw = Math.sin(t * 2.2) * 0.8; if (this.freeze > 1.7 && speed > low && speed >= this.was - dt * 0.5) this.caught(); /* sliding to a stop on ice is fine */ /* time enough for a child to read it and let go */ else if (this.stir <= 0) { this.snore = this.nap(); say('Hmmpf. Only the wind.', VOICE); T.ui.toast('😴 He snores again. GO!', 1.6); } } else { p.sleep = 1; this.snore -= dt; if (this.snore <= 0 && d < 24) { this.stir = 3.4; this.freeze = 0; say(pick(['Hmm?', 'Who is there?', 'Snrk! What?']), VOICE); T.ui.toast('👁️ FREEZE!', 3.2); T.cam.kick(0.03, 0.2); } if (d < 4 && speed > 8) this.caught(); } this.was = speed;
      } else { p.sleep = 1; this.stir = 0; this.snore = Math.max(this.snore, 5); if (near && !I.S.hold && !this.bag.length && !I.tag && free) { this.next -= dt; if (this.next <= 0) { this.mode = 'wake'; this.t = 0; this.shout(I.has('eggs') ? 'Where are my eggs? WHO took my eggs?' : 'I am hungry! I am grumpy! I am the KING!', 4); setTimeout(() => { if (this.awake && I.near(P.position)) T.ui.toast('🦖 The King is coming! Hide in a giant fern!', 5); }, 3600); } } }
      p.mouth = Math.max(p.mouth ?? 0, this.act > 0 ? 0 : (p.sleep ?? 0) > 0.9 ? 0.12 + 0.22 * Math.max(0, Math.sin(t * 1.0)) : 0.1);
    } else if (this.mode === 'wake') { p.roar = this.t > 1.2 && this.t < 3 ? 1 : 0; p.mouth = p.roar ? 1 : this.talk > 0 ? 0.3 + 0.3 * Math.sin(t * 9) : 0; if (this.t > 1.2 && this.t < 1.2 + dt * 1.5) T.cam.kick(near && d < 160 ? 0.05 : 0, 0.6); if (this.t > 3.4) { this.mode = 'out'; this.s = 0; } if (this.t > 1.4 && court && free && d < 20 && !this.roared) this.blow(true); }
    else if (this.mode === 'lie') { p.sleep = 1; if (this.t > 3) { this.mode = 'sleep'; this.next = 100 + Math.random() * 30; this.roared = false; } }
    else {
      const sees = free && this.cool <= 0 && d < 23 && Math.abs(kx) < 200 && coast(kx, kz) < 2 && P.position.y < gy(kx, kz) + 5 && (Math.abs(a) < 1.25 || d < 9); let want = 6.2, dir = this.f;
      if (this.roarT > 0) { this.roarT += dt; want = 0; dir = this.roarT < 2 ? Math.atan2(dx, dz) : this.f; p.yaw = cl(a, -0.6, 0.6); p.roar = this.roarT > 1.7 ? 1 : 0; p.mouth = this.roarT > 1.7 ? 1 : 0.2 + 0.3 * Math.abs(Math.sin(t * 9)); p.up = this.roarT > 1.2 && this.roarT < 1.7 ? 0.5 : 0; p.low = this.roarT < 1.2 ? 0.7 : 0.2; if (this.roarT > 2.0 && !this.roared) { if (near && I.S.hold) this.blow(); this.roared = true; } if (this.roarT > 3.7) { this.roarT = 0; this.cool = 11; } }
      else if (this.sniff > 0) { this.sniff -= dt; want = 0; const h = this.hid; if (h) dir = Math.atan2(h[0] - this.x, h[1] - this.z); p.low = 1; p.up = -0.7; p.mouth = Math.abs(Math.sin(t * 5)) * 0.2; if (this.sniff <= 0) { this.shout(pick(['Nothing. Only a smelly fern.', 'I smell a little monster. No, only leaves. Bah!']), 3); this.cool = 9; if (I.find('hide')) { I.pay(4); T.ui.toast('🌿 He did not find you! +4 coins', 3); } } }
      else if (sees) { this.seen += dt; want = 1; p.yaw = cl(a, -1, 1); if (this.seen > 0.35) { this.seen = 0; this.roarT = 0.01; this.roared = false; this.shout(pick(MEAN), 3.5); this.stare(); } }
      else if (this.hid && this.cool <= 0 && Math.hypot(this.hid[0] - this.x, this.hid[1] - this.z) < 12.5) { this.sniff = 3; say('Sniff, sniff.', VOICE); }
      if (!(this.roarT > 0 || this.sniff > 0)) { const back = this.mode === 'home', [tx, tz] = onWay(back ? TOTAL - Math.min(TOTAL, this.s + 3) : Math.min(TOTAL, this.s + 3)), e = Math.hypot(tx - this.x, tz - this.z); if (e > 0.3) dir = Math.atan2(tx - this.x, tz - this.z); this.s += this.v * dt; if (this.s >= TOTAL - 0.5) { if (back) { this.mode = 'lie'; this.t = 0; } else { this.mode = 'home'; this.s = 0; } } if (this.talk > 0 && !p.mouth) p.mouth = 0.3 + 0.3 * Math.sin(t * 9); p.yaw ??= Math.sin(t * 0.7) * 0.5; }
      this.f += turn(dir - this.f) * Math.min(1, dt * (this.v < 1.5 ? 4 : 2.2)); this.v += (want - this.v) * Math.min(1, dt * 2.4); this.x += Math.sin(this.f) * this.v * dt; this.z += Math.cos(this.f) * this.v * dt; p.walk = this.v / 8.6; this.foot += this.v * dt; if (this.foot > 4.3) { this.foot = 0; if (near && d < 60 && !I.S.hold?.how?.startsWith('dinofly')) { T.cam.kick(0.035 * (1 - d / 60), 0.22); if (d < 45) T.fx.dust(I.at(this.x, this.z, 0.2), 0.9, 0xb89a78); } }
    }
    // the eggs twinkle for a child who has come to fetch them, and an empty court is the best chance of all
    { const here = near && this.inCourt(kx, kz); if (here && !this.inside && this.missing.length > this.bag.length && (this.mode === 'out' || this.mode === 'home') && Math.hypot(this.x - KING.x, this.z - KING.z) > 45) { T.ui.toast('🥚 The King is out for a walk. Quick, take the eggs!', 4); say('He is not here! Quick!', { pitch: 1.5, rate: 1.05 }); } this.inside = here; if (here && (this.twinkle -= dt) <= 0) { this.twinkle = 0.5; const l = this.missing.filter((i) => !this.bag.includes(i)); if (l.length) { const i = pick(l); T.sp.burst(this.eggs[i].position.clone().add(V(0, 0.9, 0)), 7, [EGGS[i][2], 0xffffff, 0xffe14d], 1.8, 0.1, 0.8); } } }
    if (this.mode === 'sleep' || this.mode === 'lie') { const k = Math.min(1, dt * 1.6); this.x += (BED[0] - this.x) * k; this.z += (BED[1] - this.z) * k; this.f += turn((this.act > 0 && this.act < 2 ? cl(a * 0.4, -0.5, 0.5) : 0) - this.f) * k; this.v = 0; }
    this.d.pose(dt, p); this.place(); const asleep = (p.sleep ?? 0) > 0.9;
    if (near) { this.d.g.updateMatrixWorld(true); const m = this.d.mouthAt(V()); this.zs.forEach((z, i) => { const u = (t * 0.33 + i / 3) % 1; z.visible = asleep; z.position.set(m.x + Math.sin(u * 5 + i) * 0.5, m.y + 1.6 + u * 4.5, m.z + 0.5); z.rotation.set(0, Math.sin(t + i) * 0.4, Math.sin(u * 6) * 0.25); z.scale.setScalar(0.4 + u * 1.1 * Math.min(1, (1 - u) * 5)); }); this.eye.visible = this.stir > 0; if (this.stir > 0) { this.eye.position.set(m.x, m.y + 5.2, m.z - 1); this.eye.lookAt(P.position.x, m.y + 4, P.position.z); this.eye.scale.setScalar(1.1 + Math.sin(t * 9) * 0.1); } } else { for (const z of this.zs) z.visible = false; this.eye.visible = false; }
    this.wob = Math.max(0, this.wob - dt); this.eggs.forEach((m, i) => { if (this.hatching === i) { m.rotation.set(Math.sin(t * 24) * 0.22 * Math.min(1, this.wob), 0, Math.cos(t * 21) * 0.22 * Math.min(1, this.wob)); return; } const gone = I.has('egg' + i) || this.bag.includes(i); m.visible = !gone; if (!gone) { m.position.copy(I.at(EGGS[i][0], EGGS[i][1])); m.rotation.set(0, i, Math.sin(t * 1.4 + i) * 0.05); } });
  }
}
