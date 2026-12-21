import RAPIER from '@dimforge/rapier3d-compat';

export type R = typeof RAPIER;

export async function initPhysics() {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  // After every step the library walks through every collider in the world to look for soft
  // bodies made inside the engine. We have thousands of colliders and no soft bodies.
  (world as any).mapNewSoftBodies = () => {};
  return { RAPIER, world };
}

/** Static box collider centred at (x, y, z) with half extents. */
export function staticBox(
  RAPIER: R, world: InstanceType<R['World']>,
  x: number, y: number, z: number, hx: number, hy: number, hz: number, rotY = 0,
) {
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z)
      .setRotation({ x: 0, y: Math.sin(rotY / 2), z: 0, w: Math.cos(rotY / 2) }),
  );
  world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz), body);
  return body;
}

export function staticCylinder(
  RAPIER: R, world: InstanceType<R['World']>, x: number, y: number, z: number, halfH: number, r: number,
) {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z));
  world.createCollider(RAPIER.ColliderDesc.cylinder(halfH, r), body);
  return body;
}
