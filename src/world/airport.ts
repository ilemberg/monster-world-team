// The airport, east of the city: a runway, a terminal you walk through, a big Monster Air
// jet that takes you on a sightseeing flight over the whole world (it leaves when you
// board), and little monster planes you fly yourself.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
import type { R } from '../engine/physics';

type World = InstanceType<R['World']>;
export const AIRPORT = { x0: 236, x1: 470, z0: -470, z1: 24 };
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

export interface Plane { g: THREE.Group; prop: THREE.Object3D; seat: THREE.Vector3; home: THREE.Vector3; homeYaw: number; flying: boolean; name: string }

function makeSmallPlane(color: number): Plane {
  const g = new THREE.Group(), body = std(color, { roughness: 0.35, metalness: 0.1 }), white = std(0xd9d6e6, { roughness: 0.7 }), dark = std(0x2a2440);
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 4.2, 8, 16), body); fus.rotation.x = Math.PI / 2; fus.position.y = 1.7; g.add(fus);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 1.6), white); wing.position.set(0, 1.5, 0.4); g.add(wing);
  for (const s of [-1, 1]) { const tip = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 1.6), body); tip.position.set(s * 5.1, 1.5, 0.4); g.add(tip); }
  const tw = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.15, 0.9), white); tw.position.set(0, 1.9, -2.6); g.add(tw);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.5, 1.1), body); fin.position.set(0, 2.6, -2.7); g.add(fin);
  // an open cockpit you can see the child in
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 8, 20), dark); rim.rotation.x = Math.PI / 2; rim.position.set(0, 2.5, -0.3); g.add(rim);
  const wind = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xcff0ff, { transparent: true, opacity: 0.35, roughness: 0.1 })); wind.scale.set(1, 0.7, 0.5); wind.position.set(0, 2.5, 0.45); g.add(wind);
  face(g, 2.95, 1.95, 0.26, 0.42);
  const prop = new THREE.Group(); prop.position.set(0, 1.7, 3.15); g.add(prop);
  const hub = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 12), std(0xffc928)); hub.rotation.x = Math.PI / 2; prop.add(hub);
  for (const a of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.6, 0.06), dark); b.position.y = Math.cos(a) * 0.8; prop.add(b); }
  for (const [x, z] of [[-1.1, 0.6], [1.1, 0.6], [0, -2.5]]) { const wl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.25, 14), dark); wl.rotation.z = Math.PI / 2; wl.position.set(x, 0.32, z); g.add(wl); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 6), white); st.position.set(x, 0.8, z); g.add(st); }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).castShadow = true; } });
  return { g, prop, seat: new THREE.Vector3(0, 1.85, -0.3), home: new THREE.Vector3(), homeYaw: 0, flying: false, name: 'Plane' };
}

/** The Monster Air jet: a long body with windows, monster passengers, a face on the nose. */
function makeJet() {
  const g = new THREE.Group(), body = std(0xf6f1e6, { roughness: 0.35 }), stripe = std(0xff5ca8, { roughness: 0.4 }), blue = std(0x3d8bff, { roughness: 0.4 }), dark = std(0x2a2440);
  const L = 26, R = 2.1;
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 28, 1, true), body); fus.rotation.x = Math.PI / 2; fus.position.y = 3.6; g.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), body); nose.rotation.x = Math.PI / 2; nose.scale.set(1, 1.6, 1); nose.position.set(0, 3.6, L / 2); g.add(nose);
  const tailc = new THREE.Mesh(new THREE.ConeGeometry(R, 6, 28, 1, true), body); tailc.rotation.x = -Math.PI / 2; tailc.position.set(0, 3.6, -L / 2 - 3); g.add(tailc);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.02, R + 0.02, L, 28, 1, true, Math.PI * 0.35, Math.PI * 0.3), stripe); band.rotation.x = Math.PI / 2; band.position.y = 3.6; g.add(band);
  const band2 = band.clone(); band2.rotation.z = Math.PI * 0.65; g.add(band2);
  // windows: a row on each side
  const winM = std(0x23305a, { roughness: 0.1, metalness: 0.3 });
  for (const s of [-1, 1]) for (let k = 0; k < 14; k++) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), winM); w.position.set(s * (R + 0.03), 4.1, -10 + k * 1.5); w.rotation.y = s * Math.PI / 2; g.add(w); }
  // the door on the left, with a frame
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.0), std(0xffc928)); door.position.set(-(R + 0.04), 3.4, 9); door.rotation.y = -Math.PI / 2; g.add(door);
  // wings, engines, tail
  const wingG = new THREE.BoxGeometry(13, 0.35, 4.2);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(wingG, body); w.position.set(s * 7.5, 2.6, 0); w.rotation.y = -s * 0.25; g.add(w);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 1.4), stripe); tip.position.set(s * 13.8, 3.2, -1.6); g.add(tip);
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.8, 3.4, 20), blue); eng.rotation.x = Math.PI / 2; eng.position.set(s * 5.5, 1.6, 1.0); g.add(eng);
    const intake = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), dark); intake.position.set(s * 5.5, 1.6, 2.72); g.add(intake);
    const tw = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.25, 2.0), body); tw.position.set(s * 2.6, 4.2, -14.5); tw.rotation.y = -s * 0.3; g.add(tw);
  }
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.0, 3.6), stripe); fin.position.set(0, 7.2, -14.6); fin.rotation.x = -0.35; g.add(fin);
  const logo = sign('MONSTER AIR', 9, 1.1, '#f6f1e6', '#ff5ca8'); logo.position.set(-(R + 0.05), 5.0, 1); logo.rotation.y = -Math.PI / 2; g.add(logo);
  const logo2 = logo.clone(); logo2.position.x = R + 0.05; logo2.rotation.y = Math.PI / 2; g.add(logo2);
  face(g, L / 2 + 2.6, 4.6, 0.55, 0.85);
  for (const [x, z] of [[-2.2, -1], [2.2, -1], [0, 10]]) { const wl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 16), dark); wl.rotation.z = Math.PI / 2; wl.position.set(x, 0.55, z); g.add(wl); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.8, 8), body); st.position.set(x, 1.4, z); g.add(st); }
  // monster passengers peeking out of the windows
  const cols = [0xff7a59, 0xb388ff, 0x9be15d, 0xffc44d, 0x5ce1e6, 0xff8fab];
  const riders: any[] = [];
  for (let k = 0; k < 10; k++) {
    const s = k % 2 ? 1 : -1, z = -8.5 + Math.floor(k / 2) * 3;
    const m = makeMonster({ color: cols[k % cols.length], shape: ['round', 'pear', 'egg', 'bean'][k % 4], eyes: 1 + (k % 3), top: ['horns', 'antenna', 'ears', 'tuft'][k % 4], size: 0.55 });
    m.g.position.set(s * (R - 0.75), 2.6, z); m.g.rotation.y = s * Math.PI / 2; g.add(m.g); riders.push(m);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  return { g, riders, seat: new THREE.Vector3(-(R - 0.9), 2.95, 6), door: new THREE.Vector3(-(R + 0.3), 2.45, 9) };
}

