// Getting about on wheels and in the air. Monsters ride bikes, motorcycles and skateboards round
// the town and fly over it with jetpacks. Walk up to one and it stops and lends you its ride.
// Every child always has a skateboard, skates, a hoverboard, a jetpack, a quad bike, a snowmobile, a
// snowboard, skis and a jet ski in the backpack (V, or d-pad down), whatever the saved game says. What
// fits the place comes first in it, in green. Bikes, motorcycles, e-bikes, e-scooters, quad bikes and
// snowmobiles stay where you leave them, and more stand parked about the world (outside the town:
// getabout.ts). The hoverboard floats over the ground, and over water that is not too deep.
import * as THREE from 'three';
import { hoverBob, type Player, type RideKind, type Wheels } from '../actors/player';
import type { Usable } from './interiors';
import type { LearnUi } from '../ui/learnUi';
import type { Learner } from '../learn/engine';
import type { Sparkles } from '../fx/sparkles';
import { boardModel, skateModel, bikeModel, motoModel, jetModel, snowboardModel, skisModel, poleModel, ebikeModel, scooterModel, hoverModel, dockModel, quadModel, sledModel, type RideModel } from './rideModel';
import { flame } from './planeModel';
import { standIn } from '../actors/bake';
import { helmet } from '../actors/helmet';
import type { Gather } from '../actors/crowd';
import { signals, type Mover } from './signals';
import { say, monsterVoice } from '../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';

export type Gear = 'board' | 'skates' | 'jet' | 'snowboard' | 'skis' | 'hover' | 'quad' | 'sled';
/** what stays standing where you leave it */
export type Stand = 'bike' | 'moto' | 'ebike' | 'scooter' | 'quad' | 'sled';
type Kind = Stand | 'board' | 'jet' | 'hover';
const stands = (k: string | null): k is Stand => k === 'bike' || k === 'moto' || k === 'ebike' || k === 'scooter' || k === 'quad' || k === 'sled';
/** four tyres or a wide track: it does not lean on a stand */ const flat = (k: Stand) => k === 'quad' || k === 'sled';
/** what the child has in the backpack too */
const packs = (k: Kind): k is 'board' | 'jet' | 'hover' => !stands(k);
/** max and fast were made about a fifth slower for ilya (2026-12-23), in every car, boat and submarine too; the turbo stayed as it was, and so did everything that flies. On 2026-12-25 he asked again: the quad bike and everything like it (all with an engine or pedals) about 40% slower, turbo too, and the hoverboard calm */
export const WHEELS: Record<RideKind, Wheels> = {
  snowboard: { kind: 'snowboard', snow: true, max: 7, fast: 7, turbo: 34, acc: 7, turn: 2.6, glide: 1, jump: 8.5, up: 0.12 },
  skis: { kind: 'skis', snow: true, max: 8, fast: 8, turbo: 37, acc: 8, turn: 2.3, glide: 1, jump: 7.5, up: 0.08 },
  board: { kind: 'board', max: 8.2, fast: 12.3, turbo: 27, acc: 11, turn: 3.4, glide: 2.2, jump: 8, up: 0.2 },
  skates: { kind: 'skates', max: 7.8, fast: 11.5, turbo: 25, acc: 13, turn: 4.2, glide: 3, jump: 7.6, up: 0.12 },
  bike: { kind: 'bike', max: 7.6, fast: 10.5, turbo: 17, acc: 8, turn: 2.9, glide: 3, jump: 7, up: 0.06 },
  ebike: { kind: 'ebike', max: 8.6, fast: 12, turbo: 20, acc: 9, turn: 2.7, glide: 4, jump: 7.5, up: 0.07 },
  scooter: { kind: 'scooter', max: 7.6, fast: 10.5, turbo: 18, acc: 9, turn: 3.7, glide: 5, jump: 7, up: 0.22 },
  hover: { kind: 'hover', hover: true, max: 7, fast: 9.5, turbo: 15, acc: 6, turn: 2.3, glide: 4, jump: 6.5, up: 0.42 },
  moto: { kind: 'moto', max: 10.5, fast: 15, turbo: 25, acc: 10, turn: 2.3, glide: 6, jump: 7.5, up: -0.04 },
  quad: { kind: 'quad', max: 9.5, fast: 13.5, turbo: 22, acc: 9, turn: 2.8, glide: 7, jump: 8.5, up: 0.05 },
  sled: { kind: 'sled', track: true, max: 11, fast: 15.5, turbo: 26, acc: 10, turn: 2.5, glide: 5, jump: 8.5, up: -0.12 },
};
const NAME: Record<string, string> = { board: 'skateboard', skates: 'roller skates', jet: 'jetpack', snowboard: 'snowboard', skis: 'skis', bike: 'bike', moto: 'motorcycle', ebike: 'e-bike', scooter: 'e-scooter', hover: 'hoverboard', quad: 'quad bike', sled: 'snowmobile' };
/** what is in every backpack, in this order (ilya, 2026-12-23: never lost, never to be earned) */
const ALWAYS: Gear[] = ['board', 'skates', 'hover', 'jet', 'quad', 'sled', 'snowboard', 'skis'];
/** what gets you about best in each kind of place */
const FITS: Record<Land, (Gear | 'jetski')[]> = { town: ['board', 'skates', 'hover', 'jet'], wild: ['quad', 'hover', 'jet'], snow: ['sled', 'snowboard', 'skis'], sea: ['jetski', 'hover', 'jet'], hall: ['board', 'skates', 'hover'] };
/** `hall`: a big cave or a town of its own, where there is no sky to fly in */
export type Land = 'town' | 'wild' | 'snow' | 'sea' | 'hall';
const ICON: Record<Gear, string> = { board: '🛹', skates: '🛼', jet: '🚀', snowboard: '🏂', skis: '⛷️', hover: '🛸', quad: '🏍️', sled: '🛷' };
const TINT: Record<Kind, number[]> = { board: [0x7a5cff, 0x22c9a0, 0xff5ca8], bike: [0x3d8bff, 0xff7a3d, 0x2ec4b6, 0xffc928], moto: [0xff4d5e, 0x7a5cff, 0x22c9a0, 0xff8a3c], jet: [0xff7a3d, 0x7a5cff, 0x2ec4b6], ebike: [0x2ec4b6, 0xff7a3d, 0x7a5cff, 0xff5ca8], scooter: [0x22c9a0, 0xff5ca8, 0xffb03a, 0x5a8cff], hover: [0x7a5cff, 0xff7a3d], quad: [0xff8a1f, 0x2fae5a, 0xf0394a, 0x7a5cff], sled: [0x18b5a6, 0xff5ca8, 0x7a5cff, 0xff8a1f] };
const MODEL: Record<Kind, (c: number) => RideModel> = { board: boardModel, bike: bikeModel, moto: motoModel, jet: jetModel, ebike: ebikeModel, scooter: scooterModel, hover: hoverModel, quad: quadModel, sled: sledModel };
const make = (k: Kind, c: number) => MODEL[k](c);
/** one just to look at */ export const makeRide = (k: Stand, c: number) => make(k, c).g;
/** how high a riding monster sits */
const SIT: Record<Kind, number> = { board: 0.2, bike: 0.72, moto: 0.72, jet: 0, ebike: 0.72, scooter: 0.22, hover: 0.42, quad: 0.8, sled: 0.6 };
const PACE: Record<Kind, number> = { board: 6.5, bike: 7, moto: 12, jet: 11, ebike: 10, scooter: 8, hover: 9, quad: 11, sled: 11 };

