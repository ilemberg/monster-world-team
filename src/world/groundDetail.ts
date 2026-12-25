// Close-up ground detail that follows the child: thick grass (grass.ts), little flowers, clover and
// pebbles scattered over the grass (outside the paved city), placed the same way every time
// for each spot, so they stay put as you walk. Only the patch around you is drawn.
import { BASE } from './spaceBase';
import * as THREE from 'three';
import { Grass } from './grass';
import { inDrake, pathDist, NESTS } from './drake/shape';
import { inDesert, inFun, PARTY_ROAD, heightAt, slopeAt, WILD, trailNear, atCave, bare, snowAt, skiNear, CABIN, wildWater, onRun } from './terrain';
import { parkGrass } from './park/ways';
import { seaFloor } from './ocean';
import { AIRPORT } from './airport';
// @ts-ignore preview code is plain JS
import { inMouth, riverDist } from './v2/geo.js';
// @ts-ignore preview code is plain JS
import { isClear, onCourt } from './v2/city.js';
import { UNDER_GATE } from './under/gate';

const CELL = 3, R = 54, PER = 9;
const hash = (x: number, z: number, k: number) => { let h = (x * 374761393 + z * 668265263 + k * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16; return ((h >>> 0) % 100000) / 100000; };

/** Is this a grassy spot (not road, city paving, sea, sand, river, runway, snow or cliff)? */
export function grassy(x: number, z: number) {
  if (Math.abs(x) < 236 && Math.abs(z) < 236) return false;
  if (x > 226 && Math.abs(z - BASE.z) < 5 && x < BASE.x1 || x > BASE.x0 && x < BASE.x1 && z > BASE.z0 && z < BASE.z1) return false; // the space base and its road
  if (x > AIRPORT.x0 - 6 && x < AIRPORT.x1 + 6 && z > AIRPORT.z0 - 6 && z < AIRPORT.z1 + 6) return false;
  if (inDesert(x, z) || (z < 0 && Math.abs(x - PARTY_ROAD.x) < 6)) return false;
  if (inFun(x, z) && !parkGrass(x, z)) return false;
  if (inDrake(x, z) && (pathDist(x, z) < 4 || heightAt(x, z) > 16 || slopeAt(x, z) > 0.35 || NESTS.some(([a, b, r]) => Math.hypot(x - a, z - b) < r))) return false;
  if (isClear(x, z) || seaFloor(x, z) != null) return false;
  if (riverDist(x, z) < 14 || inMouth(x, z, 6) || wildWater(x, z) != null) return false;
  const inWild = x > WILD.x0 && x < WILD.x1 && z > WILD.z0 && z < WILD.z1;
  if (inWild && x < -540 && x > -700 && z < -280 && z > -680 && trailNear(x, z).d < 3.5) return false; // the mission trail stays a dirt path
  if (inWild && (atCave(x, z) || bare(x, z) || onRun(x, z, 14))) return false;
  if (inWild) { const y = heightAt(x, z); if (y > 55 || slopeAt(x, z) > 0.45) return false; if ((y > 24 || Math.hypot(x - CABIN.x, z - CABIN.z) < 65 || (skiNear(x, z)?.d ?? 99) < 26) && snowAt(x, z) > 0.4) return false; }
  return true;
}

/** the lawns of the city park, short grass (v2/square.js): not the round stage, the basketball court or the mushroom's roots */
const lawn = (x: number, z: number) => z > 93.4 && z < 126.6 && Math.abs(x) > 5.6 && Math.abs(x) < 38.6 && Math.hypot(x, z - 110) > 13.2 && !(x > 9.5 && z > 97 && z < 121) && Math.hypot(x - UNDER_GATE.x, z - UNDER_GATE.z) > 2.6 && !onCourt(x, z);

export class GroundDetail {
  /** the thick grass itself */ readonly grass: Grass;
  private flowers: THREE.InstancedMesh;
  private clover: THREE.InstancedMesh;
  private pebbles: THREE.InstancedMesh;
  private cx = 1e9;
  private cz = 1e9;

  constructor(scene: THREE.Scene) {
    const max = Math.ceil((2 * R / CELL) ** 2) * PER;
    this.grass = new Grass(scene, { at: (x, z) => (this.cut(x, z) ? 0 : lawn(x, z) ? 0.7 : grassy(x, z) ? 1 : 0), y: (x, z) => heightAt(x, z) });
    const fl = new THREE.SphereGeometry(0.07, 6, 4).scale(1, 0.5, 1).translate(0, 0.28, 0);
    const stem = new THREE.CylinderGeometry(0.01, 0.01, 0.28, 3).translate(0, 0.14, 0);
    this.flowers = new THREE.InstancedMesh(fl, new THREE.MeshStandardMaterial({ roughness: 0.6 }), max / 3);
    const flowerStems = new THREE.InstancedMesh(stem, new THREE.MeshStandardMaterial({ color: 0x3f8f3a }), max / 3);
    this.flowers.userData.stems = flowerStems;
    const leaf = new THREE.CircleGeometry(0.06, 6); leaf.rotateX(-Math.PI / 2);
    const cl = new THREE.BufferGeometry().copy(leaf); // three round leaves = clover
    const parts = [0, 2.1, 4.2].map((a) => leaf.clone().translate(Math.cos(a) * 0.06, 0.03, Math.sin(a) * 0.06));
    const merged = new THREE.BufferGeometry(); const P: number[] = [], N: number[] = [];
    for (const p of parts) { const nn = p.toNonIndexed(); P.push(...(nn.attributes.position.array as any)); N.push(...(nn.attributes.normal.array as any)); }
    merged.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); merged.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); cl.dispose();
    this.clover = new THREE.InstancedMesh(merged, new THREE.MeshStandardMaterial({ color: 0x3f9e44, roughness: 0.8, side: THREE.DoubleSide }), max / 3);
    (this.clover.material as THREE.Material).userData.plant = 1;
    this.pebbles = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.08, 0).scale(1, 0.55, 1), new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.9 }), max / 4);
    for (const m of [this.flowers, flowerStems, this.clover, this.pebbles]) { m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.userData.detail = true; scene.add(m); }
  }

  private mown: { x: number; z: number; r: number }[] = [];
  /** no grass here until the function given back is called */
  mow(x: number, z: number, r: number) { const m = { x, z, r }; this.mown.push(m); this.cx = 1e9; this.grass.again(x, z, r); return () => { this.mown = this.mown.filter((q) => q !== m); this.cx = 1e9; this.grass.again(x, z, r); }; }
  private cut(x: number, z: number) { return this.mown.length > 0 && this.mown.some((m) => (m.x - x) ** 2 + (m.z - z) ** 2 < m.r * m.r); }

  update(dt: number, at: THREE.Vector3, show: boolean) {
    this.grass.update(dt, at, show);
    for (const m of [this.flowers, this.flowers.userData.stems, this.clover, this.pebbles]) m.visible = show;
    if (!show) return;
    const cx = Math.round(at.x / CELL), cz = Math.round(at.z / CELL);
    if (Math.abs(cx - this.cx) < 2 && Math.abs(cz - this.cz) < 2) return; // rebuild when you've moved a few metres
    this.cx = cx; this.cz = cz;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    const stems = this.flowers.userData.stems as THREE.InstancedMesh;
    let nf = 0, nc = 0, np = 0;
    const n = Math.ceil(R / CELL), FL = [0xffffff, 0xffd23f, 0xff7ab8, 0xb388ff, 0x7fd8ff, 0xff8a5c];
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      if (i * i + j * j > n * n) continue;
      const gx = cx + i, gz = cz + j;
      if (!grassy(gx * CELL, gz * CELL)) continue;
      const far = (i * i + j * j) / (n * n); // fewer, out at the edge
      for (let k = 0; k < PER; k++) {
        if (hash(gx, gz, k + 50) < far * 0.6) continue;
        const x = (gx + hash(gx, gz, k) - 0.5) * CELL, z = (gz + hash(gx, gz, k + 20) - 0.5) * CELL, y = heightAt(x, z) - 0.02;
        if (this.cut(x, z)) continue;
        const r = hash(gx, gz, k + 90), sc = 0.7 + hash(gx, gz, k + 7) * 0.9;
        m4.compose(p.set(x, y, z), q.setFromEuler(e.set(0, r * 6.28, 0)), s.set(sc, sc * (0.8 + r * 0.6), sc));
        if (r < 0.72) continue; // the grass has these places (grass.ts)
        if (r < 0.82 && nf < this.flowers.instanceMatrix.count) { this.flowers.setMatrixAt(nf, m4); stems.setMatrixAt(nf, m4); this.flowers.setColorAt(nf, c.set(FL[(hash(gx, gz, k + 3) * FL.length) | 0])); nf++; }
        else if (r < 0.93 && nc < this.clover.instanceMatrix.count) this.clover.setMatrixAt(nc++, m4);
        else if (np < this.pebbles.instanceMatrix.count) this.pebbles.setMatrixAt(np++, m4);
      }
    }
    this.flowers.count = nf; stems.count = nf; this.clover.count = nc; this.pebbles.count = np;
    for (const m of [this.flowers, stems, this.clover, this.pebbles]) m.instanceMatrix.needsUpdate = true;
    if (this.flowers.instanceColor) this.flowers.instanceColor.needsUpdate = true;
  }
}
