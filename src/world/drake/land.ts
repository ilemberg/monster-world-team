// Dragon Land itself: the misty purple hills, the gate, pillars of rock with torches, rocks that
// float in the air with rainbow bridges between them, puffball trees, and clouds everywhere: a
// wall of them all round, low ones that drift about, bouncy ones and one that lifts you up.
import * as THREE from 'three';
import { groundTint } from '../grass';
import type { R } from '../../engine/physics';
import { SOFT, thin } from '../../engine/thin';
import { SMALL } from '../../engine/cull';
import { Kit, signTex } from '../kit';
import { DRAKE, DGATE, GREEN, CLOUD_MT, DPATH, PILLARS, FLOATS, drakeAt, drakeMesh, pathDist, cloudy, rough, inDrake } from './shape';
import { shine } from '../park/ride';
// @ts-ignore preview code is plain JS
import { T as TX } from '../v2/tex.js';

type World = InstanceType<R['World']>;
const T = TX as Record<string, THREE.Texture>, PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 4711; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }, rr = (a: number, b: number) => a + (b - a) * rnd();
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const RAINBOW = [0xff5d73, 0xff9f43, 0xffd84d, 0x5fd38a, 0x45b8f2, 0x9a7bff];
const ROCK = 0x7f7396, ROCK2 = 0x9789ac, MOSS = 0x7cc49a, LILAC = 0xb79be0;

/** Where things are: the dragons' homes, what they can breathe on, where the cloud lift goes. */
export const SPOTS = {
  ember: V(722, 0, -662), glacia: V(860, 0, -664), bubbles: V(690, 0, -560), king: V(CLOUD_MT.x, 0, CLOUD_MT.z - 3), mallow: V(764, 0, -604), pot: V(716, 0, -622), ice: V(868, 0, -676), bath: V(676, 0, -548), lift: V(801, 0, -604),
};
for (const [k, p] of Object.entries(SPOTS)) p.y = k === 'king' ? drakeAt(CLOUD_MT.x, CLOUD_MT.z) : drakeAt(p.x, p.z);
/** the top of each torch bowl */
export const TORCHES = PILLARS.map(([x, z, , h]) => V(x, drakeAt(x, z) + h + 2.2, z));
/** the bouncy clouds on the highest rock, and the five stars over them */
const BOUNCY = [[0, 0, 2.6], [4.6, 1.5, 2.2], [-4.2, 2.6, 2.3], [1.2, -5, 2.3], [-3.6, -3.6, 2.0]];

