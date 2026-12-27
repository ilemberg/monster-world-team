// Every big part of the world has a map of its own: open the map while you are there and you see the
// rides, the animals, the houses. Pick one and the arrows lead there. The pictures are made with
// tools/map/areas.mjs (public/areas/<id>.webp, 16 by 9): make one again when its part changes.
import * as THREE from 'three';
import { BONK } from './duo/robots';
import type { Place } from '../ui/map';
import { DESERT_STATION, FUN_STATION, LIFT_A, PARTY, RANCH, inSki } from './terrain';
import { runAt } from './pisteLine';
import { ROOM_ORIGIN as O } from './interiors';
import { DINO, KING, NEST as MABEL } from './isles/dino/plan';
import { BIG, BOOM, ROPE } from './isles/dino/big/plan';
import { LHOUSE, LIBR, ROBO } from './isles/shape';
import { BOX, RUN } from './isles/robo/plan';
import { RACE } from './isles/race/plan';
import { START_AT } from './isles/race/welcome';
import { CLOUD_MT, DPATH, DRAKE, inDrake } from './drake/shape';
import { LIFT as WLIFT, WH } from './missions/weatherhouse';
import { P as ranch, BARN, BUCKY, DUSTY, PEN, SALON, SHOP } from './horses/ranch';
import { GATE as ZOO_GATE, ZOO } from './zoo/site';
import { HOUSE_Z, HOUSES, HOTEL, SHELL } from './beach/plan';
import { BLUB, SHOW } from './aqua/outside';
import { GIANT, KITCHEN, LANE, GARDEN, SWING, TOWN as BUTTONS, POND } from './isles/giant/plan';
import { ISLE, LANDING, STRIP, TEMPLE } from './islandShape';
import * as UN from './under/shape';
import { LIFT } from './under/cave';
import * as CV from './caves/shape';
import * as DP from './deep/shape';
import { HOUSES as SNAKES } from './deep/city';

const V = (x: number, z: number, y = 0) => new THREE.Vector3(x, y, z);
export interface Area {
  id: string; /** the same name as its place on the world map */ name: string; icon: string;
  /** middle of the picture, and how many metres it is wide */ x: number; z: number; w: number;
  /** the name of the room it is, when it is one */ room?: string; /** water all round the picture */ sea?: boolean; /** two floors, and the only way between them */ lift?: { lo: THREE.Vector3; hi: THREE.Vector3; up: string; down: string }; has(p: THREE.Vector3): boolean; places: Place[];
}
/** what the areas are made from */
export interface AreaStuff {
  park: { rides: { name: string; at: THREE.Vector3; out: THREE.Vector3 }[]; games: { booths: { name: string; icon: string; u: { p: THREE.Vector3 } }[] } };
  zoo: { usables: { p: THREE.Vector3; id?: string }[] }; animals: Record<string, { name: string; icon: string }>;
  valley: import('./isles/dino/big').DinoMore['spots']; robots: { bots: { id: string; p: THREE.Vector3 }[] }; /** on the two smaller gears of Robot Island */ robo: Record<'city' | 'run' | 'tube' | 'shop', THREE.Vector3>; who: Record<string, { name: string; icon: string }>;
  dino: { nana: THREE.Vector3; prof: THREE.Vector3; sling: THREE.Vector3; pier: THREE.Vector3; tank(): THREE.Vector3; terry(): THREE.Vector3; tag(): THREE.Vector3 };
  giants: { who(id: string): THREE.Vector3; moe: THREE.Vector3 };
  dragons: { list: { id: string; name: string; home: THREE.Vector3; pos: THREE.Vector3 }[] }; puffGate: THREE.Vector3; egg: THREE.Vector3; mallow: THREE.Vector3; lift: THREE.Vector3;
  planes: { name: string; home: THREE.Vector3 }[]; helis: { name: string; home: THREE.Vector3 }[]; terminal: THREE.Vector3; gate: THREE.Vector3;
  lines: { id: string; isle: THREE.Vector3; beach: THREE.Vector3 }[]; dock: THREE.Vector3; boat: THREE.Vector3; subPier: THREE.Vector3; yacht: THREE.Vector3;
  dj: THREE.Vector3; band: THREE.Vector3; stall: THREE.Vector3; floor: THREE.Vector3; sleigh: THREE.Vector3; hut: THREE.Vector3; race: THREE.Vector3;
}

