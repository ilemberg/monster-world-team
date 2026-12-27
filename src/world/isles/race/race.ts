// The races of Race Island. Every car runs along the track's middle line (plan.ts): how far it is, how
// far to the side, and how high over the road. So nobody can get lost or fall off, on the loop and
// upside down too; the child steers, picks turbo bolts up, dodges things, and drives through the door
// with the right answer. Two laps: Logan and Caleb against each other and four monsters (races/rally.ts), each
// in their own browser. Whoever comes alone races five monsters, or drives about for fun as long as they like.
import * as THREE from 'three';
import { Kit } from '../../kit';
import type { IsleTools } from '../robotIsle';
import type { Riders } from '../../park/ride';
import type { CarParts } from '../../carModel';
import { place, RaceUi } from '../../../ui/raceUi';
import { say } from '../../../audio/voice';
import { bigText } from '../../../fx/rocket';
import { AT, at, bedAt, frame, HALF, LAP, S as LEFT, START, T, wrap, zoneAt, type Zone } from './plan';
import { DOORS, PADS } from './road';
import { arches, Gates, gateQuestion, type GateQ } from './gates';
import { RACERS } from './raceCars';
import type { RaceIsle } from './raceIsle';
import { follow, LIGHTS, type Rally } from '../../races/rally';
import type { Invite } from '../../../net/invite';
import type { Place } from '../../../ui/map';
import type { Friends, Mate } from '../../../net/friends';

export interface RaceTools extends IsleTools { fade: (swap: () => void) => Promise<void>; stop: () => void; /** a race car was won */ onWin: (id: string) => void }
/** A race that belongs to a mission: one round, its own signs over the road, its own drivers. At the very end the others run out of battery, so the child always gets there first. */
export interface RaceStory { /** the metres where a sign stands */ doors: number[]; ask(n: number): { prompt: string; picture?: string; answers: GateQ['answers']; right: number; say: string; /** so long is there to read it */ secs: number }; answered(n: number, ok: boolean): void; /** the other cars, every frame: draw who drives them */ riders(l: { i: number; p: THREE.Vector3; q: THREE.Quaternion; boost: boolean; spin: number }[]): void; low(): void; /** the place, or 0 when the child got out */ over(place: number): void }
type Open = Omit<GateQ, 'a'> & { a?: GateQ['a']; secs?: number };
export interface RaceHands { x: number; y: number; turbo: boolean; lookX: number; lookY: number; zoom: number; act: boolean }
interface Runner { /** the browser of the child who drives it, or `c<number>` for a monster */ id: string; bot: boolean; /** how slow it is before a question gate, 1 = not at all */ slow: number; i: number; g: THREE.Group; me: boolean; s: number; x: number; v: number; vx: number; h: number; vy: number; fly: boolean; boost: number; spin: number; goo: number; lane: number; laneT: number; skill: number; yaw: number; pitch: number; roll: number; squash: number; turn: number; roller: number; nextBoost: number; flame: THREE.Mesh }
const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp;
/** the seconds everybody has to read at a question gate, so nobody loses time by reading, and nobody wins by not reading */
const READ = 10;
const LAPS = 2, WALL = HALF - 1.15, GRAV = 27, PRIZE = [0, 8, 6, 4, 3, 3, 3];
/** who drives the other cars, in the order of the cars */
const DRIVERS = ['Ember', 'Finn', 'Blip', 'Sugar', 'Mudge', 'Nox'];

// how sharply the road bends to the left at every metre, and how fast it can be taken: the cars slow down by themselves before a bend
const BEND: number[] = [], FAST: number[] = [];
for (let i = 0; i < LAP; i++) { const a = T[wrap(i - 6)], b = T[wrap(i + 6)], w = LEFT[i], k = ((b.x - a.x) * w.x + (b.y - a.y) * w.y + (b.z - a.z) * w.z) / 12; BEND.push(k); FAST.push(i > AT.loop - 4 && i < AT.loop1 + 4 || bedAt(i) === 'gap' ? 70 : clamp(Math.sqrt(62 / Math.max(0.004, Math.abs(k))), 27, 70)); }
for (let n = 0; n < 2; n++) for (let i = LAP - 1; i >= 0; i--) FAST[i] = Math.min(FAST[i], Math.sqrt(FAST[wrap(i + 1)] ** 2 + 2 * 24));
/** from b to a along the loop, the short way */
const gap = (a: number, b: number) => { const d = wrap(a - b); return d > LAP / 2 ? d - LAP : d; };

type Kind = 'tumble' | 'mud' | 'rock' | 'ufo' | 'snow' | 'gum' | 'bubble';
/** what is on the road in each world: the metre, what it is, how far it wanders to each side */
const THINGS: [number, Kind, number][] = [[246, 'tumble', 4.6], [306, 'tumble', 4.2], [404, 'tumble', 4.6], [506, 'mud', -2.7], [540, 'mud', 2.8], [592, 'mud', -1.2], [716, 'rock', 4], [800, 'rock', 3.6], [874, 'rock', 4.2], [1002, 'ufo', 4.6], [1160, 'ufo', 4], [1340, 'ufo', 4.8], [1412, 'ufo', 4.2], [1530, 'snow', 4.6], [1588, 'snow', 4.2], [1650, 'snow', 4.8], [1716, 'gum', 2.6], [1786, 'gum', -2.6], [1816, 'gum', 0], [1890, 'bubble', 3.2], [1952, 'bubble', 3.8], [2012, 'bubble', 3.2]];
const BOLTS: [number, number][] = [[268, 0], [450, -3], [622, 2.8], [742, 3.4], [840, -3], [1030, 0], [1190, 2.4], [1372, -2.6], [1560, 0], [1700, -3.2], [1800, 3], [1925, 0], [2040, -2.8], [150, 2.6]];
const COINS: [number, number][] = [[282, 3], [286, 3], [290, 3], [416, -3], [420, -1.6], [424, 0], [820, 3], [824, 3], [828, 3], [1128, -2], [1132, 0], [1136, 2], [1482, -3], [1487, -3], [1492, -3], [1738, 1.6], [1742, 0], [1746, -1.6], [1970, -3], [1974, -3], [1978, -3]];

