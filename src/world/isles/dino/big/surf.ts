// LAVA SURF: Pebble, a small anky with sunglasses, lets the hot spring blow the child up to the rim of
// BIG BOOMER. From there it goes down the river of lava on a board of stone, twice round the volcano,
// which throws stars all the way: crystals to catch, rocks and jets of fire to steer round, jumps with
// somersaults, and signs that hang over the river: the next number, or the next letter of a word. At
// the end the river jumps into the sea, and so does the child.
import * as THREE from 'three';
import type { R } from '../../../../engine/physics';
import { clearView } from '../../../../engine/clearView';
import { say } from '../../../../audio/voice';
import { topCard } from '../../../../ui/topCard';
import type { Hold } from '../../../beach/house';
import { Kit, botGlow, type RoboTools, type World, pick, ss } from '../../robo/part';
import { Dino } from '../dinos';
import { BigPart, PI, Plate, SEA, TAU, V, clamp, turn, type Who } from './base';
import { FLOW, GEYSER, flowAt } from './plan';
import { BX, BZ, by, stick, wood, type Valley } from './land';

const WHO: Who = { name: 'PEBBLE', icon: '🏄', color: '#c2402a', v: { pitch: 1.25, rate: 1.1 } }, HALF = FLOW.wide - 0.75, LIFT = 0.42;
/** how far down the river is, metre by metre */
const LINE = (() => { const n = 900, l = [0], a = V(), b = V(); for (let i = 1; i <= n; i++) { const p = flowAt((i - 1) / n), q = flowAt(i / n); l.push(l[i - 1] + a.set(p.x, p.y, p.z).distanceTo(b.set(q.x, q.y, q.z))); } return l; })(), LEN = LINE[LINE.length - 1];
const tAt = (s: number) => { const v = clamp(s, 0, LEN); let a = 0, b = LINE.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (LINE[m] <= v) a = m; else b = m; } return (a + (v - LINE[a]) / (LINE[b] - LINE[a] || 1)) / (LINE.length - 1); };
/** a place on the river: metre, metres to the right (away from the volcano) */
const on = (s: number, u = 0, o = V()) => { const p = flowAt(tAt(s), u); o.set(BX + p.x, p.y + 0.28, BZ + p.z); return { o, yaw: p.a + PI / 2 }; };
/** the signs hang here */
const SIGNS = [78, 132, 186, 240, 294, 348].filter((s) => s < LEN - 24);
/** K = a jump, R = a rock, J = a jet of fire that comes and goes */
const THINGS: [string, number, number][] = [['R', 34, 1.2], ['K', 52, 0], ['R', 96, -1.3], ['J', 112, 0.9], ['K', 150, 0], ['R', 166, 1.4], ['J', 204, -0.9], ['R', 218, 1.1], ['K', 258, 0], ['J', 274, 1.2], ['R', 312, -1.2], ['J', 326, 0.8], ['K', 366, 0], ['R', 384, 1.2], ['R', 398, -1.1]].filter((o) => (o[1] as number) < LEN - 14) as [string, number, number][];
const GEMS: [number, number, number][] = (() => { const o: [number, number, number][] = []; for (let s = 14; s < LEN - 10; s += 3.1) { const i = Math.floor(s / 3.1), k = THINGS.find(([w, a]) => w === 'K' && s > a && s < a + 15); if (SIGNS.some((q) => Math.abs(q - s) < 9) || i % 9 > 5) continue; o.push([s, k ? 0 : Math.sin(s * 0.075) * 1.8, k ? 1.2 + 3.4 * Math.sin(PI * clamp((s - k[1]) / 15, 0, 1)) : 0.9]); } return o; })();
/** words for Caleb, one letter on every sign */
const WORDS = ['LAVA', 'DINO', 'SURF', 'ROCK', 'JUMP', 'STAR', 'FIRE', 'BEACH', 'SMOKE', 'SPLASH', 'HAPPY', 'TIGER', 'STONE', 'JELLY'];
export interface Wave { s: number; u: number; du: number; y: number; vy: number; v: number; score: number; flips: number; flip: number; hurt: number; row: number; list: string[]; got: string[]; right: number; opts: string[]; ok: number; end: boolean; word: string; air: boolean; safe: number }

