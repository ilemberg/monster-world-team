// Five giants live in the sea, and all of them are nice: Wavy the sea serpent, Grandma Shell (who looks
// like an island), Inky the octopus, Jilly the floating jellyfish and Lumo the lantern fish down in the
// deep. Talk to one (E in the water, in a boat or on Grandma's back): a soap bubble lifts the child up to
// the giant's face, the giant chats, asks one question and gives its magic (magic.ts).
import * as THREE from 'three';
import { SERPENT, STRING, jelly, lantern, serpent, turtle, RAIN } from './bodies';
import { Inky, type Trick } from './inky';
import { MAGIC, type MagicId, type SeaMagic } from './magic';
import { gateQuestion } from '../isles/race/gates';
import { plainSounds } from '../../audio/speech/sounds';
import { soapBubble } from '../reef';
import { OCEAN_Y, tide } from '../ocean';
import type { Film, Hold } from '../beach/house';
import { part, Skin, type Beast } from '../zoo/rig';
import type { Tubes } from './tubes';
import type { Usable } from '../interiors';
import type { Player } from '../../actors/player';
import type { Learner } from '../../learn/engine';
import type { LearnUi } from '../../ui/learnUi';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2, pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0], cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, near0 = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
type Talk = { hi: string; say: [string, string][]; gift: string; again: string; jokes: string[]; fact: string };
const TALK: Record<MagicId, Talk> = {
  wave: { hi: 'Hello down there! I am Wavy. I am as long as two buses!', say: [['Wow, you are BIG!', 'And you are so small! Like a shrimp with shoes on!'], ['Are you scary?', 'Me? Oh no. I am scared of crabs! Pinch, pinch!'], ['Tell me a joke!', 'What did the sea say to the beach? Nothing. It just waved!']], gift: 'Hold on to your hat! My wave magic is yours!', again: 'My little shrimp with shoes! You came back!', jokes: ['Why do fish live in salt water? Because pepper makes them sneeze! Ah, ah, ACHOO!', 'I tried to touch my tail once. It took three days!', 'What is my favorite game? Swallow the leader! Just joking. I only eat seaweed pizza.'], fact: 'wavy' },
  bubble: { hi: 'Oh my! A visitor! I thought you were a seagull, dear.', say: [['You are not an island?', 'An island? Ha! I am Grandma Shell. Only my back is full of trees.'], ['Sorry I stepped on you!', 'Do not worry, dear. It feels like a lovely back rub.'], ['How old are you?', 'Three hundred years and two days! And I can still do a handstand. Nearly.']], gift: 'I learned this in the bath, dear. My bubble magic is yours!', again: 'There you are, dear! Did you eat your vegetables?', jokes: ['I once sneezed, and a palm tree flew to the moon!', 'Where do turtles go when it rains? Home! We are always home!', 'I am so slow that my birthday cake was cold before I got there.'], fact: 'grandma' },
  rainbow: { hi: 'Hello hello! I am Inky! I have eight arms, so I can hug eight friends!', say: [['Can I have a hug?', 'Of course! Careful now. Squiiish! Ahh, that was a good one.'], ['What do you do all day?', 'I paint with one arm, drink tea with one, and juggle with two!'], ['High five!', 'High FORTY! Eight arms times five!']], gift: 'Everything is better with paint! My rainbow magic is yours!', again: 'My favorite human! Look, I dropped only one ball today!', jokes: ['What do you call a hug from me? An octo squeeze!', 'I put on my socks this morning. It is still this morning. Eight socks!', 'How do I count to eight? On my arms!'], fact: 'inky' },
  garden: { hi: 'Hiii! I am Jilly! I am full of wobble and light!', say: [['Are you made of jelly?', 'Wobble, wobble! Strawberry, I think. Nobody ever tasted me!'], ['Do you sting?', 'Never ever! I only tickle.'], ['How do you float?', 'I think of happy things. And I burped once. That helped!']], gift: 'I make the flowers in the sea. My garden magic is yours!', again: 'Hiii again! I wobbled so much when I saw you!', jokes: ['What is my favorite sandwich? Peanut butter and me!', 'I went to a party and I was the lamp!', 'I have no bones. That is why I never sit up straight!'], fact: 'jilly' },
  star: { hi: 'Hello, little one. Do not be afraid. My teeth are only for smiling.', say: [['You have so many teeth!', 'And I brush every one of them! It takes all day.'], ['Is it dark down here?', 'That is why I have a lamp. I can read in bed!'], ['Are you lonely?', 'Not any more! Now I have you.']], gift: 'I kept some stars for a good friend. My star magic is yours!', again: 'My little friend! I left the light on for you.', jokes: ['Why did the fish blush? Because it saw the bottom of the ocean!', 'I turned my lamp off once. Then I kissed a rock.', 'My dentist needs a submarine!'], fact: 'lumo' },
};
interface One { id: MagicId; name: string; icon: string; b: Beast; g: THREE.Group; /** the middle of its face, in the world */ face: THREE.Vector3; /** where the face looks */ look: number; /** how far in front of the face the child is carried, and how far away the camera stands */ gap: number; r: number; hi: number; /** can the child talk to it from here? */ hears: (p: THREE.Vector3, diving: boolean) => boolean; update: (dt: number, t: number, p: THREE.Vector3, d: number) => void; at: THREE.Vector3 }
export interface GiantTools { RAPIER: typeof import('@dimforge/rapier3d-compat').default; world: import('@dimforge/rapier3d-compat').World; player: Player; ui: LearnUi; sp: Sparkles; fx: Particles; learner: () => Learner | null; pay: (n: number) => void; floor: (x: number, z: number) => number | null; top: number; magic: SeaMagic; /** what holds the child by the sea */ S: { hold: Hold | null }; /** where the child's boat is, if there is one */ boat: () => THREE.Vector3 | null; title: (t: string) => void; kick: (amount: number, secs: number) => void }

