// The rides that turn and swing: the giant wheel, the merry-go-round, the flying swings, the
// pirate ship, the big drop and the spinning cups. Monsters ride them all day; the child takes a
// free place. Each one is a couple of drawn shapes however many seats it has.
import * as THREE from 'three';
import { Run, TICK, pack, together, unpack, type Place, type Shared } from './together';
import { Kit } from '../kit';
import { LAND, PAVE, bulbs, shine, type Hands, type ParkRide, type ParkTools, type Riders, type Seat, type View } from './ride';

const PAL = [0xff5ca8, 0xffc928, 0x3d8bff, 0x5cffb0, 0xb388ff, 0xff8a3c, 0x5ce1e6], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0);
const ease = (u: number) => { u = THREE.MathUtils.clamp(u, 0, 1); return u * u * (3 - 2 * u); };

abstract class Spin implements ParkRide, Shared {
  abstract name: string; abstract verb: string; abstract at: THREE.Vector3; abstract out: THREE.Vector3; done = false; readonly group = new THREE.Group(); run!: Run;
  protected m = new THREE.Matrix4(); protected q = new THREE.Quaternion(); protected qb = new THREE.Quaternion(); protected p = new THREE.Vector3(); protected s = new THREE.Vector3(1, 1, 1);
  // ---------- the same in every browser: these numbers and nothing else say where everything is ----------
  /** how hard it is going, 0..1; how long the ride has lasted */ protected pow = 1; protected t = 0; protected on = 0; protected secs = 40; /** slowing down to let the children out */ protected quit = false;
  /** 0 = it goes by itself, with monsters; 1 = a ride with children; 2 = it stands (or comes to a stop) and waits for them */ protected mode = 0; protected wait = 0; /** which cabin, pony or cup each seat is in */ protected spots = [0, 0];
  protected keys = ['pow', 't', 'on', 'quit', 'mode', 'wait', 'spots'];
  save() { return pack(this, this.keys); }
  load(l: number[]) { unpack(this, this.keys, l); this.show(); }
  tick() { const dt = TICK; this.t += dt; if (this.mode === 1) { this.on += dt; if (this.on > this.secs) this.quit = true; } this.pow += THREE.MathUtils.clamp((this.mode === 1 && this.quit ? 0 : 1) - this.pow, -dt * 0.45, dt * 0.3); if (this.mode === 2 && this.still && (this.wait += dt) > 30) this.end(); this.move(dt); if (this.mode === 1 && this.quit && this.over) this.end(); }
  /** the ride is over: it goes on with monsters */ protected end() { this.mode = 0; this.quit = false; this.wait = 0; }
  /** it leaves, with children in it */ protected go() { this.mode = 1; this.on = 0; this.quit = false; this.wait = 0; }
  protected hold() { this.mode = 2; this.wait = 0; }
  protected abstract move(dt: number): void; /** puts the moving parts where the numbers say */ protected abstract show(): void;
  /** it stands: the children can get in */ protected get still() { return true; } /** it has stopped after a ride */ protected get over() { return this.pow < 0.02; }
  // ---------- this child ----------
  protected get me() { return Math.max(0, this.run.seat); } protected get mine() { return this.spots[this.me]; } private rode = false; /** 0..1: a friend sits on the same bench, so both move aside */ protected pair = 0;
  constructor(parent: THREE.Object3D) { parent.add(this.group); }
  /** once it is built */ share() { this.run = new Run(this.name.replace(/^the /, '').replace(/ /g, '-'), this.name, this, together); this.run.at.copy(this.at); this.run.where = (n, o) => { this.seatOf(n, o); return this.seen; }; return this; } protected seen = true;
  ready(_kid: THREE.Vector3) { const r = this.run; if (this.mode === 2) return this.still; if (!r.friend) r.change(() => this.hold()); return false; }
  begin() { this.done = false; this.rode = false; }
  /** "Get off": with a friend on board the ride goes on for them */
  stop() { if (this.run.friend || this.mode !== 1) this.done = true; else this.run.change(() => { this.quit = true; }); }
  step(dt: number, on: boolean, hands: Hands, near = true) {
    this.seen = near; const r = this.run; r.step(!near); if (near) this.show(); this.pair += ((this.together ? 1 : 0) - this.pair) * Math.min(1, dt * 6); if (on) this.ride(hands);
  }
  /** both sit in the same cabin or on the same bench */ protected get together() { return this.run.sits(0) && this.run.sits(1); }
  protected ride(hands: Hands) { if (this.mode === 1) this.rode = true; else if (this.rode) this.done = true; else if (this.mode === 2) { if (this.run.leave(hands.push)) this.run.change(() => this.go()); } else this.run.change(() => this.hold()); }
  /** nobody left in it: the monsters go on */ leftBy(_n: number) { if (this.mode && !this.run.coming) this.run.change(() => this.end()); }
  seat(o: Seat) { this.seatOf(this.me, o); }
  abstract seatOf(n: number, o: Place): void; abstract view(): View; abstract draw(dt: number, r: Riders): void;
  protected many(k: Kit, n: number, mat?: THREE.Material) { const o = new THREE.InstancedMesh(k.geo(), mat ?? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(o); return shine(o, 0.35); }
}

/** The giant wheel: from the top you see the mountains, the jungle and the sea. */
export class Wheel extends Spin {
  name = 'the giant wheel'; verb = 'Ride the giant wheel'; at: THREE.Vector3; out: THREE.Vector3; private a = 0; private hub: THREE.Vector3; private wheel = new THREE.Group(); private cabins: THREE.InstancedMesh; readonly R = 34; readonly N = 16;
  constructor(parent: THREE.Object3D, k: ParkTools, x: number, z: number) {
    super(parent); const R = this.R; this.hub = V(x, LAND + R + 6.2, z); this.at = V(x + 6, PAVE, z); this.out = V(x + 7.5, PAVE, z + 3); this.secs = 1e9;
    const f = new Kit(), H = this.hub.y - LAND; f.origin(x, LAND, z);
    for (const s of [-1, 1]) { for (const e of [-1, 1]) { const l = Math.hypot(H, 15); f.cyl(0.45, 0.8, l, 0xcfcbe2, s * 4.2, H / 2, e * 7.5, { rx: -e * Math.atan2(15, H) }, 12).cyl(1.6, 2, 0.8, 0x7a5cff, s * 4.2, 0.4, e * 15, {}, 14); } f.box(0.5, 0.5, 13, 0x7a5cff, s * 4.2, H * 0.55, 0).cyl(1.5, 1.5, 0.6, 0xffc928, s * 4.2, H, 0, { rz: Math.PI / 2 }, 20); k.solid(x + s * 4.2, 1, z + 15, 1.6, 2, 1.6); k.solid(x + s * 4.2, 1, z - 15, 1.6, 2, 1.6); }
    f.cyl(0.6, 0.6, 9.4, 0xffc928, 0, H, 0, { rz: Math.PI / 2 }, 14).box(7, 0.5, 9, 0xb388ff, 3.4, 0.25, 0).box(2.2, 0.26, 9, 0xffc928, 7.8, 0.13, 0); shine(f.mesh(this.group)); k.solid(x + 3.4, 0, z, 3.5, 0.28, 4.5);
    const w = new Kit(), b = new Kit(true);
    for (const s of [-1.5, 1.5]) { w.add(new THREE.TorusGeometry(R, 0.26, 7, 90).rotateY(Math.PI / 2), 0xff5ca8, s, 0, 0).add(new THREE.TorusGeometry(R * 0.62, 0.16, 6, 70).rotateY(Math.PI / 2), 0x5ce1e6, s, 0, 0).add(new THREE.TorusGeometry(R * 0.22, 0.2, 6, 40).rotateY(Math.PI / 2), 0xffc928, s, 0, 0); }
    for (let i = 0; i < this.N; i++) { const a = (i / this.N) * TAU; for (const s of [-1.5, 1.5]) w.box(0.16, R, 0.16, i % 2 ? 0xcfcbe2 : 0xb388ff, s, Math.sin(a) * R / 2, Math.cos(a) * R / 2, { rx: Math.PI / 2 - a }); w.box(3.6, 0.2, 0.2, 0xcfcbe2, 0, Math.sin(a) * R, Math.cos(a) * R);
      for (let q = 3; q < 14; q++) { const r = (R * q) / 14; for (const s of [-1.66, 1.66]) b.ball(0.2, PAL[(i + q) % 7], s, Math.sin(a) * r, Math.cos(a) * r); } for (let q = 0; q < 6; q++) { const c = a + (q / 6) * (TAU / this.N); for (const s of [-1.8, 1.8]) b.ball(0.27, PAL[q % 7], s, Math.sin(c) * R, Math.cos(c) * R); } }
    // a monster's face in the middle, on both sides
    for (const s of [-1, 1]) { w.cyl(6.2, 6.2, 0.5, 0x58c86a, s * 2.1, 0, 0, { rz: Math.PI / 2 }, 36); for (const e of [-1, 1]) { w.ball(1.7, 0xffffff, s * 2.5, 1.7, e * 2.1, { sx: 0.4 }).ball(0.8, 0x1b1b2f, s * 3.0, 1.6, e * 2.0, { sx: 0.4 }).cone(0.9, 2.6, 0xffc928, s * 2.1, 6.8, e * 3.2, { rx: e * 0.4 }); } w.add(new THREE.TorusGeometry(2.6, 0.32, 8, 26, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2), 0x7a1f3a, s * 2.4, -0.9, 0); for (const e of [-1, 0, 1]) w.cone(0.4, 0.9, 0xfff6df, s * 2.5, -2.9 + Math.abs(e) * 0.5, e * 1.3, { rx: Math.PI }); }
    this.wheel.position.copy(this.hub); shine(w.mesh(this.wheel, { roughness: 0.45 })); b.mesh(this.wheel).material = bulbs.m; this.group.add(this.wheel);
    const c = new Kit(); c.cyl(0.07, 0.07, 2.7, 0xcfcbe2, 0, -1.35, -1.15, {}, 6).cyl(0.07, 0.07, 2.7, 0xcfcbe2, 0, -1.35, 1.15, {}, 6).cyl(0.07, 0.07, 2.3, 0xcfcbe2, 0, 0, 0, { rx: Math.PI / 2 }, 6).cyl(0.1, 0.1, 2.6, 0xcfcbe2, 0, 0, 0, { rz: Math.PI / 2 }, 6).cyl(1.35, 1.05, 0.95, 0xffffff, 0, -2.65, 0, {}, 18).add(new THREE.TorusGeometry(1.36, 0.1, 8, 24).rotateX(Math.PI / 2), 0xe2d3b4, 0, -2.17, 0).box(1.7, 0.16, 0.7, 0xe2d3b4, -0.35, -2.42, 0, { ry: Math.PI / 2 });
    this.cabins = this.many(c, this.N); const q = new THREE.Color(); for (let i = 0; i < this.N; i++) this.cabins.setColorAt(i, q.set(PAL[i % 7]));
  }
  private spot(i: number, o: THREE.Vector3) { const a = this.a + (i / this.N) * TAU; return o.set(this.hub.x, this.hub.y + Math.sin(a) * this.R, this.hub.z + Math.cos(a) * this.R); }
  private low(i: number) { const a = this.a + (i / this.N) * TAU + Math.PI / 2; return Math.atan2(Math.sin(a), Math.cos(a)); }
  private hurry = 1; private from = 0; protected keys = ['pow', 't', 'on', 'quit', 'mode', 'wait', 'spots', 'a', 'hurry'];
  protected get still() { return this.hurry === 0; } protected get together() { return super.together && this.spots[0] === this.spots[1]; }
  /** Nobody on it: the next free cabin comes down quickly and the wheel stands still, so a friend can get into the same one. A friend up there: the next free cabin that comes by. */
  ready() {
    const r = this.run; if (this.mode === 2 && this.still) return true;
    if (!r.friend) { if (this.mode !== 2) r.change(() => { this.hold(); this.hurry = 5; }); return false; }
    const n = r.free(); if (n < 0) return false; for (let i = 0; i < this.N; i += 2) if (i !== this.spots[1 - n] && Math.abs(this.low(i) + 0.03) < 0.1) { r.change(() => { this.spots[n] = i; this.hurry = 1; this.quit = false; }); return true; } return false;
  }
  begin() { super.begin(); this.from = this.a; }
  protected go() { super.go(); this.hurry = 1; } protected end() { super.end(); this.hurry = 1; }
  stop() { if (this.run.friend) this.done = true; else this.run.change(() => { this.hurry = 5; this.quit = true; }); }
  protected move(dt: number) {
    this.pow = 1; this.a += 0.13 * this.hurry * dt; if (this.mode === 2 && this.hurry > 0) for (let i = 0; i < this.N; i += 2) if (Math.abs(this.low(i) + 0.03) < 0.03) { this.hurry = 0; this.spots.fill(i); }
  }
  protected show() { this.wheel.rotation.x = -this.a; }
  protected get over() { return false; }
  /** once all the way round (or down again after "Get off"), each child for themselves */
  protected ride(h: Hands) { const d = this.a - this.from, low = Math.abs(this.low(this.mine)) < 0.06; if (this.mode === 2) { if (this.run.leave(h.push)) this.run.change(() => this.go()); this.from = this.a; } else if (low && (d > TAU - 0.15 || this.quit && d > 0.4)) { this.done = true; if (!this.run.friend) this.run.change(() => this.end()); } }
  seatOf(n: number, o: Place) { this.spot(this.spots[n], o.p); o.p.y -= 1.62; o.p.x -= 0.2; o.p.z += (n ? -1 : 1) * 0.38 * this.pair; o.h = Math.PI / 2; o.q = null; }
  view(): View { const p = this.spot(this.mine, V(0, 0, 0)); p.y -= 2.0; return { p, h: Math.PI / 2, v: 4, far: 3, chase: true, pitch: 0.3 }; }
  draw(_dt: number, r: Riders) { for (let i = 0; i < this.N; i++) { this.spot(i, this.p); const a = Math.sin(this.t * 0.9 + i) * 0.05; this.cabins.setMatrixAt(i, this.m.compose(this.p, this.q.setFromAxisAngle(V(1, 0, 0), a), this.s)); if (i % 2) { this.p.y -= 2.35; r.ride(i >> 1, this.p, this.qb.setFromAxisAngle(UP, Math.PI / 2)); } } this.cabins.instanceMatrix.needsUpdate = true; }
}

/** The merry-go-round: twelve fluffy critters that gallop up and down. */
export class Carousel extends Spin {
  name = 'the merry-go-round'; verb = 'Ride the merry-go-round'; at: THREE.Vector3; out: THREE.Vector3; private a = 0; private top = new THREE.Group(); private pets: THREE.InstancedMesh; private c: THREE.Vector3; readonly N = 14; secs = 1e9;
  constructor(parent: THREE.Object3D, k: ParkTools, x: number, z: number) {
    super(parent); this.c = V(x, PAVE, z); this.at = V(x + 10.6, PAVE, z); this.out = V(x + 12.4, PAVE, z);
    const f = new Kit(), g = new Kit(), b = new Kit(true); f.origin(x, PAVE, z); f.cyl(9.6, 9.9, 0.4, 0xd65f96, 0, 0.1, 0, {}, 40).cyl(9.9, 10.1, 0.2, 0xe2d3b4, 0, 0.05, 0, {}, 40); shine(f.mesh(this.group)); k.round(x, 0, z, 9.6, 0.3); k.round(x, 3, z, 2.2, 3);
    g.cyl(9.3, 9.3, 0.12, 0xb98a5a, 0, 0.36, 0, {}, 40).cyl(1.9, 2.2, 5.2, 0xe2d3b4, 0, 3, 0, {}, 12);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.box(0.82, 3.2, 0.1, [0x7fd8ff, 0xffe08a][i % 2], Math.sin(a) * 2.02, 3, Math.cos(a) * 2.02, { ry: a }).ball(0.18, 0xffc928, Math.sin(a + 0.26) * 2.1, 4.8, Math.cos(a + 0.26) * 2.1); }
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, wedge = new THREE.ConeGeometry(10, 3.4, 1, 1, true, 0, TAU / 20); g.add(wedge, i % 2 ? 0xe2d3b4 : 0xff5ca8, 0, 7.1, 0, { ry: a }); wedge.rotateY(0); g.box(3.05, 0.95, 0.12, i % 2 ? 0x7a5cff : 0xffc928, Math.sin(a) * 9.75, 5.2, Math.cos(a) * 9.75, { ry: a }); for (let q = -1; q <= 1; q++) b.ball(0.21, PAL[(i + q + 7) % 7], Math.sin(a + q * 0.1) * 9.9, 5.25, Math.cos(a + q * 0.1) * 9.9); b.ball(0.2, 0xffe9a8, Math.sin(a) * 6.4, 5.0, Math.cos(a) * 6.4); }
    g.ball(0.8, 0xffc928, 0, 9.2, 0).cone(0.5, 1.6, 0xff5ca8, 0, 10.4, 0); shine(g.mesh(this.top, { side: THREE.DoubleSide, roughness: 0.85 })); b.mesh(this.top).material = bulbs.m; this.top.position.copy(this.c); this.group.add(this.top);
    // the critter: a woolly pony with a horn, ready to gallop (white takes each one's own colour)
    const p = new Kit(); p.ball(0.62, 0xffffff, 0, 0, 0, { sx: 0.72, sy: 0.72, sz: 1.35 }).ball(0.36, 0xffffff, 0, 0.62, 0.86, { sy: 1.1 }).cyl(0.2, 0.3, 0.7, 0xffffff, 0, 0.36, 0.66, { rx: 0.45 }).ball(0.24, 0xe2d3b4, 0, 0.5, 1.16).cone(0.09, 0.5, 0xffe14d, 0, 1.15, 0.95, { rx: 0.3 }).box(0.62, 0.12, 0.62, 0xffe14d, 0, 0.44, -0.12).box(0.56, 0.3, 0.1, 0xffe14d, 0, 0.6, -0.44).cyl(0.05, 0.05, 6.2, 0xffd76a, 0, 1.6, 0.3, {}, 8);
    for (const s of [-1, 1]) { p.ball(0.12, 0xffffff, s * 0.2, 0.74, 1.08).ball(0.065, 0x1b1b2f, s * 0.21, 0.75, 1.18).cone(0.1, 0.28, 0xffffff, s * 0.22, 1.02, 0.78, { rz: -s * 0.3 }).cyl(0.1, 0.13, 0.72, 0xffffff, s * 0.27, -0.5, 0.62, { rx: -0.7 }).cyl(0.1, 0.13, 0.72, 0xffffff, s * 0.27, -0.5, -0.6, { rx: 0.7 }).ball(0.13, 0x3a3560, s * 0.27, -0.78, 0.88).ball(0.13, 0x3a3560, s * 0.27, -0.78, -0.86); }
    for (let i = 0; i < 5; i++) p.ball(0.17, 0xff8fc7, 0, 0.95 - i * 0.14, 0.72 - i * 0.12).ball(0.16 - i * 0.015, 0xff8fc7, 0, 0.2 + i * 0.06, -0.92 - i * 0.12);
    this.pets = this.many(p, this.N); const q = new THREE.Color(); for (let i = 0; i < this.N; i++) this.pets.setColorAt(i, q.set([0xcfcfe0, 0xf09cc6, 0x8cc4f0, 0xb39cf0, 0x8fdcb8, 0xf0cc6c, 0xf09c74][i % 7]));
  }
  /** it runs wild in a story: how fast it turns then (radians a second); null = as always */ story: number | null = null;
  /** where pony `i` is right now; gives back which way it looks */ spot(i: number, o: THREE.Vector3) { const out = i % 2 === 0, a = this.a + (i / this.N) * TAU, r = out ? 7.9 : 5.3; o.set(this.c.x + Math.sin(a) * r, this.c.y + 1.75 + Math.sin(this.t * 2.6 + i * 1.9) * 0.42 * (0.3 + 0.7 * this.pow), this.c.z + Math.cos(a) * r); return a + Math.PI / 2; }
  // it never stops for anybody: get on any time, the second child gets the pony beside the first one's
  protected keys = ['pow', 't', 'on', 'quit', 'mode', 'wait', 'spots', 'turn']; private turn = 0; /** how far a story has turned it more than the family's clock says */ private more = 0; private time = 0;
  ready(kid: THREE.Vector3) { const r = this.run, n = r.free(); if (n < 0) return false; let to = this.spots[1 - n] + 1; if (!r.friend) { let bd = 1e9; for (let i = 0; i < this.N; i += 4) { this.spot(i, this.p); const d = (this.p.x - kid.x) ** 2 + (this.p.z - kid.z) ** 2; if (d < bd) { bd = d; to = i; } } } r.change(() => { if (this.mode !== 1) this.go(); this.quit = false; this.spots[n] = to % this.N; }); return true; }
  begin() { super.begin(); this.time = 0; }
  protected ride(_h: Hands) { this.time += TICK; if (this.mode !== 1) this.done = true; else if (this.time > 34 && !this.quit) this.stop(); }
  protected move(dt: number) { this.turn += dt * 0.52 * this.pow; if (this.story != null) this.more += dt * (this.story - 0.52 * this.pow); else if (this.more) { this.more = Math.atan2(Math.sin(this.more), Math.cos(this.more)); this.more -= Math.sign(this.more) * Math.min(Math.abs(this.more), dt * 0.25); } this.a = this.turn + this.more; }
  protected show() { this.a = this.turn + this.more; this.top.rotation.y = this.a; }
  seatOf(n: number, o: Place) { o.h = this.spot(this.spots[n], o.p); o.p.y += 0.62; o.p.x -= Math.sin(o.h) * 0.12; o.p.z -= Math.cos(o.h) * 0.12; o.q = null; }
  view(): View { const p = V(0, 0, 0), h = this.spot(this.mine, p); p.y = this.c.y + 1.3; return { p, h: h + 2.1, v: 4, far: 1, chase: true, pitch: 0.16 }; }
  draw(_dt: number, r: Riders) { for (let i = 0; i < this.N; i++) { const h = this.spot(i, this.p); this.pets.setMatrixAt(i, this.m.compose(this.p, this.q.setFromAxisAngle(UP, h), this.s)); if (i % 4 && this.story == null && !(i === this.spots[0] && this.run.sits(0)) && !(i === this.spots[1] && this.run.sits(1))) { this.p.y += 0.42; r.ride(i, this.p, this.q, 0.8); } } this.pets.instanceMatrix.needsUpdate = true; }
}

