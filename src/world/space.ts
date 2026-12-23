// Space: after the way up (space/climb.ts) the child flies freely between the planets
// (space/system.ts) and lands where they like: on Mars and Pluto, which they can run all the way
// round (space/mars.ts, space/pluto.ts), and on our own moon, where they are light as a feather:
// star crystals to collect, a flag to plant, a telescope and Zib the moon monster. Going home
// the tank is nearly empty and the ship sputters all the way. It is built like a room
// (interiors.ts), with a scene of its own, and thrown away afterwards.
import * as THREE from 'three';
import { rack } from './getabout';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
import type { R } from '../engine/physics';
import type { Player } from '../actors/player';
import type { LearnUi } from '../ui/learnUi';
import type { Sparkles } from '../fx/sparkles';
import type { FollowCam } from '../engine/camera';
import type { Room, Usable } from './interiors';
import { say, monsterVoice } from '../audio/voice';
import { shipModel } from './spaceBase';
import { Kit } from './kit';
import { tickFire, whiteOut } from '../fx/rocket';
import { buildClimb, worldBall, type Climb } from './space/climb';
import { SUN, groundMat, nebula, planetBall, saturnRings } from './space/balls';
import { Flight, HOME, MOON } from './space/system';
import { Mars } from './space/mars';
import { Pluto } from './space/pluto';
import { Station } from './space/station';
import { RingSurf } from './space/rings';
import type { Learner } from '../learn/engine';
import type { Place, Sky } from './space/kit';
import { NO_HANDS, type Hands } from './space/round';

type World = InstanceType<R['World']>;
export interface SpaceTools { ui: LearnUi; sp: Sparkles; cam: FollowCam; player: Player; pay(n: number): void; ask(title: string, icon: string, note: string): Promise<boolean | null>; fade(on: boolean): void; suit(on: boolean): void; home(): void; /** things done and seen, kept for good */ has(id: string): boolean; find(id: string): boolean; usingPad(): boolean; lend(kind: 'quad', color: number): void; /** keep the best result of a game; true when it is a new best */ best(id: string, score: number): boolean; learner(): Learner | null; /** something to wear, once: true when it is new */ gift(id: string): boolean }
/** `begin`: the trip starts now (the place may have been built a while before) */
export type SpaceRoom = Room & { gas: number; mode: string; tick(player: Player): void; begin(): void; /** what the hands do this frame */ hands(h: Omit<Hands, 'fire'> & { fire: boolean }): void; riding(): Usable | null | undefined; /** for tests */ climb: Climb; flight: Flight; places: Record<string, Place>; sky: Sky };
export const SPACE = new THREE.Vector3(4000, 0, 1500);
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0], O = SPACE;
const R0 = 95, LAND = 74; // how round the little moon is, how far you can walk
const FACTS: [string, string][] = [['Mars', 'Mars has the tallest mountain of any planet!'], ['Jupiter', 'More than a thousand Earths could fit inside Jupiter!'], ['Saturn', 'Saturn is so light that it would float in a giant bathtub!'], ['Uranus', 'One year on Uranus is as long as 84 years on Earth!'], ['Neptune', 'Neptune has the fastest winds of all the planets!']];
const CRATERS: [number, number, number, number][] = [[-26, -20, 11, 2.6], [30, -34, 15, 3.4], [22, 26, 9, 2.2], [-38, 28, 13, 3], [4, -52, 8, 2], [-8, 50, 10, 2.4], [54, 6, 10, 2.6], [-56, -6, 9, 2.2]];
/** the ground of the small moon, falling away on every side */
export function moonAt(x: number, z: number) {
  const d = Math.hypot(x, z); let y = R0 * (Math.sqrt(Math.max(0.02, 1 - (d / (R0 * 1.35)) ** 2)) - 1) * 1.2 + Math.sin(x * 0.11) * Math.cos(z * 0.13) * 0.9 * Math.min(1, d / 14);
  for (const [cx, cz, r, h] of CRATERS) { const u = Math.hypot(x - cx, z - cz) / r; if (u < 1.6) y += u < 1 ? h * (u * u * 1.35 - 1) : h * 0.35 * Math.pow((1.6 - u) / 0.6, 2); } return y;
}

