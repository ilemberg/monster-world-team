// Logan's rocket. The red button in the middle takes the whole house up into the sky and back, with everybody who
// is in it: how high it is comes from the family's clock, so every browser sees the same without being told more
// than when it began.
import * as THREE from 'three';
import { V, PI, TAU, INK, WHITE, say } from '../beach/house';
import { Kit } from '../kit';
import { sfx, hum } from '../../audio/sfx';
import { FLIGHT, FLIGHT_S, HOMES, LAND, ROOM, floatAt, liftAt } from './plan';
import { Home, type HomeTools } from './home';

const RED = 0xe8434f, YEL = 0xffc93a;
export class Rocket extends Home {
  /** the family's clock when the button was pressed */ private t0 = -1e12; private me0 = { x: 0, y: 0, z: 0 }; private riding = false; private fire: THREE.Mesh; private plug: any; private said = -1; private button = new THREE.Group();
  constructor(H0: HomeTools) {
    super('Logan', H0); const o = this.out, hull = new Kit(), gap = ROOM.door / 7.6, pt = (l: [number, number][]) => l.map(([x, y]) => new THREE.Vector2(x, y));
    hull.add(new THREE.LatheGeometry(pt([[7.55, -0.1], [7.75, 1.6], [7.72, 3.2]]), 44, gap, TAU - gap * 2), 0xffffff, 0, 0, 0).add(new THREE.LatheGeometry(pt([[7.72, 3.2], [7.5, 5.4], [6.95, 8], [6.0, 10.8], [4.75, 13.4]]), 48), 0xffffff, 0, 0, 0);
    o.add(new THREE.LatheGeometry(pt([[4.8, 13.35], [3.6, 15.4], [2.1, 17.3], [0.7, 18.6], [0.01, 19]]), 40), RED, 0, 0, 0).ball(0.45, YEL, 0, 19.3, 0).cyl(0.09, 0.09, 1.4, WHITE, 0, 20.2, 0, {}, 8).ball(0.22, RED, 0, 21, 0);
    for (const [y, r] of [[3.35, 7.76], [13.35, 4.86]]) o.add(new THREE.TorusGeometry(r, 0.2, 8, 48), WHITE, 0, y, 0, { rx: PI / 2 });
    // round windows, two big eyes over the door, four fins
    const pane = (a: number, y: number, r: number, s: number, tip: number) => { const q = new Kit(), m = o.at.clone(); void q; o.at.makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, y, r)).multiply(new THREE.Matrix4().makeRotationX(-tip)); o.add(new THREE.TorusGeometry(s, s * 0.17, 8, 26), YEL, 0, 0, 0.05).cyl(s, s, 0.12, 0x9fe4ff, 0, 0, 0, { rx: PI / 2 }, 26).ball(s * 0.2, WHITE, -s * 0.35, s * 0.35, 0.08, { sz: 0.3 }); o.at.copy(m); };
    for (const a of [1.0, 2.1, PI, -2.1, -1.0]) pane(a, 5.7, 7.42, 0.95, 0.12); for (const a of [0.7, 2.6, -2.6, -0.7]) pane(a, 9.4, 6.48, 0.7, 0.3);
    for (const s of [-1, 1]) { const a = s * 0.21; o.ball(1.1, WHITE, Math.sin(a) * 7.0, 7.4, Math.cos(a) * 7.0, { sz: 0.6 }).ball(0.55, INK, Math.sin(a * 0.85) * 7.62, 7.3, Math.cos(a * 0.85) * 7.62, { sz: 0.4 }).ball(0.18, WHITE, Math.sin(a * 0.85) * 7.62 + 0.2, 7.55, Math.cos(a * 0.85) * 7.62 + 0.2, { sz: 0.4 }); }
    const f = new THREE.Shape(); f.moveTo(0, 7.4); f.quadraticCurveTo(4.6, 5.4, 4.4, 0); f.lineTo(2.9, 0.9); f.lineTo(0, 1.4); f.closePath(); for (const a of [0.95, 2.2, -2.2, -0.95]) { o.add(new THREE.ExtrudeGeometry(f, { depth: 0.5, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 1, curveSegments: 10 }).translate(7.1, -0.2, -0.25), RED, 0, 0, 0, { ry: a - PI / 2 }); }
    o.box(0.35, 3.3, 0.6, YEL, -ROOM.door - 0.05, 1.6, 7.55).box(0.35, 3.3, 0.6, YEL, ROOM.door + 0.05, 1.6, 7.55).box(ROOM.door * 2 + 0.5, 0.35, 0.6, YEL, 0, 3.3, 7.6); this.sign('LOGAN’S ROCKET', '#2b3372', '#ffd23f', 6.2, 1.15, 0, 4.55, 7.95, 0, this.shell);
    const hm = new THREE.Mesh(hull.geo(), this.paint); hm.castShadow = hm.receiveShadow = true; this.shell.add(hm);
    // what is under the floor and shows only in the air
    this.base.add(new THREE.LatheGeometry(pt([[3.2, -2.6], [4.2, -1.8], [7.5, -0.3]]), 36), 0x8f98aa, 0, 0, 0).cyl(3.2, 3.2, 0.05, INK, 0, -2.6, 0, {}, 30);
    this.fire = new THREE.Mesh(new Kit().cone(2.6, 9, 0xff7a1f, 0, -7, 0, { rx: PI }, 22).cone(1.5, 6, 0xffe27a, 0, -5.4, 0, { rx: PI }, 18).geo(), H0.litM); this.fire.visible = false; this.g.add(this.fire);
    // the red button
    this.k.cyl(0.62, 0.8, 0.9, 0xd8dce8, 0, 0.45, 0, {}, 22).add(new THREE.TorusGeometry(0.6, 0.09, 8, 26), YEL, 0, 0.92, 0, { rx: PI / 2 }); this.round(0, 0.45, 0, 0.75, 0.45); this.inn.add(this.button); this.part(new Kit().cyl(0.42, 0.42, 0.24, RED, 0, 0, 0, {}, 24).ball(0.42, RED, 0, 0.1, 0, { sy: 0.4 }), this.button); this.button.position.y = 1.02;
    this.use(0, 2.5, 0, 2.3, () => (H0.S.hold || this.flying || this.holding ? '' : 'Launch the rocket'), () => { const t = H0.now(); H0.tell('Logan', -1, t); this.launch(t); }, 'red button');
    this.plug = this.solid(0, 1.6, ROOM.r + 0.1, ROOM.door + 0.1, 1.7, 0.2, 0, false); this.hard(this.plug); this.plug.setEnabled(false);
  }
  /** seconds since the button */ get t() { return (this.H0.now() - this.t0) / 1000; } get flying() { const t = this.t; return t >= 0 && t < FLIGHT_S; }
  /** the button was pressed, here or in another browser */
  launch(t0: number) {
    const now = this.H0.now(); if (this.flying || !(Math.abs(now - t0) < FLIGHT.count * 1000)) return; this.t0 = Math.min(t0, now); this.said = -1; const { T, H0 } = this, kid = T.player, S = H0.S, p = kid.position; sfx('beep', { at: this.w(0, 1, 0), near: 20 });
    if (!this.within(p, -0.2)) return; if (S.hold) S.T.ui.toast('🚀 Hold on!', 2); // (whoever sits or lies in it stays there and comes along)
    const seat = S.hold; if (seat) { S.hold = null; seat.off(); } const q = kid.position; this.me0 = { x: q.x - this.x, y: 0, z: q.z - this.z }; if (Math.hypot(this.me0.x, this.me0.z) < 1.3) this.me0.z = 1.5; this.riding = true; kid.setSolid(false);
    const stop = (land: boolean) => { this.riding = false; kid.carry = null; kid.act = null; kid.setSolid(true); const o = land ? this.w(this.me0.x, 0.08, this.me0.z) : V(this.x, LAND + 0.6, this.z + ROOM.r + 5); kid.teleport(o.x, o.y, o.z, kid.facing); };
    let f = kid.facing; S.hold = { verb: '', how: 'homerocket', off: () => stop(false), step: (dt, x, y) => {
      const t = this.t; if (t >= FLIGHT_S || t < 0) { stop(true); T.sp.burst(this.w(0, 2, 0), 80, undefined, 6, 0.15, -3); T.ui.toast('🚀 Back home! What a flight!', 3); say('Back home! What a flight!'); return false; }
      const k = floatAt(t), yaw = T.cam.yaw, vx = x * Math.cos(yaw) - y * Math.sin(yaw), vz = -x * Math.sin(yaw) - y * Math.cos(yaw), m = this.me0; if (vx || vz) { m.x += vx * dt * 3.4; m.z += vz * dt * 3.4; f = Math.atan2(vx, vz); const r = Math.hypot(m.x, m.z), w = Math.max(1.3, Math.min(3.1, r)); if (r > 0.01) { m.x *= w / r; m.z *= w / r; } }
      m.y = k * (1.1 + Math.sin(t * 1.7) * 0.5); const p2 = this.w(m.x, m.y + 0.02, m.z); kid.carry = { x: p2.x, y: LAND + this.up + liftAt(t) + m.y + 0.02, z: p2.z, facing: f }; kid.act = { emo: t < FLIGHT.count ? 'wow' : 'laugh', cheer: k > 0.3 ? 0.9 : 0, spin: k > 0.99 ? Math.sin((t - FLIGHT.count - FLIGHT.up) * 0.8) * 1.4 : 0 }; return true;
    }, view: () => ({ p: this.w(this.me0.x * 0.5, 1 + this.me0.y * 0.6, this.me0.z * 0.5), h: f, v: 0, far: 3.5 }) };
  }
  override update(dt: number, t: number, p: THREE.Vector3, night: number) {
    const on = this.flying, s = this.t, { T } = this; this.lift = on ? liftAt(s) : 0; super.update(dt, t, p, night); const shut = on && !this.riding; if (shut !== this.plug.isEnabled()) this.plug.setEnabled(shut); // only when it changes: each call makes the physics look at everything here again
    this.button.position.y = on ? 0.94 : 1.02; this.fire.visible = on && s > 1.6 && s < FLIGHT_S - 0.3; const shake = on && (s < FLIGHT.count + 2 || s > FLIGHT_S - 2) ? 0.05 : 0; this.g.position.x = this.x + Math.sin(t * 61) * shake; this.g.position.z = this.z + Math.cos(t * 53) * shake; if (!on) return;
    const far = Math.hypot(p.x - this.x, p.z - this.z); if (this.fire.visible) { this.fire.scale.set(1, 0.75 + Math.sin(t * 40) * 0.12 + Math.random() * 0.12, 1); hum('fire', 0.8, 0.7, this.w(0, -3, 0)); }
    if (far < 160 && this.lift < 14 && s > 1.6 && Math.random() < dt * 30) { const a = Math.random() * TAU; T.sp.burst(V(this.x + Math.cos(a) * 8, LAND + 0.8, this.z + Math.sin(a) * 8), 2, [0xffffff, 0xe6e9f2, 0xffd9a0], 4, 0.5, 0.6); }
    const n = Math.floor(s); if (n !== this.said) { this.said = n; if (this.riding || far < 30) { if (n < 3) { T.ui.toast(`🚀 ${3 - n} ...`, 1.1); say(['Three!', 'Two!', 'One!'][n]); } if (n === 3) { say('Blast off!'); sfx('boom', { at: this.w(0, 0, 0), vol: 0.7 }); if (this.riding) T.cam.kick(0.1, 0.8); } } if (this.riding && n === FLIGHT.count + FLIGHT.up) say('We are floating! Look at the city down there!'); }
  }
  override after() {
    if (!this.flying) return; const kid = this.T.player; if (this.riding) kid.mesh.position.y = this.floorY + this.me0.y + 0.02;
    // the others arrive a moment late: put them on the floor of this moment, not of that one
    const was = LAND + this.up + liftAt(this.t - 0.16); for (const o of this.H0.others()) if (o.kid && Math.hypot(o.pos.x - this.x, o.pos.z - this.z) < ROOM.r && o.pos.y > was - 3 && o.pos.y < was + ROOM.h + 2) (o.kid.g as THREE.Object3D).position.y = this.floorY + Math.max(0, o.pos.y - was);
  }
  static readonly at = HOMES.Logan;
}
