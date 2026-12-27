// Every car in the city, moving or parked, is solid and can be driven.
// The child gets in, drives with the stick (hold Space or ✕ for turbo), and has four buttons:
// lights, wipers, honk (a visual honk, no sound) and bounce. A third of the cars have wings (F or △). Cars left behind wait where they are
// and go back home once the child is far away.
import * as THREE from 'three';
import { Kit } from './kit';
import { clearM, litM, lampM, type CarParts } from './carModel';
import { CAR_HITS } from '../engine/thin';
import { HORNS } from './carLook';
import type { R } from '../engine/physics';
import type { Actions } from '../engine/input';

type World = InstanceType<R['World']>;
type Body = InstanceType<R['RigidBody']>;

export interface Car {
  g: THREE.Group;
  traffic: any | null;        // the route car from the video's traffic, or null when parked
  body: Body | null;          // solid box when nobody is driving it
  home: { x: number; y: number; z: number; ry: number };
  van: boolean;
  moved: boolean;             // the child drove it somewhere
  awayT: number;
  /** a flying car: its two wings */
  wings?: THREE.Mesh[];
  /** what the child's own things are called: `own` cars live in the garage (world/lots) and go home there */
  own?: string;
  /** the child's changes to it (a horn of its own, a trail), see carLook.ts */
  look?: { horn?: string; trail?: string };
  /** another player drives it (net/things.ts) */
  friend?: boolean;
}
export const partsOf = (car: Car | THREE.Group) => ((car as Car).g ?? car as THREE.Group).userData.car as CarParts;

/** the box a car is driven with keeps low: it rolls under awnings and over kerbs */
const HALF = { y: 0.5 };

export function buildCars(scene: THREE.Scene, S: any, RAPIER: R, world: World) {
  const L = S.life;
  const cars: Car[] = [];
  const isVan = (g: THREE.Group) => (g.userData.car as CarParts).van;
  const solidBox = (car: Car) => {
    const HALF = partsOf(car).half;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(car.g.position.x, car.g.position.y + HALF.y, car.g.position.z));
    const ry = car.g.rotation.y; body.setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }, true);
    world.createCollider(RAPIER.ColliderDesc.cuboid(HALF.x, HALF.y, HALF.z), body);
    return body;
  };
  for (const c of L.cars) { c.g.rotation.order = 'YXZ'; const car: Car = { g: c.g, traffic: c, body: null, home: { x: 0, y: 0, z: 0, ry: 0 }, van: isVan(c.g), moved: false, awayT: 0 }; car.body = solidBox(car); cars.push(car); }
  for (const g of L.parked as THREE.Group[]) { g.rotation.order = 'YXZ'; const car: Car = { g, traffic: null, body: null, home: { x: g.position.x, y: g.position.y, z: g.position.z, ry: g.rotation.y }, van: isVan(g), moved: false, awayT: 0 }; car.body = solidBox(car); cars.push(car); }
  // every third car can fly, and so can the parked one nearest the fountain
  const parked = cars.filter((c) => !c.traffic).sort((a, b) => Math.hypot(a.home.x, a.home.z) - Math.hypot(b.home.x, b.home.z));
  const small = (c: Car) => partsOf(c).half.z < 2.3; parked.filter(small).forEach((c, i) => { if (i % 3 === 0) addWings(c); }); cars.filter((c) => c.traffic && small(c)).forEach((c, i) => { if (i % 3 === 1) addWings(c); });
  // cars the child left in the road make traffic wait behind them
  L.blockers = [] as THREE.Vector3[];

  /** Flat distance from a point to the outside of a car's box (0 when touching). */
  function gap(car: Car, x: number, z: number) {
    const g = car.g, ry = g.rotation.y, dx = x - g.position.x, dz = z - g.position.z;
    const lx = dx * Math.cos(ry) - dz * Math.sin(ry), lz = dx * Math.sin(ry) + dz * Math.cos(ry);
    const H = partsOf(car).half; return Math.hypot(Math.max(0, Math.abs(lx) - H.x), Math.max(0, Math.abs(lz) - H.z));
  }
  function nearest(p: THREE.Vector3, within = 1.3) {
    let best: Car | null = null, bd = within;
    for (const car of cars) {
      if (!car.g.visible || car.friend || car.g.position.y < -10) continue;
      if (Math.abs(car.g.position.x - p.x) > 8 || Math.abs(car.g.position.z - p.z) > 8 || Math.abs(car.g.position.y - p.y) > 2) continue;
      const d = gap(car, p.x, p.z); if (d < bd) { bd = d; best = car; }
    }
    return best;
  }

  /** Keep the solid boxes on the moving traffic. */
  function update() {
    for (const car of cars) {
      if (!car.body || !car.traffic || car.moved) continue;
      const g = car.g, ry = g.rotation.y;
      car.body.setNextKinematicTranslation({ x: g.position.x, y: g.position.y + partsOf(car).half.y, z: g.position.z });
      car.body.setNextKinematicRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) });
    }
  }

  /** Cars the child left somewhere go home once nobody is near. */
  function tidy(dt: number, p: THREE.Vector3, driving: Car | null) {
    for (const car of cars) {
      if (!car.moved || car === driving || car.friend) continue;
      const far = Math.hypot(car.g.position.x - p.x, car.g.position.z - p.z) > 120;
      car.awayT = far ? car.awayT + dt : 0;
      if (car.awayT < 10) continue;
      car.awayT = 0; car.moved = false;
      L.blockers = L.blockers.filter((v: THREE.Vector3) => v !== car.g.position);
      if (car.traffic) { car.traffic.taken = false; } // it rejoins its route where it left off
      else { car.g.position.set(car.home.x, car.home.y, car.home.z); car.g.rotation.set(0, car.home.ry, 0); }
      if (car.body) world.removeRigidBody(car.body);
      car.body = solidBox(car);
    }
  }

  /** One more car: it lives at `home` and goes back there. */
  function add(g: THREE.Group, x: number, y: number, z: number, ry: number): Car {
    g.rotation.order = 'YXZ'; g.position.set(x, y, z); g.rotation.set(0, ry, 0); scene.add(g); const car: Car = { g, traffic: null, body: null, home: { x, y, z, ry }, van: isVan(g), moved: false, awayT: 0 }; car.body = solidBox(car); cars.push(car); return car;
  }
  function remove(car: Car) { const i = cars.indexOf(car); if (i >= 0) cars.splice(i, 1); if (car.body) world.removeRigidBody(car.body); car.body = null; scene.remove(car.g); L.blockers = L.blockers.filter((v: THREE.Vector3) => v !== car.g.position); }
  /** The car was put somewhere else: its solid box goes there too. */
  function settle(car: Car) { L.blockers = L.blockers.filter((v: THREE.Vector3) => v !== car.g.position); if (car.body) world.removeRigidBody(car.body); car.body = solidBox(car); }
  /** No solid box: somebody drives it. */
  function free(car: Car) { if (car.body) world.removeRigidBody(car.body); car.body = null; }
  /** Straight home with it, wherever it is. */
  function sendHome(car: Car) { car.moved = true; car.awayT = 11; car.g.position.x += 1e4; tidy(0, car.g.position.clone().setX(0), null); }
  return { cars, nearest, update, tidy, gap, add, remove, settle, free, sendHome };
}