export function buildSpace(RAPIER: R, world: World, env: THREE.Texture | null, T: SpaceTools): SpaceRoom {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05061a); scene.environment = env; scene.environmentIntensity = 0.16;
  const root = new THREE.Group(); root.position.copy(O); scene.add(root); const skyG = new THREE.Group(), moonG = new THREE.Group(); root.add(skyG, moonG); moonG.visible = false;
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(O.x, O.y, O.z));
  scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x40305a, 0.55)); const sun = new THREE.DirectionalLight(0xfff2dc, 3.0); scene.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); { const c = sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 120; } sun.shadow.normalBias = 0.05;
  // ---------- stars: two sizes, a soft milky way ----------
  for (const [n, size, op] of [[2600, 2.2, 0.8], [420, 4.4, 1]] as const) { const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new THREE.Vector3(), c = new THREE.Color(); for (let i = 0; i < n; i++) { v.randomDirection(); if (i % 2) { v.y = v.y * 0.22 + v.x * 0.35; v.normalize(); } v.multiplyScalar(2600); pos.set([v.x, v.y, v.z], i * 3); c.setHSL(pick([0.6, 0.13, 0.9, 0.55]), 0.7, 0.78 + Math.random() * 0.2); col.set([c.r, c.g, c.b], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: op, depthWrite: false, fog: false })); m.frustumCulled = false; skyG.add(m); }
  const clouds = nebula(2700); skyG.add(clouds); clouds.visible = false;
  { const s = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe9b0 })); s.position.copy(SUN).multiplyScalar(2000); skyG.add(s); }
  const ship = shipModel(); root.add(ship.g);
  // ---------- the little moon ----------
  { const N = 72, S = 236, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), c1 = new THREE.Color(0xd8cfe8), c2 = new THREE.Color(0x9a8fc0), c3 = new THREE.Color(0xf4e6ff); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * S, z = (j / N - 0.5) * S, y = moonAt(x, z); pos.push(x, y, z); const n = Math.sin(x * 0.4) * Math.cos(z * 0.37) * 0.5 + 0.5; c.copy(c1).lerp(c2, n * 0.45); for (const [cx, cz, r] of CRATERS) { const u = Math.hypot(x - cx, z - cz) / r; if (u < 0.9) c.lerp(c2, 0.6); else if (u < 1.25) c.lerp(c3, 0.6); } col.push(c.r, c.g, c.b); if (i < N && j < N) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, groundMat(0.95, 0.8)); m.receiveShadow = true; moonG.add(m); world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(pos), new Uint32Array(idx))!, body); }
  { const q = new Kit(); let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 12 + r() * 74, x = Math.cos(a) * d, z = Math.sin(a) * d, k = 0.3 + r() * 1.1; q.add(new THREE.DodecahedronGeometry(k, 0), i % 3 ? 0xa79cc8 : 0xc8bee0, x, moonAt(x, z) + k * 0.25, z, { ry: i, rx: i * 0.7 }); } for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 14 + r() * 62, x = Math.cos(a) * d, z = Math.sin(a) * d, y = moonAt(x, z), h = 0.8 + r() * 1.6, c = [0x7bffd8, 0xff9ce8, 0xb9a0ff][i % 3]; q.cyl(0.09, 0.14, h, 0x8f7fd0, x, y + h / 2, z, { rz: (r() - 0.5) * 0.4 }, 7).ball(0.34, c, x, y + h, z); } const m = q.mesh(moonG, { roughness: 0.6 }); m.castShadow = true; }
  const far: THREE.Object3D[] = []; { const w = worldBall(90, { value: 1 }, SUN, 0.5, 0.3); w.g.position.set(-240, 150, -420); w.t.value = 40; moonG.add(w.g); far.push(w.g); const sat = planetBall({ r: 60, kind: 'bands', cols: [0xefd49a, 0xd8ac68, 0xfbecc4, 0xc89a5c], air: 0xffdc90, bands: 8 }); sat.g.add(saturnRings(60, 77, 135)); sat.g.rotation.z = 0.3; sat.g.position.set(330, 170, -330); moonG.add(sat.g); far.push(sat.m); const ju = planetBall({ r: 74, kind: 'bands', cols: [0xe6bf92, 0xb8764a, 0xf3e2c6, 0x8f4a30], air: 0xffb070, bands: 9, storm: true }); ju.g.position.set(-420, 120, 260); moonG.add(ju.g); far.push(ju.m); }
  const crysG = new Kit().cone(0.35, 1.3, 0x9ff5ff, 0, 0.65, 0, {}, 6).cone(0.22, 0.9, 0xffa8f0, 0.3, 0.42, 0.1, { rz: -0.4 }, 6).cone(0.2, 0.8, 0xfff0a0, -0.28, 0.38, 0, { rz: 0.45 }, 6).geo(), crysM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, emissive: 0x334466 });
  const crystals = ([[-26, -20], [30, -34], [22, 26], [-38, 28], [4, -52], [-8, 50], [54, 6], [-56, -6]] as const).map(([x, z]) => { const m = new THREE.Mesh(crysG, crysM); m.position.set(x, moonAt(x, z), z); m.scale.setScalar(1.5); m.castShadow = true; moonG.add(m); return { m, got: false }; });
  const zib = makeMonster({ color: 0x7bffd8, shape: 'bean', eyes: 3, iris: 0x7048e8, top: 'antenna', tipColor: 0xffd23f, gloss: true, teeth: 'one', tail: 'fluff', size: 0.95 }), Z = new THREE.Vector3(-12, moonAt(-12, -15), -15); zib.g.position.copy(Z); zib.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); moonG.add(zib.g);
  { const hx = -17, hz = -20, y = moonAt(hx, hz), q = new Kit().ball(3.2, 0xffb0e0, hx, y - 0.2, hz, { sy: 0.85 }).cyl(0.9, 0.9, 1.2, 0x7048e8, hx + 1.9, y + 0.9, hz + 2.2, { rx: Math.PI / 2, rz: -0.7 }, 20).ball(0.5, 0xfff3b0, hx - 0.6, y + 1.6, hz + 2.4, { sz: 0.4 }).cyl(0.06, 0.06, 1.6, 0xffffff, hx, y + 3.2, hz).ball(0.24, 0xffd23f, hx, y + 4.1, hz); q.mesh(moonG, { roughness: 0.4 }); world.createCollider(RAPIER.ColliderDesc.ball(2.9).setTranslation(hx, y, hz), body); }
  const tel = new THREE.Vector3(14, moonAt(14, -12), -12); new Kit().cyl(0.07, 0.07, 1.6, 0xffffff, tel.x - 0.3, tel.y + 0.75, tel.z, { rz: -0.25 }).cyl(0.07, 0.07, 1.6, 0xffffff, tel.x + 0.3, tel.y + 0.75, tel.z, { rz: 0.25 }).cyl(0.28, 0.2, 1.9, 0x3d5fe0, tel.x, tel.y + 1.75, tel.z, { rx: -0.9 }, 16).cyl(0.31, 0.31, 0.2, 0xffc928, tel.x, tel.y + 2.3, tel.z - 0.72, { rx: -0.9 }, 16).mesh(moonG);
  const flagP = new THREE.Vector3(8, moonAt(8, 14), 14), flag = new THREE.Group(); { const q = new Kit().cyl(0.06, 0.06, 3.4, 0xffffff, 0, 1.7, 0).box(1.9, 1.15, 0.06, 0xff5ca8, 0.98, 2.75, 0).ball(0.36, 0xffffff, 0.98, 2.75, 0.02, { sz: 0.2 }).ball(0.16, 0x1b1b2f, 0.98, 2.75, 0.07, { sz: 0.3 }); q.mesh(flag); flag.position.copy(flagP); flag.visible = false; moonG.add(flag); }
  const flagRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff9ce8, transparent: true, opacity: 0.8 })); flagRing.position.copy(flagP).y += 0.12; moonG.add(flagRing);

  // ---------- the way up (space/climb.ts) ----------
  const starsM = skyG.children.filter((o) => (o as THREE.Points).isPoints).map((o) => { const m = (o as THREE.Points).material as THREE.PointsMaterial; m.userData.full = m.opacity; return m; });
  const climb = buildClimb({ root, O, ship, sun, stars: starsM, T, done: () => toStars() });

  // ---------- the gas gauge: just a picture and a bar ----------
  const gauge = document.createElement('div'); gauge.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:12;display:flex;align-items:center;gap:8px;background:#23305acc;border-radius:999px;padding:6px 14px;font-size:24px'; gauge.innerHTML = '<span>⛽</span><div style="width:190px;height:16px;border-radius:9px;background:#0006;overflow:hidden"><div style="height:100%;width:100%;border-radius:9px;background:#7bd389"></div></div>'; gauge.style.display = 'none'; const barEl = gauge.querySelectorAll('div')[1];
  let mode: 'up' | 'out' | 'moon' = 'up', drift = 0; const orient = new THREE.Quaternion(); let t = 0, busy = false, zibT = 0, look = 0, gems = 0, fired = false;
  const usables: Usable[] = [], W = (p: THREE.Vector3, y: number) => new THREE.Vector3(O.x + p.x, O.y + p.y + y, O.z + p.z);
  const shipAt = new THREE.Vector3(0, moonAt(0, 0), 0);
  // two moon buggies next to the ship
  rack(moonG, -9, moonAt(-9, 7), 7, 0.5, [['quad', 0xf4f0ff], ['quad', 0xff9ce8]], (p, verb, go) => usables.push({ p: W(p, 1.7), reach: 2.6, verb: () => (busy ? '' : verb), use: go }), (k, c) => T.lend(k as 'quad', c));
  usables.push({ p: W(shipAt, 2.0), reach: 7, verb: () => (busy ? '' : 'Fly on'), name: 'spaceship', use: () => offMoon() });
  usables.push({ p: W(Z, 2.4), reach: 4.6, verb: () => (busy ? '' : 'Talk'), name: 'Zib', use: () => { void talk(); } });
  usables.push({ p: W(flagP, 1.8), reach: 2.8, verb: () => (flag.visible || busy ? '' : 'Plant your flag'), use: () => { flag.visible = true; flagRing.visible = false; T.sp.burst(W(flagP, 2), 60, undefined, 5, 0.15, -1); T.sp.firework(W(flagP, 14)); T.pay(3); T.ui.toast('🚩 Your flag is on the moon! 🪙 +3', 3); say('Your very own flag, on the moon!'); } });
  usables.push({ p: W(tel, 2.4), reach: 2.6, verb: () => (busy ? '' : 'Look at the planets'), use: () => { const [name, more] = FACTS[look++ % FACTS.length]; T.ui.toast(`🔭 ${name}: ${more}`, 4.5); say(more); } });
  // ---------- flying about ----------
  const sky: Sky = { T, root, O, ship, sun, hands: { ...NO_HANDS }, t: 0, get busy() { return busy; }, set busy(v) { busy = v; }, W: (p, up = 0) => new THREE.Vector3(O.x + p.x, O.y + p.y + up, O.z + p.z), find: (id) => T.find(id), has: (id) => T.has(id), stay: null, takeOff: (from) => flyFrom(from) };
  const flight = new Flight(sky), nearU: Usable = { p: new THREE.Vector3(), reach: 99, name: '', verb: () => flight.near?.verb ?? '', use: () => { if (flight.near) flight.landAt(flight.near); } };
  /** a place behind a dark screen: our own world, and the moon */
  const gate = (id: string, name: string, icon: string, color: number, at: THREE.Vector3, r: number, verb: string, go: () => void): Place => ({ id, name, icon, color, at, r, verb, land() { if (busy) return; busy = true; T.fade(true); setTimeout(go, 420); }, update() {} });
  const mars = new Mars(sky), pluto = new Pluto(sky), station = new Station(sky), saturn = new RingSurf(sky), home = gate('home', 'Monster World', '🌍', 0x3ec76a, HOME.at, HOME.r, 'Fly home', () => T.home()), moon = gate('moon', 'the moon', '🌙', 0xb9a0ff, MOON.at, MOON.r, 'Land', () => arrive()), places: Record<string, Place> = { home, moon, station, mars, saturn, pluto };
  for (const q of Object.values(places)) flight.add(q); mars.g.visible = pluto.g.visible = false; const eye = new THREE.Vector3();
  const room: SpaceRoom = {
    climb,
    begin() { document.body.appendChild(gauge); T.suit(true); climb.begin(); film = climb.shot(); },
    flight, places, sky, scene, name: 'SPACE', theme: 'lobby', spawn: O.clone(), usables: [], items: [], held: null, flying: true, get gas() { return flight.gas; }, set gas(v) { flight.gas = v; }, get mode() { return sky.stay ? (sky.stay as unknown as Place).id : mode; },
    get wheels() { return mode === 'moon' && !busy; },
    grab() {}, throwHeld() {}, camera() {}, onExit() {}, exit: () => back(),
    hands(h) { const tap = h.fire && !fired; fired = h.fire; Object.assign(sky.hands, h, { fire: tap }); },
    riding() { if (mode === 'moon') return undefined; if (mode === 'up' || busy) return null; if (sky.stay) return sky.stay.use(); if (!flight.near) return null; nearU.p.copy(sky.W(flight.pos, 5.5)); nearU.name = flight.near.name; return nearU; },
    how: () => (mode === 'out' && !busy ? (sky.stay ? sky.stay.how : 'space') : null),
    step() {}, tick(player) {
      if (mode === 'moon' || (sky.stay && !sky.stay.inShip)) return; drift = mode === 'up' ? climb.drift : 0; ship.g.updateMatrixWorld(); const s = ship.seat.clone().applyMatrix4(ship.g.matrixWorld); ship.g.getWorldQuaternion(orient); if (drift) { const u = new THREE.Vector3(0, 1, 0).applyQuaternion(orient); s.addScaledVector(u, drift * (0.16 + Math.sin(t * 1.7) * 0.07)); } player.seat = { x: s.x, y: s.y, z: s.z, facing: Math.PI }; player.orient = orient;
    },
    shot: () => film, skip: () => { if (mode === 'up') toStars(); else back(); },
    update(dt, player) {
      t += dt; sky.t = t; const gas = flight.gas; barEl.style.width = `${Math.max(0, gas) * 100}%`; barEl.style.background = gas < 0.3 ? '#ff5470' : gas < 0.55 ? '#ffc928' : '#7bd389'; gauge.style.display = T.ui.open || mode !== 'out' || sky.stay ? 'none' : 'flex'; tickFire(dt);
      if (mode === 'moon') { ship.burn(0); film = null; walk(dt, player); return; }
      if (mode === 'up') { ship.burn(climb.flame); climb.step(dt, !!room.push, sky.hands.x, player); if (mode === 'up') { film = climb.shot(); return; } }
      const fly = !sky.stay; if (sky.stay) sky.stay.step(dt); else if (!busy) { flight.step(dt); ship.burn(flight.homing && Math.sin(t * 17) + Math.sin(t * 5) < -0.6 ? 0 : flight.burn + Math.sin(t * 40) * 0.08); }
      if (fly || !sky.stay) { sun.target.position.copy(ship.g.position).add(O); sun.position.copy(sun.target.position).addScaledVector(SUN, 60); } room.tick(player); film = sky.stay ? sky.stay.shot(dt) : flight.shot(dt); if (film) { eye.copy(film.eye).sub(O); skyG.position.copy(eye); } flight.update(dt, eye, !sky.stay);
    },
    dispose() { gauge.remove(); whiteOut(0); T.player.orient = null; T.player.act = null; world.removeRigidBody(body); T.player.gravityK = 1; T.suit(false); scene.traverse((o) => { const m = o as THREE.Mesh; if ((m as any).isMesh || (m as any).isPoints || (m as any).isSprite) { m.geometry.dispose(); const mm = m.material as THREE.MeshStandardMaterial; if (mm.map && !Array.isArray(mm)) mm.map.dispose(); } }); },
  };

  let film: ReturnType<NonNullable<Room['shot']>> = null;
  /** On to the planets: the stick steers now. */
  function toStars() {
    climb.end(); clouds.visible = true; mode = 'out'; drift = 0; T.player.act = null; ship.fold(1); flight.start(new THREE.Vector3(0, 4, 40), new THREE.Vector3(0, 0.02, -1)); room.tick(T.player); T.ui.toast('⭐ Fly where you like! Golden rings make you fast!', 4); say('Fly where you like! The golden rings make you fast!', monsterVoice(71, 0.5));
  }
  /** the ship flies on, away from a place */
  function flyFrom(p: Place) { const s = ship.g.position.clone(), away = s.clone().sub(p.at).normalize(); flight.start(s.addScaledVector(away, 6), away.lerp(new THREE.Vector3(0, away.y * 0.3, away.z || -1), 0.4), 50, p); room.tick(T.player); }
  /** Esc or ○ */
  function back() { if (busy) return; if (mode === 'up') return; if (sky.stay) sky.stay.off(); else void leave(); }
  function offMoon() { if (busy) return; busy = true; T.fade(true); setTimeout(() => { mode = 'out'; room.flying = true; room.usables.length = 0; moonG.visible = false; const P = T.player; P.setSolid(false); P.gravityK = 1; ship.fold(1); flight.start(MOON.at.clone().add(new THREE.Vector3(24, 14, -46)), new THREE.Vector3(0.6, 0, -1), 40, moon); room.tick(P); film = flight.shot(0.016); T.cam.film(film); T.fade(false); busy = false; }, 420); }
  /** Down on the moon: out of the ship, and look how high you can jump! */
  function arrive() {
    mode = 'moon'; room.flying = false; film = null; room.usables.push(...usables); flight.show(false); moonG.visible = true; skyG.position.set(0, 0, 0); ship.g.position.copy(shipAt); ship.g.rotation.set(0, Math.PI, 0); ship.fold(0); world.createCollider(RAPIER.ColliderDesc.cuboid(2, 1.6, 3.6).setTranslation(shipAt.x, shipAt.y + 2.9, shipAt.z), body);
    const P = T.player; P.seat = null; P.orient = null; P.setSolid(true); P.gravityK = 0.24; P.teleport(O.x + 6, O.y + moonAt(6, 3) + 1.5, O.z + 3, Math.PI * 0.5); P.home.set(O.x + 6, O.y + 3, O.z + 3); T.cam.snap(P.position, -0.6); T.cam.pitch = 0.3; T.fade(false); busy = false; flight.gas = 1;
    T.ui.toast('🌙 You are on the moon! Jump!', 3.5); say('You are on the moon! You are so light here! Try to jump!');
  }
  function walk(dt: number, player: Player) {
    const p = player.position, x = p.x - O.x, zz = p.z - O.z; sun.position.set(p.x + 38, p.y + 40, p.z + 26); sun.target.position.copy(p); far.forEach((g, i) => { g.rotation.y += dt * 0.02 * (i + 1); });
    crystals.forEach((c, i) => { c.m.rotation.y += dt; if (!c.got) { c.m.position.y = moonAt(c.m.position.x, c.m.position.z) + 0.25 + Math.sin(t * 2 + i) * 0.15; if (Math.hypot(c.m.position.x - x, c.m.position.z - zz) < 2.2 && Math.abs(p.y - O.y - c.m.position.y) < 3) { c.got = true; c.m.visible = false; gems++; T.pay(2); T.sp.burst(W(c.m.position, 0.8), 50, [0x9ff5ff, 0xffa8f0, 0xfff0a0], 5, 0.16, -1); T.ui.toast(gems === crystals.length ? '💎 ALL the crystals! 🪙 +10' : `💎 Star crystal ${gems} / ${crystals.length}! 🪙 +2`, 2.4); if (gems === crystals.length) { T.pay(10); T.sp.firework(new THREE.Vector3(p.x, p.y + 14, p.z)); } } } });
    // too far out: float gently back
    const d = Math.hypot(x, zz); if (player.wheels) player.roll = Math.min(player.roll, d > LAND - 16 && Math.sin(player.facing) * x + Math.cos(player.facing) * zz > 0 ? Math.max(1.5, (LAND - 2 - d) * 0.8) : 15); // so light that a fast buggy would fly off
    if (d > LAND) { player.knock((-x / d) * 7 * dt * 6, (-zz / d) * 7 * dt * 6); if (d > LAND + 8) player.teleport(O.x + (x / d) * (LAND - 3), O.y + moonAt((x / d) * (LAND - 3), (zz / d) * (LAND - 3)) + 1, O.z + (zz / d) * (LAND - 3)); }
    const near = Math.hypot(Z.x - x, Z.z - zz) < 12; zibT -= dt; zib.g.position.set(Z.x, Z.y + Math.max(0, Math.sin(t * 1.3)) * 0.9, Z.z); zib.g.rotation.y = near ? Math.atan2(x - Z.x, zz - Z.z) : Math.sin(t * 0.4); zib.g.scale.setScalar(zib.size * 0.8); poseMonster(zib, t, { emo: 'happy', waveR: near ? Math.max(0, Math.sin(t * 5)) : 0, talk: zibT > 0 ? Math.abs(Math.sin(t * 12)) * 0.7 : 0, lookAt: near ? [x, p.y - O.y + 1.2, zz] : undefined });
  }
  async function talk() {
    if (busy) return; busy = true; const v = monsterVoice(zib.seed, zib.size);
    try {
      const i = await T.ui.story('👾', '<p style="font-size:28px;font-weight:700">"Zib zob! I am Zib! Did you come from the blue ball?"</p>', [{ text: '🌍 Yes! From Monster World!' }, { text: '🌙 Why can I jump so high?' }, { text: '🧀 Is the moon made of cheese?' }], 'Zib zob! I am Zib! Did you come from the blue ball?'); zibT = 4;
      const s = ['Wow! I see it every night. It is very pretty!', 'The moon is small, so it pulls you down only a little!', 'No, silly! It is rock and dust. I licked it.'][i]; T.ui.toast(`Zib: ${s}`, 4); say(s, v); await new Promise((r) => setTimeout(r, 4000));
      const r = await T.ask('Zib has a puzzle', '👾', 'Zib gives you a moon present!'); if (r) { T.pay(5); T.ui.toast('Zib gave you a present! 🪙 +5', 3); say('Zib zob! So smart! A present for you!', v); T.sp.burst(W(Z, 2), 60, undefined, 5, 0.15, -1); }
    } finally { busy = false; }
  }
  async function leave() {
    if (busy) return; busy = true; const i = await T.ui.story('🚀', '<p style="font-size:28px;font-weight:700">Fly home now?</p>', [{ text: '🏠 Yes, let\'s go home' }, { text: '⭐ Stay a little longer' }], 'Fly home now?'); busy = false; if (i !== 0) return; goBack();
  }
  /** the last bit of the way home, on the last drops of gas */
  function goBack() {
    if (busy) return; busy = true; T.fade(true);
    setTimeout(() => {
      mode = 'out'; ship.fold(1); room.flying = true; room.usables.length = 0; moonG.visible = false; T.player.setSolid(false); T.player.gravityK = 1; flight.home(); room.tick(T.player); film = flight.shot(0.016); T.cam.film(film); T.fade(false); busy = false; T.ui.toast('🌍 Home is straight ahead!', 3);
    }, 420);
  }
  return room;
}
