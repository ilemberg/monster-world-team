// The Underground, put together: a door high up under the roots of a giant tree, a mushroom lift
// down into the first chamber, everything the other files build, and two ninjas under mushrooms.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { poseMonster } from '../v2/actors.js';
import type { R } from '../../engine/physics';
import { noClimb } from '../../engine/thin';
import { monsterVoice } from '../../audio/voice';
import { signTex } from '../kit';
import type { HallTools } from '../halls/hall';
import type { Room } from '../interiors';
import { LOOKS, makeNinja } from '../ninja';
import { O, TAU, Under, V, dice, glowMat, turnTo } from './base';
import { decorate, mushroom } from './decor';
import { folk } from './folk';
import { giant } from './giant';
import { lamps, type Goal } from './lamps';
import { floorAt, roofAt } from './shape';
import { worm } from './worm';
import { Kit } from '../kit';
import { rack } from '../getabout';

type World = InstanceType<R['World']>;
const TOP = 7.6, LX = 0, LZ = 3.1, LR = 1.65;
/** the mushroom lift, for the map: where it stands, its upper end */
export const LIFT = { x: LX, z: LZ, top: TOP };
export function buildUnder(RAPIER: R, world: World, env: THREE.Texture | null, T: HallTools): Room {
  const U = new Under(RAPIER, world, env, T), goals: Goal[] = [], { k, lit } = U.zone('root'), R = dice(9), low = floorAt(LX, LZ) + 0.05;
  decorate(U); const L = lamps(U, goals), F = folk(U, goals), G = giant(U, goals), N = worm(U, goals);
  U.room.spawn = V(O.x, O.y + TOP, O.z + 7.4); U.room.wheels = true;
  // e-scooters to get about the caves: at the foot of the lift, in the middle, and at the far ends
  for (const [x, z, yaw, a, b] of [[-5.2, -5.2, 2.2, 0x22c9a0, 0xff5ca8], [9, -40, 2.6, 0xffb03a, 0x5a8cff], [57, -34, 1.2, 0xff5ca8, 0x22c9a0], [-2, -122, 0.4, 0x5a8cff, 0xffb03a]]) rack(U.root, x, floorAt(x, z), z, yaw, [['scooter', a], ['scooter', b]], (p, verb, go) => U.use(p.clone().add(V(0, 1.3, 0)), 1.9, verb, go, 'scooter'), (k, c) => T.lend(k as 'scooter', c));

  // ================= the balcony under the roots, with the door out =================
  const wood = [0x8a5f3c, 0x7d5535, 0x976a45]; for (let i = 0; i < 12; i++) k.box(8.4, 0.22, 0.5, wood[i % 3], 0, TOP - 0.11, 5.1 + i * 0.51); U.solid(0, TOP - 0.15, 7.9, 4.2, 0.15, 3.05);
  for (const x of [-3.6, 3.6]) k.cyl(0.24, 0.34, TOP, 0x5e4028, x, TOP / 2 - 0.1, 5.4, {}, 9), U.round(x, TOP / 2, 5.4, 0.3, TOP / 2);
  for (let i = 0; i <= 8; i++) { const x = -4 + i; if (Math.abs(x) < 1.9) continue; k.cyl(0.07, 0.08, 1.05, 0xb98a5a, x, TOP + 0.5, 5, {}, 7); lit.ball(0.11, i % 2 ? 0xffd070 : 0x7affd8, x, TOP + 1.12, 5); }
  for (const s of [-1, 1]) { k.box(2.3, 0.1, 0.12, 0xb98a5a, s * 3, TOP + 0.95, 5); noClimb.add(U.solid(s * 3, TOP + 0.6, 5, 1.15, 0.6, 0.08).handle); noClimb.add(U.solid(s * 4.15, TOP + 0.6, 7.6, 0.08, 0.6, 2.7).handle); for (let i = 0; i < 4; i++) k.cyl(0.07, 0.08, 1.05, 0xb98a5a, s * 4.1, TOP + 0.5, 5.9 + i * 1.3, {}, 7); k.box(0.12, 0.1, 4.6, 0xb98a5a, s * 4.1, TOP + 0.95, 7.4); }
  // the way out: a round door frame of roots, daylight behind it
  const dz = 10.15, out = new THREE.Group(), dk = new Kit(); U.root.add(out); dk.add(new THREE.TorusGeometry(1.5, 0.3, 9, 30, Math.PI), 0x6b4a2e, 0, TOP + 1.7, dz).cyl(0.3, 0.36, 1.8, 0x6b4a2e, -1.5, TOP + 0.85, dz, {}, 9).cyl(0.3, 0.36, 1.8, 0x6b4a2e, 1.5, TOP + 0.85, dz, {}, 9).box(9, 5, 0.5, 0x4a3426, 0, TOP + 2, dz + 0.6);
  { const day = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 1.1, 0.95) })); day.position.set(0, TOP + 1.5, dz + 0.3); day.rotation.y = Math.PI; out.add(day); const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56), new THREE.MeshBasicMaterial({ map: signTex('WAY OUT', '#ffe89a', '#5e4028') })); sg.position.set(0, TOP + 3.45, dz - 0.1); sg.rotation.y = Math.PI; out.add(sg); U.mesh(out, dk, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })); U.steps.push(() => { out.visible = T.cam.camera.position.z < O.z + dz - 0.4; }); } // the camera looks in from behind it
  U.lamp(0, TOP + 4.6, dz - 0.6, 0xd8ffe0, 0.45); U.lamp(-6.5, 3, -2, 0xffb060, 0.9); U.lamp(6, 2.6, -4, 0x7affd8, 0.8);
  // big roots come down from the tree in the park, with little lights along them
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.3, r0 = 1.6 + R() * 3.4, r1 = 8 + R() * 1.9; if (Math.cos(a) > 0.5) continue; const y0 = roofAt(Math.sin(a) * r0, Math.cos(a) * r0) + 0.8, pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 7; j++) { const u = j / 7, r = r0 + (r1 - r0) * Math.sin(u * Math.PI / 2) ** 0.7, w = a + Math.sin(u * 6 + i * 2) * 0.16, x = Math.sin(w) * r, z = Math.cos(w) * r; pts.push(V(x, y0 + (floorAt(x, z) - 0.5 - y0) * u ** 1.1, z)); if (j > 1 && j < 7) lit.ball(0.11, [0xffc860, 0x7affd8, 0xff9ad8][(i + j) % 3], x * 0.955, pts[j].y, z * 0.955); }
    const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, 30, 1, 9), q = g.attributes.position as THREE.BufferAttribute, th = 0.32 + R() * 0.2, m = V(); for (let v = 0; v < q.count; v++) { const u = Math.floor(v / 10) / 30; c.getPointAt(u, m); const f = th * (1.1 - u * 0.62) * (1 + Math.sin(u * 40 + i) * 0.06); q.setXYZ(v, m.x + (q.getX(v) - m.x) * f, m.y + (q.getY(v) - m.y) * f, m.z + (q.getZ(v) - m.z) * f); } k.add(g, i % 2 ? 0x6b4a2e : 0x7a5838, 0, 0, 0);
  }
  for (const [x, z, h, r, c, g] of [[-7.4, 3.6, 2.2, 1.1, 0xff7a5a, 0xffd890], [7.6, 2.4, 1.5, 0.9, 0x5ab4ff, 0xbfe8ff], [8, 0.4, 0.9, 0.6, 0xb46aff, 0xe8c8ff]] as const) mushroom(U, 'root', x, z, h, r, c, g);

  // ================= the mushroom lift =================
  const cap = new THREE.Group(); U.root.add(cap); { const c = new Kit().add(new THREE.SphereGeometry(LR, 26, 10, 0, TAU, 0, Math.PI / 2), 0xe8455a, 0, -0.62, 0, { sy: 0.36 }).cyl(LR * 0.94, LR * 0.94, 0.12, 0xffe2c4, 0, -0.06, 0, {}, 26); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; c.ball(0.2, 0xfff3dc, Math.sin(a) * LR * 0.88, -0.36, Math.cos(a) * LR * 0.88, { sy: 0.8 }); } U.mesh(cap, c, glowMat(0.22, 0.25)); }
  const stem = new THREE.Mesh(new Kit().cyl(0.42, 0.55, 1, 0xd8c8b0, 0, 0.5, 0, {}, 14).geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })); stem.castShadow = true; stem.position.set(LX, low - 0.4, LZ); U.root.add(stem);
  let y = TOP, to = TOP, ridden = false, v = 0; const pad = U.solid(LX, TOP - 0.15, LZ, LR * 0.8, 0.15, LR * 0.8), post = U.round(LX, TOP / 2, LZ, 0.5, TOP / 2 - 0.4), place = () => { cap.position.set(LX, y, LZ); stem.scale.set(1, Math.max(0.05, y - low + 0.05), 1); pad.setTranslationWrtParent({ x: LX, y: y - 0.15, z: LZ }); post.setEnabled(y > TOP - 0.05); }; place();
  const bridge = U.solid(LX, TOP - 0.15, 4.7, 1.2, 0.15, 0.4); void bridge; k.box(2.2, 0.16, 0.9, 0x976a45, LX, TOP - 0.1, 4.72);
  const up = () => y > (TOP + low) / 2, go = (t: number) => { to = t; ridden = true; T.player.setSolid(false); };
  U.use(V(LX, TOP + 2, LZ), 1.9, () => (ridden || !up() ? '' : 'Ride the mushroom down'), () => go(low), 'lift'); U.use(V(LX, low + 2, LZ), 1.9, () => (ridden || up() ? '' : 'Ride the mushroom up'), () => go(TOP), 'lift');
  U.ticks.push((p, me) => {
    const dt = 1 / 60; if (!ridden) { const want = me.y > TOP - 1.5 ? TOP : me.y < TOP - 3 ? low : to; if (want !== to && Math.hypot(me.x - LX, me.z - LZ) > LR + 0.6) to = want; }
    if (Math.abs(to - y) > 0.004) { const l = to - y; v += THREE.MathUtils.clamp(THREE.MathUtils.clamp(l * 2.2, -3.6, 3.6) - v, -6 * dt, 6 * dt); y += v * dt; if (Math.abs(to - y) < 0.02) { y = to; v = 0; } place(); }
    if (ridden) { const e = 0.18; if (p.carry) { p.carry.x += (O.x + LX - p.carry.x) * e; p.carry.z += (O.z + LZ - p.carry.z) * e; p.carry.y = O.y + y; } else p.carry = { x: p.position.x, y: O.y + y, z: p.position.z, facing: p.facing }; p.act = { emo: 'wow' }; if (y === to) { ridden = false; const f = p.facing; p.carry = null; p.act = null; p.setSolid(true); p.teleport(O.x + LX, O.y + y + 0.04, O.z + LZ, f); } }
  });
  { const sp = V(); U.steps.push((dt, t) => { if (Math.abs(v) > 0.4 && Math.random() < dt * 24) { const a = Math.random() * TAU; U.burst(sp.set(LX + Math.sin(a) * LR, y - 0.3, LZ + Math.cos(a) * LR), 1, [0xffd070, 0xffffff, 0x7affd8], 0.7, 0.09, 0.4); } cap.rotation.y = Math.sin(t * 0.5) * 0.08; }); }

  // ================= two ninjas who say that they are mushrooms =================
  const NP = [V(-7, 0, -47), V(-9.6, 0, -45.6)].map((p) => ((p.y = floorAt(p.x, p.z)), p)), five = [monsterVoice(71, 0.7), monsterVoice(72, 0.75)]; let show = 0, st: 'hide' | 'out' = 'hide', nt = 0, clap = 0, done = false;
  const ninjas = NP.map((p, i) => { const { m, tails } = makeNinja(LOOKS[i]); m.g.visible = true; m.g.position.copy(p); U.root.add(m.g); const hat = new THREE.Group(); hat.position.copy(p); U.root.add(hat); const c = new Kit().add(new THREE.SphereGeometry(1.25, 24, 10, 0, TAU, 0, Math.PI / 2), i ? 0x5ab4ff : 0xb46aff, 0, 0.95, 0, { sy: 0.72 }).cyl(1.2, 1.1, 0.1, 0xf0dcc8, 0, 0.94, 0, {}, 24).cyl(0.62, 0.72, 0.8, 0xe8d8c4, 0, 0.5, 0, {}, 16); for (let j = 0; j < 9; j++) { const a = j * 2.4, r = 0.35 + (j % 3) * 0.3; c.ball(0.15, 0xfff3dc, Math.sin(a) * r, 0.95 + Math.sqrt(Math.max(0, 1 - (r / 1.25) ** 2)) * 0.9, Math.cos(a) * r, { sy: 0.5 }); } U.mesh(hat, c, glowMat(0.3, 0.25)); return { m, tails, hat, p, i }; });
  U.use(V((NP[0].x + NP[1].x) / 2, NP[0].y + 2.5, (NP[0].z + NP[1].z) / 2), 4.6, () => (st === 'hide' ? 'Look under the mushroom' : clap > 0 ? '' : 'High five'), () => {
    if (st === 'hide') { st = 'out'; nt = 0; U.burst(NP[0], 26, [0xb46aff, 0x5ab4ff, 0xffffff], 3.5, 0.12, -3); U.tell('🥷', 'BOO! We are fun guys! Get it? Fungi!', five[0]); if (U.find('ninjas')) T.pay(5); return; } clap = 1; if (!done) { done = true; } T.sp.burst(T.player.position.clone().add(V(0, 1.5, 0)), 26, [0xffd23f, 0xffffff], 3.2, 0.1, -2); U.tell('🥷', ['Yeah! Mushroom ninja friends!', 'Nice one! Shh, do not tell the snails.'][(Math.random() * 2) | 0], five[1]);
  }, 'ninjas');
  U.steps.push((dt, t, me) => { const d = Math.hypot(me.x - NP[0].x, me.z - NP[0].z); if (d > 46) return; nt += dt; clap = Math.max(0, clap - dt); if (st === 'out' && nt > 14 && d > 9) { st = 'hide'; } show += ((st === 'out' ? 1 : 0) - show) * Math.min(1, dt * 7);
    for (const n of ninjas) { const peek = st === 'hide' && d > 5 && Math.sin(t * 0.7 + n.i * 2) > 0.6 ? 0.35 : 0, hop = st === 'out' && nt < 1.1 ? Math.sin(Math.min(1, nt / 1.1) * Math.PI) * 1.8 : 0; n.hat.position.y = n.p.y + peek + show * (1.05 + Math.sin(t * 3 + n.i) * 0.04) + hop; n.hat.scale.setScalar(1 - show * 0.42); n.m.g.position.y = n.p.y + hop; const f = Math.atan2(me.x - n.p.x, me.z - n.p.z); n.m.g.rotation.y = turnTo(n.m.g.rotation.y, f, dt * 8); n.hat.rotation.y = n.m.g.rotation.y; n.m.g.scale.setScalar(1 - (1 - show) * 0.28 * (peek ? 0.6 : 1)); n.tails.rotation.x = Math.sin(t * 5 + n.i) * 0.2; poseMonster(n.m, t, { emo: st === 'out' ? (clap > 0 ? 'laugh' : 'happy') : 'smug', waveR: clap > 0 ? 1 : 0, cheer: st === 'out' && nt < 2.5 ? 1 : 0 }); } });

  Object.assign(U.room, { getOff: () => { if (F.houses.inside) { F.houses.out(); return true; } if (F.houses.busy) return true; if (N.on) { N.off(); return true; } if (F.on) { F.off(); return true; } return ridden; } });
  Object.assign(U, { parts: { floor: floorAt, lamps: L, folk: F, giant: G, worm: N, goals, lift: { get y() { return y; }, go } } });
  return U.finish();
}