/** Flying swings: the faster it goes the higher and wider they fly. */
export class Swings extends Spin {
  name = 'the flying swings'; verb = 'Ride the flying swings'; at: THREE.Vector3; out: THREE.Vector3; secs = 36; private a = 0; private w = 0.9; private c: THREE.Vector3; private top = new THREE.Group(); private chairs: THREE.InstancedMesh; readonly N = 14; private th = 0.9; private T = V(0, 0, 0); private U = V(0, 0, 0); private S = V(0, 0, 0);
  constructor(parent: THREE.Object3D, k: ParkTools, x: number, z: number) {
    super(parent); this.c = V(x, PAVE, z); this.at = V(x + 9, PAVE, z); this.out = V(x + 16, PAVE, z);
    const f = new Kit(), g = new Kit(), b = new Kit(true); f.origin(x, PAVE, z); f.cyl(9.5, 9.7, 0.14, 0x7fd8ff, 0, 0.04, 0, {}, 40).cyl(1.6, 2.2, 1.4, 0xff8a3c, 0, 0.7, 0, {}, 20).cyl(0.9, 1.3, 14, 0xe2d3b4, 0, 7.5, 0, {}, 20); for (let i = 0; i < 9; i++) f.add(new THREE.TorusGeometry(1.15 - i * 0.03, 0.12, 6, 26).rotateX(Math.PI / 2), PAL[i % 7], 0, 2 + i * 1.35, 0); shine(f.mesh(this.group)); k.round(x, 4, z, 2, 4);
    g.cyl(6.6, 3.2, 1.6, 0x7a5cff, 0, 0, 0, {}, 28).cyl(6.7, 6.7, 0.5, 0xffc928, 0, 0.95, 0, {}, 28).cone(5.4, 2.2, 0xff5ca8, 0, 2.2, 0, {}, 28).ball(0.7, 0xffc928, 0, 3.6, 0); for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; b.ball(0.24, PAL[i % 7], Math.sin(a) * 6.8, 0.95, Math.cos(a) * 6.8).ball(0.13, PAL[(i + 3) % 7], Math.sin(a) * 5.1, -0.4, Math.cos(a) * 5.1); }
    shine(g.mesh(this.top)); b.mesh(this.top).material = bulbs.m; this.group.add(this.top);
    const p = new Kit(); for (const s of [-1, 1]) for (const e of [-1, 1]) p.cyl(0.025, 0.025, 8, 0xc4c9d8, s * 0.42, -4, e * 0.2, {}, 4); p.box(0.9, 0.12, 0.66, 0xffffff, 0, -8, 0).box(0.9, 0.7, 0.1, 0xffffff, 0, -7.65, -0.33).cyl(0.05, 0.05, 0.95, 0xffc928, 0, -7.45, 0.34, { rz: Math.PI / 2 }, 6);
    this.chairs = this.many(p, this.N); const q = new THREE.Color(); for (let i = 0; i < this.N; i++) this.chairs.setColorAt(i, q.set(PAL[i % 7]));
  }
  /** a chair's hanging point, and which way it hangs */
  private hang(i: number, o: THREE.Vector3) { const a = this.a + (i / this.N) * TAU, sx = Math.sin(a), sz = Math.cos(a), th = this.th; o.set(this.c.x + sx * 6.1, this.c.y + 14.9 + this.lift, this.c.z + sz * 6.1); this.T.set(sz, 0, -sx); this.U.set(-sx * Math.sin(th), Math.cos(th), -sz * Math.sin(th)); this.S.crossVectors(this.U, this.T); this.q.setFromRotationMatrix(this.m.makeBasis(this.S, this.U, this.T)); }
  private get lift() { return -3.9 + 5.6 * ease(this.w / 1.15); }
  protected keys = ['pow', 't', 'on', 'quit', 'mode', 'wait', 'spots', 'a', 'w', 'th']; protected spots = [0, 1];
  protected get still() { return this.w < 0.25; } protected get over() { return this.w < 0.06; } protected go() { super.go(); this.pow = 0.3; }
  protected move(dt: number) { const hold = this.mode === 2, want = hold ? 0 : this.pow * 1.15; this.w += THREE.MathUtils.clamp(want - this.w, -dt * (hold ? 0.9 : 0.5), dt * 0.2); this.a += this.w * dt; let th = this.th; for (let i = 0; i < 3; i++) th = Math.atan(this.w * this.w * (6.1 + 8 * Math.sin(th)) / 9.81); this.th += (th - this.th) * Math.min(1, dt * 2); }
  protected show() { this.top.position.set(this.c.x, this.c.y + 15.4 + this.lift, this.c.z); this.top.rotation.y = this.a; }
  seatOf(n: number, o: Place) { this.hang(this.spots[n], o.p); o.p.addScaledVector(this.U, -7.3); o.q = (o.q ?? new THREE.Quaternion()).copy(this.q); o.h = Math.atan2(this.T.x, this.T.z); }
  view(): View { const p = V(0, 0, 0); this.hang(this.mine, p); p.addScaledVector(this.U, -7.4); return { p, h: Math.atan2(this.T.x, this.T.z), v: 6, far: 3.5, chase: true }; }
  draw(_dt: number, r: Riders) { for (let i = 0; i < this.N; i++) { this.hang(i, this.p); this.chairs.setMatrixAt(i, this.m.compose(this.p, this.q, this.s)); if (i > 1 || i && !this.run.sits(1)) r.ride(i, this.p.addScaledVector(this.U, -7.95), this.q, 0.85); } this.chairs.instanceMatrix.needsUpdate = true; }
}