export class LavaSurf extends BigPart {
  readonly pebble: Dino; readonly at = V(BX + GEYSER.x - 5.2, by(GEYSER.x - 5.2, GEYSER.z + 1.4), BZ + GEYSER.z + 1.4); private board = new THREE.Group(); private gems: THREE.InstancedMesh; private jets: THREE.InstancedMesh; private plates: Plate[]; wave: Wave | null = null; private got = new Set<number>(); private eye = V(); private look = V(); private cut = true; private busy = false; private dt = 0.016; private joy = 0; private wait = false;
  constructor(scene: THREE.Scene, R1: R, world: World, k: RoboTools, readonly valley: Valley) {
    super(scene, R1, world, k, 'lava surf'); this.pebble = new Dino({ kind: 'anky', body: 0xf26a3a, belly: 0xffe2b8, mark: 0xb83a2a, accent: 0xffd23f, eye: 0x2f7ac0, size: 1.25, pattern: 'spots', glasses: true, cute: 1.35 }); this.g.add(this.pebble.g); { const q = new Kit(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; q.ball(0.13, i % 2 ? 0xff5ca8 : 0xffffff, Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4); } this.put(q, null, this.pebble.head, wood).position.set(0, -0.42, -0.1); }
    { const q = new Kit(), L = new Kit(); q.ball(0.62, 0x3b3340, 0, 0, 0, { sy: 0.16, sz: 2.6 }).ball(0.5, 0x5a4c5e, 0, 0.05, 0, { sy: 0.15, sz: 2.75 }).cone(0.14, 0.4, 0x3b3340, 0, -0.16, -1.2, { rx: PI }); for (let i = 0; i < 3; i++) L.ball(0.1, 0xffc93a, 0, 0.12, -0.8 + i * 0.7, { sy: 0.25, sz: 2 }); this.put(q, L, this.board, wood); this.board.visible = false; this.g.add(this.board); }
    this.river(); const gem = new Kit(); gem.add(new THREE.OctahedronGeometry(0.34).scale(0.8, 1.25, 0.8), 0x7af2ff, 0, 0, 0); this.gems = this.crowd(gem.geo(), GEMS.length, botGlow, false); { const f = new Kit(); f.cyl(0.06, 0.62, 3.6, 0xffb02e, 0, 1.8, 0, {}, 12).cyl(0.04, 0.34, 4.2, 0xfff0a0, 0, 2.1, 0, {}, 10); for (let i = 0; i < 6; i++) f.ball(0.3, 0xff7a2a, Math.sin(i * 2.1) * 0.4, 0.5 + i * 0.44, Math.cos(i * 2.1) * 0.4); this.jets = this.crowd(f.geo(), THINGS.filter((o) => o[0] === 'J').length, botGlow, false); }
    this.plates = [0, 1, 2].map((i) => new Plate(this.g, i, 1.75)); this.g.traverse((o) => { o.userData.noCollide = true; });
  }
  /** jumps, rocks and arches in the river */
  private river() {
    const k = new Kit(), L = new Kit(), arch = new Kit(), al = new Kit(); for (const [w, s, u] of THINGS) { const { o: p, yaw } = on(s, u), sn = Math.sin(yaw), cs = Math.cos(yaw); if (w === 'K') { const n = 6; for (let i = 0; i < n; i++) { const q = on(s - 3.2 + i * 0.64, 0), h = 1.25 * (i / (n - 1)) ** 2; k.add(new THREE.BoxGeometry(4.6, 0.3, 0.78).rotateX(-0.42 * (i / (n - 1))), i % 2 ? 0x6b5a66 : 0x54464f, q.o.x, Math.max(q.o.y, p.y) + h, q.o.z, { ry: yaw }); } for (const e of [-1, 0, 1]) L.add(new THREE.BoxGeometry(0.7, 0.1, 0.26).rotateX(-0.4), 0xffe14d, p.x + cs * e * -1.3, p.y + 1.35, p.z + sn * e * 1.3, { ry: yaw }); }
      else if (w === 'R') { k.add(new THREE.IcosahedronGeometry(0.95, 1), 0x4a3f4a, p.x, p.y + 0.2, p.z, { ry: s, sy: 1.25 }).add(new THREE.IcosahedronGeometry(0.6, 1), 0x63525e, p.x + 0.6, p.y + 0.1, p.z + 0.3, { ry: s * 2 }); L.add(new THREE.TorusGeometry(1.05, 0.09, 6, 20).rotateX(PI / 2), 0xfff0a0, p.x, p.y + 0.06, p.z); }
      else k.cyl(0.55, 0.8, 0.3, 0x4a3f4a, p.x, p.y + 0.05, p.z, {}, 12); }
    for (const s of SIGNS) { const { o: p, yaw } = on(s), rx = -Math.cos(yaw), rz = Math.sin(yaw), W = FLOW.wide + 1.1, a = V(p.x - rx * W, p.y - 0.6, p.z - rz * W), b = V(p.x + rx * W, p.y - 0.6, p.z + rz * W); for (const q of [a, b]) { stick(arch, q, q.clone().setY(p.y + 4.4), 0.24, 0xefe6cf, 0.18); arch.ball(0.34, 0xefe6cf, q.x, p.y + 4.5, q.z); al.ball(0.16, 0xffb84a, q.x, p.y + 4.95, q.z); } stick(arch, a.clone().setY(p.y + 4.3), b.clone().setY(p.y + 4.3), 0.17, 0xd8cba8); } this.put(k, L, this.g, wood); this.put(arch, al, this.g, clearView(wood.clone()));
  }

