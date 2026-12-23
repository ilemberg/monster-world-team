// Fewer draw calls for every monster: little parts that sit next to each other, never move apart and
// share one material (toes, fingers, teeth, horns, spikes) become one shape. The same foot or hand on
// another monster uses the same merged shape again. Only parts of about the same size go together, and
// the size of one of them is kept (`userData.part`), so `cull.ts` still leaves toes out far away.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const done = new Map(), size = (c) => { if (!c.geometry.boundingSphere) c.geometry.computeBoundingSphere(); return c.geometry.boundingSphere.radius * Math.cbrt(Math.abs(c.scale.x * c.scale.y * c.scale.z)); };
const nameOf = (g) => (g.parameters && g.type !== 'BufferGeometry' && g.type !== 'TubeGeometry' && g.type !== 'ExtrudeGeometry' && g.type !== 'ShapeGeometry' && !g.userData.bent ? g.type + JSON.stringify(g.parameters) : g.uuid);
export function tidy(root, keep) {
  const groups = []; root.traverse((o) => { if (o.children.length > 1) groups.push(o); });
  for (const o of groups) {
    const bins = new Map();
    for (const c of o.children) { if (!c.isMesh || c.isInstancedMesh || c.isSkinnedMesh || c.children.length || keep.has(c) || !c.visible) continue; const r = size(c), k = (r < 0.1 ? 0 : r < 0.19 ? 1 : r < 0.3 ? 2 : 3) + c.material.uuid + c.castShadow + c.receiveShadow + c.renderOrder; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(c); }
    for (const list of bins.values()) {
      if (list.length < 2) continue;
      let key = ''; for (const c of list) { c.updateMatrix(); key += nameOf(c.geometry) + c.matrix.elements.map((v) => Math.round(v * 1e4)).join() + ';'; }
      let g = done.get(key);
      if (!g) {
        const loose = list.some((c) => !c.geometry.index), has = Object.keys(list[0].geometry.attributes).filter((a) => list.every((c) => c.geometry.attributes[a]));
        g = mergeGeometries(list.map((c) => { const q = loose && c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); for (const a of Object.keys(q.attributes)) if (!has.includes(a)) q.deleteAttribute(a); return q.applyMatrix4(c.matrix); }));
        if (!g) continue; done.set(key, g);
      }
      const m = new THREE.Mesh(g, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.renderOrder = list[0].renderOrder; m.userData.part = Math.max(...list.map(size)); for (const c of list) o.remove(c); o.add(m);
    }
  }
}
