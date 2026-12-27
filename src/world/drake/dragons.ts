// The dragons you can meet, make friends with and ride: who they are and where they live, feeding
// them (questions), flying them, breathing fire at things, the whistle that calls a friend anywhere
// in the world, Puff who flies the child from town to Dragon Land and back, and little Peep.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import type { Actions } from '../../engine/input';
import type { Usable } from '../interiors';
import type { Player } from '../../actors/player';
import type { LearnUi } from '../../ui/learnUi';
import type { Learner } from '../../learn/engine';
import type { Sparkles } from '../../fx/sparkles';
import { say, monsterVoice } from '../../audio/voice';
import { Breath, type BreathKind } from './breath';
import { Dragon, LOOKS, type DragonPose } from './dragon';
import { DrakeLand, SPOTS, TORCHES } from './land';
import { Minis } from './minis';
import { DPATH, FLOATS, GREEN, drakeAt, inDrake } from './shape';

type World = InstanceType<R['World']>;
export type DrakeId = 'ember' | 'glacia' | 'bubbles' | 'zapp' | 'prisma' | 'king';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], near2 = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z), turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
const Z = FLOATS[1], N = FLOATS[0];
/** who lives where, what they love to eat, what they say */
const WHO: Record<DrakeId, { name: string; at: THREE.Vector3; yaw: number; food: string; icon: string; color: string; hello: string; ask: string; yes: string; voice: number; tag: string }> = {
  ember: { name: 'Ember', at: SPOTS.ember, yaw: 0.9, food: 'hot peppers', icon: '🌶️', color: '#e8503a', voice: 0.9, tag: 'FIRE DRAGON', hello: 'Hi! I am Ember. I breathe fire, but only the warm and cozy kind.', ask: 'I am so hungry! I love hot peppers. Will you feed me two?', yes: 'Yum! HOT! Now we are friends. Hop on my back!' },
  glacia: { name: 'Glacia', at: SPOTS.glacia, yaw: -2.2, food: 'snow cones', icon: '🍧', color: '#3f86d8', voice: 0.6, tag: 'ICE DRAGON', hello: 'Brrr. I am Glacia. My breath is ice stars and snowflakes.', ask: 'I love snow cones. The bigger the better! Can I have two?', yes: 'So cold! So good! You are my friend now. Come and fly with me!' },
  bubbles: { name: 'Bubbles', at: SPOTS.bubbles, yaw: 0.6, food: 'bars of soap', icon: '🧼', color: '#e0609c', voice: 0.5, tag: 'BUBBLE DRAGON', hello: 'Blub! I am Bubbles. I take four baths a day.', ask: 'Do you know what I eat? Soap! It makes the best bubbles. Two bars, please!', yes: 'Hic! Blub! Bubbles everywhere! We are friends. Let us go and fly!' },
  zapp: { name: 'Zapp', at: V(Z.x, Z.y + 0.3, Z.z), yaw: 1.2, food: 'sour lemons', icon: '🍋', color: '#7a55d8', voice: 0.7, tag: 'LIGHTNING DRAGON', hello: 'Bzzz! You came all the way up here! I am Zapp, the fastest dragon in the clouds.', ask: 'Sour lemons make me spark. Two lemons, please. The sourest you have!', yes: 'BZZZAP! Sour power! You are my friend. Hold on tight, I am FAST!' },
  prisma: { name: 'Prisma', at: V(GREEN.x + 16, 0, GREEN.z + 24), yaw: -2.6, food: '', icon: '🌈', color: '#e05fb4', voice: 0.45, tag: 'RAINBOW DRAGON', hello: 'You lit all ten torches! I saw their light from the other side of the sky.', ask: '', yes: 'I am Prisma, the last rainbow dragon. I will fly with you, anywhere you want to go.' },
  king: { name: 'King Smolder', at: SPOTS.king.clone().setY(SPOTS.king.y + 0.42), yaw: 0.12, food: 'riddles', icon: '👑', color: '#4a3a86', voice: 2.2, tag: 'THE DRAGON KING', hello: 'WHO climbs up to my cloud? A small one! I am King Smolder, a thousand years old.', ask: 'I am never hungry. But I LOVE riddles. Answer three, and the king of the dragons will carry you!', yes: 'Ho ho ho! So clever! From now on you are a friend of all dragons. Climb on, small one!' },
};
WHO.prisma.at.y = drakeAt(WHO.prisma.at.x, WHO.prisma.at.z); WHO.zapp.at.y = Z.y + 0.27;
const IDS = Object.keys(WHO) as DrakeId[];
/** Puff's two places: in town, and just inside the gate */
export const PUFF_TOWN = V(20, 0.02, 20), PUFF_GATE = V(583, 0, -506); PUFF_GATE.y = drakeAt(PUFF_GATE.x, PUFF_GATE.z);
const HOP_OFF_TOWN = V(16.5, 0.05, 18.5), HOP_OFF_GATE = V(588, 0, -500);

export interface Drake {
  id: DrakeId; name: string; d: Dragon; kind: BreathKind; body: InstanceType<R['RigidBody']>; mode: 'home' | 'ridden' | 'wait' | 'come' | 'away'; pos: THREE.Vector3; yaw: number; home: THREE.Vector3; homeYaw: number;
  /** flying in after the whistle */ t: number; from: THREE.Vector3; away: number; happy: number; mouth: number; talkT: number; pose: DragonPose; asleep: number; /** another player flies it */ friend?: boolean;
}
/** the state while the child flies one (the same record the planes use) */
export interface DrakeFlight { pos: THREE.Vector3; yaw: number; pitch: number; speed: number; vy: number; flapT: number; landing: boolean }
export interface DrakeEnv { ahead(from: THREE.Vector3, dir: THREE.Vector3, len: number): number | null; below(x: number, y: number, z: number): { y: number; wet: boolean } }
export interface DrakeTools {
  player: Player; cam: { snap(p: THREE.Vector3, y: number): void; manualT: number; kick(a: number, t: number): void; yaw: number }; ui: LearnUi; sp: Sparkles; learner(): Learner | null; pay(n: number): void; ask(t: string, i: string, n: string): Promise<boolean | null>;
  startle(at: THREE.Vector3, r: number): void; groundAt(x: number, z: number): number | null; free(x: number, z: number): boolean; title(t: string): void; go(name: string, icon: string, p: THREE.Vector3): void; pad(): boolean; stopRides(): void;
}

