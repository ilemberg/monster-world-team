// Things go wrong around town: a water pipe bursts, a fruit cart rolls away, an ice cream
// machine goes crazy, a monster floats off with too many balloons. A worried monster calls
// for help; the child picks what to do, and the pick changes what happens next. Nothing can
// be lost: the wrong pick is just funnier.
import * as THREE from 'three';
import { Kit } from './kit';
import type { Usable } from './interiors';
import type { Player } from '../actors/player';
import type { Learner } from '../learn/engine';
import type { LearnUi } from '../ui/learnUi';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import type { FollowCam } from '../engine/camera';
import { askOne } from '../learn/quick';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

type Kind = 'pipe' | 'cart' | 'icecream' | 'balloons';
const KINDS: Kind[] = ['pipe', 'cart', 'icecream', 'balloons'];
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

export interface TroubleTools {
  ui: LearnUi; sp: Sparkles; fx: Particles; player: Player; cam: FollowCam;
  learner: () => Learner | null; onCoins: () => void;
  groundAt: (x: number, z: number) => number | null;
  startle: (at: THREE.Vector3, r: number) => void;
}

const WHO: Record<Kind, { name: string; spec: any; cry: string[] }> = {
  pipe: { name: 'Drippy', spec: { color: 0x5ab8ff, shape: 'drop', eyes: 2, top: 'fin', teeth: 'under', size: 0.9 }, cry: ['Help! Water everywhere!', 'Oh no! The pipe popped!'] },
  cart: { name: 'Mango', spec: { color: 0xffb03a, shape: 'round', eyes: 2, top: 'tuft', acc: 'cap', teeth: 'one', size: 0.95 }, cry: ['Help! My cart!', 'Come back, you silly cart!'] },
  icecream: { name: 'Scoop', spec: { color: 0xffa6d2, shape: 'pear', eyes: 3, top: 'floppy', acc: 'bowtie', teeth: 'grin', size: 1 }, cry: ['Help! It won\'t stop!', 'Too much ice cream! Is that even possible?'] },
  balloons: { name: 'Floof', spec: { color: 0xb388ff, shape: 'egg', eyes: 1, top: 'ears', fur: true, size: 0.75 }, cry: ['Help! I can\'t get down!', 'Too many balloons! Heeelp!'] },
};

export class Trouble {
  /** what is going wrong right now */
  cur: { kind: Kind; at: THREE.Vector3; ry: number; state: 'on' | 'worse' | 'good' | 'funny'; t: number; end: number } | null = null;
  busy = false;
  private nextIn = 40;
  private order = Math.floor(Math.random() * 4);
  private g = new THREE.Group();
  private who: Record<Kind, any> = {} as any;
  private set: Record<Kind, THREE.Group> = {} as any;
  private mark: THREE.Sprite;
  private u: Usable = { p: new THREE.Vector3(), reach: 3.4, verb: () => 'Help', use: () => { void this.help(); } };
  private cryT = 0; private t = 0;
  private jet: THREE.Mesh; private jetH = 1;
  private cart = { x: 0, dir: 1, sp: 0, chase: 0 };
  private scoops: { m: THREE.Mesh; v: THREE.Vector3; rest: number }[] = [];
  private lift = 0;
  private later: { t: number; fn: () => void }[] = [];