/** The pirate ship: higher and higher, till it looks straight down. */
export class Ship extends Spin {
  name = 'the pirate ship'; verb = 'Ride the pirate ship'; at: THREE.Vector3; out: THREE.Vector3; secs = 34; private ph = 0; private amp = 1; private boat = new THREE.Group(); private c: THREE.Vector3;
  constructor(parent: THREE.Object3D, k: ParkTools, x: number, z: number) {
    super(parent); this.c = V(x, PAVE + 15, z); this.at = V(x + 7.4, PAVE, z); this.out = V(x + 8.8, PAVE, z);
    const f = new Kit(); f.origin(x, PAVE, z); f.box(12, 0.16, 26, 0x5ce1e6, 0, 0.02, 0); for (const s of [-1, 1]) { for (const e of [-1, 1]) f.cyl(0.35, 0.5, 16.4, 0x8a5a33, s * 4.4, 7.5, e * 3.6, { rx: -e * 0.45 }, 10); f.cyl(0.9, 0.9, 0.7, 0xffc928, s * 4.4, 15, 0, { rz: Math.PI / 2 }, 16); for (const e of [-1, 1]) k.solid(x + s * 4.4, 2, z + e * 7, 0.6, 2, 0.6); } f.cyl(0.3, 0.3, 9, 0xffc928, 0, 15, 0, { rz: Math.PI / 2 }, 10); shine(f.mesh(this.group));
    const b = new Kit(), l = new Kit(true), W = 0x9a5b2e, D = 0x7a4322; // the hull is made of ribs that get narrower and higher towards the ends
    for (let i = -8; i <= 8; i++) { const u = i / 8, w = 4.4 * Math.sqrt(1 - u * u * 0.72), y = -13.4 + u * u * 2.6; b.box(w, 0.4, 1.06, i % 2 ? W : D, 0, y, i, { rx: -u * 0.34 }); for (const s of [-1, 1]) { b.box(0.22, 1.7 + u * u, 1.06, i % 2 ? W : D, s * w / 2, y + 0.9 + u * u * 0.4, i, { rz: -s * 0.12 }).box(0.34, 0.2, 1.08, 0xffc928, s * (w / 2 + 0.08), y + 1.85 + u * u * 0.9, i); if (i % 2 === 0) l.ball(0.22, PAL[(i + 8) % 7], s * (w / 2 + 0.28), y + 1.2 + u * u * 0.6, i); } if (i && i > -8 && i % 2 === 0) b.box(w - 0.5, 0.14, 0.7, 0xff5ca8, 0, y + 0.75, i).box(w - 0.5, 0.7, 0.12, 0xff5ca8, 0, y + 1.1, i - Math.sign(i) * -0.36); }
    for (const s of [-1, 1]) for (const e of [-1, 1]) b.cyl(0.14, 0.14, 13, 0xcfcbe2, s * 2.1, -6, e * 2.6, { rx: e * 0.42, rz: s * 0.06 }, 8);
    // a monster at the front with an eye patch, a curly tail at the back
    b.ball(1.5, 0x58c86a, 0, -9.4, 8.6, { sy: 1.1 }).ball(0.55, 0xffffff, 0.55, -8.9, 9.8).ball(0.26, 0x1b1b2f, 0.6, -8.9, 10.25).ball(0.5, 0x1b1b2f, -0.55, -8.9, 9.75).box(2.9, 0.14, 0.2, 0x1b1b2f, 0, -8.6, 9.4, { rz: 0.2 }).cone(1.5, 1.2, 0x23305a, 0, -7.6, 8.6, {}, 4).ball(0.3, 0xffffff, 0, -7.6, 9.6); for (let i = 0; i < 6; i++) b.cone(0.2, 0.5, 0xfff6df, -0.8 + i * 0.32, -9.95, 9.85, { rx: Math.PI });
    shine(b.mesh(this.boat, { roughness: 0.6 })); l.mesh(this.boat).material = bulbs.m; this.boat.position.copy(this.c); this.group.add(this.boat);
  }
  private get ang() { return Math.sin(this.ph) * this.amp; }
  protected keys = ['pow', 't', 'on', 'quit', 'mode', 'wait', 'spots', 'ph', 'amp'];
  protected get still() { return this.amp < 0.04; } protected get over() { return this.amp < 0.06; } protected go() { super.go(); this.pow = 0.2; this.ph = 0; this.amp = 0; }
  protected move(dt: number) { const hold = this.mode === 2, want = hold ? 0 : this.pow * 1.5; this.amp += THREE.MathUtils.clamp(want - this.amp, -dt * (hold ? 1.2 : 0.32), dt * 0.12); this.ph += dt * (0.95 - this.amp * 0.12); }
  protected show() { this.boat.rotation.x = this.ang; }
  private spot(i: number, sx: number, o: THREE.Vector3) { const u = i / 8, y = -13.4 + u * u * 2.6 + 0.85; return o.set(sx, y, i).applyQuaternion(this.q.setFromAxisAngle(V(1, 0, 0), this.ang)).add(this.c); }
  seatOf(n: number, o: Place) { this.spot(-6.1, (n ? -0.55 : 0.55) * this.pair, o.p); o.q = (o.q ?? new THREE.Quaternion()).copy(this.q); o.p.addScaledVector(this.p.copy(UP).applyQuaternion(this.q), 0.45); o.h = 0; }
  view(): View { const o: Seat = { p: V(0, 0, 0), h: 0, q: null }; this.seat(o); return { p: o.p, h: 0, v: 0, far: 0, q: o.q!, fast: this.amp * 0.4 }; }
  draw(_dt: number, r: Riders) { let k = 0; for (const i of [-4, -2, 2, 4, 6]) for (const s of [-0.9, 0.9]) { this.spot(i, s, this.p); r.ride(k++, this.p, i > 0 ? this.qb.copy(this.q).multiply(BACK) : this.q, 0.85); } }
}
const REST = 0, UPWARD = 1, TOP = 2, FALL = 3, HOP = 4, DOWN = 5;
const BACK = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI);

