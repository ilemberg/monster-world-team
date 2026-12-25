// Friends in the sea. Only the child starts anything here (ilya found the fish annoying when they all
// came up and asked to be petted): three silly fish swim about in the distance and mind their own
// business. F / △ throws fish food: then they and every school around come to eat, and E pets one or
// plays with a friend. Without food E only pets a fish the child swam up to and stopped at. A petted
// fish swims along for two minutes, two at most, and leaps when the child jumps. A friend can play:
// three answer bubbles, catch me, or the fish show. Tubby, the big round one, can be ridden and leaps
// high. All the numbers here are metres and seconds.
import * as THREE from 'three';
import { fishGeo, seaLit, soapBubble, uFood, uKid } from './reef';
import { giantGeo } from './seaLife';
import { FISH, fishGeometry, type FishKind } from './fish/kinds';
import { gateQuestion, type GateQ } from './isles/race/gates';
import { monsterVoice, say } from '../audio/voice';
import { plainSounds } from '../audio/speech/sounds';
import type { Usable } from './interiors';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import type { Player } from '../actors/player';
import type { Learner } from '../learn/engine';
import type { LearnUi } from '../ui/learnUi';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2, rand = (a: number, b: number) => a + Math.random() * (b - a), pick = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)], turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** the twelve who want to be friends */
export const PALS = ['sock', 'gum', 'banana', 'button', 'pencil', 'pizza', 'unicorn', 'rocket', 'cactus', 'both', 'trumpet', 'hammer'];
const LOVE = [0xff5c8a, 0xff9ec4, 0xffffff], WATER = [0xd8fbff, 0x9fe8ff, 0xffffff], CRUMB = [0xffd23f, 0xff9f3f, 0xff6ad5, 0x9be15d], ROW = 2, SHOW = 60, /** how many are around at the same time */ AROUND = 3;

interface Pal { k: FishKind; g: THREE.Group; p: THREE.Vector3; v: THREE.Vector3; yaw: number; size: number; mode: 'roam' | 'look' | 'row' | 'flee' | 'bye'; t: number; home: THREE.Vector3; ph: number; joy: number; /** below 0: waits for its turn to leap; 0..1: in the air */ air: number | null; seed: number; side: number; /** its place beside the child while it looks */ slot: number }
export interface SeaTools { ui: LearnUi; sp: Sparkles; fx: Particles; player: Player; learner: () => Learner | null; pay: (n: number) => void; floor: (x: number, z: number) => number | null; top: number; pad: () => boolean; /** the card at the top of the screen */ card: (html: string | null) => void }

export class SeaFriends {
  readonly group = new THREE.Group(); readonly pals: Pal[] = []; /** the child sits on Tubby */ riding = false; /** the right bubble (for tests) */ right = -1; readonly bubbles: { g: THREE.Group; tex: THREE.CanvasTexture; sign: THREE.Mesh; on: boolean; pop: number }[] = [];
  game: 'quiz' | 'tag' | 'show' | null = null;
  private tubby: { g: THREE.Group; p: THREE.Vector3; yaw: number; ph: number; lean: number }; private school: THREE.InstancedMesh; private show = { t: -1, c: V(), f: V(), s: 1 }; private spots: { p: THREE.Vector3; from: THREE.Vector3 }[] = [];
  private t = 0; private wet = 0; private trail: THREE.Vector3[] = []; private still = 0; private food = { t: 0, cool: 0 }; private was = false; private cool = 0; private rest = 0; private turnNo = 0; private quiz: (GateQ & { t0: number; tries: number; wait: number }) | null = null; private runner: Pal | null = null; private hops = 0; private fired = false; private air = 0; private eye = V(0, 0, 0); private sight = V(0, 0, 1); private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler();