/** the turbo flames: how high, how far back, how thick, how long, how far to each side */
const FIRE: Partial<Record<RideKind, number[]>> = { board: [0.16, -0.55, 0.1, 1.3, 0.09], bike: [0.4, -0.9, 0.09, 1.1, 0.09], moto: [0.42, -1.08, 0.12, 1.8, 0.24], ebike: [0.46, -0.98, 0.11, 1.4, 0.12], scooter: [0.2, -0.72, 0.09, 1.2, 0.1], hover: [0.38, -0.66, 0.11, 1.6, 0.12], quad: [0.55, -1.0, 0.13, 1.7, 0.2], sled: [0.42, -1.2, 0.13, 1.7, 0.16] };

export interface RideTools {
  ui: LearnUi; sp: Sparkles; player: Player; learner: () => Learner | null;
  groundAt: (x: number, z: number) => number | null;
  title: (t: string) => void; usingPad: () => boolean;
  /** what the child stands in and next to, the most telling first */ lands: () => Land[];
}
/** A bike, motorcycle or scooter standing somewhere. */
export interface Parked { /** getabout.ts looks for its place */ spot?: boolean; kind: Stand; color: number; m: RideModel; home: THREE.Vector3; homeYaw: number; pos: THREE.Vector3; yaw: number; ready: boolean; used: boolean; awayT: number; owner: Rider | null }
interface Rider { kind: Kind; name: string; m: any; v: RideModel; color: number; pts: THREE.Vector3[]; i: number; sp: number; now: number; pos: THREE.Vector3; yaw: number; lean: number; ph: number; /** its ride is with the child: it waits here */ lent: boolean; lentT: number; hi: number; hop: number; /** goes round some blocks of the town: comes to where the child is */ town: boolean; /** how far it has moved over for a car */ side: number; /** its place at a traffic light or a stop sign */ sig?: Mover }

