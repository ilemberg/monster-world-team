// THE MONSTER ZOO, south of the space base. King Bo the giant gorilla sits over the way in. Behind him a
// path goes round past twelve homes, with the parrots' glass dome and the pond of the crocs in the middle.
// Meeting all 15 animals fills the keeper's book; Zuzu the keeper has lunch boxes to bring round (riddles).
// What holds the child (a ride, a game) is the beach's `Stage`, so Esc, ○, the camera and the hints work.
import * as THREE from 'three';
import { SMALL } from '../../engine/cull';
import type { R } from '../../engine/physics';
import type { Usable } from '../interiors';
import type { Stage } from '../beach/houses';
import type { Glow } from '../nightGlow';
import { monsterVoice, pick, say } from '../beach/house';
import { board } from '../isles/planes';
import { Riders } from '../park/ride';
import { water, type Water } from '../aqua/tank';
import { goodHat } from '../../actors/goods';
import { Beast, Skin, part, V, PI, L, WHITE } from './rig';
import { Site, P, TOP, ZOO, GATE, LANE, AROUND, HILL, loopAt, kingBo, kingHead } from './site';
import { crocs, flamingos, flutter, hippos, pandas, parrots, salon, slow, stretch, trumpet, type Home, type Zo } from './homes';
import { monkeys, painter, pigRace, pouch } from './games';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
// @ts-ignore preview code is plain JS
import { rbox } from '../v2/core.js';

export { ZOO, GATE, LANE } from './site';
interface Info { name: string; icon: string; fact: string; hard: string; easy: string }
/** every animal: what it is called, something true about it, and the keeper's riddle (for Logan, for Caleb) */
export const ANIMALS: Record<string, Info> = {
  gorilla: { name: 'gorilla', icon: '🦍', fact: 'A gorilla builds a new bed of leaves every night.', hard: 'I am a giant ape. I beat my chest, and every night I build a new bed.', easy: 'I am big and strong. I beat my chest. Boom, boom!' },
  flamingo: { name: 'flamingos', icon: '🦩', fact: 'Flamingos are pink because of the shrimp they eat.', hard: 'The tiny shrimp I eat give me my color, and I sleep on one leg.', easy: 'I am pink. I stand on one leg.' },
  elephant: { name: 'elephant', icon: '🐘', fact: 'An elephant’s trunk has about 40,000 muscles.', hard: 'I weigh as much as three cars, and I drink with my nose.', easy: 'I am big and gray. I have a long, long nose.' },
  lion: { name: 'lion', icon: '🦁', fact: 'You can hear a lion roar from 5 miles away.', hard: 'I sleep up to 20 hours a day, and people still call me king.', easy: 'I have big hair. I say ROAR!' },
  monkey: { name: 'monkeys', icon: '🐵', fact: 'Some monkeys use their tail like an extra hand.', hard: 'My tail works like an extra hand, so I can swing and eat at the same time.', easy: 'I swing in the trees. I love bananas.' },
  giraffe: { name: 'giraffe', icon: '🦒', fact: 'A giraffe’s tongue is purple, and about as long as your arm.', hard: 'I never need a ladder. My tongue is purple, and I am the tallest animal on land.', easy: 'My neck is very, very long.' },
  panda: { name: 'pandas', icon: '🐼', fact: 'A panda eats bamboo for about 12 hours every day.', hard: 'I eat for about 12 hours every day, and it is almost always bamboo.', easy: 'I am black and white. I eat bamboo.' },
  zebra: { name: 'zebra', icon: '🦓', fact: 'No two zebras have the same stripes.', hard: 'No one else in the world has the same coat as me, not even my mother.', easy: 'I look like a horse with stripes.' },
  pig: { name: 'pigs', icon: '🐷', fact: 'Pigs are so smart that some learned to play a video game.', hard: 'I can hardly sweat, so I roll in the mud to cool down.', easy: 'I am pink. I say oink!' },
  hippo: { name: 'hippos', icon: '🦛', fact: 'A hippo can open its mouth 4 feet wide.', hard: 'I stay in the water all day, and I can open my mouth 4 feet wide.', easy: 'I am big and round. I sit in the water.' },
  kangaroo: { name: 'kangaroo', icon: '🦘', fact: 'A newborn kangaroo is as small as a jelly bean.', hard: 'My baby is born as small as a jelly bean. Then it grows up in my pocket.', easy: 'I hop, hop, hop. My baby is in my pocket.' },
  croc: { name: 'crocodiles', icon: '🐊', fact: 'The family of the crocodiles is older than T. rex.', hard: 'My family was here before T. rex, and I have more than 60 teeth.', easy: 'I am green. I have a lot of teeth. Snap!' },
  parrot: { name: 'parrots', icon: '🦜', fact: 'Some parrots live for more than 60 years.', hard: 'I can live for more than 60 years, and I repeat what you say.', easy: 'I can fly. I can talk like you!' },
  butterfly: { name: 'butterfly', icon: '🦋', fact: 'A butterfly tastes with its feet.', hard: 'I used to be a caterpillar. Now I taste flowers with my feet.', easy: 'I have big wings with pretty colors.' },
  sloth: { name: 'sloth', icon: '🦥', fact: 'A sloth climbs down from its tree about once a week.', hard: 'I climb down from my tree only about once a week. What is the hurry?', easy: 'I am very, very, very slow.' },
};
const IDS = Object.keys(ANIMALS), ROUNDS = 4;