const near = (x: number, z: number, r: number) => (p: THREE.Vector3) => Math.hypot(p.x - x, p.z - z) < r;
/** a place that moves about: where it is now */
const live = (name: string, icon: string, at: () => THREE.Vector3, r = 5): Place => ({ name, icon, r, off: 3.6, get p() { return at(); } });

export function makeAreas(T: AreaStuff): Area[] {
  const pl = (name: string, icon: string, p: THREE.Vector3, r = 5, at?: THREE.Vector3): Place => ({ name, icon, p: p.clone(), r, at });
  const home = (id: string, r = 6) => pl('Plane home', '✈️', T.lines.find((l) => l.id === id)!.isle, r);
  const RIDE: Record<string, [string, string]> = { 'the giant wheel': ['Giant wheel', '🎡'], 'the merry-go-round': ['Merry-go-round', '🎠'], 'the flying swings': ['Flying swings', '🎐'], 'the pirate ship': ['Pirate ship', '🏴‍☠️'], 'the big drop': ['Big drop', '🗼'], 'the spinning cups': ['Spinning cups', '☕'], 'the bumper cars': ['Bumper cars', '🚗'], 'SKY SCREAMER': ['Sky Screamer', '🚀'], 'LOOPY LIZARD': ['Loopy Lizard', '🦎'], 'MOUNTAIN MINER': ['Mountain Miner', '⛏️'], 'SPLASH LOGS': ['Splash Logs', '🪵'], 'MANTA DIVE': ['Manta Dive', '🌊'], 'VOLCANO BLAST': ['Volcano Blast', '🌋'], 'BAT FLIP': ['Bat Flip', '🦇'] };
  const ROOM = (x: number, z: number, y: number) => new THREE.Vector3(O.x + x, O.y + y, O.z + z), under = (x: number, z: number) => ROOM(x, z, UN.floorAt(x, z)), cave = (x: number, z: number) => ROOM(x, z, CV.floorAt(x, z)), deep = (x: number, z: number) => ROOM(x, z, DP.floorAt(x, z));
  const inn = (name: string, icon: string, p: THREE.Vector3, r = 4): Place => ({ name, icon, p, r, high: true });
  const DR: Record<string, string> = { ember: '🔥', glacia: '❄️', bubbles: '🫧', zapp: '⚡', prisma: '🌈', king: '👑' };
  return [
    { id: 'funpark', name: 'Fun Park', icon: '🎡', x: -1760, z: -262, w: 860, has: (p) => p.x < -1430 && p.x > -2070 && p.z > -620 && p.z < 0, places: [
      ...T.park.rides.map((r) => { const [n, i] = RIDE[r.name] ?? [r.name, '🎢'], d = r.out.clone().sub(r.at).setY(0).normalize(); return pl(n, i, r.at.clone().addScaledVector(d, 1.6), 4.5); }),
      ...T.park.games.booths.map((b) => pl(b.name[0] + b.name.slice(1).toLowerCase(), b.icon, b.u.p.clone().setY(0), 4)),
      pl('Train home', '🚝', V(FUN_STATION.x + 1, FUN_STATION.z + 7), 6),
    ] },
    { id: 'zoo', name: 'Zoo', icon: '🦁', x: ZOO.x - 8, z: ZOO.z - 2, w: 236, has: (p) => p.x > 318 && p.x < 545 && p.z > 170 && p.z < 350, places: [
      ...T.zoo.usables.filter((u, i, l) => u.id && T.animals[u.id] && l.findIndex((q) => q.id === u.id) === i).map((u) => { const a = T.animals[u.id!]; return pl(a.name[0].toUpperCase() + a.name.slice(1), a.icon, u.p.clone().setY(Math.max(0, u.p.y - 1.9)), 4.5); }),
      pl('Zoo shop', '🎁', V(369, 264.5), 4), pl('The way out', '🚪', V(ZOO_GATE.x - 11, ZOO_GATE.z), 5),
    ] },
    { id: 'robots', name: 'Robot Island', icon: '🤖', sea: true, x: 60, z: 1142, w: 760, has: (p) => near(ROBO.x, ROBO.z, 190)(p) || near(BOX.x, BOX.z, 110)(p) || near(RUN.x, RUN.z, 94)(p), places: [pl('Box City', '📦', T.robo.city, 6), pl('Robo Run', '🏁', T.robo.run, 5), pl('Whoosh tube', '🌀', T.robo.tube, 4), pl('Build a robot', '🔧', T.robo.shop, 5), pl('Bonk Bots', '🥊', new THREE.Vector3(BONK.x + 14, 0, BONK.z + 17), 2), ...T.robots.bots.map((b) => pl(T.who[b.id].name, T.who[b.id].icon, b.p.clone().setY(0), 4)), home('robot'), pl('Robot plane', '🛩️', T.planes.find((p) => p.name === 'Bolt')!.home, 8)] },
    { id: 'library', name: 'Library Island', icon: '📚', sea: true, x: LIBR.x, z: LIBR.z + 12, w: 340, has: near(LIBR.x, LIBR.z, 160), places: [pl('The Big Library', '📚', V(LHOUSE.x, LHOUSE.front + 5), 4, V(LHOUSE.x, LHOUSE.z)), home('library'), pl('Book plane', '🛩️', T.planes.find((p) => p.name === 'Page Turner')!.home, 8)] },
    { id: 'race', name: 'Race Island', icon: '🏎️', sea: true, x: RACE.x - 40, z: RACE.z - 18, w: 840, has: near(RACE.x, RACE.z, 275), places: [pl('Start the race', '🏁', START_AT, 6), home('race'), pl('Racing plane', '🛩️', T.planes.find((p) => p.name === 'Zoom Racer')!.home, 8)] },
    { id: 'dinos', name: 'Dinosaur Island', icon: '🦖', sea: true, x: 1540, z: 588, w: 820, has: (p) => near(DINO.x, DINO.z, 200)(p) || near(BIG.x, BIG.z, 190)(p), places: [
      live('Ride Colossa', '🦕', () => T.valley.colossa, 10), live('Stampede', '🦏', () => T.valley.herd, 8), pl('Dinosaur race', '🏁', T.valley.race, 5), pl('Drive to Mama Rex', '🚙', T.valley.hut, 6), pl('Lava surf', '🏄', T.valley.surf, 5, V(BIG.x + BOOM.x, BIG.z + BOOM.z)), pl('Rope bridge', '🌉', T.valley.bridge, 5, V((ROPE.x0 + ROPE.x1) / 2, (ROPE.z0 + ROPE.z1) / 2)),
      pl('Nana’s slide', '🦕', T.dino.nana, 7), pl('Pattern school', '🎨', T.dino.prof, 4), pl('Fly over the volcano', '🌋', T.dino.sling, 5), pl('Mabel’s nest', '🥚', V(DINO.x + MABEL.x + 8, DINO.z + MABEL.z), 5), pl('The King', '👑', V(DINO.x + KING.x, DINO.z + KING.z0 - 6), 6, V(DINO.x + KING.x, DINO.z + KING.z)),
      pl('Ride round the island', '🌊', T.dino.pier, 6), live('Ride Tank', '🛡️', T.dino.tank), live('Fly on Terry', '🪽', T.dino.terry), live('Play tag', '🏃', T.dino.tag, 7), home('dino'), pl('Captain Flap to fly', '🛩️', T.planes.find((p) => p.name === 'Captain Flap')!.home, 8),
    ] },
    { id: 'giants', name: 'Giants\' Island', icon: '🧁', sea: true, x: GIANT.x + 12, z: GIANT.z - 4, w: 590, has: near(GIANT.x, GIANT.z, 185), places: [
      pl('Gramma’s kitchen', '🧁', V(GIANT.x + KITCHEN.x, GIANT.z + KITCHEN.z - 12), 6, V(GIANT.x + KITCHEN.x, GIANT.z + KITCHEN.z + 4)), pl('Boulder bowling', '🎳', V(GIANT.x + LANE.x0, GIANT.z + LANE.z0 + 1), 6, V(GIANT.x + (LANE.x0 + LANE.x1) / 2, GIANT.z + (LANE.z0 + LANE.z1) / 2)), pl('Cloud garden', '🌻', V(GIANT.x - 41, GIANT.z + 46), 6, V(GIANT.x + GARDEN.x, GIANT.z + GARDEN.z)), pl('Button Town', '🏘️', V(GIANT.x + BUTTONS.x - 12, GIANT.z + BUTTONS.z + 7), 7, V(GIANT.x + BUTTONS.x, GIANT.z + BUTTONS.z)),
      pl('Tiny and Bean', '🙈', T.giants.who('tiny').add(V(0, -5)), 6), pl('Mossy Moe', '🤧', T.giants.moe.clone().add(V(5, 2)), 6, T.giants.moe), pl('Giant swing', '🎢', V(GIANT.x + SWING.x + 6, GIANT.z + SWING.z + 7), 6, V(GIANT.x + SWING.x, GIANT.z + SWING.z)), pl('Giant bath', '🦆', V(GIANT.x + POND.x + 1, GIANT.z + POND.z - 24), 6, V(GIANT.x + POND.x, GIANT.z + POND.z)), home('giants'), pl('Paper plane', '🛩️', T.planes.find((p) => p.name === 'Tiny\'s Homework')!.home, 8),
    ] },
    { id: 'dragons', name: 'Dragon Land', icon: '🐉', x: DRAKE.x + 8, z: DRAKE.z, w: 960, has: (p) => inDrake(p.x, p.z), places: [
      ...T.dragons.list.map((d): Place => ({ name: d.name, icon: DR[d.id] ?? '🐉', r: 9, off: 7, high: true, get p() { return d.home; } })), pl('The egg', '🥚', T.egg, 6), pl('Giant marshmallow', '🍡', T.mallow, 6), pl('Cloud lift', '☁️', T.lift, 5), pl('Weather House', '⛅', V(WLIFT.x, WLIFT.z), 4, V(WH.x, WH.z)), pl('Puff flies home', '🐲', T.puffGate, 7), pl('Cloud Mountain', '⛰️', V(DPATH[7][0], DPATH[7][1]), 7, V(CLOUD_MT.x + 60, CLOUD_MT.z + 40)),
    ] },
    { id: 'airport', name: 'Airport', icon: '✈️', x: 392, z: -243, w: 440, has: (p) => p.x > 236 && p.x < 486 && p.z > -480 && p.z < 30, places: [
      pl('Ride on the big jet', '🛫', T.gate, 7), pl('Little planes', '🛩️', T.planes.find((p) => p.name === 'Puffy')!.home, 8), pl('Fast jets', '🚀', T.planes.find((p) => p.name === 'Comet')!.home, 9), pl('Humongo', '🐘', T.planes.find((p) => p.name === 'Humongo')!.home, 16), pl('Gulp', '🐳', T.planes.find((p) => p.name === 'Gulp')!.home, 16), pl('Helicopters', '🚁', T.helis[0].home, 8), pl('Terminal', '🧳', T.terminal.clone().add(V(-30, 0)), 6, T.terminal),
    ] },
    { id: 'beach', name: 'Beach', icon: '🏖️', sea: true, x: 42, z: 456, w: 430, has: (p) => p.x > -215 && p.x < 260 && p.z > 334 && p.z < 580, places: [
      ...([['surf', 'Surf shack', '🏄'], ['flip', 'Upside-down house', '🙃'], ['castle', 'Sandcastle house', '🏰'], ['jelly', 'Jelly house', '🪼'], ['mine', 'My beach house', '🏡']] as const).map(([id, n, i]) => pl(n, i, V(HOUSES[id], 391), 4, V(HOUSES[id], HOUSE_Z))),
      pl('Hotel Octo', '🐙', V(HOTEL.x, 391), 5, V(HOTEL.x, 362)), pl('Sleepy Shell', '🐚', V(SHELL.x, 388), 4, V(SHELL.x, SHELL.z)), pl('Aquarium', '🐠', V(BLUB.x + 6, 381), 5, V(BLUB.x, BLUB.z)), pl('Dolphin show', '🐬', V(SHOW.x + 5, SHOW.z + SHOW.r + 6), 5, V(SHOW.x, SHOW.z)),
      pl('Planes to the islands', '✈️', V(-88, 456), 6, V(-88, 478)), live('Boat', '⛵', () => T.boat, 9), pl('Fishing', '🎣', V(36.5, 562), 5, V(40, 556)), pl('Submarines', '🫧', T.subPier, 6), live('Golden yacht', '🛥️', () => T.yacht, 26),
    ] },
    { id: 'ranch', name: 'Horse ranch', icon: '🐴', x: RANCH.x - 6, z: RANCH.z - 2, w: 142, has: (p) => Math.abs(p.x - RANCH.x) < 48 && Math.abs(p.z - RANCH.z) < 44, places: [
      pl('Dusty', '🤠', ranch(DUSTY.u, DUSTY.v + 2), 3), pl('Horse barn', '🐴', ranch(BARN.u, BARN.v + BARN.D / 2 + 2), 3.5, ranch(BARN.u, BARN.v)), pl('Tack shop', '🛒', ranch(SHOP.u, SHOP.v + 5), 3, ranch(SHOP.u, SHOP.v)), pl('Horse salon', '💇', ranch(SALON.u, SALON.v + 5), 3, ranch(SALON.u, SALON.v)), pl('Bucky', '🤪', ranch(BUCKY.u, BUCKY.v - 3), 3, ranch(BUCKY.u, BUCKY.v)), pl('Baby horses', '🍼', ranch((PEN.u0 + PEN.u1) / 2, PEN.v0 - 3), 3.5, ranch((PEN.u0 + PEN.u1) / 2, (PEN.v0 + PEN.v1) / 2)), pl('Forest race', '🏁', V(-305, 250), 4),
    ] },
    { id: 'desert', name: 'Party desert', icon: '🎉', x: PARTY.x - 18, z: PARTY.z + 2, w: 210, has: (p) => near(PARTY.x, PARTY.z, 120)(p) && p.z < -400, places: [pl('Dance floor', '🕺', T.floor, 5), pl('The DJ', '🎧', T.dj, 4), pl('The band', '🎸', T.band, 5), pl('Party stall', '🎈', T.stall, 4), pl('Train', '🚝', V(DESERT_STATION.x + 5, DESERT_STATION.z), 6)] },
    { id: 'ski', name: 'Ski hill', icon: '⛷️', x: -540, z: -590, w: 1130, has: (p) => inSki(p.x, p.z), places: [pl('Ski lift', '🚡', V(LIFT_A.x + 1, LIFT_A.z + 3), 4), pl('Top of the hill', '⛷️', runAt(2).p, 9), pl('Skis and boards', '🎿', T.hut, 5), pl('Ski race', '🏁', T.race, 6, runAt(120, 26).p), pl('Flying sleigh', '🛷', T.sleigh, 5)] },
    { id: 'secret', name: 'Secret island', icon: '🌋', sea: true, x: ISLE.x, z: ISLE.z - 12, w: 620, has: near(ISLE.x, ISLE.z, 190), places: [pl('Boat dock', '⛵', V(LANDING.x, LANDING.z + 6), 7), pl('Old temple', '🏛️', V(TEMPLE.x, TEMPLE.z), 9), pl('Landing strip', '🛬', V((STRIP.x0 + STRIP.x1) / 2, STRIP.z), 9)] },
    { id: 'under', name: 'Underground', icon: '🍄', x: O.x, z: O.z - 72, w: 330, room: 'THE UNDERGROUND', has: () => false, lift: { lo: under(LIFT.x, LIFT.z), hi: ROOM(LIFT.x, LIFT.z, LIFT.top), up: 'Ride the mushroom up!', down: 'Ride the mushroom down!' }, places: [
      inn('Digby the mole', '🔦', under(-3.6, -5)), inn('Mushroom hall', '🍄', under(-8, -48), 6), inn('Glowing mushrooms', '🌸', under(-66, -44), 7), inn('Mushroom village', '🏘️', under(62, -42), 5), inn('King Moldwin', '👑', under(60.6, -37)), inn('The King’s cart', '🛤️', under(64.5, -31), 3.5), inn('Glowing lake', '🏝️', under(-34, -112), 6, ), inn('Sleeping giant', '🎵', under(4, -134), 6), inn('Noodle the worm', '🐛', under(58, -110), 6), inn('Grubble’s vault', '💰', under(36.5, -69), 4), inn('Up to the park', '🚪', ROOM(0, 8.6, LIFT.top), 1.8),
    ] },
    { id: 'aqua', name: 'Aquarium', icon: '🐠', x: O.x, z: O.z, w: 98, room: 'THE BIG BLUB', has: () => false, places: ([
      ['Feed the fish', '🍽️', 0, 0, -0.6], ['Glass tunnel', '🚇', -9, 0, -3.6], ['Zappy the eel', '⚡', 0, 0, -13], ['Touch pool', '⭐', -12.1, 0, 15.6], ['Make your own fish', '🎨', 13, 0, 13.6], ['Pablo the painter', '🐙', -20.2, 0, 18.4], ['Jellyfish game', '🪼', 0, 0, 13.4], ['Your fish', '🐟', -22.6, 0, 11.6], ['Presents', '🎁', 9.4, 0, 18.6], ['Captain Finn', '⚓', 5, 0, 17.4],
      ['Diving board', '🤿', 5.6, 8, 1.2], ['Chompy’s teeth', '🦈', -11.5, 8, -0.2], ['Penguin slide', '🐧', 20.6, 8, 1.4], ['The way out', '🚪', 0, 0, 21.6],
    ] as [string, string, number, number, number][]).map(([n, i, x, y, z]) => inn(n, i, ROOM(x, z, y + 0.1), 2.4)) },
    { id: 'caves', name: 'Caves', icon: '🦇', x: O.x - 11, z: O.z - 178, w: 700, room: 'MONSTER CAVES', has: () => false, places: [
      inn('Moving paintings', '🎨', cave(0, -38), 7), inn('Purple gems', '💎', cave(-33, -27), 5), inn('Rattles the skeleton', '🦴', cave(38, -24), 7), inn('Bat party', '🦇', cave(-45, -72), 8), inn('Ice slide', '🧊', cave(42, -72), 8), inn('Dark bridge', '🌉', cave(0, -110), 5), inn('Sleeping yeti', '😴', cave(0, -160), 7), inn('Hot spring', '♨️', cave(31, -178), 5), inn('Lake of stars', '🌌', cave(CV.LAKE.x + 28, CV.LAKE.z + 1), 6), inn('Crystal cathedral', '💖', cave(78, -36), 7), inn('Bridge of light', '🌈', cave(0, CV.PIT.z1 + 3), 5), inn('Hidden valley', '🌿', cave(0, CV.VALE.z + 47), 7), inn('The way out', '🚪', cave(0, 3), 3.5),
    ] },
    { id: 'deep', name: 'Bubble city', icon: '🐍', x: O.x, z: O.z, w: 500, room: 'THE BUBBLE CITY', has: () => false, places: [
      ...SNAKES.map((h, i): Place => { const d = h.d - h.r - 3.4; return inn(['Snake school', 'Glow bar', 'Scales and Tails', 'Conga house', 'Egg nest', 'Bubble slide'][i], h.sign, deep(Math.sin(h.a) * d, Math.cos(h.a) * d), 3.5); }),
      ...DP.PARTS.map((p, i): Place => inn(p.name[0] + p.name.slice(1).toLowerCase(), ['🌿', '🏮', '⚡', '🚢', '🫧', '🪼'][i], deep(p.x, p.z), 14)), inn('Old Mother Coil', '🐍', deep(DP.NEST.x, DP.NEST.z), 14), inn('Submarine', '🤿', deep(DP.DOCK.x, DP.DOCK.z - 4), 8), inn('The Glow Heart', '💖', deep(0, 9), 5),
    ] },
  ];
}