/** The driver's seat of a car, in world space. */
export function seatOf(car: Car, at = car.g.position, h = car.g.rotation.y) {
  const [lx, up, lz] = partsOf(car).sit;
  return { x: at.x + lx * Math.cos(h) + lz * Math.sin(h), y: at.y + up, z: at.z - lx * Math.sin(h) + lz * Math.cos(h), facing: h, legsOut: true };
}
/** Where the child stands to climb in: beside the driver's door. */
export function doorSpot(car: Car, from?: THREE.Vector3) {
  const g = car.g, h = g.rotation.y, P = partsOf(car), lz = P.sit[2];
  // the side the child is standing on, so they never walk through the car
  const side = from ? Math.sign((from.x - g.position.x) * Math.cos(h) - (from.z - g.position.z) * Math.sin(h)) || 1 : 1, lx = (P.half.x + 0.62) * side;
  return new THREE.Vector3(g.position.x + lx * Math.cos(h) + lz * Math.sin(h), g.position.y + 0.2, g.position.z - lx * Math.sin(h) + lz * Math.cos(h));
}

/** Some cars have wings: little ones folded on their sides, which slide out wide when the car flies. */
let wingG: THREE.BufferGeometry[] | null = null; const wingM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
export function addWings(car: Car) {
  if (car.wings) return;
  if (!wingG) wingG = [1, -1].map((s) => {
    const sh = new THREE.Shape(); sh.moveTo(0, -0.75); sh.lineTo(3.1, -0.85); sh.quadraticCurveTo(3.5, -0.7, 3.3, -0.45); sh.lineTo(0, 0.85); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }); g.rotateX(Math.PI / 2);
    if (s < 0) { g.scale(-1, 1, 1); const i = g.attributes.position.array as Float32Array, n = g.attributes.normal.array as Float32Array; for (let t = 0; t < i.length; t += 9) for (let k = 0; k < 3; k++) { [i[t + 3 + k], i[t + 6 + k]] = [i[t + 6 + k], i[t + 3 + k]]; [n[t + 3 + k], n[t + 6 + k]] = [n[t + 6 + k], n[t + 3 + k]]; } }
    const k = new Kit(); k.add(g, 0xd6d2c8); k.box(3.0, 0.06, 0.2, 0xffc928, s * 1.6, 0.05, -0.55); k.box(0.3, 0.07, 1.1, 0xff5d73, s * 2.5, 0.05, -0.4); k.box(0.3, 0.07, 1.2, 0x3dbeff, s * 2.0, 0.05, -0.32);
    k.add(new THREE.CylinderGeometry(0.13, 0.17, 0.9, 12), 0x5b6070, s * 1.5, -0.16, -0.1, { rx: Math.PI / 2 }); k.add(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12), 0xff8a3c, s * 1.5, -0.16, -0.57, { rx: Math.PI / 2 });
    return k.geo();
  });
  car.wings = [1, -1].map((s, i) => { const m = new THREE.Mesh(wingG![i], wingM); m.position.set(s * 0.96, 0.98, -0.25); m.castShadow = true; car.g.add(m); return m; });
  foldWings(car, 0);
}
/** 0 folded along the side, 1 stretched out. */
function foldWings(car: Car, k: number, flap = 0) { car.wings?.forEach((m, i) => { const s = i ? -1 : 1; m.scale.set(0.22 + 0.78 * k, 0.7 + 0.3 * k, 0.7 + 0.3 * k); m.rotation.z = s * (0.5 - 0.42 * k + flap); }); }

