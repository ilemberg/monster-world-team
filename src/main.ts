import * as THREE from 'three';
import { thin, SOFT } from './engine/thin';
import { SeeThrough } from './engine/seeThrough';
import { see } from './engine/clearView';
import { GroundDetail, grassy } from './world/groundDetail';
import { initPhysics, staticBox } from './engine/physics';
import { Input, type Actions } from './engine/input';
import { FollowCam } from './engine/camera';
import { dressKid, wardrobe } from './actors/look';
import { Player } from './actors/player';
import { buildMonsterCity } from './world/monsterCity';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import { PadSetup } from './ui/padSetup';
import { buildProps } from './world/props';
import { buildCrowd, type Gather } from './actors/crowd';
import { buildInteract, waterAt } from './world/interact';
import { Particles } from './fx/particles';
import { Sparkles } from './fx/sparkles';
import { Train, type Station } from './world/train';
import { Weather } from './world/weather';
import { isDry, weatherAll } from './world/groundFx';
import { Blocko } from './world/blocko';
import type { Said as BlockoSaid } from './world/blocko/share';
import { Duo } from './world/duo';
import { NightGlow } from './world/nightGlow';
import { Wild, type Critter } from './world/wild';
import { RUN_LINE, runAt } from './world/pisteLine';
// @ts-ignore preview code is plain JS
import { T as TEX0 } from './world/v2/tex.js';
import { heightAt, SKI_BASE, SKI_TOP, skiAt, skiNear, inSki, inWild, snowAt, slopeAt, trailAt, mountainness, UFO_SPOT } from './world/terrain';
import { Airport, type Plane } from './world/airport';
import { fuse } from './world/fuse';
import { PIER } from './world/megaYacht';
import { Travel } from './world/travel';
import { Ocean, type Boat, OCEAN_Y, SEA, seaFloor, oceanAt, tide } from './world/ocean';
import { SeaFriends } from './world/seaFriends';
import { SeaGiants } from './world/sea/giants';
import { shellAt } from './world/sea/bodies';
import { SeaMagic } from './world/sea/magic';
import { Fleet, type SubBoat } from './world/deep/fleet';
import { HOLE, SUB_PIER } from './world/deep/hole';
import { buildDeep } from './world/deep/index';
import { BUBBLE, DOCK, floorAt as deepFloor } from './world/deep/shape';
import { Sail } from './world/sail';
import { WorldMap, detours, route, type Place } from './ui/map';
import { EasyWay } from './world/easyWay';
import { Guide, type By, type Goal, type Leg } from './world/guide';
import { makeAreas } from './world/areas';
import { MOUNTAIN_STATION, JUNGLE_STATION } from './world/terrain';
import { BOO_GOAL, Ghost, type Idea } from './actors/ghost';
import { say as speak, stopVoice, monsterVoice, PET_VOICE, startVoices, voiceInfo } from './audio/voice';
import { hum, humming, sfx, sfxLog, soundsOn, soundsReady, startSounds, toggleSounds } from './audio/sfx';
import { Foley, type Scene as SoundScene } from './audio/foley';
import { Hud } from './ui/hud';
import { buildRoom, roomHooks, ROOM_ORIGIN, type Room, type Usable } from './world/interiors';
import { addWings, buildCars, Drive, seatOf, doorSpot, partsOf, warmDrive } from './world/cars';
import { CarFun } from './world/carFun';
import { Lots } from './world/lots';
import { FIRES } from './world/lots/jobs';
import { buildLook, forget, type CarLook } from './world/carLook';
import { MissionButton } from './ui/missionButton';
import { LearnUi } from './ui/learnUi';
import { buildWindows } from './world/windows';
import { INSIDE } from './world/inside';
import { coarse, Flock } from './actors/bake';
import { warmBetween } from './world/missions/between';
import { twin } from './world/missions/duet';
import { Music } from './audio/music';
import { Pet } from './actors/pet';
import { Care } from './learn/care';
import { Learner, whoIsPlaying, setWho, players, type Profile } from './learn/engine';
import { home as signedIn } from './net/home';
import { freshen, setLive, startCloud } from './learn/cloud';
import { guardSaves, stopSaving, writeSave } from './learn/save';
import { quitFamily, savedGame, takeOut } from './ui/savedGame';
import { newPlayer } from './ui/newPlayer';
import { Awards } from './ui/awards';
import { Tales } from './world/tales/tales';
import { Invasion, type Said } from './world/invasion';
import { Surprises } from './world/surprises';
import type { StageTools } from './world/tales/stage';
import { setFigures } from './world/missions/two';
import { Saga } from './world/missions/saga';
import { bothTools } from './world/missions/both';
import { at as onWH, WH as WHOUSE } from './world/missions/weatherhouse';
import { Parade } from './world/missions/babies';
import { fillCrew } from './world/missions/crew';
import { wiresNow } from './world/missions/wires';
import { breathNow, pullNow } from './world/missions/m04';
import { brushNow } from './world/missions/mouth';
import { Duel, GAME_VERB, type GameKind } from './learn/duel';
import { makeQuestion, TOPIC } from './learn/skills';
import { topicQueue } from './learn/topics';
import { Mission, BABIES, CREW, TV_POS, PHASE } from './world/mission';
import { CATALOG, DEFAULT_WEAR, item } from './actors/outfit';
import { DressingRoom } from './ui/dressing';
import { pickMe } from './ui/pickMe';
import { filmMode } from './fx/rocket';
import { buildFacades } from './world/facades';
import { SpaceBase, BASE } from './world/spaceBase';
import { buildSpace } from './world/space';
import { NO_HANDS, type Hands } from './world/space/round';
import { askOne, quick } from './learn/quick';
import { Mission2, BABIES2, STEP2 } from './world/mission2';
import { buildHall, buildOffice, type TowerTools } from './world/tower';
import { Culler, TINY, SMALL, updateMatrices } from './engine/cull';
import { Quality } from './engine/quality';
import { buildPrograms, keepPrograms, sendAll } from './engine/warm';
import { loaded, onScreen, step } from './ui/loading';
import { Home } from './world/home';
import { Cabin } from './world/cabin';
import { buildCaves } from './world/caves/caves';
import { CAVE, CaveMouth, VENT } from './world/caves/mouth';
import { DOOR as STONE_DOOR, floorAt as caveFloor } from './world/caves/shape';
import { UnderGate } from './world/under/gate';
import { buildUnder } from './world/under/cave';
import { Extras } from './world/extras';
import { Stalls } from './world/stalls';
import { Trouble } from './world/trouble';
import { Friends } from './actors/friends';
import { Ninjas } from './world/ninja';
import { NinjaSpots } from './world/ninjaSpots';
import { Critters } from './world/critters';
import { Desert } from './world/desert';
import { Rides, type Land } from './world/rides';
import { BUILT, Team } from './net/team';
import { together } from './world/park/together';
import { Invite } from './net/invite';
import { keepGoing } from './net/awake';
import { Friends as Mates, type Mate } from './net/friends';
import { Powers } from './world/powers';
import { SharedSky } from './net/sky';
import { Things } from './net/things';
import { Getabout } from './world/getabout';
import { Island } from './world/island';
import { ISLE, LANDING, shoreFrom, isle } from './world/islandShape';
import { hullGap, landing } from './world/boatDrive';
import { SkiHill } from './world/skiHill';
import { Park } from './world/park/park';
import { inVolcano } from './world/park/bay';
import type { Carousel } from './world/park/spins';
import { SkyWalk } from './world/skyWalk';
import { buildFronts } from './world/fronts';
import type { HallTools } from './world/halls/hall';
import { buildNature } from './world/halls/nature';
import { buildWonders } from './world/halls/wonders';
import { buildGameStore } from './world/stores/gameStore';
import { Arcade } from './ui/arcade/play';
import { GAMES } from './ui/arcade/games';
import { buildBookStore } from './world/stores/bookStore';
import { Toys } from './world/stores/toys';
import { buildToyStore } from './world/stores/toyStore';
import { buildCozyStore, buildPlayroom } from './world/stores/cozy';
import { Snacks } from './world/stores/snacks';
import { Seaside } from './world/beach';
import { Aqua, BLUB, SHOW } from './world/aqua/outside';
import { buildAqua } from './world/aqua/inside';
import { Zoo, ZOO, ANIMALS, GATE as ZOO_GATE } from './world/zoo';
import { GATE as HORSE_GATE, Horses, ranchAt } from './world/horses';
import { HORSE_TRAIL, RANCH } from './world/terrain';
import { HOTEL, HOUSES, SHELL } from './world/beach/plan';
import { buildOcto, OCTO_LIFT } from './world/beach/octo';
import { buildSleepy } from './world/beach/sleepy';
import { Fishing } from './world/fish/fishing';
import { FishMarket } from './world/fish/market';
import { FISH, photograph, photographer } from './world/fish/kinds';
import { buildHeroStore } from './world/stores/heroStore';
import { HeroPowers } from './world/stores/heroPowers';
import { FUN, FUN_GATE, inFun } from './world/terrain';
import { SLEIGH_TOWN, SLEIGH_HILL } from './world/sleigh';
import { RobotIsle, WHO } from './world/isles/robotIsle';
import { RoboMore } from './world/isles/robo/index';
import { BOX as BOX_CITY, RUN as ROBO_RUN, SPANS } from './world/isles/robo/plan';
import { Suits } from './world/isles/suits';
import { Express, ISLE_PIER } from './world/isles/express';
import { makeRobotPlane, makeFlapPlane, makeBookPlane, makePaperPlane, makeZoomPlane, makeRocketPlane } from './world/isles/planes';
import { LibraryIsle } from './world/isles/libraryIsle';
import { DinoIsle } from './world/isles/dino/dinoIsle';
import { DINO, DPIER, KING, NEST, dinoWay } from './world/isles/dino/plan';
import { DinoMore } from './world/isles/dino/big';
import { BIG, ROPE, bigWay } from './world/isles/dino/big/plan';
import { GiantIsle } from './world/isles/giant/giantIsle';
import { MUFFIN } from './world/isles/giant/games';
import { FAIR, GIANT, GPIER, KITCHEN, MOE, TOWN as BUTTONS } from './world/isles/giant/plan';
import { RaceIsle } from './world/isles/race/raceIsle';
import { Rally } from './world/races/rally';
import { Race } from './world/isles/race/race';
import { START_AT, Welcome } from './world/isles/race/welcome';
import { PITS, RACE, RPIER2, RUNWAY } from './world/isles/race/plan';
import { LIBR, LHOUSE, LPIER } from './world/isles/shape';
import { buildLibrary } from './world/halls/library';
import { Shelves } from './learn/shelf';
import { StoryBook } from './ui/book';
import { ROBO, RPLAZA, RSTRIP, RGIANT } from './world/isles/shape';
import { Drakes, PUFF_TOWN, PUFF_GATE, type Drake } from './world/drake/dragons';
import { SPOTS as DRAKE_SPOTS } from './world/drake/land';
import { DRAKE, GREEN as DRAKE_GREEN, inDrake } from './world/drake/shape';
import { Snowballs } from './world/snowball';
import { Year } from './world/year/year';
import { decoU, Deco } from './world/year/deco';
import { cityCrowns, findSites } from './world/year/sites';
import { Fests, CENTRE } from './world/year/fests';
import { YearWheel, WHEEL } from './world/year/wheel';
import { SCENES } from './world/year/scenes';
import { Villages } from './world/villages';
import { CityFun, SKATE, SPLASH } from './world/cityFun';
import { AIRPORT } from './world/airport';
import { Helis, type Heli, type Deck } from './world/heli';
import { Parachute } from './world/parachute';
import { Binoculars, FACTS, type Sight } from './world/binoculars';
// @ts-ignore preview code is plain JS
import { inDriveway, inLot } from './world/v2/city.js';
import { planSwoop, flySwoop, type Swoop, type SwoopWish } from './world/swoop';
import { DESERT, inDesert, PARTY, PARTY_ROAD, wildWater } from './world/terrain';
// @ts-ignore preview code is plain JS
import { riverDist } from './world/v2/geo.js';
// @ts-ignore preview code is plain JS
import { Court } from './world/court';
import { BallPark } from './world/ball';
import { SQUARE as BALLS } from './world/ball/plan';
import { Grab } from './world/grab';
import { SeaRide } from './world/searide';
import { Tabletop } from './world/tabletop';
import { HOME_XZ, isClear, onCourt } from './world/v2/city.js';
import { Slides } from './world/slides';
import { Nursery } from './world/homes/nursery';
import { Homes } from './world/homes';
import { Along } from './net/along';
import { Railway } from './net/railway';
import { Desk } from './net/desk';
import { Street, type Game } from './net/street';
import { Together } from './net/story';
import { pads } from './engine/input';
import { Tower } from './world/playstore/tower';
import { buildPlayStore, PLAY_LIFT } from './world/playstore/inside';

async function main() {
  startVoices(); startSounds(); // beside everything else, does not hold it up
  await step('start');
  const fresh = freshen(5); guardSaves(); // the newest saves from the family's other computers, while the world is being built
  const app = document.getElementById('app')!;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.info.autoReset = false;
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  app.appendChild(renderer.domElement);
  renderer.debug.checkShaderErrors = !!(window as any).__noLoop; // asking after every program makes the browser wait for the graphics card
  keepPrograms(renderer);

  const { RAPIER, world } = await initPhysics();
  const city = await buildMonsterCity(renderer, RAPIER, world);
  const { scene, camera } = city;
  // the child's own apartment building: rooms, an elevator, and the pool and roller coaster on its roof
  const homeB = city.S.buildings.find((b: any) => Math.abs((b.x0 + b.x1) / 2 - HOME_XZ[0]) < 1 && Math.abs((b.z0 + b.z1) / 2 - HOME_XZ[1]) < 1);
  homeB.name = 'MY APARTMENT';
  await step('props');
  const props = buildProps(scene, RAPIER, world);
  const crowd = buildCrowd(scene, RAPIER, world, city.S.buildings);
  const interact = buildInteract(scene, city.S, RAPIER, world);
  // after the props and the swaying trees: those two look through every instanced thing in the city, and must not see these
  await step('fronts');
  const facades = buildFacades(scene, city.S.facades, city.S.buildings);
  const home = new Home(scene, RAPIER, world, homeB, city.S.buildings);
  await step('cars');
  const cars = buildCars(scene, city.S, RAPIER, world);
  const fx = new Particles(scene); fx.eye = camera.position;
  const sparkles = new Sparkles(scene);
  const train = new Train(scene, RAPIER, world);
  await step('wild');
  const wild = new Wild(scene, RAPIER, world, sparkles);
  await step('airport');
  const airport = new Airport(scene, RAPIER, world);
  const ocean = new Ocean(scene, RAPIER, world, sparkles, fx);
  // monsters going on holiday: planes and a ferry to the island and back; they stay home while it blows up
  const travel = new Travel(scene, RAPIER, world, OCEAN_Y, { fx, gone: () => isle.gone, shut: () => isle.gone || !!mission2 && mission2.st.phase > STEP2.DIG && mission2.st.phase < STEP2.HOME });
  const helis = new Helis(scene, RAPIER, world, -0.27); helis.add('Goldie', 0xe0a92e, 0x1d2a55, new THREE.Vector3(0, 3.26, 20.6), 0, ocean.mega);
  city.waters.push(ocean.water, ocean.underside);
  const downRay = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  const groundAt = (x: number, z: number) => { const y0 = Math.max(0, heightAt(x, z)) + 6; downRay.origin = { x, y: y0, z }; const h = world.castRay(downRay, 12, true); return h ? y0 - h.timeOfImpact : null; };
  /** The first solid thing below a point (roofs, trees, the ground), for flying. */
  const groundBelow = (x: number, y: number, z: number) => { downRay.origin = { x, y, z }; const h = world.castRay(downRay, 600, true); return h ? y - h.timeOfImpact : heightAt(x, z); };
  await step('weather');
  const weather = new Weather(scene, city.S, groundAt, crowd.all);
  weather.onThunder = () => {
    sfx('thunder', { vol: room ? 0.35 : 0.9 });
    if (room) return;
    cam.kick(0.07, 0.4); crowd.startle(player.position, 40);
    if (Math.random() < 0.6 && !duel.active && !learnUi.open) speak(['Eek! Thunder!', 'Whoa! That was a big one!', 'The sky has a tummy rumble!', 'Boom! Do it again!'][(Math.random() * 4) | 0], monsterVoice(17, 0.8));
  };
  weather.onRainbow = () => { if (room) return; const f = cam.yaw + Math.PI, p = player.position; sparkles.rainbow(new THREE.Vector3(p.x + Math.sin(f) * 45, -2, p.z + Math.cos(f) * 45), f, 40, 6); learnUi.toast('🌈 A rainbow after the rain! 🌈', 3); };
  // monsters toot: a green puff, the ones nearby jump, and the one nearest the child says something
  let tootT = 0, gatherT = 0; const gathered = new THREE.Vector3(1e6, 0, 0), lookAt3 = new THREE.Vector3(), lookRay = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  /** Nobody sees what happens there: it is behind the camera or behind a house. */
  const unseen = (x: number, y: number, z: number) => {
    const c = cam.camera.position, f = cam.camera.getWorldDirection(lookAt3); let d = Math.hypot(x - c.x, y - c.y, z - c.z) || 1; if (((x - c.x) * f.x + (y - c.y) * f.y + (z - c.z) * f.z) / d < 0.5) return true;
    const ux = (z - c.z) / d, uz = -(x - c.x) / d; for (const s of [-1.1, 1.1]) { const tx = x + ux * s - c.x, ty = y - c.y, tz = z + uz * s - c.z; d = Math.hypot(tx, ty, tz); lookRay.origin = { x: c.x, y: c.y, z: c.z }; lookRay.dir = { x: tx / d, y: ty / d, z: tz / d }; if (!world.castRay(lookRay, d - 1.5, true, RAPIER.QueryFilterFlags.ONLY_FIXED)) return false; }
    return true;
  };
  const TOOTS = ['Pfffft!', 'Toot toot!', 'Oops! Excuse me!', 'Hee hee, pardon me!', 'Brrrrap!', 'That one was me!', 'Phew, stinky!'];
  let tootAt = 0; // it happens all the time: heard about once a minute, seen always
  crowd.onFart = (w, at) => {
    if (performance.now() > tootAt) { tootAt = performance.now() + 60000; sfx('toot', { at, near: 5, vol: 0.8, rate: 1.25 / (0.6 + 0.65 * w.m.size) }); }
    fx.dust(at, 0.9, 0x9be15d); fx.dust(at, 0.6, 0xd4f5a0);
    crowd.startle(at, 3.2);
    const p = player.position;
    if (!duel.active && !learnUi.open && tootT <= 0 && Math.hypot(at.x - p.x, at.z - p.z) < 11) { tootT = 3.5; speak(TOOTS[(Math.random() * TOOTS.length) | 0], monsterVoice(w.m.seed, w.m.size)); }
  };
  const cabin = new Cabin(scene, RAPIER, world), underGate = new UnderGate(scene, RAPIER, world);
  const windows = buildWindows(scene, city.S.buildings, renderer);
  const start = new THREE.Vector3(0, 0.5, 16);
  const player = new Player(RAPIER, world, scene, start);
  const cam = new FollowCam(camera, start);
  const chute = new Parachute(scene, player, sparkles);
  const ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  let drive: Drive | null = null;
  cam.probe = (from, dir, len) => {
    ray.origin = { x: from.x, y: from.y, z: from.z }; ray.dir = { x: dir.x, y: dir.y, z: dir.z };
    const hit = world.castRay(ray, len, true, undefined, undefined, player.collider, drive?.body, (c) => !thin.has(c.handle));
    return hit ? hit.timeOfImpact : null;
  };

  const input = new Input();
  const padSetup = new PadSetup(input);
  const hud = new Hud(input);
  const toggleBoo = () => learnUi.toast(ghost.toggle() ? '👻 Boo is back!' : '👻 Boo is off.', 2.2);
  /** what is written for the keyboard, in the signs of the pad that is used */
  const padWords = (s: string, aloud: boolean) => { if (!input.usingPad) return s; const so = input.sony, w = (a: string, b: string, c: string) => (so ? (aloud ? a : b) : c); return s.replace(/\bE\b/g, w('square', input.useSign, input.useSign)).replace(/\bN\b/g, aloud ? 'left on the D pad' : '◀ on the d-pad').replace(/\bEsc\b/g, w('circle', '○', 'B')).replace(/\bF\b/g, w('triangle', '△', 'Y')).replace(/\bSpace\b/g, w('the cross', '✕', 'A')).replace(/\bTab\b/g, so ? 'the touchpad' : 'View'); };
  const dbg = document.getElementById('debug')!;
  addEventListener('keydown', (e) => { if (e.code === 'Backquote') dbg.style.display = dbg.style.display === 'block' ? 'none' : 'block'; });
  addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && !learnUi.open) weather.hand(); // start or stop a rain shower
    if (e.code === 'KeyB' && !e.repeat) toggleBoo();
    if (e.code === 'KeyT') { city.skipTime(120); sharedSky?.did('day'); } // debug: jump ahead two minutes of the day
    if (e.code === 'KeyQ') city.ao.enabled = !city.ao.enabled;
  });

  const coinsShown = () => { if (learner) learnUi.setBadge(learner.p.name, learner.p.coins); };

  // ---------- learning: who's playing, and pie duels with monsters ----------
  const learnUi = new LearnUi();
  const music = new Music(); music.onSong = (name) => { if (music.story?.vol !== 0) hud.song(name); };
  let learner: Learner | null = null;
  /** everybody who plays in the family's world right now (src/net) */ let sharedSky: SharedSky | null = null; const team = new Team();
  let pet: Pet | null = null;
  /** the baby rescued on the mission walks along as a second pet */
  let pet2: Pet | null = null;
  let sheltered = false; let awards: Awards | null = null, tales: Tales | null = null, surprises: Surprises | null = null, saga: Saga | null = null, invasion: Invasion | null = null, parade: Parade | null = null;
  let mission: Mission | null = null, mission2: Mission2 | null = null, pet3: Pet | null = null;
  let room: Room | null = null, roomDoor: any = null;
  const duel = new Duel(scene, player, learnUi, cam, fx, () => learner!, () => learnUi.setBadge(learner!.p.name, learner!.p.coins), () => pet, sparkles);
  /** 0 in the warm city and jungle, 1 up in the snowy mountains and at the cabin */
  const coldAt = (x: number, z: number) => Math.max(0, Math.min(1, (mountainness(x, z) - 0.3) * 3));
  await step('extras');
  const extras = new Extras(scene, RAPIER, world, home.y, { ui: learnUi, sp: sparkles, player, learner: () => learner, onCoins: coinsShown, groundAt, crowd: crowd.all });
  extras.onFly = () => flyUfo();
  const stalls = new Stalls(scene, RAPIER, world, home.y, groundAt);
  stalls.onShop = (name, id) => openShop(name, 'shop', id);
  const trouble = new Trouble(scene, { ui: learnUi, sp: sparkles, fx, player, cam, learner: () => learner, onCoins: coinsShown, groundAt, startle: (at, r) => crowd.startle(at, r) });
  // the party desert, the ninjas who pop up in town, and the snakes, scorpions and bugs out in nature
  await step('desert');
  const desert = new Desert(scene, RAPIER, world, { ui: learnUi, sp: sparkles, fx, player, cam, music, learner: () => learner, onCoins: coinsShown });
  const inWall = (x: number, z: number) => city.S.buildings.some((b: any) => x > b.x0 - 0.8 && x < b.x1 + 0.8 && z > b.z0 - 0.8 && z < b.z1 + 0.8);
  const ninjas = new Ninjas(scene, { sp: sparkles, fx, player, cam, buildings: city.S.buildings, groundAt, free: (x, z) => !inWall(x, z) && waterAt(x, z) == null && !oceanAt(x, z), startle: (at, r) => crowd.startle(at, r), onFive: () => { learner?.addCoins(1); coinsShown(); } });
  const nature = (x: number, z: number) => !inFun(x, z) && !isClear(x, z) && !(Math.abs(x) < 236 && Math.abs(z) < 236) && !(x > AIRPORT.x0 - 6 && x < AIRPORT.x1 + 6 && z > AIRPORT.z0 - 6 && z < AIRPORT.z1 + 6) && !(z < 0 && z > PARTY_ROAD.z1 && Math.abs(x - PARTY_ROAD.x) < 6) && !(inDesert(x, z) && Math.hypot(x - PARTY.x, z - PARTY.z) < 40) && z < 385 && riverDist(x, z) > 15;
  const critters = new Critters(scene, sparkles, nature);
  // skateboards, skates, bikes, motorcycles and jetpacks, and fun things in every part of the city
  await step('rides');
  const rides = new Rides(scene, { ui: learnUi, sp: sparkles, player, learner: () => learner, groundAt, title: (t) => hud.title(t), usingPad: () => input.usingPad,
    lands: () => {
      if (room) return ['hall']; const p = player.position, L: Land[] = [];
      const near = (r: number) => [0, 1, 2, 3, 4, 5, 6, 7].some((i) => oceanAt(p.x + Math.sin(i * 0.785) * r, p.z + Math.cos(i * 0.785) * r)), low = p.y < OCEAN_Y + 9, sea = player.swimming || low && (near(8) || near(18) || near(30));
      if (player.swimming || low && (near(6) || near(16))) L.push('sea'); if (player.onSnow || inWild(p.x, p.z) && coldAt(p.x, p.z) > 0.6) L.push('snow');
      if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 226 || p.z > 226) L.push('wild'); else L.push('town'); if (sea && !L.includes('sea')) L.push('sea'); return L;
    } });
  rides.carAt = (x, z) => cars.cars.some((c) => Math.abs(c.g.position.x - x) < 2.3 && Math.abs(c.g.position.z - z) < 2.3 && c.g.position.y < 3);
  const fun = new CityFun(scene, RAPIER, world, { sp: sparkles, fx, player, cam, ui: learnUi, learner: () => learner, onCoins: coinsShown, groundAt, startle: (at, r) => crowd.startle(at, r) });
  const villages = new Villages(scene, RAPIER, world, { sp: sparkles, fx, player, cam, ui: learnUi, learner: () => learner, onCoins: coinsShown, groundAt, startle: (at, r) => crowd.startle(at, r), sit: (p, f, n) => sitAt(p, f, n) });
  const island = new Island(scene, RAPIER, world, { sp: sparkles, fx, player, cam, ui: learnUi, learner: () => learner, onCoins: coinsShown, groundAt, startle: (at, r) => crowd.startle(at, r) });
  await step('ski');
  let skiTurbo = false; const ski = new SkiHill(scene, RAPIER, world, { sp: sparkles, player, cam, ui: learnUi, learner: () => learner, onCoins: coinsShown, rides, usingPad: () => input.usingPad,
    turbo: () => skiTurbo, hold: (h) => { seaside!.S.hold = h; }, held: () => !!seaside!.S.hold, title: (t) => hud.title(t), free: () => !learnUi.open && !duel.active && !binoc.on && !room, bump: (TEX0 as Record<string, THREE.Texture>).grassBump ?? null,
    oldTop: () => [tales?.stage, saga?.stage].some((q) => !!q?.on && !q.paused && !!q.goal?.at && Math.hypot(q.goal.at.x - SKI_TOP.x, q.goal.at.z - SKI_TOP.z) < 60) });
  const townMats = city.S.nightMats.length;
  // the theme park past the mountains
  await step('park');
  const park = new Park(scene, {
    sp: sparkles, fx, player, cam, ui: learnUi, learner: () => learner, onCoins: coinsShown, usingPad: () => input.usingPad,
    solid: (x, y, z, hx, hy, hz, ry = 0) => { staticBox(RAPIER, world, x, y, z, hx, hy, hz, ry); }, round: (x, y, z, r, hh) => { world.createCollider(RAPIER.ColliderDesc.cylinder(hh, r).setTranslation(x, y, z)); },
    shape: (pos, idx) => { const c = RAPIER.ColliderDesc.trimesh(pos, idx); if (c) world.createCollider(c); },
  }, { nightMats: city.S.nightMats, title: (t) => hud.title(t) });
  city.waters.push(park.bay.water, park.bay.underside);
  // the walkways over the plaza and the giant slide
  // grand fronts for the special buildings, and what is inside them
  await step('halls');
  const fronts = buildFronts(scene, city.S, city.S.buildings, RAPIER, world);
  // the stories of Library Island: read aloud in a big book on the screen, taken home in the backpack
  const storyBook = new StoryBook(learnUi), shelves = new Shelves({ ui: learnUi, book: storyBook, learner: () => learner, pay: (n) => roomHooks.pay!(n), title: (t) => hud.title(t) });
  const hallTools: HallTools = { lend: (k, c) => rides.lend(k, c), ui: learnUi, sp: sparkles, cam, player, learner: () => learner, pay: (n) => roomHooks.pay!(n), ask: (t, i, n) => roomHooks.ask!(t, i, n), nextSong: () => music.skip(),
    beat: (t) => music.beat(t), title: (t) => hud.title(t), shop: (n) => openShop(n), ready: () => { if (room) city.show(room.scene); },
    through: (from, swap, to, done) => play(...from.map((q) => walk(q.x, q.z, 2.8)), fade(true), doIt(swap), fade(false), { begin: () => { const q = to(); player.walkTo(q.x, q.z, 2.8); }, tick: () => !player.script }, doIt(done)) };
  // the arcade games: in the game store, and anywhere with the pocket game
  const arcade = new Arcade({ ui: learnUi, learner: () => learner, pay: (n) => roomHooks.pay!(n), ask: (t, i, n) => roomHooks.ask!(t, i, n) });
  /** the special buildings' own rooms, by kind (SPECIAL in v2/city.js) */
  const OWN: Record<string, () => Room> = {
    nature: () => buildNature(RAPIER, world, scene.environment as THREE.Texture, hallTools), wonders: () => buildWonders(RAPIER, world, scene.environment as THREE.Texture, hallTools),
    games: () => buildGameStore(RAPIER, world, scene.environment as THREE.Texture, { ...hallTools, play: (g) => arcade.run(g), stars: (id) => arcade.stars(id) }),
    heroes: () => buildHeroStore(RAPIER, world, scene.environment as THREE.Texture, { ...hallTools, tryOn: (s) => { if (trying === s) return; trying = s; dress(); }, powers: () => heroes!, wearNow: () => suits?.look ?? trying ?? learner?.p.wear.suit, sell: () => void openShop('Hero shop', 'shop', 'hero'), dress }),
    toys: () => buildToyStore(RAPIER, world, scene.environment as THREE.Texture, { ...hallTools, toys: () => toys!, pet: () => pet, hat: () => pet?.wear(learner?.p.petHat) }),
    octo: () => buildOcto(RAPIER, world, scene.environment as THREE.Texture, { ...hallTools, roof: () => octoFloor(true) }), sleepy: () => buildSleepy(RAPIER, world, scene.environment as THREE.Texture, { ...hallTools, sleep: () => nap(), night: () => city.S.skyK?.night ?? 0 }),
    aqua: () => buildAqua(RAPIER, world, scene.environment as THREE.Texture, { ...hallTools, shop: () => void openShop('Gift shop', 'shop', 'aqua'), face: (n) => { dressing ??= new DressingRoom(renderer, () => scene.environment as THREE.Texture | null); const suit = suits?.look ?? trying, w = learner?.p.wear; return dressing.snap({ ...DEFAULT_WEAR, ...w, ...(suit ? { suit } : {}) } as any, 'face', n); } }),
    play: () => buildPlayStore(RAPIER, world, scene.environment as THREE.Texture, { ...hallTools, lift: (to) => playLift(to) }),
    cozy: () => buildCozyStore(RAPIER, world, scene.environment as THREE.Texture, hallTools),
    books: () => buildBookStore(RAPIER, world, scene.environment as THREE.Texture, { ...hallTools, read: (s, price) => shelves.read(s, price) }),
    caves: () => buildCaves(RAPIER, world, scene.environment as THREE.Texture, hallTools, { top: () => outOnTop() }),
    under: () => buildUnder(RAPIER, world, scene.environment as THREE.Texture, hallTools),
    library: () => buildLibrary(RAPIER, world, scene.environment as THREE.Texture, { ...hallTools, choose: (s) => shelves.choose(s), read: (s) => shelves.read(s) }),
  };
  const skyMats = city.S.nightMats.length;
  const sky = new SkyWalk(scene, RAPIER, world, {
    sp: sparkles, fx, player, cam, ui: learnUi, nightMats: city.S.nightMats, startle: (at, r) => crowd.startle(at, r), look: (yaw) => { if (canLook()) binoc.open(yaw); },
    elevator: (to, facing, name) => { if (!busy) play(fade(true), doIt(() => { player.teleport(to.x, to.y, to.z, facing); player.home.set(0, 3, 16); cam.snap(to, facing + Math.PI); hud.title(name); }), fade(false)); },
  }, city.S.facades.filter((b: any) => Math.hypot((b.x0 + b.x1) / 2 + 66, (b.z0 + b.z1) / 2 + 66) < 1).sort((a: any, b: any) => a.H - b.H), city.S.buildings);
  for (const q of city.S.nightMats.slice(0, townMats)) q[2] = 1; for (const q of city.S.nightMats.slice(skyMats)) q[2] = 1; // these get their power from the city (mission 3)
  /** on something that carries the child by itself: the pool slide, the coasters, anything in the park, the giant slide */
  const onRide = () => !!home.ride || park.busy || !!sky.ride || !!lots?.busy || !!drakes?.held || !!express?.held || !!robots?.held || !!race?.held || !!fishing?.on || !!seaside?.held;
  let drakes: Drakes | null = null;
  let blocko: Blocko | null = null;
  let seaside: Seaside | null = null, raceHi: Welcome | null = null, court: Court | null = null, balls: BallPark | null = null, aqua: Aqua | null = null, zoo: Zoo | null = null, horses: Horses | null = null, toys: Toys | null = null, snacks: Snacks | null = null, express: Express | null = null, robots: RobotIsle | null = null, libr: LibraryIsle | null = null, dino: DinoIsle | null = null, giantI: GiantIsle | null = null, suits: Suits | null = null, heroes: HeroPowers | null = null, /** a hero suit that is only being tried on, in the store */ trying: string | null = null, raceIsle: RaceIsle | null = null, race: Race | null = null;
  let tower: Tower, slides: Slides;
  let lots: Lots | null = null, caveMouth: CaveMouth | null = null;
  /** how long the child has been in the air, from what height, and whether friends stay behind */ let airT = 0, airY = 0, flying = false;
  let petsAway = false; // the pets wait at home while the child is in the spaceship
  await step('space');
  const base = new SpaceBase(scene, RAPIER, world, { sp: sparkles, fx, player, cam, ui: learnUi, learner: () => learner, onCoins: coinsShown, groundAt, startle: (at, r) => crowd.startle(at, r), ask: (t, i, n) => roomHooks.ask!(t, i, n), reading: () => learner?.track === 'reading', onSpace: () => toSpace(), prepare: () => spaceMade(), suit: (on) => { if (on) player.suit(); else dress(); }, fade: (on) => hud.setFade(on), hidePets: (on) => { petsAway = on; }, usingPad: () => input.usingPad });
  const openPack = () => { if (giantI?.big) { learnUi.toast(input.usingPad ? '🧁 You are too big for that! Press △ to get small.' : '🧁 You are too big for that! Press F to get small.', 3); return; } if (boat && ocean.boat === ocean.mine) { getOutOfBoat(); return; } if (!busy && (!room || room.wheels) && !duel.active && !drive && !flight && !boat && !mounted && !onTrain && !player.seat && !learnUi.open && !care.active && learner) void rides.backpack(); };
  addEventListener('keydown', (e) => { if (e.code === 'KeyV' && !e.repeat) openPack(); });
  const care = new Care(() => (room ? room.scene : scene), player, () => pet, learnUi, () => learner, cam, fx);
  /** The kid's pet: choose a starter the first time, then it rides along. */
  /** the ground a big pet may stand on, looked for from the child's height (not from above, where a train platform may be) */
  const petSpot = (x: number, z: number) => {
    if (inWall(x, z) || waterAt(x, z) != null || wildWater(x, z) != null || oceanAt(x, z)) return null;
    const y0 = player.position.y + 2.4; downRay.origin = { x, y: y0, z }; const h = world.castRay(downRay, 5, true); return h ? y0 - h.timeOfImpact : null;
  };
  const petBodies = (): THREE.Object3D[] => [pet, pet2, pet3].flatMap((q) => (q ? [q.m.g] : []));
  // ---------- who am I: girl or boy, how tall, which hair (ui/pickMe.ts), once before the first game ----------
  async function whoAmI() {
    const L = learner; if (!L || L.p.wear.body || (window as any).__noLoop && !(window as any).__me) return; await onScreen; if (learner !== L) return;
    dressing ??= new DressingRoom(renderer, () => scene.environment as THREE.Texture | null); shopping = true;
    const w = await pickMe(learnUi, dressing, L.p.wear, L.p.name, L.p.track === 'reading' ? 'tall-2' : 'tall-4'); shopping = false; Object.assign(L.p.wear, w); L.save(); if (learner === L) dress();
  }
  const onPet = () => pet?.mode === 'ride' && !!mounted; // (in this order: the first pet is made before `mounted` exists)
  async function ensurePet() {
    if (!learner) return;
    if (onPet()) { mounted!.ridden = false; mounted = null; wild.riding = null; player.mount = null; } // the other child plays: this pet goes home
    if (!learner.p.wear.body) { await whoAmI(); if (!learner) return; }
    const first = !learner.p.pet;
    if (first) { const name = await learnUi.pickPet(learner.p.name); learner.choosePet(name); }
    pet?.dispose();
    const ps = learner.p.pet!;
    pet = new Pet(ps.name, ps.stage, room ? room.scene : scene);
    pet.spot = petSpot; pet.pos.copy(player.position); pet.mood = learner.petMood; pet.wear(learner.p.petHat);
    if (first) void openShop('Make your look!', 'closet', undefined, true);
  }
  // team world: one pet walks along. The babies from the missions live at the child's home (world/homes/nursery.ts); a new one stays for a moment first
  const ONE_PET = true as boolean; let nursery: Nursery | null = null, babyT = 0;
  const babiesOf = (p: Profile) => [...(p.pet2 ? [`a${p.pet2.i}`] : []), ...(p.pet3 ? [`b${p.pet3.i}`] : []), ...(p.pets ?? [])];
  const moreBabies = (id: string) => { const b = id[0] === 'a' ? BABIES[+id.slice(1)] : id[0] === 'b' ? BABIES2[+id.slice(1)] : undefined; return b && { id, name: b.name, blurb: b.blurb, color: b.color, face: b.face, spec: b.spec }; };
  const newBaby = (id: string) => { parade!.add(id, player.position.clone()); parade!.party = 9; babyT = 14; };
  /** the baby the town gives for the secret treasure */
  function makePet3() {
    if (ONE_PET) return;
    pet3?.dispose(); pet3 = null; const b = learner?.p.pet3 ? BABIES2[learner.p.pet3.i] : null;
    if (b) { pet3 = new Pet(b.name, 'follower', room ? room.scene : scene, b.spec); pet3.third = true; pet3.pos.copy(player.position); }
  }
  function makePet2() {
    if (ONE_PET) return;
    pet2?.dispose(); pet2 = null;
    const b = learner?.p.pet2 ? BABIES[learner.p.pet2.i] : null;
    if (b) { pet2 = new Pet(b.name, 'follower', room ? room.scene : scene, b.spec); pet2.pos.copy(player.position); }
  }
  const dress = () => { if (learner) { for (const [k, v] of Object.entries(DEFAULT_WEAR)) learner.p.wear[k] ??= v as string; const suit = suits?.look ?? trying; player.restyle((suit ? { ...learner.p.wear, suit } : learner.p.wear) as any); learnUi.setBadge(learner.p.name, learner.p.coins); } };
  async function choose() {
    let k = await learnUi.pickKid(); while (k[0] === '#') { if (k === '#quit') { if (await quitFamily(learnUi, () => team.allTold())) return; k = await learnUi.pickKid(); } else k = await newPlayer(learnUi) ?? await learnUi.pickKid(); }
    if (learner && k !== learner.p.name) { // what the other child was in the middle of ends here: its questions, prizes and borrowed things are not for this one
      tales?.stage.end(); invasion?.stop(); if (fests.on) fests.end(); if (lots?.jobs.cur) lots.jobs.stop(); trying = null; suits?.wear(null); toys?.take(null); magic.take(null); slides?.stop(); powers?.quit();
    }
    setWho(k); learner = new Learner(k); dress(); void team.enter(k);
    mission?.load(); mission2?.load(); saga?.load(); base.load(); blocko?.load(); ghost.soon();
    await ensurePet();
  }
  await fresh;
  setLive(() => learner?.p ?? null, () => { if (duel.active || mission?.busy || mission2?.busy || saga?.busy) return; mission?.load(); mission2?.load(); saga?.load(); base.load(); if (!blocko?.carrying) blocko?.load(); dress(); }); startCloud();
  const saved = whoIsPlaying(), firstTime = async () => { if (!(window as any).__noLoop) await onScreen; await choose(); }; // (never wait for a card while loading: the loading screen covers it)
  if (saved) { learner = new Learner(saved); dress(); void team.enter(saved); ensurePet(); } else void firstTime();
  addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !e.shiftKey && !e.repeat) openCare(); });
  function openCare() { if (!busy && !duel.active && !drive && !learnUi.open && !care.active && pet && !onPet()) care.open(); }
  // the shop: the market stall by the fountain, and the till in every shop
  let shopping = false, dressing: DressingRoom | null = null;
  async function openShop(name: string, mode: 'shop' | 'closet' = 'shop', only?: string, first = false) {
    if (!learner || shopping) return;
    shopping = true;
    dressing ??= new DressingRoom(renderer, () => scene.environment as THREE.Texture | null);
    await learnUi.openShop(learner, name, dressing, dress, mode, only, first);
    shopping = false;
  }
  const openCloset = () => { if (!busy && !duel.active && !drive && !learnUi.open && !care.active) openShop('My closet', 'closet'); };
  addEventListener('keydown', (e) => { if (e.code === 'KeyC' && !e.repeat && !e.ctrlKey) openCloset(); });
  roomHooks.onShop = () => openShop(room?.name ?? 'Shop');
  roomHooks.ask = (title, icon, note) => learner ? askOne(learnUi, learner, title, icon, note) : Promise.resolve(null);
  roomHooks.toast = (t) => learnUi.toast(t, 3.2);
  roomHooks.pay = (n) => { if (!learner) return; learner.addCoins(n); learnUi.setBadge(learner.p.name, learner.p.coins); };
  roomHooks.toys = () => learner?.p.plush ?? [];
  roomHooks.onCloset = () => openShop('My closet', 'closet');
  roomHooks.onMusicNext = () => music.skip();
  // the name in the corner: change the look, or let the other kid play
  learnUi.badge.addEventListener('click', async () => {
    if (duel.active || learnUi.open || busy || !learner) return;
    const i = await learnUi.story('', `<p style="font-size:34px;font-weight:700">Hi ${learner.p.name}!</p>`, [{ text: 'My trophies', face: '🏆', color: '#ffe08a' }, { text: 'Change my look', face: '👕', color: '#ffb8d8' }, { text: 'Someone else plays', face: '👋', color: '#8fd8ff' }, { text: 'Saved game', face: '💾', color: '#d9c8ff' }, ...(signedIn() ? [{ text: 'Quit our family', face: '🚪', color: '#ffc9b0' }] : []), { text: 'Back to the game', face: '▶️', color: '#b8f0a8' }]);
    if (i === 0) void awards?.open(); else if (i === 1) openCloset(); else if (i === 2) choose(); else if (i === 3) void savedGame(learnUi, learner.p.name); else if (i === 4 && signedIn()) { writeSave(learner.p); void quitFamily(learnUi, () => team.allTold()); }
  });
  learnUi.onRemove = (n) => { if (!busy && !duel.active) void takeOut(learnUi, n); };

  // ---------- little scripted scenes: walking through doors, climbing into cars ----------
  type Step = { begin?: () => void; tick?: (dt: number) => boolean };
  let scene_: Step[] = [], started = false, busy = false, stepAge = 0;
  const play = (...steps: Step[]) => { scene_.push(...steps); busy = true; };
  const wait = (secs: number): Step => { let t = 0; return { begin: () => { t = 0; }, tick: (dt) => (t += dt) >= secs }; };
  const doIt = (fn: () => void): Step => ({ begin: fn });
  const walk = (x: number, z: number, speed = 3.2): Step => ({ begin: () => player.walkTo(x, z, speed), tick: () => !player.script });
  /** the black screen; it stays until the new place is ready to be drawn */
  const fade = (on: boolean): Step => { let t = 0, lit = 0; return { begin: () => { if (on) hud.setFade(true); }, tick: (dt) => { if (!on && lit < 3) { if (city.ready && ++lit === 3) hud.setFade(false); return false; } return (t += dt) >= 0.28; } }; };
  function runScenes(dt: number) {
    while (scene_.length) {
      const st = scene_[0];
      if (!started) { st.begin?.(); started = true; stepAge = 0; }
      stepAge += dt;
      if (st.tick && !st.tick(dt) && stepAge < 9) break; // no step may hang: the child is never left waiting
      scene_.shift(); started = false;
    }
    busy = scene_.length > 0;
  }

  // a front door that swings open, drawn over the building's own door while we use it
  function doorAnim(b: any) {
    const ry = b.ry, tx = Math.cos(ry), tz = -Math.sin(ry), out = 0.25;
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 2.72), new THREE.MeshBasicMaterial({ color: 0x15121f }));
    const y0 = b.y ?? 0;
    hole.position.set(b.door[0] + b.nx * out, y0 + 1.38, b.door[1] + b.nz * out); hole.rotation.y = ry;
    const hinge = new THREE.Group(); hinge.position.set(b.door[0] - tx * 0.8 + b.nx * (out + 0.08), y0, b.door[1] - tz * 0.8 + b.nz * (out + 0.08)); hinge.rotation.y = ry;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.7, 0.12), b.panelM); panel.position.set(0.8, 1.38, 0); panel.castShadow = true; hinge.add(panel);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.8, roughness: 0.25 })); knob.position.set(1.3, 1.25, 0.1); hinge.add(knob);
    if (b.plain) hole.visible = panel.visible = knob.visible = false; // an open cave: no door to swing
    scene.add(hole, hinge);
    let a = 0, want = 0;
    return {
      open: (on: boolean): Step => ({ begin: () => { want = on ? 1 : 0; if (!b.plain) sfx(on ? 'doorOpen' : 'doorClose', { at: hinge.position, wait: on ? 0 : 0.25 }); }, tick: (dt) => { a += Math.sign(want - a) * dt / 0.35; a = Math.max(0, Math.min(1, a)); hinge.rotation.y = ry - a * 1.75; return a === want; } }),
      set(v: number) { a = want = v; hinge.rotation.y = ry - a * 1.75; },
      remove() { scene.remove(hole, hinge); hole.geometry.dispose(); panel.geometry.dispose(); },
    };
  }

  // ---------- going in and out of buildings ----------
  const buildings: any[] = city.S.buildings, doors: any[] = [...buildings, cabin.b, underGate.b];
  let door: ReturnType<typeof doorAnim> | null = null;
  function enter(b: any) {
    if (busy || room) return;
    const front = [b.door[0] + b.nx * 1.1, b.door[1] + b.nz * 1.1];
    door = doorAnim(b);
    play(
      walk(front[0], front[1]),
      door.open(true),
      walk(b.door[0] + b.nx * 0.3, b.door[1] + b.nz * 0.3, 2.6),
      fade(true),
      doIt(() => {
        const i = b === cabin.b ? 950 : b.n ?? buildings.indexOf(b);
        const inside = !b.own && b !== towerB ? INSIDE[b.name] : null;
        room = b.own ? OWN[b.own.kind]() : b === towerB ? buildHall(RAPIER, world, scene.environment as THREE.Texture, towerTools) : inside ? inside(RAPIER, world, scene.environment as THREE.Texture, hallTools, i) : buildRoom(RAPIER, world, b, i, scene.environment as THREE.Texture); if (!b.own && b !== towerB && !inside) deco.room(room.scene, ROOM_ORIGIN);
        roomDoor = b;
        room.onExit = () => leave();
        room.scene.add(player.mesh);
        pet?.moveTo(room.scene); pet2?.moveTo(room.scene); pet3?.moveTo(room.scene); sparkles.moveTo(room.scene); ghost.moveTo(room.scene);
        const s = room.spawn;
        player.teleport(s.x, s.y, s.z + 2.6, Math.PI);
        player.home.set(s.x, s.y + 1, s.z);
        city.show(room.scene);
        door!.remove(); door = null;
        cam.setIndoor(!room.big); cam.snap(s, 0);
        hud.title(inside ? room.name : b.name);
      }),
      fade(false),
      { begin: () => { const s = room!.spawn; player.walkTo(s.x, s.z, 3.2); }, tick: () => !player.script },
    );
  }
  function leave() {
    if (room?.exit) { room.exit(); return; }
    if (busy || !room) return;
    if ((room as { getOff?: () => boolean }).getOff?.()) return; // on a ride inside: just get off
    const s = room.spawn, p = player.position, near = Math.hypot(p.x - s.x, p.z - s.z - 1.3) < 3.2 && Math.abs(p.y - s.y) < 2 && s.z > ROOM_ORIGIN.z;
    play(
      doIt(() => { if (room!.held) { room!.throwHeld(player); } player.seat = null; }),
      // by the door the child walks out; from anywhere else the screen just fades and they are outside
      ...(near ? [walk(s.x, s.z + 1.3), { begin: () => { player.walkTo(s.x, s.z + 2.8, 2.6); hud.setFade(true); }, tick: () => !player.script }] : [fade(true)]),
      doIt(() => {
        const b = roomDoor, r = room!;
        r.dispose(); room = null;
        scene.add(player.mesh);
        pet?.moveTo(scene); pet2?.moveTo(scene); pet3?.moveTo(scene); sparkles.moveTo(scene); ghost.moveTo(scene);
        city.show(null);
        cam.setIndoor(false);
        door = doorAnim(b); door.set(1);
        const f = Math.atan2(b.nx, b.nz);
        const y0 = b.y ?? 0;
        player.teleport(b.door[0] + b.nx * 0.3, y0 + 0.05, b.door[1] + b.nz * 0.3, f);
        player.home.set(0, 3, 16);
        cam.snap(new THREE.Vector3(b.door[0] + b.nx * 1.6, y0, b.door[1] + b.nz * 1.6), f + 0.5);
      }),
      fade(false),
      { begin: () => { const b = roomDoor; player.walkTo(b.door[0] + b.nx * 1.7, b.door[1] + b.nz * 1.7, 2.8); }, tick: () => !player.script },
      { begin: () => {}, tick: (dt) => door!.open(false).tick!(dt) },
      doIt(() => { door?.remove(); door = null; }),
    );
  }

  // ---------- the child's building: the elevator, the roof pool, the slide and the roller coaster ----------
  /** Ride the elevator: 0 the lobby, 1 the apartment, 2 the roof. */
  function goFloor(to: number) {
    if (busy || onRide()) return;
    const inside = room ? new THREE.Vector3(ROOM_ORIGIN.x, 0, ROOM_ORIGIN.z + (room.big ? 14.6 : -5.1)) : home.out.clone().add(new THREE.Vector3(-1.6, 0, 0));
    play(
      doIt(() => { if (room?.held) room.throwHeld(player); player.seat = null; }),
      walk(inside.x, inside.z, 2.4),
      fade(true),
      doIt(() => {
        room?.dispose(); room = null;
        if (to === 2) {
          city.show(null); cam.setIndoor(false);
          const o = home.out; player.teleport(o.x - 1.4, o.y + 0.05, o.z, Math.PI / 2); cam.snap(o, -0.3);
          player.home.set(o.x, o.y + 1, o.z);
        } else if (to === 3) {
          // the playroom, with everything from the furniture store
          room = buildPlayroom(RAPIER, world, scene.environment as THREE.Texture, hallTools, () => goFloor(1)); room.name = 'MY PLAYROOM';
          roomDoor = homeB; room.onExit = () => leave();
          const s = room.spawn; player.teleport(s.x, s.y, s.z + 1, Math.PI); player.home.set(s.x, s.y + 1, s.z);
          city.show(room.scene); cam.setIndoor(false); cam.snap(s, 0);
        } else {
          room = buildRoom(RAPIER, world, { ...homeB, theme: to === 1 ? 'apartment' : 'lobby', arrive: true }, 900 + to, scene.environment as THREE.Texture); deco.room(room.scene, ROOM_ORIGIN);
          room.name = to === 1 ? 'MY HOME' : 'MY APARTMENT';
          roomDoor = homeB; room.onExit = () => leave();
          const s = room.spawn; player.teleport(s.x, s.y, s.z - 1.0, 0); player.home.set(s.x, s.y + 1, s.z);
          city.show(room.scene); cam.setIndoor(true); cam.snap(s, 0);
        }
        const into = room ? room.scene : scene;
        into.add(player.mesh); pet?.moveTo(into); pet2?.moveTo(into); pet3?.moveTo(into); sparkles.moveTo(into);
        sfx('ding'); hud.title(['Lobby', 'My home', 'Roof', 'My playroom'][to]);
      }),
      fade(false),
      { begin: () => { const s = room ? room.spawn : home.out; player.walkTo(s.x, s.z - (to === 3 ? 1.2 : 0), 2.8); }, tick: () => !player.script },
    );
  }
  /** the octopus hotel's glass elevator: up to its roof, or down to its lobby */
  function octoFloor(roof: boolean) {
    if (busy || onRide()) return; const o = seaside!.hotel.roofOut, b = seaside!.hotel.doors[0];
    play(fade(true), doIt(() => {
      room?.dispose(); room = null; player.seat = null;
      if (roof) { city.show(null); player.teleport(o.x, o.y, o.z, 0); player.home.copy(o); cam.setIndoor(false); cam.snap(o, 0.5); }
      else { room = OWN.octo(); roomDoor = b; room.onExit = () => leave(); const at = new THREE.Vector3(ROOM_ORIGIN.x + OCTO_LIFT.x, ROOM_ORIGIN.y + 0.05, ROOM_ORIGIN.z + OCTO_LIFT.z); player.teleport(at.x, at.y, at.z, 0); player.home.set(room.spawn.x, room.spawn.y + 1, room.spawn.z); city.show(room.scene); cam.setIndoor(false); cam.snap(at, 0.4); }
      const into = room ? room.scene : scene; into.add(player.mesh); pet?.moveTo(into); pet2?.moveTo(into); pet3?.moveTo(into); sparkles.moveTo(into); sfx('ding'); hud.title(roof ? 'Hotel roof' : b.name);
    }), fade(false));
  }
  /** the PLAY STORE's elevator: 0 into the store, 1 the slide deck, 2 the very top */
  function playLift(to: number) {
    if (busy || onRide()) return; const b = buildings.find((q) => q.own?.kind === 'play');
    play(fade(true), doIt(() => {
      if (room?.held) room.throwHeld(player); player.seat = null; rides.stop();
      if (to) { room?.dispose(); room = null; city.show(null); const o = to === 1 ? tower.out.deck : tower.out.top; const w = -2.2; player.teleport(o.x, o.y + 0.05, o.z + 1.8, w + Math.PI); player.home.set(o.x, o.y + 1, o.z + 1.8); cam.setIndoor(false); cam.snap(player.position, w); } // looking along the floor at a slide, not into the elevator's wall
      else { room = OWN.play(); roomDoor = b; room.onExit = () => leave(); const at = new THREE.Vector3(ROOM_ORIGIN.x + PLAY_LIFT.x, ROOM_ORIGIN.y + 0.05, ROOM_ORIGIN.z + PLAY_LIFT.z); player.teleport(at.x, at.y, at.z, PLAY_LIFT.h); player.home.set(room.spawn.x, room.spawn.y + 1, room.spawn.z); city.show(room.scene); cam.setIndoor(false); cam.snap(at, PLAY_LIFT.h + Math.PI); }
      const into = room ? room.scene : scene; into.add(player.mesh); pet?.moveTo(into); pet2?.moveTo(into); pet3?.moveTo(into); sparkles.moveTo(into); ghost.moveTo(into); sfx('ding'); hud.title(to === 1 ? 'Slide deck' : to ? 'The very top' : b.name);
    }), fade(false));
  }
  /** sleep in a bed: black screen, then it is night, or morning */
  function nap() { if (busy || !sharedSky!.may('day')) return; const day = (city.S.skyK?.night ?? 0) > 0.5; learnUi.toast(day ? '😴 Zzz... good morning!' : '😴 Zzz... look, the stars are out!', 4); play(fade(true), wait(0.5), doIt(() => { city.sleep(day); sharedSky!.did('day'); }), wait(0.3), fade(false)); }
  // ---------- MONSTER TOWER: the hall of traps, and the elevator up to the president ----------
  const towerB = buildings.reduce((a, b) => (Math.hypot((b.x0 + b.x1) / 2 + 110, (b.z0 + b.z1) / 2 + 110) < Math.hypot((a.x0 + a.x1) / 2 + 110, (a.z0 + a.z1) / 2 + 110) ? b : a)); towerB.name = 'MONSTER TOWER';
  const towerTools: TowerTools = {
    ui: learnUi, sp: sparkles, cam, wanted: () => !!mission2 && (mission?.st.phase ?? 0) >= PHASE.DONE && mission2.st.phase === STEP2.TOWER, crossed: () => !!mission2 && (mission2.st.hall || mission2.st.phase > STEP2.TOWER), onCrossed: () => mission2?.crossed(),
    ask: (t, i, n) => roomHooks.ask!(t, i, n), found: (boss) => mission2!.foundMap(boss), friend: (n) => friends.isFriend(n),
    up: () => { if (busy || !room) return; play(fade(true), doIt(() => {
      room!.dispose(); room = buildOffice(RAPIER, world, scene.environment as THREE.Texture, towerTools); room.onExit = () => leave(); room.scene.add(player.mesh);
      for (const q of [pet, pet2, pet3]) q?.moveTo(room.scene); sparkles.moveTo(room.scene); ghost.moveTo(room.scene); const s = room.spawn; player.teleport(s.x, s.y, s.z, Math.PI); player.home.set(s.x, s.y + 1, s.z); city.show(room.scene); cam.setIndoor(true); cam.snap(s, 0); hud.title(room.name);
    }), fade(false)); },
  };
  // ---------- to space and back ----------
  let spaceNext: ReturnType<typeof buildSpace> | null = null;
  /** Build space ahead of time (while the child climbs into the ship), and give it to the graphics card bit by bit. */
  function spaceMade() {
    if (spaceNext) return spaceNext;
    const space = spaceNext = buildSpace(RAPIER, world, scene.environment as THREE.Texture, {
      ui: learnUi, sp: sparkles, cam, player, pay: (n) => roomHooks.pay!(n), ask: (t, i, n) => roomHooks.ask!(t, i, n), fade: (on) => hud.setFade(on), suit: (on) => { if (on) player.suit(); else dress(); },
      best: (id, n) => { const L = learner; if (!L) return false; const o = (L.p.scores ??= {}); if (n <= (o[id] ?? 0)) return false; o[id] = n; L.save(); return true; }, has: (id) => !!learner?.p.found?.includes('space:' + id), find: (id) => { const L = learner; if (!L || L.p.found?.includes('space:' + id)) return false; (L.p.found ??= []).push('space:' + id); L.save(); return true; }, learner: () => learner, gift: (id) => { if (!learner || learner.p.owned.includes(id)) return false; learner.p.owned.push(id); learner.save(); return true; }, lend: (k, c) => rides.lend(k, c, 'moon buggy'), usingPad: () => input.usingPad, home: () => { rides.stop(); player.seat = null; space.dispose(); room = null; scene.add(player.mesh); sparkles.moveTo(scene); ghost.moveTo(scene); city.show(null); cam.setIndoor(false); hud.setFade(false); player.home.set(0, 3, 16); base.land(); if (learner?.p.space?.trips === 1) { roomHooks.pay!(20); learnUi.toast('🚀 Your first trip to space! 🪙 +20', 4); } },
    });
    city.prepare(space.scene); return space;
  }
  function toSpace() {
    const L = learner; if (!L) return; L.p.space = { in: true, trips: (L.p.space?.trips ?? 0) + 1 }; L.save(); const space = spaceMade(); spaceNext = null; space.begin();
    // the screen is white (inside a cloud) while the other scene takes over
    room = space; roomDoor = { door: [BASE.x, BASE.z], nx: -1, nz: 0 }; space.scene.add(player.mesh); sparkles.moveTo(space.scene); city.show(space.scene, true); space.tick(player); cam.setIndoor(false);
  }
  roomHooks.onElevator = (to) => goFloor(to);
  home.onElevator = (to) => goFloor(to);
  home.onRide = (kind) => {
    if (busy || onRide()) return;
    const [foot, top] = kind === 'slide' ? home.slideStart : [home.gate, home.coaster.seat.clone().setY(home.coaster.seat.y - 0.4)];
    play(walk(foot.x, foot.z, 3.2), doIt(() => player.setSolid(false)),
      { begin: () => player.hopTo(top, kind === 'slide' ? 1.3 : 0.7, kind === 'slide' ? 0.6 : 1.1), tick: () => !player.script },
      doIt(() => home.begin(kind, player)));
  };
  home.onSplash = (p) => { fx.splash(p, p.y, 1); fx.splash(p.clone().add(new THREE.Vector3(0.6, 0, 0.4)), p.y, 0.8); cam.kick(0.1, 0.3); };
  home.coaster.onMoment = (m) => {
    if (home.ride?.kind !== 'coaster') return;
    const line = ({ climb: 'Click, click, click. Up we go!', top: 'Look! You can see the whole world!', drop: 'Hold on! Wheeeeeee!', splash: 'SPLASH! Ha ha! We are soaked!', loop: 'We are upside down! Waaah!', mouth: 'Aaah! It is going to eat us!', twist: 'Round and round and round! Whoooa!', loop2: 'Again! Again!', twist2: 'My tummy is doing flips!' } as Record<string, string>)[m];
    if (line) speak(line, monsterVoice(71, 0.5));
    if (m === 'drop') cam.kick(0.12, 0.6);
    if (m === 'splash') setTimeout(() => { for (let i = 0; i < 6; i++) fx.splash(home.coaster.pond.clone().add(new THREE.Vector3((i % 3 - 1) * 4, 0, (i > 2 ? 1 : -1) * 3)), home.coaster.pond.y, 1.6); }, 250);
    if (m === 'mouth' || m === 'loop') sparkles.burst(home.coaster.seat.clone(), 40, undefined, 6, 0.16, 0.5);
  };
  home.coaster.onDone = () => sparkles.burst(home.coaster.seat.clone().add(new THREE.Vector3(0, 1, 0)), 50, undefined, 4, 0.12, 1);

  // ---------- always a way out ----------
  // in a room: walk into the doorway, press Esc or ○, or click the little door button
  const outBtn = document.createElement('button');
  outBtn.id = 'mw-out'; outBtn.textContent = '🚪'; outBtn.setAttribute('aria-label', 'Go outside');
  outBtn.style.cssText = 'position:fixed;left:16px;bottom:72px;z-index:11;width:52px;height:52px;border-radius:50%;border:0;padding:0;background:#fffbef;font-size:26px;box-shadow:0 3px 0 #0003;cursor:pointer;display:none';
  outBtn.addEventListener('click', () => { outBtn.blur(); leave(); }); document.body.appendChild(outBtn);
  /** pushing a direction but not moving: `t` seconds at `p` */
  const jam = { t: 0, p: new THREE.Vector3(), tries: 0 };
  function wayOut(dt: number, a: Actions) {
    const show = !!room && !busy && !learnUi.open && !duel.active && !care.active;
    if ((outBtn.style.display === 'block') !== show) outBtn.style.display = show ? 'block' : 'none';
    if (busy || drive || flight || boat || ride || onTrain || jetRide || onRide() || player.seat || learnUi.open || duel.active || care.active) { jam.t = 0; return; }
    const p = player.position, amt = Math.hypot(a.moveX, a.moveY);
    if (!room && Math.abs(p.x - CAVE.x) < 3 && p.z < CAVE.z - 0.9 && p.z > CAVE.z - 4 && Math.abs(p.y - CAVE.y) < 2.5 && amt > 0.3) { enter(caveMouth!.b); return; } // over the tongue into the mouth
    if (room && Math.abs(p.x - ROOM_ORIGIN.x) < 1.1 && p.z - room.spawn.z > 1.35 && Math.abs(p.y - room.spawn.y) < 2 && room.spawn.z > ROOM_ORIGIN.z && amt > 0.3 && player.vel.z > 0.5) { leave(); return; }
    if (amt < 0.4 || Math.hypot(p.x - jam.p.x, p.y - jam.p.y, p.z - jam.p.z) > 0.4) { jam.t = 0; jam.p.copy(p); return; }
    jam.t += dt; if (jam.t > 1.2) { jam.t = 0; player.unstick(); }
  }

  // ---------- getting in and out of cars ----------
  function getIn(car: any) {
    if (drive || busy) return;
    if (car.traffic) car.traffic.taken = true; // it stops where it is while the child climbs in
    const spot = doorSpot(car, player.position);
    play(
      walk(spot.x, spot.z, 7),
      { begin: () => { player.setSolid(false); const st = seatOf(car); player.hopTo(new THREE.Vector3(st.x, st.y, st.z), 0.32, 0.7); }, tick: () => !player.script },
      doIt(() => {
        drive = new Drive(RAPIER, world, car);
        player.seat = drive.seat(); { const D = drive; D.onWater = () => { hud.title('Splash landing!'); fx.splash(D.position, under3(D.position.x, D.position.y + 1, D.position.z).y, 1.6); }; carFrom = { car, p: car.g.position.clone(), yaw: car.g.rotation.y }; }
        city.S.life.playerR = 1.2;
      }),
    );
  }
  /** where the car stood before the child took it */ let carFrom: { car: any; p: THREE.Vector3; yaw: number } | null = null;
  function getOut() {
    if (!drive || busy) return;
    const d = drive, spot = d.exitSpot();
    if (d.afloat) { // out at sea: the child swims, and the car flies back to where it stood
      const p = d.position, h = d.heading, o = p.clone().add(new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)).multiplyScalar(2.6)), y = under3(o.x, p.y + 1, o.z).y; spot.set(o.x, y - 0.5, o.z); fx.splash(o.clone().setY(y), y, 1); sparkles.burst(p.clone().add(new THREE.Vector3(0, 1, 0)), 50, undefined, 5, 0.14, 1);
      if (carFrom?.car === d.car) { d.sendTo(carFrom.p, carFrom.yaw); learnUi.toast('🚗 Your car flies home by itself!', 3); }
    }
    d.leave();
    const g = d.car.g.position;
    if (!city.S.life.blockers.includes(g)) city.S.life.blockers.push(g);
    drive = null;
    player.seat = null;
    city.S.life.playerR = 0;
    play(
      { begin: () => player.hopTo(spot, 0.35, 0.8), tick: () => !player.script },
      doIt(() => { player.setSolid(true); player.mesh.scale.setScalar(1); }),
    );
  }

  // ---------- the sky train ----------
  // ride = sitting in the train; onTrain = anywhere from stepping into a lift to stepping out of one
  let ride: { seat: number; walk: { x: number; z: number; f: number } | null } | null = null, onTrain = false;
  // inside the first car you can stand and walk about: the aisle, the space by the doors and the ends
  const AISLE = 0.24, CAR_HALF = 4.25, SEAT_Z0 = 1.35, SEAT_Z1 = 3.45;
  function trainWalk(dt: number, a: Actions) {
    const w = ride!.walk!, g = train.cars[0], cy = g.rotation.y;
    const fwd = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = right.multiplyScalar(a.moveX).add(fwd.multiplyScalar(a.moveY));
    const amt = Math.min(1, wish.length()); if (amt > 0.01) wish.normalize();
    // into car space
    const lx = wish.x * Math.cos(cy) - wish.z * Math.sin(cy), lz = wish.x * Math.sin(cy) + wish.z * Math.cos(cy);
    const sp = 2.4 * amt;
    let nx = w.x + lx * sp * dt, nz = w.z + lz * sp * dt;
    nz = Math.max(-CAR_HALF, Math.min(CAR_HALF, nz));
    nx = Math.max(-1.05, Math.min(1.05, nx));
    if (Math.abs(nz) > SEAT_Z0 && Math.abs(nz) < SEAT_Z1 && Math.abs(nx) > AISLE) {
      if (Math.abs(w.z) <= SEAT_Z0 || Math.abs(w.z) >= SEAT_Z1) { nz = w.z; nx = w.x - Math.sign(w.x) * Math.min(Math.abs(w.x) - AISLE * 0.9, sp * dt); } // a seat row: slide over to the aisle
      if (Math.abs(nx) > AISLE && Math.abs(nz) > SEAT_Z0 && Math.abs(nz) < SEAT_Z1) nx = Math.sign(nx) * AISLE;
    }
    const vx = (nx - w.x) / dt, vz = (nz - w.z) / dt;
    if (amt > 0.1) w.f = Math.atan2(lx, lz);
    w.x = nx; w.z = nz;
    const q = train.carToWorld(0, w.x, w.z);
    // speed in the world for the walk animation
    const wvx = vx * Math.cos(cy) + vz * Math.sin(cy), wvz = -vx * Math.sin(cy) + vz * Math.cos(cy);
    player.seat = null;
    player.carry = { x: q.x, y: q.y, z: q.z, facing: cy + w.f, vx: wvx, vz: wvz };
  }
  /** F / △ on board: up to the front, and the child drives the train. */
  function driveTrain(on: boolean) {
    if (!ride) return; if (!on) { train.driver = null; ride.walk = null; player.carry = null; train.openRoof(false); return; }
    if (!railway.drive(true)) { learnUi.toast(`🚝 ${railway.driver?.name} drives the train!`, 2.4); return; }
    train.driver = { go: 0, fast: false }; ride.walk = { x: 0, z: CAR_HALF - 0.35, f: 0 }; train.openRoof(true); cam.manualT = 99; cam.pitch = 0.5; hud.title('You drive the train!'); speak('All aboard! You are the driver now!', monsterVoice(3, 0.8));
  }
  function standOnTrain() {
    if (!ride || ride.walk) return;
    const [sx, , sz] = train.seats[ride.seat];
    ride.walk = { x: Math.sign(sx) * AISLE * 0.5, z: sz + 0.3, f: Math.sign(sx) > 0 ? -Math.PI / 2 : Math.PI / 2 };
    train.openRoof(true); cam.pitch = Math.max(cam.pitch, 0.85); // look in from above, like a doll's house
  }
  function sitOnTrain(seat: number) {
    if (!ride) return;
    ride.walk = null; ride.seat = seat; player.carry = null; train.openRoof(false);
  }
  const RIDER_LINES = ['Hi! Isn\'t the view great?', 'Wheee! I love trains!', 'Look out the window! So high!', 'I\'m going to the park to eat clouds.', 'Shh, I\'m counting buildings. One, two, ten, a million!', 'Do you want to hear a joke? What has wheels and flies? A garbage truck!', 'Toot toot! That was the train. Or was it me?', 'My tummy goes woosh on the corners!', 'I ride this train every day. Every single day!', 'Next stop... hmm, I forgot. Ha ha!', 'Your pet is so cute!', 'Can you see my house? It\'s the one with the windows!'];
  let riderLine = 0;
  function talkTo(r: any) {
    train.talk(r);
    const line = RIDER_LINES[(riderLine++ + r.seed) % RIDER_LINES.length];
    learnUi.toast(`${r.name}: ${line}`, 3.5);
    speak(line, monsterVoice(r.seed, 0.62));
  }
  const carryAt = () => player.carry ? new THREE.Vector3(player.carry.x, player.carry.y, player.carry.z) : player.position;
  /** Walk (carried, so it works up on the platform and in the train) straight to a point. */
  const glide = (to: () => THREE.Vector3, speed = 2.6): Step => {
    let a = new THREE.Vector3(), b = new THREE.Vector3(), t = 0, dur = 0;
    return {
      begin: () => { a = carryAt(); b = to(); t = 0; dur = Math.max(0.05, Math.hypot(b.x - a.x, b.z - a.z) / speed); },
      tick: (dt) => {
        t = Math.min(dur, t + dt); const u = t / dur, dx = b.x - a.x, dz = b.z - a.z, f = Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : player.facing;
        player.carry = { x: a.x + dx * u, y: a.y + (b.y - a.y) * u, z: a.z + dz * u, facing: f, vx: u < 1 ? (dx / dur) : 0, vz: u < 1 ? (dz / dur) : 0 };
        return u >= 1;
      },
    };
  };
  /** Ride a station's glass lift from one height to another. */
  const lift = (st: Station, y0: number, y1: number): Step => {
    let t = 0; const dur = 2.4;
    return {
      begin: () => { t = 0; sfx('ding', { vol: 0.7, wait: dur - 0.2 }); },
      tick: (dt) => {
        t = Math.min(dur, t + dt); hum('whine', 0.35, 0.6); const u = t / dur, e = u * u * (3 - 2 * u), y = y0 + (y1 - y0) * e;
        const c = player.carry!; player.carry = { ...c, y, vx: 0, vz: 0 }; train.setCabin(st, y);
        return u >= 1;
      },
    };
  };
  /** Back on your own feet at a point (after a lift or the train). */
  const release = (at: () => THREE.Vector3): Step => doIt(() => { const q = at(); player.carry = null; player.teleport(q.x, q.y + 0.02, q.z, player.facing); player.setSolid(true); onTrain = false; });
  const grab = (): Step => doIt(() => { player.setSolid(false); onTrain = true; const q = player.position; player.carry = { x: q.x, y: q.y, z: q.z, facing: player.facing }; });
  function liftUp(st: Station) {
    if (busy || ride || onTrain) return;
    const L = train.liftSpots(st);
    play(walk(L.front.x, L.front.z, 3.2), grab(), glide(() => L.inside, 2.2), lift(st, st.ground + 0.05, st.top), glide(() => L.top, 2.2), glide(() => st.bridgeSpot, 2.4), release(() => st.bridgeSpot),
      doIt(() => { train.setCabin(st, st.ground + 0.05); if (train.at !== st) { train.call(st); learnUi.toast('🚝 You called the train! It\'s hurrying over.', 2.8); } }));
  }
  function liftDown(st: Station) {
    if (busy || ride || onTrain) return;
    const L = train.liftSpots(st);
    play(doIt(() => train.setCabin(st, st.top)), grab(), glide(() => L.top, 2.2), lift(st, st.top, st.ground + 0.05), glide(() => L.front, 2.2), release(() => L.front), doIt(() => hud.title(st.name)));
  }
  let mySeat = 2;
  function getOn(st: Station) {
    if (busy || ride || onTrain || train.at !== st) return;
    train.hold = true;
    play(
      grab(),
      glide(() => train.doorSpots(st).out, 2.6),
      glide(() => train.doorSpots(st).inn, 2.6),
      glide(() => { const k = (mySeat = train.kidSeat(st, seatTaken)), sw = train.seatWorld(0, k); return new THREE.Vector3(sw.p.x, st.top, sw.p.z).add(new THREE.Vector3(Math.sin(sw.facing), 0, Math.cos(sw.facing)).multiplyScalar(0.45)); }, 2.2),
      doIt(() => {
        player.carry = null; onTrain = true;
        ride = { seat: mySeat, walk: null };
        const sw = train.seatWorld(0, ride.seat); player.seat = { x: sw.p.x, y: sw.p.y, z: sw.p.z, facing: sw.facing };
        train.hold = false;
        hud.title('All aboard!');
      }),
    );
  }
  function getOffTrain() {
    const st = train.at;
    if (!st || !ride || busy) return;
    train.hold = true;
    play(
      doIt(() => { train.openRoof(false); train.driver = null; const w = ride!.walk, sw = train.seatWorld(0, ride!.seat); ride = null; player.seat = null; if (!w) player.carry = { x: sw.p.x, y: st.top, z: sw.p.z, facing: sw.facing }; else player.carry = { ...player.carry!, y: st.top, vx: 0, vz: 0 }; }),
      glide(() => train.doorSpots(st).inn, 2.4),
      glide(() => train.doorSpots(st).out, 2.4),
      glide(() => st.deckSpot, 2.4),
      release(() => st.deckSpot),
      doIt(() => { train.hold = false; hud.title(st.name); }),
    );
  }
  const callUsable: Usable = { p: new THREE.Vector3(), reach: 3.2, verb: () => 'Call the train', use: () => {} };
  const liftUsable: Usable = { p: new THREE.Vector3(), reach: 2.4, verb: () => 'Go up to the train', use: () => {} };
  const downUsable: Usable = { p: new THREE.Vector3(), reach: 1.8, verb: () => 'Go down', use: () => {} };
  const onUsable: Usable = { p: new THREE.Vector3(), reach: 3.0, verb: () => 'Get on', use: () => {} };
  const offUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get off', use: () => getOffTrain() };
  const talkUsable: Usable = { p: new THREE.Vector3(), reach: 1.6, verb: () => 'Talk', use: () => {} };
  const sitUsable: Usable = { p: new THREE.Vector3(), reach: 1.2, verb: () => 'Sit down', use: () => {} };

  // ---------- the wild: riding animals, flying the big bird ----------
  let mounted: Critter | null = null;
  // flying: a big bird (c) or a little plane (plane, which starts on the ground and rolls to take off)
  let flight: { c: Critter | null; plane: Plane | null; ufo?: boolean; heli?: Heli; dragon?: Drake; g: THREE.Object3D; pos: THREE.Vector3; yaw: number; pitch: number; speed: number; vy: number; flapT: number; landing: boolean; ground: boolean; /** the way down it flies by itself */ swoop?: Swoop | null; /** the child wants to get out: it lands, stops, and out they hop */ out?: boolean; lowT?: number; /** up or turbo was still held when the landing began: that does not call it off */ held?: boolean; busy?: { up: boolean; stick: boolean; t: number } | null } | null = null;
  wild.onToast = (t) => learnUi.toast(t, 2.2);
  wild.onRide = (c) => { if (c.flyer) flyOn(c); else rideOn(c); };
  /** the child's own pet, once it is big */
  function ridePet(called = false) {
    if (busy || mounted || flight || !pet) return;
    if (called && (room || !pet.come(player))) { learnUi.toast(`🐾 ${pet.name} needs more room here. Try an open place!`, 3); return; }
    pet.mount(player); rideOn(pet.critter);
  }
  function rideOn(c: Critter) {
    if (busy || mounted || flight) return;
    play(
      { begin: () => player.hopTo(c.g.position.clone(), 0.6, c.saddle + 0.6), tick: () => !player.script },
      doIt(() => { mounted = c; c.ridden = true; wild.riding = c; player.mount = { speed: c.rideSpeed, jump: c.rideJump, height: c.saddle, float: onPet() }; player.facing = c.facing; }),
    );
  }
  function getOffAnimal() {
    const c = mounted, afloat = onPet(); if (!c || busy) return;
    mounted = null; c.ridden = false; wild.riding = null; player.mount = null; if (pet?.mode === 'ride') pet.dismount();
    c.home.copy(c.g.position); c.target = null; c.idleT = 4; c.happyT = 1.2;
    const side = new THREE.Vector3(Math.cos(c.facing), 0, -Math.sin(c.facing)).multiplyScalar(c.size + 1.2).add(c.g.position);
    { const w = afloat ? player.waterY : null; side.y = w != null && w - (player.seaFloorY ?? w) > 1.5 ? w - 1 : (groundAt(side.x, side.z) ?? heightAt(side.x, side.z)) + 0.05; } // a pet swims: from its head into the water, not down to the sea floor
    play({ begin: () => player.hopTo(side, 0.5, 1.0), tick: () => !player.script });
  }
  function flyOn(c: Critter) {
    if (busy || mounted || flight) return;
    play(
      { begin: () => player.hopTo(c.g.position.clone(), 0.6, c.saddle + 0.6), tick: () => !player.script },
      doIt(() => {
        player.setSolid(false);
        c.ridden = true; c.flying = true; wild.riding = c;
        flight = { c, plane: null, g: c.g, pos: c.g.position.clone(), yaw: c.facing, pitch: 0.2, speed: 8, vy: 9, flapT: 1.5, landing: false, ground: false };
      }),
    );
  }
  /** The alien's spaceship: glides and hovers, climbs with Space and sinks slowly, beams monsters up when it stops over them. */
  function flyUfo() {
    if (busy || mounted || flight) return;
    const g = extras.ufo.g, at = g.position;
    play(
      { begin: () => player.hopTo(new THREE.Vector3(at.x, at.y + 2.3, at.z), 0.8, 2.2), tick: () => !player.script },
      doIt(() => { player.setSolid(false); extras.ufo.flying = true; extras.ufo.col.setEnabled(false); flight = { c: null, plane: null, ufo: true, g, pos: at.clone(), yaw: player.facing, pitch: 0, speed: 0, vy: 13, flapT: 0, landing: false, ground: false }; hud.title('Zoooom!'); }),
    );
  }
  function ufoStep(dt: number, a: Actions) {
    const f = flight!, want = f.landing ? 0 : a.moveY * (a.run ? 80 : 42);
    f.speed += (want - f.speed) * Math.min(1, dt * (f.landing ? 4 : 1.6));
    f.yaw -= a.moveX * 1.6 * dt;
    if (a.jump && !f.landing) f.vy = Math.min(f.vy + 14, 24);
    f.vy += ((f.landing ? -Math.max(7, Math.min(60, (f.pos.y - groundBelow(f.pos.x, f.pos.y + 1, f.pos.z)) * 0.85)) : -1.5) - f.vy) * Math.min(1, dt * (f.landing ? 4 : 1.1));
    const fx_ = Math.sin(f.yaw), fz = Math.cos(f.yaw), s = Math.sign(f.speed) || 1, look = Math.abs(f.speed) * 0.9 + 8;
    ray2.origin = { x: f.pos.x, y: f.pos.y + 1.2, z: f.pos.z }; ray2.dir = { x: fx_ * s, y: 0, z: fz * s };
    const hit = world.castRay(ray2, look, true, undefined, undefined, player.collider);
    if (hit && !f.landing) { f.vy = Math.max(f.vy, 26); if (hit.timeOfImpact < 7) f.speed *= Math.exp(-dt * 8); }
    f.pos.x += fx_ * f.speed * dt; f.pos.z += fz * f.speed * dt; f.pos.y = Math.min(420, f.pos.y + f.vy * dt);
    if (Math.abs(f.pos.x) > 2400 || Math.abs(f.pos.z) > 2200) { f.pos.x = Math.max(-2400, Math.min(2400, f.pos.x)); f.pos.z = Math.max(-2200, Math.min(2200, f.pos.z)); }
    let gy = groundBelow(f.pos.x, f.pos.y + 1, f.pos.z); if (oceanAt(f.pos.x, f.pos.z)) gy = Math.max(gy, OCEAN_Y);
    const h = f.pos.y - gy;
    if (f.landing && h < 0.3) { landUfo(gy); return; }
    if (!f.landing && h < 7) f.pos.y += (7 - h) * Math.min(1, dt * 5);
    extras.beamUp(dt, !f.landing && Math.abs(f.speed) < 7 && h < 40, h);
    f.g.position.copy(f.pos); f.g.position.y += Math.sin(performance.now() / 400) * 0.12;
    f.pitch += (f.speed / 80 * 0.35 - f.pitch) * Math.min(1, dt * 4); bankP += (a.moveX * 0.3 - bankP) * Math.min(1, dt * 4);
    f.g.rotation.set(f.pitch, f.yaw, -bankP, 'YXZ');
    seatOn(f);
  }
  function landUfo(gy: number) {
    const f = flight!; flight = null; extras.beamUp(1, false, 1);
    extras.park(new THREE.Vector3(f.pos.x, gy, f.pos.z));
    player.seat = null; player.setSolid(true);
    const side = new THREE.Vector3(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).multiplyScalar(5.2).add(f.pos);
    side.y = oceanAt(side.x, side.z) ? OCEAN_Y - 1 : groundBelow(side.x, gy + 4, side.z) + 0.05;
    play({ begin: () => player.hopTo(side, 0.7, 2.2), tick: () => !player.script });
  }
  const ray2 = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  /** Something that flew by itself with the child on board: from now on the child flies it. */
  function takeOver(t: { plane: Plane; yaw: number; v: number } | null) {
    if (!t || busy || flight) return; const pl = t.plane, pos = pl.g.position.clone(); player.script = null; player.setSolid(false); pl.flying = pl.mine = true; pl.host?.taken?.(); airport.park(pl, true); lastPlane = pl; bankP = 0;
    flight = { c: null, plane: pl, g: pl.g, pos, yaw: t.yaw, pitch: 0, speed: t.v, vy: 0, flapT: 0, landing: false, ground: pos.y - under3(pos.x, pos.y + 1, pos.z).y < 1.2 };
    hud.title('You are the pilot!'); sparkles.burst(pos.add(new THREE.Vector3(0, 2, 0)), 40, undefined, 5, 0.14, 0);
  }
  let lastPlane: Plane | null = null;
  function sendHome(pl: Plane) { pl.away = 0; pl.mine = false; fire(pl, false); if (pl.host) { pl.host.back(); return; } pl.flying = false; pl.g.position.copy(pl.home); pl.g.rotation.set(0, pl.homeYaw, 0); airport.park(pl); }
  /** Planes the child left far away go back to where they live, so there is always one to take. */
  function strays(dt: number, kid: THREE.Vector3) {
    for (const pl of airport.planes) {
      if (!pl.mine || pl.flying) continue; const q = pl.g.position, d = Math.hypot(q.x - kid.x, q.z - kid.z), h = Math.hypot(pl.home.x - kid.x, pl.home.z - kid.z);
      if (!pl.host && q.distanceTo(pl.home) < 3) { pl.mine = false; continue; }
      pl.away = d > (pl === lastPlane ? 480 : 260) && (h > 160 || pl.name.startsWith('plane to')) ? (pl.away ?? 0) + dt : 0; if (pl.away > 40) sendHome(pl);
    }
  }
  function flyPlane(pl: Plane) {
    if (busy || mounted || flight) return;
    pl.g.updateMatrixWorld(true);
    const seat = pl.seat.clone().applyMatrix4(pl.g.matrixWorld);
    play(
      { begin: () => player.hopTo(new THREE.Vector3(seat.x, seat.y - 0.6, seat.z), 0.6, 1.2), tick: () => !player.script },
      doIt(() => {
        player.setSolid(false); pl.flying = pl.mine = true; pl.host?.taken?.(); airport.park(pl, true); lastPlane = pl;
        flight = { c: null, plane: pl, g: pl.g, pos: pl.g.position.clone(), yaw: pl.g.rotation.y, pitch: 0, speed: 0, vy: 0, flapT: 0, landing: false, ground: true };
      }),
    );
  }
  function getOutOfPlane() {
    const f = flight; if (!f?.plane || !f.ground || Math.abs(f.speed) > 1) return;
    const pl = f.plane; pl.flying = false; flight = null; fire(pl, false); airport.park(pl);
    player.seat = null; player.setSolid(true);
    const side = new THREE.Vector3(-Math.cos(f.yaw), 0, Math.sin(f.yaw)).multiplyScalar(pl.stats.out).addScaledVector(new THREE.Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw)), pl.stats.wide > 1.2 ? pl.seat.z : 0).add(f.pos);
    side.y = Math.max(groundBelow(side.x, f.pos.y + 4, side.z) + 0.05, oceanAt(side.x, side.z) ? OCEAN_Y - 1 : -99); // at sea: into the water beside it
    play({ begin: () => player.hopTo(side, 0.55, 1.4), tick: () => !player.script });
  }
  /** Turbo fire on or off. */
  const fire = (pl: Plane, on: boolean) => { for (const f of pl.flames) f.visible = on; };
  let boomed = false;
  function planeGround(dt: number, a: Actions) {
    const f = flight!, pl = f.plane!, st = pl.stats, turbo = a.turbo && !f.landing; fire(pl, turbo);
    if (f.landing) f.speed = Math.max(0, f.speed - 11 * dt); // the brakes: it stops by itself
    else if (a.moveY > 0.2 || turbo) f.speed += st.accel * (turbo ? 2.5 : a.moveY) * dt; else if (a.moveY < -0.2) f.speed = Math.max(-4, f.speed - (f.speed > 0 ? 14 : 5) * dt); else f.speed -= Math.sign(f.speed) * Math.min(Math.abs(f.speed), 3 * dt);
    f.speed = Math.max(-4, Math.min(st.lift + 16, f.speed));
    if (f.speed < 0.5 && f.landing) { f.landing = false; if (f.out && !(a.moveY > 0.5 || a.turbo)) { f.speed = 0; f.out = false; pl.g.position.copy(f.pos); pl.g.rotation.set(0, f.yaw, 0, 'YXZ'); getOutOfPlane(); return; } f.out = false; }
    f.yaw -= a.moveX * 1.1 * dt * Math.min(1, 0.3 + f.speed / 6);
    const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
    ray2.origin = { x: f.pos.x, y: f.pos.y + 1.2, z: f.pos.z }; ray2.dir = { x: fx, y: 0, z: fz };
    const hit = world.castRay(ray2, Math.max(0, f.speed) * 0.3 + 1.1 + st.nose, true, undefined, undefined, player.collider);
    if (hit && f.speed > 0.5) { if (f.speed > 6 && !f.landing) cam.kick(0.12, 0.3); f.speed = 0; }
    f.pos.x += fx * f.speed * dt; f.pos.z += fz * f.speed * dt;
    f.pos.y = Math.max(groundBelow(f.pos.x, f.pos.y + 2, f.pos.z), oceanAt(f.pos.x, f.pos.z) ? OCEAN_Y : -99); // it swims, it does not roll along the sea floor
    f.pitch += (0 - f.pitch) * Math.min(1, dt * 4);
    if (f.speed > st.lift * (turbo ? 0.65 : 0.85) && !f.landing) { f.ground = false; f.pitch = 0.3; f.vy = 2; hud.title('Liftoff!'); }
    pl.prop.rotation.z += dt * (6 + f.speed * 2);
    pl.g.position.copy(f.pos); pl.g.rotation.set(-f.pitch, f.yaw, 0, 'YXZ');
  }
  const touchdown = (p: THREE.Vector3, wet: boolean) => { if (wet) fx.splash(p.clone(), OCEAN_Y, 1.6); else fx.dust(p, 1); cam.kick(0.07, 0.25); };
  /** what the landing needs to know about the world */
  const swoopEnv = { below: (x: number, y: number, z: number) => under3(x, y, z), ahead: (from: THREE.Vector3, dir: THREE.Vector3, len: number) => heliEnv.ahead(from, dir, len), sea: (x: number, z: number) => !!oceanAt(x, z), trees: (x: number, y: number, z: number, r: number) => seeThrough.crowded(x, y, z, r), bad: (x: number, z: number) => (x > 316 && x < 540 && z > 154 && z < 350 ? 5 : 0) }; // the zoo: not in with the animals
  const wishOf = (f: NonNullable<typeof flight>): SwoopWish => (f.plane ? { roll: 17 + f.plane.stats.nose, half: Math.abs(f.plane.stats.tip[0]), end: 13, wet: true } : f.dragon ? { roll: 5, half: 3 * f.dragon.d.look.size, end: 4, wet: true } : { roll: 4, half: 2, end: 3, wet: true });
  /** Landing by itself, for planes, birds and dragons: E starts it, and so does flying low and holding down. Up or turbo calls it off. */
  function swooping(dt: number, a: Actions): boolean {
    const f = flight!; if (f.landing && !f.swoop) { f.swoop = planSwoop(f, wishOf(f), swoopEnv); f.lowT = 0; f.held = true; }
    if (!f.landing) { const low = a.moveY < -0.4 && f.pos.y - under3(f.pos.x, f.pos.y + 1, f.pos.z).y < 9; f.lowT = low ? (f.lowT ?? 0) + dt : 0; if (f.lowT > 0.45) { f.lowT = 0; f.landing = true; } return false; }
    const up = a.moveY > 0.6 || a.turbo || (f.c || f.dragon) && a.jump; if (!up) f.held = false; f.lowT = up && !f.held ? (f.lowT ?? 0) + dt : 0; // only a new push calls it off
    if (f.lowT > 0.3 && f.swoop!.t < f.swoop!.T - 0.5) { f.landing = false; f.swoop = null; f.lowT = 0; f.vy = 5; f.pitch = Math.max(f.pitch, 0.1); return false; }
    flySwoop(f.swoop!, f, dt, swoopEnv); return true;
  }
  function flightStep(dt: number, a: Actions) {
    const f = flight!, c = f.c, pl = f.plane;
    if (f.ufo) { ufoStep(dt, a); return; }
    if (f.heli) { heliStep(dt, a); return; }
    if (f.dragon) { dragonStep(dt, a); return; }
    if (pl && f.ground) { planeGround(dt, a); if (flight) seatOn(f); return; }
    if (swooping(dt, a)) {
      const s = f.swoop!; if (pl) { fire(pl, false); pl.prop.rotation.z += dt * (10 + f.speed); }
      if (s.t >= s.T) { f.swoop = null; if (c) { land(f.pos.y); return; } const wet = under3(f.pos.x, f.pos.y + 1, f.pos.z).wet; f.ground = true; f.landing = f.out = true; bankP = 0; hud.title(wet ? 'Splash landing!' : 'Perfect landing!'); touchdown(f.pos, wet); }
      if (pl) { f.g.position.copy(f.pos); f.g.rotation.set(-f.pitch, f.yaw, s.bank, 'YXZ'); }
      else { c!.g.position.copy(f.pos); c!.bank = s.bank; c!.g.rotation.set(-f.pitch * 0.8, f.yaw, 0, 'YXZ'); c!.flap = s.t > s.T - 1.2 ? 1 : 0.15; c!.moveSpeed = f.speed; c!.facing = f.yaw; }
      seatOn(f); return;
    }
    const st = pl?.stats, turbo = !!pl && a.turbo && !f.landing; if (pl) fire(pl, turbo);
    if (c && a.jump) { f.vy = Math.min(f.vy + 7, 12); f.flapT = 0.7; }
    f.flapT = Math.max(0, f.flapT - dt);
    if (pl) {
      // a plane turns by banking: roll into the turn, the nose swings round smoothly, roll back out
      bankP += (a.moveX * 0.8 - bankP) * Math.min(1, dt * 2.4);
      f.yaw -= bankP * st!.turn * dt * Math.min(1, f.speed / 20);
      const wantP = a.moveY * 0.6 - Math.abs(bankP) * 0.08;
      f.pitch += (wantP - f.pitch) * Math.min(1, dt * 1.8);
    } else {
      f.yaw -= a.moveX * 1.4 * dt;
      const wantPitch = a.moveY * 0.55;
      f.pitch += (wantPitch - f.pitch) * Math.min(1, dt * 2.5);
    }
    const wantSpeed = pl ? (turbo ? st!.turbo : st!.cruise) : a.run ? 26 : 17;
    f.speed += (wantSpeed - f.speed) * Math.min(1, dt * (turbo ? 1.1 : pl ? 0.6 : 1.2));
    if (pl) { if (f.speed > 104 && !boomed) { boomed = true; hud.title('Sonic BOOM!'); cam.kick(0.16, 0.5); const m = f.g; m.updateMatrixWorld(true); for (let i = 0; i < 40; i++) { const q = (i / 40) * Math.PI * 2; sparkles.burst(new THREE.Vector3(Math.cos(q) * 6, 2 + Math.sin(q) * 6, 0).applyMatrix4(m.matrixWorld), 2, [0xffffff, 0xcfeeff], 2, 0.3, 0); } } else if (f.speed < 70) boomed = false; }
    f.vy *= Math.exp(-1.8 * dt);
    const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
    // something ahead (a building, a mountain)? pull up hard
    ray2.origin = { x: f.pos.x, y: f.pos.y + 1.5, z: f.pos.z }; ray2.dir = { x: fx * Math.cos(f.pitch), y: Math.sin(f.pitch), z: fz * Math.cos(f.pitch) };
    const look = f.speed * (pl ? 1.6 : 0.8) + 6, hit = world.castRay(ray2, look, true, undefined, undefined, player.collider);
    if (hit && !f.landing) {
      // the closer it is, the harder it pulls up (planes see further ahead, so it is gentle)
      const k = 1 - hit.timeOfImpact / look;
      if (pl) { f.pitch += (0.75 - f.pitch) * Math.min(1, dt * (2 + k * 8)); f.vy = Math.max(f.vy, k * 6); }
      else { f.pitch = Math.max(f.pitch, 0.7); f.vy = Math.max(f.vy, 8); }
    }
    f.pos.x += fx * Math.cos(f.pitch) * f.speed * dt; f.pos.z += fz * Math.cos(f.pitch) * f.speed * dt;
    f.pos.y += (Math.sin(f.pitch) * f.speed + f.vy - (pl ? 0.4 : 1.2)) * dt;
    f.pos.y = Math.min(f.pos.y, 420);
    // stay in the world: turn back at the edges
    if (Math.abs(f.pos.x) > 2400 || Math.abs(f.pos.z) > 2200) f.yaw += Math.sign(Math.sin(Math.atan2(-f.pos.x, -f.pos.z) - f.yaw) || 1) * dt * 1.5;
    const gy = groundBelow(f.pos.x, f.pos.y + 1.4, f.pos.z);
    if (!f.landing && f.pos.y < gy + 2) { f.pos.y = gy + 2; f.pitch = Math.max(f.pitch, 0.05); }
    if (pl) {
      f.g.position.copy(f.pos);
      f.g.rotation.set(-f.pitch, f.yaw, -bankP, 'YXZ');
      // wingtip trails when going fast
      trailT -= dt;
      if (f.speed > st!.cruise + 3 && trailT <= 0) { trailT = 0.05; f.g.updateMatrixWorld(true); for (const sx of [-1, 1]) sparkles.burst(new THREE.Vector3(sx * st!.tip[0], st!.tip[1], st!.tip[2]).applyMatrix4(f.g.matrixWorld), 1, [0xffffff], 0.1, 0.12, 0); }
      pl.prop.rotation.z += dt * (10 + f.speed * 2);
      seatOn(f); return;
    }
    c!.g.position.copy(f.pos);
    c!.bank += (a.moveX * 0.6 - c!.bank) * Math.min(1, dt * 3);
    c!.g.rotation.set(-f.pitch * 0.8, f.yaw, 0, 'YXZ');
    c!.flap = f.flapT > 0 || f.pitch > 0.2 || f.vy > 2 ? 1 : 0.15;
    c!.moveSpeed = f.speed; c!.facing = f.yaw;
    seatOn(f);
  }
  let bankP = 0, trailT = 0, puffT = 0;
  /** how slippery the ground is here, 0 dry .. 1 */
  const slipAt = (x: number, z: number) => weather.slipAt(x, z);
  const road = { slip: 0, level: (x: number, z: number) => { const q = under3(x, 60, z); return q.wet ? q.y : null; }, water: (x: number, z: number) => oceanAt(x, z) || waterAt(x, z) != null };
  /** The child's seat on the bird's back or in the plane's cockpit. */
  function seatOn(f: NonNullable<typeof flight>) {
    if (f.plane) { f.g.updateMatrixWorld(true); const q = f.plane.seat.clone().applyMatrix4(f.g.matrixWorld); player.seat = { x: q.x, y: q.y, z: q.z, facing: f.yaw }; }
    else if (f.heli) { const q = helis.seatAt(f.heli); player.seat = { x: q.x, y: q.y, z: q.z, facing: f.yaw }; }
    else if (f.dragon) { const q = drakes!.seat(f.dragon); player.seat = { x: q.x, y: q.y, z: q.z, facing: f.yaw }; }
    else if (f.ufo) player.seat = { x: f.g.position.x, y: f.g.position.y + 2.35, z: f.g.position.z, facing: f.yaw };
    else player.seat = { x: f.pos.x, y: f.pos.y + f.c!.saddle, z: f.pos.z, facing: f.yaw };
  }
  function land(gy: number) {
    const f = flight!, c = f.c!, wasHome = c.home.clone();
    flight = null; wild.riding = null;
    c.flying = false; c.ridden = false; c.g.position.set(f.pos.x, gy, f.pos.z); c.g.rotation.set(0, f.yaw, 0); c.home.copy(c.g.position); c.happyT = 1.5; c.target = null; c.idleT = 4; c.bank = 0;
    player.seat = null; player.setSolid(true);
    const side = new THREE.Vector3(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).multiplyScalar(3.2).add(c.g.position);
    const q = under3(side.x, gy + 4, side.z); side.y = q.wet ? q.y - 0.5 : q.y + 0.05;
    player.teleport(side.x, side.y, side.z, f.yaw);
    if (q.wet) { // a bird does not stay on the water: it flies home by itself
      fx.splash(side.clone().setY(q.y), q.y, 1.4); hud.title('Splash landing!'); c.home.copy(wasHome); c.flying = true;
      drifters.push({ g: c.g, yaw: f.yaw, v: 20, t: 0, tick: () => { c.flap = 1; }, home: () => { c.flying = false; c.bank = 0; c.g.position.copy(c.home).setY(heightAt(c.home.x, c.home.z)); c.g.rotation.set(0, c.facing, 0); c.target = null; c.idleT = 3; } });
    } else hud.title('Nice landing!');
  }
  // ---------- helicopters ----------
  /** the ground, a roof or a deck under a point, and whether it is open water */
  const under3 = (x: number, y: number, z: number) => { const g = groundBelow(x, y, z), lake = wildWater(x, z); if (lake != null && g < lake - 0.4) return { y: lake, wet: true }; const wet = oceanAt(x, z) && g < OCEAN_Y + 0.2 || !!waterAt(x, z) && g < 0; return { y: wet ? Math.max(g, OCEAN_Y) : g, wet }; };
  const heliEnv = { below: under3, ahead: (from: THREE.Vector3, dir: THREE.Vector3, len: number) => { ray2.origin = { x: from.x, y: from.y, z: from.z }; ray2.dir = { x: dir.x, y: dir.y, z: dir.z }; const h = world.castRay(ray2, len, true, undefined, undefined, player.collider); return h ? h.timeOfImpact : null; } };
  /** moving things a helicopter can stand on */
  const decks: { deck: Deck; on: (p: THREE.Vector3) => boolean }[] = [{ deck: ocean.mega, on: (p) => p.y > OCEAN_Y + 2.4 && ocean.mega.near(p) }];
  helis.onFly = (h) => {
    if (busy || mounted || flight) return;
    const seat = helis.seatAt(h);
    play({ begin: () => player.hopTo(new THREE.Vector3(seat.x, seat.y - 0.7, seat.z), 0.6, 1.1), tick: () => !player.script },
      doIt(() => { player.setSolid(false); helis.takeOff(h); flight = { c: null, plane: null, heli: h, g: h.g, pos: h.g.position.clone(), yaw: h.g.rotation.y, pitch: 0, speed: 0, vy: 3, flapT: 0, landing: false, ground: false }; hud.title(`${h.name} is ready!`); }));
  };
  function heliStep(dt: number, a: Actions) {
    const f = flight!, h = f.heli!;
    if (!helis.fly(h, f, dt, a, heliEnv)) { seatOn(f); return; }
    flight = null; helis.land(h, decks.find((d) => d.on(h.g.position))?.deck ?? null);
    player.seat = null; player.setSolid(true); cam.kick(0.06, 0.25);
    const side = new THREE.Vector3(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).multiplyScalar(2.9).add(f.pos); side.y = h.wet ? OCEAN_Y - 0.5 : groundBelow(side.x, f.pos.y + 2.5, side.z) + 0.05; if (h.wet) fx.splash(f.pos.clone().setY(OCEAN_Y), OCEAN_Y, 1.2);
    play({ begin: () => player.hopTo(side, 0.55, 1.2), tick: () => !player.script }); hud.title(h.wet ? 'Splash landing!' : 'Perfect landing!');
  }

  // ---------- dragons ----------
  const rideDragon = (d: Drake) => {
    if (busy || mounted || flight) return;
    const seat = drakes!.seat(d);
    play({ begin: () => player.hopTo(new THREE.Vector3(seat.x, seat.y - 0.5, seat.z), 0.7, 1.6), tick: () => !player.script },
      doIt(() => { player.setSolid(false); drakes!.takeOff(d); flight = { c: null, plane: null, dragon: d, g: d.d.g, pos: d.pos.clone(), yaw: d.yaw, pitch: 0.3, speed: 6, vy: 12, flapT: 1.4, landing: false, ground: false }; }));
  };
  function dragonStep(dt: number, a: Actions) {
    const f = flight!, d = f.dragon!;
    const gliding = swooping(dt, a), s = f.swoop;
    const down = gliding ? drakes!.glide(d, f, s!.bank, s!.t / s!.T) : drakes!.fly(d, f, dt, a, heliEnv); if (!down) { seatOn(f); return; }
    flight = null; player.seat = null; player.setSolid(true); cam.kick(0.07, 0.25); fx.dust(f.pos, 1);
    const side = new THREE.Vector3(Math.cos(f.yaw), 0, -Math.sin(f.yaw)).multiplyScalar(2.6 * d.d.look.size + 0.6).add(f.pos); { const q = under3(side.x, f.pos.y + 3, side.z); side.y = q.wet ? q.y - 0.5 : q.y + 0.05; if (q.wet) { fx.splash(f.pos.clone(), q.y, 1.6); hud.title('Splash landing!'); } } f.swoop = null;
    play({ begin: () => player.hopTo(side, 0.6, 1.4), tick: () => !player.script });
  }

  // ---------- jumping out with a parachute ----------
  /** what the child jumped out of flies on by itself, and later it is back in its own place */
  interface Drifter { g: THREE.Object3D; yaw: number; v: number; t: number; tick?: (dt: number) => void; home: () => void }
  const drifters: Drifter[] = [];
  function jumpOut() {
    if (busy || player.sky || (!flight && !jetRide)) return;
    const f = flight, from = f ? f.pos.clone() : airport.view().p.clone(), g = under3(from.x, from.y - 0.5, from.z);
    if (f?.ground || from.y - g.y < 24) { learnUi.toast('☁️ Too low to jump! Fly higher first.', 2.4); return; }
    const yaw = f ? f.yaw : airport.view().h, v = f ? f.speed : airport.view().v, fw = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    if (f) {
      const back = { g: f.g, yaw, v: Math.max(18, Math.min(45, v)), t: 0 };
      if (f.plane) { const pl = f.plane; fire(pl, false); drifters.push({ ...back, tick: (dt) => { pl.prop.rotation.z += dt * 60; }, home: () => sendHome(pl) }); }
      else if (f.heli) { const h = f.heli; drifters.push({ ...back, home: () => helis.goHome(h) }); }
      else if (f.ufo) { extras.beamUp(1, false, 1); drifters.push({ ...back, home: () => extras.park(UFO_SPOT) }); }
      else { const c = f.c!; c.ridden = false; wild.riding = null; drifters.push({ ...back, tick: () => { c.flap = 1; }, home: () => { c.flying = false; c.bank = 0; c.g.position.copy(c.home).setY(heightAt(c.home.x, c.home.z)); c.g.rotation.set(0, c.facing, 0); c.target = null; c.idleT = 3; } }); }
      flight = null;
    } else jetRide = false;
    player.seat = null; player.setSolid(true);
    const out = from.clone().addScaledVector(new THREE.Vector3(-fw.z, 0, fw.x), f?.plane && f.plane.stats.wide > 1.2 || !f ? 6 : 3).add(new THREE.Vector3(0, -2.2, 0)); player.teleport(out.x, out.y, out.z, yaw);
    player.vel.set(fw.x * Math.min(v, 32), 3, fw.z * Math.min(v, 32)); player.sky = { open: false, t: 0, openT: 0, bank: 0, h: 99 };
    hud.title('Geronimoooo!'); speak('Geronimoooo!', monsterVoice(71, 0.6)); if (from.y - g.y > 90) cam.pitch = 0.75;
  }
  player.onCaught = () => { const p = player.position; cam.snap(p, player.facing + Math.PI); fx.dust(p, 0.8); sparkles.burst(p.clone().add(new THREE.Vector3(0, 0.8, 0)), 30, undefined, 3, 0.12, -1); };
  player.onSky = (w) => {
    if (w === 'open') { cam.kick(0.12, 0.35); hud.title('POOF!'); sparkles.burst(player.position.add(new THREE.Vector3(0, 5, 0)), 40, undefined, 5, 0.14, 0); cam.pitch = 0.42; return; }
    cam.pitch = 0.36; if (w === 'splash') { fx.splash(player.position, OCEAN_Y, 1.3); hud.title('Splashdown!'); } else { fx.dust(player.position, 0.8); hud.title('Soft landing!'); crowd.startle(player.position, 9); }
  };
  function drift(dt: number) {
    for (let i = drifters.length - 1; i >= 0; i--) {
      const d = drifters[i], p = d.g.position; d.t += dt; p.x += Math.sin(d.yaw) * d.v * dt; p.z += Math.cos(d.yaw) * d.v * dt; p.y = Math.min(430, Math.max(p.y + 5 * dt, heightAt(p.x, p.z) + 25)); d.g.rotation.set(-0.12 * Math.min(1, d.t), d.yaw, 0, 'YXZ'); d.tick?.(dt);
      if (d.t > 20 || (d.t > 6 && p.distanceTo(camera.position) > 480)) { drifters.splice(i, 1); d.home(); }
    }
  }
  // tricks on wheels: the names come up when the child lands
  player.onTricks = (names) => { if (names.length < 2 && !/flip|grind|spin|grab|jump|slide/i.test(names[0]) || names.length === 1 && (names[0] === 'Kickflip' || names[0] === 'Jump spin')) return; hud.title(names.length > 3 ? `COMBO x${names.length}! ${names.slice(-2).join(' + ')}` : names.join(' + ') + '!'); const p = player.position.add(new THREE.Vector3(0, 0.6, 0)); sparkles.burst(p, 12 + names.length * 12, undefined, 2.5 + names.length, 0.11, 1); if (names.length > 3) sparkles.burst(p, 40, [0xffd23f, 0xffffff], 7, 0.14, 2); };

  const petUsable: Usable = { p: new THREE.Vector3(), reach: 2.6, verb: () => `Ride ${pet?.name}`, use: () => ridePet() };
  const offAnimal: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get off', use: () => getOffAnimal() };
  const landUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Land', use: () => { if (flight) flight.landing = true; else if (drive?.flying) drive.landing = true; } };
  const planeOut: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get out', use: () => { const f = flight; if (f?.plane && f.ground && Math.abs(f.speed) > 1) f.landing = f.out = true; else getOutOfPlane(); } }; // still rolling: it brakes first
  const flyUsable: Usable = { p: new THREE.Vector3(), reach: 4.5, verb: () => 'Fly', use: () => {} };

  // ---------- the airport: the Monster Air sightseeing jet ----------
  let jetRide = false;
  const boardUsable: Usable = { p: new THREE.Vector3(), reach: 2.6, verb: () => 'Board the plane', name: 'Monster Air', use: () => boardJet() };
  const jetOff: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get off', name: 'Monster Air', use: () => leaveJet() };
  const jetDown: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Land', name: 'Monster Air', use: () => airport.landNow() };
  const stairsAt = (v: THREE.Vector3) => () => v.clone();
  function boardJet() {
    if (busy || !airport.parked || jetRide) return;
    const S = airport.stairs;
    play(walk(S.bottom.x, S.bottom.z, 3.2), grab(), glide(stairsAt(S.top), 2.2), glide(stairsAt(S.inside), 2.0),
      doIt(() => { player.carry = null; onTrain = false; jetRide = true; const sw = airport.seatWorld(); player.seat = { x: sw.p.x, y: sw.p.y, z: sw.p.z, facing: sw.facing }; hud.title('Welcome aboard Monster Air!'); }),
      wait(1.5), doIt(() => airport.depart()));
  }
  function leaveJet() {
    if (busy || !jetRide || !airport.parked) return;
    const S = airport.stairs;
    play(doIt(() => { jetRide = false; player.seat = null; player.carry = { x: S.inside.x, y: S.inside.y, z: S.inside.z, facing: -Math.PI / 2 }; onTrain = true; }),
      glide(stairsAt(S.top), 2.0), glide(stairsAt(S.bottom), 2.2), release(stairsAt(S.bottom)));
  }
  airport.onArrive = () => { if (jetRide) hud.title('Welcome back!'); };

  // ---------- the beach: swimming, diving and the little boat ----------
  let boat = false;
  const boatUsable: Usable = { p: new THREE.Vector3(), reach: 60, verb: () => 'Drive the boat', use: () => {} };
  /** every boat there is: jet skis, little boats, yachts */
  const allBoats = () => [...ocean.skis, ...ocean.littles, ...ocean.bigs, ...(travel.ferry.v === 0 || travel.ferryBoat.mine ? [travel.ferryBoat] : [])] as Boat[];
  /** how far from the hull the child stood when they last got off: from there they can get on again */
  let leftFar = 0;
  /** the ferry: big, but nobody walks about on it */
  const onFerry = () => boat && ocean.boat === travel.ferryBoat;
  /** The boat the child could drive from here: standing on it, on a pier or a beach beside it, or swimming next to it. */
  function boatNear(p: THREE.Vector3): { u: Usable; d: number } | null {
    if (p.z < SEA.z0 - 20 || p.y > OCEAN_Y + 14) return null; let hit: Boat | null = null, bd = 1e9;
    for (const b of allBoats()) {
      if (Math.abs(b.pos.x - p.x) > 90 || Math.abs(b.pos.z - p.z) > 90) continue; const y = ocean.bigs.find((q) => q === b) ?? null, big = b.half > 2, g = hullGap(b, p.x, p.z), reach = Math.max(big ? 6.5 : 4.2, b === ocean.boat ? leftFar + 3 : 0, nearIsle(p) ? (big ? 20 : 12) : 0);
      if (g > reach || (!big && p.y > OCEAN_Y + 4.5) || (y && g > 0 && p.y > OCEAN_Y + 6)) continue;
      const d = y && g === 0 && p.y > OCEAN_Y + 1 ? (y.helm().distanceTo(p) < 2.4 ? 0.8 : 2.8) : g + (y ? 2.2 : 1); if (d < bd) { bd = d; hit = b; }
    }
    if (!hit) return null; const b = hit, big = ocean.bigs.some((q) => q === b), aboard = big && hullGap(b, p.x, p.z) === 0 && p.y > OCEAN_Y + 1, name = big ? (b as (typeof ocean.bigs)[number]).title : b.called ?? 'jet ski';
    boatUsable.p.copy(b.half > 2 ? p : b.pos).add(new THREE.Vector3(0, big ? 2.7 : 2.4, 0)); boatUsable.quiet = aboard && bd > 1 && Math.hypot(player.vel.x, player.vel.z) > 1; boatUsable.verb = () => (b.called || big ? `Drive the ${name}` : 'Ride the jet ski'); boatUsable.use = () => getInBoat(b); return { u: boatUsable, d: bd };
  }
  const boatOut: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get out', name: 'boat', use: () => getOutOfBoat() };
  const diveUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Dive', name: 'swim under the sea', use: () => { player.diving = true; } };
  const climbUsable: Usable = { p: new THREE.Vector3(), reach: 2.6, verb: () => 'Climb up', name: 'dock', use: () => {} };
  /** the boat being driven, if it is one you walk about on */
  const bigBoat = () => ocean.bigs.find((q) => q === ocean.boat);
  const boatBlocked = (from: THREE.Vector3, dir: THREE.Vector3, len: number) => { ray.origin = { x: from.x, y: from.y, z: from.z }; ray.dir = { x: dir.x, y: dir.y, z: dir.z }; return !!world.castRay(ray, len, true, undefined, undefined, player.collider, undefined, (c) => !bigBoat()?.handles.has(c.handle)); };
  /** lying in the sun, sitting in the hot tub, on a sofa out in the open: E gets up again */
  let rest: { back: THREE.Vector3; name: string } | null = null;
  const restUp: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get up', use: () => { if (!rest || busy) return; const b = rest.back; rest = null; player.seat = null; player.hopTo(b, 0.45, 0.5); } };
  function sitAt(p: THREE.Vector3, facing: number, name: string, camYaw?: number) {
    if (busy || rest || player.seat) return;
    const back = player.position.clone().add(new THREE.Vector3(0, 0.03, 0));
    play({ begin: () => player.hopTo(p.clone().add(new THREE.Vector3(0, -0.5, 0)), 0.45, 0.6), tick: () => !player.script }, doIt(() => { rest = { back, name }; player.seat = { x: p.x, y: p.y, z: p.z, facing }; if (camYaw != null) cam.yaw = camYaw; }));
  }
  // the fish who want to be friends (see seaFriends.ts)
  const sea: SeaFriends = new SeaFriends(scene, { ui: learnUi, sp: sparkles, fx, player, learner: () => learner, pay: (n) => { learner?.addCoins(n); coinsShown(); }, floor: seaFloor, top: OCEAN_Y, pad: () => input.usingPad, card: (h) => tales?.stage.note(h) });
  ocean.reef.onPearl = (n) => { if (!learner) return; learner.addCoins(n); coinsShown(); learnUi.toast(`A pearl! +${n} coins`, 2.2); };
  const turtleOff: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get off', use: () => { ocean.reef.riding = false; } };
  for (const y of ocean.bigs) y.hooks = {
    sit: sitAt,
    slide: (curve) => {
      if (busy) return;
      let t = 0; const L = curve.getLength();
      play(doIt(() => player.setSolid(false)), { begin: () => { const a = curve.getPointAt(0); player.hopTo(a, 0.4, 0.5); }, tick: () => !player.script },
        { begin: () => { speak('Wheeeeee!', monsterVoice(71, 0.5)); }, tick: (dt) => { t = Math.min(1, t + (dt * (3 + t * 9)) / L); const p = curve.getPointAt(t), d = curve.getTangentAt(Math.min(0.999, t)); player.seat = { x: p.x, y: p.y + 0.12, z: p.z, facing: Math.atan2(d.x, d.z) }; return t >= 1; } },
        doIt(() => { const p = curve.getPointAt(1), d = curve.getTangentAt(1); player.seat = null; player.setSolid(true); player.teleport(p.x + d.x * 1.5, OCEAN_Y - 1.4, p.z + d.z * 1.5, Math.atan2(d.x, d.z)); fx.splash(new THREE.Vector3(p.x + d.x, OCEAN_Y, p.z + d.z), OCEAN_Y, 1.3); cam.kick(0.1, 0.3); }));
    },
  };
  ocean.mega.onLook = () => { if (canLook()) binoc.open(ocean.mega.yaw + Math.PI); };
  ocean.mega.onDrink = () => { player.act = { emo: 'laugh', hop: 0.12 }; setTimeout(() => { player.act = null; }, 1600); sparkles.burst(player.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 26, [0x9be15d, 0xff5ca8, 0xffe14d], 2.2, 0.1, 0.8); };
  /** a place on the sand to hop to: nothing standing there */
  const clearSand = (q: THREE.Vector3) => { downRay.origin = { x: q.x, y: q.y + 7, z: q.z }; const h = world.castRay(downRay, 9, true, undefined, undefined, player.collider); return !h || h.timeOfImpact > 6.2; };
  /** Where the child would step off right now (looked up a few times a second). */
  let ashore: ReturnType<typeof landing> = null, ashoreT = 0;
  const lookAshore = () => { const b = ocean.boat; ashoreT = 0.25; ashore = landing(b, ocean.waters(boatBlocked), b.half > 2 ? 15 : b.len < 2 ? 7 : 9, clearSand); };
  function getInBoat(b = ocean.small as Boat, far = Math.hypot(b.pos.x - player.position.x, b.pos.z - player.position.z)) {
    if (busy || boat) return;
    ocean.boat = b; const y0 = ocean.bigs.find((q) => q === b); if (y0) y0.mooring = false; rides.stop();
    if (!b.pilot) ocean.takeWheel(boatBlocked); ashore = null; ashoreT = 0.6;
    player.diving = false; boat = true; ocean.boat.driven = true;
    const sp = ocean.driveBoat(0, { moveX: 0, moveY: 0, turbo: false }, () => false);
    player.hopTo(new THREE.Vector3(sp.x, sp.y - 0.82, sp.z), 0.6 + far * 0.025, 1.2 + far * 0.11);
    player.seat = { x: sp.x, y: sp.y, z: sp.z, facing: ocean.boat.yaw };
  }
  function getOutOfBoat() {
    if (!boat) return;
    const b = ocean.boat, nd = ocean.nearDeck(b.pos), deepNow = !!subNow() && b.pos.y < OCEAN_Y - 1.6;
    if (deepNow) { // under the waves: out you swim, where a diver can go
      const f = seaFloor(b.pos.x, b.pos.z) ?? 0; if (f < -23 || b.pos.y < -22) { learnUi.toast('🤿 Too deep to swim here! Stay in the submarine.', 2.6); return; }
      boat = false; b.driven = false; b.speed = 0; player.seat = null; const sx = b.pos.x + Math.cos(b.yaw) * 2.8, sz = b.pos.z - Math.sin(b.yaw) * 2.8; player.teleport(sx, Math.max((seaFloor(sx, sz) ?? f) + 1.2, b.pos.y - 0.6), sz, b.yaw); player.diving = true; sparkles.burst(new THREE.Vector3(sx, b.pos.y, sz), 24, [0xffffff, 0xbff8ff], 2.4, 0.16, 1.4); return;
    }
    if (!b.pilot && Math.abs(b.speed) > 7) { b.anchor = true; return; } // it comes to a stop first, see the loop
    for (const f of b.flames) f.visible = false; b.anchor = false; b.cast = undefined;
    const y = bigBoat(); if (!b.pilot) lookAshore();
    if (!b.pilot && ashore && !busy) {
      const to = ashore.p, d = Math.hypot(to.x - player.position.x, to.z - player.position.z), up = Math.max(0, player.position.y - to.y); leftFar = ashore.d; boat = false; b.driven = false; b.speed = 0; if (y) { y.moor(); y.place(); } player.seat = null;
      const face = Math.atan2(to.x - player.position.x, to.z - player.position.z); player.teleport(player.position.x, player.position.y + 0.1, player.position.z, face); player.hopTo(to, 0.55 + d * 0.025 + up * 0.03, 1.2 + d * 0.06); return;
    }
    leftFar = 0; if (y) { boat = false; y.driven = false; y.speed = 0; y.mooring = false; y.place(); player.seat = null; const h = y.helm(); player.teleport(h.x, h.y, h.z, b.yaw); return; }
    boat = false; b.driven = false; b.speed = 0; player.seat = null;
    if (nd.d < 4.5) player.teleport(nd.p.x, nd.p.y + 0.05, nd.p.z, b.yaw);
    else if (nearIsle(b.pos) && shoreFrom(b.pos.x, b.pos.z)) stepAshore(b.pos);
    else { const out = Math.max(2.6, b.half + 1.4), sx = b.pos.x + Math.cos(b.yaw) * out, sz = b.pos.z - Math.sin(b.yaw) * out; player.teleport(sx, OCEAN_Y - 1.1, sz, b.yaw); fx.splash(new THREE.Vector3(sx, OCEAN_Y, sz), OCEAN_Y, 0.9); }
  }

  // ---------- the jet ski from the backpack ----------
  /** Free, deep enough water for a jet ski here: nothing over it (a pier, a boat), nothing close round it. */
  const skiFits = (x: number, z: number, yaw: number) => {
    for (const o of [-1.8, 0, 1.8]) { const f = seaFloor(x + Math.sin(yaw) * o, z + Math.cos(yaw) * o); if (f == null || f > OCEAN_Y - 0.75) return false; }
    downRay.origin = { x, y: OCEAN_Y + 14, z }; if (world.castRay(downRay, 14.4, true, undefined, undefined, player.collider)) return false;
    const at = new THREE.Vector3(x, OCEAN_Y + 0.5, z), way = new THREE.Vector3(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; if (boatBlocked(at, way.set(Math.sin(a), 0, Math.cos(a)), 2)) return false; }
    return true;
  };
  /** It pops up on the water where the child swims, or next to a pier, a deck or a beach the child stands on. */
  rides.onJetSki = () => {
    const p = player.position, f = player.facing; if (busy || boat || room || seaside?.held || ocean.reef.riding || sea.riding) return;
    if (p.y < OCEAN_Y + 9) for (const r of player.swimming ? [0, 2.5, 4, 6, 9, 12] : [3, 4.5, 6, 8, 10, 12.5, 15, 19, 24, 30, 37, 45, 53, 61, 69, 77]) for (let i = 0; i < (r ? 12 : 1); i++) {
      const a = f + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (!oceanAt(x, z)) continue;
      const yaw = [a, f, a + Math.PI / 2, a - Math.PI / 2].find((q) => skiFits(x, z, q)); if (yaw == null) continue;
      rides.stop(); const s = ocean.mine; s.pos.set(x, OCEAN_Y, z); s.yaw = yaw; s.speed = 0; s.g.visible = true; fx.splash(new THREE.Vector3(x, OCEAN_Y, z), OCEAN_Y, 1.3); sparkles.burst(new THREE.Vector3(x, OCEAN_Y + 0.8, z), 40, [0xffc928, 0xff5ca8, 0xffffff], 4, 0.13, -2); getInBoat(s, r); return;
    }
    learnUi.toast('🌊 The jet ski needs the sea! Go to the beach or the dock and take it out there.', 4.5);
  };
  /** the child got off: back into the backpack it goes */
  const packSki = () => { const s = ocean.mine; if (!s.g.visible || (boat && ocean.boat === s)) return; s.g.visible = false; sparkles.burst(new THREE.Vector3(s.pos.x, OCEAN_Y + 0.8, s.pos.z), 30, [0xffc928, 0xff5ca8, 0xffffff], 3, 0.12, -1); };

  // ---------- the submarines, and the way down to the bubble city ----------
  const fleet = new Fleet(scene, RAPIER, world, { floor: seaFloor, top: OCEAN_Y, sp: sparkles, fx });
  const subUsable: Usable = { p: new THREE.Vector3(), reach: 6, verb: () => 'Drive the submarine', use: () => { if (fleet.pick) getInBoat(fleet.pick); } };
  // ---------- fishing: from the piers, the yachts' decks, or a boat that stands still ----------
  const fishing = new Fishing(scene, { ui: learnUi, sp: sparkles, fx, player, learner: () => learner, onCoins: coinsShown, title: (t) => hud.title(t), floor: seaFloor, top: OCEAN_Y, camera: cam.camera, env: () => ({ night: city.S.skyK?.night ?? 0, rain: weather.snowy ? 0 : weather.rain, snow: weather.snowy ? weather.rain : 0 }) });
  fishing.addSpot(36.5, 0.55, 565.3, 0); fishing.addSpot(43.5, 0.55, 565.3, 0); fishing.addSpot(48.9, 0.55, 565.3, 0); fishing.addSpot(PIER.x - PIER.half + 0.7, PIER.y, PIER.z1 - 9, -Math.PI / 2, false); fishing.addSpot(SUB_PIER.x, SUB_PIER.y, SUB_PIER.z1 - 0.8, 0, false);
  for (const [y, x, h, z] of [[ocean.yacht, -1.5, 2.05, -10], [ocean.mid, -1.5, 2.05, -10], [ocean.mega, -2.4, 0.6, -35.4]] as const) fishing.spots.push({ p: new THREE.Vector3(), yaw: 0, now: () => (y.driven ? null : { p: new THREE.Vector3(x, h, z).applyMatrix4(y.g.matrixWorld), yaw: y.yaw + Math.PI }) });
  const market = new FishMarket(scene, { RAPIER, world, ui: learnUi, sp: sparkles, player, learner: () => learner, onCoins: coinsShown }, [[48.2, 0.55, 552.5, -Math.PI / 2], [48.4, heightAt(48.4, 399), 399, -Math.PI / 2]]);
  const fishFromBoat = () => { const b = ocean.boat; if (Math.abs(b.speed) > 4) { learnUi.toast('🎣 Stop the boat first, then you can fish!', 2.4); return; } b.speed = 0; fishing.startBoat(player.position, b.yaw, ocean.nearDeck(b.pos).d < 25); };
  /** the submarine being driven in the open sea */
  const subNow = () => (boat && (ocean.boat as SubBoat).sub ? (ocean.boat as SubBoat) : null);
  type Deep = Room & { arrive(): void; pad(a: Actions): void; inSub(): boolean; sub: { pos: THREE.Vector3 }; noPets(): boolean; how(): string | null };
  const deepRoom = () => (room && 'inSub' in room ? (room as Deep) : null);
  const swapPets = (to: THREE.Scene) => { for (const q of [pet, pet2, pet3]) q?.moveTo(to); sparkles.moveTo(to); to.add(player.mesh); };
  /** down through the hole: the screen goes black and the deep takes over */
  fleet.onDeep = (s) => {
    if (busy || room || !boat) return; const b = ocean.boat as SubBoat;
    play(fade(true), doIt(() => {
      boat = false; b.driven = false; b.speed = 0; player.seat = null; cam.manualT = 99;
      const deep = buildDeep(RAPIER, world, scene.environment as THREE.Texture, hallTools, { sub: s.id, home: () => upFromDeep(b) }) as Deep;
      room = deep; roomDoor = { door: [HOLE.x, HOLE.z], nx: 0, nz: -1, y: OCEAN_Y }; swapPets(deep.scene); deep.arrive(); cam.setIndoor(false); player.home.set(ROOM_ORIGIN.x, ROOM_ORIGIN.y + 6, ROOM_ORIGIN.z + 70); city.show(deep.scene);
    }), fade(false));
  };
  /** and up again: the same submarine comes out of the hole */
  function upFromDeep(b: SubBoat) {
    play(fade(true), doIt(() => {
      room!.dispose(); room = null; player.seat = null; swapPets(scene); city.show(null); cam.setIndoor(false); player.home.set(0, 3, 16); fleet.surface(b.sub);
      ocean.boat = b; boat = true; b.driven = true; player.diving = false; const q = b.pilot!(0, { moveX: 0, moveY: 0, turbo: false }, () => false); player.seat = { x: q.x, y: q.y, z: q.z, facing: b.yaw }; cam.snap(b.pos.clone(), b.yaw + Math.PI);
    }), fade(false));
  }
  /** the hot spring in the caves: out at the top of the mountain, high up into the air, and down with the parachute */
  function outOnTop() {
    play(fade(true), doIt(() => {
      room!.dispose(); room = null; player.carry = null; player.act = null; player.setSolid(true); swapPets(scene); city.show(null); cam.setIndoor(false); player.home.set(0, 3, 16);
      const y = caveMouth!.vent.y + 6; player.teleport(VENT.x, y, VENT.z, 0.35); player.vel.set(6, 62, 13); player.sky = { open: false, t: 0, openT: 0, bank: 0, h: 99 }; cam.snap(new THREE.Vector3(VENT.x, y, VENT.z), 0.35 + Math.PI); cam.pitch = 0.5; caveMouth!.whoosh(); hud.title('WHOOOOSH!');
    }), fade(false));
  }
  // ---------- the secret island: only a boat or a plane gets there ----------
  const nearIsle = (p: THREE.Vector3, r = ISLE.reach) => !isle.gone && Math.hypot(p.x - ISLE.x, p.z - ISLE.z) < r;
  /** from the boat to the island's little dock if it is close, else onto the beach */
  function stepAshore(p: THREE.Vector3) {
    const d = island.dock, onDock = Math.abs(p.x - d.x) < 9 && p.z > d.z0 - 8, s = shoreFrom(p.x, p.z)!, to = onDock ? new THREE.Vector3(d.x, d.y + 0.05, Math.max(d.z0 + 1, Math.min(d.z1, p.z))) : new THREE.Vector3(s.x, s.y + 0.1, s.z);
    player.teleport(p.x, OCEAN_Y + 0.8, p.z, Math.atan2(to.x - p.x, to.z - p.z)); play({ begin: () => player.hopTo(to, 0.7, 1.6), tick: () => !player.script });
  }
  const KEEP = 285; let islandD = 1e9, windT = 0;
  /** jetpacks, birds, the UFO, flying cars and swimmers are blown back at a ring round the island */
  function onlyByBoat() {
    windT -= 1 / 60; const p = drive ? drive.position : flight ? flight.pos : player.position, d = isle.gone ? 1e9 : Math.hypot(p.x - ISLE.x, p.z - ISLE.z), was = islandD; islandD = d;
    if (d >= KEEP || was < KEEP || was - d > 40 || room || boat || jetRide || flight?.plane || player.sky || express?.held || seaside?.S.hold) return;
    const ux = (p.x - ISLE.x) / d, uz = (p.z - ISLE.z) / d, R = KEEP + 3; islandD = R;
    if (flight) { flight.pos.x = ISLE.x + ux * R; flight.pos.z = ISLE.z + uz * R; flight.yaw = Math.atan2(ux, uz); }
    else if (drive) drive.blow(ISLE.x + ux * R, ISLE.z + uz * R, Math.atan2(ux, uz));
    else { player.teleport(ISLE.x + ux * R, p.y, ISLE.z + uz * R, Math.atan2(ux, uz)); player.knock(ux * 9, uz * 9); }
    if (windT <= 0) { windT = 3; learnUi.toast('💨 Too windy! Take a boat or a plane.', 3.5); }
  }

  // ---------- Boo the helper ghost: ideas for what to do next ----------
  const ghost = new Ghost(scene, sparkles); ghost.words = padWords; ghost.line = (s) => learnUi.toast(`👻 ${s}`, 4);
  let missionTurn = 0;
  /** the train stop right by a place on the map */
  const stopNear = (p: THREE.Vector3) => { let b: typeof train.stations[0] | null = null, bd = 240; for (const t of train.stations) { const d = Math.hypot(t.lift.x - p.x, t.lift.z - p.z); if (d < bd) { bd = d; b = t; } } return b; };
  function ghostIdeas(): Idea[] {
    const p = player.position, out: Idea[] = [];
    const job = lots!.jobs.hint(); if (job) { out.push({ text: job.text, how: job.how, at: () => job.at, again: true }); return out; }
    if (tales?.stage.on) { const g = tales.stage.idea(); if (g) out.push({ ...g, again: true }); return out; }
    // the mission comes first; while it only waits, every other idea is about something else
    const mi: (Idea & { waits?: boolean }) | null = mission?.idea() ?? mission2?.idea() ?? saga?.idea() ?? null; if (mi && (!mi.waits || missionTurn++ % 2 === 0)) { out.push({ ...mi, how: mi.how || 'Press N and off we go!', again: true }); return out; }
    const near = <T,>(list: T[], at: (x: T) => THREE.Vector3) => { let b: T | null = null, bd = Infinity; for (const x of list) { const q = at(x), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = x; } } return b; };
    const st = near(train.stations, (s) => s.lift);
    if (st) out.push({ text: 'Let\'s take the sky train out to the jungle and the mountains!', how: 'Go up the glass lift with E, get on, and ride all the way out west.', at: () => st.lift });
    out.push({ text: 'Let\'s go to the beach! You can swim and drive a boat!', how: 'Walk south past the park to the sand. Walk into the sea to swim, press E to dive, and E by the boat at the end of the dock to drive it.', at: () => ocean.dockBase });
    out.push({ text: 'There is a GIANT golden yacht at the golden marina! It has a pool, a cinema and a helicopter!', how: 'Walk down the red carpet and up the steps. The wheel is at the very top: press E to drive it anywhere.', at: () => new THREE.Vector3(PIER.x, 0, PIER.z0) });
    out.push({ text: 'Let\'s go to the airport and fly a plane!', how: 'Go east out of the city. Press E by a little plane to fly it, or by the stairs to ride the big jet.', at: () => airport.terminal.clone().add(new THREE.Vector3(14, 0, 0)) });
    const c = wild.nearest(p, 150);
    if (c) out.push({ text: `Look, a ${c.name}! Let's say hi!`, how: c.flyer ? 'Press E to pet it, then E again to climb on and FLY!' : c.rideable ? 'Press E to pet it, then E again to ride it!' : 'Walk up and press E to pet it.', at: () => c.g.position });
    if (st) out.push({ text: 'Want to ride the sky train? Follow me!', how: 'At the glass lift, press E to go up. When the train comes, press E to get on.', at: () => st.lift });
    out.push({ text: 'Let\'s get something cool to wear at the market!', how: 'Walk up to the stall and press E to shop with your coins.', at: () => new THREE.Vector3(-13, 0, -5) });
    if (learner) {
      const w = near(crowd.all.filter((x) => Math.hypot(x.pos.x - p.x, x.pos.z - p.z) > 4), (x) => x.pos);
      if (w) { const k = gameOf(w); out.push({ text: `${w.name} wants to play ${GAME_VERB[k]}!`, how: 'Walk up close and press E to play.', at: () => w.pos }); }
    }
    { const n = tales?.near(p, 260); if (n) out.unshift({ text: `${n.a.name} has a yellow star and needs help!`, how: 'Go to the monster with the star over the head and press E. You can win a trophy!', at: () => n.a.at }); }
    if (!fests.on) out.unshift({ text: `${year.now.hello} ${SCENES[fests.now].host.name} needs help on the square!`, how: `Go to the big holiday stage by the fountain and press E. You can win a holiday hat!`, at: () => CENTRE });
    out.push({ text: 'Do you want to see the snow? Or the pumpkins? You can turn the whole YEAR!', how: 'Go to the big round wheel by the fountain and press E. Every turn is one month!', at: () => new THREE.Vector3(WHEEL.x, 0, WHEEL.z) });
    if (trouble.cur && !trouble.busy && trouble.cur.state !== 'good') { const tc = trouble.cur; out.unshift({ text: 'Uh oh! Somebody needs help!', how: 'Go to the red sign and press E. Then you choose what to do!', at: () => tc.at }); }
    out.push({ text: 'The fire station has a pole you can slide down!', how: 'Go upstairs and press E by the pole. Ring the big bell to help put out a fire!', at: () => lots!.door('fire') });
    out.push({ text: 'Somebody ate all the cookies! The police need a detective!', how: 'Go to the police station and press E by Officer Snuffles.', at: () => lots!.door('police') });
    out.push({ text: 'Dr. Wobble needs help at the hospital!', how: 'Press E by the doctor. You can drive the ambulance!', at: () => lots!.door('hospital') });
    out.push({ text: 'You can change ANY car! Flames, wings, a rubber duck on top!', how: 'Drive a car onto the round plate at Monster Motors and press E.', at: () => lots!.door('shop') });
    out.push({ text: 'Did you see your own garage? It is right across from your home!', how: 'Do jobs at the stations to win a fire truck, a police car and more. They all live there.', at: () => lots!.door('garage') });
    out.push({ text: 'There is a party in the desert! It never stops!', how: 'Take the sky train to Party Desert, or go north out of the city. You can dance, pick the songs, and play in the band!', at: () => desert.gate });
    out.push({ text: 'There is a FUN PARK past the mountains! Roller coasters, bumper cars and a giant wheel!', how: 'Take the sky train to Fun Park. Pick it on the map and the train goes straight there. All the rides are free!', at: () => (p.x < -1300 ? FUN_GATE : st!.lift) });
    out.push({ text: 'There is a GIANT SLIDE that goes round and round a whole skyscraper!', how: 'Press E by the purple elevator to ride up to the very top. Then slide down into the balls!', at: () => sky.door });
    out.push(learner?.p.found?.includes('slide:mega') ? { text: 'The PLAY STORE has dinosaurs you can RIDE! And cars! And a giant playground!', how: 'Look for the tower of giant letter blocks and go in at the red door. You can play with everything!', at: () => doorOf('play') } : { text: 'Did you see the tower of giant blocks? A MEGA SLIDE starts at the very top!', how: 'Go to the PLAY STORE and press E by the purple elevator. Lean to catch the stars!', at: () => tower.out.street });
    out.push({ text: 'Did you know you can walk over the streets, from roof to roof?', how: 'Press E by the bubble next to the fountain square. It floats you up to the sky walk!', at: () => sky.bubble });
    out.push({ text: 'In the Natural History Museum the dinosaur bones can DANCE!', how: 'It is by the square: look for the T. rex in the wall. Press E at things to make them move, and ask the professor for a treasure hunt!', at: () => doorOf('nature') });
    out.push({ text: 'There is a whole world UNDER the city! A stone giant is asleep down there!', how: 'Go to the giant mushroom in the park and press E at its door. Digby the mole shows you around.', at: () => new THREE.Vector3(underGate.b.door[0] + 1.5, 0, underGate.b.door[1]) });
    out.push({ text: 'There is a store where you go in and PLAY! It is called GAME ON!', how: 'Walk up the north street and look for the giant controller. Press E at a machine to play. Upstairs you can bop monsters!', at: () => doorOf('games') });
    out.push(learner?.p.found?.includes('beach:room') ? { text: 'Lots of monsters live on the beach now! One house is upside down. One is made of jelly!', how: 'Walk along the boards by the sea and go in anywhere. Pull the big lever in the upside-down house!', at: () => V(HOUSES.flip, 391) } : { text: 'Look at the beach! A giant OCTOPUS is sitting on a hotel, and its arm is a SLIDE!', how: 'Talk to Inky in the hotel to get a room key. Then ride the elevator up to the roof for the slide!', at: () => V(HOTEL.x, 389) });
    out.push(horses!.pals.length ? { text: horses!.pals.length < 6 ? `${horses!.pals.length} of the 6 monster horses are your friends. Shall we meet the others?` : 'Your horses want to RACE through the forest!', how: horses!.pals.length < 6 ? 'Every horse has its own power. Pickles jumps as high as a house!' : 'Ride through the gate at the back of the ranch and press E. Jump over the logs!', at: () => ranchAt(HORSE_GATE.u + 6, HORSE_GATE.v) } : { text: 'There is a RANCH at the edge of the forest! The horses there are MONSTERS!', how: 'Walk under the giant rocking horse. Say hello to a horse and feed it, then press E to ride it anywhere!', at: () => ranchAt(HORSE_GATE.u + 6, HORSE_GATE.v) });
    out.push(zoo!.found.length < 15 ? { text: zoo!.found.length ? `You know ${zoo!.found.length} of the 15 animals in the zoo! Shall we meet the others?` : 'There is a ZOO! A gorilla as big as a house sits on the gate!', how: 'Walk under King Bo and follow the paw prints. Press E at every animal. You can ride in a kangaroo\'s pouch!', at: () => V(ZOO_GATE.x - 11, ZOO_GATE.z) } : { text: 'Zuzu the zookeeper needs help with lunch!', how: 'Find Zuzu behind the gate of the zoo and press E. Listen to the riddle, then bring the lunch box to the right animal!', at: () => V(ZOO_GATE.x + 20, ZOO_GATE.z + 12) });
    out.push(learner?.p.found?.includes('aqua:whale') ? { text: 'Dash the dolphin is waiting for you! The show starts when you hop on!', how: 'Go to the round pool next to the giant fishbowl and press E. Jump when the ring on the water is green!', at: () => V(SHOW.x, SHOW.z + SHOW.r + 4) } : { text: 'There is a GIANT FISHBOWL at the beach! The goldfish in it is bigger than a bus!', how: 'Walk into the mouth of the friendly shark. Inside you can swim with a whale shark, brush a shark\'s teeth and make your own fish!', at: () => V(BLUB.x, 379) });
    if (!learner?.p.toys?.length) out.push({ text: 'THE TOY BOX is open! It has a ball pit, a train and toys you can play with OUTSIDE!', how: 'Walk up the north street, past the giant hero. Try any toy for free, then buy your favorite one!', at: () => doorOf('toys') });
    if (!learner?.p.playroom?.length) out.push({ text: 'You have a secret PLAYROOM at home! It is empty, so let us go shopping for it!', how: 'Walk up the north street to COZY MONSTER, across from the toy store. Try the rocket bed, it really flies!', at: () => doorOf('cozy') });
    out.push({ text: 'Did you see the silly snack cart? One bite and you are a GIANT!', how: 'Find the cart with the striped umbrella near the fountain. Press E and pick a snack!', at: () => V(SNACK_CARTS[0][0], SNACK_CARTS[0][1]) });
    out.push({ text: 'There is a store for SUPERHEROES! You can try on every suit, and they have real powers!', how: 'Walk up the north street and look for the giant hero. Try a suit, then press the big red button to train!', at: () => doorOf('heroes') });
    out.push({ text: 'A giant worm has a store full of books! And a machine that prints YOUR story!', how: 'Walk south from the square and look for the row of giant books. Press E at a book and it flies into your hands!', at: () => doorOf('books') });
    out.push({ text: 'The Museum of Monster Wonders has a mirror that makes you TINY!', how: 'Look for the rainbow gate with the big eye, east of the square. Press E at everything!', at: () => doorOf('wonders') });
    const tr = extras.nextTreasure(p);
    if (tr && Math.hypot(tr.x - p.x, tr.z - p.z) < 260) out.push({ text: 'Psst! I know where a treasure is hidden!', how: 'Follow the arrow, look for the twinkles, and press E to open it.', at: () => tr });
    out.push(inDrake(p.x, p.z) ? { text: 'I bet Ember would like a hot pepper!', how: 'Dragons become your friends when you feed them. Then press E to ride, and hold F to breathe fire!', at: () => DRAKE_SPOTS.ember } : { text: 'Do you know Puff? He is a DRAGON! He flies to the land in the clouds!', how: 'Press E by the big fluffy dragon next to the fountain square. Dragons there breathe fire, but they are very nice!', at: () => PUFF_TOWN });
    out.push(Math.hypot(p.x - ROBO.x, p.z - ROBO.z) < 200 ? { text: 'The giant robot can lift you up on its hand!', how: 'Walk under the big hand and press E. Then look for golden bolts!', at: () => new THREE.Vector3(RGIANT.x + 7, ROBO.top, RGIANT.z - 5) } : { text: 'There is an island full of ROBOTS! They give you robot suits!', how: 'Go to the plane at the beach pier and press E. One suit flies, one makes you HUGE!', at: () => express!.lines[0].beach });
    out.push(Math.hypot(p.x - LIBR.x, p.z - LIBR.z) < 200 ? { text: 'Ten pages fell out of this giant book! Can you find them?', how: 'They glow and spin. One is on top of the big lamp. You can climb!', at: () => new THREE.Vector3(LIBR.x - 62, LIBR.top + 2, LIBR.z - 42) } : { text: 'There is an island that is a giant BOOK! It has stories for you!', how: 'Go to the red plane at the beach pier and press E. Then pick a story and I will listen too!', at: () => express!.lines[1].beach });
    if (Math.hypot(p.x - GIANT.x, p.z - GIANT.z) < 200) { const g = giantI!, at = (x: number, z: number) => new THREE.Vector3(GIANT.x + x, GIANT.top, GIANT.z + z); if (!g.has('grow')) out.unshift({ text: 'Everybody here is SO big! Shall we get big too?', how: 'Gramma has a muffin that makes you grow. It is by her table: press E!', at: () => at(...MUFFIN) }); else out.unshift(g.has('ship') && g.has('tower') && g.has('sheep') ? { text: 'Boulder Bob rolls rocks as big as a car. Shall we bowl?', how: 'Go to Bob and press E. You can even curve the ball!', at: () => at(37, -14) } : { text: 'The tiny people of Button Town need a giant!', how: 'Get big, then lift their ship off the rocks, put up their clock and bring their sheep home!', at: () => at(BUTTONS.x - 9, BUTTONS.z + 6) }); out.push({ text: 'Somebody should tickle Mossy Moe\'s nose!', how: 'He sleeps on his back. Walk up to his head and press E. Hold on!', at: () => { const n = g.nose; return new THREE.Vector3(n.x + 5, GIANT.top, n.z + 3); } }, { text: 'You can ride on a giant\'s shoulder!', how: 'Skyla is in her garden. Stay small, go to her feet and press E!', at: () => at(-40, 45) }); }
    if (Math.hypot(p.x - BIG.x, p.z - BIG.z) < 190 && p.x > ROPE.x1) out.push(...dinoMore.ideas()); // Thunder Valley
    else if (Math.hypot(p.x - DINO.x, p.z - DINO.z) < 220) { out.unshift(dino!.has('eggs') ? { text: 'Clubber can throw you OVER the volcano!', how: 'Stand on the round rock behind his tail and press E. Splash!', at: () => new THREE.Vector3(DINO.x + 32.8, DINO.top, DINO.z + 61) } : { text: 'The King took Mabel\'s eggs! Shall we sneak in and get them back?', how: 'Walk only while he snores. When the big eye opens, stand still!', at: () => new THREE.Vector3(DINO.x + KING.x, DINO.top, DINO.z + KING.z0 - 8) }); out.push({ text: 'Nana Longneck is the best slide in the world!', how: 'Walk up to her head and press E. She lifts you up, then you slide down her neck!', at: () => new THREE.Vector3(DINO.x - 38, DINO.top, DINO.z - 20) }); }
    else out.push({ text: 'There is an island full of DINOSAURS! One of them is a very grumpy King!', how: 'Go to the plane with the long beak at the beach pier and press E. It flaps its wings!', at: () => express!.lines[3].beach });
    out.push(Math.hypot(p.x - RACE.x, p.z - RACE.z) < 280 ? { text: 'The dragon car breathes FIRE when it goes turbo!', how: 'Walk up to a race car and press E. Drive over the arrows, they make you super fast!', at: () => new THREE.Vector3(RACE.x, RACE.top, RACE.z + PITS.z - 8) } : { text: 'Let\'s RACE! There is an island with a road that goes into SPACE!', how: 'Go to the red racing plane at the beach pier and press E. Win a race and the car is yours!', at: () => express!.lines[2].beach });
    if (p.x > -228 && (learner?.p.bucket?.length ?? 0) > 2) out.push({ text: `You have ${learner!.p.bucket!.length} fish in your bucket. Let us sell them!`, how: 'Pelly at the fish market on the dock pays you coins. Long fish cost more!', at: () => market.stalls[0].p.clone() });
    if (p.x > -228 && fishing.kinds < 29) out.push({ text: fishing.kinds ? 'More funny fish are waiting for you!' : 'Let us catch a FUNNY FISH!', how: 'Go to the end of the dock at the beach. Throw the line near a shadow, and pull when the red ball goes under!', at: () => new THREE.Vector3(36.5, 0.6, 563) });
    if (p.x > -228) out.push({ text: 'Down in the deep sea there is a CITY in a BUBBLE!', how: 'Take a submarine at the beach pier. Follow the lanterns, then dive down into the big hole!', at: () => new THREE.Vector3(SUB_PIER.x, 0.6, SUB_PIER.z0 + 4) });
    out.push({ text: 'There is a giant stone monster in the mountains, and you can walk INTO its mouth!', how: 'Take the train to the Mountains, then follow the arrow. Inside, press E to take a fire stick. The fire is alive!', at: () => new THREE.Vector3(CAVE.x, CAVE.y, CAVE.z + 6) });
    out.push({ text: 'Let\'s go skiing! The flying sleigh takes us right to the top!', how: 'Press E by the red sleigh next to the fountain. Then point downhill and go!', at: () => SLEIGH_TOWN });
    out.push({ text: 'Let\'s play basketball with the monsters!', how: 'Coach Whistle waits at the court in the park. Play two on two, one on one or HORSE!', at: () => new THREE.Vector3(20.6, 0, 119.5) });
    const b = near(buildings, (x: any) => new THREE.Vector3(x.door[0], 0, x.door[1]));
    if (b) out.push({ text: `Let's peek inside ${b.name}!`, how: 'Go to the door and press E to go in.', at: () => new THREE.Vector3(b.door[0] + b.nx, 0, b.door[1] + b.nz) });
    if (weather.snow > 0.4 || player.onSnow) out.push({ text: 'Snow! Let\'s have a snowball fight!', how: 'Stand still and press E to make a snowball. Press E again to throw it at a monster!', at: null });
    if (weather.snow < 0.3) { const q = weather.pools.nearest(p.x, p.z); if (q) out.push({ text: 'Puddles! Jump in one!', how: 'Run at it and press Space to jump. SPLASH!', at: () => q }); }
    if ((city.S.skyK?.night ?? 0) > 0.6) { const q = night.bug(p); if (q) out.push({ text: 'Glow bugs! Let\'s catch them!', how: 'Run into them. Catch 8 for a prize! And jump: everything lights up!', at: () => q }); }
    out.push({ text: 'Want to look like a dinosaur? Or a superhero? Let\'s dress up!', how: 'Press C, or up on the d-pad, and pick hair, faces, clothes and costumes.', at: null });
    if (pet?.stage === 'big') out.push({ text: `${pet.name} is so big now! Let's ride!`, how: `Walk up to ${pet.name} and press E to climb on.`, at: null });
    if (pet) out.push({ text: `${pet.name} wants some love!`, how: 'Press P to feed, wash and play with your pet.', at: null });
    out.push({ text: 'Let\'s splash in the fountain!', how: 'Walk right into the water and jump.', at: () => new THREE.Vector3(0, 0, 4.2) });
    return out;
  }

  // ---------- the binoculars: look closely at animals, birds and monsters ----------
  const sights: Sight[] = [], bm4 = new THREE.Matrix4();
  function sightsNow(eye: THREE.Vector3) {
    sights.length = 0; const add = (kind: string, p: THREE.Vector3, up: number, r: number, name?: string, far = 150) => { if (Math.abs(p.x - eye.x) < far && Math.abs(p.z - eye.z) < far) sights.push({ kind, name, p: new THREE.Vector3(p.x, p.y + up, p.z), r }); };
    for (const c of wild.critters) if (c.g.visible && !c.ridden) add(c.kind, c.g.position, c.saddle * 0.7, c.size * 0.9);
    for (const q of wild.plants) if (q.g.visible && q.kind === 'snapper') add('plant', q.g.position, 0.9, 0.7, undefined, 80);
    for (const q of city.S.life.puffs) if (q.g.visible) add('puff', q.g.position, 0.2, 0.25, undefined, 60);
    for (const q of city.S.life.ducks) if (q.g.visible && !(q.kind === 0 && (q.g.position.x - eye.x) * q.g.position.x + (q.g.position.z - eye.z) * q.g.position.z > 0)) add('duck', q.g.position, 0.25, 0.4, undefined, 80);
    const B = city.S.life.birds as THREE.InstancedMesh; for (let i = 0; i < B.count; i++) { B.getMatrixAt(i, bm4); if (bm4.elements[0] ** 2 + bm4.elements[1] ** 2 + bm4.elements[2] ** 2 > 0.01) add('zipwing', new THREE.Vector3().setFromMatrixPosition(bm4), 0, 0.5); }
    for (const [k, x, y, z, r] of critters.out()) add(k, new THREE.Vector3(x, y, z), 0, r, undefined, 60);
    if (eye.z > SEA.z0 - 160) for (const [k, p, r, n] of ocean.out()) if (p.y > OCEAN_Y - 0.5 || eye.y < OCEAN_Y) add(k, p, k === 'whale' ? 2 : 0.3, r, n, eye.y < OCEAN_Y ? 42 : 150);
    for (const w of crowd.all) if (w.m.g.visible) { add('townie', w.pos, w.m.top * 0.5 * w.m.g.scale.y, 0.8, w.name, 120); if (w.dog) add('dog', w.dog.m.g.position, 0.4, 0.4, undefined, 80); }
    for (const d of drakes!.list) if (d.d.g.visible && d.mode !== 'ridden') add('dragon', d.d.g.position, 2.6 * d.d.look.size, 2.2 * d.d.look.size, d.name, 220);
    for (const [x, y, z] of drakes!.minis.out(eye)) add('babydragon', new THREE.Vector3(x, y, z), 0.6, 0.7, undefined, 160);
    if (robots!.near < 420) { for (const r of robots!.bots) add('robot', r.p, r.id === 'giant' ? 1.8 : 1.1, 0.8, undefined, 160); add('giantbot', new THREE.Vector3(RGIANT.x, ROBO.top, RGIANT.z), 19, 7, undefined, 320); if (roboMore) { add('mini', roboMore.box.p, 9, 3, undefined, 240); add('coachnut', roboMore.run.coachP, 1.6, 0.9, undefined, 160); } }
    if (eye.z > SEA.z0 - 160) for (const [k, p, r, n] of giants.sights()) add(k, p, 0, r, n, 300);
    if (Math.hypot(eye.x - DINO.x, eye.z - DINO.z) < 420) for (const [k, p, r, n] of dino!.sights()) add(k, p, 0, r, n, 260);
    if (Math.hypot(eye.x - BIG.x, eye.z - BIG.z) < 460) for (const [k, p, r, n] of dinoMore.sights()) add(k, p, 0, r, n, 300);
    if (Math.hypot(eye.x - GIANT.x, eye.z - GIANT.z) < 420) for (const [k, p, r, n] of giantI!.sights()) add(k, p, 0, r, n, 300);
    for (const q of rides.riders) if (q.m.g.visible) add('rider', q.pos, 1.0, 0.9, q.name, 130);
    for (const v of villages.list) for (const f of v.folk) if (f.m.g.visible) add('villager', f.p, 0.8, 0.8, f.name, 110);
    return sights;
  }
  const binoc = new Binoculars(cam, {
    learner: () => learner, sights: sightsNow, onNew: () => { hud.title('New find!'); if (learner && learner.p.spotted?.length === Object.keys(FACTS).length) { learner.addCoins(50); coinsShown(); learnUi.toast('🔭 You found them ALL! +50 coins', 5); } },
    clear: (a, b, r) => { const d = b.clone().sub(a), n = d.length() - r - (r > 0.6 ? 0.6 : 0); if (n < 0.8) return true; d.normalize(); ray2.origin = { x: a.x + d.x * 0.5, y: a.y + d.y * 0.5, z: a.z + d.z * 0.5 }; ray2.dir = { x: d.x, y: d.y, z: d.z }; return !world.castRay(ray2, n - 0.5, true, undefined, undefined, player.collider); },
  });
  const eyesAt = () => player.mesh.position.clone().add(new THREE.Vector3(0, player.swimming ? (player.diving ? 0.2 : 0.7) : 1.32, 0));
  const canLook = () => !!learner && !busy && !drive && !flight && !jetRide && !duel.active && !care.active && !learnUi.open && !worldMap.open && !player.climbing && !player.sky && !player.jetFlying && !onRide() && !island.busy && !base.busy && !room;
  rides.onBinoculars = () => { if (canLook()) binoc.open(player.facing); };

  // ---------- the action button: use whatever is nearest ----------
  const usableNow: Usable[] = [];
  const pickUsable: Usable = { p: new THREE.Vector3(), reach: 0, verb: () => 'Pick up', use: () => {} };
  const doorUsable: Usable = { p: new THREE.Vector3(), reach: 2.2, verb: () => 'Go in', use: () => {} };
  const carUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get in', name: 'car', use: () => {} };
  const standUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Stand up', use: () => {} };
  const throwUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Throw', use: () => {} };
  const duelUsable: Usable = { p: new THREE.Vector3(), reach: 2.6, verb: () => 'Pie duel', use: () => {} };
  // each monster plays one game: fountain monsters pie duels and balloon pop, sidewalk monsters races and pie duels
  const gameOf = (w: any): GameKind => { const i = crowd.all.indexOf(w); return w.kind === 'line' && w.line ? (['race', 'duel', 'spell'] as const)[i % 3] : (['duel', 'balloon', 'spell'] as const)[i % 3]; };
  const stallUsable: Usable = { p: new THREE.Vector3(-13, 2.2, -5.0), reach: 2.4, verb: () => 'Shop', name: 'spend coins', use: () => openShop('Market stall', 'shop', '+market') };
  const outUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get out', use: () => getOut() };
  function standUp() {
    const st = player.seat; if (!st) return;
    player.seat = null;
    player.teleport(st.x + Math.sin(st.facing) * 0.75, st.y - 0.3, st.z + Math.cos(st.facing) * 0.75, st.facing);
  }
  /** The one thing the action button would use right now. */
  /** a friend stands right here and there is nothing else to do: wave */
  function greet(p: THREE.Vector3): Usable | null { for (const m of mates.near) if (m.pos.distanceTo(p) < waveUsable.reach && !m.look?.thing) { waveUsable.p.copy(m.pos).add(new THREE.Vector3(0, 2.4, 0)); waveUsable.use = () => hello(m); return waveUsable; } return null; }
  function current(): Usable | null {
    const p = player.position; if (giants.talking) return null; const lift = along.best(p); if (lift && lift.d < 0) return lift.u;
    if (drive?.flying && !drive.afloat) { landUsable.p.copy(drive.position).add(new THREE.Vector3(0, 3.4, 0)); return drive.landing ? null : landUsable; }
    { const q = drive && lots!.onPlate(drive); if (q) return q; }
    if (drive) { outUsable.p.copy(drive.position).add(new THREE.Vector3(0, 2.6, 0)); return outUsable; }
    if (flight) {
      if (flight.plane && flight.ground) { planeOut.p.copy(flight.pos).add(new THREE.Vector3(0, flight.plane.stats.tall - 0.2, 0)); planeOut.name = flight.plane.name; return planeOut; }
      landUsable.p.copy(flight.pos).add(new THREE.Vector3(0, flight.plane ? flight.plane.stats.tall : (flight.dragon ? 3.4 * flight.dragon.d.look.size : flight.heli ? 3 : flight.ufo ? 3.4 : flight.c?.saddle ?? 2) + 2.2, 0)); return flight.landing ? null : landUsable;
    }
    if (player.sky || binoc.on) return null;
    if (fishing.on) return fishing.usable();
    if (jetRide) { if (!airport.parked) { if (airport.soon) { if (airport.canLand) airport.landNow(); return null; } if (!airport.canLand && !airport.climbs) return null; jetDown.p.copy(player.mesh.position).add(new THREE.Vector3(0, 2.2, 0)); return jetDown; } jetOff.p.copy(player.mesh.position).add(new THREE.Vector3(0, 2.2, 0)); return jetOff; }
    if (rest) { restUp.p.copy(player.mesh.position).add(new THREE.Vector3(0, 2.2, 0)); return restUp; }
    if (boat) { const gi = seaside?.held ? null : giants.best(player.position); if (gi && Math.abs(ocean.boat.speed) < 6) return gi.u; const big = bigBoat(); if (ashoreT <= 0 && !subNow()) lookAshore(); boatOut.verb = () => ashore && !subNow() ? 'Get off' : big ? 'Let go of the wheel' : ocean.boat.len < 2 ? 'Get off' : 'Get out'; boatOut.quiet = !!big && Math.abs(ocean.boat.speed) > 9; boatOut.p.copy(ocean.boat.pos).add(new THREE.Vector3(0, big?.high ?? 2.6, 0)); return boatOut; }
    if (desert.playing) return desert.best(p)!.u;
    if (player.swimming && !room && !(seaside?.held && (tales!.stage.on || saga!.stage.on))) {
      const me = player.mesh.position;
      const te = player.diving ? null : tales!.best(p) ?? saga!.best(p); if (te) return te.u;
      if (sea.riding && player.diving) return sea.best();
      const o = ocean.best(p); if (o) return o.u;
      const hv = player.diving ? null : helis.best(p); if (hv) return hv.u;
      { const bn = player.diving ? null : boatNear(p); if (bn) return bn.u; }
      if (fleet.near(p, subUsable) != null) return subUsable;
      const gi = giants.best(p); if (gi) return gi.u;
      const fishy = ocean.nearDeck(p).d < climbUsable.reach && !player.diving ? null : sea.best(); if (fishy) return fishy;
      if (!player.diving) {
        const nd = ocean.nearDeck(p);
        if (nd.d < climbUsable.reach) { climbUsable.p.copy(nd.p).add(new THREE.Vector3(0, 1.6, 0)); climbUsable.use = () => { player.teleport(nd.p.x, nd.p.y + 0.05, nd.p.z, player.facing); hud.title('Up on the dock!'); }; return climbUsable; }
        const f = player.seaFloorY; if (f != null && f < OCEAN_Y - 3.2 && !tales!.stage.on) { diveUsable.p.copy(me).add(new THREE.Vector3(0, 1.8, 0)); return diveUsable; }
        return null;
      }
      if (ocean.reef.riding) { turtleOff.p.copy(me).add(new THREE.Vector3(0, 1.8, 0)); return turtleOff; }
      return null; // hold Space or ✕ to swim up
    }
    if (mounted && !seaside?.held) { const h = horses?.riding(p); if (h) return h; const own = horses?.mine; offAnimal.p.copy(player.mesh.position).add(new THREE.Vector3(0, own ? own.rig.seat + 1.95 : onPet() ? mounted.saddle + 1.5 : 2.4, 0)); offAnimal.name = mounted.name; offAnimal.quiet = (!!own && horses!.powered) || ((!!own || onPet()) && Math.hypot(player.vel.x, player.vel.z) > 2.5); return offAnimal; }
    if (ride) {
      // on the train: talk to a monster close by, sit down, or get off at a stop
      const me = player.mesh.position;
      let best: Usable | null = null, bd = Infinity;
      if (train.driver) { if (!train.at || train.doors < 0.05) return null; offUsable.p.copy(me).add(new THREE.Vector3(0, 2.2, 0)); offUsable.name = train.at.name; return offUsable; }
      for (const r of train.riders) {
        if (r.car !== 0) continue;
        const q = r.m.g.position, d = Math.hypot(q.x - me.x, q.z - me.z);
        if (d < talkUsable.reach && d < bd) { bd = d; talkUsable.p.copy(q).add(new THREE.Vector3(0, 1.6, 0)); talkUsable.name = r.name; talkUsable.use = () => talkTo(r); best = talkUsable; }
      }
      if (ride.walk) for (const k of [2, 3, 4]) { if (seatTaken(k)) continue;
        const sw = train.seatWorld(0, k), d = Math.hypot(sw.p.x - me.x, sw.p.z - me.z) - 0.2;
        if (d < sitUsable.reach && d < bd) { bd = d; sitUsable.p.copy(sw.p).add(new THREE.Vector3(0, 1.4, 0)); sitUsable.use = () => sitOnTrain(k); best = sitUsable; }
      }
      if (train.at && train.doors > 0.05 && (!best || !ride.walk || Math.abs(ride.walk.z) < 1.2)) { offUsable.p.copy(me).add(new THREE.Vector3(0, 2.2, 0)); offUsable.name = train.at.name; return offUsable; }
      return best;
    }
    if (onTrain) return null;
    if (home.ride || sky.ride || lots!.busy) return null;
    if (park.busy) { const q = park.best(p)?.u; return q?.verb() ? q : null; }
    if (fun.busy) return null;
    if (island.busy || base.busy || room?.flying && !(room as { riding?: unknown }).riding) return null;
    if (ski.riding) return null;
    if (seaside?.held) return seaside.best(player.position)?.u ?? null;
    if (surprises?.alone && !room) return null;
    if (villages.riding) return villages.best(player.mesh.position)!.u;
    { const r = rides.best(p); if (r && r.d < 0) return r.u; if (player.jetFlying || rides.standing) return null; }
    if (drakes?.held || express?.held || race?.held) return null;
    if (robots?.held) return robots.best(p)?.u ?? null;
    { const r = (room as { riding?: () => Usable | null | undefined } | null)?.riding?.(); if (r !== undefined) return r; } // on a ride inside a room
    if (player.seat) { standUsable.p.copy(p).add(new THREE.Vector3(0, 1.9, 0)); standUsable.use = standUp; return standUsable; }
    if (room?.held) { throwUsable.p.copy(p).add(new THREE.Vector3(0, 2.8, 0)); throwUsable.use = () => { room!.throwHeld(player); player.holding = false; }; return throwUsable; }
    usableNow.length = 0;
    let best: Usable | null = null, bd = Infinity;
    const consider = (u: Usable, d: number) => { if (d <= u.reach && d < bd && u.verb()) { best = u; bd = d; } };
    const fwdX = Math.sin(player.facing), fwdZ = Math.cos(player.facing);
    // a little preference for things in front of the child
    const dist = (q: THREE.Vector3) => { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); return d - (d > 0.01 ? ((dx * fwdX + dz * fwdZ) / d) * 0.25 : 0); };
    if (room) {
      for (const u of room.usables) if (Math.abs(u.p.y - p.y) < 3) consider(u, dist(u.p));
      for (const it of room.items) {
        const t = it.body.translation(); const q = new THREE.Vector3(t.x, t.y, t.z);
        if (q.y - p.y > 2.0 || q.y - p.y < -0.5) continue;
        const d = dist(q);
        if (d < 1.35 && d < bd) { pickUsable.p.copy(q).add(new THREE.Vector3(0, 0.5, 0)); pickUsable.reach = 1.35; pickUsable.name = it.name; pickUsable.use = () => { room!.grab(it); player.holding = true; }; best = pickUsable; bd = d; }
      }
      return best ?? greet(p);
    }
    // up on the child's own roof
    if (home.onRoof(p)) { for (const u of home.usables) consider(u, dist(u.p)); for (const e of [extras.best(p), stalls.best(p)]) if (e && e.d < bd) { best = e.u; bd = e.d; } return best; }
    if (giantI!.big) { const s = saga!.stage, e = (s.on && !s.paused ? s.best(p) : null) ?? (s.alone && Math.hypot(p.x - s.alone.at.x, p.z - s.alone.at.z) < s.alone.r ? null : giantI!.best(p)); return e ? e.u : null; } // as big as a giant: only what giants do
    if (sky.up(p)) { const e = sky.best(p) ?? spots.best(p); return e ? e.u : null; } // over the streets: nothing from down there
    // what a mission or a story needs right now goes before everything that happens to stand near (the party stage, a door, a car, a monster walking by)
    if (!fests.on) for (const q of [saga!, tales!, mission, mission2]) { const e = q?.best(p); if (e?.first) return e.u; }
    if (fests.on) { const e = fests.best(p); if (e) return e.u; } // the holiday game the child is playing, likewise
    { const e = blocko?.best(p); if (e) return e.u; } // his hand lies ready: it goes before a snowball in the child's own hand
    // outside: building doors and cars
    for (const b of doors) {
      if (Math.abs(b.door[0] - p.x) > 4 || Math.abs(b.door[1] - p.z) > 4 || Math.abs(p.y - (b.y ?? 0)) > 2) continue;
      const q = new THREE.Vector3(b.door[0] + b.nx * 0.6, 0, b.door[1] + b.nz * 0.6), far = dist(q);
      // right in front of a door and looking at it: the door goes before a monster who happens to walk by
      const d = far < 1.4 && -(fwdX * b.nx + fwdZ * b.nz) > 0.5 ? far - 1.4 : far;
      if (far < doorUsable.reach && d < bd) { doorUsable.p.set(b.door[0] + b.nx * 0.3, (b.y ?? 0) + 3.3, b.door[1] + b.nz * 0.3); doorUsable.name = b.name; doorUsable.use = () => enter(b); best = doorUsable; bd = d; }
    }
    { const d = dist(new THREE.Vector3(-13, 0, -5.0)); if (learner && d < stallUsable.reach && d < bd) { best = stallUsable; bd = d; } }
    // monsters on the street: challenge one to a game
    if (learner && (p.y < 2 || street.game && street.game.n >= crowd.all.length)) for (const w of p.y < 2 ? crowd.all : street.more) {
      if (p.y >= 2 && !w.held) continue;
      const d = dist(w.pos) - w.r;
      if (w.held && street.game) { if (d < 6 && d - 3 < bd) { duelUsable.p.copy(w.pos).add(new THREE.Vector3(0, (w.m.top + 0.6) * w.m.g.scale.y, 0)); duelUsable.verb = () => `Help ${street.close?.name ?? 'your friend'}!`; duelUsable.name = w.name; duelUsable.use = () => helpDuel(w); best = duelUsable; bd = d - 3; } continue; }
      if (d < duelUsable.reach && d < bd) { duelUsable.p.copy(w.pos).add(new THREE.Vector3(0, (w.m.top + 0.6) * w.m.g.scale.y, 0)); const k = gameOf(w); duelUsable.verb = () => GAME_VERB[k]; duelUsable.name = w.name; duelUsable.use = () => { duel.start(w, k); }; best = duelUsable; bd = d; }
    }
    for (const st of train.stations) {
      if (p.y < st.ground + 2) { const d = dist(st.lift); if (d < liftUsable.reach && d < bd) { liftUsable.p.copy(st.lift).add(new THREE.Vector3(0, 3.0, 0)); liftUsable.name = st.name; liftUsable.use = () => liftUp(st); best = liftUsable; bd = d; } }
      else if (Math.abs(p.y - st.top) < 1.2) {
        const d = dist(st.bridgeSpot); if (d < downUsable.reach && d < bd && !(easy() && guide.leg?.id === 'platform')) { // (a younger child who waits for the train is not sent down again)
          downUsable.p.copy(st.bridgeSpot).add(new THREE.Vector3(0, 2.2, 0)); downUsable.name = st.name; downUsable.use = () => liftDown(st); best = downUsable; bd = d; }
        if (train.at !== st && train.called !== st) { const d3 = dist(st.deckSpot); if (d3 < callUsable.reach && d3 < bd) { callUsable.p.copy(st.deckSpot).add(new THREE.Vector3(0, 2.2, 0)); callUsable.name = st.name; callUsable.use = () => { train.call(st); learnUi.toast('🚝 The train is on its way!', 2.4); }; best = callUsable; bd = d3; } }
        if (train.at === st && train.doors > 0.9) { const o = train.doorSpots(st).out, d2 = dist(o) - 1.2; if (d2 < onUsable.reach - 1.2 && d2 < bd) { onUsable.p.copy(o).add(new THREE.Vector3(0, 2.4, 0)); onUsable.name = 'train'; onUsable.use = () => getOn(st); best = onUsable; bd = d2; } }
      }
    }
    { const s = saga!.stage, a = s.on ? s.alone : null; if (a && Math.hypot(p.x - a.at.x, p.z - a.at.z) < a.r) return saga!.best(p)?.u ?? null; }
    for (const e of [tales!.best(p), saga!.best(p), invasion!.best(p), fests.best(p), wheel.best(p), extras.best(p), court!.best(p), balls!.best(p), seaside!.best(p), fishing.best(p), market.best(p), stalls.best(p), snacks!.best(p), trouble.best(p), friends.best(p), ninjas.best(p), spots.best(p), critters.best(p), desert.best(p), rides.best(p), fun.best(p), park.best(p), sky.best(p), villages.best(p), ski.best(p), snowballs.best(p), island.best(p), base.best(p), helis.best(p), travel.best(p), express!.best(p), robots!.best(p), dino!.best(p), giantI!.best(p), raceIsle!.best(p), libr!.best(p), lots!.best(p), drakes!.best(p)]) if (e && e.d < bd) { best = e.u; bd = e.d; }
    { const w = wild.best(p); if (w && w.d < bd) { best = w.u; bd = w.d; } }
    for (const q of [mission, mission2]) { const m = q?.best(p); if (m && m.d < bd) { best = m.u; bd = m.d; } }
    if (p.z > SEA.z0 - 40) {
      const o = ocean.best(p); if (o && o.d < bd) { best = o.u; bd = o.d; }
      { const bn = boatNear(p); if (bn && bn.d < bd) { best = bn.u; bd = bn.d; } }
      { const d = fleet.near(p, subUsable); if (d != null && d < bd) { best = subUsable; bd = d; } }
    }
    if (p.x > 230) {
      if (airport.parked) { const d = dist(airport.stairs.bottom); if (d < boardUsable.reach && d < bd) { boardUsable.p.copy(airport.stairs.bottom).add(new THREE.Vector3(0, 3, 0)); best = boardUsable; bd = d; } }
    }
    for (const pl of airport.planes) { if (pl.flying || Math.abs(pl.g.position.x - p.x) > 40 || Math.abs(pl.g.position.z - p.z) > 40) continue; const st = pl.stats, yw = pl.g.rotation.y, rx = p.x - pl.g.position.x, rz = p.z - pl.g.position.z, al = rx * Math.sin(yw) + rz * Math.cos(yw), sd = rx * Math.cos(yw) - rz * Math.sin(yw), d = st.wide > 1.2 ? Math.max(0, Math.hypot(sd, al - Math.max(-st.tail, Math.min(st.nose, al))) - st.wide) + 0.5 : dist(pl.g.position) - 1.5; if (d < flyUsable.reach && d < bd) { if (st.wide > 3 || st.nose > 7.5) flyUsable.p.copy(p).add(new THREE.Vector3(0, 3, 0)); else flyUsable.p.copy(pl.g.position).add(new THREE.Vector3(0, st.tall, 0)); flyUsable.name = pl.name; flyUsable.use = () => flyPlane(pl); best = flyUsable; bd = d; } }
    const car = cars.nearest(p, 1.3);
    if (car) { const d = cars.gap(car, p.x, p.z) + 0.6; if (d < bd) { carUsable.p.copy(car.g.position).add(new THREE.Vector3(0, 2.7, 0)); carUsable.verb = () => car.wings ? 'Get in the flying car' : `Get in the ${partsOf(car).name}`; carUsable.use = () => getIn(car); best = carUsable; bd = d; } }
    if (bd >= 7 && lift) return lift.u; // up to the friend who flies over us
    if (bd >= 8) { const m = greet(p); if (m) return m; }
    if (bd >= 8 && pet?.rideable(p)) { pet.overHead(petUsable.p); return petUsable; } // it is always near, so everything else goes first (except making a snowball, at 8)
    return best;
  }

  /** Both feet in a puddle: a crown of drops, and everybody near gets wet. */
  let wetSay = 0;
  function splosh(s: NonNullable<ReturnType<typeof weather.pools.under>>) {
    const p = player.position, y = s.p.y + 0.05; fx.splash(p, y, 1.7, s.mud, s.mud ? 0 : s.r * 1.5); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; fx.splash(new THREE.Vector3(p.x + Math.sin(a) * 0.55, y, p.z + Math.cos(a) * 0.55), y, 0.5, s.mud, 0); }
    weather.pools.jumped(s, player.facing); cam.kick(0.06, 0.25); crowd.startle(p, 4.5);
    const w = crowd.all.filter((q) => q.pos.distanceToSquared(p) < 20)[0]; if (w && performance.now() > wetSay) { wetSay = performance.now() + 7000; speak(s.mud ? 'Mud! Glorious mud!' : ['Hey! I am all wet! Again!', 'Splash! Hee hee!', 'My turn, my turn!'][(Math.random() * 3) | 0], monsterVoice(w.m.seed, w.m.size)); }
  }
  weather.pools.onRow = () => { learner?.addCoins(2); coinsShown(); sparkles.burst(player.position.add(new THREE.Vector3(0, 1.4, 0)), 60, [0x7fd8ff, 0xbfe9ff, 0xffffff, 0xffe14d], 5, 0.13, -3); learnUi.toast('💦 5 puddles! +2 coins', 3); };

  // footstep dust, landing puffs and splashes
  let stepT = 0;
  function feel(dt: number, wasWading: number) {
    const p = player.position, hs = Math.hypot(player.vel.x, player.vel.z);
    if (player.wade > 0.05 && wasWading === 0 && player.waterY != null) fx.splash(p, player.waterY, Math.min(1, Math.abs(player.vel.y) / 8 + 0.3));
    if (player.landed && player.wade === 0) fx.dust(p, Math.min(1, player.landed / 10));
    if (player.landed && player.wade > 0 && player.waterY != null) fx.splash(p, player.waterY, Math.min(1, player.landed / 8));
    const car = drive && !drive.flying && Math.abs(drive.speed) > 4 ? drive.position : null, inPud = room || drive && !car ? null : weather.pools.under(car?.x ?? p.x, car?.z ?? p.z, car?.y ?? p.y), pud = inPud?.p ?? null, mud = !!inPud?.mud;
    if (inPud && player.landed && !drive) splosh(inPud);
    if (inPud && car && stepT <= 0) { for (const s of [-1, 1]) fx.splash(car.clone().add(new THREE.Vector3(Math.cos(drive!.heading) * s, 0, -Math.sin(drive!.heading) * s)), inPud.p.y + 0.05, 1.1, mud, 0); inPud.wob = 0.7; stepT = 0.12; }
    stepT -= dt;
    if (player.swimming && stepT <= 0) {
      if (!player.diving && hs > 0.8) { fx.splash(p.clone().add(new THREE.Vector3(Math.sin(player.facing) * 0.4, 0, Math.cos(player.facing) * 0.4)), player.waterY ?? OCEAN_Y, 0.18 + hs / 30); stepT = 0.3; }
      else if (player.diving) { sparkles.burst(player.mesh.position.clone().add(new THREE.Vector3(Math.sin(player.facing) * 0.7, 0.4, Math.cos(player.facing) * 0.7)), 3, [0xe8fbff, 0xbfefff], 0.6, 0.06, -1.5); stepT = 0.4; }
    }
    if (pud && !drive && player.grounded && hs > 1 && stepT <= 0) { fx.splash(p, pud.y + 0.05, 0.25 + hs / 20, mud, mud ? 0 : 0.7); stepT = 0.25; }
    else if (player.grounded && hs > 1 && stepT <= 0) {
      if (player.wade > 0.05 && player.waterY != null) { fx.splash(p, player.waterY, 0.15 + hs / 30); stepT = 0.28; }
      else if (hs > 2 && weather.snow > 0.3 && player.slip > 0) { fx.dust(p, 0.3, 0xffffff, 0.12); stepT = 0.18; }
      else if (hs > 5.5) { fx.dust(p, 0.25); stepT = 0.22; }
    }
  }

  // under the sea: thick blue water all round and a blue tint over the screen
  const seaFog = new THREE.FogExp2(0x1a8fb8, 0.03);
  const tint = document.createElement('div');
  tint.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 20%, rgba(60,200,230,0), rgba(0,50,130,0.32));display:none;z-index:1';
  document.body.appendChild(tint);
  let airFog: THREE.Fog | THREE.FogExp2 | null = null, under = false, airBack: THREE.Scene['background'] = null;
  function underwater() {
    const c = camera.position, now = !room && c.y < tide.y - 0.05 && oceanAt(c.x, c.z);
    if (now && !under) { airFog = scene.fog; scene.fog = seaFog; airBack = scene.background; scene.background = seaBack; city.S.sky.visible = false; }
    if (!now && under) { scene.fog = airFog; scene.background = airBack; city.S.sky.visible = true; }
    if (now) { const d = Math.max(0, tide.y - c.y); seaFog.color.setHSL(0.535 + d * 0.0025, 0.86, Math.max(0.13, 0.3 - d * 0.009)); seaFog.density = 0.028 + d * 0.0006; }
    if (now) seaBack.copy(seaFog.color);
    under = !!now; tint.style.display = under ? 'block' : 'none';
  }
  /** before the city sets up the sky and fog for the frame, put the air back */
  function surfaceFog() { if (under) { scene.fog = airFog; scene.background = airBack; city.S.sky.visible = true; under = false; } }
  const seaBack = new THREE.Color();

  // ---------- the world map ----------
  const V = (x: number, z: number) => new THREE.Vector3(x, 0, z);
  const homeDoor = V(homeB.door[0] + homeB.nx * 2, homeB.door[1] + homeB.nz * 2);
  const shopB = buildings.find((b) => b.name === 'MUNCH MART') ?? buildings[0], parkStop = train.stations.find((st) => st.name === 'Park') ?? train.stations[0], funStop = train.stations.find((st) => st.name === 'Fun Park')!;
  const doorOf = (kind: string) => { const b = buildings.find((q) => q.own?.kind === kind); return V(b.door[0] + b.nx * 2, b.door[1] + b.nz * 2); };
  // just the big places; two at one address get their pictures side by side
  // the five giants of the sea, and the magic they give
  await step('giants');
  const magic: SeaMagic = new SeaMagic(scene, { player, cam, ui: learnUi, sp: sparkles, fx, learner: () => learner, crowd: crowd.all, below: (x, y, z) => { downRay.origin = { x, y, z }; const h = world.castRay(downRay, 600, true, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, player.collider); return h ? y - h.timeOfImpact : heightAt(x, z); }, water: (x, z) => oceanAt(x, z) ? OCEAN_Y : waterAt(x, z) ?? wildWater(x, z), clear: () => toys!.take(null), stopRides: () => rides.stop() });
  const giants: SeaGiants = new SeaGiants(scene, { RAPIER, world, player, ui: learnUi, sp: sparkles, fx, learner: () => learner, pay: (n) => { learner?.addCoins(n); coinsShown(); }, floor: seaFloor, top: OCEAN_Y, magic, S: { get hold() { return seaside!.S.hold; }, set hold(h) { seaside!.S.hold = h; } }, boat: () => boat && !subNow() ? ocean.boat.pos : null, title: (t) => hud.title(t), kick: (a, s) => cam.kick(a, s) });
  const mapPlaces: Place[] = [
    { name: 'Fountain', icon: '⛲', p: V(0, 8), at: V(0, 0) },
    { name: 'My home', icon: '🏠', p: homeDoor, at: V(-66, 66) },
    { name: 'Roller coaster', icon: '🎢', p: homeDoor, at: V(-110, 110) },
    { name: 'Fun Park', icon: '🎡', p: V(FUN_GATE.x - 14, FUN_GATE.z), at: V(FUN.x, FUN.z) },
    { name: 'Giant slide', icon: '🛝', p: sky.door.clone().add(V(0, 2)), at: V(-66, -66) },
    { name: 'Natural history museum', icon: '🦕', p: doorOf('nature'), at: V(-66, -10) },
    { name: 'Museum of wonders', icon: '🔮', p: doorOf('wonders'), at: V(110, -34) },
    { name: 'Game store', icon: '🎮', p: doorOf('games'), at: V(-26, -116) },
    { name: 'Superhero store', icon: '🦸', p: doorOf('heroes'), at: V(26, -116) },
    { name: 'Toy store', icon: '🧸', p: doorOf('toys'), at: V(26, -150) },
    { name: 'Play Store', icon: '🎠', p: doorOf('play'), at: V(-110, -66) },
    { name: 'Furniture store', icon: '🛋️', p: doorOf('cozy'), at: V(-26, -150) },
    { name: 'Book store', icon: '📚', p: doorOf('books'), at: V(-15, 62) },
    { name: 'Underground', icon: '🍄', p: V(underGate.b.door[0] + 2.2, underGate.b.door[1]), at: V(-28, 100) },
    { name: 'Fire station', icon: '🚒', get p() { return lots!.door('fire'); }, at: V(22, -66) },
    { name: 'Police station', icon: '🚓', get p() { return lots!.door('police'); }, at: V(-22, -66) },
    { name: 'Hospital', icon: '🏥', get p() { return lots!.door('hospital'); }, at: V(22, 66) },
    { name: 'My garage', icon: '🅿️', get p() { return lots!.door('garage'); }, at: V(-66, 110) },
    { name: 'Car shop', icon: '🔧', get p() { return lots!.door('shop'); }, at: V(-110, 66) },
    { name: 'Party desert', icon: '🎉', p: desert.gate.clone(), at: V(PARTY.x, PARTY.z) },
    { name: 'Shop', icon: '🛍️', p: V(shopB.door[0] + shopB.nx * 2, shopB.door[1] + shopB.nz * 2), at: V(shopB.door[0], shopB.door[1] + 14) },
    { name: 'Train', icon: '🚝', p: parkStop.lift.clone(), at: V(-26, 146) },
    { name: 'Pillow knights', icon: '🤺', p: V(-16.6, 292), at: V(-25, 282) },
    { name: 'Basketball', icon: '🏀', p: V(20.6, 120), at: V(38, 106) },
    { name: 'Skate park', icon: '🛹', p: V(94, 110), at: V(SKATE.x + 6, SKATE.z - 6) },
    { name: 'Lily Lake', icon: '🐸', p: V(-440, 402), at: V(-400, 480) },
    { name: 'Dragon Land', icon: '🐉', p: V(DRAKE_GREEN.x, DRAKE_GREEN.z), at: V(DRAKE.x + 10, DRAKE.z) },
    { name: 'Airport', icon: '✈️', p: airport.terminal.clone().add(V(-30, 0)) },
    { name: 'Beach', icon: '🏖️', p: ocean.dockBase.clone() },
    // in a submarine it leads on to the hole, otherwise to the pier where they wait
    { name: 'Beach houses', icon: '🏠', tucked: true, p: V(-32, 392), at: V(-46, 372) }, { name: 'Octopus hotel', icon: '🐙', tucked: true, p: V(HOTEL.x, 391), at: V(HOTEL.x, 366) }, { name: 'Sleepy hotel', icon: '🐚', tucked: true, p: V(SHELL.x, 388), at: V(SHELL.x + 12, 384) },
    { name: 'Aquarium', icon: '🐠', p: V(BLUB.x + 6, 381), at: V(BLUB.x, BLUB.z) }, { name: 'Dolphin show', icon: '🐬', tucked: true, p: V(SHOW.x + 5, SHOW.z + SHOW.r + 6), at: V(SHOW.x - 12, SHOW.z) },
    { name: 'Horse ranch', icon: '🐴', p: ranchAt(HORSE_GATE.u + 7, HORSE_GATE.v), at: V(RANCH.x - 6, RANCH.z + 4) },
    { name: 'Ball Park', icon: '⚽', p: V(BALLS.x - 8, BALLS.z), at: V(BALLS.x, BALLS.z - 6) },
    { name: 'Zoo', icon: '🦁', p: V(ZOO_GATE.x - 11, ZOO_GATE.z), at: V(ZOO.x, ZOO.z) },
    { name: 'Fishing', icon: '🎣', tucked: true, p: V(36.5, 562), at: V(40, 588) },
    { name: 'Submarines', icon: '🫧', get p() { return subNow() ? V(HOLE.x, HOLE.z) : V(SUB_PIER.x, SUB_PIER.z0 + 4); }, at: V(HOLE.x, HOLE.z) },
    { name: 'Secret island', icon: '🌋', p: V(LANDING.x, LANDING.z - 22), at: V(ISLE.x, ISLE.z) },
    { name: 'Robot Island', icon: '🤖', p: V(RPLAZA.x, RPLAZA.z), at: V(ROBO.x, ROBO.z) },
    { name: 'Library Island', icon: '📚', p: V(LHOUSE.x, LHOUSE.front + 5), at: V(LIBR.x, LIBR.z) },
    { name: 'Dinosaur Island', icon: '🦖', p: V(DINO.x, DINO.z + 84), at: V(DINO.x, DINO.z) },
    { name: 'Giants\' Island', icon: '🧁', p: V(GIANT.x + MUFFIN[0], GIANT.z + MUFFIN[1] - 3), at: V(GIANT.x, GIANT.z) },
    { name: 'Race Island', icon: '🏎️', p: V(RACE.x, RACE.z + PITS.z - 8), at: V(RACE.x, RACE.z) },
    ...giants.places,
    { name: 'Space base', icon: '🚀', p: V(BASE.x0 - 9, BASE.z), at: V(BASE.x, BASE.z) },
    { name: 'My cabin', icon: '🛖', p: V(cabin.b.door[0], cabin.b.door[1] + 4), at: V(-400, -290) },
    { name: 'Caves', icon: '🦇', p: V(CAVE.x, CAVE.z + 10), at: V(CAVE.x, CAVE.z + 6) },
    { name: 'Mountains', icon: '🏔️', p: V(MOUNTAIN_STATION.x - 6, MOUNTAIN_STATION.z - 66), at: V(-1000, -520) },
    { name: 'Ski hill', icon: '⛷️', p: V(SKI_BASE.x - 4, SKI_BASE.z - 2), at: V(-640, -720) },
    { name: 'Jungle', icon: '🌴', p: V(JUNGLE_STATION.x + 30, JUNGLE_STATION.z + 20), at: V(-800, 330) },
  ];
  // ninjas who live somewhere: two of them, always at the place nearest to the child
  const spots = new NinjaSpots(scene, { sp: sparkles, fx, player, camera, learner: () => learner, onCoins: coinsShown, groundAt, free: (x, z) => !inWall(x, z) && waterAt(x, z) == null && wildWater(x, z) == null && !oceanAt(x, z), toast: (t, n) => learnUi.toast(t, n), R: RAPIER, world }, [
    { id: 'park', x: -24, z: 97, act: 'bush' }, { id: 'court', x: 35.5, z: 122.5, act: 'crate', off: () => !!court?.on }, { id: 'balls', x: 246, z: 81, act: 'bush', off: () => !!balls?.on }, { id: 'roof', x: -61, z: -27, y: sky.museumY, act: 'spar' }, { id: 'airport', x: airport.terminal.x - 33, z: airport.terminal.z - 17, act: 'stack' }, { id: 'beach', x: 16, z: 394, act: 'spar' },
    { id: 'beachfront', x: 30, z: 384, act: 'stack' }, { id: 'hotel', x: 116, z: 397, act: 'crate' }, { id: 'aqua', x: -130, z: 380, act: 'poles' }, { id: 'zoo', x: ZOO.x + 70, z: ZOO.z - 40, act: 'bush' }, { id: 'ranch', x: RANCH.x + 11.5, z: RANCH.z - 22, act: 'crate' }, { id: 'trail', x: HORSE_TRAIL[330].x + 6, z: HORSE_TRAIL[330].z + 12, act: 'hang' }, { id: 'jungle', x: JUNGLE_STATION.x + 24, z: JUNGLE_STATION.z + 32, act: 'hang' }, { id: 'mountain', x: -430, z: -250, act: 'float' }, { id: 'desert', x: PARTY_ROAD.x - 13, z: PARTY_ROAD.z1 + 14, act: 'cactus' }, { id: 'ski', x: SKI_BASE.x + 2, z: SKI_BASE.z + 13, act: 'snowman' },
    { id: 'funpark', x: FUN_GATE.x + 12, z: FUN_GATE.z + 16, act: 'poles' }, { id: 'island', x: LANDING.x + 14, z: LANDING.z + 10, act: 'poles' }, { id: 'space', x: BASE.x0 - 13, z: BASE.z + 14, act: 'crate' }, { id: 'lake', x: -436, z: 396, act: 'bush' }, { id: 'dragons', x: 664, z: -600, act: 'float' }, { id: 'weather', x: onWH(-11, -3).x, z: onWH(-11, -3).z, y: WHOUSE.y, act: 'spar' }, { id: 'robots', x: 34, z: 1050, act: 'crate' }, { id: 'boxcity', x: BOX_CITY.x - 38.6, z: BOX_CITY.z + 43, act: 'crate' }, { id: 'roborun', x: ROBO_RUN.x - 4, z: ROBO_RUN.z + 29.7, act: 'stack' }, { id: 'library', x: LIBR.x + 22, z: LIBR.z + 34, act: 'stack' }, { id: 'dino', x: DINO.x + 27, z: DINO.z + 58, act: 'bush' }, { id: 'valley', x: BIG.x - 60, z: BIG.z - 58, act: 'bush' }, { id: 'giants', x: GIANT.x + 17, z: GIANT.z - 66, act: 'stack' }, { id: 'giants', x: GIANT.x + 34, z: GIANT.z + 98, act: 'bush' }, { id: 'race', x: RACE.x - 26, z: RACE.z + PITS.z - 14, act: 'crate' }, { id: 'race', x: RACE.x - 66, z: RACE.z - 172, act: 'crate' }, { id: 'caves', x: CAVE.x + 21, z: CAVE.z + 17, act: 'float' }, { id: 'subs', x: SUB_PIER.x + 13, z: SUB_PIER.z0 - 3, act: 'stack' },
    { id: 'turtle', x: 253.5, z: 657, y: OCEAN_Y + shellAt(6.1), act: 'poles', off: () => ocean.low },
  ]);
  const sail = new Sail(RAPIER, world, (h) => ocean.bigs.some((y) => y.hull === h), (x, z) => { let n = 99; for (const y of ocean.bigs) if (!y.driven && Math.abs(y.pos.x - x) + Math.abs(y.pos.z - z) < 80) n = Math.min(n, hullGap(y, x, z)); return n; }), home0 = { pos: ocean.littles[0].home };
  // the parked cars near the child, as squares of a metre that are taken
  const carsNear = (at: { x: number; z: number }) => {
    if (room) return null; const S = new Set<number>(), k = (x: number, z: number) => Math.floor(x) * 8192 + Math.floor(z);
    for (const c of cars.cars) { const p = c.g.position; if (c === drive?.car || (c.traffic && !c.moved) || Math.hypot(p.x - at.x, p.z - at.z) > 260) continue; const h = partsOf(c).half, s = Math.sin(c.g.rotation.y), q = Math.cos(c.g.rotation.y), w = h.x + 0.45, l = h.z + 0.45; for (let u = -w; u <= w + 0.01; u += w / Math.ceil(w)) for (let v = -l; v <= l + 0.01; v += l / Math.ceil(l)) S.add(k(p.x + u * q + v * s, p.z - u * s + v * q)); }
    return S.size ? (x: number, z: number) => S.has(k(x, z)) : null;
  };
  const guide = new Guide(scene, RAPIER, world, { route, cars: carsNear, blocks: [[54, 340, 110, 388], [118, 366, 138, 386], [-80, 370, 16, 388], [-213, 330, -124, 394], [392, 104, 492, 196], [336, 218, 530, 340], [240, 40, 284, 74], [297, 43, 327, 68], [302, 105, 322, 122], [254, 101, 270, 129], [244, 163, 316, 200]], sail: (a, b) => (boat ? sail.way(a, b) : [b]), ground: (x, z) => groundAt(x, z) ?? Math.max(heightAt(x, z), OCEAN_Y), wet: (x, z, y) => x < 3000 && (oceanAt(x, z) && y < OCEAN_Y + 0.6 || waterAt(x, z) != null || wildWater(x, z) != null), land: (x, z) => (x > 3000 ? null : oceanAt(x, z) ? OCEAN_Y : heightAt(x, z)) });
  const easyWay = new EasyWay(); let lookedT = 9, moored = false, trainIn = false;
  const worldMap = new WorldMap(mapPlaces, guide); guide.onChange = () => worldMap.paint();
  // ---------- the Hopper (won in mission 5): from here to any place on the map at once ----------
  /** the younger child: getting about is made easier (ilya, 2026-12-25) */
  const easy = () => learner?.p.track === 'reading';
  const hasHopper = () => easy() || !!learner?.p.found?.includes('hopper');
  /** can the Hopper bring the child there? Places inside a room only while they are in that room. */
  const canHop = (pl: Place) => hasHopper() && (pl.p.x < 3000 || !!room && Math.hypot(pl.p.x - player.position.x, pl.p.z - player.position.z) < 900);
  let hopNext: Place | null = null, hopWait = 0;
  /** out of the room at once, while the screen is dark */
  const leaveRoom = () => { if (!room) return; room.dispose(); room = null; player.seat = null; scene.add(player.mesh); pet?.moveTo(scene); pet2?.moveTo(scene); pet3?.moveTo(scene); sparkles.moveTo(scene); ghost.moveTo(scene); city.show(null); cam.setIndoor(false); player.home.set(0, 3, 16); };
  // ---------- the island planes come when they are called: an island picked on the map can be flown to from anywhere, mission or not ----------
  const planeTo = (pl: Place) => { if (pl.p.x > 3000) return null; const to = partAt(pl.p); return !room && partAt(player.position) === to ? null : express?.lines.find((l) => l.id === to) ?? null; };
  let flyNext: Place | null = null, flyWait = 0;
  function flyTo(pl: Place) {
    const l = planeTo(pl); if (!l) return;
    const why = saga?.away ? 'First we have to finish this!' : (room as { exit?: unknown } | null)?.exit ? 'The plane can not come in here. Go back up first!' : flight || jetRide || player.sky || player.jetFlying ? 'Land first, then the plane comes!' : onTrain ? 'Get off the train first, then the plane comes!' : base.fly || seaside?.held || express!.held || onRide() || duel.active || fests.on || lots!.jobs.cur ? 'First we have to finish this!' : null;
    if (why) { learnUi.toast(`✈️ ${why}`, 2.6); void speak(why); return; }
    if (guide.picked?.name !== pl.name) guide.go(pl, 'pick');
    if (busy) { flyNext = pl; flyWait = 9; return; }
    if (drive || boat || mounted || rest || player.seat) { flyNext = pl; flyWait = 9; if (drive) getOut(); else if (boat) getOutOfBoat(); else if (mounted) getOffAnimal(); else restUp.use(); return; }
    play(fade(true), doIt(() => { if (room?.held) room.throwHeld(player); player.script = null; leaveRoom(); player.teleport(l.beach.x, l.beach.y + 0.1, l.beach.z, Math.PI); player.vel.set(0, 0, 0); cam.snap(l.beach, 0); }), { begin: () => { flyWait = 0; }, tick: (dt) => { player.vel.set(0, 0, 0); return (flyWait += dt) > 0.3; } }, doIt(() => express!.call(l)), fade(false));
  }
  function hop(pl: Place) {
    const why = saga?.away ? 'First we have to finish this!' : (room as { exit?: unknown } | null)?.exit && pl.p.x < 3000 ? 'I can not hop out of here. Go back up first!' : flight || jetRide || player.sky || player.jetFlying ? 'Land first, then we hop!' : onTrain ? 'Get off the train first, then we hop!' : base.fly || seaside?.held || onRide() || duel.active || fests.on || lots!.jobs.cur ? 'First we have to finish this!' : null;
    if (why) { learnUi.toast(`🌀 Hic: ${why}`, 2.6); void speak(why, HIC); return; }
    if (busy) { hopNext = pl; hopWait = 9; return; } // walking through a door: the hop comes right after
    // out of the car, off the boat or the horse first, too
    if (drive || boat || mounted || rest || player.seat) { hopNext = pl; hopWait = 9; if (drive) getOut(); else if (boat) getOutOfBoat(); else if (mounted) getOffAnimal(); else restUp.use(); return; }
    const from = player.position.clone(), q = pl.p.clone(), inside = q.x > 3000, wet = !inside && !!oceanAt(q.x, q.z), to = new THREE.Vector3(); let t = 0;
    let turn: number | null = null;
    /** a spot with room for the child, as near to the place as it gets (or `off` metres from whoever stands there) */
    const floor = () => {
      const top = (x: number, z: number) => { const y0 = pl.high || inside ? q.y + 3 : Math.max(0, heightAt(x, z)) + 6; downRay.origin = { x, y: y0, z }; const h = world.castRay(downRay, 14, true, undefined, undefined, player.collider); return h ? y0 - h.timeOfImpact : wet ? OCEAN_Y - 1 : null; };
      const ok = (x: number, z: number) => { const y = top(x, z); if (y == null || !inside && inWall(x, z)) return null; if (wet ? false : pl.high || inside ? Math.abs(y - q.y) > 1.6 : waterAt(x, z) != null || !!oceanAt(x, z) || y > Math.max(heightAt(x, z), q.y) + 2.4) return null; const yy = wet ? Math.max(y, OCEAN_Y) + 0.3 : y + 0.1; return world.intersectionWithShape({ x, y: yy + 0.95, z }, { x: 0, y: 0, z: 0, w: 1 }, HOP_ROOM, undefined, undefined, player.collider) ? null : yy; };
      const off = pl.off ?? 0; if (!off) { const y = ok(q.x, q.z); if (y != null) return to.set(q.x, y, q.z); }
      for (let r = off || 1.2; r < off + 14; r += 1.2) for (let i = 0; i < 12; i++) { const a = i * 0.5236, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r, y = ok(x, z); if (y != null) { turn = Math.atan2(q.x - x, q.z - z); return to.set(x, y, z); } }
      return to.set(q.x, pl.high || inside ? q.y + 0.4 : wet ? OCEAN_Y + 0.4 : stageTools.ground(q.x, q.z) + 0.2, q.z);
    };
    const rings = (at: THREE.Vector3) => { for (let i = 0; i < 3; i++) for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + i; sparkles.burst(new THREE.Vector3(at.x + Math.sin(a) * (0.7 + i * 0.25), at.y + 0.3 + i * 0.7, at.z + Math.cos(a) * (0.7 + i * 0.25)), 1, [0x8a7bff, 0x5ce1ff, 0xff8ad8, 0xffe14d], 0.8, 0.16, 1.4); } };
    play(
      { begin: () => { if (room?.held) room.throwHeld(player); player.script = null; void speak(['Hic!', 'Hop!', 'Hold on!', 'Hic! And hop!', 'Whee!'][Math.floor(Math.random() * 5)], HIC); sfx('hop'); rings(from); }, tick: (dt) => { t += dt; const u = Math.min(1, t / 0.6); player.carry = { x: from.x, y: from.y + u * u * 1.1, z: from.z, facing: player.facing + dt * 22 * u, vx: 0, vz: 0 }; player.act = { emo: 'wow', cheer: 1, scale: 1 - u * u * 0.8 }; return u >= 1; } },
      fade(true),
      doIt(() => {
        player.carry = null; player.act = null; if (!inside) leaveRoom();
        if (pl.p.x < 3000 || inside) q.copy(pl.p); /* a friend walked on */ floor(); player.teleport(to.x, to.y, to.z, turn ?? player.facing); player.vel.set(0, 0, 0); cam.snap(to, (turn ?? player.facing) + Math.PI); t = 0; if (guide.picked && guide.picked.name === pl.name) guide.clear('pick');
      }),
      // the ground out there needs a moment before it holds the child
      { begin: () => {}, tick: (dt) => { t += dt; player.vel.set(0, 0, 0); if (t > 0.24) { floor(); player.teleport(to.x, to.y, to.z, turn ?? player.facing); if (turn != null) cam.snap(to, turn + Math.PI); return true; } return false; } },
      doIt(() => { rings(to); player.bounce(4); if (!learner || learner.p.found?.includes(`place:${pl.name}`)) hud.title(`${pl.icon} ${pl.name}`); }),
      fade(false),
    );
  }
  const HIC = { pitch: 1.95, rate: 1.15 }, HOP_ROOM = new RAPIER.Capsule(0.45, 0.32); worldMap.canHop = canHop; worldMap.onHop = (pl) => hop(pl); worldMap.canFly = (pl) => !!planeTo(pl); worldMap.onFly = (pl) => flyTo(pl);
  ghost.stay = easy; worldMap.easy = easy; worldMap.tell = (t) => { stopVoice(); void speak(t); }; worldMap.onLead = () => { if (easy()) ghost.back(); };
  { const by = (n: string) => mapPlaces.find((p) => p.name === n)!; worldMap.start([by('My home'), { name: 'Park', icon: '🌳', p: V(4, 118) }, by('Beach'), by('Zoo'), by('Fun Park'), by('Dinosaur Island'), by('Dragon Land')], { icon: () => missionButton.now()?.icon ?? null, go: () => { missionButton.hidden = false; void missionButton.open(); } }); }
  const lead = (why: 'job' | 'pick' | 'hint' | 'mission') => ({ go: (g: Goal) => guide.go(g, why), clear: () => guide.clear(why) });
  // ---- a long way comes in legs: which part of the world is a spot in, and how does one get from part to part?
  type Part = 'main' | 'robot' | 'library' | 'race' | 'dino' | 'giants' | 'secret' | 'funpark' | 'dragon' | 'ski' | 'sea' | 'room' | 'under' | 'caves' | 'deep' | 'aqua';
  const PIERS = [[40, 14], [PIER.x, 12], [SUB_PIER.x, 4], [ISLE_PIER.x, 9]];
  const partAt = (p: THREE.Vector3): Part => {
    for (const [id, x, z, r] of [['robot', ROBO.x, ROBO.z, 195], ['robot', BOX_CITY.x, BOX_CITY.z, 112], ['robot', ROBO_RUN.x, ROBO_RUN.z, 96], ['library', LIBR.x, LIBR.z, 160], ['race', RACE.x, RACE.z, 275], ['dino', DINO.x, DINO.z, 200], ['dino', BIG.x, BIG.z, 190], ['giants', GIANT.x, GIANT.z, 185], ['secret', ISLE.x, ISLE.z, 195]] as const) if (Math.hypot(p.x - x, p.z - z) < r) return id;
    if (p.x < -1300) return 'funpark'; if (inDrake(p.x, p.z)) return 'dragon'; if (inSki(p.x, p.z)) return 'ski'; return oceanAt(p.x, p.z) && p.z > 440 && !(p.z < 575 && PIERS.some(([x, w]) => Math.abs(p.x - x) < w)) ? 'sea' : 'main';
  };
  const partOf = (g: Goal): Part => (g.p.x > 3000 ? (worldMap.areas.find((a) => a.room && a.places.includes(g))?.id ?? 'room') as Part : partAt(g.p));
  let myStop: (typeof train.stations)[0] | null = null, /** the part the child last stood in */ isleNow: Part = 'main';
  /** the nearest train stop; it stays the same one unless another is a lot nearer */
  const stopHere = (p: THREE.Vector3) => { const d = (t: typeof funStop) => t.lift.distanceTo(p); let b = train.stations.find((t) => t !== funStop)!; for (const t of train.stations) if (t !== funStop && d(t) < d(b)) b = t; if (!myStop || d(myStop) > d(b) + 45) myStop = b; return myStop; };
  /** the nearest little boat to sail off with: whoever swims goes to the boat itself, everybody else to the spot on its pier */
  const quays = new Map<object, THREE.Vector3>(), onPier = (b: { pos: THREE.Vector3 }) => {
    let q = quays.get(b); if (q && q !== b.pos && Math.hypot(q.x - b.pos.x, q.z - b.pos.z) < 9) return q; q = b.pos; const F = RAPIER.QueryFilterFlags, ray = new RAPIER.Ray({ x: 0, y: OCEAN_Y + 6, z: 0 }, { x: 0, y: -1, z: 0 });
    const top = (x: number, z: number) => { ray.origin.x = x; ray.origin.z = z; const h = world.castRay(ray, 5.4, true, F.EXCLUDE_DYNAMIC | F.EXCLUDE_KINEMATIC); return h && h.timeOfImpact > 1 ? OCEAN_Y + 6 - h.timeOfImpact : null; };
    find: for (let d = 2; d < 9; d += 0.5) for (let i = 0; i < 16; i++) { const x = b.pos.x + Math.sin(i * Math.PI / 8) * d, z = b.pos.z + Math.cos(i * Math.PI / 8) * d, y = top(x, z); if (y != null && [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([u, v]) => Math.abs((top(x + u, z + v) ?? 99) - y) < 0.15)) { q = V(x, z).setY(y); break find; } } // a flat bit of the pier, not the top of a post
    quays.set(b, q); return q;
  };
  const shipFor = (at: THREE.Vector3, id: string, within: number, from: readonly { pos: THREE.Vector3; driven: boolean }[] = ocean.littles, say = 'Hop in the boat!'): Leg | null => {
    let b: (typeof from)[number] | null = null, n = within; for (const q of from) { const d = Math.hypot(q.pos.x - at.x, q.pos.z - at.z); if (q.pos.y > -20 && !q.driven && d < n) { n = d; b = q; } }
    return b && { id, p: player.swimming && !boat ? b.pos : onPier(b), say };
  };
  /** the way into a part from the mainland, and the way out of it */
  const wayTo = (to: Part, at: THREE.Vector3): Leg | null => {
    const L = express?.lines.find((l) => l.id === to); if (L) return { id: `in ${to}`, p: L.beach, say: { robot: 'Hop in the robot plane!', library: 'Hop in the book plane!', race: 'Hop in the racing plane!', dino: 'Hop on Captain Flap!', giants: 'Hop in Tiny\'s paper plane!' }[to as string] ?? 'Hop in the plane!' };
    if (to === 'funpark') { const t = stopHere(at); return { id: `train ${t.name}`, p: t.lift, say: 'Take the train!' }; }
    if (to === 'dragon') return at.x < 330 || at.z > -200 ? { id: 'puff', p: V(PUFF_TOWN.x - 3, PUFF_TOWN.z - 2), say: 'Hop on Puff the dragon!' } : null;
    if (to === 'ski') return at.x > -300 && (at.z < 380 || at.x > -160) ? { id: 'sleigh', p: V(SLEIGH_TOWN.x + 2, SLEIGH_TOWN.z - 2), say: 'Hop in the flying sleigh!' } : null;
    if (to === 'secret' || to === 'sea') return shipFor(at.z < 440 && at.x < 700 ? ocean.littles[0].home : at, 'boat', 260);
    if (to === 'under') return { id: 'under', p: V(underGate.b.door[0] + 2.2, underGate.b.door[1]), say: 'Go down into the Underground!' };
    if (to === 'caves') return { id: 'caves', p: V(CAVE.x, CAVE.z + 8), say: 'Walk into the monster’s mouth!' };
    if (to === 'aqua') return { id: 'aqua', p: V(BLUB.x + 6, 381), say: 'Walk into the shark’s mouth!' };
    if (to === 'deep') return subNow() ? { id: 'hole', p: V(HOLE.x, HOLE.z), say: 'Now dive down into the hole!' } : shipFor(V(SUB_PIER.x, SUB_PIER.z0), 'sub', 400, fleet.boats, 'Hop in a submarine!') ?? { id: 'sub', p: V(SUB_PIER.x, SUB_PIER.z0 + 4), say: 'Hop in a submarine!' };
    return null;
  };
  const wayBack = (from: Part, to: THREE.Vector3, at: THREE.Vector3): Leg | null => {
    const L = express?.lines.find((l) => l.id === from); if (L) return { id: `out ${from}`, p: L.isle, say: 'Hop in the plane!' };
    if (from === 'funpark') return { id: 'out funpark', p: funStop.lift, say: 'Take the train!' };
    if (from === 'dragon') return { id: 'out puff', p: V(PUFF_GATE.x, PUFF_GATE.z), say: 'Hop on Puff the dragon!' };
    if (from === 'ski') return to.x > -300 ? { id: 'out sleigh', p: V(SLEIGH_HILL.x + 2, SLEIGH_HILL.z + 2), say: 'Hop in the flying sleigh!' } : null;
    if (from === 'secret') return shipFor(at, 'out boat', 300);
    return null;
  };
  const inside = (p: Part) => p === 'under' || p === 'caves' || p === 'deep' || p === 'aqua', exitOf = (p: Part) => { const a = worldMap.areas.find((q) => q.id === p), e = a?.places.find((q) => /way out|Up to the park|Submarine/.test(q.name)); return e ? { id: `out ${p}`, p: e.p, say: '' } : null; };
  const STONE = V(STONE_DOOR.x, STONE_DOOR.z + 2.6).setY(caveFloor(STONE_DOOR.x, STONE_DOOR.z + 2.6)).add(ROOM_ORIGIN);
  /** the younger child does not walk far on the mainland when the train stops near the place */
  let byTrain: Goal | null = null;
  const trainFor = (g: Goal, at: THREE.Vector3): Leg | null => {
    if (!easy()) return null; const D = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z), end = stopFor(g), from = stopHere(at), walk = D(at, from.lift) + D(end.lift, g.p), all = D(at, g.p);
    if (end === from || (byTrain === g ? all < D(end.lift, g.p) + 60 : all < 250 || walk > all * 0.55)) { if (byTrain === g) byTrain = null; return null; }
    byTrain = g; return { id: `train ${from.name}`, p: from.lift, say: 'Take the train!' };
  };
  /** the plane, train, dragon or boat between two parts */
  const far = (C: Part, to: Part, g: Goal, at: THREE.Vector3): Leg | null => {
    if (C !== to && C !== 'main' && (to === 'sea' || to === 'secret')) { const o = shipFor(at, C === 'sea' ? 'boat' : 'out boat', 260); if (o) return o; } // every island has a boat at its pier
    if (C !== 'main' && C !== 'sea' && C !== to) { const o = wayBack(C, g.p, at); if (o) return o; }
    if (C === 'main' && to === 'main' && !mounted && !player.swimming) return trainFor(g, at);
    return C !== to && to !== 'main' && (C === 'main' || C === 'ski' || to !== 'sea') ? wayTo(to, at) : null;
  };
  /** the train stop whose platform the child stands on, up in the air */
  const upAt = (p: THREE.Vector3) => train.stations.find((t) => p.y > t.top - 1.5 && p.y < t.top + 4 && Math.hypot(p.x - t.deckSpot.x, p.z - t.deckSpot.z) < 24) ?? null;
  let rise: THREE.Vector3 | null = null;
  guide.legs = (g, at, by) => {
    if (by === 'ride') return null;
    const G = partOf(g), here = room ? worldMap.areas.find((a) => a.room === room!.name) : null; if (room) { if (!here) return null; if (here.id === 'deep' && by === 'air') { if (G !== 'deep') return { id: 'rise', p: rise ??= at.clone(), say: 'Go up, out of the deep!' }; rise = null; return Math.hypot(g.p.x - ROOM_ORIGIN.x, g.p.z - ROOM_ORIGIN.z) < BUBBLE.r ? { id: 'dock', p: V(DOCK.x, DOCK.z).setY(deepFloor(DOCK.x, DOCK.z)).add(ROOM_ORIGIN), say: 'Get out here and walk in!' } : null; } rise = null; const out = here.id !== G ? exitOf(here.id as Part) : null, to = out?.p ?? g.p, L = here.lift; if (here.id === 'caves' && ((room as unknown as { parts: { paint: { open: number } } }).parts.paint.open ?? 1) < 1 && at.z > STONE.z && to.z < STONE.z) return { id: 'stone', p: STONE, say: 'Touch the stone door!' }; if (L) { const mid = (L.lo.y + L.hi.y) / 2, high = at.y > mid; if (high !== to.y > mid) return { id: high ? 'down' : 'up', p: high ? L.hi : L.lo, say: high ? L.down : L.up }; } return out; }
    const C = partAt(at), to = inside(G) ? 'main' as Part : G; if (by === 'boat' && !boat) { const l = inside(G) ? wayTo(G, at) : far(C, to, g, at) ?? (C === 'sea' && G === C ? shipFor(at, 'boat', 60) : null), d = (p: THREE.Vector3) => Math.hypot(p.x - at.x, p.z - at.z); return l && d(l.p) < d(g.p) * 0.8 ? l : null; } // nobody has to swim that far
    // by boat to an island, or home: to its pier, there the child gets out
    if (by === 'boat' && !inside(G)) { const L = express?.lines.find((l) => l.id === G), p = L ? L.isle : G === 'sea' || G === 'secret' ? null : onPier(home0); return p ? { id: `moor ${G}`, p, say: '' } : null; }
    if (by === 'air' || by === 'boat') return inside(G) ? wayTo(G, at) : null;
    const up = by === 'foot' ? upAt(at) : null; if (up) { const l = far(C, to, g, at); return l && l.p === up.lift ? { id: 'platform', p: up.deckSpot, say: '' } : { id: 'lift down', p: up.bridgeSpot, say: '' }; }
    if (C === 'ski' && to === C && by === 'foot' && g.p.y > at.y + 30) return { id: 'ski lift', p: worldMap.areas.find((a) => a.id === 'ski')!.places.find((q) => q.name === 'Ski lift')!.p, say: 'Take the ski lift!' };
    if (C === 'dragon' && to === C && g.high && g.p.y > drakes!.land.lift.hi - 14 && at.y < g.p.y - 12 && g.p.y > heightAt(g.p.x, g.p.z) + 8) return { id: 'cloud', p: V(drakes!.land.lift.x, drakes!.land.lift.z), say: 'Ride the cloud up!' };
    return far(C, to, g, at) ?? (inside(G) ? wayTo(G, at) : null);
  };
  guide.onLeg = (l) => { if (l.id === 'platform' && easy()) ghost.tell('The train is coming! Wait here with me.'); if (!l.say) return; hud.title(l.say); if (easy()) ghost.tell(`${drive || mounted ? 'Press E to get out. ' : ''}${l.say}${/^(Hop|Take|Ride|Go down|Touch)/.test(l.say) ? ' Press E!' : ''}`); };
  awards = new Awards({ ui: learnUi, learner: () => learner, onCoins: coinsShown, places: mapPlaces, inCity: (p) => Math.abs(p.x) < 232 && Math.abs(p.z) < 232, wear: (id) => { const it = item(id); if (learner && it) { learner.p.wear[it.slot] = id; learner.save(); dress(); } },
    confetti: (big) => { const p = player.position; sparkles.burst(p.clone().add(new THREE.Vector3(0, 2.2, 0)), big ? 110 : 50, [0xffe14d, 0xff5ca8, 0x5ce1ff, 0x7bdc6a, 0xffffff], big ? 7 : 5, 0.14, -4); }, lead: (id) => tales?.leadTo(id), ready: (id) => !!tales?.ready(id) });
  /** the stop the train should bring the child to */
  const stopFor = (g: Goal) => { const to = partOf(g), p = to === 'funpark' ? funStop.lift : to === 'main' || to === 'ski' || inside(to) && to !== 'deep' ? wayTo(to, g.p)?.p ?? g.p : wayTo(to, player.position)?.p ?? g.p; if (to === 'funpark') return funStop; let b = train.stations.find((t) => t !== funStop)!; for (const t of train.stations) if (t !== funStop && t.lift.distanceTo(p) < b.lift.distanceTo(p)) b = t; return b; };
  /** where the child on the train wants to get off: the train waits there until they are out (3 minutes at most, then it comes round again) */
  const wish = { st: null as typeof funStop | null, /** has it moved since they got on */ rode: false, t: 0, door: 0, /** where they got on */ from: null as typeof funStop | null };
  function trainWish(dt: number) {
    const W = wish;
    if (!ride) { W.st = null; W.rode = train.wait = false; W.t = W.door = 0; return; }
    const g = guide.dest; if (!W.rode && train.at) W.from = train.at; if (!W.rode || !train.at) { W.st = g ? stopFor(g) : null; if (W.st === W.from) W.st = null; }
    if (!train.at) { W.rode = true; W.t = W.door = 0; }
    if (W.st && train.at !== W.st && !train.driver) train.express(W.st);
    const here = W.rode && !!W.st && train.at === W.st, was = W.t, atDoor = W.rode && !!train.at && !!ride.walk && Math.abs(ride.walk.z) < SEAT_Z0;
    if (here) W.t += dt; W.door = atDoor ? W.door + dt : 0; train.wait = here && W.t < 180 || atDoor && W.door < 40;
    if (here && !busy && (was === 0 || Math.floor(was / 20) < Math.floor(W.t / 20) && W.t < 90)) speak(was ? 'This is your stop! The train is waiting for you.' : `Here we are! ${W.st!.name}! Time to get off!`, monsterVoice(3, 0.8));
  }
  guide.onArrive = (name, why) => { if (why === 'job' || saga?.stage.goal?.text === name || name === BOO_GOAL) return; hud.title(`You made it to ${name}!`); sparkles.burst(player.mesh.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 50, undefined, 4, 0.12, 1); mission?.arrived(name); };
  mission = new Mission(scene, RAPIER, world, player, duel, learnUi, () => learner, lead('mission'), sparkles, fx, cam, () => learnUi.setBadge(learner!.p.name, learner!.p.coins));
  mission.onPet2 = () => { const q = learner?.p.pet2; if (q) newBaby(`a${q.i}`); };
  // the friends made on the mission
  const friends = new Friends(scene, {
    ui: learnUi, sp: sparkles, player, learner: () => learner, onCoins: coinsShown, groundAt,
    go: (name, icon, p) => guide.go({ name, icon, p }, 'job'), treasure: (p) => extras.nextTreasure(p),
    spots: { coaster: homeDoor, ufo: UFO_SPOT.clone().add(new THREE.Vector3(0, 0, 8)) },
    rain: () => weather.hand(), startle: (at, r) => crowd.startle(at, r), toot: (at) => { sfx('toot', { at }); fx.dust(at, 1, 0x9be15d); fx.dust(at, 0.7, 0xd4f5a0); },
  }, { Bonkers: CREW[1].spec, Grizzle: CREW[2].spec });
  mission.friends = friends;
  mission.load();
  mission2 = new Mission2(scene, {
    ui: learnUi, sp: sparkles, cam, player, map: lead('mission'), island, learner: () => learner, onCoins: coinsShown, groundAt, ready: () => (mission?.st.phase ?? 0) >= PHASE.DONE,
    ask: (t, i, n) => roomHooks.ask!(t, i, n), tv: (l) => mission!.tv(l), towerB, tower: new THREE.Vector3(towerB.door[0] + towerB.nx * 2.5, 0, towerB.door[1] + towerB.nz * 2.5), dock: ocean.dockBase, tvPos: TV_POS,
    rides: () => [...ocean.skis.map((s) => ({ g: s.g, name: 'jet ski', reach: 14, at: [0, 0.95, -1.15] as [number, number, number] })), ...ocean.littles.map((s) => ({ g: s.g, name: s.called ?? 'boat', reach: 20, at: (s.called === 'boat' ? [0, 0.75, 1.5] : [0, 1.0, -1.85]) as [number, number, number] })), ...[ocean.yacht, ocean.mid].map((y) => ({ g: y.g, name: 'yacht', reach: 34, at: [0, 3.2, -9] as [number, number, number] })), { g: ocean.mega.g, name: 'golden yacht', reach: 60, at: [0, 4.3, -15] }, ...airport.planes.map((p) => ({ g: p.g, name: p.name, reach: p.stats.wide > 1.2 ? 10 + p.stats.nose : 9, at: (p.stats.wide > 1.2 ? [0, p.seat.y, p.seat.z - 2.6] : [0, 2.5, -2.6]) as [number, number, number] }))],
    onPet3: () => { const q = learner?.p.pet3; if (q) newBaby(`b${q.i}`); }, startle: (p, r) => crowd.startle(p, r),
  });
  island.onGone = () => mission2!.islandGone();
  mission2.load();

  // Dragon Land and everybody who lives there
  await step('dragons');
  drakes = new Drakes(scene, RAPIER, world, {
    player, cam, ui: learnUi, sp: sparkles, learner: () => learner, pay: (n) => roomHooks.pay!(n), ask: (t, i, n) => roomHooks.ask!(t, i, n), startle: (at, r) => crowd.startle(at, r), title: (t) => hud.title(t), go: (name, icon, p) => guide.go({ name, icon, p }, 'hint'), pad: () => input.usingPad, stopRides: () => rides.stop(),
    groundAt: (x, z) => groundBelow(x, player.position.y + 2.6, z), free: (x, z) => !inWall(x, z) && waterAt(x, z) == null && wildWater(x, z) == null && !oceanAt(x, z),
  });
  drakes.onRide = rideDragon;
  rides.more = () => [...(input.usingPad ? [{ tab: 'set' as const, text: ghost.on ? '👻 Boo: off' : '👻 Boo: on', use: toggleBoo }] : []), ...(suits!.on ? [{ tab: 'fun' as const, text: '👕 Take the robot suit off', use: () => suits!.wear(null) }] : []), ...(pet?.stage === 'big' && !room ? [{ tab: 'rides' as const, text: `🐾 Ride ${pet.name}`, use: () => ridePet(true) }] : []), { tab: 'mine' as const, text: '🏆 My trophies', use: () => void awards?.open() }, ...(hasHopper() ? [{ tab: 'fun' as const, text: '🌀 The Hopper', use: () => worldMap.toggle(true) }] : []), ...(magic.own.length ? [{ tab: 'fun' as const, text: '✨ My magic', use: () => void magic.choose() }] : []), ...(toys!.own.length ? [{ tab: 'fun' as const, text: '🧸 My toys', use: () => void toys!.choose() }] : []), ...(fishing.kinds ? [{ tab: 'mine' as const, text: '🐟 My fish', use: () => void fishing.openBook() }] : []), ...(learner?.p.owned.includes('pocket') ? [{ tab: 'fun' as const, text: '🎮 Pocket game', use: () => void arcade.pocket() }] : []), ...(learner?.p.horses?.length ? [{ tab: 'rides' as const, text: '🐴 Horse whistle', use: () => void horses!.whistle() }] : []), ...(learner?.p.dragons?.length ? [{ tab: 'rides' as const, text: '🐉 Dragon whistle', use: () => void drakes!.whistle() }] : []), ...(suits!.own.length ? [{ tab: 'fun' as const, text: '🤖 Robot suits', use: () => void suits!.choose() }] : []), ...(shelves.own.length ? [{ tab: 'mine' as const, text: '📚 My books', use: () => void shelves.mine() }] : []), { tab: 'set' as const, text: soundsOn() ? '🔊 Sound effects: off' : '🔊 Sound effects: on', use: () => { learnUi.toast(toggleSounds() ? '🔊 Sound effects are on!' : '🔇 Sound effects are off.', 2.2); } }];
  /** the silly snack carts: where, which way they look, colour, which monster */
  const SNACK_CARTS: [number, number, number, number, number][] = [[16, 14, -2.3, 0xff5ca8, 0], [-16, 112, 0, 0x3d8bff, 1], [-6, 398, 0, 0x2ec4b6, 2], [PARTY_ROAD.x + 11, PARTY_ROAD.z1 + 6, 0, 0xff8a3c, 3], [SKI_BASE.x + 14, SKI_BASE.z + 6, 0, 0x7a5cff, 4], [262, -214, -Math.PI / 2, 0xe0304a, 5], [ZOO.x - 59.5, ZOO.z + 10.5, -2.4, 0xff8a3c, 0]];
  // Robot Island, the suits its robots give away, and the planes that go to the islands
  const isleTools = { ui: learnUi, sp: sparkles, fx, player, cam, learner: () => learner, pay: (n: number) => roomHooks.pay!(n), title: (t: string) => hud.title(t), pad: () => input.usingPad, ask: (t: string, i: string, n: string) => roomHooks.ask!(t, i, n), startle: (at: THREE.Vector3, r: number) => crowd.startle(at, r), nightMats: city.S.nightMats };
  await step('robots');
  robots = new RobotIsle(scene, RAPIER, world, isleTools);
  heroes = new HeroPowers(scene, { player, cam, sp: sparkles, fx, learner: () => learner, crowd: crowd.all, suit: () => suits?.look ?? trying ?? learner?.p.wear.suit, riding: () => !!rides.on || rides.jet, groundAt: (x, z) => groundAt(x, z) ?? -9 });
  toys = new Toys(scene, { player, cam, ui: learnUi, sp: sparkles, learner: () => learner, crowd: crowd.all, pad: () => input.usingPad, stopRides: () => rides.stop(), groundAt: (x, z) => groundAt(x, z) ?? -9 });
  snacks = new Snacks(scene, RAPIER, world, { player, cam, ui: learnUi, sp: sparkles, learner: () => learner, crowd: crowd.all, riding: () => !!rides.on || rides.jet, pay: (n) => { learner?.addCoins(n); coinsShown(); }, stopRides: () => { rides.stop(); suits!.wear(null); toys!.take(null); }, groundAt }, SNACK_CARTS);
  suits = new Suits(scene, { player, cam, ui: learnUi, sp: sparkles, fx, learner: () => learner, crowd: crowd.all, dress, stopRides: () => rides.stop(), riding: () => !!rides.on || rides.jet, pad: () => input.usingPad, title: (t) => hud.title(t), startle: (at, r) => crowd.startle(at, r) });
  await step('library');
  libr = new LibraryIsle(scene, RAPIER, world, isleTools);
  libr.onBook = (s) => void shelves.read(shelves.choose(s)); doors.push(libr.b); setTimeout(() => { for (const t of libr!.big) renderer.initTexture(t); }, 6000);
  // Race Island: the road through eight worlds, six race cars, the races
  caveMouth = new CaveMouth(scene, RAPIER, world, sparkles, (t, n) => { if (!room) learnUi.toast(t, n); }); doors.push(caveMouth.b);
  await step('race');
  raceIsle = new RaceIsle(scene, RAPIER, world, isleTools); race = new Race(raceIsle, { ...isleTools, fade: (f) => hud.fade(f), stop: () => rides.stop(), onWin: () => lots!.load() });
  // Dinosaur Island: the monster dinosaurs and their grumpy King
  await step('dino');
  dino = new DinoIsle(scene, RAPIER, world, isleTools, {
    free: () => !busy && !duel.active && !care.active && !learnUi.open && !drive && !flight && !boat && !mounted && !room && !player.seat && !player.sky && !player.script && !player.swimming && !rides.jet && !express!.held,
    gift: (id) => { if (!learner || learner.p.owned.includes(id)) return false; learner.p.owned.push(id); learner.save(); return true; }, coins: () => coinsShown(),
  });
  detours.push((a, b) => bigWay(a, b, dinoWay, (p) => Math.hypot(p.x - DINO.x, p.z - DINO.z) < DINO.reach && heightAt(p.x, p.z) > OCEAN_Y), dinoWay); dino.king.lead = () => guide.go({ name: 'Mabel', icon: '🥚', p: V(DINO.x + NEST.x + 8, DINO.z + NEST.z) }, 'job');
  dino.onRide = (c) => wild.onRide!(c); dino.king.point = () => guide.go({ name: 'The King\'s bed', icon: '👑', p: V(DINO.x + KING.x, DINO.z + KING.z0 - 6) }, 'job');
  // Giants' Island: eat a muffin and be as big as they are
  await step('giantisle');
  giantI = new GiantIsle(scene, RAPIER, world, isleTools, {
    free: () => !busy && !duel.active && !care.active && !learnUi.open && !drive && !flight && !boat && !mounted && !room && !player.seat && !player.sky && !player.script && !player.swimming && !express!.held && !tales!.stage.on,
    gift: (id) => { if (!learner || learner.p.owned.includes(id)) return false; learner.p.owned.push(id); learner.save(); return true; }, coins: () => coinsShown(),
    stop: () => { rides.stop(); suits!.wear(null); toys!.take(null); snacks!.stop(); player.holding = false; },
  });
  robots.onSuit = (id) => suits!.wear(id); robots.wearing = () => suits!.on;
  express = new Express(scene, RAPIER, world, { player, cam, sp: sparkles, title: (t) => hud.title(t), stop: () => rides.stop() }, [
    { id: 'robot', name: 'Robot Island', plane: makeRobotPlane(true), colors: ['#2b3350', '#7af2ff'], voice: 1.4, path: [[-79.4, 0, 482], [-79.4, 0, 545], [-78, 0.4, 600], [-62, 24, 700], [-10, 44, 790], [42, 22, 850], [58.6, 1, 892], [59.6, 0, 912], [59.6, 0, 962]], beach: V(-86.6, 482).setY(ISLE_PIER.y), isle: V(68, 962).setY(1.02), isleFace: 0,
      talk: { out: 'Beep beep! I am Bolt. Next stop, Robot Island!', back: 'Beep! Back to Monster City. Hold on!', land: 'Beep boop! Welcome to Robot Island! Go and meet the robots on the plaza.' }, onLand: () => { if (!learner?.p.bots?.length) guide.go({ name: 'Jetta', icon: '🚀', p: robots!.bots[0].p.clone() }, 'hint'); } },
    { id: 'library', name: 'Library Island', plane: makeBookPlane(true), colors: ['#a8323a', '#ffe9b0'], voice: 0.8, path: [[-96.6, 0, 482], [-96.6, 0, 545], [-92, 1, 600], [-20, 30, 700], [240, 62, 800], [600, 64, 850], [850, 40, 860], [960, 14, 840], [1001, 1.4, 794], [1002.8, 0, 760], [1002.8, 0, 696]], top: 104, beach: V(-89.4, 482).setY(ISLE_PIER.y), isle: V(LPIER.x - 1.4, 696).setY(LPIER.y), isleFace: Math.PI,
      talk: { out: 'Hello, reader! I am the Page Turner. Next stop, Library Island!', back: 'Did you like the stories? Back to Monster City!', land: 'Here we are! Walk up the red ribbon to the big library. Every book has a story for you.' }, onLand: () => { if (!learner?.p.found?.some((f) => f.startsWith('book:'))) guide.go({ name: 'The Big Library', icon: '📚', p: V(LHOUSE.x, LHOUSE.front + 5).setY(LIBR.top) }, 'hint'); } },
    { id: 'race', name: 'Race Island', plane: makeZoomPlane(true), colors: ['#23242e', '#ffd23f'], voice: 1.1, path: [[-79.4, 0, 458], [-78.2, 0, 465], [-67, 0, 478], [-58, 0, 505], [-30, 1, 570], [120, 34, 690], [420, 70, 775], [760, 72, 780], [1020, 40, 736], [1150, 9, 748], [1203, 0.6, 786], [1206.4, 0, 808], [1206.4, 0, 836]], top: 112, beach: V(-86.6, 458).setY(ISLE_PIER.y), isle: V(RACE.x - 1.4, 836).setY(RPIER2.y), isleFace: 0,
      talk: { out: 'Vroom vroom! I am Zoom. Hold on to your hat! Next stop, Race Island!', back: 'Did you win? You were so fast! Back to Monster City!', land: 'Race Island! Go to the pits, pick a car, and let us race!' }, onLand: () => guide.go({ name: 'the race cars', icon: '🏁', p: START_AT.clone(), r: 7 }, 'hint') },
    { id: 'dino', name: 'Dinosaur Island', plane: makeFlapPlane(true), colors: ['#1f6f78', '#ffd98a'], voice: 1.2, path: [[-96.6, 0, 458], [-97.8, 0, 466], [-109, 0, 480], [-118, 0, 508], [-96, 1, 580], [60, 34, 690], [420, 74, 770], [820, 78, 790], [1130, 56, 790], [1290, 26, 806], [1356, 9, 796], [1378, 1.2, 760], [1379.4, 0, 738], [1379.4, 0, 706]], top: 112, beach: V(-89.4, 458).setY(ISLE_PIER.y), isle: V(DINO.x - 1.4, 706).setY(DPIER.y), isleFace: Math.PI,
      talk: { out: 'Skraaa! I am Captain Flap! Hold on, we fly to the time of the dinosaurs!', back: 'Skraaa! Back to Monster City! Did you see the King?', land: 'Dinosaur Island! Nearly everybody here is nice. But watch out for the King!' }, onLand: () => { if (!dino!.has('eggs')) guide.go({ name: 'Mabel', icon: '🥚', p: V(DINO.x + NEST.x + 8, DINO.z + NEST.z).setY(DINO.top) }, 'hint'); } },
    { id: 'giants', name: 'Giants\' Island', plane: makePaperPlane(true), colors: ['#5a3fa8', '#ffe27a'], voice: 1.5, path: [[-79.4, 0, 434], [-78.2, 0, 441], [-66, 0, 456], [-56, 0, 486], [-36, 1, 560], [60, 36, 700], [250, 64, 860], [338, 70, 1010], [420, 58, 1130], [500, 28, 1176], [546, 9, 1194], [556, 1.4, 1222], [558.2, 0, 1246], [558.2, 0, 1284]], top: 100, beach: V(-86.6, 434).setY(ISLE_PIER.y), isle: V(GIANT.x + GPIER.x - 1.4, 1284).setY(GPIER.y), isleFace: 0,
      talk: { out: 'Whee! I am a giant\'s homework! Tiny folded me. Hold on, we fly to Giants\' Island!', back: 'Back to Monster City! Do not forget: you are small again there!', land: 'Giants\' Island! They are very big and very nice. Gramma has a muffin for you!' }, onLand: () => { if (!giantI!.has('grow')) guide.go({ name: 'Gramma\'s grow muffin', icon: '🧁', p: V(GIANT.x + MUFFIN[0], GIANT.z + MUFFIN[1] - 2).setY(GIANT.top) }, 'hint'); } },
  ]);
  ([[makeFlapPlane(), 'Captain Flap', DINO.x + 30, DINO.z + 84, -Math.PI / 2 - 0.4]] as const).forEach(([pl, name, x, z, yaw]) => { pl.name = name; pl.home.set(x, heightAt(x, z) + 0.08, z); pl.homeYaw = yaw; pl.g.position.copy(pl.home); pl.g.rotation.y = yaw; airport.fleet.add(pl.g); airport.planes.push(pl); });
  ([[makePaperPlane(), 'Tiny\'s Homework', GIANT.x + FAIR.x - 13.5, GIANT.z + FAIR.z - 8.5, Math.PI / 2 + 0.3]] as const).forEach(([pl, name, x, z, yaw]) => { pl.name = name; pl.home.set(x, heightAt(x, z) + 0.08, z); pl.homeYaw = yaw; pl.g.position.copy(pl.home); pl.g.rotation.y = yaw; airport.fleet.add(pl.g); airport.planes.push(pl); });
  ([[makeZoomPlane(), 'Zoom Racer', RACE.x + 62, RACE.z - 172, Math.PI / 2], [makeRocketPlane(), 'Lightning', RACE.x + RUNWAY.x0 + 9, RACE.z + RUNWAY.z, Math.PI / 2]] as const).forEach(([pl, name, x, z, yaw]) => { pl.name = name; pl.home.set(x, (name === 'Lightning' ? RUNWAY.y : heightAt(x, z)) + 0.08, z); pl.homeYaw = yaw; pl.g.position.copy(pl.home); pl.g.rotation.y = yaw; airport.fleet.add(pl.g); airport.planes.push(pl); });
  ([[makeBookPlane(), 'Page Turner', LIBR.x + 83, LIBR.z + 44, Math.PI], [makePaperPlane(), 'Paper Plane', LIBR.x + 66, LIBR.z + 6, Math.PI / 2 + 0.4]] as const).forEach(([pl, name, x, z, yaw]) => { pl.name = name; pl.home.set(x, heightAt(x, z) + 0.08, z); pl.homeYaw = yaw; pl.g.position.copy(pl.home); pl.g.rotation.y = yaw; airport.fleet.add(pl.g); airport.planes.push(pl); });
  ([['Bolt', RSTRIP.x, 1152, Math.PI], ['Nut', RSTRIP.x + 18, 1106, -Math.PI / 2]] as const).forEach(([name, x, z, yaw]) => { const pl = makeRobotPlane(); pl.name = name; pl.home.set(x, ROBO.top + 0.06, z); pl.homeYaw = yaw; pl.g.position.copy(pl.home); pl.g.rotation.y = yaw; airport.fleet.add(pl.g); airport.planes.push(pl); });
  // the piers of the islands and of their planes: boats keep out of them, children climb and step onto them
  ocean.piers.push({ x0: ISLE_PIER.x - ISLE_PIER.half, x1: ISLE_PIER.x + ISLE_PIER.half, z0: ISLE_PIER.z0, z1: ISLE_PIER.z1, y: ISLE_PIER.y }, { x0: island.dock.x - 1.7, x1: island.dock.x + 1.7, z0: island.dock.z0, z1: island.dock.z1, y: island.dock.y, gone: () => isle.gone }, { x0: 67, x1: 73, z0: 942, z1: 982, y: 1.02 }, { x0: 67, x1: 83, z0: 940.5, z1: 945.5, y: 1.02 }, { x0: LPIER.x - 2.6, x1: LPIER.x + 2.6, z0: 675, z1: LPIER.z1 + 1.5, y: LPIER.y + 0.05 }, { x0: RACE.x - 3, x1: RACE.x + 3, z0: RACE.z + RPIER2.z1, z1: RACE.z + RPIER2.z0, y: RPIER2.y }, { x0: DINO.x - 2.6, x1: DINO.x + 2.6, z0: DINO.z + DPIER.z0, z1: DINO.z + DPIER.z1, y: DPIER.y }, { x0: GIANT.x + GPIER.x - 2.6, x1: GIANT.x + GPIER.x + 2.6, z0: GIANT.z + GPIER.z0, z1: GIANT.z + GPIER.z1, y: GPIER.y }, { x0: GIANT.x + GPIER.x + 2.6, x1: GIANT.x + GPIER.x + 7.7, z0: GIANT.z + GPIER.z0 - 1, z1: GIANT.z + GPIER.z0 + 4, y: GPIER.y });
  await step('see');
  const seeThrough = new SeeThrough(scene, [train.group]);
  // no trees where the roller coaster runs
  { const gone = seeThrough.clear(home.coaster.samples.filter((p, i) => i % 3 === 0 && p.z > 222), 4.5); if (gone.length) world.forEachCollider((c) => { const t = c.translation(); if (gone.some((g) => Math.abs(g.x - t.x) < 0.6 && Math.abs(g.z - t.z) < 0.6)) c.setEnabled(false); }); }
  const ground = new GroundDetail(scene);
  // the year goes round: seasons, and a holiday every month
  const inTree = new Set<string>(); for (const l of city.S.treeSpots.values()) for (const t of l) inTree.add(Math.round(t.x / 2) + ',' + Math.round(t.z / 2));
  const year = new Year({ scene, S: city.S, city, weather, groundAt: (x, z) => { const y = groundAt(x, z), h = heightAt(x, z); return y != null && y > h + 0.9 ? null : y ?? (grassy(x, z) ? h : null); }, free: (x, z) => !inWall(x, z) && !inLot(x, z, 1) && !onCourt(x, z) && waterAt(x, z) == null && wildWater(x, z) == null && !oceanAt(x, z) && !inTree.has(Math.round(x / 2) + ',' + Math.round(z / 2)) && !(inWild(x, z) && !grassy(x, z)) });
  year.air.crowns.push(...cityCrowns(city.S), ...wild.crowns);
  year.hold = () => !!busy || !!duel.active || !!race?.held;
  const deco = new Deco(scene, RAPIER, world, findSites(city.S, { groundAt: heightAt, free: (x, z) => !inWall(x, z) && waterAt(x, z) == null && wildWater(x, z) == null && !oceanAt(x, z), keep: (x, z) => !inDriveway(x, z) && !inLot(x, z, 1) }), crowd.all, year.m, city.S.bunting);
  // everything that glows at night, all over the world
  await step('night');
  const night = new NightGlow(scene, { S: city.S, sp: sparkles, train, deck: ocean.deck, onBug: (n) => {
    if (n < 8) { learnUi.toast(`✨ Glow bug ${n} of 8`, 1.4); return; }
    learner?.addCoins(3); coinsShown(); sparkles.burst(player.position.add(new THREE.Vector3(0, 1.4, 0)), 90, undefined, 6, 0.13, -2); learnUi.toast('✨ 8 glow bugs! +3 coins', 3);
  } });
  const HOW_CAR: Record<string, string> = { fire: 'firetruck', police: 'police', ambulance: 'ambulance', truck: 'dumptruck' };
  // only draw what is near (monsters, cars and animals by themselves; places by area)
  const culler = new Culler();
  /** one more car in the world, looking just so (the stations, the garage); it goes home to this spot */
  const newCar = (look: CarLook, x: number, y: number, z: number, ry: number, own?: string) => { const g = buildLook(look), c = cars.add(g, x, y, z, ry); c.own = own; c.look = { horn: look.horn, trail: look.trail }; if (look.wings) addWings(c); culler.actor(g, 130); return c; };
  const dropCar = (c: (typeof cars.cars)[number]) => { cars.remove(c); culler.drop(c.g); forget(c.g); };
  const carFun = new CarFun(scene, cars.cars, city.S.life, sparkles, fx);
  // fire station, police station, hospital, the child's garage and the car shop
  await step('lots');
  const lotMats = city.S.nightMats.length;
  lots = new Lots(scene, RAPIER, world, {
    ui: learnUi, sp: sparkles, fx, player, cam, learner: () => learner, pay: (n) => roomHooks.pay!(n), startle: (at, r) => crowd.startle(at, r), ask: (t, i, n) => roomHooks.ask!(t, i, n),
    go: (to) => { if (to) guide.go(to, 'job'); else guide.clear('job'); }, newCar, dropCar, settle: (c) => cars.settle(c), drive: () => drive, getOut, getIn, groundAt, pad: () => input.usingPad, nightMats: city.S.nightMats,
  }, carFun);
  for (const l of Object.values(lots.lots)) for (const q of l.lights) night.put('bulb', q.p.x, q.p.y, q.p.z, q.c);
  // the beach front: the boardwalk, the beach houses and the hotels
  await step('beach');
  seaside = new Seaside(scene, RAPIER, world, {
    ui: learnUi, sp: sparkles, fx, player, cam, learner: () => learner, pay: (n) => roomHooks.pay!(n), title: (t) => hud.title(t), ask: (t, i, n) => roomHooks.ask!(t, i, n), startle: (at, r) => crowd.startle(at, r), look: (yaw) => { if (canLook()) binoc.open(yaw); }, pad: () => input.usingPad, night: () => city.S.skyK?.night ?? 0,
    sleep: () => nap(),
  });
  for (const q of city.S.nightMats.slice(lotMats)) q[2] = 1;
  doors.push(...seaside.hotel.doors); seaside.hotel.onLift = () => octoFloor(false);
  seaside.lights((kind, x, y, z, c) => night.put(kind, x, y, z, c)); dino.S = seaside.S; giantI.S = seaside.S;
  raceHi = new Welcome(raceIsle!.group, seaside.S, { out: () => !!race?.phase, cheer: () => { raceIsle!.cheer = 1; }, nightMats: city.S.nightMats }); seaside.more.push(raceHi); raceHi.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s));
  // the PLAY STORE, the tallest building of all, and the slides from building to building
  await step('playstore');
  const playMats = city.S.nightMats.length;
  tower = new Tower(scene, RAPIER, world, { nightMats: city.S.nightMats, lift: (to) => playLift(to) }); seaside.more.push(tower); tower.lights((kind, x, y, z, c) => night.put(kind, x, y, z, c));
  slides = new Slides(scene, RAPIER, world, { sp: sparkles, player, cam, ui: learnUi, learner: () => learner, pay: (n) => roomHooks.pay!(n), S: seaside.S, startle: (at, r) => crowd.startle(at, r), nightMats: city.S.nightMats }); seaside.more.push(slides); slides.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s));
  for (const q of city.S.nightMats.slice(playMats)) q[2] = 1;
  // the basketball court in the park: monsters to play with, 2 on 2 and 3 on 3
  await step('court');
  court = new Court(scene, RAPIER, world, seaside.S, team); court.lights((kind, x, y, z, c) => night.put(kind, x, y, z, c));
  // the Ball Park behind the city's east side: soccer and more (world/ball)
  balls = new BallPark(scene, RAPIER, world, seaside.S, team); balls.lights((kind, x, y, z, c) => night.put(kind, x, y, z, c));
  weatherAll(new THREE.Group(), new Set<THREE.Object3D>([balls.group, ...balls.actors])); culler.zone(balls.group, balls.box, 230, Infinity); for (const g of balls.actors) culler.actor(g, 130);
  // ---------- chess, checkers and poker in the park (src/world/tabletop) ----------
  const tabletop = new Tabletop(scene, RAPIER, world, seaside.S, team, camera); seaside.more.push(tabletop); tabletop.lights((kind, x, y, z, c) => night.put(kind, x, y, z, c), (a, b, sag, every) => night.string(a, b, sag, every));
  weatherAll(new THREE.Group(), new Set<THREE.Object3D>([tabletop.group, ...tabletop.actors])); culler.zone(tabletop.group, tabletop.box, 150, Infinity); culler.many(tabletop.group, tabletop.box, 60); for (const g of tabletop.actors) culler.actor(g, 80);
  mapPlaces.push({ name: 'Chess and cards', icon: '♟️', p: tabletop.middle, at: new THREE.Vector3(-31, 0, 118) });
  // the aquarium: the giant fishbowl and the dolphin show
  // the bigger Robot Island: Box City, Robo Run, the belts between the gears, the glass tube, the workshop
  await step('robomore');
  const roboMore = new RoboMore(scene, RAPIER, world, { ...isleTools, S: seaside.S, plates: robots.plates, gift: (id) => { if (!learner || learner.p.owned.includes(id)) return false; learner.p.owned.push(id); learner.save(); return true; }, night: () => city.S.skyK?.night ?? 0 });
  seaside.more.push(roboMore); seeThrough.add(roboMore.run.g); seeThrough.add(roboMore.tube.g);
  // Thunder Valley, the second footprint of Dinosaur Island: a rope bridge away
  await step('dinomore');
  const dinoMore = new DinoMore(scene, RAPIER, world, { ...isleTools, S: seaside.S, plates: robots.plates, gift: (id) => { if (!learner || learner.p.owned.includes(id)) return false; learner.p.owned.push(id); learner.save(); return true; }, night: () => city.S.skyK?.night ?? 0 }, dino.land, dino.birds);
  seaside.more.push(dinoMore); seeThrough.add(dinoMore.valley.g);
  await step('aqua');
  aqua = new Aqua(scene, seaside.S); seaside.more.push(aqua); doors.push(...aqua.doors); aqua.lights((kind, x, y, z, c) => night.put(kind, x, y, z, c));
  // the zoo south of the space base
  await step('zoo');
  zoo = new Zoo(scene, RAPIER, world, seaside.S, () => void openShop('Zoo shop', 'shop', 'zoo')); seaside.more.push(zoo); seeThrough.add(zoo.site.group); zoo.lights((kind, x, y, z, c) => night.put(kind, x, y, z, c));
  // the ranch at the edge of the forest: monster horses to ride
  await step('horses');
  horses = new Horses(scene, RAPIER, world, seaside.S, {
    ride: (c) => rideOn(c), mounted: () => mounted, shop: () => void openShop('Tack shop', 'shop', 'ranch'), groundAt, free: (x, z) => !inWall(x, z) && waterAt(x, z) == null && wildWater(x, z) == null && !oceanAt(x, z), go: (name, icon, p) => guide.go({ name, icon, p }, 'job'), raceUi: race.ui,
  }).init(); seaside.more.push(giants); seaside.more.push(horses); for (const g of horses.ranch.parts) seeThrough.add(g); horses.lights((kind, x, y, z, c, k) => night.put(kind, x, y, z, c, k));
  // the tower at the main street that is really a giant robot
  blocko = new Blocko(scene, RAPIER, world, { ...seaside.T, S: seaside.S, nightMats: city.S.nightMats, out: () => !room, foot: () => !room && !drive && !flight && !boat && !ride && !onTrain && !jetRide && !mounted && !busy && !player.sky && !player.swimming,
    free: () => !room && !invasion?.film && !flight && !boat && !ride && !onTrain && !jetRide && !player.sky && !busy && !learnUi.open && !duel.active && !care.active && !onRide() && !fests.on && !tales?.stage.on && !saga?.stage.on && !mission?.busy && !mission2?.busy,
    pal: () => { const m = room ? null : mates.near[0]; return m?.kid ? { name: m.name, pos: m.pos, kid: m.kid.g, foot: !m.thing && !m.busy && !m.look?.on, put: (f) => { m.place = f; } } : null; }, tell: (m) => team.tell('blocko', m), now: () => team.now(), used: () => team.get<number>('blocko') ?? 0, use: (n) => { if (team.known && learner) team.put('blocko', Math.round(n * 10) / 10); },
    chute: (p, yaw, v) => { player.teleport(p.x, p.y, p.z, yaw); player.vel.set(Math.sin(yaw) * Math.min(v, 32), 3, Math.cos(yaw) * Math.min(v, 32)); player.sky = { open: false, t: 0, openT: 0, bank: 0, h: 99 }; hud.title('Geronimoooo!'); } }, city.S.facades); seaside.more.push(blocko); blocko.load();
  team.on('blocko', (m: BlockoSaid, f) => blocko!.hear(m, f.name, team.me.name)); team.word<number>('blocko', (n) => blocko!.used(n)); // he is there once for the whole family, and both ride on him
  // ---------- the homes of Logan and Caleb (src/world/homes) ----------
  // (among the beach's houses, so that rain, snow and the camera treat the inside like theirs)
  const homes = new Homes(scene, RAPIER, world, seaside.S, team, () => mates.near.map((m) => ({ name: m.name, pos: m.pos, kid: m.kid })));
  seaside.houses.push(...homes.list); seaside.more.push(homes); homes.lights((kind, x, y, z, c) => night.put(kind, x, y, z, c)); culler.zone(homes.group, homes.box, 330, Infinity);
  // ---------- what the two children do with each other (src/world/duo): the secret handshake, sword play, robot battles ----------
  const duo = new Duo({ ...seaside.T, S: seaside.S, RAPIER, world, scene, team, invite: () => invite, mate: () => (room ? null : mates.near[0] ?? null), ground: (x, y, z) => under3(x, y, z).y, wave: (m) => hello(m),
    foot: () => !room && !busy && !learnUi.open && !duel.active && !care.active && !onRide() && !invasion?.film && player.grounded && handsFree() });
  seaside.more.unshift(duo.urgent); seaside.more.push(duo.places, duo.calm); duo.lights((kind, x, y, z, c) => night.put(kind, x, y, z, c));
  // rain and snow lie on the whole world, not on monsters, cars and animals
  // the fountain, the market stall and so on: many little parts that never move become a few meshes
  for (const o of [city.S.fountain, city.S.shop, city.S.stage]) fuse(o, city.S.goods);
  const handsFree = () => canLook() && !boat && !mounted && !ride && !onTrain && !player.seat && !player.holding && !binoc.on && !ski.riding && !fun.busy;
  const snowballs = new Snowballs(scene, RAPIER, world, { player, cam, fx, ui: learnUi, crowd: crowd.all, ski, coins: (n) => { learner?.addCoins(n); coinsShown(); }, snowy: () => weather.snow > 0.35 && !seaside!.inside && !tales?.stage.on && !saga?.busy, free: () => handsFree() && !tales?.stage.on && !saga?.busy });
  snowballs.build(ski.group);
  // a holiday every month, with something to do on the plaza, and the wheel that turns the year
  const fests = new Fests({ scene, RAPIER, world, player, cam, ui: learnUi, sp: sparkles, fx, learner: () => learner, onCoins: coinsShown, crowd: crowd.all, snowballs, year, buildings: city.S.buildings, groundAt, free: (x, z) => !inWall(x, z) && waterAt(x, z) == null && !inTree.has(Math.round(x / 2) + ',' + Math.round(z / 2)) && !inLot(x, z, 1), title: (t) => hud.title(t), startle: (at, r) => crowd.startle(at, r), night: () => city.S.skyK?.night ?? 0, skip: (s) => city.skipTime(s), idle: handsFree, wear: (id) => { if (!learner) return; learner.p.wear.hat = id; learner.save(); dress(); } }, year.now, { hydrants: city.S.hydrants, sleigh: deco.flyer('winter') });
  const wheel = new YearWheel(scene, RAPIER, world, year, { ok: () => fests.on ? (learnUi.toast('First the holiday game! 😊', 2), false) : sharedSky!.may('month'), did: () => sharedSky!.did('month'), pop: (at) => sparkles.burst(at, 60, undefined, 6, 0.13, -3) });
  year.onMonth = (m) => { deco.set(year.m); fests.set(m); if (learner && !room) { hud.title(`${m.icon} ${m.hello}`); void speak(m.hello); } };
  { let piles = 0; year.air.onPile = (p) => { sparkles.burst(new THREE.Vector3(p.x, p.y + 0.8, p.z), 14); if (++piles % 5 === 0 && learner) { learner.addCoins(2); coinsShown(); learnUi.toast('🍂 5 piles! +2 coins', 2); } }; }
  // the little adventures: monsters with a yellow star over their head
  await step('tales');
  const stageTools: StageTools = { scene, RAPIER, world, player, cam, ui: learnUi, sp: sparkles, fx, air: year.air, map: lead('job'), pick: lead('pick'), learner: () => learner, onCoins: coinsShown, ground: (x, z) => { const f = tide.y < OCEAN_Y - 0.6 ? seaFloor(x, z) : null, dock = f != null && x > 29 && x < 51 && z < 567, y0 = (f != null && !dock ? f : Math.max(0, heightAt(x, z))) + 6; downRay.origin = { x, y: y0, z }; const h = world.castRay(downRay, dock ? 20 : 12, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC, undefined, player.collider, undefined, (c) => !thin.has(c.handle)); return h ? y0 - h.timeOfImpact : f ?? heightAt(x, z); }, free: (x, z) => !inWall(x, z) && waterAt(x, z) == null && wildWater(x, z) == null && !inTree.has(Math.round(x / 2) + ',' + Math.round(z / 2)) && !inLot(x, z, 1), title: (t) => hud.title(t), startle: (at, r) => crowd.startle(at, r), night: () => city.S.skyK?.night ?? 0, skip: (s) => city.skipTime(s), stay: (on) => { city.still = on; },
    how: () => boat ? 'boat' : flight?.plane ? 'plane' : drive ? 'car' : player.swimming ? 'swim' : flying || onTrain || flight || jetRide || mounted || onRide() ? 'other' : 'foot', where: () => drive ? drive.position : boat ? ocean.boat.pos : flight ? flight.pos : player.position, hold: (h) => { seaside!.S.hold = h; }, drop: (h) => { if (seaside!.S.hold === h) seaside!.S.hold = null; }, held: () => seaside!.held, sea: (x, z) => !!oceanAt(x, z), mow: (x, z, r) => ground.mow(x, z, r), rocket: (at) => fests.fw.launch(at, 34, 1), key: () => (input.usingPad ? input.useSign : 'E') };
  tales = new Tales(stageTools); fillCrew(tales.cast);
  // the alien invasion: once in the first twenty minutes of play
  invasion = new Invasion(scene, { ...stageTools, open: (x, z) => !(x > court!.place.box.min.x - 4 && x < court!.place.box.max.x + 4 && z > court!.place.box.min.z - 4 && z < court!.place.box.max.z + 4), crowd: crowd.all, fart: (w) => crowd.fart(w), cars: cars.cars, driving: () => drive?.car ?? null, buildings: city.S.buildings, lights: city.S,
    snack: (id) => { if (snacks!.on || rides.on || rides.jet || suits!.live || heroes!.live || toys!.live || magic.on || giantI!.big || !handsFree()) return false; snacks!.eat(id); return true; },
    gift: (id) => { if (!learner || learner.p.owned.includes(id)) return false; learner.p.owned.push(id); learner.save(); return true; },
    mate: () => { const m = room ? null : mates.near[0]; return m ? { name: m.name, pos: m.pos, vel: m.vel, facing: m.facing, foot: !m.thing } : null; }, tell: (m) => team.tell('inv', m), now: () => team.now() });
  team.on('inv', (m: Said, f) => invasion!.hear(m, f.name)); // one invasion for the whole family
  // now and then something just happens to the child: a thief, a game of tag, a ride in a bathtub
  surprises = new Surprises(tales, { cars: () => [...city.S.life.cars.map((c: any) => c.g.position), ...cars.cars.map((c) => c.g.position)], feet: () => rides.stop() });
  invasion.onEnd = () => surprises!.hush(10); // the aliens were surprise enough for a while
  // the big missions from the third on, and the babies who came with them
  parade = new Parade(scene, { sp: sparkles, ground: stageTools.ground, free: stageTools.free }, moreBabies);
  nursery = new Nursery(scene, team, { sp: sparkles, ground: stageTools.ground, free: stageTools.free }, moreBabies);
  saga = new Saga({ ...stageTools, map: lead('mission') }, tales.cast, { tv: (l) => mission!.tv(l), ready: () => (mission?.st.phase ?? 0) >= PHASE.DONE && !!mission2 && mission2.st.phase >= STEP2.DONE, free: () => !busy && !invasion?.film && !duel.active && !learnUi.open && !care.active && !trouble.busy && !friends.busy && !fests.on && !lots!.jobs.cur && !race?.phase && !base.fly, power: (k) => { city.S.power = k; }, park: (k) => park.power(k), dark: (k) => { city.dark = k; }, light: (p, c) => { night.own = p; night.ownC = c ?? [1, 0.8, 0.46]; }, noBoo: (on) => { ghost.away = on; if (on) ghost.vanish(); }, medal: (on) => ghost.honour(on), jail: (out, open) => mission!.letOut(out, open), wave: (x, z) => night.wave(x, z), sky, dino, giants: giantI, music, ocean, whales: giants, carousel: park.rides[1] as Carousel, fade: (on) => hud.setFade(on), indoors: (on) => { sheltered = on; }, weather, year, wheel, drakes, race: () => race!, paper: city.paper, desert, square: (e) => { fests.hush = e; year.air.away = e ? { x: 0, z: 10, r: 24 } : null; },
    vehicle: (style, home, yaw) => { let c = drive && partsOf(drive.car).style === style ? drive.car : null, d = 90; if (!c) for (const q of cars.cars) { const e = q.g.visible && q.g.position.y > -5 && partsOf(q).style === style ? Math.hypot(q.g.position.x - home.x, q.g.position.z - home.z) : 1e9; if (e < d) { c = q; d = e; } } const k = c ?? newCar({ style, acc: 0 }, home.x, home.y, home.z, yaw); const mine = () => (drive && partsOf(drive.car).style === style ? drive : null); return { get g() { return mine()?.car.g ?? k.g; }, get p() { return mine()?.position ?? k.g.position; }, get on() { return !!mine(); }, get speed() { return mine()?.speed ?? 0; } }; } }, parade); dino.king.friend = () => !!saga?.done('tooth'); saga.load();
  saga.onBaby = () => { babyT = 14; };
  saga.house.lights((kind, x, y, z, c, w) => night.put(kind, x, y, z, c, w));
  // the one button for all missions: start the next one from anywhere, or be led to where this one goes on
  let guideBy: By = 'foot'; const wayAt = new THREE.Vector3();
  const missionButton = new MissionButton({
    ui: learnUi, key: () => (input.usingPad ? '◀' : 'N'), leave: () => leave(),
    now: () => {
      const q = tales!.stage.on ? tales!.stage.quest() : mission?.quest() ?? mission2?.quest() ?? saga!.quest(); if (q || tales!.stage.on || saga!.stage.on || saga!.next || !learner || (mission?.st.phase ?? 0) < PHASE.DONE || mission2 && mission2.st.phase < STEP2.DONE) return q ?? null;
      const n = tales!.near(player.position, 1e9); return n ? { icon: '⭐', text: `${n.a.name} needs help!`, go: () => lead('hint').go({ name: n.a.name, icon: '⭐', p: n.a.at }) } : null; // all missions are done: a monster with a star
    },
    blocked: () => busy || room ? 'out' : tales!.stage.on || fests.on || lots!.jobs.cur || race?.phase || invasion?.film || trouble.busy || friends.busy || onRide() || base.fly || duel.active || care.active ? 'First we finish this!' : null,
    onGo: () => { guide.clear('pick'); guide.clear('hint'); ghost.call(); if (easy()) ghost.back(); },
    hop: () => { if (easy() && !guide.task && !tales!.stage.on && !saga!.stage.on) { if (mission?.quest()) mission.remind(); else if (mission2?.quest()) mission2.remind(); } const g = guide.task, at = player.position; if (!easy() || room || !g || g.p.x > 3000 || Math.hypot(g.p.x - at.x, g.p.z - at.z) < 40 || !['foot', 'swim'].includes(stageTools.how())) return null; return () => { guide.clear('pick'); ghost.back(); hop({ name: g.name, icon: g.icon, p: g.p, high: g.high, off: 3 }); }; },
    way: () => {
      const g = guide.dest, w = guide.why, own = w === 'pick' || w === 'hint', at = drive ? drive.position : boat ? ocean.boat.pos : flight ? flight.pos : player.position;
      if (room && guideBy === 'in' && !guide.leg && !own && !tales!.stage.on) return { turn: null, meters: null, first: '🚪 Go outside' };
      if (!g || g.name === BOO_GOAL) return null;
      const e = guide.end, n = guide.front(9, at, guideBy, wayAt) > 0 ? wayAt : e, d = guideBy === 'ride' || guideBy === 'in' ? null : Math.hypot(e.x - at.x, e.z - at.z);
      return { turn: d == null || d < 3 ? null : cam.yaw + Math.PI - Math.atan2(n.x - at.x, n.z - at.z), meters: d, first: guide.leg?.say, ...(own ? { name: g.name, icon: g.icon } : {}) };
    },
    lost: () => {
      if (room || busy || guide.has('job') || guide.has('mission') || onRide()) return false; const q = tales!.stage.on ? tales!.stage.idea() : mission?.idea() ?? mission2?.idea() ?? (saga!.stage.on ? saga!.stage.idea() : null), p = q?.at?.();
      return !!p && Math.hypot(p.x - player.position.x, p.z - player.position.z) > 40;
    },
  });
  /** on foot outside, and nothing at all is going on: now a surprise may come (on the way to a mission's next place too, but never where it is played) */
  const quiet = () => { if (invasion?.busy) return false;
    if (!handsFree() || !player.grounded || player.swimming || player.power || hopNext || rides.jet || giantI!.big || tales!.busy || fests.on || lots!.jobs.cur || race?.phase || trouble.busy || friends.busy || ghost.active || desert.playing || desert.dancing || giants.talking || sea.riding || base.fly || fishing.on || mission?.busy || mission2?.busy || mission?.partying || mission2?.partying || saga!.busy || saga!.away || suits!.live || heroes!.live || toys!.live || snacks!.on || magic.on) return false;
    const s = saga!.stage, p = player.position; if (s.on && !s.paused && (s.alone || s.load || s.dist < 60)) return false;
    const g = guide.dest; return !g || Math.hypot(g.p.x - p.x, g.p.z - p.z) > 30;
  };
  tales.stage.onEnd = () => { if (mission && mission.idea()) mission.remind(); else if (mission2?.idea()) mission2.remind(); };
  await step('ground');
  // something to ride at every train stop, pier and gate outside the town
  const getabout = new Getabout(scene, { RAPIER, world, rides, groundAt, wet: (x, z) => waterAt(x, z) != null || wildWater(x, z) != null || oceanAt(x, z), newCar, settle: (c) => cars.settle(c), boats: ocean, sunk: () => isle.gone });
  weatherAll(scene, new Set<THREE.Object3D>([player.mesh, ...duo.moving, blocko.body.g, invasion.group, ...petBodies(), getabout.group, deco.group, fests.group, tales.cast.group, tales.stage.group, saga.stage.group, saga.dump.g, saga.house.group, saga.house.cloud, parade.group, ...nursery.list.map((h) => h.p.group), wheel.group, snowballs.group, ...crowd.all.map((w) => w.m.g), ...cars.cars.map((c) => c.g), ...wild.critters.map((c) => c.g), ...city.S.life.puffs.map((p: any) => p.g), ...train.cars, ocean.group, ski.group, ski.sleigh.group, ninjas.group, spots.group, critters.group, desert.group, rides.group, fun.group, ...park.moving, villages.group, island.group, mission2.root, base.group, helis.group, drakes.land.clouds, drakes.minis.group, robots.group, ...roboMore.parts.map((q) => q.g), libr.group, raceIsle.group, dino.group, ...dinoMore.parts.map((q) => q.g), giantI.group, suits.group, toys.group, snacks.group, court.group, ...court.actors, ...seaside.houses.map((h) => h.inn), aqua.wetGroup, aqua.near, zoo.near, zoo.site.wet, ...horses.movers, ...express.lines.map((l) => l.plane.g), ...drakes.actors, ...lots.groups]));
  Culler.tidy(scene); Culler.dry(train.group, 2); Culler.dry(lots!.group, 1.6); Culler.dry(fests.group, 1.2); camera.layers.enable(TINY); camera.layers.enable(SMALL);
  // in a story nobody from the street stands right in front of the camera
  const offShot: THREE.Object3D[] = [], passers = [...crowd.all.flatMap((w) => (w.dog ? [w.m.g, w.dog.m.g] : [w.m.g])), ...rides.actors] as THREE.Object3D[], sv = new THREE.Vector3(), sd = new THREE.Vector3();
  const stepOut = (f: { eye: THREE.Vector3; at: THREE.Vector3 }) => { sd.subVectors(f.at, f.eye); const L = sd.length(); sd.divideScalar(L || 1); for (const g of passers) { if (!g.visible) continue; sv.copy(g.position).y += 0.9; sv.sub(f.eye); const t = sv.dot(sd); if (t < -1.5 || t > L - 1) continue; const side = Math.sqrt(Math.max(0, sv.lengthSq() - t * t)); if (side < (t < 6 ? 1.6 + t * 0.6 : 1.2)) { g.visible = false; offShot.push(g); } } };
  for (const w of crowd.all) { culler.actor(w.m.g, 95, w.far); if (w.dog) culler.actor(w.dog.m.g, 70); }
  for (const g of rides.actors) culler.actor(g, 130, rides.fars.get(g)); for (const g of getabout.movers) culler.actor(g, 170); for (const g of tales.actors) culler.actor(g, 220); for (const g of invasion.actors) culler.actor(g, 260);
  for (const g of ski.actors) culler.actor(g, 130); for (const g of snacks.actors) culler.actor(g, 110); for (const g of ski.sleigh.actors) culler.actor(g, 240); for (const g of snowballs.actors) culler.actor(g, 100);
  culler.zone(slides.near, slides.box, 260, Infinity); culler.zone(court.group, court.place.box, 170, Infinity); for (const g of court.actors) culler.actor(g, 130);
  duo.zones((g, box, far) => culler.zone(g, box, far, Infinity), (g, far) => culler.actor(g, far)); culler.zone(seaside.group, seaside.box, 330, Infinity); culler.zone(aqua.group, aqua.box, 420, Infinity); culler.zone(zoo.group, zoo.box, 430, Infinity); horses.zones((g, box, far) => culler.zone(g, box, far, Infinity)); for (const h of horses.steeds) culler.actor(h.rig.g, 170); culler.zone(ski.group, ski.box, 260); for (const q of ski.piste.parts) culler.zone(q.g, q.box, 460, Infinity); culler.zone(park.group, park.box, 320);
  sky.lights((kind, x, y, z, c, k) => night.put(kind, x, y, z, c, k)); for (const l of fronts.lights) night.put('bulb', l.x, l.y, l.z, l.c);
  culler.zone(caveMouth.group, caveMouth.box, 330); caveMouth.lights((kind, x, y, z, c, k) => night.put(kind, x, y, z, c, k));
  underGate.lights((kind, x, y, z, c, k) => night.put(kind, x, y, z, c, k));
  fleet.lights((kind, x, y, z, c, k) => night.put(kind, x, y, z, c, k));
  park.lights((kind, x, y, z, c, k) => night.put(kind, x, y, z, c, k), (a, b, sag, every) => night.string(a, b, sag, every));
  for (const v of villages.list) for (const f of v.folk) culler.actor(f.m.g, 110);
  for (const c of cars.cars) if (!c.look) culler.actor(c.g, 130); // newCar did it for the others
  for (const c of wild.critters) culler.actor(c.g, 150);
  for (const p of wild.plants) culler.actor(p.g, 90);
  for (const p of city.S.life.puffs) culler.actor(p.g, 45);
  for (const d of city.S.life.ducks) culler.actor(d.g, 70);
  city.S.life.eye = camera.position; // birds keep out of the camera's face
  for (const h of helis.list) culler.actor(h.g, 260);
  for (const b of ocean.littles) culler.actor(b.g, 260); for (const b of ocean.skis) culler.actor(b.g, 160); for (const y of ocean.bigs) culler.actor(y.g, y === ocean.mega ? 620 : 420);
  for (const g of drakes.actors) culler.actor(g, 280);
  culler.zone(drakes.land.group, drakes.land.box, 300, Infinity); drakes.land.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s));
  culler.zone(raceIsle.group, raceIsle.box, 420, Infinity); raceIsle.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s));
  culler.zone(giantI.group, giantI.box, 430, Infinity); giantI.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s));
  culler.zone(dino.group, dino.box, 420, Infinity); dino.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s));
  roboMore.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s)); for (const [q, box] of roboMore.zones) { culler.zone(q.g, box, 330, Infinity); culler.many(q.g, box, 330); }
  dinoMore.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s)); for (const [q, box] of dinoMore.zones) { culler.zone(q.g, box, 420, Infinity); culler.many(q.g, box, 420); }
  culler.zone(libr.group, libr.box, 330, Infinity); libr.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s)); culler.zone(robots.group, robots.box, 330, Infinity); robots.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s)); culler.zone(express.group, new THREE.Box3(new THREE.Vector3(ISLE_PIER.x - 6, -8, ISLE_PIER.z0 - 8), new THREE.Vector3(ISLE_PIER.x + 6, 8, ISLE_PIER.z1)), 260, Infinity); for (const l of express.lines) culler.actor(l.plane.g, 300); culler.actor(suits.group, 1e9);
  for (const [g, far] of travel.actors) culler.actor(g, far);
  for (const p of airport.planes) if (p === airport.air || !p.host) culler.actor(p.g, 160 + p.stats.nose * 22);
  for (const q of travel.planes) airport.adopt(q.plane, q.body); for (const l of express!.lines) airport.adopt(l.plane, l.body); for (const p of ski.sleigh.planes) airport.adopt(p); // they fly by themselves, and the child may take them
  culler.zone(airport.group, new THREE.Box3(new THREE.Vector3(236, 0, -470), new THREE.Vector3(505, 30, 24)), 190);
  culler.zone(home.group, new THREE.Box3(new THREE.Vector3(-81, home.y, 51), new THREE.Vector3(-51, home.y + 8, 81)), 90, 2.5);
  culler.many(city.S.city, new THREE.Box3(new THREE.Vector3(-230, -5, -230), new THREE.Vector3(230, 120, 230)), 330);
  // the land far out: not in the city's mirror, and the hundreds of cactuses in simple shapes until the child comes near
  { const box = new THREE.Box3(new THREE.Vector3(DESERT.x0, 0, DESERT.z0), new THREE.Vector3(DESERT.x1, 40, DESERT.z1)); for (const o of desert.group.children as THREE.Mesh[]) { if (!o.isMesh) continue; o.geometry.computeBoundingSphere(); const many = (o as unknown as THREE.InstancedMesh).isInstancedMesh; if (many || o.geometry.boundingSphere!.radius > 6) culler.away(o, box, 110, many && o.castShadow ? coarse(o.geometry, 0.3) : undefined); } }
  culler.away(wild.land, new THREE.Box3().setFromObject(wild.land)); culler.away(ocean.floor, new THREE.Box3().setFromObject(ocean.floor));
  culler.rest(scene, player.mesh, ghost.g, ...petBodies()); // Boo flies far ahead of a plane
  for (const h of thin) { const c = world.getCollider(h); if (c && !c.parent()?.isKinematic()) c.setCollisionGroups(SOFT); } // trees and posts give way to cars
  const quality = new Quality((r) => { renderer.setPixelRatio(r); renderer.setSize(innerWidth, innerHeight); city.resize(); ground.grass.share = r < 0.9 ? 0.5 : 1; }, renderer.getContext() as WebGL2RenderingContext);
  const FAR = new THREE.Vector3(1e5, -100, 1e5);
  // ---------- the other players (src/net) ----------
  const things = new Things({ scene, culler, cars, life: city.S.life, ocean, boats: [...ocean.skis, ...ocean.littles, ...ocean.bigs, travel.ferryBoat, ...fleet.boats] as Boat[], planes: airport.planes, helis, ufo: extras.ufo, parkUfo: (p) => extras.park(p), drakes: drakes!, critters: wild.critters, pose: (c, dt, air) => wild.pose(c, dt, air),
    steeds: horses!.steeds, more: [['tank', dino!.tank], ['terry', dino!.terry]], parkPlane: (p, off) => airport.park(p, off), planeHome: (p) => sendHome(p), beastHome: (c) => { c.g.position.copy(c.home); c.g.rotation.set(0, c.facing, 0); }, ground: (x, y, z) => under3(x, y, z).y });
  /** the room a player is in, by a name every browser has for it; outside it is '' */
  const roomKey = () => (room ? `${room.name}|${Math.round(roomDoor?.door?.[0] ?? 0)}|${Math.round(roomDoor?.door?.[1] ?? 0)}` : '');
  /** the car, boat, plane or animal the child has right now */ let has = '', petsWait = false;
  const mine = () => things.name({ car: drive?.car ?? null, boat: boat ? ocean.boat : null, plane: flight?.plane ?? (jetRide ? airport.air : express!.on?.plane ?? ski.sleigh.on?.plane ?? null), heli: flight?.heli ?? null, ufo: !!flight?.ufo, dragon: flight?.dragon ?? null, beast: mounted ?? flight?.c ?? null, pet: onPet() });
  const mates = new Mates(team, {
    scene, culler, base: (key) => key === 'train' ? train.cars[0] : key.slice(5) === learner?.p.name ? mine()?.g ?? player.mesh : ((m) => m?.thing?.g ?? m?.kid?.g ?? null)(mates.all.find((q) => q.name === key.slice(5))), here: () => ({ scene: room ? room.scene : scene, room: roomKey() }), eye: () => camera.position, spot: petSpot, ground: (x, y, z) => under3(x, y, z).y, thing: (key, make) => things.get(key, make),
    mine: () => {
      if (!learner) return null; const t = room ? null : mine();
      return { kid: player.kid, g: t?.g ?? null, room: roomKey(), wear: player.clothes as Record<string, unknown>, pet: pet ? { name: pet.name, stage: pet.stage, hat: learner.p.petHat } : null, ride: { on: rides.on, color: rides.color, jet: rides.jet }, thing: t?.key ?? null, make: t?.make, on: room ? null : along.with ? { key: `with:${along.with.name}`, g: along.with.thing?.g ?? along.with.kid?.g ?? player.mesh } : ride && !busy ? { key: 'train', g: train.cars[0] } : null,
        shown: player.mesh.visible || binoc.on, busy: duel.active || learnUi.open || care.active || worldMap.open || arcade.open, fire: rides.burning, away: petsWait };
    },
  });
  // ---------- missions 10 to 12 for two (missions/both.ts): a game may put the friend's figure somewhere itself ----------
  bothTools.mate = (id) => mates.mates.get(id) ?? null;
  // ---------- going along with the friend, and one train for both (net/along.ts, net/railway.ts) ----------
  const along: Along = new Along({ team, mates, S: seaside!.S, player, toast: (t, n) => learnUi.toast(t, n), say: (t) => speak(t, monsterVoice(71, 0.6)), stopRides: () => rides.stop(), ground: (x, y, z) => { const q = under3(x, y, z).y, w = oceanAt(x, z) ? OCEAN_Y - 0.6 : -1e9; return Math.max(q, w); },
    free: () => !!learner && !busy && !room && !drive && !flight && !boat && !mounted && !ride && !onTrain && !jetRide && !onRide() && !player.seat && !player.carry && !player.script && !player.sky && !player.jetFlying && !player.holding && !player.diving && !duel.active && !care.active && !learnUi.open && !giantI!.big && !desert.playing && !(powers.size > 1.05 || powers.size < 0.95),
    chute: (p, yaw, v) => { player.teleport(p.x, p.y, p.z, yaw); player.vel.set(Math.sin(yaw) * Math.min(v, 32), 3, Math.cos(yaw) * Math.min(v, 32)); player.sky = { open: false, t: 0, openT: 0, bank: 0, h: 99 }; hud.title('Geronimoooo!'); },
    mine: () => (rides.on === 'bike' ? { g: player.mesh, bike: rides.color } : null) });
  // the same monsters on the street for both, and their games for two (net/street.ts)
  const street: Street = new Street(team, mates, crowd.all, crowd.settle, (x, y, z) => unseen(x, y, z)); let gameSay = 0; street.more.push(...mission.crew, mission.boss);
  // ---------- one story for the whole family (net/story.ts): the missions belong to everybody who plays ----------
  const pairM = new Together(team, 'st'), pairT = new Together(team, 'tl'); saga.stage.pair = pairM; tales.stage.pair = pairT;
  for (const p of [pairM, pairT]) p.where = (f) => { const m = mates.mates.get(f.id); return m && !m.look?.room && !room ? m.pos : null; };
  pairM.onAct = (b, story) => { if (learner) saga!.joined(story, b.act, b.name); };
  { const who = () => { for (const f of team.friends.values()) if (!f.asleep) return f.name; return null; }, at = () => mates.all.filter((m) => m.look && !m.look.room && !m.f.asleep).map((m) => m.pos), grow = (k: string, v: unknown) => { if (team.known) team.put('story:' + k, v); };
    mission.family = { get: () => team.get('story:one'), put: (v) => grow('one', v), who, at }; mission2.family = { get: () => team.get('story:two'), put: (v) => grow('two', v), who, at };
    saga.family = { get: (id) => team.get<number>('story:' + id) ?? 0, put: (id, n) => { if (n > (team.get<number>('story:' + id) ?? 0)) grow(id, n); } }; }
  // ---------- missions 3 to 6 for two (world/missions/two.ts) ----------
  setFigures((id) => { const m = mates.mates.get(id); return m && m.here && !room ? m : null; });
  // ---------- the games of missions 7 to 9 for two (world/missions/duet.ts): where the friend's figure is ----------
  twin.mate = () => mates.near[0] ?? null;
  const myGame = (): Game | null => { const n = duel.on && duel.w ? street.number(duel.w) : -1; if (n < 0) return null; const q = duel.spot; return { n, k: duel.kind, x: q.x, z: q.z, yaw: duel.w!.yaw, ...duel.score }; };
  const partnerOf = (g: { rights: number; asked: number }) => { const m = street.close ?? mates.near[0]; return m ? { name: m.name, rights: g.rights, asked: g.asked, at: () => m.pos.clone() } : null; };
  duel.onTell = (what, right) => { if (what === 'off') { street.tell(null); return; } const g = myGame(); if (!g) return; if (what === 'on') street.tell(g); else street.hit(g.rights, g.asked, !!right); };
  street.onGame = (g) => { if (duel.on && duel.w === street.who(g.n)) duel.mate(partnerOf(g)); };
  street.onHit = (g) => { if (street.game) Object.assign(street.game, { rights: g.rights, asked: g.asked }); if (duel.on && duel.w && street.game?.n === street.number(duel.w)) duel.mate(partnerOf(g), g.right); };
  const helpDuel = (w: (typeof crowd.all)[number]) => { const g = street.game; if (!g || duel.active) return; if (street.more.includes(w)) { const m = street.close; duel.partner = partnerOf(g); mission!.help(w, { rights: g.rights, x: m?.pos.x ?? g.x, z: m?.pos.z ?? g.z }); return; } w.led = null; w.pos.x = g.x; w.pos.z = g.z; w.yaw = g.yaw; crowd.settle(w); const m = street.close; duel.partner = partnerOf(g); void duel.start(w, g.k, { noInvite: true, join: { rights: g.rights, x: m?.pos.x ?? g.x, z: m?.pos.z ?? g.z } }); };
  const streets = () => { // (each frame, before the monsters walk)
    street.update(!room, player.position.x, player.position.z, (w) => (w.ring?.sp ?? w.line?.sp ?? w.route?.sp ?? 0) * w.go); crowd.others.length = 0; if (!room) for (const m of mates.near) crowd.others.push(m.pos);
    if (duel.partner && !street.game) duel.mate(null); if (duel.on && team.friends.size && performance.now() > gameSay) { gameSay = performance.now() + 2000; const g = myGame(); if (g) street.tell(g); }
  };
  /** both on one computer: whose controller, half the graphics card, one music (net/desk.ts) */ const desk = new Desk({ team, say: (t) => speak(t), ready: () => !!learner && !busy && !learnUi.open && !padSetup.active });
  const railway = new Railway(team, train), /** the friend sits on this seat of the train */ seatTaken = (k: number) => { const q = train.seatWorld(0, k).p; return mates.near.some((m) => Math.hypot(m.pos.x - q.x, m.pos.z - q.z) < 0.55 && Math.abs(m.pos.y - q.y) < 2); };
  /** the friends on the map: their letter where they are; a friend in a room is at its door */
  const mapMates = () => worldMap.setMates(mates.all.map((m) => { const k = players().find((q) => q.name === m.name), door = new THREE.Vector3(); return { color: k?.color ?? '#8a7bff', letter: m.name[0].toUpperCase(), place: { name: m.name, icon: k?.face ?? '🙂', off: 2.4, get p() { const r = m.look?.room; if (!r) return m.pos; const [, x, z] = r.split('|'); return door.set(+x, Math.max(0, heightAt(+x, +z)), +z); } } as Place }; }));
  mates.onJoin = (f) => { mapMates(); if (learner) { learnUi.toast(`👋 ${f.name} is here!`, 3); sfx('hop'); } }; mates.onLeft = (f) => { mapMates(); if (learner) learnUi.toast(`👋 ${f.name} went home.`, 2.6); };
  worldMap.onMate = (pl) => hop(pl);
  // ---------- "Come and play!": calling the friend to a game (net/invite.ts) ----------
  const invite = new Invite(team, {
    ui: learnUi, hop: (pl) => hop(pl), plays: () => onRide() || learnUi.open || !!race?.phase, far: (pl) => room ? Infinity : player.position.distanceTo(pl.p),
    // (a mission or a mini adventure waits meanwhile, see `invite.away`; only not in the middle of one of its games, and no second adventure)
    free: (id) => !!learner && !busy && !learnUi.open && !duel.active && !care.active && !arcade.open && !worldMap.open && !onRide() && !fests.on && !surprises?.now && !(tales?.stage.on && id.startsWith('tale:')) && ![tales?.stage, saga?.stage].some((s) => s?.on && !s.paused && (player.carry || s.alone && Math.hypot(player.position.x - s.alone.at.x, player.position.z - s.alone.at.z) < s.alone.r)) && !saga?.away && !invasion?.film && !base.fly && !flight && !onTrain && !jetRide && !player.sky && !player.jetFlying && !lots!.jobs.cur && !(room as { exit?: unknown } | null)?.exit,
  });
  // ---------- THE BIG GRAB: the giant claw machine north of the city (src/world/grab) ----------
  const bigGrab = new Grab(scene, RAPIER, world, { S: seaside.S, team, garage: () => lots!.garage.load(learner), snack: (id) => snacks!.eat(id), call: () => invite.friend ? invite.call('grab', 'the giant claw machine') : Promise.resolve(false), mate: (id) => mates.mates.get(id) }), grabPlace: Place = { name: 'Giant claw machine', icon: '🕹️', p: V(24, -263), at: V(20, -285) };
  seaside.more.push(bigGrab); culler.zone(bigGrab.machine.group, bigGrab.machine.box, 420, Infinity); bigGrab.machine.lights((kind, x, y, z, c) => night.put(kind, x, y, z, c));
  mapPlaces.push({ name: "Logan's house", icon: '🏠', p: V(258, 188) }, { name: "Caleb's house", icon: '🏡', p: V(302, 188) });
  mapPlaces.push(grabPlace); invite.add('grab', { place: grabPlace, alone: 'You can start now!', come: () => bigGrab.start() });
  tabletop.calling(invite);
  // ---------- BIBI'S WAY HOME: riding sea creatures together (src/world/searide) ----------
  const seaRide = new SeaRide(scene, RAPIER, world, { S: seaside.S, team, call: () => invite.friend ? invite.call('searide', 'the sea creature adventure') : Promise.resolve(false), mate: (id) => mates.mates.get(id), dry: () => ocean.low }), seaRidePlace: Place = { name: 'Sea creature adventure', icon: '🐋', p: V(320, 398), at: V(322, 470) };
  seaside.more.push(seaRide); ocean.piers.push({ x0: 317, x1: 323, z0: 402, z1: 474, y: 0.55 }, { x0: 312, x1: 328, z0: 466, z1: 484, y: 0.55 }); mapPlaces.push(seaRidePlace); invite.add('searide', { place: seaRidePlace, alone: 'Bibi swims with you!', come: () => seaRide.start() }); seaRide.lights((kind, x, y, z, c, s) => night.put(kind, x, y, z, c, s));
  // ---------- the mini adventures for two (world/tales/both.ts) ----------
  tales!.friends({ friend: () => invite.friend, figure: (f) => mates.mates.get(f.id), add: (id, place, come) => invite.add('tale:' + id, { place, come }), call: (id, name) => { const f = invite.friend; if (f) team.tell('come', { n: 1 + ((Math.random() * 1e9) | 0), id: 'tale:' + id, what: name, data: null }, f); } });
  { const shake = duo.calm.best; duo.calm.best = (p) => (tales!.stage.on ? null : shake(p)); const hand = blocko!; hand.best = (p) => (tales!.stage.things.length ? null : Blocko.prototype.best.call(hand, p)); } // (no secret handshake in the middle of a story, and the giant robot's hand waits until its button is not needed)
  // ---------- ball games for two (world/court, world/ball) ----------
  court.friends(mates, invite); balls.connect(mates, invite);
  // ---------- races against each other (world/races/rally.ts) ----------
  /** The start of a race takes the child there by itself, so a friend on foot is called right where they are; anybody else hops out first. */
  const raceAt = (name: string, icon: string, p: THREE.Vector3): Place => ({ name, icon, off: 3, get p() { return room || drive || boat || mounted || player.seat || player.swimming ? p : player.position; } });
  race!.connect(new Rally(team, 'cars'), mates, invite, raceAt('Race Island', '🏎️', raceIsle!.worlds.turns[2].position.clone().add(new THREE.Vector3(0, 0, 6))));
  dinoMore.race.connect(new Rally(team, 'dinos'), mates, invite, raceAt('Dinosaur race', '🦖', dinoMore.race.at));
  horses!.connect(new Rally(team, 'horses'), mates, invite, raceAt('Forest race', '🏇', horses!.startAt));
  ski.connect(new Rally(team, 'ski'), mates, invite, raceAt('Ski race', '⛷️', ski.startAt));
  // ---------- sword play for two (world/duo) ----------
  duo.init();
  /** the same child began to play in another window: this one rests */
  team.onReplaced = () => { stopSaving(); const n = learner?.p.name ?? ''; void learnUi.story('👯', `<p style="font-size:28px;font-weight:700;margin:6px 0">${n} is playing in another window now.</p>`, [{ text: 'Play here again', face: '▶️' }], '').then(() => location.reload()); };
  /** somebody has a newer game: this one is loaded again as soon as nothing is going on */ let newer = false;
  team.onNewer = () => { newer = sessionStorage.getItem('mw.newer') !== String(BUILT); /* once for each game that is too old */ };
  const renew = () => { if (!newer || busy || room || drive || boat || flight || mounted || learnUi.open || duel.active || tales?.stage.on || saga?.stage.on || seaside?.S.hold || !player.grounded) return; newer = false; sessionStorage.setItem('mw.newer', String(BUILT)); if (learner) writeSave(learner.p); location.reload(); };
  /** one sky for everybody: the day, the month, the weather */
  sharedSky = new SharedSky(team, { city, year, weather, wait: (who) => learnUi.toast(`⏳ ${who} just changed that. Wait a little!`, 2.6),
    told: (_, who, v) => { if (learner) learnUi.toast({ night: `🌙 ${who} went to bed. Good night!`, morning: `☀️ ${who} woke up. Good morning!`, month: `🎡 ${who} turned the year!`, sun: `☀️ ${who} made the sun shine!`, rain: `🌧️ ${who} made it rain!`, snow: `❄️ ${who} made it snow!`, storm: `⛈️ ${who} made a thunderstorm!` }[v], 3); } });
  weather.may = () => sharedSky!.may('weather'); weather.did = () => sharedSky!.did('weather');
  /** what only one can have: the child has it as long as they are in it */
  function claim() { const k = room ? '' : mine()?.key ?? '', now = k.startsWith('mk:') || k === 'pet' ? '' : k; if (now === has) return; if (has) team.leave(has); has = now; if (has && !team.take(has)) team.onLost(has); }
  /** a friend climbed in a moment before: out again */
  team.onLost = (key) => { if (key === 'train') { if (train.driver) driveTrain(false); return; } if (key !== has || busy) return; has = ''; learnUi.toast('😅 Somebody was faster!', 2.4); if (drive) getOut(); else if (boat) getOutOfBoat(); else if (mounted) getOffAnimal(); };
  // ---------- rides for two (world/park/together.ts): the same train on the same metre in every browser ----------
  together.connect(team, mates, { toast: (text, secs) => learnUi.toast(text, secs), here: () => !!learner && !busy && !learnUi.open && !duel.active });

  // ---------- the magical powers: Logan and Caleb each have one of eight (world/powers) ----------
  const powers = new Powers({ RAPIER, world, scene, team, mates, things, player, cam, ui: learnUi, sp: sparkles, crowd: crowd.all, learner: () => learner, S: seaside!.S, cars: cars.cars, wild, pad: () => input.usingPad, stopRides: () => rides.stop(), offAnimal: () => getOffAnimal(), below: (x, y, z) => { downRay.origin = { x, y, z }; const h = world.castRay(downRay, 600, true, RAPIER.QueryFilterFlags.ONLY_FIXED, undefined, player.collider); return h ? y - h.timeOfImpact : heightAt(x, z); }, water: (x, z) => oceanAt(x, z) ? OCEAN_Y : waterAt(x, z) ?? wildWater(x, z) });
  seaside!.more.splice(1, 0, powers); /* (the answer to a handshake goes first) */ { const was = rides.more; rides.more = () => [...(powers.earned ? [{ tab: 'fun' as const, text: `${powers.icon} My power`, use: () => void powers.choose() }] : []), ...was()]; }
  /** each frame, before the friends hear what this child does */
  const powersStep = (dt: number) => { const story = !!tales?.stage.on || !!saga?.stage.on || !!mission?.busy || !!mission2?.busy || !!fests.on || !!lots?.jobs.cur || !!race?.phase || !!base.fly || !!invasion?.film, free = !!learner && !busy && !shopping && !learnUi.open && !duel.active && !care.active && !worldMap.open && !binoc.on;
    const out = !room && !busy && !duel.active && !care.active && !player.sky && !drive && !flight && !boat && !mounted && !onTrain && !jetRide && !ride && !onRide() && !player.holding && !seaside!.inside && !player.diving && !player.jetFlying && !desert.playing && !giantI!.big && !suits!.live && !heroes!.live && !toys!.live && !snacks!.on && !magic.on && !saga?.away;
    powers.update(dt, out, free && !story && !trouble.busy && !friends.busy && !(window as any).__noLoop, free && actions.fire, free && actions.hold, free && actions.boost); };
  /** how many times as big as usual the child is (the camera steps back) */ const tall = () => Math.max(giantI!.size, powers.view);
  const waveUsable: Usable = { p: new THREE.Vector3(), reach: 3.4, verb: () => 'Wave', use: () => {} };
  const hello = (m: Mate) => { team.tell('hi', null, m.f); player.act = { emo: 'laugh', cheer: 0.9 }; setTimeout(() => { player.act = null; }, 1300); sparkles.burst(player.mesh.position.clone().add(new THREE.Vector3(0, 2.1, 0)), 12, [0xffe14d, 0xffffff, 0xff7ac8], 2, 0.1, -1); sfx('pop'); };
  team.on('hi', (_, f) => { const m = mates.mates.get(f.id); if (!m?.here || !learner) return; m.hi = 2.6; sparkles.burst(m.pos.clone().add(new THREE.Vector3(0, 2.1, 0)), 16, [0xffe14d, 0xffffff, 0xff7ac8], 2.4, 0.1, -1); void speak(`Hi, ${learner.p.name}!`, monsterVoice(71, 0.6)); });
  let usable: Usable | null = null, jumped = false;
  let raceHands = { x: 0, y: 0, turbo: false, lookX: 0, lookY: 0, zoom: 0, act: false };
  // ---------- sound: what the child is on right now (audio/foley.ts makes the noise) ----------
  const foley = new Foley(), SLED = new Set<unknown>(ski.sleigh.planes), GRASSY = (p: THREE.Vector3) => inWild(p.x, p.z) || inFun(p.x, p.z) || inDrake(p.x, p.z) || inDesert(p.x, p.z) || Math.abs(p.x) > 236 || p.z < -236 || p.z > 390;
  const flyKind = (): NonNullable<SoundScene['fly']>['kind'] => { const f = flight!; return f.heli ? 'heli' : f.ufo ? 'ufo' : f.dragon ? 'dragon' : f.c ? 'bird' : SLED.has(f.plane) ? 'sleigh' : f.plane!.stats.cruise > 34 ? 'jet' : 'prop'; };
  function sounds(dt: number) {
    const p = player.position, R = room as (Room & { mode?: string; flight?: { v: number }; sky?: { stay: unknown } }) | null, space = R?.name === 'SPACE', cave = !!R && 'under' in R && !deepRoom(), held = seaside!.S.hold, f = flight;
    foley.update(dt, {
      player, learner, camera, room: room?.name ?? null, cave, space: space ? { mode: R!.mode!, stay: !!R!.sky?.stay, v: R!.flight?.v ?? 0, push: !!room!.push } : null,
      car: drive ? { position: drive.position, speed: drive.speed, turbo: drive.turbo, flying: drive.flying, siren: drive.siren, bump: drive.bump, hopT: drive.hopT, honkT: drive.honkT, style: partsOf(drive.car).style, horn: drive.car.look?.horn ?? '', spraying: carFun.spraying } : null,
      boat: boat ? { speed: ocean.boat.speed, pos: ocean.boat.pos, len: ocean.boat.len, sub: !!subNow(), turbo: actions.turbo } : null,
      fly: f ? { kind: flyKind(), speed: f.speed, vy: f.vy, flap: f.flapT, turbo: actions.turbo && !f.landing, fire: !!f.dragon && actions.fire && !f.landing && !learnUi.open } : null, guest: jetRide || !!express!.on,
      train: { pos: train.cars[0].position, speed: room ? 0 : train.speed, on: onTrain && !!ride, stopped: !!train.at },
      rails: park.busy && park.riding && !!park.view().rail || home.ride?.kind === 'coaster', carried: park.riding || !!held?.view || !!ski.sleigh.on || drakes!.held, slide: home.ride?.kind === 'slide' || sky.ride === 'slide',
      race: race!.held ? race!.sound : null, reel: fishing.on && fishing.phase === 'reel' && fishing.hands.hold, grass: GRASSY(p), night: city.S.skyK?.night ?? 0,
      rain: weather.rain, snow: weather.snowy, storm: weather.storm, party: room ? 0 : music.party, cold: room ? 0 : coldAt(p.x, p.z), diving: under || !!deepRoom() && player.swimming, away: arcade.open, sea: oceanAt, fresh: (x, z) => waterAt(x, z) != null || wildWater(x, z) != null,
    });
  }
  /** One frame of game logic without drawing. */
  /** the water where the child is, and the floor under it */
  const feelWater = (pp = player.position) => {
    player.waterY = room ? (room as { waterAt?: (x: number, z: number) => number | null }).waterAt?.(pp.x, pp.z) ?? null : drive ? null : home.waterAt(pp.x, pp.z, pp.y) ?? seaside!.hotel.waterAt(pp.x, pp.z, pp.y) ?? ocean.mega.waterAt(pp.x, pp.z, pp.y) ?? wildDip(pp) ?? (pp.y > 5 || wildWater(pp.x, pp.z) != null ? null : waterAt(pp.x, pp.z)) ?? (oceanAt(pp.x, pp.z) ? tide.y : null);
    player.seaFloorY = room ? (room as { seaBed?: (x: number, z: number) => number | null }).seaBed?.(pp.x, pp.z) ?? null : drive || boat || ocean.mega.waterAt(pp.x, pp.z, pp.y) != null ? null : wildDip(pp) != null ? heightAt(pp.x, pp.z) : fleet.deepest(pp.x, pp.z, seaFloor(pp.x, pp.z));
  };
  function simulate(dt: number) {
    if (!city.ready && !busy) return; // a new place is still being made ready
    surfaceFog();
    runScenes(dt);
    // a learning screen is up: the pad drives it, the world ignores the controls
    // the world map: Tab or Select opens and closes it; Esc closes it too
    if (actions.map && !learnUi.open && !duel.active) worldMap.toggle();
    if (worldMap.open) {
      if (actions.pause || actions.back) worldMap.back();
      else if (input.usingPad) worldMap.nav({ ...actions, action: actions.action || (input.usualPad && actions.jump) }, dt);
      actions = { ...actions, moveX: 0, moveY: 0, run: false, jump: false, action: false, help: false, pause: false, back: false, rain: false, tool: 0, mission: false, lookX: 0, lookY: 0, zoom: 0 };
    }
    actions = { ...actions, map: false };
    if (flyNext) { flyWait -= dt; const how = stageTools.how(); if (!busy && !drive && !boat && !mounted && !player.seat && (how === 'foot' || how === 'swim')) { const pl = flyNext; flyNext = null; flyTo(pl); } else if (flyWait <= 0) flyNext = null; }
    if (hopNext) { hopWait -= dt; const how = stageTools.how(); if (!busy && !drive && !boat && !mounted && !player.seat && (how === 'foot' || how === 'swim')) { const pl = hopNext; hopNext = null; hop(pl); } else if (hopWait <= 0) hopNext = null; }
    if (actions.rain) { weather.hand(); actions = { ...actions, rain: false }; }
    // ○ or Esc puts the binoculars away and does nothing else
    if (binoc.on && (actions.back || actions.pause)) actions = { ...actions, back: false, pause: false, scope: true };
    // ○ on the pad: send Boo away, leave the game or screen, or get out of what you're in
    if ((actions.back || actions.pause) && train.driver && !learnUi.open) { driveTrain(false); actions = { ...actions, back: false, pause: false }; }
    if (actions.back) {
      const up = ghost.active || duel.active || learnUi.open, inRoom = !!room && (!player.seat || (room as { riding?: () => unknown }).riding?.() !== undefined) && !room.held, inside = !!drive || !!flight || boat || !!mounted || (!!player.seat && !ride && !onRide());
      // on a ride, in a race or with a fishing rod ○ does what Esc does
      const held = park.busy || !!race?.phase || fishing.on || !!robots?.held || !!sky.ride || !!seaside?.held;
      actions = { ...actions, back: false, pause: actions.pause || up || held, action: actions.action || (!up && inside && !held) };
      // off the bike, the scooter or the board first, then out of the room
      if (!up && !inside && !held && rides.on) rides.stop(); else if (!up && inRoom) { leave(); actions = { ...actions, action: false }; } else if (!up && !inside && !held && ghost.leads && !easy()) ghost.dismiss();
    }
    if (learnUi.escUsed || hud.escUsed) { learnUi.escUsed = hud.escUsed = false; actions = { ...actions, pause: false }; }
    if ((actions.pause || actions.back) && park.busy && !learnUi.open) { park.bail(); actions = { ...actions, pause: false, back: false, action: false }; }
    if ((actions.pause || actions.back) && seaside?.held && !learnUi.open) { const st = seaside.stays ? (tales?.stage.on ? tales.stage : saga?.stage)?.halt() : null; if (st) void missionButton.open(st); else seaside.bail(); actions = { ...actions, pause: false, back: false, action: false }; }
    if ((actions.pause || actions.back) && race?.phase && !learnUi.open) { race.bail(); actions = { ...actions, pause: false, back: false, action: false }; }
    // in a race the controls belong to the car, the look and the zoom too
    raceHands = { x: actions.moveX, y: actions.moveY, turbo: actions.turbo, lookX: actions.lookX, lookY: actions.lookY, zoom: actions.zoom, act: actions.action };
    if (race?.held) { if (learnUi.open) raceHands = { ...raceHands, x: 0, y: 0, turbo: false, act: false }; else actions = { ...actions, moveX: 0, moveY: 0, run: false, jump: false, action: false, help: false, turbo: false, hold: false, boost: false, tool: 0, wings: false, fire: false, scope: false }; actions = { ...actions, lookX: 0, lookY: 0, zoom: 0 }; }
    if ((actions.pause || actions.back) && fishing.on && !learnUi.open) { fishing.back(); actions = { ...actions, pause: false, back: false, action: false }; }
    if ((actions.pause || actions.back) && robots?.held) { robots.bail(); actions = { ...actions, pause: false, back: false, action: false }; }
    if ((actions.pause || actions.back) && sky.ride && !learnUi.open) { sky.bail(); actions = { ...actions, pause: false, back: false, action: false }; }
    if (easy() && actions.pause && !learnUi.open && !duel.active && ghost.active) { ghost.hush(); actions = { ...actions, pause: false }; }
    if (!easy() && actions.pause && !learnUi.open && !duel.active && (ghost.active || ghost.leads && !room && !tales?.stage.on)) { ghost.dismiss(); actions = { ...actions, pause: false }; }
    if (actions.pause && duel.active) duel.quit();
    else if (actions.pause && learnUi.open) { if (input.usingPad || learnUi.onQuit) learnUi.back(); } // a job, gate or trouble question quits like a game
    else if (actions.pause && room?.shot?.()) room.skip?.();
    else if (actions.pause && room && !input.usingPad) leave(); // Esc in a room: straight back outside
    else if (actions.pause && base.fly) base.skip(); // Esc: on to space at once
    else if (actions.pause && tales?.stage.on && !busy && !room) void missionButton.open(); // what was I doing? or stop it
    else if (actions.pause) openCare();
    if (learnUi.open) {
      if (dressing?.on) dressing.turn(actions.lookX);
      if (input.usingPad) learnUi.nav(actions, input.usualPad);
      actions = { ...actions, moveX: 0, moveY: 0, run: false, jump: false, action: false, help: false, tool: 0, mission: false };
    }
    if (actions.mission) { if (!busy && !duel.active && !care.active && performance.now() - learnUi.closedAt > 250) void missionButton.open(); actions = { ...actions, mission: false, tool: 0 }; }
    // the binoculars: Z or L2 holds them up; the same, E, ○ or Esc puts them away
    if (binoc.on) {
      if (actions.scope || actions.action || actions.back || actions.pause || !canLook()) { binoc.close(); player.mesh.visible = true; actions = { ...actions, action: false, back: false, pause: false }; }
      else { binoc.update(dt, actions, eyesAt()); player.mesh.visible = false; }
      actions = { ...actions, moveX: 0, moveY: 0, run: false, jump: false, hold: false, boost: false, help: false, tool: 0, lookX: 0, lookY: 0, zoom: 0 };
    } else if (actions.scope && canLook()) binoc.open(player.facing);
    actions = { ...actions, scope: false };
    learnUi.update(dt);
    { const q = room as { hands?: (h: Hands) => void } | null; q?.hands?.(busy || learnUi.open ? { ...NO_HANDS } : { x: actions.moveX, y: actions.moveY, run: actions.run, tap: actions.jump, hold: actions.hold, turbo: actions.turbo || actions.boost, fire: actions.fire || actions.help && input.usingPad, look: -actions.lookX, zoom: actions.zoom }); }
    lookedT = Math.abs(actions.lookX) > 0.004 ? 0 : lookedT + dt;
    cam.turn(actions.lookX, actions.lookY, actions.zoom);
    actions = { ...actions, lookX: 0, lookY: 0, zoom: 0 };
    if (!busy && !learnUi.open) balls!.press(actions);
    if (!busy && !learnUi.open) court!.press(actions); if (!busy) tabletop.buttons(actions); if (!busy && !learnUi.open) duo.press(actions);
    // the action button and the car buttons
    if (!busy && !duel.active && !care.active) {
      if (actions.action) { usable = current(); if (usable && (rides.on === 'board' || rides.on === 'skates' || rides.on === 'hover' || (rides.jet && !player.jetFlying))) rides.stop(); if (usable) sfx('tap'); usable?.use(); }
      if (!drive && input.usingPad && actions.tool) [openCloset, openPack, () => {}, () => music.toggle()][actions.tool - 1]();
      if (drive) {
        if (actions.tool) drive.tool(actions.tool);
        if (actions.wings && !carFun.spray(drive)) { if (!drive.wings()) { drive.hop(); learnUi.toast('This car has no wings. Look for one with little wings on its sides!', 3); } else if (drive.flying && !drive.landing) { sfx('chute', { vol: 0.6, rate: 1.4 }); hud.title('Wings out!'); sparkles.burst(drive.position.add(new THREE.Vector3(0, 1, 0)), 30, undefined, 4, 0.1, -1); } }
      }
      // walking off a chair: any push on the stick stands the child up
      else if (player.seat && !ride && !onRide() && !villages.riding && !ski.riding && !island.busy && !base.busy && !room?.flying && Math.hypot(actions.moveX, actions.moveY) > 0.5) standUp();
      if (drive && (drive.honkT > 0.85)) { crowd.startle(drive.position, 14); interact.startle(drive.position, 16); }
    }
    if ((flight && !flight.dragon || jetRide) && (actions.wings || (actions.help && input.usingPad)) && !learnUi.open) jumpOut();
    if (express!.on && actions.wings || express!.on && actions.help && input.usingPad) takeOver(express!.take()); else if (ski.sleigh.on && (actions.wings || actions.help && input.usingPad)) takeOver(ski.sleigh.take());
    if (ride && !busy && !learnUi.open && (actions.wings || actions.help && input.usingPad)) driveTrain(!train.driver);
    if (boat && !subNow() && !bigBoat() && !onFerry() && !fishing.on && !busy && !learnUi.open && (actions.wings || actions.help && input.usingPad)) fishFromBoat();
    fishing.hands = busy || learnUi.open ? { x: 0, y: 0, hold: false } : { x: actions.moveX, y: actions.moveY, hold: actions.hold };
    actions = { ...actions, action: false, tool: 0, wings: false };
    wayOut(dt, actions);
    if (easy()) { const open = guide.leg?.id === 'platform' && !ride && !!train.at && train.doors > 0.9 && train.at.deckSpot.distanceTo(player.position) < 12; if (open && !trainIn) ghost.tell('The train is here! Press E to get on!'); trainIn = open; }
    if (easy() && boat && guide.leg?.id.startsWith('moor')) { // at the pier of the island: how to get out
      const near = Math.hypot(guide.leg.p.x - ocean.boat.pos.x, guide.leg.p.z - ocean.boat.pos.z) < 20; if (near && !moored) ghost.tell('We made it! Press E to get out.'); moored = near;
    } else moored = false;
    if (easy() && !busy && !learnUi.open && !duel.active && !care.active && !worldMap.open && !player.climbing && !player.script && !seaside!.held && !race?.phase && !fishing.on && !subNow()) {
      const w = drive ? drive.heading : boat ? ocean.boat.yaw : null; actions = easyWay.steer(dt, actions, { at: drive ? drive.position : boat ? ocean.boat.pos : player.position, by: guideBy, guide, camYaw: cam.yaw, heading: w, speed: Math.abs(drive ? drive.speed : boat ? ocean.boat.speed : Math.hypot(player.vel.x, player.vel.z)), looks: lookedT < 0.1 });
    }
    if (actions.jump && player.grounded && !room && !busy && !drive && !flight && !boat && !onTrain && !player.seat && !desert.playing) desert.jumped();
    jumped ||= actions.jump;
    race!.update(dt, raceHands);
    const early = !!along.with; if (early) mates.update(dt); // (we sit in the friend's car: it moves first)
    acc += dt;
    while (acc >= STEP) {
      const pp = player.position;
      feelWater(pp); player.hopLow = !room;
      const wasWading = player.wade;
      train.wish = -1; trainWish(STEP); if (!ride) train.driver = null; railway.update(!!ride);
      drakes!.step(STEP); express!.step(STEP); robots!.step(STEP); if (!room) { roboMore.step(STEP); dinoMore.step(STEP); } train.update(STEP); train.setKid(ride ? player.mesh.position : null);
      airport.update(STEP);
      home.step(STEP, player); drift(STEP);
      villages.step(STEP); skiTurbo = !busy && actions.boost; ski.step(STEP); island.step(STEP); base.hands = { x: actions.moveX, y: actions.moveY, push: actions.turbo || actions.hold || actions.jump }; park.hands = { x: actions.moveX, y: actions.moveY, push: actions.turbo || actions.hold }; park.step(STEP); sky.hands = park.hands; sky.step(STEP); if (!room) { seaside!.hands = busy || learnUi.open ? { x: 0, y: 0, push: false } : { x: actions.moveX, y: actions.moveY, push: actions.hold, fire: actions.fire }; seaside!.step(STEP); } base.step(STEP); (room as any)?.tick?.(player);
      if (jetRide) { const sw = airport.seatWorld(); player.seat = { x: sw.p.x, y: sw.p.y, z: sw.p.z, facing: sw.facing }; player.update(STEP, actions, cam.yaw); }
      else if (flight) { flightStep(STEP, busy ? { ...actions, moveX: 0, moveY: 0 } : actions); player.update(STEP, actions, cam.yaw); }
      else if (boat) {
        ashoreT -= STEP; { const b = ocean.boat; if (b.anchor) { if (actions.moveY > 0.4 || actions.turbo) b.anchor = false; else if (Math.abs(b.speed) < 1.5) getOutOfBoat(); } }
        if (!boat) { player.update(STEP, actions, cam.yaw); } else {
        const sp = ocean.driveBoat(STEP, busy || fishing.on || giants.talking || player.script ? { ...actions, moveX: 0, moveY: 0, turbo: false } : actions, boatBlocked);
        if (!giants.lifts) player.seat = { x: sp.x, y: sp.y, z: sp.z, facing: fishing.on ? fishing.yaw : ocean.boat.yaw }; // Inky the octopus lifts the child out of the boat
        player.update(STEP, actions, cam.yaw); }
      }
      else if (drive) {
        const dp = drive.position; road.slip = drive.flying ? 0 : slipAt(dp.x, dp.z);
        const hit = drive.step(STEP, busy || invasion!.film ? { ...actions, moveX: 0, moveY: 0, turbo: false, hold: false } : actions, road);
        if (!drive.flying && Math.abs(drive.speed) > 1.5) { const s = Math.sign(drive.speed), h = drive.heading; dp.x += Math.sin(h) * s * 1.2; dp.z += Math.cos(h) * s * 1.2; seeThrough.push(dp, Math.sin(h) * s, Math.cos(h) * s); train.push(dp); }
        if (drive.turbo) { puffT -= STEP; if (puffT <= 0) { puffT = 0.05; sparkles.burst(drive.position.add(new THREE.Vector3(-Math.sin(drive.heading) * 3, 0.5, -Math.cos(drive.heading) * 3)), 2, [0xff8a3c, 0xffc928, 0xff5d73], 1.5, 0.14, 0); } }
        if (hit > 0.3) fx.dust(drive.position.clone().add(new THREE.Vector3(Math.sin(drive.heading) * 2.2, 0.6, Math.cos(drive.heading) * 2.2)), hit, 0xffffff);
        player.seat = drive.seat();
        player.update(STEP, actions, cam.yaw);
      } else {
        if (ride && !busy) {
          if (train.driver) { train.driver.go = learnUi.open ? 0 : actions.moveY; train.driver.fast = actions.turbo && !learnUi.open; }
          if (!ride.walk && Math.hypot(actions.moveX, actions.moveY) > 0.5) standOnTrain();
          if (ride.walk) trainWalk(STEP, train.driver ? { ...actions, moveX: 0, moveY: 0 } : actions);
          else { const sw = train.seatWorld(0, ride.seat); player.seat = { x: sw.p.x, y: sw.p.y, z: sw.p.z, facing: sw.facing }; }
        }
        player.noGrab = !!usable; player.canClimb = !room && !busy && !duel.active; player.climbEasy = pp.x < -240 || pp.z < -330 || pp.z > 700; player.steep = room || pp.y < 1 && pp.x > -228 ? 0 : slopeAt(pp.x, pp.z) > 0.12 && Math.abs(pp.y - heightAt(pp.x, pp.z)) < 0.6 ? Math.min(1, slopeAt(pp.x, pp.z) * 1.6) : 0;
        player.onSnow = !room && (weather.snow > 0.35 || inWild(pp.x, pp.z) && snowAt(pp.x, pp.z) > 0.45);
        player.iced = !room && year.ice > 0.6 && player.waterY != null && player.waterY < -1 && pp.z < 312 && Math.abs(pp.x) < 420 && waterAt(pp.x, pp.z) != null && wildWater(pp.x, pp.z) == null;
        player.slip = room ? room.slip?.(pp.x, pp.z) ?? 0 : player.iced ? 0.82 : player.wade > 0 ? 0 : slipAt(pp.x, pp.z);
        player.update(STEP, busy || duel.active || care.active || park.busy || sky.ride || drakes!.held || express!.held || robots!.held || race!.held || fishing.on || seaside!.held ? { ...actions, moveX: 0, moveY: 0, jump: false, hold: false } : seaside!.flipped ? { ...actions, moveX: -actions.moveX } : actions, cam.yaw);
      }
      deepRoom()?.pad(busy ? { ...actions, moveX: 0, moveY: 0, hold: false, fire: false, boost: false } : actions);
      world.step();
      room?.step(player);
      if (mounted && !seaside!.held) { const c = mounted, q = player.position; c.g.position.copy(q); c.facing = player.facing; c.g.rotation.y = c.facing; c.moveSpeed = Math.hypot(player.vel.x, player.vel.z); wild.pose(c, STEP, !player.grounded); }
      // bouncy mushrooms: land on one and BOING
      if (!room && !flight && player.grounded && !busy) { const q = player.position, cloud = drakes!.land.capAt(q.x, q.z, q.y), cy = cloud ?? wild.capAt(q.x, q.z, q.y); if (cy != null) { player.bounce(cloud != null ? 14.5 : mounted ? 17 : 15); sparkles.burst(q.clone().add(new THREE.Vector3(0, 0.3, 0)), 14, [0xff5ca8, 0xffffff, 0xffc928], 3, 0.08, -3); cam.kick(0.05, 0.2); } }
      actions = { ...actions, jump: false };
      acc -= STEP;
      if (!drive) feel(STEP, wasWading);
    }
    player.holding = !!room?.held || court!.practice.held || !room && (!!mission2?.carrying || !!tales?.stage.load?.visible || !!saga?.stage.load?.visible);
    if (room?.held) player.holdR = room.held.r; else if (court!.practice.held) player.holdR = 0.26; else if (player.holding) player.holdR = 0.5;
    along.place(dt); player.sync(dt);
    if (drive) { drive.sync(dt); player.mesh.scale.setScalar(0.85); }
    if (!room) { carFun.update(dt, drive, camera.position); lots!.update(dt, performance.now() / 1000, drive ? drive.position : player.position, camera.position, city.S.skyK?.night ?? 0); }
    // who the city reacts to: the child, the car they drive, or nobody while indoors
    const focus = drive ? drive.position : boat ? ocean.boat.pos : flight ? flight.pos : jetRide ? airport.view().p : room ? FAR : player.position;
    const fvel = drive ? drive.vel : player.vel;
    const hs = Math.hypot(fvel.x, fvel.z);
    // in a duel the world holds still around the two of them
    const wdt = dt; // (the world goes on for the other player)
    sharedSky!.update(dt);
    duel.tick(dt);
    care.tick(dt, !!room);
    // up in the air with a jetpack, a hero cape, a wave, a bubble or a parachute (or high up on a wall) nobody can walk along: friends and pets wait, and are back beside the child after landing
    if (player.grounded || player.swimming || player.seat || player.carry || player.script || player.mount) { airT = 0; airY = player.position.y; } else airT += dt;
    const aloft = !!player.sky || player.jetFlying || player.floatV != null || airT > 1.2 || airT > 0 && player.position.y - airY > 4.5; flying = aloft; petsWait = aloft || !!deepRoom()?.noPets() || !!player.sky || !!drive || onTrain || !!mounted || !!flight || jetRide || !!boat || player.swimming || onRide() || petsAway;
    if (babyT > 0 && (babyT -= dt) <= 0) { const n = parade!.count; parade!.set([]); if (n) { learnUi.toast('🏠 Your new baby runs home. Come and visit!', 4); speak('I will wait at home! Come and see me!', PET_VOICE); } }
    nursery?.update(dt, learner ? { name: learner.p.name, ids: babiesOf(learner.p), at: player.position, facing: player.facing, foot: !room && !petsWait && !player.seat } : null, camera.position, stageTools.ground, !room);
    pet?.update(dt, player, aloft || !!deepRoom()?.noPets() || !!player.sky || !!drive || onTrain || !!mounted || !!flight || jetRide || boat || player.swimming || onRide(), !!room || !!seaside!.held || petsAway, camera.position);
    if (pet?.news && pet.full && !busy && !duel.active && !care.active && !learnUi.open && !mounted && !room) { // the last step of growing up
      pet.news = false; const at = pet.pos.clone().add(new THREE.Vector3(0, 1.4, 0)); sparkles.burst(at, 90, [0xffe14d, 0xffffff, 0xff7ac8, 0x6fe3ff], 6, 0.16, -2); sparkles.firework(at.clone().add(new THREE.Vector3(0, 5, 0)));
      learnUi.toast(`⭐ ${pet.name} is big enough to ride! ⭐`, 5); speak('Look how big I am! Come here and climb on my head!', PET_VOICE);
    }
    if (pet3 && !(duel.active && pet3.mode === 'free')) pet3.update(dt, player, aloft || !!deepRoom()?.noPets() || !!player.sky || !!drive || onTrain || !!mounted || !!flight || jetRide || boat || player.swimming || onRide() || petsAway);
    if (pet2 && !(duel.active && pet2.mode === 'free')) pet2.update(dt, player, aloft || !!deepRoom()?.noPets() || !!player.sky || !!drive || onTrain || !!mounted || !!flight || jetRide || boat || player.swimming || onRide() || petsAway);
    { const p = parade!; p.moveTo(room ? room.scene : scene); p.away = aloft || !!room && !room.big || !!deepRoom()?.noPets() || !!player.sky || !!drive || onTrain || !!mounted || !!flight || jetRide || !!boat || player.swimming || onRide() || petsAway || !!player.seat; p.update(dt, player, camera.position, !!room); }
    if (mission) {
      pairM.update(); pairT.update(); if (!room) mission.update(dt, player.position, duel.active || learnUi.open);
      if (mission2) { mission2.how = boat ? 'boat' : flight?.plane ? 'plane' : drive ? 'car' : onTrain || flight || jetRide || mounted || onRide() || busy ? 'other' : 'foot'; if (!room) mission2.update(dt, duel.active || learnUi.open); }
      if (mission.partying || mission2?.partying) for (const w of crowd.all) if (!w.silly && !w.duel) w.silly = { kind: 'dance', t: 0, dur: 2.4 };
    }
    home.update(dt, !room && Math.hypot(focus.x + 66, focus.z - 66) < 420);
    cabin.update(dt); underGate.update(dt); if (!room) caveMouth!.update(dt, player.position);
    extras.update(dt, focus, !room && !learnUi.open && !busy && !drive && !flight); if (!room) court!.update(dt, focus, !learnUi.open && !busy && !drive && !flight && !boat); if (!room) balls!.update(dt, focus, !learnUi.open && !busy && !drive && !flight && !boat);
    {
      const riding = aloft || !!drive || onTrain || !!mounted || !!flight || jetRide || boat || player.swimming || onRide() || !!room;
      const free = !busy && !duel.active && !learnUi.open && !care.active && !riding && !worldMap.open && !binoc.on && !player.sky;
      if (!room) trouble.update(dt, focus, free && !friends.busy && !tales?.busy && !saga?.busy && !invasion!.busy);
      friends.update(dt, free && !player.sky && !invasion!.busy && !trouble.busy && !tales?.busy && !saga?.busy && !mission?.busy && !mission2?.busy, riding, (mission?.st.phase ?? 0) >= PHASE.MUD);
    }
    if (flight?.dragon && !busy) drakes!.breathe(flight.dragon, dt, actions.fire && !flight.landing && !learnUi.open, flight, under3); drakes!.update(dt, focus === FAR ? player.position : focus, camera.position, renderer.domElement.height, !!room);
    express!.update(dt, focus === FAR ? player.position : focus, camera.position); robots!.update(dt, focus === FAR ? player.position : focus, camera.position, !room && !flight); if (!room) { const at = focus === FAR ? player.position : focus; roboMore.update(dt, at, camera.position); dinoMore.update(dt, at, camera.position); }
    dino!.update(dt, room ? FAR : focus, city.S.skyK?.night ?? 0);
    libr!.update(dt, focus === FAR ? player.position : focus, camera.position, !room && !flight && !busy && !express!.held, city.S.skyK?.night ?? 0);
    raceIsle!.update(dt, focus === FAR ? player.position : focus, camera.position, city.S.skyK?.night ?? 0, !room && !drive && !flight && !boat && !onTrain && !jetRide && !onRide() && !player.seat);
    const afoot = !player.sky && !busy && !duel.active && !care.active && !drive && !flight && !boat && !mounted && !onTrain && !jetRide && !onRide() && !player.seat && !desert.playing, F = actions.fire && !learnUi.open, toyF = F && !toys!.live && !snacks!.on && !magic.on && !(player.swimming && sea.group.visible);
    const huge = giantI!.big, Fg = F && afoot && !toys!.live && !snacks!.on && !magic.on && !suits!.live && !heroes!.live;
    suits!.update(dt, afoot && !room && !snacks!.on && !huge, toyF && !huge, actions.hold, city.S.skyK?.night ?? 0, renderer.domElement.height);
    heroes!.update(dt, afoot && (!room || !!room.powers) && !snacks!.on && !huge, toyF, actions.hold, renderer.domElement.height);
    toys!.update(dt, afoot && !huge && (!room || !!room.powers) && !rides.on && !rides.jet && !snacks!.on && !player.holding, F, renderer.domElement.height);
    magic.update(dt, afoot && !huge && !room && !snacks!.on && !toys!.live && !tales!.stage.on, F, actions.moveX, actions.boost);
    snacks!.update(dt, afoot && !room && !huge, F && !magic.on && !huge, room ? FAR : focus, renderer.domElement.height, duel.active || learnUi.open);
    giantI!.update(dt, room ? FAR : focus, city.S.skyK?.night ?? 0, Fg);
    fleet.update(dt, focus === FAR ? player.position : focus, !!room); helis.update(dt, camera.position); travel.update(dt, camera.position, focus); if (!room) strays(dt, focus);
    packSki(); getabout.update(); rides.update(dt, !player.sky && (!room || !!room.wheels) && !busy && !duel.active && !drive && !flight && !boat && !mounted && !onTrain && !jetRide && (!onRide() || !!ski.ride.way) && !player.seat && !desert.playing, focus);
    fun.update(dt, player.position, !room && !drive && !flight && !boat && !onTrain && !jetRide && !onRide(), jumped);
    park.night = city.S.skyK?.night ?? 0; park.update(dt, room ? FAR : focus); sky.update(dt, room ? FAR : focus, !room && !drive && !flight && !onRide()); if (!room) { fronts.update(dt, cam.camera.position); tower.update(dt, cam.camera.position); slides.update(dt); } ski.update(dt, focus); snowballs.hush = fests.on; snowballs.update(dt, !room);
    villages.update(dt, focus, !room && !drive && !flight && !boat && !onTrain && !jetRide && !onRide(), jumped); jumped = false;
    island.update(dt, focus, !room && !drive && !flight && !boat && !onTrain && !jetRide && !onRide() && !player.seat);
    onlyByBoat();
    base.update(dt, focus, !room && !drive && !flight?.plane && !boat && !onTrain && !jetRide && !onRide() && !busy);
    if (!room) blocko!.update(dt); city.S.shade = blocko!.shade;
    seaside!.update(dt, performance.now() / 1000, room ? FAR : focus, city.S.skyK?.night ?? 0); homes.update(dt, performance.now() / 1000, room ? FAR : focus, city.S.skyK?.night ?? 0); if (!room) { aqua!.update(dt, performance.now() / 1000, focus); zoo!.update(dt, performance.now() / 1000, focus); horses!.update(dt, performance.now() / 1000, focus); if (actions.fire && !learnUi.open) horses!.power(); }
    tales!.stage.hidden = duel.active || learnUi.open || care.active || !!room || worldMap.open; tales!.stage.pause(invite.away && !surprises!.now); tales!.update(dt, !room); surprises!.update(dt, quiet()); saga!.stage.hidden = tales!.stage.hidden; saga!.update(dt, !room, !!tales!.stage.on || invite.away);
    { const story = !!tales!.busy || !!tales!.stage.on || !!saga!.busy || !!saga!.away || !!mission?.busy || !!mission2?.busy || !!fests.on || !!lots!.jobs.cur || !!race?.phase || !!base.fly, play = !!learner && !busy && !duel.active && !learnUi.open && !care.active && !worldMap.open && !binoc.on;
      invasion!.update(dt, { out: !room, story, play, calm: play && !story && !trouble.busy && !friends.busy && !desert.playing && !desert.dancing && !fishing.on && !toys!.live && !snacks!.on && (handsFree() || !!drive && !drive.flying && !seaside!.S.hold) }); }
    if (!room) seaRide.update(dt, focus === FAR ? player.position : focus, camera);
    if (!room) bigGrab.update(dt, focus, handsFree() && !learnUi.open);
    fests.update(dt, !room, duel.active || learnUi.open || !!busy); if (!room) wheel.update(dt);
    if (!room) stalls.update(dt, focus, duel.active || learnUi.open);
    awards!.update(dt, !busy && !learnUi.open && !duel.active && !mission?.busy && !mission2?.busy && !trouble.busy && !friends.busy && !fests.on && !tales!.busy && !saga!.busy && !race?.phase && !seaside!.S.hold && !base.fly && !(room?.name === 'SPACE' && (room as unknown as { mode: string }).mode !== 'moon'), room ? null : player.position);
    fishing.update(dt, player.position, !!room); market.update(dt, player.position, !!room);
    if (!room) { wild.update(dt, focus); ocean.mega.kid = busy || boat || flight || player.seat ? null : player; ocean.update(dt, focus); ocean.reef.carry(player, dt); ocean.reef.update(dt, focus, camera.position, camera.position.y < tide.y - 0.05 && !!oceanAt(camera.position.x, camera.position.z)); sea.update(dt, !busy && !giants.talking && !duel.active && !care.active && !boat && !flight && !drive && !mounted && !onTrain && !jetRide && !player.sky && !tales!.stage.on && !player.seat, actions.fire && !learnUi.open && !toys!.live && !magic.on && !(powers.id && !player.diving), camera); giants.update(dt, focus, true); } else { giants.update(dt, FAR, false); sea.update(dt, false, false, camera); }
    {
      const riding = !!drive || onTrain || !!mounted || !!flight || jetRide || boat || player.swimming || onRide() || !!player.seat, free = !busy && !duel.active && !learnUi.open && !care.active && !riding && !room && !worldMap.open && !binoc.on && !player.sky;
      const moving = Math.hypot(actions.moveX, actions.moveY) > 0.5;
      desert.update(dt, focus, free, moving && free, !!room, city.S.skyK ? city.S.skyK.night : 0);
      spots.update(dt, free && !tales?.stage.on); ninjas.update(dt, free && !invasion!.busy && !tales?.stage.on && !saga?.busy && !spots.close && !trouble.busy && !friends.busy && !mission?.busy && !mission2?.busy && !ghost.active && !desert.playing && !desert.dancing && (mission?.st.phase ?? 0) !== PHASE.MUD);
      critters.group.visible = !base.fly; critters.update(dt, focus, !room && !flight && !boat && !base.fly);
    }
    music.setQuiet(duel.active || storyBook.open || !!race?.phase, dt);
    // the town is busy wherever the child is: walkers, cars and riders from far away come here
    if (!room && (gatherT -= dt) <= 0) {
      gatherT = 0.2; const k: Gather = { x: focus.x, z: focus.z, fresh: Math.hypot(focus.x - gathered.x, focus.z - gathered.z) > 45, unseen }; gathered.copy(focus);
      if (!street.led) crowd.gather(k); city.S.life.gather(k); rides.gather(k);
    }
    streets(); crowd.update(dt, focus, fvel, (w, strength) => {
      if (duel.active) return; // nothing disturbs a child who thinks
      if (drive) { drive.speed *= 0.4; drive.bump = 0.4; fx.dust(w.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0.5, 0xffffff); return; }
      // bounce off the monster a little
      const p = player.position;
      const dx = p.x - w.pos.x, dz = p.z - w.pos.z, d = Math.hypot(dx, dz) || 1;
      player.knock((dx / d) * 4 * strength, (dz / d) * 4 * strength);
      fx.dust(new THREE.Vector3(p.x - dx / d * 0.4, p.y, p.z - dz / d * 0.4), 0.3 * strength, 0xffffff);
    }, drive ? 1.6 : 0);
    interact.update(dt, focus, hs, !drive && !room && focus.x * focus.x + focus.z * focus.z < 16 && player.wade > 0);
    cars.update();
    cars.tidy(wdt, drive ? drive.position : room ? new THREE.Vector3(roomDoor.door[0], 0, roomDoor.door[1]) : player.position, drive?.car ?? null);
    props.update(dt, room ? FAR : focus);
    fx.update(dt);
    tootT -= dt;
    sparkles.update(dt, cam.camera.quaternion, cam.camera.position);
    if (room) {
      const k = city.S.skyK;
      room.update(dt, player, k ? k.top : new THREE.Color(0x9fd4ff), k ? k.night : 0);
      room.steer?.(actions.moveX, actions.moveY); room.push = actions.turbo || actions.hold;
      const film = room.shot?.() ?? null;
      if (film) cam.film(film);
      else if (room.view) { const v = room.view() as { p: THREE.Vector3; h: number; v: number; far: number; q?: THREE.Quaternion; fast?: number }; if (v.q) cam.ride(dt, v.p, v.q, v.fast ?? 0); else cam.update(dt, v.p, v.h, v.v, v.far, true); }
      else cam.update(dt, player.position, player.facing, room.exit || room.big ? Math.hypot(player.vel.x, player.vel.z) : 0, room.exit ? 1.5 : 0);
      city.update(dt, new THREE.Vector3(roomDoor.door[0], 0, roomDoor.door[1]));
    } else {
      cam.rush = flight?.plane && !flight.landing && actions.turbo && !busy || boat && actions.turbo || rides.on && player.boosting || drive?.turbo ? 1 : 0;
      const film = lots!.shot() ?? seaside!.shot();
      if (binoc.on) { /* the binoculars hold the camera */ }
      else if (film) cam.film(film);
      else if (fishing.on) cam.film(fishing.shot()!);
      else if (race!.shot()) cam.film(race!.shot()!);
      else if (base.fly) cam.film(base.shot());
      else if (home.ride?.kind === 'coaster') cam.ride(dt, home.coaster.seat, home.coaster.q, Math.max(0, Math.min(1, (home.coaster.speed - 14) / 44)));
      else if (sky.ride === 'slide') cam.ride(dt, sky.seat, sky.eye, sky.speed);
      else if (seaside!.ride) cam.ride(dt, seaside!.ride.seat, seaside!.ride.eye, seaside!.ride.speed);
      else if (seaside!.view) { const v = seaside!.view; if (v.q) cam.ride(dt, v.p, v.q, v.fast ?? 0); else cam.update(dt, v.p, v.h, v.v, v.far, !!v.chase); }
      else if (park.games.busy) cam.film(park.games.shot3());
      else if (park.riding) { const v = park.view(); if (v.q && v.on) cam.ride(dt, v.p, v.q, v.fast ?? 0, v.rail, v.tip, v.turn); else { if (v.pitch != null && cam.manualT > 2.5) cam.pitch += (v.pitch - cam.pitch) * Math.min(1, dt * 2); cam.update(dt, v.p, v.h, v.v, v.far, v.chase); } }
      else if (home.ride) { const v = home.view(); cam.update(dt, v.p, v.h, v.v, v.far, false); }
      else if (jetRide) { const v = airport.view(); cam.update(dt, v.p.clone().add(new THREE.Vector3(0, 4, 0)), v.h, v.v, 24, !airport.parked); }
      else if (express!.held) { const v = express!.view(); cam.update(dt, v.p, v.h, v.v, v.far, true); }
      else if (robots!.held) cam.update(dt, player.position, player.facing, 0, 9);
      else if (drakes!.taxi) { const v = drakes!.view(); cam.update(dt, v.p, v.h, v.v, v.far, true); }
      else if (ski.sleigh.on) { const v = ski.sleigh.view(); cam.update(dt, v.p, v.h, v.v, v.far, true); }
      else if (flight) {
        if (flight.heli && (flight.landing || actions.boost)) cam.pitch += (0.62 - cam.pitch) * Math.min(1, dt * 1.6);
        if (flight.plane && !flight.ground) cam.pitch += (Math.max(0.08, 0.3 - flight.pitch * 0.6) - cam.pitch) * Math.min(1, dt * 1.5);
        cam.update(dt, flight.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), flight.yaw, Math.abs(flight.speed), flight.dragon ? 5.5 + 4.5 * flight.dragon.d.look.size : flight.ufo ? 12 : flight.heli ? 8 : flight.plane ? flight.plane.stats.cam : 9, true);
      }
      else if (subNow()) cam.update(dt, ocean.boat.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), ocean.boat.yaw, Math.abs(ocean.boat.speed), 3.4, true);
      else if (boat) cam.update(dt, ocean.boat.pos.clone().add(new THREE.Vector3(0, bigBoat()?.camUp ?? (onFerry() ? 5.4 : 0.8), 0)), ocean.boat.yaw, Math.abs(ocean.boat.speed), bigBoat()?.camFar ?? (onFerry() ? 11 : 3), true);
      else if (drive) cam.update(dt, drive.position, drive.heading, Math.abs(drive.speed), (drive.flying ? 4 : drive.turbo ? 3 : 1.5) + Math.max(0, drive.parts.half.z - 2.3) * 2.2, true);
      else if (ride && train.driver) { const v = train.view(); cam.update(dt, player.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)), v.h, train.speed, 5.5, true); }
      else if (ride && !ride.walk) { const v = train.view(); cam.update(dt, player.mesh.position, v.h, train.speed, 1.5); }
      else if (ride) cam.update(dt, player.mesh.position, player.facing, 0, -1.8);
      else if (onTrain) cam.update(dt, player.mesh.position, player.facing, 0, 1.0);
      else if (player.sky) { const s = player.sky; if (cam.manualT > 2.5) cam.pitch += ((s.open ? 0.42 : s.h > 80 ? 0.85 : 0.5) - cam.pitch) * Math.min(1, dt * 1.2); cam.update(dt, player.position.add(new THREE.Vector3(0, s.open ? 2.4 : 0, 0)), player.facing, 3, s.open ? 8 : 2.5, true); }
      else if (!duel.active && !care.active) magic.height > 8 && cam.manualT > 2.5 && (cam.pitch += (0.2 - cam.pitch) * Math.min(1, dt * 1.5)), cam.climb(dt, !!player.climbing || player.swinging || giants.close && (player.swimming || boat), player.position), cam.update(dt, tall() > 1.02 ? player.position.add(new THREE.Vector3(0, (tall() - 1) * 1.3 + powers.up, 0)) : suits!.size > 1 || snacks!.size !== 1 ? player.position.add(new THREE.Vector3(0, (Math.max(suits!.size, snacks!.size) - 1 + (snacks!.size < 1 ? snacks!.size - 1 : 0)) * 1.25, 0)) : player.position, player.facing, player.climbing ? 3 : tall() > 2 ? 0.6 + Math.min(1, Math.hypot(player.vel.x, player.vel.z)) : Math.hypot(player.vel.x, player.vel.z), player.climbing ? 2.2 : tall() > 1.02 ? (tall() - 1) * 3 : rides.on === 'moto' || rides.on === 'ebike' ? 2 : magic.height > 3 ? 3 + magic.height * 0.32 : player.jetFlying || player.flung ? 3 : suits!.size > 1 || snacks!.size !== 1 ? (snacks!.size < 1 ? (snacks!.size - 1) * 2.6 : Math.max(suits!.size, snacks!.size) - 1) * (snacks!.size < 1 ? 1 : 3.4) : suits!.on === 'spring' && !player.grounded ? 3 : rides.on || suits!.live && suits!.on === 'wheel' ? 0.8 : 0, !!player.climbing || rides.standing);
      city.update(wdt, focus);
      // trees, pillars and the train line fade out of the way between the camera and the child (or the car)
      ground.update(dt, focus, true);
      night.update(wdt, focus, camera, { night: (city.S.skyK?.night ?? 0) * (city.S.power === 1 ? 1 : THREE.MathUtils.lerp(city.S.power, 1, THREE.MathUtils.smoothstep(Math.max(Math.abs(focus.x), Math.abs(focus.z)), 200, 260))) * (park.lit < 1 && park.near < 200 ? park.lit : 1), foot: !drive && !boat && !flight && !jetRide && !mounted && !ride && !onTrain && !player.seat && !player.swimming, grounded: player.grounded, under: camera.position.y < OCEAN_Y && oceanAt(camera.position.x, camera.position.z) });
      const viewOf = drive ? drive.position : boat ? ocean.boat.pos : player.mesh.position; see.uMe.value.copy(viewOf).y += 1; see.uSee.value = 1;
      const picture = tales?.stage.on || saga?.stage.on || invasion?.film ? seaside?.S.hold?.shot?.() : null; // in a story the trees step out of the picture too
      if (giantI) giantI.view = picture ?? null; if (picture) seeThrough.update(dt, picture.at.clone(), camera.position, true, picture.wide); else seeThrough.update(dt, viewOf.clone().add(new THREE.Vector3(0, 1.2, 0)), camera.position, !ride && !onTrain && !jetRide && (!flight || flight.landing || flight.ground || !!flight.heli) && (!mounted || !!horses!.mine || onPet()) && (!onRide() || !!horses!.race.phase) && !ski.sleigh.on);
    }
    missionButton.hidden = !learner || !!invasion?.film || binoc.on || duel.active || learnUi.open || care.active || worldMap.open || !!base.fly || !(saga?.stage.on || tales?.stage.on) && (!!race?.phase || fishing.on || !!fests.on || onRide()); missionButton.update(dt);
    deco.update(dt, drive ? drive.position : player.position, city.S.skyK?.night ?? 0, !room, drive ? 0 : Math.hypot(player.vel.x, player.vel.z));
    year.update(dt, drive ? drive.position : player.position, drive ? (drive.flying ? 0 : Math.abs(drive.speed)) : player.grounded ? Math.hypot(player.vel.x, player.vel.z) : 0, camera.position, { out: !room && !sheltered && !lots!.under(camera.position) && !race!.covered && park.high.k < 0.2, night: city.S.skyK?.night ?? 0, landed: player.landed > 2, dry: isDry(player.position.x, player.position.z) || player.position.y < -4 || inDrake(player.position.x, player.position.z) || player.position.z > 470 || inVolcano(player.position) });
    weather.update(dt, city.S.life?.lastWt ?? 0, camera.position.clone().lerp(focus === FAR ? camera.position : focus, 0.5), !!room || !!saga?.away || lots!.under(camera.position) || seaside!.inside || race!.covered || sheltered, coldAt(focus.x, focus.z), cam.yaw + Math.PI);
    if (!room) drakes!.land.veil(scene.fog as THREE.FogExp2, city.S.skyMat.uniforms, camera.position, city.S.skyK?.night ?? 0);
    if (!room) park.high.veil(scene.fog as THREE.FogExp2, city.S.skyMat.uniforms, city.S.starMat, city.S.skyK?.night ?? 0, [city.S.rain, weather.flakes]);
    if (!room && magic.height > 3) (scene.fog as THREE.FogExp2).density *= 1 - 0.45 * Math.min(1, magic.height / 45); // from the top of the giant wave the child sees far
    if (!room) invasion!.veil(scene.fog as THREE.FogExp2, city.S.skyMat.uniforms, city.S, city.S.skyK?.night ?? 0);
    if (!room) saga?.veil?.(scene.fog as THREE.FogExp2, city.S.skyMat.uniforms, city.S.starMat, camera.position);
    underwater();
    raceHi?.update(dt, camera.position);
    // on an island, however the child got there: the way to the best thing on it
    if (!room && !busy && !onRide() && player.grounded && !drive && !boat && !flight) { const p = partAt(player.position); if (p !== isleNow) { const l = express!.lines.find((q) => q.id === p); if (l) l.onLand?.(); else if (express!.lines.some((q) => q.id === isleNow)) guide.clear('hint'); isleNow = p; } }
    { const door = room ? new THREE.Vector3(roomDoor.door[0], roomDoor.y ?? 0, roomDoor.door[1]) : null, kid = drive ? drive.position : boat ? ocean.boat.pos : flight ? flight.pos : player.position, at = door ?? (jetRide ? focus : kid), f = drive ? drive.heading : boat ? ocean.boat.yaw : flight ? flight.yaw : player.facing;
      const here = (room ? worldMap.areas.find((a) => a.room === room!.name && Math.abs(kid.x - a.x) < a.w * 0.6 && Math.abs(kid.z - a.z) < a.w * 0.5) : worldMap.areas.find((a) => !a.room && a.has(at))) ?? null;
      const by: By = deepRoom()?.inSub() ? 'air' : room ? (here && !player.carry && !player.seat && !player.script ? 'foot' : 'in') : drive ? (drive.flying ? 'air' : 'car') : flight || player.sky || rides.jet || player.jetFlying ? 'air' : boat || player.swimming ? 'boat' : ride || onTrain || jetRide || busy || onRide() || giants.talking || base.busy || island.busy || player.seat || player.carry ? 'ride' : 'foot';
      guideBy = by; worldMap.hideMini = !!invasion?.film || !!blocko?.filming || !!base.fly || !!saga?.away || !!race?.phase || binoc.on || !!room?.exit || duel.active || learnUi.open || care.active;
      guide.only = !!tales?.stage.on || !!lots?.jobs.cur; guide.view = camera; guide.fast = !!(drive || boat || flight || mounted || player.wheels || player.jetFlying); guide.update(dt, room && here ? kid : at, by, room && here ? room.scene : scene, room ? !!here : !base.fly && !race?.phase && !binoc.on && !duel.active, !!room);
      worldMap.update(dt, at, f, room && here ? kid : null, here);
      // Boo flies ahead on the same way
      const calm = !!learner && !busy && !invasion?.film && !duel.active && !care.active && !onRide() && !race?.phase && !fishing.on && !base.fly;
      ghost.update(dt, { kid, facing: f, size: giantI?.big ? giantI.size : 1, saddle: player.mount?.height ?? 0, by, guide, camera, clear: cam.probe!, ideas: ghostIdeas, show: calm && !binoc.on && !learnUi.open && !worldMap.open && (!room || !!here),
        free: calm && !invasion?.busy && !learnUi.open && !room && !drive && !ride && !onTrain && !mounted && !flight && !jetRide && !boat && !player.swimming, riding: calm && !learnUi.open && !room && (!!drive || boat || !!mounted || !!flight || onTrain || player.swimming) }); }
    chute.update(dt);
    // through the binoculars everything is drawn round the place they look at
    const eye = binoc.on ? cam.camera.position.clone().addScaledVector(binoc.dir(), 75) : cam.camera.position;
    facades.update(eye); Flock.eye.copy(eye);
    claim(); renew(); team.update(); powersStep(dt); together.update(); if (!early) mates.update(dt); along.update(dt); powers.after(); homes.after(); duo.update(dt); tabletop.update(dt, player.position);
    for (const g of offShot) g.visible = true; offShot.length = 0; culler.update(eye); wild.show(eye);
    { const f = tales?.stage.on || saga?.stage.on || invasion?.film ? seaside?.S.hold?.shot?.() : null; if (f) stepOut(f); }
    windows.update(city.S.skyK ? city.S.skyK.night : 0, city.S.power); decoU.uPow.value = city.S.power;
    hud.update(dt); filmMode(!!invasion?.film || !!blocko?.filming || !!base.fly || !!race?.phase || !!room?.shot?.());
  }

  const rideOuts = [offAnimal, landUsable, planeOut, boatOut, turtleOff, jetDown];
  function drawUi() {
    usable = busy || drive || duel.active || care.active || learnUi.open ? null : current();
    hud.prompt(usable && !usable.quiet ? usable.p : null, usable && !usable.quiet ? usable.verb() : '', camera, learnUi.toastEnd, !!usable && rideOuts.includes(usable));
    hud.how(giants.talking ? giants.how : room?.how?.() ? room.how() : fishing.on ? fishing.how() : seaside!.how ? seaside!.how : deepRoom() ? deepRoom()!.how() : race?.driving ? (race.free ? 'freerace' : 'race') : drive ? (drive.flying ? 'flycar' : drive.car.wings ? 'wingcar' : HOW_CAR[drive.parts.style] ?? 'car') : player.sky ? (player.sky.open ? 'chute' : 'sky') : player.climbing ? 'climb' : express!.held ? 'isleplane' : player.jetFlying && !suits!.live && !heroes!.live ? 'jet' : giantI!.big && !seaside!.S.hold ? 'giantbig' : snacks!.on ? snacks!.how : magic.on && !boat && !flight && !drive && !mounted && !onTrain ? magic.how : toys!.live ? toys!.how : suits!.live && !rides.on ? suits!.how : heroes!.live && !rides.on ? heroes!.how : rides.on ? rides.on : ride ? (train.driver ? 'traindrive' : 'train') : ski.sleigh.on ? 'isleplane' : boat ? (subNow() ? 'sub' : ocean.boat.len < 2 ? 'jetski' : ocean.boat.half > 2 ? 'bigboat' : 'boat') : jetRide ? (airport.parked ? null : 'jetride') : flight ? (flight.plane ? (flight.ground ? 'plane' : 'planeair') : flight.dragon ? 'dragon' : flight.heli ? 'heli' : flight.ufo ? 'ufo' : 'bird') : park.riding && park.how ? park.how : sky.ride === 'slide' ? 'slide' : mounted ? (horses!.mine ? 'horse' : 'animal') : player.swimming && !player.seat ? (sea.group.visible && !tales!.stage.on ? (sea.riding ? 'tubby' : player.diving ? 'seadive' : 'swim') : player.diving ? 'dive' : null) : null);
    hud.carPanel(drive ? [
      { id: 1, icon: '💡', label: 'Lights', on: drive.lights },
      drive.parts.siren ? { id: 2, icon: '🚨', label: 'Siren', on: drive.siren } : { id: 2, icon: '🌧️', label: 'Wipers', on: drive.wipers },
      { id: 3, icon: '📣', label: 'Honk', on: drive.honkT > 0 },
      drive.moves ? { id: 4, icon: drive.parts.ladder ? '🪜' : drive.parts.tip ? '🍬' : '🚪', label: drive.parts.ladder ? 'Ladder' : drive.parts.tip ? 'Tip the load' : 'Back doors', on: drive.outTo > 0 } : { id: 4, icon: '⬆️', label: 'Bounce', on: drive.hopT > 0 },
    ] : null);
    hud.hidden = binoc.on || duel.active || learnUi.open || care.active || worldMap.open;
  }

  /** water of a lake or river out in nature, if the child is in it (not flying or walking over it) */
  const wildDip = (p: THREE.Vector3) => { const y = wildWater(p.x, p.z); return y != null && p.y < y + 0.4 ? y : null; };
  // fixed-step physics, variable-rate rendering
  const STEP = 1 / 60;
  let frames = 0, acc = 0, last = performance.now(), lastReal = last, fps = 60;
  let actions: Actions = input.read();
  // a covered window: the game of this child goes on for the friend, without a picture; the child itself stands still (net/awake.ts)
  keepGoing(() => !!learner && (frames >= 4 || !!(window as any).__noLoop) && team.sits(true), (dt) => { last = lastReal = performance.now(); actions = { ...actions, moveX: 0, moveY: 0, lookX: 0, lookY: 0, zoom: 0, run: false, turbo: false, boost: false, hold: false, fire: false, jump: false, action: false, map: false, tool: 0, mission: false, wings: false, back: false, rain: false, help: false, pause: false }; simulate(dt); });
  function frame(now: number) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = Math.max(last, now);
    quality.frame(now - lastReal); lastReal = now;
    fps += (1 / Math.max(dt, 1e-3) - fps) * 0.05;
    padSetup.update();
    input.pedals = !!drive || boat && !subNow() || !!flight?.ground || !!race?.driving;
    desk.update(); quality.share = desk.same ? 2 : 1; music.silent = !desk.music;
    const a = input.read();
    if (padSetup.active) { a.moveX = a.moveY = 0; a.jump = a.action = a.help = a.pause = a.mission = false; a.tool = 0; a.lookX = a.lookY = a.zoom = 0; }
    // keep one-shot presses alive until a physics step consumes them
    actions = { ...a, jump: a.jump || actions.jump, action: a.action || actions.action, tool: a.tool || actions.tool, mission: a.mission || actions.mission, wings: a.wings || actions.wings, back: a.back || actions.back, rain: a.rain || actions.rain, lookX: a.lookX + actions.lookX, lookY: a.lookY + actions.lookY, zoom: a.zoom + actions.zoom };
    simulate(dt); sounds(dt);
    drawUi();
    renderer.info.reset();
    if (dressing?.on) dressing.render(dt); else if (!arcade.open) { quality.begin(); city.composer.render(dt); quality.end(); } // an arcade game covers the whole screen
    if (dbg.style.display === 'block') {
      const p = player.position;
      dbg.textContent = `fps ${fps.toFixed(0)}\n${voiceInfo()}\npos ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}\ngrounded ${player.grounded}\ncalls ${renderer.info.render.calls}\ntime ${(city.timeOfDay * 24).toFixed(1)}h  AO ${city.ao.enabled ? 'on' : 'off'}${room ? `\nroom ${room.name} (${room.theme})` : ''}${drive ? `\ncar ${drive.speed.toFixed(1)} m/s` : ''}`;
    }
    // the big monster on the loading screen opens its mouth once a few frames are out
    if (frames < 4 && ++frames === 4) (window as any).__open?.();
    if (!(window as any).__noLoop) requestAnimationFrame(frame); else (window as any).__open?.(true);
  }
  /** Before the first picture: everything the graphics card will ever need, so the game never has to wait for it (engine/warm.ts). */
  async function getReady() {
    simulate(1 / 60); const all = !(window as any).__noLoop || /[?&]warm/.test(location.search);
    photographer(renderer); if (all) {
      photograph(); await windows.load;
      // things that are only there now and then: rain, turbo flames, the rocket's fire, faded train pillars
      const p = player.position, undo = [weather.warm(), deco.warm(scene), year.air.warm(), warmDrive(scene, p), base.warm(), carFun.warm(p), warmBetween(scene)], faint = seeThrough.faint(), cloth = wardrobe(), others = Mates.warm(); scene.add(faint, cloth, others);
      await step('programs'); await buildPrograms(renderer, scene, camera, (k) => void step('programs', k));
      dressing ??= new DressingRoom(renderer, () => scene.environment as THREE.Texture | null); await dressing.warm(learner?.p.wear, cloth); scene.add(cloth);
      updateMatrices(scene); await step('send'); await sendAll(renderer, scene, camera, (k) => void step('send', k));
      city.paper.warm(() => city.composer.render(0));
      scene.remove(faint, cloth, others); for (const f of undo) f();
    }
    loaded(); last = lastReal = performance.now(); requestAnimationFrame(frame);
  }
  // the maps of the parts of the world
  { const D = (x: number, z: number) => V(DINO.x + x, DINO.z + z), k = drakes, d = dino, f = (q: { x: number; z: number }) => V(q.x, q.z);
    worldMap.areas = makeAreas({ park, zoo, animals: ANIMALS, robots, robo: roboMore.spots, valley: dinoMore.spots, who: WHO, dragons: k, puffGate: PUFF_GATE, egg: k.land.egg.position, mallow: DRAKE_SPOTS.mallow, lift: f(k.land.lift),
      dino: { nana: f(d.uses[0].p), prof: D(48, 30), sling: f(d.uses.find((u) => u.verb() === 'Fly over the volcano!')?.p ?? D(33, 61)), pier: f(D(8.6, 141)), tank: () => d.tank.pos, terry: () => d.terry.pos, tag: () => V(DINO.x + d.raptors[0].x, DINO.z + d.raptors[0].z) },
      giants: { who: (id) => { const g = giantI!.who(id as 'bob'); return V(GIANT.x + g.home[0], GIANT.z + g.home[1]); }, moe: V(giantI!.nose.x, giantI!.nose.z) },
      planes: airport.planes, helis: helis.list, terminal: airport.terminal, gate: airport.gate, lines: express.lines, dock: ocean.dockBase, boat: ocean.small.pos, subPier: V(SUB_PIER.x, SUB_PIER.z0 + 4), yacht: ocean.mega.g.position,
      dj: desert.spots.dj, band: desert.spots.band, stall: desert.spots.stall, floor: desert.spots.floor, sleigh: SLEIGH_HILL, hut: ski.hut, race: runAt(8).p }); }
  // the submarine is where the child left it
  { const q = worldMap.areas.find((a) => a.id === 'deep')!.places.find((o) => o.name === 'Submarine')!, dock = q.p, at = new THREE.Vector3(); Object.defineProperty(q, 'p', { get: () => { const s = deepRoom()?.sub.pos; return s ? at.copy(s).setY(deepFloor(s.x, s.z)).add(ROOM_ORIGIN) : dock; } }); }
  (window as any).game = { street, along, desk, quality, pads, railway, driveTrain, ridePet, under: (x: number, y: number, z: number) => under3(x, y, z).y, together, seaRide, grab: bigGrab, powers, sharedSky, team, mates, invite, things, homes, tabletop, grass: ground.grass,
    voiceInfo, say: speak, sounds, sfx, sfxLog, humming, soundsReady, windows, night, getabout, redress: () => dress(), newCar, dropCar, carFun, partsOf, lots, FIRES, underB: underGate.b, caveB: caveMouth.b, caveMouth, outOnTop,
    get raceHi() { return raceHi; }, nursery, newBaby, blocko, duo, RUN_LINE, runAt, dressKid, CATALOG, get awards() { return awards; }, tales, surprises, saga, invasion, parade, wiresNow, breathNow, brushNow, pullNow, horses, HTRAIL: HORSE_TRAIL, drakes, year, deco, fests, wheel, aqua, zoo, court, balls, robots, roboMore, libr, dino, dinoMore, giantI, heroes, arcade, GAMES, raceIsle, race, storyBook, shelves, suits, toys, snacks, seaside, express, snowballs, park, sky, slides, tower, playLift, helis, travel, binoc, jumpOut, feelWater, oceanAt, wildWater, waterAt, seaFloor, drifters, rides, ski, skiAt, skiNear, fun, villages, island, isle, facades, quick, desert, ninjas, spots, critters, home, goFloor, cabin, extras, stalls, flyUfo, trouble, friends,
    SPANS, missionButton, hop, flyTo, canHop, mapPlaces, fleet, sail, fishing, market, FISH, sea, giants, magic, get deep() { return deepRoom(); }, player, cam, scene, renderer, city, world, THREE, crowd, get mission() { return mission; }, get pet2() { return pet2; }, get pet3() { return pet3; }, get mission2() { return mission2; }, base, toSpace, towerB, trailAt, hAt: heightAt, makeQuestion, topics: TOPIC, topicQueue, fx, sparkles, train, weather, ghost, wild, airport, ocean, worldMap, guide, getInBoat, getOutOfBoat, get boat() { return boat; }, boardJet, leaveJet, flyPlane, getOutOfPlane, get jetRide() { return jetRide; }, heightAt, rideOn, flyOn, getOffAnimal, get mounted() { return mounted; }, get flight() { return flight; }, get ride() { return ride; }, liftUp, liftDown, getOn, getOffTrain, props, cars, buildings, hud,
    easyWay,
    get room() { return room; }, get drive() { return drive; }, get busy() { return busy; },
    current, enter, leave, getIn, getOut, duel, learnUi, care, music, get pet() { return pet; }, get learner() { return learner; },
    input,
    /** tests: read the real input devices and run frames with them */
    play(frames = 1) { for (let i = 0; i < frames; i++) { desk.update(); input.pedals = !!drive || boat || !!flight?.ground || !!race?.driving; actions = input.read(); simulate(1 / 60); sounds(1 / 60); } drawUi(); },
    /** tests: draw one frame (with window.__noLoop set, nothing draws on its own) */
    draw() { drawUi(); renderer.info.reset(); if (dressing?.on) dressing.render(1 / 60); else city.composer.render(1 / 60); },
    // test hook: run logic for `secs` at 60 Hz with fixed input, no drawing
    sim(secs: number, a: Partial<Actions>) {
      for (let i = 0; i < secs * 60; i++) { actions = { ...actions, moveX: 0, moveY: 0, run: false, turbo: false, boost: false, hold: false, fire: false, wings: false, ...a, jump: !!a.jump && i === 0, action: !!a.action && i === 0, map: !!a.map && i === 0, tool: i === 0 ? (a.tool ?? 0) : 0, lookX: i === 0 ? (a.lookX ?? 0) : 0, lookY: i === 0 ? (a.lookY ?? 0) : 0, zoom: i === 0 ? (a.zoom ?? 0) : 0 }; simulate(1 / 60); sounds(1 / 60); }
      drawUi();
    },
  };
  await getReady();
}

main();
