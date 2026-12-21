// Physical props: colliders for the street furniture the city draws with instancing
// (palms, lamps, benches, hydrants, planters), and trash bins you can knock over.
import * as THREE from 'three';
import type { R } from '../engine/physics';
import { SOFT } from '../engine/thin';

const BIN_COLOR = 0x2f8f86;
const SOLID_BELOW = 2.5; // only the part of a prop below this height blocks the child

type World = InstanceType<R['World']>;

interface Bin { im: THREE.InstancedMesh; i: number; body: InstanceType<R['RigidBody']>; home: THREE.Matrix4; homePos: THREE.Vector3; scale: THREE.Vector3; baseOff: number; restT: number }

export function buildProps(scene: THREE.Scene, RAPIER: R, world: World) {
  const bins: Bin[] = [];
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  let made = 0;
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const im = o as THREE.InstancedMesh;
    if (!im.isInstancedMesh || im.parent === scene) return;
    const mat = im.material as THREE.MeshStandardMaterial;
    if (Array.isArray(mat) || mat.transparent || mat.side === THREE.DoubleSide) return;
    const lb = lowBox(im.geometry);
    if (!lb) return;
    const isBin = mat.color?.getHex() === BIN_COLOR;
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m4);
      m4.premultiply(im.parent!.matrixWorld);
      m4.decompose(p, q, s);
      e.setFromQuaternion(q, 'YXZ');
      const size = lb.getSize(new THREE.Vector3()).multiply(s), ctr = lb.getCenter(new THREE.Vector3()).multiply(s).applyQuaternion(q).add(p);
      if (size.y < 0.15 || lb.min.y * s.y > 0.6) continue;
      const round = Math.max(size.x, size.z) / Math.max(0.01, Math.min(size.x, size.z)) < 1.6;
      if (isBin) {
        const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(ctr.x, ctr.y, ctr.z).setLinearDamping(0.6).setAngularDamping(0.8).setCanSleep(true));
        world.createCollider(RAPIER.ColliderDesc.cylinder(size.y / 2, Math.max(size.x, size.z) / 2).setDensity(25).setFriction(0.7).setRestitution(0.15), body);
        const home = new THREE.Matrix4(); im.getMatrixAt(i, home);
        bins.push({ im, i, body, home, homePos: ctr.clone(), scale: s.clone(), baseOff: p.y - ctr.y, restT: 0 });
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      } else {
        const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(ctr.x, ctr.y, ctr.z)
          .setRotation({ x: 0, y: Math.sin(e.y / 2), z: 0, w: Math.cos(e.y / 2) }));
        const desc = round ? RAPIER.ColliderDesc.cylinder(size.y / 2, Math.max(size.x, size.z) / 2) : RAPIER.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2);
        world.createCollider(desc.setCollisionGroups(SOFT), body);
      }
      made++;
    }
  });
  console.info(`[props] ${made} prop colliders, ${bins.length} bins`);

  const bp = new THREE.Vector3(), bq = new THREE.Quaternion(), local = new THREE.Vector3();
  const dirty = new Set<THREE.InstancedMesh>();
  /** Copy bin bodies to their instances; tidy knocked-over bins once the child is far away. */
  function update(dt: number, player: THREE.Vector3) {
    for (const b of bins) {
      const t = b.body.translation();
      const moved = Math.hypot(t.x - b.homePos.x, t.z - b.homePos.z) > 0.05 || Math.abs(t.y - b.homePos.y) > 0.05;
      if (!moved && b.body.isSleeping()) continue;
      if (moved && Math.hypot(player.x - b.homePos.x, player.z - b.homePos.z) > 45 && Math.hypot(player.x - t.x, player.z - t.z) > 45) {
        b.restT += dt;
        if (b.restT > 5) {
          b.body.setTranslation({ x: b.homePos.x, y: b.homePos.y, z: b.homePos.z }, true);
          b.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
          b.body.setLinvel({ x: 0, y: 0, z: 0 }, true); b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
          b.im.setMatrixAt(b.i, b.home); dirty.add(b.im); b.restT = 0; continue;
        }
      } else b.restT = 0;
      const r = b.body.rotation();
      bq.set(r.x, r.y, r.z, r.w);
      // instance origin sits at the bin's base; the body sits at its centre
      local.set(0, b.baseOff, 0).applyQuaternion(bq);
      bp.set(t.x, t.y, t.z).add(local);
      m4.compose(bp, bq, b.scale);
      b.im.setMatrixAt(b.i, m4); dirty.add(b.im);
    }
    for (const im of dirty) im.instanceMatrix.needsUpdate = true;
    dirty.clear();
  }
  return { update, bins };
}

/** Bounding box of a geometry's vertices that sit below SOLID_BELOW. */
function lowBox(g: THREE.BufferGeometry) {
  const pos = g.attributes.position;
  if (!pos) return null;
  const b = new THREE.Box3(), v = new THREE.Vector3();
  let any = false;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (v.y > SOLID_BELOW) continue;
    b.expandByPoint(v); any = true;
  }
  return any ? b : null;
}
