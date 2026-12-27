import * as THREE from 'three';
import { shake } from '../audio/sfx';

/**
 * Follow camera. It trails behind the player and swings slowly behind the direction
 * of travel. The mouse (drag to turn, wheel to zoom) or the pad's right stick and
 * shoulder buttons can turn it around and zoom; after a little while of walking it
 * eases back behind the child. Outdoors it pulls in when a wall is in the way;
 * indoors it looks down into the room like a doll's house.
 */
export class FollowCam {
  yaw = 0;
  /** height angle, radians above the horizon */
  pitch = 0.36;
  /** 1 = normal distance; smaller is closer */
  zoom = 1;
  indoor = false;
  /** a long hall: look further ahead */
  low = false;
  /** keep the camera this close (inside the train car), or null */
  cap: number | null = null;
  private pos = new THREE.Vector3();
  private look = new THREE.Vector3();
  private dist = 7;
  manualT = 0; // seconds since the camera was turned by hand
  private shakeT = 0; private shakeA = 0;
  /** A short wobble (a pie hit, a big zap). */
  kick(amount = 0.15, secs = 0.35) { shake(amount); this.shakeA = Math.max(this.shakeA, amount); this.shakeT = Math.max(this.shakeT, secs); }
  /** Returns the distance to the first solid thing along a ray, or null. */
  probe: ((from: THREE.Vector3, dir: THREE.Vector3, len: number) => number | null) | null = null;

  constructor(public camera: THREE.PerspectiveCamera, start: THREE.Vector3) {
    this.pos.set(start.x, start.y + 3.5, start.z + 7);
    this.look.copy(start);
  }

  private limits() { return this.indoor ? { p0: this.low ? 0.34 : 0.6, p1: 1.3, z0: 0.45, z1: 1.6 } : { p0: 0.05, p1: 1.45, z0: 0.3, z1: 40 }; }

  /** Turn and zoom by hand: dx, dy in radians, zoomSteps > 0 zooms out. */
  turn(dx: number, dy: number, zoomSteps: number) {
    if (!dx && !dy && !zoomSteps) return;
    const L = this.limits();
    this.yaw -= dx;
    if (this.indoor) this.yaw = Math.max(-1.0, Math.min(1.0, this.yaw)); // keep looking in over the low front wall
    this.pitch = Math.max(L.p0, Math.min(L.p1, this.pitch + dy));
    this.zoom = Math.max(L.z0, Math.min(L.z1, this.zoom * Math.pow(this.zoom > 2.5 ? 1.2 : 1.12, zoomSteps)));
    if (dx || dy) this.manualT = 0;
  }

  /** Switch between the street camera and the room camera. */
  setIndoor(on: boolean) {
    this.indoor = on; if (!on) this.low = false;
    this.pitch = on ? (this.low ? 0.48 : 0.8) : 0.36;
    this.zoom = 1;
  }

  /** Jump straight to a spot behind the target (after a door or getting out of a car). */
  snap(target: THREE.Vector3, yaw: number) {
    this.yaw = yaw; this.manualT = 0; this.side = this.sideTo = 0;
    const { pos, head } = this.want(target, 0);
    this.dist = pos.distanceTo(head);
    this.pos.copy(pos); this.look.copy(head);
    this.camera.position.copy(this.pos); this.camera.lookAt(this.look);
  }

  private want(target: THREE.Vector3, far: number) {
    const base = this.indoor ? 10.5 : 7.0 + far;
    const head = target.clone().add(new THREE.Vector3(0, this.indoor ? 0.9 : 1.4, 0));
    // zoomed far out the camera rises over the world and looks down on it
    const pitch = this.zoom > 3 ? Math.max(this.pitch, Math.min(1.4, 0.4 + (this.zoom - 3) * 0.035)) : this.pitch;
    const d = base * this.zoom, cp = Math.cos(pitch);
    const dir = new THREE.Vector3(Math.sin(this.yaw + this.side) * cp, Math.sin(pitch), Math.cos(this.yaw + this.side) * cp);
    return { head, dir, len: d, pos: head.clone().addScaledVector(dir, d) };
  }

  /** turbo on, 0 or 1: the view widens so it feels fast */
  rush = 0; private rushed = 0;
  private fov0 = 0; private rq = new THREE.Quaternion(); private rideOn = false;
  private static TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  /** On the roller coaster: right behind the car, turning over with it, the view stretching with speed. `rail`: a spot on the track so far behind, so that the camera never cuts a corner through the cars. */
  ride(dt: number, p: THREE.Vector3, q: THREE.Quaternion, fast: number, rail?: (back: number) => THREE.Vector3, tip = -0.2, turn = 0) {
    const c = this.camera, want = q.clone().multiply(FollowCam.TURN);
    if (!this.rideOn) { this.rideOn = true; this.rq.copy(c.quaternion); this.fov0 = c.fov; }
    this.rq.slerp(want, 1 - Math.exp(-7 * dt));
    const back = 6.2 * Math.max(0.6, Math.min(2.5, this.zoom)), at = rail?.(back) ?? p.clone().add(new THREE.Vector3(0, 0.42 * back, back).applyQuaternion(this.rq));
    const j = fast * fast * 0.05, t = performance.now() / 1000;
    this.pos.lerp(at, 1 - Math.exp(-(this.pos.distanceTo(at) > 14 ? 4 : 30) * dt)); c.position.copy(this.pos).add(new THREE.Vector3(Math.sin(t * 43) * j, Math.sin(t * 57) * j, 0)); c.quaternion.copy(this.rq); if (turn) c.rotateY(turn); c.rotateX(tip);
    c.fov += (this.fov0 + fast * 20 - c.fov) * Math.min(1, dt * 3); c.updateProjectionMatrix();
    const e = new THREE.Vector3(0, 0, 1).applyQuaternion(want); if (Math.hypot(e.x, e.z) > 0.3) this.yaw = Math.atan2(e.x, e.z); this.look.copy(p); this.dist = back;
  }