  constructor(parent: THREE.Object3D, private k: SeaTools) {
    const G = this.group; parent.add(G); G.visible = false; G.userData.noCollide = true; const skin = seaLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), { glow: 0.16, wag: 0.5 }), big = seaLit(new THREE.MeshStandardMaterial({ color: 0xffa23f, vertexColors: true, roughness: 0.45 }), { glow: 0.22, wag: 0.12 });
    PALS.forEach((id, i) => { const kind = FISH.find((f) => f.id === id)!, g = new THREE.Group(), m = new THREE.Mesh(fishGeometry(kind), skin); m.userData.noCollide = true; g.add(m); G.add(g); const size = 1.15 + (i % 4) * 0.18; g.scale.setScalar(size); this.pals.push({ k: kind, g, p: V(0, -900, 0), v: V(), yaw: 0, size, mode: 'roam', t: 0, home: V(), ph: i * 1.7, joy: 0, air: null, seed: 40 + i * 7, side: i % 2 ? 1 : -1, slot: i % 3 }); });
    { const g = new THREE.Group(), m = new THREE.Mesh(giantGeo(), big); m.userData.noCollide = true; g.add(m); m.scale.setScalar(1.55); G.add(g); this.tubby = { g, p: V(0, -900, 0), yaw: 0, ph: 0, lean: 0 }; }
    this.school = new THREE.InstancedMesh(fishGeo(true), seaLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), { glow: 0.5 }), SHOW); this.school.frustumCulled = false; this.school.userData.noCollide = true; const c = new THREE.Color(); for (let i = 0; i < SHOW; i++) { this.school.setColorAt(i, c.setHSL(i / SHOW, 0.9, 0.6)); this.school.setMatrixAt(i, this.m4.makeScale(0, 0, 0)); this.spots.push({ p: V(), from: V() }); } this.school.count = 0; G.add(this.school);
    const ball = new THREE.SphereGeometry(1.5, 26, 18), soap = soapBubble(), plate = new THREE.PlaneGeometry(1.9, 1.9);
    for (let i = 0; i < 3; i++) { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group(), b = new THREE.Mesh(ball, soap), sign = new THREE.Mesh(plate, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false })); sign.renderOrder = 7; b.renderOrder = 6; b.userData.noCollide = sign.userData.noCollide = true; g.add(b, sign); g.visible = false; G.add(g); this.bubbles.push({ g, tex, sign, on: false, pop: 0 }); }
  }

  // ---------- small helpers ----------
  private deep(x: number, z: number) { const f = this.k.floor(x, z); return f == null ? 0 : this.k.top - f; }
  /** keeps a height between the sand and the waves */
  private inside(x: number, y: number, z: number, r = 0.8) { const f = this.k.floor(x, z) ?? this.k.top - 3; return cl(y, f + r, Math.max(f + r, this.k.top - r)); }
  private get row() { return this.pals.filter((f) => f.mode === 'row'); }
  private met(id: string) { return !!this.k.learner()?.p.found?.includes('sea:' + id); }
  get friends() { return PALS.filter((id) => this.met(id)).length; }
  private find(id: string) { const L = this.k.learner(); if (!L) return false; const l = (L.p.found ??= []); if (l.includes('sea:' + id)) return false; l.push('sea:' + id); L.save(); return true; }
  private talk(f: Pal, text: string) { if (this.cool > 0) return; this.cool = 1.6; say(text, monsterVoice(f.seed, 0.7)); }
  /** the few who are around now: first the ones the child has not met */ private around = new Set<Pal>(); private gapT = 0;
  private invite() { const l = this.pals.filter((f) => f.mode !== 'row' && f.mode !== 'flee' && !this.around.has(f)); const fresh = l.filter((f) => !this.met(f.k.id)), f = pick(fresh.length ? fresh : l); if (!f) return; this.around.add(f); f.mode = 'roam'; if (!this.place(f)) this.around.delete(f); }
  /** it goes away and somebody else comes some time later */ private leave(f: Pal) { this.around.delete(f); if (f.mode !== 'row') { f.mode = 'roam'; f.g.visible = false; f.p.y = -900; } this.gapT = rand(8, 16); }
  private place(f: Pal, near = 14, far = 30) { const P = this.k.player.mesh.position; for (let i = 0; i < 12; i++) { const a = rand(0, TAU), r = rand(near, far), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (this.deep(x, z) < 3) continue; f.home.set(x, this.inside(x, P.y + rand(-2, 1.5), z, 1), z); f.p.copy(f.home); f.v.set(0, 0, 0); f.mode = 'roam'; f.air = null; f.g.visible = true; return true; } f.g.visible = false; f.p.y = -900; return false; }

  // ---------- what the button does ----------
  private petU: Usable = { p: V(), reach: 4, name: 'fish', verb: () => 'Pet the fish', use: () => { if (this.aim) this.pet(this.aim); } }; private aim: Pal | null = null;
  private playU: Usable = { p: V(), reach: 4, name: 'fish friend', verb: () => 'Play with your fish friend', use: () => { if (this.aim) this.play(this.aim); } };
  private rideU: Usable = { p: V(), reach: 6, name: 'Tubby', verb: () => 'Ride the big fish', use: () => this.mount() };
  private offU: Usable = { p: V(), reach: 9, name: 'Tubby', verb: () => 'Get off', use: () => this.off() };
  best(): Usable | null {
    const P = this.k.player, me = P.mesh.position; if (!this.group.visible || this.game || !P.swimming) return null; if (this.riding) { if (!P.diving) return null; this.offU.p.copy(me).add(V(0, 1.8, 0)); return this.offU; }
    // only a child who called them with food, or who stopped right next to one, is asked anything
    const called = this.food.t > -9, calm = P.diving && this.still > 0.8, T = this.tubby, td = T.p.distanceTo(me) - 1.9;
    if (T.g.visible && (called || this.still > 0.4) && td < (P.diving ? 2.6 : 1.4)) { this.rideU.p.copy(T.p).add(V(0, 2.2, 0)); return this.rideU; } if (!called && !calm) return null;
    let d = called ? (P.diving ? 3.7 : 2.8) : 2.4; this.aim = null; for (const f of this.pals) { if (!f.g.visible || f.mode === 'row' || f.mode === 'bye' || f.air != null) continue; const e = f.p.distanceTo(me); if (e < d) { d = e; this.aim = f; } }
    if (this.aim) { this.petU.p.copy(this.aim.p).add(V(0, 0.9, 0)); return this.petU; }
    if (called && this.rest <= 0) { d = 4; for (const f of this.row) { const e = f.p.distanceTo(me); if (e < d) { d = e; this.aim = f; } } if (this.aim) { this.playU.p.copy(this.aim.p).add(V(0, 0.9, 0)); return this.playU; } }
    return null;
  }
  private pet(f: Pal) {
    const k = this.k, at = f.p.clone(); f.joy = 1.6; k.sp.burst(at.clone().add(V(0, 0.5, 0)), 26, LOVE, 1.8, 0.12, 1.4); k.sp.burst(at, 14, WATER, 1.4, 0.09, -1.8); this.cool = 0; this.talk(f, pick([f.k.say, f.k.say, 'Hee hee! That tickles!'])); k.player.act = { emo: 'laugh', throwArm: 0.4 }; setTimeout(() => { if (k.player.act?.throwArm === 0.4) k.player.act = null; }, 700);
    const r = this.row; if (r.length >= ROW) { const o = r[0]; o.mode = 'bye'; o.t = 0; } f.mode = 'row'; f.t = this.t; this.around.delete(f); this.gapT = rand(8, 16); this.rest = Math.max(this.rest, 2.5);
    if (this.find(f.k.id)) { const n = this.friends; k.pay(2); k.ui.toast(n < PALS.length ? `🐟 The ${f.k.name} is your friend now! ${n} of ${PALS.length}` : '🐟 All twelve fish are your friends!', 3); if (n === PALS.length) this.prize(); }
  }
  private prize() { const L = this.k.learner(); if (!L || !this.find('all')) return; if (!L.p.owned.includes('suit-fish')) L.p.owned.push('suit-fish'); L.save(); this.k.pay(20); setTimeout(() => { this.k.ui.toast('🐠 You know every fish friend! +20 coins and a fish costume! It is in your closet.', 6); say('Now you are one of us! Blub blub!', monsterVoice(41, 0.7)); }, 2600); this.begin('show'); }
  /** food: every fish around comes to eat */
  feed() {
    const P = this.k.player, me = P.mesh.position; if (this.food.cool > 0) return; this.food.cool = 3; this.food.t = 7; const a = P.facing, x = me.x + Math.sin(a) * 3.4, z = me.z + Math.cos(a) * 3.4; uFood.value.set(x, this.inside(x, me.y + (P.diving ? 0.5 : -0.9), z, 1.2), z, uFood.value.w); P.act = { throwArm: 0.4, emo: 'laugh' }; setTimeout(() => { if (P.act?.throwArm === 0.4) P.act = null; }, 600);
    for (let i = 0; i < AROUND && this.around.size < AROUND; i++) this.invite(); for (const f of this.around) if (f.mode === 'roam' && f.p.distanceTo(me) > 20) this.place(f, 12, 18);
    let n = 0; for (const f of this.pals) if (f.g.visible && (f.mode === 'roam' || f.mode === 'look') && f.p.distanceTo(me) < 46) { f.mode = 'look'; f.t = 0; f.slot = n++ % 3; } if (n) { const f = this.pals.find((q) => q.mode === 'look')!; setTimeout(() => this.talk(f, pick(['Yum yum yum!', 'Snack time!', 'More, please! Blub!'])), 1500); }
  }

  // ---------- Tubby ----------
  private mount() { const P = this.k.player; this.riding = true; this.air = 0; this.cool = 0; say(pick(['Hop on! Hold tight!', 'Wheee! Let us go!']), monsterVoice(9, 1.6)); this.k.sp.burst(P.mesh.position, 24, WATER, 2.4, 0.1, -2); if (this.find('tubby')) this.k.pay(2); }
  off() { if (!this.riding) return; this.riding = false; this.k.player.lifted = 0; this.k.player.swimBoost = 1; this.k.player.flung = false; const T = this.tubby; T.p.y = this.inside(T.p.x, T.p.y - 1, T.p.z, 1.5); }

  // ---------- games ----------
  private play(f: Pal) { this.begin((['quiz', 'tag', 'quiz', 'show'] as const)[this.turnNo++ % 4], f); }
  begin(g: 'quiz' | 'tag' | 'show', f: Pal | null = this.row[0] ?? null) {
    const P = this.k.player, me = P.mesh.position, ahead = Math.atan2(this.sight.x, this.sight.z); this.stop(); this.food.t = 0;
    if (g === 'show') { const a = ahead, dist = 8.5; let deep = this.deep(me.x + Math.sin(a) * dist, me.z + Math.cos(a) * dist); const s = cl((deep - 1.6) / 6.4, 0.45, 1); this.show = { t: 0, c: V(me.x + Math.sin(a) * dist, 0, me.z + Math.cos(a) * dist), f: V(-Math.sin(a), 0, -Math.cos(a)), s }; const fl = this.k.floor(this.show.c.x, this.show.c.z) ?? this.k.top - 8; this.show.c.y = cl(me.y + 1.6, fl + 3.2 * s + 0.4, this.k.top - 3.2 * s - 0.4); for (const q of this.spots) { const b = rand(0, TAU); q.from.set(this.show.c.x + Math.sin(b) * 16, this.show.c.y - rand(0, 3), this.show.c.z + Math.cos(b) * 16); q.p.copy(q.from); } this.game = 'show'; say('Look! The fish show!', monsterVoice(f?.seed ?? 41, 0.7)); return; }
    if (!f) return;
    if (g === 'tag') { this.game = 'tag'; this.runner = f; this.hops = 0; f.mode = 'flee'; f.t = 9; this.cool = 0; this.talk(f, 'Catch me if you can!'); this.k.ui.toast('💨 Catch the fish!', 2.4); return; }
    const L = this.k.learner(); if (!L) return; const q = gateQuestion(L); this.quiz = { ...q, t0: performance.now(), tries: 0, wait: 0 }; this.game = 'quiz'; this.right = q.right;
    // three bubbles side by side in front of the child, where the water is deep enough
    let a = ahead; for (let i = 0; i < 8; i++) { const b = ahead + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.7, x = me.x + Math.sin(b) * 8, z = me.z + Math.cos(b) * 8; if (this.deep(x, z) > 3.4 && this.deep(x + Math.cos(b) * 4, z - Math.sin(b) * 4) > 3 && this.deep(x - Math.cos(b) * 4, z + Math.sin(b) * 4) > 3) { a = b; break; } }
    this.bubbles.forEach((b, i) => { const s = (1 - i) * 4, x = me.x + Math.sin(a) * 8 + Math.cos(a) * s, z = me.z + Math.cos(a) * 8 - Math.sin(a) * s; b.g.position.set(x, this.inside(x, me.y + 0.2, z, 1.4), z); b.g.visible = b.on = true; b.pop = 0; b.g.scale.setScalar(0.01); this.write(b.tex, q.answers[i].pic ?? q.answers[i].label, !!q.answers[i].pic); });
    const word = q.a.q.picture ? `<span class="pic">${q.a.q.picture}</span> ` : ''; this.k.card(word + (q.a.q.prompt || plainSounds(q.say, '🔊'))); this.cool = 0; this.talk(f, q.say); this.k.ui.toast('🫧 Swim into the right bubble!', 2.6);
  }
  private write(t: THREE.CanvasTexture, s: string, pic: boolean) { const x = (t.image as HTMLCanvasElement).getContext('2d')!; x.clearRect(0, 0, 256, 256); x.textAlign = 'center'; x.textBaseline = 'middle'; let h = pic ? 150 : 128; x.font = `700 ${h}px Fredoka, sans-serif`; while (x.measureText(s).width > 206 && h > 28) x.font = `700 ${(h -= 6)}px Fredoka, sans-serif`; x.fillStyle = 'rgba(255,255,255,0.93)'; x.beginPath(); x.arc(128, 128, 124, 0, TAU); x.fill(); x.fillStyle = '#23305a'; x.fillText(s, 128, 136); t.needsUpdate = true; }
  /** ends whatever game is on */
  stop() { if (this.game === 'quiz') { this.k.card(null); for (const b of this.bubbles) { b.on = false; if (!b.pop) b.pop = 0.01; } } if (this.runner) { this.runner.mode = 'row'; this.runner.t = this.t; this.runner = null; } if (this.game === 'show') this.school.count = 0; this.quiz = null; this.right = -1; this.game = null; this.rest = 14; this.show.t = -1; }
  private touch(i: number) {
    const q = this.quiz!, b = this.bubbles[i], L = this.k.learner(), good = i === q.right, f = this.row[0]; b.on = false; b.pop = 0.01; this.k.sp.burst(b.g.position, good ? 60 : 24, good ? undefined : WATER, good ? 5 : 2.4, 0.13, -1);
    if (!q.tries) L?.answer(q.a, good, false, performance.now() - q.t0); q.tries++;
    if (good) { this.k.pay(3); this.k.ui.toast('🫧 Yes! +3 coins', 2.4); this.k.player.act = { cheer: 1, emo: 'laugh' }; setTimeout(() => { if (this.k.player.act?.cheer) this.k.player.act = null; }, 1300); for (const o of this.row) o.joy = 1.4; this.cool = 0; if (f) this.talk(f, pick(['Yes! You are so smart!', 'Blub! That is right!', 'Hooray for you!'])); this.stop(); }
    else { this.cool = 0; if (f) this.talk(f, pick(['Pop! Not that one. Try again!', 'Oops, only air! Try again!'])); }
  }

  /** once a frame; `on` = the child may meet fish now (not in a story, not in a room, not in a boat) */
  update(dt: number, on: boolean, food: boolean, cam: THREE.Camera) {
    const k = this.k, P = k.player, me = P.mesh.position, T = this.tubby, dry = !P.swimming; this.t += dt; const t = this.t; cam.getWorldDirection(this.sight); this.eye.copy(cam.position);
    // riding, the child is out of the water for a moment with every leap
    if (this.riding && dry) { this.air += dt; if (this.air > 2.6 || !on) this.off(); } else this.air = 0;
    const sea = on && (P.swimming || this.riding) && this.deep(me.x, me.z) > 1.3; this.wet = sea ? 6 : this.wet - dt; uKid.value.set(me.x, me.y + 0.3, me.z, sea ? 1 : 0); this.food.t -= dt; this.food.cool -= dt; this.cool -= dt; this.rest -= dt; uFood.value.w += ((this.food.t > 0 && sea ? 1 : 0) - uFood.value.w) * Math.min(1, dt * 1.6);
    if (!on || this.wet <= 0) { if (this.group.visible) { this.stop(); this.off(); this.group.visible = false; this.trail = []; for (const f of this.pals) if (f.mode !== 'row') { f.p.y = -900; f.g.visible = false; } this.around.clear(); } this.was = false; return; }
    if (!this.group.visible) { this.group.visible = true; for (const f of this.pals) { f.p.y = -900; if (f.mode !== 'row') { f.mode = 'roam'; f.g.visible = false; } } this.around.clear(); for (let i = 0; i < AROUND; i++) this.invite(); T.p.y = -900; }
    this.gapT -= dt; if (this.around.size < AROUND && this.gapT <= 0) { this.invite(); this.gapT = 6; }
    if (sea && food && !this.fired && !this.game) this.feed(); this.fired = food; const called = this.food.t > -9; const speed = Math.hypot(P.vel.x, P.vel.z); this.still = speed < 1.2 ? this.still + dt : 0;
    if (this.food.t > 0.8 && Math.random() < dt * 9) k.sp.burst(V(uFood.value.x + rand(-0.5, 0.5), uFood.value.y + rand(0, 0.7), uFood.value.z + rand(-0.5, 0.5)), 5, CRUMB, 0.7, 0.07, -0.5);
    // the way the child came: the row of friends follows it
    if (!this.trail.length || this.trail[0].distanceTo(me) > 0.45) { this.trail.unshift(me.clone()); if (this.trail.length > 60) this.trail.pop(); }
    // a jump at the top: everybody jumps, one after the other
    const leap = !P.diving && P.vel.y > 2.6 && (P.swimming || this.riding); if (leap && !this.was) { let i = 0; for (const f of this.row) if (f.p.distanceTo(me) < 14 && f.air == null) f.air = -0.14 - 0.2 * i++; if (this.riding) { P.vel.y = 11.5; P.flung = true; k.fx.splash(me.clone().setY(k.top), k.top, 1.1); } } this.was = leap; if (P.flung && P.swimming && P.vel.y < 0.5) { P.flung = false; if (this.riding) k.fx.splash(me.clone().setY(k.top), k.top, 1.2); }

    // Tubby
    P.lifted = this.riding && !P.diving ? 0.72 : 0;
    if (this.riding) { P.swimBoost = 2.6; const f = P.facing, d = turn(f - T.yaw); T.yaw += d * Math.min(1, dt * 12); T.lean += (cl(-d * 2, -0.5, 0.5) - T.lean) * Math.min(1, dt * 6); T.p.set(me.x + Math.sin(f) * 0.5, me.y - 1.28, me.z + Math.cos(f) * 0.5); T.g.position.copy(T.p); T.g.rotation.set(dry ? cl(-P.vel.y * 0.07, -0.8, 0.8) : 0, T.yaw, T.lean, 'YXZ'); if (speed > 6 && Math.random() < dt * 14) k.sp.burst(T.p.clone().add(V(-Math.sin(f) * 2.4, 0, -Math.cos(f) * 2.4)), 3, WATER, 1, 0.1, -1.6); }
    else {
      if (T.p.distanceTo(me) > 55) { T.g.visible = false; for (let i = 0; i < 6; i++) { const a = rand(0, TAU), r = rand(14, 24), x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r; if (this.deep(x, z) < 4.5) continue; T.p.set(x, this.inside(x, me.y, z, 1.7), z); T.g.visible = true; break; } }
      if (T.g.visible) { T.ph += dt; const dx = me.x - T.p.x, dz = me.z - T.p.z, d = Math.hypot(dx, dz), near = called && d < 16, want = near ? Math.atan2(dx, dz) : d > 30 ? Math.atan2(dx, dz) + 0.7 : T.yaw + 0.5; T.yaw += turn(want - T.yaw) * Math.min(1, dt * (near ? 2.2 : 0.8)); const v = near ? (d > 4.6 ? 1 : 0) : 2.2, nx = T.p.x + Math.sin(T.yaw) * v * dt, nz = T.p.z + Math.cos(T.yaw) * v * dt; if (this.deep(nx, nz) > 4) { T.p.x = nx; T.p.z = nz; } else T.yaw += dt * 1.5; T.p.y += (this.inside(T.p.x, me.y - (P.diving ? 0 : 1.2), T.p.z, 1.7) - T.p.y) * Math.min(1, dt * 0.8); T.g.position.copy(T.p).add(V(0, Math.sin(T.ph * 1.3) * 0.15, 0)); T.g.rotation.set(0, T.yaw, Math.sin(T.ph * 0.9) * 0.06, 'YXZ'); }
    }

    T.g.scale.setScalar(this.riding ? 1 : Math.max(0.001, cl((T.p.distanceTo(this.eye) - 3) / 2.5, 0, 1)));

    // the friends
    const row = this.row; row.sort((a, b) => a.t - b.t); if (row.length && !this.game && t - row[0].t > 120) { row[0].mode = 'bye'; row[0].t = 0; row.shift(); }
    this.pals.forEach((f) => {
      const d = f.p.distanceTo(me); f.joy = Math.max(0, f.joy - dt); let to = V(), v = 2, face: number | null = null, i = row.indexOf(f);
      if (f.mode === 'row' && d > 45) { const q = this.trail[Math.min(this.trail.length - 1, 14)]; f.p.copy(q).add(V(rand(-3, 3), -1, rand(-3, 3))); f.p.y = this.inside(f.p.x, f.p.y, f.p.z); f.g.visible = true; }
      if (f.mode === 'bye') { if (d > 42 || !f.g.visible) { this.leave(f); return; } } else if (f.mode !== 'row' && f.mode !== 'flee') { if (!this.around.has(f)) { f.g.visible = false; return; } if (d > 46 || !f.g.visible) { this.leave(f); this.gapT = Math.min(this.gapT, 3); return; } }
      if (f.mode === 'roam' || f.mode === 'bye') { const a = t * 0.4 * f.side + f.ph; to.set(f.home.x + Math.sin(a) * 4.5, f.home.y + Math.sin(t * 0.7 + f.ph) * 0.6, f.home.z + Math.cos(a) * 4.5); if (f.mode === 'bye') { f.t += dt; if (f.t > 7) { this.leave(f); return; } to.copy(f.p).add(V((f.p.x - me.x) * 0.5, 0.2, (f.p.z - me.z) * 0.5)); v = 4; } }
      else if (f.mode === 'look') { // comes up to the child, stays by the side of the face and looks
        f.t += dt; if (!called) { f.mode = 'roam'; f.home.copy(f.p).add(V((f.p.x - me.x) * 3, 0, (f.p.z - me.z) * 3)); if (this.deep(f.home.x, f.home.z) < 3) f.home.copy(f.p); f.home.y = this.inside(f.home.x, f.home.y, f.home.z, 1); } const eat = this.food.t > 0; if (eat) { const a = t * 1.6 * f.side + f.ph; to.set(uFood.value.x + Math.sin(a) * 1.7, uFood.value.y + Math.sin(a * 2) * 0.4, uFood.value.z + Math.cos(a) * 1.7); v = 6; } else { const n = f.slot, a = P.facing + [0.75, -0.75, 1.75][n % 3], r = 2.9 + f.size * 0.3; to.set(me.x + Math.sin(a) * r, me.y + 0.35 + (n % 3) * 0.12, me.z + Math.cos(a) * r); v = Math.max(5, speed + 1.4); if (d < 4.4) face = Math.atan2(me.x - f.p.x, me.z - f.p.z); } }
      else if (f.mode === 'row') { if (this.still > 4) { const a = t * 0.6 + (i / Math.max(1, row.length)) * TAU; to.set(me.x + Math.sin(a) * 4, me.y + 0.3 + Math.sin(t * 1.4 + i) * 0.35, me.z + Math.cos(a) * 4); v = 5; } else { const s = i % 2 ? 1 : -1, n = i >> 1, a = P.facing, out = s * (2.3 + n * 1.5), on = 1.5 - n * 0.7 + (this.riding ? 1.6 : 0); to.set(me.x + Math.sin(a) * on + Math.cos(a) * out, me.y + 0.1 + n * 0.25 + Math.sin(t * 3 + i) * 0.14, me.z + Math.cos(a) * on - Math.sin(a) * out); v = Math.max(5, speed + 4); } }
      else if (f.mode === 'flee') { f.t += dt; if (d < 1.9 && this.hops > 0 && this.game === 'tag') { this.caught(f); return; } if ((d < 4.2 && f.t > 1.1 && this.hops < 4) || this.hops === 0) { this.hops++; f.t = 0; const out = Math.atan2(f.p.x - me.x, f.p.z - me.z); let ok = false; for (const q of [0.5, -0.5, 0.1, 1.2, -1.2, 2, -2, 3]) { const a = out + q * (Math.random() < 0.5 ? -1 : 1), x = f.p.x + Math.sin(a) * 8, z = f.p.z + Math.cos(a) * 8; if (this.deep(x, z) > 3) { f.home.set(x, this.inside(x, me.y + 0.3, z), z); ok = true; break; } } if (!ok) this.hops = 9; else if (this.hops > 1) this.talk(f, pick(['Too slow! Hee hee!', 'Over here!', 'Whoosh!'])); } to.copy(f.home); to.y = this.inside(to.x, me.y + 0.3, to.z); v = this.hops > 3 ? 3 : 8.5; if (f.p.distanceTo(to) < 1) face = Math.atan2(me.x - f.p.x, me.z - f.p.z); if (d > 40) { this.stop(); return; } }
      if (f.air != null) { // over the waves
        const was = f.air; f.air += dt * (f.air < 0 ? 1 : 0.95); const u = f.air; if (u >= 0) { if (was < 0) k.fx.splash(f.p.clone().setY(k.top), k.top, 0.7); const a = P.facing, s = Math.max(4, speed + 1); f.p.x += Math.sin(a) * s * dt; f.p.z += Math.cos(a) * s * dt; f.p.y = k.top - 0.5 + 4 * 2.5 * u * (1 - u); f.yaw += turn(a - f.yaw) * Math.min(1, dt * 9); f.g.position.copy(f.p); f.g.rotation.set(-Math.atan2(10 * (1 - 2 * u), s), f.yaw, u * TAU * f.side * (i % 2 ? 1 : 0), 'YXZ'); if (u >= 1) { f.air = null; f.v.set(0, -2, 0); k.fx.splash(f.p.clone().setY(k.top), k.top, 0.7); } return; } }
      to.y = this.inside(to.x, to.y, to.z); const w = to.sub(f.p), l = w.length(); w.multiplyScalar(Math.min(v, l * 2.4) / (l || 1)); f.v.lerp(w, Math.min(1, dt * 3.4)); f.p.addScaledVector(f.v, dt);
      { const ax = f.p.x - me.x, az = f.p.z - me.z, ad = Math.hypot(ax, az); if (ad < 1.9 && Math.abs(f.p.y - me.y) < 1.5 && f.mode !== 'flee') { f.p.x += (ax / (ad || 1)) * (1.9 - ad); f.p.z += (az / (ad || 1)) * (1.9 - ad); } } f.p.y = this.inside(f.p.x, f.p.y, f.p.z, 0.55);
      const sp = Math.hypot(f.v.x, f.v.z), want = face ?? (sp > 0.25 ? Math.atan2(f.v.x, f.v.z) : f.yaw); f.yaw += turn(want - f.yaw) * Math.min(1, dt * 6); const j = f.joy > 0 ? f.joy / 1.6 : 0;
      f.g.position.copy(f.p); f.g.rotation.set(cl(-f.v.y * 0.25, -0.6, 0.6), f.yaw + Math.sin(t * (sp > 3 ? 13 : 7) + f.ph) * 0.12, j > 0 ? (1 - j) * TAU * 2 : Math.sin(t * 1.5 + f.ph) * 0.08, 'YXZ'); const e = f.p.distanceTo(this.eye); f.g.scale.setScalar(Math.max(0.001, f.size * (1 + Math.sin(j * PI) * 0.25) * cl((e - 1.6) / 2, 0, 1)));
    });
    this.games(dt, me, cam);
  }
  private caught(f: Pal) { f.joy = 1.6; this.k.sp.burst(f.p, 50, undefined, 4, 0.13, -1); this.k.pay(2); this.k.ui.toast('🐟 You got it! +2 coins', 2.4); this.cool = 0; this.talk(f, 'You got me! You are so fast!'); this.stop(); }
  private games(dt: number, me: THREE.Vector3, cam: THREE.Camera) {
    const t = this.t, S = this.show, k = this.k;
    this.bubbles.forEach((b, i) => { if (!b.g.visible) return; if (b.pop) { b.pop += dt * 4; b.g.scale.setScalar(1 + b.pop * 0.6); (b.sign.material as THREE.MeshBasicMaterial).opacity = 1 - b.pop; if (b.pop >= 1) b.g.visible = false; return; } (b.sign.material as THREE.MeshBasicMaterial).opacity = 1; const s = b.g.scale.x + (1 - b.g.scale.x) * Math.min(1, dt * 5); b.g.scale.set(s, s * (1 + Math.sin(t * 2 + i) * 0.04), s); b.g.position.y += Math.sin(t * 1.4 + i * 2) * dt * 0.16; b.sign.quaternion.copy(cam.quaternion); if (b.on && this.quiz && Math.hypot(b.g.position.x - me.x, b.g.position.z - me.z) < 1.75 && Math.abs(b.g.position.y - me.y) < 3) this.touch(i); });
    if (this.quiz && (this.bubbles[1].g.position.distanceTo(me) > 30 || !k.player.swimming && !this.riding)) this.stop();
    if (this.game !== 'show') return;
    // the show: a heart, a star, a smile, then everybody swims off
    S.t += dt; const n = SHOW, step = Math.min(3, Math.floor(S.t / 4.6)), out = S.t > 13.8, right = V(S.f.z, 0, -S.f.x), P = V(), N = V(); this.school.count = n;
    for (let i = 0; i < n; i++) {
      const q = this.spots[i], u = (i / n + S.t * 0.03) % 1, a = shape(step, u, i), b = shape(step, u + 0.012, i); if (!out) { P.copy(S.c).addScaledVector(right, a[0] * 3.1 * S.s); P.y += a[1] * 3.1 * S.s; N.copy(right).multiplyScalar(b[0] - a[0]); N.y = b[1] - a[1]; } else { P.copy(q.from); N.subVectors(q.from, q.p); }
      const w = P.clone().sub(q.p), far = w.length(); q.p.addScaledVector(w, Math.min(1, dt * (out ? 0.9 : 2.4))); if (far > 0.9) N.copy(w); const yaw = Math.atan2(N.x, N.z), pitch = -Math.atan2(N.y, Math.hypot(N.x, N.z)); this.q.setFromEuler(this.e.set(pitch, yaw + Math.sin(t * 14 + i) * 0.2, 0, 'YXZ')); this.school.setMatrixAt(i, this.m4.compose(q.p, this.q, V(1, 1, 1).multiplyScalar(1.25 * S.s + 0.3))); }
    this.school.instanceMatrix.needsUpdate = true; if (!out && Math.random() < dt * 8) k.sp.burst(S.c.clone().addScaledVector(right, rand(-3, 3) * S.s).add(V(0, rand(-3, 3) * S.s, 0)), 4, undefined, 0.8, 0.1, 0.6);
    if (S.t > 17) { k.pay(1); this.stop(); }
  }
}
/** the shapes of the fish show, one point for every place on the line (0..1) */
function shape(k: number, u: number, i: number): [number, number] {
  const a = u * TAU; if (k === 0) return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
  if (k === 1) { const q = ((u % 1) + 1) % 1 * 10, e = Math.floor(q), f = q - e, at = (j: number): [number, number] => { const r = j % 2 ? 0.45 : 1.05, b = (j / 10) * TAU; return [Math.sin(b) * r, Math.cos(b) * r]; }, p = at(e), o = at(e + 1); return [p[0] + (o[0] - p[0]) * f, p[1] + (o[1] - p[1]) * f]; }
  // a face: most swim round, some are the eyes and the smile
  const g = i % 60, c = (g / 36 + u - i / 60) * TAU; if (g < 36) return [Math.sin(c), Math.cos(c)]; if (g < 40 || g >= 40 && g < 44) { const s = g < 40 ? -1 : 1, b = a * 3 + g; return [s * 0.38 + Math.sin(b) * 0.09, 0.3 + Math.cos(b) * 0.13]; } const m = -1.05 + ((g - 44) / 15) * 2.1; return [Math.sin(m) * 0.6, -0.02 - Math.cos(m) * 0.6 + 0.02];
}
