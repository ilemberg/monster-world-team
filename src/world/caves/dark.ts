// The dark hall: a deep crack with a hanging bridge, and a wind that blows the fire stick out. In
// the dark one sees only eyes: the Gloomies, little fluffy shadows who hide all over the caves.
// In firelight they turn out to be the friendliest things down here. Once found they hop along
// behind the child, and they glow a little when the fire is out.
import * as THREE from 'three';
import { noClimb } from '../../engine/thin';
import { Kit } from '../kit';
import { O, TAU, V, dice, type Under } from '../under/base';
import { CRACK, cave, cell, floorAt } from './shape';
import type { Torches } from './torch';

/** where the ten hide */
const HIDE: [number, number][] = [[-6.6, 1.6], [9.6, -46.5], [-38.5, -24], [46.5, -18], [-6.4, -84.5], [-57, -80], [58, -80], [-13, -109], [12.5, -136], [-14, -174]];
const COL = [0x6a4ab8, 0x3a5ab8, 0x8a3a9a, 0x3a7a9a, 0x5a4a9a, 0x9a3a6a, 0x3a8a7a, 0x4a4ac8, 0x7a5ac8, 0xb84a7a];
export function dark(U: Under, F: Torches, gift: (id: string) => boolean) {
  const C = cell('dark'), T = U.T, P = T.player, { k, lit } = U.zone('dark'), R = dice(505), y0 = floorAt(0, CRACK.z1 + 1.6), y1 = floorAt(0, CRACK.z0 - 1.6), za = CRACK.z1 + 1.3, zb = CRACK.z0 - 1.3, L = za - zb;
  // ================= the bridge =================
  const at = (u: number) => V(0, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 0.55 + 0.12, za - L * u), planks = 26, rope = 0xc9a878;
  for (let i = 0; i < planks; i++) { const u = (i + 0.5) / planks, p = at(u); if (i === 9 || i === 17) continue; k.box(5.2 + (R() - 0.5) * 0.3, 0.1, 0.42, [0x9a7048, 0x8a6240, 0xa87c52][i % 3], p.x, p.y, p.z, { rz: (R() - 0.5) * 0.06, rx: Math.cos(u * Math.PI) * 0.13 }); }
  for (const s of [-1, 1]) { for (const [z, y] of [[za + 0.3, y0], [zb - 0.3, y1]]) { k.cyl(0.14, 0.18, 2.1, 0x6b4a30, s * 2.78, y + 0.9, z, {}, 9).ball(0.19, 0xd8c29a, s * 2.78, y + 1.95, z); } for (const h of [0.12, 1.15]) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const p = at(i / 8); return V(s * 2.72, p.y + h - (h > 1 ? Math.sin((i / 8) * Math.PI) * 0.25 : 0), p.z); })); k.add(new THREE.TubeGeometry(c, 26, 0.045, 6), rope); } for (let i = 1; i < 12; i++) { const p = at(i / 12); k.cyl(0.02, 0.02, 1.0, rope, s * 2.72, p.y + 0.6, p.z, {}, 4); } noClimb.add(U.solid(s * 2.86, (y0 + y1) / 2 + 0.6, (za + zb) / 2, 0.08, 1.2, L / 2).handle); }
  for (let i = 0; i < 6; i++) { const a = at(i / 6), b = at((i + 1) / 6), m = a.clone().add(b).multiplyScalar(0.5), c = U.solid(0, m.y - 0.1, m.z, 2.72, 0.14, a.distanceTo(b) / 2 + 0.05), t = Math.atan2(a.y - b.y, L / 6); c.setRotationWrtParent({ x: Math.sin(t / 2), y: 0, z: 0, w: Math.cos(t / 2) }); }
  // far below: a mist that glows, and glowing mushrooms
  for (let i = 0; i < 30; i++) { const x = (R() - 0.5) * 32, z = (CRACK.z0 + CRACK.z1) / 2 + (R() - 0.5) * 7; if (cave(x, z).d > -1.5) continue; const y = floorAt(x, z), h = 0.5 + R() * 1.2; k.cyl(0.06, 0.09, h, 0xc8d8e8, x, y + h / 2, z, {}, 6); lit.add(new THREE.SphereGeometry(0.34 + R() * 0.2, 12, 6, 0, TAU, 0, Math.PI / 2), [0x4a8aff, 0x3ae0d0, 0x8a6aff][i % 3], x, y + h - 0.05, z, { sy: 0.7 }); }
  U.lamp(-7, y0 - 9, -121, 0x3a9aff, 1.1); U.lamp(8, y0 - 9, -121, 0x3ae0d0, 1.1);
  // fire bowls on both sides: this is where Cinder comes back
  F.add(4.6, -109.5, { bowl: true, lit: true, k: 0.8 }); F.add(-4.4, -133.4, { bowl: true, lit: true, k: 0.8 });

  // ================= the wind =================
  const GN = 60, gust = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 0.022), new THREE.MeshBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, fog: false }), GN); gust.frustumCulled = false; gust.userData.noCollide = gust.userData.noHide = true; gust.visible = false; U.root.add(gust); const gs = Array.from({ length: GN }, () => ({ x: (R() - 0.5) * 34, y: R() * 6, z: (R() - 0.5) * 13, v: 9 + R() * 9 }));
  let told = 0, fell = false; const mid = (CRACK.z0 + CRACK.z1) / 2;
  U.ticks.push((p, me) => {
    const over = Math.abs(me.x) < 20 && me.z < CRACK.z1 + 0.4 && me.z > CRACK.z0 - 0.4;
    if (over && F.lit && me.y < y0 + 4) { F.blow(); if (!told++) { F.says('Brrr! The wind blew me out! Go over the bridge. There is fire on the other side!', 5); } }
    // into the crack: something soft throws the child right back up
    if (!fell && me.y < y0 - 9 && Math.abs(me.z - mid) < 9) { fell = true; const back = me.z > mid || !p ? V(O.x, O.y + y0 + 0.3, O.z + za + 2.6) : V(O.x, O.y + y1 + 0.3, O.z + zb - 2.6); U.burst(V(me.x, me.y, me.z), 40, [0x4a8aff, 0x3ae0d0, 0xffffff], 5, 0.14, -2); T.title?.('BOING!'); p.act = { emo: 'laugh', cheer: 1 }; p.hopTo(back, 1.5, 7); giggle = 3; setTimeout(() => { p.act = null; fell = false; }, 1800); }
  });

  // ================= the Gloomies =================
  const gk = new Kit(); { const r = dice(9); gk.ball(0.34, 0xffffff, 0, 0.36, 0); for (let i = 0; i < 70; i++) { const y = 1 - (i / 69) * 1.9, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = V(Math.cos(a) * q, y, Math.sin(a) * q); if (d.z > 0.72 && Math.abs(d.y) < 0.5) continue; const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); gk.cone(0.075, 0.2 + r() * 0.1, i % 3 ? 0xffffff : 0xd8d0f0, d.x * 0.39, 0.36 + d.y * 0.39, d.z * 0.39, { rx: e.x, ry: e.y, rz: e.z }, 5); } for (const s of [-1, 1]) gk.ball(0.09, 0xffd8a8, s * 0.15, 0.06, 0.1, { sy: 0.6, sz: 1.3 }).cone(0.07, 0.24, 0xffe8b0, s * 0.17, 0.75, 0, { rz: -s * 0.35 }, 7); gk.add(new THREE.TorusGeometry(0.075, 0.018, 5, 12, Math.PI), 0x2a1838, 0, 0.29, 0.36, { rx: 0.15, rz: Math.PI }); }
  const N = HIDE.length, body = new THREE.InstancedMesh(gk.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), N); body.castShadow = true;
  const ek = new Kit(); for (const s of [-1, 1]) ek.ball(0.105, 0xfff6c8, s * 0.13, 0.43, 0.31, { sz: 0.6 }); const eyes = new THREE.InstancedMesh(ek.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), N), nk = new Kit(); for (const s of [-1, 1]) nk.ball(0.05, 0x120a20, s * 0.13, 0.43, 0.37, { sz: 0.5 }); const pup = new THREE.InstancedMesh(nk.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), N);
  for (const o of [body, eyes, pup]) { o.frustumCulled = false; o.userData.noCollide = o.userData.noHide = true; U.root.add(o); }
  COL.forEach((c, i) => { body.setColorAt(i, new THREE.Color(c)); eyes.setColorAt(i, new THREE.Color(1, 1, 1)); });
  const G = HIDE.map(([x, z], i) => { const f = U.has('g' + i); return { x: f ? Math.sin(i * 2.4) * 2 : x, z: f ? 4 + Math.cos(i * 2.4) * 1.5 : z, h: 0, found: f, hop: R() * 6, joy: 0, y: floorAt(f ? 0 : x, f ? 4 : z), bl: R() * 4, peek: 0 }; }), trail: THREE.Vector3[] = [];
  const count = () => G.filter((g) => g.found).length; let giggle = 0; const sideP = V(); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), s = V(), p = V(), c = new THREE.Color(), WHO = ['Boo! Oh! You are nice!', 'Hee hee! You found me!', 'Light! It tickles!', 'Do not be scared. I am only fluff!', 'Can I come with you?', 'I was hiding from YOU!', 'My ears are cold. Hug?', 'We are the Gloomies!', 'Wow, you are brave!', 'I like your fire!'];
  U.steps.push((dt, t, me) => {
    giggle = Math.max(0, giggle - dt);
    // the wind shows only by the crack
    const near = Math.abs(me.z - mid) < 24; gust.visible = near; if (near) { gs.forEach((g, i) => { g.x += g.v * dt; if (g.x > 17) { g.x = -17; g.y = R() * 6; g.z = (R() - 0.5) * 13; } const w = 1 - Math.abs(g.x) / 17; m.makeScale(0.5 + w, 1, 1).setPosition(g.x, y0 + 0.2 + g.y + Math.sin(g.x * 0.4 + i) * 0.4, mid + g.z); gust.setMatrixAt(i, m); }); gust.instanceMatrix.needsUpdate = true; }
    // the way the child came, for those who hop along
    if (!trail.length || trail[0].distanceToSquared(me) > 0.5) { trail.unshift(me.clone()); if (trail.length > 60) trail.pop(); }
    let n = 0; G.forEach((g, i) => {
      const dx = me.x - g.x, dz = me.z - g.z, d = Math.hypot(dx, dz);
      if (!g.found) { g.h = Math.atan2(dx, dz); g.peek = d < 9 ? 1 : 0; if (F.lit && d < 3.4 && Math.abs(me.y - g.y) < 4) { g.found = true; g.joy = 2.2; U.find('g' + i); const k2 = count(); U.burst(V(g.x, g.y + 0.8, g.z), 26, [COL[i], 0xffffff, 0xffe8a0], 3.4, 0.11, -2); U.tell('👀', WHO[(k2 - 1) % WHO.length], { pitch: 1.95, rate: 1.15 }, 3.4); T.pay(1); if (k2 === N && U.find('gloomies')) { gift('gloomy'); setTimeout(() => { T.pay(15); T.sp.firework(P.position.clone().add(V(0, 5, 0))); T.ui.toast('👀 You found all ten Gloomies! One of them wants to sit on your head. Look in your closet! 15 coins!', 6); }, 3600); } else setTimeout(() => T.ui.toast(`👀 ${count()} of ${N} Gloomies`, 2.4), 3500); } }
      else { const my = n++, gap = 2 + my * 2, at0 = Math.min(trail.length - 1, gap), w0 = trail[at0] ?? me, w1 = trail[Math.max(0, at0 - 2)] ?? me, wd = Math.atan2(w1.x - w0.x, w1.z - w0.z), free = w0.z > CRACK.z1 + 3 || w0.z < CRACK.z0 - 3, side = free ? (my % 2 ? 1 : -1) * (1.7 + (my % 4 > 1 ? 1 : 0)) : 0, w = side && cave(w0.x + Math.cos(wd) * side, w0.z - Math.sin(wd) * side).d < -0.6 ? sideP.set(w0.x + Math.cos(wd) * side, 0, w0.z - Math.sin(wd) * side) : w0, tx = w.x - g.x, tz = w.z - g.z, l = Math.hypot(tx, tz); if (l > 45) { g.x = w.x; g.z = w.z; } const go = l > 0.7 && g.joy <= 0 ? Math.min(12, l * 3) : 0; if (go) { g.x += (tx / l) * go * dt; g.z += (tz / l) * go * dt; g.h += Math.atan2(Math.sin(Math.atan2(tx, tz) - g.h), Math.cos(Math.atan2(tx, tz) - g.h)) * Math.min(1, dt * 9); g.hop += dt * (7 + go * 0.5); } else { g.h += Math.atan2(Math.sin(Math.atan2(dx, dz) - g.h), Math.cos(Math.atan2(dx, dz) - g.h)) * Math.min(1, dt * 5); g.hop += dt * (g.joy > 0 || giggle > 0 ? 11 : Math.sin(t * 0.4 + i * 3) > 0.7 ? 6 : 0); } g.joy = Math.max(0, g.joy - dt); }
      const over = g.z < CRACK.z1 + 0.5 && g.z > CRACK.z0 - 0.5, fy = over ? at(THREE.MathUtils.clamp((za - g.z) / L, 0, 1)).y : floorAt(g.x, g.z); if (over) g.x += (THREE.MathUtils.clamp(g.x, -1, 1) - g.x) * Math.min(1, dt * 12); g.y += (fy - g.y) * Math.min(1, dt * 16); const up = Math.abs(Math.sin(g.hop)) * (g.joy > 0 ? 0.7 : 0.32) * (g.found ? 1 : 0), sq = g.found ? 1 - Math.max(0, 0.15 - up) * 0.9 : 1, size = 1.25 + (i % 3) * 0.16;
      e.set(0, g.h + (g.joy > 0 ? Math.sin(t * 9) * 0.5 : 0), Math.sin(t * 2 + i) * 0.06); q.setFromEuler(e); m.compose(p.set(g.x, g.y + up, g.z), q, s.set(size / sq, size * sq, size / sq)); body.setMatrixAt(i, m); g.bl -= dt; if (g.bl < -0.13) g.bl = 1.6 + R() * 3; if (g.bl < 0) { m.compose(p.set(g.x, g.y + up + size * 0.4, g.z), q, s.set(size, size * 0.12, size)); } eyes.setMatrixAt(i, m); pup.setMatrixAt(i, m);
      body.setColorAt(i, c.set(COL[i]).multiplyScalar(F.lit ? 1 : g.found ? 1.6 : 0.5));
    });
    for (const o of [body, eyes, pup]) o.instanceMatrix.needsUpdate = true; body.instanceColor!.needsUpdate = true; F.dim = 7 + n * 1.6; void C;
  });
  return { G, count, za, zb, y0, y1 };
}
