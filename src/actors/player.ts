import * as THREE from 'three';
import type { R } from '../engine/physics';
import type { Actions } from '../engine/input';
import { noClimb, CAR_HITS } from '../engine/thin';

const WALK = 5.8; // m/s
const RUN = 11;
const JUMP_V = 6.8;
const GRAVITY = -22; // snappier than real gravity, feels better for kids
const ACCEL = 14;
const TURN = 12;
const COYOTE = 0.12; // s of grace to jump after walking off a ledge
const JUMP_BUFFER = 0.15; // s a jump press is remembered before landing

// @ts-ignore preview code is plain JS
import { poseKid } from '../world/v2/actors.js';
import { dressKid, undress, type Wear } from './look';
import { sfx } from '../audio/sfx';

/** the hoverboard needs the bottom to be nearer than this under the water */
const HOVER_DEEP = 9;
/** how a hoverboard floats up and down */
export const hoverBob = (t: number) => Math.sin(t * 2.6) * 0.035;
export type RideKind = 'board' | 'skates' | 'bike' | 'moto' | 'snowboard' | 'skis' | 'ebike' | 'scooter' | 'hover' | 'quad' | 'sled';
export interface Wheels { kind: RideKind; /** slides on snow: slopes make it go */ snow?: boolean; /** floats over water too, where it is not too deep */ hover?: boolean; /** made for snow: anywhere else it only crawls */ track?: boolean; /** wheels on a suit: they stop and turn almost like feet and never lock onto benches and rails */ easy?: boolean; max: number; fast: number; /** top speed with the turbo held */ turbo: number; acc: number; turn: number; glide: number; jump: number; up: number }

export class Player {
  mesh: THREE.Group;
  kid: any;
  private t = 0;
  private body: InstanceType<R['RigidBody']>;
  collider: InstanceType<R['Collider']>;
  private ctrl: InstanceType<R['KinematicCharacterController']>;
  vel = new THREE.Vector3();
  facing = 0; // yaw, radians
  grounded = false;
  private airTime = 0;
  /** water surface under the child, set each step by the game (null = dry) */
  waterY: number | null = null;
  /** how deep the child is standing in water, 0 when dry */
  wade = 0;
  /** set on the step the child lands: downward speed at impact */
  landed = 0;
  private push = new THREE.Vector3();
  /** squeezed flat for a moment (1 = most) */ squash = 0;
  /** the floor under the feet moves this way (a belt); whoever owns the floor sets it every step */
  drift = new THREE.Vector3();
  private stuck = 0;
  /** the way the stick points in the world (x, z) */ private aimDir = new THREE.Vector2(0, 1);
  private jumpBuf = 0;
  private stride = 0; private bumpT = 0;
  /** sitting on something: where, and which way the child faces */
  seat: { x: number; y: number; z: number; facing: number; spin?: number; legsOut?: boolean; /** another way to sit: hanging, lying down */ pose?: (kid: any, t: number) => void } | null = null;
  /** riding an animal: it carries the child faster and jumps higher; height = the saddle above the ground */
  mount: { speed: number; jump: number; height: number; /** it swims on top of deep water (the child's own pet) */ float?: boolean } | null = null;
  /** a robot suit's power (world/isles/suits.ts): how much faster, how high a jump (0 = as always) and how much more for every jump right after landing, how big, how fast it flies */
  power: { speed: number; jump: number; more: number; size: number; fly: number } | null = null; private hops = 0; private landT = 9;
  /** while seated on a ride that tips and rolls (the coaster): the whole child turns with it */
  orient: THREE.Quaternion | null = null;
  /** sea floor under the child while at the beach (null elsewhere); deep water means swimming */
  seaFloorY: number | null = null;
  /** the water here is frozen: walk on it */ iced = false;
  /** on the hoverboard, over water that is not too deep for it */ private overWater = false;
  swimming = false;
  /** faster in the water (riding the turtle) */
  swimBoost = 1;
  /** something under the child carries it higher over the water (a big fish) */
  lifted = 0;
  /** how deep the child swims while diving */
  private diveY = -99;
  /** swimming down along the sea floor; Space swims back up */
  diving = false;
  /** may the child climb walls here? (outside, not in rooms) */
  canClimb = false;
  /** out in the wild, pushing against a rock or a cliff is enough to start climbing it */
  climbEasy = false; private pushT = 0; private pastT = 0;
  /** holding on to a wall: the way out from it */
  climbing: THREE.Vector3 | null = null;
  private lastP = new THREE.Vector3();
  /** how steep the ground is underfoot, 0 flat .. 1 a cliff (set by the game) */
  steep = 0;
  /** how slippery the ground is, 0 dry .. 1 icy (set by the game) */
  slip = 0;
  private climbCD = 0; private climbT = 0;
  /** standing by something the action button is for (a door, a car): grab the wall only after a good long push */
  noGrab = false;
  /** the slope of what the child stands or climbs on: which way it leans, smoothed */
  readonly ground = new THREE.Vector3(0, 1, 0); private readonly up1 = new THREE.Vector3(0, 1, 0);
  /** which wall to hold on to once a hop round a corner ends */
  private after: THREE.Vector3 | null = null;
  /** there is snow under the feet (set by the game): a snowboard and skis slide on it */
  onSnow = false;
  /** rolling along on something: a skateboard, skates, a bike or a motorcycle (world/rides.ts) */
  wheels: Wheels | null = null;
  /** how fast it rolls, how hard it leans into the turn, how far through a jump trick (0 = none) */
  roll = 0; lean = 0; trick = 0; /** the turbo is burning */ boosting = false;
  private rise = 0;
  /** wearing a jetpack: hold jump to go up, let go to float down */
  jet = false; jetFlying = false; jetThrust = 0; private jetOut = false;
  /** out of the water with the jetpack: it flies as soon as the child is out */
  jetUp() { if (this.diving || this.vel.y > 8) return; this.vel.y = 11; this.jetOut = true; }
  /** coming down quickly to land */
  jetDrop = false;
  /** floating up in a bubble: how fast (null = not) */
  floatV: number | null = null;
  /** shot out of a cannon: flies on by itself until it lands */
  flung = false;
  /** out of a plane: falling, then hanging under the parachute (world/parachute.ts draws it) */
  sky: { open: boolean; t: number; openT: number; bank: number; h: number } | null = null;
  onSky: (what: 'open' | 'land' | 'splash') => void = () => {};
  /** a trick in the air on wheels: which, how far through, how long it takes, which way round */
  stunt: { kind: 'front' | 'back' | 'spin' | 'grab'; t: number; dur: number; s: number } | null = null;
  /** sliding along the edge of a bench, a wall or a rail: which way, how fast, how high it is, how far already */
  grinding: { x: number; z: number; v: number; y: number; far: number; side: boolean } | null = null;
  /** the tricks since the last take-off, told when the child lands */
  private did: string[] = []; private lifts = 0; private grindCD = 0; private grinds = 0;
  onTricks: (names: string[]) => void = () => {};
  /** how strong gravity is here (the moon is weak) */
  gravityK = 1;
  /** carrying something in both hands */
  holding = false;
  /** sets the arms after the walk (playing an instrument, holding a light-up stick) */
  /** `arms` also while sitting (fishing from a boat) */
  armsSeated = false;
  arms: ((kid: any, t: number) => void) | null = null;
  /** how big the carried thing is (radius), so the hands wrap round it */
  holdR = 0.25;
  /** just been stamped on by something heavy: 1 = a pancake, goes back to 0 by itself */
  flat = 0;
  /** scripted moves for walking through doors and climbing into cars */
  /** carried along by something that moves (the train, a lift): stands (or walks, with vx/vz) exactly here */
  carry: { x: number; y: number; z: number; facing: number; vx?: number; vz?: number; /** on skis or a snowboard down a run (world/skiRide.ts): off the snow, rising, how steep, leaning, how fast */ slide?: { air: boolean; up: number; n: number; lean: number; v: number } } | null = null;
  script: { kind: 'walk'; x: number; z: number; speed: number } | { kind: 'hop'; from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; h: number; /** a little way round (a corner) */ round?: { x: number; z: number } } | null = null;
  /** a pie duel is posing the child: face, pie on the face, throwing arm (rotation, null = normal) */
  act: { emo?: string; cream?: number; throwArm?: number | null; cheer?: number; hop?: number; scale?: number; spin?: number } | null = null;
  /** where to put the child back if they ever fall out of the world */
  home = new THREE.Vector3(0, 3, 16);

