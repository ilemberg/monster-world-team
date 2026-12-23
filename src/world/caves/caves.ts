// The mountain caves, put together: the hall behind the stone monster's mouth with the fire sticks,
// the torches along the ways (light them all!), dripstones, crystals and glowing mushrooms, and all
// the chambers the other files build. Everything found is kept as `cave:<id>` in `profile.found`.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { thin } from '../../engine/thin';
import { signTex, Kit } from '../kit';
import type { HallTools } from '../halls/hall';
import type { Room } from '../interiors';
import { O, TAU, Under, V, dice, rockMat } from '../under/base';
import { crystals, mushroom } from '../under/decor';
import { abyss } from './abyss';
import { bats } from './bats';
import { bones } from './bones';
import { dark } from './dark';
import { cathedral } from './cathedral';
import { den } from './den';
import type { Hold } from './hold';
import { ice } from './ice';
import { paint } from './paint';
import { CELLS, CRACK, DOOR, cave, cell, floorAt, roofAt, shell } from './shape';
import { starlake } from './starlake';
import { Torches } from './torch';
import { vale } from './vale';

type World = InstanceType<R['World']>;
/** what the closet calls the prizes */
const PRIZE: Record<string, string> = { batears: 'cave-bats', gloomy: 'cave-gloomy', bone: 'cave-bone', crystal: 'cave-crystal', 'suit-cave': 'suit-cave', 'suit-yeti': 'suit-yeti' };
/** torches on the walls: from a spot on the way towards a side */
const TORCH: [number, number, number, number][] = [[-1, -6, -1, -0.25], [0.5, -16, 1, 0], [-3, -46, -1, -0.3], [4, -30, 1, 0.5], [-34, -25, 0.2, 1], [22, -35, 0.1, 1], [0, -69, 1, 0], [-1, -83, -0.7, -1], [-22, -77.5, 0.1, 1], [21, -77, 0.2, 1], [-41, -101, -1, -0.4], [4, -133, 1, -0.5], [0.5, -143, 1, 0], [23, -177.5, 0.2, 1]];
const HELLO: Record<string, [string, string]> = {
  paint: ['THE PAINTED CAVE', 'Look! Somebody painted on the rocks. Hold me close to a picture!'], gems: ['THE CRYSTAL ROOM', 'Ooooh! Sparkly!'], bones: ['THE BONE YARD', 'Those are BIG bones. Somebody fell apart here!'], fork: ['', 'Three ways! Left I hear flapping. Right it is freezing. And straight on... brrr, so dark!'],
  bats: ['THE BAT HALL', 'Shh! Bats! Light all the bowls. I think they want a party!'], ice: ['THE ICE CAVE', 'Brrr! Do not drip on me! Hey, is somebody INSIDE that ice?'], dark: ['THE DARK HALL', 'Do you see the eyes? Go close with me. I am sure they are nice!'], den: ['THE YETI\'S DEN', ''], abyss: ['THE GREAT DEEP', ''], stars: ['THE LAKE OF STARS', 'Shh... look up. Is that... the SKY?'], geyser: ['THE HOT SPRING', 'Warm water! It goes all the way UP! I bet it could carry you.'],
};
export function buildCaves(RAPIER: R, world: World, env: THREE.Texture | null, T: HallTools, out: { top(): void }): Room {
  const U = new Under(RAPIER, world, env, T, {
    name: 'MONSTER CAVES', id: 'cave:', fog: [0x0c0a14, 0.014], back: 0x07060c, hemi: [0x6a7ab8, 0x3a2a30, 0.62], sun: [0x000000, 0], env: 0.05, dark: true, beam: true,
    ground(u) { const G = shell(), rock = rockMat(false, 0.22); for (const g of [G.floor, G.walls, G.roof]) { const m = new THREE.Mesh(g, rock); m.receiveShadow = g !== G.roof; m.castShadow = g === G.walls; m.userData.keep = true; u.root.add(m); } thin.add(world.createCollider(RAPIER.ColliderDesc.trimesh(G.hard.v, G.hard.i), u.body).handle); },
  });
  const F = new Torches(U), { k, lit } = U.zone('root'), R = dice(77), gift = (id: string) => { const L = T.learner(), p = PRIZE[id] ?? id; if (!L) return false; if (L.p.owned.includes(p)) return false; L.p.owned.push(p); L.save(); return true; };
  const P = paint(U, F), B = bats(U, F, gift), I = ice(U, F, gift), D = dark(U, F, gift), N = den(U, F, gift, out), K = bones(U, F, gift);
  // the soft light has the colour of the place: lilac among the crystals, violet from the deep below, almost none under the stars
  { const base = [new THREE.Color(0x6a7ab8), new THREE.Color(0x3a2a30)], S: [(me: THREE.Vector3) => number, THREE.Color, THREE.Color, number][] = [
    [(me) => 1 - THREE.MathUtils.smoothstep(Math.hypot(me.x - cell('crystal').x, me.z - cell('crystal').z), 24, 34), new THREE.Color(0xb8a4ff), new THREE.Color(0x7a48b0), 1.25],
    [(me) => THREE.MathUtils.smoothstep(-me.z, 192, 204), new THREE.Color(0x4a5ab8), new THREE.Color(0x9a58f0), 1.15],
    [(me) => 1 - THREE.MathUtils.smoothstep(Math.hypot(me.x - cell('stars').x, me.z - cell('stars').z), 28, 38), new THREE.Color(0x4a6ab8), new THREE.Color(0x1a2a4a), 0.4]], k = [0, 0, 0];
  U.steps.push((dt, _t, me) => { U.hemi.color.copy(base[0]); U.hemi.groundColor.copy(base[1]); S.forEach(([f, a, b, i], n) => { k[n] += (f(me) - k[n]) * Math.min(1, dt * 2); if (k[n] < 0.004) return; U.hemi.color.lerp(a, k[n]); U.hemi.groundColor.lerp(b, k[n]); U.hemi.intensity += (i - U.hemi.intensity) * k[n]; }); }); }
  const L = starlake(U, F), H = cathedral(U, F, gift), A = abyss(U, F), G = vale(U, F, out), HOLDS: Hold[] = [L, H, A, G], held = () => HOLDS.find((h) => h.on);
  U.room.spawn = V(O.x, O.y + floorAt(0, 4.6) + 0.05, O.z + 4.6);

  // ================= the hall behind the mouth =================
  const y0 = floorAt(0, 6), dz = 8.3; k.add(new THREE.TorusGeometry(2, 0.55, 9, 26, Math.PI), 0x8f7862, 0, y0 + 2.2, dz).cyl(0.5, 0.7, 2.6, 0x9d866e, -2.05, y0 + 1, dz, {}, 9).cyl(0.5, 0.7, 2.6, 0x9d866e, 2.05, y0 + 1, dz, {}, 9);
  for (const x of [-1.1, -0.4, 0.4, 1.1]) k.cone(0.26, 0.8 + Math.abs(x) * 0.25, 0xf2e8d0, x, y0 + 3.55 - Math.abs(x) * 0.12, dz - 0.35, { rx: Math.PI }, 9);
  { const day = new THREE.Mesh(new THREE.PlaneGeometry(4, 4.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 1.12, 1.3), fog: false })); day.position.set(0, y0 + 2, dz + 0.35); day.rotation.y = Math.PI; U.root.add(day); const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.62), new THREE.MeshBasicMaterial({ map: signTex('WAY OUT', '#ffe89a', '#5e4028'), fog: false })); sg.position.set(0, y0 + 5.15, dz - 0.62); sg.rotation.y = Math.PI; U.root.add(sg); for (const o of [day, sg]) o.userData.noCollide = true; }
  U.lamp(0, y0 + 2.6, dz - 2, 0xd8e8ff, 0.28); for (const s of [-1, 1]) U.solid(s * 3.4, y0 + 2, dz + 0.2, 1.4, 3, 0.6);
  // the stand with the fire sticks
  const SX = 3.6, SZ = -0.6, sy = floorAt(SX, SZ); k.cyl(0.95, 1.15, 0.9, 0x7a7484, SX, sy + 0.4, SZ, {}, 11).cyl(1.05, 1.05, 0.14, 0x9d94a8, SX, sy + 0.9, SZ, {}, 20); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; k.cyl(0.05, 0.036, 0.95, 0x6b4426, SX + Math.sin(a) * 0.62, sy + 1.4, SZ + Math.cos(a) * 0.62, { rx: Math.cos(a) * 0.25, rz: -Math.sin(a) * 0.25 }, 8).cyl(0.09, 0.065, 0.2, 0xd8c29a, SX + Math.sin(a) * 0.75, sy + 1.86, SZ + Math.cos(a) * 0.75, { rx: Math.cos(a) * 0.25, rz: -Math.sin(a) * 0.25 }, 10); } U.round(SX, sy + 0.5, SZ, 1, 0.5);
  F.add(SX, SZ, { h: 1.25, lit: true, size: 1.1, k: 1, y: sy });
  U.use(V(SX, sy + 2.9, SZ), 3.4, () => (F.has ? '' : 'Take a fire stick'), () => { F.take(); T.title?.('FIRE STICK!'); F.says(U.find('stick') ? 'Hi! I am Cinder, the fire! Hold me up and I light the way. Let us light ALL the torches!' : 'You came back! I missed you! Hold me up!'); }, 'fire');

  // ================= torches on the walls: all of them burn, and Cinder learns a trick =================
  const wall = (x: number, z: number, dx: number, dz: number) => { const l = Math.hypot(dx, dz); for (let i = 0; i < 60 && cave(x, z).d < -0.75; i++) { x += (dx / l) * 0.25; z += (dz / l) * 0.25; } return [x, z]; };
  const spots = TORCH.map(([x, z, dx, dz2], i) => { const [a, b] = wall(x, z, dx, dz2); F.add(a, b, { id: 't' + i, h: 2.1 }); return [a, b] as [number, number]; });
  const all = () => { F.rainbow = true; for (const f of F.fires) if (!f.bowl || f.id) f.rainbow = true; }; if (F.fires.filter((f) => f.id).every((f) => f.lit)) all();
  F.onAll = () => { all(); if (!U.find('all-torches')) return; T.title?.('ALL THE TORCHES BURN!'); setTimeout(() => { F.says('Look at me! I can do RAINBOW now! Thank you!'); T.pay(15); T.ui.toast('🔥 Every torch in the caves burns! 15 coins!', 4); for (let i = 0; i < 3; i++) T.sp.firework(T.player.position.clone().add(V((i - 1) * 3, 5, 0))); }, 1600); };

  // ================= dripstones, crystals and little lights =================
  const roofK = new Kit(), stone = (x: number, z: number) => { const c = cave(x, z); return c.d < 0 ? CELLS.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) - b.r < Math.hypot(a.x - x, a.z - z) - a.r ? b : a)).rock : 0x8a7468; }, busy = (x: number, z: number) => Math.hypot(x - DOOR.x, z - DOOR.z) < 6 || z < CRACK.z1 + 2 && z > CRACK.z0 - 2 && Math.abs(x) < 24 || Math.hypot(x, z - 5) < 8 || spots.some(([a, b]) => Math.hypot(a - x, b - z) < 1.4) || F.fires.some((f) => Math.hypot(f.p.x - x, f.p.z - z) < 1.5) || K.CHESTS.some(([a, b]) => Math.hypot(a - x, b - z) < 1.9) || Math.hypot(x - N.yeti.x, z - N.yeti.z) < 10 || Math.hypot(x - N.spring.x, z - N.spring.z) < 5 || Math.hypot(x - K.at.x, z - K.at.z) < 6;
  const tone = (c: number, l: number) => new THREE.Color(c).offsetHSL(0, 0, l).getHex(); let n = 0;
  for (let i = 0; i < 1500 && n < 150; i++) { const x = -66 + R() * 132, z = -190 + R() * 198, c = { ...cave(x, z) }; if (c.d > -0.5 || c.d < -3.4 || c.path > 0.02 || busy(x, z) || Math.hypot(x - 44, z + 70) < 15) continue; n++; const h = (0.7 + R() * 2.2) * (c.d > -1.6 ? 1.15 : 0.7), r = 0.2 + h * 0.13, col = stone(x, z), y = floorAt(x, z); k.cone(r, h, tone(col, -0.02), x, y + h / 2 - 0.12, z, {}, 9).cone(r * 0.7, h * 0.55, tone(col, -0.05), x + r * 1.2, y + h * 0.24, z + r * 0.4, {}, 8); if (c.d < -1.2 && h > 1.6) U.round(x, y + h * 0.3, z, r * 0.8, h * 0.3); if (R() < 0.4) mushroom(U, 'root', x + r * 2, z - r * 1.6, 0.3 + R() * 0.35, 0.2 + R() * 0.14, [0x7a5aa8, 0x3a8a9a, 0xa85a7a][i % 3], [0xb48aff, 0x5ae0e0, 0xff8ac0][i % 3], floorAt(x + r * 2, z - r * 1.6), false); }
  n = 0; for (let i = 0; i < 2200 && n < 230; i++) { const x = -66 + R() * 132, z = -190 + R() * 198, c = cave(x, z).d; if (c > -0.6 || Math.hypot(x - 33, z + 178) < 5) continue; n++; const icy = Math.hypot(x - 44, z + 70) < 20, h = (0.8 + R() * R() * 4.6) * Math.min(1, -c / 3 + 0.4), y = roofAt(x, z); roofK.cone(0.16 + h * 0.1, h, icy ? 0xbfe8ff : tone(stone(x, z), -0.08), x, y - h / 2 + 0.5, z, { rx: Math.PI }, 8); if (R() < 0.35) roofK.cone(0.12 + h * 0.06, h * 0.6, icy ? 0xd8f4ff : tone(stone(x, z), -0.04), x + 0.4, y - h * 0.3 + 0.5, z + 0.2, { rx: Math.PI }, 7); }
  U.hang(roofK, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  { const g = cell('gems'); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, r = g.r - 1.2 - (i % 3) * 0.3, x = g.x + Math.sin(a) * r, z = g.z + Math.cos(a) * r; if (cave(x, z).path > 0.02 || busy(x, z)) continue; crystals(lit, x, floorAt(x, z) - 0.2, z, 5 + (i % 3), [0xc86aff, 0xff6ad0, 0x7a8aff][i % 3], 0.75 + (i % 3) * 0.28, i + 20); U.round(x, floorAt(x, z) + 0.6, z, 0.7, 0.9); } U.lamp(g.x, 3, g.z, 0xd06aff, 0.9); }
  for (const [x, z, c, s] of [[-7, -6.5, 0xffa04a, 0.5], [11.5, -45, 0xffc06a, 0.55], [-15, -127, 0x4a8aff, 0.9], [14.5, -113, 0x3ae0d0, 0.8], [5.5, -86.5, 0xff9a5a, 0.55]] as const) if (cave(x, z).d < 0.4 && cave(x, z).path < 0.05) crystals(lit, x, floorAt(x, z) - 0.2, z, 6, c, s, (x * 7 + 90) | 0);

  // ================= Cinder's words and the names of the chambers =================
  const been = new Set<string>(); let nag = 0; const start = U.t;
  U.steps.push((dt, t, me) => {
    if (!F.has) { nag -= dt; if (t - start > 2.5 && nag <= 0 && me.z < 3.4) { nag = 24; F.says(me.z < -8 ? 'Hey! Come back! It is dark without me!' : 'Psst! Over here! Take a fire stick! It is dark in there.'); } }
    for (const [name, [title, words]] of Object.entries(HELLO)) if (!been.has(name)) { const c = cell(name); if (Math.hypot(me.x - c.x, me.z - c.z) < c.r + 1.5) { been.add(name); if (title) T.title?.(title); if (words && F.has && F.lit && U.find('in-' + name)) setTimeout(() => F.says(words), 900); } }
  });
  const room = U.finish(), end = room.dispose.bind(room), each = room.update.bind(room), local = (f: (x: number, z: number) => number | null) => (x: number, z: number) => { const y = f(x - O.x, z - O.z); return y == null ? null : O.y + y; };
  Object.assign(room, {
    update: (dt: number, p: typeof T.player, sky: THREE.Color, night: number) => { G.night = night; each(dt, p, sky, night); },
    waterAt: local((x, z) => L.water(x, z) ?? G.water(x, z)), seaBed: local((x, z) => (L.water(x, z) != null ? L.bed(x, z) : G.water(x, z) != null ? G.bed(x, z) : null)),
    dispose: () => { held()?.off(); U.skipFilm(); F.drop(); T.player.act = null; T.player.carry = null; end(); },
    getOff: () => { const h = held(); if (h) { h.off(); return true; } if (I.riding) { I.off(); return true; } if (U.film) { U.skipFilm(); if (!U.film) return true; } return N.going; },
    riding: () => { const h = held(); return h ? h.use : I.riding || N.going ? null : undefined; },
    steer: (x: number, y: number) => held()?.steer?.(x, y),
    skip: () => { const h = held(); if (h) h.off(); else U.skipFilm(); }, // Esc gets out of the star boat too, whose camera is a film
    slip: (x: number, z: number) => I.slip(x - O.x, z - O.z),
    parts: { floor: floorAt, F, paint: P, bats: B, ice: I, dark: D, den: N, bones: K, stars: L, crystal: H, abyss: A, vale: G, spots },
  });
  void TAU; return room;
}
