// Something to do on every holiday. Each month has its own big thing on the plaza with a monster
// beside it who needs help: lower the New Year ball, carry heart mail, chase the rainbow, hunt eggs,
// grow giant flowers, a water fight, a rocket show, wish lanterns, apple shaking, trick or treat, a
// feast with a parade, and trimming the giant tree. The first time wins that holiday's hat, and it
// can be played again as often as the child likes. Here is what they share; the twelve are in scenes.ts.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { Walker } from '../../actors/crowd';
import type { Learner } from '../../learn/engine';
import type { LearnUi } from '../../ui/learnUi';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';
import type { Snowballs } from '../snowball';
import type { Usable } from '../interiors';
import { Fireworks } from '../../fx/fireworks';
import { askOne } from '../../learn/quick';
import { gateQuestion, type GateQ } from '../isles/race/gates';
import { say, monsterVoice, type VoiceStyle } from '../../audio/voice';
import { DOOR_COLORS } from '../../ui/raceUi';
import { decoMat, hatG } from './deco';
import { MONTHS, type FestId, type Month } from './months';
import { SKY } from './shapes';
import type { Year } from './year';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
import { SCENES } from './scenes';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2;
export const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], rand = (a: number, b: number) => a + Math.random() * (b - a);
/** where the month's big thing stands on the plaza, and which way it looks */
export const CENTRE = V(11.5, 0, 7), CENTRE_YAW = -0.75;
export interface FestTools {
  scene: THREE.Scene; RAPIER: R; world: InstanceType<R['World']>; player: Player; cam: FollowCam; ui: LearnUi; sp: Sparkles; fx: Particles; learner(): Learner | null; onCoins(): void; crowd: Walker[]; snowballs: Snowballs; year: Year;
  buildings: any[]; groundAt(x: number, z: number): number | null; free(x: number, z: number): boolean; title(t: string): void; startle(at: THREE.Vector3, r: number): void; /** the clock runs on until it is dark */ night(): number; skip(secs: number): void; /** the child can do things with its hands */ idle(): boolean; wear(id: string): void;
}
/** something to walk to: with a verb it needs the button, without one touching it is enough */
export interface Thing { p: THREE.Vector3; verb?: string; reach?: number; /** how high the yellow arrow floats (0 = none) */ arrow?: number; done?: boolean; on(t: Thing): void | Promise<void> }
export interface Guest { m: any; /** not the voice every monster of its size has */ voice?: VoiceStyle; g: THREE.Group; hat: THREE.Mesh; pose: any; at: THREE.Vector3; look: number | null; show: number; up: number; walk: THREE.Vector3 | null }
/** one holiday: its big thing (built the first time the game loads), what moves in it, and the game */
export interface Scene { /** what the button says */ verb: string; host: { name: string; spec: any; x: number; z: number }; build(g: THREE.Group, F: Fests): void; update?(dt: number, F: Fests): void; play(F: Fests): Promise<void>; /** back to how it was before */ reset(F: Fests): void }
const STOP = Symbol('stop');
const css = `#mw-fest { position: fixed; left: 50%; top: 14px; transform: translateX(-50%); z-index: 12; display: none; font: 700 34px/1.15 Fredoka, system-ui, sans-serif; text-align: center; color: #23305a; pointer-events: none; max-width: 70vw; } #mw-fest .q { background: #fffbef; border-radius: 24px; padding: 10px 24px; box-shadow: 0 5px 0 #0003; display: inline-block; } #mw-fest .pic { font-size: 50px; margin-right: 10px; vertical-align: middle; } #mw-fest b { color: #d6336c; }`;

export class Fests {
  readonly group = new THREE.Group(); /** what a month has standing about on the square; while it is being built, the one it goes into */ private places = {} as Record<FestId, THREE.Group>; place = new THREE.Group(); readonly sets = {} as Record<FestId, THREE.Group>; readonly guests: Guest[] = []; hosts = {} as Record<FestId, Guest>; readonly fw: Fireworks;
  /** what can be reached right now */ things: Thing[] = []; on = false; t = 0; now: FestId; private tok = 0; private next: FestId | null = null; private pop = 1; private far = 0; private arrows: THREE.InstancedMesh; private card: HTMLDivElement; private m4 = new THREE.Matrix4(); private wish = 12; private talk = 0;
  private hostU: Usable = { p: V(), reach: 3.4, verb: () => (this.on ? '' : SCENES[this.now].verb), use: () => { void this.start(); } }; private thingU: Usable = { p: V(), reach: 9, verb: () => '', use: () => {} };
  private extraU: Usable = { p: V(), reach: 9, verb: () => '', use: () => {} };
  /** steps of the child on its own things, each frame (a ride on a balloon) */ riding: { u: Usable; step(dt: number): boolean; off(): void } | null = null;
  readonly mat = decoMat(); /** a mission needs the square: everything of the holiday is put away */ hush = false;
  /** one more thing by the stage that always works (the menorah) */ extra: Usable | null = null; /** where the street's hydrants are */ readonly hydrants: { x: number; z: number }[]; /** the flying sleigh from deco.ts */ readonly sleigh: THREE.BufferGeometry;

