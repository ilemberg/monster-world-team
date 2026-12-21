import * as THREE from 'three';
import { initPhysics } from './engine/physics';
import { Input, type Actions } from './engine/input';
import { FollowCam } from './engine/camera';
import { Player } from './actors/player';
import { buildMonsterCity } from './world/monsterCity';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import { PadSetup } from './ui/padSetup';
import { buildProps } from './world/props';
import { buildCrowd } from './actors/crowd';
import { buildInteract, waterAt } from './world/interact';
import { Particles } from './fx/particles';
import { Hud } from './ui/hud';
import { buildRoom, type Room, type Usable } from './world/interiors';
import { buildCars, Drive } from './world/cars';

async function main() {
  const app = document.getElementById('app')!;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.info.autoReset = false;
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  app.appendChild(renderer.domElement);

  const { RAPIER, world } = await initPhysics();
  const city = await buildMonsterCity(renderer, RAPIER, world);
  const { scene, camera } = city;
  const props = buildProps(scene, RAPIER, world);
  const crowd = buildCrowd(scene, RAPIER, world);
  const interact = buildInteract(scene, city.S, RAPIER, world);
  const cars = buildCars(scene, city.S, RAPIER, world);
  const fx = new Particles(scene);
  const start = new THREE.Vector3(0, 0.5, 16);
  const player = new Player(RAPIER, world, scene, start);
  const cam = new FollowCam(camera, start);
  const ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  let drive: Drive | null = null;
  let room: Room | null = null, roomDoor: any = null;
  cam.probe = (from, dir, len) => {
    ray.origin = { x: from.x, y: from.y, z: from.z }; ray.dir = { x: dir.x, y: dir.y, z: dir.z };
    const hit = world.castRay(ray, len, true, undefined, undefined, player.collider, drive?.body);
    return hit ? hit.timeOfImpact : null;
  };

  const input = new Input();
  const padSetup = new PadSetup(input);
  const hud = new Hud(input);
  const dbg = document.getElementById('debug')!;
  const hudText = document.getElementById('hud')!;
  addEventListener('keydown', (e) => { if (e.code === 'Backquote') dbg.style.display = dbg.style.display === 'block' ? 'none' : 'block'; });
  addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyT') city.skipTime(120); // debug: jump ahead two minutes of the day
    if (e.code === 'KeyQ') city.ao.enabled = !city.ao.enabled;
  });

  // ---------- going in and out of buildings ----------
  let busy = false; // during a fade
  const buildings: any[] = city.S.buildings;
  function enter(b: any) {
    if (busy) return; busy = true;
    hud.fade(() => {
      const i = buildings.indexOf(b);
      room = buildRoom(RAPIER, world, b, i, scene.environment as THREE.Texture);
      roomDoor = b;
      room.onExit = () => leave();
      room.scene.add(player.mesh);
      const s = room.spawn;
      player.teleport(s.x, s.y, s.z, Math.PI);
      player.home.set(s.x, s.y + 1, s.z);
      city.show(room.scene);
      room.camera(0, s, camera, true);
      hud.title(b.name);
    }).then(() => { busy = false; });
  }
  function leave() {
    if (busy || !room) return; busy = true;
    hud.fade(() => {
      const b = roomDoor, r = room!;
      if (r.held) r.held = null;
      player.holding = false; player.seat = null;
      r.dispose(); room = null;
      scene.add(player.mesh);
      city.show(null);
      const x = b.door[0] + b.nx * 1.5, z = b.door[1] + b.nz * 1.5, f = Math.atan2(b.nx, b.nz);
      player.teleport(x, 0.3, z, f);
      player.home.set(0, 3, 16);
      cam.snap(new THREE.Vector3(x, 0.3, z), f + Math.PI);
    }).then(() => { busy = false; });
  }

  // ---------- getting in and out of cars ----------
  function getIn(car: any) {
    if (drive) return;
    drive = new Drive(RAPIER, world, car);
    player.setSolid(false);
    player.seat = drive.seat();
    player.holding = false;
    city.S.life.playerR = 1.2;
  }
  function getOut() {
    if (!drive) return;
    const d = drive, spot = d.exitSpot();
    d.leave();
    const g = d.car.g.position;
    if (!city.S.life.blockers.includes(g)) city.S.life.blockers.push(g);
    drive = null;
    player.seat = null; player.setSolid(true);
    player.teleport(spot.x, spot.y, spot.z, Math.atan2(spot.x - g.x, spot.z - g.z));
    city.S.life.playerR = 0;
  }

  // ---------- the action button: use whatever is nearest ----------
  const usableNow: Usable[] = [];
  const pickUsable: Usable = { p: new THREE.Vector3(), reach: 0, verb: () => 'Pick up', use: () => {} };
  const doorUsable: Usable = { p: new THREE.Vector3(), reach: 2.2, verb: () => 'Go in', use: () => {} };
  const carUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get in', name: 'car', use: () => {} };
  const standUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Stand up', use: () => {} };
  const throwUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Throw', use: () => {} };
  const outUsable: Usable = { p: new THREE.Vector3(), reach: 9, verb: () => 'Get out', use: () => getOut() };
  function standUp() {
    const st = player.seat; if (!st) return;
    player.seat = null;
    player.teleport(st.x + Math.sin(st.facing) * 0.75, st.y - 0.3, st.z + Math.cos(st.facing) * 0.75, st.facing);
  }
  /** The one thing the action button would use right now. */
  function current(): Usable | null {
    const p = player.position;
    if (drive) { outUsable.p.copy(drive.position).add(new THREE.Vector3(0, 2.6, 0)); return outUsable; }
    if (player.seat) { standUsable.p.copy(p).add(new THREE.Vector3(0, 1.9, 0)); standUsable.use = standUp; return standUsable; }
    if (room?.held) { throwUsable.p.copy(p).add(new THREE.Vector3(0, 2.1, 0)); throwUsable.use = () => { room!.throwHeld(player); player.holding = false; }; return throwUsable; }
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
      return best;
    }
    // outside: building doors and cars
    for (const b of buildings) {
      if (Math.abs(b.door[0] - p.x) > 4 || Math.abs(b.door[1] - p.z) > 4 || p.y > 2) continue;
      const q = new THREE.Vector3(b.door[0] + b.nx * 0.6, 0, b.door[1] + b.nz * 0.6), d = dist(q);
      if (d < doorUsable.reach && d < bd) { doorUsable.p.set(b.door[0] + b.nx * 0.3, 3.3, b.door[1] + b.nz * 0.3); doorUsable.name = b.name; doorUsable.use = () => enter(b); best = doorUsable; bd = d; }
    }
    const car = cars.nearest(p, 1.3);
    if (car) { const d = cars.gap(car, p.x, p.z) + 0.6; if (d < bd) { carUsable.p.copy(car.g.position).add(new THREE.Vector3(0, 2.7, 0)); carUsable.use = () => getIn(car); best = carUsable; bd = d; } }
    return best;
  }

  // footstep dust, landing puffs and splashes
  let stepT = 0;
  function feel(dt: number, wasWading: number) {
    const p = player.position, hs = Math.hypot(player.vel.x, player.vel.z);
    if (player.wade > 0.05 && wasWading === 0 && player.waterY != null) fx.splash(p, player.waterY, Math.min(1, Math.abs(player.vel.y) / 8 + 0.3));
    if (player.landed && player.wade === 0) fx.dust(p, Math.min(1, player.landed / 10));
    if (player.landed && player.wade > 0 && player.waterY != null) fx.splash(p, player.waterY, Math.min(1, player.landed / 8));
    stepT -= dt;
    if (player.grounded && hs > 1 && stepT <= 0) {
      if (player.wade > 0.05 && player.waterY != null) { fx.splash(p, player.waterY, 0.15 + hs / 30); stepT = 0.28; }
      else if (hs > 5.5) { fx.dust(p, 0.25); stepT = 0.22; }
    }
  }

  const FAR = new THREE.Vector3(1e5, -100, 1e5);
  let usable: Usable | null = null;
  /** One frame of game logic without drawing. */
  function simulate(dt: number) {
    // the action button and the car buttons
    if (!busy) {
      if (actions.action) { usable = current(); usable?.use(); }
      if (drive) { if (actions.tool) drive.tool(actions.tool); if (actions.jump) drive.honk(); }
      // walking off a chair: any push on the stick stands the child up
      else if (player.seat && Math.hypot(actions.moveX, actions.moveY) > 0.5) standUp();
      if (drive && (drive.honkT > 0.85)) { crowd.startle(drive.position, 14); interact.startle(drive.position, 16); }
    }
    actions = { ...actions, action: false, tool: 0 };
    acc += dt;
    while (acc >= STEP) {
      const pp = player.position;
      player.waterY = room || drive ? null : waterAt(pp.x, pp.z);
      const wasWading = player.wade;
      if (drive) {
        const hit = drive.step(STEP, busy ? { ...actions, moveX: 0, moveY: 0 } : actions);
        if (hit > 0.3) fx.dust(drive.position.clone().add(new THREE.Vector3(Math.sin(drive.heading) * 2.2, 0.6, Math.cos(drive.heading) * 2.2)), hit, 0xffffff);
        player.seat = drive.seat();
        player.update(STEP, actions, cam.yaw);
      } else {
        player.update(STEP, busy ? { ...actions, moveX: 0, moveY: 0, jump: false } : actions, room ? 0 : cam.yaw);
      }
      world.step();
      room?.step(player);
      actions = { ...actions, jump: false };
      acc -= STEP;
      if (!drive) feel(STEP, wasWading);
    }
    player.holding = !!room?.held;
    player.sync(dt);
    if (drive) { drive.lean(actions.moveX); drive.sync(dt); player.mesh.scale.setScalar(0.85); }
    // who the city reacts to: the child, the car they drive, or nobody while indoors
    const focus = drive ? drive.position : room ? FAR : player.position;
    const fvel = drive ? drive.vel : player.vel;
    const hs = Math.hypot(fvel.x, fvel.z);
    crowd.update(dt, focus, fvel, (w, strength) => {
      if (drive) { drive.speed *= 0.4; drive.bump = 0.4; fx.dust(w.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 0.5, 0xffffff); return; }
      // bounce off the monster a little
      const p = player.position;
      const dx = p.x - w.pos.x, dz = p.z - w.pos.z, d = Math.hypot(dx, dz) || 1;
      player.knock((dx / d) * 4 * strength, (dz / d) * 4 * strength);
      fx.dust(new THREE.Vector3(p.x - dx / d * 0.4, p.y, p.z - dz / d * 0.4), 0.3 * strength, 0xffffff);
    }, drive ? 1.6 : 0);
    interact.update(dt, focus, hs, !drive && !room && focus.x * focus.x + focus.z * focus.z < 16 && player.wade > 0);
    cars.update();
    cars.tidy(dt, drive ? drive.position : room ? new THREE.Vector3(roomDoor.door[0], 0, roomDoor.door[1]) : player.position, drive?.car ?? null);
    props.update(dt, room ? FAR : focus);
    fx.update(dt);
    if (room) {
      const k = city.S.skyK;
      room.update(dt, player, k ? k.top : new THREE.Color(0x9fd4ff), k ? k.night : 0);
      room.camera(dt, player.position, camera);
      city.update(dt, new THREE.Vector3(roomDoor.door[0], 0, roomDoor.door[1]));
    } else {
      if (drive) cam.update(dt, drive.position, drive.speed >= -0.5 ? drive.heading : drive.heading, Math.abs(drive.speed), 2.5);
      else cam.update(dt, player.position, player.facing, Math.hypot(player.vel.x, player.vel.z));
      city.update(dt, focus);
    }
    hud.update(dt);
  }

  function drawUi() {
    usable = busy || drive ? null : current();
    hud.prompt(usable ? usable.p : null, usable ? usable.verb() : '', usable?.name ?? '', camera);
    hud.carPanel(drive ? [
      { id: 1, icon: '💡', label: 'Lights', on: drive.lights },
      { id: 2, icon: '🌧️', label: 'Wipers', on: drive.wipers },
      { id: 3, icon: '📣', label: 'Honk', on: drive.honkT > 0 },
      { id: 4, icon: '⬆️', label: 'Bounce', on: drive.hopT > 0 },
    ] : null);
    hudText.style.display = drive ? 'none' : 'block';
  }

  // fixed-step physics, variable-rate rendering
  const STEP = 1 / 60;
  let acc = 0, last = performance.now(), fps = 60;
  let actions: Actions = input.read();
  function frame(now: number) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = Math.max(last, now);
    fps += (1 / Math.max(dt, 1e-3) - fps) * 0.05;
    padSetup.update();
    const a = input.read();
    if (padSetup.active) { a.moveX = a.moveY = 0; a.jump = a.action = a.help = a.pause = false; a.tool = 0; }
    // keep one-shot presses alive until a physics step consumes them
    actions = { ...a, jump: a.jump || actions.jump, action: a.action || actions.action, tool: a.tool || actions.tool };
    simulate(dt);
    drawUi();
    renderer.info.reset();
    city.composer.render(dt);
    if (dbg.style.display === 'block') {
      const p = player.position;
      dbg.textContent = `fps ${fps.toFixed(0)}\npos ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}\ngrounded ${player.grounded}\ncalls ${renderer.info.render.calls}\ntime ${(city.timeOfDay * 24).toFixed(1)}h  AO ${city.ao.enabled ? 'on' : 'off'}${room ? `\nroom ${room.name} (${room.theme})` : ''}${drive ? `\ncar ${drive.speed.toFixed(1)} m/s` : ''}`;
    }
    if (!(window as any).__noLoop) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  (window as any).game = {
    player, cam, scene, renderer, city, world, THREE, crowd, fx, props, cars, buildings, hud,
    get room() { return room; }, get drive() { return drive; }, get busy() { return busy; },
    current, enter, leave, getIn, getOut,
    /** tests: draw one frame (with window.__noLoop set, nothing draws on its own) */
    draw() { drawUi(); renderer.info.reset(); city.composer.render(1 / 60); },
    // test hook: run logic for `secs` at 60 Hz with fixed input, no drawing
    sim(secs: number, a: Partial<Actions>) {
      for (let i = 0; i < secs * 60; i++) { actions = { ...actions, moveX: 0, moveY: 0, run: false, ...a, jump: !!a.jump && i === 0, action: !!a.action && i === 0, tool: i === 0 ? (a.tool ?? 0) : 0 }; simulate(1 / 60); }
      drawUi();
    },
  };
}

main();