  best(p: THREE.Vector3) { this.fresh(); if (this.k.S.hold || this.wave || this.busy || this.wait) return null; const d = Math.hypot(this.at.x - p.x, this.at.z - p.z); if (d < 4) this.set(this.at.x, this.at.y + 2.4, this.at.z, d, 'Talk to Pebble', () => void this.meet(), 'Pebble'); return this.offer; }
  async meet() { this.busy = true; this.joy = 2; const L = this.k.learner(), b = L?.p.scores?.lavasurf, how = this.math ? 'Count along with the signs!' : 'Spell the word on the signs!'; const n = await this.card(WHO, `${b ? `Your best: ${b} points! ` : ''}Duuude! The hot spring blows you up to the top. Then you surf ALL the way down on real lava. It only tickles! ${how}`, ['Blow me up!', 'Too hot'], `${b ? '' : 'Duuude! '}The hot spring blows you up to the top. Then you surf all the way down on real lava. Do not worry, it only tickles! ${how}`); this.busy = false; if (n === 0) this.start(); }
  start() { const k = this.k; if (!k.learner()) return; const p = V(BX + GEYSER.x, by(GEYSER.x, GEYSER.z) + 1, BZ + GEYSER.z), to = on(9).o.setY(on(9).o.y + LIFT); k.player.teleport(p.x, p.y, p.z, Math.atan2(to.x - p.x, to.z - p.z)); this.valley.blow = 2.6; k.title('WHOOOOSH!'); k.cam.kick(0.3, 0.9); say('Three, two, one, whoosh!', WHO.v); k.sp.burst(p, 90, [0xffffff, 0xbfefff, 0x7fd8f5], 11, 0.24, -6); this.fling(to, 26, 3.6, 3, () => this.ride(), () => this.home()); }
  /** the first sign's word or row of numbers */
  private task(): { list: string[]; word: string } { if (this.math) { const n = pick([3, 4, 6, 7, 8, 9]), from = pick([1, 2, 3]); return { list: SIGNS.map((_, i) => String(n * (from + i))), word: String(n) }; } const fit = WORDS.filter((w) => w.length <= SIGNS.length), w = pick(fit); return { list: w.split(''), word: w }; }
  private ride(): Hold {
    const { list, word } = this.task(), w: Wave = (this.wave = { s: 9, u: 0, du: 0, y: 1.5, vy: 0, v: 8, score: 0, flips: 0, flip: 0, hurt: 0, row: 0, list, got: [], right: 0, opts: [], ok: 0, end: false, word, air: false, safe: 0 }), P = this.k.player; this.got.clear(); P.setSolid(false); this.cut = true; this.board.visible = true; this.valley.erupt(60); this.next(); this.k.title(this.math ? `COUNT BY ${word}!` : `SPELL ${word}!`); say(this.math ? `Count by ${word}! ${list[0]}, then?` : `Spell ${word.toLowerCase()}!`, WHO.v); if (this.math) { w.got.push(list[0]); w.row = 0; this.next(); }
    let was = true; return { verb: '', how: 'lavasurf', off: () => this.quit(true), step: (dt, x, _y, push) => { if (this.wave !== w) return false; const tap = push && !was; was = push; this.surf(dt, x, tap); return this.wave === w; }, shot: () => this.film() };
  }
  /** which sign comes now, and what is on it */
  private next() { const w = this.wave!, i = w.row + (this.math ? 1 : 0), r = w.list[i]; if (r === undefined || w.row >= SIGNS.length) { w.opts = []; return; } const o = [r]; for (let q = 0; o.length < 3 && q < 60; q++) { const c = this.math ? String(+r + pick([-2, -1, 1, 2, 10, -10, +w.word - 1])) : pick([...'ABCDEFGHIKLMNOPRSTUW']); if (!o.includes(c) && +c !== 0 && !(this.math && +c < 1)) o.push(c); } w.right = Math.floor(Math.random() * 3); const [a, b, c] = o; w.opts = w.right === 0 ? [a, b, c] : w.right === 1 ? [b, a, c] : [b, c, a]; w.opts.forEach((t, q) => this.plates[q].write({ label: t })); }
  private film() {
    const w = this.wave!, p = on(w.s, w.u * 0.6), f = on(w.s + 9, w.u * 0.3), s = Math.sin(p.yaw), c = Math.cos(p.yaw), e = V(p.o.x - s * 7.2 - c * 1.6, p.o.y + 3.5 + w.y * 0.45, p.o.z - c * 7.2 + s * 1.6), a = V().copy(f.o).lerp(p.o, 0.45); a.y += 1.2 + w.y * 0.5; e.y = Math.max(e.y, by(e.x - BX, e.z - BZ) + 1.5); const k = this.cut ? 1 : Math.min(1, this.dt * 7); this.cut = false; this.eye.lerp(e, k); this.look.lerp(a, k); return { eye: this.eye, at: this.look, fov: 62 + clamp(w.v - 13, 0, 9) };
  }