/** the giants as puppets of a mission: their bodies, and what lays the skin round them again */
export interface Puppets {
  wave: { b: Beast; g: THREE.Group; tube: Tubes; /** lays the skin round `tube.pts` (the head is `g`) */ skin(back: THREE.Vector3): void };
  bubble: { b: Beast; g: THREE.Group; /** where her head is, seen from the middle of the shell */ head(x: number, y: number, z: number): void; flip: THREE.Object3D[]; belly: THREE.Object3D };
  garden: { b: Beast; g: THREE.Group; /** the bell pumps and the strings hang; `grab` = the inner ones reach down this far and hold something */ hang(t: number, grab: number): void };
  rainbow: { ink: Inky; /** Inky sits here now: `y` is the ground */ sit(x: number, y: number, z: number): void };
}
export class SeaGiants {
  readonly group = new THREE.Group(); readonly all: One[] = []; /** the one the child talks to */ talking: One | null = null; /** the right answer on the card (for tests) */ right = -1; /** one of them is close: the camera looks up at it */ close = false;
  /** a mission moves these giants (every frame, instead of what they do by themselves) */ readonly play: Partial<Record<MagicId, (dt: number, t: number) => void>> = {}; readonly rigs = {} as Puppets;
  /** the giant is itself again */ free(id?: MagicId) { if (!id) { for (const o of this.all) if (this.play[o.id]) this.free(o.id); return; } delete this.play[id]; this.back[id]?.(); } private back: Partial<Record<MagicId, () => void>> = {};
  private t = 0; private rest = 0; private bub: THREE.Mesh; private orb: THREE.Sprite; private fly = -1; private from = V(); private hold: { p: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number } | null = null; private a = V(); private filmAt: Film = { eye: V(), at: V() }; private camT = 0;
  constructor(scene: THREE.Object3D, private k: GiantTools) {
    const G = this.group; G.name = 'seaGiants'; scene.add(G); this.all.push(this.wavy(), this.grandma(), this.inky(), this.jilly(), this.lumo()); for (const o of this.all) G.add(o.g);
    this.bub = new THREE.Mesh(new THREE.SphereGeometry(1.7, 28, 20), soapBubble()); this.bub.renderOrder = 6; this.bub.visible = false; G.add(this.bub);
    this.orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: orbTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.orb.scale.setScalar(3); this.orb.visible = false; G.add(this.orb);
    G.traverse((o) => { o.userData.noCollide = true; });
  }
  private met(id: MagicId) { return !!this.k.learner()?.p.found?.includes('magic:' + id); }
  get friends() { return MAGIC.filter((m) => this.met(m.id)).length; }

