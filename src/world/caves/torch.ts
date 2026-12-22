// Fire in the caves: the fire stick in the child's hand (its flame is alive and is called Cinder),
// the torches on the walls and the big fire bowls. They catch fire by themselves when the child
// comes close with a burning stick. The stick is the only moving light in the caves and its shadows
// dance along the walls. All flames are drawn in one go.
import * as THREE from 'three';
import type { VoiceStyle } from '../../audio/voice';
import { Kit } from '../kit';
import { O, V, turnTo, type Lamp, type Under } from '../under/base';
import { floorAt } from './shape';

export const CINDER: VoiceStyle = { pitch: 1.75, rate: 1.12 };
const FIRE = 0xff9a3c;
export interface Fire { p: THREE.Vector3; size: number; lit: boolean; k: number; lamp: Lamp; id?: string; bowl: boolean; onLit?: () => void; /** 0 to 1: the colour turns through the rainbow */ rainbow?: boolean }
const flameU = { uT: { value: 0 } };
/** a drop of fire that licks upwards; the instance colour tints it */
export function flameMat() {
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = flameU.uT;
    sh.vertexShader = 'uniform float uT; varying float vH; varying vec3 vN2, vE2;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 1.7, hh = position.y; vH = hh; float lick = hh * hh;
      transformed.x += (sin(uT * 7.0 + hh * 5.0 + ph) * 0.13 + sin(uT * 12.7 - hh * 7.0 + ph * 2.0) * 0.06) * lick; transformed.z += (cos(uT * 6.1 + hh * 4.6 + ph) * 0.13 + sin(uT * 11.3 - hh * 6.0) * 0.05) * lick; transformed.y *= 1.0 + 0.16 * sin(uT * 9.0 + ph) * hh;
      vN2 = normalize(normalMatrix * mat3(instanceMatrix) * normal);`).replace('#include <project_vertex>', '#include <project_vertex>\n vE2 = normalize(-mvPosition.xyz);');
    sh.fragmentShader = 'varying float vH; varying vec3 vN2, vE2; uniform float uT;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float face = abs(dot(normalize(vN2), normalize(vE2))), core = smoothstep(0.35, 1.0, face) * (1.0 - smoothstep(0.35, 1.0, vH)); vec3 base = diffuseColor.rgb; diffuseColor.rgb = mix(base * vec3(1.0, 0.42, 0.2), base * 1.15, smoothstep(0.1, 0.85, face) * (1.0 - vH * 0.55)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.93, 0.62) * 1.5, core * 0.85);
      diffuseColor.a = smoothstep(0.0, 0.45, face) * (1.0 - smoothstep(0.75, 1.08, vH) * 0.8);`);
  }; m.customProgramCacheKey = () => 'cave-flame'; return m;
}
export const drop = () => { const pts = [[0, 0], [0.2, 0.05], [0.31, 0.18], [0.33, 0.32], [0.27, 0.5], [0.18, 0.68], [0.09, 0.86], [0.0, 1.06]].map(([x, y]) => new THREE.Vector2(x, y)); return new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(16), 18); };
/** the flames outside move too */
export const flameTime = (t: number) => { flameU.uT.value = t; };
const MAX = 44;