  constructor(readonly k: FestTools, m: Month, o: { hydrants: { x: number; z: number }[]; sleigh: THREE.BufferGeometry }) {
    this.hydrants = o.hydrants; this.sleigh = o.sleigh;
    k.scene.add(this.group); this.group.name = 'fests'; this.now = m.fest; this.fw = new Fireworks(this.group);
    const st = document.createElement('style'); st.textContent = css; document.head.append(st); this.card = document.createElement('div'); this.card.id = 'mw-fest'; document.body.append(this.card);
    MONTHS.forEach((mo, i) => {
      const g = (this.sets[mo.fest] = new THREE.Group()), s = SCENES[mo.fest]; g.position.copy(CENTRE); g.rotation.y = CENTRE_YAW; g.visible = mo.fest === this.now; this.group.add(g); this.place = this.places[mo.fest] = new THREE.Group(); this.place.visible = g.visible; this.group.add(this.place); s.build(g, this);
      const h = (this.hosts[mo.fest] = this.guest(s.host.spec, hatG(mo.fest))); if (s.host.name === 'Santa Claws') h.voice = { who: 'santa' }; h.at.copy(this.w(s.host.x, 0, s.host.z)); h.look = null; h.show = mo.fest === this.now ? 1 : 0; h.g.rotation.y = CENTRE_YAW; void i;
    });
    // four more monsters who play whoever is needed
    const G = [{ color: 0xff8a3c, shape: 'round', eyes: 1, top: 'horns', teeth: 'grin', size: 0.95 }, { color: 0x3dc8b8, shape: 'egg', eyes: 3, top: 'antenna', teeth: 'one', size: 0.9 }, { color: 0xb388ff, shape: 'pear', eyes: 2, top: 'ears', teeth: 'under', fur: true, size: 0.95 }, { color: 0xff6fa8, shape: 'bean', eyes: 2, top: 'tuft', teeth: 'fang', size: 0.9 }];
    G.forEach((s) => { const q = this.guest(s, null); this.guests.push(q); });
    const a = new THREE.ConeGeometry(0.34, 0.62, 4).rotateX(PI).translate(0, 0.31, 0); this.arrows = new THREE.InstancedMesh(a, new THREE.MeshBasicMaterial({ color: 0xffd23f }), 14); this.arrows.count = 0; this.arrows.frustumCulled = false; this.arrows.layers.set(1); this.arrows.userData.noCollide = true; this.group.add(this.arrows);
    // the round stage under it, and the big thing itself
    k.world.createCollider(k.RAPIER.ColliderDesc.cylinder(0.17, 2.95).setTranslation(CENTRE.x, 0.17, CENTRE.z)); k.world.createCollider(k.RAPIER.ColliderDesc.cylinder(3, 1.0).setTranslation(CENTRE.x, 3, CENTRE.z));
    this.group.traverse((o) => { o.userData.noCollide = true; });
  }
  /** a monster of our own */
  private guest(spec: any, hat: THREE.BufferGeometry | null): Guest {
    const m = makeMonster(spec), g = new THREE.Group(); g.add(m.g); g.visible = false; this.group.add(g); const h = new THREE.Mesh(hat ?? hatG('newyear'), this.mat); h.position.set(0, m.top - 0.06, 0.02); h.rotation.x = -0.08; h.visible = !!hat; m.inner.add(h);
    return { m, g, hat: h, pose: {}, at: V(), look: null, show: 0, up: 0, walk: null };
  }
  /** a thing in the holiday colours: it can move, turn and glow */
  mesh(geo: THREE.BufferGeometry, parent: THREE.Object3D, x = 0, y = 0, z = 0, shadow = true) { const m = new THREE.Mesh(geo, this.mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }
  /** from the stage's own metres to the world */
  w(x: number, y: number, z: number) { const c = Math.cos(CENTRE_YAW), s = Math.sin(CENTRE_YAW); return V(CENTRE.x + x * c + z * s, y, CENTRE.z - x * s + z * c); }
  get actors() { return [...Object.values(this.hosts), ...this.guests].map((q) => q.g); }
  get host() { return this.hosts[this.now]; }
  get kid() { return this.k.player.position; }

  // ---------- what the games are made of ----------
  private live<T>(p: Promise<T>): Promise<T> { const tok = this.tok; return p.then((v) => { if (tok !== this.tok) throw STOP; return v; }); }
  /** for a promise of somebody else (a card) */ live2<T>(p: Promise<T>) { return this.live(p); }
  wait(s: number) { return this.live(new Promise<void>((r) => setTimeout(r, s * 1000))); }
  /** wait until something is so */
  until(f: () => boolean) { return this.live(new Promise<void>((r) => { this.waits.push({ f, r }); })); } private waits: { f: () => boolean; r: () => void }[] = [];
  says(text: string, g: Guest = this.host) { this.talk = Math.min(4, 1 + text.length * 0.06); this.talker = g; void say(text, g.voice ?? monsterVoice(g.m.seed, g.m.size)); } private talker: Guest | null = null;
  /** a card from the monster of the month */
  async tell(pic: string, text: string, buttons: string[] = ["Let's go!"]) { this.says(text); return this.live(this.k.ui.story(pic, `<p style="font-size:28px;font-weight:700;margin:6px 0">${text}</p>`, buttons.map((t) => ({ text: t })))); }
  /** Questions until one is right (the game stops when the child quits). */
  async ask(title: string, icon: string, note: string, right?: string) { const L = this.k.learner(); if (!L) return; for (;;) { const r = await this.live(askOne(this.k.ui, L, title, icon, note, right)); if (r) return; if (r === null) throw STOP; } }
  /** All of these, in any order. */
  async visit(l: Thing[], each?: (n: number, of: number) => void) { let n = 0; await this.live(new Promise<void>((done, fail) => { const tok = this.tok; this.things = l.map((q) => ({ ...q, on: async () => { try { await q.on(q); } catch (e) { fail(e); return; } if (tok !== this.tok) return; n++; each?.(n, l.length); if (n === l.length) done(); } })); })); this.things = []; }
  /** The answer is something in the world to walk to: the question stays on top of the screen. */
  question(): GateQ | null { const L = this.k.learner(); if (!L) return null; const q = gateQuestion(L), p = q.a.q; this.show(`${p.picture ? `<span class="pic">${p.picture}</span>` : ''}${p.prompt}`); if (p.say || L.track === 'reading') void say(q.say); return q; }
  answered(q: GateQ, right: boolean) { this.k.learner()?.answer(q.a, right, false, 9000); }
  show(html: string | null) { if (html && !this.on) return; this.card.style.display = html ? 'block' : 'none'; this.card.innerHTML = html ? `<div class="q">${html}</div>` : ''; }
  coins(n: number) { this.k.learner()?.addCoins(n); this.k.onCoins(); }
  burst(at: THREE.Vector3, n = 60, up = 5, wide = 3, size = 0.2, pics = this.k.year.now.air.pics) { this.k.year.air.burst(at, pics, n, up, wide, size); }
  sparkle(at: THREE.Vector3, n = 40, c?: number[]) { this.k.sp.burst(at, n, c ?? SKY, 5, 0.12, -3); }
  /** rockets for a while */
  async show4(secs: number, every = 0.45, r = 26, h = 40) { for (let t = 0; t < secs; t += every) { const a = rand(0, TAU); this.fw.launch(V(Math.cos(a) * rand(8, r), 1, Math.sin(a) * rand(8, r) - 12), rand(h * 0.7, h * 1.2), (Math.random() * 4) | 0); await this.wait(every); } }
  /** the evening comes quickly */
  async dusk() { if (this.k.night() > 0.75) return; this.k.title('🌙'); for (let i = 0; i < 240 && this.k.night() < 0.8; i++) { this.k.skip(6); await this.wait(0.03); } }
  /** everybody near jumps for joy */
  cheer(r = 40) { this.k.startle(CENTRE, r); for (const g of [this.host, ...this.guests]) if (g.show) g.pose = { cheer: 1, emo: 'laugh' }; }
  /** a free spot on the street, between these distances from the middle of town */
  spot(a: number, b: number, away: THREE.Vector3[] = [], gap = 9) { for (let i = 0; i < 400; i++) { const q = rand(0, TAU), r = rand(a, b), x = Math.cos(q) * r, z = Math.sin(q) * r, y = this.k.groundAt(x, z); if (y == null || y > 0.5 || !this.k.free(x, z) || Math.hypot(x - CENTRE.x, z - CENTRE.z) < 6 || away.some((v) => Math.hypot(v.x - x, v.z - z) < gap)) continue; return V(x, y, z); } return V(0, 0.02, 19); }
  /** one of our spare monsters comes to stand here */
  bring(i: number, at: THREE.Vector3, look: number | null = null, hat: FestId | null = null) { const g = this.guests[i]; g.at.copy(at); g.look = look; g.show = 1; g.pose = {}; g.hat.visible = !!hat; if (hat) g.hat.geometry = this.hosts[hat].hat.geometry; return g; }

  // ---------- start and end ----------
  async start() {
    if (this.on) return; const s = SCENES[this.now], L = this.k.learner(); if (!L) return; this.on = true; this.far = 0; const tok = ++this.tok; s.reset(this); L.startGame();
    try { await s.play(this); if (tok === this.tok) await this.finish(); } catch (e) { if (e !== STOP) console.error(e); } if (tok === this.tok) this.end();
  }
  /** it stops here (the month changed, the child walked away or quit) */
  end() { this.tok++; this.on = false; this.things = []; this.waits = []; this.show(null); this.k.snowballs.water = false; if (this.riding) { this.riding.off(); this.riding = null; } this.k.player.holding = false; for (const g of this.guests) { g.show = 0; g.walk = null; } this.host.pose = {}; SCENES[this.now].reset(this); }
  private async finish() {
    const L = this.k.learner(); if (!L) return; const id = `fest:${this.now}`, found = (L.p.found ??= []), first = !found.includes(id), hat = `holiday-${this.now}`, mo = this.k.year.now; this.cheer(); this.sparkle(V(this.kid.x, this.kid.y + 1.6, this.kid.z), 80);
    if (first) { found.push(id); if (!L.p.owned.includes(hat)) L.p.owned.push(hat); } this.coins(first ? 15 : 6); L.save();
    if (first) { const i = await this.live(this.k.ui.story(mo.icon, `<h2>You got the holiday hat!</h2><p style="font-size:26px;font-weight:700">+15 coins</p>`, [{ text: 'Put it on!' }, { text: 'Later' }], 'You got the holiday hat!')); if (i === 0) this.k.wear(hat); } else this.k.ui.toast(`${mo.icon} +6 coins`, 2.5);
  }
  /** the month changed: the old thing shrinks away, the new one pops up */
  set(m: Month) { if (m.fest === this.now && !this.next) return; if (this.on) this.end(); this.next = m.fest; }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (Math.abs(p.x) > 90 || Math.abs(p.z) > 90 || this.next || this.hush) return null; if (this.riding) return { u: this.riding.u, d: -2 };
    if (this.extra) { const d = Math.hypot(this.extra.p.x - p.x, this.extra.p.z - p.z); if (d < this.extra.reach && this.extra.verb()) { this.extraU.p.set(this.extra.p.x, 3.6, this.extra.p.z); this.extraU.verb = this.extra.verb; this.extraU.use = this.extra.use; return { u: this.extraU, d: d - 2.4 }; } }
    if (!this.on) { const h = this.host.at, d = Math.hypot(h.x - p.x, h.z - p.z), d2 = Math.hypot(CENTRE.x - p.x, CENTRE.z - p.z) - 2.6, e = Math.min(d, d2); if (e > 3.4 || p.y > 3) return null; this.hostU.p.set(h.x, h.y + this.host.m.top * this.host.m.size + 1.0, h.z); this.hostU.reach = 9; return { u: this.hostU, d: e - 1.2 }; }
    let b: Thing | null = null, bd = 1e9; for (const t of this.things) if (t.verb && !t.done) { const d = Math.hypot(t.p.x - p.x, t.p.z - p.z); if (d < (t.reach ?? 3) && d < bd && Math.abs(t.p.y - p.y) < 6) { b = t; bd = d; } } if (!b) return null;
    const t = b; this.thingU.p.set(t.p.x, Math.max(t.p.y, p.y) + 2.7, t.p.z); this.thingU.verb = () => t.verb!; this.thingU.use = () => { t.done = true; void t.on(t); }; return { u: this.thingU, d: bd - 1.5 };
  }
  update(dt: number, out: boolean, quiet: boolean) {
    this.t += dt; const p = this.kid, near = out && Math.abs(p.x) < 230 && Math.abs(p.z) < 230; this.group.visible = near && !this.hush; if (this.waits.length) for (const w of [...this.waits]) if (w.f()) { this.waits.splice(this.waits.indexOf(w), 1); w.r(); }
    if (this.on) { this.far = !out || Math.hypot(p.x, p.z) > 105 ? this.far + dt : 0; if (this.far > 12) this.end(); }
    // the monsters in the street talk about the holiday
    this.wish -= dt; if (this.wish < 0 && out && !quiet) { const w = this.k.crowd.find((q) => !q.duel && q.pos.distanceToSquared(p) < 55); if (w) { this.wish = rand(26, 48); void say(pick(this.k.year.now.wishes), monsterVoice(w.m.seed, w.m.size)); } else this.wish = 1.5; }
    if (this.next) { this.pop = Math.max(0, this.pop - dt * 2.6); if (this.pop === 0) { this.k.snowballs.water = false; this.sets[this.now].visible = this.places[this.now].visible = false; this.host.show = 0; this.now = this.next; this.next = null; this.sets[this.now].visible = this.places[this.now].visible = true; SCENES[this.now].reset(this); this.host.show = 1; this.wish = 4; } } else if (this.pop < 1) this.pop = Math.min(1, this.pop + dt * 0.9);
    if (!near) return; const u = this.pop, e = this.next ? u : u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(u * 13); this.sets[this.now].scale.setScalar(Math.max(0.001, e));
    this.talk -= dt; const all = [this.host, ...this.guests, ...Object.values(this.hosts)];
    for (let i = 0; i < all.length; i++) { const g = all[i]; if (i > 4 && (g === this.host || !g.up)) continue; g.up += (g.show - g.up) * Math.min(1, dt * 7); if (g.show && g.up > 0.985) g.up = 1; if (!g.show && g.up < 0.02) g.up = 0; g.g.visible = g.up > 0 && p.distanceToSquared(g.at) < 16900; if (!g.g.visible) continue;
      if (g.walk) { const dx = g.walk.x - g.at.x, dz = g.walk.z - g.at.z, d = Math.hypot(dx, dz); if (d < 0.2) g.walk = null; else { const s = Math.min(d, dt * 3.4); g.at.x += (dx / d) * s; g.at.z += (dz / d) * s; } }
      const a = g.walk ? Math.atan2(g.walk.x - g.at.x, g.walk.z - g.at.z) : g.look ?? (p.distanceToSquared(g.at) < 420 ? Math.atan2(p.x - g.at.x, p.z - g.at.z) : CENTRE_YAW), d = Math.atan2(Math.sin(a - g.g.rotation.y), Math.cos(a - g.g.rotation.y)); g.g.rotation.y += d * Math.min(1, dt * 5); g.g.position.copy(g.at); g.g.scale.setScalar(Math.max(0.01, g.up)); if (g.m.g.position.lengthSq()) g.m.g.position.set(0, 0, 0);
      poseMonster(g.m, this.t + i * 1.7, { emo: 'happy', talk: this.talker === g && this.talk > 0 ? 0.5 + 0.5 * Math.sin(this.t * 13) : 0, waveR: !this.on && g === this.host && p.distanceToSquared(g.at) < 300 ? 0.5 + 0.5 * Math.sin(this.t * 0.7) : 0, hop: g.walk ? Math.abs(Math.sin(this.t * 9)) * 0.22 : g.pose.cheer ? Math.abs(Math.sin(this.t * 7 + i)) * 0.5 : 0, ...g.pose });
    }
    SCENES[this.now].update?.(dt, this); this.fw.update(dt, true);
    if (this.riding && !this.riding.step(dt)) { this.riding.off(); this.riding = null; }
    // touch what needs no button, and the arrows
    let n = 0; for (const t of this.things) { if (t.done) continue; if (!t.verb && Math.hypot(t.p.x - p.x, t.p.z - p.z) < (t.reach ?? 1.5) && Math.abs(t.p.y - p.y) < 2.6) { t.done = true; void t.on(t); continue; } if (t.arrow && n < 14) this.arrows.setMatrixAt(n++, this.m4.makeRotationY(this.t * 2).setPosition(t.p.x, t.p.y + t.arrow + Math.sin(this.t * 4) * 0.22, t.p.z)); }
    this.arrows.count = n; if (n) this.arrows.instanceMatrix.needsUpdate = true;
  }
}
export { DOOR_COLORS, SKY, STOP };