/** Another player drives it: windows to look through, wings out while it flies. */
export function showDriven(g: THREE.Group, on: boolean) { const P = g.userData.car as CarParts; if (on) { P.glass.userData.was ??= P.glass.material; P.glass.material = clearM; } else if (P.glass.userData.was) P.glass.material = P.glass.userData.was; }
export { foldWings };

/** What the ground and the sky are like where the car is; set by main each step. */
export interface Road { /** 0 dry .. 1 soaking or snowy: the car slides more */ slip: number; /** is this spot over water */ water: (x: number, z: number) => boolean; /** how high the water stands there */ level?: (x: number, z: number) => number | null }

const CRUISE = 19, TURBO = 48, MAX_R = 9, FLY = 34, FLY_TURBO = 75, SKY = 380;
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// things every driven car shares, made once so getting in never makes the graphics card wait
const bubbles = new Map<string, THREE.SpriteMaterial>();
/** what a honk looks like: a speech bubble that pops over the car */
export function bubbleOf(text: string) {
  const was = bubbles.get(text); if (was) return was;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d')!;
  x.fillStyle = '#fffbef'; x.strokeStyle = '#23305a'; x.lineWidth = 8;
  x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 50 : 62; x.lineTo(128 + Math.cos(a) * r * 1.8, 64 + Math.sin(a) * r * 0.9); } x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#ff3d6e'; x.font = `700 ${text.length > 7 ? 32 : 50}px Fredoka`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 68);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }); bubbles.set(text, m); return m;
}
let shared: { bubble: THREE.SpriteMaterial; beam: THREE.Mesh; flame: THREE.BufferGeometry; flameM: THREE.MeshBasicMaterial; wiper: THREE.BufferGeometry; wiperM: THREE.Material } | null = null;
function kitOf() {
  if (shared) return shared;
  // a speech-bubble style HONK! that pops over the car
  const bubble = bubbleOf('HONK!');
  // the headlights' pool of light on the road (a real lamp would make every material in the city start over)
  const c2 = document.createElement('canvas'); c2.width = 64; c2.height = 128; const y = c2.getContext('2d')!;
  for (const cx of [22, 42]) { const g = y.createRadialGradient(cx, 92, 2, cx, 70, 60); g.addColorStop(0, 'rgba(255,240,200,.75)'); g.addColorStop(0.5, 'rgba(255,235,190,.28)'); g.addColorStop(1, 'rgba(255,235,190,0)'); y.fillStyle = g; y.fillRect(0, 0, 64, 128); }
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 18), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6 }));
  beam.rotation.x = -Math.PI / 2; beam.rotation.z = 0; beam.position.set(0, 0.14, 11); beam.scale.y = -1; beam.renderOrder = 2;
  const flame = new THREE.ConeGeometry(0.2, 1.5, 10, 1, true); flame.translate(0, 0.75, 0); flame.rotateX(-Math.PI / 2);
  const flameM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.1, 0.25), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const wiper = new THREE.BoxGeometry(0.03, 0.55, 0.03); wiper.translate(0, 0.28, 0);
  return (shared = { bubble, beam, flame, flameM, wiper, wiperM: new THREE.MeshStandardMaterial({ color: 0x20222e, roughness: 0.6 }) });
}
/** Draw the shared things once at load so the first drive starts at once. Returns how to put them away again. */
export function warmDrive(scene: THREE.Scene, at: THREE.Vector3) {
  const k = kitOf(), g = new THREE.Group(), box = new THREE.BoxGeometry(0.1, 0.1, 0.1).toNonIndexed(), col = new Float32Array(box.attributes.position.count * 3).fill(1);
  box.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.add(k.beam.clone(), new THREE.Mesh(k.flame, k.flameM), new THREE.Sprite(k.bubble), new THREE.Mesh(box, litM), new THREE.Mesh(box, clearM));
  g.position.copy(at).y -= 3; g.traverse((o) => { o.frustumCulled = false; }); scene.add(g);
  return () => { scene.remove(g); };
}

