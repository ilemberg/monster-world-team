import * as THREE from 'three';
import { initPhysics } from './engine/physics';
import { Input } from './engine/input';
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
  const fx = new Particles(scene);
  const start = new THREE.Vector3(0, 0.5, 16);
  const player = new Player(RAPIER, world, scene, start);
  const cam = new FollowCam(camera, start);
  const ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  cam.probe = (from, dir, len) => {
    ray.origin = { x: from.x, y: from.y, z: from.z }; ray.dir = { x: dir.x, y: dir.y, z: dir.z };
    const hit = world.castRay(ray, len, true, undefined, undefined, player.collider);
    return hit ? hit.timeOfImpact : null;
  };

  const input = new Input();
  const padSetup = new PadSetup(input);
  const dbg = document.getElementById('debug')!;
  addEventListener('keydown', (e) => { if (e.code === 'Backquote') dbg.style.display = dbg.style.display === 'block' ? 'none' : 'block'; });
  addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyT') city.skipTime(120); // debug: jump ahead two minutes of the day
    if (e.code === 'KeyQ') city.ao.enabled = !city.ao.enabled;
  });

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

  /** One frame of game logic without drawing. */
  function simulate(dt: number) {
    acc += dt;
    while (acc >= STEP) {
      const pp = player.position;
      player.waterY = waterAt(pp.x, pp.z);
      const wasWading = player.wade;
      player.update(STEP, actions, cam.yaw);
      world.step();
      actions = { ...actions, jump: false, action: false };
      acc -= STEP;
      feel(STEP, wasWading);
    }
    player.sync(dt);
    const p = player.position;
    const hs = Math.hypot(player.vel.x, player.vel.z);
    crowd.update(dt, p, player.vel, (w, strength) => {
      // bounce off the monster a little
      const dx = p.x - w.pos.x, dz = p.z - w.pos.z, d = Math.hypot(dx, dz) || 1;
      player.knock((dx / d) * 4 * strength, (dz / d) * 4 * strength);
      fx.dust(new THREE.Vector3(p.x - dx / d * 0.4, p.y, p.z - dz / d * 0.4), 0.3 * strength, 0xffffff);
    });
    interact.update(dt, p, hs, p.x * p.x + p.z * p.z < 16 && player.wade > 0);
    props.update(dt, p);
    fx.update(dt);
    cam.update(dt, p, player.facing, Math.hypot(player.vel.x, player.vel.z));
    city.update(dt, p);
  }

  // fixed-step physics, variable-rate rendering
  const STEP = 1 / 60;
  let acc = 0, last = performance.now(), fps = 60;
  let actions = input.read();
  function frame(now: number) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = Math.max(last, now);
    fps += (1 / Math.max(dt, 1e-3) - fps) * 0.05;
    padSetup.update();
    const a = input.read();
    if (padSetup.active) { a.moveX = a.moveY = 0; a.jump = a.action = a.help = a.pause = false; }
    // keep one-shot presses alive until a physics step consumes them
    actions = { ...a, jump: a.jump || actions.jump, action: a.action || actions.action };
    simulate(dt);
    renderer.info.reset();
    city.composer.render(dt);
    if (dbg.style.display === "block") {
      const p = player.position;
      dbg.textContent = `fps ${fps.toFixed(0)}\npos ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}\ngrounded ${player.grounded}\ncalls ${renderer.info.render.calls}\ntime ${(city.timeOfDay * 24).toFixed(1)}h  AO ${city.ao.enabled ? 'on' : 'off'}`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  (window as any).game = {
    player, cam, scene, renderer, city, world, THREE, crowd, fx, props,
    // test hook: run logic for `secs` at 60 Hz with fixed input, no drawing
    sim(secs: number, a: Partial<typeof actions>) { for (let i = 0; i < secs * 60; i++) { actions = { ...actions, moveX: 0, moveY: 0, run: false, ...a, jump: !!a.jump && i === 0 }; simulate(1 / 60); } },
  };
}

main();