/** a column of rock with bumps all round */
function rockGeo(profile: [number, number][], seg = 18, bump = 0.16, id = 0) {
  const pos: number[] = [], idx: number[] = [], n = profile.length;
  profile.forEach(([r, y], j) => { for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU, k = 1 + (rough(Math.cos(a) * 2 + id * 3.7 + 20, Math.sin(a) * 2 + y * 0.24 + id) - 0.5) * 2 * bump * (j && j < n - 1 ? 1 : 0.4); pos.push(Math.cos(a) * r * k, y, Math.sin(a) * r * k); if (j < n - 1) { const p = j * seg + i, q = j * seg + (i + 1) % seg; idx.push(p, p + seg, q, q, p + seg, q + seg); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** paint every point of a finished geometry again: `f` changes the colour by where it is */
function tint(g: THREE.BufferGeometry, f: (c: THREE.Color, x: number, y: number, z: number, up: number) => void) { const p = g.attributes.position, c = g.attributes.color, n = g.attributes.normal, q = new THREE.Color(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(c as THREE.BufferAttribute, i); f(q, p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); c.setXYZ(i, q.r, q.g, q.b); } return g; }

// ---------- clouds ----------
const wind = { value: 0 }, mist = { value: new THREE.Color(0xd9cdf0) }, lit = { value: 1 };
/** Clouds melt into the mist at their edges, and thin out right in front of the camera. */
function cloudMat(moves: boolean) {
  const m = new THREE.MeshStandardMaterial({ color: 0xe9e2f4, roughness: 1, envMapIntensity: 0.6 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind; s.uniforms.uMist = mist; s.uniforms.uLit = lit;
    s.vertexShader = 'uniform float uWind; varying vec3 vC; varying vec3 vNN;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 cp = instanceMatrix * vec4(transformed, 1.0); float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17;
      ${moves ? 'cp.x += sin(uWind * 0.07 + ph) * 9.0; cp.z += cos(uWind * 0.055 + ph * 1.7) * 7.0; cp.y += sin(uWind * 0.3 + ph) * 0.5;' : 'cp.y += sin(uWind * 0.5 + ph) * 0.12;'}
      vec4 mvPosition = modelViewMatrix * cp; vC = mvPosition.xyz; vNN = normalize(normalMatrix * mat3(instanceMatrix) * objectNormal); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = 'uniform vec3 uMist; uniform float uLit; varying vec3 vC; varying vec3 vNN;\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      ${moves ? 'float cd = length(vC); if (cd < 26.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(11.0, 26.0, cd)) discard;' : ''}`)
      .replace('#include <opaque_fragment>', `float rim = 1.0 - abs(dot(normalize(vNN), normalize(vC))); outgoingLight = mix(outgoingLight * 0.55 + uMist * 0.5, uMist, smoothstep(0.35, 0.95, rim) * ${moves ? '0.9' : '0.4'});
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'drake-cloud' + moves; return m;
}
function cloudGeo(n: number, flat: number, id: number, fine = 3) {
  const k = new Kit(); let s = id; const q = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + q(), d = i ? 0.55 + q() * 0.6 : 0, r = i ? 0.42 + q() * 0.26 : 0.72; k.add(new THREE.IcosahedronGeometry(r, fine), 0xffffff, Math.cos(a) * d, (q() - 0.3) * 0.25, Math.sin(a) * d * 0.8, { sy: flat }); }
  const g = k.geo(); g.deleteAttribute('color'); return g;
}

export class DrakeLand {
  readonly group = new THREE.Group(); readonly clouds = new THREE.Group(); readonly box = new THREE.Box3(V(DRAKE.x0, -5, DRAKE.z0), V(DRAKE.x1, 90, DRAKE.z1));
  /** the flames on the pillars, and how big each one is (0 is out) */ readonly flames: THREE.InstancedMesh; readonly lit = TORCHES.map(() => 0);
  readonly mallow: THREE.Mesh; readonly egg = new THREE.Group(); readonly eggGlow: THREE.MeshStandardMaterial; readonly shell = new THREE.Group();
  readonly stars: { m: THREE.Mesh; got: boolean }[] = []; readonly caps: { x: number; y: number; z: number; r: number; w: number }[] = []; private capM!: THREE.InstancedMesh;
  /** the cloud that lifts you up: its height now, and the two ends */ readonly lift = { g: new THREE.Group(), x: 0, z: 0, y: 0, lo: 0, hi: 0 };
  /** the clouds close by, and the simpler ones for far away */ private cloudG = [cloudGeo(6, 0.72, 5), cloudGeo(6, 0.72, 5, 1)];
  private t = 0; private m4 = new THREE.Matrix4(); private bubblesM: THREE.InstancedMesh; readonly bridges: { a: THREE.Vector3; b: THREE.Vector3 }[] = [];

  constructor(scene: THREE.Scene, private RAPIER: R, private world: World) {
    this.group.name = 'dragon land'; this.clouds.name = 'dragon clouds'; scene.add(this.group, this.clouds); const g = this.group, body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const col = (d: InstanceType<R['ColliderDesc']>, soft = false) => { const c = world.createCollider(d, body); if (soft) { thin.add(c.handle); c.setCollisionGroups(SOFT); } return c; };
    const no = <M extends THREE.Object3D>(m: M) => { m.userData.noCollide = true; g.add(m); return m; };
    // ---------- the ground ----------
    { const { pos, idx } = drakeMesh(), n = pos.length / 3, c = new Float32Array(n * 3), uv = new Float32Array(n * 2), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
      const N = geo.attributes.normal, q = new THREE.Color(), grass = new THREE.Color(0x86c69a), lilac = new THREE.Color(0xa78fd6), deep = new THREE.Color(0x6f9fb0), rock = new THREE.Color(ROCK), pale = new THREE.Color(0xa99cbc), path = new THREE.Color(0xd3c3b6), plain = new THREE.Color(0x86c96c), tile = new THREE.Color(0xb39a6a);
      for (let i = 0; i < n; i++) {
        const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], nz = rough(x / 26, z / 26), up = N.getY(i), e = Math.min(x - DRAKE.x0, DRAKE.x1 - x, z - DRAKE.z0, DRAKE.z1 - z);
        q.copy(grass).lerp(lilac, ss(0.4, 0.62, nz) * 0.9).lerp(deep, ss(0.62, 0.4, rough(x / 11 + 40, z / 11)) * 0.35); q.lerp(plain, 1 - ss(0, 60, e));
        q.lerp(rock, ss(0.94, 0.8, up)).lerp(pale, ss(30, 66, y) * 0.55); q.lerp(path, (1 - ss(2.6, 5.2, pathDist(x, z))) * 0.9);
        const k = Math.hypot(x - CLOUD_MT.x, z - CLOUD_MT.z); if (y > 60) q.lerp(tile, 1 - ss(CLOUD_MT.top - 5, CLOUD_MT.top, k)); c.set([q.r, q.g, q.b], i * 3); uv.set([x / 6, z / 6], i * 2);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      groundTint({ x0: DRAKE.x0, z0: DRAKE.z0, cell: 5, nx: Math.round((DRAKE.x1 - DRAKE.x0) / 5), nz: Math.round((DRAKE.z1 - DRAKE.z0) / 5), col: c, all: true });
      const m = no(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, bumpMap: T.grassBump ?? null, bumpScale: 1.4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))); m.receiveShadow = true; scene.add(m); m.name = 'dragon ground'; (m.material as THREE.Material).userData.ground = 1; col(RAPIER.ColliderDesc.trimesh(pos, idx)!); }
    const rock = new Kit(), prop = new Kit(), glow = new Kit(), soft = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, bumpMap: T.rockBump ?? null, bumpScale: 0.8 });
    // ---------- pillars with a torch ----------
    PILLARS.forEach(([x, z, r, h], i) => {
      const y = drakeAt(x, z); rock.origin(x, y, z, i).add(rockGeo([[r * 1.75, -3], [r * 1.5, 1.5], [r * 1.08, h * 0.22], [r * 0.9, h * 0.5], [r * 0.94, h * 0.76], [r * 1.12, h - 0.7], [r * 1.04, h], [0.01, h + 0.05]], 20, 0.2, i), i % 2 ? ROCK : ROCK2);
      for (let q = 0; q < 6; q++) { const a = rnd() * TAU, d = r * 0.62; rock.ball(rr(0.5, 1.2), MOSS, Math.cos(a) * d, h + 0.05, Math.sin(a) * d, { sy: 0.42 }); }
      for (let q = 0; q < 5; q++) { const a = rnd() * TAU, u = rr(0.3, 0.85); rock.ball(rr(0.5, 1.1), q % 2 ? MOSS : LILAC, Math.cos(a) * r * 1.0, h * u, Math.sin(a) * r * 1.0, { sy: 0.5 }); }
      prop.origin(x, y + h, z).cyl(0.5, 0.85, 1.2, 0x5b5270, 0, 0.6, 0, {}, 12).cyl(1.65, 0.65, 1.0, 0xd9a13a, 0, 1.6, 0, {}, 20).add(new THREE.TorusGeometry(1.6, 0.17, 8, 24), 0xb87f2a, 0, 2.1, 0, { rx: PI / 2 }).ball(1.4, 0x3a3048, 0, 1.92, 0, { sy: 0.22 }); for (let q = 0; q < 4; q++) prop.cone(0.2, 0.75, 0xb87f2a, Math.cos(q * PI / 2) * 1.6, 2.4, Math.sin(q * PI / 2) * 1.6, {}, 8);
      col(RAPIER.ColliderDesc.cylinder(h / 2 + 1.5, r * 1.02).setTranslation(x, y + h / 2 - 1.5, z)); col(RAPIER.ColliderDesc.cylinder(0.9, 0.8).setTranslation(x, y + h + 0.9, z));
    });
    rock.origin(0, 0, 0); prop.origin(0, 0, 0);
    // ---------- floating rocks ----------
    FLOATS.forEach((f, i) => {
      const top: [number, number][] = [[0.01, 0.02], [f.r * 0.75, 0], [f.r, -0.5], [f.r * 0.98, -1.6], [f.r * 0.8, -4], [f.r * 0.5, -8], [f.r * 0.26, -12], [0.02, -15]]; rock.origin(f.x, f.y, f.z, i * 2).add(rockGeo(top.slice().reverse(), 22, 0.17, 30 + i), ROCK2);
      for (let q = 0; q < 16; q++) { const a = (q / 16) * TAU + rnd() * 0.3, r = f.r * rr(0.86, 1.0); rock.ball(rr(0.7, 1.5), q % 3 ? MOSS : LILAC, Math.cos(a) * r, -0.35, Math.sin(a) * r, { sy: 0.45 }); }
      for (let q = 0; q < 7; q++) { const a = rnd() * TAU, r = f.r * rr(0.3, 0.7), y = -4 - (1 - r / f.r) * 8, c = [0xb98aff, 0x6fd8f0, 0xff9ad8][q % 3], l = rr(1.6, 3.4); glow.add(new THREE.ConeGeometry(0.45, l, 6), c, f.x + Math.cos(a) * r, f.y + y - l * 0.3, f.z + Math.sin(a) * r, { rx: PI + rr(-0.3, 0.3), rz: rr(-0.3, 0.3) }); }
      col(RAPIER.ColliderDesc.cylinder(1.2, f.r * 0.97).setTranslation(f.x, f.y - 1.2, f.z)); col(RAPIER.ColliderDesc.cone(5.5, f.r * 0.8).setTranslation(f.x, f.y - 7.6, f.z).setRotation({ x: 1, y: 0, z: 0, w: 0 }));
    });
    rock.origin(0, 0, 0); { const [n, z, v] = FLOATS; this.bridge(col, n, z); this.bridge(col, z, v); }
    // ---------- the gate: two stone dragons holding a sign ----------
    { const x = DGATE.x, z = DGATE.z, y = drakeAt(x, z), ry = Math.atan2(DPATH[2][0] - x, DPATH[2][1] - z), stone = 0x8f86a6;
      for (const s of [-1, 1]) { prop.origin(x + Math.cos(ry) * s * 5.6, y - 0.3, z - Math.sin(ry) * s * 5.6, ry); prop.box(2.8, 1.4, 2.8, 0x6f6684, 0, 0.7, 0).box(2.4, 0.3, 2.4, stone, 0, 1.55, 0); // a base, then a neck that curls up and in
        const curl: [number, number][] = [[0.1, 2.2], [0.5, 3.4], [0.6, 4.6], [0.3, 5.7], [-0.4, 6.6]]; curl.forEach(([dx, h], i) => { prop.ball(1.05 - i * 0.1, stone, dx * s, h, 0, { sy: 0.95 }); prop.cone(0.26, 0.8, 0xd9a13a, (dx + 0.95 - i * 0.05) * s, h + 0.2, 0, { rz: -s * 1.1 }, 8); });
        prop.ball(0.95, stone, -0.9 * s, 7.1, 0, { sy: 0.85, sx: 1.1 }).ball(0.62, stone, -1.85 * s, 6.8, 0, { sy: 0.7, sx: 1.3 }).box(0.9, 0.1, 0.8, 0x3a3048, -1.95 * s, 6.56, 0); for (const e of [-1, 1]) { prop.cone(0.18, 1.1, 0xe2d3b4, -0.4 * s, 8.1, e * 0.45, { rz: -s * 0.6 }, 8); glow.ball(0.2, 0xffc23a, x + Math.cos(ry) * s * 5.6 + (-1.35 * s) * Math.cos(ry) + e * 0.62 * Math.sin(ry), y + 7.05, z - Math.sin(ry) * s * 5.6 + 1.35 * s * Math.sin(ry) + e * 0.62 * Math.cos(ry)); }
        prop.cyl(0.05, 0.05, 1.5, 0x3a3048, -2.3 * s, 5.8, 0.0, {}, 6); col(RAPIER.ColliderDesc.cuboid(1.4, 3.6, 1.4).setTranslation(x + Math.cos(ry) * s * 5.6, y + 3.4, z - Math.sin(ry) * s * 5.6).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) })); }
      prop.origin(0, 0, 0); const face = new THREE.MeshStandardMaterial({ map: signTex('DRAGON LAND', '#4a3a86', '#ffe27a', 1024, 220), roughness: 0.6 }), side = new THREE.MeshStandardMaterial({ color: 0xb87f2a, roughness: 0.6 }), sign = no(new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.42, 0.24), [side, side, side, side, face, face])); sign.position.set(x, y + 4.7, z); sign.rotation.y = ry; sign.castShadow = true; }
    // ---------- homes: a stone ring with a fire, an ice pond, a bubble bath, a throne ----------
    { const s = SPOTS.ember; for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.3; if (i === 3) continue; const x = s.x + Math.cos(a) * 6.4, z = s.z + Math.sin(a) * 6.4; rock.origin(x, drakeAt(x, z), z, i).ball(rr(0.8, 1.25), i % 2 ? ROCK : ROCK2, 0, 0.35, 0, { sy: 0.75 }); } rock.origin(0, 0, 0); prop.cyl(5.6, 5.9, 0.16, 0xc99a5e, s.x, s.y + 0.04, s.z, {}, 32); for (let i = 0; i < 60; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 5.4; prop.box(1.5, 0.05, 0.1, i % 2 ? 0xe0b878 : 0xb98548, s.x + Math.cos(a) * r, s.y + 0.14, s.z + Math.sin(a) * r, { ry: rnd() * PI, rz: rr(-0.06, 0.06) }); } }
    { const s = SPOTS.ice, p = drakeAt(s.x, s.z); glow.cyl(7.2, 7.2, 0.1, 0x7fb4d8, s.x, p + 0.1, s.z, {}, 40); for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU, h = rr(1.4, 4.2); if (Math.abs(Math.atan2(Math.sin(a - 0.95), Math.cos(a - 0.95))) < 0.55) continue; const x = s.x + Math.cos(a) * 8, z = s.z + Math.sin(a) * 8, y = drakeAt(x, z); glow.add(new THREE.ConeGeometry(0.6, h, 6), [0x9adcf5, 0x6fb8ee, 0xb6c8f8][i % 3], x, y + h * 0.42, z, { rz: Math.cos(a) * -0.3, rx: Math.sin(a) * 0.3 }).add(new THREE.ConeGeometry(0.38, h * 0.6, 6), 0x8fd0f2, x + 0.7, y + h * 0.24, z + 0.3, { rz: 0.35 }); col(RAPIER.ColliderDesc.cylinder(h / 2, 0.55).setTranslation(x, y + h / 2, z)); } }
    { const s = SPOTS.bath, y = drakeAt(s.x, s.z); prop.add(new THREE.TorusGeometry(5, 0.75, 12, 40), 0xe08fb4, s.x, y + 0.35, s.z, { rx: PI / 2 }); prop.cyl(4.9, 4.9, 0.5, 0x78cfd8, s.x, y + 0.42, s.z, {}, 36); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; prop.ball(0.3, [0xffd84d, 0x9a7bff, 0x5fd38a][i % 3], s.x + Math.cos(a) * 5, y + 1.05, s.z + Math.sin(a) * 5, {}); } for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; col(RAPIER.ColliderDesc.ball(0.75).setTranslation(s.x + Math.cos(a) * 5, y + 0.3, s.z + Math.sin(a) * 5)); } // a rubber duck for dragons
      prop.origin(s.x + 2.4, y + 0.75, s.z + 1.6, 2.2).ball(0.8, 0xffcf3a, 0, 0.35, 0, { sz: 1.25, sy: 0.8 }).ball(0.5, 0xffcf3a, 0, 1.1, 0.65).cone(0.2, 0.42, 0xff8a2a, 0, 1.05, 1.25, { rx: PI / 2, sx: 1.4 }).ball(0.08, 0x1c1626, 0.22, 1.24, 1.05).ball(0.08, 0x1c1626, -0.22, 1.24, 1.05).cone(0.3, 0.7, 0xffcf3a, 0, 0.7, -0.95, { rx: -0.9 }); prop.origin(0, 0, 0); }
    { const s = SPOTS.king; const y = s.y; prop.cyl(9, 9.6, 0.5, 0x5a4a7e, s.x, y + 0.1, s.z, {}, 40).cyl(7.6, 7.6, 0.56, 0xc9a04a, s.x, y + 0.12, s.z, {}, 40).cyl(7.2, 7.2, 0.6, 0x7a2f4a, s.x, y + 0.13, s.z, {}, 40); col(RAPIER.ColliderDesc.cylinder(0.22, 9).setTranslation(s.x, y + 0.2, s.z)); // gold and gems in heaps, and tall crystals behind the king
      for (let i = 0; i < 120; i++) { const a = PI + rr(0.1, PI - 0.1), r = rr(9.4, 12.6); prop.ball(rr(0.18, 0.42), rnd() < 0.75 ? 0xe8b23a : RAINBOW[(rnd() * 6) | 0], s.x + Math.cos(a) * r, y + rr(0.05, 0.9) * (1 - Math.abs(r - 11) / 2.6), s.z + Math.sin(a) * r, { sy: 0.7 }); }
      for (let i = 0; i < 9; i++) { const a = PI + (i + 0.5) / 9 * PI, h = 5 + Math.sin((i + 0.5) / 9 * PI) * 7; glow.add(new THREE.ConeGeometry(1.0, h, 6), [0xb98aff, 0xff9ad8, 0x6fd8f0][i % 3], s.x + Math.cos(a) * 14, y + h * 0.4, s.z + Math.sin(a) * 14, { rz: -Math.cos(a) * 0.16, rx: Math.sin(a) * 0.16 }); col(RAPIER.ColliderDesc.cylinder(h / 2, 0.8).setTranslation(s.x + Math.cos(a) * 14, y + h / 2, s.z + Math.sin(a) * 14)); } }
    { const z = FLOATS[1]; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.4; if (i % 4 === 1) continue; prop.cyl(0.09, 0.13, 5.4, 0x8d93a8, z.x + Math.cos(a) * 9.6, z.y + 2.7, z.z + Math.sin(a) * 9.6, {}, 8); glow.ball(0.34, i % 2 ? 0xffe14d : 0xb98aff, z.x + Math.cos(a) * 9.6, z.y + 5.5, z.z + Math.sin(a) * 9.6); } prop.cyl(4.6, 4.9, 0.3, 0x5a4a86, z.x, z.y + 0.1, z.z, {}, 32).cyl(4.0, 4.0, 0.34, 0xe8c23a, z.x, z.y + 0.1, z.z, {}, 32).cyl(3.6, 3.6, 0.38, 0x5a4a86, z.x, z.y + 0.1, z.z, {}, 32); col(RAPIER.ColliderDesc.cylinder(0.13, 4.7).setTranslation(z.x, z.y + 0.13, z.z)); }
    // ---------- things to roast: a giant marshmallow, a pot of popcorn ----------
    { const s = SPOTS.mallow, y = drakeAt(s.x, s.z); prop.cyl(0.16, 0.22, 7.2, 0x8a5a36, s.x, y + 3.4, s.z, {}, 10); for (const a of [0.4, 2.5, 4.6]) prop.cyl(0.12, 0.16, 2.6, 0x8a5a36, s.x + Math.cos(a) * 0.8, y + 0.9, s.z + Math.sin(a) * 0.8, { rz: Math.cos(a) * 0.62, rx: -Math.sin(a) * 0.62 }, 8); col(RAPIER.ColliderDesc.cylinder(3.5, 0.3).setTranslation(s.x, y + 3.5, s.z), true);
      const k = new Kit(); k.cyl(1.35, 1.35, 1.9, 0xffffff, 0, 0, 0, {}, 32).add(new THREE.TorusGeometry(1.1, 0.27, 12, 32), 0xffffff, 0, 0.92, 0, { rx: PI / 2 }).add(new THREE.TorusGeometry(1.1, 0.27, 12, 32), 0xffffff, 0, -0.92, 0, { rx: PI / 2 }).cyl(1.12, 1.12, 2.3, 0xffffff, 0, 0, 0, {}, 32); this.mallow = no(k.mesh(g, { color: 0xe6e2d6, roughness: 0.9 })); this.mallow.position.set(s.x, y + 5.9, s.z); }
    { const s = SPOTS.pot, y = drakeAt(s.x, s.z); prop.add(new THREE.SphereGeometry(2.1, 28, 14, 0, TAU, PI * 0.32, PI * 0.6), 0x4a4560, s.x, y + 2.0, s.z).add(new THREE.TorusGeometry(1.78, 0.2, 10, 32), 0x6a6486, s.x, y + 3.15, s.z, { rx: PI / 2 }).cyl(1.75, 1.75, 0.2, 0xf0c93a, s.x, y + 2.8, s.z, {}, 28); for (let i = 0; i < 40; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 1.55; prop.ball(0.17, i % 3 ? 0xf0c93a : 0xe8a92a, s.x + Math.cos(a) * r, y + 2.93, s.z + Math.sin(a) * r, { sy: 1.3 }); } for (let i = 0; i < 3; i++) { const a = i * 2.1; prop.cyl(0.13, 0.16, 1.2, 0x4a4560, s.x + Math.cos(a) * 1.4, y + 0.45, s.z + Math.sin(a) * 1.4, {}, 8); } col(RAPIER.ColliderDesc.cylinder(1.5, 1.9).setTranslation(s.x, y + 1.5, s.z)); }
    // ---------- the nest with the golden egg ----------
    { const n = FLOATS[0], x = n.x + 2, z = n.z + 3; for (let i = 0; i < 70; i++) { const a = rnd() * TAU, u = rnd(), r = 3.4 + u * 0.8; prop.box(2.6, 0.17, 0.2, [0xb98548, 0x8a5a36, 0xd9a866][i % 3], x + Math.cos(a) * r, n.y + 0.15 + u * 1.0, z + Math.sin(a) * r, { ry: -a + PI / 2 + rr(-0.35, 0.35), rz: rr(-0.16, 0.16) }); } prop.cyl(3.4, 3.4, 0.2, 0xe0b878, x, n.y + 0.1, z, {}, 28); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; if (i === 9 || i === 10) continue; col(RAPIER.ColliderDesc.ball(0.7).setTranslation(x + Math.cos(a) * 3.8, n.y + 0.35, z + Math.sin(a) * 3.8)); }
      this.eggGlow = new THREE.MeshStandardMaterial({ color: 0xe0a93a, roughness: 0.32, metalness: 0.35, emissive: 0xff7a1f, emissiveIntensity: 0 }); const e = new THREE.Mesh(new THREE.SphereGeometry(1.1, 36, 26), this.eggGlow), dots = new Kit(); e.scale.y = 1.32; e.castShadow = true; this.egg.add(e); for (let i = 0; i < 26; i++) { const v = -0.8 + (i / 26) * 1.7, a = i * 2.4, r = Math.sqrt(Math.max(0, 1 - v * v)) * 1.1; dots.add(new THREE.SphereGeometry(0.2 - Math.abs(v) * 0.06, 10, 8), i % 2 ? 0xff9ad8 : 0x9a7bff, Math.cos(a) * r, v * 1.45, Math.sin(a) * r, { sx: 0.6, sz: 0.6 }); } dots.mesh(this.egg, { roughness: 0.4 }); this.egg.position.set(x, n.y + 1.6, z); this.egg.userData.noCollide = true; g.add(this.egg);
      const h = new Kit(); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.2, r = rr(1.2, 2.3); h.add(new THREE.SphereGeometry(0.8, 10, 6, 0, 1.3, 0.6, 1.0), 0xe0a93a, Math.cos(a) * r, rr(-0.4, 0), Math.sin(a) * r, { rx: rr(-0.7, 0.7), ry: a, rz: rr(-0.5, 0.5) }); } h.mesh(this.shell, { side: THREE.DoubleSide, roughness: 0.4 }); this.shell.position.set(x, n.y + 0.4, z); this.shell.visible = false; g.add(this.shell); }
    // ---------- bouncy clouds with stars above ----------
    { const v = FLOATS[2]; for (const [dx, dz, r] of BOUNCY) this.caps.push({ x: v.x + dx, y: v.y + 0.75, z: v.z + dz, r: r * 0.95, w: 0 }); this.capM = no(new THREE.InstancedMesh(cloudGeo(7, 0.6, 9), cloudMat(false), BOUNCY.length)); this.capM.receiveShadow = true; this.capM.frustumCulled = false; this.capM.userData.noHide = true; for (const c of this.caps) col(RAPIER.ColliderDesc.cylinder(0.35, c.r * 0.9).setTranslation(c.x, c.y - 0.4, c.z)); this.puff();
      const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + PI / 2, r = i % 2 ? 0.28 : 0.62; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const sg = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2 }).translate(0, 0, -0.08), sm = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffa81f, emissiveIntensity: 0.7, roughness: 0.35 }); for (const c of this.caps) { const m = no(new THREE.Mesh(sg, sm)); m.position.set(c.x, c.y + 5.4, c.z); this.stars.push({ m, got: false }); } }
    // ---------- the cloud lift ----------
    { const s = SPOTS.lift, n = FLOATS[0], L = this.lift; L.x = s.x; L.z = s.z; L.lo = L.y = drakeAt(s.x, s.z) + 0.55; L.hi = n.y + 0.1; const m = new THREE.InstancedMesh(cloudGeo(8, 0.42, 21), cloudMat(false), 1); m.setMatrixAt(0, this.m4.makeScale(2.1, 1.5, 2.1)); m.frustumCulled = false; m.userData.noHide = true; L.g.add(m); L.g.position.set(L.x, L.y, L.z); L.g.userData.noCollide = true; m.userData.noCollide = true; g.add(L.g); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; glow.ball(0.17, RAINBOW[i % 6], s.x + Math.cos(a) * 3, drakeAt(s.x + Math.cos(a) * 3, s.z + Math.sin(a) * 3) + 0.15, s.z + Math.sin(a) * 3); } }
    shine(prop.mesh(g, { roughness: 0.68 }), 0.12).userData.noCollide = true; const rm = new THREE.Mesh(tint(rock.geo(), (c, x, y, z, up) => { c.multiplyScalar(0.82 + 0.36 * rough(x * 0.5 + y * 0.3, z * 0.5 + y * 0.2)); if (up > 0.72) c.lerp(new THREE.Color(MOSS), ss(0.72, 0.92, up) * 0.85); }), soft); rm.castShadow = rm.receiveShadow = true; no(rm);
    { const m = no(new THREE.Mesh(glow.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, emissive: 0xffffff, emissiveIntensity: 0.32 }))); const M = m.material as THREE.MeshStandardMaterial; M.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); }; M.customProgramCacheKey = () => 'drake-glow'; m.castShadow = true; }
    this.plant(col, no);
    // ---------- fire on the pillars ----------
    { const f = new Kit(); f.cone(0.85, 2.7, 0xff6a1f, 0, 1.2, 0, {}, 12).cone(0.55, 1.9, 0xffc23a, 0, 0.95, 0, {}, 12).cone(0.3, 1.1, 0xfff2c0, 0, 0.7, 0, {}, 10).cone(0.45, 1.4, 0xff7a2a, 0.5, 0.75, 0.1, { rz: -0.25 }, 10).cone(0.42, 1.3, 0xff7a2a, -0.42, 0.7, -0.2, { rz: 0.25 }, 10);
      const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.onBeforeCompile = (s) => { s.uniforms.uWind = wind; s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float fh = max(0.0, transformed.y); float fp = uWind * 9.0 + instanceMatrix[3].x; transformed.x += sin(fp + fh * 2.6) * fh * 0.12; transformed.z += cos(fp * 0.8 + fh * 2.1) * fh * 0.1; transformed.y *= 1.0 + sin(fp * 1.7) * 0.09;'); }; m.customProgramCacheKey = () => 'drake-fire';
      this.flames = no(new THREE.InstancedMesh(f.geo(), m, TORCHES.length)); this.flames.frustumCulled = false; this.flames.userData.noHide = true; this.showFlames(); }
    // ---------- bubbles that rise from the bath ----------
    this.bubblesM = no(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.2, envMapIntensity: 1.6, depthWrite: false }), 34)); this.bubblesM.frustumCulled = false; this.bubblesM.userData.noHide = true;
    // ---------- the sea of clouds ----------
    { const low: THREE.Matrix4[][] = [[], [], [], []], q = new THREE.Quaternion(), put = (x: number, y: number, z: number, s: number, sy = 1) => low[(x > DRAKE.x ? 1 : 0) + (z > DRAKE.z ? 2 : 0)].push(new THREE.Matrix4().compose(V(x, y, z), q.setFromAxisAngle(V(0, 1, 0), rnd() * TAU), V(s, s * sy, s)));
      // the wall all round, low at the gate
      for (let i = 0; i < 62; i++) { const a = (i / 62) * TAU, r = 268 + rr(-18, 30), x = DRAKE.x + Math.cos(a) * r * 1.03, z = DRAKE.z + Math.sin(a) * r, gd = Math.hypot(x - DGATE.x, z - DGATE.z); if (gd < 60) continue; const s = rr(24, 38); put(x, drakeAt2(x, z) + s * 0.24, z, s, rr(0.75, 1.05)); if (i % 2) put(x * 0.97 + DRAKE.x * 0.03, s * 1.15, z * 0.97 + DRAKE.z * 0.03, s * 0.8); }
      // low ones in the valleys, never on the path, the meadow or a home
      for (let i = 0, n = 0; i < 400 && n < 54; i++) { const x = rr(DRAKE.x0 + 50, DRAKE.x1 - 50), z = rr(DRAKE.z0 + 50, DRAKE.z1 - 50); if (pathDist(x, z) < 34 || Math.hypot(x - GREEN.x, z - GREEN.z) < GREEN.r + 34 || Object.values(SPOTS).some((s) => Math.hypot(s.x - x, s.z - z) < 34)) continue; const s = rr(6, 13); put(x, drakeAt(x, z) + s * 0.1, z, s, 0.5); n++; }
      // and round the mountain and the floating rocks, high up
      for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, r = rr(66, 92), x = CLOUD_MT.x + Math.cos(a) * r, z = CLOUD_MT.z + Math.sin(a) * r; put(x, rr(30, 46), z, rr(8, 15), 0.5); }
      for (let i = 0; i < 26; i++) { const x = rr(DRAKE.x0 + 60, DRAKE.x1 - 60), z = rr(DRAKE.z0 + 60, DRAKE.z1 - 60); if (FLOATS.some((f) => Math.hypot(f.x - x, f.z - z) < 40) || Math.hypot(CLOUD_MT.x - x, CLOUD_MT.z - z) < 60) continue; put(x, rr(58, 96), z, rr(10, 20), 0.42); }
      const geo = this.cloudG[0], mat = cloudMat(true); low.forEach((L, i) => { const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((M, j) => m.setMatrixAt(j, M)); m.computeBoundingSphere(); m.boundingSphere!.radius += 12; m.userData.noCollide = true; m.userData.noHide = true; m.layers.set(SMALL); m.name = 'cloud' + i; this.clouds.add(m); }); }
  }

  /** a rainbow you can walk over, from one floating rock to the next */
  private bridge(col: (d: InstanceType<R['ColliderDesc']>, soft?: boolean) => unknown, a: { x: number; y: number; z: number; r: number }, b: { x: number; y: number; z: number; r: number }) {
    const d = V(b.x - a.x, 0, b.z - a.z), l = d.length(); d.divideScalar(l); const p = V(a.x, a.y, a.z).addScaledVector(d, a.r - 1.2), q = V(b.x, b.y, b.z).addScaledVector(d, -b.r + 1.2), n = 30, w = 3.6, side = V(d.z, 0, -d.x), at = (u: number) => p.clone().lerp(q, u).setY(p.y + (q.y - p.y) * ss(0, 1, u) * 0.5 + (q.y - p.y) * u * 0.5 + Math.sin(u * PI) * 1.6), pos: number[] = [], col3: number[] = [], idx: number[] = [], c = new THREE.Color();
    this.bridges.push({ a: p, b: q });
    for (let i = 0; i <= n; i++) { const m = at(i / n); for (let s = 0; s < 6; s++) for (const e of [0, 1]) { const o = ((s + e) / 6 - 0.5) * w; pos.push(m.x + side.x * o, m.y - Math.abs(o) * 0.02, m.z + side.z * o); c.set(RAINBOW[s]); col3.push(c.r, c.g, c.b); } if (i < n) for (let s = 0; s < 6; s++) { const k = i * 12 + s * 2; idx.push(k, k + 1, k + 12, k + 1, k + 13, k + 12); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col3, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 })); const M = m.material; M.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); }; M.customProgramCacheKey = () => 'drake-glow'; m.castShadow = m.receiveShadow = true; m.userData.noCollide = true; this.group.add(m);
    // flat boxes under it to walk on, and low invisible walls so nobody slips off the side
    const N = 12, yaw = Math.atan2(d.x, d.z); for (let i = 0; i < N; i++) { const A = at(i / N), B = at((i + 1) / N), mid = A.clone().add(B).multiplyScalar(0.5), len = A.distanceTo(B), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.asin((B.y - A.y) / len), yaw, 0, 'YXZ')), dn = V(0, -0.15, 0).applyQuaternion(Q); col(this.RAPIER.ColliderDesc.cuboid(w / 2 + 0.2, 0.15, len / 2 + 0.12).setTranslation(mid.x + dn.x, mid.y + dn.y, mid.z + dn.z).setRotation(Q)); for (const s of [-1, 1]) { const o = V(s * (w / 2 + 0.1), 0.4, 0).applyQuaternion(Q); col(this.RAPIER.ColliderDesc.cuboid(0.06, 0.45, len / 2).setTranslation(mid.x + o.x, mid.y + o.y, mid.z + o.z).setRotation(Q), true); } }
  }
  /** Puffball trees, crystals, big soft mushrooms and star flowers. */
  private plant(col: (d: InstanceType<R['ColliderDesc']>, soft?: boolean) => unknown, no: <M extends THREE.Object3D>(m: M) => M) {
    const free = (x: number, z: number, r: number) => pathDist(x, z) > 3.4 + r && Math.hypot(x - GREEN.x, z - GREEN.z) > GREEN.r * 0.72 + r && Object.values(SPOTS).every((s) => Math.hypot(s.x - x, s.z - z) > 11 + r) && PILLARS.every((p) => Math.hypot(p[0] - x, p[1] - z) > p[2] * 1.8 + r) && Math.hypot(x - DGATE.x, z - DGATE.z) > 9 + r && Math.hypot(x - CLOUD_MT.x, z - CLOUD_MT.z) > CLOUD_MT.top + 4;
    const flat = (x: number, z: number, s = 1.6) => Math.abs(drakeAt(x + s, z) - drakeAt(x - s, z)) + Math.abs(drakeAt(x, z + s) - drakeAt(x, z - s)) < s * 0.9;
    const kinds: { geo: THREE.BufferGeometry; n: number; r: number; s: [number, number]; tones: number[]; solid?: number; glow?: number; y?: number }[] = [];
    const tree = (id: number) => { const k = new Kit(); let y = 0; for (let i = 0; i < 5; i++) { k.cyl(0.34 - i * 0.045, 0.4 - i * 0.045, 1.25, 0x8d7b9c, Math.sin(i * 0.9 + id) * 0.16, 0.5 + i * 1.1, Math.cos(i * 0.7 + id) * 0.12, { rz: Math.cos(i * 0.9 + id) * 0.1 }, 9); y = 0.5 + i * 1.1; } for (let i = 0; i < 9; i++) { const a = i * 2.4 + id, r = i ? 1.0 + (i % 3) * 0.35 : 0; k.add(new THREE.IcosahedronGeometry(i ? 0.95 + (i % 4) * 0.16 : 1.5, 2), 0xffffff, Math.cos(a) * r, y + 0.4 + (i % 4) * 0.42 - (i > 5 ? 0.5 : 0), Math.sin(a) * r); } return k.geo(); };
    kinds.push({ geo: tree(0), n: 60, r: 2, s: [0.9, 1.6], tones: [0xb79be0, 0xf0a8cc, 0x9fd0e6], solid: 0.4 }, { geo: tree(2), n: 60, r: 2, s: [0.8, 1.9], tones: [0xa8d8b0, 0xc9b0ee, 0xf2c08a], solid: 0.4 });
    { const k = new Kit(); for (const [x, z, h, r, t] of [[0, 0, 2.6, 0.5, 0], [0.7, 0.2, 1.7, 0.36, 0.4], [-0.6, 0.35, 1.5, 0.34, -0.42], [0.1, -0.65, 1.3, 0.3, 0.1]]) k.add(new THREE.CylinderGeometry(0.02, r, h, 6), 0xffffff, x + t * 0.5, h * 0.45, z, { rz: -t }); kinds.push({ geo: k.geo(), n: 70, r: 1, s: [0.6, 1.8], tones: [0xa884f0, 0x6ec8ea, 0xf08ac8], solid: 0.5, glow: 0.4 }); }
    { const k = new Kit(); k.cyl(0.2, 0.32, 1.5, 0xe2d6c4, 0, 0.7, 0, {}, 12).add(new THREE.SphereGeometry(1, 22, 10, 0, TAU, 0, PI * 0.52), 0xffffff, 0, 1.3, 0, { sy: 0.72 }); for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.62 : 0; k.ball(0.16, 0xf6ecc8, Math.cos(a) * r, 1.3 + Math.sqrt(1 - r * r) * 0.7, Math.sin(a) * r, { sy: 0.6 }); } kinds.push({ geo: k.geo(), n: 80, r: 0.8, s: [0.4, 1.7], tones: [0x9a7bff, 0xff8fb8, 0x5fc8d8], solid: 0.3 }); }
    { const k = new Kit(); for (let j = 0; j < 5; j++) { const x = Math.cos(j * 2.4) * (0.2 + j * 0.13), z = Math.sin(j * 2.4) * (0.2 + j * 0.13), h = 0.5 + (j % 3) * 0.2; k.cyl(0.018, 0.026, h, 0x6fae84, x, h / 2, z, {}, 5); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.add(new THREE.IcosahedronGeometry(0.085, 0), 0xffffff, x + Math.cos(a) * 0.1, h, z + Math.sin(a) * 0.1, { sy: 0.4 }); } k.add(new THREE.IcosahedronGeometry(0.06, 0), 0xffd84d, x, h + 0.03, z); } kinds.push({ geo: k.geo(), n: 340, r: 0.2, s: [0.9, 1.7], tones: [0xffffff, 0xf6b8dc, 0xb8a8f8, 0xa8e0f8], y: -0.03 }); }
    for (const K of kinds) {
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: K.glow ? 0.2 : 0.86, emissive: K.glow ? 0xffffff : 0, emissiveIntensity: K.glow ?? 0 }); if (K.glow) { mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); }; mat.customProgramCacheKey = () => 'drake-glow'; }
      const im = new THREE.InstancedMesh(K.geo, mat, K.n), q = new THREE.Quaternion(), c = new THREE.Color(), up = V(0, 1, 0); let n = 0; for (let i = 0; i < 6000 && n < K.n; i++) { const small = K.n > 200, a = rnd() * TAU, r = small ? rr(14, 150) : rr(0, 235), x = (small ? GREEN.x : DRAKE.x) + Math.cos(a) * r, z = (small ? GREEN.z : DRAKE.z) + Math.sin(a) * r; if (!inDrake(x, z) || !(small ? pathDist(x, z) > 3 : free(x, z, K.r)) || !flat(x, z) || (cloudy(x, 0, z) < 0.4)) continue; const s = rr(...K.s), y = drakeAt(x, z); im.setMatrixAt(n, this.m4.compose(V(x, y + (K.y ?? -0.1), z), q.setFromAxisAngle(up, rnd() * TAU), V(s, s, s))); im.setColorAt(n, c.set(K.tones[(rnd() * K.tones.length) | 0])); if (K.solid) col(this.RAPIER.ColliderDesc.cylinder(1.6 * s, K.solid * s).setTranslation(x, y + 1.6 * s, z), true); n++; }
      im.count = n; im.castShadow = K.n < 200; im.receiveShadow = true; im.computeBoundingSphere(); no(im);
    }
  }

  private puff() { this.caps.forEach((c, i) => { const s = c.r * (1 + c.w * 0.25); this.capM.setMatrixAt(i, this.m4.compose(V(c.x, c.y - 0.45 - c.w * 0.3, c.z), new THREE.Quaternion(), V(s, c.r * (1 - c.w * 0.45), s))); }); this.capM.instanceMatrix.needsUpdate = true; }
  /** The bouncy cloud under these feet, if there is one. */
  capAt(x: number, z: number, y: number) { for (const c of this.caps) if (Math.abs(y - c.y) < 0.9 && Math.hypot(x - c.x, z - c.z) < c.r) { c.w = 1; return c.y; } return null; }
  showFlames() { TORCHES.forEach((p, i) => { const s = this.lit[i] * 1.5; this.flames.setMatrixAt(i, this.m4.compose(V(p.x, p.y - 0.15, p.z), new THREE.Quaternion(), V(s, s, s))); }); this.flames.instanceMatrix.needsUpdate = true; }
  /** The lavender mist: thick down in the clouds, gone above them and away from here. */
  veil(fog: THREE.FogExp2, sky: Record<string, { value: any }>, eye: THREE.Vector3, night: number) {
    const k = cloudy(eye.x, eye.y, eye.z); lit.value = 1 - night; mist.value.copy(fog.color).lerp(HAZE.setHex(0xd6caf0).multiplyScalar(1 - night * 0.82), 0.55 + 0.4 * k); if (k < 0.004) return k;
    const deep = ss(20, 170, Math.hypot(eye.x - GREEN.x, eye.z - GREEN.z)); fog.color.lerp(mist.value, k); fog.density += (0.0062 + 0.0034 * deep - 0.0042 * ss(26, 90, eye.y)) * k;
    sky.bottom.value.lerp(mist.value, k); sky.top.value.lerp(TOP.setHex(0xb9a8e4).multiplyScalar(1 - night * 0.8), k * 0.8); sky.uCov.value += (0.95 - sky.uCov.value) * k; return k;
  }
  /** after dark: lanterns along the path, glowing flowers, the torches that burn */
  lights(put: (k: 'shroom' | 'bell' | 'crystal' | 'torch' | 'bulb' | 'lotus', x: number, y: number, z: number, c: number, s?: number) => void) {
    const C = [0xa26bff, 0xff4fb0, 0x35e8ff, 0x3dffb0]; for (let i = 1; i < DPATH.length; i++) { const [ax, az] = DPATH[i - 1], [bx, bz] = DPATH[i], n = Math.round(Math.hypot(bx - ax, bz - az) / 11), l = Math.hypot(bx - ax, bz - az), sx = (bz - az) / l, sz = -(bx - ax) / l; for (let j = 0; j < n; j++) { const u = (j + 0.5) / n, s = j % 2 ? 1 : -1, x = ax + (bx - ax) * u + sx * s * 4.2, z = az + (bz - az) * u + sz * s * 4.2; put(j % 3 ? 'shroom' : 'bell', x, drakeAt(x, z), z, C[(i + j) % 4], 1.1); } }
    for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 12 + Math.sqrt(i / 90) * 120, x = GREEN.x + Math.cos(a) * r, z = GREEN.z + Math.sin(a) * r; if (pathDist(x, z) < 5) continue; put((['shroom', 'bell', 'crystal', 'lotus'] as const)[i % 4], x, drakeAt(x, z), z, C[i % 4], 0.8 + (i % 5) * 0.16); }
    for (const f of FLOATS) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; put('bell', f.x + Math.cos(a) * f.r * 0.86, f.y, f.z + Math.sin(a) * f.r * 0.86, C[i % 4], 0.8); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; put('torch', CLOUD_MT.x + Math.cos(a) * 12.5, SPOTS.king.y - 0.1, CLOUD_MT.z + Math.sin(a) * 12.5, 0xffb52e, 1.2); }
  }
  update(dt: number, near: number) {
    this.t += dt; wind.value = this.t; this.clouds.visible = near < 1000; const g = this.cloudG[near > 240 ? 1 : 0]; for (const c of this.clouds.children as THREE.InstancedMesh[]) c.geometry = g; if (near > 260) return; const t = this.t;
    let w = false; for (const c of this.caps) if (c.w > 0) { c.w = Math.max(0, c.w - dt * 2.6); w = true; } if (w) this.puff();
    this.stars.forEach((s, i) => { s.m.rotation.y = t * 1.6 + i; s.m.position.y = this.caps[i].y + 5.4 + Math.sin(t * 2 + i) * 0.2; });
    this.lift.g.position.y = this.lift.y + Math.sin(t * 1.3) * 0.06; const b = SPOTS.bath; for (let i = 0; i < 34; i++) { const u = ((t * (0.09 + (i % 5) * 0.014) + i * 0.137) % 1), a = i * 2.4, r = 4.2 * Math.sqrt((i + 0.5) / 34) + u * 1.6, s = (0.18 + (i % 6) * 0.07) * Math.min(1, u * 9) * (u > 0.97 ? 0 : 1); this.bubblesM.setMatrixAt(i, this.m4.makeScale(s, s, s).setPosition(b.x + Math.cos(a + u * 2) * r, b.y + 0.7 + u * u * 9 + u * 2, b.z + Math.sin(a + u * 2) * r)); } this.bubblesM.instanceMatrix.needsUpdate = true;
  }
}
const HAZE = new THREE.Color(), TOP = new THREE.Color(), drakeAt2 = (x: number, z: number) => (inDrake(x, z) ? drakeAt(x, z) : -0.27);