/** the middle of a street, and how far out from it bikes keep (close to the kerb) */
const ST = (k: number) => k * 44, KERB = 3.1;
/** round some blocks, along the kerb: block columns i0..i1 and rows j0..j1 */
const loop = (i0: number, j0: number, i1: number, j1: number, back = false, off = KERB) => {
  const x0 = ST(i0) + off, x1 = ST(i1) - off, z0 = ST(j0) + off, z1 = ST(j1) - off, c = 4;
  const p = [[x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c]].map(([x, z]) => new THREE.Vector3(x, 0, z));
  return back ? p.reverse() : p;
};
const RIDERS: [Kind, string, THREE.Vector3[]][] = [
  ['bike', 'Pedalina', loop(-4, -3, -2, -1)], ['bike', 'Dingdong', loop(-3, 1, -1, 3, true)], ['ebike', 'Wheelie', loop(2, -2, 4, 1)], ['ebike', 'Sparky', loop(-1, -5, 2, -2)],
  ['scooter', 'Zippity', loop(-3, -2, 0, 0)], ['scooter', 'Beepo', loop(0, 0, 2, 3, true)],
  ['moto', 'Vroomba', loop(-4, 1, -1, 4)], ['moto', 'Zoomer', loop(-2, -4, 1, -1, true)],
  ['board', 'Kickflip', [[99, 99], [121, 99], [121, 121], [99, 121]].map(([x, z]) => new THREE.Vector3(x, 0, z))], ['board', 'Ollie', loop(-2, -2, 0, 0, true)], ['hover', 'Floatsy', loop(-1, 1, 1, 2)], ['hover', 'Zero', loop(-2, -3, 2, 1, true)],
  ['jet', 'Whoosh', [[-20, 26], [30, 40], [90, -10], [60, -70], [-40, -60], [-90, 10]].map(([x, z], i) => new THREE.Vector3(x, 26 + (i % 3) * 9, z))],
  ['jet', 'Rocketta', [[-120, 60], [-150, 140], [-60, 170], [20, 120], [-30, 60]].map(([x, z], i) => new THREE.Vector3(x, 44 + (i % 2) * 12, z))],
];
/** parked about the world: [kind, x, z, which way it faces] */
const PARKED: [Stand, number, number, number][] = [
  ['bike', 23, 24.6, 2.4], ['moto', -24, 23, -2.4], ['bike', -50.5, 92, 0], ['moto', -50.5, 95, 0], ['bike', 98, 97, 0.8], ['moto', -40.6, -226, Math.PI], ['bike', 34, 388, 0], ['moto', 236, -92, 1.57],
  ['bike', -233, 118, -1.57], ['moto', -66, -476, 0], ['bike', -574, -262, -1.57], ['moto', -590, 262, -1.57], ['bike', 9, 96.5, 1.57],
  ['ebike', -50.5, 98.4, 0], ['ebike', 25.4, 24.6, 2.4], ['ebike', -233, 121.5, -1.57], ['ebike', 38, 388, 0], ['ebike', 236, -96, 1.57],
];
/** places with a row of e-scooters: [x, z, which way they face] */
const DOCKS: [number, number, number][] = [[38.6, 30, Math.PI / 2], [-82.7, 69, -Math.PI / 2], [6.3, -97.6, -Math.PI / 2], [49.4, 102, -Math.PI / 2], [-137.3, -22, Math.PI / 2]];
const PER_DOCK = 3;
/** and all over the town, at the kerb, so there is always something to take: [x, z, which way they face] */
const KERBS: [number, number, number][] = [
  [-203, -180.8, 0], [127.2, -203, 1.57], [203, 180.8, 3.14], [-127.2, 203, -1.57], [136.8, -30, -1.57], [-105, -127.2, 3.14], [-5.8, 203, 1.57], [203, 48.9, 3.14], [-61, -48.9, 0], [92.8, -118, -1.57], [92.8, 193, -1.57],
  [-171.2, 58, -1.57], [39.1, -190, 1.57], [-193, -92.8, 0], [27, -39.1, 3.14], [-146, 127.2, 0], [203, -171.2, 3.14], [-127.2, -203, -1.57], [171.2, 115, 1.57], [-39.1, -159, -1.57], [118, 39.1, 0], [162, -92.8, 0],
];
const PAIRS: Stand[][] = [['moto', 'bike'], ['ebike', 'bike'], ['moto', 'ebike']];

/** the pockets of the backpack */
export type BagTab = 'rides' | 'fun' | 'mine' | 'set';
const POCKETS: [BagTab, string, string][] = [['rides', '🛹', 'Rides'], ['fun', '✨', 'Magic and toys'], ['mine', '🏆', 'My things'], ['set', '⚙️', 'Settings']];

/** A ride put on a child, the one who plays here or a friend: the things that were added, its turbo flames, its wheels. */
export function wearRide(kid: any, on: RideKind | null, color: number, jet: boolean) {
  const worn: THREE.Object3D[] = [], fires: ReturnType<typeof flame>[] = []; let model: RideModel | null = null, jetM: RideModel | null = null;
  const add = (o: THREE.Object3D, to: THREE.Object3D) => { to.add(o); worn.push(o); };
  if (on === 'skates') for (const k of kid.knees) { const m = skateModel(); fires.push(flame(m, 0, -0.5, -0.16, 0.09, 0.8)); add(m, k); }
  else if (on === 'snowboard' || on === 'skis') {
    const m = on === 'skis' ? skisModel() : snowboardModel(); add(m, kid.g); for (const x of [-0.13, 0.13]) fires.push(flame(m, x, 0.12, -0.85, 0.1, 1.5));
    if (on === 'skis') for (const e of kid.elbows) add(poleModel(), e);
  } else if (on) { model = make(on as Kind, color); add(model.g, kid.g); if (stands(on)) helmet(kid, color); const [y, z, r, n, w] = FIRE[on] ?? FIRE.board!; for (const x of [-w, w]) fires.push(flame(model.g, x, y, z, r, n)); }
  if (jet) { jetM = jetModel(); jetM.g.position.set(0, 0.38, -0.55); add(jetM.g, kid.torso); }
  return { worn, fires, model, jetM };
}