  // ---------- down the river ----------
  private surf(dt: number, x: number, tap: boolean) {
    const w = this.wave!, k = this.k, P = k.player; this.dt = dt; w.hurt = Math.max(0, w.hurt - dt); w.safe = Math.max(0, w.safe - dt); const want = (11.5 + 5.5 * ss(0, LEN * 0.7, w.s)) * (w.hurt > 0 ? 0.55 : 1); w.v += (want - w.v) * Math.min(1, dt * 2); w.du += (x * 7.2 - w.du) * Math.min(1, dt * 7); w.u += w.du * dt; if (Math.abs(w.u) > HALF) { w.u = clamp(w.u, -HALF, HALF); w.du *= -0.3; } const was = w.s; w.s += w.v * dt;
    if (tap) { if (w.y <= 0) { w.vy = 7.2; w.air = false; } else if (w.air && w.y > 0.7) { w.flip += 1; w.flips++; w.score += 20; k.sp.burst(P.mesh.position, 16, undefined, 4, 0.14); if (w.flips % 3 === 1) say(pick(['Woohoo! Flip!', 'Radical!', 'Cowabunga!']), WHO.v); } }
    if (w.y > 0 || w.vy > 0) { w.vy -= 15 * dt; w.y = Math.max(0, w.y + w.vy * dt); if (!w.y) { w.vy = 0; if (w.air) { k.cam.kick(0.1, 0.25); k.sp.burst(P.mesh.position, 30, [0xffd23f, 0xff7a2a, 0xffffff], 5, 0.18, -8); } w.air = false; w.flip = 0; } } w.flip = Math.max(0, w.flip - dt * 1.7);
    // the jump at the very end, out over the sea
    if (w.s >= LEN) { this.over(); return; }
    for (const [q, s, u] of THINGS) if (was < s && w.s >= s) { if (q === 'K') { if (w.y < 1.4) { w.vy = 11.2; w.y = Math.max(w.y, 1.2); w.air = true; w.flip = 1; w.score += 10; k.title(pick(['WHEEE!', 'WOW!', 'WOOHOO!'])); } } else if (w.y < 1.1 && Math.abs(w.u - u) < 1.15 && w.safe <= 0 && (q === 'R' || this.jet(s) > 0.5)) { w.hurt = 0.9; w.safe = 1.4; w.vy = 5; w.y = 0.1; w.du = (w.u > u ? 1 : -1) * 6; k.cam.kick(0.16, 0.35); k.title(q === 'R' ? 'BONK!' : 'HOT HOT HOT!'); k.sp.burst(P.mesh.position, 34, q === 'R' ? [0x6b5a66, 0xffffff] : [0xffd23f, 0xff7a2a], 6, 0.2, -6); say(q === 'R' ? 'Ouch! My tail!' : 'Hot! Hot! My bottom!', WHO.v); } }
    GEMS.forEach(([s, u, h], i) => { if (this.got.has(i) || Math.abs(s - w.s) > 1.3 || Math.abs(u - w.u) > 1.25 || Math.abs(h - 0.9 - w.y) > 1.7) return; this.got.add(i); w.score += 5; k.sp.burst(on(s, u).o.setY(on(s, u).o.y + h), 9, [0x7af2ff, 0xffffff], 3, 0.12); });
    const S = SIGNS[w.row]; if (S !== undefined && w.opts.length && was < S && w.s >= S) { const me = w.u > 0.95 ? 2 : w.u < -0.95 ? 0 : 1, r = w.opts[w.right], ok = me === w.right; w.got.push(r); if (ok) { w.ok++; w.score += 50; w.v += 4; k.sp.burst(P.mesh.position, 50, [0x8fff9a, 0xffe14d, 0xffffff], 7, 0.16); say(`${this.math ? r : r.toLowerCase()}!`, WHO.v); k.title(`${r}!`); } else { w.hurt = 0.5; k.sp.burst(P.mesh.position, 30, [0x6b5a66, 0xff9a3f], 5, 0.18, -6); say(`It was ${this.math ? r : r.toLowerCase()}!`, WHO.v); k.ui.toast(`It was ${r}`, 1.8); } w.row++; this.next(); if (!w.opts.length) { const all = this.math ? w.got.join(', ') : w.word.toLowerCase(); setTimeout(() => this.wave === w && say(this.math ? `${all}. You counted by ${w.word}!` : `${all}!`, WHO.v), 900); k.sp.firework(P.mesh.position.clone().add(V(0, 9, 0))); } }
    this.pose(dt); if (Math.random() < dt * 30 && w.y < 0.2) k.sp.burst(this.board.position, 1, [0xffd23f, 0xff7a2a], 3, 0.16, -5);
  }
  private pose(dt: number) {
    const w = this.wave!, P = this.k.player, p = on(w.s, w.u), y = p.o.y + LIFT + w.y + Math.sin(w.s * 0.5) * 0.06 * (w.y ? 0 : 1), dn = Math.atan2(on(w.s + 1).o.y - on(w.s - 1).o.y, 2), face = p.yaw - w.du * 0.05, B = this.board; B.position.set(p.o.x, y - 0.12, p.o.z); const k = 1 - w.flip, a = w.flip > 0 ? k * TAU : 0; B.rotation.set(-dn - a - w.vy * 0.03 * (w.y ? 1 : 0), face, w.du * 0.055, 'YXZ'); void dt;
    if (w.flip > 0 && w.y > 0.3) { P.carry = null; this.q.setFromEuler(this.e.set(-a, face, 0, 'YXZ')); P.seat = { x: p.o.x, y: y + 0.75, z: p.o.z, facing: face }; P.orient = this.q; P.act = { emo: 'laugh', cheer: 1 }; } else { P.seat = null; P.orient = null; P.carry = { x: p.o.x, y, z: p.o.z, facing: face + 1.15 - w.du * 0.03 }; P.act = { emo: w.hurt > 0 ? 'surprised' : 'happy', cheer: 0.55 + Math.sin(w.s * 0.4) * 0.12 }; }
  }
  /** a jet of fire comes and goes: 0 = away, 1 = high */
  private jet(s: number) { return ss(-0.1, 0.35, Math.sin(this.t * 2.1 + s)); }
  /** the river is over: a last big jump into the sea */
  private over() {
    const w = this.wave!, k = this.k, a = on(LEN), dx = Math.sin(a.yaw), dz = Math.cos(a.yaw), P = k.player; w.end = true; this.wave = null; this.wait = true; this.board.visible = false; topCard.clear(); this.plates.forEach((q) => q.hide()); P.carry = null; P.seat = null; P.orient = null; P.act = null; P.position; k.title('CANNONBALL!'); say('Cannonballll!', WHO.v); this.valley.erupt(6); P.teleport(a.o.x + dx * 6, a.o.y + 3.2, a.o.z + dz * 6, a.yaw); const to = V(a.o.x + dx * 50, SEA - 0.4, a.o.z + dz * 50); this.fling(to, 13, 2.7, 3, () => { this.splash(to.x, to.z, 1.6); k.cam.kick(0.25, 0.6); setTimeout(() => void this.done(w), 1300); return null; });
  }
  private async done(w: Wave) { const k = this.k, first = this.find('surf'), hat = first && k.gift('dino-flame'), rec = this.best_('lavasurf', w.score), n = 4 + w.ok + Math.floor(w.score / 90); k.pay(n); this.joy = 4; const how = this.math ? `${w.ok} of ${SIGNS.length} numbers` : `${w.ok} of ${w.list.length} letters`; const i = await this.card(WHO, `${rec ? 'NEW RECORD! ' : ''}${w.score} points! ${w.flips} somersaults, ${this.got.size} crystals and ${how}. +${n} coins.${hat ? ' And this is for you: hair made of FIRE! It is in your closet.' : ''}`, ['Again!', 'That was hot'], `Whoa! ${w.score} points! ${hat ? 'And this is for you: hair made of fire!' : 'You are a real lava surfer!'}`); this.wait = false; if (i === 0) this.start(); }
  quit(home = false) { if (!this.wave) return; const P = this.k.player; this.wave = null; this.board.visible = false; topCard.clear(); this.plates.forEach((q) => q.hide()); P.carry = null; P.seat = null; P.orient = null; P.act = null; P.setSolid(true); this.k.S.hold = null; this.valley.boom = 0; if (home) this.home(); }
  /** back next to Pebble */
  private home() { const x = this.at.x - 2.6, z = this.at.z + 1; this.k.player.teleport(x, by(x - BX, z - BZ) + 0.1, z, 1.3); }