/** The big drop: slowly up, a long look round, and WHOOSH. */
export class Drop extends Spin {
  name = 'the big drop'; verb = 'Ride the big drop'; at: THREE.Vector3; out: THREE.Vector3; secs = 1e9; private y = 0; private v = 0; private ph = 0; private pt = 0; private car = new THREE.Group(); private c: THREE.Vector3; readonly H = 84; onFall: (big: boolean) => void = () => {};
  constructor(parent: THREE.Object3D, k: ParkTools, x: number, z: number) {
    super(parent); this.c = V(x, PAVE, z); this.at = V(x + 5.4, PAVE, z); this.out = V(x + 6.6, PAVE, z); const H = this.H + 6, f = new Kit(), b = new Kit(true); f.origin(x, PAVE, z); b.origin(x, PAVE, z);
    f.cyl(5, 5.3, 0.3, 0xb388ff, 0, 0.1, 0, {}, 30); for (const s of [-1, 1]) for (const e of [-1, 1]) f.box(0.34, H, 0.34, 0xe2d3b4, s * 1.2, H / 2, e * 1.2); for (let y = 1.5, i = 0; y < H - 2; y += 3, i++) for (const s of [-1, 1]) { f.box(2.9, 0.18, 0.18, PAL[i % 7], 0, y, s * 1.2, { rz: i % 2 ? 0.75 : -0.75 }).box(0.18, 0.18, 2.9, PAL[(i + 2) % 7], s * 1.2, y, 0, { rx: i % 2 ? 0.75 : -0.75 }); for (const e of [-1, 1]) b.ball(0.24, PAL[i % 7], s * 1.42, y, e * 1.42); }
    f.ball(3.4, 0xff5ca8, 0, H + 2, 0); for (const [a, r] of [[0.6, 1.1], [-0.6, 1.1], [Math.PI - 0.6, 1.1], [Math.PI + 0.6, 1.1]]) f.ball(r, 0xffffff, Math.cos(a) * 2.9, H + 2.6, Math.sin(a) * 2.9).ball(0.5, 0x1b1b2f, Math.cos(a) * 3.75, H + 2.5, Math.sin(a) * 3.75); for (const s of [-1, 1]) f.cone(0.9, 3.4, 0xffc928, 0, H + 5.6, s * 2, { rx: s * 0.45 }); shine(f.mesh(this.group)); b.mesh(this.group).material = bulbs.m; k.solid(x, 4, z, 1.5, 4, 1.5);
    const g = new Kit(); g.box(3.5, 0.9, 0.35, 0x7a5cff, 0, 0.7, 1.6).box(3.5, 0.9, 0.35, 0x7a5cff, 0, 0.7, -1.6).box(0.35, 0.9, 3.5, 0x7a5cff, 1.6, 0.7, 0).box(0.35, 0.9, 3.5, 0x7a5cff, -1.6, 0.7, 0); for (let q = 0; q < 4; q++) for (let i = -1; i <= 1; i++) { const a = q * Math.PI / 2, sx = Math.sin(a), cz = Math.cos(a), px = sx * 2.1 + cz * i * 1.05, pz = cz * 2.1 - sx * i * 1.05; g.box(0.86, 0.14, 0.72, 0xffc928, px, 0.42, pz, { ry: a }).box(0.86, 1.15, 0.14, 0xff5ca8, px - sx * 0.34, 0.98, pz - cz * 0.34, { ry: a }).cyl(0.06, 0.06, 0.9, 0x23305a, px + sx * 0.3, 0.85, pz + cz * 0.3, { rz: Math.PI / 2, ry: 0 }, 6); }
    shine(g.mesh(this.car)); this.car.position.copy(this.c); this.group.add(this.car);
  }
  protected keys = ['pow', 't', 'on', 'quit', 'mode', 'wait', 'spots', 'y', 'v', 'ph', 'pt'];
  protected get still() { return this.ph === REST; } protected get over() { return this.ph === REST; }
  protected hold() { super.hold(); if (this.ph !== REST && this.ph !== DOWN) this.to(DOWN); } protected go() { super.go(); this.to(UPWARD); this.quit = false; }
  stop() { /* no way out half way up */ }
  private to(p: number) { this.ph = p; this.pt = 0; }
  protected move(dt: number) {
    this.pt += dt; const H = this.H;
    switch (this.ph) {
      case REST: this.y += (0 - this.y) * Math.min(1, dt * 4); if (this.mode === 0 && this.pt > 6) this.to(UPWARD); break;
      case UPWARD: this.v = Math.min(10, this.v + dt * 5); this.y += this.v * dt * (this.y > H - 6 ? 0.4 : 1); if (this.y >= H) { this.v = 0; this.to(TOP); } break;
      case TOP: this.y = H - Math.max(0, Math.sin(this.pt * 9)) * (this.pt > 1.6 ? 0.5 : 0); if (this.pt > 2.8) { this.v = 0; this.to(FALL); this.onFall(true); } break;
      case FALL: this.v = this.y > 17 ? this.v - 19 * dt : Math.min(-2, this.v + 62 * dt); this.y += this.v * dt; if (this.y < 5) { this.v = 15; this.to(HOP); } break;
      case HOP: this.v -= 11 * dt; this.y += this.v * dt; if (this.v < -8 || this.y < 3 && this.v < 0) this.to(DOWN); break;
      case DOWN: this.y += (0 - this.y) * Math.min(1, dt * 2.2); this.v = 0; if (this.y < 0.05) { this.to(REST); if (this.mode === 1) this.end(); } break;
    }
  }
  protected show() { this.car.position.y = this.c.y + 0.2 + this.y; }
  seatOf(n: number, o: Place) { o.p.set(this.c.x + 2.1, this.car.position.y + 0.95, this.c.z - n * 1.05); o.h = Math.PI / 2; o.q = null; }
  view(): View { return { p: V(this.c.x + 2.1, this.car.position.y + 0.6, this.c.z - this.me * 1.05), h: Math.PI / 2 + 2, v: 4, far: this.ph === FALL ? 3 : 1.5, chase: true, pitch: this.ph === TOP ? 0.55 : 0.3 }; }
  draw(_dt: number, r: Riders) { let k = 0; for (let q = 0; q < 4; q++) for (let i = -1; i <= 1; i++) { if (q === 1 && (!i || i === 1 && this.run.sits(1))) continue; const a = q * Math.PI / 2, sx = Math.sin(a), cz = Math.cos(a); r.ride(k++, this.p.set(this.c.x + sx * 2.1 + cz * i * 1.05, this.car.position.y + 0.5, this.c.z + cz * 2.1 - sx * i * 1.05), this.q.setFromAxisAngle(UP, a), 0.75); } }
}

