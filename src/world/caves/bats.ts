// The bats' ballroom: a high dark hall with four big fire bowls. When all four burn, the bats that
// sleep under the roof wake up and have a party to the song that plays, with a crystal ball and
// spots of light running over the floor. The child can dance along.
import * as THREE from 'three';
import { Kit } from '../kit';
import { O, TAU, V, dice, type Under } from '../under/base';
import { crystals } from '../under/decor';
import { cave, cell, floorAt, roofAt } from './shape';
import type { Torches, Fire } from './torch';

const N = 46, DOTS = 84;
export function bats(U: Under, F: Torches, gift: (id: string) => boolean) {
  const C = cell('bats'), T = U.T, { k, lit } = U.zone('bats'), R = dice(311), fy = floorAt(C.x, C.z), top = roofAt(C.x, C.z);
  const uB = { uT: { value: 0 }, uAwake: { value: 0 } };
  // ================= one bat, drawn many times =================
  const bk = new Kit(); bk.ball(0.2, 0xffffff, 0, 0, 0, { sy: 1.15 }).ball(0.15, 0xf0d8e8, 0, -0.03, 0.09, { sy: 1.1, sz: 0.7 }); for (const s of [-1, 1]) { bk.cone(0.075, 0.2, 0xffffff, s * 0.1, 0.25, 0, { rz: -s * 0.2 }, 8).ball(0.052, 0xfffbe8, s * 0.07, 0.07, 0.165).ball(0.026, 0x120a18, s * 0.07, 0.07, 0.21).cone(0.016, 0.05, 0xffffff, s * 0.03, -0.055, 0.2, { rx: Math.PI }, 5).ball(0.035, 0xf08a6a, s * 0.06, -0.22, 0.03); }
  for (const s of [-1, 1]) { const w = new THREE.Shape(); w.moveTo(0.1, 0.1); w.quadraticCurveTo(0.42, 0.34, 0.82, 0.24); w.quadraticCurveTo(0.8, 0.02, 0.86, -0.16); w.quadraticCurveTo(0.66, -0.1, 0.56, -0.24); w.quadraticCurveTo(0.42, -0.12, 0.3, -0.22); w.quadraticCurveTo(0.2, -0.1, 0.1, -0.1); const g = new THREE.ShapeGeometry(w, 5); if (s < 0) g.scale(-1, 1, 1); bk.add(g, 0xd8b8d8, 0, 0, -0.02); }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: 0x2a1836, emissiveIntensity: 0.5 });
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uB); sh.vertexShader = 'uniform float uT, uAwake;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float ww = max(0.0, abs(position.x) - 0.17), ph = instanceMatrix[3].x * 2.0 + instanceMatrix[3].z, an = mix(1.45, sin(uT * 15.0 + ph) * 0.85, uAwake); if (ww > 0.0 && position.y < 0.36) { transformed.x = sign(position.x) * (0.17 + ww * cos(an) * mix(0.35, 1.0, uAwake)); transformed.z += ww * sin(an) * mix(0.7, 0.35, uAwake); transformed.y += ww * sin(an) * uAwake * 0.9; } }`); }; mat.customProgramCacheKey = () => 'cave-bat';
  const flock = new THREE.InstancedMesh(bk.geo(), mat, N); flock.frustumCulled = false; flock.userData.noCollide = flock.userData.noHide = true; U.root.add(flock);
  const list = Array.from({ length: N }, (_, i) => { let x = 0, z = 0; for (let q = 0; q < 20; q++) { const a = R() * TAU, r = 2.5 + R() * 11.5; x = C.x + Math.sin(a) * r; z = C.z + Math.cos(a) * r; if (cave(x, z).d < -2.5) break; } flock.setColorAt(i, new THREE.Color([0x8a5ad8, 0x5a4aa8, 0xb05ab8, 0x4a6ab8, 0x7a4a6a][i % 5])); const ring = i % 3; return { home: V(x, roofAt(x, z) - 0.35, z), turn: R() * TAU, size: 1 + R() * 0.7, ring, a: (i / N) * TAU * 3 + R(), r: [4.4, 7.6, 11][ring] + R() * 1.2, h: [6.4, 8.6, 5.2][ring] + R() * 1.8, v: [0.75, -0.5, 0.4][ring], wake: R() * 1.6, p: V(x, roofAt(x, z) - 0.35, z), dizzy: 0 }; });

  // ================= the ball and its spots of light =================
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 3), new THREE.MeshStandardMaterial({ color: 0xe8e4ff, metalness: 0.85, roughness: 0.14, flatShading: true, emissive: 0x6a5aff, emissiveIntensity: 0.15 })); const rope = new THREE.Mesh(new Kit().cyl(0.035, 0.035, 1, 0xc9b2e8, 0, 0.5, 0, {}, 6).geo(), new THREE.MeshStandardMaterial({ vertexColors: true })); ball.userData.noCollide = rope.userData.noCollide = true; U.root.add(ball, rope);
  const dm = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.42, 14).rotateX(-Math.PI / 2), dm, DOTS); dots.frustumCulled = false; dots.renderOrder = 3; dots.userData.noCollide = dots.userData.noHide = true; dots.visible = false; U.root.add(dots);
  const dirs = Array.from({ length: DOTS }, (_, i) => { const y = -0.16 - (i / DOTS) * 0.8, r = Math.sqrt(1 - y * y), a = i * 2.39996; dots.setColorAt(i, new THREE.Color().setHSL((i * 0.137) % 1, 0.9, 0.55)); return V(Math.sin(a) * r, y, Math.cos(a) * r); });
  const glow = U.lamp(C.x, fy + 9, C.z, 0xb890ff, 0);

  // ================= the hall =================
  for (const [a, r, n, s, c] of [[0.5, 15.4, 6, 1.2, 0xa06aff], [2.5, 15.2, 5, 1.0, 0x6a7aff], [3.9, 15.5, 6, 1.3, 0xd06aff], [5.3, 15, 5, 1.1, 0x7a5aff]]) { const x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r; if (cave(x, z).path < 0.05) crystals(lit, x, floorAt(x, z) - 0.2, z, n, c, s * 0.7, (a * 10) | 0); }
  // a dance floor of flat stones
  for (let i = 0; i < 44; i++) { const a = i * 2.39996, r = 0.95 * Math.sqrt(i) * 1.05, x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r; k.cyl(0.62 + R() * 0.12, 0.7, 0.14, [0x8a74b0, 0x7a649e, 0x9a84c0][i % 3], x, floorAt(x, z) + 0.05, z, { ry: R() * 3 }, 7); }
  let on = U.has('party'), awake = 0, drop = on ? 1 : 0, dance = 0, hi = 0; const need = () => 4 - bowls.filter((b) => b.lit).length;
  const bowls: Fire[] = [0.8, 2.36, 3.93, 5.5].map((a, i) => { const x = C.x + Math.sin(a) * 11.6, z = C.z + Math.cos(a) * 11.6; return F.add(x, z, { bowl: true, id: undefined, lit: on, color: [0xff9a3c, 0xff7ab8, 0x9a8aff, 0xffd23f][i], onLit: () => { if (on) return; const n = need(); if (n) { F.says(n === 3 ? 'One fire! Three more. I hear something up there...' : `${n} more ${n === 1 ? 'fire' : 'fires'}!`); return; } start(); } }); });
  const start = () => { on = true; T.title?.('BAT PARTY!'); T.cam.kick(0.08, 0.5); for (let i = 0; i < 4; i++) setTimeout(() => T.sp.firework(V(C.x + (R() - 0.5) * 14, fy + 8 + R() * 3, C.z + (R() - 0.5) * 14).add(O)), i * 420); setTimeout(() => { U.tell('🦇', 'Eek eek! Light! Music! Now we can dance!', { pitch: 1.9, rate: 1.2 }); }, 900); if (U.find('party')) { gift('batears'); setTimeout(() => { T.pay(10); T.ui.toast('🦇 The bats give you bat ears and 10 coins! The ears are in your closet.', 5); }, 5200); } };
  U.use(V(C.x, fy + 2.4, C.z), 6.5, () => (!on ? '' : dance > 0 ? '' : 'Dance with the bats'), () => { dance = 7; hi = 0; }, 'dance');

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), s = V(), to = V();
  U.steps.push((dt, t, me) => {
    const d = Math.hypot(me.x - C.x, me.z - C.z); flock.visible = ball.visible = rope.visible = d < 60; if (d > 60) { dots.visible = false; return; }
    uB.uT.value = t; awake += ((on ? 1 : 0) - awake) * Math.min(1, dt * 1.2); uB.uAwake.value = THREE.MathUtils.smoothstep(awake, 0.05, 0.6); drop += ((on ? 1 : 0) - drop) * Math.min(1, dt * 0.9);
    const beat = T.beat?.(t) ?? t * 2, pulse = Math.max(0, 1 - (beat % 1) * 2.2), by = top - 2.2 - drop * (top - fy - 11.5); ball.position.set(C.x, by, C.z); ball.rotation.y = t * 0.6; rope.position.copy(ball.position); rope.scale.y = top - by + 1; (ball.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.1 + drop * (0.35 + pulse * 0.6); glow.k = drop * (0.9 + pulse * 0.7); glow.c.setHSL((beat * 0.0625) % 1, 0.7, 0.68);
    list.forEach((b, i) => {
      const u = THREE.MathUtils.clamp((awake * 3.2 - b.wake) / 1.2, 0, 1), f = u * u * (3 - 2 * u); b.a += b.v * dt * (0.6 + 0.4 * f); to.set(C.x + Math.sin(b.a) * b.r, fy + b.h + Math.sin(beat * Math.PI + i) * 0.35 + Math.sin(t * 0.7 + i) * 0.5, C.z + Math.cos(b.a) * b.r);
      // now and then the whole ring swoops low over the child
      const sw = on && b.ring === ((beat / 16) | 0) % 3 ? Math.max(0, Math.sin(((beat % 16) / 16) * Math.PI)) ** 3 : 0; to.y -= sw * (b.h - 3.3); b.p.lerpVectors(b.home, to, f); const jig = f < 0.02 ? Math.sin(t * 1.3 + i * 2) * 0.05 : 0, h = f > 0.5 ? b.a + (b.v > 0 ? Math.PI / 2 : -Math.PI / 2) : b.turn; e.set(jig + Math.PI * (1 - Math.min(1, f * 3)), h, f * (-Math.sign(b.v) * 0.35 + (Math.floor(beat / 8) % 4 === 3 ? beat * Math.PI * 0.5 : 0))); m.compose(b.p, q.setFromEuler(e), s.setScalar(b.size * (1 + pulse * 0.08 * f))); flock.setMatrixAt(i, m);
    }); flock.instanceMatrix.needsUpdate = true;
    dots.visible = drop > 0.3; if (dots.visible) { const a = t * 0.35, ca = Math.cos(a), sa = Math.sin(a), sz = (drop - 0.3) * (1 + pulse * 0.35); dirs.forEach((v, i) => { const x = v.x * ca + v.z * sa, z = v.z * ca - v.x * sa, l = (by - fy) / -v.y, px = C.x + x * l, pz = C.z + z * l, far = Math.hypot(x * l, z * l); if (far > 17.5) m.makeScale(0, 0, 0); else m.makeScale(sz * (1 + far * 0.05), 1, sz * (1 + far * 0.05)).setPosition(px, floorAt(px, pz) + 0.1, pz); dots.setMatrixAt(i, m); }); dots.instanceMatrix.needsUpdate = true; }
    if (dance > 0) { dance -= dt; const P = T.player, w = Math.floor(beat / 4) % 3; P.act = dance > 0 ? { emo: 'laugh', cheer: w === 1 ? 1 : 0.45 + pulse * 0.5, hop: Math.abs(Math.sin(beat * Math.PI)) * 0.28 } : null; if (w === 2) P.facing += dt * 7; if ((hi -= dt) < 0) { hi = 0.5; U.burst(me.clone().add(V(0, 1.6, 0)), 8, undefined, 2.6, 0.1, -1); } if (Math.hypot(P.vel.x, P.vel.z) > 3) { dance = 0; P.act = null; } }
  });
  return { bowls, start, get on() { return on; }, list };
}
