// The Weather House, on a cloud of its own beside Cloud Mountain in Dragon Land. A small cloud lifts
// the child up from the path. In mission 8 it is where everything ends; afterwards the four weather
// children live there with Auntie Nimba and little Rumble, and whoever pulls the lever of the
// weather machine picks the weather for the whole world.
import * as THREE from 'three';
import { decoMat } from '../year/deco';
import { Mold, PI, TAU, V, type StageTools } from '../tales/stage';
import type { Usable } from '../interiors';
import type { Weather } from '../weather';
import { say } from '../../audio/voice';

export const WH = { x: 780, y: 84, z: -800, r: 15, ry: -PI / 4 }, LIFT = { x: 790, z: -712 };
const S = Math.SQRT1_2, sin = Math.sin, cos = Math.cos, ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** a place on the cloud: `u` to the right of the house (seen from inside), `v` out of its door, `y` over the floor */
export const at = (u: number, v: number, y = 0) => V(WH.x + (u - v) * S, WH.y + y, WH.z + (u + v) * S);
/** the four round plates of the weather machine */
export const PLATES: [number, number][] = [[-5.2, 3.4], [-3.4, -1.6], [3.4, -1.6], [5.2, 3.4]];
export const BOWL = V(0, 1.55, 1.4), LEVER: [number, number] = [0, 6.6], HOOT = V(0, 9.4, -7.2);
const COL = [0xffc21c, 0xbfe4ff, 0xb79cff, 0x3f9cf0], KINDS = [['☀️', 'Sun'], ['🌧️', 'Rain'], ['❄️', 'Snow'], ['⛈️', 'Thunder'], ['🌈', 'Rainbow']] as const;

