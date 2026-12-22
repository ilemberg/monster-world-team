// What the cars do besides driving: monsters ride on the buses, the fire truck shoots water, a dump
// truck drops candy, a siren makes the traffic pull over, and changed cars leave their trail.
import * as THREE from 'three';
import type { Sparkles } from '../fx/sparkles';
import type { Particles } from '../fx/particles';
import { say } from '../audio/voice';
import { BUS_SEATS } from './bigCars';
import { HORNS, Trails, updateLooks } from './carLook';
import { partsOf, type Car, type Drive } from './cars';
import { Riders } from './park/ride';

const DROPS = 150, WET = [0xbfe9ff, 0xffffff, 0x7cc9ff], CANDY = [0xff5d8f, 0xffd23f, 0x5fd0ff, 0x8ee05a, 0xb98cff];
export class CarFun {
  /** the fire truck's water is on */ spraying = false;
  /** what the water should hit (a job sets it); otherwise it goes straight ahead */ target: THREE.Vector3 | null = null;
  /** where the water lands right now */ readonly lands = new THREE.Vector3();
  private riders: Riders; private jet: THREE.InstancedMesh; private seeds: number[][] = []; private trails: Trails; private t = 0; private honked = false; private tipped = false; private splash = 0; private dry = 0;
  private from = new THREE.Vector3(); private to = new THREE.Vector3(); private yaw = 0; private pitch = 0;
  constructor(scene: THREE.Scene, private cars: Car[], private life: { siren?: { x: number; z: number } | null }, private sp: Sparkles, private fx: Particles) {
    this.riders = new Riders(scene, 12); this.trails = new Trails(scene);
    this.jet = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x5fb4ee, emissiveIntensity: 0.35, transparent: true, opacity: 0.8, roughness: 0.1, depthWrite: false }), DROPS);
    this.jet.frustumCulled = false; this.jet.visible = false; this.jet.userData.noCollide = true; scene.add(this.jet);
    for (let i = 0; i < DROPS; i++) this.seeds.push([i / DROPS, Math.random() - 0.5, Math.random() - 0.5, 0.7 + Math.random() * 0.9]);
  }
  /** everything here once in front of the camera, so the first splash does not make the game wait */
  warm(at: THREE.Vector3) { const j = this.jet; j.visible = true; for (let i = 0; i < DROPS; i++) j.setMatrixAt(i, new THREE.Matrix4().setPosition(at.x, at.y - 4, at.z)); j.instanceMatrix.needsUpdate = true; const undo = this.trails.warm(at); return () => { j.visible = false; undo(); }; }
  /** F or △ in a fire truck. False for every other car. */
  spray(d: Drive) { if (partsOf(d.car).style !== 'fire') return false; this.spraying = !this.spraying; this.dry = 0; return true; }

  update(dt: number, d: Drive | null, eye: THREE.Vector3) {
    this.t += dt; updateLooks(dt);
    this.life.siren = d?.siren ? { x: d.position.x, z: d.position.z } : null;
    const horn = d?.car.look?.horn ?? '', honk = !!d && d.honkT > 0; if (honk && !this.honked && HORNS[horn]?.[1]) void say(HORNS[horn][1], { pitch: horn === 'roar' || horn === 'moo' ? 0.3 : 1.7, rate: 1.1 }); this.honked = honk;
    // a changed car's trail comes out at the back
    const h = d?.heading ?? 0, P = d ? partsOf(d.car) : null, back = d ? d.position.add(new THREE.Vector3(-Math.sin(h) * (P!.half.z + 0.2), 0, -Math.cos(h) * (P!.half.z + 0.2))) : null;
    this.trails.update(dt, d?.car.look?.trail ?? '', back, h, d?.speed ?? 0);
    // who sits on the buses
    this.riders.begin(); let n = 0; const p = new THREE.Vector3(), q = new THREE.Quaternion();
    for (const c of this.cars) {
      const g = c.g; if (partsOf(c).style !== 'bus') continue; n += 3; if (g.position.y < -10 || Math.hypot(g.position.x - eye.x, g.position.z - eye.z) > 120) continue;
      const wild = d?.car === c && (d.honkT > 0 || d.hopT > 0 || d.turbo || !d.grounded); g.updateMatrixWorld();
      BUS_SEATS.forEach(([x, y, z], i) => { if ((i * 7 + n) % 10 < 2) return; p.set(x, y + (wild ? Math.abs(Math.sin(this.t * 9 + i)) * 0.16 : 0), z).applyMatrix4(g.matrixWorld);
        if (wild) this.riders.ride(i + n, p, g.quaternion, 1.15); else this.riders.stand(i + n, p, g.rotation.y + Math.sin(this.t * 0.7 + i * 2) * 0.3, Math.sin(this.t * 1.3 + i) * 0.04, 0, 0.8); });
    }
    this.riders.end();
    // the load slides out
    const out = !!P?.tip && d!.out > 0.6; if (P?.tip) { const load = P.tip.userData.load as THREE.Object3D; load.visible = d!.out < 0.75; if (out && !this.tipped) for (let k = 0; k < 5; k++) this.sp.burst(back!.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.9 + k * 0.25, (Math.random() - 0.5) * 1.6)), 34, CANDY, 4, 0.17, -8); } this.tipped = out;
    this.water(dt, d, q);
  }

  private water(dt: number, d: Drive | null, q: THREE.Quaternion) {
    if (this.spraying && (!d || partsOf(d.car).style !== 'fire')) this.spraying = false;
    this.dry = this.spraying ? 1 : Math.max(0, this.dry - dt * 2.2); this.jet.visible = this.dry > 0; if (!this.jet.visible || !d) return;
    const g = d.car.g, gun = g.userData.cannon as THREE.Group, h = d.heading; g.updateMatrixWorld();
    if (this.spraying) { this.to.copy(this.target ?? d.position.add(new THREE.Vector3(Math.sin(h) * 19, 0.2, Math.cos(h) * 19))); if (this.lands.distanceTo(this.to) > 40) this.lands.copy(this.to); this.lands.lerp(this.to, 1 - Math.exp(-7 * dt)); }
    gun.getWorldPosition(this.from); const dx = this.lands.x - this.from.x, dz = this.lands.z - this.from.z, far = Math.hypot(dx, dz), top = 1.2 + far * 0.16;
    this.yaw = Math.atan2(dx, dz) - h; this.pitch = Math.atan2(this.lands.y - this.from.y + top * 4, far); gun.rotation.set(-this.pitch, this.yaw, 0, 'YXZ'); g.updateMatrixWorld();
    const tip = new THREE.Vector3(0, 0.12, 1.15).applyMatrix4(gun.matrixWorld), m = new THREE.Matrix4(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ');
    this.seeds.forEach(([o, a, b, k], i) => {
      const u = (o + this.t * 1.5) % 1, w = 0.12 + u * u * 1.5, y = tip.y + (this.lands.y - tip.y) * u + top * 4 * u * (1 - u), slope = Math.atan2(this.lands.y - tip.y + top * 4 * (1 - 2 * u), far);
      p.set(tip.x + (this.lands.x - tip.x) * u + a * w, y + b * w, tip.z + (this.lands.z - tip.z) * u + (((a * 7.3) % 1) - 0.0) * w * 0.8);
      const z = k * (0.7 + u * 1.5) * this.dry; m.compose(p, q.setFromEuler(e.set(-slope, this.yaw + h, 0)), s.set(z, z, z * 2.6)); this.jet.setMatrixAt(i, m);
    });
    this.jet.instanceMatrix.needsUpdate = true;
    if ((this.splash -= dt) <= 0 && this.spraying) { this.splash = 0.07; this.sp.burst(this.lands.clone().add(new THREE.Vector3(0, 0.25, 0)), 5, WET, 3.2, 0.1, -7); if (Math.random() < 0.3) this.fx.splash(this.lands, this.lands.y, 0.35); }
  }
}
