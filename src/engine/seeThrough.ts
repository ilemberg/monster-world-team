// Nothing gets between the camera and the child: trees, lamps and train pillars that would
// block the view fade out (or step aside, for instanced trees) while they are in the way.
import * as THREE from 'three';

type Faded = { mesh: THREE.Mesh; orig: THREE.Material; mat: THREE.Material & { opacity: number }; o: number; seen: number };
/** one tall thing (a tree, a pillar): an upright cylinder the camera's view may run into */
type Tall = { im: THREE.InstancedMesh; id: number; x: number; z: number; y0: number; y1: number; r: number };
const CELL = 12;
type Hidden = { mesh: THREE.InstancedMesh; id: number; m: THREE.Matrix4; seen: number };

export class SeeThrough {
  private cands: THREE.Object3D[] = [];
  private cells = new Map<string, Tall[]>();
  private look = 0;
  private faded = new Map<THREE.Mesh, Faded>();
  private hidden = new Map<string, Hidden>();
  private ray = new THREE.Raycaster();
  private t = 0;
  private sz = new THREE.Vector3();
  private zero = new THREE.Matrix4().makeScale(0, 0, 0);
  private hits: THREE.Intersection[] = [];
  /** the same tall things and the knee-high ones (benches, hydrants), by where they stand, for cars to bend */
  private stands = new Map<string, Tall[]>();
  private bent = new Map<string, { t: Tall; m: THREE.Matrix4; ax: THREE.Vector3; k: number }>();

