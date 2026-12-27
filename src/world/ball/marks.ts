// What shows who is who while the child plays: a ring under everybody, an arrow over the own child, and the ring of
// lights that fills up until something super is ready. One set for the whole Ball Park, because a child plays one game.
import * as THREE from 'three';
import { FLOOR } from './plan';
import type { Body } from './sim';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export class Marks {
  private rings: THREE.InstancedMesh; private seg: THREE.InstancedMesh; readonly arrow: THREE.Mesh; private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private col = new THREE.Color(); private a = V(); private b = V();
  constructor(g: THREE.Object3D) {
    const im = (geo: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(geo.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false }), n); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; m.userData.noCollide = true; for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); g.add(m); return m; };
    this.rings = im(new THREE.RingGeometry(0.52, 0.66, 30), 10); this.seg = im(new THREE.RingGeometry(0.74, 0.92, 4, 1, 0, (Math.PI * 2) / 12 - 0.09), 12);
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xff3d9a, toneMapped: false, transparent: true, depthTest: false, depthWrite: false })); this.arrow.renderOrder = 6; this.arrow.visible = false; this.arrow.userData.noCollide = true; g.add(this.arrow);
  }
  off() { this.rings.visible = this.seg.visible = this.arrow.visible = false; }
  show(t: number, men: Body[], me: Body | null, arrow: boolean) {
    const L = men.filter((m) => m.alive); this.rings.visible = true; L.forEach((o, i) => { const s = (o.kid ? 1.15 : 1) * Math.max(0.9, o.r * 1.7) * Math.max(0.5, 1 - o.p.y * 0.15); this.rings.setMatrixAt(i, this.m4.compose(this.a.set(o.p.x, FLOOR + 0.02, o.p.z), this.q.identity(), this.b.set(s, 1, s))); this.rings.setColorAt(i, this.col.setHex(o.own ? 0xffe14d : o.team ? 0xff5a66 : 0x4aa3ff)); }); this.rings.count = L.length; this.rings.instanceMatrix.needsUpdate = true; this.rings.instanceColor!.needsUpdate = true;
    this.arrow.visible = !!me && arrow && me.alive; if (me && this.arrow.visible) { this.arrow.position.set(me.p.x, FLOOR + me.p.y + 2.75 + Math.sin(t * 5) * 0.08, me.p.z); this.arrow.rotation.y = t * 2; }
    this.seg.visible = !!me && me.alive && me.star > 0.02; if (!me || !this.seg.visible) return; const full = me.star >= 1;
    for (let i = 0; i < 12; i++) { const on = me.star * 12 > i + 0.01, a = (i / 12) * Math.PI * 2 + (full ? t * 3 : 0), s = (full ? 1.12 + Math.sin(t * 8) * 0.07 : 1.05) * (on ? 1 : 0); this.seg.setMatrixAt(i, this.m4.compose(this.a.set(me.p.x, FLOOR + 0.025, me.p.z), this.q.setFromAxisAngle(UP, a), this.b.set(s, 1, s))); this.seg.setColorAt(i, full ? this.col.setHSL((i / 12 + t * 0.4) % 1, 1, 0.62) : this.col.setHex(0xffc928)); }
    this.seg.instanceMatrix.needsUpdate = true; this.seg.instanceColor!.needsUpdate = true;
  }
}
