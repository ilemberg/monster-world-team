// Inside the tallest building in town, MONSTER TOWER: a long hall full of silly traps
// (lasers to jump or duck, rolling balls, swinging pillow hammers, a slime pit with stepping
// stones), a lock that opens on one right answer, and at the top the office of the president
// of Monster World, who snores while the child looks for the secret map. A trap only bumps the
// child back a little; nobody ever loses. Both places are built like any other room
// (interiors.ts) and thrown away when the child leaves.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
import type { R } from '../engine/physics';
import type { Player } from '../actors/player';
import type { LearnUi } from '../ui/learnUi';
import type { Sparkles } from '../fx/sparkles';
import type { FollowCam } from '../engine/camera';
import { ROOM_ORIGIN, type Room, type Usable } from './interiors';
import { say, monsterVoice } from '../audio/voice';
import { Kit, signTex } from './kit';

type World = InstanceType<R['World']>;
export interface TowerTools {
  ui: LearnUi; sp: Sparkles; cam: FollowCam;
  /** the mission needs the map right now */
  wanted(): boolean;
  /** the hall was crossed before: the elevator waits at the front */
  crossed(): boolean;
  onCrossed(): void;
  /** one learning question: true right, false wrong, null when the child quits */
  ask(title: string, icon: string, note: string): Promise<boolean | null>;
  /** ride up to the office */
  up(): void;
  /** the third hiding place has the map in it */
  found(president: any): Promise<void>;
  friend(n: 'Bonkers' | 'Grizzle'): boolean;
}
const PRESIDENT = { color: 0x3f6fd8, shape: 'squat', eyes: 2, iris: 0x7a4a1a, top: 'horns', teeth: 'fang', acc: 'tophat', accColor: 0x23203a, pattern: 'belly', patColor: 0xbfd4ff, brows: true, tail: 'devil', size: 1.35 };
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
const O = ROOM_ORIGIN;

/** What both places share: a scene of their own, light, solid boxes, and cleaning up. */
function shell(RAPIER: R, world: World, name: string, env: THREE.Texture | null, half: number) {
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.5; scene.background = new THREE.Color(0x161a38);
  const root = new THREE.Group(); root.position.copy(O); scene.add(root);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(O.x, O.y, O.z));
  const solid = (x: number, y: number, z: number, hx: number, hy: number, hz: number) => world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z), body);
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x7a70a0, 1.0), sun = new THREE.DirectionalLight(0xfff2dc, 2.2); scene.add(hemi, sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -half; c.right = c.top = half; c.near = 1; c.far = 50; sun.shadow.normalBias = 0.03;
  const light = (z: number) => { sun.position.set(O.x + 5, O.y + 16, O.z + z + 8); sun.target.position.set(O.x, O.y, O.z + z); };
  light(0);
  const usables: Usable[] = [];
  const room: Room = {
    scene, name, theme: 'lobby', spawn: new THREE.Vector3(O.x, O.y + 0.02, O.z), usables, items: [], held: null,
    grab() {}, throwHeld() {}, update() {}, step() {}, camera() {}, onExit() {},
    dispose() { world.removeRigidBody(body); scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); },
  };
  usables.push({ p: new THREE.Vector3(), reach: 1.9, verb: () => 'Go outside', use: () => room.onExit() });
  return { scene, root, solid, room, usables, light, world, body };
}
/** The way out at the front: a green mat with an arrow, low so it hides nothing. */
function wayOut(k: Kit, z: number) { k.box(2.2, 0.04, 1.2, 0x2f9e44, 0, 0.02, z - 0.7).add(new THREE.ConeGeometry(0.4, 0.7, 3), 0xffffff, 0, 0.06, z - 0.7, { rx: Math.PI / 2, sz: 0.06 }); for (const s of [-1, 1]) k.box(0.3, 1.3, 0.4, 0xffc928, s * 1.25, 0.65, z); }

