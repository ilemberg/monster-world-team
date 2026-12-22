// The yeti's den: a huge white yeti asleep on a hill of gold. His snoring pulls and pushes whoever
// comes near. He talks in his sleep; three right answers whispered in his ear and he wakes up in a
// very good mood. Behind the den a hot spring shoots the child up through the mountain and out at
// the top, where a parachute opens.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
import { noClimb } from '../../engine/thin';
import { Kit } from '../kit';
import { O, TAU, V, dice, glowMat, turnTo, type Under } from '../under/base';
import { crystals } from '../under/decor';
import { cave, cell, floorAt } from './shape';
import type { Torches } from './torch';

const VOICE = { pitch: 0.35, rate: 0.85 };
export interface DenHooks { /** out at the top of the mountain, flying */ top(): void }
export function den(U: Under, F: Torches, gift: (id: string) => boolean, H: DenHooks) {
  const C = cell('den'), T = U.T, P = T.player, { k, lit } = U.zone('den'), R = dice(808), X = C.x - 2, Z = C.z - 6, y0 = floorAt(X, Z);
  // ================= the hill of gold =================
  const hill = (x: number, z: number) => 2.3 * Math.sqrt(Math.max(0, 1 - (Math.hypot(x - X, (z - Z) * 1.15) / 8.4) ** 2)), gk = new Kit(); { const g = new THREE.SphereGeometry(8.4, 40, 12, 0, TAU, 0, Math.PI / 2); g.scale(1, 2.3 / 8.4, 1 / 1.15); gk.add(g, 0xd89a1e, X, y0 - 0.12, Z); }
  for (let i = 0; i < 760; i++) { const a = i * 2.39996, r = 8.6 * Math.sqrt((i + 0.5) / 760), x = X + Math.sin(a) * r, z = Z + (Math.cos(a) * r) / 1.15, e = hill(x, z); gk.cyl(0.24, 0.24, 0.06, [0xffd23f, 0xffc21a, 0xffe37a, 0xf0b020][i % 4], x, y0 - 0.08 + e + R() * 0.06, z, { rx: (R() - 0.5) * 1.1, rz: (R() - 0.5) * 1.1 }, 9); }
  const gm = gk.mesh(U.root, { metalness: 0.65, roughness: 0.28, emissive: 0x6a4400, emissiveIntensity: 0.45 }); gm.userData.noCollide = true;
  for (let i = 0; i < 26; i++) { const a = R() * TAU, r = 3 + R() * 5.4, x = X + Math.sin(a) * r, z = Z + (Math.cos(a) * r) / 1.15; lit.add(new THREE.OctahedronGeometry(0.2 + R() * 0.18), [0xff4a7a, 0x4ad8ff, 0x7aff8a, 0xc07aff, 0xffffff][i % 5], x, y0 + hill(x, z) + 0.12, z, { sy: 1.3, ry: R() * 3, rz: R() }); }
  for (const [a, r, c] of [[0.6, 7.2, 0xe0b040], [4.9, 7, 0x9ad8ff], [2.2, 7.4, 0xe0b040]] as const) { const x = X + Math.sin(a) * r, z = Z + Math.cos(a) * r / 1.15, y = y0 + hill(x, z); k.cyl(0.42, 0.16, 0.66, c, x, y + 0.95, z, { rx: 0.2 }, 14).cyl(0.09, 0.09, 0.5, c, x, y + 0.45, z, {}, 8).cyl(0.32, 0.36, 0.12, c, x, y + 0.15, z, {}, 14); }
  { const c = U.round(X, y0 + 0.4, Z, 5.4, 1.1); noClimb.add(c.handle); }
  for (const [a, n, s] of [[1.1, 6, 1.4], [2.9, 7, 1.7], [4.4, 6, 1.5], [5.4, 5, 1.2]]) { const x = C.x + Math.sin(a) * 17, z = C.z + Math.cos(a) * 17; if (cave(x, z).path > 0.05) continue; crystals(lit, x, floorAt(x, z) - 0.3, z, n, 0x9ab8ff, s * 0.8, (a * 10) | 0); }
  F.add(C.x + 9, C.z + 9, { bowl: true, id: 't-den0' }); F.add(C.x - 11.5, C.z + 8, { bowl: true, id: 't-den1' }); F.add(C.x + 13.5, C.z - 6, { bowl: true, id: 't-den2' });

  // moonlight falls through a hole in the roof, right on the gold; the gold throws it back
  U.lamp(X + 1, y0 + 7.8, Z + 8, 0xb8d4ff, 0.75); U.lamp(X - 3, y0 + 3.4, Z + 4.5, 0xffc860, 0.55);
  { const g = new THREE.CylinderGeometry(2.4, 6.6, 17, 30, 1, true), c = new Float32Array(g.attributes.position.count * 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) / 17 + 0.5) ** 1.5; c[i * 3] = 0.5 * v; c[i * 3 + 1] = 0.68 * v; c[i * 3 + 2] = v; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const beam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.17, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.set(X, y0 + 8.5, Z); beam.userData.noCollide = true; beam.renderOrder = 4; U.root.add(beam); }

  // ================= the yeti =================
  const yeti = makeMonster({ color: 0xf2f8ff, belly: 0xbfd8ee, shape: 'pear', eyes: 2, top: 'ram', brows: true, teeth: 'under', fur: true, furLen: 0.2, size: 1 }), S = 2.7; yeti.g.scale.setScalar(S); U.root.add(yeti.g);
  let up = U.has('yeti') ? 1 : 0, awake = up > 0, asked = awake ? 3 : 0, busy = false, joy = 0, talk = 0, hug = 0, told = false, snort = 0, line = (Math.random() * 5) | 0, zz = 0; const seatY = y0 + 1.75, says = (s: string, secs?: number) => { talk = 1.2 + s.length * 0.075; U.tell('❄️', s, VOICE, secs); };
  const zs: THREE.Mesh[] = [], ztex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.font = '700 56px Fredoka, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.fillText('Z', 32, 34); return new THREE.CanvasTexture(c); })(); for (let i = 0; i < 4; i++) { const z = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ztex, transparent: true, depthWrite: false, fog: false, color: 0xbfe0ff })); z.userData.noCollide = true; z.renderOrder = 7; U.root.add(z); zs.push(z); }
  const wake = () => {
    awake = true; joy = 5; T.title?.('GOOD MORNING, YETI!'); T.cam.kick(0.16, 0.9); U.burst(V(X, y0 + 4, Z), 90, [0xffd23f, 0xffffff, 0x9ad8ff], 7, 0.17, -5); says('YAAAWN! That was my best nap in a hundred years! Who are you? You are SO small and SO clever!', 7);
    if (U.find('yeti')) { gift('suit-yeti'); setTimeout(() => { T.pay(30); T.sp.firework(P.position.clone().add(V(0, 6, 0))); T.ui.toast('❄️ The yeti shares his treasure: 30 coins and a warm yeti suit! It is in your closet.', 6); }, 7400); }
  };
  const whisper = async () => {
    if (busy) return; busy = true; let note = 'He talks in his sleep. Whisper the answer in his ear.';
    while (asked < 3) { const r = await T.ask('The sleeping yeti', '😴', note); if (r == null) break; if (r) { asked++; snort = 1; U.burst(V(X, y0 + 5, Z), 26, [0xbfe0ff, 0xffffff], 3, 0.13, -1); note = asked === 2 ? 'His nose twitches! One more!' : 'He smiles in his sleep! Two more.'; } else note = 'Zzz... no... zzz. Try another one.'; } busy = false; if (asked > 2 && !awake) wake();
  };
  const LINES = ['Want a hug? Yeti hugs are the BEST!', 'I love naps. I am the world champion of naps!', 'Ugg is my cousin. Ugg makes very good soup. Rock soup!', 'My feet are so big, I use boats as slippers!', 'Take the hot spring to go home. WHOOSH! It tickles!'];
  U.use(V(X + 1.5, y0 + 2.7, Z + 6.2), 5.4, () => (busy ? '' : !awake ? 'Whisper to the yeti' : joy > 0 || hug > 0 ? '' : 'Hug the yeti'), () => { if (!awake) { void whisper(); return; } hug = 2.6; says(LINES[line++ % LINES.length]); P.act = { emo: 'laugh', cheer: 1 }; U.burst(U.me.clone().add(V(0, 2, 0)), 24, [0xff5a8a, 0xff9ac0, 0xffffff], 2.8, 0.14, 0.4); setTimeout(() => { P.act = null; }, 1600); }, 'yeti');
  // his snoring: in... and out!
  U.ticks.push((p, me) => { if (awake || busy || p.seat || p.carry) return; const dx = me.x - X, dz = me.z - (Z + 3), d = Math.hypot(dx, dz); if (d > 14 || d < 2) return; const b = (U.t * 0.36) % 1, f = (b < 0.5 ? -0.16 : b < 0.72 ? 0.62 : 0) * (1 - d / 15); if (f) p.knock((dx / d) * f, (dz / d) * f); });
  let ear = 0;
  U.steps.push((dt, t, me) => {
    const d = Math.hypot(me.x - X, me.z - Z); yeti.g.visible = gm.visible = d < 70; if (d > 70) { zs.forEach((z) => (z.visible = false)); return; } joy = Math.max(0, joy - dt); talk = Math.max(0, talk - dt); hug = Math.max(0, hug - dt); snort = Math.max(0, snort - dt); up += ((awake ? 1 : 0) - up) * Math.min(1, dt * 1.6);
    if (!awake && d < 15 && !told) { told = true; F.says('Shh! A yeti! He sleeps on ALL that gold! He is talking in his sleep...', 4.5); }
    const b = (t * 0.36) % 1, breath = b < 0.5 ? Math.sin(b * Math.PI) : Math.max(0, 1 - (b - 0.5) * 4.5), u = THREE.MathUtils.smoothstep(up, 0, 1), face = Math.atan2(me.x - X, me.z - Z); ear += (Math.max(-0.7, Math.min(0.7, face)) - ear) * Math.min(1, dt * 2);
    yeti.g.position.set(X, seatY + 0.55 * (1 - u) - 0.4 * u + (joy > 0 ? Math.abs(Math.sin(t * 7)) * 0.5 * u : 0), Z - 1.5 + 1.2 * u); yeti.g.rotation.set(-1.12 * (1 - u), u > 0.6 ? turnTo(yeti.g.rotation.y, face, dt * 3) : 0.15, Math.sin(snort * 20) * 0.05 * snort); yeti.g.scale.set(S * (1 + breath * 0.05 * (1 - u)), S * (1 + breath * 0.02 * (1 - u)), S * (1 + breath * 0.12 * (1 - u)));
    poseMonster(yeti, t, awake ? { emo: joy > 0 || hug > 0 ? 'laugh' : 'happy', cheer: joy > 1.5 ? 1 : 0, talk: talk > 0 ? 0.8 : 0, waveL: hug > 0 ? 0.55 : 0, waveR: hug > 0 ? 0.55 : d < 14 && joy <= 0 ? 0.5 : 0 } : { emo: snort > 0 ? 'happy' : 'sleepy', eyesClosed: true, talk: breath * 0.5 });
    zz += dt * 0.4; zs.forEach((z, i) => { z.visible = !awake; const q = (zz + i / 4) % 1; z.position.set(X + 1.2 + Math.sin(q * 5 + i) * 0.5 + q * 2.2, y0 + 4.6 + q * 4.4, Z + 1.6); z.scale.setScalar(0.5 + q * 1.3); z.quaternion.copy(T.cam.camera.quaternion); (z.material as THREE.MeshBasicMaterial).opacity = Math.sin(q * Math.PI) * 0.9; });
    if (!awake && b > 0.5 && b < 0.72 && d < 20 && Math.random() < dt * 14) U.burst(V(X + (Math.random() - 0.5) * 2, y0 + 3.6, Z + 3), 1, [0xffffff, 0xd8ecff], 3.4, 0.12, 0);
  });

  // ================= the hot spring =================
  const Q = cell('geyser'), gy = floorAt(Q.x, Q.z), qk = U.zone('geyser'), pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3ad8c8, roughness: 0.1, emissive: 0x1a9a8a, emissiveIntensity: 0.7, transparent: true, opacity: 0.86 })); pool.position.set(Q.x, gy + 0.42, Q.z); pool.userData.noCollide = true; U.root.add(pool);
  for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU, r = 2.75 + (i % 3) * 0.12; qk.k.ball(0.5 + (i % 4) * 0.09, [0xe8d8b0, 0xd8a870, 0xf0e8d0][i % 3], Q.x + Math.sin(a) * r, gy + 0.18, Q.z + Math.cos(a) * r, { sy: 0.8 }); } for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; qk.lit.add(new THREE.TorusGeometry(3.4 + (i % 2) * 0.4, 0.05, 5, 14, 0.4), 0x5affe0, Q.x, gy + 0.12, Q.z, { rx: Math.PI / 2, rz: a }); }
  U.lamp(Q.x, gy + 2.8, Q.z, 0x4affe0, 0.5); U.lamp(Q.x, gy + 15, Q.z, 0xd8f0ff, 1.2);
  const jet = new THREE.Mesh(new Kit().cyl(1.15, 1.5, 1, 0xffffff, 0, 0.5, 0, {}, 22).geo(), glowMat(0.12, 0.3, { transparent: true, opacity: 0.6, depthWrite: false, color: 0xc8fff4 })); jet.position.set(Q.x, gy + 0.3, Q.z); jet.visible = false; jet.userData.noCollide = true; jet.renderOrder = 5; U.root.add(jet);
  let go = -1, h = 0, sent = false, spit = 0; U.use(V(Q.x, gy + 2.7, Q.z), 4.2, () => (go < 0 ? 'Ride the hot spring up' : ''), () => { go = 0; h = 0; sent = false; P.setSolid(false); F.says('Hold on! Here comes the WATER!'); }, 'spring');
  U.ticks.push((p) => { if (go < 0) return; const dt = 1 / 60; go += dt; const c = p.carry ?? (p.carry = { x: p.position.x, y: p.position.y - 0.0, z: p.position.z, facing: p.facing }), e = 0.12; c.x += (O.x + Q.x - c.x) * e; c.z += (O.z + Q.z - c.z) * e; if (go > 1.1) h += (4 + (go - 1.1) * 17) * dt; c.y += (O.y + gy + 0.6 + h - c.y) * 0.3; c.facing = (c.facing ?? 0) + dt * (go > 1.1 ? 5 : 0); p.act = { emo: 'wow', cheer: go > 1.1 ? 1 : 0 }; if (go > 1.1 && go - dt <= 1.1) T.cam.kick(0.14, 1.2); if (h > 21 && !sent) { sent = true; H.top(); } });
  U.steps.push((dt, t, me) => { const d = Math.hypot(me.x - Q.x, me.z - Q.z); if (d > 50) return; pool.position.y = gy + 0.42 + Math.sin(t * 3) * 0.03; spit -= dt; const auto = Math.max(0, Math.sin(t * 0.55) - 0.93) * 40; const H2 = go > 0.6 ? Math.max(0.4, h + 0.6) : auto; jet.visible = H2 > 0.05; jet.scale.set(1 + Math.sin(t * 21) * 0.05, Math.max(0.05, H2), 1 + Math.cos(t * 19) * 0.05); if (spit < 0) { spit = go > 0.6 ? 0.03 : 0.22; U.burst(V(Q.x + (Math.random() - 0.5) * 3, gy + 0.6 + (go > 0.6 ? h : 0), Q.z + (Math.random() - 0.5) * 3), go > 0.6 ? 4 : 1, [0xffffff, 0xc8fff4], go > 0.6 ? 4 : 0.9, 0.2, go > 0.6 ? -6 : 1.6); } });
  return { get awake() { return awake; }, get asked() { return asked; }, wake, yeti: V(X, y0, Z), spring: V(Q.x, gy, Q.z), get going() { return go >= 0; } };
}