/** The spinning cups: push left or right to spin your own cup faster. */
export class Cups extends Spin {
  name = 'the spinning cups'; verb = 'Ride the spinning cups'; at: THREE.Vector3; out: THREE.Vector3; secs = 1e9; private a = 0; private push = [0, 0]; private time = 0; private w = new Array(7).fill(1.4); private c: THREE.Vector3; private r = new Array(7).fill(0).map((_, i) => i); private cups: THREE.InstancedMesh; private plate = new THREE.Group();
  constructor(parent: THREE.Object3D, k: ParkTools, x: number, z: number) {
    super(parent); this.c = V(x, PAVE, z); this.at = V(x - 10.4, PAVE, z); this.out = V(x - 11.8, PAVE, z);
    const f = new Kit(), b = new Kit(true); f.cyl(9.6, 9.8, 0.3, 0x9be15d, 0, 0.12, 0, {}, 40); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; f.box(0.5, 0.02, 7.4, 0xe2d3b4, Math.sin(a) * 5.4, 0.28, Math.cos(a) * 5.4, { ry: a }); } f.cyl(0.9, 1.3, 1.5, 0xff8a3c, 0, 1, 0, {}, 18).ball(1.5, 0xe2d3b4, 0, 2.3, 0, { sy: 0.85 }).cone(0.3, 0.7, 0xff5ca8, 0, 3.8, 0).cyl(0.18, 0.28, 1.5, 0xe2d3b4, 1.7, 2.6, 0, { rz: -0.8 }).add(new THREE.TorusGeometry(0.7, 0.16, 8, 20), 0xe2d3b4, -1.55, 2.4, 0); for (const s of [-1, 1]) f.ball(0.34, 0xffffff, s * 0.5, 2.7, 1.15).ball(0.16, 0x1b1b2f, s * 0.5, 2.7, 1.46);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; b.ball(0.21, PAL[i % 7], Math.sin(a) * 9.75, 0.28, Math.cos(a) * 9.75); } shine(f.mesh(this.plate)); b.mesh(this.plate).material = bulbs.m; this.plate.position.copy(this.c); this.group.add(this.plate); k.round(x, 0, z, 9.6, 0.2); k.round(x, 2, z, 1.4, 2);
    const p = new Kit(); p.cyl(1.5, 1.05, 1.05, 0xffffff, 0, 0.75, 0, {}, 22).add(new THREE.TorusGeometry(1.5, 0.1, 8, 26).rotateX(Math.PI / 2), 0xe2d3b4, 0, 1.28, 0).cyl(1.95, 1.7, 0.12, 0xe2d3b4, 0, 0.14, 0, {}, 26).cyl(1.36, 1.36, 0.04, 0x8a5a6a, 0, 0.8, 0, {}, 20).add(new THREE.TorusGeometry(0.42, 0.11, 8, 18, 4.4), 0xffffff, 1.72, 0.78, 0, { rz: -2.2 }).cyl(0.09, 0.12, 0.9, 0xffc928, 0, 1.1, 0).cyl(0.42, 0.42, 0.08, 0xffc928, 0, 1.5, 0); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; p.ball(0.17, 0xff8fc7, Math.sin(a) * 1.34, 0.76, Math.cos(a) * 1.34, { sz: 0.5, ry: a }); }
    this.cups = this.many(p, 7); const q = new THREE.Color(); for (let i = 0; i < 7; i++) this.cups.setColorAt(i, q.set([0xcfcfe0, 0xf09cc6, 0x8cc4f0, 0xb39cf0, 0xf0cc6c, 0x8fdcb8, 0xf09c74][i]));
  }
  private spot(i: number, o: THREE.Vector3) { const a = this.a + (i / 7) * TAU; return o.set(this.c.x + Math.sin(a) * 6.3, this.c.y + 0.26, this.c.z + Math.cos(a) * 6.3); }
  // like the merry-go-round it never stops; the second child sits down across from the first one, and both can spin the cup
  protected keys = ['pow', 't', 'on', 'quit', 'mode', 'wait', 'spots', 'a', 'w', 'r', 'push'];
  ready(kid: THREE.Vector3) { const r = this.run, n = r.free(); if (n < 0) return false; let to = this.spots[1 - n]; if (!r.friend) { let bd = 1e9; for (let i = 0; i < 7; i++) { this.spot(i, this.p); const d = this.p.distanceTo(kid); if (d < bd) { bd = d; to = i; } } } r.change(() => { if (this.mode !== 1) this.go(); this.quit = false; this.spots[n] = to; this.push[n] = 0; }); return true; }
  begin() { super.begin(); this.time = 0; }
  protected ride(h: Hands) { this.time += TICK; const n = this.me, x = Math.round(THREE.MathUtils.clamp(h.x, -1, 1) * 2) / 2; this.run.press(this.push[n] === x, () => { this.push[n] = x; }); if (this.mode !== 1) this.done = true; else if (this.time > 32 && !this.quit) this.stop(); }
  leftBy(n: number) { if (this.push[n]) this.run.change(() => { this.push[n] = 0; }); super.leftBy(n); }
  protected end() { super.end(); this.push.fill(0); }
  protected move(dt: number) {
    this.a += dt * 0.55 * this.pow; const ride = this.mode === 1;
    for (let i = 0; i < 7; i++) { const at = ride && (i === this.spots[0] || i === this.spots[1]), x = at ? (i === this.spots[0] ? this.push[0] : 0) + (i === this.spots[1] ? this.push[1] : 0) : 0, want = at ? THREE.MathUtils.clamp(this.w[i] + x * dt * 6, -7, 7) : (i % 2 ? -1 : 1) * (1.6 + Math.sin(this.t * 0.4 + i) * 1.2); this.w[i] += (want - this.w[i]) * Math.min(1, at ? 1 : dt); if (at && !x) this.w[i] *= 1 - dt * 0.12; this.r[i] += this.w[i] * dt * this.pow; }
  }
  protected show() { this.plate.rotation.y = this.a; }
  /** how wildly the child's cup spins */ get dizzy() { return Math.abs(this.w[this.mine]) / 7; }
  seatOf(n: number, o: Place) { this.spot(this.spots[n], o.p); const a = this.r[this.spots[n]] + (n ? Math.PI : 0); o.p.x -= Math.sin(a) * 0.78; o.p.z -= Math.cos(a) * 0.78; o.p.y += 1.02; o.h = a; o.q = null; }
  view(): View { const p = this.spot(this.mine, V(0, 0, 0)); p.y += 0.5; return { p, h: this.a + (this.mine / 7) * TAU + Math.PI, v: 0, far: 2.5 }; }
  draw(_dt: number, r: Riders) { for (let i = 0; i < 7; i++) { this.spot(i, this.p); this.cups.setMatrixAt(i, this.m.compose(this.p, this.q.setFromAxisAngle(UP, this.r[i]), this.s)); const y = this.p.y; for (const s of [-1, 1]) { if (this.run.sits(s < 0 ? 0 : 1) && i === this.spots[s < 0 ? 0 : 1]) continue; this.spot(i, this.p); this.p.x += Math.sin(this.r[i]) * 0.72 * s; this.p.z += Math.cos(this.r[i]) * 0.72 * s; this.p.y = y + 0.72; r.ride(i + (s > 0 ? 3 : 0), this.p, this.qb.setFromAxisAngle(UP, this.r[i] + (s > 0 ? Math.PI : 0)), 0.72); } } this.cups.instanceMatrix.needsUpdate = true; }
}
