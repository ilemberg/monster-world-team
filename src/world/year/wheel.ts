// The Year Wheel on the plaza: twelve pictures, one for each month. E turns it on by one month and
// the whole world changes while you watch.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import type { Usable } from '../interiors';
import { decoMat } from './deco';
import { MONTHS } from './months';
import { BLINK, Mold, SKY, face, star } from './shapes';
import type { Year } from './year';

const PI = Math.PI, TAU = PI * 2; export const WHEEL = { x: -11.5, z: 6.5, ry: 0.8 };
const COL = ['#3f8cf0', '#f0407e', '#23a350', '#ff7ab8', '#8a5cf0', '#12b0d8', '#e8343c', '#f59a14', '#d8582a', '#f0640a', '#a8622a', '#1f9c78'];

export class YearWheel {
  readonly group = new THREE.Group(); private disc = new THREE.Group(); private a: number; private kick = 0;
  readonly u: Usable = { p: new THREE.Vector3(WHEEL.x, 6.4, WHEEL.z), reach: 4.2, verb: () => (this.rest > 0 ? '' : 'Turn the year'), use: () => this.turn() }; private rest = 0;
  constructor(scene: THREE.Scene, RAPIER: R, world: InstanceType<R['World']>, private year: Year, private o: { ok(): boolean; /** the child turned it */ did?(): void; pop(at: THREE.Vector3): void }) {
    const g = this.group; g.name = 'year-wheel'; g.position.set(WHEEL.x, 0, WHEEL.z); g.rotation.y = WHEEL.ry; scene.add(g); this.a = this.want(); const mat = decoMat();
    const d = new Mold(); d.cyl(1.7, 1.9, 0.3, 0x7a5cff, 0, 0.15, -0.1, { seg: 26 }).cyl(1.5, 1.5, 0.08, 0xffc928, 0, 0.33, -0.1, { seg: 26 }); for (const s of [-1, 1]) d.cyl(0.12, 0.16, 3.3, 0xff5ca8, s * 0.62, 1.75, -0.42, { rz: s * 0.2, seg: 10 }); d.cyl(0.2, 0.2, 0.6, 0xffc928, 0, 3.05, -0.25, { rx: PI / 2, seg: 14 });
    d.tor(2.3, 0.17, 0xffc928, 0, 3.05, 0, { seg: 8, n: 44 }); for (let i = 0; i < 24; i++) { const q = (i / 24) * TAU; d.ball(0.1, SKY[i % 6], Math.cos(q) * 2.3, 3.05 + Math.sin(q) * 2.3, 0.17, { g: 1.8, mv: BLINK, seg: 6 }); }
    // the pointer on top is a little monster who bites the picture
    d.ball(0.46, 0x7bdc6a, 0, 5.75, 0.05, { seg: 14 }); d.at(0, 5.9, 0.4, 0, 1, () => face(d, 0, 0, 0.62)); for (const s of [-1, 1]) d.cone(0.1, 0.36, 0xffc928, s * 0.26, 6.22, 0, { rz: -s * 0.35, seg: 7 }); d.cone(0.24, 0.5, 0xe0304a, 0, 5.18, 0.2, { rx: PI, seg: 4 });
    const m = new THREE.Mesh(d.geo(), mat); m.castShadow = m.receiveShadow = true; g.add(m);
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!; x.translate(512, 512); x.textAlign = 'center'; x.textBaseline = 'middle';
    MONTHS.forEach((mo, i) => { x.save(); x.rotate((i / 12) * TAU); x.fillStyle = COL[i]; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 508, -PI / 2 - PI / 12, -PI / 2 + PI / 12); x.fill(); x.strokeStyle = '#fffbef'; x.lineWidth = 10; x.stroke(); x.font = '150px system-ui, "Noto Color Emoji"'; x.fillStyle = '#fff'; x.fillText(mo.icon, 0, -372); x.restore(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const face2 = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshStandardMaterial({ color: 0xc4c4c4, map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.14 })); face2.position.z = 0.04; this.disc.add(face2);
    const h = new Mold(); h.ball(0.42, 0xffc928, 0, 0, 0.12, { sz: 0.7, seg: 16 }); h.at(0, 0.06, 0.38, 0, 1, () => face(h, 0, 0, 0.62, { mouth: 'open' })); star(h, 0, 0, -0.06, 0.5, 0xffffff); for (let i = 0; i < 12; i++) { const q = ((i + 0.5) / 12) * TAU; h.cyl(0.05, 0.05, 0.3, 0xffffff, Math.sin(q) * 2.12, Math.cos(q) * 2.12, 0.14, { rx: PI / 2, seg: 7 }); } this.disc.add(new THREE.Mesh(h.geo(), mat)); this.disc.position.y = 3.05; g.add(this.disc); this.disc.rotation.z = this.a;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), WHEEL.ry); world.createCollider(RAPIER.ColliderDesc.cylinder(0.17, 1.8).setTranslation(WHEEL.x, 0.17, WHEEL.z)); world.createCollider(RAPIER.ColliderDesc.cuboid(2.3, 2.6, 0.3).setTranslation(WHEEL.x, 3.0, WHEEL.z).setRotation(q)); g.traverse((k) => { k.userData.noCollide = true; });
  }
  private want() { return (this.year.m / 12) * TAU; }
  private turn() { if (!this.o.ok()) return; this.rest = 1.6; this.kick = 1; this.year.turn(true); this.o.did?.(); this.o.pop(new THREE.Vector3(WHEEL.x + 0.6, 5.4, WHEEL.z + 0.6)); }
  /** a mission turns it: where it stands now, in months (it counts on past 12) */ story: number | null = null;
  best(p: THREE.Vector3) { if (this.story != null) return null; const d = Math.hypot(p.x - WHEEL.x, p.z - WHEEL.z); return d < 4.2 && p.y < 3 && this.rest <= 0 ? { u: this.u, d: d - 1.8 } : null; }
  update(dt: number) { if (this.story != null) { this.a = (this.story / 12) * TAU; this.disc.rotation.z = this.a; return; } this.rest -= dt; this.kick = Math.max(0, this.kick - dt * 0.9); let d = this.want() - this.a; d = ((d % TAU) + TAU) % TAU; if (d > TAU - 0.02) d -= TAU; if (Math.abs(d) > 0.001) this.a += d * Math.min(1, dt * 3.2); this.disc.rotation.z = this.a + Math.sin(this.kick * 26) * 0.05 * this.kick; }
}