export class Drakes {
  readonly land: DrakeLand; readonly list: Drake[]; readonly minis: Minis; readonly breath: Breath; onRide: (d: Drake) => void = () => {};
  /** the child is on Puff's back */ taxi = false; private puff = new Dragon(LOOKS.puff); private pBody: InstanceType<R['RigidBody']>; private pAt: 'town' | 'gate' = 'town'; private path!: THREE.CatmullRomCurve3; private len = 0; private s = 0; private v = 0; private pYaw = 0; private pBank = 0; private pTalk = 0;
  private busy = false; private bank = 0; private t = 0; private fire = 0; private boo = 0; private egg = 0; private roast = 0; private roastT = 0; private pop = 0; private popPaid = 0; private peep: Dragon | null = null; private peepHop = 0; private liftOn: 1 | -1 | 0 = 0; private starT = 0; private lastWho = ''; private flicker = 0; private near = 1e9; private hinted = false;
  private u: Usable = { p: V(), reach: 6, verb: () => '', use: () => {} }; private a = V(); private b = V();

  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, private k: DrakeTools) {
    this.land = new DrakeLand(scene, RAPIER, world); this.minis = new Minis(this.land.group); this.breath = new Breath(scene);
    this.list = IDS.map((id) => {
      const w = WHO[id], d = new Dragon(LOOKS[id]), D: Drake = { id, name: w.name, d, kind: LOOKS[id].fire, body: this.solid(LOOKS[id].size), mode: 'home', pos: w.at.clone(), yaw: w.yaw, home: w.at.clone(), homeYaw: w.yaw, t: 0, from: V(), away: 0, happy: 0, mouth: 0, talkT: 0, pose: { fly: 0, flap: 0 }, asleep: 0 };
      d.g.userData.noCollide = true; d.g.name = id; scene.add(d.g); this.stand(D); return D;
    });
    const pr = this.of('prisma'); pr.mode = 'away'; pr.d.g.visible = false; pr.body.setEnabled(false);
    this.puff.g.userData.noCollide = true; scene.add(this.puff.g); this.pBody = this.solid(LOOKS.puff.size); this.parkPuff('town');
    // over the roofs, past the airport, down through the clouds and over the gate
    const T = PUFF_TOWN, G = PUFF_GATE; this.path = new THREE.CatmullRomCurve3([[T.x, T.y, T.z], [T.x + 1, 7, T.z - 1], [T.x + 4, 32, T.z - 5], [54, 60, -24], [130, 78, -92], [240, 82, -190], [360, 78, -300], [450, 62, -392], [512, 40, -440], [548, G.y + 20, -474], [572, G.y + 8, -497], [G.x - 2, G.y + 2, G.z - 1.6], [G.x, G.y, G.z]].map(([x, y, z]) => V(x, y, z)), false, 'centripetal'); this.path.arcLengthDivisions = 400; this.len = this.path.getLength();
  }
  private solid(size: number) { const b = this.world.createRigidBody(this.RAPIER.RigidBodyDesc.fixed()); this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(1.0 * size, 1.45 * size, 1.9 * size).setTranslation(0, 1.6 * size, -0.1), b); return b; }
  /** a mission borrows this one: it moves and poses it by itself (null: they go home again) */ private guest: Drake | null = null;
  lend(id: DrakeId | null) { if (this.guest) { const g = this.guest; this.guest = null; this.goHome(g); } if (!id) return null; const D = this.of(id); D.body.setEnabled(false); D.mode = 'home'; D.d.g.visible = true; this.guest = D; return D; }
  /** for the tests */ readonly torches = TORCHES;
  of(id: DrakeId) { return this.list.find((d) => d.id === id)!; }
  /** everything that moves by itself, for the culler */ get actors() { return [...this.list.map((d) => d.d.g), this.puff.g]; }
  private get L() { return this.k.learner(); }
  private get pals() { return this.L?.p.dragons ?? []; }
  isPal(id: DrakeId) { return this.pals.includes(id); }
  private has(id: string) { return !!this.L?.p.found?.includes('dragon:' + id); }
  private find(id: string) { const L = this.L; if (!L || this.has(id)) return false; (L.p.found ??= []).push('dragon:' + id); L.save(); return true; }

  /** Another child plays now: their torches, their egg, their friends. */
  load() {
    if (!this.L || this.lastWho === this.L.p.name + (this.L.p as any).era) return; this.lastWho = this.L.p.name + (this.L.p as any).era; const T = this.has('torches'), l = this.land; l.lit.fill(T ? 1 : 0); l.showFlames();
    const pr = this.of('prisma'); if (pr.mode !== 'ridden') { pr.mode = T ? 'home' : 'away'; pr.d.g.visible = T; this.goHome(pr); if (!T) { pr.mode = 'away'; pr.body.setEnabled(false); } }
    const E = this.has('egg'); this.egg = E ? 9 : 0; l.egg.visible = !E; l.shell.visible = E; l.eggGlow.emissiveIntensity = 0; if (E) this.makePeep(); if (this.peep) this.peep.g.visible = E;
  }
  private makePeep() { if (this.peep) return; this.peep = new Dragon({ ...LOOKS.ember, body: 0xf0b73a, belly: 0xfff0c8, wing: 0xff9ecb, spike: 0xff8fb8, spots: 0xf7cf6a, saddle: undefined, size: 0.34, chubby: 1.3, tail: 'heart', eye: 0x5a9bff }); const e = this.land.egg.position; this.peep.g.position.set(e.x, N.y + 0.2, e.z); this.peep.g.rotation.y = PI; this.peep.g.userData.noCollide = true; this.land.group.add(this.peep.g); }
  private stand(D: Drake) { D.d.g.position.copy(D.pos); D.d.g.rotation.set(0, D.yaw, 0); D.body.setTranslation(D.pos, false); D.body.setRotation({ x: 0, y: Math.sin(D.yaw / 2), z: 0, w: Math.cos(D.yaw / 2) }, false); D.body.setEnabled(true); }
  private goHome(D: Drake) { D.mode = 'home'; D.pos.copy(D.home); D.yaw = D.homeYaw; D.away = 0; D.pose = { fly: 0, flap: 0 }; this.stand(D); }
  private parkPuff(at: 'town' | 'gate') { this.pAt = at; const p = at === 'town' ? PUFF_TOWN : PUFF_GATE; this.pYaw = at === 'town' ? 2.2 : -0.85; this.puff.g.position.copy(p); this.puff.g.rotation.set(0, this.pYaw, 0); this.pBody.setTranslation(p, false); this.pBody.setRotation({ x: 0, y: Math.sin(this.pYaw / 2), z: 0, w: Math.cos(this.pYaw / 2) }, false); this.pBody.setEnabled(true); this.s = at === 'town' ? 0 : this.len; this.v = 0; }
  private voice(id: DrakeId) { return { ...monsterVoice(id.length * 7 + 3, WHO[id].voice), who: id === 'king' ? 'king' : id === 'ember' || id === 'zapp' ? 'he' : 'she' }; }

  // ---------- the action button ----------
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.busy || this.taxi || this.liftOn || !this.L) return null; let b: { u: Usable; d: number } | null = null; const set = (at: THREE.Vector3, up: number, d: number, verb: string, use: () => void, name = '') => { if (b && b.d <= d) return; this.u.p.copy(at).setY(Math.min(at.y + up, p.y + 3.1)); this.u.verb = () => verb; this.u.use = use; this.u.name = name; b = { u: this.u, d }; };
    for (const D of this.list) { if (D.mode !== 'home' && D.mode !== 'wait' || D === this.guest) continue; const z = D.d.look.size, d = near2(D.pos, p) - 1.7 * z; if (d > 3.6 || Math.abs(p.y - D.pos.y) > 3) continue; const pal = this.isPal(D.id); set(D.pos, 3.2 * z + 0.6, d, pal ? `Ride ${D.name}` : D.id === 'king' ? 'Talk to the dragon king' : `Meet ${D.name}`, () => (pal ? this.ride(D) : void this.meet(D)), D.name); }
    { const g = this.puff.g.position, d = near2(g, p) - 1.9; if (d < 3 && Math.abs(p.y - g.y) < 3) set(g, 3.4, d, this.pAt === 'town' ? 'Fly to Dragon Land' : 'Fly back to town', () => this.hop(), 'Puff'); }
    if (this.near < 260) {
      const l = this.land, L = l.lift; for (const [y, w] of [[L.lo, 1], [L.hi, -1]] as const) { const at = this.a.set(L.x, y, L.z), d = near2(at, p) - 2.2; if (d < 1.6 && Math.abs(p.y - y) < 2.2) set(at, 2.4, d, w > 0 ? 'Ride the cloud up' : 'Ride the cloud down', () => this.goLift(w)); }
      if (l.egg.visible) { const d = near2(l.egg.position, p) - 2.2; if (d < 2.6 && Math.abs(p.y - N.y) < 2) set(l.egg.position, 2.2, d, 'Touch the golden egg', () => { this.boo = 1; say('Tap tap. Something is in there! It is too cold to come out.', monsterVoice(31, 0.4)); this.k.ui.toast('🥚 The egg is cold! Fly here on Ember and warm it with fire.', 5); }); }
      if (this.peep?.g.visible) { const d = near2(this.peep.g.position, p) - 0.6; if (d < 2.4 && Math.abs(p.y - N.y) < 2) set(this.peep.g.position, 1.6, d, 'Pet Peep', () => { this.peepHop = 1.6; this.hearts(this.peep!.g.position, 0.8); say(pick(['Peep peep!', 'Mama?', 'Peep! Hee hee!']), monsterVoice(3, 0.35)); }, 'Peep'); }
      if (!this.hinted || this.roast < 0.05) { const d = near2(SPOTS.mallow, p); if (d < 3.4) set(SPOTS.mallow, 2.6, d, 'Look at the giant marshmallow', () => { this.hinted = true; this.k.ui.toast('🔥 Breathe fire on it from a dragon, and it gets golden and gooey!', 4.5); }); }
      { const d = near2(SPOTS.pot, p) - 1.4; if (d < 2.4) set(SPOTS.pot, 2.6, d, 'Look in the giant pot', () => this.k.ui.toast('🍿 Popcorn for dragons! It needs a dragon\'s fire to pop.', 4.5)); }
    }
    return b;
  }
  private hearts(at: THREE.Vector3, up: number) { this.k.sp.burst(at.clone().add(V(0, up, 0)), 40, [0xff5d8f, 0xff9ecb, 0xffd6e6], 3.4, 0.15, -1.5); }

  // ---------- making friends ----------
  private card(id: DrakeId, text: string, buttons: string[]) { const w = WHO[id]; return this.k.ui.story(w.icon, `<span class="news" style="background:${w.color}">${w.tag}</span><p style="font-size:26px;font-weight:600;line-height:1.35">${text}</p>`, buttons.map((t) => ({ text: t })), text); }
  private async meet(D: Drake) {
    const id = D.id, w = WHO[id]; this.busy = true; D.happy = 1.4; D.talkT = 3;
    try {
      if (id !== 'prisma') {
        if (await this.card(id, `${w.hello} ${w.ask}`, [id === 'king' ? 'Ask me! 👑' : `Feed ${w.name} ${w.icon}`, 'Not now']) !== 0) return;
        const n = id === 'king' ? 3 : 2; for (let got = 0; got < n;) {
          const r = await this.k.ask(id === 'king' ? `Riddle ${got + 1} of ${n}` : `Feed ${w.name}`, w.icon, id === 'king' ? 'The king is listening' : `${got} of ${n} ${w.food}`); if (r === null) return;
          if (!r) { say(pick(['Try again! I can wait.', 'Hmm, not that one. Once more!']), this.voice(id)); continue; } got++; await this.feed(D, w.icon);
        }
      }
      const L = this.L; if (!L) return; (L.p.dragons ??= []).push(id); L.p.dragon = id; L.save(); D.happy = 4; this.hearts(D.pos, 3.4 * D.d.look.size); this.minis.cheer(); this.k.pay(id === 'king' ? 15 : 5);
      this.k.title(`${w.name} is your friend!`); await this.card(id, id === 'prisma' ? `${w.hello} ${w.yes}` : w.yes, ['Yes! 🐉']);
      if (L.p.dragons.length === 1) this.k.ui.toast(`🎵 You got a dragon whistle! It is in your backpack (${this.k.pad() ? 'd-pad down' : 'V'}). Blow it anywhere, and your dragon comes.`, 7);
    } finally { this.busy = false; }
  }
  /** Something tasty flies into its mouth, and out comes a happy puff. */
  private async feed(D: Drake, icon: string) {
    const e = document.createElement('div'); e.textContent = icon; e.style.cssText = 'position:fixed;left:62%;top:78%;font-size:84px;z-index:30;pointer-events:none;transition:all .55s cubic-bezier(.3,-.3,.6,1);'; document.body.append(e); D.mouth = 1.1;
    requestAnimationFrame(() => { e.style.left = '30%'; e.style.top = '34%'; e.style.fontSize = '30px'; }); await new Promise((r) => setTimeout(r, 560)); e.remove(); D.d.findMouth(); this.breath.burst(D.d.mouth, D.kind, 30, D.d.look.size); D.happy = 1.6; say(pick(['Yum yum yum!', 'Mmmm! More!', 'Nom nom nom!']), this.voice(D.id)); await new Promise((r) => setTimeout(r, 900));
  }

  // ---------- up on its back ----------
  private ride(D: Drake) { const L = this.L; if (L && L.p.dragon !== D.id) { L.p.dragon = D.id; L.save(); } this.k.stopRides(); D.body.setEnabled(false); this.onRide(D); }
  takeOff(D: Drake) { D.mode = 'ridden'; D.body.setEnabled(false); D.away = 0; this.bank = 0; say(pick(['Up we go!', 'Hold on tight!', 'To the clouds!']), this.voice(D.id)); }
  seat(D: Drake, out = V()) { return D.d.seat(out); }
  /** One step in the air. True once it stands on the ground. */
  fly(D: Drake, f: DrakeFlight, dt: number, a: Actions, env: DrakeEnv): boolean {
    const fast = a.boost, z = D.d.look.size, zip = D.id === 'zapp' ? 1.25 : 1, hipY = 2.05 * z; if (a.jump && !f.landing) { f.vy = Math.min(f.vy + 8, 15); f.flapT = 0.8; } f.flapT = Math.max(0, f.flapT - dt);
    this.bank += ((f.landing ? a.moveX * 0.3 : a.moveX * 0.85) - this.bank) * Math.min(1, dt * 2.8); f.yaw -= this.bank * 1.75 * dt; f.pitch += ((f.landing ? -0.36 : a.moveY * 0.6) - f.pitch) * Math.min(1, dt * 2.3);
    const gd = env.below(f.pos.x, f.pos.y + 1.4, f.pos.z), high = f.pos.y - gd.y; f.speed += ((f.landing ? Math.min(13, 3 + high * 0.9) : (fast ? 42 : 22) * zip) - f.speed) * Math.min(1, dt * (f.landing ? 2.4 : 1.2)); f.vy *= Math.exp(-1.8 * dt);
    const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw), cp = Math.cos(f.pitch), look = f.speed * 0.9 + 7, hit = env.ahead(this.a.set(f.pos.x, f.pos.y + 1.6 * z, f.pos.z), this.b.set(fx * cp, Math.sin(f.pitch), fz * cp), look);
    if (hit != null && !f.landing) { f.pitch = Math.max(f.pitch, 0.72); f.vy = Math.max(f.vy, 9 + (1 - hit / look) * 9); if (hit < 6) f.speed *= Math.exp(-dt * 5); } else if (hit != null && hit < 5) f.speed *= Math.exp(-dt * 6);
    f.pos.x += fx * cp * f.speed * dt; f.pos.z += fz * cp * f.speed * dt; f.pos.y = Math.min(420, f.pos.y + (Math.sin(f.pitch) * f.speed + f.vy - 1) * dt); if (Math.abs(f.pos.x) > 2400 || Math.abs(f.pos.z) > 2200) f.yaw += Math.sign(Math.sin(Math.atan2(-f.pos.x, -f.pos.z) - f.yaw) || 1) * dt * 1.6;
    const low = env.below(f.pos.x, f.pos.y + 1.4, f.pos.z); if (f.landing) f.pos.y = Math.max(low.y, f.pos.y - Math.min(9, 1.5 + high * 0.7) * dt * 0.4); const down = f.landing && f.pos.y < low.y + 0.12;
    if (!f.landing && f.pos.y < low.y + 1.6) { f.pos.y += (low.y + 1.6 - f.pos.y) * Math.min(1, dt * 9); f.pitch = Math.max(f.pitch, 0.04); }
    if (down) { f.pos.y = low.y; D.pos.copy(f.pos); D.yaw = f.yaw; D.mode = 'wait'; D.happy = 2; D.pose = { fly: 0, flap: 0 }; this.stand(D); this.stopFire(); return true; }
    // it leans round its own middle, not round its toes
    const g = D.d.g; g.rotation.set(-f.pitch * 0.85, f.yaw, -this.bank * 0.95, 'YXZ'); this.b.set(0, hipY, 0).applyEuler(g.rotation); g.position.set(f.pos.x - this.b.x, f.pos.y + hipY - this.b.y, f.pos.z - this.b.z); D.pos.copy(f.pos); D.yaw = f.yaw;
    D.pose = { fly: f.landing && high < 3 ? 0.55 : 1, flap: f.flapT > 0 || f.landing ? 1 : f.pitch > 0.15 || f.vy > 2 ? 0.75 : fast ? 0.55 : f.pitch < -0.2 ? 0.05 : 0.28, bank: this.bank, up: f.pitch * 0.4 }; return false;
  }

  /** One step of the way down it glides by itself (`u` 0..1); true once it stands on the ground. */
  glide(D: Drake, f: DrakeFlight, bank: number, u: number): boolean {
    if (u >= 1) { D.pos.copy(f.pos); D.yaw = f.yaw; D.mode = 'wait'; D.happy = 2; D.pose = { fly: 0, flap: 0 }; this.stand(D); this.stopFire(); return true; }
    this.bank = -bank; const g = D.d.g, hipY = 2.05 * D.d.look.size; g.rotation.set(-f.pitch * 0.85, f.yaw, bank * 0.95, 'YXZ'); this.b.set(0, hipY, 0).applyEuler(g.rotation); g.position.set(f.pos.x - this.b.x, f.pos.y + hipY - this.b.y, f.pos.z - this.b.z); D.pos.copy(f.pos); D.yaw = f.yaw;
    D.pose = { fly: u > 0.85 ? 0.55 : 1, flap: u > 0.6 ? 1 : 0.1, bank: this.bank, up: f.pitch * 0.4 }; return false;
  }

  // ---------- fire! ----------
  stopFire() { this.fire = 0; }
  /** Hold the button and it breathes: warm fire, ice, bubbles, sparks. It looks for something good to breathe on by itself. */
  breathe(D: Drake, dt: number, on: boolean, f: DrakeFlight, below: (x: number, y: number, z: number) => { y: number }) {
    if (!on) { this.fire = Math.max(0, this.fire - dt * 4); D.mouth = Math.max(0, D.mouth - dt * 5); D.pose.yaw = 0; return; } this.fire = Math.min(1, this.fire + dt * 5); D.mouth = 1;
    const m = D.d.findMouth(), z = D.d.look.size, dir = this.a.set(Math.sin(f.yaw) * Math.cos(f.pitch), Math.sin(f.pitch) - 0.12, Math.cos(f.yaw) * Math.cos(f.pitch)).normalize(), l = this.land; let best: THREE.Vector3 | null = null, bd = 0.62; const hits: { p: THREE.Vector3; hit: () => void }[] = [];
    if (this.near < 330) { TORCHES.forEach((p, i) => { if (l.lit[i] < 1) hits.push({ p, hit: () => this.torch(i) }); }); if (l.egg.visible) hits.push({ p: l.egg.position, hit: () => this.warm(D, dt) }); hits.push({ p: l.mallow.position, hit: () => this.toast(dt) }, { p: this.b.copy(SPOTS.pot).add(V(0, 3, 0)).clone(), hit: () => this.popcorn(dt) }); }
    for (const h of hits) { const to = h.p.clone().sub(m), d = to.length(); if (d > 34) continue; const c = 1 - to.divideScalar(d).dot(dir); if (c < bd * (d < 14 ? 1 : 0.5)) { bd = c; best = to; } if (c < (d < 16 ? 0.55 : 0.2) && d < 27) h.hit(); }
    if (best) dir.lerp(best, 0.85).normalize(); const rel = turn(Math.atan2(dir.x, dir.z) - f.yaw); D.pose.yaw = rel; D.pose.up = Math.asin(dir.y) - f.pitch * 0.6;
    this.breath.blow(m, dir, D.kind, dt, z, this.b.set(Math.sin(f.yaw) * Math.cos(f.pitch), Math.sin(f.pitch), Math.cos(f.yaw) * Math.cos(f.pitch)).multiplyScalar(f.speed));
    // where it reaches the ground, monsters jump and laugh
    this.boo -= dt; if (this.boo <= 0) { this.boo = 0.35; const q = m.clone().addScaledVector(dir, 13 * z), g = below(q.x, q.y + 6, q.z).y; if (q.y - g < 9) { q.y = g; this.k.startle(q, 9); this.breath.burst(q.setY(g + 0.4), D.kind, 9, 0.8); } }
  }
  private torch(i: number) {
    const l = this.land; if (l.lit[i] > 0) return; l.lit[i] = 0.05; this.breath.burst(TORCHES[i], 'fire', 40, 1.6); this.k.sp.burst(TORCHES[i], 50, [0xffc23a, 0xff6a1f, 0xfff2c0], 5, 0.16, -2); const n = l.lit.filter((v) => v > 0).length;
    if (n < l.lit.length) { this.k.ui.toast(`🔥 ${n} of ${l.lit.length} torches`, 2.2); return; }
    if (this.find('torches')) { this.k.ui.toast('🌈 All ten torches burn! Look, down on the meadow! +10 coins', 6); this.k.pay(10); const D = this.of('prisma'); D.d.g.visible = true; D.mode = 'come'; D.t = 0; D.from.set(GREEN.x + 180, 130, GREEN.z + 90); D.pos.copy(D.home); D.yaw = D.homeYaw; this.minis.cheer(); say('Who lit the ten torches?', this.voice('prisma')); this.k.go('Prisma', '🌈', D.home.clone()); }
  }
  private warm(D: Drake, dt: number) {
    if (D.kind !== 'fire' && D.kind !== 'royal' && D.kind !== 'rainbow') { if (this.egg < 0.01) { this.egg = 0.01; this.k.ui.toast('🥚 That tickles! But the egg needs warm FIRE. Try it with Ember!', 4); } return; }
    this.egg += dt; const l = this.land, u = Math.min(1, this.egg / 2.2); l.eggGlow.emissiveIntensity = u * 0.9; l.egg.rotation.z = Math.sin(this.t * 34) * 0.12 * u; if (u < 1) return;
    l.egg.visible = false; l.shell.visible = true; const e = l.egg.position; this.k.sp.burst(e, 120, [0xffd23f, 0xff9ad8, 0x9a7bff, 0xffffff], 8, 0.18, -4); this.breath.burst(e, 'rainbow', 60, 1.6); this.makePeep(); this.peep!.g.visible = true; this.peepHop = 6; this.minis.cheer(); this.k.cam.kick(0.1, 0.4);
    if (this.find('egg')) { this.k.pay(10); this.k.ui.toast('🐣 It hatched! A baby dragon! Her name is Peep. +10 coins', 6); } say('Peep! Peep peep!', monsterVoice(3, 0.35));
  }
  private toast(dt: number) { if (this.roast >= 1) return; this.roast = Math.min(1, this.roast + dt * 0.42); if (this.roast < 1) return; this.roastT = 45; this.k.sp.burst(this.land.mallow.position, 60, [0xffe9b8, 0xd98a3a, 0xffffff], 5, 0.16, -3); this.minis.cheer(); const first = this.find('mallow'); if (first) this.k.pay(5); this.k.ui.toast(`🍡 Golden and gooey! The babies love it!${first ? ' +5 coins' : ''}`, 4); say('Yummy! Marshmallow!', monsterVoice(5, 0.4)); }
  private popcorn(dt: number) {
    this.pop += dt; this.flicker -= dt; if (this.flicker > 0) return; this.flicker = 0.09; this.k.sp.burst(SPOTS.pot.clone().add(V((Math.random() - 0.5) * 2, 3.3, (Math.random() - 0.5) * 2)), 7, [0xfff4d0, 0xffe9a8, 0xe6e2d6], 7, 0.24, -9);
    if (this.pop > 1.6 && this.popPaid <= 0) { this.popPaid = 40; this.minis.cheer(); const first = this.find('popcorn'); if (first) this.k.pay(5); this.k.ui.toast(`🍿 Pop pop pop! Popcorn rain!${first ? ' +5 coins' : ''}`, 3.5); }
  }

  // ---------- the whistle ----------
  /** Calls a friend: it flies down out of the sky and lands next to the child. */
  async whistle() {
    const pals = this.list.filter((d) => this.isPal(d.id)); if (!pals.length) return; let D: Drake | null = pals[0];
    if (pals.length > 1) { const i = await this.k.ui.story('🎵', '<p style="font-size:30px;font-weight:700;margin:6px 0">Who do you want to call?</p>', pals.map((d) => ({ text: `${WHO[d.id].icon} ${d.name}` })), 'Who do you want to call?'); D = pals[i] ?? null; }
    if (D) this.call(D);
  }
  /** another player flies it, or got off */
  friend(D: Drake, on: boolean) { D.friend = on; if (on) { D.mode = 'ridden'; D.body.setEnabled(false); D.d.g.visible = true; D.away = 0; return; } const p = D.d.g.position, y = this.k.groundAt(p.x, p.z); if (y == null || p.y - y > 4) { this.goHome(D); return; } D.pos.copy(p); D.mode = 'wait'; D.pose = { fly: 0, flap: 0 }; this.stand(D); }
  call(D: Drake): boolean {
    if (D.friend) { this.k.ui.toast(`🐉 Somebody is flying ${D.name} right now!`, 2.6); return false; }
    const p = this.k.player.position, near = near2(D.pos, p); if (D.mode !== 'away' && near < 12 && Math.abs(D.pos.y - p.y) < 3) { D.happy = 2; this.k.ui.toast(`${D.name} is right here!`, 2); return true; }
    const z = D.d.look.size, base = this.k.cam.yaw + PI; let spot: THREE.Vector3 | null = null; // somewhere flat and open, best straight ahead
    for (let i = 0; i < 40 && !spot; i++) { const a = base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.33 % PI, r = 4.4 + 2.4 * z + (i > 19 ? 4 : 0), x = p.x + Math.sin(a) * r, q = p.z + Math.cos(a) * r, y = this.k.groundAt(x, q); if (y == null || Math.abs(y - p.y) > 2.2) continue; let ok = true; for (const [dx, dz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const g = this.k.groundAt(x + dx * z, q + dz * z); if (!this.k.free(x + dx * z, q + dz * z) || g == null || Math.abs(g - y) > 1.3) ok = false; } if (ok) spot = V(x, y, q); }
    if (!spot) { this.k.ui.toast('🐉 There is no room for a dragon here. Find an open place on dry land!', 3.6); return false; }
    this.k.title('Tweeeet!'); this.k.sp.burst(p.clone().add(V(0, 1.6, 0)), 20, [0xffffff, 0xffe27a, 0xb98aff], 3, 0.1, 1); D.mode = 'come'; D.t = 0; D.body.setEnabled(false); D.d.g.visible = true; D.away = 0; const a = base + 0.5; D.from.set(spot.x + Math.sin(a) * 95, spot.y + 52, spot.z + Math.cos(a) * 95); D.pos.copy(spot); D.yaw = Math.atan2(p.x - spot.x, p.z - spot.z) + 1.1; return true;
  }
  private coming(D: Drake, dt: number) {
    D.t += dt; const T = 3.6, u = Math.min(1, D.t / T), e = 1 - (1 - u) ** 2, g = D.d.g, was = this.a.copy(g.position); g.position.set(D.from.x + (D.pos.x - D.from.x) * e, D.pos.y + (D.from.y - D.pos.y) * (1 - u) ** 1.7, D.from.z + (D.pos.z - D.from.z) * e);
    if (D.t <= dt * 1.5) was.copy(g.position).addScaledVector(this.b.copy(D.pos).sub(D.from).normalize(), -1); const mv = Math.atan2(g.position.x - was.x, g.position.z - was.z), w = Math.max(0, (u - 0.72) / 0.28); g.rotation.set(-0.3 * w * (1 - w) * 4, mv + turn(D.yaw - mv) * w * w, 0, 'YXZ'); D.pose = { fly: u > 0.9 ? 0.3 : 1, flap: u > 0.45 ? 1 : 0.25 };
    if (u < 1) return; D.mode = D.id === 'prisma' && near2(D.pos, D.home) < 1 ? 'home' : 'wait'; D.happy = 2; this.stand(D); this.k.sp.burst(D.pos.clone().add(V(0, 0.4, 0)), 26, [0xffffff, 0xd9cdf0], 4, 0.16, -1); this.k.cam.kick(0.06, 0.25); D.pose = { fly: 0, flap: 0 }; say(pick(['Here I am!', 'You called?', 'Where do we fly?']), this.voice(D.id));
  }

  // ---------- Puff flies to town and back ----------
  private hop() {
    this.k.stopRides(); this.pBody.setEnabled(false); this.k.player.setSolid(false); this.k.cam.manualT = 0; this.taxi = true; this.v = 0; this.sit();
    say(this.pAt === 'town' ? 'All aboard! Next stop, Dragon Land! It is a bit cloudy up there.' : 'Back to town we go! Hold on to my horns!', monsterVoice(88, 1.5));
  }
  private sit() { const q = this.puff.seat(this.a); this.k.player.seat = { x: q.x, y: q.y, z: q.z, facing: this.pYaw }; }
  private taxiStep(dt: number) {
    const dir = this.pAt === 'town' ? 1 : -1, gone = dir > 0 ? this.s : this.len - this.s, left = this.len - gone; this.v = Math.min(56, 5 + gone * 0.5, 2.4 + left * 0.42); this.s = Math.max(0, Math.min(this.len, this.s + dir * this.v * dt)); const g = this.puff.g, p = this.path.getPointAt(this.s / this.len, this.a), q = this.path.getPointAt(Math.max(0, Math.min(1, (this.s + dir * 9) / this.len)), this.b), l = Math.hypot(q.x - p.x, q.z - p.z);
    if (l > 2.5) { const d = turn(Math.atan2(q.x - p.x, q.z - p.z) - this.pYaw); this.pYaw += d * Math.min(1, dt * 2.8); this.pBank += (Math.max(-0.5, Math.min(0.5, -d)) - this.pBank) * Math.min(1, dt * 3); } else this.pBank *= 1 - Math.min(1, dt * 3);
    const air = Math.min(1, this.v / 14); g.position.copy(p); g.rotation.set(-Math.atan2(q.y - p.y, Math.max(6, l)) * 0.5 * air, this.pYaw, this.pBank, 'YXZ'); this.sit(); if (left > 0.3) return;
    const to = this.pAt === 'town' ? 'gate' : 'town'; this.taxi = false; this.parkPuff(to); const off = to === 'gate' ? HOP_OFF_GATE : HOP_OFF_TOWN, y = to === 'gate' ? drakeAt(off.x, off.z) + 0.05 : 0.05, P = this.k.player, face = to === 'gate' ? Math.atan2(DPATH[3][0] - off.x, DPATH[3][1] - off.z) : -2.4; P.seat = null; P.setSolid(true); P.teleport(off.x, y, off.z, face); this.k.cam.snap(P.position, face + PI);
    if (to === 'gate') { this.k.title('Dragon Land'); say(this.pals.length ? 'Welcome back to Dragon Land!' : 'Welcome to Dragon Land! Follow the path. Ember is waiting in her nest. She is very hungry!', monsterVoice(88, 1.5)); if (!this.pals.length) this.k.go('Ember', '🌶️', SPOTS.ember.clone()); } else this.k.title('Monster City');
  }
  view() { return { p: this.k.player.mesh.position, h: this.pYaw, v: this.v, far: 9 }; }

  // ---------- the cloud lift ----------
  private goLift(d: 1 | -1) { this.liftOn = d; const L = this.land.lift; L.y = d > 0 ? L.lo : L.hi; this.k.player.setSolid(false); say(d > 0 ? 'Up, up, up!' : 'Down we float!', monsterVoice(12, 0.5)); }
  /** Runs with the physics. */
  step(dt: number) {
    if (this.taxi) this.taxiStep(dt);
    // under the ground? back up on top of it
    { const P = this.k.player, p = P.position; if (this.near < 400 && inDrake(p.x, p.z) && !P.seat && !P.carry && p.y < drakeAt(p.x, p.z) - 1.2) P.teleport(p.x, drakeAt(p.x, p.z) + 0.4, p.z, P.facing); }
    if (!this.liftOn) return; const L = this.land.lift, P = this.k.player; L.y += this.liftOn * dt * 6.5; const end = this.liftOn > 0 ? L.y >= L.hi : L.y <= L.lo; if (end) L.y = this.liftOn > 0 ? L.hi : L.lo; const f = P.facing;
    P.carry = { x: L.x, y: L.y + 0.35, z: L.z, facing: f }; if (!end) return; P.carry = null; P.setSolid(true); const to = this.liftOn > 0 ? V(N.x - 6.5, N.y + 0.1, N.z + 8.6) : V(L.x - 3.6, drakeAt(L.x - 3.6, L.z) + 0.05, L.z), y = Math.atan2(to.x - L.x, to.z - L.z); this.liftOn = 0; P.teleport(L.x, L.y + 0.35, L.z, y); P.hopTo(to, 0.55, 1.2);
  }
  get held() { return this.taxi || this.liftOn !== 0; }

  // ---------- every frame ----------
  update(dt: number, kid: THREE.Vector3, eye: THREE.Vector3, height: number, inRoom: boolean) {
    this.load(); this.t += dt; const c = this.near = Math.max(0, near2(kid, V(765, 0, -672)) - 60); this.land.update(dt, c); this.minis.update(dt, c); this.breath.update(dt, height); if (inRoom) return; const t = this.t;
    for (const D of this.list) {
      if (D.mode === 'away') continue; if (D === this.guest) { D.d.pose(dt, D.pose); continue; } const d = D.d.g.position.distanceTo(eye); if (D.mode === 'come') this.coming(D, dt);
      if (D.mode === 'wait') { D.away = near2(D.pos, kid) > 170 ? D.away + dt : 0; if (D.away > 25 && d > 170) this.goHome(D); }
      D.happy = Math.max(0, D.happy - dt); if (D.mode !== 'ridden') D.mouth = Math.max(0, D.mouth - dt * 1.6); D.talkT -= dt; if (d > 260) continue;
      if (D.mode === 'home' || D.mode === 'wait') { // looks at the child, naps when nobody is there, burps a little fire now and then
        const k = near2(D.pos, kid), rel = turn(Math.atan2(kid.x - D.pos.x, kid.z - D.pos.z) - D.yaw), see = k < 24 && Math.abs(kid.y - D.pos.y) < 9; D.asleep = D.mode === 'home' && k > 48 && D.id !== 'king' ? 1 : see ? 0 : D.asleep; D.pose = { fly: 0, flap: 0, sleep: D.asleep, happy: D.happy > 0 ? 1 : 0, yaw: see && Math.abs(rel) < 2.2 ? rel : Math.sin(t * 0.4 + D.home.x) * 0.5, up: see ? Math.max(-0.6, Math.min(0.3, (1.2 - 4.6 * D.d.look.size) / Math.max(3, k))) : 0 };
        if (!D.asleep && k < 40 && D.talkT < 0) { D.talkT = 7 + Math.random() * 9; D.mouth = 1; D.d.findMouth(); this.breath.burst(D.d.mouth, D.kind, D.kind === 'bubbles' ? 12 : 16, D.d.look.size * 0.7); if (k < 13 && !this.busy && !this.isPal(D.id)) say(WHO[D.id].hello.split(/(?<=[.!])/)[0], this.voice(D.id)); }
      }
      D.pose.mouth = D.mouth; D.d.pose(dt, D.pose);
    }
    { const g = this.puff.g, k = near2(g.position, kid), d = g.position.distanceTo(eye); if (!this.taxi) { const o = this.pAt === 'town' ? PUFF_GATE : PUFF_TOWN; if (k > 280 && near2(o, kid) < k && near2(o, kid) > 120) this.parkPuff(this.pAt === 'town' ? 'gate' : 'town'); } // he is always at the end where the child is
      if (d < 260) { const rel = turn(Math.atan2(kid.x - g.position.x, kid.z - g.position.z) - this.pYaw); this.pTalk -= dt; if (!this.taxi && k < 9 && this.pTalk < 0 && !this.busy) { this.pTalk = 60; say(this.pAt === 'town' ? 'Psst! Want to see where dragons live?' : 'Ready to go home? Hop on!', monsterVoice(88, 1.5)); } this.puff.pose(dt, this.taxi ? { fly: this.v > 5 ? 1 : 0.4, flap: this.v < 20 ? 1 : 0.35, bank: -this.pBank, mouth: 0.15 } : { fly: 0, flap: 0, yaw: k < 20 && Math.abs(rel) < 2.2 ? rel : 0, up: k < 20 ? -0.35 : 0, happy: k < 7 ? 0.5 + 0.5 * Math.sin(t * 0.7) : 0 }); } }
    if (c > 260) return; const l = this.land; let ch = false; l.lit.forEach((v, i) => { if (v > 0 && v < 1) { l.lit[i] = Math.min(1, v + dt * 1.6); ch = true; } }); if (ch) l.showFlames();
    if (!l.lift.g) return; if (this.peep?.g.visible) { this.peepHop = Math.max(0, this.peepHop - dt); const p = this.peep, k = near2(p.g.position, kid); p.pose(dt, { fly: 0, flap: this.peepHop > 0 ? 1 : 0, happy: this.peepHop > 0 ? 1 : 0, yaw: k < 14 ? turn(Math.atan2(kid.x - p.g.position.x, kid.z - p.g.position.z) - p.g.rotation.y) : 0, up: 0.2, mouth: this.peepHop > 0 ? 0.6 : 0 }); if (k < 14) p.g.rotation.y += turn(Math.atan2(kid.x - p.g.position.x, kid.z - p.g.position.z) - p.g.rotation.y) * Math.min(1, dt * 2); }
    if (this.fire <= 0 && l.egg.visible && this.egg > 0.02) { this.egg = Math.max(0.02, this.egg - dt * 0.4); l.eggGlow.emissiveIntensity = this.egg * 0.4; }
    if (this.roastT > 0) { this.roastT -= dt; if (this.roastT <= 0) this.roast = 0; } (l.mallow.material as THREE.MeshStandardMaterial).color.setHex(0xe6e2d6).lerp(ROAST, this.roast); l.mallow.scale.setScalar(1 + this.roast * 0.1 + (this.roastT > 0 ? Math.sin(t * 3) * 0.015 : 0)); this.popPaid -= dt; if (this.fire <= 0) this.pop = 0;
    // the stars over the bouncy clouds
    const P = this.k.player; if (Math.abs(P.position.y - l.caps[0].y - 3) < 6) for (const s of l.stars) if (!s.got && s.m.position.distanceTo(this.b.copy(P.position).setY(P.position.y + 0.8)) < 1.7) { s.got = true; s.m.visible = false; this.starT = 40; const n = l.stars.filter((q) => q.got).length; this.k.sp.burst(s.m.position, 40, [0xffd23f, 0xffffff], 4, 0.14, -2); if (n < l.stars.length) this.k.ui.toast(`⭐ ${n} of ${l.stars.length}`, 1.6); else { const first = this.find('stars'); if (first) this.k.pay(10); this.k.ui.toast(`🌟 You caught all the stars!${first ? ' +10 coins' : ''}`, 4); this.minis.cheer(); } }
    if (this.starT > 0) { this.starT -= dt; if (this.starT <= 0) l.stars.forEach((s) => { s.got = false; s.m.visible = true; }); }
  }
}
const ROAST = new THREE.Color(0xc98238);