export class Zoo {
  readonly group: THREE.Group; readonly near = new THREE.Group(); readonly site: Site; readonly usables: (Usable & { /** the animal it belongs to */ id?: string })[] = []; readonly riders: Riders; readonly homes: Record<string, Home>; readonly box = new THREE.Box3(V(ZOO.x - 114, -2, LANE.z0 - 4), V(ZOO.x + 90, 24, ZOO.z + 59)); readonly bulbs;
  private w: Water = water(ZOO.z - 90, ZOO.z + 90, 1, 0); private bo = new Beast('gorilla'); private fists: THREE.Group[]; private beat = 0; private hello = 0; private zuzu: any; private gus: any; private cheerT = 0; private lunch: THREE.Group; private talk = { zuzu: 0, gus: 0 }; private boing: THREE.Vector3 | null = null; private wasNear = false;
  /** bringing lunch: which round, for whom, the last ones */ job: { n: number; who: string; done: string[] } | null = null; private busy = false;
  constructor(scene: THREE.Object3D, RAPIER: R, world: InstanceType<R['World']>, readonly S: Stage, private shop: () => void) {
    const site = (this.site = new Site(RAPIER, world, scene, this.w)); this.group = site.group; this.bulbs = site.bulb; this.group.add(this.near); this.riders = new Riders(this.near, 12); for (const o of this.near.children) { o.userData.noCollide = true; o.layers.set(SMALL); }
    site.ground(); site.dome(); site.pond(); site.homes(); this.hut(); this.fists = this.gate(); site.finish();
    const jet = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.74, roughness: 0.05, emissive: 0x2a6a8a, emissiveIntensity: 0.45 }), z: Zo = {
      S, site, near: this.near, jet, use: (u, v, h, reach, name, verb, fn, id) => this.use(u, v, h, reach, name, verb, fn, id), met: (id) => this.met(id), coins: (n) => S.T.pay(n), cheer: (s) => { this.cheerT = Math.max(this.cheerT, s); }, boing: (p) => { this.boing = p; },
      score: (id, n) => { const l = S.T.learner(); if (!l) return; const s = (l.p.scores ??= {}); if (n > (s[id] ?? 0)) { s[id] = n; l.save(); } },
    }; this.homes = { flamingo: flamingos(z), elephant: trumpet(z), lion: salon(z), monkey: monkeys(z), giraffe: stretch(z), panda: pandas(z), zebra: painter(z), pig: pigRace(z), hippo: hippos(z), kangaroo: pouch(z), croc: crocs(z), parrot: parrots(z), butterfly: flutter(z), sloth: slow(z) };
    // the lunch box the child carries round
    const k = new Skin().add(rbox(0.62, 0.42, 0.46, 0.08), 0xff7a3d, 0, 0, 0).add(rbox(0.66, 0.1, 0.5, 0.04), WHITE, 0, 0.12, 0).add(new THREE.TorusGeometry(0.15, 0.035, 8, 18, PI), WHITE, 0, 0.21, 0).s(0.07, 0xffd23f, 0, 0.05, 0.25, { sz: 0.4 }, 10); this.lunch = part(this.near, k); this.lunch.visible = false;
  }
  private use(u: number, v: number, h: number, reach: number, name: string, verb: () => string, fn: () => void, id?: string) { const o: Usable = { p: P(u, v, TOP + h), reach, name, verb: () => (this.S.hold || this.busy ? '' : id && this.job ? `Give the lunch box to the ${ANIMALS[id].name}` : verb()), use: () => (id && this.job ? this.give(id, o.p) : fn()) }; this.usables.push(Object.assign(o, { id })); return o; }
  get found() { return IDS.filter((id) => this.S.T.learner()?.p.found?.includes('zoo:' + id)); }
  /** met an animal for the first time: one more in the keeper's book, and something true about it */
  private met(id: string) {
    const T = this.S.T, l = T.learner(); if (!l || l.p.found?.includes('zoo:' + id)) return; (l.p.found ??= []).push('zoo:' + id); l.save(); const n = this.found.length; T.ui.toast(`${ANIMALS[id].icon} ${n} of ${IDS.length} · ${ANIMALS[id].fact}`, 6);
    if (n === IDS.length) { if (!l.p.owned.includes('zoo-keeper')) l.p.owned.push('zoo-keeper'); T.pay(15); l.save(); setTimeout(() => { T.ui.toast('🏅 You met ALL the animals! You get the keeper’s hat! 🪙 +15', 7); say('You met all the animals! You are a real zookeeper now!', this.zv); T.sp.burst(T.player.position.clone().setY(2.5), 160, [0xffd23f, 0xff7ab8, 0x8fe8ff, 0x8fe04a], 7, 0.18, -3); }, 6500); }
  }
  // ================= King Bo, the way in =================
  private gate() {
    const b = this.bo; b.g.position.set(GATE.x, TOP, GATE.z); b.g.rotation.y = -L; b.voice = { pitch: 0.3, rate: 0.85, who: 'king' }; b.turn = 0.75; part(b.g, kingBo(new Skin())); b.head = part(b.g, kingHead(new Skin()), 0, 16.3, 0.5); b.lids = part(b.head, new Skin().s(0.53, 0x4a4f6e, -0.72, 0.62, 1.98).s(0.53, 0x4a4f6e, 0.72, 0.62, 1.98)); b.jaw = part(b.head, new Skin().s(1.0, 0xb9a59a, 0, -0.1, 0.9, { sy: 0.42, sz: 0.9 }).s(0.7, 0x9a3a4a, 0, 0.06, 1.0, { sy: 0.36, sz: 0.9 }), 0, -1.35, 0.6); this.group.add(b.g);
    const f = [-1, 1].map((s) => part(b.g, new Skin().tube([[0, 0, 0], [s * 2.3, -1.6, 0.4], [s * 2.0, -3.4, 2.0], [s * -0.6, -2.0, 4.0]], 1.35, 0.95, 0x4a4f6e, 22, 14).s(1.15, 0xb9a59a, s * -1.1, -1.7, 4.25, {}, 18), s * 4.5, 12.9, -0.2)); const sg = board('🦍 MONSTER ZOO', '#2f7a3f', '#ffe27a', 9.2, 1.75); sg.position.set(0, 6.2, 3.34); sg.userData.noCollide = true; b.g.add(sg);
    for (const s of [-1, 1]) { this.site.box(-88 - 1.2, 1.5, s * 5.1, 3.2, 1.8, 2.0); } this.use(-91.5, 0, 1.9, 5.5, 'King Bo', () => (this.beat > 0 ? '' : 'Say hi to King Bo'), () => { this.met('gorilla'); this.beat = 3.4; b.say(pick(['OOGA! OOGA! OOGA!', 'BOOM! BOOM! I am King Bo!', 'You are strong! But I am STRONGER!'])); const kid = this.S.T.player; kid.arms = (k: any, t: number) => { [k.armL, k.armR].forEach((a: THREE.Group | undefined, i) => { if (a) a.rotation.set(-1.35 + Math.sin(t * 17 + i * PI) * 0.35, 0, (i ? 1 : -1) * 0.75); }); }; setTimeout(() => { kid.arms = null; }, 3300); }, 'gorilla'); return f;
  }
  // ================= the shop and the keeper's corner =================
  private hut() {
    const { site } = this, k = site.at(-71, -20.5), G = 0x4fae6a, W = 0xfff3dc; k.add(rbox(8.4, 0.3, 5.4, 0.1), 0xc98a5a, 0, 0.1, 0).add(rbox(7.6, 3.4, 4.0, 0.15), W, 0, 1.8, -0.4).box(5.8, 1.7, 0.2, 0x3a2f4a, 0, 2.35, 1.56).add(rbox(6.4, 1.2, 0.9, 0.1), G, 0, 0.8, 2.0).add(rbox(6.8, 0.14, 1.2, 0.06), 0xffe0a0, 0, 1.45, 2.05); for (let i = 0; i < 12; i++) k.add(rbox(0.6, 0.12, 2.1, 0.05), i % 2 ? WHITE : 0xff7a3d, -3.3 + i * 0.6, 3.55, 2.35, { rx: 0.32 }).s(0.3, i % 2 ? WHITE : 0xff7a3d, -3.3 + i * 0.6, 3.22, 3.34, { sy: 0.6, sz: 0.3 }, 10); for (const s of [-1, 1]) k.cyl(0.08, 0.08, 3.1, WHITE, s * 3.3, 1.7, 3.15, {}, 8);
    // a roof like a zebra, a giraffe looking out of it
    k.add(new THREE.CylinderGeometry(2.7, 2.7, 8.2, 3, 1, false, PI), 0x7a4a2a, 0, 4.6, -0.4, { rz: L, sx: 0.5, rx: 0 }); for (let i = 0; i < 9; i++) k.box(0.1, 0.1, 5.0, 0x5a3520, -3.8 + i * 0.95, 3.5, -0.4); this.site.box(-71, 1.6, -20.6, 4.0, 2.0, 2.7);
    [[-2.6, 0xff9ac8], [-1.6, 0xffc93a], [1.7, 0x8fd8ff], [2.6, 0x8fe04a]].forEach(([x, c], i) => { k.cyl(0.1, 0.16, 0.42, 0xb8bcc8, x, 1.72, 2.0, {}, 10).s(0.3, c, x, 2.06, 2.0, {}, 14); for (const s of [-1, 1]) if (i % 2) k.s(0.12, c, x + s * 0.2, 2.32, 2.0, {}, 8); else k.cone(0.09, 0.28, c, x + s * 0.17, 2.4, 2.0, {}, 8); }); const sg = board('🧢 ZOO SHOP', '#ff5c8a', '#ffffff', 5.2, 1.0), sp = P(-71, -20.5 + 1.72, TOP + 4.5); sg.position.copy(sp); sg.userData.noCollide = true; this.group.add(sg); k.add(rbox(5.5, 1.3, 0.2, 0.08), 0xffd23f, 0, 4.5, 1.58);
    this.gus = makeMonster({ color: 0xff9a4a, shape: 'round', eyes: 3, top: 'stalks', teeth: 'grin', size: 0.95, seed: 91, acc: 'apron', accColor: 0x4fae6a }); this.gus.g.position.copy(P(-71, -20.5 + 1.0, TOP + 0.75)); this.near.add(this.gus.g); this.gus.g.traverse((o: THREE.Object3D) => { o.userData.noCollide = true; });
    this.use(-71, -16.4, 1.9, 3.6, 'zoo shop', () => 'Look at the zoo shop', () => { say(pick(['Welcome! Do you want to be a flamingo?', 'New hats! They only bite a little!', 'Everything here is wild!']), monsterVoice(91, 0.95)); this.talk.gus = 2.5; this.shop(); });
    // the keeper: a cart full of lunch boxes
    const c = site.at(-71.5, 16.4, PI); c.add(rbox(3.4, 0.9, 1.5, 0.1), 0x4a9ad8, 0, 0.95, 0).add(rbox(3.6, 0.12, 1.7, 0.05), 0xffe0a0, 0, 1.42, 0); for (const s of [-1, 1]) for (const e of [-1, 1]) c.add(new THREE.TorusGeometry(0.42, 0.09, 8, 22), 0x3a3f58, s * 1.1, 0.42, e * 0.72).cyl(0.09, 0.09, 0.14, 0xffd23f, s * 1.1, 0.42, e * 0.72, { rx: L }, 10); for (let i = 0; i < 5; i++) c.add(rbox(0.58, 0.4, 0.44, 0.07), [0xff7a3d, 0x58b8e8, 0xffc93a, 0x9a6af0, 0x6fd06a][i], -1.25 + (i % 4) * 0.8, 1.68 + (i > 3 ? 0.42 : 0), i % 2 ? 0.2 : -0.15, { ry: i * 0.3 }).add(new THREE.TorusGeometry(0.13, 0.03, 6, 14, PI), WHITE, -1.25 + (i % 4) * 0.8, 1.88 + (i > 3 ? 0.42 : 0), i % 2 ? 0.2 : -0.15, { ry: i * 0.3 }); for (const s of [-1, 1]) c.cyl(0.05, 0.05, 2.0, WHITE, s * 1.6, 2.3, -0.6, {}, 7); c.add(rbox(3.6, 0.1, 1.8, 0.04), 0xff5c8a, 0, 3.3, -0.2, { rx: 0.12 }); site.box(-71.5, 0.8, 16.4, 1.8, 1.1, 0.9);
    this.zuzu = makeMonster({ color: 0x5cc8a8, shape: 'pear', eyes: 2, top: 'ears', teeth: 'grin', size: 1.05, seed: 77, acc: 'scarf', accColor: 0xff7a3d }); const zg = this.zuzu.g as THREE.Group; zg.position.copy(P(-68.4, 14.6)); zg.rotation.y = PI - 0.3; this.near.add(zg); const hat = goodHat('zoo-keeper'); if (hat) { hat.position.set(0, 1.18, 0); hat.scale.setScalar(1.15); zg.add(hat); } zg.traverse((o) => { o.userData.noCollide = true; });
    this.use(-68.4, 13.6, 2.0, 3.4, 'Zuzu', () => 'Talk to Zuzu the keeper', () => void this.keeper());
  }
  private zv = monsterVoice(77, 1.05);
  /** the keeper: her book of animals, or a job */
  private async keeper() {
    const T = this.S.T, kid = T.player, have = this.found, book = IDS.map((id) => `<span style="font-size:46px;line-height:1.25;margin:0 5px;${have.includes(id) ? '' : 'filter:grayscale(1) brightness(.55);opacity:.35'}">${ANIMALS[id].icon}</span>`).join(''); this.talk.zuzu = 4; const hi = this.job ? 'You still have a lunch box! Listen to the riddle again.' : have.length === IDS.length ? 'You know all my animals! Will you help me with lunch?' : 'Hello! These are the animals you know. Will you help me with lunch?';
    const i = await T.ui.story('', `<p style="font-size:30px;font-weight:700;margin:0 0 6px">${have.length} of ${IDS.length} animals</p><div style="max-width:640px">${book}</div>`, [{ text: this.job ? 'The riddle again' : 'I will bring lunch!', face: '🧺', color: '#ffd23f' }, { text: 'Bye, Zuzu', face: '👋', color: '#b8f0a8' }], hi); if (i !== 0) return; if (!this.job) this.job = { n: 0, who: this.next([]), done: [] }; void kid; await this.riddle();
  }
  private next(done: string[]) { const l = IDS.filter((id) => !done.includes(id)); return pick(l); }
  private async riddle() { const j = this.job; if (!j) return; const T = this.S.T, a = ANIMALS[j.who], r = T.learner()?.track === 'reading' ? a.easy : a.hard; await T.ui.story('🧺', `<p style="font-size:24px;margin:0 0 4px;opacity:.7">Lunch box ${j.n + 1} of ${ROUNDS}</p><p style="font-size:32px;font-weight:700;margin:0">${r}</p><p style="font-size:26px;margin:10px 0 0">Who am I?</p>`, [{ text: 'I will find you!', face: '🔎', color: '#ffd23f' }], r + ' Who am I?'); }
  /** the lunch box goes to this animal: right or wrong? */
  private async give(id: string, at: THREE.Vector3) {
    const j = this.job, T = this.S.T; if (!j || this.busy) return; const a = ANIMALS[id];
    if (id !== j.who) { T.ui.toast(`${a.icon} “No, thank you! That is not my lunch.”`, 3); say('No, thank you! That is not my lunch!', { pitch: 1.2 }); T.sp.burst(at.clone(), 14, [0xb8c0d0, 0xffffff], 2, 0.15, -1); setTimeout(() => { if (this.job === j) void this.riddle(); }, 2600); this.busy = true; setTimeout(() => { this.busy = false; }, 2700); return; }
    this.busy = true; this.met(id); j.n++; j.done.push(id); T.sp.burst(at.clone(), 90, [0xffd23f, 0xff7ab8, 0x8fe8ff, 0x8fe04a], 6, 0.17, -3); T.player.act = { emo: 'laugh', cheer: 1 }; this.cheerT = Math.max(this.cheerT, 3); say(pick(['Yum! Thank you! That is MY lunch!', 'My favorite! You are the best!', 'Munch munch! You found me!']), { pitch: 1.3 }); T.ui.toast(`${a.icon} Yes! The ${a.name}!`, 2.6); await new Promise((r) => setTimeout(r, 2700)); if (!this.S.hold) T.player.act = null; this.busy = false;
    if (j.n >= ROUNDS) { this.job = null; T.pay(6); T.ui.toast('🧺 Everybody has lunch! Great job, keeper! 🪙 +6', 5); say('Everybody has lunch! Great job, keeper!', this.zv); } else { j.who = this.next(j.done); void this.riddle(); }
  }
  // ================= every frame =================
  lights(put: (kind: Glow, x: number, y: number, z: number, c: number) => void) { for (const [x, y, z, c] of this.bulbs) put('bulb', x, y, z, c); for (const [x, y, z, c] of this.site.globe) put('globe', x, y, z, c); for (const [u, v, y, c] of [[-92, 3.6, 5.2, 0xffd890], [-92, -3.6, 5.2, 0xffd890], [0, 0, 4, 0xc8ffb0], [6, -5, 3, 0xffb0e0], [-6, 5, 3, 0xb0e0ff], [-71, -17.4, 3.2, 0xffb070], [6, -39, 3, 0xff9ad0], [16, -39, 3, 0xff9ad0], [-18, 38, 2, 0x8fd8ff], [33, 3, 2.4, 0x8fffc0], [HILL.u - 8, HILL.v, 2, 0xc8ffa0]]) { const p = P(u, v, y); put('bulb', p.x, p.y, p.z, c); } }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { if (p.x < 336 || p.x > 530 || p.z < 218 || p.z > 340) return null; let u: Usable | null = null, d = 1e9; for (const q of this.usables) { const e = Math.hypot(q.p.x - p.x, q.p.z - p.z), h = q.p.y - p.y; if (e < q.reach && e < d && h < 3 && h > 0.2 && q.verb()) { u = q; d = e; } } return u ? { u, d } : null; }
  /** far off nothing moves here (the camera may still be close: the flight, a look with the binoculars) */
 
  update(dt: number, t: number, p: THREE.Vector3) {
    const T = this.S.T, du = p.x - ZOO.x, dv = p.z - ZOO.z, away = Math.max(Math.abs(du) - 90, Math.abs(dv) - 58), near = away < 90; this.near.visible = near; this.w.uT.value = t; if (away < 260) { this.bo.life(dt, t, p); this.beat = Math.max(0, this.beat - dt); this.fists.forEach((f, i) => { const k = this.beat > 0 && this.beat < 3.1 ? Math.max(0, Math.sin(t * 13 + i * PI)) : 0; f.rotation.x += (-k * 0.3 + Math.sin(t * 0.8) * 0.015 - f.rotation.x) * Math.min(1, dt * 16); }); if (this.beat > 0.2 && this.beat < 3.1 && Math.random() < dt * 9 && away < 40) T.cam.kick(0.018, 0.12); }
    this.riders.begin(); if (near) {
      this.hello -= dt; const g = Math.hypot(p.x - GATE.x + 8, p.z - GATE.z); if (g < 24 && this.hello < 0 && !this.S.hold) { this.hello = 90; this.beat = 3; this.bo.say(pick(['OOGA OOGA! Welcome to the monster zoo!', 'OOGA! Come in, little one! My friends are waiting!'])); }
      for (const h of Object.values(this.homes)) h.update(dt, t, p); this.crowd(dt, t, p); this.talk.zuzu = Math.max(0, this.talk.zuzu - dt); this.talk.gus = Math.max(0, this.talk.gus - dt); const zd = Math.hypot(p.x - this.zuzu.g.position.x, p.z - this.zuzu.g.position.z), look = zd < 12 ? [p.x, 1.2, p.z] : undefined; if (away < 40) { poseMonster(this.zuzu, t, { emo: 'happy', waveR: zd < 14 && zd > 4 ? 1 : 0, talk: this.talk.zuzu > 0 ? 1 : 0, lookAt: look }); poseMonster(this.gus, t + 3, { emo: 'happy', talk: this.talk.gus > 0 ? 1 : 0 }); }
      if (zd < 9 && !this.wasNear && !this.job && !this.S.hold) { this.talk.zuzu = 2.5; say(pick(['Hello! I am Zuzu. I take care of everybody here!', 'Oh good, a helper! I have so many lunch boxes!']), this.zv); } this.wasNear = zd < (this.wasNear ? 30 : 9); this.lunch.visible = !!this.job && !this.S.hold; if (this.lunch.visible) { const q = T.player.position; this.lunch.position.set(q.x, q.y + 1.95 + Math.sin(t * 3) * 0.04, q.z); this.lunch.rotation.y = t * 0.8; } if (this.job && away > 60) this.job = null;
    } this.riders.end();
  }
  private views: [number, number, number, number][] = [[-22, -33.9, PI, 1], [-20.4, -34.1, PI, 2], [6.5, -34, PI, 4], [16.8, -34, PI, 5], [44.4, -33.9, PI, 0], [58.7, -13, L, 3], [59, -21.4, L, 1], [15.4, 34, 0, 2], [6.4, 34.1, 0, 0], [-13.6, 34, 0, 4], [-51, 34, 0, 5], [-41.4, 34.1, 0, 3], [49.4, 33.8, 0.2, 1], [19.5, 4.6, L, 0], [19.8, -4.8, L, 4]];
  private crowd(dt: number, t: number, p: THREE.Vector3) {
    this.cheerT = Math.max(0, this.cheerT - dt); const r = this.riders, q = V(), wild = this.cheerT > 0, B = this.boing, up = (x: number, z: number) => (B && Math.hypot(B.x - x, B.z - z) < 11 ? 1 : 0);
    for (let i = 0; i < 16; i++) { const dir = i % 2 ? 1 : -1, sp = 1.1 + (i % 4) * 0.18, a = loopAt(i * (AROUND / 16) + dir * sp * t, (i % 3 - 1) * 1.5), x = ZOO.x + a.u, z = ZOO.z + a.v, d = Math.hypot(p.x - x, p.z - z), jump = up(x, z); if (B && Math.hypot(B.x - x, B.z - z) < 2.4 && B.y < 2) continue; q.set(x, TOP + (jump ? Math.abs(Math.sin(t * 9 + i)) * 0.6 : Math.abs(Math.sin(t * 6 + i)) * 0.06), z); if (d < 1.1) q.x += (x - p.x) * 0.8; r.stand(i, q, a.h + (dir > 0 ? 0 : PI), Math.sin(t * 6 + i) * 0.05, 0, 0.92 + (i % 3) * 0.06, !!jump); }
    this.views.forEach(([u, v, h, i], j) => { const x = ZOO.x + u, z = ZOO.z + v, w = wild && Math.hypot(p.x - x, p.z - z) < 40; r.stand(i, q.set(x, TOP + (w ? Math.abs(Math.sin(t * 9 + j)) * 0.35 : 0), z), h + Math.sin(t * 0.5 + j) * 0.25, Math.sin(t * 1.2 + j) * 0.03, 0, 0.9, w); });
    for (let i = 0; i < 18; i++) { const u = 1.4 + (i % 9) * 2.35 + (i > 8 ? 0.9 : 0), row = i > 8 ? 1 : 0, w = wild && Math.abs(du(p)) < 40; r.stand(i * 5 + 1, q.copy(P(u, 49.2 + row * 1.5, TOP + 0.56 + row * 0.6 + (w ? Math.abs(Math.sin(t * 9 + i * 1.7)) * 0.4 : 0))), PI + Math.sin(t * 0.6 + i) * 0.2, 0, 0, 0.86, w); }
    [[-33, 11, 0.4], [-33, 11, 2], [-27.5, 15, 3.6], [-27.5, 15, 0.4], [-37, 17, 5.1], [-37, 17, 2]].forEach(([u, v, a], i) => r.stand(i + 2, q.copy(P(u + Math.cos(a) * 1.75, v + Math.sin(a) * 1.75, TOP + 0.45)), Math.atan2(-Math.cos(a), -Math.sin(a)), Math.sin(t * 2 + i) * 0.05, Math.sin(t * 3 + i * 2) * 0.03, 0.85));
  }
}
const du = (p: THREE.Vector3) => p.x - ZOO.x;