  constructor(scene: THREE.Scene, private k: TroubleTools) {
    scene.add(this.g); this.g.name = 'trouble'; this.g.visible = false;
    for (const kind of KINDS) { const s = new THREE.Group(); s.visible = false; this.g.add(s); this.set[kind] = s; const m = makeMonster(WHO[kind].spec); s.add(m.g); this.who[kind] = m; }
    // the burst pipe: a hydrant, a wheel, a jet of water
    new Kit().cyl(0.22, 0.28, 0.8, 0xff5d3a, 0, 0.4, 0).ball(0.24, 0xff5d3a, 0, 0.82, 0).cyl(0.1, 0.1, 0.7, 0xffd23f, 0, 0.55, 0, { rz: Math.PI / 2 }).add(new THREE.TorusGeometry(0.3, 0.05, 8, 20), 0xffd23f, 0, 0.5, 0.42).box(0.55, 0.05, 0.05, 0xffd23f, 0, 0.5, 0.42).mesh(this.set.pipe);
    this.jet = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.22, 1, 16, 1, true).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xaee6ff, transparent: true, opacity: 0.6, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })); this.jet.position.y = 0.8; this.set.pipe.add(this.jet);
    // the cart, piled with fruit, with a cheeky face on the front
    { const c = new THREE.Group(); c.name = 'cart'; const k2 = new Kit().box(1.9, 0.7, 1.1, 0x2ec4b6, 0, 0.85, 0).box(2.0, 0.1, 1.2, 0xfff3dc, 0, 1.22, 0).cyl(0.04, 0.04, 1.1, 0x5e3a1c, -1.15, 1.35, 0, { rx: Math.PI / 2 }).box(0.06, 0.6, 0.06, 0x5e3a1c, -1.1, 1.1, 0.4).box(0.06, 0.6, 0.06, 0x5e3a1c, -1.1, 1.1, -0.4);
      const F = [0xff5d3a, 0xffd23f, 0x7bd35c, 0xff9422, 0xb04ad0]; for (let i = 0; i < 26; i++) k2.ball(0.17, F[i % 5], -0.75 + (i % 6) * 0.3, 1.38 + Math.floor(i / 15) * 0.2, -0.38 + (i * 7 % 5) * 0.19);
      for (const s of [-1, 1]) k2.ball(0.17, 0xffffff, 0.96, 0.98, s * 0.25).ball(0.08, 0x1b1b2f, 1.1, 0.98, s * 0.25); k2.box(0.05, 0.06, 0.5, 0x1b1b2f, 0.97, 0.68, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k2.cyl(0.3, 0.3, 0.12, 0x5e3a1c, sx * 0.65, 0.3, sz * 0.6, { rx: Math.PI / 2 }, 16).cyl(0.1, 0.1, 0.14, 0xffd23f, sx * 0.65, 0.3, sz * 0.6, { rx: Math.PI / 2 }); k2.mesh(c); this.set.cart.add(c); }
    // the ice cream machine
    new Kit().box(1.3, 1.9, 1.0, 0xfff3dc, 0, 0.95, 0).box(1.4, 0.2, 1.1, 0xff5ca8, 0, 1.95, 0).box(1.32, 0.35, 1.02, 0xff5ca8, 0, 0.3, 0).cone(0.35, 0.8, 0xe0a860, 0, 2.5, 0, { rx: Math.PI }).ball(0.42, 0xff9ecb, 0, 3.0, 0).ball(0.3, 0xfff3dc, 0, 3.4, 0).ball(0.12, 0xff3b3b, 0, 3.7, 0).cyl(0.14, 0.1, 0.4, 0xb9c1cf, 0, 1.25, 0.6).ball(0.11, 0xff3b3b, 0.42, 1.5, 0.52).ball(0.11, 0x5ee07a, -0.42, 1.5, 0.52).mesh(this.set.icecream, { roughness: 0.4 });
    { const g = new THREE.SphereGeometry(0.26, 14, 10), M = [0xff9ecb, 0xfff3dc, 0x8a5a3b, 0xa8e6a1].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(g, M[i % 4]); m.castShadow = true; m.visible = false; this.set.icecream.add(m); this.scoops.push({ m, v: new THREE.Vector3(), rest: 0 }); } }
    // a bunch of balloons
    { const b = new THREE.Group(); b.name = 'bunch'; const k3 = new Kit(), C = [0xff5d73, 0xffd23f, 0x3d8bff, 0x7bdc6a, 0xff8fc7, 0xb388ff, 0xff9422]; for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.62 : 0, y = 2.8 + (i % 3) * 0.35; k3.ball(0.4, C[i], Math.cos(a) * r, y, Math.sin(a) * r, { sy: 1.2 }).cyl(0.012, 0.012, y - 1.1, 0xffffff, Math.cos(a) * r / 2, 1.0 + (y - 1) / 2, Math.sin(a) * r / 2, { rz: -Math.cos(a) * r / (y - 1), rx: Math.sin(a) * r / (y - 1) }, 5); } k3.mesh(b, { roughness: 0.25 }); this.set.balloons.add(b); }
    // a bouncing "!" so the child sees it from down the street
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#ff5d3a'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = '700 92px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); this.g.add(this.mark);
  }

  /** Something goes wrong on a sidewalk near the child. */
  start(kid: THREE.Vector3, kind: Kind = KINDS[this.order++ % 4], close = false) {
    const spots: { x: number; z: number; ry: number }[] = [];
    for (let i = -4; i <= 4; i++) for (let j = -4; j < 4; j++) {
      if (Math.abs(i) < 1 && (j === -1 || j === 0)) continue; // not on the plaza
      const hw = i === 0 ? 5 : 4, x = i * 44 + hw + 1.3, z = j * 44 + 25; if ((i === 0 && j === 2) || i === 1) continue; // nor in the park or by the river wall
      const d = Math.hypot(x - kid.x, z - kid.z); if (d > 14 && d < (close ? 40 : 75)) spots.push({ x, z, ry: -Math.PI / 2 });
    }
    if (!spots.length) return false;
    const s = pick(spots), y = this.k.groundAt(s.x, s.z); if (y == null || y > 1) return false;
    this.cur = { kind, at: new THREE.Vector3(s.x, y, s.z), ry: s.ry, state: 'on', t: 0, end: 0 };
    this.g.position.copy(this.cur.at); this.g.rotation.y = 0; this.g.visible = true;
    for (const q of KINDS) this.set[q].visible = q === kind;
    this.jetH = 6; this.cart = { x: 0, dir: 1, sp: 2.2, chase: 0 }; this.scoops.forEach((q) => { q.m.visible = false; q.rest = 0; }); this.lift = 3.6; this.cryT = 0; this.mark.visible = true;
    this.set.cart.getObjectByName('cart')!.rotation.set(0, -Math.PI / 2, 0); this.set.balloons.getObjectByName('bunch')!.visible = true;
    return true;
  }
  /** Where the monster in trouble is standing. */
  private whoAt(out = new THREE.Vector3()) { const c = this.cur!; return this.who[c.kind].g.getWorldPosition(out); }

  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    const c = this.cur; if (!c || this.busy || (c.state !== 'on' && c.state !== 'worse') || this.cart.chase > 0) return null;
    const d = Math.hypot(c.at.x - p.x, c.at.z - p.z) - 1, w = this.whoAt(), d2 = Math.hypot(w.x - p.x, w.z - p.z);
    const m = Math.min(d, d2); if (m > this.u.reach || p.y > 3) return null;
    this.u.p.copy(w).setY(c.at.y + (c.kind === 'balloons' ? 2.4 : 2.5)); return { u: this.u, d: m };
  }

  /** The card: what should we do? */
  private card(text: string, options: string[]) {
    const w = WHO[this.cur!.kind], face = { pipe: '💦', cart: '🛒', icecream: '🍦', balloons: '🎈' }[this.cur!.kind];
    return this.k.ui.story(face, `<p style="font-size:26px;font-weight:700;margin:6px 0">${w.name}: ${text}</p>`, options.map((t) => ({ text: t })), text);
  }
  private voice(text: string) { const w = WHO[this.cur!.kind]; say(text, monsterVoice(w.name.length * 7, 0.9)); this.k.ui.toast(`${w.name}: ${text}`, 3); }
  private done(state: 'good' | 'funny', coins: number, text: string, secs = 6) {
    const c = this.cur!, L = this.k.learner(); c.state = state; c.t = 0; c.end = secs; this.mark.visible = false;
    if (coins && L) { L.addCoins(coins); this.k.onCoins(); }
    this.voice(text + (coins ? ` 🪙 +${coins}` : ''));
    if (state === 'good') this.k.sp.burst(this.whoAt().add(new THREE.Vector3(0, 1.6, 0)), 50, undefined, 4, 0.12, -1);
  }
  private fix(title: string, icon: string, note: string) { const L = this.k.learner(); return L ? askOne(this.k.ui, L, title, icon, note) : Promise.resolve(null); }

  private async help() {
    const c = this.cur; if (!c || this.busy) return;
    this.busy = true;
    try { await { pipe: () => this.pipe(), cart: () => this.cartWork(), icecream: () => this.icecreamWork(), balloons: () => this.balloonsWork() }[c.kind](); } finally { this.busy = false; }
  }

  private async pipe() {
    const c = this.cur!, P = this.k.player, worse = c.state === 'worse';
    const i = await this.card(worse ? 'It got even bigger! What now?' : 'The water pipe popped! What should we do?', worse ? ['🔧 Turn the big wheel', '🤸 Ride the water!'] : ['🔧 Turn the big wheel', '🤸 Ride the water!', '🥧 Plug it with a pie']);
    if (i === 0) {
      const r = await this.fix('Turn the wheel', '🔧', 'A right answer turns it the right way!'); if (r === null) return;
      if (r) { this.jetH = 0; this.done('good', 5, 'You did it! You\'re the best plumber ever!'); }
      else { c.state = 'worse'; this.jetH = 11; this.k.cam.kick(0.1, 0.4); this.voice('Wrong way! It got bigger! Ha ha! Try again!'); }
    } else if (i === 1) {
      this.jetH = 9; P.bounce(19); this.k.cam.kick(0.08, 0.3); this.k.startle(c.at, 14);
      this.voice('Wheeee! My turn, my turn!'); c.state = 'worse'; this.ridden = 7; // the monster hops on too, then the water runs out
      await wait(6.5); if (this.cur === c) { this.jetH = 0; this.done('funny', 0, 'Aw, the water ran out. That was so much fun!'); }
    } else {
      this.jetH = 0.2; this.voice('It worked! The pie stopped it! Wait... what\'s that rumbling?');
      await wait(3.2); if (this.cur !== c) return;
      this.k.sp.burst(c.at.clone().add(new THREE.Vector3(0, 1.4, 0)), 70, [0xfff3dc, 0xffd98a, 0xffffff], 7, 0.16, -5); this.k.cam.kick(0.14, 0.4); this.k.startle(c.at, 16);
      c.state = 'worse'; this.jetH = 11; this.ridden = 5; this.voice('SPLAT! Pie everywhere! And now it\'s even bigger!');
    }
  }
  private ridden = 0;

  private async cartWork() {
    const c = this.cur!;
    const i = await this.card('My fruit cart is rolling away! What should we do?', ['🏃 Run and catch it', '🧱 Put a box in the way', '📣 Shout STOP!']);
    if (i === 0) { this.cart.chase = 25; this.cart.sp = 5.2; this.voice('Go go go! Run and grab it!'); return; }
    if (i === 1) {
      this.cart.sp = 0; this.crash(); await wait(1.6); if (this.cur !== c) return;
      const r = await this.fix('Pick up the fruit', '🍎', 'Answer to sort the fruit back!');
      if (r) this.done('good', 4, 'All sorted! Thank you! Have an apple!'); else this.done('funny', 0, 'Oh well. Free fruit for everybody!');
      return;
    }
    this.cart.sp = 0; await wait(0.8); if (this.cur !== c) return;
    say('Oops. Sorry! I just wanted to see the fountain.', { pitch: 1.8, rate: 1.1 }); this.k.ui.toast('🛒 Cart: Oops. Sorry! I just wanted to see the fountain.', 3.5); await wait(3.6);
    if (this.cur === c) this.done('funny', 2, 'My cart can TALK?');
  }
  private crash() { const p = this.cartAt(); const F = [0xff5d3a, 0xffd23f, 0x7bd35c, 0xff9422, 0xb04ad0]; this.k.sp.burst(p.setY(p.y + 1.5), 80, F, 5.5, 0.2, -9); this.k.cam.kick(0.14, 0.35); this.k.startle(p, 14); }
  private cartAt() { const c = this.cur!; return new THREE.Vector3(c.at.x, c.at.y, c.at.z + this.cart.x); }

  private async icecreamWork() {
    const c = this.cur!, worse = c.state === 'worse';
    const i = await this.card(worse ? 'Now it\'s going double speed! Help!' : 'The ice cream machine won\'t stop! What should we do?', worse ? ['🔌 Pull the plug', '😋 Eat it all!'] : ['🔌 Pull the plug', '😋 Eat it all!', '🔴 Press the red button']);
    if (i === 0) {
      const r = await this.fix('Find the plug', '🔌', 'Answer right to find the right plug!'); if (r === null) return;
      if (r) this.done('good', 5, 'Phew! It stopped! You saved the street!');
      else { c.state = 'worse'; this.voice('Oops, that was the disco light plug! It\'s faster now!'); this.k.sp.firework(c.at.clone().add(new THREE.Vector3(0, 6, 0))); }
    } else if (i === 1) {
      const P = this.k.player; P.act = { scale: 1.45, emo: 'happy' }; this.voice('Wow! Look at your tummy!'); c.state = 'good'; c.end = 9; c.t = 0; this.mark.visible = false;
      this.scoops.forEach((s) => { s.m.visible = false; }); await wait(4);
      const b = P.position; this.k.fx.dust(b, 1, 0x9be15d); this.k.startle(b, 9); P.bounce(9); P.act = null; this.k.ui.toast('Buuuuurp! And... TOOT! All better.', 2.6);
    } else {
      c.state = 'worse'; for (let q = 0; q < 3; q++) this.k.sp.rain(c.at.clone().add(new THREE.Vector3(q * 2 - 2, 9, 0)), 110, 6);
      this.voice('Sprinkles! It\'s raining sprinkles! But it\'s still going!');
    }
  }
  private async balloonsWork() {
    const c = this.cur!;
    const i = await this.card('I bought too many balloons and now I\'m floating! What should we do?', ['📌 Pop one balloon', '🪢 Throw a rope', '👋 Wave bye bye']);
    if (i === 0) {
      const r = await this.fix('Pop just one', '📌', 'Aim well! A right answer pops just one.'); if (r === null) return;
      if (r) { this.k.sp.burst(this.whoAt().add(new THREE.Vector3(0, 3, 0)), 30, [0xff5d73], 4, 0.12, -3); this.lift = 0; this.done('good', 5, 'Down safe! Thank you, thank you!'); }
      else { this.k.sp.burst(this.whoAt().add(new THREE.Vector3(0, 3, 0)), 90, undefined, 6, 0.14, -4); this.k.cam.kick(0.08, 0.3); this.set.balloons.getObjectByName('bunch')!.visible = false; this.lift = -0.2; this.done('funny', 1, 'You popped them ALL! Boing! Good thing I\'m bouncy!'); }
    } else if (i === 1) {
      this.voice('I\'ve got the rope! Oh no... you\'re coming up TOO!'); this.k.player.bounce(16); this.lift = 6.5; await wait(2.2);
      if (this.cur === c) { this.lift = 0; this.done('good', 3, 'We were too heavy together! Ha ha! Safe on the ground.'); }
    } else {
      this.lift = 60; c.state = 'funny'; c.t = 0; c.end = 7; this.mark.visible = false; this.voice('Byeeee! I can see my house from here!');
      // it comes back later with a present
      this.later.push({ t: 45, fn: () => { const L = this.k.learner(); if (L) { L.addCoins(6); this.k.onCoins(); } const p = this.k.player.position; this.k.sp.firework(p.clone().add(new THREE.Vector3(0, 9, 0))); say('Special delivery! I floated all over the world and got you a present!', monsterVoice(35, 0.8)); this.k.ui.toast('🎈 Floof floated past and dropped you a present! 🪙 +6', 4); } });
    }
  }
  private get cart_() { return this.set.cart.getObjectByName('cart')!; }

  /** `free`: the child is just walking about in the city, so something may happen */
  update(dt: number, kid: THREE.Vector3, free: boolean) {
    this.t += dt;
    if (free) for (const l of [...this.later]) { l.t -= dt; if (l.t <= 0) { this.later.splice(this.later.indexOf(l), 1); l.fn(); } }
    const c = this.cur;
    if (!c) {
      const inCity = Math.abs(kid.x) < 215 && Math.abs(kid.z) < 215 && kid.y < 3;
      if (free && inCity && this.k.learner()) { this.nextIn -= dt; if (this.nextIn <= 0) this.nextIn = this.start(kid) ? 80 + Math.random() * 60 : 8; }
      return;
    }
    c.t += dt;
    const d = Math.hypot(c.at.x - kid.x, c.at.z - kid.z);
    if ((c.end && c.t > c.end && !this.busy) || (d > 130 && !this.busy)) { this.cur = null; this.g.visible = false; return; }
    if (d > 110) return;
    const m = this.who[c.kind], live = c.state === 'on' || c.state === 'worse', w = WHO[c.kind];
    this.cryT -= dt; if (live && free && !this.busy && d < 32 && this.cryT <= 0) { this.cryT = 11; say(pick(w.cry), monsterVoice(w.name.length * 7, 0.9)); }
    let mx = -1.5, my = 0, mz = 1.1, yaw = Math.atan2(kid.x - c.at.x - mx, kid.z - c.at.z - mz);
    const pose: any = { emo: live ? 'wow' : 'laugh', cheer: live ? 0.6 + 0.4 * Math.sin(this.t * 9) : 1, hop: Math.abs(Math.sin(this.t * (live ? 9 : 6))) * 0.22, lookAt: d < 20 ? [kid.x, kid.y + 1.3, kid.z] : undefined };
    if (c.kind === 'pipe') {
      const J = this.jet; J.scale.y += (Math.max(0.01, this.jetH * (0.92 + 0.08 * Math.sin(this.t * 13))) - J.scale.y) * Math.min(1, dt * 5); J.scale.x = J.scale.z = 0.8 + J.scale.y * 0.07 + 0.06 * Math.sin(this.t * 21); J.visible = J.scale.y > 0.15; J.rotation.y += dt * 3;
      if (J.visible && Math.random() < dt * 14) this.k.fx.splash(new THREE.Vector3(c.at.x + (Math.random() - 0.5) * 2.4, c.at.y, c.at.z + (Math.random() - 0.5) * 2.4), c.at.y + 0.05, 0.4);
      if (J.visible && Math.random() < dt * 30) this.k.sp.burst(new THREE.Vector3(c.at.x, c.at.y + 0.8 + J.scale.y, c.at.z), 2, [0xdff6ff, 0xffffff], 2.2, 0.12, -9);
      if (this.ridden > 0) { this.ridden -= dt; mx = 0; mz = 0; my = 0.6 + J.scale.y + Math.sin(this.t * 6) * 0.3; yaw = this.t * 4; pose.emo = 'laugh'; pose.hop = 0; }
    } else if (c.kind === 'cart') {
      const K = this.cart, g = this.cart_;
      if (live && !this.busy || K.chase > 0) {
        K.x += K.dir * K.sp * dt; const lim = K.chase > 0 ? 17 : 5; if (Math.abs(K.x) > lim) { K.x = Math.sign(K.x) * lim; K.dir *= -1; }
        g.rotation.y += Math.atan2(Math.sin(-K.dir * Math.PI / 2 - g.rotation.y), Math.cos(-K.dir * Math.PI / 2 - g.rotation.y)) * Math.min(1, dt * 7);
      }
      g.position.set(0, Math.abs(Math.sin(this.t * 14)) * 0.05 * K.sp / 3, K.x); g.rotation.z = Math.sin(this.t * 11) * 0.03 * K.sp / 3;
      if (live && K.sp > 0) { mx = -1.4; mz = K.x - K.dir * 2.2; yaw = K.dir > 0 ? 0 : Math.PI; pose.step = this.t * 10; pose.lookAt = undefined; }
      if (K.chase > 0) {
        K.chase -= dt; const q = this.cartAt();
        if (Math.hypot(q.x - kid.x, q.z - kid.z) < 1.7 && kid.y < 2) { K.chase = 0; K.sp = 0; this.done('good', 6, 'You caught it! You\'re so fast!'); }
        else if (K.chase <= 0) { K.chase = 0; K.sp = 0; this.crash(); this.done('funny', 1, 'CRASH! Oh well. Free fruit for everybody!'); }
      }
    } else if (c.kind === 'icecream') {
      const rate = c.state === 'worse' ? 9 : 4;
      this.set.icecream.children.forEach((o) => { if (o !== m.g && !this.scoops.some((s) => s.m === o)) o.rotation.z = live ? Math.sin(this.t * 30) * 0.02 : 0; });
      if (live && Math.random() < dt * rate) { const s = this.scoops.reduce((a, b) => (!b.m.visible ? b : !a.m.visible ? a : b.rest > a.rest ? b : a)); s.m.visible = true; s.rest = 0; s.m.position.set(0, 1.4, 0.8); s.m.scale.setScalar(1); s.v.set((Math.random() - 0.5) * 5, 3 + Math.random() * 4, 1 + Math.random() * 3); }
      for (const s of this.scoops) { if (!s.m.visible) continue; if (s.m.position.y > 0.2 || s.v.y > 0) { s.v.y -= 11 * dt; s.m.position.addScaledVector(s.v, dt); if (s.m.position.y < 0.2) { s.m.position.y = 0.18; s.v.set(0, 0, 0); s.m.scale.set(1.25, 0.7, 1.25); } } else { s.rest += dt; if (s.rest > 7) s.m.visible = false; } }
    } else {
      const g = m.g, y = g.position.y; my = y + (this.lift - y) * Math.min(1, dt * (this.lift > 20 ? 0.12 : 1.4)); if (this.lift > 20) my = y + dt * 4; mx = 0; mz = 0;
      if (this.lift > 0.5) { my += Math.sin(this.t * 1.7) * 0.012; pose.hop = 0; yaw += Math.sin(this.t) * 0.6; }
      const b = this.set.balloons.getObjectByName('bunch')!; b.position.y = my; b.rotation.y += dt * 0.5; b.rotation.z = Math.sin(this.t * 1.3) * 0.08;
    }
    m.g.position.set(mx, my, mz); m.g.rotation.y = yaw; poseMonster(m, this.t, pose);
    if (this.mark.visible) { const p = m.g.position; this.mark.position.set(p.x, Math.max(p.y, 0) + (c.kind === 'balloons' ? 5.2 : 3.2) + Math.abs(Math.sin(this.t * 3)) * 0.5, p.z); const s = Math.max(1, d / 22); this.mark.scale.set(s, s, 1); }
  }
}
