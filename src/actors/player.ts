import * as THREE from 'three';
import type { R } from '../engine/physics';
import type { Actions } from '../engine/input';

const WALK = 4.2; // m/s
const RUN = 8.5;
const JUMP_V = 6.8;
const GRAVITY = -22; // snappier than real gravity, feels better for kids
const ACCEL = 14;
const TURN = 12;
const COYOTE = 0.12; // s of grace to jump after walking off a ledge
const JUMP_BUFFER = 0.15; // s a jump press is remembered before landing

// @ts-ignore preview code is plain JS
import { makeKid, poseKid } from '../world/v2/actors.js';

export class Player {
  mesh: THREE.Group;
  private kid: any;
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
  private squash = 0;
  private stuck = 0;
  private jumpBuf = 0;
  private stride = 0;
  /** sitting on something: where, and which way the child faces */
  seat: { x: number; y: number; z: number; facing: number; spin?: number; legsOut?: boolean } | null = null;
  /** carrying something in both hands */
  holding = false;
  /** where to put the child back if they ever fall out of the world */
  home = new THREE.Vector3(0, 3, 16);

  constructor(private RAPIER: R, private world: InstanceType<R['World']>, scene: THREE.Scene, start: THREE.Vector3) {
    this.kid = makeKid({ shirt: 0x2f9bff, pants: 0x39457f, hair: 0x5a3a22, pack: 0xffc928 });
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
    this.ctrl.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
    this.ctrl.setMinSlopeSlideAngle((35 * Math.PI) / 180);
    this.ctrl.setApplyImpulsesToDynamicBodies(true);
    (this.ctrl as any).setCharacterMass?.(45); // heavy enough to knock a bin over
  }

  get position() {
    const t = this.body.translation();
    return new THREE.Vector3(t.x, t.y - 0.75, t.z);
  }

  /** Move the child somewhere at once (through a door, out of a car). */
  teleport(x: number, y: number, z: number, facing?: number) {
    this.body.setTranslation({ x, y: y + 0.75, z }, true);
    this.body.setNextKinematicTranslation({ x, y: y + 0.75, z });
    this.vel.set(0, 0, 0); this.push.set(0, 0, 0);
    if (facing !== undefined) this.facing = facing;
  }

  /** Solid or not (the child is not solid while sitting in a car). */
  setSolid(on: boolean) { this.collider.setEnabled(on); }

  /** Launch upward, as off a bed or a trampoline. */
  bounce(v: number) { this.vel.y = v; this.grounded = false; this.squash = Math.max(this.squash, 0.9); this.airTime = COYOTE; }

  /** A shove from bumping into something. */
  knock(x: number, z: number) { this.push.x += x; this.push.z += z; this.squash = Math.max(this.squash, 0.6); }

