// Nothing gets between the camera and the child: trees, lamps and train pillars that would
// block the view fade out (or step aside, for instanced trees) while they are in the way.
import * as THREE from 'three';

type Faded = { mesh: THREE.Mesh; orig: THREE.Material; mat: THREE.Material & { opacity: number }; o: number; seen: number };
type Hidden = { mesh: THREE.InstancedMesh; id: number; m: THREE.Matrix4; seen: number };

export class SeeThrough {
  private cands: THREE.Object3D[] = [];
  private faded = new Map<THREE.Mesh, Faded>();
  private hidden = new Map<string, Hidden>();
  private ray = new THREE.Raycaster();
  private t = 0;
  private zero = new THREE.Matrix4().makeScale(0, 0, 0);
  private hits: THREE.Intersection[] = [];

  /** roots: groups whose meshes may fade (the train line); plus every tall instanced thing in the scene */
  constructor(scene: THREE.Scene, roots: THREE.Object3D[]) {
    const box = new THREE.Box3();
    scene.traverse((o) => {
      const im = o as THREE.InstancedMesh;
      if (!im.isInstancedMesh || !im.visible || im.count > 8000) return;
      const g = im.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox!);
      if (box.max.y - box.min.y < 1.6 || box.max.y < 1.6) return; // flowers, ferns, little things stay
      if (!im.boundingSphere) im.computeBoundingSphere();
      this.cands.push(im);
    });
    for (const r of roots) r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as any).isInstancedMesh) this.cands.push(m); });
  }

  /** Each frame after the camera moved. head: the point the camera looks at (the child or the car). */
  update(dt: number, head: THREE.Vector3, cam: THREE.Vector3, on: boolean) {
    this.t += dt;
    if (on) {
      const dir = head.clone().sub(cam), d = dir.length();
      if (d > 1.5) {
        this.ray.set(cam, dir.divideScalar(d)); this.ray.near = 0; this.ray.far = d - 1.2;
        this.hits.length = 0;
        this.ray.intersectObjects(this.cands, false, this.hits);
        for (const h of this.hits) {
          const o = h.object as THREE.Mesh;
          if ((o as any).isInstancedMesh && h.instanceId != null) {
            const im = o as unknown as THREE.InstancedMesh, key = im.uuid + ':' + h.instanceId;
            const was = this.hidden.get(key);
            if (was) { was.seen = this.t; continue; }
            const m = new THREE.Matrix4(); im.getMatrixAt(h.instanceId, m);
            this.hidden.set(key, { mesh: im, id: h.instanceId, m, seen: this.t });
            im.setMatrixAt(h.instanceId, this.zero); im.instanceMatrix.needsUpdate = true;
          } else {
            let f = this.faded.get(o);
            if (!f) {
              const orig = o.material as THREE.Material, mat = orig.clone() as THREE.Material & { opacity: number };
              mat.transparent = true; mat.depthWrite = false;
              f = { mesh: o, orig, mat, o: 1, seen: this.t }; o.material = mat; this.faded.set(o, f);
            }
            f.seen = this.t;
          }
        }
      }
    }
    // things no longer in the way come back
    for (const [k, hd] of this.hidden) if (this.t - hd.seen > 0.5 || !on) { hd.mesh.setMatrixAt(hd.id, hd.m); hd.mesh.instanceMatrix.needsUpdate = true; this.hidden.delete(k); }
    for (const [m, f] of this.faded) {
      const want = this.t - f.seen < 0.3 && on ? 0.22 : 1;
      f.o += (want - f.o) * Math.min(1, dt * 8); f.mat.opacity = f.o;
      if (want === 1 && f.o > 0.97) { m.material = f.orig; f.mat.dispose(); this.faded.delete(m); }
    }
  }
}
