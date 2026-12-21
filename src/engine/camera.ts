import * as THREE from 'three';

/**
 * Follow camera. The child never controls it: it trails behind the player,
 * swings slowly behind the direction of travel, and pulls in when a wall is in the way.
 */
export class FollowCam {
  yaw = 0;
  private pos = new THREE.Vector3();
  private look = new THREE.Vector3();
  private dist = 7;
  /** Returns the distance to the first solid thing along a ray, or null. */
  probe: ((from: THREE.Vector3, dir: THREE.Vector3, len: number) => number | null) | null = null;

  constructor(public camera: THREE.PerspectiveCamera, start: THREE.Vector3) {
    this.pos.set(start.x, start.y + 3.5, start.z + 7);
    this.look.copy(start);
  }

  update(dt: number, target: THREE.Vector3, facing: number, speed: number) {
    // swing behind the player only while moving, faster when running
    if (speed > 0.5) {
      let d = facing + Math.PI - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      // ignore near-reverse so walking toward the camera doesn't spin it
      // strafing sideways doesn't swing the camera, so the child doesn't circle
      const along = Math.abs(Math.cos(d));
      const rate = Math.abs(d) > 2.6 ? 0 : 1.6 * Math.min(1, speed / 6) * along * along;
      this.yaw += d * (1 - Math.exp(-rate * dt));
    }
    const wantDist = 6.5 + Math.min(2, speed * 0.2);
    const head = target.clone().add(new THREE.Vector3(0, 1.4, 0));
    const back = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const dir = back.clone().multiplyScalar(wantDist).add(new THREE.Vector3(0, 2.4, 0));
    const len = dir.length();
    dir.normalize();

    // pull in if something blocks the view
    let d = len;
    const hit = this.probe?.(head, dir, len);
    if (hit != null) d = Math.max(1.2, hit - 0.4);
    this.dist += (d - this.dist) * (1 - Math.exp(-(d < this.dist ? 20 : 3) * dt));
    const wantPos = head.clone().addScaledVector(dir, this.dist);
    this.pos.lerp(wantPos, 1 - Math.exp(-8 * dt));
    this.look.lerp(head, 1 - Math.exp(-12 * dt));
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);
  }
}