/** The car the child is driving right now. */
export class Drive {
  heading: number;
  speed = 0;
  vy = 0;
  steer = 0;
  grounded = true;
  lights = false;
  wipers = false;
  bump = 0;      // >0 just after hitting something
  honkT = 0;
  hopT = 0;
  /** turbo is on this moment */
  turbo = false;
  /** wings out, up in the air */
  flying = false;
  landing = false; /** a flying car that came down on the water: it floats, drives slowly like a boat, and flies on when it rises */ afloat = false;
  readonly body: Body;
  readonly parts: CarParts;
  private col: InstanceType<R['Collider']>;
  private ctrl: InstanceType<R['KinematicCharacterController']>;
  private pitch = 0;
  private slope = 0;
  /** how much longer than a small car (half) */
  private long = 0;
  private roll = 0;
  private squash = 0;
  private bubble: THREE.Sprite;
  private beam: THREE.Mesh;
  private flames: THREE.Mesh[] = [];
  private extras: THREE.Object3D[] = [];
  private arms: THREE.Mesh[] = []; private wipeT = 0;
  private spin = 0;
  /** the way the car really moves: it lags behind the nose a little, more on a wet road */
  private going: number;
  /** the flashing lights are on: traffic makes way */
  siren = false;
  /** the part that moves is out: ladder up, load tipped, back doors open (0..1, and where it is going) */
  out = 0; outTo = 0;
  private back = 99;
  private stuckT = 0; private last = new THREE.Vector3(); private auto: { h: number; t: number } | null = null;
  /** the line the child chose, the way round things right now, and how far it is clear ahead */
  private aim = 0; private goal = 0; private side = 1; private ahead = 99; private lookIn = 0; private awayT = 0;
  /** places the car rolled freely through a moment ago, to go back to if it ever gets wedged */
  private crumbs: { p: THREE.Vector3; h: number }[] = []; private jams = 0;
  private wing = 0;
  private t = 0;
  private ray: InstanceType<R['Ray']>;

  constructor(private RAPIER: R, private world: World, public car: Car) {
    const g = car.g;
    this.heading = this.going = this.aim = this.goal = g.rotation.y;
    const P = this.parts = g.userData.car as CarParts, big = P.half.z - 2.2;
    this.long = big;
    if (car.body) { world.removeRigidBody(car.body); car.body = null; }
    if (car.traffic) car.traffic.taken = true;
    car.moved = true;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(g.position.x, g.position.y + HALF.y + 0.05, g.position.z));
    // round from above: the car can always turn, right next to a wall too, and glides over kerbs
    this.col = world.createCollider(RAPIER.ColliderDesc.roundCylinder(HALF.y - 0.25, Math.max(0.95, P.half.x - 0.08), 0.25), this.body);
    this.ctrl = world.createCharacterController(0.05);
    this.ctrl.enableAutostep(0.45, 0.3, true);
    this.ctrl.enableSnapToGround(0.5);
    this.ctrl.setMaxSlopeClimbAngle((60 * Math.PI) / 180); this.ctrl.setMinSlopeSlideAngle((60 * Math.PI) / 180);
    this.ctrl.setApplyImpulsesToDynamicBodies(true);
    (this.ctrl as any).setCharacterMass?.(900);
    this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
    this.last.copy(this.position);