export class Airport {
  readonly group = new THREE.Group();
  readonly planes: Plane[] = [];
  readonly jet: ReturnType<typeof makeJet>;
  /** the stairs up to the jet's door: bottom and top, and a point inside the door */
  readonly stairs: { bottom: THREE.Vector3; top: THREE.Vector3; inside: THREE.Vector3 };
  readonly terminal = new THREE.Vector3(318, GROUND, -214);
  private path: THREE.CatmullRomCurve3;
  private len = 0;
  private speeds: { s: number; v: number }[] = [];
  /** the jet's trip: null = parked at the gate */
  trip: { s: number; v: number } | null = null;
  private t = 0;
  private stairsG: THREE.Group;
  readonly gate = new THREE.Vector3(372, GROUND, -232);
  /** told when the jet is back at the gate */
  onArrive: (() => void) | null = null;

  constructor(scene: THREE.Scene, RAPIER: R, world: World) {
    scene.add(this.group);
    const solid = (hx: number, hy: number, hz: number, x: number, y: number, z: number) => world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z));
    // ground: tarmac, the runway with stripes, the apron, a road from the city
    const tar = std(0x5a5f70, { roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const flat = (w: number, d: number, x: number, z: number, m: THREE.Material, y = GROUND + 0.04) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; this.group.add(o); return o; };
    flat(40, RUN_Z0 - RUN_Z1 + 30, RUNWAY_X, (RUN_Z0 + RUN_Z1) / 2, tar);
    flat(52, 190, 360, -230, tar);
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
    this.jet = makeJet();
    this.group.add(this.jet.g);
    this.jet.g.position.copy(this.gate); this.jet.g.rotation.y = 0; // facing south, the way it leaves the gate
    this.jet.g.updateMatrixWorld(true);
    const door = this.jet.door.clone().applyMatrix4(this.jet.g.matrixWorld);
    // the door is on the plane's left, which (facing south) is the west side, toward the terminal
    const stairsG = new THREE.Group(); this.group.add(stairsG); this.stairsG = stairsG;
    const steps = 12, dx = -5.2;
    for (let k = 0; k < steps; k++) { const u = (k + 1) / steps; const st = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 1.4), std(0xffc928)); st.position.set(door.x - 0.6 + dx * (1 - u), GROUND + (door.y - GROUND) * u, door.z); stairsG.add(st); }
    for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx, door.y - GROUND), 0.08, 0.08), std(0xdddddd, { metalness: 0.8 })); rail.position.set(door.x - 0.6 + dx / 2, GROUND + (door.y - GROUND) / 2 + 0.9, door.z + s * 0.7); rail.rotation.z = -Math.atan2(door.y - GROUND, dx) + Math.PI; stairsG.add(rail); }
    this.stairs = { bottom: new THREE.Vector3(door.x - 0.6 + dx - 1.2, GROUND, door.z), top: new THREE.Vector3(door.x - 0.7, door.y, door.z), inside: new THREE.Vector3(door.x + 0.9, door.y, door.z) };

    // little planes to fly
    [[0xff5ca8, 345], [0x12b5a6, 330], [0xffc928, 315]].forEach(([c, z], i) => {
      const p = makeSmallPlane(c); p.name = ['Zoomer', 'Puffy', 'Buzzy'][i];
      p.home.set(352, GROUND, -z); p.homeYaw = Math.PI / 2; // facing east, toward the runway
      p.g.position.copy(p.home); p.g.rotation.y = p.homeYaw;
      this.group.add(p.g); this.planes.push(p);
    });

    // the jet's sightseeing trip: taxi, take off north, round the mountains and the jungle, over the city, land from the south
    const P: [number, number, number, number][] = [
      [372, 0, -232, 3], [372, 0, -150, 6], [380, 0, -95, 6], [RUNWAY_X, 0, -78, 4], [RUNWAY_X, 0, -150, 30], [RUNWAY_X, 0, -250, 55], [RUNWAY_X, 14, -330, 60],
      [395, 60, -470, 70], [300, 120, -680, 75], [0, 160, -720, 75], [-420, 240, -620, 75], [-800, 270, -300, 75], [-880, 230, 50, 75], [-700, 160, 420, 75],
      [-300, 130, 480, 70], [0, 110, 280, 55], [180, 90, 160, 55], [330, 60, 160, 50], [RUNWAY_X, 30, 60, 45], [RUNWAY_X, 8, -30, 40], [RUNWAY_X, 0, -110, 35],
      [RUNWAY_X, 0, -250, 12], [RUNWAY_X, 0, -330, 6], [385, 0, -345, 5], [372, 0, -300, 5], [372, 0, -232, 2],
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
    this.speeds.sort((a, b) => a.s - b.s);
    // solid wings and body while parked (so you can't walk through the planes)
    this.block = solid(2.2, 2, 14, this.gate.x, GROUND + 3.6, this.gate.z);
  }

  private speedAt(s: number) {
    const L = this.speeds; if (s <= L[0].s) return L[0].v;
    for (let k = 0; k < L.length - 1; k++) if (s < L[k + 1].s) { const u = (s - L[k].s) / (L[k + 1].s - L[k].s); return L[k].v + (L[k + 1].v - L[k].v) * u; }
    return L[L.length - 1].v;
  }

  /** Off we go (the child is in their seat). */
  depart() { this.trip = { s: 0, v: 0 }; this.stairsG.visible = false; this.block?.setEnabled(false); }
  private block: InstanceType<R['Collider']> | null = null;
  get parked() { return !this.trip; }
  /** Where the child sits in the jet, in the world, and which way they face. */
  seatWorld(out = new THREE.Vector3()) { this.jet.g.updateMatrixWorld(true); return { p: out.copy(this.jet.seat).applyMatrix4(this.jet.g.matrixWorld), facing: this.jet.g.rotation.y }; }
  /** Where the jet is and which way it is going (for the camera). */
  view() { return { p: this.jet.g.position, h: this.jet.g.rotation.y, v: this.trip?.v ?? 0 }; }

  update(dt: number) {
    this.t += dt;
    for (const p of this.planes) if (!p.flying) p.prop.rotation.z += dt * 2;
    const tr = this.trip, g = this.jet.g;
    if (tr) {
      const want = this.speedAt(tr.s);
      tr.v += Math.sign(want - tr.v) * Math.min(Math.abs(want - tr.v), dt * (want > tr.v ? 6 : 8));
      tr.s = Math.min(this.len, tr.s + Math.max(1, tr.v) * dt);
      const u = tr.s / this.len, p = this.path.getPointAt(u), ahead = this.path.getPointAt(Math.min(1, u + 6 / this.len)), behind = this.path.getPointAt(Math.max(0, u - 6 / this.len));
      g.position.copy(p);
      const yaw = Math.atan2(ahead.x - behind.x, ahead.z - behind.z), pitch = Math.atan2(ahead.y - behind.y, Math.hypot(ahead.x - behind.x, ahead.z - behind.z));
      let turn = yaw - g.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const roll = p.y > GROUND + 5 ? Math.max(-0.6, Math.min(0.6, turn * 25)) : 0;
      g.rotation.set(-pitch, yaw, -roll, 'YXZ');
      if (tr.s >= this.len - 0.01) { this.trip = null; g.position.copy(this.gate); g.rotation.set(0, 0, 0); this.stairsG.visible = true; if (this.block) this.block.setEnabled(true); this.onArrive?.(); }
    }
    this.jet.riders.forEach((m: any, k: number) => poseMonster(m, this.t + k * 3, { emo: tr && tr.v > 20 ? (k % 3 ? 'happy' : 'wow') : 'happy', waveR: !tr ? Math.max(0, Math.sin(this.t * 2 + k)) : 0 }));
  }
}
