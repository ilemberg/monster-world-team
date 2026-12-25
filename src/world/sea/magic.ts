// The magic of the five giants of the sea. Once a giant has given it, it stays in the backpack ("My
// magic") and works everywhere outside, on land and in the water: F or △. Nothing hurts anybody.
//   wave: a big wave comes up under the child and carries it along; only on water, and turbo makes it faster
//   bubble: monsters close by float up in soap bubbles; hold the button and the child does too
//   rainbow: everybody close by turns all colours and paint splashes over the ground
//   garden: giant flowers and bouncy mushrooms grow up all round
//   star: five stars fall from the sky; catch them all and there are fireworks
import * as THREE from 'three';
import { Kit } from '../kit';
import { shine } from '../park/ride';
import { Fireworks } from '../../fx/fireworks';
import { Skin, L, PI, TAU } from '../zoo/rig';
import { RAIN } from './bodies';
import { monsterVoice, say } from '../../audio/voice';
import { HOW } from '../../ui/hud';
import type { Player } from '../../actors/player';
import type { FollowCam } from '../../engine/camera';
import type { Walker } from '../../actors/crowd';
import type { Learner } from '../../learn/engine';
import type { LearnUi } from '../../ui/learnUi';
import type { Sparkles } from '../../fx/sparkles';
import type { Particles } from '../../fx/particles';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0], rand = (a: number, b: number) => a + Math.random() * (b - a), cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export type MagicId = 'wave' | 'bubble' | 'rainbow' | 'garden' | 'star';
export const MAGIC: { id: MagicId; name: string; icon: string; from: string; how: [string, string] }[] = [
  { id: 'wave', name: 'Wave magic', icon: '🌊', from: 'Wavy', how: ['On the water: press F to ride a BIG WAVE, hold Shift for TURBO', 'On the water: press △ to ride a BIG WAVE, hold R2 for TURBO'] },
  { id: 'bubble', name: 'Bubble magic', icon: '🫧', from: 'Grandma Shell', how: ['Press F for BUBBLES, hold it to fly in one', 'Press △ for BUBBLES, hold it to fly in one'] },
  { id: 'rainbow', name: 'Rainbow magic', icon: '🌈', from: 'Inky', how: ['Press F to paint everybody', 'Press △ to paint everybody'] },
  { id: 'garden', name: 'Garden magic', icon: '🌷', from: 'Jilly', how: ['Press F to grow GIANT FLOWERS', 'Press △ to grow GIANT FLOWERS'] },
  { id: 'star', name: 'Star magic', icon: '🌟', from: 'Lumo', how: ['Press F for falling stars, then catch them', 'Press △ for falling stars, then catch them'] },
];
for (const m of MAGIC) HOW[`magic-${m.id}`] = m.how;
export interface MagicTools { player: Player; cam: FollowCam; ui: LearnUi; sp: Sparkles; fx: Particles; learner: () => Learner | null; crowd: Walker[]; /** the first solid thing below */ below: (x: number, y: number, z: number) => number; /** the sea or the river here, or null */ water: (x: number, z: number) => number | null; /** puts a toy away */ clear: () => void; /** off the skateboard, the bike and so on */ stopRides: () => void }
const PETAL = [0xff4f6d, 0xffb02e, 0xffe04a, 0xff8ad0, 0xa46bff, 0x4fb4ff, 0xffffff, 0xff7a3a];
const PLANTS = 96, SPLATS = 54, NBUB = 8, STARS = 5, GROW = 17;

