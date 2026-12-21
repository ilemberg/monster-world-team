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
  private jumpBuf = 0;
  private stride = 0;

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
  }

  get position() {
    const t = this.body.translation();
    return new THREE.Vector3(t.x, t.y - 0.75, t.z);
  }

  update(dt: number, a: Actions, camYaw: number) {
    // movement relative to the camera
    const fwd = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = right.multiplyScalar(a.moveX).add(fwd.multiplyScalar(a.moveY));
    const amount = Math.min(1, wish.length());
    const speed = (a.run ? RUN : WALK) * amount;
    if (amount > 0.01) wish.normalize();
    const target = wish.multiplyScalar(speed);
    const k = 1 - Math.exp(-ACCEL * dt);
    this.vel.x += (target.x - this.vel.x) * k;
    this.vel.z += (target.z - this.vel.z) * k;

    // jumping with coyote time and a press buffer
    this.jumpBuf = a.jump ? JUMP_BUFFER : Math.max(0, this.jumpBuf - dt);
    this.airTime = this.grounded ? 0 : this.airTime + dt;
    if (this.jumpBuf > 0 && this.airTime < COYOTE) {
      this.vel.y = JUMP_V; this.jumpBuf = 0; this.airTime = COYOTE; this.grounded = false;
    }
    this.vel.y += GRAVITY * dt;

    const desired = { x: this.vel.x * dt, y: this.vel.y * dt, z: this.vel.z * dt };
    this.ctrl.computeColliderMovement(this.collider, desired);
    const mv = this.ctrl.computedMovement();
    const t = this.body.translation();
    this.body.setNextKinematicTranslation({ x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z });
    this.grounded = this.ctrl.computedGrounded();
    if (this.grounded && this.vel.y < 0) this.vel.y = -1;
    if (!this.grounded && mv.y > desired.y + 1e-4 && this.vel.y > 0) this.vel.y = 0; // bonked a ceiling

    // safety net: never fall out of the world
    if (t.y < -30) { this.body.setNextKinematicTranslation({ x: 0, y: 3, z: 12 }); this.vel.set(0, 0, 0); }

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
    this.mesh.rotation.y = this.facing;
    const hs = Math.hypot(this.vel.x, this.vel.z);
    const run = Math.min(1, Math.max(0, (hs - 4.5) / 3));
    const walk = Math.min(1, hs / 3) * (1 - run);
    this.stride += dt * hs * (run > 0.5 ? 1.55 : 2.3);
    const hop = this.grounded ? 0 : Math.min(0.2, 0.05 + Math.abs(this.vel.y) * 0.02);
    poseKid(this.kid, this.t, { walk, run, phase: this.stride, hop, emo: hs > 0.5 ? 'happy' : 'neutral' });
  }
}