    const k = kitOf();
    P.glass.userData.was = P.glass.material; P.glass.material = clearM; // see the child inside
    this.beam = k.beam.clone(); this.beam.visible = false; this.beam.position.z += big; g.add(this.beam); this.extras.push(this.beam);
    for (const s of [-0.55, 0.55]) { const f = new THREE.Mesh(k.flame, k.flameM); f.position.set(s, 0.42 + (P.wheelR > 0.8 ? 0.9 : 0), -2.3 - big); f.visible = false; g.add(f); this.flames.push(f); this.extras.push(f); }
    for (const s of [-0.55, 0.15]) { const arm = new THREE.Mesh(k.wiper, k.wiperM); arm.position.set(s * (big > 0.5 ? 1.3 : 1), P.screen.y, P.screen.z); arm.rotation.set(-P.screen.lean, 0, -1.45, 'XYZ'); g.add(arm); this.arms.push(arm); this.extras.push(arm); }
    this.bubble = new THREE.Sprite(car.look?.horn ? bubbleOf(HORNS[car.look.horn][0]) : k.bubble); this.bubble.position.set(0, P.roof + 1.2, 0); this.bubble.visible = false; this.bubble.renderOrder = 10;
    g.add(this.bubble); this.extras.push(this.bubble);
  }

  /** blown somewhere by a strong wind (flying) */
  blow(x: number, z: number, heading: number) { const t = this.body.translation(); this.body.setTranslation({ x, y: t.y, z }, true); this.body.setNextKinematicTranslation({ x, y: t.y, z }); this.heading = heading; }
  get position() { const t = this.body.translation(); return new THREE.Vector3(t.x, t.y - HALF.y - 0.05, t.z); }
  get vel() { return new THREE.Vector3(Math.sin(this.going) * this.speed, this.vy, Math.cos(this.going) * this.speed); }

  honk() { this.honkT = 0.9; this.squash = 1; }
  hop() { if (this.grounded && !this.flying) { this.vy = 5.5; this.grounded = false; this.hopT = 1; } }
  tool(n: number) {
    if (n === 1) { this.lights = !this.lights; this.parts.lamps.material = this.lights ? litM : lampM; }
    if (n === 2) { if (this.parts.siren) this.siren = !this.siren; else this.wipers = !this.wipers; }
    if (n === 3) this.honk();
    if (n === 4) { if (this.moves) this.outTo = this.outTo ? 0 : 1; else this.hop(); }
  }

  /** does it have a ladder, a tipper or doors at the back? */
  get moves() { const P = this.parts; return !!(P.ladder || P.tip || P.back); }

  /** Wings out and up, or come down and fold them. False if this car has no wings. */
  wings() {
    if (!this.car.wings) return false;
    if (this.afloat) { this.afloat = false; this.vy = 13; return true; }
    if (this.flying) { this.landing = !this.landing; return true; }
    this.flying = true; this.landing = this.afloat = false; this.vy = 13; this.ctrl.disableSnapToGround();
    return true;
  }

  /** The first real wall along a flat direction: how far, and which way it faces. Slopes and soft things do not count. */
  private wallAt(from: { x: number; y: number; z: number }, h: number, len: number, up = 0.35) {
    this.ray.origin = { x: from.x, y: from.y + up, z: from.z }; this.ray.dir = { x: Math.sin(h), y: 0, z: Math.cos(h) };
    const hit = this.world.castRayAndGetNormal(this.ray, len, true, this.RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, CAR_HITS, this.col, this.body);
    if (!hit || Math.abs(hit.normal.y) > 0.55) return null;
    return { d: hit.timeOfImpact, nx: hit.normal.x, nz: hit.normal.z };
  }
  /** How far the whole width of the car can go in a direction. */
  private clear(h: number, len: number) {
    const t = this.body.translation(), c = Math.cos(h), q = Math.sin(h); let d = len;
    for (const o of [-1.05, 0, 1.05]) { const w = this.wallAt({ x: t.x + c * o, y: t.y, z: t.z - q * o }, h, d); if (w) d = Math.min(d, w.d); }
    return d;
  }
  private floor(x: number, y: number, z: number, len: number) {
    this.ray.origin = { x, y, z }; this.ray.dir = { x: 0, y: -1, z: 0 };
    const h = this.world.castRay(this.ray, len, true, this.RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, CAR_HITS, this.col, this.body);
    return h ? y - h.timeOfImpact : null;
  }

  /** One fixed physics step of driving. Returns how hard we hit something (0 = nothing). */
  step(dt: number, a: Actions, road: Road): number {
    this.t += dt;
    this.turbo = a.turbo && (this.flying ? !this.landing : a.moveY > -0.1);
    if (this.flying) return this.fly(dt, a, road);
    const thr = this.turbo ? Math.max(1, a.moveY) : a.moveY, P = this.parts;
    // smooth the stick a little so keyboard steering isn't twitchy
    this.steer += (a.moveX - this.steer) * Math.min(1, dt * 9);
    const turny = Math.abs(this.steer);
    // a hard turn slows the car by itself, so it always gets round the corner
    const target = thr > 0 ? thr * P.go * (this.turbo ? TURBO * (1 - 0.3 * turny) : CRUISE * (1 - 0.38 * turny)) : thr * MAX_R;
    const braking = Math.sign(target) !== Math.sign(this.speed) && Math.abs(this.speed) > 0.3 && Math.abs(target) > 0.05;
    const rate = braking ? 30 : Math.abs(target) < 0.05 ? 9 : Math.abs(target) > Math.abs(this.speed) ? (this.turbo ? 38 : 16) : 16;
    this.speed += Math.max(-rate * dt, Math.min(rate * dt, target - this.speed));
    const sp = Math.abs(this.speed), t = this.body.translation();
    // steering: strong at town speed, and it can turn on the spot when standing still
    if (sp < 1.5 && Math.abs(thr) < 0.1) this.heading -= this.steer * 1.5 * P.turn * dt;
    else this.heading -= this.steer * P.turn * (2.3 / (1 + sp * 0.022)) * Math.min(1, sp / 3) * Math.sign(this.speed) * dt;
    // the car helps: it heads where the child last pointed it (straight along the street), goes round what is
    // in the way, and comes back to its line afterwards
    let stopAt = 1e9;
    if (turny > 0.1 || this.speed < 1) { this.aim = this.heading; this.awayT = 0; }
    if (this.speed > 1 && !this.auto) {
      if (turny < 0.1 && Math.abs(t.x) < 226 && Math.abs(t.z) < 226 && t.y < 2 && Math.hypot(t.x, t.z) > 34) {
        const near = Math.round(this.aim / (Math.PI / 2)) * (Math.PI / 2), d = near - this.aim; if (Math.abs(d) < 0.4) this.aim += d * Math.min(1, dt * 3);
      }
      const len = 3.5 + this.long + sp * 0.5;
      if (--this.lookIn <= 0) { // ten looks a second
        this.lookIn = 6; this.goal = this.aim;
        if (this.clear(this.aim, len) < len) {
          const first = turny > 0.1 ? -Math.sign(this.steer) : this.side; let best = -1;
          search: for (const off of [0.14, 0.28, 0.45, 0.65, 0.9, 1.2, 1.55]) for (const way of [first, -first]) {
            if (turny > 0.1 && way !== first) continue;
            const c = this.clear(this.aim + way * off, len);
            if (c > best + 0.5) { best = c; this.goal = this.aim + way * off; this.side = way; }
            if (c >= len) break search;
          }
        }
        this.ahead = this.clear(this.heading, 8 + this.long) - this.long;
      }
      const d = angle(this.goal - this.heading), hurry = this.ahead < 8 ? 3.5 + (8 - this.ahead) * 0.8 : 2.6;
      if (Math.abs(d) > 0.01) this.heading += Math.sign(d) * Math.min(Math.abs(d), (Math.abs(d) * hurry + 0.15) * dt);
      if (turny > 0.1) this.aim = this.heading;
      // pushed far off its line for a while (the end of a street): that is the new line
      this.awayT = Math.abs(angle(this.goal - this.aim)) > 0.8 ? this.awayT + dt : 0; if (this.awayT > 0.7) { this.aim = this.heading; this.awayT = 0; }
      stopAt = Math.max(0, this.ahead - 1.9);
    }
    // backing up: the tail stops before the wall
    if (this.speed < -0.3) { if (--this.lookIn <= 0) { this.lookIn = 5; this.back = this.clear(this.heading + Math.PI, 5 + this.long) - this.long; } this.speed = Math.max(this.speed, -Math.max(0, this.back - 2.1) * 4); }
    // pushing but not getting anywhere? turn to the most open side and roll on; still wedged, hop back to the road
    const p = this.position, far = Math.hypot(p.x - this.last.x, p.z - this.last.z);
    if (far > 1.6) { this.stuckT = 0; this.last.copy(p); if (this.jams > 0 && far > 1.6 && !this.auto) this.jams = Math.max(0, this.jams - 0.5); if (sp > 7 && this.grounded && !road.water(t.x, t.z)) { this.crumbs.push({ p: p.clone(), h: this.heading }); if (this.crumbs.length > 12) this.crumbs.shift(); } }
    else if (Math.abs(thr) > 0.3) {
      this.stuckT += dt;
      if (this.stuckT > 0.8 && this.jams < 2) {
        const cx = Math.cos(this.heading), sx = Math.sin(this.heading); let bh = this.heading, bs = -1;
        for (let i = 0; i < 16; i++) {
          const h = this.heading + (i / 16) * Math.PI * 2, c = Math.cos(h), q = Math.sin(h), d = this.clear(h, 14);
          const k = d + 2 * (q * sx + c * cx); if (k > bs) { bs = k; bh = h; }
        }
        this.auto = { h: bh, t: 1 }; this.stuckT = 0; this.jams++; this.hop();
      } else if (this.stuckT > 0.8) {
        this.goBack();
        return 0;
      }
    } else this.stuckT = 0;
    if (this.auto) { this.auto.t -= dt; this.heading += angle(this.auto.h - this.heading) * Math.min(1, dt * 9); this.speed = Math.min(this.speed, 6); this.aim = this.goal = this.heading; if (this.auto.t <= 0) this.auto = null; }
    if (road.water(t.x, t.z) && p.y < -0.9) { this.sunk += dt; if (this.sunk > 1.1) { this.goBack(); return 0; } } else this.sunk = 0; // splash! and back on the road
    // tyres: the car follows its nose, and slides wide on a wet or snowy road
    const grip = sp < 3 ? 40 : (16 - 12.5 * Math.min(1, road.slip)) * (this.turbo ? 0.75 : 1);
    this.going += angle(this.heading - this.going) * Math.min(1, dt * grip);
    this.vy += -22 * dt;
    if (this.speed > 0 && stopAt < 6) this.speed = Math.min(this.speed, stopAt * 5 + 0.5);
    const fx = Math.sin(this.going), fz = Math.cos(this.going);
    const mv = this.move({ x: fx * this.speed * dt, y: this.vy * dt, z: fz * this.speed * dt });
    const wasGrounded = this.grounded;
    this.grounded = this.ctrl.computedGrounded();
    if (this.grounded && this.vy < 0) { if (!wasGrounded && this.vy < -4) this.squash = Math.min(1, -this.vy / 8); this.vy = -1; }
    if (t.y < -30) { this.goBack(); this.vy = 0; return 0; }
    // rubbing along something: keep the speed we really made
    const along = Math.abs(mv.x * fx + mv.z * fz) / dt, now = Math.abs(this.speed);
    let hit = 0;
    if (now > 2 && along < now * 0.8) {
      let wall = false;
      for (let k = 0; k < this.ctrl.numComputedCollisions(); k++) { const c = this.ctrl.computedCollision(k); if (c && Math.abs(c.normal1.y) < 0.5) { wall = true; break; } }
      if (wall) { hit = now > 12 && along < now * 0.3 ? Math.min(1, now / 24) : 0; if (hit) { this.bump = 0.5; this.squash = Math.max(this.squash, hit); } this.speed = Math.sign(this.speed) * Math.max(along, now * 0.6); }
    }
    return hit;
  }
  /** Back to the last good bit of road (wedged somewhere, or in the water). */
  private goBack() {
    const p = this.position, c = [...this.crumbs].reverse().find((q) => Math.hypot(q.p.x - p.x, q.p.z - p.z) > 5) ?? { p: new THREE.Vector3(this.car.home.x || 0, this.car.home.y, this.car.home.z || 30), h: this.car.home.ry };
    this.body.setTranslation({ x: c.p.x, y: c.p.y + HALF.y + 0.6, z: c.p.z }, true); this.heading = this.going = this.aim = this.goal = c.h + Math.PI; this.speed = 0; this.vy = 0; this.stuckT = 0; this.jams = 0; this.auto = null; this.squash = 1; this.last.copy(c.p); this.crumbs = []; this.sunk = 0;
  }
  private sunk = 0;
  private move(d: { x: number; y: number; z: number }) {
    this.ctrl.computeColliderMovement(this.col, d, undefined, CAR_HITS);
    const mv = this.ctrl.computedMovement(), t = this.body.translation();
    this.body.setNextKinematicTranslation({ x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z });
    return mv;
  }

  /** Flying: go and turn as on the road, hold Space (✕) to rise; it stays at its height, and never flies into things. */
  private fly(dt: number, a: Actions, road: Road): number {
    const t = this.body.translation(), top = this.afloat ? (a.turbo ? 20 : 12) : a.turbo ? FLY_TURBO : FLY; if (this.afloat && a.hold) this.afloat = false;
    this.steer += (a.moveX - this.steer) * Math.min(1, dt * 6);
    const want = this.landing ? 6 * Math.max(0, a.moveY) : (this.turbo ? Math.max(1, a.moveY) : a.moveY > 0 ? a.moveY : a.moveY * 0.35) * top;
    this.speed += (want - this.speed) * Math.min(1, dt * (this.landing ? 3 : 1.6));
    this.heading -= this.steer * 1.5 * dt; this.going += angle(this.heading - this.going) * Math.min(1, dt * 5);
    let vy = this.landing ? -10 : a.hold ? 15 : 0; const landing = this.landing;
    const look = Math.abs(this.speed) * 0.9 + 6, w = this.speed > 1 && !this.landing ? this.wallAt(t, this.going, look, 0) : null;
    if (w) { vy = 20; if (w.d < 9) this.speed *= Math.exp(-dt * 7); }
    const gy = this.floor(t.x, t.y, t.z, 500), h = gy == null ? 99 : t.y - HALF.y - gy, wet = road.water(t.x, t.z);
    if (landing) vy = -Math.max(7, Math.min(45, h * 0.9)); // from high up it comes down fast, and softly at the end
    if (!this.landing && h < 5) vy = Math.max(vy, (5 - h) * 3);
    // on the water it floats; at the edge it lands by itself
    const top_ = wet ? Math.max(road.level?.(t.x, t.z) ?? 0, gy ?? -99) : 0, over = t.y - HALF.y - top_ - 0.12;
    if (wet && landing) { vy = -Math.max(3, Math.min(45, over * 0.9)); if (over < 0.4) { this.landing = false; this.afloat = true; this.squash = 1; this.onWater?.(); } }
    if (this.afloat) { if (wet) { vy = Math.max(-6, Math.min(6, -over * 5)); if (gy != null && gy > top_ + 0.1) this.afloat = false; } else { this.afloat = false; this.landing = true; } }
    else if (wet && !landing && over < 5) vy = Math.max(vy, 5);
    if (t.y > SKY) vy = Math.min(vy, -2);
    this.vy += (vy - this.vy) * Math.min(1, dt * (landing ? 6 : 3));
    for (const [v, lim, ax] of [[t.x, 2300, 0], [t.z, 2100, 1]] as const) if (Math.abs(v) > lim) this.heading += angle(Math.atan2(-t.x, -t.z) - this.heading) * dt * (ax ? 1.5 : 1.5);
    this.move({ x: Math.sin(this.going) * this.speed * dt, y: this.vy * dt, z: Math.cos(this.going) * this.speed * dt });
    this.grounded = this.ctrl.computedGrounded();
    if (this.landing && (this.grounded || h < 0.3)) { this.flying = this.landing = false; this.squash = 1; this.vy = -1; this.speed *= 0.6; this.ctrl.enableSnapToGround(0.5); this.last.copy(this.position); }
    return 0;
  }
  /** it came down on the water (main makes the splash) */
  onWater: (() => void) | null = null;

  /** Move the drawn car to the physics, and animate wheels, lights, wings, honk. */
  sync(dt: number) {
    const g = this.car.g, p = this.position, P = this.parts;
    g.position.copy(p);
    if (this.flying) g.position.y += Math.sin(this.t * 2.2) * 0.1;
    g.rotation.y = this.heading;
    // nose up or down with the hill (or the climb), nod on speed changes, lean into turns
    const lastSpeed = (g.userData.ls as number) ?? 0; g.userData.ls = this.speed;
    const accel = (this.speed - lastSpeed) / Math.max(dt, 1e-3);
    let hill = 0;
    if (this.flying) hill = Math.max(-0.4, Math.min(0.4, this.vy * 0.022));
    else if (this.grounded && p.y !== 0) { const sx = Math.sin(this.heading) * 1.5, sz = Math.cos(this.heading) * 1.5, a = this.floor(p.x + sx, p.y + 1.8, p.z + sz, 4), b = this.floor(p.x - sx, p.y + 1.8, p.z - sz, 4); if (a != null && b != null) hill = Math.atan2(a - b, 3); }
    this.slope += (hill - this.slope) * Math.min(1, dt * 8);
    this.pitch += (Math.max(-0.08, Math.min(0.08, -accel * 0.006)) - this.pitch) * Math.min(1, dt * 6);
    g.rotation.x = this.pitch - this.slope;
    const lean = this.flying ? this.steer * 0.42 : -this.steer * Math.min(1, Math.abs(this.speed) / 12) * 0.08;
    this.roll += (lean - this.roll) * Math.min(1, dt * 5); g.rotation.z = this.roll;
    this.squash = Math.max(0, this.squash - dt * 3);
    const sq = Math.sin(Math.min(1, this.squash) * Math.PI) * 0.12;
    g.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.3);
    this.bump = Math.max(0, this.bump - dt);
    // wheels roll and steer
    this.spin += (this.speed / P.wheelR) * dt;
    for (const w of P.front) { w.rotation.order = 'YXZ'; w.rotation.y = -this.steer * 0.45; w.rotation.x = this.spin; } P.rear.rotation.x = this.spin;
    this.beam.visible = this.lights && !this.flying;
    this.wing += ((this.flying ? 1 : 0) - this.wing) * Math.min(1, dt * 5); foldWings(this.car, this.wing, this.flying ? Math.sin(this.t * 7) * 0.05 : 0);
    // the flashing lights take turns
    if (P.siren) P.siren.forEach((m, i) => { m.material = this.siren && Math.floor(this.t * 5) % 2 === i ? litM : lampM; });
    this.out += Math.sign(this.outTo - this.out) * Math.min(Math.abs(this.outTo - this.out), dt * 0.9); moveOut(P, this.out);
    // wipers sweep back and forth
    if (this.wipers || this.wipeT % (Math.PI * 2) > 0.1) this.wipeT += dt * 5; else this.wipeT = 0;
    for (const w of this.arms) w.rotation.z = -1.45 + (0.5 - 0.5 * Math.cos(this.wipeT)) * 1.9;
    // turbo flames
    this.flames.forEach((f, i) => { f.visible = this.turbo; f.scale.set(1, 1, 0.8 + 0.5 * Math.abs(Math.sin(this.t * 40 + i * 2))); });
    // honk: bubble pops, car puffs up
    this.honkT = Math.max(0, this.honkT - dt);
    this.bubble.visible = this.honkT > 0;
    const k = this.honkT > 0 ? Math.min(1, (0.9 - this.honkT) * 8) : 0;
    this.bubble.scale.set(2.6 * k, 1.3 * k, 1);
    this.hopT = Math.max(0, this.hopT - dt);
  }

  /** Where the child can stand when getting out: driver side first, then the other side, back, front. */
  exitSpot(): THREE.Vector3 {
    const h = this.heading, p = this.position;
    const cap = new this.RAPIER.Capsule(0.45, 0.3);
    const H = this.parts.half, sx = H.x + 0.82, sz = this.parts.sit[2], ez = H.z + 1;
    for (const [lx, lz] of [[sx, sz], [-sx, sz], [0, -ez], [0, ez], [sx, -2], [-sx, 2]]) {
      const x = p.x + lx * Math.cos(h) + lz * Math.sin(h), z = p.z - lx * Math.sin(h) + lz * Math.cos(h);
      const f = this.floor(x, p.y + 1.6, z, 4); if (f == null) continue;
      const y = f + 0.1;
      const hit = this.world.intersectionWithShape({ x, y: y + 0.8, z }, { x: 0, y: 0, z: 0, w: 1 }, cap, undefined, undefined, this.col, this.body);
      if (!hit) return new THREE.Vector3(x, y, z);
    }
    return new THREE.Vector3(p.x, p.y + this.parts.roof + 0.3, p.z); // on the roof, if boxed in
  }

  /** Seat for the child, in world space. */
  seat() { const s = seatOf(this.car, this.position, this.heading); s.y += this.car.g.scale.y - 1; return s; }

  /** Park it: back to a plain solid box, our extras removed. */
  /** Put it somewhere else (just before the child gets out). */
  sendTo(p: THREE.Vector3, yaw: number) { this.flying = this.landing = this.afloat = false; this.speed = this.vy = 0; this.slope = 0; this.car.g.position.copy(p); this.car.g.rotation.set(0, yaw, 0); this.heading = this.going = yaw; }
  leave() {
    const g = this.car.g, P = this.parts, HALF = P.half;
    if (P.siren) for (const m of P.siren) m.material = lampM;
    g.rotation.x = -this.slope; g.rotation.z = 0; g.scale.set(1, 1, 1); foldWings(this.car, 0);
    for (const w of P.front) w.rotation.y = 0;
    P.glass.material = P.glass.userData.was; P.lamps.material = lampM;
    for (const o of this.extras) g.remove(o);
    this.world.removeCharacterController(this.ctrl);
    this.world.removeRigidBody(this.body);
    const body = this.world.createRigidBody(this.RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(g.position.x, g.position.y + HALF.y, g.position.z));
    body.setRotation({ x: 0, y: Math.sin(this.heading / 2), z: 0, w: Math.cos(this.heading / 2) }, true);
    this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(HALF.x, HALF.y, HALF.z), body);
    this.car.body = body;
  }
}

const ease = (k: number) => k * k * (3 - 2 * k);
/** Ladder up and out, load tipped, back doors open: 0 put away .. 1 all the way. */
export function moveOut(P: CarParts, k: number) {
  const e = ease(k);
  if (P.ladder) { P.ladder.rotation.x = -0.95 * Math.min(1, e * 1.6); (P.ladder.userData.inner as THREE.Mesh).position.z = 4.6 * Math.max(0, (e - 0.45) / 0.55); }
  if (P.tip) P.tip.rotation.x = -0.85 * e;
  if (P.back) P.back.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * 1.95 * e; });
}
