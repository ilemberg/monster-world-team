// How the city reacts to the child: water you can wade in, birds that flutter off,
// cars that brake and that you bump into, palms that sway.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { RIVER, RIVER_W, riverDist, ribbon } from './v2/geo.js';
import type { R } from '../engine/physics';

type World = InstanceType<R['World']>;

export const FOUNTAIN_WATER_Y = 0.74;
const FOUNTAIN_R = 3.5;
export const RIVER_WATER_Y = -1.25;
const RIVER_BED_Y = -2.0;

/** Water surface height under (x, z), or null when there is no water there. */
export function waterAt(x: number, z: number): number | null {
  if (Math.hypot(x, z) < FOUNTAIN_R) return FOUNTAIN_WATER_Y;
  if (riverDist(x, z) < RIVER_W / 2 + 2) return RIVER_WATER_Y;
  return null;
}

export function buildInteract(scene: THREE.Scene, S: any, RAPIER: R, world: World) {
  // a river bed to wade on, so nobody falls through the water
  {
    const g = ribbon(RIVER, RIVER_W + 8, { y: RIVER_BED_Y }) as THREE.BufferGeometry;
    const verts = new Float32Array(g.attributes.position.array as ArrayLike<number>);
    const idx = new Uint32Array(g.index!.array as ArrayLike<number>);
    world.createCollider(RAPIER.ColliderDesc.trimesh(verts, idx)!);
  }

  // cars: solid boxes that follow the drawn cars
  const L = S.life;
  const cars = L.cars.map((c: any) => {
    c.g.rotation.order = 'YXZ';
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    world.createCollider(RAPIER.ColliderDesc.cuboid(1.0, 0.75, 2.25), body);
    return { c, body };
  });

  // birds on the plaza flutter up when the child comes close, then come back
  const home = new Map<any, { x: number; y: number; z: number }>();
  let player = new THREE.Vector3(), playerSpeed = 0;
  L.scare = (p: any, wt: number, dt: number) => {
    if (!home.has(p)) home.set(p, { x: p.g.position.x, y: p.y, z: p.g.position.z });
    const h = home.get(p)!;
    const d = Math.hypot(player.x - h.x, player.z - h.z), near = d < (playerSpeed > 5 ? 4.5 : 2.6) && Math.abs(player.y - h.y) < 2;
    p.away = p.away ?? 0;
    if (near && p.away === 0) { p.away = 0.001; p.ang = Math.atan2(h.x - player.x, h.z - player.z); }
    if (p.away > 0) {
      p.away += dt;
      // flutter up and circle while the child is close; land again when they've moved on
      const lift = Math.min(1, p.away / 0.8), leaving = d > 7 && p.away > 2.5;
      if (leaving) p.back = (p.back ?? 0) + dt; else p.back = 0;
      const ret = Math.min(1, (p.back ?? 0) / 1.6);
      const up = (1 - ret) * lift;
      const a = p.ang + p.away * 1.4, r = 3 * up;
      p.g.position.set(h.x + Math.sin(a) * r, h.y + up * (3.5 + Math.sin(p.away * 3) * 0.3), h.z + Math.cos(a) * r);
      p.g.rotation.y = a + Math.PI / 2;
      p.hd.rotation.x = -0.3 * up;
      // flap: squash the body quickly while airborne
      p.g.scale.set(1, 1 + Math.sin(wt * 40) * 0.12 * up, 1);
      if (ret >= 1) { p.away = 0; p.back = 0; p.g.position.set(h.x, h.y, h.z); p.g.scale.set(1, 1, 1); }
      return true;
    }
    return false;
  };

  // palms and bushes sway in the breeze
  const sway = { value: 0 };
  scene.traverse((o) => {
    const im = o as THREE.InstancedMesh;
    if (!im.isInstancedMesh || im.parent === scene) return;
    const m = im.material as THREE.MeshStandardMaterial;
    if (Array.isArray(m)) return;
    const frond = m.side === THREE.DoubleSide;
    const bush = m.color?.getHex() === 0x3fb56a;
    if (!frond && !bush) return;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSway = sway;
      sh.vertexShader = 'uniform float uSway;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
          float ph = ip.x * 0.37 + ip.z * 0.23;
          float h = ${frond ? 'max(0.0, position.y - 6.5)' : 'max(0.0, position.y - 0.6)'};
          float amp = ${frond ? '0.05' : '0.15'} * h * h;
          transformed.x += sin(uSway * 1.3 + ph) * amp + sin(uSway * 3.1 + ph * 2.0) * amp * 0.3;
          transformed.z += cos(uSway * 1.1 + ph) * amp * 0.7; }`);
    };
    m.needsUpdate = true;
  });

  let t = 0;
  function update(dt: number, p: THREE.Vector3, speed: number, inBasin: boolean) {
    t += dt; sway.value = t;
    player = p; playerSpeed = speed;
    L.player = p; L.basinBusy = inBasin;
    for (const { c, body } of cars) {
      const g = c.g, ry = g.rotation.y;
      body.setNextKinematicTranslation({ x: g.position.x, y: g.position.y + 0.85, z: g.position.z });
      body.setNextKinematicRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) });
    }
  }
  return { update };
}