  /** A film shot (the rocket launch): the camera stands exactly there; `update` takes over again afterwards. */
  film(v: { eye: THREE.Vector3; at: THREE.Vector3; fov?: number; shake?: number; up?: THREE.Vector3 }) {
    const c = this.camera, t = performance.now() / 1000, a = v.shake ?? 0; if (!this.rideOn) { this.rideOn = true; this.fov0 = c.fov; }
    c.position.copy(v.eye).add(new THREE.Vector3(Math.sin(t * 61) * a, Math.sin(t * 47 + 1) * a, Math.sin(t * 39 + 2) * a)); if (v.up) c.up.copy(v.up); c.lookAt(v.at); c.up.set(0, 1, 0); if (a) c.rotateZ(Math.sin(t * 53) * a * 0.1);
    const f = v.fov ?? this.fov0; if (Math.abs(c.fov - f) > 0.01) { c.fov = f; c.updateProjectionMatrix(); } this.pos.copy(c.position); this.look.copy(v.at);
  }

  private climbPitch: number | null = null;
  /** In a narrow alley there is no room behind a climbing child: the camera looks along the wall from the side then. Only the picture turns; `yaw` (where forward is) stays. */
  private side = 0; private sideTo = 0; private sideT = 0;
  private aside(dt: number, on: boolean, target: THREE.Vector3) {
    this.sideT -= dt;
    if (!on) this.sideTo = 0;
    else if (this.sideT <= 0 && this.probe) {
      this.sideT = 0.25; const head = target.clone().add(new THREE.Vector3(0, 1.4, 0)), cp = Math.cos(this.pitch); let best = -1e9, to = 0;
      for (const o of [0, 0.7, -0.7, 1.05, -1.05, 1.35, -1.35]) { const a = this.yaw + o, h = this.probe(head, new THREE.Vector3(Math.sin(a) * cp, Math.sin(this.pitch), Math.cos(a) * cp), 8), s = Math.min(8, h ?? 8) - Math.abs(o) * 1.6 + (o === this.sideTo ? 1 : 0); if (s > best) { best = s; to = o; } }
      this.sideTo = to;
    }
    this.side += (this.sideTo - this.side) * (1 - Math.exp(-4 * dt)); if (Math.abs(this.side) < 1e-3) this.side = 0;
  }
  /** On a wall the camera sinks low so the child sees where they are going, and comes back up after. */
  climb(dt: number, on: boolean, target?: THREE.Vector3) {
    if (target) this.aside(dt, on, target);
    if (on && this.climbPitch == null) { this.climbPitch = this.pitch; this.manualT = Math.max(this.manualT, 2.6); }
    if (on && this.manualT > 2.5) this.pitch += (0.1 - this.pitch) * (1 - Math.exp(-2.5 * dt));
    if (!on && this.climbPitch != null) { this.pitch += (this.climbPitch - this.pitch) * (1 - Math.exp(-3 * dt)); if (Math.abs(this.climbPitch - this.pitch) < 0.01 || this.manualT < 0.1) this.climbPitch = null; }
  }

  update(dt: number, target: THREE.Vector3, facing: number, speed: number, far = 0, chase = false) {
    this.manualT += dt;
    if (this.rideOn) { this.rideOn = false; this.camera.fov = this.fov0; this.camera.updateProjectionMatrix(); }
    if (this.rush || this.rushed > 0.002) { const b = this.camera.fov - this.rushed * 14; this.rushed += (this.rush - this.rushed) * Math.min(1, dt * 3); if (!this.rush && this.rushed < 0.003) this.rushed = 0; this.camera.fov = b + this.rushed * 14; this.camera.updateProjectionMatrix(); }
    // swing behind the player only while moving, and not right after a hand turn
    if ((speed > 0.5 || chase) && !this.indoor && this.manualT > 2.5) {
      let d = facing + Math.PI - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      // ignore near-reverse so walking toward the camera doesn't spin it;
      // strafing sideways doesn't swing the camera, so the child doesn't circle
      const along = Math.abs(Math.cos(d));
      const back = Math.min(1, (this.manualT - 2.5) / 2);
      const rate = chase ? 4.0 * back : Math.abs(d) > 2.6 ? 0 : 1.6 * Math.min(1, speed / 6) * along * along * back;
      this.yaw += d * (1 - Math.exp(-rate * dt));
    }
    const { head, dir, len } = this.want(target, far + Math.min(2, speed * 0.2));
    // pull in if something blocks the view (not indoors: the camera looks over the walls)
    let d = this.cap != null ? Math.min(len, this.cap) : len;
    const hit = this.indoor ? null : this.probe?.(head, dir, len);
    if (hit != null) d = Math.min(d, Math.max(1.2, hit - 0.4));
    this.dist += (d - this.dist) * (1 - Math.exp(-(d < this.dist ? 20 : 4) * dt));
    const wantPos = head.clone().addScaledVector(dir, this.dist);
    this.pos.lerp(wantPos, 1 - Math.exp(-10 * dt));
    this.look.lerp(head, 1 - Math.exp(-12 * dt));
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const a = this.shakeA * Math.max(0, Math.min(1, this.shakeT / 0.35)), t = performance.now() / 1000;
      this.camera.position.x += Math.sin(t * 61) * a; this.camera.position.y += Math.sin(t * 47 + 1) * a * 0.7;
      this.camera.rotateZ(Math.sin(t * 53) * a * 0.12);
      if (this.shakeT <= 0) this.shakeA = 0;
    }
  }
}