  /** roots: groups whose meshes may fade (the train line); plus every tall instanced thing in the scene */
  constructor(scene: THREE.Scene, roots: THREE.Object3D[]) {
    const box = new THREE.Box3();
    scene.traverse((o) => {
      const im = o as THREE.InstancedMesh;
      if (!im.isInstancedMesh || !im.visible || im.userData.noHide || im.count > 8000 || im.parent?.parent?.name === 'facades') return;
      const g = im.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox!);
      if (box.max.y - box.min.y < 0.5) return; // flowers, ferns, little things stay
      const small = box.max.y - box.min.y < 1.6 || box.max.y < 1.6;
      im.updateWorldMatrix(true, false);
      const m = new THREE.Matrix4(), b = new THREE.Box3();
      for (let id = 0; id < im.count; id++) {
        im.getMatrixAt(id, m); m.premultiply(im.matrixWorld); const x = m.elements[12], z = m.elements[14]; if (b.copy(box).applyMatrix4(m).getSize(this.sz).y < 0.5 || this.sz.x > 7) continue;
        const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL), t: Tall = { im, id, x, z, y0: Math.min(b.min.y, m.elements[13]), y1: b.max.y, r: 0 }, c = this.stands.get(k); if (c) c.push(t); else this.stands.set(k, [t]);
      }
      if (small) return;
      for (let id = 0; id < im.count; id++) {
        im.getMatrixAt(id, m); m.premultiply(im.matrixWorld); b.copy(box).applyMatrix4(m);
        const r = Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * 0.36; if (!(r > 0)) continue;
        const list: Tall[] = [{ im, id, x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, y0: b.min.y, y1: b.max.y, r }];
        // a lamp's arm reaches out to one side: its pole stands where the lamp was placed
        const ox = m.elements[12], oz = m.elements[14]; if (Math.hypot(ox - list[0].x, oz - list[0].z) > r && ox > b.min.x && ox < b.max.x && oz > b.min.z && oz < b.max.z) list.push({ ...list[0], x: ox, z: oz, r: 0.4 });
        for (const t of list) for (let i = Math.floor((t.x - t.r) / CELL); i <= Math.floor((t.x + t.r) / CELL); i++) for (let j = Math.floor((t.z - t.r) / CELL); j <= Math.floor((t.z + t.r) / CELL); j++) { const k = i + ',' + j, c = this.cells.get(k); if (c) c.push(t); else this.cells.set(k, [t]); }
      }
    });
    for (const r of roots) r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as any).isInstancedMesh) this.cands.push(m); });
  }

  /** Trees and such along the line from the camera to the child step aside. */
  private tall(cam: THREE.Vector3, head: THREE.Vector3, d: number) {
    const n = Math.min(40, Math.ceil(d / 4)), done = new Set<Tall>();
    for (let k = 0; k <= n; k++) {
      const u = (k / n) * Math.max(0, 1 - 1.2 / d), x = cam.x + (head.x - cam.x) * u, z = cam.z + (head.z - cam.z) * u;
      for (const t of this.cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) ?? []) {
        if (done.has(t)) continue; done.add(t);
        // closest point of the view line to the trunk, seen from above
        const dx = head.x - cam.x, dz = head.z - cam.z, l2 = dx * dx + dz * dz || 1, v = Math.max(0, Math.min(1 - 1.2 / d, ((t.x - cam.x) * dx + (t.z - cam.z) * dz) / l2));
        const y = cam.y + (head.y - cam.y) * v;
        if (Math.hypot(cam.x + dx * v - t.x, cam.z + dz * v - t.z) > t.r || y < t.y0 || y > t.y1) continue;
        const key = t.im.id + ':' + t.id, was = this.hidden.get(key);
        if (was) { was.seen = this.t; continue; }
        const m = new THREE.Matrix4(); t.im.getMatrixAt(t.id, m);
        this.hidden.set(key, { mesh: t.im, id: t.id, m, seen: this.t });
        t.im.setMatrixAt(t.id, this.zero); t.im.instanceMatrix.needsUpdate = true;
      }
    }
  }

  /** Take away the trees standing in the way of a track through `pts`; returns where they stood. */
  clear(pts: THREE.Vector3[], r: number) {
    const gone: THREE.Vector3[] = [];
    for (const p of pts) for (let i = Math.floor((p.x - r) / CELL); i <= Math.floor((p.x + r) / CELL); i++) for (let j = Math.floor((p.z - r) / CELL); j <= Math.floor((p.z + r) / CELL); j++) for (const map of [this.stands, this.cells]) {
      const k = i + ',' + j, l = map.get(k); if (!l) continue;
      map.set(k, l.filter((t) => { if (t.y1 < p.y - 2.5 || t.y0 > p.y + 4 || Math.hypot(t.x - p.x, t.z - p.z) > r + t.r) return true; t.im.setMatrixAt(t.id, this.zero); t.im.instanceMatrix.needsUpdate = true; gone.push(new THREE.Vector3(t.x, t.y0, t.z)); return false; }));
    }
    // the trunk goes with its crown
    for (const q of gone.slice()) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const map of [this.stands, this.cells]) for (const t of map.get(Math.floor(q.x / CELL) + i + ',' + (Math.floor(q.z / CELL) + j)) ?? []) if (Math.hypot(t.x - q.x, t.z - q.z) < 2.2) { t.im.setMatrixAt(t.id, this.zero); t.im.instanceMatrix.needsUpdate = true; gone.push(new THREE.Vector3(t.x, t.y0, t.z)); }
    return gone;
  }

  /** A car drives through here: lamps, trees, benches and posts bend away from it like rubber, then wobble back. */
  push(p: THREE.Vector3, dx: number, dz: number) {
    const i0 = Math.floor(p.x / CELL), j0 = Math.floor(p.z / CELL);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const t of this.stands.get(i + ',' + j) ?? []) {
      if ((t.x - p.x) ** 2 + (t.z - p.z) ** 2 > 5.3 || Math.abs(t.y0 - p.y) > 2.5) continue;
      const key = t.im.id + ':' + t.id, was = this.bent.get(key);
      if (was) { if (was.k > 0.35) { was.k = 0.12; } continue; }
      const m = new THREE.Matrix4(), hd = this.hidden.get(key); if (hd) m.copy(hd.m); else t.im.getMatrixAt(t.id, m);
      this.bent.set(key, { t, m, ax: new THREE.Vector3(dz, 0, -dx).normalize(), k: 0 });
    }
  }
  private bend(dt: number) {
    const a = this.mA, b = this.mB;
    for (const [key, s] of this.bent) {
      s.k += dt; const t = s.t, done = s.k > 2.6;
      if (done) { a.copy(s.m); this.bent.delete(key); }
      else {
        const ang = Math.min(1, s.k * 9) * 1.25 * Math.exp(-s.k * 2.1) * Math.cos(Math.max(0, s.k - 0.15) * 8);
        a.makeTranslation(t.x, t.y0, t.z).multiply(b.makeRotationAxis(s.ax, ang)).multiply(b.makeTranslation(-t.x, -t.y0, -t.z));
        a.multiply(t.im.matrixWorld).multiply(s.m).premultiply(b.copy(t.im.matrixWorld).invert());
      }
      const hd = this.hidden.get(key);
      if (hd) hd.m.copy(a); else { t.im.setMatrixAt(t.id, a); t.im.instanceMatrix.needsUpdate = true; }
    }
  }
  private mA = new THREE.Matrix4(); private mB = new THREE.Matrix4();

  /** Each frame after the camera moved. head: the point the camera looks at (the child or the car). */
  update(dt: number, head: THREE.Vector3, cam: THREE.Vector3, on: boolean) {
    this.t += dt; this.look -= dt;
    if (this.bent.size) this.bend(dt);
    if (on && this.look <= 0) {
      this.look = 0.12; // eight looks a second is plenty
      const dir = head.clone().sub(cam), d = dir.length();
      if (d > 1.5) {
        this.tall(cam, head, d);
        this.ray.set(cam, dir.divideScalar(d)); this.ray.near = 0; this.ray.far = d - 1.2;
        this.hits.length = 0;
        this.ray.intersectObjects(this.cands, false, this.hits);
        for (const h of this.hits) {
          const o = h.object as THREE.Mesh;
          {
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