export class Race {
  phase: null | 'grid' | 'run' | 'end' | 'podium' = null; /** alone, for fun */ free = false; readonly cars: Runner[] = []; private me!: Runner; private t = 0; private clock = 0; private lapT = 0; private lap = 0; turbo = 0; got = 0; private place = 6; private slow = 1; private pressed = false; private early = false; private busy = false; private podiumI = -1; private others: number[] = [];
  /** the race with the other child; missing in tests without the world of the family */ rally: Rally | null = null; /** the same while this race is one of those */ private heat: Rally | null = null; private car = 0; /** the race's own clock, the same for everybody in it */ private wt = 0; private settled = true; private waitT = 0; private missed = false;
  /** cars of a friend's race, or of a friend who drives about, while this child is not in it */ private loose: Runner[] = []; private seated = new Set<Mate>();
  readonly ui = new RaceUi(); private gates: Gates; private q: Open | null = null; private story: RaceStory | null = null; private rounds = LAPS; private arch: THREE.Group | null = null; private low = false; private qAt = 0; private qT = 0; private qStart = 0; private doorN = 0; private right = 0;
  private ims = new Map<Kind | 'coin' | 'bolt', THREE.InstancedMesh>(); private gone: number[] = THINGS.map(() => 0); private boltGone: number[] = BOLTS.map(() => 0); private coinGone: number[] = COINS.map(() => 0);
  private f = frame(); private fe = frame(); private fa = frame(); private m = new THREE.Matrix4(); private qq = new THREE.Quaternion(); private one = V(1, 1, 1); private a = V(); private b = V();
  private film = { eye: V(), at: V(), up: V(0, 1, 0), fov: 58, shake: 0 }; private lookA = 0; private lookB = 0; private lookT = 9; private back = 1; private fov = 58; private camX = 0;
  constructor(readonly isle: RaceIsle, private k: RaceTools) {
    const g = isle.group; this.gates = new Gates(g); this.things(g); isle.onPick = (i) => void this.choose(i); isle.people = (r) => this.people(r);
    isle.cars.forEach((c, i) => { const n = new Kit(), t = RACERS[i].trail, h = [[0.42, -2.15], [0.34, -2.5], [0, -2.4], [0.4, -2.3], [0.84, -1.3], [0.4, -2.45]][i], y = [0.72, 0.66, 0.86, 0.62, 0.58, 0.62][i], big = i === 2 ? 2 : 1; for (const s of h[0] ? [-1, 1] : [1]) n.cone(0.2 * big, 1.9 * big, t[2 % t.length], s * h[0], y, h[1] - 0.95 * big, { rx: -PI / 2 }, 12).cone(0.12 * big, 1.2 * big, t[0], s * h[0], y, h[1] - 0.62 * big, { rx: -PI / 2 }, 10); const f = new THREE.Mesh(n.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.7, 1.7), transparent: true, opacity: 0.85, depthWrite: false })); f.visible = false; f.userData.noCollide = true; c.add(f); this.flames.push(f); });
    g.traverse((o) => { o.userData.noCollide = true; });
  }
  private flames: THREE.Mesh[] = [];
  get held() { return !!this.phase || this.busy; } /** for the motor's noise */ get sound() { return { v: Math.abs(this.me?.v ?? 0) * this.slow, phase: this.phase, boost: (this.me?.boost ?? 0) > 0 }; }
  /** driving right now (the screen's how-to line, the pedals on the pad) */ get driving() { return this.phase === 'grid' || this.phase === 'run'; }

  // ---------- things on the road ----------
  private things(g: THREE.Group) {
    const mk = (kind: Kind | 'coin' | 'bolt', k: Kit, n: number, o: THREE.MeshStandardMaterialParameters = {}) => { const im = new THREE.InstancedMesh(k.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o }), n); im.frustumCulled = false; im.castShadow = kind !== 'mud' && kind !== 'bubble'; im.receiveShadow = true; im.userData.noCollide = im.userData.noHide = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < n; i++) im.setMatrixAt(i, this.m.makeScale(0, 0, 0)); im.visible = false; g.add(im); this.ims.set(kind, im); }, count = (k: Kind) => THINGS.filter((t) => t[1] === k).length;
    const eyes = (k: Kit, r: number, y: number, z: number, e = 0.3) => { for (const s of [-1, 1]) k.ball(e, 0xf3efe0, s * r * 0.42, y, z).ball(e * 0.5, 0x15151c, s * r * 0.4, y, z - e * 0.78); };
    { const k = new Kit(); for (let i = 0; i < 9; i++) k.add(new THREE.TorusGeometry(0.95 - (i % 3) * 0.1, 0.055, 5, 18), i % 2 ? 0xa8804a : 0x8a6435, 0, 0, 0, { rx: i * 0.7, ry: i * 1.1 }); k.ball(0.5, 0x7a5a30, 0, 0, 0); eyes(k, 0.7, 0.2, -0.62, 0.22); mk('tumble', k, count('tumble')); }
    { const k = new Kit(); k.cyl(1.7, 1.8, 0.05, 0x3f2814, 0, 0.03, 0, {}, 22).cyl(0.9, 0.95, 0.05, 0x3f2814, 1.4, 0.03, 0.7, {}, 16).cyl(0.7, 0.75, 0.05, 0x3f2814, -1.3, 0.03, -0.8, {}, 14).ball(0.28, 0x5a3a1e, 0.4, 0.06, 0.2, { sy: 0.7 }).ball(0.2, 0x5a3a1e, -0.6, 0.06, -0.2, { sy: 0.7 }); mk('mud', k, count('mud'), { roughness: 0.25 }); }
    { const k = new Kit(); k.add(new THREE.IcosahedronGeometry(1.0, 1), 0x2f2830, 0, 0, 0); for (let i = 0; i < 9; i++) { const a = i * 2.4, b = Math.acos(1 - (2 * (i + 0.5)) / 9); k.ball(0.27, 0xff7a1f, Math.sin(b) * Math.cos(a) * 0.86, Math.cos(b) * 0.86, Math.sin(b) * Math.sin(a) * 0.86); } mk('rock', k, count('rock'), { emissive: 0x7a2408, emissiveIntensity: 0.5 }); }
    { const k = new Kit(); k.cyl(0.5, 1.35, 0.42, 0x8a93b0, 0, 0.7, 0, {}, 26).cyl(1.35, 0.7, 0.34, 0x5a6284, 0, 0.32, 0, {}, 26).ball(0.62, 0x7fd8c8, 0, 0.98, 0, { sy: 0.8 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; k.ball(0.12, [0xffd23f, 0xff6fb0, 0x7af07a][i % 3], Math.cos(a) * 1.2, 0.58, Math.sin(a) * 1.2); } eyes(k, 0.6, 1.1, -0.5, 0.2); mk('ufo', k, count('ufo'), { emissive: 0x20304a, emissiveIntensity: 0.6 }); }
    { const k = new Kit(); k.add(new THREE.IcosahedronGeometry(1.15, 2), 0xaebccd, 0, 0, 0); for (let i = 0; i < 7; i++) { const a = i * 2.4, b = Math.acos(1 - (2 * (i + 0.5)) / 7); k.ball(0.34, 0xbccad8, Math.sin(b) * Math.cos(a) * 0.95, Math.cos(b) * 0.95, Math.sin(b) * Math.sin(a) * 0.95); } eyes(k, 0.8, 0.3, -1.02, 0.26); mk('snow', k, count('snow'), { roughness: 1 }); }
    { const k = new Kit(); k.ball(1.25, 0x9a3fb8, 0, 0.1, 0, { sy: 1.1 }).cyl(1.24, 1.42, 0.5, 0x9a3fb8, 0, 0.2, 0, {}, 22); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 0.2 + (i / 26) * 1.15, r = Math.sqrt(Math.max(0.05, 1.6 - y * y * 0.86)); k.box(0.09, 0.09, 0.09, 0xd8c0e6, Math.cos(a) * r, y, Math.sin(a) * r, { ry: a }); } eyes(k, 0.9, 0.85, -1.0, 0.26); mk('gum', k, count('gum'), { roughness: 0.45 }); }
    { const k = new Kit(); k.add(new THREE.SphereGeometry(1.35, 22, 16), 0x9fe8ff, 0, 0, 0).ball(0.3, 0xffffff, -0.5, 0.7, -0.75, { sz: 0.5 }); mk('bubble', k, count('bubble'), { transparent: true, opacity: 0.42, roughness: 0.12, emissive: 0x3f8fb0, emissiveIntensity: 0.4, depthWrite: false }); }
    { const k = new Kit(); k.cyl(0.62, 0.62, 0.14, 0xe8a818, 0, 0, 0, { rx: PI / 2 }, 26).add(new THREE.TorusGeometry(0.55, 0.09, 8, 26), 0xffc83a, 0, 0, 0); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + PI / 2; k.cone(0.13, 0.3, 0xffe08a, Math.cos(a) * 0.16, Math.sin(a) * 0.16, s * 0.08, { rz: a - PI / 2, sz: 0.4 }, 4); } mk('coin', k, COINS.length, { metalness: 0.45, roughness: 0.35, emissive: 0x7a4a08, emissiveIntensity: 0.45 }); }
    { const k = new Kit(), sh = new THREE.Shape(); [[0.12, 1.0], [-0.55, -0.12], [-0.08, -0.1], [-0.22, -1.0], [0.55, 0.2], [0.1, 0.18], [0.42, 1.0]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); k.add(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, 0, -0.1), 0xffd21f, 0, 0, 0).add(new THREE.TorusGeometry(1.15, 0.07, 6, 32), 0xff7a1f, 0, 0, 0); mk('bolt', k, BOLTS.length, { emissive: 0xb86a08, emissiveIntensity: 0.9, roughness: 0.4 }); }
  }
  /** where a thing is now: how far to the side, how high, how it turns */
  private spot(i: number): { x: number; y: number; roll: number } { const [s, kind, w] = THINGS[i], t = this.wt + s; switch (kind) {
    case 'tumble': return { x: Math.sin(t * 0.8) * w, y: 0.95 + Math.abs(Math.sin(t * 3.1)) * 0.9, roll: -Math.sin(t * 0.8) * w * 1.1 }; case 'rock': return { x: Math.sin(t * 0.7) * w, y: 1.0, roll: -Math.sin(t * 0.7) * w };
    case 'ufo': return { x: Math.sin(t * 1.0) * w, y: 0.5 + Math.sin(t * 2.6) * 0.2, roll: 0 }; case 'snow': return { x: Math.sin(t * 0.75) * w, y: 1.1, roll: -Math.sin(t * 0.75) * w * 0.9 }; case 'bubble': return { x: Math.sin(t * 0.6) * w, y: 1.5 + Math.sin(t * 1.7) * 0.4, roll: 0 }; default: return { x: w, y: 0, roll: 0 }; } }
  private drawThings(metre: number) {
    const seen = new Map<Kind, number>(), near = (s: number) => { const d = gap(s, metre); return d > -30 && d < 330; }, on = new Set<string>(), put = (k: Kind | 'coin' | 'bolt', i: number, s: number, x: number, y: number, e: THREE.Euler, size: number) => { at(s, this.f); this.m.makeBasis(this.f.s, this.f.u, this.f.t); this.qq.setFromRotationMatrix(this.m).multiply(new THREE.Quaternion().setFromEuler(e)); this.a.copy(this.f.p).addScaledVector(this.f.s, x).addScaledVector(this.f.u, y); this.ims.get(k)!.setMatrixAt(i, this.m.compose(this.a, this.qq, this.b.setScalar(size))); if (size) on.add(k); }, e = new THREE.Euler();
    THINGS.forEach(([s, kind], i) => { const n = seen.get(kind) ?? 0; seen.set(kind, n + 1); if (!near(s)) { this.ims.get(kind)!.setMatrixAt(n, this.m.makeScale(0, 0, 0)); return; } const p = this.spot(i), back = clamp((this.wt - this.gone[i]) * 2, 0, 1), sq = kind === 'gum' ? Math.sin(this.t * 6 + i) * 0.06 : 0; put(kind, n, s, p.x, p.y, e.set(0, kind === 'ufo' ? 0 : 0, p.roll), (this.gone[i] > this.wt ? 0 : back) * (1 + sq)); });
    BOLTS.forEach(([s, x], i) => { if (near(s)) put('bolt', i, s, x, 1.5 + Math.sin(this.t * 3 + i) * 0.15, e.set(0, Math.sin(this.t * 2 + i) * 0.7, 0), this.boltGone[i] > this.wt ? 0 : 1); else this.ims.get('bolt')!.setMatrixAt(i, this.m.makeScale(0, 0, 0)); });
    COINS.forEach(([s, x], i) => { if (near(s) && !this.free) put('coin', i, s, x, 1.1, e.set(0, this.t * 3 + i * 0.3, 0), this.coinGone[i] ? 0 : 1); else this.ims.get('coin')!.setMatrixAt(i, this.m.makeScale(0, 0, 0)); });
    for (const [k, im] of this.ims) { im.visible = on.has(k); if (im.visible) im.instanceMatrix.needsUpdate = true; }
  }

  // ---------- from the pits to the road and back ----------
  async choose(i: number) {
    if (this.held || !this.k.learner()) return; if (this.rally?.waiting) { await this.start(i); return; } const R = RACERS[i]; this.busy = true; const mine = this.k.learner()!.p.racers?.includes(R.id);
    const n = await this.k.ui.story(R.icon, `<b>${R.name}</b><br>${R.say}${mine ? '' : `<br><small>Win a race and ${R.name} is yours!</small>`}`, [{ text: 'Race!', face: '🏁', color: '#7af07a' }, { text: 'Just drive', face: '🌈', color: '#8fd8ff' }, { text: 'Bye!', face: '👋' }], R.say); this.busy = false; if (n === 1) await this.start(i, true); if (n) return; const yes = this.invite ? await this.invite.call('race', 'a car race') : false; if (yes === null) return; await this.start(i, false, null, yes ? 25 : 0);
  }
  /** The friend called, and this child said yes: pick a car, and off to the start from wherever they are. */
  async come() {
    const R = this.rally; if (this.held || !this.k.learner() || !R) return; if (!R.join(-1)) { this.k.ui.toast('🏁 They are racing already. Be in the next one!', 3); return; } this.busy = true; const list = RACERS.map((_r, n) => n).filter((n) => !R.taken(n));
    const n = await this.k.ui.story('🏁', '<b>Pick your car!</b>', [...list.map((i) => ({ text: RACERS[i].name, face: RACERS[i].icon, color: '#8fd8ff' })), { text: 'Not now', face: '👋', color: '#e6e0d4' }], 'Pick your car!', 'Escape'); this.busy = false; if (this.missed) { this.missed = false; return; } if (n < 0 || n >= list.length) R.no(); else await this.start(list[n]);
  }
  async start(i: number, free = false, story: RaceStory | null = null, /** so many seconds a friend is waited for */ wait = 0) {
    if (this.busy) return; const R = free || story ? null : this.rally; if (R && !R.join(i, wait)) { this.k.ui.toast('🏁 The race is on! You can be in the next one.', 2.6); return; } this.busy = true; this.missed = false; this.k.stop();
    await this.k.fade(() => {
      if (this.missed) return; const L = this.k.learner(); L?.startGame(); this.free = free; this.story = story; this.heat = R; this.car = i; this.rounds = story ? 1 : LAPS; this.low = false; if (story) { this.arch = new THREE.Group(); this.isle.group.add(this.arch); arches(this.arch, story.doors.filter((d) => !DOORS.includes(d))); } this.phase = 'grid'; this.t = 0; this.clock = this.lapT = this.lap = this.got = this.right = this.doorN = 0; this.turbo = free ? 3 : 1; this.slow = 1; this.q = null; this.place = free ? 0 : 4; this.settled = true; this.waitT = 0; this.gates.clear(); this.gone.fill(-9); this.boltGone.fill(-9); this.coinGone.fill(0); this.wt = 0; this.pressed = true; this.early = false; this.lookA = this.lookB = 0; this.lookT = 9; this.back = 1; this.camX = 0;
      this.lineUp(); const P = this.k.player; P.setSolid(false); this.pose(0); this.seat(); this.shoot(0, null); this.k.cam.snap(P.position, 0); if (free) this.k.title('Race Island');
    }); this.busy = false;
  }
  /** Everybody to their place at the start: the children side by side, monsters in the other cars. Again whenever somebody comes or goes before the start. */
  private lineUp() {
    const H = this.heat, me = H?.me ?? 'me', seats: [string, number][] = H ? [...H.seats] : [[me, this.car]]; if (!seats.some(([id]) => id === me)) seats.push([me, this.car]); this.car = seats.find(([id]) => id === me)![1];
    this.isle.home(); this.isle.out = true; for (const f of this.flames) f.visible = false; this.cars.length = 0; const spots = [[-7, 3], [-7, -3], [-15, -3], [-15, 3], [-23, 3], [-23, -3]], kids = seats.length > 1 ? [2, 3] : [3], rest = [0, 1, 2, 3, 4, 5].filter((n) => !kids.includes(n));
    const add = (id: string, n: number, [s, x]: number[], bot: boolean) => { this.cars.push(this.runner(id, n, s, x, bot, id === me)); this.isle.group.add(this.isle.cars[n]); };
    if (this.free) add(me, this.car, [-7, 0], false); else { seats.forEach(([id, n], k) => add(id, n, spots[kids[k]], false)); RACERS.map((_r, n) => n).filter((n) => !seats.some(([, q]) => q === n) && !this.loose.some((r) => r.i === n)).slice(0, rest.length).forEach((n, k) => add('c' + n, n, spots[rest[k]], true)); }
    this.me = this.cars.find((c) => c.me)!;
  }
  private runner(id: string, n: number, s: number, x: number, bot: boolean, me = false): Runner { return { id, bot, slow: 1, i: n, g: this.isle.cars[n], me, s, x, v: 0, vx: 0, h: 0, vy: 0, fly: false, boost: 0, spin: 0, goo: 0, lane: x, laneT: 1 + Math.random(), skill: 0.93 + Math.random() * 0.07, yaw: 0, pitch: 0, roll: 0, squash: 0, turn: 0, roller: 0, nextBoost: 5 + Math.random() * 8, flame: this.flames[n] }; }
  /** Out of the car: back to the pits, beside the car. */
  private async leave(place = 0) {
    if (this.busy) return; this.busy = true; const story = this.story; await this.k.fade(() => { const i = this.me?.i ?? 0; this.stopAll(); const t = this.isle.worlds.turns[i].position; this.k.player.teleport(t.x, t.y + 0.1, t.z + 5.2, PI); this.k.cam.snap(this.k.player.position, 0); }); this.busy = false; story?.over(place);
  }
  private stopAll() { if (this.free) this.rally?.silent(); this.heat = null; this.rally?.quit(); if (this.got) { this.k.pay(this.got); this.got = 0; } this.phase = null; this.story = null; if (this.arch) { this.arch.removeFromParent(); this.arch.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); this.arch = null; } this.isle.home(); for (const f of this.flames) f.visible = false; this.cars.length = 0; this.podiumI = -1; this.ui.hide(); this.gates.clear(); this.q = null; bigText(''); for (const im of this.ims.values()) im.visible = false; for (const l of this.isle.worlds.start) l.color.setHex(0x2a1a1e); const P = this.k.player; P.seat = null; P.orient = null; P.act = null; P.setSolid(true);  }
  /** Esc, or E when driving alone */ bail() { if (!this.phase || this.phase === 'podium' || this.busy) return; void this.leave(); }

  // ---------- every frame ----------
  update(dt: number, H: RaceHands) {
    this.rally?.update(dt); this.visit(Math.min(dt, 0.05)); if (!this.phase) return; const real = dt; dt = Math.min(dt, 0.05); this.t += dt; if (this.phase === 'podium') { this.podium(); return; }
    if (this.free && H.act && !this.busy) { this.bail(); return; } const R = this.heat; this.wt = R ? R.clock : this.wt + dt;
    if (this.phase === 'grid') { if (R) { this.t = R.go ? Math.max(0, R.clock + LIGHTS - 0.15) : 0; if (!R.go) this.waiting(dt, H); } this.countdown(H); }
    const run = this.phase === 'run'; this.me.slow += ((this.q && run ? this.slowTo(H) : 1) - this.me.slow) * (1 - Math.exp(-dt * 6)); this.slow = this.me.slow;
    if (this.phase !== 'grid') {
      this.clock += dt * this.slow; const n = Math.ceil(dt / 0.0126), here = (r: Runner) => !R || r.me || r.bot && R.host; for (const r of this.cars) if (!r.me) r.slow = this.story ? this.slow : r.slow + (this.before(r) - r.slow) * (1 - Math.exp(-dt * 6));
      for (const r of this.cars) if (!here(r)) { const h = r.bot ? R!.herd : null, v = r.bot ? h?.bots.find((b) => b[8] === r.i) : R!.heard.get(r.id)?.v; if (v) this.puppet(r, v, R!.age(r.bot ? h!.at : R!.heard.get(r.id)!.t), real); }
      for (let k = 0; k < n; k++) { for (const r of this.cars) if (here(r)) this.drive(r, (dt * r.slow) / n, dt / n, H); this.bump((dt * this.slow) / n); } this.gate(dt); this.laps();
      if (R?.host) { for (const r of this.cars) if (r.bot && r.s >= LAP * this.rounds) R.finish(r.id, R.clock); R.bots(this.cars.filter((r) => r.bot).map((r) => this.tell(r))); }
      if (this.phase === 'end') this.after();
    }
    if (R || this.free) this.rally?.say(this.tell(this.me), dt);
    if (!this.phase) return; const press = H.turbo && !this.pressed; this.pressed = H.turbo; if (press && this.phase === 'run') this.fire();
    if (this.free && this.turbo < 3 && this.t % 9 < dt) this.turbo++;
    this.pose(dt); this.seat(); this.drawThings(wrap(START + this.me.s)); this.gates.update(dt); this.shoot(dt, H);
    if (this.phase === 'run') this.ui.show(this.free ? 0 : this.place, Math.max(0, this.me.s / LAP), this.free ? 0 : this.rounds, this.turbo);
  }

  // ---------- together with the other child ----------
  /** a car as the other browsers need it */ private tell(r: Runner) { return [r.s, r.x, r.v * r.slow, r.vx, r.h, r.boost, r.spin, r.goo, r.i]; }
  /** something on the road was run into: it is gone for a moment, for everybody */ private hit(i: number, secs: number) { this.gone[i] = this.wt + secs; if (this.heat) this.heat.table.tell('gone', i); }
  /** somebody else moves this car: it goes where it has to be by now */
  private puppet(r: Runner, v: number[], age: number, dt: number) {
    const s0 = r.s; follow(r, v, age, dt); const m = wrap(START + r.s), i = Math.floor(m), k = 1 - Math.exp(-dt * 12); r.fly = bedAt(i) === 'gap'; r.h += (v[4] - r.h) * k; r.boost = Math.max(0, v[5] - age); r.goo = Math.max(0, v[7] - age); if (v[6] > 0.5 && r.spin <= 0) r.spin = v[6]; r.spin = Math.max(0, r.spin - dt * 1.15); this.lean(r, dt, i, zoneAt(i) === 'ice', 0, r.s - s0);
  }
  /** the monsters read at the gates too, so that everybody loses the same time there */
  private before(r: Runner) { if (this.phase !== 'run' || !r.bot) return 1; const m = wrap(START + r.s); for (const D of DOORS) { const d = gap(D, m); if (d > 0 && d < 150) return clamp(150 / Math.max(20, r.v) / READ, 0.12, 1); } return 1; }
  /** at the start, before the lights: who is still missing */
  private waiting(dt: number, H: RaceHands) { const R = this.heat!; if (H.turbo && !this.pressed) R.now(); if ((this.waitT -= dt) > 0) return; this.waitT = 0.7; const who = R.friends[0]?.name; this.k.ui.toast(who ? `🏎️ ${who} picks a car...` : `⏳ Waiting for your friend...  ${this.k.pad() ? '✕' : 'Space'} = start now`, 1.1); }
  /** Put into the family's world: called once. */
  connect(rally: Rally, mates: Friends, invite: Invite, place: Place) {
    this.rally = rally; this.invite = invite; invite.add('race', { place, come: () => void this.come() }); rally.onSeats = () => { if (this.phase === 'grid' && this.heat) { this.lineUp(); } }; rally.onMissed = () => { this.missed = true; this.k.ui.toast('🏁 They started without you. Be in the next race!', 3); if (this.phase === 'grid' && this.heat) void this.leave(); };
    rally.onOut = (id, name) => { const k = this.cars.findIndex((c) => c.id === id); if (k < 0 || this.phase !== 'run') return; const [r] = this.cars.splice(k, 1); r.flame.visible = false; this.isle.pit(r.i); if (name) this.k.ui.toast(`${name} got out of the car`, 2.4); };
    rally.table.on('gone', (i: number) => { if (this.heat && this.gone[i] != null) this.gone[i] = this.wt + 3.3; }); this.mates = mates;
  }
  private mates: Friends | null = null; private invite: Invite | null = null;
  /** Friends on the road while this child is somewhere on the island, and every friend in the seat of their car. */
  private visit(dt: number) {
    const R = this.rally; if (!R) return; const on: [string, number[], number, boolean][] = []; if (this.phase || this.isle.near < 650) { for (const [id, h] of R.heard) if (!(this.heat && this.cars.some((c) => c.id === id)) && !(this.phase && this.me.i === h.v[8])) on.push([id, h.v, h.t, false]); const h = R.running; if (h) for (const b of h.bots) on.push(['c' + b[8], b, h.at, true]); }
    for (const r of [...this.loose]) if (!on.some(([id, v]) => id === r.id && v[8] === r.i)) { this.loose.splice(this.loose.indexOf(r), 1); r.flame.visible = false; if (!this.cars.some((c) => c.i === r.i)) this.isle.pit(r.i); }
    for (const [id, v, t, bot] of on) { if (this.cars.some((c) => c.i === v[8])) continue; let r = this.loose.find((q) => q.id === id); if (!r) { r = this.runner(id, v[8], v[0], v[1], bot); this.loose.push(r); } if (r.g.parent !== this.isle.group) this.isle.group.add(r.g); this.puppet(r, v, R.age(t), dt); }
    this.isle.away = this.loose.length ? new Set(this.loose.map((r) => r.i)) : null; if (this.loose.length) this.pose(dt, this.loose);
    if (this.mates) for (const m of this.mates.all) { const r = this.phase === 'podium' ? null : this.cars.find((c) => c.id === m.f.id) ?? this.loose.find((c) => c.id === m.f.id); if (r) { m.place = this.sit; this.seated.add(m); } else if (this.seated.delete(m) && m.place === this.sit) m.place = null; }
  }
  /** a friend sits in the car, wherever the car is by now */
  private sit = (m: Mate) => { const r = this.cars.find((c) => c.id === m.f.id) ?? this.loose.find((c) => c.id === m.f.id); if (!r || !m.kid) return; const g = m.kid.g as THREE.Object3D, C = r.g.userData.car as CarParts; g.quaternion.copy(r.g.quaternion); g.position.set(...(C.sit as [number, number, number])).multiply(r.g.scale); g.position.y -= 0.82; g.position.applyQuaternion(r.g.quaternion).add(r.g.position); };
  private countdown(H: RaceHands) {
    const lamps = this.isle.worlds.start, t = this.t; if (this.free) { if (t > 1.1) { lamps.forEach((l) => l.color.setHex(0x3dff6a)); this.go(false); } return; }
    const n = Math.floor((t - 0.9) / 0.85); if (n >= 0 && n < 3) { if (this.lapT !== n + 1) { this.lapT = n + 1; bigText(String(3 - n)); lamps.forEach((l, i) => l.color.setHex(i <= n ? 0xff3a3a : 0x2a1a1e)); if (n === 0) void say('Three... two... one... go!', { rate: 0.95, pitch: 1.2 }); this.isle.cheer = 0.6; } if (n === 2 && H.turbo && !this.pressed) this.early = true; }
    if (n >= 3) { lamps.forEach((l) => l.color.setHex(0x3dff6a)); this.go(this.early); }
  }
  private go(boost: boolean) { this.phase = 'run'; this.t = 0; this.lapT = 0; this.isle.cheer = 1; bigText(this.free ? '' : 'GO!'); setTimeout(() => bigText(''), 900); for (const r of this.cars) r.v = 10; if (boost) { this.me.boost = 1.6; this.k.ui.toast('🔥 Super start!', 1.6); } }
  private fire() { const r = this.me; if (!this.turbo || r.boost > 1.2) return; this.turbo--; r.boost = 2.1 * RACERS[r.i].turbo; r.spin = 0; r.goo = 0; this.kick(0.06, 0.3); this.k.sp.burst(r.g.position.clone().add(V(0, 1, 0)), 26, RACERS[r.i].trail, 7, 0.15, 0); }

  /** One car, one small step. `dt` is race time (slower at a gate), `rt` the child's own time, for steering. */
  private drive(r: Runner, dt: number, rt: number, H: RaceHands) {
    const R = RACERS[r.i], m = wrap(START + r.s), i = Math.floor(m), z = zoneAt(i), bed = bedAt(i), ice = z === 'ice', loop = i > AT.loop - 30 && i < AT.loop1, run = this.phase === 'run'; let want: number, steer: number;
    if (r.me && run) { want = (H.y > 0.3 ? 46 : H.y < -0.3 ? 14 : 41) * R.go * this.behind(); steer = -H.x; } else { // the others look ahead: another lane now and then, round what lies on the road, over the arrows
      r.laneT -= dt; if (r.laneT < 0) { r.laneT = 1.4 + Math.random() * 2.2; r.lane = (Math.random() - 0.5) * 8; const p = PADS.find(([s]) => { const d = gap(s, m); return d > 20 && d < 90; }); if (p && Math.random() < 0.6) r.lane = p[1]; }
      if (r.me) { r.lane = this.t > 3 ? -WALL : 0; want = this.t > 3 ? 0 : 24; } else { for (let j = 0; j < THINGS.length; j++) { const d = gap(THINGS[j][0], m); if (d > 2 && d < 30 && THINGS[j][1] !== 'bubble' && this.gone[j] < this.wt) { const x = this.spot(j).x; if (Math.abs(x - r.lane) < 2.4) r.lane = x > 0 ? x - 3.6 : x + 3.6; } } for (const o of this.cars) if (o !== r) { const d = o.s - r.s; if (d > 0 && d < 9 && Math.abs(o.x - r.lane) < 2.1 && o.v < r.v + 1) r.lane = o.x > 0 ? o.x - 3.2 : o.x + 3.2; }
        const lead = this.lead(), ahead = r.s - lead, last = lead > LAP * (this.rounds - 0.45) ? 0.965 : 1; want = 42.5 * R.go * r.skill * last * (1 - clamp(ahead / 170, -0.17, 0.2)); r.nextBoost -= dt; if (r.nextBoost < 0) { r.nextBoost = 9 + Math.random() * 9; if (ahead < 25) r.boost = 1.3; } if (this.story && r.s > LAP * 0.84 && ahead > -9) { want = Math.min(want * 0.6, this.me.v * 0.72); r.boost = 0; if (!this.low) { this.low = true; this.story.low(); } } }
      steer = clamp((clamp(r.lane, -WALL + 0.5, WALL - 0.5) - r.x) * 0.55, -1, 1);
    }
    if (r.boost > 0) { r.boost -= dt; want = Math.max(want, 63 * (0.5 + R.go / 2)); } if (r.goo > 0) { r.goo -= dt; want *= 0.62; } want = Math.min(want, FAST[i] * (r.boost > 0 ? 1.16 : 1)); if (loop && want < 38) want = 38; if (r.spin > 0) { r.spin = Math.max(0, r.spin - dt * 1.15); if (!loop) want *= 0.66; }
    r.v += clamp(want - r.v, -34 * dt, (r.boost > 0 ? 60 : 21) * dt); const ds = r.v * dt; r.s += ds;
    // to the side: quick on dry road, slow to answer on ice; the bend pushes outwards
    const grip = (ice ? 2.6 : 9) * (R.id === 'slime' ? 1.3 : 1), full = 11.8 * R.turn * clamp(r.v / 24, 0.25, 1), tx = r.spin > 0.4 ? 0 : steer * full; r.vx += (tx - r.vx) * (1 - Math.exp(-grip * rt)); const push = -BEND[i] * r.v * r.v * (ice ? 0.1 : 0.05); r.x += r.vx * rt + push * dt;
    if (Math.abs(r.x) > WALL) { const s = Math.sign(r.x), hard = Math.abs(r.vx + push) > 6 && r.vx * s > 0; r.x = s * WALL; if (r.vx * s > 0) r.vx *= hard ? -0.35 : 0; r.v *= 1 - 0.5 * dt; if (r.me && r.v > 20 && Math.random() < 0.25) this.k.sp.burst(this.side(r, s), 2, [0xffe27a, 0xffffff, 0xffa53c], 5, 0.07, -6); if (r.me && hard) this.kick(0.08, 0.15); }
    // up and down: over a crest the wheels leave the road; over a jump the middle line is the flight itself
    const j = Math.floor(wrap(START + r.s)), slope = T[j].y * r.v, b2 = bedAt(j); if (b2 === 'gap') { r.fly = true; r.h = Math.max(0, r.h - 4 * dt); r.vy = slope; } else {
      if (r.fly) { r.fly = false; if (r.h <= 0.05) this.land(r, 9); } if (r.h > 0) { r.vy -= GRAV * dt; r.h += (r.vy - slope) * dt; if (b2 !== 'ground' && r.h > 0) r.h = Math.max(0, r.h - 9 * dt); if (r.h > 2.6) { r.h = 2.6; r.vy = Math.min(r.vy, slope); } if (r.h <= 0) { this.land(r, slope - r.vy); r.h = 0; r.vy = slope; } } else if (b2 === 'ground' && r.v > 22 && r.vy - GRAV * dt > slope + 0.06) { r.h = 0.001; } else r.vy = slope; }
    // arrows on the road
    for (const [s, x] of PADS) { const d = gap(m, s); if (d > -2 && d < 9 && Math.abs(r.x - x) < 2.4 && r.h < 0.6 && r.boost < 0.9) { if (r.me && r.boost < 0.3) { this.kick(0.05, 0.25); this.k.sp.burst(r.g.position.clone().add(V(0, 0.6, 0)), 12, [0x5ff0ff, 0xfff27a], 5, 0.12, 0); } r.boost = 1.05; } }
    if (!this.free || r.me) this.touch(r, m, Math.max(1.4, ds)); this.lean(r, rt, j, ice, slope, ds);
  }
  /** how the car lies on the road */
  private lean(r: Runner, rt: number, f: number, ice: boolean, slope: number, ds: number) { const k = 1 - Math.exp(-rt * 9); r.yaw += (Math.atan2(r.vx, Math.max(12, r.v)) * (ice ? 2.4 : 1.5) + BEND[f] * (ice ? 5 : 2.2) - r.yaw) * k; r.roll += ((r.vx * 0.014 + BEND[f] * r.v * 0.05) - r.roll) * k; r.turn += (clamp(r.vx * 0.05 + BEND[f] * 5, -0.5, 0.5) - r.turn) * k; r.pitch += ((r.h > 0.15 || r.fly ? clamp((slope - r.vy) * 0.015, -0.05, 0.3) + (r.fly ? 0.05 : 0) : r.boost > 0 ? -0.05 : 0) - r.pitch) * k; r.squash = Math.max(0, r.squash - rt * 3.6); r.roller += ds; }
  /** where the children are, for the monsters: they stay near them */ private lead() { let s = 0, n = 0; for (const c of this.cars) if (!c.bot) { s += c.s; n++; } return s / Math.max(1, n); }
  /** the child who is behind the other one drives a little faster, so it stays a race */ private behind() { let d = 0; if (this.heat) for (const c of this.cars) if (!c.bot && !c.me) d = Math.max(d, c.s - this.me.s); return 1 + clamp((d - 12) / 900, 0, 0.06); }
  private kicked = 0; private kick(a: number, _secs = 0.3) { this.kicked = Math.max(this.kicked, a); }
  private side(r: Runner, s: number) { at(START + r.s, this.f); return r.g.position.clone().addScaledVector(this.f.s, s * 1.15).addScaledVector(this.f.u, 0.35); }
  private land(r: Runner, hit: number) { if (hit < 1.5) return; r.squash = Math.min(1, hit / 9); if (!r.me) return; const z = zoneAt(START + r.s); this.k.fx.dust(r.g.position.clone(), Math.min(1, 0.3 + hit * 0.06), ({ desert: 0xd8a868, jungle: 0x8a6a48, lava: 0x5a5058, ice: 0xd8e6f2, candy: 0xf0b0d0 } as Partial<Record<Zone, number>>)[z] ?? 0xc8d0dc); this.kick(Math.min(0.14, hit * 0.014), 0.2); }

  /** What lies on the road: things to dodge, bolts and coins. */
  private touch(r: Runner, m: number, reach: number) {
    const at0 = () => r.g.position.clone().add(V(0, 1, 0)); for (let i = 0; i < THINGS.length; i++) { const [s, kind] = THINGS[i], d = gap(m, s); if (d < -1.2 || d > reach + 0.6 || this.gone[i] > this.wt) continue; const p = this.spot(i), w = kind === 'mud' ? 2.1 : kind === 'bubble' ? 2.3 : 2.05; if (Math.abs(p.x - r.x) > w || r.h > 1.5) continue;
      if (!r.me && kind !== 'gum' && kind !== 'mud') { if (Math.random() < 0.02) { r.spin = 1; this.hit(i, 3); } continue; } if (kind !== 'mud' && kind !== 'gum') this.hit(i, 3.5);
      if (kind === 'mud') { if (r.goo <= 0) { r.goo = 0.7; if (r.me) { this.k.fx.splash(r.g.position.clone(), r.g.position.y, 1, true); this.k.sp.burst(at0(), 16, [0x6a4422, 0x8a5a30], 5, 0.16, -9); this.kick(0.06, 0.2); } } }
      else if (kind === 'gum') { if (r.h < 0.2) { r.h = 0.05; r.vy = T[Math.floor(m)].y * r.v + 11.5; if (r.me) { this.k.sp.burst(at0(), 24, [0xd66ff0, 0xffffff, 0xff8ac4], 6, 0.14, -4); this.k.ui.toast('Boing!', 0.9); } } }
      else if (kind === 'bubble') { r.boost = Math.max(r.boost, 0.8); if (r.me) { this.k.sp.burst(at0(), 40, [0x9fe8ff, 0xffffff, 0x6fd0ff], 6, 0.12, 1); this.k.ui.toast('Pop!', 0.9); } }
      else if (r.boost > 0.3) this.k.sp.burst(at0(), 30, kind === 'snow' ? [0xffffff, 0xcfe4f6] : [0xffd23f, 0xff8a3c, 0xffffff], 8, 0.16, -5); // turbo goes right through
      else { r.spin = 1; r.v *= 0.72; this.k.sp.burst(at0(), 30, kind === 'snow' ? [0xffffff, 0xcfe4f6] : kind === 'tumble' ? [0xc89a58, 0x8a6435] : kind === 'rock' ? [0xff7a1f, 0xffd23f, 0x4a4048] : [0x7af07a, 0x9fd8ff, 0xffd23f], 7, 0.16, -6); this.kick(0.1, 0.3); } }
    if (!r.me) return; const pick = (l: [number, number][], g: number[], f: (i: number) => void) => { for (let i = 0; i < l.length; i++) { const d = gap(m, l[i][0]); if (d >= -1.3 && d < reach + 0.6 && !(g[i] > this.wt) && Math.abs(l[i][1] - r.x) < 1.95 && r.h < 2.2) f(i); } };
    pick(BOLTS, this.boltGone, (i) => { if (this.turbo >= 3 && !this.free) { this.boltGone[i] = this.wt + 6; return; } this.boltGone[i] = this.wt + 20; this.turbo = Math.min(3, this.turbo + 1); this.k.sp.burst(at0(), 22, [0xffd23f, 0xff8a1f, 0xffffff], 5, 0.13, 0); });
    if (!this.free) pick(COINS, this.coinGone, (i) => { this.coinGone[i] = 1e9; this.got++; this.k.sp.burst(at0(), 9, [0xffd23f, 0xfff2b0], 4, 0.1, 0); });
  }
  /** Cars side by side push each other a little; nobody gets hurt. */
  private bump(dt: number) { for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) { const a = this.cars[i], b = this.cars[j], d = a.s - b.s, x = a.x - b.x; if (Math.abs(d) > 4.4 || Math.abs(x) > 2.15 || Math.abs(a.h - b.h) > 1.4) continue; const s = x === 0 ? 1 : Math.sign(x), k = (2.15 - Math.abs(x)) * Math.min(1, dt * 14); a.x += s * k * 0.5; b.x -= s * k * 0.5; if (Math.abs(d) > 2.4) { const back = d < 0 ? a : b, front = back === a ? b : a; if (back.v > front.v && !(back.me && back.boost > 0)) back.v += (front.v - back.v) * Math.min(1, dt * 6); } if ((a.me || b.me) && Math.random() < dt * 9) this.k.sp.burst(a.g.position.clone().lerp(b.g.position, 0.5).add(V(0, 0.8, 0)), 4, [0xffe27a, 0xffffff], 4, 0.08, -4); } }
  private laps() {
    const me = this.me; if (!this.free) { const p = 1 + this.cars.filter((c) => c !== me && c.s > me.s).length; if (this.phase === 'run') this.place = p; }
    const m = wrap(START + me.s), n = Math.floor(me.s / LAP); if (n > this.lap && this.phase === 'run') { const L = this.k.learner(), secs = this.clock - this.lapT; this.lapT = this.clock; this.lap = n; this.isle.cheer = 1; this.coinGone.fill(0); this.doorN = 0; if (L && (!L.p.bestLap || secs < L.p.bestLap)) { L.p.bestLap = secs; L.save(); this.isle.scoreboard(secs); this.newBest = true; } if (!this.free && n >= this.rounds) { this.finish(); return; } if (!this.free) this.k.ui.toast('🏁 Last lap!', 1.8); }
    if (m > 236 && m < 244) this.isle.worlds.leap(); if (m > AT.crater0 - 30 && m < AT.crater1) this.isle.cheer = Math.max(this.isle.cheer, 0.9);
  }
  private newBest = false;

  // ---------- the question gates ----------
  private gate(dt: number) {
    if (this.free || this.phase !== 'run') return; const m = wrap(START + this.me.s); if (!this.q) { const D = (this.story?.doors ?? DOORS)[this.doorN], L = this.k.learner(); if (D == null || !L) return; const d = gap(D, m); if (d < -20) { this.doorN++; return; } if (d < 150 && d > 60) { const own = this.story?.ask(this.doorN), g = own ? null : gateQuestion(L); this.q = own ?? g; if (!this.q) return; this.qAt = D; this.qT = 0; this.qStart = performance.now(); this.gates.shut(D, this.q.answers); this.ui.ask(own?.prompt ?? g!.a.q.prompt, own ? own.picture : g!.a.q.picture, this.q.answers); if (own || L.track === 'reading') void say(this.q.say); } return; }
    this.qT += dt; const d = gap(this.qAt, m), lane = Gates.lane(this.me.x); this.ui.aim(lane, clamp(d / 150, 0, 1)); if (d > 0) return;
    const q = this.q, L = this.k.learner()!, ok = lane === q.right, at0 = this.gates.door(lane, V()); this.q = null; this.doorN++; this.gates.burst(lane); if (q.a) L.answer(q.a, ok, false, performance.now() - this.qStart); this.story?.answered(this.doorN - 1, ok); this.ui.reveal(q.right, ok ? 0.8 : 2.6);
    if (ok) { this.right++; this.got += 2; this.me.boost = 3; this.me.goo = 0; this.isle.cheer = 1; this.k.sp.burst(at0, 90, undefined, 11, 0.17, -3); this.k.ui.toast('⭐ Right! TURBO!', 1.4); if (q.a) void say(q.a.q.praise ?? 'Yes!', { pitch: 1.3 }); }
    else { this.me.goo = 1.7; this.k.sp.burst(at0, 60, [0x6fd02f, 0x9bf05f, 0x4fa01f], 8, 0.2, -6); this.kick(0.1, 0.3); const a = q.answers[q.right]; this.k.ui.toast(`Goo! It was ${a.pic ?? ''} ${a.label}`, 2.6); if (q.a && L.track === 'reading') void say(`It was ${a.label}`); }
  }
  /** while a question is up the car drives slowly, so there is time to read: just as long for everybody. (In a story the whole race is slow, and turbo means: I know it, go!) */
  private slowTo(H: RaceHands) { const d = gap(this.qAt, wrap(START + this.me.s)), left = Math.max(0.6, (this.q?.secs ?? READ) - this.qT); return this.story && H.turbo && this.qT > 1 ? 1 : clamp(d / Math.max(20, this.me.v) / left, this.q?.secs ? 0.07 : 0.12, 1); }

  // ---------- the end ----------
  private finish() {
    const R = this.heat, me = this.me; if (R) R.finish(me.id, Math.max(0.01, R.clock - (me.s - LAP * this.rounds) / Math.max(5, me.v * me.slow))); this.phase = 'end'; this.t = 0; this.q = null; this.gates.clear(); this.ui.hide(); this.k.sp.burst(me.g.position.clone().add(V(0, 2, 0)), 120, undefined, 12, 0.2, -4); this.isle.cheer = 1; this.settled = false; if (!R?.friends.length) this.settle();
  }
  /** The place is sure: said half a second after the line, when the other child's time is here too. */
  private settle() { this.settled = true; const R = this.heat; if (R) this.place = R.placeOf(this.me.id) || this.place; bigText(place(this.place) + '!'); void say(this.place === 1 ? 'You won! You are number one!' : this.place < 4 ? 'What a race! You are on the podium!' : 'What a race! Well done!', { pitch: 1.25 }); }
  /** over the line: wait for the other child, look on and cheer, then all to the podium at the same time */
  private after() {
    if (!this.settled && this.t > 0.5) this.settle(); if (this.busy || this.t < 4.2) return; const R = this.heat; if (!R) { void this.toPodium(); return; }
    const kids = R.seats.map(([id]) => R.fins.get(id) ?? Infinity), last = Math.max(...kids, R.fins.get(this.me.id) ?? 0), first = Math.min(...kids); if (R.clock > last + 4.2 || R.clock > first + 60 || !this.pal) { void this.toPodium(); return; }
    bigText(''); this.isle.cheer = 1; if ((this.waitT -= 1 / 60) < 0) { this.waitT = 5; const n = R.friends[0]?.name; if (n && last === Infinity) { this.k.ui.toast(`📣 Go, ${n}, go!`, 3); void say(`Go, ${n}, go!`, { pitch: 1.3 }); } }
  }
  /** the other child's car */ private get pal() { return this.heat ? this.cars.find((c) => !c.bot && !c.me) ?? null : null; }
  private async toPodium() {
    if (this.story) { await this.leave(this.place); return; }
    this.busy = true; { const o = this.heat?.order ?? []; this.others = this.cars.filter((c) => !c.me).sort((a, b) => (o.indexOf(a.id) + 1 || 99) - (o.indexOf(b.id) + 1 || 99) || b.s - a.s).map((c) => (c.bot ? c.i : -1)); } const pal = !!this.heat?.friends.length, p = this.place, i = this.me.i, L = this.k.learner()!, P = this.k.player, won = p === 1 && !(L.p.racers ??= []).includes(RACERS[i].id), W = this.isle.worlds.podium, best = this.newBest ? L.p.bestLap : 0; this.newBest = false; const total = this.got + PRIZE[p]; this.got = total; if (won) { L.p.racers!.push(RACERS[i].id); L.p.racer = RACERS[i].id; L.save(); this.k.onWin(RACERS[i].id); }
    await this.k.fade(() => { bigText(''); this.heat = null; this.rally?.quit(); this.isle.home(); for (const f of this.flames) f.visible = false; this.phase = 'podium'; this.t = 0; this.podiumI = p; P.seat = null; P.orient = null; P.setSolid(true); const s = [[-7, 0], [0, 1.5], [-3.1, 1.0], [3.1, 0.65]][p] ?? [-7 - (p - 4) * 1.6, 0]; P.teleport(W.x + s[0], W.y + s[1] + 0.06, W.z, 0); P.act = { cheer: 1, emo: 'laugh' }; for (const im of this.ims.values()) im.visible = false; });
    await new Promise((r) => setTimeout(r, 1500)); const mm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, R = RACERS[i];
    const n = await this.k.ui.story(['', '🥇', '🥈', '🥉', '🏁', '🏁', '🏁'][p], `<b>${place(p)} place!</b><br>🪙 +${total}${this.right ? ` &nbsp; ⭐ ${this.right} right` : ''}${best ? `<br>⏱️ New best lap: <b>${mm(best)}</b>` : ''}${won ? `<br>${R.icon} <b>${R.name} is yours!</b> It waits in your garage.` : ''}`, [{ text: 'Race again', face: '🏁', color: '#7af07a' }, { text: 'Bye!', face: '👋' }], won ? `${place(p)} place! And ${R.name} is yours now! It waits in your garage.` : `${place(p)} place! You get ${total} coins.`);
    this.busy = false; if (n === 0) { this.k.pay(this.got); this.got = 0; await this.start(i, false, null, pal ? 20 : 0); } else { if (pal) this.rally?.no(); await this.leave(); }
  }
  private podium() { if (this.t % 0.7 < 0.02 && this.t < 9) { const W = this.isle.worlds.podium; this.k.sp.rain(V(W.x, W.y + 7, W.z), 40, 6); } this.isle.cheer = 1; const W = this.isle.worlds.podium, a = Math.sin(this.t * 0.35) * 0.22, F = this.film; F.eye.set(W.x + 1 + Math.sin(a) * 13, W.y + 3.2, W.z + Math.cos(a) * 13); F.at.set(W.x + 3.7, W.y + 2.6, W.z); F.up.set(0, 1, 0); F.fov = 46; F.shake = 0; }
  /** the monsters who drive, and the winners on the podium */
  private people(r: Riders) {
    if (this.phase === 'podium') { const W = this.isle.worlds.podium, on: number[] = []; let k = 0; for (let n = 1; n <= 3; n++) on.push(n === this.podiumI ? -1 : this.others[k++]); on.forEach((i, n) => { if (i < 0) return; const [x, y] = [[0, 1.5], [-3.1, 1.0], [3.1, 0.65]][n]; r.stand(i, this.a.set(W.x + x, W.y + y + Math.abs(Math.sin(this.t * 5 + i)) * 0.3, W.z), 0, Math.sin(this.t * 3 + i) * 0.1, 0, 1.25, true); }); return; }
    if (this.story) { this.story.riders(this.cars.filter((c) => !c.me).map((c) => { const [x, y, z] = (c.g.userData.car as CarParts).sit; return { i: c.i, p: V(x, y, z).applyQuaternion(c.g.quaternion).add(c.g.position), q: c.g.quaternion, boost: c.boost > 0, spin: c.spin }; })); return; }
    for (const c of [...this.cars, ...this.loose]) if (c.bot) { const [x, y, z] = (c.g.userData.car as CarParts).sit; r.ride(c.i, this.a.set(x, y - 0.42, z).applyQuaternion(c.g.quaternion).add(c.g.position), c.g.quaternion, 0.92); }
  }

  // ---------- where everything stands ----------
  private pose(dt: number, list = this.cars) {
    const e = new THREE.Euler(0, 0, 0, 'YXZ'), q2 = new THREE.Quaternion(); for (const r of list) { const f = at(START + r.s, this.f); this.m.makeBasis(f.s, f.u, f.t); r.g.quaternion.setFromRotationMatrix(this.m).multiply(q2.setFromEuler(e.set(r.pitch, r.yaw + (1 - r.spin) * (r.spin ? PI * 2 : 0), -r.roll))); r.g.position.copy(f.p).addScaledVector(f.s, r.x).addScaledVector(f.u, 0.03 + r.h); const sq = Math.sin(r.squash * PI) * 0.14; r.g.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.4);
      const C = r.g.userData.car as CarParts; for (const w of C.front as THREE.Mesh[]) { w.rotation.order = 'YXZ'; w.rotation.set(r.roller / 0.4, r.turn, 0); } (C.rear as THREE.Mesh).rotation.x = r.roller / C.wheelR; const b = clamp(r.boost * 3, 0, 1); r.flame.visible = b > 0.02; if (r.flame.visible) { r.flame.scale.set(b, b, b * (0.8 + Math.random() * 0.5)); if (r.me && dt && Math.random() < 0.7) this.k.sp.burst(this.a.set(0, 0.7, -3.2).applyQuaternion(r.g.quaternion).add(r.g.position), 2, RACERS[r.i].trail, 2.4, 0.17, 0); } if (r.goo > 0 && r.me && dt && Math.random() < 0.3) this.k.sp.burst(this.a.copy(r.g.position).addScaledVector(f.u, 1), 1, [0x6fd02f, 0x9bf05f], 2, 0.2, -8); }
  }
  private seat() { const r = this.me, P = this.k.player, C = r.g.userData.car as CarParts, p = this.a.set(...(C.sit as [number, number, number])).multiply(r.g.scale).applyQuaternion(r.g.quaternion).add(r.g.position); P.seat = { x: p.x, y: p.y, z: p.z, facing: Math.atan2(T[Math.floor(wrap(START + r.s))].x, T[Math.floor(wrap(START + r.s))].z), legsOut: true }; (P.orient ??= new THREE.Quaternion()).copy(r.g.quaternion); P.vel.set(0, 0, 0); const wild = r.boost > 0 || r.fly || r.h > 0.5; P.act = this.phase === 'end' ? { cheer: 1, emo: 'laugh' } : r.fly || r.spin > 0.2 ? { cheer: 1, emo: 'laugh' } : { emo: wild ? 'laugh' : 'happy' }; }
  /** the camera: behind the car along the road, turning over with it; the mouse or the right stick looks round */
  private shoot(dt: number, H: RaceHands | null) {
    const over = this.phase === 'end' && this.t > 5 ? this.pal : null, r = over ?? this.me, F = this.film, s = START + r.s, C = r.g.position; if (H && (H.lookX || H.lookY)) { this.lookA -= H.lookX; this.lookB = clamp(this.lookB + H.lookY, -0.25, 0.9); this.lookT = 0; } else { this.lookT += dt; if (this.lookT > 1.6) { const k = Math.exp(-dt * 3.2); this.lookA = Math.atan2(Math.sin(this.lookA), Math.cos(this.lookA)) * k; this.lookB *= k; } } if (H?.zoom) this.back = clamp(this.back * (1 + H.zoom * 0.12), 0.65, 2.2);
    this.camX += (r.x - this.camX) * (1 - Math.exp(-dt * 7)); const fast = clamp((r.v - 40) / 24, 0, 1), d = (8.4 + fast * 0.8) * this.back, fe = at(s - d, this.fe), fa = at(s + 9, this.fa), me = at(s, this.f); F.eye.copy(fe.p).addScaledVector(fe.s, this.camX * 0.8).addScaledVector(fe.u, 3.3 * (0.55 + this.back * 0.45) + r.h * 0.5); F.at.copy(fa.p).addScaledVector(fa.s, this.camX * 0.7).addScaledVector(fa.u, 1.2).lerp(this.b.copy(C).addScaledVector(me.u, 1.7), 0.45); F.up.copy(fe.u).lerp(me.u, 0.6).normalize();
    if (Math.abs(this.lookA) > 0.004 || Math.abs(this.lookB) > 0.004) { this.b.copy(F.eye).sub(C); const side = this.a.crossVectors(this.b, me.u).normalize(); this.b.applyAxisAngle(side, -this.lookB).applyAxisAngle(me.u, this.lookA); F.eye.copy(C).add(this.b); this.b.copy(C).addScaledVector(me.u, 1.4); F.at.lerp(this.b, clamp(Math.abs(this.lookA) * 2, 0, 1)); }
    if (this.phase === 'grid') { const k = clamp(this.t / (this.free ? 1 : 2.2), 0, 1), e = 1 - k * k * (3 - 2 * k); if (e > 0) { this.b.copy(C).addScaledVector(me.t, 9).addScaledVector(me.s, 6).addScaledVector(me.u, 2.2); F.eye.lerp(this.b, e); F.at.lerp(this.b.copy(C).addScaledVector(me.u, 1), e); } } // it swings round the front of the car while the lights count down
    if (this.phase === 'end' && !over) { const a = 0.5 + this.t * 0.55; F.eye.copy(C).addScaledVector(me.t, Math.cos(a) * 8.5).addScaledVector(me.s, Math.sin(a) * 6).addScaledVector(me.u, 2.6); F.at.copy(C).addScaledVector(me.u, 1.3); F.up.copy(me.u); }
    const want = this.phase === 'run' ? 60 + fast * 16 - (1 - this.slow) * 5 : 52; this.fov += (want - this.fov) * (1 - Math.exp(-dt * 3.5)); F.fov = this.fov; this.kicked = Math.max(0, this.kicked - dt * 0.32); F.shake = (r.boost > 0 ? 0.025 : r.goo > 0 ? 0.02 : 0) + this.kicked;
  }
  /** in the glass tunnel no rain falls */ get covered() { return !!this.phase && !!this.me && bedAt(START + this.me.s) === 'sea'; }
  shot() { return this.phase ? this.film : null; }
  /** the question on the doors (for tests) */ get asked() { return this.q; }
  /** where the car is: the city's sleepy things and the map follow it */ get pos() { return this.me?.g.position ?? null; }
}
