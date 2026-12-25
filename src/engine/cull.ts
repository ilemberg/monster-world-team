// Keeps the game smooth in a big world: things far from the camera are not drawn, and the tiny
// parts of a monster, animal or car (toes, eye shine, buttons) are only drawn close up.
// Layers do the hiding of parts, so it never fights with code that shows and hides them itself.
import * as THREE from 'three';

const HIDDEN = 9; // a layer no camera looks at
/** tiny things live here: the player's camera sees them, the water's mirror and the shadows leave them out */
export const TINY = 1;
/** small things: seen and shadowed, but left out of the water's mirror */
export const SMALL = 2;
type Part = { o: THREE.Mesh; r: number; layer: number };
type Actor = { g: THREE.Object3D; far: number; parts: Part[]; lod: number; /** one plain shape instead of the body's many parts, from `STAND` metres on */ stand?: { o: THREE.Mesh; body: Set<THREE.Object3D>; on: boolean } };
const STAND = 32;
type Zone = { box: THREE.Box3; far: number; parts: Part[]; on: boolean };

/** still at 0, 0, 0: whoever owns it has not put it anywhere yet (it does so when the child comes near) */
const nowhere = (g: THREE.Object3D) => { if (g.position.x || g.position.y || g.position.z || !g.parent) return false; const e = g.parent.matrixWorld.elements; return !e[12] && !e[13] && !e[14]; };

const s = new THREE.Vector3();
function partsOf(root: THREE.Object3D, maxR = Infinity) {
  const out: Part[] = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    m.getWorldScale(s);
    const e = (m.userData.part ?? m.geometry.boundingSphere!.radius) * Math.cbrt(Math.abs(s.x * s.y * s.z)) || 0;
    if ((m as any).isInstancedMesh ? maxR === Infinity : e < maxR) out.push({ o: m, r: e, layer: Math.round(Math.log2(m.layers.mask)) });
  });
  return out;
}

export class Culler {
  private actors: Actor[] = [];
  private zones: Zone[] = [];
  private k = 0;
  private loose: (Part & { on: boolean })[] = [];

  /** Something that moves about as one: gone beyond `far` metres, simpler from a third of that. */
  actor(g: THREE.Object3D, far = 110, stand?: THREE.Mesh) {
    const body = new Set<THREE.Object3D>(); stand?.parent!.traverse((o) => { body.add(o); }); stand?.layers.set(HIDDEN);
    this.actors.push({ g, far, parts: partsOf(g).filter((p) => p.o !== stand), lod: -1, stand: stand && { o: stand, body, on: false } });
  }
  /** It is gone from the world. */
  drop(g: THREE.Object3D) { this.actors = this.actors.filter((a) => a.g !== g); }
  /** A place (the beach, the airport): its small things are only drawn when the camera is near it. */
  zone(root: THREE.Object3D, box: THREE.Box3, far = 160, maxR = 3) { this.zones.push({ box, far, parts: partsOf(root, maxR), on: true }); }

  /** The things of a place that are drawn many at once and never left out by themselves (trees, birds, lamps). */
  many(root: THREE.Object3D, box: THREE.Box3, far: number) { this.zones.push({ box, far, parts: partsOf(root).filter((p) => (p.o as THREE.InstancedMesh).isInstancedMesh && !p.o.frustumCulled), on: true }); }

  /** One big thing that stands far out, too large for a zone: from `far` metres on it stays out of the water's mirror
   *  (which looks no further than 160 m), and is drawn in a simpler shape when there is one. */
  away(o: THREE.Mesh, box: THREE.Box3, far = 170, simple?: THREE.BufferGeometry) { o.userData.cast = o.castShadow; this.distant.push({ o, box, far, near: o.geometry, simple, layer: o.layers.mask, on: false }); }
  private distant: { o: THREE.Mesh; box: THREE.Box3; far: number; near: THREE.BufferGeometry; simple?: THREE.BufferGeometry; layer: number; on: boolean }[] = [];