export class Rides {
  group = new THREE.Group();
  /** what the child is on or wearing right now */
  on: RideKind | null = null;
  jet = false;
  /** on something that stays where you leave it (a bike, a scooter) */ get standing() { return stands(this.on); }
  riders: Rider[] = [];
  parked: Parked[] = [];
  private using: Parked | null = null;
  private worn: THREE.Object3D[] = []; private wornOn: any = null; private model: RideModel | null = null; private jetM: RideModel | null = null; color = 0;
  private t = 0; private puff = 0;
  private u: Usable = { p: new THREE.Vector3(), reach: 3, verb: () => '', use: () => {} };
  private off: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => `Get off the ${this.called || NAME[this.on!]}`, use: () => this.stop() };
  private down: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Land', use: () => { this.k.player.jetDrop = true; } };

  constructor(scene: THREE.Scene, private k: RideTools) {
    scene.add(this.group); this.group.name = 'rides';
    const cols = [0xffc44d, 0x9be15d, 0xff9ecb, 0x7fd8ff, 0xb388ff, 0xff7a59], shapes = ['round', 'pear', 'egg', 'bean', 'drop', 'squat'], tops = ['ears', 'horns', 'tuft', 'antenna', 'spikes', 'floppy'];
    RIDERS.forEach(([kind, name, pts], n) => {
      const m = makeMonster({ color: cols[n % 6], shape: shapes[(n * 2 + 1) % 6], eyes: 1 + (n % 3), top: tops[(n * 5) % 6], acc: 'cap', accColor: [0xff4d5e, 0x3d8bff, 0xffe14d][n % 3], teeth: 'grin', size: 0.72 }), color = TINT[kind][n % TINT[kind].length], v = make(kind, color);
      this.group.add(m.g, v.g);
      this.riders.push({ kind, name, m, v, color, pts, i: 1, sp: PACE[kind], now: 0, pos: pts[0].clone(), yaw: 0, lean: 0, ph: n * 1.7, lent: false, lentT: 0, hi: 0, hop: 0, town: kind !== 'jet' && name !== 'Kickflip', side: 0 }); this.fars.set(m.g, standIn(m));
    });
    PARKED.forEach(([kind, x, z, yaw], n) => this.park(kind, TINT[kind][n % 4], new THREE.Vector3(x, 0, z), yaw));
    DOCKS.forEach(([x, z, yaw], n) => {
      const d = dockModel(PER_DOCK), c = Math.cos(yaw), s = Math.sin(yaw); d.position.set(x, 0.03, z); d.rotation.y = yaw; this.group.add(d); this.docks.push(d);
      for (let i = 0; i < PER_DOCK; i++) { const o = (i - (PER_DOCK - 1) / 2) * 0.95; this.park('scooter', TINT.scooter[(n + i) % 4], new THREE.Vector3(x + c * o, 0, z - s * o), yaw); }
    });
    KERBS.forEach(([x, z, yaw], n) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), at = (o: number) => new THREE.Vector3(x + c * o, 0, z - s * o);
      if (n % 3 === 0) { const d = dockModel(PER_DOCK); d.position.set(x, 0.03, z); d.rotation.y = yaw; this.group.add(d); this.docks.push(d); for (let i = 0; i < PER_DOCK; i++) this.park('scooter', TINT.scooter[(n + i) % 4], at((i - 1) * 0.95), yaw); }
      else PAIRS[(n >> 1) % 3].forEach((kind, i) => this.park(kind, TINT[kind][(n + i) % 4], at(i ? 0.75 : -0.75), yaw));
    });
  }
  private docks: THREE.Group[] = [];
  /** each rider as one plain shape, for the culler */ readonly fars = new Map<THREE.Object3D, THREE.Mesh>();
  /** is a car standing here? */ carAt: (x: number, z: number) => boolean = () => false;
  private turn = 0;
  /** Riders who are far away come and ride round the blocks where the child is. */
  gather(k: Gather) {
    if (Math.max(Math.abs(k.x), Math.abs(k.z)) > 320) return;
    for (let q = 0; q < (k.fresh ? this.riders.length : 1); q++) {
      const r = this.riders[this.turn++ % this.riders.length]; if (!r.town || r.lent || Math.hypot(r.pos.x - k.x, r.pos.z - k.z) < 136) continue;
      for (let n = 0; n < 12; n++) {
        const R = (a: number) => Math.floor(Math.random() * a), i0 = Math.floor(k.x / 44) - R(3), j0 = Math.floor(k.z / 44) - R(3), i1 = i0 + 1 + R(3), j1 = j0 + 1 + R(3); if (i0 < -5 || j0 < -5 || i1 > 5 || j1 > 5 || (i0 < 1 && i1 > -1 && j0 < 1 && j1 > -1 && (i0 === 0 || i1 === 0 || j0 === 0 || j1 === 0))) continue; // not across the square
        const pts = loop(i0, j0, i1, j1, Math.random() < 0.5), i = R(8), a = pts[i], b = pts[(i + 1) % 8], u = Math.random(), x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, d = Math.hypot(x - k.x, z - k.z);
        if (d > 128 || d < (k.fresh ? 18 : 40) || (!k.fresh && d < 110 && !k.unseen(x, 1, z)) || this.riders.some((o) => o !== r && Math.hypot(o.pos.x - x, o.pos.z - z) < 14)) continue;
        r.pts = pts; r.i = (i + 1) % 8; r.pos.set(x, 0, z); r.yaw = Math.atan2(b.x - a.x, b.z - a.z); r.side = 0; r.now = r.sp; break;
      }
    }
  }
  /** Leave a bike or motorcycle standing here from now on. */
  park(kind: Stand, color: number, at: THREE.Vector3, yaw: number, owner: Rider | null = null, ready = false) {
    const m = make(kind, color); m.g.position.copy(at); m.g.rotation.set(0, yaw, ready && !flat(kind) ? 0.14 : 0); m.g.visible = ready; this.group.add(m.g);
    const p: Parked = { kind, color, m, home: at.clone(), homeYaw: yaw, pos: at.clone(), yaw, ready, used: false, awayT: 0, owner }; this.parked.push(p); return p;
  }
  /** One more of a kind, in the n-th of its colours. */
  add(kind: Stand, n: number, at: THREE.Vector3, yaw: number) { return this.park(kind, TINT[kind][n % 4], at, yaw); }
  /** who the culler should hide when far away */
  get actors() { return [...this.riders.flatMap((r) => [r.m.g, r.v.g]), ...this.parked.map((p) => p.m.g), ...this.docks]; }

  // ---------- the backpack ----------
  /** what a monster has already lent the child: that one does not stop for the child any more */
  private get lentBefore() { return (this.k.learner()?.p.gear ?? []) as Gear[]; }
  /** The child used one for the first time: tell where its own are. */
  give(g: Gear) {
    const L = this.k.learner(); if (!L || this.lentBefore.includes(g)) return;
    (L.p.gear ??= []).push(g); L.save();
    this.k.ui.toast(`${ICON[g]} You have ${g === 'skates' || g === 'skis' ? NAME[g] : `a ${NAME[g]}`} in your backpack too! Press ${this.k.usingPad() ? 'd-pad down' : 'V'} to open it.`, 5);
  }
  /** the jet ski from the backpack (main.ts puts it on the water) */
  onJetSki: () => void = () => {};
  /** everyone has binoculars in the backpack */
  onBinoculars: () => void = () => {};
  /** more things in it: the dragon whistle once the child has a dragon friend */
  more: () => { text: string; tab: BagTab; use(): void }[] = () => [];
  async backpack() {
    if (this.on || this.jet) { this.stop(); return; }
    // what fits here comes first, in green; nothing is ever left out
    const lands = this.k.lands(), good = [...new Set(lands.flatMap((l) => FITS[l]))].filter((g) => !(g === 'jet' && lands.includes('hall'))), gear = [...good, ...(['jetski', ...ALWAYS] as const).filter((g) => !good.includes(g))].filter((g) => !lands.includes('hall') || good.includes(g));
    const all: { text: string; tab: BagTab; good?: boolean; use(): void }[] = [...gear.map((g) => ({ text: g === 'jetski' ? '🌊 Jet ski' : `${ICON[g]} ${NAME[g][0].toUpperCase()}${NAME[g].slice(1)}`, tab: 'rides' as const, good: good.includes(g), use: () => (g === 'jetski' ? this.onJetSki() : this.wear(g)) })), ...(lands.includes('hall') ? [] : [{ text: '🔭 Binoculars', tab: 'fun' as const, use: () => this.onBinoculars() }, ...this.more()])];
    // four pockets, so there are only a few things to look at
    const tabs = POCKETS.map(([id, icon, name]) => ({ icon, name, items: all.filter((b) => b.tab === id) })).filter((t) => t.items.length);
    const it = await this.k.ui.bag(tabs, 'What do you want to use?', 'KeyV', this.k.usingPad()); it?.use();
  }
  wear(g: Gear) {
    const P = this.k.player; if (P.swimming && g !== 'jet' && g !== 'hover') { this.k.ui.toast(`🌊 The ${NAME[g]} ${g === 'skates' || g === 'skis' ? 'need' : 'needs'} dry ground. Out here, take the jet ski or the jetpack!`, 4); return; }
    this.stop();
    if (g === 'jet') { this.jet = true; P.jet = true; if (P.swimming) P.jetUp(); } else this.start(g, g === 'board' || g === 'hover' ? 0x7a5cff : g === 'quad' ? 0xff8a1f : g === 'sled' ? 0x18b5a6 : 0xff5ca8);
    if ((g === 'snowboard' || g === 'skis' || g === 'sled') && !this.k.player.onSnow) this.k.ui.toast('❄️ This needs snow! Try the ski hill in the mountains.', 4);
    this.k.sp.burst(this.k.player.position.add(new THREE.Vector3(0, 0.8, 0)), 24, undefined, 3, 0.1, -1);
  }
  private start(on: NonNullable<Rides['on']>, color: number) { this.on = on; this.called = ''; this.color = color; const p = this.k.player; p.wheels = WHEELS[on]; p.roll = Math.min(p.wheels.max, Math.hypot(p.vel.x, p.vel.z)); p.lean = 0; p.trick = 0; }
  /** Get off: the board, the skates and the jetpack go in the backpack, a bike stays standing here. */
  stop() {
    const p = this.k.player;
    if (this.using) { const b = this.using, q = p.position; b.used = false; b.awayT = 0; b.pos.copy(q); b.yaw = p.facing; b.m.g.position.copy(q); this.stand(b, p.ground); b.m.g.visible = true; this.using = null; if (this.on) p.knock(Math.cos(p.facing) * 5, -Math.sin(p.facing) * 5); }
    this.on = null; p.wheels = null; p.roll = 0; this.jet = false; p.jet = false; p.jetFlying = false; this.undress();
  }
  /** Leave it standing: a bike leans on its stand, four tyres lie on the hill. */
  private stand(q: Parked, up: { x: number; y: number; z: number } | null = null) { const f = flat(q.kind), s = Math.sin(q.yaw), c = Math.cos(q.yaw), lim = (v: number) => Math.asin(Math.max(-0.6, Math.min(0.6, v))); q.m.g.rotation.order = 'YXZ'; q.m.g.rotation.set(f && up ? lim(up.x * s + up.z * c) : 0, q.yaw, f ? (up ? -lim(up.x * c - up.z * s) : 0) : 0.14); }
  /** It stands here from now on (getabout.ts found the place). */
  settle(q: Parked, x: number, y: number, z: number, yaw: number) { q.pos.set(x, y, z); q.home.copy(q.pos); q.yaw = q.homeYaw = yaw; q.ready = true; q.m.g.position.copy(q.pos); this.stand(q); q.m.g.visible = true; }
  /** Its place is gone (the island sank). */
  hide(q: Parked) { if (q.used) return; q.ready = false; q.m.g.visible = false; q.m.g.position.y = -60; }
  /** One from a rack in a big cave: it goes back there by itself. */
  lend(kind: Stand, color: number, called = '') { this.stop(); this.start(kind, color); this.called = called; }
  private called = '';
  /** Turbo fire behind the board, or behind each skate. */
  private fires: THREE.Object3D[] = []; /** turbo or the jetpack is on */ get burning() { return this.fires.some((f) => f.visible) || !!this.jetM?.flames?.some((f) => f.visible); }
  private rocket(on: boolean) { for (const f of this.fires) { f.visible = on; if (on) f.scale.set(1, 1, 0.7 + Math.random() * 0.6); } }
  private undress() { if (this.wornOn) helmet(this.wornOn, null); for (const o of this.worn) o.parent?.remove(o); this.worn = []; this.wornOn = null; this.model = this.jetM = null; }
  /** Put the ride on the child (again after a change of clothes). */
  private dress() {
    const p = this.k.player; if (this.wornOn === p.kid && this.worn.length) return;
    this.undress(); this.wornOn = p.kid; const w = wearRide(p.kid, this.on, this.color, this.jet); this.worn = w.worn; this.fires = w.fires; this.model = w.model; this.jetM = w.jetM;
  }

  // ---------- the action button ----------
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.k.player.jetFlying) { if (this.k.player.jetDrop) return null; this.down.p.copy(p).add(new THREE.Vector3(0, 2.4, 0)); return { u: this.down, d: -5 }; }
    if (stands(this.on)) { if (this.k.player.roll > 9) return null; this.off.p.copy(p).add(new THREE.Vector3(0, 2.3, 0)); return { u: this.off, d: -5 }; }
    if (this.on || !this.k.learner()) return null;
    let b: { u: Usable; d: number } | null = null; const u = this.u;
    for (const q of this.parked) {
      if (q.used || !q.ready || Math.abs(q.pos.y - p.y) > 2) continue;
      const d = Math.hypot(q.pos.x - p.x, q.pos.z - p.z); if (d > 1.9 || (b && d > b.d)) continue;
      u.p.copy(q.pos).add(new THREE.Vector3(0, 1.9, 0)); u.verb = () => `Ride the ${NAME[q.kind]}`; u.use = () => this.ride(q); b = { u, d };
    }
    for (const r of this.riders) {
      if (r.lent || Math.abs(r.pos.y - p.y) > 3) continue;
      const have = packs(r.kind) && this.lentBefore.includes(r.kind); if (have) continue;
      const d = Math.hypot(r.pos.x - p.x, r.pos.z - p.z) - 0.6; if (d > 3 || (b && d > b.d)) continue;
      u.p.copy(r.pos).add(new THREE.Vector3(0, r.m.top * 0.72 + SIT[r.kind] + 0.9, 0)); u.verb = () => `Borrow the ${NAME[r.kind]}`; u.use = () => this.borrow(r); b = { u, d };
    }
    return b;
  }
  private ride(q: Parked) { q.used = true; q.m.g.visible = false; this.using = q; const p = this.k.player; p.teleport(q.pos.x, q.pos.y + 0.05, q.pos.z, q.yaw); this.start(q.kind, q.color); }
  private borrow(r: Rider) {
    const talk = (t: string) => { say(t, monsterVoice(r.m.seed, r.m.size)); this.k.ui.toast(`${r.name}: ${t}`, 3); };
    r.hop = 1;
    const words: Record<Kind, string> = { board: 'You want to skate? Come on, let us go!', jet: 'You want to fly? Up we go! Hold on tight!', hover: 'Want to float? Hop on! It even goes over the river!', bike: 'Sure, take a spin! Ring ring!', moto: 'Vroom vroom! Take her for a ride!', ebike: 'No pedals! It goes all by itself. Bzzz!', scooter: 'Hop on! Beep beep!', quad: 'Four big wheels! It rolls over anything!', sled: 'Zoom over the snow! Brrr!' };
    talk(words[r.kind]);
    if (packs(r.kind)) { this.give(r.kind); this.wear(r.kind); return; }
    // the child takes its bike; it waits, and gets a new one later when nobody is looking
    r.lent = true; r.lentT = 0; r.v.g.visible = false;
    const q = this.park(r.kind, r.color, r.pos.clone(), r.yaw, r, true); this.ride(q);
  }

  private wet: { on: NonNullable<Rides['on']>; color: number; t: number; dry: number } | null = null;
  /** `out`: walking about outside, so wheels and wings are allowed here. */
  update(dt: number, out: boolean, kid: THREE.Vector3) {
    this.t += dt; const p = this.k.player, sp = this.k.sp;
    if ((this.on || this.jet) && (!out || (this.on && (p.swimming || p.wade > 0.75)))) { if (out && this.on === 'hover') this.k.ui.toast('🛸 The water is too deep here for the hoverboard!', 3); const was = this.on, c = this.color, left = !!this.using; this.stop(); this.wet = out && was && !left ? { on: was, color: c, t: 0, dry: 0 } : null; }
    // out of the water again: back on the board (or the skates) it goes
    else if (this.wet) { const w = this.wet; w.t += dt; w.dry = p.grounded && !p.swimming && p.wade < 0.05 ? w.dry + dt : 0; if (!out || this.on || this.jet || w.t > 90) this.wet = null; else if (w.dry > 0.4) { this.wet = null; this.start(w.on, w.color); sp.burst(p.position.add(new THREE.Vector3(0, 0.6, 0)), 16, undefined, 2.4, 0.1, -1); } }
    if (this.on || this.jet) {
      this.dress();
      const v = p.roll;
      if (this.model) {
        for (const w of this.model.wheels) w.rotation.x += (v / 0.38) * dt;
        if (this.model.pedals) this.model.pedals.rotation.x += v * 0.55 * dt * 2;
        if (this.on === 'board') { const u = p.trick > 0 ? Math.min(1, p.trick / 0.5) : 0; this.model.g.rotation.z = u * Math.PI * 2; this.model.g.position.y = u ? 0.12 : 0; }
      }
      if (this.on === 'hover' && this.model) { const u = p.trick > 0 ? Math.min(1, p.trick / 0.5) : 0; this.model.g.rotation.z = u * Math.PI * 2; this.model.g.position.y = hoverBob(this.t) + (u ? 0.12 : 0); if (p.waterY != null && v > 4 && kid.y < p.waterY + 0.4 && this.puff <= 0) { this.puff = 0.05; sp.burst(new THREE.Vector3(kid.x - Math.sin(p.facing) * 0.5, p.waterY + 0.05, kid.z - Math.cos(p.facing) * 0.5), 3, [0xbfeaff, 0x8fd4f5, 0xffffff], 2 + v * 0.08, 0.1, -7); } }
      this.puff -= dt;
      // snow flies up from the edge in the turns
      if ((this.on === 'snowboard' || this.on === 'skis') && p.grounded && p.onSnow && v > 5 && this.puff <= 0 && !p.boosting) { this.puff = 0.03; const s = -Math.sign(p.lean || 1); sp.burst(new THREE.Vector3(kid.x - Math.sin(p.facing) * 0.6 + Math.cos(p.facing) * s * 0.3, kid.y + 0.1, kid.z - Math.cos(p.facing) * 0.6 - Math.sin(p.facing) * s * 0.3), Math.abs(p.lean) > 0.2 ? 4 : 1, [0xdfe9f8, 0xc4d4ea], 1.2 + Math.abs(p.lean) * 4, 0.12, -5); }
      // sparks fly where the board scrapes along
      if (p.grinding && this.puff <= 0) { this.puff = 0.025; const f = p.facing; sp.burst(new THREE.Vector3(kid.x - Math.sin(f) * 0.3, kid.y + 0.06, kid.z - Math.cos(f) * 0.3), 4, [0xffe08a, 0xffb02e, 0xffffff], 3.2, 0.07, -9); }
      this.rocket(p.boosting && !!this.on);
      if (p.boosting && this.on && this.puff <= 0) { this.puff = 0.04; sp.burst(new THREE.Vector3(kid.x - Math.sin(p.facing) * 0.8, kid.y + 0.15, kid.z - Math.cos(p.facing) * 0.8), 2, [0xff8a3c, 0xffc928, 0xffffff], 1.2, 0.11, 0); }
      // dust from four big tyres, snow from the track
      if ((this.on === 'quad' || this.on === 'sled') && p.grounded && v > 9 && this.puff <= 0 && !p.boosting) { this.puff = 0.05; const f = p.facing, w = Math.random() < 0.5 ? 0.45 : -0.45, snow = p.onSnow; sp.burst(new THREE.Vector3(kid.x - Math.sin(f) * 0.9 + Math.cos(f) * w, kid.y + 0.12, kid.z - Math.cos(f) * 0.9 - Math.sin(f) * w), snow ? 4 : 1, snow ? [0xdfe9f8, 0xc4d4ea, 0xffffff] : [0xcdb58c, 0xb59f78], snow ? 2.2 : 0.9, 0.13, snow ? -5 : -1); }
      if (this.on === 'moto' && v > 14 && this.puff <= 0) { this.puff = 0.05; sp.burst(new THREE.Vector3(kid.x - Math.sin(p.facing) * 1.1, kid.y + 0.4, kid.z - Math.cos(p.facing) * 1.1), 2, [0xff8a3c, 0xffc928], 1, 0.1, 0); }
      if (this.jetM) for (const f of this.jetM.flames!) { f.visible = p.jetFlying; f.scale.set(1, (0.4 + p.jetThrust * 1.2) * (0.85 + Math.random() * 0.3), 1); }
      if (p.jetFlying && p.jetThrust > 0.6 && this.puff <= 0) { this.puff = 0.06; sp.burst(new THREE.Vector3(kid.x - Math.sin(p.facing) * 0.4, kid.y + 0.4, kid.z - Math.cos(p.facing) * 0.4), 2, [0xffc928, 0xff8a3c, 0xffffff], 0.8, 0.12, -4); }
    }
    for (const q of this.parked) {
      if (!q.ready) { if (q.spot) continue; let y = this.k.groundAt(q.pos.x, q.pos.z); if (y == null) continue; if (y > 0.1 && Math.max(Math.abs(q.pos.x), Math.abs(q.pos.z)) < 225) y = 0; /* under a shop's awning */ q.ready = true; q.pos.y = q.home.y = y; q.m.g.position.y = y; this.stand(q); q.m.g.visible = true; }
      // left far away: after a while it is back in its usual place
      if (!q.used && (q.owner || q.pos.distanceToSquared(q.home) > 9)) { q.awayT = q.pos.distanceTo(kid) > 110 ? q.awayT + dt : 0; if (q.awayT > 20) { q.awayT = 0; if (q.owner) { q.ready = false; q.pos.set(0, -999, 0); this.group.remove(q.m.g); } else { q.pos.copy(q.home); q.yaw = q.homeYaw; q.m.g.position.copy(q.home); this.stand(q); } } }
    }
    for (let i = this.parked.length - 1; i >= 0; i--) if (this.parked[i].pos.y < -900) this.parked.splice(i, 1);
    for (const r of this.riders) this.roll(r, dt, kid, out);
  }

  private roll(r: Rider, dt: number, kid: THREE.Vector3, out: boolean) {
    const d = Math.hypot(r.pos.x - kid.x, r.pos.z - kid.z), fly = r.kind === 'jet';
    r.hop = Math.max(0, r.hop - dt); r.hi -= dt;
    if (r.lent) {
      r.lentT += dt; if (r.lentT > 25 && d > 80) { r.lent = false; r.v.g.visible = true; }
    } else {
      const to = r.pts[r.i], dx = to.x - r.pos.x, dz = to.z - r.pos.z, dd = Math.hypot(dx, dz);
      if (dd < (fly ? 6 : 1.2)) r.i = (r.i + 1) % r.pts.length;
      // it stops for a child on foot who comes close (the jetpack monster floats down to say hello)
      const near = out && !this.on && !this.jet && d < (fly ? 16 : 6.5) && !(packs(r.kind) && this.lentBefore.includes(r.kind));
      const top = near ? 0 : r.town && signals ? signals.limit(r.sig ??= {}, r.pos.x, r.pos.z, r.yaw, 0.9, r.now, r.sp, dt) : r.sp; // red lights and stop signs
      r.now += (top - r.now) * Math.min(1, dt * (top < r.now ? 5 : 1.5));
      const want = near && r.now < 1.5 ? Math.atan2(kid.x - r.pos.x, kid.z - r.pos.z) : Math.atan2(dx, dz), a = Math.atan2(Math.sin(want - r.yaw), Math.cos(want - r.yaw)), st = a * Math.min(1, dt * (fly ? 2 : 4.5));
      if (!near || r.now > 1.5 || packs(r.kind)) r.yaw += st;
      r.lean += (Math.max(-0.4, Math.min(0.4, (st / Math.max(dt, 1e-3)) * r.now * 0.03)) - r.lean) * Math.min(1, dt * 6);
      r.pos.x += (dx / (dd || 1)) * r.now * dt; r.pos.z += (dz / (dd || 1)) * r.now * dt;
      if (r.town) { // a parked car in the way: over to the middle of the street and back again
        const fx = Math.sin(r.yaw), fz = Math.cos(r.yaw), mid = r.pts[0], opp = r.pts[4], sg = Math.sign(((mid.x + opp.x) / 2 - r.pos.x) * fz - ((mid.z + opp.z) / 2 - r.pos.z) * fx) || 1; let block = false; for (let q = 1; q < 9 && !block; q += 2) block = this.carAt(r.pos.x + fx * q + sg * fz * r.side, r.pos.z + fz * q - sg * fx * r.side);
        const to2 = block ? 2.5 : 0, st2 = Math.max(-1.6 * dt, Math.min(3.4 * dt, to2 - r.side)); r.side += st2; r.pos.x -= sg * fz * st2; r.pos.z += sg * fx * st2;
      }
      if (fly) { const gy = near ? kid.y + 0.7 : to.y; r.pos.y += Math.max(-9 * dt, Math.min(9 * dt, gy - r.pos.y)); }
      if (near && r.hi <= 0 && d < 9) { r.hi = 45; say(r.kind === 'jet' ? 'Hi down there! Want to fly?' : 'Hi! Want a turn?', monsterVoice(r.m.seed, r.m.size)); }
    }
    const far = d > 130; if (far) return; // the culler hides it out there
    const y = r.pos.y + (r.lent ? 0 : SIT[r.kind]), G = r.m.g as THREE.Group, stop = r.now < 1.5;
    G.position.set(r.pos.x, y, r.pos.z);
    const saddle = stands(r.kind) && r.kind !== 'scooter';
    if (r.kind === 'hover') G.position.y += hoverBob(this.t + r.ph);
    if (saddle && !r.lent) { G.position.x -= Math.sin(r.yaw) * 0.25; G.position.z -= Math.cos(r.yaw) * 0.25; }
    G.rotation.set(0, r.yaw + ((r.kind === 'board' || r.kind === 'hover') && !stop ? 0.9 : 0), 0);
    poseMonster(r.m, this.t + r.ph, { emo: stop ? 'happy' : 'laugh', tilt: -r.lean, lean: saddle || r.kind === 'scooter' ? 0.16 : r.kind === 'jet' && !stop ? 0.35 : 0, waveR: stop ? 0.5 + 0.5 * Math.sin(this.t * 7) : 0, cheer: r.hop, hop: r.lent ? Math.abs(Math.sin(this.t * 4)) * 0.12 : 0, lookAt: stop ? [kid.x, kid.y + 1.3, kid.z] : undefined });
    if (r.lent) return;
    const V = r.v; V.g.rotation.order = 'YXZ';
    if (r.kind === 'jet') {
      V.g.scale.setScalar(1.25); V.g.position.set(r.pos.x - Math.sin(r.yaw) * 0.62, y + r.m.top * 0.72 * 0.55, r.pos.z - Math.cos(r.yaw) * 0.62); V.g.rotation.set(stop ? 0 : 0.35, r.yaw, 0);
      for (const f of V.flames!) { f.visible = true; f.scale.set(1, 0.6 + Math.random() * 0.5, 1); }
    } else {
      V.g.position.copy(r.pos); if (r.kind === 'hover') V.g.position.y += hoverBob(this.t + r.ph); V.g.rotation.set(0, r.yaw, -r.lean);
      for (const w of V.wheels) w.rotation.x += (r.now / 0.38) * dt; if (V.pedals) V.pedals.rotation.x += r.now * 1.1 * dt;
    }
  }
}
