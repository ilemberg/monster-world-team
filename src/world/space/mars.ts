// Mars, as small as a hill: run all the way round it. Rusty the rover has lost his six wheels
// (on the volcano, in the ice, in a crater, inside a dust devil, and two silly red ninjas ran
// off with one). With all six and one answer he rolls again, and the child may drive him over
// the dunes. The volcano, the tallest of all planets, blows whoever climbs in up to Phobos.
import * as THREE from 'three';
import { bakeMonster } from '../../actors/bake';
import { monsterVoice, say } from '../../audio/voice';
import { Kit } from '../kit';
import { lightBeam } from './balls';
import { MARS } from './system';
import type { Sky } from './kit';
import { RoundWalk, type Hands } from './round';
import { RoundPlace, type Mover } from './roundPlace';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, pick = <T,>(a: T[]) => a[(R() * a.length) | 0], D = (x: number, y: number, z: number) => V(x, y, z).normalize();
const RAD = 27, VOLC = D(0.75, 0.62, 0.05), PHOBOS = D(0.75, 0.62, 0.05).multiplyScalar(RAD + 40), CRATERS: [THREE.Vector3, number, number][] = [[D(-0.8, 0.1, 0.55), 0.26, 1.7], [D(0.3, -0.5, 0.8), 0.2, 1.3], [D(-0.4, -0.7, -0.5), 0.3, 2.0], [D(0.2, 0.1, -1), 0.22, 1.5], [D(-0.7, 0.6, -0.3), 0.16, 1.1]];
const hill = (d: THREE.Vector3) => {
  let h = Math.sin(d.x * 6.1 + 1) * Math.cos(d.z * 5.3) * 0.42 + Math.sin(d.y * 9.0 + d.x * 4.0) * 0.26; const v = d.angleTo(VOLC); if (v < 0.5) { const u = 1 - v / 0.5; h = h * (1 - Math.min(1, u * 2)) + 9.2 * Math.pow(u, 1.55) * (v < 0.095 ? 0.62 + 0.38 * (v / 0.095) ** 2 : 1); }
  for (const [c, a, dp] of CRATERS) { const u = d.angleTo(c) / a; if (u < 1.6) h += u < 1 ? dp * (u * u * 1.3 - 1) : dp * 0.3 * Math.pow((1.6 - u) / 0.6, 2); } return h;
};
type Wheel = { m: THREE.Object3D; p: THREE.Vector3; got: boolean; how: 'here' | 'ninja' | 'devil' };

