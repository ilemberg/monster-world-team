// Every car in the city, moving or parked, is solid and can be driven.
// The child gets in, drives with the stick, and has four buttons: lights, wipers,
// honk (a visual honk, no sound) and bounce. Cars left behind wait where they are
// and go back home once the child is far away.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { roadY } from './v2/geo.js';
// @ts-ignore
import { mat, mesh } from './v2/core.js';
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
}

const HALF = { x: 0.98, y: 0.5, z: 2.2 };
const MAX_F = 13, MAX_BOOST = 20, MAX_R = 5;

export function buildCars(scene: THREE.Scene, S: any, RAPIER: R, world: World) {
  const L = S.life;
  const cars: Car[] = [];
  const isVan = (g: THREE.Group) => { const b = new THREE.Box3().setFromObject(g); return b.max.y - g.position.y > 2.05; };
  const solidBox = (car: Car) => {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(car.g.position.x, car.g.position.y + HALF.y, car.g.position.z));
    const ry = car.g.rotation.y; body.setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }, true);
    world.createCollider(RAPIER.ColliderDesc.cuboid(HALF.x, HALF.y, HALF.z), body);
    return body;
  };
  for (const c of L.cars) { c.g.rotation.order = 'YXZ'; const car: Car = { g: c.g, traffic: c, body: null, home: { x: 0, y: 0, z: 0, ry: 0 }, van: isVan(c.g), moved: false, awayT: 0 }; car.body = solidBox(car); cars.push(car); }
  for (const g of L.parked as THREE.Group[]) { g.rotation.order = 'YXZ'; const car: Car = { g, traffic: null, body: null, home: { x: g.position.x, y: g.position.y, z: g.position.z, ry: g.rotation.y }, van: isVan(g), moved: false, awayT: 0 }; car.body = solidBox(car); cars.push(car); }
  // cars the child left in the road make traffic wait behind them
  L.blockers = [] as THREE.Vector3[];

  /** Flat distance from a point to the outside of a car's box (0 when touching). */
  function gap(car: Car, x: number, z: number) {
    const g = car.g, ry = g.rotation.y, dx = x - g.position.x, dz = z - g.position.z;
    const lx = dx * Math.cos(ry) - dz * Math.sin(ry), lz = dx * Math.sin(ry) + dz * Math.cos(ry);
    return Math.hypot(Math.max(0, Math.abs(lx) - HALF.x), Math.max(0, Math.abs(lz) - HALF.z));
  }
  function nearest(p: THREE.Vector3, within = 1.3) {
    let best: Car | null = null, bd = within;
    for (const car of cars) {
      if (!car.g.visible || car.g.position.y < -10) continue;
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
      car.body.setNextKinematicTranslation({ x: g.position.x, y: g.position.y + HALF.y, z: g.position.z });
      car.body.setNextKinematicRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) });
    }
  }

  /** Cars the child left somewhere go home once nobody is near. */
  function tidy(dt: number, p: THREE.Vector3, driving: Car | null) {
    for (const car of cars) {
      if (!car.moved || car === driving) continue;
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

  return { cars, nearest, update, tidy, gap };
}

/** The car the child is driving right now. */
export class Drive {
  heading: number;
  speed = 0;
  vy = 0;
  grounded = true;
  lights = false;
  wipers = false;
  bump = 0;      // >0 just after hitting something
  honkT = 0;
  hopT = 0;
  readonly body: Body;
  private col: InstanceType<R['Collider']>;
  private ctrl: InstanceType<R['KinematicCharacterController']>;
  private shape: InstanceType<R['Cuboid']>;
  private spot: THREE.SpotLight;
  private headM: THREE.MeshStandardMaterial[] = [];
  private swapped: [THREE.Mesh, THREE.Material][] = [];
  private wiperArms: THREE.Group[] = [];
  private wipeT = 0;
  private pitch = 0;
  private roll = 0;
  private squash = 0;
  private bubble: THREE.Sprite;
  private extras: THREE.Object3D[] = [];

  constructor(private RAPIER: R, private world: World, public car: Car) {
    const g = car.g;
    this.heading = g.rotation.y;
    if (car.body) { world.removeRigidBody(car.body); car.body = null; }
    if (car.traffic) car.traffic.taken = true;
    car.moved = true;
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(g.position.x, g.position.y + HALF.y + 0.05, g.position.z));
    this.col = world.createCollider(RAPIER.ColliderDesc.cuboid(HALF.x, HALF.y, HALF.z), this.body);
    this.setRot(this.heading);
    this.ctrl = world.createCharacterController(0.05);
    this.ctrl.enableAutostep(0.35, 0.3, true);
    this.ctrl.enableSnapToGround(0.5);
    this.ctrl.setMaxSlopeClimbAngle((40 * Math.PI) / 180);
    this.ctrl.setApplyImpulsesToDynamicBodies(true);
    (this.ctrl as any).setCharacterMass?.(900);
    this.shape = new RAPIER.Cuboid(HALF.x - 0.05, HALF.y * 0.6, HALF.z - 0.05);

    // this car's own copies of the glass (see-through, so the child shows inside) and headlamps
    g.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const mm = m.material as THREE.MeshStandardMaterial;
      if (Array.isArray(mm)) return;
      if ((mm as any).isMeshPhysicalMaterial && mm.metalness === 0.4 && mm.roughness === 0.22) {
        this.swapped.push([m, mm]); this.swapped[this.swapped.length - 1][0].material = new THREE.MeshStandardMaterial({ color: 0xcfe6ff, roughness: 0.15, transparent: true, opacity: 0.22, depthWrite: false });
      } else if (mm.emissive && mm.emissive.getHex() === 0xfff0c0) {
        this.swapped.push([m, mm]); const c = mm.clone(); m.material = c; this.headM.push(c);
      }
    });
    this.spot = new THREE.SpotLight(0xfff2d0, 0, 40, 0.55, 0.5, 1.2);
    this.spot.position.set(0, 0.9, 2.7); this.spot.target.position.set(0, 0, 14);
    g.add(this.spot, this.spot.target); this.extras.push(this.spot, this.spot.target);
    // wipers on the windscreen
    const wm = mat(0x1d1f26, { roughness: 0.6 }), wy = car.van ? 1.45 : 1.08, wz = car.van ? 1.0 : 0.86;
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * 0.42 - 0.2, wy, wz); g.add(arm); this.extras.push(arm);
      const blade = mesh(new THREE.BoxGeometry(0.03, 0.6, 0.03), wm, arm, 0, 0.3, 0); void blade;
      arm.rotation.z = -1.35; this.wiperArms.push(arm);
    }
    // a speech-bubble style HONK! that pops over the car
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d')!;
    x.fillStyle = '#fffbef'; x.strokeStyle = '#23305a'; x.lineWidth = 8;
    x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 50 : 62; x.lineTo(128 + Math.cos(a) * r * 1.8, 64 + Math.sin(a) * r * 0.9); } x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#ff3d6e'; x.font = '700 50px Fredoka'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HONK!', 128, 68);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }));
    this.bubble.scale.set(2.6, 1.3, 1); this.bubble.position.set(0, 3.0, 0); this.bubble.visible = false; this.bubble.renderOrder = 10;
    g.add(this.bubble); this.extras.push(this.bubble);
  }

  private setRot(h: number) { this.body.setRotation({ x: 0, y: Math.sin(h / 2), z: 0, w: Math.cos(h / 2) }, true); }

  get position() { const t = this.body.translation(); return new THREE.Vector3(t.x, t.y - HALF.y - 0.05, t.z); }
  get vel() { return new THREE.Vector3(Math.sin(this.heading) * this.speed, this.vy, Math.cos(this.heading) * this.speed); }

  honk() { this.honkT = 0.9; this.squash = 1; }
  hop() { if (this.grounded) { this.vy = 5.5; this.grounded = false; this.hopT = 1; } }
  tool(n: number) {
    if (n === 1) { this.lights = !this.lights; }
    if (n === 2) { this.wipers = !this.wipers; }
    if (n === 3) this.honk();
    if (n === 4) this.hop();
  }

  /** One fixed physics step of driving. Returns how hard we hit something (0 = nothing). */
  step(dt: number, a: Actions) {
    const thr = a.moveY, steer = a.moveX, max = a.run ? MAX_BOOST : MAX_F;
    const target = thr > 0 ? thr * max : thr * MAX_R;
    const braking = Math.sign(target) !== Math.sign(this.speed) && Math.abs(this.speed) > 0.3 && Math.abs(target) > 0.05;
    const rate = braking ? 18 : Math.abs(target) < 0.05 ? 4 : 7;
    this.speed += Math.max(-rate * dt, Math.min(rate * dt, target - this.speed));
    // steering: only while rolling, gentler at speed
    const turn = -steer * 1.9 * Math.max(-1, Math.min(1, this.speed / 5)) / (1 + Math.abs(this.speed) * 0.03);
    const nh = this.heading + turn * dt;
    const t = this.body.translation();
    if (turn !== 0) {
      const q = { x: 0, y: Math.sin(nh / 2), z: 0, w: Math.cos(nh / 2) };
      const hit = this.world.intersectionWithShape({ x: t.x, y: t.y + 0.25, z: t.z }, q, this.shape, undefined, undefined, this.col, this.body);
      if (!hit) { this.heading = nh; this.setRot(nh); }
    }
    this.vy += -22 * dt;
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    const desired = { x: fx * this.speed * dt, y: this.vy * dt, z: fz * this.speed * dt };
    this.ctrl.computeColliderMovement(this.col, desired);
    const mv = this.ctrl.computedMovement();
    this.body.setNextKinematicTranslation({ x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z });
    const wasGrounded = this.grounded;
    this.grounded = this.ctrl.computedGrounded();
    if (this.grounded && this.vy < 0) { if (!wasGrounded && this.vy < -4) this.squash = Math.min(1, -this.vy / 8); this.vy = -1; }
    if (t.y < -30) { this.body.setNextKinematicTranslation({ x: this.car.home.x || 0, y: 3, z: this.car.home.z || 16 }); this.vy = 0; }
    // hit something: lose speed and wobble
    const along = (mv.x * fx + mv.z * fz) / dt;
    let hit = 0;
    if (Math.abs(this.speed) > 2.5 && Math.abs(along) < Math.abs(this.speed) * 0.5) {
      hit = Math.min(1, Math.abs(this.speed) / 12);
      this.speed = -this.speed * 0.15; this.bump = 0.5; this.squash = Math.max(this.squash, hit);
    }
    return hit;
  }

  /** Move the drawn car to the physics, and animate lights, wipers, honk. */
  sync(dt: number) {
    const g = this.car.g, p = this.position;
    g.position.copy(p);
    g.rotation.y = this.heading;
    // lean into turns and nod on speed changes
    const lastSpeed = (g.userData.ls as number) ?? 0; g.userData.ls = this.speed;
    const accel = (this.speed - lastSpeed) / Math.max(dt, 1e-3);
    this.pitch += (Math.max(-0.08, Math.min(0.08, -accel * 0.006)) - this.pitch) * Math.min(1, dt * 6);
    g.rotation.x = this.pitch;
    this.roll += ((g.userData.turn ?? 0) - this.roll) * Math.min(1, dt * 5);
    g.rotation.z = this.roll;
    this.squash = Math.max(0, this.squash - dt * 3);
    const sq = Math.sin(Math.min(1, this.squash) * Math.PI) * 0.12;
    g.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.3);
    this.bump = Math.max(0, this.bump - dt);
    // lights
    this.spot.intensity = this.lights ? 60 : 0;
    for (const m of this.headM) m.emissiveIntensity = this.lights ? 3 : 0;
    // wipers sweep back and forth
    if (this.wipers || this.wipeT % Math.PI > 0.05) this.wipeT += dt * 5; else this.wipeT = 0;
    const sw = Math.sin(this.wipeT - Math.PI / 2) * 0.5 + 0.5;
    this.wiperArms.forEach((w) => { w.rotation.z = -1.35 + sw * 1.9; });
    // honk: bubble pops, car puffs up
    this.honkT = Math.max(0, this.honkT - dt);
    this.bubble.visible = this.honkT > 0;
    const k = this.honkT > 0 ? Math.min(1, (0.9 - this.honkT) * 8) : 0;
    this.bubble.scale.set(2.6 * k, 1.3 * k, 1);
    this.hopT = Math.max(0, this.hopT - dt);
  }

  /** Steering lean, set from the stick each frame. */
  lean(steer: number) { this.car.g.userData.turn = -steer * Math.min(1, Math.abs(this.speed) / 10) * 0.06; }

  /** Where the child can stand when getting out: driver side first, then the other side, back, front. */
  exitSpot(): THREE.Vector3 {
    const g = this.car.g, h = this.heading, p = this.position;
    const cap = new this.RAPIER.Capsule(0.45, 0.3);
    for (const [lx, lz] of [[2.0, 0], [-2.0, 0], [0, -3.4], [0, 3.4], [2.0, -2], [-2.0, 2]]) {
      const x = p.x + lx * Math.cos(h) + lz * Math.sin(h), z = p.z - lx * Math.sin(h) + lz * Math.cos(h);
      const y = Math.max(p.y, roadY(x, z)) + 0.1;
      const hit = this.world.intersectionWithShape({ x, y: y + 0.8, z }, { x: 0, y: 0, z: 0, w: 1 }, cap, undefined, undefined, this.col, this.body);
      if (!hit) return new THREE.Vector3(x, y, z);
    }
    void g;
    return new THREE.Vector3(p.x, p.y + 2.2, p.z); // on the roof, if boxed in
  }

  /** Seat for the child, in world space. */
  seat() {
    const p = this.position, h = this.heading, lx = this.car.van ? 0.42 : 0.4, lz = this.car.van ? 0.3 : -0.15;
    return { x: p.x + lx * Math.cos(h) + lz * Math.sin(h), y: p.y + 0.62 + (this.car.g.scale.y - 1), z: p.z - lx * Math.sin(h) + lz * Math.cos(h), facing: h, legsOut: true };
  }

  /** Park it: back to a plain solid box, our extras removed. */
  leave() {
    const g = this.car.g;
    g.rotation.x = 0; g.rotation.z = 0; g.scale.set(1, 1, 1);
    for (const [m, orig] of this.swapped) { (m.material as THREE.Material).dispose(); m.material = orig; }
    for (const o of this.extras) g.remove(o);
    this.world.removeCharacterController(this.ctrl);
    this.world.removeRigidBody(this.body);
    const body = this.world.createRigidBody(this.RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(g.position.x, g.position.y + HALF.y, g.position.z));
    body.setRotation({ x: 0, y: Math.sin(this.heading / 2), z: 0, w: Math.cos(this.heading / 2) }, true);
    this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(HALF.x, HALF.y, HALF.z), body);
    this.car.body = body;
  }
}
