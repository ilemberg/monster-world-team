// Monster friends made on the rescue mission: Bonkers and Grizzle, two of Grumbo's crew who
// would rather be on the child's side. What the child says decides if and how they join.
// They walk along for a few minutes at a time, then go home to the plaza, where the child
// can ask them out again. On the way they stop with something on their mind, and the answer
// changes what happens next, sometimes only minutes later. Saved per kid.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../world/v2/actors.js';
import type { Player } from './player';
import type { Learner } from '../learn/engine';
import type { LearnUi } from '../ui/learnUi';
import type { Sparkles } from '../fx/sparkles';
import type { Usable } from '../world/interiors';
import { askOne } from '../learn/quick';
import { say, monsterVoice } from '../audio/voice';

/** team world: the other child is the one who comes along, monster friends stay by the fountain */
const ALONG = false as boolean;
export type FriendName = 'Bonkers' | 'Grizzle';
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
const HOME: Record<FriendName, [number, number]> = { Bonkers: [-20.5, 13], Grizzle: [-20.5, 16.4] };
/** about as tall as the child, so they never block the view */
const SIZE = 0.62;
const FACE: Record<FriendName, string> = { Bonkers: '🤎', Grizzle: '💚' };
const JOKES = ['Why did the monster eat a clock? It was very time consuming!', 'What do you call a sleepy monster? A snore-osaurus!', 'What is a monster\'s favorite dessert? I scream!', 'Why can\'t monsters play hide and seek? They always peek with their other eye!', 'What did one eye say to the other eye? Something between us smells!'];

export interface FriendTools {
  ui: LearnUi; sp: Sparkles; player: Player; learner: () => Learner | null; onCoins: () => void;
  groundAt: (x: number, z: number) => number | null;
  /** lead the way to a place on the map */
  go: (name: string, icon: string, p: THREE.Vector3) => void;
  treasure: (p: THREE.Vector3) => THREE.Vector3 | null;
  spots: { coaster: THREE.Vector3; ufo: THREE.Vector3 };
  rain: () => void; startle: (at: THREE.Vector3, r: number) => void; toot: (at: THREE.Vector3) => void;
}
interface Friend { name: FriendName; m: any; pos: THREE.Vector3; yaw: number; walk: number; side: number; mood: string | null; moodT: number; left: number; u: Usable; far: boolean }

export class Friends {
  list: Friend[] = [];
  busy = false;
  private group = new THREE.Group();
  private t = 0;
  /** a friend has stopped with something to say */
  private idea: { f: Friend; k: number; t: number } | null = null;
  private ideaIn = 45; private order = Math.floor(Math.random() * 6);
  private bubble: THREE.Sprite;
  private later: { t: number; fn: () => void }[] = [];

