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
    acc += dt;
    while (acc >= STEP) {
      player.update(STEP, actions, cam.yaw);
      world.step();
      actions = { ...actions, jump: false, action: false };
      acc -= STEP;
    }
    player.sync(dt);
    const p = player.position;
    cam.update(dt, p, player.facing, Math.hypot(player.vel.x, player.vel.z));
    city.update(dt, p);
    renderer.info.reset();
    city.composer.render(dt);
    if (dbg.style.display === 'block') {
      dbg.textContent = `fps ${fps.toFixed(0)}\npos ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}\ngrounded ${player.grounded}\ncalls ${renderer.info.render.calls}\ntime ${(city.timeOfDay * 24).toFixed(1)}h  AO ${city.ao.enabled ? 'on' : 'off'}`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  (window as any).game = { player, cam, scene, renderer, city, world, THREE };
}

main();