// ---------------------------------------------------------------- the hall of traps
const LASERS = [-10, -15, -20], BALLS = [-28, -32.5, -37], HAMMERS = [-45, -50, -55], PIT = [-61, -77], END = -86, HW = 5;
const STONES: [number, number][] = [[-1.4, -63], [1.5, -66], [-1.3, -69], [1.4, -72], [0, -75]];

export function buildHall(RAPIER: R, world: World, env: THREE.Texture | null, T: TowerTools): Room {
  const S = shell(RAPIER, world, 'MONSTER TOWER', env, 16), { root, solid, room, usables } = S;
  const k = new Kit(), len = 5 - END;
  // floor in two halves with the slime pit between, chequered, with a red carpet
  const slab = (z0: number, z1: number) => { for (let z = z0; z > z1 + 0.01; z -= 2) for (let x = -4; x <= 4; x += 2) k.box(2, 0.3, Math.min(2, z - z1), (Math.abs(x / 2 + Math.round((z - 1) / 2)) % 2 === 0) ? 0xd9d2f2 : 0xb9aee6, x, -0.15, z - Math.min(2, z - z1) / 2); solid(0, -0.5, (z0 + z1) / 2, HW + 1, 0.5, (z0 - z1) / 2); k.box(2.4, 0.03, z0 - z1 - 0.4, 0xc92a4a, 0, 0.012, (z0 + z1) / 2); };
  slab(5, PIT[0]); slab(PIT[1], END);
  for (const s of [-1, 1]) {
    k.box(0.4, 3.4, len, 0x6a5acd, s * (HW + 0.2), 1.7, (5 + END) / 2).box(0.5, 0.3, len, 0xffc928, s * (HW + 0.2), 3.5, (5 + END) / 2).box(0.46, 0.5, len, 0x43379e, s * (HW + 0.18), 0.25, (5 + END) / 2);
    solid(s * (HW + 0.5), 5, (5 + END) / 2, 0.5, 6, len / 2 + 2);
    // pictures of past presidents and gold posts down the walls
    for (let z = 0; z > END + 4; z -= 7) { const c = [0xff8a3c, 0x5ce1e6, 0xff5ca8, 0x7bd389, 0xffd23f][Math.abs(Math.round(z / 7)) % 5]; k.box(0.08, 1.7, 1.4, 0x8a5a2b, s * (HW - 0.03), 1.95, z).box(0.1, 1.4, 1.1, 0xf4ead2, s * (HW - 0.06), 1.95, z).ball(0.4, c, s * (HW - 0.1), 1.85, z, { sx: 0.2 }).ball(0.14, 0xffffff, s * (HW - 0.2), 2.0, z - 0.15, { sx: 0.4 }).ball(0.14, 0xffffff, s * (HW - 0.2), 2.0, z + 0.15, { sx: 0.4 }).ball(0.06, 0x14141f, s * (HW - 0.26), 2.0, z - 0.15).ball(0.06, 0x14141f, s * (HW - 0.26), 2.0, z + 0.15).box(0.12, 0.3, 0.34, 0x23203a, s * (HW - 0.12), 2.35, z); }
    for (let z = -3.5; z > END + 4; z -= 7) k.cyl(0.16, 0.2, 3.4, 0xffc928, s * (HW - 0.1), 1.7, z);
  }
  k.box(HW * 2 + 0.8, 5, 0.4, 0x5646b8, 0, 2.5, END - 0.2); solid(0, 4, END - 0.4, HW + 1, 5, 0.5); solid(0, 4, 6.6, HW + 1, 5, 0.5);
  for (const s of [-1, 1]) k.box(HW - 1.3, 1, 0.3, 0x6a5acd, s * (HW + 1.3) / 2, 0.5, 5.1), solid(s * (HW + 1.3) / 2, 4, 5.1, (HW - 1.3) / 2, 5, 0.2);
  wayOut(k, 5);
  // trap posts, gutters for the balls, gallows for the hammers, the pit walls
  for (const z of LASERS) for (const s of [-1, 1]) k.box(0.4, 3.2, 0.5, 0x2b2350, s * (HW - 0.2), 1.6, z).box(0.42, 0.2, 0.52, 0xff3b5c, s * (HW - 0.2), 3.2, z);
  for (const z of BALLS) { k.box(HW * 2, 0.04, 2.4, 0x43379e, 0, 0.02, z); for (const s of [-1, 1]) k.cyl(1.35, 1.35, 0.2, 0x14102a, s * (HW - 0.02), 1.25, z, { rz: Math.PI / 2 }, 20).add(new THREE.TorusGeometry(1.4, 0.14, 8, 24), 0xffc928, s * (HW - 0.06), 1.25, z, { ry: Math.PI / 2 }); }
  for (const z of HAMMERS) for (const s of [-1, 1]) k.cyl(0.18, 0.24, 7, 0x8a5a2b, s * (HW - 0.3), 3.5, z).box(HW * 2, 0.3, 0.3, 0x8a5a2b, 0, 7, z);
  for (const s of [-1, 1]) k.box(0.4, 2.6, PIT[0] - PIT[1], 0x43379e, s * (HW + 0.2), -1.3, (PIT[0] + PIT[1]) / 2);
  for (const z of PIT) k.box(HW * 2, 2.4, 0.2, 0x43379e, 0, -1.4, z + (z === PIT[0] ? 0.1 : -0.1));
  for (const [x, z] of STONES) { k.cyl(1.15, 0.8, 2.4, 0x8f86b8, x, -1.25, z, {}, 9).cyl(1.2, 1.2, 0.12, 0xffd23f, x, -0.05, z, {}, 9); world.createCollider(RAPIER.ColliderDesc.cylinder(1.2, 1.2).setTranslation(x, -1.19, z), S.body); }
  k.mesh(root, { roughness: 0.6 });
  const slime = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, PIT[0] - PIT[1], 24, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5fd84a, emissive: 0x1f7a1a, roughness: 0.2 })); slime.position.set(0, -1.5, (PIT[0] + PIT[1]) / 2); root.add(slime);
  const sp0 = (slime.geometry as THREE.BufferGeometry).attributes.position;
  const blobs = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), slime.material); root.add(m); return { m, x: ((i * 37) % 9) - 4, z: PIT[0] - 1 - ((i * 53) % 14), ph: i * 0.9 }; });
  // the moving parts
  const beamM = new THREE.MeshBasicMaterial({ color: 0xff2f55 }), haloM = new THREE.MeshBasicMaterial({ color: 0xff5c7a, transparent: true, opacity: 0.3, depthWrite: false });
  const lasers = LASERS.map((z, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, HW * 2 - 0.6, 8).rotateZ(Math.PI / 2), beamM), new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, HW * 2 - 0.6, 10).rotateZ(Math.PI / 2), haloM)); g.position.z = z; root.add(g); return { g, z, ph: i * 2.1 }; });
  const ballM = [0xff5ca8, 0xffc928, 0x36c5d8].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 }));
  const balls = BALLS.map((z, i) => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 18), ballM[i]); b.castShadow = true; g.add(b); const f = new Kit(); for (const e of [-1, 1]) f.ball(0.26, 0xffffff, e * 0.36, 0.3, 0.98).ball(0.12, 0x14141f, e * 0.36, 0.3, 1.2); f.box(0.7, 0.14, 0.1, 0x14141f, 0, -0.25, 1.1); g.add(f.mesh(b)); g.position.set(0, 1.17, z); root.add(g); return { g, b, z, ph: i * 1.3, dir: i % 2 ? -1 : 1 }; });
  const hammers = HAMMERS.map((z, i) => { const g = new THREE.Group(); g.position.set(0, 7, z); const q = new Kit().cyl(0.09, 0.09, 5, 0xc9ced8, 0, -2.5, 0); q.box(2.3, 1.5, 1.7, [0xff9ecb, 0x9fd6ff, 0xffe08a][i], 0, -5.5, 0).ball(0.5, 0xffffff, 1.2, -5.5, 0, { sx: 0.4 }).ball(0.5, 0xffffff, -1.2, -5.5, 0, { sx: 0.4 }); for (const e of [-1, 1]) q.ball(0.16, 0x14141f, e * 0.4, -5.3, 0.88); q.box(0.6, 0.1, 0.1, 0x14141f, 0, -5.75, 0.87); q.mesh(g, { roughness: 0.9 }); root.add(g); return { g, z, ph: i * 1.7 }; });
  // the lock and the elevator at the end, and a short cut at the front once the hall is done
  const lift = (x: number, z: number) => { const q = new Kit().box(3.4, 3.4, 0.3, 0xffc928, x, 1.7, z).box(1.3, 2.9, 0.34, 0xc9ced8, x - 0.68, 1.5, z + 0.02).box(1.3, 2.9, 0.34, 0xc9ced8, x + 0.68, 1.5, z + 0.02).cone(0.3, 0.5, 0x58c86a, x, 3.75, z, {}, 3); q.mesh(root, { metalness: 0.3, roughness: 0.4 }); };
  lift(0, END + 0.2); const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.9), new THREE.MeshBasicMaterial({ map: signTex('PRESIDENT · DO NOT DISTURB', '#23203a', '#ffd23f') })); sign.position.set(0, 4.5, END + 0.25); root.add(sign);
  const lockU: Usable = { p: new THREE.Vector3(O.x, O.y + 2.7, O.z + END + 1), reach: 3.4, verb: () => (T.wanted() && !T.crossed() ? 'Open the lock' : T.crossed() ? 'Ride up' : 'Knock'), name: 'elevator', use: () => { void open(); } }; usables.push(lockU);
  if (T.crossed()) { lift(-3.2, 2.0 - 3.6); usables.push({ p: new THREE.Vector3(O.x - 3.2, O.y + 2.7, O.z - 0.9), reach: 2.2, verb: () => 'Ride up', name: 'elevator', use: () => T.up() }); solid(-3.2, 1.7, -1.6, 1.7, 1.7, 0.2); }
  usables[0].p.set(O.x, O.y + 1.7, O.z + 4.4); room.spawn.set(O.x, O.y + 0.02, O.z + 2.6);
  T.cam.low = true;
  let busy = false;
  async function open() {
    if (busy) return;
    if (T.crossed()) { T.up(); return; }
    if (!T.wanted()) { T.ui.toast('🚫 Closed! The president is having a nap.', 3); say('Closed! The president is having a very long nap.', monsterVoice(12, 1)); return; }
    busy = true; try { let note = 'One right answer opens the elevator!'; for (;;) { const r = await T.ask('Elevator lock', '🔐', note); if (r === null) return; if (r) break; note = 'Try another one!'; } T.onCrossed(); T.up(); } finally { busy = false; }
  }
  let t = Math.random() * 9, cd = 0, zone = 0, off = 0;
  const lines = [['Lasers! Jump over, or run under!', '🔴'], ['Rolling balls! Wait, then go!', '🎳'], ['Pillow hammers! Swing, swing, bonk!', '🔨'], ['Slime! Jump on the stones!', '🟢']] as const;
  room.update = (dt: number, player: Player) => {
    t += dt; cd -= dt; const p = player.position, x = p.x - O.x, y = p.y - O.y, z = p.z - O.z; S.light(z - 3);
    const now = z < PIT[1] ? 5 : z < -57 ? 4 : z < -41 ? 3 : z < -24 ? 2 : z < -5 ? 1 : 0;
    if (now > zone) { zone = now; if (now === 5) { T.ui.toast('🎉 You got past all the traps!', 3); T.sp.burst(new THREE.Vector3(p.x, p.y + 2, p.z), 60, undefined, 5, 0.13, -2); } else if (now) { T.ui.toast(`${lines[now - 1][1]} ${lines[now - 1][0]}`, 3); say(lines[now - 1][0], monsterVoice(71, 0.5)); if (now === 3 && T.friend('Bonkers')) { off = 9; say('Bonkers will hold the hammers! Go!', monsterVoice(22, 1)); T.ui.toast('Bonkers holds the hammers! Go, go!', 3); } } }
    off -= dt;
    const bump = (dx: number, dz: number, say_: string[], cols: number[]) => { if (cd > 0) return; cd = 1.1; player.knock(dx, dz); player.act = { emo: 'wow' }; setTimeout(() => { player.act = null; }, 900); T.cam.kick(0.09, 0.3); T.sp.burst(new THREE.Vector3(p.x, p.y + 1, p.z), 26, cols, 4, 0.12, -3); say(pick(say_), monsterVoice(12, 1)); };
    for (const l of lasers) { const h = 1.45 + Math.sin(t * 1.5 + l.ph) * 1.1; l.g.position.y = h; if (Math.abs(z - l.z) < 0.35 && h > y - 0.05 && h < y + 1.45) bump(0, 13, ['Bzzz! Tickle laser!', 'Zappity zap! Tee hee!', 'Bzzt! Try again!'], [0xff2f55, 0xffffff]); }
    for (const b of balls) { const u = ((t * 0.6 + b.ph) % 1.6) / 1.0, bx = b.dir * (-HW - 1.4 + u * (HW * 2 + 2.8)); b.g.visible = u < 1; b.g.position.x = bx; b.b.rotation.z = -bx / 1.15; if (u < 1 && y < 2 && Math.hypot(x - bx, z - b.z) < 1.5) bump(b.dir * 5, 12, ['Bonk! Strike!', 'Roly poly! Ha ha!', 'Bowled over!'], [0xffc928, 0xff5ca8]); }
    for (const h of hammers) { const a = off > 0 ? 0.62 : Math.sin(t * 1.7 + h.ph) * 0.62; h.g.rotation.z += (a - h.g.rotation.z) * Math.min(1, dt * 12); const hx = Math.sin(h.g.rotation.z) * 5.5; if (Math.abs(z - h.z) < 1.15 && Math.abs(x - hx) < 1.5 && y < 2.5) bump(Math.sign(x - hx || 1) * 4, 13, ['Floof! Pillow bonk!', 'Boof! So soft!', 'Pillow power!'], [0xffffff, 0xff9ecb]); }
    for (let i = 0; i < sp0.count; i++) sp0.setY(i, Math.sin(sp0.getX(i) * 1.3 + t * 1.6) * 0.09 + Math.cos(sp0.getZ(i) * 1.1 + t * 1.2) * 0.09); sp0.needsUpdate = true;
    for (const b of blobs) { const u = (t * 0.35 + b.ph) % 1; b.m.position.set(b.x, -1.75 + u * 0.5, b.z); b.m.scale.setScalar(u < 0.92 ? 0.4 + u : 0); }
    // splosh: the slime spits the child back out to the edge
    if (y < -0.75 && z < PIT[0] + 0.3 && z > PIT[1] - 0.3 && !player.script) { T.sp.burst(new THREE.Vector3(p.x, O.y - 1, p.z), 50, [0x5fd84a, 0x9bff7a], 6, 0.16, -8); say(pick(['Splooosh! Slimy!', 'Bleh! Ptooey!', 'Blorp!']), monsterVoice(12, 1)); T.cam.kick(0.1, 0.3); player.vel.set(0, 0, 0); player.hopTo(new THREE.Vector3(O.x, O.y + 0.05, O.z + PIT[0] + 2), 0.9, 3.2); }
  };
  return room;
}