  constructor(scene: THREE.Scene, private k: FriendTools, specs: Record<FriendName, any>) {
    scene.add(this.group); this.group.name = 'friends';
    (['Bonkers', 'Grizzle'] as FriendName[]).forEach((name, i) => {
      const m = makeMonster({ ...specs[name], brows: false }); m.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); m.g.visible = false; m.g.scale.setScalar(SIZE); this.group.add(m.g);
      const f: Friend = { name, m, pos: new THREE.Vector3(HOME[name][0], 0, HOME[name][1]), yaw: Math.PI / 2, walk: 0, side: i ? 1.7 : -1.7, mood: null, moodT: 0, left: 200, far: false, u: { p: new THREE.Vector3(), reach: 2.8, verb: () => 'Talk', name, use: () => {} } };
      f.u.use = () => { void this.talk(f); }; this.list.push(f);
    });
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 54, 50, 0, 7); x.fill(); x.beginPath(); x.arc(28, 108, 10, 0, 7); x.fill(); x.font = '56px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('💡', 64, 58);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, toneMapped: false })); this.bubble.visible = false; this.group.add(this.bubble);
  }

  private rec(n: FriendName) { return this.k.learner()?.p.friends?.[n]; }
  isWith(n: FriendName) { const r = this.rec(n); return ALONG && !!r?.joined && !!r.with; }
  /** a friend for good: helps on the mission */ isFriend(n: FriendName) { return !!this.rec(n)?.joined; }
  /** told no on the trail: that one warns Grumbo */
  turnedAway(n: FriendName) { return this.rec(n)?.said === 'no' && !this.rec(n)?.joined; }
  private save(n: FriendName, o: Partial<{ said: 'yes' | 'sorry' | 'no'; joined: boolean; with: boolean; hearts: number }>) {
    const L = this.k.learner(); if (!L) return; const all = (L.p.friends ??= {}); all[n] = { ...(all[n] ?? { said: 'yes', joined: false, with: false, hearts: 1 }), ...o }; L.save();
  }
  private pay(n: number) { const L = this.k.learner(); if (!L) return; L.addCoins(n); this.k.onCoins(); }
  private get coins() { return this.k.learner()?.p.coins ?? 0; }
  private voice(f: Friend, text: string, secs = 3.6) { say(text, monsterVoice(f.m.seed, f.m.size)); this.k.ui.toast(`${f.name}: ${text}`, secs); }
  private feel(f: Friend, mood: string, secs = 4) { f.mood = mood; f.moodT = secs; }
  private card(f: Friend, text: string, options: string[]) { return this.k.ui.story(FACE[f.name], `<p style="font-size:26px;font-weight:700;margin:6px 0">${f.name}: ${text}</p>`, options.map((t) => ({ text: t })), text); }
  private hearts(f: Friend, n: number) { this.save(f.name, { hearts: Math.max(0, (this.rec(f.name)?.hearts ?? 1) + n) }); if (n > 0) this.k.sp.burst(f.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 24, [0xff5c8a, 0xff9ecb, 0xffffff], 2.6, 0.13, 0.4); }
  private join(f: Friend, at?: THREE.Vector3) { this.save(f.name, { joined: true, with: ALONG }); f.left = 260; if (at) f.pos.copy(at); this.ideaIn = Math.max(this.ideaIn, 30); this.hearts(f, 1); }

  // ---------- on the mission ----------
  /** The child just beat this one in a duel. Resolves true when it stays instead of running off. */
  async beaten(name: string, at: THREE.Vector3): Promise<boolean> {
    const f = this.list.find((q) => q.name === name); if (!f || !this.k.learner() || this.rec(f.name)?.joined) return false;
    this.busy = true;
    try {
      const B = f.name === 'Bonkers';
      const i = await this.card(f, B ? 'You\'re fun! Grumbo never plays with me. Can I be on YOUR team?' : 'Okay, you win. Nobody ever talks to me up here. Can we be friends?',
        B ? ['💛 Yes, be my friend!', '🤨 Say sorry first', '🙅 No way!'] : ['💚 Yes, be my friend!', '🤭 Tickle him', '🙅 No way!']);
      if (i === 2) { this.save(f.name, { said: 'no' }); this.voice(f, B ? 'Hmph! Then I\'m telling Grumbo to throw MORE mud!' : 'Oh. Okay then. I\'ll go sit by myself.'); return false; }
      if (i === 1 && B) { this.save(f.name, { said: 'sorry' }); this.voice(f, 'I\'m sorry I sneezed on you. Here, take my coins. 🪙 +5'); this.pay(5); this.join(f, at); await wait(3); this.voice(f, 'I\'ll catch the mud balls for you!'); }
      else if (i === 1) { this.save(f.name, { said: 'yes' }); this.voice(f, 'Hee hee! Stop! Ha ha! Coins fell out of my fur! 🪙 +3'); this.feel(f, 'laugh'); this.pay(3); this.join(f, at); await wait(3); this.voice(f, 'You\'re funny. I know the secret knock for the last gate!'); }
      else {
        this.save(f.name, { said: 'yes' }); this.join(f, at);
        if (B) { this.voice(f, 'Yay! A secret, just for you: there\'s a cave behind the bushes up the trail, with treasure!', 5); }
        else this.voice(f, 'A friend! I have a friend! And I know the secret knock for the last gate!', 5);
      }
      return true;
    } finally { this.busy = false; }
  }

  // ---------- talking ----------
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.busy) return null;
    let b: { u: Usable; d: number } | null = null;
    for (const f of this.list) {
      if (!f.m.g.visible || (this.isWith(f.name) && this.idea?.f !== f)) continue; // walking along: only when it has something to say
      const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z) - 0.6; if (d > f.u.reach || Math.abs(f.pos.y - p.y) > 2.5 || (b && d > b.d)) continue;
      f.u.p.copy(f.pos).add(new THREE.Vector3(0, (f.m.top * SIZE + (this.idea?.f === f ? 1.6 : 0.6)), 0)); b = { u: f.u, d };
    }
    return b;
  }

  private async talk(f: Friend) {
    if (this.busy) return; this.busy = true;
    try {
      const L = this.k.learner(), r = this.rec(f.name); if (!L) return;
      if (this.idea?.f === f) { const k = this.idea.k; this.idea = null; await this.ideas(f, k); return; }
      if (!r?.joined) {
        const i = await this.card(f, r?.said === 'no' ? 'You said no before. That made me sad. Can we be friends now?' : 'I left Grumbo\'s crew. Do you want to be friends?', ['💛 Yes, friends!', '🤔 Only if you tell a joke']);
        if (i === 1) { this.voice(f, pick(JOKES), 5); this.feel(f, 'laugh', 5); await wait(5); }
        this.join(f); this.voice(f, 'Best day ever! Come and see me here any time!'); return;
      }
      const i = await this.card(f, pick(['Hi, friend! What should we do?', 'You came back! What now?', 'I was hoping you\'d come!']), ['💡 Do you have an idea?', '😂 Tell me a joke', '🤫 Any secrets?']);
      if (i === 0) await this.ideas(f, this.order++ % 6);
      else if (i === 1) { this.voice(f, pick(JOKES), 5); this.feel(f, 'laugh', 5); }
      else await this.secret(f);
    } finally { this.busy = false; }
  }
  private async secret(f: Friend) {
    const t = this.k.treasure(this.k.player.position);
    if (t) { this.voice(f, 'I know where a treasure is hidden. Follow the arrows!'); this.k.go('Secret treasure', '💎', t); }
    else { this.voice(f, 'There\'s a real spaceship in the jungle! Follow the arrows!'); this.k.go('Spaceship', '🛸', this.k.spots.ufo); }
  }

  /** Things on a friend's mind. Each answer leads somewhere else. */
  private async ideas(f: Friend, k: number) {
    const L = this.k.learner()!, p = this.k.player.position, sp = this.k.sp, up = (y = 1.5) => f.pos.clone().add(new THREE.Vector3(0, y, 0));
    if (k === 0) {
      const i = await this.card(f, 'I found a bag of coins! It says "Muffin" on it. What should we do?', ['🎁 Give it back', '🪙 Keep it']);
      if (i === 0) { this.hearts(f, 1); this.voice(f, 'You\'re right. Muffin will be so happy!'); this.feel(f, 'happy'); this.later.push({ t: 40, fn: () => { this.pay(8); sp.firework(this.k.player.position.clone().add(new THREE.Vector3(0, 8, 0))); say('You found my coins? Thank you! Have some of them!', { pitch: 1.7, rate: 1 }); this.k.ui.toast('Muffin: You found my coins! Thank you! 🪙 +8', 4); } }); }
      else {
        this.pay(4); this.voice(f, 'Okay... but I have a funny feeling in my tummy. 🪙 +4'); this.feel(f, 'sad', 8);
        this.later.push({ t: 40, fn: () => { void this.muffin(f); } });
      }
    } else if (k === 1) {
      const share = this.coins >= 2;
      const i = await this.card(f, 'My tummy is rumbling. Can we get a snack?', [share ? '🍪 Share a snack (2 coins)' : '🍪 Share my sandwich', '🌼 Eat a flower', '✋ Wait until later']);
      if (i === 0) { if (share) this.pay(-2); this.hearts(f, 1); this.voice(f, 'Yum! Now I\'m super strong! I\'ll sniff out something for you.'); this.feel(f, 'happy'); this.later.push({ t: 35, fn: () => { this.pay(6); sp.burst(up(), 50, [0xffc928, 0xffe14d], 4, 0.12, -4); this.voice(f, 'Sniff sniff... I dug up some coins for us! 🪙 +6'); } }); }
      else if (i === 1) { this.feel(f, 'wow', 6); this.voice(f, 'Munch munch... ah... ah... ACHOO!'); await wait(2.4); for (let q = 0; q < 3; q++) sp.burst(up(1.6), 40, [0xff5ca8, 0xffc928, 0xffffff, 0xb388ff], 6, 0.15, -3); this.k.startle(f.pos, 9); this.voice(f, 'Petals came out of my NOSE!'); this.feel(f, 'laugh'); }
      else { this.feel(f, 'sad', 6); this.voice(f, 'Okay. But my tummy gets noisy when it\'s empty...'); this.later.push({ t: 12, fn: () => { this.k.toot(up(0.6)); this.k.startle(f.pos, 10); this.k.player.bounce(6); this.voice(f, 'BRRRAAAP! Told you!'); this.feel(f, 'laugh'); } }); }
    } else if (k === 2) {
      const i = await this.card(f, 'Shh! Did you hear that? Something is behind us!', ['🔦 Look together', '🏃 Run!', '🦁 Roar at it']);
      if (i === 0) { this.hearts(f, 1); await wait(0.6); sp.burst(up(), 30, [0xffffff, 0xffe14d], 3, 0.1, -1); this.pay(3); this.voice(f, 'It was only my tail! And look, somebody dropped coins! 🪙 +3'); this.feel(f, 'laugh'); }
      else if (i === 1) { this.feel(f, 'wow', 5); this.voice(f, 'Aaaah! Run run run! Wait... why are we running?'); this.k.player.bounce(7); this.k.startle(f.pos, 14); }
      else { this.k.startle(f.pos, 25); this.voice(f, 'ROOOAR!'); await wait(2.2); say('Roar yourself!', { pitch: 0.3, rate: 0.8 }); this.k.ui.toast('👂 Something far away: Roar yourself!', 3); await wait(1.8); this.feel(f, 'wow'); this.voice(f, 'It ANSWERED! Let\'s go somewhere else.'); }
    } else if (k === 3) {
      const i = await this.card(f, 'Ooh! A shiny red button on the ground! What does it do?', ['🔴 Press it!', '🧐 Work out what it does', '🙅 Don\'t touch it']);
      const boom = () => { for (let q = 0; q < 5; q++) sp.firework(p.clone().add(new THREE.Vector3((q - 2) * 4, 8 + (q % 3) * 2, (q % 2) * 4 - 2))); };
      if (i === 0) { if (Math.random() < 0.5) { boom(); this.voice(f, 'FIREWORKS! Best button ever!'); } else { this.k.rain(); this.voice(f, 'Uh oh. I think that was the WEATHER button.'); } this.feel(f, 'laugh'); }
      else if (i === 1) { const r = await askOne(this.k.ui, L, 'The secret button', '🔴', 'Crack the code to see what it does!'); if (r) { this.pay(5); sp.rain(p.clone().add(new THREE.Vector3(0, 8, 0)), 120, 5); this.voice(f, 'You cracked it! It\'s a coin button! 🪙 +5'); this.hearts(f, 1); } else if (r === false) { this.k.rain(); this.voice(f, 'Oops! That was the weather button!'); } }
      else { this.voice(f, 'Okay, I won\'t touch it...'); await wait(2.6); this.k.rain(); this.feel(f, 'wow'); this.voice(f, 'I touched it. Sorry! It was so shiny!'); }
    } else if (k === 4) {
      const i = await this.card(f, 'Where should we go? You pick!', ['💎 Hunt for treasure', '🎢 The roller coaster', '🎲 You pick']);
      if (i === 0) await this.secret(f); else if (i === 1) { this.voice(f, 'Yes! Follow the arrows! I scream the loudest!'); this.k.go('Roller coaster', '🎢', this.k.spots.coaster); } else { this.voice(f, 'The spaceship! There\'s a REAL spaceship in the jungle!'); this.k.go('Spaceship', '🛸', this.k.spots.ufo); }
    } else {
      const i = await this.card(f, 'Somebody drew a silly moustache on my face while I was asleep. Was it YOU?', ['😇 It wasn\'t me', '😏 Yes, ha ha!', '🖍️ Draw one on me too!']);
      if (i === 0) { this.voice(f, 'Then it was the pigeons. I knew it!'); this.feel(f, 'think'); } else if (i === 1) { this.voice(f, 'Ha ha! Good one! I\'ll get you back. Just wait!'); this.feel(f, 'laugh'); this.later.push({ t: 25, fn: () => { sp.burst(this.k.player.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 60, [0xfff3dc, 0xffffff], 4, 0.16, -5); this.k.player.act = { cream: 1, emo: 'wow' }; setTimeout(() => { if (this.k.player.act?.cream) this.k.player.act = null; }, 2500); this.voice(f, 'PIE! Got you back! Ha ha ha!'); this.feel(f, 'laugh', 6); } }); }
      else { this.hearts(f, 1); this.voice(f, 'Moustache twins! We\'re the fanciest team in town!'); this.feel(f, 'laugh'); }
    }
  }
  /** Keeping the coins comes back later. */
  private async muffin(f: Friend) {
    if (this.busy) return; this.busy = true;
    try {
      const i = await this.k.ui.story('😢', '<p style="font-size:26px;font-weight:700;margin:6px 0">Muffin: I lost my bag of coins. Have you seen it?</p>', [{ text: '🎁 Yes, here you go' }, { text: '🤐 Say nothing' }], 'I lost my bag of coins. Have you seen it?');
      if (i === 0) { this.pay(-Math.min(4, this.coins)); this.hearts(f, 2); this.voice(f, 'That was brave. I\'m proud to be your friend!'); this.feel(f, 'happy'); }
      else { this.hearts(f, -1); this.voice(f, 'I don\'t like fibs. I\'m going home for a while.'); f.left = 0.1; this.feel(f, 'sad', 6); }
    } finally { this.busy = false; }
  }

  /**
   * `free`: walking about outside with nothing else going on.
   * `riding`: in a car, a train, a room and so on, so friends wait out of sight and catch up after.
   */
  update(dt: number, free: boolean, riding: boolean, met: boolean) {
    this.t += dt;
    const k = this.k.player.position;
    if (free && !this.busy) for (const l of [...this.later]) { l.t -= dt; if (l.t <= 0) { this.later.splice(this.later.indexOf(l), 1); l.fn(); break; } }
    const team = this.list.filter((f) => this.isWith(f.name));
    if (this.idea) { this.idea.t += dt; if (!this.isWith(this.idea.f.name) || (!this.busy && this.idea.t > 30)) this.idea = null; }
    else if (free && !this.busy && team.length) { this.ideaIn -= dt; if (this.ideaIn <= 0) { this.ideaIn = 65 + Math.random() * 40; const f = pick(team); this.idea = { f, k: this.order++ % 6, t: 0 }; say(pick(['Hey, wait!', 'Psst! Friend!', 'Ooh! Ooh! Wait a second!']), monsterVoice(f.m.seed, f.m.size)); } }
    for (const f of this.list) {
      const r = this.rec(f.name), g = f.m.g;
      if (f.moodT > 0 && (f.moodT -= dt) <= 0) f.mood = null;
      const withKid = this.isWith(f.name);
      if (withKid && riding) { g.visible = false; f.far = true; continue; }
      if (withKid) {
        f.left -= free ? dt : 0;
        if (f.left <= 0 && !this.busy && this.idea?.f !== f && free) { this.save(f.name, { with: false }); this.voice(f, pick(['I\'m going home for a nap. Come and get me by the fountain!', 'That was fun! See you at the fountain!'])); continue; }
        // trot along beside the child
        const ry = this.k.player.facing, want = new THREE.Vector3(k.x - Math.sin(ry) * 0.3 + Math.cos(ry) * f.side, k.y, k.z - Math.cos(ry) * 0.3 - Math.sin(ry) * f.side), stop = this.idea?.f === f;
        const d = want.clone().sub(f.pos); d.y = 0; const dist = d.length(), kd = Math.hypot(k.x - f.pos.x, k.z - f.pos.z);
        if (dist > 26 || Math.abs(f.pos.y - k.y) > 7 || f.far) { f.pos.copy(want); f.far = false; }
        const go = dist > 0.5 && !(stop && kd < 9);
        if (go) { const sp2 = Math.min(dist * 2.6, 11); f.pos.addScaledVector(d.normalize(), sp2 * dt); f.walk += dt * sp2 * 1.6; }
        const wy = go ? Math.atan2(d.x, d.z) : Math.atan2(k.x - f.pos.x, k.z - f.pos.z); f.yaw += Math.atan2(Math.sin(wy - f.yaw), Math.cos(wy - f.yaw)) * Math.min(1, dt * 7);
        const gy = this.k.groundAt(f.pos.x, f.pos.z), y = gy != null && Math.abs(gy - k.y) < 2.5 ? gy : k.y; f.pos.y += (y - f.pos.y) * Math.min(1, dt * 12);
        g.visible = true; g.position.copy(f.pos); g.rotation.set(0, f.yaw, 0);
        poseMonster(f.m, this.t + f.side, { emo: f.mood ?? (stop ? 'wow' : 'happy'), hop: go ? Math.abs(Math.sin(f.walk)) * 0.25 : stop ? Math.abs(Math.sin(this.t * 7)) * 0.2 : 0, step: go ? f.walk : 0, waveR: stop ? 0.5 + 0.5 * Math.sin(this.t * 8) : 0, lookAt: go ? undefined : [k.x, k.y + 1.3, k.z] });
      } else {
        // at home by the fountain (once the child has met them on the trail)
        const here = !!r?.joined || met; const [hx, hz] = HOME[f.name];
        if (g.visible && Math.hypot(f.pos.x - k.x, f.pos.z - k.z) < 60 && Math.hypot(f.pos.x - hx, f.pos.z - hz) > 0.6 && here) {
          // walking home, until out of sight
          f.yaw = Math.atan2(hx - f.pos.x, hz - f.pos.z); f.pos.x += Math.sin(f.yaw) * 4 * dt; f.pos.z += Math.cos(f.yaw) * 4 * dt; f.walk += dt * 7; const gy = this.k.groundAt(f.pos.x, f.pos.z); if (gy != null) f.pos.y = gy;
          g.position.copy(f.pos); g.rotation.set(0, f.yaw, 0); poseMonster(f.m, this.t, { emo: f.mood ?? 'happy', step: f.walk, hop: Math.abs(Math.sin(f.walk)) * 0.22 }); continue;
        }
        g.visible = here; if (!here) continue;
        f.pos.set(hx, 0, hz); const d = Math.hypot(k.x - hx, k.z - hz); if (d > 95) { g.visible = false; continue; }
        f.yaw = d < 14 ? Math.atan2(k.x - hx, k.z - hz) : Math.PI / 2;
        g.position.copy(f.pos); g.rotation.set(0, f.yaw, 0);
        poseMonster(f.m, this.t + f.side, { emo: f.mood ?? (r?.said === 'no' && !r.joined ? 'sad' : 'happy'), hop: Math.abs(Math.sin(this.t * 3 + f.side)) * 0.08, waveR: d < 14 ? 0.5 + 0.5 * Math.sin(this.t * 6) : 0, lookAt: d < 14 ? [k.x, k.y + 1.3, k.z] : undefined });
      }
    }
    const b = this.idea; this.bubble.visible = !!b && b.f.m.g.visible && !this.busy;
    if (b && this.bubble.visible) this.bubble.position.copy(b.f.pos).add(new THREE.Vector3(0.5, b.f.m.top * SIZE + 0.8 + Math.sin(this.t * 4) * 0.08, 0));
  }
}