  update(dt: number, a: Actions, camYaw: number) {
    if (this.seat) {
      // sitting still; spinning chairs turn slowly
      const st = this.seat;
      if (st.spin) st.facing += st.spin * dt;
      this.body.setNextKinematicTranslation({ x: st.x, y: st.y + 0.75, z: st.z });
      this.vel.set(0, 0, 0); this.facing = st.facing; this.grounded = true; this.landed = 0;
      return;
    }
    const feet = this.position.y;
    this.wade = this.waterY == null ? 0 : Math.max(0, Math.min(1.2, this.waterY - feet));
    // movement relative to the camera
    const fwd = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = right.multiplyScalar(a.moveX).add(fwd.multiplyScalar(a.moveY));
    const amount = Math.min(1, wish.length());
    const slow = 1 - Math.min(0.55, this.wade * 0.7); // water drags at your legs
    const speed = (a.run ? RUN : WALK) * amount * slow;
    if (amount > 0.01) wish.normalize();
    const target = wish.multiplyScalar(speed);
    const k = 1 - Math.exp(-ACCEL * dt);
    this.vel.x += (target.x - this.vel.x) * k;
    this.vel.z += (target.z - this.vel.z) * k;

    // jumping with coyote time and a press buffer
    this.jumpBuf = a.jump ? JUMP_BUFFER : Math.max(0, this.jumpBuf - dt);
    this.airTime = this.grounded ? 0 : this.airTime + dt;
    if (this.jumpBuf > 0 && this.airTime < COYOTE) {
      // in deep water the jump is a big scramble, so the child can always climb out
      this.vel.y = this.wade > 0.4 ? 10 : JUMP_V; this.jumpBuf = 0; this.airTime = COYOTE; this.grounded = false;
    }
    this.vel.y += GRAVITY * dt;

    // shoves decay quickly
    this.push.multiplyScalar(Math.exp(-8 * dt));
    const desired = { x: (this.vel.x + this.push.x) * dt, y: this.vel.y * dt, z: (this.vel.z + this.push.z) * dt };
    const fallSpeed = -this.vel.y;
    const wasGrounded = this.grounded;
    this.ctrl.computeColliderMovement(this.collider, desired);
    const mv = this.ctrl.computedMovement();
    const t = this.body.translation();
    this.body.setNextKinematicTranslation({ x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z });
    this.grounded = this.ctrl.computedGrounded();
    this.landed = !wasGrounded && this.grounded && fallSpeed > 2 ? fallSpeed : 0;
    if (this.landed) this.squash = Math.max(this.squash, Math.min(1, this.landed / 12));
    if (this.grounded && this.vel.y < 0) this.vel.y = -1;
    if (!this.grounded && mv.y > desired.y + 1e-4 && this.vel.y > 0) this.vel.y = 0; // bonked a ceiling

    // pushing into a river bank while wading: hop up and out
    if (this.wade > 0.4 && amount > 0.5 && this.grounded) {
      const wanted2 = desired.x * desired.x + desired.z * desired.z;
      const progress = wanted2 > 1e-8 ? (mv.x * desired.x + mv.z * desired.z) / wanted2 : 1;
      this.stuck = progress < 0.6 ? this.stuck + dt : 0;
      if (this.stuck > 0.15) { this.vel.y = (this.waterY ?? 0) < 0 ? 12.5 : 8; this.grounded = false; this.stuck = 0; } // river banks are tall
    }
    // safety net: never fall out of the world
    if (t.y < -30) { this.body.setNextKinematicTranslation({ x: this.home.x, y: this.home.y, z: this.home.z }); this.vel.set(0, 0, 0); }

    // turn to face movement
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (hs > 0.3) {
      const want = Math.atan2(this.vel.x, this.vel.z);
      let d = want - this.facing;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * (1 - Math.exp(-TURN * dt));
    }
  }

  /** Copy physics state to the mesh and pose the kid rig from the video. */
  sync(dt: number) {
    this.t += dt;
    this.mesh.position.copy(this.position);
    // squash on landing and bumps, springing back
    this.squash = Math.max(0, this.squash - dt * 4);
    const sq = Math.sin(Math.min(1, this.squash) * Math.PI * 0.5) * 0.18;
    this.mesh.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
    this.mesh.rotation.y = this.facing;
    const hs = Math.hypot(this.vel.x, this.vel.z);
    const run = Math.min(1, Math.max(0, (hs - 4.5) / 3));
    const walk = Math.min(1, hs / 3) * (1 - run);
    this.stride += dt * hs * (run > 0.5 ? 1.55 : 2.3);
    const hop = this.grounded ? 0 : Math.min(0.2, 0.05 + Math.abs(this.vel.y) * 0.02);
    if (this.seat) {
      poseKid(this.kid, this.t, { emo: 'happy' });
      // sit: thighs forward, shins down, hips on the seat
      const knee = this.seat.legsOut ? 0.25 : 1.45; // in a car the legs stretch out under the dashboard
      for (let i = 0; i < 2; i++) { this.kid.legs[i].rotation.x = -1.45; this.kid.knees[i].rotation.x = knee; }
      this.kid.inner.position.y = 0;
      this.mesh.position.y = this.seat.y - 0.82;
      return;
    }
    poseKid(this.kid, this.t, { walk, run, phase: this.stride, hop, emo: hs > 0.5 || this.holding ? 'happy' : 'neutral' });
    if (this.holding) {
      // both arms forward and up, carrying
      for (let i = 0; i < 2; i++) { this.kid.arms[i].rotation.x = -1.25; this.kid.arms[i].rotation.z = (i ? 1 : -1) * 0.12; this.kid.elbows[i].rotation.x = -0.5; }
    }
  }

  /** Where a carried thing sits: in front of the chest. */
  handPoint(out: THREE.Vector3) {
    const p = this.position;
    return out.set(p.x + Math.sin(this.facing) * 0.55, p.y + 1.25, p.z + Math.cos(this.facing) * 0.55);
  }
}
