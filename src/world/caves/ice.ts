// The ice cave: slippery ground, an ice slide with steps up to it, penguin monsters that slide
// about on their bellies, and Ugg the cave monster, frozen in a block of ice for ten thousand
// years. Held close, the fire stick melts it. Ugg then lives by a fire and never forgets a friend.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
import { noClimb } from '../../engine/thin';
import { monsterVoice } from '../../audio/voice';
import { Kit } from '../kit';
import { O, TAU, V, dice, turnTo, type Under } from '../under/base';
import { crystals } from '../under/decor';
import { cave, cell, floorAt } from './shape';
import type { Torches } from './torch';

const UGG = { x: 45, z: -82.5 }, NP = 7;
export function ice(U: Under, F: Torches, gift: (id: string) => boolean) {
  const C = cell('ice'), T = U.T, P = T.player, { k, lit } = U.zone('ice'), R = dice(77), fy = floorAt(C.x, C.z), voice = monsterVoice(40, 1.25);
  // ================= the ice on the ground, snow heaps and big crystals =================
  const im = new THREE.MeshStandardMaterial({ color: 0x9fdcff, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.62, depthWrite: false }), sheet = new THREE.Mesh(new THREE.CircleGeometry(14.2, 60).rotateX(-Math.PI / 2), im); { const p = sheet.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, floorAt(C.x + p.getX(i), C.z + p.getZ(i)) - fy + 0.06); } sheet.geometry.computeVertexNormals(); sheet.position.set(C.x, fy, C.z); sheet.receiveShadow = true; sheet.renderOrder = 1; sheet.userData.noCollide = true; U.root.add(sheet);
  for (let i = 0; i < 40; i++) { const a = R() * TAU, r = 14.8 + R() * 4, x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r, s = cave(x, z); if (s.d > -0.2 || s.path > 0.05) continue; k.ball(0.8 + R() * 1.1, 0xeef8ff, x, floorAt(x, z) - 0.1, z, { sy: 0.45 }); }
  for (const [a, r, n, s] of [[0.2, 16.6, 6, 1.5], [1.2, 16.8, 5, 1.2], [2.3, 16.8, 7, 1.7], [3.7, 17, 6, 1.4], [5.6, 16.8, 5, 1.2]]) { const x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r; if (cave(x, z).path > 0.05) continue; crystals(lit, x, floorAt(x, z) - 0.3, z, n, 0x6ac8f0, s * 0.8, (a * 10) | 0); U.round(x, floorAt(x, z) + 1, z, 0.9 * s, 1.4); }
  U.lamp(C.x - 9, fy + 4, C.z + 13, 0x7ad0ff, 0.8); U.lamp(C.x + 13, fy + 4, C.z - 8, 0x9ab8ff, 0.8); U.lamp(C.x + 10, fy + 6, C.z + 10, 0x7ad0ff, 0.7);

  // ================= the slide: steps up, a turn and a half down =================
  const TOPY = fy + 6.6, pts: THREE.Vector3[] = [];
  { // steps along the wall, then a landing
    const n = 17; for (let i = 0; i < n; i++) { const a = 0.62 + (i / (n - 1)) * 0.92, r = 15.1, x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r, y = fy + (i + 1) * (6.6 / n); k.box(2.3, 0.4, 1.15, i % 2 ? 0xc8e8f8 : 0xb4dcf2, x, y - 0.2, z, { ry: a }); k.box(1.9, Math.max(0.3, y - fy - 0.4), 0.9, 0x86b8d8, x, fy + (y - fy - 0.4) / 2 - 0.1, z, { ry: a }); U.solid(x, (y + fy) / 2 - 0.2, z, 1.15, (y - fy) / 2 + 0.2, 0.6, a); }
    const a = 1.72, x = C.x + Math.sin(a) * 14.4, z = C.z + Math.cos(a) * 14.4; k.cyl(2.3, 1.7, 0.5, 0xd8f0ff, x, TOPY - 0.25, z, {}, 18).cyl(1.5, 2.2, TOPY - fy, 0x86b8d8, x, fy + (TOPY - fy) / 2 - 0.4, z, {}, 11); U.round(x, TOPY - 0.3, z, 2.2, 0.3); U.round(x, fy + 2.8, z, 1.7, 3); pts.push(V(x, TOPY + 0.15, z));
    for (let i = 1; i <= 26; i++) { const u = i / 26, b = 1.95 + u * 7.4, r = 12.2 - u * 5.6 + Math.sin(u * Math.PI) * 0.6; pts.push(V(C.x + Math.sin(b) * r, TOPY + 0.15 - (6.45 * (u * 0.86 + 0.14 * u * u)), C.z + Math.cos(b) * r)); } }
  const curve = new THREE.CatmullRomCurve3(pts), SN = 150, A = Array.from({ length: SN + 1 }, (_, i) => curve.getPointAt(i / SN)), len = curve.getLength(), ew = 1.05;
  { // a half pipe of ice along it
    const pos: number[] = [], ix: number[] = [], up = V(0, 1, 0), M = 9; A.forEach((p, i) => { const d = A[Math.min(SN, i + 1)].clone().sub(A[Math.max(0, i - 1)]).normalize(), s = d.clone().cross(up).normalize(); for (let j = 0; j <= M; j++) { const a = (j / M - 0.5) * Math.PI * 1.06; pos.push(p.x + s.x * Math.sin(a) * ew, p.y + (1 - Math.cos(a)) * ew * 0.82 - 0.12, p.z + s.z * Math.sin(a) * ew); if (i < SN && j < M) { const b = i * (M + 1) + j; ix.push(b, b + 1, b + M + 1, b + 1, b + M + 2, b + M + 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8fd6ff, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.78, side: THREE.DoubleSide, emissive: 0x1a5a8a, emissiveIntensity: 0.35 })); m.receiveShadow = true; m.renderOrder = 2; m.userData.noCollide = true; U.root.add(m);
    for (let i = 12; i < SN - 14; i += 13) { const p = A[i]; k.cyl(0.13, 0.2, p.y - fy, 0x86b8d8, p.x, fy + (p.y - fy) / 2 - 0.2, p.z, {}, 7); } }
  let ride = -1, rv = 0, rides = 0; const seat = V(), nx = V();
  U.use(A[0].clone().add(V(0, 2.2, 0)), 2.6, () => (ride < 0 ? 'Slide down the ice' : ''), () => { ride = 0; rv = 3; P.setSolid(false); P.act = { emo: 'laugh' }; }, 'slide');
  U.ticks.push(() => {
    if (ride < 0) return; const dt = 1 / 60, i = Math.min(SN - 1, Math.floor((ride / len) * SN)), sl = (A[i].y - A[i + 1].y) / A[i].distanceTo(A[i + 1]); rv = Math.min(13, rv + (sl * 13 + 0.6) * dt); ride += rv * dt;
    if (ride >= len - 0.1) { const e = A[SN], b = A[SN - 1], h = Math.atan2(e.x - b.x, e.z - b.z); ride = -1; P.seat = null; P.setSolid(true); P.teleport(O.x + e.x + Math.sin(h) * 0.8, O.y + floorAt(e.x, e.z) + 0.15, O.z + e.z + Math.cos(h) * 0.8, h); P.knock(Math.sin(h) * 14, Math.cos(h) * 14); P.act = null; U.burst(e.clone().add(V(0, 0.5, 0)), 40, [0xffffff, 0xbfe8ff], 5, 0.13, -4); T.title?.(['Wheee!', 'So slippery!', 'Again!'][rides++ % 3]); if (U.find('slide')) F.says('My poor flame! That was FAST!'); return; }
    curve.getPointAt(ride / len, seat); curve.getPointAt(Math.min(1, ride / len + 0.02), nx); P.seat = { x: O.x + seat.x, y: O.y + seat.y - 0.02, z: O.z + seat.z, facing: Math.atan2(nx.x - seat.x, nx.z - seat.z), legsOut: true };
    if (Math.random() < 0.3) U.burst(seat, 1, [0xffffff, 0xbfe8ff], 1.4, 0.09, -2);
  });
  const view = { p: V(), h: 0, v: 0, far: 2.6 }; U.steps.push(() => { if (ride >= 0) { view.p.copy(seat).add(O).add(V(0, 1.2, 0)); view.h = Math.atan2(nx.x - seat.x, nx.z - seat.z); view.v = rv; U.view = v0; } else if (U.view === v0) U.view = null; }); const v0 = () => view;

  // ================= penguin monsters on their bellies =================
  const pk = new Kit(); pk.ball(0.34, 0x3a6ac8, 0, 0.3, 0, { sz: 1.55, sy: 0.88 }).ball(0.28, 0xffffff, 0, 0.23, 0.08, { sz: 1.6, sy: 0.8 }).ball(0.26, 0x3a6ac8, 0, 0.46, 0.5).ball(0.2, 0xffffff, 0, 0.42, 0.6, { sz: 0.75 }).ball(0.09, 0xffffff, -0.09, 0.56, 0.68).ball(0.09, 0xffffff, 0.09, 0.56, 0.68).ball(0.045, 0x15121f, -0.09, 0.57, 0.76).ball(0.045, 0x15121f, 0.09, 0.57, 0.76).cone(0.075, 0.18, 0xffa02e, 0, 0.44, 0.84, { rx: Math.PI / 2 }, 8); for (const s of [-1, 1]) pk.ball(0.2, 0x2f58b0, s * 0.38, 0.26, 0, { sx: 0.95, sy: 0.22, sz: 0.55, rz: -s * 0.25 }).ball(0.13, 0xffa02e, s * 0.13, 0.17, -0.55, { sy: 0.4, sz: 1.3 }).cone(0.06, 0.2, 0xffd23f, s * 0.12, 0.72, 0.48, { rz: -s * 0.3 }, 7);
  const peng = new THREE.InstancedMesh(pk.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), NP); peng.castShadow = true; peng.frustumCulled = false; peng.userData.noCollide = peng.userData.noHide = true; U.root.add(peng); const PG = Array.from({ length: NP }, (_, i) => ({ x: C.x + Math.sin(i * 0.9) * (3 + i), z: C.z + Math.cos(i * 0.9) * (3 + i), h: i * 1.7, v: 2 + R() * 2, sp: 0, size: 0.9 + R() * 0.5, hop: 0 }));

  // ================= Ugg =================
  const uy = floorAt(UGG.x, UGG.z), ugg = makeMonster({ color: 0xa8683a, belly: 0xe8c08a, shape: 'pear', eyes: 2, top: 'tuft', brows: true, teeth: 'gap', fur: true, furLen: 0.14, size: 1.25 }); ugg.g.position.set(UGG.x, uy, UGG.z); U.root.add(ugg.g);
  { const w = new Kit(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; w.ball(0.2, i % 2 ? 0xf0b43a : 0xe0a02a, Math.sin(a) * 0.66, 0.34, Math.cos(a) * 0.62, { sy: 1.1 }).ball(0.07, 0x4a2c14, Math.sin(a + 0.1) * 0.8, 0.36, Math.cos(a + 0.1) * 0.76); } w.add(new THREE.CapsuleGeometry(0.06, 0.5, 4, 8), 0xfff6e0, 0.05, ugg.top * 0.8 + 0.12, 0.1, { rz: Math.PI / 2 }).ball(0.09, 0xfff6e0, -0.26, ugg.top * 0.8 + 0.17, 0.1).ball(0.09, 0xfff6e0, -0.26, ugg.top * 0.8 + 0.07, 0.1).ball(0.09, 0xfff6e0, 0.36, ugg.top * 0.8 + 0.17, 0.1).ball(0.09, 0xfff6e0, 0.36, ugg.top * 0.8 + 0.07, 0.1); const o = w.mesh(ugg.g, { roughness: 0.9 }); o.userData.noCollide = true; }
  const block = new THREE.Group(), bm = new THREE.MeshPhysicalMaterial({ color: 0xa8e0ff, roughness: 0.08, transparent: true, opacity: 0.5, emissive: 0x2a7ab0, emissiveIntensity: 0.25, depthWrite: false, side: THREE.DoubleSide }), bg = new THREE.BoxGeometry(3.1, 3.9, 2.8, 5, 6, 5); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = 1 - 0.1 * Math.max(Math.abs(x) / 1.55, Math.abs(z) / 1.4) * Math.max(0, y / 1.95) - 0.14 * (Math.abs(x) / 1.55) * (Math.abs(z) / 1.4); p.setXYZ(i, x * s + Math.sin(y * 3 + z * 2) * 0.06, y * (1 - 0.05 * Math.abs(x)), z * s + Math.sin(x * 3 + y) * 0.06); } bg.computeVertexNormals(); }
  const bx = new THREE.Mesh(bg, bm); bx.position.y = 1.85; bx.renderOrder = 4; bx.userData.noCollide = true; block.add(bx); block.position.set(UGG.x, uy, UGG.z); U.root.add(block);
  const wall = U.solid(UGG.x, uy + 1.8, UGG.z, 1.45, 1.8, 1.3), body = U.round(UGG.x, uy + 1, UGG.z, 0.8, 1); noClimb.add(wall.handle); noClimb.add(body.handle);
  let melt = U.has('ugg') ? 1 : 0, joy = 0, talk = 0, line = (Math.random() * 6) | 0, said = false, greeted = false, drip = 0; if (melt) wall.setEnabled(false);
  const fire = F.add(UGG.x + 3, UGG.z + 2.4, { bowl: true, lit: melt >= 1, onLit: undefined }), says = (s: string, secs?: number) => { talk = 1 + s.length * 0.06; U.tell('🦴', s, voice, secs); };
  const LINES = ['Ugg like fire. Ugg like YOU!', 'Long ago, Ugg have pet. Pet was big. Pet eat Ugg\'s hat.', 'Ugg invent wheel! Then wheel roll away. Bye bye, wheel.', 'What is a CAR? Is it a fast rock?', 'Ugg sleep ten thousand years. Ugg STILL sleepy.', 'Yeti is Ugg\'s cousin. Yeti snore like thunder. Hee hee!'];
  U.use(V(UGG.x, uy + 3.6, UGG.z + 0.6), 3.6, () => (melt < 1 || joy > 2.4 ? '' : 'Talk to Ugg'), () => { joy = 1.6; says(LINES[line++ % LINES.length]); }, 'Ugg');
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), yy = V(0, 1, 0), pp = V(), ss2 = V();
  U.steps.push((dt, t, me) => {
    const d = Math.hypot(me.x - UGG.x, me.z - UGG.z), dc = Math.hypot(me.x - C.x, me.z - C.z); if (dc > 62) return; joy = Math.max(0, joy - dt); talk = Math.max(0, talk - dt);
    if (melt < 1 && d < 7.5 && !said) { said = true; F.says('Somebody is inside the ice! Hold me close to it!'); }
    if (melt < 1 && F.lit && d < 4.2) { melt = Math.min(1, melt + dt / 5.5); if ((drip -= dt) < 0) { drip = 0.07; const a = Math.random() * TAU; U.burst(V(UGG.x + Math.sin(a) * 1.5, uy + 0.5 + Math.random() * 3 * (1 - melt), UGG.z + Math.cos(a) * 1.4), 1, [0xbfe8ff, 0xffffff], 0.8, 0.12, -5); }
      if (melt >= 1) { wall.setEnabled(false); joy = 6; U.burst(V(UGG.x, uy + 1.6, UGG.z), 90, [0xbfe8ff, 0xffffff, 0x7ad0ff], 6.5, 0.17, -6); T.cam.kick(0.1, 0.5); T.title?.('Hello, Ugg!'); says('UGG! Ugg sleep long, long time! Brrr! Thank you, fire friend!', 5); if (U.find('ugg')) { gift('suit-cave'); setTimeout(() => { T.pay(12); T.ui.toast('🦴 Ugg gives you a real cave suit and 12 coins! The suit is in your closet.', 5); }, 5600); } setTimeout(() => F.light(fire), 1500); } }
    if (melt >= 1 && !greeted && d < 9 && joy <= 0) { greeted = true; joy = 2; says('Fire friend is back! Ugg remember YOU!'); }
    // the block gets smaller from the top, cracked and wet
    block.visible = melt < 1; const w = 1 - melt * 0.22; block.scale.set(w, 1 - melt * 0.55, w); bm.opacity = 0.5 - melt * 0.16; if (melt > 0 && melt < 1 && F.lit && d < 4.2) block.position.x = UGG.x + Math.sin(t * 40) * 0.02; const h = Math.atan2(me.x - UGG.x, me.z - UGG.z); if (melt >= 1) ugg.g.rotation.y = turnTo(ugg.g.rotation.y, d < 12 ? h : Math.sin(t * 0.3) * 0.6, dt * 4);
    if (melt < 1) poseMonster(ugg, 0.4 + (melt > 0.6 ? Math.sin(t * 34) * 0.02 : 0), { emo: 'wow', waveL: 0.9 }); else poseMonster(ugg, t, { emo: joy > 0 ? 'laugh' : 'happy', cheer: joy > 2 ? 1 : 0, hop: joy > 3 ? Math.abs(Math.sin(t * 7)) * 0.5 : 0, talk: talk > 0 ? 0.7 : 0, waveR: d < 9 && joy <= 0 ? 0.7 : 0 });
    // penguins: slide, turn at the edge, spin when they bump into the child
    PG.forEach((p, i) => { p.sp *= Math.exp(-1.1 * dt); p.hop = Math.max(0, p.hop - dt); p.h += (Math.sin(t * 0.5 + i * 2) * 0.5 + p.sp) * dt; const hx = Math.sin(p.h), hz = Math.cos(p.h); p.x += hx * p.v * dt; p.z += hz * p.v * dt; const dx = p.x - C.x, dz = p.z - C.z, r = Math.hypot(dx, dz); if (r > 11.4 && dx * hx + dz * hz > 0) p.h += dt * 5 * (hx * dz - hz * dx > 0 ? 1 : -1); if (r > 13) { p.x = C.x + (dx / r) * 13; p.z = C.z + (dz / r) * 13; } const ex = p.x - me.x, ez = p.z - me.z, el = Math.hypot(ex, ez); if (el < 1.1 && ride < 0 && p.hop <= 0) { p.h = Math.atan2(ex, ez); p.sp = 9; p.v = 6; p.hop = 0.8; U.burst(V(p.x, fy + 0.7, p.z), 8, [0xffffff, 0xbfe8ff], 2.4, 0.09, -3); if (i === 0) T.title?.('Squeak!'); } p.v += (2.4 + i * 0.25 - p.v) * dt * 0.8;
      peng.setMatrixAt(i, mm.compose(pp.set(p.x, floorAt(p.x, p.z) + 0.02 + Math.sin(Math.min(1, p.hop / 0.8) * Math.PI) * 0.7, p.z), q.setFromAxisAngle(yy, p.h + p.sp * 0.8), ss2.setScalar(p.size))); }); peng.instanceMatrix.needsUpdate = true;
  });
  return { slip: (x: number, z: number) => 0.93 * (1 - THREE.MathUtils.smoothstep(Math.hypot(x - C.x, z - C.z), 12.6, 14.6)), get melt() { return melt; }, get riding() { return ride >= 0; }, off: () => { if (ride >= 0) ride = len; }, ugg: UGG, top: A[0], fire };
}
