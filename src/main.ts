import * as THREE from 'three';
import { initPhysics } from './engine/physics';
import { Input } from './engine/input';
import { FollowCam } from './engine/camera';
import { Player } from './actors/player';
import { buildTestSquare } from './world/testSquare';
import { PadSetup } from './ui/padSetup';

async function main() {
  const app = document.getElementById('app')!;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  app.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#8fd0ff');
  scene.fog = new THREE.FogExp2('#a8dcff', 0.006);
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 800);

  scene.add(new THREE.HemisphereLight('#cfe8ff', '#5a7a3a', 1.1));
  const sun = new THREE.DirectionalLight('#fff2d6', 3);
  sun.position.set(30, 50, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -45; sc.right = sc.top = 45; sc.near = 1; sc.far = 150;
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  const { RAPIER, world } = await initPhysics();
  const { solids } = buildTestSquare(RAPIER, world, scene);
  const start = new THREE.Vector3(0, 0.2, 12);
  const player = new Player(RAPIER, world, scene, start);
  const cam = new FollowCam(camera, start);
  cam.occluders = solids;

  const input = new Input();
  const padSetup = new PadSetup(input);
  const dbg = document.getElementById('debug')!;
  addEventListener('keydown', (e) => { if (e.code === 'Backquote') dbg.style.display = dbg.style.display === 'block' ? 'none' : 'block'; });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  // fixed-step physics, variable-rate rendering
  const STEP = 1 / 60;
  let acc = 0, last = performance.now(), fps = 60;
  let actions = input.read();
  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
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
    sun.position.set(p.x + 30, 50, p.z + 20); sun.target.position.copy(p);
    cam.update(dt, p, player.facing, Math.hypot(player.vel.x, player.vel.z));
    renderer.render(scene, camera);
    if (dbg.style.display === 'block') {
      dbg.textContent = `fps ${fps.toFixed(0)}\npos ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}\ngrounded ${player.grounded}\ncalls ${renderer.info.render.calls}`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  (window as any).game = { player, cam, scene, renderer };
}

main();
