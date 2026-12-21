// Turns a thing built from many little meshes (a train car, a plane, a station) into a few big
// ones, so it costs a handful of draw calls instead of a hundred. Colours move onto the
// vertices; what must keep moving on its own (doors, propellers) is named in `keep`.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function fuse(root: THREE.Object3D, keep: Iterable<THREE.Object3D> = []) {
  const stay = new Set(keep), bins = new Map<string, { geos: THREE.BufferGeometry[]; mat: THREE.Material; cast: boolean; recv: boolean; layers: number; order: number; paint: boolean }>(), gone: THREE.Mesh[] = [];
  const visit = (o: THREE.Object3D, m: THREE.Matrix4) => {
    for (const c of o.children) {
      if (stay.has(c) || !c.visible) continue;
      c.updateMatrix(); const w = m.clone().multiply(c.matrix), me = c as THREE.Mesh;
      visit(c, w);
      if (!me.isMesh || (me as any).isInstancedMesh || (me as any).isSkinnedMesh || Array.isArray(me.material) || (me.material as any).isShaderMaterial) continue; // water keeps its own mesh, the mirror needs to find it
      const s = me.material as THREE.MeshPhysicalMaterial, paint = !!s.isMeshStandardMaterial && !s.map && !s.transparent && !s.vertexColors && !s.normalMap && s.emissive.getHex() === 0 && !s.polygonOffset;
      const key = (paint ? `${s.type}|${s.roughness.toFixed(1)}|${s.metalness.toFixed(1)}|${s.clearcoat ?? 0}|${s.side}` : s.uuid) + `|${me.castShadow}|${me.receiveShadow}|${me.layers.mask}|${me.renderOrder}`;
      let b = bins.get(key);
      if (!b) { let mat: THREE.Material = s; if (paint) { const k = s.clone(); k.color.set(0xffffff); k.vertexColors = true; mat = k; } bins.set(key, b = { geos: [], mat, cast: me.castShadow, recv: me.receiveShadow, layers: me.layers.mask, order: me.renderOrder, paint }); }
      const g = me.geometry.index ? me.geometry.toNonIndexed() : me.geometry.clone();
      const need = paint ? ['position', 'normal'] : ['position', 'normal', 'uv', ...(s.vertexColors ? ['color'] : [])];
      for (const a of Object.keys(g.attributes)) if (!need.includes(a)) g.deleteAttribute(a);
      g.applyMatrix4(w);
      if (w.determinant() < 0) { // a mirrored part: turn its triangles the right way round again
        for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const x = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, x); }
      }
      if (paint) { const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) s.color.toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
      b.geos.push(g); gone.push(me);
    }
  };
  visit(root, new THREE.Matrix4());
  for (const me of gone) if (!me.children.length) me.removeFromParent(); else { const h = new THREE.Group(); h.position.copy(me.position); h.quaternion.copy(me.quaternion); h.scale.copy(me.scale); const p = me.parent!; for (const c of [...me.children]) if (stay.has(c)) h.add(c); me.removeFromParent(); if (h.children.length) p.add(h); }
  for (const b of bins.values()) {
    const g = mergeGeometries(b.geos); if (!g) { console.warn('fuse: parts do not match'); continue; }
    b.geos.forEach((x) => x.dispose());
    const m = new THREE.Mesh(g, b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; m.layers.mask = b.layers; m.renderOrder = b.order; root.add(m);
  }
  return root;
}