// ---------------------------------------------------------------- the president's office
export function buildOffice(RAPIER: R, world: World, env: THREE.Texture | null, T: TowerTools): Room {
  T.cam.low = true;
  const S = shell(RAPIER, world, "PRESIDENT'S OFFICE", env, 13), { root, solid, room, usables } = S, X = 9, Z = 6.5, k = new Kit();
  for (let x = -8; x <= 8; x += 2) for (let z = -5.5; z <= 5.5; z += 1.1) k.box(1.98, 0.2, 1.08, (x / 2 + Math.round(z / 1.1)) % 2 ? 0x9a6238 : 0xa86e42, x, -0.1, z);
  k.cyl(3.6, 3.6, 0.03, 0x2b4fa8, 0, 0.02, 0.6, {}, 40).cyl(3.1, 3.1, 0.035, 0xffd23f, 0, 0.022, 0.6, {}, 40).cyl(2.9, 2.9, 0.04, 0x2b4fa8, 0, 0.024, 0.6, {}, 40);
  k.ball(0.9, 0xffd23f, 0, 0.0, 0.6, { sy: 0.06 }).ball(0.3, 0xffffff, 0, 0.04, 0.45, { sy: 0.12 }).ball(0.13, 0x14141f, 0, 0.07, 0.45, { sy: 0.2 });
  solid(0, -0.5, 0, X + 2, 0.5, Z + 3); solid(0, 4, -Z - 0.3, X, 5, 0.3); for (const s of [-1, 1]) { solid(s * (X + 0.3), 4, 0, 0.3, 5, Z); solid(s * (X + 1.3) / 2, 4, Z + 0.2, (X - 1.3) / 2, 5, 0.2); k.box(X - 1.3, 1, 0.3, 0x7a2f3f, s * (X + 1.3) / 2, 0.5, Z + 0.1).box(0.3, 4.2, Z * 2, 0x8f3a4c, s * (X + 0.15), 2.1, 0).box(0.36, 1.2, Z * 2, 0x6e4424, s * (X + 0.13), 0.6, 0); }
  solid(0, 4, Z + 1.6, 2, 5, 0.3); wayOut(k, Z);
  // the back wall is all window: the city far below
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5fb4f5'); g.addColorStop(1, '#ffe6c0'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#ffffffcc'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(60 + i * 120, 50 + (i % 3) * 26, 50, 14, 0, 0, 7); x.fill(); } for (let i = 0; i < 46; i++) { const w = 18 + (i * 7) % 24, h = 26 + (i * 41) % 84, xx = (i * 23.3) % 1024; x.fillStyle = ['#7a6fd0', '#f08fb0', '#6fc4c4', '#f5b56a', '#8fb0e8'][i % 5]; x.fillRect(xx, 256 - h, w, h); x.fillStyle = '#fff3b0'; for (let a = 0; a < h - 8; a += 9) for (let b = 3; b < w - 4; b += 7) if ((a + b + i) % 3) x.fillRect(xx + b, 256 - h + a + 4, 3, 4); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, 3.6), new THREE.MeshBasicMaterial({ map: (() => { const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; return q; })(), color: 0xd8d8d8 })); m.position.set(0, 2.5, -Z); root.add(m); for (let x2 = -X; x2 <= X; x2 += 3) k.box(0.18, 3.7, 0.2, 0xffc928, x2, 2.45, -Z + 0.08); k.box(X * 2, 0.7, 0.4, 0x6e4424, 0, 0.35, -Z + 0.1).box(X * 2, 0.2, 0.3, 0xffc928, 0, 4.3, -Z + 0.08); }
  // the big desk and the president's chair
  k.box(4.4, 0.18, 1.7, 0x5e3a1c, 0, 1.05, -2.6).box(4.0, 0.95, 1.3, 0x7a4e2e, 0, 0.5, -2.6).box(1.0, 0.08, 0.7, 0xffffff, -1.2, 1.18, -2.5).box(0.9, 0.06, 0.6, 0xf4ead2, -1.15, 1.24, -2.55, { ry: 0.2 }).cyl(0.1, 0.1, 0.3, 0x58c86a, 1.7, 1.3, -2.8).box(1.2, 0.3, 0.12, 0xffc928, 0, 1.3, -1.95); solid(0, 0.6, -2.6, 2.2, 0.6, 0.85);
  k.box(2.0, 0.5, 1.6, 0xb03048, 0, 0.55, -4.6).box(2.2, 3.0, 0.4, 0xb03048, 0, 1.9, -5.4).ball(0.3, 0xffc928, -1, 3.4, -5.4).ball(0.3, 0xffc928, 1, 3.4, -5.4); solid(0, 1.2, -4.9, 1.2, 1.2, 1);
  for (const s of [-1, 1]) { k.cyl(0.05, 0.05, 3.6, 0xffc928, s * 3.6, 1.8, -5.4).box(0.06, 1.1, 1.0, s > 0 ? 0xff5ca8 : 0x36c5d8, s * 3.6, 2.9, -4.85); }
  k.mesh(root, { roughness: 0.65 });
  const boss = makeMonster(PRESIDENT); boss.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); boss.g.position.set(0, 0.75, -4.5); root.add(boss.g);
  // where the map could be: each place wiggles, opens, and something silly comes out
  const Q = () => new Kit();
  const spots: { p: [number, number]; kit: Kit; verb: string; got: string; col: number; g?: THREE.Group; done: boolean; wob: number }[] = [
    { p: [-7.6, -3.6], kit: Q().cyl(0.55, 0.4, 0.9, 0xc0552d, 0, 0.45, 0).ball(0.8, 0x3a9e48, 0, 1.6, 0).ball(0.6, 0x4fbf4a, 0.5, 2.1, 0.1).ball(0.55, 0x2f8f3f, -0.5, 1.95, 0), verb: 'Look in the plant', got: '🪱 A worm in a tiny hat!', col: 0x58c86a, done: false, wob: 0 },
    { p: [7.4, -3.8], kit: Q().cyl(0.5, 0.6, 0.9, 0x7a4e2e, 0, 0.45, 0).ball(0.85, 0x3d8bff, 0, 1.75, 0).ball(0.5, 0x58c86a, 0.45, 2.0, 0.45, { sz: 0.6 }).ball(0.4, 0x58c86a, -0.4, 1.5, 0.6, { sz: 0.6 }).add(new THREE.TorusGeometry(1.0, 0.05, 8, 30), 0xffc928, 0, 1.75, 0), verb: 'Spin the globe', got: '🧦 A stinky sock!', col: 0x3d8bff, done: false, wob: 0 },
    { p: [-8.2, 1.6], kit: (() => { const q = Q().box(0.9, 3.2, 3.0, 0x5e3a1c, 0, 1.6, 0); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) q.box(0.5, 0.5 + (i % 3) * 0.06, 0.24, [0xff5470, 0x36c5d8, 0xffc928, 0x7bd389, 0xb388ff][(i + r * 2) % 5], 0.25, 0.5 + r * 0.76, -1.15 + i * 0.285); return q; })(), verb: 'Look behind the books', got: '🥪 A very old sandwich!', col: 0xffc928, done: false, wob: 0 },
    { p: [8.0, 1.8], kit: Q().box(0.9, 1.4, 1.7, 0x8f96a8, 0, 0.7, 0).cyl(0.35, 0.35, 0.12, 0xffc928, -0.48, 0.8, 0, { rz: Math.PI / 2 }).box(0.1, 0.6, 0.08, 0xffc928, -0.55, 0.8, 0).box(1.0, 0.1, 1.8, 0xc9ced8, 0, 1.42, 0), verb: 'Open the safe', got: '🧸 The president\'s teddy!', col: 0xb388ff, done: false, wob: 0 },
    { p: [4.7, 3.6], kit: Q().cyl(0.75, 0.75, 0.5, 0xff5ca8, 0, 0.3, 0, {}, 24).cyl(0.7, 0.7, 0.12, 0xffc928, 0, 0.6, 0, {}, 24).ball(0.18, 0xffffff, 0, 0.7, 0), verb: 'Look under the pillow', got: '🐸 Ribbit! A frog!', col: 0xff5ca8, done: false, wob: 0 },
  ];
  let found = 0, busy = false, t = 0, awake = false, nextSnore = 1;
  for (const s of spots) {
    const g = new THREE.Group(); g.position.set(s.p[0], 0, s.p[1]); s.kit.mesh(g); root.add(g); s.g = g; solid(s.p[0], 0.8, s.p[1], s === spots[2] ? 0.45 : 0.55, 0.8, s === spots[2] ? 1.5 : 0.55);
    usables.push({ p: new THREE.Vector3(O.x + s.p[0], O.y + 2.6, O.z + s.p[1]), reach: 2.6, verb: () => (s.done || awake ? '' : s.verb), use: () => { void look(s); } });
  }
  usables.push({ p: new THREE.Vector3(O.x, O.y + 2.8, O.z - 2.4), reach: 2.6, verb: () => (T.wanted() && !awake ? '' : 'Talk'), name: 'the president', use: () => { say(pick(['Hello! I am the president. I had pancakes for lunch.', 'Shhh. I was having a dream about cheese.', 'Good job, hero! Now, where is my teddy?']), monsterVoice(boss.seed, boss.size)); } });
  usables[0].p.set(O.x, O.y + 1.7, O.z + Z - 0.6); room.spawn.set(O.x, O.y + 0.02, O.z + Z - 2.2);
  async function look(s: (typeof spots)[number]) {
    if (busy || s.done) return; s.done = true; s.wob = 1; const at = new THREE.Vector3(O.x + s.p[0], O.y + 1.8, O.z + s.p[1]);
    T.sp.burst(at, 30, [s.col, 0xffffff], 3.5, 0.12, -3);
    if (!T.wanted()) { T.ui.toast(s.got, 2.5); return; }
    if (++found < 3) { T.ui.toast(s.got, 2.5); say(pick(['Nope, not the map!', 'Ha ha! Not in there!', 'Hmm, keep looking!']), monsterVoice(71, 0.5)); return; }
    busy = true; T.sp.burst(at, 80, [0xffd23f, 0xfff3b0, 0xffffff], 5, 0.15, -1); T.cam.kick(0.08, 0.4); T.ui.toast('🗺️ You found the secret map!', 2.2); await new Promise((r) => setTimeout(r, 1600)); awake = true; await T.found(boss); busy = false;
  }
  room.update = (dt: number, player: Player) => {
    t += dt; const p = player.position;
    for (const s of spots) { s.wob = Math.max(0, s.wob - dt * 0.9); s.g!.rotation.z = Math.sin(t * 26) * 0.09 * s.wob; s.g!.scale.setScalar(1 + s.wob * 0.08); }
    const nap = T.wanted() && !awake;
    poseMonster(boss, t, nap ? { emo: 'happy', eyesClosed: 1, tilt: 0.16 + Math.sin(t * 1.4) * 0.05, talk: Math.max(0, Math.sin(t * 1.4)) * 0.5 } : { emo: 'happy', waveR: Math.max(0, Math.sin(t * 3)) * 0.6, lookAt: [p.x - O.x, 1.3, p.z - O.z] });
    nextSnore -= dt; if (nap && nextSnore <= 0) { nextSnore = 1.5; T.sp.burst(new THREE.Vector3(O.x + 0.5, O.y + 3.3, O.z - 3.6), 2, [0xffffff, 0xbfe6ff], 0.5, 0.2, 0.7); }
  };
  if (T.wanted()) { setTimeout(() => { T.ui.toast('🤫 Shhh! He is asleep. Find the map!', 3.5); say('Shhhh! The president is asleep. Look for the secret map!', monsterVoice(71, 0.5)); }, 700); }
  return room;
}
