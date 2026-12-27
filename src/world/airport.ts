// The airport, east of the city: a runway, a terminal you walk through, a big Monster Air
// jet that takes you on a sightseeing flight over the whole world (it leaves when you
// board), and little monster planes you fly yourself.
import * as THREE from 'three';
import { makeJet, makeSmallPlane, noFlaps, type Plane, type SmallStyle } from './planeModel';
import { makeZapper, makeComet, makeHumongo, makeGulp } from './bigPlanes';
import type { R } from '../engine/physics';

export type { Plane };
type World = InstanceType<R['World']>;
export const AIRPORT = { x0: 236, x1: 505, z0: -470, z1: 24 };
const GROUND = -0.27;
const RUNWAY_X = 405, RUN_Z0 = -70, RUN_Z1 = -440;
const std = (color: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

function sign(text: string, w: number, h: number, bg = '#23305a', fg = '#ffc928') {
  const c = document.createElement('canvas'); c.width = Math.round(w * 128); c.height = Math.round(h * 128);
  const x = c.getContext('2d')!; x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = fg; x.font = `700 ${Math.round(c.height * 0.55)}px Fredoka, system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, toneMapped: false }));
}

/** Big cartoon eyes and a toothy grin on a nose. */
function face(parent: THREE.Object3D, z: number, y: number, r: number, gap: number) {
  const w = std(0xffffff, { roughness: 0.2 }), p = std(0x1b1b2f, { roughness: 0.2 });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), w); e.position.set(s * gap, y, z); e.scale.z = 0.6; parent.add(e);
    const pp = new THREE.Mesh(new THREE.SphereGeometry(r * 0.48, 12, 10), p); pp.position.set(s * gap * 1.02, y, z + r * 0.5); parent.add(pp);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(gap * 0.9, r * 0.12, 8, 24, Math.PI), p); smile.rotation.z = Math.PI; smile.position.set(0, y - r * 1.6, z + r * 0.2); parent.add(smile);
}

export class Airport {
  readonly group = new THREE.Group();
  /** the planes to fly, on their own because they go everywhere */
  readonly fleet = new THREE.Group();
  private solids = new Map<Plane, InstanceType<R['RigidBody']>>();
  readonly planes: Plane[] = [];
  readonly jet: ReturnType<typeof makeJet>;
  /** the same jet as a plane to fly: the child climbs into the bubble on top */
  readonly air: Plane;
  /** the stairs up to the jet's door: bottom and top, and a point inside the door */
  readonly stairs: { bottom: THREE.Vector3; top: THREE.Vector3; inside: THREE.Vector3 };
  readonly terminal = new THREE.Vector3(318, GROUND, -214);
  private path: THREE.CatmullRomCurve3;
  private len = 0;
  private speeds: { s: number; v: number }[] = [];
  /** the jet's trip: null = parked at the gate */
  trip: { s: number; v: number; /** the short way back to the runway */ cut?: { c: THREE.CubicBezierCurve3; len: number; s: number } } | null = null;
  /** where on its trip it is up in the air, and where it comes in to land */ private up = 0; private home0 = 0;
  private t = 0;
  private was = new Map<Plane, { yaw: number; pitch: number }>(); private at0 = new Map<Plane, THREE.Vector3>();
  private stairsG: THREE.Group;
  readonly gate = new THREE.Vector3(372, GROUND, -232);
  /** told when the jet is back at the gate */
  onArrive: (() => void) | null = null;

  constructor(scene: THREE.Scene, RAPIER: R, world: World) {
    scene.add(this.group, this.fleet);
    const solid = (hx: number, hy: number, hz: number, x: number, y: number, z: number) => world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z));
    // ground: tarmac, the runway with stripes, the apron, a road from the city
    const tar = std(0x5a5f70, { roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const flat = (w: number, d: number, x: number, z: number, m: THREE.Material, y = GROUND + 0.04) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; this.group.add(o); return o; };
    flat(40, RUN_Z0 - RUN_Z1 + 30, RUNWAY_X, (RUN_Z0 + RUN_Z1) / 2, tar);
    flat(52, 190, 360, -230, tar);
    flat(80, 185, 460, -195, tar); // the giants' parking, across the runway
    flat(18, 164, 437, -368, tar); flat(30, 22, 432, -434, tar); flat(34, 34, 451, -316, tar); // the island hoppers' stand and the way to the runway's far end
    flat(16, 30, 290, -10, tar); flat(60, 12, 260, 0, tar); flat(14, 200, 290, -110, tar);
    const lineM = std(0xffffff, { roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), yel = std(0xffc928, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (let z = RUN_Z0 - 10; z > RUN_Z1 + 10; z -= 18) flat(0.8, 9, RUNWAY_X, z, lineM, GROUND + 0.05);
    for (const zz of [RUN_Z0 - 4, RUN_Z1 + 4]) for (let k = -6; k <= 6; k++) flat(1.2, 6, RUNWAY_X + k * 2.6, zz, lineM, GROUND + 0.05);
    flat(0.5, 150, 372, -235, yel, GROUND + 0.05);
    // runway lights
    const lampM = new THREE.MeshBasicMaterial({ color: 0x9fd4ff, toneMapped: false });
    const lampG = new THREE.SphereGeometry(0.22, 8, 6);
    for (let z = RUN_Z0; z >= RUN_Z1; z -= 14) for (const s of [-1, 1]) { const l = new THREE.Mesh(lampG, lampM); l.position.set(RUNWAY_X + s * 20.5, GROUND + 0.2, z); this.group.add(l); }
    // the terminal: an open hall with a big roof, glass on the apron side, seats and a departures board
    const tx = this.terminal.x, tz = this.terminal.z;
    const wallM = std(0xf6f1e6), roofM = std(0x3d8bff, { roughness: 0.4 }), glass = new THREE.MeshStandardMaterial({ color: 0xbfeaff, roughness: 0.05, transparent: true, opacity: 0.25, depthWrite: false });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, collide = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; this.group.add(o); if (collide) solid(w / 2, h / 2, d / 2, x, y, z); return o; };
    box(28, 0.3, 72, std(0xd9d4cc), tx, GROUND + 0.15, tz, true);
    box(30, 0.6, 74, roofM, tx, GROUND + 9.5, tz, false);
    for (let z = tz - 34; z <= tz + 34; z += 8.5) for (const x of [tx - 13.5, tx + 13.5]) box(0.7, 9.2, 0.7, wallM, x, GROUND + 4.9, z);
    for (const s of [-1, 1]) box(28, 9.2, 0.5, wallM, tx, GROUND + 4.9, tz + s * 36);
    // glass on the apron side, with a wide opening in the middle to walk out to the planes
    for (const s of [-1, 1]) { const g1 = box(0.15, 6, 30, glass, tx + 13.6, GROUND + 3.3, tz + s * 21); g1.castShadow = false; }
    const seatM = std(0xff5ca8);
    for (let z = tz - 28; z <= tz + 28; z += 7) for (const x of [tx - 4, tx + 4]) { box(1.2, 0.5, 4, seatM, x, GROUND + 0.55, z); box(0.25, 0.8, 4, seatM, x + (x < tx ? -0.5 : 0.5), GROUND + 1.1, z, false); }
    const board = sign('✈ DEPARTURES  Monster Air · Sightseeing · BOARDING', 16, 1.6); board.position.set(tx, GROUND + 7.2, tz - 35.6); this.group.add(board);
    const big = sign('MONSTER AIRPORT', 20, 3, '#ff5ca8', '#ffffff'); big.position.set(tx - 14.1, GROUND + 7.6, tz); big.rotation.y = -Math.PI / 2; this.group.add(big);
    const big2 = big.clone(); big2.position.x = tx + 14.1; big2.rotation.y = Math.PI / 2; this.group.add(big2);
    // a control tower
    box(4, 22, 4, wallM, 300, GROUND + 11, -300);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.4, 4, 16), new THREE.MeshStandardMaterial({ color: 0x9fd4ff, roughness: 0.05, metalness: 0.2 })); cab.position.set(300, GROUND + 24, -300); this.group.add(cab);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.8, 16), roofM); cap.position.set(300, GROUND + 26.4, -300); this.group.add(cap);
    face(cab, 4.1, 0.3, 0.5, 1.0);
    // a windsock
    const pole = box(0.15, 6, 0.15, wallM, 435, GROUND + 3, -100, false); void pole;
    const sock = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3, 12, 1, true), std(0xff7a59, { side: THREE.DoubleSide })); sock.rotation.z = Math.PI / 2; sock.position.set(436.5, GROUND + 5.6, -100); this.group.add(sock);

    // the jet at the gate, nose pointing north, its door on the terminal side; stairs up to it
    this.jet = makeJet(sign);
    this.fleet.add(this.jet.g);
    this.jet.g.position.copy(this.gate); this.jet.g.rotation.y = 0; // facing south, the way it leaves the gate
    this.jet.g.updateMatrixWorld(true);
    const door = this.jet.door.clone().applyMatrix4(this.jet.g.matrixWorld);
    // the door is on the plane's left, which (facing south) is the west side, toward the terminal
    const stairsG = new THREE.Group(); this.group.add(stairsG); this.stairsG = stairsG;
    const steps = 12, dx = -5.2;
    for (let k = 0; k < steps; k++) { const u = (k + 1) / steps; const st = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 1.4), std(0xffc928)); st.position.set(door.x - 0.6 + dx * (1 - u), GROUND + (door.y - GROUND) * u, door.z); stairsG.add(st); }
    for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx, door.y - GROUND), 0.08, 0.08), std(0xdddddd, { metalness: 0.8 })); rail.position.set(door.x - 0.6 + dx / 2, GROUND + (door.y - GROUND) / 2 + 0.9, door.z + s * 0.7); rail.rotation.z = -Math.atan2(door.y - GROUND, dx) + Math.PI; stairsG.add(rail); }
    this.stairs = { bottom: new THREE.Vector3(door.x - 0.6 + dx - 1.2, GROUND, door.z), top: new THREE.Vector3(door.x - 0.7, door.y, door.z), inside: new THREE.Vector3(door.x + 0.9, door.y, door.z) };

    { const G0 = this.gate; this.air = { stats: { cruise: 42, turbo: 92, accel: 9, lift: 30, turn: 0.85, cam: 34, tall: 9, out: 5.2, nose: 16.4, tail: 20, wide: 2.2, tip: [14.4, 3.5, -4] }, spin: this.jet.fans, flames: this.jet.flames, g: this.jet.g, prop: new THREE.Object3D(), seat: this.jet.pilot, home: new THREE.Vector3(G0.x, G0.y, G0.z), homeYaw: 0, flying: false, name: 'Monster Air', flaps: noFlaps(),
      host: { taken: () => { this.stairsG.visible = false; }, back: () => { this.jet.g.position.copy(this.gate); this.jet.g.rotation.set(0, 0, 0); this.park(this.air); this.air.flying = false; this.stairsG.visible = true; } } }; this.planes.push(this.air); }

    // little planes to fly
    ([[0xff5ca8, 345, 0x3d7fe8, 'racer'], [0x12b5a6, 330, 0xff8a3c, 'biplane'], [0xffc928, 315, 0x2a2440, 'bee']] as [number, number, number, SmallStyle][]).forEach(([c, z, t, st], i) => {
      const p = makeSmallPlane(c, t, st); p.name = ['Zoomer', 'Puffy', 'Buzzy'][i];
      p.home.set(352, GROUND, -z); p.homeYaw = Math.PI / 2; // facing east, toward the runway
      p.g.position.copy(p.home); p.g.rotation.y = p.homeYaw;
      this.fleet.add(p.g); this.planes.push(p);
    });
    // two jets by the terminal and the giants across the runway
    ([[makeZapper(), 346, -166, 1], [makeComet(), 346, -186, 1], [makeHumongo(sign), 463, -141, -1], [makeGulp(), 460, -205, -1]] as [Plane, number, number, number][]).forEach(([p, x, z, way]) => {
      p.home.set(x, GROUND, z); p.homeYaw = way * Math.PI / 2; p.g.position.copy(p.home); p.g.rotation.y = p.homeYaw; this.fleet.add(p.g); this.planes.push(p);
      const st = p.stats, b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()), top = st.tall - 2.5, low = st.wide > 3.5 ? 0 : st.wide > 3 ? 2.6 : 0.4;
      world.createCollider(RAPIER.ColliderDesc.cuboid(st.wide * 0.8, (top - low) / 2, (st.nose + st.tail) / 2 - 1).setTranslation(0, (top + low) / 2, (st.nose - st.tail) / 2), b);
      this.solids.set(p, b); this.park(p);
      for (const s of [-1, 1]) flat(0.5, st.nose + st.tail + 8, x, z + s * (Math.abs(st.tip[0]) + 1.5), yel, GROUND + 0.055).rotation.z = Math.PI / 2;
    });

    // the jet's sightseeing trip: taxi, take off north, round the mountains and the jungle, over the city, land from the south
    const P: [number, number, number, number][] = [
      [372, 0, -232, 6], [372, 0, -168, 17], [378, 0, -132, 13], [391, 0, -117, 11], [404, 0, -132, 14], [RUNWAY_X, 0, -170, 34], [RUNWAY_X, 0, -255, 56], [RUNWAY_X, 14, -335, 62],
      [395, 60, -470, 70], [300, 120, -680, 75], [0, 160, -720, 75], [-420, 240, -620, 75], [-800, 270, -300, 75], [-880, 230, 50, 75], [-700, 160, 420, 75],
      [-300, 130, 480, 70], [0, 110, 280, 55], [180, 90, 160, 55], [330, 60, 160, 50], [RUNWAY_X, 30, 60, 45], [RUNWAY_X, 8, -30, 40], [RUNWAY_X, 0, -110, 35],
      [RUNWAY_X, 0, -205, 24], [403, 0, -262, 14], [389, 0, -285, 12], [374, 0, -268, 12], [372, 0, -232, 3],
    ];
    this.path = new THREE.CatmullRomCurve3(P.map(([x, y, z]) => new THREE.Vector3(x, GROUND + y, z)), false, 'centripetal');
    this.len = this.path.getLength();
    // speed at each control point, matched by nearest point along the path
    const lens = this.path.getLengths(P.length * 40);
    P.forEach(([x, y, z, v]) => {
      let best = 0, bd = Infinity; const q = new THREE.Vector3(x, GROUND + y, z);
      for (let k = 0; k <= P.length * 40; k++) { const d = this.path.getPoint(k / (P.length * 40)).distanceToSquared(q); if (d < bd) { bd = d; best = lens[k]; } }
      this.speeds.push({ s: best, v });
    });
    this.up = this.speeds[8].s; this.home0 = this.speeds[19].s;
    this.speeds.sort((a, b) => a.s - b.s);
    // solid wings and body while parked (so you can't walk through the planes)
    { const b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); world.createCollider(RAPIER.ColliderDesc.cuboid(2.2, 2, 17.5).setTranslation(0, 3.6, -1.8), b); this.solids.set(this.air, b); this.park(this.air); }
  }

  /** One more plane to fly, that lives somewhere else (with a solid body of its own). */
  adopt(p: Plane, body?: InstanceType<R['RigidBody']>) { this.planes.push(p); if (body) this.solids.set(p, body); }
  /** Solid where it stands; `off` while it flies. */
  park(p: Plane, off = false) {
    const b = this.solids.get(p); if (!b) return;
    b.setEnabled(!off); if (off) return;
    b.setTranslation(p.g.position, true); b.setRotation({ x: 0, y: Math.sin(p.g.rotation.y / 2), z: 0, w: Math.cos(p.g.rotation.y / 2) }, true);
  }

  private speedAt(s: number) {
    const L = this.speeds; if (s <= L[0].s) return L[0].v;
    for (let k = 0; k < L.length - 1; k++) if (s < L[k + 1].s) { const u = (s - L[k].s) / (L[k + 1].s - L[k].s); return L[k].v + (L[k + 1].v - L[k].v) * u; }
    return L[L.length - 1].v;
  }

  /** Off we go (the child is in their seat). */
  depart() { this.soon = false; this.trip = { s: 0, v: 0 }; this.stairsG.visible = false; this.park(this.air, true); this.air.flying = true; }
  /** at the gate, with its stairs out */
  get parked() { return !this.trip && !this.air.mine; }
  /** Where the child sits in the jet, in the world, and which way they face. */
  seatWorld(out = new THREE.Vector3()) { this.jet.g.updateMatrixWorld(true); return { p: out.copy(this.jet.seat).applyMatrix4(this.jet.g.matrixWorld), facing: this.jet.g.rotation.y }; }
  /** Where the jet is and which way it is going (for the camera). */
  /** in the air and not yet on the way down */
  /** asked to land while it still climbs: it turns round as soon as it can */ soon = false;
  get canLand() { const t = this.trip; return !!t && !t.cut && t.s > this.up && t.s < this.home0; }
  get climbs() { const t = this.trip; return !!t && !t.cut && t.s <= this.up; }
  /** Enough seen: straight back to the runway. */
  landNow() {
    const t = this.trip; if (t && !t.cut && t.s <= this.up) this.soon = true; if (!t || !this.canLand) return; this.soon = false; const p = this.jet.g.position, yaw = this.jet.g.rotation.y, u = this.home0 / this.len, b = this.path.getPointAt(u), d = this.path.getTangentAt(u), D = p.distanceTo(b), k = Math.min(260, D * 0.5);
    const c = new THREE.CubicBezierCurve3(p.clone(), p.clone().add(new THREE.Vector3(Math.sin(yaw) * k, 0, Math.cos(yaw) * k)), b.clone().addScaledVector(d, -k), b); t.cut = { c, len: c.getLength(), s: 0 };
  }
  view() { return { p: this.jet.g.position, h: this.jet.g.rotation.y, v: this.trip?.v ?? 0 }; }

  update(dt: number) {
    this.t += dt;
    for (const p of this.planes) {
      if (p.host && !p.mine) continue;
      if (!p.flying) p.prop.rotation.z += dt * 2;
      for (const s of p.spin) s.rotation.z = p.prop.rotation.z;
      for (const f of p.flames) if (f.visible) f.scale.set(1, 1, 0.75 + Math.random() * 0.5);
      // the wing flaps and the tail tilt the way the plane is turning and climbing
      const r = p.g.rotation, was = this.was.get(p) ?? { yaw: r.y, pitch: r.x }, f = p.flaps, e = Math.min(1, dt * 8);
      const yaw = Math.max(-1, Math.min(1, (r.y - was.yaw) / Math.max(dt, 1e-3))), pit = Math.max(-1, Math.min(1, (r.x - was.pitch) / Math.max(dt, 1e-3) * 1.5 + r.x * 0.5));
      this.was.set(p, { yaw: r.y, pitch: r.x });
      if (p.live) { const at = this.at0.get(p) ?? p.g.position.clone(); if (p.flying) p.live(this.t, at.distanceTo(p.g.position) / Math.max(dt, 1e-3)); this.at0.set(p, at.copy(p.g.position)); }
      const lift = (o: THREE.Object3D, k: 'x' | 'y', to: number) => { o.rotation[k] += (to - o.rotation[k]) * e; };
      lift(f.ailL, 'x', yaw * 0.5); lift(f.ailR, 'x', -yaw * 0.5); lift(f.elev, 'x', -pit * 0.6); lift(f.rud, 'y', -yaw * 0.5);
    }
    const tr = this.trip, g = this.jet.g;
    if (tr) {
      const cut = tr.cut; if (cut) { tr.s = this.home0; tr.v = 0; }
      const want = this.speedAt(tr.s);
      tr.v += Math.sign(want - tr.v) * Math.min(Math.abs(want - tr.v), dt * (want > tr.v ? 6 : 8));
      tr.s = Math.min(this.len, tr.s + Math.max(1, tr.v) * dt);
      if (cut) { const left = cut.len - cut.s; cut.s = Math.min(cut.len, cut.s + Math.max(46, Math.min(150, left * 0.45)) * dt); tr.s = this.home0; tr.v = 46; }
      const line = cut ? cut.c : this.path, len = cut ? cut.len : this.len, u = (cut ? cut.s : tr.s) / len, p = line.getPointAt(u), ahead = line.getPointAt(Math.min(1, u + 6 / len)), behind = line.getPointAt(Math.max(0, u - 6 / len));
      if (cut && cut.s >= cut.len) tr.cut = undefined;
      g.position.copy(p);
      const yaw = Math.atan2(ahead.x - behind.x, ahead.z - behind.z), pitch = Math.atan2(ahead.y - behind.y, Math.hypot(ahead.x - behind.x, ahead.z - behind.z));
      let turn = yaw - g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const roll = p.y > GROUND + 5 ? Math.max(-0.6, Math.min(0.6, turn * 25)) : 0;
      g.rotation.set(-pitch, yaw, -roll, 'YXZ');
      if (tr.s >= this.len - 0.01) { this.trip = null; g.position.copy(this.gate); g.rotation.set(0, 0, 0); this.stairsG.visible = true; this.park(this.air); this.air.flying = false; this.onArrive?.(); }
    }
if (!this.air.mine) for (const f of this.jet.fans) f.rotation.z += dt * (tr ? 8 + tr.v * 0.4 : 0.8);
  }
}