export class Torches {
  readonly fires: Fire[] = []; /** the stick is burning */ lit = false; /** the child has the stick */ has = false;
  readonly tip = V(); private flames: THREE.InstancedMesh; private stick = new THREE.Group(); private face = new THREE.Group(); private brow: THREE.Object3D[] = []; private mouth: THREE.Mesh; private talk = 0; private k = 0; private flash = 0; private t = 0; private hand = V(); private sway = 0; private lastH = 0; private m = new THREE.Matrix4(); private c = new THREE.Color(); private q = new THREE.Quaternion(); private spark = 0;
  /** all wall torches burn: Cinder has learned the rainbow */ rainbow = false;
  /** how brightly the moon-blue glow helps while there is no fire */ dim = 5;
  onAll: () => void = () => {};
  constructor(readonly U: Under) {
    this.flames = new THREE.InstancedMesh(drop(), flameMat(), MAX); this.flames.frustumCulled = false; this.flames.count = 0; this.flames.renderOrder = 6; this.flames.userData.noCollide = this.flames.userData.noHide = true; for (let i = 0; i < MAX; i++) this.flames.setColorAt(i, this.c.set(FIRE)); U.scene.add(this.flames);
    const k = new Kit(); k.cyl(0.045, 0.034, 0.86, 0x6b4426, 0, 0.05, 0, {}, 9).cyl(0.085, 0.06, 0.2, 0xd8c29a, 0, 0.46, 0, {}, 11).add(new THREE.TorusGeometry(0.077, 0.02, 6, 16), 0x8a5a33, 0, 0.42, 0, { rx: Math.PI / 2 }).add(new THREE.TorusGeometry(0.086, 0.02, 6, 16), 0x8a5a33, 0, 0.5, 0, { rx: Math.PI / 2 }).ball(0.05, 0x8a5a33, 0, -0.38, 0);
    const s = k.mesh(this.stick, { roughness: 0.85 }); s.castShadow = false; s.userData.noCollide = true;
    // Cinder's face, always turned to whoever looks
    const ink = new THREE.MeshBasicMaterial({ color: 0x2a0f08, fog: false }), white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), ball = new THREE.SphereGeometry(1, 12, 9);
    for (const q of [-1, 1]) { const e = new THREE.Mesh(ball, ink); e.scale.set(0.05, 0.068, 0.03); e.position.set(q * 0.085, 0.02, 0.27); const h = new THREE.Mesh(ball, white); h.scale.set(0.35, 0.3, 0.4); h.position.set(0.3, 0.42, 0.8); e.add(h); this.face.add(e); this.brow.push(e); }
    this.mouth = new THREE.Mesh(ball, ink); this.mouth.position.set(0, -0.085, 0.29); this.face.add(this.mouth); this.face.traverse((o) => { o.renderOrder = 7; o.userData.noCollide = true; }); U.scene.add(this.face); this.face.visible = false; this.stick.visible = false; U.scene.add(this.stick);
    // the stick's light throws shadows; it takes the place of the soft light above the head
    const L = U.head; L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.004; L.shadow.normalBias = 0.06; L.shadow.camera.near = 0.2; L.shadow.radius = 3; L.color.set(0xffa550);
    U.steps.push((dt, t, me) => this.update(dt, t, me));
  }
  /** a torch on the wall at (x, z), its back to `ry`; or a bowl on a stone foot */
  add(x: number, z: number, o: { id?: string; h?: number; bowl?: boolean; lit?: boolean; size?: number; color?: number; k?: number; onLit?: () => void; y?: number } = {}): Fire {
    const y = o.y ?? floorAt(x, z), { k } = this.U.zone('fires'), h = o.h ?? (o.bowl ? 1.15 : 2.0);
    if (o.bowl) { k.cyl(0.2, 0.42, h - 0.25, 0x7a7484, x, y + (h - 0.25) / 2, z, {}, 9).cyl(0.72, 0.34, 0.42, 0x5a5566, x, y + h - 0.06, z, {}, 16).add(new THREE.TorusGeometry(0.71, 0.07, 7, 22), 0xc99a4a, x, y + h + 0.14, z, { rx: Math.PI / 2 }); for (let i = 0; i < 5; i++) k.cyl(0.07, 0.07, 0.8, 0x4a3020, x, y + h + 0.12, z, { rz: Math.PI / 2 - 0.25, ry: i * 1.26 }, 6); this.U.round(x, y + h / 2, z, 0.5, h / 2); }
    else { k.cyl(0.075, 0.05, h, 0x6b4426, x, y + h / 2, z, { rz: 0.03 }, 8).cyl(0.13, 0.08, 0.26, 0xd8c29a, x, y + h, z, {}, 10).add(new THREE.TorusGeometry(0.12, 0.028, 6, 16), 0x8a5a33, x, y + h - 0.04, z, { rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) k.ball(0.2 + (i % 2) * 0.06, 0x7a7068, x + Math.sin(i * 1.7) * 0.2, y + 0.06, z + Math.cos(i * 1.7) * 0.2, { sy: 0.7 }); }
    const p = V(x, y + h + (o.bowl ? 0.18 : 0.1), z), lit = !!o.lit || !!o.id && this.U.has(o.id), f: Fire = { p, size: o.size ?? (o.bowl ? 1.5 : 0.72), lit, k: lit ? 1 : 0, id: o.id, bowl: !!o.bowl, onLit: o.onLit, lamp: this.U.lamp(x, p.y + 0.5, z, o.color ?? FIRE, lit ? o.k ?? (o.bowl ? 1.1 : 0.7) : 0) };
    (f as { full?: number }).full = o.k ?? (o.bowl ? 1.1 : 0.7); this.fires.push(f); return f;
  }
  light(f: Fire) { if (f.lit) return; f.lit = true; const g = f.p.clone().add(V(0, 0.4, 0)); this.U.burst(g, f.bowl ? 40 : 22, [0xffd070, 0xff8a3c, 0xfff0b0], f.bowl ? 5 : 3.4, 0.11, 1.5); if (f.id) { this.U.find(f.id); const all = this.fires.filter((q) => q.id); if (all.every((q) => q.lit)) this.onAll(); } f.onLit?.(); }
  take() { this.has = true; this.lit = true; this.k = 0; this.flash = 1; }
  /** Cinder says something */
  says(text: string, secs?: number) { this.talk = 1.2 + text.length * 0.055; this.U.tell('🔥', text, CINDER, secs); }
  blow() { if (!this.lit) return; this.lit = false; this.U.burst(this.tip, 26, [0x9aa0b0, 0xc8ccd8], 2.6, 0.16, 1.4); }
  relight() { if (this.lit || !this.has) return; this.lit = true; this.flash = 1; this.U.burst(this.tip, 40, [0xffd070, 0xff8a3c, 0xfff0b0], 4.4, 0.12, 1); }
  /** the arm that holds the stick up */
  private arms = (kid: any) => { const w = Math.sin(this.t * 2.2) * 0.04; kid.arms[0].rotation.set(-1.5 + w, 0, -0.14); kid.elbows[0].rotation.set(-0.62, 0, 0); this.kid = kid; };
  private kid: any = null;
  private update(dt: number, t: number, me: THREE.Vector3) {
    const U = this.U, P = U.T.player; this.t = t; flameU.uT.value = t; this.talk = Math.max(0, this.talk - dt); this.flash = Math.max(0, this.flash - dt * 1.6); this.k += ((this.lit ? 1 : 0) - this.k) * Math.min(1, dt * 7);
    const free = !P.seat && !P.carry; if (this.has && (!P.arms || P.arms === this.arms)) P.arms = this.arms; P.armsSeated = this.has;
    // where the hand is
    if (this.has && this.kid) { P.mesh.updateMatrixWorld(true); const el = this.kid.elbows[0] as THREE.Object3D; this.hand.set(0, -0.3, 0).applyMatrix4(el.matrixWorld); const s = P.mesh.scale.x; let turn = P.mesh.rotation.y - this.lastH; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.lastH = P.mesh.rotation.y; this.sway += (THREE.MathUtils.clamp(turn / Math.max(dt, 0.001), -4, 4) * 0.06 - this.sway) * Math.min(1, dt * 6);
      this.stick.position.copy(this.hand); this.stick.scale.setScalar(s); this.stick.rotation.set(0.2, P.mesh.rotation.y, this.sway - 0.1, 'YXZ'); this.stick.updateMatrixWorld(true); this.tip.set(0, 0.56, 0).applyMatrix4(this.stick.matrixWorld).sub(O); }
    else this.tip.set(me.x, me.y + 2.2, me.z);
    this.stick.visible = this.has && P.mesh.visible;
    // the light: warm and restless with fire, a faint blue glow without
    const L = U.head, fl = 0.9 + Math.sin(t * 11.3) * 0.05 + Math.sin(t * 17.9 + 1) * 0.04 + Math.sin(t * 5.1) * 0.03; L.color.setRGB(0.42 + 0.58 * this.k, 0.55 + 0.03 * this.k, 1 - 0.76 * this.k); if (this.rainbow && this.k > 0.5) { this.c.setHSL((t * 0.07) % 1, 0.75, 0.62); L.color.lerp(this.c, 0.45); }
    L.intensity = this.dim * (1 - this.k) + this.k * (62 * fl + this.flash * 60); L.distance = 15 + this.k * 13; L.decay = 1.55; const cp = U.T.cam.camera.position, cx = cp.x - O.x - me.x, cz = cp.z - O.z - me.z, cl = Math.hypot(cx, cz) || 1; /* a little towards who looks, so the child is never only a black shape */ U.ahead.set(this.tip.x - me.x + (cx / cl) * 0.95 + Math.sin(t * 9) * 0.03, this.tip.y - me.y - 4.4 + 0.55, this.tip.z - me.z + (cz / cl) * 0.95 + Math.cos(t * 7.7) * 0.03);
    // fires near a burning stick catch fire
    if (this.lit && this.k > 0.6 && free) for (const f of this.fires) if (!f.lit && Math.hypot(f.p.x - me.x, f.p.z - me.z) < (f.bowl ? 2.6 : 2.4) && Math.abs(f.p.y - me.y - 2) < 3) this.light(f);
    if (!this.lit && this.has) for (const f of this.fires) if (f.lit && f.bowl && Math.hypot(f.p.x - me.x, f.p.z - me.z) < 2.6) { this.relight(); this.says('Whoosh! I am back! Thank you!'); break; }
    let n = 0; const put = (p: THREE.Vector3, s: number, tall: number, hue: number | null) => { if (n >= MAX || s < 0.02) return; this.m.compose(p, this.q, V(s, s * tall, s)); this.flames.setMatrixAt(n, this.m); this.flames.setColorAt(n, hue == null ? this.c.setRGB(1.25, 0.72, 0.25) : this.c.setHSL(hue % 1, 0.95, 0.6).multiplyScalar(1.3)); n++; };
    for (const f of this.fires) { f.k += ((f.lit ? 1 : 0) - f.k) * Math.min(1, dt * 5); f.lamp.k = f.k * ((f as { full?: number }).full ?? 1); if (f.k > 0.02 && Math.hypot(f.p.x - me.x, f.p.z - me.z) < 75) put(V(O.x + f.p.x, O.y + f.p.y - 0.06, O.z + f.p.z), f.size * f.k, 1.25, f.rainbow ? t * 0.08 + f.p.x * 0.05 : null); }
    // Cinder: a small flame when blown out, a big one when it is happy
    const cs = P.mesh.scale.x * (0.12 + 0.62 * this.k) * (1 + this.flash * 0.5), at = V(this.tip.x + O.x, this.tip.y + O.y - 0.05, this.tip.z + O.z); if (this.has && P.mesh.visible) put(at, cs, 1.12 + Math.sin(t * 6) * 0.05, this.rainbow ? t * 0.12 : null);
    this.flames.count = n; this.flames.instanceMatrix.needsUpdate = true; if (this.flames.instanceColor) this.flames.instanceColor.needsUpdate = true;
    const cam = U.T.cam.camera.position; this.face.visible = this.has && P.mesh.visible && this.k > 0.1; if (this.face.visible) { this.face.position.copy(at).add(V(0, cs * 0.36, 0)); this.face.scale.setScalar(cs * 1.05); this.face.rotation.set(-Math.atan2(cam.y - at.y, Math.hypot(cam.x - at.x, cam.z - at.z)) * 0.6, turnTo(this.face.rotation.y, Math.atan2(cam.x - at.x, cam.z - at.z), dt * 9), Math.sin(t * 3) * 0.08, 'YXZ'); const bl = (t % 3.1) < 0.13 ? 0.15 : 1; for (const e of this.brow) e.scale.y = 0.068 * bl; const o = this.talk > 0 ? 0.35 + Math.abs(Math.sin(t * 13)) * 0.65 : 0.22; this.mouth.scale.set(0.055 + (this.talk > 0 ? 0 : 0.02), 0.05 * o + 0.008, 0.02); }
    this.spark -= dt; if (this.spark < 0 && this.k > 0.5 && this.has) { this.spark = 0.16 + Math.random() * 0.2; U.burst(this.tip.clone().add(V(0, 0.4, 0)), 1, this.rainbow ? undefined : [0xffc060, 0xff8a3c], 0.6, 0.06, 1.2); }
  }
  /** hands empty again */
  drop() { const P = this.U.T.player; if (P.arms === this.arms) P.arms = null; P.armsSeated = false; }
}