  // ---------- every frame ----------
  update(dt: number, kid: THREE.Vector3) {
    this.near = Math.hypot(kid.x - BX, kid.z - BZ); const show = this.near < 400; this.g.visible = show; if (!show) return; this.t += dt; const t = this.t, w = this.wave; this.joy = Math.max(0, this.joy - dt);
    const d = this.pebble, a = Math.atan2(kid.x - this.at.x, kid.z - this.at.z), near = Math.hypot(kid.x - this.at.x, kid.z - this.at.z) < 14; d.g.position.copy(this.at); d.g.rotation.y = near ? turn(d.g.rotation.y, a, dt * 3) : turn(d.g.rotation.y, -1.9 + Math.sin(t * 0.3) * 0.3, dt * 2); d.pose(dt, { happy: this.joy > 0 ? 1 : near ? 0.35 : 0.12, mouth: this.joy > 0 && Math.sin(t * 12) > 0 ? 0.7 : 0, whip: Math.sin(t * 1.4) * 0.3 });
    const near2 = Math.hypot(kid.x - BX - 76, kid.z - BZ + 46) < 170 || !!w; this.gems.visible = this.jets.visible = near2; if (near2) { GEMS.forEach(([s, u, h], i) => { const o = on(s, u, this.a).o; this.q.setFromEuler(this.e.set(0, t * 2.4 + i, 0)); this.gems.setMatrixAt(i, this.m4.compose(o.setY(o.y + h + Math.sin(t * 2.6 + i) * 0.1), this.q, this.b.setScalar(w && this.got.has(i) ? 0 : 1))); }); this.gems.instanceMatrix.needsUpdate = true; let n = 0; for (const [q, s, u] of THINGS) if (q === 'J') { const o = on(s, u, this.a).o, h = this.jet(s); this.q.setFromEuler(this.e.set(0, t * 9, 0)); this.jets.setMatrixAt(n++, this.m4.compose(o, this.q, this.b.set(0.7 + h * 0.4, h * (0.92 + Math.sin(t * 30) * 0.08) + 0.02, 0.7 + h * 0.4))); } this.jets.instanceMatrix.needsUpdate = true; }
    if (w) { const S = SIGNS[w.row], cam = this.k.cam.camera, show2 = S !== undefined && w.opts.length > 0 && S - w.s < 46; [-1.9, 0, 1.9].forEach((u, i) => { if (!show2) return this.plates[i].hide(); const o = on(S, u, this.a).o; this.plates[i].at(o.x, o.y + 2.9, o.z, cam); }); const m = this.math, line = m ? `${w.got.join(', ')}${w.opts.length ? ', <b>?</b>' : ''}` : w.list.map((c, i) => (i < w.got.length ? c : '_')).join(' '); topCard.show(`${m ? '' : `<span style="font-size:.8em;opacity:.8">${w.word}</span><br>`}<span style="letter-spacing:${m ? 0 : 6}px">${line}</span>`, `💎 ${w.score}`); }
  }
  /** where the right sign is, for tests */ get right() { const w = this.wave; return w && w.opts.length ? [-1.9, 0, 1.9][w.right] : null; }
  /** what stands in the way soon, for tests */ get ahead() { const w = this.wave; return w ? THINGS.find(([q, s]) => q !== 'K' && s > w.s && s < w.s + 9) ?? null : null; }
}
