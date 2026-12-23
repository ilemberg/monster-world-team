// MINI: a robot nine metres tall with boxing gloves and a glass head that a child fits into. Here is
// what it looks like and how it moves its legs and arms; what it does is in boxCity.ts.
import * as THREE from 'three';
import { Kit, rbox, botGlow, metalMat, PI, V, STEEL, DARK, ORANGE, TEAL, GOLD, SILVER, INK, RED } from './part';

export type MiniMood = 'happy' | 'wow' | 'grr' | 'sleep';
export class Mini {
  readonly g = new THREE.Group(); private torso = new THREE.Group(); private legs: THREE.Group[] = []; private knees: THREE.Group[] = []; readonly arms: THREE.Group[] = []; private elbows: THREE.Group[] = []; readonly fists: THREE.Group[] = []; readonly dome: THREE.Mesh; private eyes: THREE.Mesh[] = []; private mouth: THREE.Mesh; private round: THREE.Mesh; private brows: THREE.Mesh[] = [];
  phase = 0; mood: MiniMood = 'sleep'; /** how far each arm is stretched forward, 0..1 */ reach = [0, 0]; /** a big squeeze on landing */ squash = 0; /** arms up */ cheer = 0; private wobble = 0;
  constructor() {
    const T = this.torso, k = new Kit(), L = new Kit(), put = (q: Kit, l: Kit | null, to: THREE.Object3D) => { const m = new THREE.Mesh(q.geo(), metalMat); m.castShadow = m.receiveShadow = true; to.add(m); if (l && !l.empty) m.add(new THREE.Mesh(l.geo(), botGlow)); };
    T.position.y = 3.75; this.g.add(T);
    // hips, belly with a face on a screen, chest with a stripe, shoulders
    k.add(rbox(2.9, 0.9, 2.1, 0.35), DARK, 0, 0.1, 0).add(rbox(4.3, 3.1, 3.1, 0.75), GOLD, 0, 1.95, 0).add(rbox(4.42, 0.42, 3.22, 0.16), ORANGE, 0, 0.72, 0).add(rbox(3.3, 1.95, 0.3, 0.3), SILVER, 0, 2.0, 1.5).add(rbox(3.0, 1.65, 0.3, 0.24), INK, 0, 2.0, 1.56).cyl(1.62, 1.75, 0.5, DARK, 0, 3.65, 0, {}, 30).cyl(1.5, 1.5, 0.14, SILVER, 0, 3.92, 0, {}, 30);
    for (const s of [-1, 1]) { k.ball(1.0, ORANGE, s * 2.55, 2.75, 0).cyl(0.34, 0.42, 1.5, STEEL, s * 1.3, 3.0, -1.9, { rx: -0.25 }, 16).cyl(0.46, 0.46, 0.22, RED, s * 1.3, 3.7, -2.08, { rx: -0.25 }, 16); for (let i = 0; i < 3; i++) k.ball(0.11, SILVER, s * 1.95, 1.2 + i * 0.75, 1.5); }
    k.add(rbox(2.4, 1.9, 0.8, 0.3), TEAL, 0, 2.0, -1.75); for (let i = 0; i < 3; i++) L.add(rbox(1.5, 0.2, 0.1, 0.04), [0x5cffb0, 0xffe14d, 0xff7ab8][i], 0, 1.5 + i * 0.45, -2.17); // levers for the child
    for (const s of [-1, 1]) { k.cyl(0.05, 0.05, 0.75, DARK, s * 0.42, 4.35, 0.62, { rx: 0.25 }, 8); L.ball(0.12, s > 0 ? 0xff5d73 : 0x7af2ff, s * 0.42, 4.74, 0.71); } k.add(rbox(1.5, 0.5, 0.4, 0.12), TEAL, 0, 4.1, 0.98); for (let i = 0; i < 4; i++) L.ball(0.07, [0xff5d73, 0xffe14d, 0x5cffb0, 0xb388ff][i], -0.45 + i * 0.3, 4.36, 0.9);
    put(k, L, T);
    // the face on the belly
    const lit = new THREE.MeshBasicMaterial({ color: 0x7af2ff, toneMapped: false }); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.22, 6, 16), lit); e.position.set(s * 0.72, 2.25, 1.72); e.scale.z = 0.25; T.add(e); this.eyes.push(e); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.5, 4, 10).rotateZ(PI / 2), lit); b.position.set(s * 0.72, 2.7, 1.72); b.scale.z = 0.4; T.add(b); this.brows.push(b); }
    this.mouth = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 24, PI).rotateZ(PI), lit); this.mouth.position.set(0, 1.78, 1.73); this.mouth.scale.z = 0.3; this.round = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 12), lit); this.round.position.set(0, 1.6, 1.7); this.round.scale.z = 0.12; T.add(this.mouth, this.round);
    // the glass head: a dome with a light on top
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1.52, 32, 20, 0, PI * 2, 0, PI * 0.58), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false })); this.dome.position.y = 4.45; this.dome.renderOrder = 4; T.add(this.dome);
    { const q = new Kit(), l = new Kit(); q.add(new THREE.TorusGeometry(1.48, 0.12, 10, 40), ORANGE, 0, 4.08, 0, { rx: PI / 2 }).cyl(0.07, 0.09, 0.6, DARK, 0, 6.2, 0); l.ball(0.2, 0xff5d73, 0, 6.6, 0); put(q, l, T); }
    // legs: hip, knee, a very big boot
    for (const s of [-1, 1]) {
      const l = new THREE.Group(), n = new THREE.Group(); l.position.set(s * 1.12, 3.7, 0); n.position.y = -1.55; this.g.add(l); l.add(n); const q = new Kit(), r = new Kit(); q.ball(0.62, ORANGE, 0, 0, 0).cyl(0.42, 0.46, 1.4, STEEL, 0, -0.8, 0, {}, 18); for (let i = 0; i < 3; i++) q.add(new THREE.TorusGeometry(0.48, 0.09, 7, 20), DARK, 0, -0.5 - i * 0.3, 0, { rx: PI / 2 });
      r.ball(0.56, GOLD, 0, 0, 0).cyl(0.5, 0.72, 1.35, TEAL, 0, -0.75, 0, {}, 20).add(rbox(1.7, 0.8, 2.6, 0.32), RED, 0, -1.68, 0.35).add(rbox(1.84, 0.28, 2.74, 0.12), DARK, 0, -2.0, 0.35).add(rbox(1.5, 0.3, 0.5, 0.12), SILVER, 0, -1.5, 1.45); put(q, null, l); put(r, null, n); this.legs.push(l); this.knees.push(n);
    }
    // arms with boxing gloves that can fly off
    for (const s of [-1, 1]) {
      const a = new THREE.Group(), e = new THREE.Group(), f = new THREE.Group(); a.position.set(s * 2.75, 2.75, 0); e.position.y = -1.6; f.position.y = -1.75; T.add(a); a.add(e); e.add(f); const q = new Kit(), r = new Kit(), h = new Kit(); q.cyl(0.4, 0.44, 1.5, STEEL, 0, -0.8, 0, {}, 18); for (let i = 0; i < 3; i++) q.add(new THREE.TorusGeometry(0.46, 0.08, 7, 20), DARK, 0, -0.5 - i * 0.32, 0, { rx: PI / 2 });
      r.ball(0.52, GOLD, 0, 0, 0).cyl(0.5, 0.66, 1.3, TEAL, 0, -0.75, 0, {}, 20).cyl(0.74, 0.74, 0.24, SILVER, 0, -1.35, 0, {}, 22); h.cyl(0.66, 0.74, 0.5, 0xf6efe0, 0, -0.05, 0, {}, 22).ball(1.05, RED, 0, -0.95, 0.05, { sy: 1.05, sz: 0.96 }).ball(0.46, RED, -s * 0.78, -0.72, 0.35, { sy: 1.35 }).ball(0.34, 0xff8a94, s * 0.35, -0.7, 0.72, { sz: 0.4 }); put(q, null, a); put(r, null, e); put(h, null, f); this.arms.push(a); this.elbows.push(e); this.fists.push(f);
    }
  }
  /** where the child's feet stand, in MINI's own place */ static readonly CAB = V(0, 7.72, -0.12);
  private v = V();
  /** `go` 0..1 = how fast it walks, `air` = in the air */
  pose(dt: number, t: number, go: number, air: boolean, turn: number) {
    const s = Math.sin(this.phase), T = this.torso; this.squash = Math.max(0, this.squash - dt * 2.4); const q = Math.sin(this.squash * PI) * 0.7; this.wobble += (turn - this.wobble) * Math.min(1, dt * 5);
    for (let i = 0; i < 2; i++) { const w = Math.sin(this.phase + (i ? PI : 0)), up = Math.max(0, Math.cos(this.phase + (i ? PI : 0))); this.legs[i].rotation.x = air ? -0.75 : -w * 0.52 * go - q * 0.8; this.knees[i].rotation.x = air ? 1.35 : up * 0.95 * go + q * 1.6; this.legs[i].rotation.z = (i ? 1 : -1) * (q * 0.16); this.legs[i].position.y = 3.7 - q * 0.75; }
    T.position.y = 3.75 + Math.abs(s) * 0.16 * go - q * 0.8 + (go < 0.1 && !air ? Math.sin(t * 1.6) * 0.045 : 0); T.rotation.set(go * 0.07 + q * 0.16, -s * 0.12 * go, s * 0.045 * go - this.wobble * 0.08);
    for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, w = Math.sin(this.phase + (i ? 0 : PI)), r = this.reach[i], rest = this.mood === 'sleep' ? 0.05 : 0.35; this.arms[i].rotation.set((-w * 0.45 * go - rest) * (1 - r) - 1.5 * r - this.cheer * 2.6, 0, sd * (0.16 + q * 0.3 + this.cheer * 0.25) * (1 - r)); this.elbows[i].rotation.x = (-0.55 - go * 0.3 - (this.mood === 'sleep' ? -0.4 : 0.35)) * (1 - r) * (1 - this.cheer); }
    const m = this.mood, b = m !== 'sleep' && (t * 0.31) % 1 < 0.035; for (const e of this.eyes) e.scale.set(m === 'wow' ? 1.25 : 1, m === 'sleep' ? 0.14 : b ? 0.12 : m === 'wow' ? 1.35 : m === 'grr' ? 0.8 : 1, 0.25); this.brows.forEach((e, i) => { const sd = i ? 1 : -1; e.position.y = 2.7 + (m === 'wow' ? 0.14 : 0); e.rotation.z = m === 'grr' ? sd * 0.32 : m === 'sleep' ? 0 : sd * -0.14; e.visible = m !== 'sleep'; }); this.round.visible = m === 'wow' || m === 'sleep'; this.round.scale.setScalar(m === 'sleep' ? 0.4 + Math.sin(t * 1.6) * 0.12 : 1); this.round.scale.z = 0.12; this.mouth.visible = !this.round.visible; this.mouth.scale.set(m === 'grr' ? 1.35 : 1.1, m === 'grr' ? 0.5 : 1, 0.3);
  }
  /** the middle of a glove in the world */
  glove(i: number, o: THREE.Vector3) { return this.fists[i].localToWorld(o.set(0, -0.95, 0)); }
  seat(o: THREE.Vector3) { return this.torso.localToWorld(o.copy(this.v.set(0, 3.99, -0.12))); }
}