export class Mars extends RoundPlace {
  id = 'mars'; name = 'Mars'; icon = '🔴'; color = 0xe0683c; private wheels: Wheel[] = []; private rusty = new THREE.Group(); private eyes!: THREE.Group; private bot: Mover; private on: THREE.Mesh[] = []; riding = false; private fixed = false; private ninja: Mover; private ninjaT = 0; private caught = false; private devils: (Mover & { cd: number })[] = []; private boom = 0; private smokeT = 0; private talkT = 0; private lap = 0; private startN = V(); private far = false;
  constructor(k: Sky) {
    super(k, MARS, RAD, [{ a: V(), r: RAD, hill }, { a: PHOBOS, r: 5.2, hill: (d) => Math.sin(d.x * 3 + 1) * 0.5 + Math.cos(d.y * 4) * 0.4 + d.x * d.x * 1.3 }], [], V(-0.1, 0.35, 0.93));
    const c1 = new THREE.Color(0xb8552f), c2 = new THREE.Color(0x7a3524), c3 = new THREE.Color(0xe0a070), ice = new THREE.Color(0xf4f7ff), lava = new THREE.Color(0xff7a2c);
    this.ground(this.walk.bodies[0], 40, (d, h, c) => { const n = Math.sin(d.x * 21 + Math.sin(d.z * 13)) * Math.cos(d.y * 17 + d.x * 5) * 0.5 + 0.5; c.copy(c1).lerp(c2, n * 0.55).lerp(c3, Math.max(0, Math.min(1, h * 0.35 + 0.1)) * 0.8); for (const [q, a] of CRATERS) { const u = d.angleTo(q) / a; if (u < 0.95) c.lerp(c2, 0.55 * (1 - u * u)); else if (u < 1.2) c.lerp(c3, 0.6); } const v = d.angleTo(VOLC); if (v < 0.075) c.copy(lava); else if (v < 0.4) c.lerp(c2, (1 - v / 0.4) * 0.8); if (-d.y > 0.86 + n * 0.05) c.copy(ice); });
    const pc = new THREE.Color(0xa88f80), pd = new THREE.Color(0x7c6558); this.ground(this.walk.bodies[1], 10, (d, h, c) => { c.copy(pc).lerp(pd, Math.sin(d.x * 9) * Math.cos(d.y * 8) * 0.5 + 0.5); void h; });
    // rocks: many small ones, and some to run round
    { const n = 150, geo = new THREE.DodecahedronGeometry(1, 0), m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), n), M = new THREE.Matrix4(), c = new THREE.Color(); let s = 77; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < n; i++) { let d = V(); do d = D(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (d.angleTo(this.padN) < 0.4 || d.angleTo(VOLC) < 0.3); const big = i < 16, z = big ? 0.9 + r() * 0.9 : 0.12 + r() * 0.3, p = this.walk.spot(0, d, z * 0.2); if (big) this.bumps.push({ p: this.walk.spot(0, d), r: z * 0.95, h: z * 0.95 }); m.setMatrixAt(i, M.compose(p, RoundWalk.stand(d, V(r(), r(), 0.3)), V(z, z * (0.7 + r() * 0.5), z))); m.setColorAt(i, c.setHSL(0.035 + r() * 0.02, 0.45, 0.24 + r() * 0.14)); } m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); this.g.add(m); }
    // Rusty: a box on wheels with a long neck and two big round eyes
    { const q = new Kit(), g = this.rusty; q.box(2.0, 0.7, 2.6, 0xe8e4da, 0, 1.15, 0).box(2.1, 0.14, 2.7, 0xe0683c, 0, 1.52, 0).box(1.2, 0.36, 0.1, 0x3a4058, 0, 1.18, 1.33).cyl(0.1, 0.12, 1.5, 0x9aa3b8, 0, 2.2, 0.95).box(3.1, 0.07, 1.3, 0x2f57d8, 0, 1.75, -0.85, { rx: 0.12 }).cyl(0.06, 0.06, 1.7, 0x9aa3b8, -0.85, 2.4, -1.1).ball(0.16, 0xffd23f, -0.85, 3.3, -1.1).cyl(0.08, 0.08, 1.1, 0x9aa3b8, 0.8, 1.3, 1.7, { rx: 1.2 }).ball(0.2, 0xe0683c, 0.8, 1.52, 2.25); for (let i = 0; i < 4; i++) q.box(0.05, 0.09, 1.3, 0xbfd8ff, -1.2 + i * 0.8, 1.76, -0.85, { rx: 0.12 }); for (const s of [-1, 1]) q.box(0.12, 0.16, 2.2, 0x6a7288, s * 1.05, 0.72, 0); q.mesh(g, { roughness: 0.45, metalness: 0.1 }).castShadow = true;
      this.eyes = new THREE.Group(); this.eyes.position.set(0, 3.0, 0.98); const e = new Kit().box(1.3, 0.66, 0.6, 0xe8e4da, 0, 0, 0).cyl(0.3, 0.3, 0.2, 0x3a4058, -0.32, 0, 0.36, { rx: Math.PI / 2 }, 20).cyl(0.3, 0.3, 0.2, 0x3a4058, 0.32, 0, 0.36, { rx: Math.PI / 2 }, 20).ball(0.25, 0xffffff, -0.32, 0, 0.42, { sz: 0.5 }).ball(0.25, 0xffffff, 0.32, 0, 0.42, { sz: 0.5 }).ball(0.13, 0x2a5fd0, -0.3, 0, 0.53, { sz: 0.5 }).ball(0.13, 0x2a5fd0, 0.3, 0, 0.53, { sz: 0.5 }); e.mesh(this.eyes, { roughness: 0.35 }).castShadow = true; g.add(this.eyes); this.g.add(g); }
    const wheelG = new Kit().cyl(0.52, 0.52, 0.42, 0x3a4058, 0, 0, 0, { rz: Math.PI / 2 }, 20).cyl(0.3, 0.3, 0.46, 0xffc928, 0, 0, 0, { rz: Math.PI / 2 }, 12).cyl(0.12, 0.12, 0.5, 0xe8e4da, 0, 0, 0, { rz: Math.PI / 2 }).geo(), wheelM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
    for (const s of [-1, 1]) for (const z of [-0.95, 0, 0.95]) { const w = new THREE.Mesh(wheelG, wheelM); w.position.set(s * 1.25, 0.52, z); w.castShadow = true; this.rusty.add(w); this.on.push(w); }
    this.bot = { n: D(0.3, 0.42, 0.82), f: V(-0.8, 0.2, 0.3), g: this.rusty, turn: 0, lift: 0 }; this.roam(this.bot, 0, 0);
    this.uses.push({ p: V(), reach: 4.4, up: 4.4, name: 'Rusty', verb: () => (this.riding ? '' : this.fixed ? 'Drive Rusty' : 'Talk to Rusty'), go: () => { void this.rustyGo(); } });
    // the lost wheels, each with a beam of light over it
    const beamM = lightBeam(0xffe14d), beamG = new THREE.CylinderGeometry(0.75, 0.75, 9, 20, 1, true).translate(0, 4.5, 0), wheel = (dir: THREE.Vector3, how: Wheel['how']) => { const o = new THREE.Group(), w = new THREE.Mesh(wheelG, wheelM); w.position.y = 0.9; w.scale.setScalar(1.3); o.add(w, new THREE.Mesh(beamG, beamM)); const p = this.stand(o, dir); this.wheels.push({ m: o, p, got: false, how }); };
    wheel(CRATERS[0][0], 'here'); wheel(D(0.15, -0.97, 0.1), 'here'); wheel(D(VOLC.x, VOLC.y - 0.3, 0.36), 'here'); wheel(CRATERS[3][0], 'here'); wheel(D(0, 1, 0), 'ninja'); wheel(D(0, 1, 0), 'devil'); this.wheels[4].m.visible = this.wheels[5].m.visible = false;
    // the two ninjas run together, the wheel over their heads
    { const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }); for (const s of [-1, 1]) { const m = new THREE.Mesh(bakeMonster({ color: s < 0 ? 0xc23a2a : 0xa82f3a, shape: s < 0 ? 'egg' : 'pear', eyes: 2, top: 'none', teeth: 'none', size: 0.95, seed: 81 + s }, { emo: 'scared', armsUp: 1 }), mat); m.position.set(s * 0.75, 0, 0); m.castShadow = true; g.add(m); const b = new Kit().box(0.95, 0.24, 0.85, 0x23232e, s * 0.75, 1.42, 0.06).mesh(g, { roughness: 0.8 }); b.castShadow = true; } const w = new THREE.Mesh(wheelG, wheelM); w.scale.setScalar(1.5); w.position.set(0, 2.55, 0); w.rotation.z = Math.PI / 2; g.add(w); this.ninja = { n: D(-0.6, 0.5, -0.6), f: V(1, 0, 0), g, turn: 0.2, lift: 0 }; this.g.add(g); }
    // dust devils: turning cones of red dust
    { const q = new Kit(); let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 26; i++) { const u = i / 25, z = 0.35 + u * u * 2.2; q.add(new THREE.TorusGeometry(z, 0.13 + u * 0.16, 6, 22, 3.6 + r() * 2.2).rotateX(Math.PI / 2 + (r() - 0.5) * 0.3).rotateY(i * 2.1), [0xe89a68, 0xd07c4c, 0xf4b98c][i % 3], (r() - 0.5) * 0.3 * u, 0.1 + u * 6.6, (r() - 0.5) * 0.3 * u); } const geo = q.geo(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, opacity: 0.72 }); for (const d of [D(-0.9, -0.2, -0.3), D(0.5, -0.4, -0.75)]) { const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); g.add(m); this.g.add(g); this.devils.push({ n: d, f: V(0.3, 1, 0.2), g, turn: 0.25, lift: 0, cd: 0 }); } }
    // the way up to Phobos, and the treasure there
    this.uses.push({ p: this.walk.spot(0, VOLC), reach: 3.6, name: 'volcano', verb: () => (this.boom ? '' : 'Jump into the volcano'), go: () => this.erupt() });
    const top = D(0.3, 1, 0.5), chest = new THREE.Group(); new Kit().box(1.5, 0.8, 1.0, 0x8a4f2a, 0, 0.4, 0).cyl(0.5, 0.5, 1.5, 0xa8642f, 0, 0.8, 0, { rz: Math.PI / 2 }, 16).box(1.56, 0.16, 1.06, 0xffc928, 0, 0.78, 0).box(0.3, 0.4, 0.1, 0xffc928, 0, 0.7, 0.53).mesh(chest, { roughness: 0.5 }); const cp = this.stand(chest, top, V(0, 0, 1), -0.05, 1);
    this.uses.push({ p: cp, reach: 2.6, name: 'moon chest', verb: () => (this.far ? '' : 'Open it'), go: () => { this.far = true; const first = this.k.find('phobos'); this.k.T.pay(first ? 12 : 3); this.k.T.sp.burst(this.W(cp, 1), 70, [0xffe14d, 0xffffff, 0xff8a3c], 7, 0.18, -2); this.k.T.ui.toast(`🥔 Phobos, the moon that looks like a potato! 🪙 +${first ? 12 : 3}`, 4); say('This is Phobos! It is a moon of Mars, and it looks like a potato!'); } });
    this.uses.push({ p: this.walk.spot(1, D(-0.75, -0.6, 0)), reach: 11, name: 'Mars', verb: () => 'Jump down', go: () => { say('Wheeee!'); this.walk.fly(0, this.walk.spot(0, D(VOLC.x - 0.5, VOLC.y, 0.75)), 2.6, 7); } });
    if (this.k.has('rusty')) { this.fixed = true; for (const w of this.wheels) { w.got = true; w.m.visible = false; } this.caught = true; this.ninja.g.visible = false; }
    this.wheel();
  }
  private get count() { return this.wheels.filter((w) => w.got).length; }
  private wheel() { const n = this.count; this.on.forEach((w, i) => { w.visible = i < n; }); this.bot.lift = n > 2 ? 0 : -0.42; }
  protected arrive() { say('This is Mars! It is red because it is full of rust!'); this.k.T.ui.toast('🔴 Mars', 2.6); }
  protected out() { if (!this.fixed) setTimeout(() => { if (this.phase === 'walk') { this.k.T.ui.toast('🤖 Somebody is calling for help!', 3); say('Beep? Hello? Can somebody help me?', monsterVoice(71, 0.7)); } }, 1200); }
  private found(w: Wheel, line: string) { w.got = true; w.m.visible = false; const n = this.count; this.k.T.sp.burst(this.W(this.walk.p, 1.5), 40, [0xffe14d, 0xffffff], 6, 0.16, -2); this.k.T.pay(1); this.k.T.ui.toast(n === 6 ? '🛞 All 6 wheels! Back to Rusty!' : `🛞 ${n} / 6`, 2.8); say(n === 6 ? 'All six wheels! Back to Rusty!' : line); this.wheel(); }
  private async rustyGo() {
    const { k } = this, v = monsterVoice(71, 0.7); if (this.fixed) { this.ride(true); return; } this.talkT = 5;
    if (this.count < 6) { k.T.ui.toast(`🤖 My wheels! I have ${this.count}, I need 6!`, 4); say(this.count ? `You found ${this.count}! I need six wheels. Look for the yellow lights!` : 'Hello! I am Rusty the rover. I take pictures of Mars. But my six wheels rolled away! Can you find them? Look for the yellow lights!', v); return; }
    k.busy = true; const r = await k.T.ask('Turn Rusty on', '🤖', 'Rusty can roll again!'); k.busy = false; if (!r) return; this.fixed = true; const first = k.find('rusty'); k.T.pay(first ? 10 : 4); this.talkT = 5; k.T.sp.burst(this.W(this.walk.p, 3), 80, undefined, 7, 0.17, -2); k.T.sp.firework(this.W(this.walk.p, 14)); k.T.ui.toast('🤖 Rusty rolls again! Drive him! 🪙 +10', 4); say('Beep beep! I can roll! Hop on! You may drive me!', v);
  }
  private ride(on: boolean) { this.riding = on; const w = this.walk; if (on) { w.p.copy(this.walk.spot(0, this.bot.n)); w.f.copy(this.bot.f); w.walk = 13; w.run = 20; w.radius = 1.3; this.zoom = 1.35; this.lap = 0; this.startN.copy(w.p).normalize(); say(pick(['Vroom! Hold on!', 'Beep beep! Here we go!']), monsterVoice(71, 0.7)); } else { w.walk = 6.2; w.run = 11; w.radius = 0.4; this.zoom = 1; this.kid.seat = null; this.bot.n.copy(w.p).normalize(); this.bot.f.copy(w.f); w.toss(5.5); w.speed.addScaledVector(V().crossVectors(w.f, w.n), 5); } }
  private erupt() { const { k } = this; this.boom = 0.001; k.T.cam.kick(0.2, 1.6); say('Uh oh! It is waking up!'); k.T.ui.toast('🌋 Hold on!', 2); if (this.riding) this.ride(false); }
  protected gone() { if (this.riding) this.ride(false); this.kid.seat = null; this.boom = 0; }
  off() { if (this.riding) { this.ride(false); return; } super.off(); }
  use() { if (this.riding && this.phase === 'walk') { const u = super.use(); if (u) { u.p.copy(this.W(this.walk.p, 5.6)); u.name = 'Rusty'; u.verb = () => 'Get off'; u.use = () => this.ride(false); return u; } return { p: this.W(this.walk.p, 5.6), reach: 99, name: 'Rusty', verb: () => 'Get off', use: () => this.ride(false) }; } return this.boom ? null : super.use(); }
  protected move(dt: number, h: Hands) { if (this.boom && !this.walk.flying) h = { ...h, x: 0, y: 0, tap: false }; const icy = -this.walk.n.y > 0.84 && this.walk.on === 0; this.walk.slip = icy ? 0.9 : 0; this.walk.leap = this.riding ? 9.5 : 8.2; super.move(dt, h); }
  protected show() {
    const w = this.walk; if (!this.riding) { super.show(); return; }
    const v = w.speed.length(), hop = w.ground ? Math.sin(this.k.t * 24) * 0.05 * Math.min(1, v / 8) : 0, O = this.k.W(this.at); this.rusty.position.copy(w.p).addScaledVector(w.n, hop); this.rusty.quaternion.copy(w.q); this.bot.n.copy(w.p).normalize(); this.bot.f.copy(w.f); const s = V().copy(w.p).addScaledVector(w.n, 2.5 + hop).addScaledVector(w.f, -0.75).add(O); this.kid.carry = null; this.kid.seat = { x: s.x, y: s.y, z: s.z, facing: 0 }; this.kid.orient = w.q; this.kid.act = null;
  }
  protected live(dt: number) {
    const { k } = this, w = this.walk, p = w.p, sp = k.T.sp;
    for (const q of this.wheels) if (!q.got && q.m.visible && q.p.distanceTo(p) < 2.6) this.found(q, pick(['A wheel!', 'Got it!', 'One more wheel for Rusty!']));
    // the ninjas run away from the child, but they get tired
    if (!this.caught) { const N = this.ninja, at = w.spot(0, N.n), d = at.distanceTo(p); this.ninjaT += dt; const tired = this.ninjaT % 9 > 5.5, v = d < 15 ? (tired ? 2.4 : 7.6) : 1.6; this.roam(N, v, dt, d < 15 ? p : null, -1); N.g.position.addScaledVector(N.n, Math.abs(Math.sin(k.t * (v > 5 ? 13 : 6))) * 0.3); if (d < 16 && this.talkT <= 0) { this.talkT = 6; say(tired ? 'Puff! Puff! Wait! We need a break!' : pick(['It is OUR wheel now!', 'Run! Run! Run!', 'You cannot catch a ninja!']), monsterVoice(81, 1)); } if (d < 2.5) { this.caught = true; this.talkT = 3; sp.burst(this.W(at, 1), 50, [0xffffff, 0xb8b8c8], 6, 0.3, 1); N.g.visible = false; this.found(this.wheels[4], 'You got us! Here is your wheel!'); k.find('mars-ninjas'); } }
    this.talkT -= dt;
    for (const d of this.devils) { d.cd -= dt; const at = w.spot(0, d.n), l = at.distanceTo(p); if (l < 2.3 && d.cd < 0 && !w.flying && w.high < 5) { d.cd = 6; if (this.riding) { w.toss(13); say('Whooooa!', monsterVoice(71, 0.7)); } else { say('Whooooaaa! A dust devil!'); const to = V().copy(p).normalize().negate().add(V(R() - 0.5, R() - 0.5, R() - 0.5)).normalize(); w.fly(0, w.spot(0, to.angleTo(VOLC) < 0.35 ? this.padN : to), 3.4, 17); } sp.burst(this.W(at, 2), 50, [0xe89a68, 0xffc8a0], 8, 0.3, 1); if (!this.wheels[5].got) this.found(this.wheels[5], 'The dust devil had a wheel inside!'); } }
    if (w.flying) { this.kid.act = { emo: 'laugh', cheer: 1, hop: 0.4 }; if (R() < dt * 40) sp.burst(this.W(p, 0.6), 2, [0xffc8a0, 0xffe14d], 2, 0.25, 0); }
    // the volcano
    if (this.boom) { this.boom += dt; const top = w.spot(0, VOLC, 0.5); if (R() < dt * 50) sp.burst(this.W(top), 3, [0xff7a2c, 0xffe14d, 0xff3d2e], 7 + this.boom * 4, 0.3, -3); if (this.boom < 1.5) { p.lerp(w.spot(0, VOLC, -0.6), dt * 4); } else if (!w.flying && w.on === 0 && this.boom < 1.7) { k.T.cam.kick(0.3, 0.6); sp.burst(this.W(top), 120, [0xff7a2c, 0xffe14d, 0xff3d2e], 16, 0.36, -4); say('BOOM! Wheeeeee!'); w.fly(1, w.spot(1, D(-0.2, 0.9, 0.6)), 3.0, 9, () => { this.boom = 0; k.T.ui.toast('🥔 You are on Phobos!', 3); }); this.boom = 2; } else if (this.boom > 8) this.boom = 0; }
    // once round the planet on Rusty
    if (this.riding) { const a = p.clone().normalize().angleTo(this.startN); if (a > 2.4) this.lap = 1; if (this.lap === 1 && a < 0.35) { this.lap = 2; const first = k.find('mars-round'); k.T.pay(first ? 6 : 1); k.T.ui.toast(`🌍 Once round Mars! 🪙 +${first ? 6 : 1}`, 3); say('We drove all the way round a planet!'); sp.burst(this.W(p, 3), 60, undefined, 7, 0.17, -2); } if (w.speed.length() > 6 && w.ground && R() < dt * 30) sp.burst(this.W(p.clone().addScaledVector(w.f, -1.6), 0.2), 2, [0xe89a68, 0xc4552c], 3, 0.28, 0); this.on.forEach((m) => { m.rotation.x += w.speed.length() * dt * 1.9; }); }
    else this.uses[1].p.copy(w.spot(0, this.bot.n)); if (this.riding) this.uses[1].p.copy(p);
  }
  protected idle(dt: number) {
    const t = this.k.t; for (const w of this.wheels) if (w.m.visible) { const o = w.m.children[0]; o.rotation.y = t * 2; o.position.y = 1.0 + Math.sin(t * 2.4) * 0.2; }
    for (const d of this.devils) { this.roam(d, 3.0, dt); d.turn = Math.sin(t * 0.3 + d.n.x * 4) * 0.7; const m = d.g.children[0]; m.rotation.y -= dt * 9; m.scale.set(1 + Math.sin(t * 5) * 0.12, 1, 1 + Math.cos(t * 5) * 0.12); }
    if (!this.riding) { const me = this.phase === 'walk' && this.k.stay === this ? this.walk.p : this.pad; this.roam(this.bot, 0, dt); this.eyes.rotation.set(Math.sin(t * 0.9) * 0.12 + (this.fixed ? -0.1 : 0.22), 0, Math.sin(t * 1.7) * 0.08); const l = me.clone().sub(this.rusty.position).applyQuaternion(this.rusty.quaternion.clone().invert()); if (l.length() < 14) this.eyes.rotation.y = Math.max(-1.3, Math.min(1.3, Math.atan2(l.x, l.z))); if (this.talkT > 0 && !this.riding) this.eyes.position.y = 3.0 + Math.abs(Math.sin(t * 9)) * 0.12; } else this.eyes.rotation.set(0, Math.sin(t * 0.7) * 0.3, 0);
    this.smokeT -= dt; if (this.smokeT < 0) { this.smokeT = 0.35; const p = this.walk.spot(0, VOLC, 0.6); this.k.T.sp.burst(this.W(p), 1, [0xff8a4a, 0x6a5a58], 2.4, 0.5, 1); }
  }
}