  constructor(private RAPIER: R, private world: InstanceType<R['World']>, scene: THREE.Scene, start: THREE.Vector3) {
    this.kid = dressKid({});
    this.mesh = this.kid.g;
    scene.add(this.mesh);
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(start.x, start.y + 0.8, start.z),
    );
    // capsule: half height 0.45 + radius 0.3 → 1.5 m tall, centre at 0.75
    this.collider = world.createCollider(RAPIER.ColliderDesc.capsule(0.45, 0.3), this.body);
    this.ctrl = world.createCharacterController(0.02);
    this.ctrl.enableAutostep(0.45, 0.2, true); // walk up kerbs and steps
    this.ctrl.enableSnapToGround(0.3);
    this.ctrl.setMaxSlopeClimbAngle((78 * Math.PI) / 180); // mountains can be climbed anywhere
    this.ctrl.setMinSlopeSlideAngle((78 * Math.PI) / 180);
    this.ctrl.setApplyImpulsesToDynamicBodies(true);
    (this.ctrl as any).setCharacterMass?.(45); // heavy enough to knock a bin over
  }

  /** what the child wears now */
  private wear: Wear = {}; get clothes() { return this.wear; }
  /** A space suit over the clothes, with a glass helmet; face and hair stay. `restyle` takes it off. */
  suit() { this.restyle({ ...this.wear, suit: 'space' }); }
  /** Dress the child: skin, hair, face, clothes, hats, capes, costumes (look.ts). */
  restyle(wear: Wear) {
    this.wear = { ...wear }; const kid = dressKid(wear), parent = this.mesh.parent, old = this.kid, g = this.mesh;
    kid.g.position.copy(g.position); kid.g.rotation.copy(g.rotation); kid.g.scale.copy(g.scale); kid.g.visible = g.visible;
    parent?.remove(g); parent?.add(kid.g);
    this.kid = kid; this.mesh = kid.g; undress(old);
  }

  get position() {
    const t = this.body.translation();
    return new THREE.Vector3(t.x, t.y - 0.75, t.z);
  }

  /** Move the child somewhere at once (through a door, out of a car). */
  teleport(x: number, y: number, z: number, facing?: number) {
    this.body.setTranslation({ x, y: y + 0.75, z }, true);
    this.body.setNextKinematicTranslation({ x, y: y + 0.75, z });
    if (this.firm.length && Math.hypot(this.firm[0].x - x, this.firm[0].z - z) > 80) this.firm.length = 0; // another place altogether
    this.vel.set(0, 0, 0); this.push.set(0, 0, 0); this.climbing = null; this.after = null; this.flung = false; this.floatV = null; this.roll = 0; this.sky = null; this.stunt = null; this.grinding = null; this.did.length = 0;
    if (facing !== undefined) this.facing = facing;
  }

  /** Solid or not (the child is not solid while sitting in a car). */
  setSolid(on: boolean) { this.collider.setEnabled(on); }

  /** Jammed inside something solid? Hop to the nearest free spot. Returns true if it had to. */
  unstick(): boolean {
    const t = this.body.translation(), cap = new this.RAPIER.Capsule(0.4, 0.22), q = { x: 0, y: 0, z: 0, w: 1 };
    const bad = (x: number, y: number, z: number) => !!this.world.intersectionWithShape({ x, y: y + 0.08, z }, q, cap, this.RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, this.collider);
    if (!this.collider.isEnabled() || !bad(t.x, t.y, t.z)) return false;
    for (let r = 0.5; r < 9; r += 0.5) for (const up of [0, 1, 2.5]) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
      if (!bad(x, t.y + up, z)) { this.teleport(x, t.y - 0.75 + up, z); return true; }
    }
    this.goBack(); return true;
  }

  /** the last places where the child stood on firm ground, newest first */
  private firm: THREE.Vector3[] = []; private firmT = 0;
  /** told when a fall out of the world was caught */ onCaught: () => void = () => {};
  private keepFirm(dt: number) {
    this.firmT -= dt; if (this.firmT > 0 || !this.grounded || this.swimming || this.wade > 0.3 || this.overWater || this.ground.y < 0.75) return;
    const p = this.position, l = this.firm[0]; if (l && l.distanceToSquared(p) < 2.2) return;
    this.firmT = 0.35; this.firm.unshift(p); if (this.firm.length > 8) this.firm.length = 8;
  }
  /** Fell out of the world or jammed for good: back to where the child stood a moment ago, never all the way to the start. */
  goBack() {
    const t = this.body.translation(), list = this.firm.filter((p) => Math.hypot(p.x - t.x, p.z - t.z) < 160), to = [...list.slice(1), ...list.slice(0, 1)].find((p) => {
      this.ray.origin = { x: p.x, y: p.y + 0.6, z: p.z }; this.ray.dir = { x: 0, y: -1, z: 0 }; return !!this.world.castRay(this.ray, 2.2, true, this.RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, this.collider);
    });
    this.firm.length = 0; if (to) this.teleport(to.x, to.y + 0.1, to.z, Math.atan2(to.x - t.x, to.z - t.z)); else {
      // nowhere to go back to: up onto the ground right here, or (in a room) to its door
      this.ray.origin = { x: t.x, y: 260, z: t.z }; this.ray.dir = { x: 0, y: -1, z: 0 }; const h = Math.hypot(this.home.x - t.x, this.home.z - t.z) > 60 ? this.world.castRay(this.ray, 285, true, this.RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, this.collider) : null;
      if (h) this.teleport(t.x, 260.1 - h.timeOfImpact, t.z); else this.teleport(this.home.x, this.home.y, this.home.z);
    }
    this.onCaught();
  }

  /** Launch upward, as off a bed or a trampoline. */
  bounce(v: number) { sfx(v > 7 ? 'boing' : 'jump', { at: this.mesh.position, rate: v > 7 ? 1 : 1.2 }); this.vel.y = v; this.grounded = false; this.squash = Math.max(this.squash, 0.9); this.airTime = COYOTE; }

  /** outdoors the child hops over low things by itself (main.ts turns it off in rooms) */ hopLow = false; private lowT = 0; private wetT = 0; private noGo = 0;
  /** Pushing against something low that a jump would clear anyway (the river's wall, a railing, a fence, a rock): hop over it,
      on foot, on wheels and on an animal. Not when there is a deep drop behind it (a roof), and never over a `noClimb` thing. */
  private overLow(dt: number, amount: number, mv: { x: number; z: number }, swim: boolean) {
    this.wetT = this.wade > 0.1 || this.overWater || this.swimming ? 2.5 : this.wetT - dt; // out of the water the banks may be taller
    const dir = this.aimDir, going = Math.max(mv.x * dir.x + mv.z * dir.y, this.wheels ? Math.hypot(mv.x, mv.z) : 0) > WALK * 0.35 * amount * dt; // (a board that turns round still rolls)
    this.noGo = !this.hopLow || amount < 0.5 || swim && this.diving || going || this.jetFlying || this.climbing ? 0 : this.noGo + dt;
    if (this.noGo > (this.noGrab ? 1.2 : 0.55)) { this.noGo -= 0.25; if (this.vault(dir, swim)) { this.noGo = this.lowT = 0; return; } }
    if (!this.hopLow || amount < 0.5 || swim || !this.grounded || this.jetFlying || going) { this.lowT = 0; return; }
    this.lowT += dt; if (this.lowT < (this.noGrab ? 0.5 : 0.1)) return; // next to something to use the child gets a moment to use it
    const t = this.body.translation(), feet = t.y - 0.75, F = this.RAPIER.QueryFilterFlags, skip = F.EXCLUDE_DYNAMIC | F.EXCLUDE_KINEMATIC, MAX = this.wetT > 0 || feet < -0.1 ? 2.3 : 1.4; let top = 0, hit = false, wall = false;
    this.ray.dir = { x: dir.x, y: 0, z: dir.y };
    for (let q = 0.08; q < MAX + 1.5 && !wall; q += 0.14) for (const o of [0, 0.24, -0.24]) {
      if (hit && q > top + 1.5) break; this.ray.origin = { x: t.x + dir.y * o, y: feet + q, z: t.z - dir.x * o };
      const h = this.world.castRay(this.ray, 0.95, true, skip, undefined, this.collider); if (!h) continue; if (q > MAX || noClimb.has(h.collider.handle)) { wall = true; break; } hit = true; top = q + 0.1;
    }
    if (wall) return; if (!hit && this.lowT < 0.35) return; // caught on nothing the rays can see: a small hop frees the feet
    this.ray.origin = { x: t.x + dir.x * 1.25, y: feet + top + 0.6, z: t.z + dir.y * 1.25 }; this.ray.dir = { x: 0, y: -1, z: 0 }; if (!this.world.castRay(this.ray, top + 5.2, true, skip, undefined, this.collider)) return;
    this.lowT = 0; const go = Math.max(4.6, Math.hypot(this.vel.x, this.vel.z)); this.vel.set(dir.x * go, Math.sqrt(-2 * GRAVITY * this.gravityK * (top + 0.22)) + 0.2, dir.y * go); if (this.wheels) this.roll = Math.max(this.roll, 5); this.grounded = false; this.airTime = COYOTE;
  }

  /** Still not moving (under the lip of a path, wedged in a corner, swimming against the dock): climb over to the nearest free ground ahead. */
  private vault(dir: { x: number; y: number }, swim: boolean): boolean {
    const t = this.body.translation(), feet = t.y - 0.75, F = this.RAPIER.QueryFilterFlags, skip = F.EXCLUDE_DYNAMIC | F.EXCLUDE_KINEMATIC, MAX = swim ? 3.1 : this.wetT > 0 || feet < -0.1 ? 2.3 : 1.4;
    const cast = (x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number, flags?: number) => { this.ray.origin = { x, y, z }; this.ray.dir = { x: dx, y: dy, z: dz }; return this.world.castRay(this.ray, len, true, flags as any, undefined, this.collider); };
    for (const q of [0.3, 0.9, 1.5]) { const h = cast(t.x, feet + q, t.z, dir.x, 0, dir.y, 1); if (h && (noClimb.has(h.collider.handle) || !(h.collider.parent()?.isFixed() ?? true))) return false; } // a gate, a monster, a car
    for (const d of [0.9, 1.3, 1.8, 2.4]) {
      const x = t.x + dir.x * d, z = t.z + dir.y * d; if (cast(t.x, feet + MAX + 0.3, t.z, dir.x, 0, dir.y, d + 0.3)) return false; // too tall
      const h = cast(x, feet + MAX + 0.3, z, 0, -1, 0, MAX + 2.4, skip); if (!h || h.timeOfImpact < 0.05) continue; const y = feet + MAX + 0.3 - h.timeOfImpact; if (y - feet > MAX || cast(x, y + 0.1, z, 0, 1, 0, 1.5)) continue;
      let free = true; for (let a = 0; a < 6.2 && free; a += Math.PI / 4) free = !cast(x, y + 0.75, z, Math.sin(a), 0, Math.cos(a), 0.36); if (!free) continue;
      this.hopTo(new THREE.Vector3(x, y + 0.03, z), 0.4 + d * 0.06, Math.max(0.45, 0.9 - Math.max(0, y - feet) * 0.3)); return true;
    }
    return false;
  }

  /** A shove from bumping into something. */
  knock(x: number, z: number) { if (Math.hypot(x, z) > 2) sfx('puff', { at: this.mesh.position, vol: 0.7 }); this.push.x += x; this.push.z += z; this.squash = Math.max(this.squash, 0.6); }

  /** Walk straight to a point, ignoring walls (for doorways). Done when script is null again. */
  walkTo(x: number, z: number, speed = WALK) { this.script = { kind: 'walk', x, z, speed }; }
  /** Jump in an arc from here to a point (into or out of a car seat). */
  hopTo(to: THREE.Vector3, dur = 0.55, h = 0.9) { sfx('jump', { at: this.mesh.position, vol: 0.7 }); this.script = { kind: 'hop', from: this.position, to: to.clone(), t: 0, dur, h }; }

  private runScript(dt: number) {
    const sc = this.script!, t = this.body.translation();
    if (sc.kind === 'walk') {
      const dx = sc.x - t.x, dz = sc.z - t.z, d = Math.hypot(dx, dz), step = sc.speed * dt;
      if (d > 1e-3) this.facing = Math.atan2(dx, dz);
      if (d <= step) { this.body.setNextKinematicTranslation({ x: sc.x, y: t.y, z: sc.z }); this.script = null; this.vel.set(0, 0, 0); }
      else { this.body.setNextKinematicTranslation({ x: t.x + (dx / d) * step, y: t.y, z: t.z + (dz / d) * step }); this.vel.set((dx / d) * sc.speed, 0, (dz / d) * sc.speed); }
      this.grounded = true; this.landed = 0;
    } else {
      sc.t += dt; const u = Math.min(1, sc.t / sc.dur);
      const p = sc.from.clone().lerp(sc.to, u); p.y += 4 * u * (1 - u) * sc.h; if (sc.round) { p.x += 4 * u * (1 - u) * sc.round.x; p.z += 4 * u * (1 - u) * sc.round.z; }
      const dx = sc.to.x - sc.from.x, dz = sc.to.z - sc.from.z; if (Math.hypot(dx, dz) > 0.05) this.facing = Math.atan2(dx, dz);
      this.body.setNextKinematicTranslation({ x: p.x, y: p.y + 0.75, z: p.z });
      this.vel.set(0, (1 - 2 * u) * 6, 0); this.grounded = u >= 1; this.landed = 0;
      if (u >= 1) { this.script = null; this.vel.set(0, 0, 0); }
    }
  }

  update(dt: number, a: Actions, camYaw: number) {
    if (this.carry || this.seat) { this.climbing = null; this.after = null; }
    if (this.carry) {
      const c = this.carry;
      this.body.setNextKinematicTranslation({ x: c.x, y: c.y + 0.75, z: c.z });
      this.vel.set(c.vx ?? 0, 0, c.vz ?? 0); this.facing = c.facing; this.grounded = true; this.landed = 0;
      if (c.slide) { const q = c.slide; this.grounded = !q.air; this.vel.y = q.up; this.roll = q.v; this.lean += (q.lean - this.lean) * Math.min(1, dt * 9); this.ground.set(Math.sin(c.facing) * q.n, Math.sqrt(1 - q.n * q.n), Math.cos(c.facing) * q.n); this.trick = 0; }
      return;
    }
    if (this.script) { this.runScript(dt); if (this.after) { this.facing = Math.atan2(-this.after.x, -this.after.z); if (!this.script) { this.grab(this.after, 0, 0); this.held.set(0, 0); this.after = null; this.grounded = false; } } else this.climbing = null; return; }
    if (this.seat) {
      // sitting still; spinning chairs turn slowly
      const st = this.seat;
      if (st.spin) st.facing += st.spin * dt;
      this.body.setNextKinematicTranslation({ x: st.x, y: st.y + 0.75, z: st.z });
      this.vel.set(0, 0, 0); this.facing = st.facing; this.grounded = true; this.landed = 0;
      return;
    }
    if (this.body.translation().y < -30) { this.goBack(); return; } // safety net: never fall out of the world
    if (this.sky) { this.skyStep(dt, a, camYaw); return; }
    if (this.grinding) { if (this.wheels && !this.mount) { this.grindStep(dt, a); return; } this.grinding = null; }
    const feet = this.position.y, tall = (this.power?.size ?? 1) > 2.6 ? this.power!.size : 1; // as big as a giant: the sea is a puddle
    this.overWater = (this.iced || !!this.wheels?.hover) && this.waterY != null && (this.seaFloorY == null || this.waterY - this.seaFloorY < HOVER_DEEP);
    this.wade = this.waterY == null || this.overWater ? 0 : Math.max(0, Math.min(1.2, (this.waterY - feet) / tall));
    const swim = tall === 1 && !this.mount && !this.overWater && this.waterY != null && this.seaFloorY != null && this.waterY - this.seaFloorY > 1.35 && feet < this.waterY + 0.2;
    this.swimming = swim;
    const paddle = !!this.mount?.float && this.waterY != null && this.seaFloorY != null && this.waterY - this.seaFloorY > 1.5 && feet < this.waterY - 0.9 && this.vel.y < 3;
    if (!swim) this.diving = false;
    // movement relative to the camera
    const fwd = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = right.multiplyScalar(a.moveX).add(fwd.multiplyScalar(a.moveY));
    const amount = Math.min(1, wish.length());
    const slow = (1 - Math.min(0.55, this.wade * 0.7)) * (1 - 0.12 * this.steep); // water drags at your legs, steep hills are a little slow
    if (this.climb(dt, a, wish, amount)) return;
    const speed = swim ? (a.run ? 7 : 5) * this.swimBoost * amount : (this.mount ? this.mount.speed * (a.run ? 1.3 : 1) : (a.run ? RUN : WALK) * (this.power?.speed ?? 1)) * amount * slow;
    if (amount > 0.01) { wish.normalize(); this.aimDir.set(wish.x, wish.z); }
    const target = wish.multiplyScalar(speed);
    if (this.wheels && !swim) this.rollOn(dt, a, target, amount);
    else {
      const air = this.jetFlying, k = 1 - Math.exp(-(this.grounded ? ACCEL * (1 - 0.86 * this.slip) : air ? 2.2 : this.flung ? 0.15 : ACCEL * 0.5) * dt); // on ice the feet slide
      if (air) target.multiplyScalar(((a.run ? 24 : 14) * (this.power?.fly ?? 1) * amount) / Math.max(speed, 0.01));
      this.vel.x += (target.x - this.vel.x) * k;
      this.vel.z += (target.z - this.vel.z) * k;
    }

    if (this.wheels && !swim && !this.grounded) { this.airTricks(a, wish); if (this.seekGrind(dt)) return; }

    // jumping with coyote time and a press buffer
    this.jumpBuf = a.jump ? JUMP_BUFFER : Math.max(0, this.jumpBuf - dt);
    this.airTime = this.grounded ? 0 : this.airTime + dt;
    if (swim) {
      // float at the top, or glide along just over the sea floor when diving; Space swims up
      if (a.jump) { if (!this.diving) this.vel.y = 3.5; this.jumpBuf = 0; }
      if (this.jet && a.hold && !this.diving) this.jetUp(); // a jetpack lifts the child out of the water
      // under water: hold Space to swim up, let go to sink softly back down to the sea floor
      if (this.diving) { const lo = this.seaFloorY! + 1.1, hi = this.waterY! - 1.7; if (this.diveY === -99) this.diveY = lo; if (a.hold && this.diveY < feet - 1.5) this.diveY = feet; this.diveY += (a.hold ? 4.5 : this.diveY > lo + 6 ? -1.6 : -0.7) * dt; if (a.hold && this.diveY > hi + 0.3) { this.diving = false; this.diveY = -99; } else this.diveY = Math.max(lo, Math.min(hi + 0.4, this.diveY)); } else this.diveY = -99;
      const want = this.diving ? this.diveY : this.waterY! - 1.1 + this.lifted;
      const vy = Math.max(-5, Math.min(5, (want - feet) * 2.5));
      this.vel.y += (vy - this.vel.y) * Math.min(1, dt * (this.vel.y > 2 ? 1.5 : 4));
    } else if (this.jumpBuf > 0 && this.airTime < COYOTE) {
      // in deep water the jump is a big scramble, so the child can always climb out
      this.vel.y = (this.wade > 0.4 ? 10 : this.mount ? this.mount.jump : this.wheels ? this.wheels.jump + Math.max(0, this.rise) * 0.6 : this.power?.jump ? this.power.jump + this.power.more * (this.hops = this.landT < 0.4 ? Math.min(2, this.hops + 1) : 0) : JUMP_V) * (this.gravityK < 1 ? 0.8 : 1); if (this.wheels) { this.trick = 0.001; this.stunt = null; if (!this.did.length && (this.wheels.kind === 'board' || this.wheels.kind === 'skates' || this.wheels.kind === 'hover')) this.did.push(this.wheels.kind === 'skates' ? 'Jump spin' : 'Kickflip'); } this.jumpBuf = 0; this.airTime = COYOTE; this.grounded = false;
    }
    this.jetFlying = this.jet && !swim && !this.grounded && (this.jetFlying || this.jetOut || (a.hold && this.vel.y < 3)); if (!swim) this.jetOut = false;
    if (this.floatV != null) this.vel.y += (this.floatV - this.vel.y) * Math.min(1, dt * 4);
    else if (this.jetFlying) {
      const up = a.hold && !this.jetDrop, want = this.jetDrop ? -14 : up ? (feet > 150 ? 0 : 9 * (this.power?.fly ?? 1)) : -2.4;
      this.jetThrust += ((up ? 1 : 0.35) - this.jetThrust) * Math.min(1, dt * 8);
      this.vel.y += (want - this.vel.y) * Math.min(1, dt * (up ? 3.2 : 2.2));
      if (this.jetDrop) { this.ray.origin = { x: this.body.translation().x, y: feet, z: this.body.translation().z }; this.ray.dir = { x: 0, y: -1, z: 0 }; if (this.world.castRay(this.ray, 7, true, undefined, undefined, this.collider)) this.vel.y = Math.max(this.vel.y, -5); }
    } else if (paddle) this.vel.y += (Math.max(-5, Math.min(5, (this.waterY! - 1.1 - feet) * 4)) - this.vel.y) * Math.min(1, dt * 8);
    else if (!swim) this.vel.y += GRAVITY * this.gravityK * dt;
    if (!this.jetFlying) { this.jetThrust = 0; this.jetDrop = false; }

    // shoves decay quickly
    this.push.multiplyScalar(Math.exp(-8 * dt));
    const desired = { x: (this.vel.x + this.push.x + this.drift.x) * dt, y: this.vel.y * dt, z: (this.vel.z + this.push.z + this.drift.z) * dt };
    const fallSpeed = -this.vel.y;
    // the hoverboard rides on top of the water as if it were a floor
    const low = this.overWater ? this.waterY! + 0.04 - feet : -99, onWater = desired.y < low; if (onWater) desired.y = Math.min(low, 7 * dt);
    if (this.wheels?.hover) { if (this.overWater && low > -0.4) this.ctrl.disableSnapToGround(); else this.ctrl.enableSnapToGround(0.3); }
    const wasGrounded = this.grounded;
    // wedged between a tree and a steep hill: slip past the tree
    // (and anybody who runs straight at a trunk or a lamp post is past it in a moment)
    this.pastT = (this.climbEasy && this.pushT > 0.4) || this.bumpT > 0.12 ? 0.7 : Math.max(0, this.pastT - dt);
    this.ctrl.computeColliderMovement(this.collider, desired, undefined, this.pastT > 0 ? CAR_HITS : undefined);
    const mv = this.ctrl.computedMovement();
    const t = this.body.translation();
    { const go = desired.x * desired.x + desired.z * desired.z; this.bumpT = amount > 0.5 && this.grounded && !this.wheels && !swim && go > 1e-6 && (mv.x * desired.x + mv.z * desired.z) / go < 0.35 ? this.bumpT + dt : 0; }
    this.body.setNextKinematicTranslation({ x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z });
    this.grounded = this.ctrl.computedGrounded() || onWater || paddle;
    if (this.grounded) this.flung = false;
    if (this.wheels) {
      // up a ramp and off the end: keep the climb and fly
      const vy = mv.y / dt, go = Math.hypot(desired.x, desired.z), got = Math.hypot(mv.x, mv.z);
      if (wasGrounded && !this.grounded && this.rise > 2 && this.vel.y <= 0) { this.vel.y = Math.min(this.wheels.hover ? 4 : 13, this.rise + 1.5); this.trick = 0.001; }
      this.rise = this.grounded ? this.rise + (vy - this.rise) * 0.35 : Math.max(0, this.rise - dt * 20);
      if (this.rise > 1.5) this.ctrl.disableSnapToGround(); else if (!onWater) this.ctrl.enableSnapToGround(0.3);
      if (go > 0.04 && got < go * 0.45 && this.rise < 1) { if (this.roll > 7) this.squash = 0.6; this.roll *= 0.5; } // ran into something
      if (this.trick > 0) { this.trick += dt; if (this.grounded && this.trick > 0.12) this.trick = 0; }
      if (this.stunt) { this.stunt.t += dt; if (this.stunt.t >= this.stunt.dur || (this.grounded && this.stunt.t > 0.12)) this.stunt = null; }
      if (this.grounded && !wasGrounded) { if (this.did.length) this.onTricks([...this.did]); this.did.length = 0; this.lifts = 0; }
    }
    this.landed = !wasGrounded && this.grounded && fallSpeed > 2 ? fallSpeed : 0;
    if (this.landed) this.squash = Math.max(this.squash, Math.min(1, this.landed / 12)); this.landT = this.grounded ? (wasGrounded ? this.landT + dt : 0) : this.landT;
    if (this.grounded && this.vel.y < 0 && !swim && !paddle) this.vel.y = -1;
    if (!this.grounded && mv.y > desired.y + 1e-4 && this.vel.y > 0) this.vel.y = 0; // bonked a ceiling

    // pushing into a river bank while wading: hop up and out
    if ((this.wade > 0.4 || onWater) && amount > 0.5 && this.grounded && !swim) {
      const wanted2 = desired.x * desired.x + desired.z * desired.z;
      const progress = wanted2 > 1e-8 ? (mv.x * desired.x + mv.z * desired.z) / wanted2 : 1;
      this.stuck = progress < 0.6 ? this.stuck + dt : 0;
      if (this.stuck > 0.15) { this.vel.y = (this.waterY ?? 0) < 0 ? 12.5 : 8; this.grounded = false; this.stuck = 0; } // river banks are tall
    }
    this.overLow(dt, amount, mv, swim);
    this.keepFirm(dt);

    // feel the slope underfoot, so the body leans into a hill or a rock instead of standing bolt upright on it
    {
      this.ray.origin = { x: t.x, y: t.y, z: t.z }; this.ray.dir = { x: 0, y: -1, z: 0 };
      const h = this.grounded && !swim ? this.world.castRayAndGetNormal(this.ray, 1.6, true, this.RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, this.collider) : null;
      const g = h && h.normal.y > 0.15 ? h.normal : { x: 0, y: 1, z: 0 };
      this.ground.lerp(new THREE.Vector3(g.x, g.y, g.z), Math.min(1, dt * 9)).normalize();
    }
    // turn to face movement
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (hs > 0.3) {
      const want = Math.atan2(this.vel.x, this.vel.z);
      let d = want - this.facing;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * (1 - Math.exp(-TURN * dt));
    }
  }

  /** Rolling: it speeds up and glides on, turns in curves and brakes when the stick is pulled back. */
  private rollOn(dt: number, a: Actions, dir: THREE.Vector3, amount: number) {
    const w = this.wheels!; let turned = 0; this.boosting = a.boost && this.wade < 0.3;
    if (this.boosting && amount < 0.05) { amount = 1; dir = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)); }
    if (w.snow) { this.slide(dt, a, dir, amount); return; }
    if (amount > 0.05) {
      const want = Math.atan2(dir.x, dir.z), d = Math.atan2(Math.sin(want - this.facing), Math.cos(want - this.facing));
      if (Math.abs(d) > 2.1 && this.roll > 3) { if (this.grounded) this.roll = Math.max(0, this.roll - (w.easy ? 60 : 26) * dt); }
      else if (!this.stunt) {
        const rate = w.turn * (this.roll < 3 ? 2.2 : 1) * (this.grounded ? 1 : 0.6); turned = Math.max(-rate * dt, Math.min(rate * dt, d * Math.min(1, dt * 9))); this.facing += turned;
        const top = (w.track && !this.onSnow ? 6 : this.boosting ? w.turbo : a.run ? w.fast : w.max) * amount * (1 - Math.min(0.6, this.wade)); this.roll += Math.max(-9 * dt, Math.min(w.acc * (this.boosting ? 2.2 : 1) * dt, top - this.roll));
      }
    } else this.roll = Math.max(0, this.roll - w.glide * dt);
    this.lean += (Math.max(-0.5, Math.min(0.5, (turned / dt) * this.roll * 0.018)) - this.lean) * Math.min(1, dt * 7);
    this.vel.x = Math.sin(this.facing) * this.roll; this.vel.z = Math.cos(this.facing) * this.roll;
  }

  /** standing sideways on a board of some kind */ private get sideways() { const k = this.wheels?.kind; return k === 'board' || k === 'snowboard' || k === 'hover'; }
  /** In the air on wheels, jump again for a trick: forward or back flips over, to the side spins, no push grabs the board. */
  private airTricks(a: Actions, wish: THREE.Vector3) {
    if (!a.jump || this.stunt || this.airTime < COYOTE + 0.02) return;
    const fx = Math.sin(this.facing), fz = Math.cos(this.facing), al = wish.x * fx + wish.z * fz, sd = wish.x * fz - wish.z * fx;
    const kind = Math.abs(al) > 0.45 && Math.abs(al) >= Math.abs(sd) ? (al > 0 ? 'front' : 'back') : Math.abs(sd) > 0.45 ? 'spin' : 'grab';
    if (this.lifts < 2 && !this.wheels?.hover) { this.lifts++; this.vel.y = Math.max(this.vel.y, 7.6); }
    // time it so the feet are down again before the landing
    const p = this.position; this.ray.origin = { x: p.x, y: p.y + 0.3, z: p.z }; this.ray.dir = { x: 0, y: -1, z: 0 };
    const h = this.world.castRay(this.ray, 40, true, undefined, undefined, this.collider), fall = Math.max(0, (h?.timeOfImpact ?? 40) - 0.3), air = (this.vel.y + Math.sqrt(Math.max(0, this.vel.y * this.vel.y - 2 * GRAVITY * this.gravityK * fall))) / (-GRAVITY * this.gravityK);
    if (air < 0.28) return;
    this.stunt = { kind, t: 0, dur: Math.min(0.62, air * 0.92), s: Math.sign(sd) || 1 }; this.trick = 0; this.jumpBuf = 0;
    const name = { front: 'Front flip', back: 'Backflip', spin: '360 spin', grab: this.sideways ? 'Board grab' : 'Star jump' }[kind], n = this.did.length, prev = this.did[n - 1];
    if (prev === name) this.did[n - 1] = `Double ${name.toLowerCase()}`; else if (prev === `Double ${name.toLowerCase()}`) this.did[n - 1] = `Triple ${name.toLowerCase()}`; else this.did.push(name);
  }

  /** The top of something solid that stays put, close to this height; null when there is nothing. */
  private topAt(x: number, z: number, y: number, up = 0.45, down = 0.4) {
    this.ray.origin = { x, y: y + up, z }; this.ray.dir = { x: 0, y: -1, z: 0 }; const f = this.RAPIER.QueryFilterFlags;
    const h = this.world.castRay(this.ray, up + down, true, f.EXCLUDE_DYNAMIC | f.EXCLUDE_KINEMATIC, undefined, this.collider); return h && h.timeOfImpact > 0.01 ? y + up - h.timeOfImpact : null;
  }
  /** Coming down on something long and narrow (a bench, a wall, a rail, the fountain's rim) on a board or skates: lock on and slide. */
  private seekGrind(dt: number) {
    this.grindCD = Math.max(0, this.grindCD - dt); const w = this.wheels!;
    if (w.easy || (w.kind !== 'board' && w.kind !== 'skates') || this.vel.y > 1 || this.grindCD > 0 || this.roll < 1.5) return false;
    const p = this.position, fx = Math.sin(this.facing), fz = Math.cos(this.facing), drop = Math.max(0.16, -this.vel.y * dt * 1.6);
    for (const o of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
      const x = p.x + fz * o + fx * 0.2, z = p.z - fx * o + fz * 0.2, y = this.topAt(x, z, p.y, 0.4, drop); if (y == null) continue;
      const flat = (qx: number, qz: number) => { const q = this.topAt(qx, qz, y); return q != null && Math.abs(q - y) < 0.12; };
      // how far does it go on each way?
      let bx = 0, bz = 0, long = 0, thin = 9;
      for (let i = 0; i < 8; i++) { const an = (i / 8) * Math.PI, dx = Math.sin(an), dz = Math.cos(an); let n = 0; for (const s of [-1, 1]) for (let r = 0.3; r < 3; r += 0.3) { if (!flat(x + dx * r * s, z + dz * r * s)) break; n += 0.3; } if (n > long) { long = n; bx = dx; bz = dz; } thin = Math.min(thin, n); }
      if (long < 0.9 || thin > 1.3 || long < thin * 1.5) continue;
      const s = bx * fx + bz * fz >= 0 ? 1 : -1;
      this.grinding = { x: bx * s, z: bz * s, v: Math.max(6.5, this.roll), y, far: 0, side: ++this.grinds % 2 === 0 }; this.stunt = null; this.trick = 0; this.lifts = 0; this.squash = 0.6;
      this.body.setNextKinematicTranslation({ x, y: y + 0.77, z }); this.vel.set(bx * s * this.roll, 0, bz * s * this.roll); this.grounded = true; this.landed = 0; return true;
    }
    return false;
  }
  private grindStep(dt: number, a: Actions) {
    const g = this.grinding!, t = this.body.translation(), w = this.wheels!; this.landed = 0; this.trick = 0; this.boosting = a.boost;
    g.v = a.boost ? Math.min(w.turbo, g.v + 14 * dt) : Math.max(6, g.v - 0.5 * dt);
    let to: { x: number; z: number; y: number } | null = null;
    if (!a.jump) for (const q of [0, 0.2, -0.2, 0.42, -0.42, 0.75, -0.75]) { const c = Math.cos(q), s = Math.sin(q), x = g.x * c + g.z * s, z = g.z * c - g.x * s, y = this.topAt(t.x + x * 0.4, t.z + z * 0.4, g.y); if (y != null && Math.abs(y - g.y) < 0.2) { to = { x, z, y }; break; } }
    if (!to) {
      // off the end, or a jump off
      this.grinding = null; this.grindCD = 0.3; this.vel.set(g.x * g.v, a.jump ? w.jump : 5.2, g.z * g.v); this.roll = g.v; this.facing = Math.atan2(g.x, g.z); this.grounded = false; this.airTime = COYOTE; this.jumpBuf = 0; this.trick = a.jump ? 0.001 : 0;
      this.did.push(g.far > 14 ? 'MEGA grind' : g.side ? 'Board slide' : 'Grind'); this.body.setNextKinematicTranslation({ x: t.x + g.x * g.v * dt, y: t.y + 0.05, z: t.z + g.z * g.v * dt }); return;
    }
    g.x = to.x; g.z = to.z; g.far += g.v * dt; g.y = to.y;
    // stay on the middle of it
    let l = 0, r = 0; for (const o of [0.15, 0.3, 0.45, 0.6]) { if (r === o - 0.15) { const y = this.topAt(t.x + g.z * o, t.z - g.x * o, g.y); if (y != null && Math.abs(y - g.y) < 0.15) r = o; } if (l === o - 0.15) { const y = this.topAt(t.x - g.z * o, t.z + g.x * o, g.y); if (y != null && Math.abs(y - g.y) < 0.15) l = o; } }
    const mid = ((r - l) / 2) * Math.min(1, dt * 9);
    this.body.setNextKinematicTranslation({ x: t.x + g.x * g.v * dt + g.z * mid, y: t.y + (g.y + 0.77 - t.y) * Math.min(1, dt * 20), z: t.z + g.z * g.v * dt - g.x * mid });
    this.vel.set(g.x * g.v, 0, g.z * g.v); this.roll = g.v; this.grounded = true; this.airTime = 0; this.lean = Math.sin(this.t * 9) * 0.07;
    const d = Math.atan2(g.x, g.z) - this.facing; this.facing += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 14);
  }

  /** Falling through the sky: the stick steers, Space opens the parachute (it opens by itself in time), then it glides down. */
  private skyStep(dt: number, a: Actions, camYaw: number) {
    const s = this.sky!, t = this.body.translation(), feet = t.y - 0.75; s.t += dt;
    this.ray.origin = { x: t.x, y: t.y, z: t.z }; this.ray.dir = { x: 0, y: -1, z: 0 }; const hit = this.world.castRay(this.ray, 90, true, undefined, undefined, this.collider);
    let h = hit ? hit.timeOfImpact - 0.75 : 90; const wet = this.waterY != null && feet - this.waterY < h; if (wet) h = feet - this.waterY!; s.h = h;
    const wx = -Math.sin(camYaw) * a.moveY + Math.cos(camYaw) * a.moveX, wz = -Math.cos(camYaw) * a.moveY - Math.sin(camYaw) * a.moveX, am = Math.min(1, Math.hypot(wx, wz));
    if (!s.open) {
      const k = 1 - Math.exp(-1.6 * dt); this.vel.x += (wx * 24 - this.vel.x) * k; this.vel.z += (wz * 24 - this.vel.z) * k; this.vel.y += (-46 - this.vel.y) * (1 - Math.exp(-0.55 * dt));
      if (am > 0.2) { const d = Math.atan2(wx, wz) - this.facing; this.facing += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 2.5); s.bank += (Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(d), Math.cos(d)))) - s.bank) * Math.min(1, dt * 4); } else s.bank *= Math.exp(-3 * dt);
      if (this.vel.y < 4 && ((a.jump && s.t > 0.4) || h < 62)) { s.open = true; s.openT = 0; this.onSky('open'); }
    } else {
      s.openT += dt; this.facing -= a.moveX * 1.35 * dt; s.bank += (a.moveX * 0.42 - s.bank) * Math.min(1, dt * 2.5);
      const v = 9 + (a.moveY > 0 ? a.moveY * 7 : a.moveY * 6), k = 1 - Math.exp(-1.7 * dt), down = h < 5 ? 2.2 : 4.6 + Math.max(0, a.moveY) * 2 + Math.abs(a.moveX) * 0.8;
      this.vel.x += (Math.sin(this.facing) * v - this.vel.x) * k; this.vel.z += (Math.cos(this.facing) * v - this.vel.z) * k; this.vel.y += (-down - this.vel.y) * (1 - Math.exp(-3 * dt));
    }
    this.ctrl.computeColliderMovement(this.collider, { x: this.vel.x * dt, y: this.vel.y * dt, z: this.vel.z * dt }); const mv = this.ctrl.computedMovement();
    this.body.setNextKinematicTranslation({ x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z }); this.grounded = false; this.landed = 0; this.airTime = COYOTE;
    if ((wet && h < 0.3) || this.ctrl.computedGrounded() || h < 0.12) { const splash = wet && h < 1; this.sky = null; this.push.set(0, 0, 0); this.vel.set(this.vel.x * 0.5, splash ? -3 : -1, this.vel.z * 0.5); this.squash = 0.7; if (!splash) { this.grounded = true; this.landed = 4; } this.onSky(splash ? 'splash' : 'land'); }
  }

  /** Down the snow: the slope pulls, the stick steers and brakes, turbo goes even uphill. Without snow it only shuffles. */
  private slide(dt: number, a: Actions, dir: THREE.Vector3, amount: number) {
    const w = this.wheels!, g = this.ground, down = this.grounded ? g.x * Math.sin(this.facing) + g.z * Math.cos(this.facing) : 0; let turned = 0, brake = false;
    if (amount > 0.05) {
      const want = Math.atan2(dir.x, dir.z), d = Math.atan2(Math.sin(want - this.facing), Math.cos(want - this.facing));
      brake = Math.abs(d) > 2.3 && this.roll > 2;
      if (!brake) { const rate = w.turn * (this.roll < 4 ? 1.8 : 1) * (this.grounded ? 1 : 0.55); turned = Math.max(-rate * dt, Math.min(rate * dt, d * Math.min(1, dt * 7))); this.facing += turned; }
    }
    const v = this.roll, top = !this.onSnow ? 3.5 : this.boosting ? w.turbo : 99;
    let acc = this.grounded ? 15 * down - 0.3 - v * v * 0.0062 : 0;
    if (brake) acc = -24; else if (this.boosting && v < top) acc = Math.max(acc, 20); else if (amount > 0.3 && v < w.max) acc = Math.max(acc, w.acc * (1 - v / w.max) + 1.5);
    this.roll = Math.max(0, v + acc * dt); if (this.roll > top) this.roll = Math.max(top, this.roll - 20 * dt);
    this.lean += (Math.max(-0.75, Math.min(0.75, (turned / dt) * this.roll * 0.022)) - this.lean) * Math.min(1, dt * 6);
    this.vel.x = Math.sin(this.facing) * this.roll; this.vel.z = Math.cos(this.facing) * this.roll;
  }

  private ray = { origin: { x: 0, y: 0, z: 0 }, dir: { x: 0, y: 0, z: 0 } } as unknown as InstanceType<R['Ray']>;
  /** A solid wall in a flat direction at some height above the feet: how far and which way it faces. */
  private wallAt(dx: number, dz: number, up: number, len: number) {
    const p = this.position;
    this.ray.origin = { x: p.x, y: p.y + up, z: p.z }; this.ray.dir = { x: dx, y: 0, z: dz };
    const f = this.RAPIER.QueryFilterFlags, h = this.world.castRayAndGetNormal(this.ray, len, true, f.EXCLUDE_DYNAMIC | f.EXCLUDE_KINEMATIC, undefined, this.collider, undefined, (c) => !noClimb.has(c.handle));
    if (!h || Math.abs(h.normal.y) > 0.45) return null;
    const n = new THREE.Vector3(h.normal.x, 0, h.normal.z).normalize(); if (n.x * dx + n.z * dz > 0) n.negate();
    return { d: h.timeOfImpact, n };
  }
  /**
   * How far the wall's surface is in front of the child (from the middle of the body) at some height. It looks
   * from outside in, so anything sticking out (an awning, a sill, a sign) is found first and the child flows round it.
   */
  private reach(n: THREE.Vector3, up: number, room: number): { w: number; n: { x: number; y: number; z: number } } | null {
    const p = this.position, f = this.RAPIER.QueryFilterFlags;
    this.ray.origin = { x: p.x + n.x * room, y: p.y + up, z: p.z + n.z * room }; this.ray.dir = { x: -n.x, y: 0, z: -n.z };
    const h = this.world.castRayAndGetNormal(this.ray, room + 1.15, true, f.EXCLUDE_DYNAMIC | f.EXCLUDE_KINEMATIC, CAR_HITS, this.collider, undefined, (c) => !noClimb.has(c.handle));
    if (h && h.timeOfImpact < 0.01 && room > 0.02) return this.reach(n, up, 0); // the look began inside something behind the child (the other side of an alley)
    return h ? { w: h.timeOfImpact - room, n: h.normal } : null;
  }
  /** Is there nothing solid on the straight way from a to b (fences and gates count too)? How far one gets, in metres. */
  private freeWay(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    const x = bx - ax, y = by - ay, z = bz - az, l = Math.hypot(x, y, z); if (l < 1e-4) return 99; this.ray.origin = { x: ax, y: ay, z: az }; this.ray.dir = { x: x / l, y: y / l, z: z / l };
    const f = this.RAPIER.QueryFilterFlags, h = this.world.castRay(this.ray, l + 0.6, true, f.EXCLUDE_DYNAMIC | f.EXCLUDE_KINEMATIC, CAR_HITS, this.collider); return h ? h.timeOfImpact : 99;
  }
  /** While climbing nothing stops the body by itself, so a step sideways is cut short before it goes into a wall. */
  private stepIn(t: { x: number; y: number; z: number }, dx: number, dz: number) {
    const l = Math.hypot(dx, dz); if (l < 1e-5) return 1; let d = 99; for (const q of [-0.55, 0, 0.6]) d = Math.min(d, this.freeWay(t.x, t.y + q, t.z, t.x + dx, t.y + q, t.z + dz));
    return Math.max(0, Math.min(1, (d - 0.28) / l));
  }
  /** A deep ledge, a balcony or an awning over the head: look for the nearest free place above it and swing up round it. */
  private overLedge(n: THREE.Vector3): boolean {
    const t = this.body.translation(), ball = (this.ball ??= new this.RAPIER.Capsule(0.38, 0.3)), rot = { x: 0, y: 0, z: 0, w: 1 }, f = this.RAPIER.QueryFilterFlags;
    for (let up = 0.6; up < 4.3; up += 0.35) for (const o of [0, 0.5, 1, 1.5, 2, 2.6, 3.2]) {
      const x = t.x + n.x * o, z = t.z + n.z * o, y = t.y + up; if (this.freeWay(t.x, t.y, t.z, x, t.y, z) < o + 0.3 || this.freeWay(x, t.y, z, x, y, z) < up + 0.5) continue;
      // from out there back in, as far as it goes: onto the ledge, or to the wall above it
      const inn = Math.min(o + 0.6, this.freeWay(x, y - 0.6, z, x - n.x * (o + 0.6), y - 0.6, z - n.z * (o + 0.6)) - 0.42, this.freeWay(x, y + 0.5, z, x - n.x * (o + 0.6), y + 0.5, z - n.z * (o + 0.6)) - 0.42);
      if (o && inn < 0.35) continue; const qx = x - n.x * Math.max(0, inn), qz = z - n.z * Math.max(0, inn); if (this.world.intersectionWithShape({ x: qx, y, z: qz }, rot, ball, f.EXCLUDE_DYNAMIC | f.EXCLUDE_KINEMATIC, CAR_HITS, this.collider)) continue;
      this.ray.origin = { x: qx, y, z: qz }; this.ray.dir = { x: 0, y: -1, z: 0 }; const h = this.world.castRay(this.ray, up + 0.7, true, f.EXCLUDE_DYNAMIC | f.EXCLUDE_KINEMATIC, CAR_HITS, this.collider), stand = !!h && y - h.timeOfImpact > t.y - 0.4;
      if (!stand && this.freeWay(qx, y, qz, qx - n.x * 0.9, y, qz - n.z * 0.9) > 0.9) continue;
      const m = n.clone(); this.climbing = null; this.climbCD = 0.1; this.hopTo(new THREE.Vector3(qx, stand ? y - h!.timeOfImpact + 0.03 : y - 0.75, qz), 0.3 + up * 0.05, 0.3); if (!stand) this.after = m; return true;
    }
    // no way round (a narrow alley with a roof's edge on both sides): over the edge onto whatever is on top; only out in the open, never through the ceiling of a house
    let sky = false; for (let o = 0; o < 3.3 && !sky; o += 0.3) sky = this.freeWay(t.x, t.y, t.z, t.x + n.x * o, t.y, t.z + n.z * o) > o && this.freeWay(t.x + n.x * o, t.y, t.z + n.z * o, t.x + n.x * o, t.y + 60, t.z + n.z * o) > 60;
    for (let d = 3; d < 26 && !sky; d += 3) for (const q of [-1, 1]) { const x = t.x + n.z * q * d, z = t.z - n.x * q * d; if (this.freeWay(t.x, t.y, t.z, x, t.y, z) > d && this.freeWay(x, t.y, z, x, t.y + 60, z) > 60) sky = true; } // (or at the end of the alley)
    if (sky) for (const o of [0.9, 1.3, 1.8, 0, -0.6, -1.2]) {
      const x = t.x - n.x * o, z = t.z - n.z * o; this.ray.origin = { x, y: t.y + 4.6, z }; this.ray.dir = { x: 0, y: -1, z: 0 };
      const h = this.world.castRay(this.ray, 4.6, true, f.EXCLUDE_DYNAMIC | f.EXCLUDE_KINEMATIC, CAR_HITS, this.collider); if (!h || h.timeOfImpact < 0.05) continue; const y = t.y + 4.6 - h.timeOfImpact;
      if (this.world.intersectionWithShape({ x, y: y + 0.8, z }, rot, ball, f.EXCLUDE_DYNAMIC | f.EXCLUDE_KINEMATIC, CAR_HITS, this.collider)) continue;
      this.climbing = null; this.climbCD = 0.1; this.hopTo(new THREE.Vector3(x, y + 0.03, z), 0.45, 0.8); return true;
    }
    return false;
  }
  /** on the way round a corner or a ledge of the wall */ get swinging() { return !!this.after; }
  private ball: InstanceType<R['Capsule']> | null = null; private hungT = 0;
  /** Hold on to a wall that faces this way. `mx`, `my`: how the stick is pushed right now; that keeps meaning "up" until it changes. */
  private grab(n: THREE.Vector3, mx: number, my: number) {
    this.climbing = n; this.climbT = 0; this.leapT = 0; this.held.set(mx, my).normalize(); this.vel.set(0, 0, 0); this.pushT = 0;
    this.facing = Math.atan2(-n.x, -n.z);
  }
  private held = new THREE.Vector2(); private leapT = 0;
  /**
   * Climbing. Walk into a wall and the child grabs it. Up goes up, down goes down, left and right go along (and round
   * corners), Space leaps further, down with Space lets go. At the top the child pulls themselves over.
   */
  private climb(dt: number, a: Actions, wish: THREE.Vector3, amount: number): boolean {
    this.climbCD = Math.max(0, this.climbCD - dt);
    if (!this.canClimb || (this.power?.size ?? 1) > 2.6 || this.mount || this.swimming || this.holding || this.wheels || this.jetFlying || this.flung || this.floatV != null) { this.climbing = null; return false; }
    if (!this.climbing) {
      const p = this.position, moved = Math.hypot(p.x - this.lastP.x, p.y - this.lastP.y, p.z - this.lastP.z); this.lastP.copy(p);
      this.pushT = amount > 0.5 && moved < (this.climbEasy ? 0.02 : 0.03) ? this.pushT + dt : 0;
      if (this.climbCD > 0 || amount < 0.5 || (this.grounded && this.pushT < (this.noGrab ? 0.7 : 0.16))) return false;
      const x = wish.x / Math.max(wish.length(), 1e-3), z = wish.z / Math.max(wish.length(), 1e-3), w = this.wallAt(x, z, 0.75, 0.66), hi = this.wallAt(x, z, 1.35, 0.85);
      if (!w || (!hi && !this.climbEasy) || -(w.n.x * x + w.n.z * z) < 0.6) return false;
      this.grab(w.n, a.moveX, a.moveY);
    }
    const n = this.climbing!, t = this.body.translation(); this.climbT += dt;
    // the push that grabbed the wall means "up" for as long as it is held that way
    let mx = a.moveX, my = a.moveY; const am = Math.hypot(mx, my);
    if (this.held.lengthSq() > 0) { if (am > 0.3 && (mx * this.held.x + my * this.held.y) / am > 0.8) { mx = 0; my = am; } else this.held.set(0, 0); }
    if (Math.abs(mx) < 0.25) mx = 0; if (Math.abs(my) < 0.25) my = 0;
    if (a.jump) {
      if (my < 0) { this.climbing = null; this.climbCD = 0.5; this.vel.set(n.x * 5, 4, n.z * 5); this.facing = Math.atan2(n.x, n.z); this.grounded = false; this.airTime = COYOTE; this.jumpBuf = 0; return false; }
      if (this.leapT <= 0) { this.leapT = 0.42; this.squash = 0.5; if (!mx && !my) my = 1; }
    }
    const leap = this.leapT > 0 ? 1 + 1.9 * Math.min(1, this.leapT / 0.3) : 1; this.leapT -= dt; if (this.leapT > 0 && !mx && !my) my = 1;
    const sp = (a.run ? 7.5 : 5) * leap;
    // room behind the child for the look at the wall (a narrow alley has little)
    this.ray.origin = { x: t.x, y: t.y + 0.2, z: t.z }; this.ray.dir = { x: n.x, y: 0, z: n.z };
    const free = this.world.castRay(this.ray, 2, true, undefined, CAR_HITS, this.collider), room = free ? Math.max(0.1, free.timeOfImpact - 0.1) : 2;
    const rows = Array.from({ length: 13 }, (_, i) => { const r = this.reach(n, 0.08 + i * 0.16, room); return r && i < 9 && r.w < -0.1 && room > 0.1 ? this.reach(n, 0.08 + i * 0.16, 0.05) : r; }); // (below the head, what stands behind the child is not the wall: a balcony's rail) // close enough together to feel a thin balcony
    const mid = rows[5] ?? rows[8] ?? rows[1];
    const right = { x: n.z, z: -n.x }, side = mx * sp * 0.8; // the child's right hand, looking at the wall
    let dx = right.x * side * dt, dz = right.z * side * dt;
    this.ground.lerp(mid ? new THREE.Vector3(mid.n.x, Math.max(0, mid.n.y), mid.n.z) : n, Math.min(1, dt * 9)).normalize();
    if (mid) { if (Math.abs(mid.n.y) < 0.6) { const h = new THREE.Vector3(mid.n.x, 0, mid.n.z).normalize(); if (h.dot(n) > 0.2) n.lerp(h, Math.min(1, dt * 9)).normalize(); } }
    if (mx) {
      const s = Math.sign(mx), rx = right.x * s, rz = right.z * s, f = this.RAPIER.QueryFilterFlags, y = t.y;
      // a wall in the way: carry on along that one
      const inn = this.wallAt(rx, rz, 0.8, 0.55);
      if (inn) { this.climbing = inn.n; this.facing = Math.atan2(-inn.n.x, -inn.n.z); this.held.set(0, 0); return true; }
      // the wall ends: go round the corner
      this.ray.origin = { x: t.x + rx * 0.45 + n.x * 0.1, y, z: t.z + rz * 0.45 + n.z * 0.1 }; this.ray.dir = { x: -n.x, y: 0, z: -n.z };
      if (!this.world.castRay(this.ray, 1.3, true, f.EXCLUDE_DYNAMIC | f.EXCLUDE_KINEMATIC, CAR_HITS, this.collider)) {
        this.ray.origin = { x: t.x + rx * 1.3 - n.x * 0.95, y, z: t.z + rz * 1.3 - n.z * 0.95 }; this.ray.dir = { x: -rx, y: 0, z: -rz };
        const h = this.world.castRay(this.ray, 1.9, true, f.EXCLUDE_DYNAMIC | f.EXCLUDE_KINEMATIC, CAR_HITS, this.collider);
        if (h && h.timeOfImpact > 0.05) {
          const q = this.ray.origin, d = h.timeOfImpact - 0.42, m = new THREE.Vector3(rx, 0, rz);
          const tx = q.x - rx * d, tz = q.z - rz * d; if (this.freeWay(t.x, t.y, t.z, t.x + rx * 1.3, t.y, t.z + rz * 1.3) > 1.5 && this.freeWay(q.x, t.y, q.z, tx, t.y, tz) > d + 0.2) { this.hopTo(new THREE.Vector3(tx, t.y - 0.75, tz), 0.24, 0); (this.script as { round?: object }).round = { x: (n.x + m.x) * 0.22, z: (n.z + m.z) * 0.22 }; this.after = m; return true; }
        }
        dx = dz = 0; // nothing round there to hold on to
      }
    }
    // over the top: no wall in front of the chest any more
    const near = (r: { w: number } | null): boolean => !!r && r.w < 0.95;
    if (my >= 0 && !rows.some((r, i) => i > 3 && near(r))) {
      if (!my && rows.some(near)) return this.hang(t); // holding on to the edge
      const p = this.position;
      for (const inn of [1.05, 0.7, 0.45]) {
        this.ray.origin = { x: p.x - n.x * inn, y: p.y + 2.1, z: p.z - n.z * inn }; this.ray.dir = { x: 0, y: -1, z: 0 };
        const h = this.world.castRay(this.ray, 2.6, true, undefined, CAR_HITS, this.collider);
        if (h && h.timeOfImpact > 0.02 && this.freeWay(p.x, p.y + 2.1, p.z, p.x - n.x * inn, p.y + 2.1, p.z - n.z * inn) > inn + 0.2) { this.climbing = null; this.climbCD = 0.12; this.hopTo(new THREE.Vector3(p.x - n.x * inn, p.y + 2.1 - h.timeOfImpact + 0.03, p.z - n.z * inn), 0.26, 0.25); return true; }
      }
      this.climbing = null; this.climbCD = 0.25; this.vel.set(-n.x * 3, 4, -n.z * 3); this.grounded = false; this.airTime = COYOTE; return false;
    }
    if (!rows.some(near)) { this.climbing = null; this.climbCD = 0.2; this.grounded = false; this.airTime = COYOTE; return false; }
    // hug the surface: whatever sticks out furthest decides how far out the body is
    const space = free ? free.timeOfImpact - 0.33 : 9; // what sticks out further than there is room for belongs to the other side of an alley
    let w = 9; for (const r of rows) if (r && r.w < w && 0.42 - r.w <= space) w = r.w; if (w > 8) w = 0.42;
    const out = 0.42 - w, ease = Math.min(1, dt * 16), slow = Math.max(0.12, 1 - Math.max(0, out - 0.05) * 3.2);
    { const k = Math.max(-5 * dt, Math.min(5 * dt, out * ease)); dx += n.x * k; dz += n.z * k; } // out and in smoothly, never a jump
    let dy = my * sp * (my > 0 ? slow : 1.15) * dt;
    if (my < 0) {
      this.ray.origin = { x: t.x, y: t.y, z: t.z }; this.ray.dir = { x: 0, y: -1, z: 0 };
      const h = this.world.castRay(this.ray, 0.78 - dy, true, undefined, CAR_HITS, this.collider);
      if (h) { this.climbing = null; this.climbCD = 0.35; this.grounded = true; dy = 0.76 - h.timeOfImpact; }
    }
    { const k = this.stepIn(t, dx, dz); dx *= k; dz *= k; }
    if (dy > 0) { // the head does not go through a ceiling; stuck under something for a moment: up and round it
      const r = Math.min(this.freeWay(t.x, t.y, t.z, t.x, t.y + 1, t.z), this.freeWay(t.x - n.x * 0.2, t.y, t.z - n.z * 0.2, t.x - n.x * 0.2, t.y + 1, t.z - n.z * 0.2)) - 0.85; dy = Math.max(0, Math.min(dy, r));
      this.hungT = dy < sp * 0.3 * dt ? this.hungT + dt : 0; if (this.hungT > 0.22) { this.hungT = -0.4; if (this.overLedge(n)) return true; }
    } else this.hungT = 0;
    this.body.setNextKinematicTranslation({ x: t.x + dx, y: t.y + dy, z: t.z + dz });
    this.vel.set(0, dy / dt, 0); this.landed = 0; this.airTime = COYOTE; this.stride += Math.abs(dy) * 2.1 + Math.abs(side) * dt * 2.1;
    if (this.climbing) this.grounded = false;
    { const want = Math.atan2(-n.x, -n.z), d = Math.atan2(Math.sin(want - this.facing), Math.cos(want - this.facing)); this.facing += d * Math.min(1, dt * 12); }
    return true;
  }
  /** Hanging still on the edge at the top. */
  private hang(t: { x: number; y: number; z: number }) { this.body.setNextKinematicTranslation({ x: t.x, y: t.y, z: t.z }); this.vel.set(0, 0, 0); this.landed = 0; this.grounded = false; this.airTime = COYOTE; return true; }

  /** Copy physics state to the mesh and pose the kid rig from the video. */
  sync(dt: number) {
    this.t += dt;
    this.mesh.position.copy(this.position);
    // on a moving train the body lags a step behind; draw the child exactly where it is carried
    if (this.carry) this.mesh.position.set(this.carry.x, this.carry.y, this.carry.z);
    else if (this.seat) this.mesh.position.set(this.seat.x, this.seat.y - 0.82, this.seat.z);
    // squash on landing and bumps, springing back
    this.squash = Math.max(0, this.squash - dt * 4);
    const sq = Math.sin(Math.min(1, this.squash) * Math.PI * 0.5) * 0.18;
    const ks = this.act?.scale ?? this.power?.size ?? 1;
    this.flat = Math.max(0, this.flat - dt * 0.9); const fl = Math.min(1, this.flat * 2.2); // as flat as a pancake, then it pops back up
    this.mesh.scale.set((1 + sq * 0.6 + fl * 0.75) * ks, (1 - sq) * (1 - fl * 0.88) * ks, (1 + sq * 0.6 + fl * 0.75) * ks);
    this.mesh.rotation.order = 'YXZ';
    this.mesh.rotation.set(0, this.facing + (this.act?.spin ?? 0), 0);
    if (this.orient && this.carry) this.mesh.quaternion.copy(this.orient).multiply(new THREE.Quaternion().setFromAxisAngle(this.up1, this.act?.spin ?? 0)); // on a little planet: feet to the ground, wherever that is
    if (this.orient && this.seat) { this.mesh.quaternion.copy(this.orient); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.orient); this.mesh.position.set(this.seat.x - up.x * 0.82, this.seat.y - up.y * 0.82, this.seat.z - up.z * 0.82); }
    const hs = Math.hypot(this.vel.x, this.vel.z) / Math.max(1, this.power?.size ?? 1) ** 0.7, bot = this.robot ? 1 : 0; // long legs take slow steps
    const run = Math.min(1, Math.max(0, (hs - 4.5) / 3));
    const walk = Math.min(1, hs / 3) * (1 - run);
    { const r = hs * (run > 0.5 ? 1.55 : 2.3); this.stride += dt * (r > 13 ? 13 + (r - 13) * 0.25 : r) * (1 - bot * 0.2); } // however fast it goes, the legs never whirl
    const hop = this.grounded ? 0 : Math.min(0.2, 0.05 + Math.abs(this.vel.y) * 0.02);
    if (this.swimming && !this.seat && !this.carry) {
      // swimming: lying in the water, arms stroking over and over, legs kicking
      const pitch = this.diving ? 1.5 - Math.max(-0.5, Math.min(0.5, this.vel.y * 0.12)) : 1.2;
      this.mesh.rotation.x = pitch;
      const fx = Math.sin(this.facing), fz = Math.cos(this.facing);
      this.mesh.position.x -= fx * 0.55; this.mesh.position.z -= fz * 0.55;
      this.mesh.position.y += this.diving ? 0.9 : 0.85;
      poseKid(this.kid, this.t, { emo: this.diving ? 'happy' : 'laugh' });
      const sp = 5 + hs * 1.2;
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1;
        this.kid.arms[i].rotation.set(-((this.t * sp * 0.55 + i * Math.PI) % (Math.PI * 2)), 0, -s * 0.15);
        this.kid.elbows[i].rotation.set(0, 0, 0);
        this.kid.legs[i].rotation.set(Math.sin(this.t * sp * 1.6 + i * Math.PI) * 0.35, 0, s * 0.05);
        this.kid.knees[i].rotation.x = 0.15 + Math.max(0, Math.sin(this.t * sp * 1.6 + i * Math.PI)) * 0.3;
      }
      this.kid.inner.position.y = 0;
      return;
    }
    if (this.sky && !this.seat && !this.carry) {
      const s = this.sky, o = Math.min(1, s.openT * 1.6), e = Math.min(1, s.t * 2.2) * (1 - o); poseKid(this.kid, this.t, { emo: 'laugh' });
      this.mesh.rotation.x = 1.38 * e - o * 0.05 - (s.open ? Math.sin(s.openT * 5) * 0.35 * Math.exp(-s.openT * 1.5) : 0) + (s.open ? 0 : Math.sin(this.t * 6) * 0.03); this.mesh.rotation.z = -s.bank;
      for (let i = 0; i < 2; i++) { const q = i ? 1 : -1, w = Math.sin(this.t * 11 + i * 2) * 0.05 * e, d = Math.sin(this.t * 1.8 + i * 1.3) * 0.16 * o; this.kid.arms[i].rotation.set(-0.5 * e - 2.75 * o, 0, q * (1.45 * e + 0.28 * o + w)); this.kid.elbows[i].rotation.set(-0.7 * e - 0.15 * o, 0, 0); this.kid.legs[i].rotation.set(0.25 * e - 0.25 * o + d, 0, q * (0.38 * e + 0.08)); this.kid.knees[i].rotation.x = 0.7 * e + 0.35 * o + w; }
      this.kid.inner.position.y = 0; this.kid.head.rotation.x = -0.75 * e + 0.12 * o; return;
    }
    if (this.climbing || this.after) {
      // hand over hand: one arm reaches high while the other pulls down, knees out to the sides like a frog
      const ph = this.stride, leap = this.leapT > 0 ? 1 : 0;
      poseKid(this.kid, this.t, { emo: leap ? 'laugh' : 'happy' });
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1, u = Math.sin(ph + i * Math.PI), up = 0.5 + 0.5 * u, dn = 0.5 - 0.5 * u;
        this.kid.arms[i].rotation.set(-1.75 - (leap ? 1.1 : up * 1.15), 0, s * (0.32 - up * 0.2)); this.kid.elbows[i].rotation.set(leap ? -0.15 : -0.25 - dn * 1.25, 0, 0);
        this.kid.legs[i].rotation.set(leap ? -0.15 : -0.35 - dn * 0.95, 0, s * (0.22 + dn * 0.38)); this.kid.knees[i].rotation.x = leap ? 0.35 : 0.55 + dn * 1.15;
      }
      this.mesh.rotation.x = Math.asin(Math.max(0, Math.min(0.8, this.ground.y))) * 0.8; // lie along a wall that leans back
      this.kid.inner.position.y = 0; this.kid.inner.rotation.z = Math.sin(ph) * 0.07; this.kid.torso.rotation.x = -0.04; this.kid.torso.rotation.y = Math.sin(ph) * 0.14;
      return;
    }
    if (this.wheels && !this.seat && (!this.carry || this.carry.slide)) { this.poseWheels(hs); this.poseTricks(); return; }
    if (this.jetFlying && !this.seat && !this.carry) {
      const f = Math.min(1, hs / 20); this.mesh.rotation.x = f * 0.75;
      poseKid(this.kid, this.t, { emo: 'laugh' });
      for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; this.kid.arms[i].rotation.set(0.35 + f * 0.5, 0, q * (0.55 - f * 0.25)); this.kid.elbows[i].rotation.set(-0.3, 0, 0); this.kid.legs[i].rotation.set(0.15 + Math.sin(this.t * 3 + i * 2) * 0.12, 0, q * 0.08); this.kid.knees[i].rotation.x = 0.45; }
      this.kid.inner.position.y = 0; return;
    }
    if (this.flung || this.floatV != null) {
      if (this.flung) this.mesh.rotation.x = 1.1;
      poseKid(this.kid, this.t, { emo: 'laugh' });
      for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; this.kid.arms[i].rotation.set(this.flung ? -2.9 : -0.6 + Math.sin(this.t * 2) * 0.3, 0, q * (this.flung ? 0.15 : 1.1)); this.kid.elbows[i].rotation.set(0, 0, 0); this.kid.legs[i].rotation.set(this.flung ? 0.1 : Math.sin(this.t * 2.4 + i * 3) * 0.4 - 0.3, 0, q * 0.12); this.kid.knees[i].rotation.x = this.flung ? 0.1 : 0.7; }
      this.kid.inner.position.y = 0; return;
    }
    const tip = Math.acos(Math.min(1, this.ground.y)); // the slope's angle
    if (this.grounded && !this.mount && !this.seat && !this.carry && tip > 0.12) {
      // the body follows the slope a little on hills, a lot on cliffs
      const k = tip * (0.25 + 0.5 * Math.min(1, tip / 1.1)), h = Math.hypot(this.ground.x, this.ground.z) || 1, away = (this.ground.x * Math.sin(this.facing) + this.ground.z * Math.cos(this.facing)) / h, side = (this.ground.x * Math.cos(this.facing) - this.ground.z * Math.sin(this.facing)) / h;
      this.mesh.rotation.x = away * k; this.mesh.rotation.z = -side * k * 0.7;
    }
    if (tip > 0.75 && this.grounded && !this.mount && !this.seat && !this.carry) {
      // a steep hillside: leaning into it, hands on the ground ahead
      poseKid(this.kid, this.t, { emo: 'happy', walk: Math.min(1, hs / 3), phase: this.stride });
      this.kid.torso.rotation.x = 0.5;
      for (let i = 0; i < 2; i++) { const u = Math.sin(this.stride + i * Math.PI); this.kid.arms[i].rotation.set(-1.55 - u * 0.45, 0, 0); this.kid.elbows[i].rotation.set(-0.35, 0, 0); }
      return;
    }
    if (this.mount) {
      // astride the animal: legs apart round its back, hands forward holding on
      poseKid(this.kid, this.t, { emo: hs > 2 ? 'laugh' : 'happy' });
      for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; this.kid.legs[i].rotation.set(-1.1, 0, s * 0.5); this.kid.knees[i].rotation.x = 1.2; this.kid.arms[i].rotation.set(-1.0, 0, -s * 0.2); }
      this.kid.inner.position.y = 0;
      this.mesh.position.y += this.mount.height - 0.82 + (this.grounded ? Math.abs(Math.sin(this.stride * 1.6)) * 0.12 * Math.min(1, hs / 4) : 0);
      return;
    }
    if (this.seat) {
      poseKid(this.kid, this.t, { emo: 'happy' });
      // sit: thighs forward, shins down, hips on the seat
      const knee = this.seat.legsOut ? 0.25 : 1.45; // in a car the legs stretch out under the dashboard
      for (let i = 0; i < 2; i++) { this.kid.legs[i].rotation.x = -1.45; this.kid.knees[i].rotation.x = knee; }
      this.kid.inner.position.y = 0;
      if (this.armsSeated) this.arms?.(this.kid, this.t); this.seat.pose?.(this.kid, this.t);
      if (!this.orient) this.mesh.position.y = this.seat.y - 0.82; // upside down it turns about the hips (above)
      return;
    }
    poseKid(this.kid, this.t, { walk, run, phase: this.stride, hop: hop + (this.act?.hop ?? 0), cheer: this.act?.cheer ?? 0, emo: this.act?.emo ?? (hs > 0.5 || this.holding ? 'happy' : 'neutral'), cream: this.act?.cream ?? 0 });
    if (bot) this.march(Math.max(walk, run), run);
    if (this.act?.throwArm != null) { this.kid.arms[0].rotation.x = this.act.throwArm; this.kid.arms[0].rotation.z = -0.25; this.kid.elbows[0].rotation.set(0, 0, 0); }
    if (this.holding) {
      // both arms reach forward, hands pressed on the sides of the thing carried in front
      const reach = Math.max(-0.1, 0.3 - (this.holdR + 0.06)), th = Math.asin(Math.min(0.9, reach / 0.6));
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1; // arms[0] is on the child's right (x -0.3)
        this.kid.arms[i].rotation.set(-1.42 + Math.sin(this.stride * 2) * 0.05 * Math.min(1, hs / 3), 0, -s * th);
        this.kid.elbows[i].rotation.set(0, 0, 0);
      }
      this.kid.torso.rotation.x = Math.min(this.kid.torso.rotation.x, 0.02) - 0.06; // lean back a touch under the weight
    } else this.arms?.(this.kid, this.t);
  }

  /** wears one of the heavy robot suits: it runs like a robot, upright and with shorter steps, so the big boots do not swing through each other (suits.ts) */ robot = false;
  private march(mv: number, run: number) {
    const K = this.kid, ph = this.stride; K.torso.rotation.x *= 0.45; K.torso.rotation.y *= 0.4; K.inner.rotation.z = Math.sin(ph) * 0.06 * mv; K.inner.position.y *= 0.6;
    for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; K.legs[i].rotation.x *= 0.68; K.legs[i].rotation.z = q * 0.07; K.knees[i].rotation.x *= 0.62; K.arms[i].rotation.x *= 0.62; K.arms[i].rotation.z += q * 0.16; K.elbows[i].rotation.x = K.elbows[i].rotation.x * 0.55 - 0.35 * run; }
  }

  /** Standing on the board, skating along, or sitting on the bike with the hands on the handlebar. */
  private poseWheels(hs: number) {
    const w = this.wheels!, K = this.kid, air = !this.grounded, g = this.ground, up = (g.x * Math.sin(this.facing) + g.z * Math.cos(this.facing));
    this.mesh.rotation.x = air ? -Math.max(-0.35, Math.min(0.45, this.vel.y * 0.05)) : Math.asin(Math.max(-0.9, Math.min(0.9, up)));
    this.mesh.rotation.z = -this.lean;
    const spin = this.trick > 0 && this.trick < 0.8 ? (this.trick / 0.8) * Math.PI * 2 : 0;
    if (w.kind === 'snowboard') {
      const low = air ? 0.85 : 0.4 + Math.min(0.35, hs * 0.012) + Math.abs(this.lean) * 0.4;
      poseKid(K, this.t, { emo: hs > 5 || air ? 'laugh' : 'happy' }); K.inner.rotation.y = 1.25 + spin;
      for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; K.legs[i].rotation.set(-low * 0.8, 0, q * (0.36 + low * 0.2)); K.knees[i].rotation.x = low * 1.6; K.arms[i].rotation.set(-0.2, 0, q * (1.05 + Math.sin(this.t * 4 + i) * 0.1 + (air ? 0.4 : 0))); K.elbows[i].rotation.set(-0.2, 0, 0); }
      K.inner.position.y = w.up - low * 0.17; K.torso.rotation.x = 0.16; K.torso.rotation.y = -0.5; K.head.rotation.y = -0.65;
    } else if (w.kind === 'skis') {
      // knees together and bent, poles back; it crouches lower the faster it goes and pushes with the poles when slow
      const low = air ? 0.8 : 0.3 + Math.min(0.5, hs * 0.018), push = !air && hs > 0.4 && hs < w.max * 0.9 ? Math.sin(this.t * 6) : 0;
      poseKid(K, this.t, { emo: hs > 6 || air ? 'laugh' : 'happy' }); K.inner.rotation.y = spin;
      for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; K.legs[i].rotation.set(-low * 0.9, 0, q * 0.05); K.knees[i].rotation.x = low * 1.7; K.arms[i].rotation.set(-0.45 + push * 0.6 + low * 0.3, 0, q * (air ? 0.9 : 0.35)); K.elbows[i].rotation.set(-0.7, 0, 0); }
      K.inner.position.y = w.up - low * 0.18; K.torso.rotation.x = 0.25 + low * 0.5; K.head.rotation.x = -0.2 - low * 0.4;
    } else if (w.kind === 'board' || w.kind === 'hover') {
      // sideways on the board, knees bent, arms out for balance; a push with the back foot now and then
      const push = w.kind === 'board' && !air && hs > 1 && this.roll < w.max * 0.9 ? Math.max(0, Math.sin(this.t * 5)) : 0, low = air ? 0.75 : 0.35 + Math.abs(this.lean) * 0.8;
      poseKid(K, this.t, { emo: hs > 5 || air ? 'laugh' : 'happy' });
      K.inner.rotation.y = 1.25 + (this.trick > 0 && this.trick < 0.6 && w.fast - this.roll < 3 ? (this.trick / 0.6) * Math.PI * 2 : 0);
      for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; K.legs[i].rotation.set(-low * 0.8, 0, q * (0.32 + low * 0.2) + (i ? 0 : -push * 0.4)); K.knees[i].rotation.x = low * 1.6; K.arms[i].rotation.set(-0.15, 0, q * (0.95 + Math.sin(this.t * 3 + i) * 0.12 + (air ? 0.5 : 0))); K.elbows[i].rotation.set(-0.2, 0, 0); }
      K.inner.position.y = w.up - low * 0.17 + (w.hover ? hoverBob(this.t) : 0); K.torso.rotation.x = 0.12; K.torso.rotation.y = -0.5; K.head.rotation.y = -0.65;
    } else if (w.kind === 'skates') {
      const ph = this.stride * 0.42, k = Math.min(1, hs / 4);
      poseKid(K, this.t, { emo: hs > 5 || air ? 'laugh' : 'happy' });
      if (this.trick > 0 && this.trick < 0.65) K.inner.rotation.y = (this.trick / 0.65) * Math.PI * 2;
      for (let i = 0; i < 2; i++) { const q = i ? 1 : -1, u = Math.sin(ph + (i ? Math.PI : 0)), out = Math.max(0, u) * k; K.legs[i].rotation.set(-0.25 * k + out * 0.55, 0, q * (0.06 + out * 0.42)); K.knees[i].rotation.x = 0.3 * k + (1 - out) * 0.25 * k; K.arms[i].rotation.set(u * 0.75 * k, 0, q * 0.35); K.elbows[i].rotation.set(-0.5 * k, 0, 0); }
      K.inner.position.y = w.up; K.torso.rotation.x = 0.28 * k; K.inner.rotation.z = Math.sin(ph) * 0.09 * k;
    } else if (w.kind === 'scooter') {
      // standing tall, one foot in front of the other, both hands on the bar
      const low = air ? 0.5 : 0.1 + Math.min(0.2, hs * 0.01);
      poseKid(K, this.t, { emo: hs > 6 || air ? 'laugh' : 'happy' });
      for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; K.legs[i].rotation.set((i ? -0.28 : 0.2) - low * 0.7, 0, q * 0.02); K.knees[i].rotation.x = low * 1.5 + (i ? 0.1 : 0.05); K.arms[i].rotation.set(-1.22, 0, q * 0.1); K.elbows[i].rotation.set(-0.2, 0, 0); }
      K.inner.position.y = w.up - low * 0.12; K.inner.position.z = -0.12; K.torso.rotation.x = 0.1 + low * 0.4;
    } else {
      // on the saddle: legs round the pedals (or on the foot rests), hands on the bar
      const e = w.kind === 'ebike', bike = w.kind === 'bike' || e, ph = e ? 1.2 : this.stride * 0.55; // the e-bike goes by itself: the feet rest
      poseKid(K, this.t, { emo: hs > 6 || air ? 'laugh' : 'happy' });
      for (let i = 0; i < 2; i++) { const q = i ? 1 : -1, c = bike ? Math.cos(ph + (i ? Math.PI : 0)) : 0.2; K.legs[i].rotation.set(bike ? -1.0 - c * 0.42 : -1.25, 0, q * (bike ? 0.1 : w.kind === 'quad' ? 0.5 : w.kind === 'sled' ? 0.4 : 0.3)); K.knees[i].rotation.x = bike ? 1.15 + c * 0.55 : 1.35; K.arms[i].rotation.set(bike ? -1.05 : -1.2, 0, q * 0.12); K.elbows[i].rotation.set(-0.25, 0, 0); }
      K.inner.position.y = w.up; K.inner.position.z = bike ? -0.22 : -0.3; K.torso.rotation.x = 0.32; K.head.rotation.x = -0.22;
    }
  }

  /** Flips and spins turn the whole child, board and all, round the middle of the body; on a rail the arms are out for balance. */
  private poseTricks() {
    const s = this.stunt, g = this.grinding, K = this.kid, M = this.mesh;
    if (g) {
      if (this.sideways) { if (g.side) M.rotation.y += Math.PI / 2; K.inner.position.y -= 0.06; } else K.inner.rotation.y = g.side ? 1.2 : 0;
      for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; K.arms[i].rotation.set(-0.1, 0, q * (1.35 + Math.sin(this.t * 10 + i) * 0.22)); K.elbows[i].rotation.set(-0.1, 0, 0); if (this.wheels!.kind === 'skates') { K.legs[i].rotation.set(i ? -0.75 : 0.45, 0, q * 0.12); K.knees[i].rotation.x = i ? 0.95 : 0.55; } }
    }
    if (!s) return;
    const x = Math.min(1, s.t / s.dur), u = x * x * (3 - 2 * x), tuck = Math.sin(x * Math.PI);
    if (s.kind === 'front' || s.kind === 'back') {
      M.rotation.x = u * Math.PI * 2 * (s.kind === 'front' ? 1 : -1); for (let i = 0; i < 2; i++) { K.legs[i].rotation.x -= tuck * 0.7; K.knees[i].rotation.x += tuck * 0.6; K.arms[i].rotation.set(-0.9 * tuck, 0, (i ? 1 : -1) * (0.9 - tuck * 0.6)); }
    } else if (s.kind === 'spin') { M.rotation.y += u * Math.PI * 2 * s.s; M.rotation.z += tuck * 0.35 * s.s; for (let i = 0; i < 2; i++) K.arms[i].rotation.set(-0.3, 0, (i ? 1 : -1) * (1.2 - tuck * 0.8)); }
    else if (this.sideways) { for (let i = 0; i < 2; i++) { K.legs[i].rotation.x -= tuck * 0.75; K.knees[i].rotation.x += tuck * 0.9; } K.arms[1].rotation.set(-0.5 - tuck * 0.5, 0, 0.1); K.elbows[1].rotation.set(-0.2, 0, 0); K.arms[0].rotation.set(-0.4, 0, -1.2 - tuck * 1.3); K.torso.rotation.x += tuck * 0.55; M.rotation.z += tuck * 0.3; M.rotation.x -= tuck * 0.35; }
    else for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; K.legs[i].rotation.set(-0.1, 0, q * (0.1 + tuck * 0.95)); K.knees[i].rotation.x = 0.1; K.arms[i].rotation.set(0, 0, q * (0.4 + tuck * 1.9)); K.elbows[i].rotation.set(0, 0, 0); }
    const up = new THREE.Vector3(0, 0.85, 0).applyEuler(M.rotation); M.position.x -= up.x; M.position.y += 0.85 - up.y; M.position.z -= up.z;
  }

  /** Where a carried thing sits: between the hands, over the head. Call after sync(). */
  handPoint(out: THREE.Vector3) {
    if (!this.holding) { const p = this.position; return out.set(p.x + Math.sin(this.facing) * 0.5, p.y + 1.4, p.z + Math.cos(this.facing) * 0.5); }
    this.mesh.updateMatrixWorld(true);
    const a = this.kid.elbows[0].localToWorld(new THREE.Vector3(0, -0.29, 0)), b = this.kid.elbows[1].localToWorld(new THREE.Vector3(0, -0.29, 0));
    return out.copy(a).add(b).multiplyScalar(0.5).add(new THREE.Vector3(Math.sin(this.facing) * this.holdR * 0.3, 0, Math.cos(this.facing) * this.holdR * 0.3));
  }
}
