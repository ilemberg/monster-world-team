// The jobs at the three stations. Fire: drive the truck to a silly fire, spray it (every answer makes
// the water stronger) and bring down whoever is stuck on top with the ladder. Police: read the clues,
// find the cookie thief in the line-up and chase the scooter. Hospital: fetch a sick monster with the
// ambulance and make it better. Nothing can be lost; the first time wins the vehicle for the garage.
import * as THREE from 'three';
import type { LotTools, Lot } from './lot';
import type { fireStation } from './fire';
import { LINE, type policeStation } from './police';
import { BED, type hospital } from './hospital';
import { PRIZES, type Garage } from './garage';
import type { CarFun } from '../carFun';
import { partsOf } from '../cars';
import { Kit } from '../kit';
import { shine } from '../park/ride';
import { say, monsterVoice } from '../../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
// @ts-ignore preview code is plain JS
import { makePath, roadY } from '../v2/geo.js';

const PI = Math.PI, pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)], shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
export type JobId = 'fire' | 'police' | 'hospital';
export interface Shot { eye: THREE.Vector3; at: THREE.Vector3; fov?: number }
interface Places { fire: ReturnType<typeof fireStation>; police: ReturnType<typeof policeStation>; hospital: ReturnType<typeof hospital>; garage: Garage; carFun: CarFun }

// ---------- where it burns: open grass beside a street (x, z, which way the front looks) ----------
export const FIRES: [number, number, number][] = [[54, -112, -PI / 2], [54, 110, -PI / 2], [12, 98.5, PI], [56, 154, -PI / 2], [54, -150, -PI / 2], [146, 188, PI]];
const BURNING = [
  { what: 'a giant birthday cake', oops: 'Somebody lit 100 candles. That was too many!', who: 'Mittens', top: [0, 4.75, 0], spec: { color: 0xf0a040, shape: 'round', eyes: 2, top: 'ears', pattern: 'stripes', patColor: 0xb8641e, teeth: 'fang', size: 0.62, tail: 'fluff' }, fl: [[-1.9, 1.75, 1.5], [1.9, 1.75, 1.5], [0, 3.1, 1.5]] },
  { what: 'a giant toaster', oops: 'Somebody wanted the biggest toast in the world. Now it is on fire!', who: 'Crumbs', top: [0, 4.5, 0], spec: { color: 0x6fc0e8, shape: 'egg', eyes: 1, top: 'antenna', teeth: 'one', size: 0.62 }, fl: [[-1.5, 3.3, 0.6], [1.5, 3.3, 0.6], [0, 3.35, 0.9]] },
  { what: 'a tree house', oops: 'Somebody cooked chili in a tree house. Way too spicy!', who: 'Twiggy', top: [0, 5.9, 0.2], spec: { color: 0x9b6fe0, shape: 'drop', eyes: 3, top: 'tuft', teeth: 'under', size: 0.62 }, fl: [[-1.5, 3.1, 1.4], [1.5, 3.1, 1.4], [0, 4.9, 1.3]] },
];
// ---------- who is sick, and where they wait ----------
const SICK = [
  { name: 'Burpy', what: 'burps bubbles all day', cry: 'Burp! Oh no! Burp! Help me!', spec: { color: 0x9fd05a, shape: 'pear', eyes: 2, top: 'floppy', teeth: 'under', size: 0.95 } },
  { name: 'Hiccup', what: 'has the biggest hiccups in the world', cry: 'Hic! I can not, hic! stop! Hic!', spec: { color: 0xf0a0c0, shape: 'round', eyes: 1, top: 'antenna', teeth: 'one', size: 0.9 } },
  { name: 'Dizzy', what: 'spins round and round', cry: 'Whoa! Why is everything turning?', spec: { color: 0x6fb8e8, shape: 'egg', eyes: 3, top: 'horns', teeth: 'fang', size: 0.95 } },
];
const WAITS: [number, number, number][] = [[-38.4, -108, -PI / 2], [-93.6, 14, PI / 2], [-49.6, -20, PI / 2], [38.4, -106, PI / 2], [-126.4, 68, -PI / 2], [-22, 93.4, PI]];
// ---------- the line-up ----------
const COL: Record<string, number> = { red: 0xe03a48, blue: 0x2f7fe8, green: 0x46b850, yellow: 0xf0c62a, purple: 0x8f55d8, orange: 0xf0862a };
const LIKE: Record<string, string> = { red: 'a strawberry', blue: 'the sky', green: 'a frog', yellow: 'a banana', purple: 'grapes', orange: 'a pumpkin' }, MIX: Record<string, string> = { green: 'blue and yellow', orange: 'red and yellow', purple: 'red and blue' };
const TOPS: Record<string, string> = { horns: 'horns', ears: 'ears', antenna: 'antennas' }, HATS: Record<string, string> = { tophat: 'a hat', scarf: 'a scarf' }, NUM = ['', 'one', 'two', 'three', 'four'];
type Dim = 'color' | 'eyes' | 'top' | 'acc';
interface Suspect { color: string; eyes: number; top: string; acc: string }
interface Clue { text: string; not: number }

/** the text of a story card */ const P = (t: string) => `<p style="font-size:26px;font-weight:600;line-height:1.35;margin:10px 0 4px">${t}</p>`;

export class Jobs {
  /** the job that is on, and how far it is */ cur: { id: JobId; step: string; t: number } | null = null;
  /** the camera stands here while the line-up or the sick bed is on */ film: Shot | null = null;
  readonly g = new THREE.Group(); private busy = false; private T: LotTools; private n: Record<string, number> = { fire: Math.floor(Math.random() * 3), hospital: Math.floor(Math.random() * 3) }; private t = 0;
  // the fire
  private props: THREE.Group[] = []; private flames: { g: THREE.Group; k: number; to: number; at: THREE.Vector3 }[] = []; private stuck: any[] = []; private fireAt = new THREE.Vector3(); private fireRy = 0; private wet = 0; private told = 0; private hit = 0; private seen = 0; private smoke = 0; private gone = 0; private down = 0; private block: { setTranslation(p: { x: number; y: number; z: number }, w: boolean): void };
  // the thief
  private line: { m: any; s: Suspect; out: number; gone: boolean }[] = []; private thief = -1; private scoot = new THREE.Group(); private path: { total: number; at(s: number): number[] }; private run = { s: 0, v: 0, boost: 0, rest: 0, hits: 0, on: false };
  // the patient
  private ill: any[] = []; private illN = 0; private hop: { from: THREE.Vector3; to: THREE.Vector3; t: number; then: () => void } | null = null; private inBed = false; private well = 0;