  /** Once, when the world is built: tiny things cast no shadow and are left out of the mirror. */
  static tidy(scene: THREE.Scene) { for (const p of partsOf(scene, 0.17)) if (p.layer === 0) { p.o.layers.set(TINY); p.o.castShadow = false; } for (const p of partsOf(scene, 0.55)) if (p.layer === 0) { p.o.layers.set(SMALL); if (p.r < 0.26) p.o.castShadow = false; } }

  /** The parts of a big standing thing that nobody would miss in rippling water. */
  static dry(root: THREE.Object3D, r: number) { for (const p of partsOf(root, r)) if (p.layer === 0) p.o.layers.set(SMALL); }

  /** Last: every other thing in the world, each hidden once it is far enough to be a speck. */
  rest(scene: THREE.Scene, ...never: THREE.Object3D[]) {
    const mine = new Set<THREE.Object3D>(); for (const n of never) n.traverse((o) => { mine.add(o); }); for (const a of [...this.actors, ...this.zones]) { for (const p of a.parts) mine.add(p.o); for (const w of this.distant) mine.add(w.o); const st = (a as Actor).stand; if (st) mine.add(st.o); }
    for (const p of partsOf(scene, 6)) if (!mine.has(p.o) && p.layer <= SMALL) this.loose.push({ ...p, on: true });
  }

  update(cam: THREE.Vector3) {
    this.k++;
    for (let i = this.k % 16; i < this.loose.length; i += 16) {
      const p = this.loose[i], e = p.o.matrixWorld.elements, on = Math.hypot(e[12] - cam.x, e[13] - cam.y, e[14] - cam.z) < 35 + p.r * 110;
      if (on !== p.on) { p.on = on; p.o.layers.set(on ? p.layer : HIDDEN); }
    }
    this.actors.forEach((a, i) => {
      if ((i + this.k) % 4 && a.lod >= 0) return; // a quarter of them each frame
      const d = nowhere(a.g) ? Infinity : a.g.position.distanceTo(cam), lod = d > a.far ? 3 : d > a.far * 0.45 ? 2 : d > a.far * 0.2 ? 1 : 0;
      const st = a.stand, far = !!st && d > (st.on ? STAND - 3 : STAND); if (lod === a.lod && (!st || st.on === far)) return;
      a.lod = lod; a.g.visible = lod < 3; if (st) { st.on = far; st.o.layers.set(far ? 0 : HIDDEN); }
      const min = [0, 0.09, 0.2, 0][lod];
      for (const p of a.parts) p.o.layers.set(p.r < min || (far && st!.body.has(p.o)) ? HIDDEN : p.layer);
    });
    for (const w of this.distant) {
      const on = w.box.distanceToPoint(cam) > w.far; if (on === w.on) continue;
      w.on = on; if (on) w.o.layers.set(SMALL); else w.o.layers.mask = w.layer; if (w.simple) { w.o.geometry = on ? w.simple : w.near; w.o.castShadow = on ? false : !!w.o.userData.cast; }
    }
    for (const z of this.zones) {
      const on = z.box.distanceToPoint(cam) < z.far; if (on === z.on) continue;
      z.on = on; for (const p of z.parts) p.o.layers.set(on ? p.layer : HIDDEN);
    }
  }
}

/** Work out where everything is, once a frame, skipping whatever is hidden. */
export function updateMatrices(o: THREE.Object3D, force = false) {
  if (!o.visible) return;
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.matrixWorldNeedsUpdate || force) {
    if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix);
    o.matrixWorldNeedsUpdate = false; force = true;
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).bindMatrixInverse.copy(o.matrixWorld).invert(); // three.js does this in its own update, which this one replaces
  }
  const ch = o.children; for (let i = 0; i < ch.length; i++) updateMatrices(ch[i], force);
}
