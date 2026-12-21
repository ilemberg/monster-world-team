import * as THREE from 'three';
import { staticBox, staticCylinder, type R } from '../engine/physics';

/**
 * Placeholder square used to tune movement. The preview video's city, fountain
 * and wildlife replace this once that code is in the repo.
 */
export function buildTestSquare(RAPIER: R, world: InstanceType<R['World']>, scene: THREE.Scene) {
  const solids: THREE.Object3D[] = [];
  const std = (color: string, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough });

  // ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), std('#6fae5a', 0.95));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  staticBox(RAPIER, world, 0, -0.5, 0, 200, 0.5, 200);

  // plaza disc
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 0.12, 64), std('#d9c9a8', 0.7));
  plaza.position.y = 0.06;
  plaza.receiveShadow = true;
  scene.add(plaza);

  // fountain stand-in: basin rim you can jump onto, a central pillar
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.2, 0.7, 48), std('#9aa3b5', 0.5));
  basin.position.y = 0.35; basin.castShadow = basin.receiveShadow = true;
  scene.add(basin); solids.push(basin);
  staticCylinder(RAPIER, world, 0, 0.35, 0, 0.35, 4.1);
  const water = new THREE.Mesh(new THREE.CircleGeometry(3.7, 48), new THREE.MeshStandardMaterial({ color: '#3fb6e8', roughness: 0.1, metalness: 0.2 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.72;
  scene.add(water);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 3, 24), std('#e0b84a', 0.35));
  pillar.position.y = 2.2; pillar.castShadow = true;
  scene.add(pillar); solids.push(pillar);
  staticCylinder(RAPIER, world, 0, 2.2, 0, 1.5, 0.9);

  // a ring of blocky buildings with monster colours
  const colors = ['#f2506a', '#ffb347', '#7c5cff', '#22c1a4', '#ff7eb6', '#4aa3ff'];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const r = 34;
    const w = 9 + (i % 3) * 2, d = 9, h = 8 + ((i * 7) % 5) * 4;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(colors[i % colors.length], 0.75));
    b.position.set(x, h / 2, z); b.rotation.y = a;
    b.castShadow = b.receiveShadow = true;
    scene.add(b); solids.push(b);
    staticBox(RAPIER, world, x, h / 2, z, w / 2, h / 2, d / 2, a);
    // two eyes on each building, because it's a monster city
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), std('#ffffff', 0.3));
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), std('#111', 0.3));
      pupil.position.z = 0.8;
      eye.add(pupil);
      eye.position.set(s * w * 0.22, h * 0.35, -d / 2 - 0.2);
      eye.rotation.y = Math.PI;
      b.add(eye);
    }
  }

  // movement test pieces: steps, a ramp, crates to jump on
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3 * (i + 1), 1.2), std('#b88a5a'));
    s.position.set(12, 0.15 * (i + 1), -6 + i * 1.2); s.castShadow = s.receiveShadow = true;
    scene.add(s); solids.push(s);
    staticBox(RAPIER, world, 12, 0.15 * (i + 1), -6 + i * 1.2, 2, 0.15 * (i + 1), 0.6);
  }
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 10), std('#8a7bb8'));
  const tilt = 0.32;
  ramp.position.set(-12, 1.6, 0); ramp.rotation.x = tilt;
  ramp.castShadow = ramp.receiveShadow = true; scene.add(ramp); solids.push(ramp);
  const rb = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(-12, 1.6, 0)
    .setRotation({ x: Math.sin(tilt / 2), y: 0, z: 0, w: Math.cos(tilt / 2) }));
  world.createCollider(RAPIER.ColliderDesc.cuboid(2, 0.15, 5), rb);
  for (const [x, z, h] of [[8, 8, 1], [10, 10, 1.8], [12.5, 12, 2.6]] as const) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.6, h, 1.6), std('#c9813f'));
    c.position.set(x, h / 2, z); c.castShadow = c.receiveShadow = true;
    scene.add(c); solids.push(c);
    staticBox(RAPIER, world, x, h / 2, z, 0.8, h / 2, 0.8);
  }
  return { solids };
}
