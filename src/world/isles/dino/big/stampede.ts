// THE STAMPEDE: the great herd grazes round the watering hole, and every now and then all of them run a
// round, just because. In the game the child stands on the last one and hops from back to back, up to
// THUNDER in the very front. Where three run side by side they carry answers: the right one lets the
// child stand, a wrong one sneezes and throws them back.
import * as THREE from 'three';
import type { R } from '../../../../engine/physics';
import { monsterVoice, say } from '../../../../audio/voice';
import { topCard } from '../../../../ui/topCard';
import type { GateQ } from '../../race/gates';
import { Kit, botGlow, type RoboTools, type World, pick, ss } from '../../robo/part';
import { Dino } from '../dinos';
import { BigPart, Pack, PI, Plate, TAU, V, clamp, turn, type Who } from './base';
import { BIG, RUN } from './plan';
import { BX, BZ, by } from './land';

const WHO: Who = { name: 'THUNDER', icon: '🦏', color: '#b8431f', v: { pitch: 0.3, rate: 0.86 } }, LANE = 4.6, GAP = 8.6, FAST = 12.5;
/** what comes, row after row: 0 = two to hop on, 1 = a question */
const ROWS = [0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0];
interface Beast { k: number; s: number; u: number; lane: number; row: number; ph: number; beat: number; hop: number; size: number; off: number }
export interface Ride { row: number; on: Beast; t: number; wait: number; sel: number; jump: { to: Beast; t: number; ok: boolean; x: number; y: number; z: number } | null; q: GateQ | null; qRow: number; gone: boolean[]; tries: number; t0: number; rights: number; done: number; held: number }

