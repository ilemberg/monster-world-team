// What the space base shows when a rocket starts: the pad opens, BIG BOOMER comes up out of the
// ground, the tower grows with him, a crowd that should not be there peeks through the fence,
// helpers in orange run about, and the control room (a small room far under the ground, only
// for the film) says GO. All of it is put away when no rocket flies. spaceBase.ts directs it.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
import { Kit, signTex } from '../kit';
import { Flock, bakeMonster } from '../../actors/bake';
import { boomerModel } from './boomer';

const PADTOP = 0.31, ez = (u: number) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
/** where the crowd stands: outside the fence, east of the pad */
export const CROWD = { x: 497, z: 148 };
export const ROOM = new THREE.Vector3(440, -70, 181);

function holeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!, g = x.createRadialGradient(256, 256, 20, 256, 256, 256); g.addColorStop(0, '#05060c'); g.addColorStop(0.75, '#10131f'); g.addColorStop(0.88, '#3a4058'); g.addColorStop(1, '#59617e'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = '#ff9a3a'; x.lineWidth = 5; for (const r of [70, 118, 166, 208]) { x.globalAlpha = 0.25 + r / 330; x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke(); } x.globalAlpha = 1; for (let i = 0; i < 24; i++) { const a = i * 0.2618; x.fillStyle = i % 2 ? '#ffc928' : '#23283a'; x.beginPath(); x.arc(256, 256, 252, a, a + 0.2618); x.arc(256, 256, 232, a + 0.2618, a, true); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function screenTex(kind: number) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 384; const x = c.getContext('2d')!; x.fillStyle = '#0b1a3a'; x.fillRect(0, 0, 768, 384); x.strokeStyle = '#2f6fd8'; x.lineWidth = 2; x.globalAlpha = 0.5; for (let i = 0; i <= 768; i += 48) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 384); x.stroke(); } for (let i = 0; i <= 384; i += 48) { x.beginPath(); x.moveTo(0, i); x.lineTo(768, i); x.stroke(); } x.globalAlpha = 1;
  if (kind === 0) { x.fillStyle = '#46c46a'; x.beginPath(); x.arc(170, 470, 200, 0, 7); x.fill(); x.fillStyle = '#e8e4f4'; x.beginPath(); x.arc(640, 90, 46, 0, 7); x.fill(); x.strokeStyle = '#ffd23f'; x.lineWidth = 8; x.setLineDash([20, 16]); x.beginPath(); x.moveTo(200, 270); x.bezierCurveTo(240, 60, 460, 30, 590, 88); x.stroke(); x.font = '92px sans-serif'; x.textAlign = 'center'; x.save(); x.translate(330, 130); x.rotate(0.35); x.fillText('🚀', 0, 30); x.restore(); }
  else { x.font = '700 60px Fredoka, sans-serif'; x.fillStyle = '#8fe388'; ['ENGINES', 'SNACKS', 'POTTY'].forEach((t, i) => { x.fillText(t, 60, 95 + i * 100); x.beginPath(); x.arc(650, 74 + i * 100, 28, 0, 7); x.fill(); }); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class LaunchSite {
  boomer = boomerModel(); on = false;
  /** 0 shut .. 1 open */ doors = 0; /** how high the tower stands: 0 .. 1 */ tower = 0; /** the arms: 0 swung away .. 1 at the rocket */ hold = [0, 0]; /** height of the upper arm (it carries the ship) */ claw = 8.8;
  /** how loud the crowd is */ joy = 0.3; private t = 0;
  private show = new THREE.Group(); private halves: THREE.Object3D[] = []; private hole: THREE.Mesh; private lift: THREE.Group[] = []; private arms: THREE.Group[] = []; private flocks: Flock[] = []; private fans: { f: number; i: number; x: number; z: number; s: number; p: number; r: number }[] = []; private crew: Flock; private men: { x: number; z: number; tx: number; tz: number }[] = [];
  room = new THREE.Group(); private staff: { m: any; talk: number }[] = []; private leds: THREE.InstancedMesh;

  constructor(group: THREE.Group, private pad: THREE.Vector3) {
    group.add(this.show, this.room); this.show.visible = this.room.visible = false; const X = pad.x, Z = pad.z; this.boomer.g.position.set(X, -60, Z); this.show.add(this.boomer.g); const flat = <T extends THREE.Object3D>(m: T) => { m.traverse((o) => { o.userData.noCollide = true; }); return m; };
    // two halves of the pad that slide apart, the hole with its lights
    for (const s of [-1, 1]) { const h = new THREE.Group(), k = new Kit(); k.add(new THREE.CylinderGeometry(9.3, 9.3, 0.05, 40, 1, false, s > 0 ? 0 : Math.PI, Math.PI), 0x6f748a, 0, 0, 0); for (let i = 0; i < 12; i++) { const z = -8.4 + i * 1.53, w = Math.min(1.5, 9.2 - Math.abs(z)); if (w > 0.2) k.box(w, 0.06, 0.76, i % 2 ? 0xffc928 : 0x23283a, (s * w) / 2, 0.005, z); } k.box(0.5, 0.14, 17, 0x4a5068, s * 0.3, 0.02, 0); flat(k.mesh(h, { roughness: 0.6 })); h.position.set(X, PADTOP + 0.03, Z); group.add(h); this.halves.push(h); }
    this.hole = flat(new THREE.Mesh(new THREE.CircleGeometry(9.1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: holeTex(), roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0.25 }))); (this.hole.material as THREE.MeshStandardMaterial).emissiveMap = (this.hole.material as THREE.MeshStandardMaterial).map; this.hole.position.set(X, PADTOP + 0.01, Z); this.show.add(this.hole);
    // the tower grows out of itself: two more pieces, the hat on the last one
    [2.3, 1.9].forEach((w, i) => { const s = new THREE.Group(), k = new Kit(), h = w / 2; s.position.set(X, 0, Z - 13.5); group.add(s); for (const [a, b] of [[-h, -h], [h, -h], [-h, h], [h, h]]) k.box(0.24, 14.6, 0.24, i ? 0xffc928 : 0xffffff, a, 7.4, b); for (let y = 1; y < 14.6; y += 2.2) { k.box(w, 0.16, w, i ? 0xff5470 : 0x4a5068, 0, y, 0); for (const e of [-h, h]) k.box(0.1, 0.1, Math.hypot(w, 2.2), 0x9aa3b8, e, y + 1.1, 0, { rx: Math.atan2(2.2, w) }); } if (i) k.cone(2.2, 2.4, 0xffc928, 0, 15.9, 0, {}, 4).ball(0.4, 0xff3040, 0, 17.3, 0); flat(k.mesh(s, { roughness: 0.6 })); this.lift.push(s); });
    // two arms: a short one that steadies the rocket, a long one with a claw that carries the ship
    [[4.6, 6.0], [8.8, 9.4]].forEach(([y, len], i) => { const a = new THREE.Group(), k = new Kit(); a.position.set(X + 1.1, y, Z - 12.4); group.add(a); k.box(0.8, 0.6, len, 0xff5470, 0, 0, len / 2).box(0.84, 0.12, len, 0xffffff, 0, 0.34, len / 2).box(1.3, 0.9, 1.0, 0x4a5068, 0, 0, 0.2); for (const e of [-0.5, 0.5]) { k.box(0.1, 0.9, 0.1, 0xffc928, e, 0.8, len * 0.3).box(0.1, 0.9, 0.1, 0xffc928, e, 0.8, len * 0.7).box(0.08, 0.08, len * 0.9, 0xffc928, e, 1.25, len / 2); } k.box(2.0, 0.8, 0.5, 0x4a5068, 0, 0, len); for (const e of [-0.85, 0.85]) k.box(0.3, 0.6, i ? 1.7 : 1.1, 0x4a5068, e, 0, len + 0.7, { ry: -e * 0.3 }); flat(k.mesh(a, { roughness: 0.55 })); this.arms.push(a); });
    // the crowd: nobody is supposed to be here
    const L = [{ color: 0xff8ac2, shape: 'round', eyes: 2, top: 'ears', teeth: 'grin' }, { color: 0x7fd86a, shape: 'pear', eyes: 3, top: 'stalks', teeth: 'two' }, { color: 0x6aa8ff, shape: 'bean', eyes: 1, top: 'horns', teeth: 'fang' }, { color: 0xffb347, shape: 'bean', eyes: 2, top: 'tuft', teeth: 'one' }, { color: 0xb58cff, shape: 'round', eyes: 2, top: 'antenna', teeth: 'grin' }, { color: 0x4fd8c8, shape: 'pear', eyes: 2, top: 'spikes', teeth: 'under' }];
    L.forEach((l, i) => { this.flocks.push(new Flock(bakeMonster({ ...l, size: 0.86, seed: 830 + i }, { emo: 'laugh', cheer: i % 2 ? 1 : 0.7, look: [0, 0.35] }, (m) => { const k = new Kit(), C = [0xff5470, 0x3d5fe0, 0xffc928][i % 3]; k.cyl(0.035, 0.035, 1.7, 0xffffff, 0.95, 2.5, 0.2).box(0.75, 0.46, 0.04, C, 1.32, 3.1, 0.2); k.mesh(m.g); }), 9, this.show).light(26)); });
    let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 54; k++) { const row = (k / 18) | 0, f = k % 6, i = this.fans.filter((q) => q.f === f).length; if (i < 9) this.fans.push({ f, i, x: CROWD.x + row * 2.1 + rnd() * 0.8, z: CROWD.z - 17 + (k % 18) * 2.0 + rnd() * 0.7, s: 0.85 + rnd() * 0.35, p: rnd() * 6, r: -Math.PI / 2 + (rnd() - 0.5) * 0.3 }); }
    // helpers in orange who run to safety
    this.crew = new Flock(bakeMonster({ color: 0x9be15d, shape: 'pear', eyes: 2, top: 'none', acc: 'cap', accColor: 0xff8a1f, teeth: 'one', size: 0.82, seed: 71 }, { emo: 'wow', cheer: 0.5 }, (m) => { const k = new Kit(); k.cyl(0.62, 0.72, 0.7, 0xff8a1f, 0, 0.95, 0, {}, 18).cyl(0.63, 0.65, 0.12, 0xf8ffb0, 0, 1.05, 0, {}, 18).cyl(0.07, 0.07, 0.7, 0xff5a1f, 0.95, 1.9, 0.3).cyl(0.07, 0.07, 0.7, 0xff5a1f, -0.95, 1.9, 0.3); k.mesh(m.g); }), 7, this.show);
    this.men = [[2, 9, -22, 20], [8, 3, 33, -14], [-6, 10, -26, 14], [10, -4, 35, -6], [-9, 4, -30, 8], [-2, 11, -8, 25], [-3, 9, -14, 27]].map(([x, z, tx, tz]) => ({ x: X + x, z: Z + z, tx: X + tx, tz: Z + tz }));
    // ---------- the control room ----------
    { const r = this.room, k = new Kit(); r.position.copy(ROOM); k.box(20, 0.3, 14, 0x6a749c, 0, -0.15, 0).box(20, 8, 0.3, 0x4a5a9a, 0, 4, -7).box(0.3, 8, 14, 0x5666a8, -10, 4, 0).box(0.3, 8, 14, 0x5666a8, 10, 4, 0).box(20, 0.3, 14, 0x23294a, 0, 8, 0); for (let i = 0; i < 5; i++) k.box(18, 0.12, 0.5, 0xbfd8ff, 0, 7.8, -5 + i * 2.6); k.box(11.6, 5.8, 0.2, 0x11162c, -2.6, 4.4, -6.8).box(6.0, 3.6, 0.2, 0x11162c, 6.6, 4.9, -6.8);
      for (const [x, z] of [[-5.6, 0], [-1.9, 0.5], [1.9, 0.5], [5.6, 0]]) { k.box(3.0, 1.1, 1.2, 0x6b78ac, x, 0.55, z + 1.7).box(3.1, 0.14, 1.4, 0xd8dcea, x, 1.16, z + 1.7, { rx: 0.2 }).box(0.8, 0.5, 0.1, 0x11162c, x - 1.05, 1.5, z + 1.25, { rx: -0.2 }).cyl(0.5, 0.6, 0.9, 0xff8a3c, x, 0.45, z - 0.4, {}, 16).cyl(0.85, 0.85, 0.16, 0xffc928, x, 0.95, z - 0.4, {}, 20); }
      flat(k.mesh(r, { roughness: 0.6 })); const scr = (kind: number, w: number, h: number, x: number, y: number) => { const m = flat(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: screenTex(kind), toneMapped: false }))); m.position.set(x, y, -6.66); r.add(m); }; scr(0, 11, 5.4, -2.6, 4.4); scr(1, 5.5, 3.2, 6.6, 4.9);
      const banner = flat(new THREE.Mesh(new THREE.PlaneGeometry(7, 0.8), new THREE.MeshStandardMaterial({ map: signTex('SECRET CONTROL ROOM', '#c92a2a', '#ffffff', 768, 88) }))); banner.position.set(6.3, 7.3, -6.66); banner.scale.setScalar(0.9); r.add(banner);
      this.leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.05, 0.13), new THREE.MeshBasicMaterial({ toneMapped: false }), 80); const m4 = new THREE.Matrix4(); for (let i = 0; i < 80; i++) { const c = i % 4, x = [-5.6, -1.9, 1.9, 5.6][c], z = c % 3 ? 0.5 : 0; m4.makeRotationX(0.2).setPosition(x - 1.3 + ((i >> 2) % 10) * 0.29, 1.27 - (i >= 40 ? 0.07 : 0), z + 1.72 + (i >= 40 ? 0.35 : 0)); this.leds.setMatrixAt(i, m4); this.leds.setColorAt(i, new THREE.Color([0x7bff9b, 0xffd23f, 0xff5470, 0x5ce1e6][(i * 7) % 4])); } this.leds.frustumCulled = false; this.leds.userData.noCollide = true; r.add(this.leds);
      ([{ color: 0x6fd0ff, shape: 'bean', eyes: 1, top: 'antenna', tipColor: 0xffd23f, teeth: 'one', acc: 'glasses', size: 1.0 }, { color: 0xffa04a, shape: 'round', eyes: 2, top: 'ears', teeth: 'grin', size: 1.1 }, { color: 0xc58cff, shape: 'pear', eyes: 3, top: 'horns', teeth: 'fang', size: 1.0 }, { color: 0x8fe06a, shape: 'bean', eyes: 2, top: 'tuft', teeth: 'two', acc: 'cap', accColor: 0x23305a, size: 1.0 }] as any[]).forEach((spec, i) => { const m = makeMonster(spec); flat(m.g); m.g.position.set([-5.6, -1.9, 1.9, 5.6][i], 1.03, i % 3 ? 0.1 : -0.4); r.add(m.g); this.staff.push({ m, talk: 0 }); });
    }
    this.set();
  }

  /** the show begins or is put away */
  open(on: boolean) { this.on = on; this.show.visible = on; if (!on) { this.room.visible = false; this.doors = this.tower = 0; this.hold = [0, 0]; this.claw = 8.8; this.joy = 0.3; this.boomer.reset(); this.boomer.g.position.y = -60; this.set(); } else { this.t = 0; } }
  private rest = [4.6, 8.8];
  /** everything that slides, where the numbers above say */
  set() {
    const d = ez(this.doors) * 9.6; this.halves[0].position.x = this.pad.x - d; this.halves[1].position.x = this.pad.x + d; this.lift[0].position.y = ez(this.tower * 1.35) * 12.6; this.lift[1].position.y = ez(this.tower * 1.35) * 12.6 + ez(this.tower * 1.35 - 0.35) * 12.8;
    this.arms[0].position.y = this.rest[0] + ez(this.tower) * 9.4; this.arms[1].position.y = this.claw; this.arms.forEach((a, i) => { a.rotation.y = 1.75 * (1 - ez(this.hold[i])); });
  }
  /** who says it, and for how long the mouth moves */
  speak(i: number, secs: number) { this.staff.forEach((s, k) => { s.talk = k === i ? secs : 0; }); return this.staff[i].m; }
  /** `up`: how high the rocket is */
  update(dt: number, up: number) {
    if (!this.on) return; this.t += dt; const t = this.t; this.set();
    if (!this.room.visible) { this.fans.forEach((q) => { const j = this.joy, h = Math.max(0, Math.sin(t * (5 + q.p * 0.4) + q.p * 3)) * 0.75 * j; this.flocks[q.f].set(q.i, q.x, -0.28 + h, q.z, -Math.min(0.5, up * 0.006), q.r + Math.sin(t * 2 + q.p) * 0.12, Math.sin(t * 6 + q.p) * 0.1 * j, q.s, h < 0.05 ? 0.06 * j : -0.05); }); this.flocks.forEach((f) => f.done());
      this.men.forEach((m, i) => { const k = ez((t - 0.8 - i * 0.12) / 3.2), run = k > 0 && k < 1; this.crew.set(i, m.x + (m.tx - m.x) * k, 0.02 + (run ? Math.abs(Math.sin(t * 11 + i)) * 0.35 : 0) - (Math.hypot(m.x + (m.tx - m.x) * k - this.pad.x, m.z + (m.tz - m.z) * k - this.pad.z) > 13 ? 0.2 : -0.28), m.z + (m.tz - m.z) * k, run ? 0.25 : 0, k >= 1 ? Math.atan2(this.pad.x - m.tx, this.pad.z - m.tz) : k > 0 ? Math.atan2(m.tx - m.x, m.tz - m.z) : Math.atan2(this.pad.x - m.x, this.pad.z - m.z), run ? Math.sin(t * 11 + i) * 0.15 : 0, 1); }); this.crew.done();
    } else { this.staff.forEach((s, i) => { s.talk -= dt; const on = s.talk > 0; s.m.g.scale.setScalar(s.m.size * 0.8); s.m.g.rotation.y = on ? 0 : Math.sin(t * 0.7 + i) * 0.25; poseMonster(s.m, t + i * 2, { emo: on ? 'laugh' : 'happy', talk: on ? Math.abs(Math.sin(t * 12)) * 0.8 : 0, waveR: on ? 1 : 0, hop: on ? Math.abs(Math.sin(t * 8)) * 0.35 : 0 }); }); const c = new THREE.Color(); for (let i = 0; i < 80; i += 3) if (Math.random() < 0.08) { this.leds.setColorAt((i + ((t * 20) | 0)) % 80, c.set([0x7bff9b, 0xffd23f, 0xff5470, 0x5ce1e6, 0x222a44][(Math.random() * 5) | 0])); } this.leds.instanceColor!.needsUpdate = true; }
  }
}
