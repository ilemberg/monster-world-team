// Builds a small place (a cabin, a stall, a court) out of simple shapes and turns them into
// one single mesh with painted-on colours, so the whole place costs one draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface Put { rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }

export class Kit {
  private parts: THREE.BufferGeometry[] = [];
  /** `beads`: every ball gets few sides (for hundreds of light bulbs) */
  constructor(private beads = false) {}
  /** everything added from now on sits at this spot, turned by `ry` */
  at = new THREE.Matrix4();
  origin(x: number, y: number, z: number, ry = 0) { this.at.makeRotationY(ry).setPosition(x, y, z); return this; }
  add(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, o: Put = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new THREE.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    g.applyMatrix4(m.premultiply(this.at));
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
    return this;
  }
  box(w: number, h: number, d: number, color: number, x: number, y: number, z: number, o: Put = {}) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, o); }
  cyl(r0: number, r1: number, h: number, color: number, x: number, y: number, z: number, o: Put = {}, seg = 12) { return this.add(new THREE.CylinderGeometry(r0, r1, h, seg), color, x, y, z, o); }
  ball(r: number, color: number, x: number, y: number, z: number, o: Put = {}) { return this.add(this.beads ? new THREE.IcosahedronGeometry(r, 0) : new THREE.SphereGeometry(r, 14, 10), color, x, y, z, o); }
  cone(r: number, h: number, color: number, x: number, y: number, z: number, o: Put = {}, seg = 12) { return this.add(new THREE.ConeGeometry(r, h, seg), color, x, y, z, o); }
  get empty() { return !this.parts.length; }
  /** Everything so far as one geometry (to share between several meshes). */
  geo() { const g = mergeGeometries(this.parts)!; this.parts.forEach((p) => p.dispose()); this.parts = []; return g; }
  /** One mesh with everything in it. */
  mesh(parent: THREE.Object3D, o: THREE.MeshStandardMaterialParameters = {}) {
    const g = this.geo();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o }));
    m.castShadow = true; m.receiveShadow = true; parent.add(m);
    return m;
  }
}

/** A painted sign. */
export function signTex(text: string, bg: string, fg: string, w = 512, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!;
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  let s = h * 0.62; do { x.font = `700 ${s}px Fredoka, system-ui, sans-serif`; s -= 3; } while (x.measureText(text).width > w * 0.9 && s > 10);
  x.fillText(text, w / 2, h / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