/** the wave: how high it gets out at sea (meters) and how long it runs (seconds) */
const HIGH = 48, LONG = 15;
export class SeaMagic {
  readonly group = new THREE.Group(); on: MagicId | null = null; /** something of it is going on */ busy = false;
  private t = 0; private cool = 0; private was = false; private held = 0; private talk = 0; private mine = false; private a = V(); private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = V(); private col = new THREE.Color();
  private wave: { t: number; yaw: number; slow: number; dry: number; fast: number; h: number; end: number } | null = null; /** how high the wave carries the child just now, in meters (0 = no wave) */ get height() { return this.wave?.h ?? 0; } private waveM: THREE.Mesh; private foam = 0;
  private bubs: { w: Walker | null; t: number; p: THREE.Vector3; r: number }[] = []; private bubM: THREE.InstancedMesh; private mineBub: { t: number; y: number } | null = null;
  private painted = new Map<Walker, { t: number; m: { m: THREE.MeshStandardMaterial; e: number; i: number }[] }>(); private splats: { p: THREE.Vector3; r: number; t: number; a: number; c: number }[] = []; private splatM: THREE.InstancedMesh; private ringT = -1; private ringAt = V();
  private plants: { k: number; p: THREE.Vector3; t: number; s: number; a: number; wait: number; seen: number; c: number }[] = []; private plantM: THREE.InstancedMesh[] = [];
  private stars: { p: THREE.Vector3; to: THREE.Vector3; t: number; on: boolean }[] = []; private starM: THREE.InstancedMesh; private got = 0; private works: Fireworks;
  constructor(private scene: THREE.Scene, private k: MagicTools) {
    const G = this.group; G.name = 'seaMagic'; scene.add(G); this.works = new Fireworks(G);
    this.waveM = new THREE.Mesh(waveGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, transparent: true, opacity: 0.88, side: THREE.DoubleSide, emissive: 0x2a9fd8, emissiveIntensity: 0.22 })); this.waveM.visible = false; this.waveM.renderOrder = 3; G.add(this.waveM);
    const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, tint = false) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; if (tint) for (let i = 0; i < n; i++) o.setColorAt(i, this.col.set(0xffffff)); o.count = 0; G.add(o); return o; };
    this.bubM = inst(new THREE.SphereGeometry(1, 26, 18), new THREE.MeshPhysicalMaterial({ color: 0xe0faff, transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0, iridescence: 1, iridescenceIOR: 1.4, depthWrite: false, emissive: 0x7ad8e8, emissiveIntensity: 0.14 }), NBUB + 1); this.bubM.renderOrder = 6;
    this.splatM = inst(splatGeo(), new THREE.MeshStandardMaterial({ roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), SPLATS, true); this.splatM.receiveShadow = true;
    for (const g of [tulip(), daisy(), shroom()]) { const o = inst(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), PLANTS, true); shine(o, 0.95); o.castShadow = o.receiveShadow = true; this.plantM.push(o); }
    this.starM = inst(starGeo(), new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.3, emissive: 0xffb400, emissiveIntensity: 0.9 }), STARS);
    for (let i = 0; i < NBUB; i++) this.bubs.push({ w: null, t: 0, p: V(), r: 1 });
    G.traverse((o) => { o.userData.noCollide = true; o.userData.noHide = true; });
  }
  get own(): MagicId[] { const f = this.k.learner()?.p.found ?? []; return MAGIC.filter((m) => f.includes('magic:' + m.id)).map((m) => m.id); }
  get how() { return this.on ? `magic-${this.on}` : null; }
  take(id: MagicId | null) { if (id === this.on) return; this.calm(); this.on = id; if (id) { this.k.clear(); const p = this.k.player.position; this.k.sp.burst(this.a.set(p.x, p.y + 1.1, p.z), 40, RAIN, 3.6, 0.13, -2); } }
  /** from the backpack */
  async choose() {
    const own = this.own, now = this.on, i = await this.k.ui.story('✨', '<p style="font-size:30px;font-weight:700;margin:6px 0">Which magic do you want?</p>', [...own.map((id) => { const m = MAGIC.find((q) => q.id === id)!; return { text: `${m.icon} ${m.name}` }; }), { text: now ? '🎒 No magic now' : 'Never mind' }], 'Which magic do you want?');
    this.take(own[i] ?? null);
  }
  /** everything that has to do with the child stops; flowers, paint and bubbles finish by themselves */
  private calm() { const P = this.k.player; if (this.mine) { P.power = null; P.floatV = null; this.mine = false; } if (P.arms === this.surf) P.arms = null; this.wave = null; this.waveM.visible = false; this.mineBub = null; this.was = false; this.held = 0; }
  private surf = (kid: { arms: THREE.Object3D[]; elbows: THREE.Object3D[] }) => { const up = !!this.mineBub; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; kid.arms[i].rotation.set(up ? -0.3 : Math.sin(this.t * 4 + i * 2) * 0.16, 0, s * (up ? 1.9 : 1.42 + Math.sin(this.t * 5 + i) * 0.12)); kid.elbows[i].rotation.set(0, 0, 0); } };
  private line(w: Walker | null, l: string[]) { if (this.talk > 0) return; this.talk = 4; say(pick(l), monsterVoice(w?.m.seed ?? 4, w?.m.size ?? 1)); }
  private near(p: THREE.Vector3, r: number, f: (w: Walker, d: number) => void) { for (const w of this.k.crowd) { if (w.duel) continue; const d = Math.hypot(w.pos.x - p.x, w.pos.z - p.z); if (d < r && Math.abs(w.pos.y - p.y) < 7) f(w, d); } }
  private silly(w: Walker, kind: 'dance' | 'bounce' | 'flop' | 'wobble', dur: number) { if (!w.silly || w.silly.kind !== kind) w.silly = { kind, t: 0, dur }; }
  /** the ground, or the top of the water */
  private floor(x: number, y: number, z: number) { const g = this.k.below(x, y, z), w = this.k.water(x, z); return w != null ? Math.max(g, w) : g; }

  /** `out`: on foot or swimming with free hands. `fire`: F or △ held. */
  update(dt: number, out: boolean, fire: boolean, turn: number, turbo = false) {
    this.t += dt; this.cool -= dt; this.talk -= dt; this.bubbles(dt); this.paint(dt); this.grow(dt); this.fall(dt); this.works.update(dt, this.works_ > 0); this.works_ -= dt;
    const id = this.on, P = this.k.player, live = !!id && out && !P.carry && !P.seat; if (!live) { if (this.mine || this.wave) this.calm(); this.busy = false; return; }
    const press = fire && !this.was; this.was = fire; this.held = fire ? this.held + dt : 0; if (press && !this.wave && this.cool <= 0) this.cast(id!);
    if (this.wave) this.ride(dt, press && this.wave.t > 1, turn, turbo); if (id === 'bubble') this.float(dt, fire); this.busy = !!this.wave || !!this.mineBub;
  }
  private cast(id: MagicId) {
    const P = this.k.player, p = P.position, S = this.k.sp; if (id === 'wave' && !this.wet(p)) { this.cool = 0.8; this.k.ui.toast('🌊 A wave needs WATER! Go into the sea or the river.', 3); return; }
    P.act = { throwArm: 0.35, emo: 'laugh' }; const act = P.act; setTimeout(() => { if (P.act === act) P.act = null; }, 550);
    if (id === 'wave') { this.k.stopRides(); this.wave = { t: 0, yaw: P.facing, slow: 0, dry: 0, fast: 0, h: 0, end: 0 }; this.cool = 0.4; this.mine = true; this.k.cam.kick(0.04, 0.3); if (P.vel.y < 6) P.bounce(6.5); if (this.talk <= 0) { this.talk = 6; say(pick(["Surf's up!", 'Here comes the big one!', 'Whoosh! Wheee!']), { pitch: 1.4, rate: 1.05 }); } }
    if (id === 'bubble') { this.cool = 0.5; let n = 0; this.near(p, 15, (w) => { if (this.bubs.some((b) => b.w === w)) return; const b = this.bubs.find((q) => !q.w); if (!b) return; b.w = w; b.t = -0.12 * n++; b.p.set(w.pos.x, w.pos.y, w.pos.z); if (n === 1) this.line(w, ['I am flying! Hee hee!', 'Whoa! Where is the floor?', 'I am a balloon!', 'Look at me! Up, up, up!']); }); S.burst(this.a.set(p.x, p.y + 1.2, p.z), 40, [0xd9f6ff, 0xffffff, 0xffc4f0], 4, 0.14, 1.4); }
    if (id === 'rainbow') { this.cool = 1.6; this.ringT = 0; this.ringAt.copy(p); S.burst(this.a.set(p.x, p.y + 1, p.z), 90, RAIN, 8, 0.18, -5); this.k.cam.kick(0.04, 0.2); }
    if (id === 'garden') { this.cool = 2.2; for (const q of this.plants) if (q.t < GROW - 1) q.t = GROW - 1; let n = 0; for (let i = 0; i < 62 && this.plants.length < PLANTS * 2; i++) { const a = i * 2.39996, r = 2.1 + Math.sqrt(i) * 1.45, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, y = this.floor(x, p.y + 2.2, z); if (y > p.y + 1.6 || y < p.y - 3.5) continue; const kind = i % 9 === 4 ? 2 : i % 2; this.plants.push({ k: kind, p: V(x, y, z), t: 0, s: kind === 2 ? rand(0.9, 1.3) : rand(0.75, 1.5), a: a * 3, wait: r * 0.07, seen: 1, c: (i * 5 + (i >> 2)) % PETAL.length }); n++; } this.near(p, 14, (w) => { this.silly(w, 'dance', 4); this.line(w, ['Flowers! Flowers everywhere!', 'It smells like bubble gum!', 'So pretty! Achoo!', 'I want to live here!']); }); void n; S.burst(this.a.set(p.x, p.y + 0.6, p.z), 50, [0x9bff7a, 0xffe04a, 0xff9ad0], 5, 0.13, -1); }
    if (id === 'star') { this.cool = 3; this.got = 0; this.stars.length = 0; const a0 = P.facing; for (let i = 0; i < STARS; i++) { const a = a0 + (i - 2) * 0.62 + rand(-0.15, 0.15), r = 5 + (i % 2) * 3.5; let x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, y = this.floor(x, p.y + 2.5, z); if (y > p.y + 1.8 || y < p.y - 3) { x = p.x + Math.sin(a) * 2.5; z = p.z + Math.cos(a) * 2.5; y = p.y; } this.stars.push({ p: V(x + rand(12, 22), y + 46 + i * 9, z + rand(-14, 14)), to: V(x, y + 1.15, z), t: 0, on: true }); } if (this.talk <= 0) { this.talk = 4; say(pick(['Make a wish!', 'Look up! Falling stars!', 'Catch the stars!']), { pitch: 1.3, rate: 1 }); } }
  }

  // ---------- the wave ----------
  /** in the water or right over it (not up on a pier or a bridge) */
  private wet(p: THREE.Vector3) { const w = this.k.water(p.x, p.z); return w != null && p.y < w + 1.2 && this.k.below(p.x, p.y + 1.2, p.z) < w - 0.1; }
  /** no open water here: sand, an island, a pier */
  private land(x: number, z: number) { const w = this.k.water(x, z); return w == null || this.k.below(x, w + 5, z) > w - 0.1; }
  private ride(dt: number, stop: boolean, turn: number, turbo: boolean) {
    const w = this.wave!, P = this.k.player, p = P.position; w.t += dt; w.yaw -= turn * dt * (w.h > 12 ? 1.5 : 2.1); const sea = this.k.water(p.x, p.z), g = sea ?? this.floor(p.x, p.y + 1.2, p.z);
    if (stop && !w.end) w.end = w.t; w.fast += ((turbo ? 1 : 0) - w.fast) * Math.min(1, dt * 5); if (turbo && w.t > 5 && !w.end && w.t < LONG) w.t -= dt * 0.7; if (w.t > LONG && !w.end) w.end = w.t; // the turbo keeps it going
    // a mountain of water out at sea; it sinks by itself before the beach, a pier or an island, and in the river it stays small
    const sx = Math.sin(w.yaw), sz = Math.cos(w.yaw), dry = (f: number, r: number) => this.land(p.x + sx * f + sz * r, p.z + sz * f - sx * r); let top = w.end ? 0 : HIGH; for (let d = 6; d < 76; d += 5) if (dry(d, 0)) { top = Math.min(top, d * 0.45); break; } for (let d = 7; d < 40; d += 6) if (dry(0, d) || dry(0, -d)) { top = Math.min(top, 1 + d * 0.5); break; }
    w.h += Math.max(-34 * dt, Math.min(17 * dt, (Math.max(w.end ? 0 : 2.35, top) - w.h) * Math.min(1, dt * (top < w.h ? 3.2 : 1.6)))); const high = w.h + Math.sin(w.t * 3.4) * 0.12 * Math.min(1, w.h), up = Math.min(1, w.t / 0.5);
    const v = Math.hypot(P.vel.x, P.vel.z); w.slow = w.t > 0.8 && v < 4 ? w.slow + dt : 0; w.dry = !this.land(p.x, p.z) ? 0 : w.h < 3.5 ? w.dry + dt : 0; if (w.h >= 3.5 && !w.end && this.land(p.x, p.z)) w.end = w.t; // high over a pier: it sinks behind it first
    if ((w.end && w.h < 0.7) || w.slow > 0.35 || w.dry > 0.12) { this.k.fx.splash(V(p.x, g + 0.4, p.z), g + 0.1, 1.2); this.k.sp.burst(this.a.set(p.x, g + 1.4, p.z), 60, [0xffffff, 0x9fe4ff, 0x4fc0f0], 6, 0.15, -8); this.k.cam.kick(0.05, 0.25); this.calm(); this.cool = 0.7; this.was = true; P.bounce(4); return; }
    this.mine = true; P.arms = this.surf; P.power = { speed: 1, jump: 0, more: 0, size: 1, fly: 1 }; P.floatV = cl((g + high - p.y) * 7, -36, 24); const s = (17 + 15 * w.fast + Math.min(6, w.h * 0.15)) * up, k = Math.min(1, dt * 10); P.vel.x += (sx * s - P.vel.x) * k; P.vel.z += (sz * s - P.vel.z) * k; P.facing = w.yaw;
    const M = this.waveM, tall = Math.max(0, p.y - g), wide = 1 + tall * 0.06, deep = (0.6 + up * 0.4) * (1 + tall * 0.05), hi = Math.min(1, Math.max(0, tall - 3) / 6), back = 2 * deep * hi; /* a tall one carries the child on the very top, so no water stands in the view */ M.visible = true; M.position.set(p.x - sx * back, g - 0.1, p.z - sz * back); M.rotation.set(0, w.yaw, turn * 0.05); M.scale.set(wide, Math.max(0.03, (tall + 0.05) / (2.35 + 0.65 * hi)), deep);
    if (w.fast > 0.3 && Math.random() < dt * 40) this.k.sp.burst(V(p.x - Math.sin(w.yaw) * 1.2, p.y + 0.3, p.z - Math.cos(w.yaw) * 1.2), 3, [0xff8a3c, 0xffc928, 0xffffff], 1.6, 0.13, 0);
    this.foam -= dt; if (this.foam <= 0) { this.foam = 0.05; const q = rand(-4.2, 4.2) * wide, h = tall * (1 - (q / 5.4 / wide) ** 2); this.k.sp.burst(V(p.x + Math.sin(w.yaw) * 1.8 + Math.cos(w.yaw) * q, g + h + 0.5, p.z + Math.cos(w.yaw) * 1.8 - Math.sin(w.yaw) * q), 4, [0xffffff, 0xd8f4ff, 0x9fe4ff], 2.6, 0.13, -7); if (Math.random() < 0.3) this.k.fx.splash(V(p.x - Math.sin(w.yaw) * 3 + Math.cos(w.yaw) * q, g + 0.05, p.z - Math.cos(w.yaw) * 3 - Math.sin(w.yaw) * q), g + 0.05, 0.4); }
    if (w.h < 8) this.near(p, 4.6, (o) => { if (o.silly?.kind === 'bounce') return; this.silly(o, 'bounce', 2); o.lift = 2.6; this.line(o, ['Whoa! A big wave!', 'Splash! Again, again!', 'I am all wet! Ha ha!', 'Take me with you!']); });
  }

  // ---------- the bubbles ----------
  private float(dt: number, fire: boolean) {
    const P = this.k.player, p = P.position, b = this.mineBub; if (!b) { if (fire && this.held > 0.4) { this.k.stopRides(); this.mineBub = { t: 0, y: p.y }; this.mine = true; P.bounce(P.swimming ? 9 : 5); } else if (this.mine && P.floatV != null) { if (P.grounded || P.swimming) { P.floatV = null; P.power = null; this.mine = false; } } return; }
    b.t += dt; const top = this.floor(p.x, p.y + 0.5, p.z) + 9; P.arms = this.surf; P.power = { speed: 1.25, jump: 0, more: 0, size: 1, fly: 1 }; P.floatV = b.t < 9 ? cl((Math.max(b.y + 2, top) - p.y) * 1.5, -2, 4.2) + Math.sin(this.t * 2) * 0.35 : -3;
    if (!fire || b.t > 9.5) { this.k.sp.burst(this.a.set(p.x, p.y + 0.9, p.z), 40, [0xd9f6ff, 0xffffff, 0xffc4f0], 4, 0.13, -1); this.mineBub = null; P.arms = null; P.floatV = -2.6; this.cool = 0.4; }
  }
  private bubbles(dt: number) {
    let n = 0; for (const b of this.bubs) { const w = b.w; if (!w) continue; b.t += dt; if (b.t < 0) continue; if (w.duel || b.t > 6.4) { this.k.sp.burst(V(w.pos.x, w.m.g.position.y + 1, w.pos.z), 26, [0xd9f6ff, 0xffffff, 0xffc4f0], 4, 0.12, -1); b.w = null; continue; } const u = Math.min(1, b.t / 1.8), h = (w.m.top ?? 1.6) * 0.5; w.lift = 4.4 * u * u * (3 - 2 * u) + Math.sin(b.t * 2.2) * 0.3 * u + 0.05; this.silly(w, 'dance', 6); b.r += (h * 1.55 + 0.25 - b.r) * Math.min(1, dt * 6); if (b.t < 0.1) b.r = 0.2; b.p.set(w.m.g.position.x, w.m.g.position.y + h, w.m.g.position.z); const q = b.r * (1 + Math.sin(this.t * 3 + n) * 0.03); this.bubM.setMatrixAt(n++, this.m4.compose(b.p, this.q.identity(), this.s.set(q, q * (2 - q / b.r), q))); }
    if (this.mineBub) { const P = this.k.player.mesh.position, r = 1.45 * Math.min(1, this.mineBub.t * 3 + 0.2) * (1 + Math.sin(this.t * 3) * 0.03); this.bubM.setMatrixAt(n++, this.m4.compose(this.a.set(P.x, P.y + 0.85, P.z), this.q.identity(), this.s.setScalar(r))); }
    this.bubM.count = n; if (n) this.bubM.instanceMatrix.needsUpdate = true;
  }

  // ---------- the paint ----------
  private paint(dt: number) {
    if (this.ringT >= 0) { const r0 = this.ringT * 22, r1 = (this.ringT += dt) * 22, p = this.ringAt; this.near(p, 16, (w, d) => { if (d >= r0 - 0.4 && d < r1 + 0.4) { this.dye(w); this.silly(w, 'dance', 4); this.line(w, ['I am a rainbow!', 'Look at my colors!', 'Was I purple before?', 'Paint me again! Hee hee!']); } });
      for (let i = 0; i < 3 && r1 > 1.4; i++) { const a = rand(0, TAU), r = rand(r0, r1), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, y = this.k.below(x, p.y + 2, z), w = this.k.water(x, z); if (w != null && w > y || y > p.y + 1.5 || y < p.y - 2.5) continue; if (this.splats.length >= SPLATS) this.splats.shift(); this.splats.push({ p: V(x, y + 0.03, z), r: rand(0.6, 1.5), t: 0, a: rand(0, TAU), c: pick(RAIN) }); this.k.sp.burst(V(x, y + 0.2, z), 6, [this.splats[this.splats.length - 1].c], 3, 0.13, -8); }
      if (r1 > 16) this.ringT = -1; }
    for (const [w, d] of this.painted) { d.t += dt; if (d.t > 22 || w.duel) { for (const q of d.m) { q.m.emissive.setHex(q.e); q.m.emissiveIntensity = q.i; } this.painted.delete(w); continue; } const k = Math.min(1, d.t * 4) * Math.min(1, 22 - d.t); d.m.forEach((q, i) => { q.m.emissive.setHSL((this.t * 0.22 + i * 0.13) % 1, 1, 0.5); q.m.emissiveIntensity = 0.62 * k; }); }
    let n = 0; for (const s of this.splats) { s.t += dt; const u = Math.min(1, s.t * 7) * cl((15 - s.t) / 2, 0, 1); if (u <= 0) continue; this.splatM.setColorAt(n, this.col.set(s.c)); this.splatM.setMatrixAt(n++, this.m4.compose(s.p, this.q.setFromEuler(this.e.set(0, s.a, 0)), this.s.setScalar(s.r * u))); } if (this.splats.length && this.splats[0].t > 15) this.splats.shift();
    this.splatM.count = n; if (n) { this.splatM.instanceMatrix.needsUpdate = true; this.splatM.instanceColor!.needsUpdate = true; }
  }
  private dye(w: Walker) {
    const old = this.painted.get(w); if (old) { old.t = Math.min(old.t, 0.3); return; } const seen = new Set<THREE.Material>(), m: { m: THREE.MeshStandardMaterial; e: number; i: number }[] = [];
    (w.m.g as THREE.Object3D).traverse((o) => { const q = (o as THREE.Mesh).material as THREE.MeshStandardMaterial; if (!q || Array.isArray(q) || !q.isMeshStandardMaterial || seen.has(q)) return; seen.add(q); const l = q.color.r + q.color.g + q.color.b; if (!q.map && (l > 2.55 || l < 0.35)) return; m.push({ m: q, e: q.emissive.getHex(), i: q.emissiveIntensity }); }); this.painted.set(w, { t: 0, m });
  }

  // ---------- the garden ----------
  /** 0 when something at `q` stands between the camera and the child */
  private inWay(q: THREE.Vector3, r: number) { const c = this.k.cam.camera.position, m = this.k.player.position, dx = m.x - c.x, dz = m.z - c.z, l = dx * dx + dz * dz, u = cl(((q.x - c.x) * dx + (q.z - c.z) * dz) / (l || 1), -0.3, 0.86); return cl((Math.hypot(q.x - c.x - dx * u, q.z - c.z - dz * u) - r) / 0.9, 0, 1); }
  private grow(dt: number) {
    if (!this.plants.length) { for (const m of this.plantM) m.count = 0; return; } const n = [0, 0, 0], P = this.k.player, me = P.position;
    for (let i = this.plants.length - 1; i >= 0; i--) { const q = this.plants[i]; q.wait -= dt; if (q.wait > 0) continue; q.t += dt; if (q.t > GROW + 0.8) { this.plants.splice(i, 1); continue; } const u = Math.min(1, q.t * 1.5), back = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2, k = q.t > GROW ? 1 - (q.t - GROW) / 0.8 : back; if (n[q.k] >= PLANTS) continue;
      q.seen += (this.inWay(q.p, 0.75 * q.s + 0.35) - q.seen) * Math.min(1, dt * 7); const M = this.plantM[q.k], j = n[q.k]++; M.setColorAt(j, this.col.set(PETAL[q.c])); M.setMatrixAt(j, this.m4.compose(q.p, this.q.setFromEuler(this.e.set(Math.sin(this.t * 1.4 + q.a) * 0.07, q.a, Math.cos(this.t * 1.2 + q.a) * 0.07)), this.s.setScalar(Math.max(0.001, q.s * k * (0.12 + 0.88 * q.seen)))));
      if (q.k === 2 && P.vel.y < -1 && !P.swimming && Math.hypot(me.x - q.p.x, me.z - q.p.z) < 1.15 * q.s && me.y - q.p.y < 1.3 * q.s && me.y - q.p.y > -0.2 && k > 0.8) { P.bounce(13.5); this.k.sp.burst(q.p.clone().setY(q.p.y + 1.2), 20, [0xffffff, 0xff8ad0], 4, 0.12, -3); if (this.talk <= 0) { this.talk = 3; say(pick(['Boing!', 'Boiing!']), { pitch: 1.5, rate: 1 }); } } }
    this.plantM.forEach((M, i) => { M.count = n[i]; if (n[i]) { M.instanceMatrix.needsUpdate = true; M.instanceColor!.needsUpdate = true; } });
  }

  // ---------- the stars ----------
  private works_ = 0;
  private fall(dt: number) {
    const me = this.k.player.mesh.position; let n = 0;
    this.stars.forEach((s, i) => { if (!s.on) return; s.t += dt; const fly = s.t - i * 0.22; if (fly < 0) return; const u = Math.min(1, fly / 1.1); if (u < 1) { const q = this.a.copy(s.p).lerp(s.to, u); this.k.sp.burst(q, 3, [0xffe04a, 0xffffff, 0xffb347], 0.8, 0.16, 0.4); this.put(n++, q, fly * 9, 0.9); if (fly + dt >= 1.1) { this.k.sp.burst(s.to, 36, [0xffe04a, 0xffffff, 0xffb347], 5, 0.14, -5); this.k.cam.kick(0.02, 0.12); this.near(s.to, 6, (w) => { this.silly(w, 'bounce', 1.6); this.line(w, ['A star! A real star!', 'It fell right here!', 'Make a wish!', 'Ooooh! Shiny!']); }); } return; }
      if (s.t > 24) { s.on = false; this.k.sp.burst(s.to, 20, [0xffe04a, 0xffffff], 3, 0.1, 1); return; } this.put(n++, this.a.copy(s.to).setY(s.to.y + Math.sin(this.t * 2 + i) * 0.16), this.t * 1.8 + i, 0.7);
      if (Math.hypot(me.x - s.to.x, me.z - s.to.z) < 1.7 && Math.abs(me.y + 0.8 - s.to.y) < 2.6) { s.on = false; this.got++; this.k.sp.burst(s.to, 50, [0xffe04a, 0xffffff, 0xffb347], 5, 0.15, -2); say(['One!', 'Two!', 'Three!', 'Four!', 'Five! Hooray!'][this.got - 1], { pitch: 1.2 + this.got * 0.1, rate: 1.1 }); if (this.got === STARS) { this.works_ = 8; for (let j = 0; j < 5; j++) setTimeout(() => this.works.launch(V(me.x + Math.sin(this.k.player.facing) * 30 + rand(-22, 22), me.y, me.z + Math.cos(this.k.player.facing) * 30 + rand(-22, 22)), rand(24, 36), j % 4), j * 420); this.k.player.act = { cheer: 1, emo: 'laugh' }; const a = this.k.player.act; setTimeout(() => { if (this.k.player.act === a) this.k.player.act = null; }, 1600); } } });
    this.starM.count = n; if (n) this.starM.instanceMatrix.needsUpdate = true;
  }
  private put(i: number, p: THREE.Vector3, a: number, s: number) { this.starM.setMatrixAt(i, this.m4.compose(p, this.q.setFromEuler(this.e.set(0, a, 0)), this.s.setScalar(s))); }
}