export class Stampede extends BigPart {
  readonly herd: Beast[] = []; private packs: Pack[]; readonly thunder: Dino; readonly th = { x: -50, z: 20, yaw: 1.4, s: 0, run: false, joy: 0, beat: 0 }; game: Ride | null = null; private pace = 0.9; private rest = 40; private lap = 0; private plates: Plate[]; private ring: THREE.Mesh; private bump = 0; private busy = false;
  constructor(scene: THREE.Scene, R1: R, world: World, k: RoboTools, private cheer: () => void) {
    super(scene, R1, world, k, 'stampede'); this.packs = [
      new Pack({ kind: 'trike', body: 0xd9663a, belly: 0xffe6b8, mark: 0x9a3a2a, accent: 0xffd23f, eye: 0x2f7a3a, size: 1.15, pattern: 'stripes', cute: 1.1, fine: 0.62 }, 16, this.g, 3.02), new Pack({ kind: 'duck', body: 0x4fae8a, belly: 0xfff0c8, mark: 0x2f7a6a, accent: 0xff8a4a, eye: 0x7a4fc0, size: 1.12, pattern: 'stripes', cute: 1.15, fine: 0.62 }, 16, this.g, 3.46), new Pack({ kind: 'anky', body: 0x9a7ad0, belly: 0xf4e4ff, mark: 0x6a4aa8, accent: 0xffc93a, eye: 0x2f6fd0, size: 1.55, pattern: 'plain', cute: 1.15, fine: 0.62 }, 16, this.g, 2.2)];
    for (let i = 0; i < 36; i++) this.herd.push({ k: i % 3, s: i * (RUN.len / 36) + Math.random() * 3, u: ((i * 7) % 3 - 1) * LANE + (Math.random() - 0.5) * 2.4, lane: 0, row: -1, ph: Math.random() * 6, beat: Math.random() * 4, hop: 0, size: 0.86 + Math.random() * 0.22, off: 0 });
    this.thunder = new Dino({ kind: 'trike', body: 0xf4efe6, belly: 0xffe9c8, mark: 0xc9b8e8, accent: 0xffc928, eye: 0x3f7ae0, size: 1.7, pattern: 'spots', saddle: 0xd9334a, cute: 1.05 }); this.g.add(this.thunder.g); { const k2 = new Kit(); k2.cyl(0.4, 0.34, 0.24, 0xffc928, 0, 0, 0, {}, 20); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k2.cone(0.11, 0.34, 0xffc928, Math.sin(a) * 0.34, 0.26, Math.cos(a) * 0.34).ball(0.06, [0xff4d6a, 0x4dc3ff, 0x6fe08a][i % 3], Math.sin(a) * 0.41, 0.02, Math.cos(a) * 0.41); } const m = this.put(k2, null, this.thunder.head); m.position.set(0, 0.82, -0.05); m.rotation.set(-0.1, 0, 0.12); }
    this.plates = [0, 1, 2].map((i) => new Plate(this.g, i, 3)); { const k2 = new Kit(); k2.add(new THREE.TorusGeometry(1.5, 0.16, 10, 36).rotateX(PI / 2), 0xffe14d, 0, 0, 0); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; k2.add(new THREE.ConeGeometry(0.42, 0.7, 4).rotateX(PI), 0xffffff, Math.sin(a) * 1.5, 0.75, Math.cos(a) * 1.5); } this.ring = new THREE.Mesh(k2.geo(), botGlow); this.ring.visible = false; this.g.add(this.ring); } this.g.traverse((o) => { o.userData.noCollide = true; });
  }
  /** a place of the round in the world */
  private at(s: number, u: number, o = V()) { const p = RUN.at(s, u); return Object.assign(o.set(BX + p.x, by(p.x, p.z), BZ + p.z), { yaw: p.yaw }); }
  /** the top of somebody's back */
  private back(b: Beast, o = V()) { this.at(b.s, b.u, o); o.y += this.packs[b.k].back * b.size + this.lift(b); return o; }
  private lift(b: Beast) { return b.hop + Math.abs(Math.sin(b.beat * TAU)) * 0.3 * clamp(this.pace / 6, 0, 1); }

  best(p: THREE.Vector3) { this.fresh(); if (this.k.S.hold || this.game || this.busy || this.near > 160) return null; const x = BX + this.th.x + Math.sin(this.th.yaw) * 2.4, z = BZ + this.th.z + Math.cos(this.th.yaw) * 2.4, d = Math.hypot(x - p.x, z - p.z); if (d < 5.6 && !this.th.run) this.set(x, by(x - BX, z - BZ) + 2.9, z, d, 'Join the stampede', () => void this.meet(), 'Thunder'); return this.offer; }
  async meet() { this.busy = true; const b = this.k.learner()?.p.scores?.stampede, n = await this.card(WHO, `${b ? `Your best time is ${(b / 10).toFixed(1)} seconds! ` : ''}My herd wants to RUN! Climb on the last one, and hop from back to back, all the way up to me!`, ['Run!', 'Not now']); this.busy = false; if (n === 0) this.start(); }
  start() {
    const L = this.k.learner(); if (!L) return; let n = 0; const free = [...this.herd], take = (row: number, lane: number) => { const b = free.pop()!; b.row = row; b.lane = lane; b.s = GAP * row; b.u = lane * LANE; b.hop = 0; b.off = 0; b.size = 1; b.k = (row * 2 + lane + 4) % 3; return b; }, first = take(0, 0); ROWS.forEach((q, i) => { const a = q ? [-1, 0, 1] : pick([[-1, 0], [0, 1], [-1, 1]]); for (const l of a) { take(i + 1, l); n++; } });
    // the others run along outside, and behind
    free.forEach((b, i) => { b.row = -1; b.s = -GAP * (0.6 + Math.floor(i / 2)) - (i % 2) * 3; b.u = (i % 2 ? 1 : -1) * (LANE * 0.9); }); void n; this.pace = 2; Object.assign(this.th, { run: true, s: GAP * (ROWS.length + 1), beat: 0 });
    this.game = { row: 0, on: first, t: 0, wait: 2.4, sel: 0, jump: null, q: null, qRow: 0, gone: [], tries: 0, t0: 0, rights: 0, done: 0, held: 0 }; this.aim(); let wasL = 0, was = true; const P = this.k.player, me = V(); P.setSolid(false); say('Hold on! Everybody RUN!', WHO.v); this.k.title('STAMPEDE!'); { const y = RUN.at(0).yaw; this.k.cam.yaw = y + PI; this.k.cam.manualT = 9; }
    this.k.S.hold = { verb: '', how: 'stampede', off: () => this.quit(), step: (dt, x, _y, push) => {
      const G = this.game; if (!G) return false; const tap = push && !was, side = x < -0.5 ? -1 : x > 0.5 ? 1 : 0; was = push; if (side && side !== wasL) this.choose(side); wasL = side; if (G.wait > 0) G.wait -= dt; else if (!G.done) G.t += dt; if (tap && !G.jump && G.wait <= 0 && !G.done) this.jump();
      const J = G.jump; if (J) { J.t = Math.min(1, J.t + dt / 0.62); this.back(J.to, me); const k = J.t, y = J.y + (me.y - J.y) * k + Math.sin(PI * k) * 2.6; P.carry = { x: J.x + (me.x - J.x) * k, y, z: J.z + (me.z - J.z) * k, facing: this.yawOf(J.to) }; P.act = { emo: 'laugh', cheer: 1 }; if (J.t >= 1) { G.jump = null; this.land_(J.to, J.ok); } }
      else { this.back(G.on, me); P.carry = { x: me.x, y: me.y, z: me.z, facing: this.yawOf(G.on) }; P.act = { emo: G.done ? 'laugh' : 'happy', cheer: G.done ? 1 : 0.35 }; }
      return true; }, view: () => { const c = P.carry; return c ? { p: this.a.set(c.x, c.y - 0.6, c.z), h: c.facing, v: 11, far: 3.1, chase: true } : null; } };
  }
  private yawOf(b: Beast) { return RUN.at(b.s, b.u).yaw; }
  /** who runs in the next row, from left to right as the child sees it */
  private next() { const G = this.game!; return this.herd.filter((b) => b.row === G.row + 1).sort((a, b) => a.lane - b.lane); }
  private aim() { const G = this.game!, l = this.next(); if (!l.length) return; G.sel = l.reduce((b, q, i) => (Math.abs(q.lane - G.on.lane) < Math.abs(l[b].lane - G.on.lane) ? i : b), 0); if (ROWS[G.row] === 1) { G.q = this.ask(); G.qRow = G.row + 1; G.gone = [false, false, false]; G.tries = 0; G.t0 = performance.now(); if (G.q) { this.plates.forEach((p, i) => p.write(G.q!.answers[i])); say(G.q.say, WHO.v); } } }
  private choose(d: number) { const G = this.game!, l = this.next(); let i = G.sel + d; while (l[i] && G.q && G.gone[l[i].lane + 1]) i += d; if (l[i]) G.sel = i; }
  private jump() {
    const G = this.game!, P = this.k.player, c = P.carry!; if (G.row >= ROWS.length) { // the last hop: onto Thunder
      G.done = 0.01; const from = V(c.x, c.y, c.z); let t = 0; P.act = { emo: 'laugh', cheer: 1 }; const hold = this.k.S.hold!; const step = hold.step.bind(hold); void step; hold.step = (dt) => { t += dt; const k = Math.min(1, t / 0.8), q = this.thunder.onBack(0.1, V(), 0.2), yaw = this.th.yaw; P.carry = null; P.seat = { x: from.x + (q.x - from.x) * k, y: from.y + (q.y - from.y) * k + Math.sin(PI * k) * 3, z: from.z + (q.z - from.z) * k, facing: yaw }; P.act = { emo: 'laugh', cheer: 1 }; if (k >= 1 && G.done < 0.1) { G.done = 1; this.won(); } return !!this.game; }; hold.view = () => ({ p: this.a.set(P.seat?.x ?? c.x, (P.seat?.y ?? c.y) - 0.8, P.seat?.z ?? c.z), h: this.th.yaw, v: 11, far: 3.6, chase: true }); return; }
    const l = this.next(), to = l[Math.min(G.sel, l.length - 1)]; if (!to) return; const ok = !G.q || G.q.right === to.lane + 1; G.jump = { to, t: 0, ok, x: c.x, y: c.y, z: c.z }; G.held = 0; this.k.sp.burst(this.b.set(c.x, c.y, c.z), 10, [0xffffff, 0xffe14d], 3, 0.1);
  }
  private land_(b: Beast, ok: boolean) {
    const G = this.game!, L = this.k.learner(), p = this.back(b, V()); if (!ok) { // it sneezes, and the child flies back
      b.hop = 0.9; G.gone[b.lane + 1] = true; G.tries++; say(pick(['Ha... ha... HATSCHOO!', 'Achoo! Not me!', 'Aaa... CHOO!']), monsterVoice(20 + b.k * 9, 1.5)); this.k.title('ACHOO!'); this.k.sp.burst(p, 40, [0xbfffb0, 0x8fe07a, 0xffffff], 7, 0.16); this.k.cam.kick(0.1, 0.35); G.jump = { to: G.on, t: 0, ok: true, x: p.x, y: p.y, z: p.z }; const l = this.next(), i = l.findIndex((q) => !G.gone[q.lane + 1]); if (i >= 0) G.sel = i; return; }
    if (b === G.on) return; b.hop = 0; G.on = b; G.row = b.row; this.k.sp.burst(p, 16, [0xffe14d, 0xffffff], 3.4, 0.12); this.k.cam.kick(0.04, 0.2); if (G.q) { if (L) L.answer(G.q.a, G.tries === 0, G.tries > 0, performance.now() - G.t0); if (!G.tries) { G.rights++; this.k.sp.firework(p.clone().setY(p.y + 9)); } G.q = null; this.plates.forEach((q) => q.hide()); say(pick(['Yes! Keep going!', 'Right! Yee haw!', 'That is it! Hop hop hop!']), WHO.v); } if (G.row >= ROWS.length) { this.k.title('NOW JUMP TO THUNDER!'); return; } this.aim();
  }
  private won() {
    const G = this.game!, k = this.k, t = G.t, n = 6 + G.rights * 2, p = k.player.mesh.position; topCard.clear(); this.ring.visible = false; k.title('YEE HAW!'); k.cam.kick(0.2, 0.6); this.th.joy = 5; k.sp.rain(p, 90, 6); for (let i = 0; i < 4; i++) k.sp.firework(this.b.set(p.x + (i - 1.5) * 8, p.y + 12 + i * 2, p.z)); this.cheer(); say('Yee haw! You did it! You are the king of the stampede!', WHO.v); for (const b of this.herd) b.hop = 0.6 + Math.random();
    setTimeout(() => { if (this.game === G) void (async () => { const rec = this.best_('stampede', Math.round(t * 10), true), hat = this.find('stampede') && k.gift('dino-horns'); k.pay(n); const i = await this.card(WHO, `${t.toFixed(1)} seconds${rec ? ', your best time' : ''}! ${G.rights} of 5 at the first try. +${n} coins.${hat ? ' And you get your own HORNS! They are in your closet.' : ''}`, ['Again!', 'Hop off'], `You did it! ${hat ? 'And now you have horns like me!' : 'What a ride!'}`); this.quit(); if (i === 0) this.start(); })(); }, 4200);
  }
  quit() { const G = this.game; if (!G) return; this.game = null; topCard.clear(); this.ring.visible = false; this.plates.forEach((p) => p.hide()); const P = this.k.player; P.carry = null; P.seat = null; P.act = null; P.setSolid(true); this.k.S.hold = null; for (const b of this.herd) { b.row = -1; b.off = 0; } this.lap = 60; this.th.run = false; const x = this.th.x - 3, z = this.th.z + 3; P.teleport(BX + x, by(x, z) + 0.1, BZ + z, 1.2); }

  // ---------- every frame ----------
  update(dt: number, kid: THREE.Vector3, eye: THREE.Vector3) {
    this.near = Math.hypot(kid.x - BX, kid.z - BZ - 50); const show = this.near < 380; this.g.visible = show; if (!show) return; this.t += dt; const G = this.game, t = this.t;
    // on their own they graze and walk, and now and then they all run a round
    if (!G) { if (this.lap > 0) this.lap -= this.pace * dt; else { this.rest -= dt; if (this.rest < 0 && this.near < 150) { this.rest = 55 + Math.random() * 40; this.lap = RUN.len * 1.05; } } } const want = G ? (G.wait > 0 ? 6 : FAST) : this.lap > 0 ? FAST : 0.9; this.pace += (want - this.pace) * Math.min(1, dt * 1.3); const v = this.pace, fast = clamp((v - 2) / 7, 0, 1);
    for (const p of this.packs) p.begin(); let close = 1e9; for (const b of this.herd) {
      b.s += v * dt; b.hop = Math.max(0, b.hop - dt * 1.6); b.beat += dt * (0.55 + v * 0.115) * (0.94 + (b.ph % 1) * 0.12); let u = b.u; if (G) { if (b.row > 0) u = b.lane * LANE + (ROWS[b.row - 1] ? 0 : Math.sin(t * 0.8 + b.ph) * 0.9); else if (b.row < 0) u = b.u + Math.sin(t * 0.7 + b.ph) * 0.8; if (G && b.row >= 0 && b.row < G.row - 2) b.s -= dt * 3; } else u = b.u + Math.sin(t * 0.3 + b.ph) * 0.7 * (1 - fast); if (!G) b.u += (clamp(b.u, -5.4, 5.4) - b.u) * dt; const keep = b.u; b.u = G && b.row > 0 ? u : b.u; const p = this.at(b.s, u), yaw = (p as unknown as { yaw: number }).yaw; close = Math.min(close, (p.x - kid.x) ** 2 + (p.z - kid.z) ** 2); this.packs[b.k].put(p.x, p.y + this.lift(b), p.z, yaw, b.beat, b.size, Math.sin(b.beat * TAU * 1) * 0.05 * fast); if (fast > 0.4 && Math.random() < dt * 2.4 && this.near < 170) this.k.fx.dust(this.b.set(p.x - Math.sin(yaw) * 2, p.y + 0.2, p.z - Math.cos(yaw) * 2), 0.9, 0xc79a5e); if (!(G && b.row > 0)) b.u = keep;
      // whoever stands in the way flies over their backs
      if (!G && fast > 0.5 && this.bump <= 0 && !this.k.S.hold && !this.k.player.seat && !this.k.player.carry && Math.abs(kid.y - p.y) < 2 && Math.hypot(p.x + Math.sin(yaw) * 1.8 - kid.x, p.z + Math.cos(yaw) * 1.8 - kid.z) < 2.1) { this.bump = 1.4; this.k.player.bounce(13); this.k.player.knock(Math.sin(yaw) * 5 + Math.cos(yaw) * 9, Math.cos(yaw) * 5 - Math.sin(yaw) * 9); this.k.cam.kick(0.12, 0.35); this.k.sp.burst(this.b.copy(kid), 20, [0xffe14d, 0xffffff], 5, 0.13); say(pick(['Whoops! Sorry!', 'Boing! Coming through!', 'Beep beep! Stampede!']), monsterVoice(17 + b.k * 8, 1.4)); } }
    for (const p of this.packs) p.end(); this.bump = Math.max(0, this.bump - dt); if (fast > 0.4 && !G) { const d = Math.sqrt(close); if (d < 60 && Math.random() < dt * 5) this.k.cam.kick(0.05 * (1 - d / 60), 0.3); }
    // Thunder
    { const T = this.th, g = this.thunder.g; T.joy = Math.max(0, T.joy - dt); if (T.run && G) { T.s += v * dt; const p = this.at(T.s, 0), y = (p as unknown as { yaw: number }).yaw; g.position.copy(p); T.yaw = y; g.rotation.y = y; } else { T.run = false; T.x = -50; T.z = 20; T.yaw = turn(T.yaw, 1.4, dt * 2); g.position.set(BX + T.x, by(T.x, T.z), BZ + T.z); g.rotation.y = T.yaw; } const d = Math.atan2(kid.x - g.position.x, kid.z - g.position.z) - T.yaw; this.thunder.pose(dt, { walk: T.run ? v / 6.2 : 0, happy: T.joy > 0 ? 0.5 : 0, yaw: T.run ? 0 : clamp(Math.atan2(Math.sin(d), Math.cos(d)), -0.9, 0.9), mouth: T.joy > 0 ? 0.6 : 0, up: T.run ? 0.2 : 0 }); }
    if (!G) return; const cam = this.k.cam.camera; void eye;
    if (G.done) { this.ring.visible = false; return; } const l = this.next(), me = l[Math.min(G.sel, l.length - 1)], last = G.row >= ROWS.length; if (me || last) { const p = last ? this.thunder.onBack(0.1, V(), 0.3) : this.back(me, V()); this.ring.visible = !G.jump; this.ring.position.set(p.x, p.y + 0.35 + Math.sin(t * 7) * 0.12, p.z); this.ring.rotation.y = t * 2.2; } else this.ring.visible = false;
    if (G.q) for (const b of l) { const i = b.lane + 1; if (G.gone[i]) { this.plates[i].hide(); continue; } const p = this.back(b, V()), s = me === b ? 1.25 : 1; this.plates[i].at(p.x, p.y + 3.4, p.z, cam); this.plates[i].m.scale.setScalar(s * ss(0, 1, 1)); }
    G.held += dt; topCard.show(G.q ? this.line(G.q, G.gone) : null, `⏱ ${Math.floor(G.t)} &nbsp; ${'🟡'.repeat(Math.round((G.row / (ROWS.length + 1)) * 8))}${'⚪'.repeat(8 - Math.round((G.row / (ROWS.length + 1)) * 8))} 🦏`);
  }
  /** the right one's place in the row, for tests */ get right() { const G = this.game; return G?.q ? this.next().findIndex((b) => b.lane + 1 === G.q!.right) : -1; }
}
void BIG;