export class WeatherHouse {
  readonly group = new THREE.Group(); /** the pointed roof, which can fly away */ readonly roof = new THREE.Group(); private vane: THREE.Mesh; private wheel: THREE.Mesh; private lever = new THREE.Group(); readonly cloud = new THREE.Group(); /** the little cloud of the water circle, 0 = none */ readonly puff: THREE.Mesh; readonly water: THREE.Mesh; readonly blooms: THREE.Mesh[] = [];
  /** the machine works */ on = false; /** how hard it works right now */ power = 0; /** the lever is down, 0..1 */ pull = 0; /** a story decides what happens here: no lift, no lever */ busy = false;
  private t = 0; private go: 1 | -1 | 0 = 0; private up = false; private u: Usable = { p: V(), reach: 4, verb: () => '', use: () => {} }; private foot: THREE.Vector3; private top = at(0, WH.r - 0.8, 0.1); private asking = false;
  constructor(private k: StageTools, private w: () => Weather) {
    const g = this.group; g.name = 'weather-house'; g.position.set(WH.x, WH.y, WH.z); g.rotation.y = WH.ry; k.scene.add(g); const mat = decoMat(), put = (q: Mold, p: THREE.Object3D = g, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(q.geo(), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; m.userData.noCollide = true; p.add(m); return m; };
    // the cloud: a flat top with a soft rim, and heaps of cloud below
    const c = new Mold(), A = 0xb9bcdc, B = 0xa5a9d0, D = 0x9296c4; c.cyl(WH.r - 0.6, WH.r - 1.4, 1.4, A, 0, -0.7, 0, { seg: 44 }); let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, r = 1.5 + rnd() * 0.9; if (Math.abs(a) < 0.16 || a > TAU - 0.16) continue; c.ball(r, i % 3 ? A : B, sin(a) * (WH.r + 0.5), -r * 0.58, cos(a) * (WH.r + 0.5), { seg: 14, sy: 0.8 }); } for (let i = 0; i < 22; i++) { const a = i * 2.4, d = Math.sqrt(i / 22) * WH.r * 0.86, r = 4.6 - d * 0.16 + rnd(); c.ball(r, i % 2 ? B : D, sin(a) * d, -1.6 - (WH.r - d) * 0.24, cos(a) * d, { seg: 14, sy: 0.75 }); }
    // the path of round stones from the edge to the door
    for (let i = 0; i < 6; i++) c.cyl(0.75, 0.75, 0.09, 0xe9dcc0, (i % 2 ? 0.25 : -0.25), 0.04, 13 - i * 1.75, { seg: 14 }); put(c);
    // the house: a round tower with four windows, one for each child
    const h = new Mold(), W = 0xe6d8bd, T = 0x6d5ac8, z0 = -8; h.cyl(3.3, 3.6, 5.6, W, 0, 2.8, z0, { seg: 34 }).tor(3.45, 0.22, T, 0, 0.25, z0, { rx: PI / 2, n: 40 }).tor(3.35, 0.2, T, 0, 5.55, z0, { rx: PI / 2, n: 40 }).tor(3.42, 0.09, 0xffc93a, 0, 3.0, z0, { rx: PI / 2, n: 40 });
    h.box(1.5, 2.3, 0.3, 0x8a5a34, 0, 1.15, z0 + 3.42).cyl(0.75, 0.75, 0.3, 0x8a5a34, 0, 2.3, z0 + 3.42, { rx: PI / 2, seg: 24 }).tor(0.86, 0.1, 0xffc93a, 0, 2.3, z0 + 3.5, { arc: PI, n: 18 }).ball(0.1, 0xffc93a, 0.5, 1.2, z0 + 3.62, { g: 0.4 }); for (const q of [-1, 1]) h.box(0.18, 2.3, 0.34, 0xffc93a, q * 0.84, 1.15, z0 + 3.44);
    [-1.05, -0.62, 0.62, 1.05].forEach((a, i) => { h.at(sin(a) * 3.36, 3.95, z0 + cos(a) * 3.36, a, 1, () => { h.cyl(0.55, 0.55, 0.16, 0xfff3cf, 0, 0, 0, { rx: PI / 2, seg: 22, g: 0.5 }).tor(0.56, 0.1, COL[i], 0, 0, 0.08, { n: 24, g: 0.3 }).box(1.0, 0.07, 0.07, COL[i], 0, 0, 0.12).box(0.07, 1.0, 0.07, COL[i], 0, 0, 0.12); }); }); put(h);
    this.roof.position.set(0, 5.6, z0); g.add(this.roof); const r = new Mold(); r.cone(4.1, 3.6, T, 0, 1.8, 0, { seg: 30 }); for (let i = 0; i < 3; i++) r.tor(3.95 - i * 1.15, 0.13, 0xb79cff, 0, 0.12 + i * 1.02, 0, { rx: PI / 2, n: 34 }); r.cyl(0.05, 0.05, 1.3, 0x8d96a8, 0, 4.1, 0).ball(0.14, 0xffc93a, 0, 3.65, 0, { g: 0.4 }); put(r, this.roof);
    const v = new Mold(); v.box(1.5, 0.08, 0.08, 0xffc93a, 0, 0, 0, { g: 0.3 }).cone(0.2, 0.4, 0xffc93a, 0.9, 0, 0, { rz: -PI / 2, g: 0.3 }).slab([[-0.3, -0.24], [0.12, -0.24], [0, 0], [0.12, 0.24], [-0.3, 0.24]], 0.07, 0xffc93a, -0.78, 0, 0, { g: 0.3 }).ball(0.24, 0x7bdc6a, 0, 0.3, 0, { seg: 12 }).ball(0.08, 0xffffff, 0.06, 0.36, 0.19).ball(0.04, 0x1b1430, 0.08, 0.36, 0.26); this.vane = put(v, this.roof, 0, 4.75, 0);
    // the machine: a bowl of water in the middle, four plates to stand on, pipes, a wheel, a golden horn and the lever
    const m = new Mold(), G = 0xe0a52e, P = 0x7fb6d8; m.spin([[0.02, 0], [1.1, 0], [1.0, 0.18], [0.42, 0.4], [0.36, 0.85], [0.9, 1.05], [1.62, 1.35], [1.72, 1.72], [1.6, 1.72], [1.45, 1.4], [0.02, 1.2]], G, BOWL.x, 0, BOWL.z, { seg: 36, g: 0.12 }); PLATES.forEach(([x, z], i) => { m.cyl(1.1, 1.25, 0.22, 0x8d7fd0, x, 0.11, z, { seg: 28 }).cyl(0.9, 0.9, 0.26, COL[i], x, 0.13, z, { seg: 26, g: 0.25 }); const d = V(BOWL.x - x, 0, BOWL.z - z), l = d.length(); d.multiplyScalar(1 / l); m.tube([[x + d.x * 1.1, 0.16, z + d.z * 1.1], [x + d.x * l * 0.55, 0.32, z + d.z * l * 0.55], [BOWL.x - d.x * 0.75, 0.42, BOWL.z - d.z * 0.75], [BOWL.x - d.x * 0.62, 0.95, BOWL.z - d.z * 0.62]], 0.13, P, { n: 24, seg: 10 }); });
    m.tube([[BOWL.x, 0.3, BOWL.z - 1.0], [0.6, 0.45, -2.4], [2.7, 0.8, -4.2], [3.6, 3.4, -5.6], [2.6, 6.2, -5.9], [0.7, 7.1, -5.6], [0, 7.9, -6.0]], 0.24, G, { n: 60, seg: 12, g: 0.12 }).at(0, 7.9, -6, 0, 1, () => { m.spin([[0.24, 0], [0.34, 0.5], [0.75, 1.1], [1.5, 1.6], [1.62, 1.62], [0.8, 1.2], [0.2, 0.6]], G, 0, 0, 0, { seg: 30, g: 0.15, rx: 0.55 }); });
    m.cyl(0.55, 0.7, 0.34, 0x8d7fd0, LEVER[0], 0.17, LEVER[1], { seg: 20 }).box(0.5, 0.42, 0.5, G, LEVER[0], 0.5, LEVER[1]); put(m); this.lever.position.set(LEVER[0], 0.62, LEVER[1]); g.add(this.lever); put(new Mold().cyl(0.06, 0.07, 1.15, 0x8d96a8, 0, 0.57, 0).ball(0.2, 0xff3f5f, 0, 1.2, 0, { seg: 16, g: 0.35 }), this.lever);
    const wq = new Mold(); wq.tor(0.95, 0.11, G, 0, 0, 0, { n: 30, g: 0.15 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; wq.box(0.1, 0.95, 0.09, G, sin(a) * 0.47, cos(a) * 0.47, 0, { rz: -a }).ball(0.13, COL[i % 4], sin(a) * 0.95, cos(a) * 0.95, 0.05, { seg: 10, g: 0.6 }); } wq.ball(0.2, 0xff5ca8, 0, 0, 0.06, { sz: 0.6, g: 0.4 }); this.wheel = put(wq, g, 2.7, 1.9, -4.35);
    this.water = put(new Mold().cyl(1.5, 1.4, 0.16, 0x2f9de8, 0, 0, 0, { seg: 34, g: 0.35 }), g, BOWL.x, BOWL.y, BOWL.z); const pq = new Mold(); for (const [x, y, z, q] of [[0, 0, 0, 0.8], [0.75, -0.1, 0.1, 0.55], [-0.75, -0.1, 0, 0.6], [0.35, 0.35, -0.1, 0.55], [-0.35, 0.38, 0, 0.55]]) pq.ball(q, 0xc3c8e2, x, y, z, { seg: 18 }); this.puff = put(pq, g, BOWL.x, 4.2, BOWL.z); this.puff.visible = false;
    // a bed of flowers that waits for rain
    { const b = new Mold(); b.cyl(1.5, 1.6, 0.3, 0x7a4f34, 5.6, 0.12, 8.2, { seg: 26 }).tor(1.52, 0.13, 0xcfc4ea, 5.6, 0.26, 8.2, { rx: PI / 2, n: 28 }); put(b); for (let i = 0; i < 7; i++) { const a = i * 2.4, d = i ? 0.45 + (i % 3) * 0.28 : 0, f = new Mold(), C = [0xff5ca8, 0xffd23f, 0xff8a3c, 0x6fb6ff, 0xc58aff][i % 5]; f.cyl(0.035, 0.045, 0.9, 0x3f9a4a, 0, 0.45, 0).ball(0.14, 0xffe27a, 0, 0.95, 0.04, { seg: 10, g: 0.3 }).ball(0.12, 0x4fb05a, 0.14, 0.4, 0, { sy: 0.4, sz: 0.6 }); for (let j = 0; j < 6; j++) { const w = (j / 6) * TAU; f.ball(0.13, C, sin(w) * 0.21, 0.95 + cos(w) * 0.21, 0, { sz: 0.5, seg: 9 }); } const o = put(f, g, 5.6 + sin(a) * d, 0.25, 8.2 + cos(a) * d); o.rotation.y = a; o.scale.setScalar(0.24); this.blooms.push(o); } }
    // the cloud that goes up and down
    { const q = new Mold(); for (const [x, y, z, w] of [[0, -0.35, 0, 1.1], [1.0, -0.4, 0.1, 0.8], [-1.0, -0.4, 0, 0.85], [0.2, -0.4, 0.95, 0.75], [-0.2, -0.4, -0.95, 0.8]]) q.ball(w, 0xc3c8e2, x, y, z, { sy: 0.6, seg: 16 }); q.cyl(1.2, 1.2, 0.1, 0xd8dcf0, 0, 0.2, 0, { seg: 26 }); for (let i = 0; i < 9; i++) q.ball(0.08, [0xffd23f, 0xff8ad0, 0x7fe0ff][i % 3], sin(i / 9 * TAU) * 1.22, 0.2, cos(i / 9 * TAU) * 1.22, { g: 1.6, seg: 7 }); put(q, this.cloud); k.scene.add(this.cloud); }
    this.foot = V(LIFT.x, k.ground(LIFT.x, LIFT.z) + 0.75, LIFT.z); this.cloud.position.copy(this.foot);
    // what one can stand on and bump into
    const { RAPIER, world } = k, q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), WH.ry), sol = (d: any, u2: number, v2: number, y: number) => { const p = at(u2, v2, y); world.createCollider(d.setTranslation(p.x, p.y, p.z).setRotation(q)); };
    sol(RAPIER.ColliderDesc.cylinder(0.7, WH.r - 0.6), 0, 0, -0.7); sol(RAPIER.ColliderDesc.cylinder(4.5, 3.5), 0, z0, 4.5); sol(RAPIER.ColliderDesc.cylinder(0.86, 1.3), BOWL.x, BOWL.z, 0.86); sol(RAPIER.ColliderDesc.cylinder(0.5, 0.5), LEVER[0], LEVER[1], 0.5); sol(RAPIER.ColliderDesc.cylinder(0.2, 1.55), 5.6, 8.2, 0.2); PLATES.forEach(([x, z]) => sol(RAPIER.ColliderDesc.cylinder(0.12, 1.15), x, z, 0.12));
    for (let i = 1; i < 26; i++) { const a = (i / 26) * TAU; sol(RAPIER.ColliderDesc.ball(1.75), sin(a) * (WH.r + 0.9), cos(a) * (WH.r + 0.9), -0.75); } this.group.visible = this.cloud.visible = false;
  }
  /** everything a night needs */ lights(put: (k: 'bulb' | 'torch' | 'crystal', x: number, y: number, z: number, c: number, s?: number) => void) { PLATES.forEach(([u, v], i) => { const p = at(u, v, 0.3); put('bulb', p.x, p.y, p.z, COL[i], 1.2); }); for (const s of [-1, 1]) { const p = at(s * 1.3, -4.3, 2.4); put('bulb', p.x, p.y, p.z, 0xffd68a, 1.3); } }
  /** the lift is offered, and where */ private stop(up: boolean) { return up ? this.top : this.foot; }
  best(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (this.go || this.asking || this.k.how() !== 'foot') return null; const u = this.u, L = this.stop(this.up), d = Math.hypot(p.x - L.x, p.z - L.z);
    // the cloud waits where the child is
    if (d < 3.4 && Math.abs(p.y - L.y) < 4) { u.p.set(L.x, Math.max(p.y, L.y) + 2.6, L.z); u.verb = () => (this.up ? 'Ride the cloud down' : 'Ride the cloud up'); u.use = () => this.ride(); return { u, d: d - 1.6 }; }
    if (this.busy || !this.on) return null; const l = at(LEVER[0], LEVER[1]), e = Math.hypot(p.x - l.x, p.z - l.z); if (e < 3 && Math.abs(p.y - l.y) < 3) { u.p.set(l.x, l.y + 2.6, l.z); u.verb = () => 'Make the weather'; u.use = () => void this.make(); return { u, d: e - 1.4 }; } return null;
  }
  /** up or down with the little cloud, with the child on it */
  ride() {
    const pl = this.k.player, up = !this.up, a = this.stop(!up).clone(), b = this.stop(up).clone(), T = 6; let t = 0; this.go = up ? 1 : -1; const c = this.cloud.position, f0 = Math.atan2(b.x - a.x, b.z - a.z), out = up ? at(0, WH.r - 4.2, 0.1) : V(LIFT.x - 3, this.foot.y, LIFT.z + 3); say(up ? 'Up, up, up!' : 'Down we go!', { who: 'pet' });
    this.k.hold({ verb: '', off: () => { this.go = 0; pl.carry = null; }, shot: () => { const u = t / T, s = 0.6 + u * 0.9; return { eye: V(c.x + sin(f0 + PI + s) * 9, c.y + 3.2 + u * 1.5, c.z + cos(f0 + PI + s) * 9), at: V(c.x, c.y + 1.2, c.z) }; }, step: (dt) => {
      t += dt; const u = Math.min(1, t / T), k = up ? ss(0.5, 1, u) : ss(0, 0.5, u), y = up ? ss(0, 0.86, u) : ss(0.14, 1, u); c.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * y + (up ? sin(ss(0.5, 1, u) * PI) * 1.4 : sin(ss(0, 0.5, u) * PI) * 1.4), a.z + (b.z - a.z) * k); pl.carry = { x: c.x, y: c.y + 0.26, z: c.z, facing: f0, vx: 0, vz: 0 }; if (u < 1) return true; this.up = up; this.go = 0; pl.carry = null; pl.teleport(c.x, c.y + 0.3, c.z, Math.atan2(out.x - c.x, out.z - c.z)); pl.hopTo(out, 0.5, 1.0); return false; } });
  }
  private async make() {
    this.asking = true; try { const i = await this.k.ui.story('🌦️', '<p style="font-size:28px;font-weight:700;margin:6px 0">What weather do you want?</p>', KINDS.map(([e, t]) => ({ text: t, face: e })), 'What weather do you want? You are the weather maker!'); let t = 0; const W = this.w(); if (!W.may()) return; this.power = 1.6; void t; this.pull = 1; W.make((['sun', 'rain', 'snow', 'storm', 'rainbow'] as const)[i] ?? 'sun'); W.did(); say(['Here comes the sun!', 'Drip drip drop!', 'Snow for everybody!', 'Now little Rumble may drum!', 'A rainbow! Look!'][i] ?? '', { who: 'granny' }); const h = at(HOOT.x, HOOT.z, HOOT.y); this.k.sp.burst(h, 90, [[0xffd23f, 0xffa51c], [0x3f9cf0, 0x8fd0ff], [0xffffff, 0xcfe8ff], [0x8a7ae0, 0xffe14d], [0xff5d73, 0xffd84d, 0x5fd38a, 0x45b8f2, 0x9a7bff]][i] ?? [0xffffff], 8, 0.2, -2); } finally { this.asking = false; }
  }
  update(dt: number, kid: THREE.Vector3) {
    const d = Math.hypot(kid.x - WH.x, kid.z - WH.z), on = d < 430; this.group.visible = this.cloud.visible = on; if (!on) return; this.t += dt; const t = this.t; this.power = Math.max(this.on ? 0.25 : 0, this.power - dt * 0.35); this.vane.rotation.y = sin(t * 0.5) * 1.1 + t * 0.15 + this.power * sin(t * 3); this.wheel.rotation.z -= dt * this.power * 5; if (this.on && this.blooms[0].scale.x < 1) for (const o of this.blooms) o.scale.setScalar(1.05); this.pull = Math.max(0, this.pull - dt * 0.6); this.lever.rotation.x = -0.45 + ss(0, 0.4, this.pull) * 1.1; this.water.position.y = BOWL.y + sin(t * 1.7) * 0.02;
    if (!this.go) { const high = kid.y > WH.y - 6; if (high !== this.up && this.k.how() === 'foot') this.up = high; const L = this.stop(this.up); this.cloud.position.set(L.x, L.y - (this.up ? 0.35 : 0) + sin(t * 1.3) * 0.08, L.z); } this.cloud.rotation.y = sin(t * 0.4) * 0.2;
  }
}