// ---------- shapes ----------
/** the wave: 11 m wide, the child stands behind the crest (middle), front to +z; high in the middle, flat at the ends */
function waveGeo() {
  const prof = [[-6.4, 0], [-4.6, 0.55], [-2.8, 1.3], [-1.2, 2.0], [0, 2.35], [1.1, 2.75], [2.0, 3.0], [2.8, 2.85], [3.2, 2.3], [2.75, 1.85], [2.2, 1.5], [1.95, 1.0], [2.2, 0.5], [3.1, 0]], N = 26, pos: number[] = [], col: number[] = [], I: number[] = [], c = new THREE.Color(), d = new THREE.Color(), S = prof.length;
  for (let i = 0; i <= N; i++) { const x = ((i / N) * 2 - 1) * 5.6, h = Math.max(0.02, 1 - (x / 5.7) ** 2) ** 0.8; prof.forEach(([z, y], j) => { pos.push(x, y * h, z * (0.55 + h * 0.45) + Math.sin(x * 2.3) * 0.1 - (1 - h) * 1.6); c.set(0x1f9be0).lerp(d.set(0x8fe8ff), y / 3); if (j >= 6 && j <= 9 || y === 0) c.lerp(d.set(0xffffff), 0.8); col.push(c.r, c.g, c.b); if (i < N && j < S - 1) { const a = i * S + j, b = a + S; I.push(a, a + 1, b, b, a + 1, b + 1); } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function splatGeo() { const s = new THREE.Shape(), n = 44; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, r = 0.62 + 0.38 * Math.max(0, Math.sin(a * 6 + Math.sin(a * 2) * 1.4)) ** 2; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); } return new THREE.ShapeGeometry(s).rotateX(-L); }
const paintTo = (g: THREE.BufferGeometry) => g;
/** white parts take the plant's own colour */
function tulip() { const k = new Skin(); k.tube([[0, 0, 0], [0.12, 1.0, 0.05], [0, 2.1, 0]], 0.09, 0.07, 0x3fae4a, 12, 7); for (const s of [-1, 1]) k.s(0.5, 0x57c45a, s * 0.36, 0.75, 0, { sx: 0.28, sy: 1.3, sz: 0.6, rz: s * -0.5 }, 12); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.s(0.42, 0xffffff, Math.cos(a) * 0.26, 2.42, Math.sin(a) * 0.26, { sx: 0.7, sy: 1.35, sz: 0.7 }, 12); } k.s(0.16, 0xffe04a, 0, 2.95, 0, {}, 8); return paintTo(k.geo()); }
function daisy() { const k = new Skin(); k.tube([[0, 0, 0], [-0.14, 0.9, 0.05], [0, 1.8, 0.1]], 0.08, 0.06, 0x3fae4a, 12, 7).s(0.42, 0x57c45a, 0.34, 0.6, 0, { sx: 1.2, sy: 0.25, sz: 0.6, rz: 0.5 }, 12); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.s(0.36, 0xffffff, Math.cos(a) * 0.62, 1.95 + Math.sin(a) * 0.4, 0.2 + Math.sin(a) * -0.45, { sx: 1.1, sy: 0.5, sz: 0.5, rz: a * 0.7 }, 10); } k.s(0.36, 0xffc93a, 0, 1.98, 0.28, { sz: 0.6 }, 14); return k.geo(); }
function shroom() { const k = new Skin(); k.cyl(0.3, 0.42, 0.95, 0xfff2dc, 0, 0.47, 0, {}, 16).add(new THREE.SphereGeometry(1.15, 26, 12, 0, TAU, 0, L), 0xffffff, 0, 0.75, 0, { sy: 0.68 }).cyl(1.13, 0.5, 0.18, 0xffe6cf, 0, 0.7, 0, {}, 24); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.42 + (i % 3) * 0.22 : 0; k.s(0.17, 0xfff8e8, Math.cos(a) * r, 0.75 + 0.78 * Math.sqrt(Math.max(0, 1 - (r / 1.15) ** 2)) - 0.03, Math.sin(a) * r, { sy: 0.4 }, 10); } return k.geo(); }
function starGeo() { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU, r = i % 2 ? 0.42 : 0.95; if (i) s.lineTo(Math.sin(a) * r, Math.cos(a) * r); else s.moveTo(0, r); } return new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.1, bevelSegments: 3 }).translate(0, 0, -0.11); }
void PI; void Kit;