  // ---------- the five ----------
  private wavy(): One {
    const { b, tube } = serpent(), g = b.g, T = this.k.top, k = 0.36; this.group.add(tube.mesh);
    const skin = (back: THREE.Vector3) => { tube.skin(0, (u) => { const q = u * SERPENT.long; return q < 2 ? 1.5 : q < 10 ? 1.5 + (q - 2) * 0.075 : q < 38 ? 2.1 : Math.max(0.12, 2.1 * (1 - ((q - 38) / 28) ** 1.3)); }, back, (u, i, j) => (j === 0 && u > 0.03 && u < 0.95 ? (i % 4 === 1 ? 1.62 : i % 4 === 2 ? 1.3 : 1.02) : 1)); tube.done(); }; this.rigs.wave = { b, g, tube, skin }; this.back.wave = () => { g.rotation.set(0, g.rotation.y, 0); g.scale.setScalar(1); };
    // the way round: one point a metre on an oval between the dock and the reef
    const path: [number, number][] = []; { const at = (a: number): [number, number] => [85 + Math.cos(a) * 150, 702 + Math.sin(a) * 74]; let a = 0, p = at(0), left = 1; while (a < TAU) { a += 0.0005; const q = at(a), d = Math.hypot(q[0] - p[0], q[1] - p[1]); left -= d; if (left <= 0) { path.push(q); left += 1; } p = q; } } const n = path.length, P = (s: number) => { const u = ((s % n) + n) % n, i = Math.floor(u), f = u - i, a = path[i], c = path[(i + 1) % n]; return [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f] as const; };
    let s = n * 0.7, v = 5, up = 0, side = 0, turn = 0; const one: One = { id: 'wave', name: 'Wavy', icon: '🐉', b, g, face: V(), look: 0, gap: 11, r: 5, hi: 0, at: V(85, T, 640), hears: (p) => Math.hypot(p.x - g.position.x, p.z - g.position.z) < 19, update: (dt, t, p, d) => {
      const calm = d < 48 || this.talking === one; v += ((calm ? (d < 24 || this.talking === one ? 0 : 2.4) : 5.5) - v) * Math.min(1, dt * 0.9); s += v * dt; up += ((calm ? (d < 27 && this.talking !== one ? 0.35 : 1) : 0) - up) * Math.min(1, dt * 0.9);
      const [hx, hz] = P(s), [ax, az] = P(s + 1), yaw = Math.atan2(ax - hx, az - hz), rx = Math.cos(yaw), rz = -Math.sin(yaw); const want = calm ? cl(near0(Math.atan2(p.x - g.position.x, p.z - g.position.z) - yaw), -1.5, 1.5) : 0; turn += (want - turn) * Math.min(1, dt * 1.4); side += (Math.sin(turn) * 3.4 - side) * Math.min(1, dt * 1.4);
      const L = SERPENT.long, R = tube.rings, H = 3.6 + 4.8 * up; for (let i = 0; i < R; i++) { const u = i / (R - 1), q = u * L, back = q < 14 ? q * 0.5 - 1.6 * ss(5, 0, q) : q - 7, [x, z] = P(s - back), arch = Math.sin((s - back) * k) * 4.3 * ss(8, 19, q) * (1 - 0.45 * ss(48, 66, q)) + Math.sin(t * 1.1 + q * 0.2) * 0.25, neck = H * ss(14, 1.5, q), sd = side * ss(11, 0, q); tube.pts[i].set(x + rx * sd, T - 0.3 + arch + neck, z + rz * sd); }
      skin(this.a.set(Math.sin(yaw) * -1, 0.4, Math.cos(yaw) * -1));
      const h = tube.pts[0]; g.position.set(h.x + Math.sin(yaw + turn * 0.7) * 0.9, h.y + 0.7, h.z + Math.cos(yaw + turn * 0.7) * 0.9); g.rotation.y = yaw + turn * 0.7; one.look = yaw + turn; one.face.copy(g.position).add(this.a.set(0, 0.8, 0)); one.at.copy(g.position).setY(T);
      // water where the back goes in and out
      if (d < 170 && Math.random() < dt * (3 + v * 2)) { const m = Math.round((s - 12) * k / PI) - Math.floor(Math.random() * 6), back = s - (m * PI) / k; if (back > 8 && back < L - 12) { const [x, z] = P(s - back); this.k.fx.splash(V(x, T, z), T, 0.5); } }
    } }; return one;
  }
  private grandma(): One {
    const { b, neck, flip, shell } = turtle(), g = b.g, T = this.k.top; g.position.set(250, T, 652); g.rotation.y = PI; g.add(neck.mesh); let up = 0, woke = false;
    { g.updateMatrixWorld(true); const pos = shell.geometry.attributes.position, q = new Float32Array(pos.count * 3), v = V(); for (let i = 0; i < pos.count; i++) v.fromBufferAttribute(pos, i).applyMatrix4(shell.matrixWorld).toArray(q, i * 3); const { RAPIER, world } = this.k, solid = world.createCollider(RAPIER.ColliderDesc.trimesh(q, new Uint32Array(shell.geometry.index!.array))!, world.createRigidBody(RAPIER.RigidBodyDesc.fixed()));
      const belly = part(g, new Skin().s(1, 0xd6f0c4, 0, -1.75, 0, { sx: 15.2, sy: 2.3, sz: 16.1 }, 48)); belly.visible = false; const bend = (hx: number, hy: number, hz: number) => { const n = neck.rings; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = (1 - u) ** 2, c = 2 * u * (1 - u), f = u * u; neck.pts[i].set(hx * f, -2.3 * a - 1.7 * c + (hy - 1.1) * f, 7.5 * a + 18.2 * c + (hz - 0.6) * f); } neck.skin(0, (u) => 2.05 - u * 0.5, this.a.set(0, 1, 0)); neck.done(); b.head!.position.set(hx, hy, hz); };
      this.rigs.bubble = { b, g, flip, belly, head: (x, y, z) => { if (!belly.visible) { belly.visible = true; solid.setEnabled(false); } bend(x, y, z); } }; this.back.bubble = () => { belly.visible = false; solid.setEnabled(true); g.position.set(250, T, 652); g.rotation.set(0, PI, 0); g.scale.setScalar(1); b.pitch = 0; flip.forEach((o, i) => { o.rotation.y = [-0.7, 0.7, -2.3, 2.3][i]; }); }; }
    const one: One = { id: 'bubble', name: 'Grandma Shell', icon: '🐢', b, g, face: V(), look: PI, gap: 8.5, r: 5, hi: 0, at: g.position.clone(), hears: (p) => Math.hypot(p.x - g.position.x, p.z - g.position.z) < 15.5 || Math.hypot(p.x - one.face.x, p.z - one.face.z) < 15, update: (dt, t, _p, d) => {
      const awake = d < 34 || this.talking === one; if (awake && !woke && up < 0.2) { woke = true; this.k.fx.splash(V(250, T, 633), T, 1.4); if (!this.talking) b.say(pick(['Yaaawn! Who is there?', 'Oh! Good morning, dear!', 'Did somebody knock on my shell?'])); } if (!awake) woke = false;
      const was = up; up += ((awake ? 1 : 0) - up) * Math.min(1, dt * (awake ? 1.5 : 0.7)); if (was < 0.5 && up >= 0.5) for (let i = 0; i < 4; i++) this.k.sp.burst(V(250 + (i - 1.5) * 1.4, T + 3, 632), 16, [0xffffff, 0xbfeeff], 3, 0.16, -9);
      const e = up * up * (3 - 2 * up), hx = Math.sin(t * 0.5) * 0.5 * e, hy = -3.5 + 7.9 * e + Math.sin(t * 0.9) * 0.22, hz = 17.6 + 2.2 * e; const n = neck.rings; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = (1 - u) ** 2, c = 2 * u * (1 - u), f = u * u; neck.pts[i].set(hx * f, -1.4 * a + (-2.2 + e * 1.0) * c + (hy - 1.1) * f, 11.5 * a + (17.2 + e * 1.4) * c + (hz - 0.6) * f); } neck.skin(0, (u) => 2.05 - u * 0.5, this.a.set(0, 1, 0)); neck.done();
      b.head!.position.set(hx, hy, hz); b.pitch = (1 - e) * 0.25; flip.forEach((o, i) => { const q = t * 0.7 + (i % 2 ? PI : 0) + (i > 1 ? 1 : 0); o.rotation.x = Math.sin(q) * 0.13 + 0.05; o.rotation.z = Math.cos(q) * 0.1; });
      one.face.set(g.position.x - hx, T + hy + 0.4, g.position.z - hz);
      if (e < 0.3 && d < 80 && Math.random() < dt * 0.8) this.k.sp.burst(V(250, T + 0.2, 634), 6, [0xffffff, 0xd8f6ff], 1, 0.2, 1.2); // she snores bubbles
    } }; return one;
  }
  /** Inky and everything the eight arms do with the child: inky.ts */ ink!: Inky;
  private inky(): One {
    const T = this.k.top, tools = { player: this.k.player, sp: this.k.sp, fx: this.k.fx, top: T, title: this.k.title, kick: this.k.kick }, I = this.ink = new Inky(this.group, tools); this.rigs.rainbow = { ink: I, sit: (x, y, z) => { tools.top = y + 1.2; I.at.x = x; I.at.z = z; } }; this.back.rainbow = () => { tools.top = T; I.at.x = -66; I.at.z = 862; };
    const one: One = { id: 'rainbow', name: 'Inky', icon: '🐙', b: I.b, g: I.g, face: I.face, look: PI, gap: 13, r: 8, hi: 1, at: I.at, hears: (p) => Math.hypot(p.x - I.at.x, p.z - I.at.z) < 30, update: (dt, t, p, d) => { I.update(dt, t, p, d); one.look = I.yaw; } }; return one;
  }
  /** the child is up in Inky's arms (also out of its boat, which waits meanwhile) */
  get lifts() { return !!this.ink && this.ink.mode !== 'idle'; }
  /** which buttons to show just now */
  get how() { return this.ink?.how ?? null; }
  private jilly(): One {
    const { b, bell, strings, spark } = jelly(), g = b.g, T = this.k.top; g.position.set(838, T + 12.6, 772); g.add(strings.mesh); let yaw = PI;
    const hang = (t: number, grab: number) => { const q = Math.sin(t * 1.5), w = 1 + q * 0.05, hy = 1 - q * 0.07; bell.scale.set(w, hy, w); spark.scale.copy(bell.scale); b.head!.scale.set(1, 1, w); b.head!.position.z = 0;
      for (let k = 0; k < STRING.n; k++) { const inn = k < 5, a = inn ? (k / 5) * TAU : ((k - 5) / 9) * TAU + 0.35, R = inn ? 2.4 : 8.9 * w, len = inn ? 10.5 + grab : 12.5 + (k % 3) * 2.4, y0 = inn ? 1.2 : -2.0 * hy, n = strings.rings; for (let i = 0; i < n; i++) { const u = i / (n - 1), s1 = Math.sin(t * 1.3 - u * 5 + k * 1.7) * (0.25 + u * 1.5) * (inn && grab ? 0.3 : 1), s2 = Math.cos(t * 1.0 - u * 4 + k * 2.3) * u * 1.3, r = R + s1 * 0.8 - u * (inn ? -1.6 : 1.2); strings.pts[i].set(Math.sin(a) * r + Math.cos(a) * s2, y0 - len * u + (1 - u) * q * 0.4, Math.cos(a) * r - Math.sin(a) * s2); } strings.skin(k, (u, i) => (inn ? 0.95 * (1 - u * 0.75) * (1 + 0.32 * Math.sin(i * 2.1 + t * 2)) : 0.26 * (1 - u * 0.5) + (u > 0.93 ? 0.3 : 0)), this.a.set(1, 0, 0)); } strings.done(); }; this.rigs.garden = { b, g, hang }; this.back.garden = () => { g.position.set(838, T + 12.6, 772); g.rotation.set(0, yaw, 0); g.scale.setScalar(1); };
    const one: One = { id: 'garden', name: 'Jilly', icon: '🪼', b, g, face: V(), look: PI, gap: 11, r: 9, hi: -1, at: V(838, T, 772), hears: (p) => Math.hypot(p.x - g.position.x, p.z - g.position.z) < 27, update: (dt, t, p, d) => {
      const want = d < 120 ? Math.atan2(p.x - g.position.x, p.z - g.position.z) : PI; if (this.talking !== one) yaw += near0(want - yaw) * Math.min(1, dt * 0.7); g.rotation.y = yaw; one.look = yaw; g.position.y = T + 12.6 + Math.sin(t * 1.5 - 1.2) * 0.9; one.face.set(g.position.x + Math.sin(yaw) * 5.5, g.position.y + 0.2, g.position.z + Math.cos(yaw) * 5.5);
      hang(t, 0);
      if (d < 150 && Math.random() < dt * 5) this.k.sp.burst(V(g.position.x + (Math.random() - 0.5) * 18, g.position.y - 3 - Math.random() * 7, g.position.z + (Math.random() - 0.5) * 18), 2, RAIN, 0.6, 0.18, -0.4);
    } }; return one;
  }
  private beads: THREE.Object3D[] = [];
  private lumo(): One {
    const { b, fins, tail, stalk, lamp, halo } = lantern(), g = b.g, T = this.k.top, x = 560, z = 664, f = this.k.floor(x, z) ?? -16.5, y0 = Math.min(f + 6.6, T - 6.4); g.position.set(x, y0, z); this.group.add(stalk.mesh, lamp, halo); this.beads.push(stalk.mesh, lamp, halo); g.rotation.y = PI; let yaw = PI, tick = 0;
    const one: One = { id: 'star', name: 'Lumo', icon: '🏮', b, g, face: V(), look: PI, gap: 9.5, r: 7, hi: 0, at: V(x, T, z), hears: (p, dive) => dive ? Math.hypot(p.x - x, p.z - z) < 19 : Math.hypot(p.x - lamp.position.x, p.z - lamp.position.z) < 7, update: (dt, t, p, d) => {
      const want = d < 60 ? Math.atan2(p.x - x, p.z - z) : PI; if (this.talking !== one) yaw += near0(want - yaw) * Math.min(1, dt * 0.6); g.rotation.y = yaw; one.look = yaw; g.position.y = y0 + Math.sin(t * 0.6) * 0.4; one.face.set(x + Math.sin(yaw) * 4, g.position.y + 0.6, z + Math.cos(yaw) * 4); fins.forEach((o, i) => { o.rotation.z = (i ? 1 : -1) * (0.25 + Math.sin(t * 1.7) * 0.4); }); tail.rotation.y = Math.sin(t * 1.5) * 0.35; tick -= dt;
      const sx = Math.sin(yaw), cz = Math.cos(yaw), fx = Math.sin(t * 0.8) * 0.7, top = T + 1.9 + Math.sin(t * 1.1) * 0.3, y1 = g.position.y + 4.3, lx = x + sx * 6.6 + fx, lz = z + cz * 6.6; const n = stalk.rings; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = (1 - u) ** 2, c = 2 * u * (1 - u), e = u * u; stalk.pts[i].set((x + sx * 2.2) * a + (x + sx * 2.6) * c + lx * e, y1 * a + (top + 2.4) * c + top * e, (z + cz * 2.2) * a + (z + cz * 2.6) * c + lz * e); } stalk.skin(0, (u) => 0.42 - u * 0.24, this.a.set(sx, 0, cz)); stalk.done(); lamp.position.set(lx, top - 0.5, lz); halo.position.copy(lamp.position); const pulse = 1 + Math.sin(t * 2.4) * 0.12; halo.scale.setScalar(9 * pulse); lamp.scale.setScalar(0.95 + pulse * 0.08);
      if (d < 130 && tick < 0) { tick = 0.25; this.k.sp.burst(lamp.position, 2, [0xfff0a0, 0xffffff], 1, 0.13, -0.6); }
    } }; return one;
  }

  // ---------- talking ----------
  private talkU: Usable = { p: V(), reach: 9, name: '', verb: () => (this.near ? (this.near.id === 'star' && !this.k.player.diving && !this.k.boat() ? 'Touch the light' : `Talk to ${this.near.name}`) : ''), use: () => { const o = this.near; if (o) void this.talk(o); } }; private near: One | null = null;
  /** a giant close enough to talk to */
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.talking || this.rest > 0 || !this.group.visible || tide.y < OCEAN_Y - 0.6) return null; const boat = this.k.boat(), v = this.k.player.vel; if (!boat && this.k.player.swimming && Math.hypot(v.x, v.z) > 2) return null; /* only a child who stops near one is asked: E is for diving while swimming about */ for (const o of this.all) if (o.g.visible && o.hears(boat ?? p, this.k.player.diving)) { this.near = o; this.talkU.p.copy(boat ?? this.k.player.mesh.position); this.talkU.p.y += boat ? 3.6 : 2.0; return { u: this.talkU, d: 0 }; } return null;
  }
  private wait(s: number) { const end = this.t + s; return new Promise<void>((res) => this.waits.push({ end, res })); } private waits: { end: number; res: () => void }[] = [];
  /** the whole talk; for tests `game.giants.talk(game.giants.all[0])` */
  async talk(o: One) {
    if (this.talking) return; const k = this.k, P = k.player, L = k.learner(); if (!L) return; const T = TALK[o.id], M = MAGIC.find((m) => m.id === o.id)!, boat = k.boat(), html = (t: string, big = false) => `<p style="font-size:${big ? 44 : 28}px;font-weight:700;margin:8px 0">${t}</p>`;
    if (o.id === 'star' && !P.diving && !boat) { P.diving = true; o.b.say('Hee hee! That tickles! Come down here!'); this.rest = 2.6; return; }
    this.talking = o; this.camT = 0; k.magic.take(null); if (o.id === 'rainbow') { await this.withInky(o, L, html); return; }
    if (!boat) { const me = P.position.clone(); this.hold = { p: me.clone(), from: me, to: V(), t: 0 }; k.S.hold = { verb: '', off: () => this.bail(), step: (dt) => this.carry(dt), shot: () => this.film() }; this.bub.visible = true; k.sp.burst(me.clone().setY(me.y + 1), 30, [0xffffff, 0xc8f4ff], 3, 0.13, 0.5); }
    else k.S.hold = { verb: '', off: () => this.bail(), step: () => !!this.talking, shot: () => this.film() };
    try {
      await this.wait(boat ? 0.6 : 1.7); const first = !this.met(o.id);
      if (first) {
        o.b.say(T.hi); const i = await k.ui.story(o.icon, html(T.hi), T.say.map(([text]) => ({ text })), ''); o.b.say(T.say[i][1]); await this.wait(1.2 + T.say[i][1].length * 0.062);
        await this.riddle(o, L, html, `One question, and my ${M.name.toLowerCase()} is yours!`);
        o.b.say(T.gift); await this.wait(0.8); await this.give(o); if (!(L.p.found ??= []).includes('magic:' + o.id)) L.p.found.push('magic:' + o.id); L.save(); k.pay(5); k.magic.take(o.id); k.title(`${M.icon} ${M.name}!`); P.act = { cheer: 1, emo: 'laugh' }; await this.wait(1.6); P.act = null;
        await this.crown(o, L, html);
      } else {
        o.b.say(T.again); const i = await k.ui.story(o.icon, html(T.again), [{ text: `${M.icon} ${M.name}, please!` }, { text: '😂 Tell me a joke!' }, { text: '🧠 Ask me something!' }, { text: '👋 Bye!' }], '');
        if (i === 0) { await this.give(o); k.magic.take(o.id); k.title(`${M.icon} ${M.name}!`); }
        else if (i === 1) { const j = pick(T.jokes); o.b.say(j); P.act = { emo: 'laugh' }; await this.wait(1.4 + j.length * 0.064); P.act = null; }
        else if (i === 2) { await this.riddle(o, L, html, 'Hmm, let me think. Here is one!'); k.pay(3); o.b.say(pick(['Yes! So clever! Three coins for you!', 'Right! My head is big, but yours is smarter!'])); P.act = { cheer: 1, emo: 'laugh' }; await this.wait(2); P.act = null; }
        else o.b.say(pick(['Bye bye! Come back soon!', 'See you, little friend!']));
      }
    } finally { this.end(); }
  }
  /** Inky fetches the child with an arm; then it is hugged, slapped (high forty!), juggled and slides, as often as it likes */
  private async withInky(o: One, L: Learner, html: (t: string, big?: boolean) => string) {
    const k = this.k, P = k.player, I = this.ink, T = TALK.rainbow, M = MAGIC.find((m) => m.id === 'rainbow')!, first = !this.met('rainbow'), math = L.p.track === 'math'; I.said = (n, last) => o.b.say(last ? `${n}! High forty! Woo hoo!` : `${n}!`);
    k.S.hold = { verb: '', off: () => this.bail(), step: (dt, _x, _y, push) => I.carry(dt, push) || !!this.talking, shot: () => I.shot() ?? this.film() };
    const said = async (t: string) => { o.b.say(t); await this.wait(0.7 + t.length * 0.06); };
    const TRICKS: [Trick, string, string, string[]][] = [['hug', '🤗 Hug me!', 'Come here, you! Biiig squeeze!', ['Mmmm! That was the best hug in the whole sea!', 'Three arms round you, and five to go! Ha ha!', 'So warm! My heart goes boom boom boom!']], ['forty', '🙌 High forty!', 'Eight arms, five fingers each! Slap them all!', ['Woo hoo! My arms are tingling!', 'Nobody slaps like you!']], ['juggle', '🤹 Juggle me!', 'Hold on to your tummy! Hup!', ['Ta-daaa! I caught you every single time!', 'You fly better than my balls do!']], ['slide', '🛝 Slide down!', 'Up on my hat! My arm is a slide today!', ['Splash! Again, again!', 'Wheee! You went round me like the wind!']]];
    const trick = async (n: number) => { const [id, , go, after] = TRICKS[n]; o.b.say(go); await this.wait(id === 'hug' ? 0.3 : 0.9); await I.play(id); await said(pick(after)); };
    try {
      o.b.say(first ? T.hi : T.again); await I.grab(math, k.boat() ? () => k.boat() : null); await this.wait(0.2);
      if (first) {
        const i = await k.ui.story('🐙', html(T.hi), TRICKS.slice(0, 3).map((t) => ({ text: t[1] })), ''); await trick(i);
        await this.riddle(o, L, html, `One question, and my ${M.name.toLowerCase()} is yours!`); o.b.say(T.gift); await this.wait(0.8); await this.give(o); if (!(L.p.found ??= []).includes('magic:rainbow')) L.p.found.push('magic:rainbow'); L.save(); k.pay(5); k.title(`${M.icon} ${M.name}!`); await this.wait(1.4); await this.crown(o, L, html);
      }
      for (let n = 0; ; n++) {
        const i = await k.ui.story('🐙', html(n || first ? pick(['What shall we do now?', 'And now?', 'More? I have eight arms!']) : T.again), [...TRICKS.map((t) => ({ text: t[1] })), { text: `${M.icon} ${M.name}!` }, { text: '😂 A joke!' }, { text: '🧠 Ask me something!' }, { text: '👋 Bye!' }], '');
        if (i < 4) await trick(i); else if (i === 5) await said(pick(T.jokes)); else if (i === 6) { await this.riddle(o, L, html, 'Hmm, let me think. Here is one!'); k.pay(3); await said(pick(['Yes! So clever! Three coins for you!', 'Right! My head is big, but yours is smarter!'])); }
        else { if (i === 4) { await this.give(o); this.after = 'rainbow'; } o.b.say(i === 4 ? 'Take a rainbow along!' : pick(['Bye bye! Come back for more hugs!', 'See you, little friend! Eight waves for you!'])); await I.letGo(); break; }
      }
    } finally { void P; this.end(); }
  }
  private after: MagicId | null = null;
  /** all five giants met: the crown of the sea */
  private async crown(o: One, L: Learner, html: (t: string) => string) {
    if (this.friends !== MAGIC.length || L.p.found!.includes('sea:giants')) return; L.p.found!.push('sea:giants'); if (!L.p.owned.includes('sea-crown')) L.p.owned.push('sea-crown'); L.save(); this.k.pay(40); o.b.say('All five of us are your friends now! This crown is for you!'); await this.k.ui.story('👑', html('You know all five giants of the sea! +40 coins and the crown of the sea. It is in your closet.'), [{ text: 'Hooray!' }], '');
  }
  private async riddle(o: One, L: Learner, html: (t: string, big?: boolean) => string, intro: string) {
    const q = gateQuestion(L), t0 = performance.now(); o.b.say(`${intro} ${q.say}`); this.right = q.right; let tries = 0;
    for (;;) { const i = await this.k.ui.story(q.a.q.picture ?? o.icon, html(q.a.q.prompt || plainSounds(q.say, '🔊'), true), q.answers.map((a) => ({ text: a.pic ? `<span style="font-size:52px">${a.pic}</span>` : `<span style="font-size:34px">${a.label}</span>` })), ''); if (!tries++) L.answer(q.a, i === q.right, false, performance.now() - t0); if (i === q.right) break; o.b.say(pick(['Almost! Try another one!', 'Ooh, not that one. One more time!', 'Close! Have another look!'])); await this.wait(0.7); }
    this.right = -1; this.k.sp.burst(this.kid(), 50, undefined, 4, 0.14, -2);
  }
  private kid() { if (this.lifts) return this.ink.kid(); const b = this.k.boat(); return b ? b.clone().setY(b.y + 2) : this.k.player.position.clone().setY(this.k.player.position.y + 1); }
  /** a ball of light goes from the giant to the child */
  private async give(o: One) { this.from.copy(o.face).addScaledVector(this.a.set(Math.sin(o.look), 0, Math.cos(o.look)), 3); this.fly = 0; this.k.sp.burst(this.from, 60, RAIN, 5, 0.2, -1); await this.wait(1.7); this.fly = -1; this.orb.visible = false; this.k.sp.burst(this.kid(), 110, RAIN, 6.5, 0.17, -2); }
  private end() { const P = this.k.player; this.ink.stop(); const m = this.after; this.after = null; if (m) { this.k.magic.take(m); const M = MAGIC.find((q) => q.id === m)!; this.k.title(`${M.icon} ${M.name}!`); } this.talking = null; this.rest = 5; this.fly = -1; this.k.S.hold = null; this.orb.visible = false; this.bub.visible = false; this.right = -1; if (this.hold) { this.hold = null; P.carry = null; this.k.sp.burst(this.kid(), 30, [0xffffff, 0xc8f4ff, 0xffc4f0], 4, 0.13, -1); } }
  /** Esc: say goodbye at once */
  bail() { if (!this.talking) return; this.waits = []; this.after = null; this.end(); }
  /** the bubble carries the child to a place in front of the giant's face */
  private carry(dt: number): boolean {
    const h = this.hold, o = this.talking; if (!h || !o) return false; const P = this.k.player; h.t += dt; const u = ss(0, 1.5, h.t), f = this.a.set(Math.sin(o.look), 0, Math.cos(o.look)); h.to.copy(o.face).addScaledVector(f, o.gap); h.to.y += o.hi * 0.5 - 1.1 + Math.sin(this.t * 1.7) * 0.16; h.p.copy(h.from).lerp(h.to, u); h.p.y += Math.sin(u * PI) * 1.5 * (P.diving && o.id === 'star' ? 0 : 1);
    P.carry = { x: h.p.x, y: h.p.y, z: h.p.z, facing: Math.atan2(o.face.x - h.p.x, o.face.z - h.p.z) }; this.bub.position.set(h.p.x, h.p.y + 0.85, h.p.z); this.bub.scale.setScalar(Math.min(1, h.t * 4) * (1 + Math.sin(this.t * 2.6) * 0.03)); return true;
  }
  /** the camera: behind the child, a bit to the side, with the whole giant face in the picture */
  private film(): Film | null {
    const o = this.talking; if (!o) return null; const b = this.k.boat(), F = this.filmAt, f = V(Math.sin(o.look), 0, Math.cos(o.look)), card = 0.24, c = b ? b.clone().setY(b.y + 1.5) : this.hold ? this.hold.p.clone().setY(this.hold.p.y + 0.9) : this.kid(); if (b) { f.set(b.x - o.face.x, 0, b.z - o.face.z).normalize(); } const s = V(f.z, 0, -f.x);
    const eye = c.clone().addScaledVector(f, b ? 9 : 6.4 + o.r * 0.3).addScaledVector(s, b ? 5 : 3.6).setY(c.y + (b ? 3.2 : 0.9)), at = c.clone().lerp(o.face, 0.55); { const far = eye.distanceTo(at), v = at.clone().sub(eye).setY(0).normalize(); at.x -= v.z * far * card; at.z += v.x * far * card; } if (!this.camT) { F.eye.copy(eye); F.at.copy(at); this.camT = 1; } else { F.eye.lerp(eye, 0.09); F.at.lerp(at, 0.09); } F.fov = 52; return F;
  }

  update(dt: number, p: THREE.Vector3, on: boolean) {
    this.t += dt; this.rest -= dt; for (let i = this.waits.length - 1; i >= 0; i--) if (this.t >= this.waits[i].end) this.waits.splice(i, 1)[0].res(); if (!on && !this.talking) { this.group.visible = false; return; } this.group.visible = true;
    const low = tide.y < OCEAN_Y - 0.6; for (const o of this.beads) o.visible = !low;
    for (const o of this.all) { const pl = this.play[o.id]; if (pl) { o.g.visible = true; pl(dt, this.t); o.b.life(dt, this.t, this.kid()); continue; } const d = Math.hypot(o.at.x - p.x, o.at.z - p.z), show = d < 720 && !low; if (o.g.visible !== show) { o.g.visible = show; } if (!show) continue; o.update(dt, this.t, p, d); o.b.life(dt, this.t, this.talking === o || d < 40 ? this.kid() : null); }
    this.close = on && !low && !this.k.player.diving && this.all.some((o) => o.g.visible && o.id !== 'star' && Math.hypot(o.at.x - p.x, o.at.z - p.z) < 40);
    const w = this.all[0], tube = this.group.children.find((c) => (c as THREE.Mesh).isMesh); if (tube) tube.visible = w.g.visible;
    if (this.fly >= 0) { this.fly = Math.min(1, this.fly + dt / 1.6); const u = this.fly * this.fly * (3 - 2 * this.fly), to = this.kid(); this.orb.visible = true; this.orb.position.copy(this.from).lerp(to, u); this.orb.position.y += Math.sin(u * PI) * 2.6; this.orb.scale.setScalar(3 + Math.sin(this.t * 14) * 0.5); (this.orb.material as THREE.SpriteMaterial).color.setHSL((this.t * 0.6) % 1, 0.75, 0.75); this.k.sp.burst(this.orb.position, 5, RAIN, 1.4, 0.16, -0.6); }
  }
  /** the places for the big map */
  get places() { const N: Record<MagicId, string> = { wave: 'Giant sea serpent', bubble: 'Turtle island', rainbow: 'Giant octopus', garden: 'Giant jellyfish', star: 'Giant lantern fish' }; return this.all.map((o) => ({ name: N[o.id], icon: o.icon, p: o.at, r: o.id === 'bubble' ? 18 : 12, at: o.id === 'wave' ? V(120, 0, 700) : o.at.clone() })); }
  /** for the binoculars */
  sights(): [string, THREE.Vector3, number, string][] { return this.all.filter((o) => o.g.visible && o.id !== 'star').map((o) => [`giant-${o.id}`, o.face, o.r, o.name]); }
}
function orbTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,255,255,.85)'); g.addColorStop(0.5, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