  constructor(scene: THREE.Object3D, private P: Places, private fire: Lot, private police: Lot, private hosp: Lot) {
    this.T = fire.t; scene.add(this.g); this.g.name = 'jobs'; const RA = fire.RAPIER, W = fire.world;
    const body = W.createRigidBody(RA.RigidBodyDesc.fixed().setTranslation(0, -60, 0)); W.createCollider(RA.ColliderDesc.cylinder(2.2, 2.5), body); this.block = body;
    // ---------- the things that burn ----------
    { const k = new Kit(), C = [0xf08ab0, 0xe6dfcd, 0x8fd0c0]; [[2.6, 1.6, 0.8], [1.95, 1.4, 2.3], [1.25, 1.2, 3.6]].forEach(([r, h, y], i) => { k.cyl(r, r, h, C[i], 0, y, 0, {}, 40).add(new THREE.TorusGeometry(r, 0.16, 8, 40), i ? 0xd8567f : 0xf0e2b8, 0, y + h / 2, 0, { rx: PI / 2 }); const n = Math.round(r * 5); for (let j = 0; j < n; j++) { const a = (j / n) * PI * 2; k.ball(0.17, [0xe03a48, 0xf0c62a, 0x6fc0e8][(i + j) % 3], Math.sin(a) * r, y - h * 0.32, Math.cos(a) * r); if (i < 2) k.cyl(0.055, 0.055, 0.6, [0xe03a48, 0x4fa8e0, 0xf0c62a][j % 3], Math.sin(a) * (r - 0.3), y + h / 2 + 0.3, Math.cos(a) * (r - 0.3)); } }); for (const e of [-1, 1]) k.ball(0.34, 0xe6e2d6, e * 0.75, 1.15, 2.48).ball(0.17, 0x1d1a2a, e * 0.75, 1.15, 2.76); k.add(new THREE.TorusGeometry(0.42, 0.07, 6, 18, PI), 0x1d1a2a, 0, 0.72, 2.58, { rz: PI }); this.addProp(k); }
    { const k = new Kit(); k.box(5.0, 2.7, 2.6, 0xb8c2cc, 0, 1.55, 0).add(new THREE.CapsuleGeometry(1.3, 2.7, 6, 18), 0xb8c2cc, -2.1, 1.55, 0, { sx: 0.55, sy: 0.5 }).box(5.2, 0.3, 2.8, 0x3a4456, 0, 0.15, 0).box(4.2, 0.1, 0.62, 0x2a3040, 0, 2.93, 0.6).box(4.2, 0.1, 0.62, 0x2a3040, 0, 2.93, -0.6); for (const z of [-0.6, 0.6]) { k.box(3.6, 1.2, 0.42, 0x8a5a2a, 0, 3.25, z).add(new THREE.CapsuleGeometry(0.42, 2.9, 4, 14), 0x6a4018, 0, 3.85, z, { rz: PI / 2 }).box(3.0, 0.8, 0.46, 0xd8a050, 0, 3.3, z); } k.box(0.3, 1.1, 0.3, 0x3a4456, 2.7, 1.8, 0).box(0.5, 0.3, 0.7, 0xe03a48, 2.8, 2.2, 0); for (const e of [-1, 1]) k.ball(0.46, 0xe6e2d6, e * 0.9, 1.9, 1.3).ball(0.22, 0x1d1a2a, e * 0.9, 1.9, 1.7); k.box(1.6, 0.4, 0.1, 0x1d1a2a, 0, 0.95, 1.32); for (let i = 0; i < 4; i++) k.box(0.26, 0.2, 0.1, 0xe6e2d6, -0.55 + i * 0.37, 1.04, 1.36); this.addProp(k); }
    { const k = new Kit(); k.cyl(0.65, 0.95, 2.6, 0x7a4f2c, 0, 1.3, 0, {}, 14).box(3.8, 0.2, 3.4, 0x9a6a3c, 0, 2.6, 0).box(2.7, 2.0, 2.3, 0xc98a4a, 0, 3.7, -0.2).box(0.8, 1.3, 0.1, 0x5a3418, 0, 3.35, 0.97).box(3.3, 0.18, 1.9, 0xd8505e, 0, 5.1, 0.55, { rx: 0.6 }).box(3.3, 0.18, 1.9, 0xd8505e, 0, 5.1, -0.95, { rx: -0.6 }); for (const e of [-1, 1]) k.box(0.55, 0.55, 0.1, 0x9fd8f0, e * 0.85, 3.9, 0.98).cyl(0.06, 0.06, 0.9, 0x9a6a3c, e * 1.8, 3.1, 1.6).ball(1.5, 0x4fa850, e * 2.3, 3.4, -1.4, { sy: 0.8 }).ball(1.2, 0x5fbf5a, e * 1.5, 5.3, -1.9, { sy: 0.8 }); k.box(3.6, 0.09, 0.09, 0x9a6a3c, 0, 3.5, 1.6); for (let i = 0; i < 5; i++) k.box(0.9, 0.09, 0.09, 0xc9a070, 0, 0.35 + i * 0.5, 1.25); for (const e of [-1, 1]) k.box(0.09, 2.6, 0.09, 0xc9a070, e * 0.45, 1.3, 1.25); this.addProp(k); }
    for (const b of BURNING) { const m = makeMonster(b.spec); m.g.visible = false; this.g.add(m.g); this.stuck.push(m); }
    // flames with a face: they giggle, and shrink away with a hiss
    const F = (() => { const k = new Kit(), O = 0xff6a1a, Y = 0xffc22a; k.ball(0.75, O, 0, 0.7, 0, { sy: 0.95 }).cone(0.62, 1.5, O, 0, 1.6, 0).cone(0.36, 0.95, O, -0.48, 1.25, 0, { rz: 0.45 }).cone(0.36, 0.95, O, 0.48, 1.25, 0, { rz: -0.45 }).ball(0.5, Y, 0, 0.62, 0.36, { sy: 1.0 }).cone(0.34, 0.8, Y, 0, 1.2, 0.3); for (const e of [-1, 1]) k.ball(0.16, 0xe6e2d6, e * 0.2, 0.84, 0.78).ball(0.085, 0x1d1a2a, e * 0.2, 0.84, 0.91); k.box(0.34, 0.12, 0.06, 0x7a1a10, 0, 0.52, 0.87); return k.geo(); })();
    const fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.75 }); fm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb * vColor.rgb;'); }; fm.customProgramCacheKey = () => 'silly-flame';
    for (let i = 0; i < 3; i++) { const q = new THREE.Group(), m = new THREE.Mesh(F, fm); q.add(m); q.visible = false; this.g.add(q); this.flames.push({ g: q, k: 0, to: 0, at: new THREE.Vector3() }); }
    // ---------- the scooter and the way it goes: once round the middle of town, on the right side of the road ----------
    { const k = new Kit(), R = 0xe03a48, D = 0x2a2c3a; k.box(0.5, 0.12, 1.7, R, 0, 0.36, 0).box(0.46, 1.1, 0.12, R, 0, 0.9, 0.78, { rx: -0.2 }).cyl(0.05, 0.05, 0.9, D, 0, 1.5, 0.72, { rz: PI / 2 }).cyl(0.05, 0.05, 0.7, D, 0, 1.2, 0.78, { rx: -0.2 }).ball(0.16, 0xf0e2b8, 0, 1.2, 0.9).box(0.55, 0.45, 0.6, 0x9a6a3c, 0, 0.66, -0.75); for (let i = 0; i < 7; i++) k.cyl(0.17, 0.17, 0.05, 0xd09a50, -0.15 + (i % 3) * 0.15, 0.93 + (i > 3 ? 0.08 : 0), -0.85 + (i % 2) * 0.2, { rx: 0.3 }, 12); for (const z of [-0.8, 0.95]) k.add(new THREE.TorusGeometry(0.26, 0.09, 8, 18), D, 0, 0.3, z, { ry: PI / 2 }); shine(k.mesh(this.scoot, { roughness: 0.5 }), 0.4); this.scoot.visible = false; this.g.add(this.scoot); }
    const corner: [number, number][] = [[2.3, -60], [2.3, -90.2], [-90.2, -90.2], [-90.2, 90.2], [-41.8, 90.2], [-41.8, -41.8], [2.3, -41.8]], pts: [number, number][] = []; corner.forEach((c, i) => { const a = corner[(i + corner.length - 1) % corner.length], b = corner[(i + 1) % corner.length]; if (!i) { pts.push(c); return; } const u = (p: number[], q: number[]) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [(p[0] - q[0]) / d, (p[1] - q[1]) / d]; }, A = u(a, c), B = u(b, c); for (let j = 0; j <= 6; j++) { const w = j / 6, x = (1 - w) ** 2, y = w * w; pts.push([c[0] + (A[0] * x + B[0] * y) * 6, c[1] + (A[1] * x + B[1] * y) * 6]); } }); pts.push(corner[0]); this.path = makePath(pts);
    for (const s of SICK) { const m = makeMonster(s.spec); m.g.visible = false; this.g.add(m.g); this.ill.push(m); }
    this.g.traverse((o) => { o.userData.noCollide = true; });
    hosp.use(BED.x - 1.7, 1.7, BED.z, 2.4, () => (this.cur?.step === 'care' && !this.busy ? `Help ${SICK[this.illN].name}` : ''), () => { void this.care(); });
  }
  private addProp(k: Kit) { const g = new THREE.Group(); shine(k.mesh(g, { roughness: 0.6 }), 0.35); g.visible = false; this.g.add(g); this.props.push(g); }
  private get reading() { return this.T.learner()?.track === 'reading'; }
  private key(k: string, pad: string) { return this.T.pad() ? pad : k; }
  private step(s: string) { this.cur!.step = s; this.cur!.t = 0; this.told = 0; }
  /** what Boo says while a job is on */
  hint(): { text: string; how: string; at: THREE.Vector3 } | null {
    const c = this.cur; if (!c || this.busy) return null; const D = this.T.drive(), on = (s: string) => D && partsOf(D.car).style === s;
    if (c.id === 'fire') return on('fire') ? { text: 'There is a fire! Hurry!', how: 'Drive to the arrow, then spray the water.', at: this.fireAt } : { text: 'The fire is still burning!', how: 'Get in a fire truck.', at: this.truckAt('fire') };
    if (c.id === 'police') return { text: 'The cookie thief is getting away!', how: 'Get in a police car and catch the scooter.', at: this.truckAt('police') };
    return c.step === 'care' ? { text: `${SICK[this.illN].name} is waiting in bed.`, how: 'Go to the bed and help.', at: this.hosp.w(BED.x - 1.7, 0, BED.z) } : { text: `${SICK[this.illN].name} is sick!`, how: 'Get in the ambulance.', at: this.truckAt('ambulance') };
  }
  /** where the nearest vehicle of this kind stands */
  private truckAt(s: string) { const l = s === 'fire' ? this.P.fire.trucks : s === 'police' ? this.P.police.cars : this.P.hospital.cars, L = s === 'fire' ? this.fire : s === 'police' ? this.police : this.hosp; return L.w(l[l.length - 1].x, 0, l[l.length - 1].z + 3); }

  // ---------- starting ----------
  async start(id: JobId) {
    const T = this.T; if (this.busy || !T.learner()) return; if (this.cur) {
      const same = this.cur.id === id, i = await T.ui.story('🤔', P(same ? 'This job is still on!' : 'You still have another job!'), [{ text: 'Keep going', face: '💪' }, { text: 'Stop that job', face: '🛑' }], 'You still have a job to do!'); if (i === 0) return; this.stop(); if (same) return; }
    this.busy = true; try { await ({ fire: () => this.startFire(), police: () => this.startPolice(), hospital: () => this.startHospital() })[id](); } finally { this.busy = false; }
  }
  stop() { this.cur = null; this.film = null; this.P.carFun.target = null; this.T.go(null); for (const f of this.flames) f.to = 0; this.gone = 0.5; this.scoot.visible = false; this.run.on = false; this.clearLine(); this.ill.forEach((m) => { m.g.visible = false; }); this.hop = null; this.inBed = false; }
  /** the end of a job: coins, the count, and the vehicle that was won */
  private async finish(id: JobId, pic: string, text: string) {
    const T = this.T, L = T.learner(); this.cur = null; this.film = null; T.go(null); if (!L) return; const j = (L.p.jobs ??= {}); j[id] = (j[id] ?? 0) + 1; const all = Object.values(j).reduce((a, b) => a + b, 0), won: typeof PRIZES = [];
    const get = (k: string) => { if (this.P.garage.win(k)) won.push(PRIZES.find((p) => p.id === k)!); }; get(id); if (j.fire && j.police && j.hospital) get('monster'); if (all >= 6) get('bus'); if (all >= 10) get('truck'); L.save(); T.pay(10);
    T.sp.firework(T.player.position.add(new THREE.Vector3(0, 6, 0)));
    const i = await T.ui.story(pic, P(`${text}<br>🪙 +10 coins!`), [{ text: won.length ? 'What else?' : 'Hooray!', face: '🎉' }], text); void i;
    for (const w of won) { const q = await T.ui.story(w.icon, `<span class="news">YOU WON A PRIZE</span>${P(`The <b>${w.name}</b> is yours! It lives in your garage, right across from your home.`)}`, [{ text: 'Take me there!', face: '🗺️' }, { text: 'Later', face: '👍' }], `Wow! The ${w.name} is yours! It lives in your garage.`); if (q === 0) T.go({ name: 'My garage', icon: '🅿️', p: this.P.garage.L.w(0, 0, 18) }); }
  }

  // ---------- fire ----------
  private async startFire() {
    const T = this.T; this.P.fire.bell.ring(); await wait(0.9); const n = this.n.fire++ % 3, b = BURNING[n]; const far = (f: number[]) => Math.hypot(f[0] - T.player.position.x, f[1] - T.player.position.z), [x, z, ry] = pick(FIRES.filter((f) => far(f) > 40));
    const i = await T.ui.story('🚒', `<span class="news">FIRE!</span>${P(`It is ${b.what}! ${b.oops} <b>${b.who}</b> is stuck on top.`)}`, [{ text: "Let's go!", face: '🚨' }, { text: 'Not now', face: '👋' }], `Fire! It is ${b.what}! ${b.oops} ${b.who} is stuck on top!`); if (i !== 0) return;
    this.cur = { id: 'fire', step: 'go', t: 0 }; this.told = 0; this.gone = 0; this.hit = 0; this.wet = 0; const y = T.groundAt(x, z) ?? 0; this.fireAt.set(x, y, z); this.fireRy = ry; this.props.forEach((p, j) => { p.visible = j === n; p.position.copy(this.fireAt); p.rotation.y = ry; }); this.block.setTranslation({ x, y: y + 2.2, z }, true);
    b.fl.forEach((q, j) => { const f = this.flames[j]; f.at.copy(this.on(q)); f.g.position.copy(f.at); f.g.rotation.y = ry; f.g.visible = true; f.k = 0.2; f.to = 1; }); this.stuck.forEach((m, j) => { m.g.visible = j === n; }); const m = this.stuck[n]; m.g.position.copy(this.on(b.top)); m.g.rotation.y = ry; m.g.scale.setScalar(1); this.down = 0; this.burn = n;
    T.go({ name: 'the fire', icon: '🔥', p: this.on([0, 0, 9]) }); T.ui.toast('🚒 Quick, into the fire truck!', 3);
  }
  private burn = 0; private on(q: number[]) { const c = Math.cos(this.fireRy), s = Math.sin(this.fireRy); return new THREE.Vector3(this.fireAt.x + q[0] * c + q[2] * s, this.fireAt.y + q[1], this.fireAt.z - q[0] * s + q[2] * c); }
  private fireStep(dt: number) {
    const T = this.T, c = this.cur!, D = T.drive(), truck = D && partsOf(D.car).style === 'fire' ? D : null, F = this.P.carFun, b = BURNING[this.burn], d = truck ? Math.hypot(truck.position.x - this.fireAt.x, truck.position.z - this.fireAt.z) : 1e3;
    if (truck && c.step === 'go') { if (!this.told) { this.told = 1; truck.siren = true; } if (d < 25) { this.step('water'); T.go(null); void say(`Help! ${b.who} is up here!`, monsterVoice(this.stuck[this.burn].seed, 0.6)); } }
    if (c.step === 'water') {
      this.told -= dt; const f = this.flames.find((q) => q.to > 0); if (!f) { this.step('ladder'); F.target = null; F.spraying = false; return; } const on = F.spraying && d < 34; F.target = d < 34 ? f.g.position.clone().add(new THREE.Vector3(0, 0.7 * f.k, 0)) : null;
      if (!on) { this.wet = Math.min(this.wet, 0); if (this.told < 0 && !this.busy) { this.told = 7; T.ui.toast(d < 34 ? `💧 Press ${this.key('F', '△')} to spray the water!` : '🔥 Drive closer to the fire!', 4); } }
      else if (!this.busy && (this.wet += dt) > 1.3) { this.busy = true; void T.ask('Put out the fire!', '🔥', 'Every right answer makes the water stronger!').then((r) => { this.busy = false; this.wet = r == null ? -4 : 0.2; if (r == null) { F.spraying = false; return; } this.hit++; if (r || this.hit > 6) { f.to = 0; const p = f.g.position.clone().add(new THREE.Vector3(0, 0.8, 0)); T.sp.burst(p, 60, [0xffffff, 0xcfe6f2, 0x9fd8ff], 5, 0.2, 2); T.fx.dust(p, 1.2, 0xe4ecf2); void say(pick(['Pffff! Oh well!', 'Hee hee! That tickles!', 'Brrr! So wet!']), { pitch: 1.9, rate: 1.1 }); } else { f.k = 1.45; T.ui.toast('🔥 The flame just laughs. Try again!', 2.4); } }); }
    }
    if (c.step === 'ladder') { this.told -= dt; if (this.told < 0) { this.told = 7; T.ui.toast(!truck ? `🪜 ${b.who} is still up there! Get in the fire truck.` : d > 17 ? `🪜 Drive closer to ${b.who}!` : `🪜 Press ${this.key('4', 'd-pad right')} for the ladder! ${b.who} wants to come down.`, 4); } if (truck && truck.out > 0.92 && d < 19) { this.step('save'); this.down = 0; void say('Wheeeee!', monsterVoice(this.stuck[this.burn].seed, 0.6)); } }
    if (c.step === 'save') {
      this.down += dt / 2.4; const m = this.stuck[this.burn], a = this.on(b.top), u = Math.min(1, this.down), e = truck ? truck.position : this.on([0, 0, 7]), h = truck ? truck.heading : 0, end = new THREE.Vector3(e.x + Math.cos(h) * 2.4, this.fireAt.y, e.z - Math.sin(h) * 2.4), mid = e.clone().setY(this.fireAt.y + 3.6), p = u < 0.72 ? a.lerp(mid, u / 0.72) : mid.lerp(end, (u - 0.72) / 0.28); m.g.position.copy(p); m.g.position.y += u < 0.12 ? Math.sin((u / 0.12) * PI) * 0.6 : 0; m.g.rotation.y = h + PI / 2;
      if (u >= 1 && !this.busy) { this.busy = true; if (truck) truck.outTo = 0; T.sp.burst(p.clone().add(new THREE.Vector3(0, 1, 0)), 40, [0xff6b9d, 0xffc4d6, 0xffd23f], 3, 0.14, 1); void this.finish('fire', '🏅', `You put out the fire and saved ${b.who}!`).then(() => { this.busy = false; this.gone = 25; }); }
    }
  }

  // ---------- police ----------
  /** four suspects and three clues: every clue is about exactly one who can not be the thief */
  mystery(): { s: Suspect[]; thief: number; clues: Clue[] } {
    const math = !this.reading, dims = shuffle(['color', 'eyes', 'top', 'acc'] as Dim[]).slice(0, 3), order = shuffle([0, 1, 2, 3]), all: Record<Dim, (string | number)[]> = { color: Object.keys(COL), eyes: [1, 2, 3], top: Object.keys(TOPS), acc: Object.keys(HATS) }, T: any = {}; for (const d of ['color', 'eyes', 'top', 'acc'] as Dim[]) T[d] = pick(all[d]);
    const s: Suspect[] = [], clues: Clue[] = []; s[order[3]] = T; dims.forEach((d, k) => { const q: any = {}; for (const e of ['color', 'eyes', 'top', 'acc'] as Dim[]) { const i = dims.indexOf(e); q[e] = i >= 0 && i < k ? T[e] : i === k ? pick(all[e].filter((v) => v !== T[e])) : pick(all[e]); } const at = order[k]; s[at] = q;
      let text = d === 'color' ? (math ? (MIX[T.color] && Math.random() < 0.6 ? `Mix ${MIX[T.color]} paint. That is the color of the thief.` : `The thief is not the color of ${LIKE[q.color]}.`) : `The thief is not ${q.color}.`) : d === 'eyes' ? (math ? ((T.eyes % 2) !== (q.eyes % 2) ? `The thief has an ${T.eyes % 2 ? 'odd' : 'even'} number of eyes.` : `Take 12 ÷ 4 and take away ${3 - T.eyes}. The thief has that many eyes.`) : `The thief has ${T.eyes} ${T.eyes === 1 ? 'eye' : 'eyes'}.`) : d === 'top' ? `The thief has ${TOPS[T.top]}.` : `The thief has ${HATS[T.acc]}.`;
      if (k === 2 && Math.random() < 0.6) { const n = at + 1, m = 3 + Math.floor(Math.random() * 7); text = math ? `One monster was at the dentist. It is number ${n * m} ÷ ${m}.` : `Number ${NUM[n]} was in bed.`; } if (text.startsWith('The thief has an even')) text = text.replace('an even', 'an even'); clues.push({ text, not: at }); });
    return { s, thief: order[3], clues };
  }
  private clearLine() { for (const l of this.line) { l.m.g.removeFromParent(); l.m.g.traverse((o: THREE.Object3D) => (o as THREE.Mesh).geometry?.dispose()); } this.line = []; }
  private async startPolice() {
    const T = this.T, L = this.police, boss = this.P.police.boss, i = await T.ui.story('🍪', P('Somebody ate <b>all the cookies</b> in town! One of these four did it. Read the clues and find the thief!'), [{ text: 'I will find out!', face: '🔍' }, { text: 'Not now', face: '👋' }], 'Somebody ate all the cookies in town! One of these four did it. Read the clues and find the thief!'); if (i !== 0) return; void boss;
    const M = this.mystery(); this.clearLine(); this.thief = M.thief; this.cur = { id: 'police', step: 'clues', t: 0 };
    this.line = M.s.map((s, k) => { const m = makeMonster({ color: COL[s.color], shape: ['round', 'pear', 'egg', 'bean'][k], eyes: s.eyes, top: s.top, acc: s.acc, accColor: s.acc === 'scarf' ? 0xe6e2d6 : 0x2a2630, teeth: ['one', 'fang', 'under', 'grin'][k], size: 0.95 }); m.g.position.set(LINE.x[k], LINE.y, LINE.z); L.inn.add(m.g); return { m, s, out: 0, gone: false }; }); L.inn.traverse((o) => { o.userData.noCollide = true; });
    this.film = { eye: L.w(-3.5, 2.7, -0.6), at: L.w(-3.5, 1.95, -12), fov: 60 }; this.cam();
    for (let n = 0; n < 3; n++) {
      const cl = M.clues[n]; let no = ''; for (;;) {
        const left = this.line.map((l, k) => (l.gone ? -1 : k)).filter((k) => k >= 0), r = await T.ui.form(`<span class="news" style="background:#3f8fe8">CLUE ${n + 1} OF 3</span><div class="q mid">${cl.text}</div><p style="font-size:23px;margin:2px 0 6px">${no || 'Who can <b>not</b> be the thief?'}</p><div class="ch" style="gap:10px;flex-wrap:nowrap">${left.map((k) => `<button class="mw-b" style="min-width:84px" data-i="${k}">${k + 1}</button>`).join('')}</div>`);
        if (r.i < 0) { this.stop(); T.ui.toast('🔍 The mystery can wait.', 2.4); return; } if (r.i === cl.not) break; no = `Number ${r.i + 1} still could be. Read it again!`; this.line[r.i].out = -1; if (this.reading) void say(cl.text);
      }
      const l = this.line[cl.not]; l.gone = true; T.sp.burst(L.w(LINE.x[cl.not], 1.6, LINE.z), 30, [0x9be15d, 0xffffff], 3, 0.12, 0); void say(pick(['Told you it was not me!', 'Phew! Can I go now?', 'I do not even like cookies!']), monsterVoice(l.m.seed, 1)); await wait(1.5);
    }
    const th = this.line[this.thief]; th.out = 9; void say('Uh oh! You will never catch me!', monsterVoice(th.m.seed, 1)); this.film = { eye: L.w(LINE.x[this.thief] + 0.5, 1.7, -7.6), at: L.w(LINE.x[this.thief] + 0.9, 1.4, -12), fov: 44 };
    const j = await T.ui.story('🛵', P(`It was <b>number ${this.thief + 1}</b>! There are cookie crumbs everywhere! The thief jumps on a scooter and zooms away.`), [{ text: 'Get in a police car!', face: '🚓' }], `It was number ${this.thief + 1}! The thief jumps on a scooter and zooms away! Get in a police car!`); void j; this.film = null; this.behind();
    const m = th.m; this.scoot.add(m.g); m.g.position.set(0, 0.42, -0.05); m.g.rotation.set(0, 0, 0); m.g.scale.setScalar(0.92); this.scoot.visible = true; this.run = { s: 6, v: 0, boost: 0, rest: 0, hits: 0, on: true }; this.step('chase'); this.move(); T.go({ name: 'the police car', icon: '🚓', p: this.truckAt('police') });
  }
  /** the camera behind the child again */ private behind() { const p = this.T.player; this.T.cam.snap(p.position, p.facing + PI); }
  private cam() { /* the shot is taken by main.ts as long as `film` is set */ }
  private move() { const q = this.path.at(this.run.s); this.scoot.position.set(q[0], roadY(q[0], q[1]), q[1]); this.scoot.rotation.y = q[2]; }
  private policeStep(dt: number, t: number) {
    const T = this.T, c = this.cur!, r = this.run; if (c.step !== 'chase') return; const D = T.drive(), car = D && partsOf(D.car).style === 'police' ? D : null, p = this.scoot.position, d = car ? Math.hypot(car.position.x - p.x, car.position.z - p.z) : 1e3; r.boost = Math.max(0, r.boost - dt); r.rest = Math.max(0, r.rest - dt);
    if (car && !this.told) { this.told = 1; car.siren = true; T.ui.toast('🛵 Follow the scooter! Get close!', 3); }
    const v = this.busy || r.rest > 0 || !car ? 0 : r.boost > 0 ? 27 : d > 110 ? 3 : d > 50 ? 8 : 14.5; r.v += (v - r.v) * Math.min(1, dt * (v < r.v ? 4 : 1.6)); r.s += r.v * dt; this.move(); this.scoot.rotation.z = Math.sin(t * 3) * 0.06; if (this.busy) this.scoot.rotation.y += Math.sin(t * 2) * 0.5;
    if (car && (this.seen -= dt) < 0 && d > 16) { this.seen = 0.8; T.go({ name: 'the cookie thief', icon: '🛵', p: p.clone() }); } if (r.v > 6 && Math.random() < dt * 5) T.sp.burst(p.clone().add(new THREE.Vector3(0, 1, 0)), 3, [0xd09a50, 0x8a5a2a], 2, 0.13, -6);
    if (car && d < 9 && r.boost <= 0 && !this.busy) {
      this.busy = true; car.speed *= 0.3; void T.ask('Stop the thief!', '🍪', r.hits ? 'One more right answer and you have the thief!' : 'A right answer makes him drop the cookies!').then(async (ok) => {
        if (ok && ++r.hits >= 2) { T.sp.burst(p.clone().add(new THREE.Vector3(0, 1.2, 0)), 80, [0xd09a50, 0x8a5a2a, 0xffe9b0], 5, 0.18, -6); const w = await T.ui.story('😳', P('You got me! I am sorry. The cookies smelled <b>SO</b> good. What should we do?'), [{ text: 'Share the cookies', face: '🍪' }, { text: 'Off to the giggle cell', face: '🤭' }], 'You got me! I am sorry. The cookies smelled so good!'); T.startle(p, 20);
          if (w === 0) { for (let k = 0; k < 6; k++) T.sp.burst(p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 2.5, (Math.random() - 0.5) * 6)), 24, [0xd09a50, 0x8a5a2a, 0xffe9b0], 4, 0.2, -5); void say('Cookies for everybody!', monsterVoice(this.line[this.thief].m.seed, 1)); } else void say('Hee hee! No tickling! Hee hee hee!', monsterVoice(this.line[this.thief].m.seed, 1));
          await this.finish('police', '🕵️', w === 0 ? 'You caught the cookie thief, and now everybody has cookies!' : 'You caught the cookie thief! He is giggling already.'); this.run.on = false; this.gone = 12; this.busy = false; return; }
        this.busy = false; r.boost = ok ? 1.4 : ok == null ? 3 : 2.4; if (ok) { T.ui.toast('🍪 Some cookies fell off! Get closer again!', 3); T.sp.burst(p.clone().add(new THREE.Vector3(0, 1.2, 0)), 40, [0xd09a50, 0x8a5a2a], 4, 0.18, -6); } else if (ok === false) T.ui.toast('🛵 The scooter is off again! Follow it!', 3);
      });
    }
  }

  // ---------- hospital ----------
  private async startHospital() {
    const T = this.T, n = this.n.hospital++ % 3, s = SICK[n], i = await T.ui.story('🚑', P(`Oh no! <b>${s.name}</b> is sick and ${s.what}! Can you drive the ambulance?`), [{ text: 'Yes! Hurry!', face: '🚨' }, { text: 'Not now', face: '👋' }], `Oh no! ${s.name} is sick and ${s.what}! Can you drive the ambulance?`); if (i !== 0) return;
    const p0 = T.player.position, [x, z, ry] = pick(WAITS.filter((w) => Math.hypot(w[0] - p0.x, w[1] - p0.z) > 50)); this.illN = n; this.cur = { id: 'hospital', step: 'go', t: 0 }; this.told = 0; this.rang = false; this.inBed = false; this.well = 0; this.gone = 0; this.ill.forEach((m, j) => { m.g.visible = j === n; }); const m = this.ill[n]; this.g.add(m.g); m.g.position.set(x, T.groundAt(x, z) ?? 0, z); m.g.rotation.set(0, ry, 0); m.g.scale.setScalar(1); this.illRy = ry;
    T.go({ name: s.name, icon: '🤒', p: m.g.position.clone() }); T.ui.toast('🚑 Quick, into the ambulance!', 3);
  }
  private illRy = 0; private rang = false;
  private sickStep(dt: number) {
    const T = this.T, c = this.cur!, D = T.drive(), car = D && partsOf(D.car).style === 'ambulance' ? D : null, s = SICK[this.illN], m = this.ill[this.illN], d = car ? Math.hypot(car.position.x - m.g.position.x, car.position.z - m.g.position.z) : 1e3; this.told -= dt;
    if (car && c.step === 'go') { if (!this.rang) { this.rang = true; car.siren = true; } if (d < 14 && Math.abs(car.speed) < 4) { this.step('load'); T.go(null); void say(s.cry, monsterVoice(m.seed, 0.95)); } }
    if (c.step === 'load') { if (this.told < 0) { this.told = 6; T.ui.toast(!car ? '🚑 Get in the ambulance!' : d > 16 ? `🚑 Drive closer to ${s.name}!` : `🚪 Press ${this.key('4', 'd-pad right')} to open the back doors!`, 4); }
      if (car && car.out > 0.85 && d < 17 && !this.hop) { const h = car.heading, q = car.position, back = new THREE.Vector3(q.x - Math.sin(h) * 2.6, car.car.g.position.y + 0.7, q.z - Math.cos(h) * 2.6); this.hop = { from: m.g.position.clone(), to: back, t: 0, then: () => { m.g.visible = false; car.outTo = 0; T.sp.burst(back, 24, [0xffffff, 0xff8fb0], 3, 0.12, 0); this.step('back'); T.go({ name: 'the hospital', icon: '🏥', p: this.hosp.w(this.P.hospital.cars[0].x, 0, 16) }); T.ui.toast(`🏥 Bring ${s.name} to the hospital!`, 3.5); } }; } }
    if (c.step === 'back' && car) { const q = this.hosp.l(car.position); if (Math.abs(q.x) < 15 && q.z > -10 && q.z < 21 && Math.abs(car.speed) < 5) { this.step('care'); T.go(null); const from = car.position.clone(), to = this.hosp.w(BED.x, BED.y, BED.z); m.g.visible = true; car.outTo = 1; this.hop = { from, to, t: 0, then: () => { this.inBed = true; car.outTo = 0; } }; T.ui.toast(`🛏️ ${s.name} is in bed. Get out and help!`, 4); } }
    if (c.step === 'care' && this.told < 0 && !this.busy) { this.told = 9; if (!car && c.t > 8) T.ui.toast(`🛏️ ${s.name} needs you! Go to the bed.`, 3); }
  }
  /** one picture question of our own: pick until it is right; false = the child left */
  private async card(tag: string, html: string, opts: string[], right: number, speak: string, cls = ''): Promise<boolean> {
    const dead = new Set<number>(); let msg = ''; for (;;) { if (speak && this.reading) void say(speak); const r = await this.T.ui.form(`<div><span class="news" style="background:#35b8a0">${tag.toUpperCase()}</span></div>${html}${msg ? `<p style="font-size:22px;color:#d8505e;margin:4px 0">${msg}</p>` : ''}<div class="ch ${cls}">${opts.map((o, i) => (dead.has(i) ? '' : `<button class="mw-b" data-i="${i}">${o}</button>`)).join('')}</div>`); if (r.i < 0) return false; if (r.i === right) { this.T.sp.burst(this.hosp.w(BED.x, 2.1, BED.z), 30, [0xff8fb0, 0xffffff, 0x9be15d], 3, 0.12, 0); return true; } dead.add(r.i); msg = pick(['Not that one. Look again!', 'Hmm, try another one!', 'Almost! Look closely.']); }
  }
  private async care() {
    if (this.busy || this.cur?.step !== 'care') return; const T = this.T, s = SICK[this.illN], m = this.ill[this.illN]; this.busy = true; this.film = { eye: this.hosp.w(BED.x - 4.3, 2.7, BED.z - 1.5), at: this.hosp.w(BED.x - 0.5, 1.05, BED.z + 1.7), fov: 48 }; { const q = this.hosp.w(BED.x - 1.5, 0.05, BED.z + 2.4); T.player.teleport(q.x, q.y, q.z, this.hosp.ry + PI * 0.78); }
    const out = () => { this.busy = false; this.film = null; this.behind(); T.ui.toast(`🛏️ ${s.name} waits for you.`, 2.4); };
    // how hot?
    if (this.reading) { const W: [string, string, string[]][] = [['🥵', 'hot', ['hat', 'hop']], ['🤢', 'sick', ['sock', 'sink']], ['😴', 'nap', ['map', 'nip']], ['🤧', 'wet', ['web', 'vet']], ['😵', 'mad', ['mud', 'man']]], [pic, w, no] = pick(W.filter((q) => q[1] !== 'mad')), o = shuffle([w, ...no]); if (!await this.card('Dr. Wobble', `<div class="pic">${pic}</div><p style="font-size:24px">How does ${s.name} feel? Find the word!</p>`, o, o.indexOf(w), `How does ${s.name} feel? Find the word!`, 'mid')) return out(); }
    else { const st = pick([2, 5]), lo = 30, n = 10, at = 3 + Math.floor(Math.random() * 6), v = lo + at * st, y = (i: number) => 210 - i * 19, o = shuffle([v, v + st, v - st, lo + at]), svg = `<svg width="170" height="240" viewBox="0 0 170 240"><rect x="42" y="8" width="30" height="206" rx="15" fill="#fff" stroke="#23305a" stroke-width="4"/><circle cx="57" cy="218" r="18" fill="#e03a48" stroke="#23305a" stroke-width="4"/><rect x="50" y="${y(at)}" width="14" height="${218 - y(at)}" fill="#e03a48"/>${Array.from({ length: n + 1 }, (_, i) => `<line x1="74" x2="${i % 2 ? 86 : 96}" y1="${y(i)}" y2="${y(i)}" stroke="#23305a" stroke-width="3"/>${i % 2 ? '' : `<text x="102" y="${y(i) + 6}" font-size="18" font-weight="600" fill="#23305a" font-family="Fredoka, sans-serif">${lo + i * st}</text>`}`).join('')}</svg>`; if (!await this.card('Dr. Wobble', `${svg}<p style="font-size:23px;margin:2px 0">How hot is ${s.name}?</p>`, o.map((q) => `${q}°`), o.indexOf(v), '', 'four mid')) return out(); }
    this.well = 0.34; T.ui.toast(pick(['Good reading, doctor!', 'That is right, doctor!']), 1.6); await wait(0.7);
    // which medicine?
    if (this.reading) { const C = [['red', '#e03a48'], ['blue', '#3f8fe8'], ['green', '#46b850']], S = [['star', '⭐'], ['fish', '🐟'], ['sun', '☀️'], ['cat', '🐱']], [cn] = pick(C), [sn] = pick(S), all: [string[], string[]][] = []; const R0 = C.find((q) => q[0] === cn)!, R1 = S.find((q) => q[0] === sn)!, o1 = pick(C.filter((q) => q !== R0)), o2 = pick(S.filter((q) => q !== R1)); all.push([R0, R1], [R0, o2], [o1, R1], [o1, o2]); const o = shuffle(all.slice()), jar = (c: string, e: string) => `<svg width="74" height="96" viewBox="0 0 74 96"><rect x="20" y="4" width="34" height="16" rx="5" fill="#8a8fa0"/><rect x="8" y="20" width="58" height="72" rx="14" fill="${c}"/><circle cx="37" cy="56" r="21" fill="#fffbef"/><text x="37" y="66" font-size="28" text-anchor="middle">${e}</text></svg>`; if (!await this.card('Medicine', `<div class="q mid">Get the ${cn} jar with the ${sn}.</div>`, o.map((q) => jar(q[0][1], q[1][1])), o.indexOf(all[0]), '', 'four')) return out(); }
    else if (Math.random() < 0.5) { const d = pick([3, 4, 6]), nu = 1 + Math.floor(Math.random() * (d - 1)), set = [[nu, d], [d === 3 ? 3 - nu : nu === 1 ? 3 : 1, d], [d, d], [1, d === 4 ? 3 : 4]].filter((q, i, a) => a.findIndex((r) => r[0] / r[1] === q[0] / q[1]) === i), o = shuffle(set.slice()), cup = ([a, b]: number[]) => `<svg width="70" height="104" viewBox="0 0 70 104"><rect x="8" y="${8 + 88 * (1 - a / b)}" width="54" height="${88 * (a / b)}" fill="#8f55d8"/>${Array.from({ length: b - 1 }, (_, i) => `<line x1="8" x2="62" y1="${8 + (88 * (i + 1)) / b}" y2="${8 + (88 * (i + 1)) / b}" stroke="#23305a" stroke-width="2.5"/>`).join('')}<rect x="8" y="8" width="54" height="88" rx="6" fill="none" stroke="#23305a" stroke-width="4"/></svg>`; if (!await this.card('Medicine', `<div class="q mid">Give ${s.name} <b>${nu}/${d}</b> of a cup.</div>`, o.map(cup), o.indexOf(set[0]), '', 'four')) return out(); }
    else { const a = pick([2, 3, 4]), b = 3 + Math.floor(Math.random() * 6), v = a * b, o = shuffle([v, a + b, v + a, v - 1].filter((q, i, l) => l.indexOf(q) === i)); if (!await this.card('Medicine', `<div class="q mid">${s.name} takes ${a} spoons every day for ${b} days. How many spoons is that?</div>`, o.map(String), o.indexOf(v), '', 'four mid')) return out(); }
    this.well = 0.67; void say(pick(['Mmm! Tastes like slime!', 'Yuck! But I feel better!', 'Gulp! Is there more?']), monsterVoice(m.seed, 0.95)); await wait(1.1);
    for (;;) { const r = await T.ask('The last bit!', '💊', `One right answer and ${s.name} is well again!`); if (r) break; if (r == null) return out(); }
    this.well = 1; this.inBed = false; const p = this.hosp.w(BED.x - 2.1, 0.04, BED.z + 0.4); this.hop = { from: m.g.position.clone(), to: p, t: 0, then: () => {} }; void say('I feel great! Thank you, doctor!', monsterVoice(m.seed, 0.95)); await wait(1.4); await this.finish('hospital', '🩺', `${s.name} is well again! You are a great doctor.`); this.film = null; this.behind(); this.gone = 20; this.busy = false;
  }

  // ---------- every frame ----------
  update(dt: number, t: number, me: THREE.Vector3) {
    this.t = t; const c = this.cur; if (c) { c.t += dt; if (c.id === 'fire') this.fireStep(dt); else if (c.id === 'police') this.policeStep(dt, t); else this.sickStep(dt); }
    // a hop into the ambulance, into bed or out of it
    if (this.hop) { const h = this.hop, m = this.ill[this.illN]; h.t = Math.min(1, h.t + dt / 0.9); m.g.position.lerpVectors(h.from, h.to, h.t); m.g.position.y += Math.sin(h.t * PI) * 1.8; m.g.rotation.x = 0; if (h.t >= 1) { this.hop = null; h.then(); } }
    // after a job everything stays for a while, then tidies itself up
    if (this.gone > 0 && !this.cur && !this.busy) { this.gone -= dt; if (this.gone <= 0) { this.props.forEach((p) => { p.visible = false; }); this.stuck.forEach((m) => { m.g.visible = false; }); this.ill.forEach((m) => { m.g.visible = false; }); this.flames.forEach((f) => { f.g.visible = false; }); this.block.setTranslation({ x: 0, y: -60, z: 0 }, true); this.scoot.visible = false; this.clearLine(); } }
    // flames
    let heat = 0; this.flames.forEach((f, i) => { if (!f.g.visible) return; f.k += (f.to - f.k) * Math.min(1, dt * (f.to ? 2 : 3)); if (!f.to && f.k < 0.04) { f.g.visible = false; return; } heat += f.k; const w = Math.sin(t * 9 + i * 2) * 0.07; f.g.scale.set(f.k * (1.05 - w), f.k * (1.05 + w * 1.6), f.k * (1.05 - w)); f.g.rotation.z = Math.sin(t * 5 + i) * 0.1; });
    if (heat > 0.2 && (this.smoke -= dt) < 0 && Math.hypot(me.x - this.fireAt.x, me.z - this.fireAt.z) < 160) { this.smoke = 0.35; const f = this.flames[Math.floor(Math.random() * 3)]; if (f.g.visible) { this.T.fx.dust(f.at.clone().add(new THREE.Vector3(0, 2.2, 0)), 0.9, 0x6a6470); this.T.sp.burst(f.at.clone().add(new THREE.Vector3(0, 1.4, 0)), 4, [0xff7a1a, 0xffd21f], 2.4, 0.13, 2.5); } }
    // who is stuck, who is sick, who is in the line-up
    this.stuck.forEach((m, i) => { if (m.g.visible) { const safe = c?.step === 'save' || !c; poseMonster(m, t, { emo: safe ? 'laugh' : 'scared', waveL: safe ? 0 : 1, waveR: safe ? 0.8 : 1, cheer: c?.step === 'save' ? 1 : 0, hop: safe ? 0 : Math.abs(Math.sin(t * 6 + i)) * 0.18 }); } });
    this.ill.forEach((m, i) => {
      if (!m.g.visible) return; const w = this.well, wo = 1 - w, x = t * 2.4; let pose: Record<string, unknown> = { emo: w >= 1 ? 'love' : wo > 0.5 ? 'sad' : 'neutral', waveR: w >= 1 ? 0.9 : 0 };
      if (i === 0 && wo > 0 && (x % 3) < 0.5) { pose = { ...pose, emo: 'wow', squash: 0.1 }; if (Math.random() < dt * 14) this.T.sp.burst(m.g.position.clone().add(new THREE.Vector3(0, this.inBed ? 0.8 : 1.3, 0)), 2, [0xbfe9ff, 0xffffff, 0xd8ffc0], 1.6, 0.18, 1.2); } if (i === 1 && !this.hop) pose.hop = Math.max(0, Math.sin(t * 3)) ** 10 * 0.6 * wo; if (i === 2 && !this.hop) { pose.tilt = Math.sin(t * 4) * 0.25 * wo; if (!this.inBed && c?.step !== 'back') m.g.rotation.y = this.illRy + t * 2.2 * (wo > 0 ? 1 : 0); }
      if (this.inBed) { m.g.rotation.set(-PI / 2 + 0.25, this.hosp.ry + PI / 2, 0, 'YXZ'); m.g.position.copy(this.hosp.w(BED.x + 0.9, BED.y + 0.1, BED.z)); } else if (w >= 1) m.g.rotation.set(0, this.hosp.ry - PI / 2, 0); poseMonster(m, t, pose);
    });
    this.line.forEach((l, k) => { const th = k === this.thief; if (this.run.on && th) { poseMonster(l.m, t, { emo: this.busy ? 'scared' : 'smug', cheer: 0, lean: 0.2 }); return; } if (l.out < 0) { l.out = Math.min(0, l.out + dt); } if (l.gone) { l.out += dt; const q = l.m.g.position; q.z = LINE.z + Math.min(1.9, l.out * 2.2); q.x = LINE.x[k] + Math.max(0, l.out - 0.85) * 3.2; q.y = l.out > 0.85 ? 0.03 : LINE.y; l.m.g.rotation.y = l.out > 0.85 ? PI / 2 : 0; if (l.out > 3.4) l.m.g.visible = false; } poseMonster(l.m, t, { emo: l.gone ? 'laugh' : l.out > 5 ? 'scared' : l.out < 0 ? 'angry' : (['neutral', 'smug', 'happy', 'think'] as const)[k], hop: l.gone ? Math.abs(Math.sin(t * 8)) * 0.15 : 0, tilt: Math.sin(t * 1.3 + k * 2) * 0.05, step: l.gone ? t * 8 : 0 }); });
  }
}
