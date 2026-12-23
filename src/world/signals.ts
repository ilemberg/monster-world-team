// Traffic lights and stop signs (ilya, 2026-12-23). The monsters' cars and riders obey them;
// the child may do what it likes. All lights are one shape drawn many times (one draw call), all
// stop signs another, all white lines on the road a third. Which eye of a light is lit is worked
// out on the graphics card from four numbers, so nothing is sent again when they change.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from './kit';
import { hw, inDriveway, noBlock } from './v2/city.js';
import { roadY, riverDist } from './v2/geo.js';

const PITCH = 44, N = 5, PI = Math.PI;
/** streets with traffic (v2/life.js), by their number: west to east, north to south */
const BUSY_X = [0, -1, -2, -3, 2, 3, -4], BUSY_Z = [0, -2, -3, -4, 4];
const GREEN = 6.5, YELLOW = 1.6, CLEAR = 0.9, HALF = GREEN + YELLOW + CLEAR;
/** the white line: how far before the crossing street */ const LINE = 1.4;
type Way = 0 | 1; // 0: west to east and back, 1: north to south and back
const enum K { none, light, stop }

/** is there a street from this crossing in this direction? */
function street(i: number, k: number, dx: number, dz: number) {
  if (Math.abs(i + dx) > N || Math.abs(k + dz) > N) return false;
  if (dz && i === 0 && Math.min(k, k + dz) >= 0 && Math.min(k, k + dz) <= 2) return false; // the boulevard and the park
  return true;
}

export interface Mover { /** this crossing is done with, just drive on */ ok?: number; /** how long it has been standing at a stop sign */ stood?: number }

export class Signals {
  readonly group = new THREE.Group();
  /** what the monsters see at a crossing, for both ways through it */ private kind = new Map<number, [K, K]>();
  private lit = { value: [3, 1, 1, 3] }; private power = { value: 1 }; private t = 0;
  /** where they stand (tests) */ readonly poles: { x: number; z: number; ry: number; stop: boolean }[] = [];

  constructor(parent: THREE.Object3D) {
    this.group.name = 'signals'; parent.add(this.group);
    const lights: { x: number; z: number; ry: number; sig: number }[] = [], stops: { x: number; z: number; ry: number }[] = [], lines: number[] = [];
    for (let i = -N; i <= N; i++) for (let k = -N; k <= N; k++) {
      const x = i * PITCH, z = k * PITCH; if (riverDist(x, z) < 19 || (i === 0 && (k === 0 || k === 1 || k === 2))) continue;
      const dirs = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([dx, dz]) => street(i, k, -dx, -dz)), roads = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([dx, dz]) => street(i, k, dx, dz)).length; if (roads < 3) continue; // only a bend
      const bx = BUSY_X.includes(k), bz = BUSY_Z.includes(i) && (i !== 0 || k < 0), light = roads === 4 && bx && bz || (Math.abs(i) === 1 && k === 0);
      const all = !light && roads === 4 && (!bx && !bz || (((i * 7 + k * 5) % 3) + 3) % 3 === 0), ew = light ? K.light : all || !bx ? K.stop : K.none, ns = light ? K.light : all || bx ? K.stop : K.none;
      this.kind.set(this.id(i, k), roads === 3 ? (street(i, k, 1, 0) && street(i, k, -1, 0) ? [K.none, K.stop] : [K.stop, K.none]) : [ew, ns]);
      const [e, n] = this.kind.get(this.id(i, k))!, hx = hw(i), hz = hw(k);
      for (const [dx, dz] of dirs) {
        const what = dx ? e : n; if (what === K.none) continue; const rx = -dz, rz = dx, along = dx ? hx : hz, side = dx ? hz : hx, far = what === K.light; // (rx, rz): the right hand
        for (const a of far ? [along + 0.75, -along - 0.75] : [-along - 0.9]) { // a light stands across the street; where there is no sidewalk, on this side
          const px = x + dx * a + rx * (side + 0.75), pz = z + dz * a + rz * (side + 0.75), ry = Math.atan2(-dx, -dz), bi = Math.floor(px / PITCH), bk = Math.floor(pz / PITCH);
          if (Math.max(Math.abs(bi + 0.5), Math.abs(bk + 0.5)) > N || noBlock(bi, bk) || inDriveway(px, pz)) continue;
          if (far) lights.push({ x: px, z: pz, ry, sig: ((i + k) & 1) * 2 + (dx ? 0 : 1) }); else stops.push({ x: px, z: pz, ry }); this.poles.push({ x: px, z: pz, ry, stop: !far }); break;
        }
        const q = -along - LINE, at = (u: number, v: number) => { const X = x + dx * (q + u) + rx * v, Z = z + dz * (q + u) + rz * v; return [X, roadY(X, Z) + 0.012, Z]; }, A = at(-0.22, 0.2), B = at(0.22, 0.2), C = at(0.22, side - 0.35), D = at(-0.22, side - 0.35);
        lines.push(...A, ...D, ...B, ...B, ...D, ...C);
      }
    }
    this.group.add(this.many(lightShape(), this.lightMat(), lights, lights.map((l) => l.sig)), this.many(stopShape(), stopMat(), stops));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(lines.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; this.group.add(m);
  }
  private id(i: number, k: number) { return (i + 50) * 100 + k + 50; }
  private many(geo: THREE.BufferGeometry, mat: THREE.Material, at: { x: number; z: number; ry: number }[], sig?: number[]) {
    const im = new THREE.InstancedMesh(geo, mat, at.length), m = new THREE.Matrix4(); at.forEach((p, i) => im.setMatrixAt(i, m.makeRotationY(p.ry).setPosition(p.x, 0, p.z)));
    if (sig) geo.setAttribute('sig', new THREE.InstancedBufferAttribute(new Float32Array(sig), 1)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im;
  }
  private lightMat() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uLit = this.lit; sh.uniforms.uPower = this.power;
      sh.vertexShader = 'attribute float lens; attribute float sig; uniform float uLit[4]; varying float vLens;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLens = lens < 0.5 ? 0.0 : abs(uLit[int(sig + 0.5)] - lens) < 0.5 ? 1.0 : -1.0;');
      sh.fragmentShader = 'uniform float uPower; varying float vLens;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float lamp = vLens > 0.5 ? uPower : 0.0; if (vLens < -0.5 || vLens > 0.5) diffuseColor.rgb *= mix(0.16, 1.0, lamp);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * lamp * 0.8;');
    };
    m.customProgramCacheKey = () => 'traffic-light'; return m;
  }

  /** 1 red, 2 yellow, 3 green, for one way through a crossing */
  private look(sig: number) { const u = (this.t + (sig > 1 ? HALF * 0.55 : 0) + (sig & 1 ? HALF : 0)) % (HALF * 2); return u < GREEN ? 3 : u < GREEN + YELLOW ? 2 : 1; }
  /** how long it stays yellow */
  private left(sig: number) { return GREEN + YELLOW - (this.t + (sig > 1 ? HALF * 0.55 : 0) + (sig & 1 ? HALF : 0)) % (HALF * 2); }
  step(t: number, power: number) { this.t = t; for (let i = 0; i < 4; i++) this.lit.value[i] = this.look(i); this.power.value = power; }

  /** How fast somebody may drive on (0 to `top`): it slows down before a red light or a stop sign. `half`: from the middle to the bumper; `v`: how fast it is right now. */
  limit(m: Mover, x: number, z: number, yaw: number, half: number, v: number, top: number, dt: number) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), way: Way = Math.abs(fx) > Math.abs(fz) ? 0 : 1, p = way ? z : x, o = way ? x : z, dir = Math.sign(way ? fz : fx), other = Math.round(o / PITCH);
    if (Math.min(Math.abs(fx), Math.abs(fz)) > 0.35 || Math.abs(o - other * PITCH) > hw(other) + 0.5) return top;
    // the crossing ahead: the first one whose line is not far behind the bumper
    const front = p * dir + half, c = Math.ceil((front + 4.5) / PITCH) * dir, i = way ? other : c, k = way ? c : other, kind = this.kind.get(this.id(i, k))?.[way] ?? K.none, gap = c * PITCH * dir - hw(c) - LINE - front;
    if (kind === K.none || gap < -0.9 || gap > 16) { m.ok = undefined; m.stood = 0; return top; }
    const id = this.id(i, k); if (m.ok === id) return top;
    if (kind === K.light) { const s = this.look(((i + k) & 1) * 2 + way); if (s === 3) return top; if (s === 2 && gap < v * this.left(((i + k) & 1) * 2 + way)) { m.ok = id; return top; } }
    else if (gap < 2 && v < 0.7) { m.stood = (m.stood ?? 0) + dt; if (m.stood > 0.9) { m.ok = id; m.stood = 0; return top; } }
    return Math.min(top, Math.sqrt(Math.max(0, gap - 0.7) * 8));
  }
}

/** a three-eyed monster on a striped pole; it looks towards +z */
function lightShape() {
  const k = new Kit(), D = 0x2b3350, Y = 0xffc928;
  for (let i = 0; i < 5; i++) k.add(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 7, 1, true), i % 2 ? Y : D, 0, 0.3 + i * 0.6, 0); k.cyl(0.2, 0.24, 0.16, D, 0, 0.08, 0, {}, 10);
  k.box(0.78, 2.1, 0.42, D, 0, 4.0, 0).box(0.9, 0.1, 0.5, Y, 0, 5.08, 0).box(0.9, 0.1, 0.5, Y, 0, 2.94, 0);
  for (const s of [-1, 1]) k.cone(0.12, 0.42, Y, s * 0.27, 5.32, 0, { rz: -s * 0.3 }, 8);
  for (let i = 0; i < 3; i++) k.add(new THREE.CylinderGeometry(0.31, 0.31, 0.24, 8, 1, true, PI * 0.5, PI), 0x1b2138, 0, 4.66 - i * 0.66, 0.31, { rx: PI / 2 }).add(new THREE.CylinderGeometry(0.29, 0.29, 0.24, 8, 1, true, PI * 0.5, PI).scale(-1, 1, 1), 0x1b2138, 0, 4.66 - i * 0.66, 0.31, { rx: PI / 2 });
  const body = k.geo(), parts = [body]; body.setAttribute('lens', new THREE.Float32BufferAttribute(new Float32Array(body.attributes.position.count), 1));
  [0xff2a2a, 0xffb400, 0x1fe05a].forEach((c, i) => { const q = new Kit(); q.add(new THREE.SphereGeometry(0.26, 12, 3, 0, PI * 2, 0, PI / 2), c, 0, 4.66 - i * 0.66, 0.2, { rx: PI / 2, sy: 0.45 }); const g = q.geo(); g.setAttribute('lens', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i + 1), 1)); parts.push(g); });
  return mergeGeometries(parts)!;
}

/** STOP, with two eyes on top; it looks towards +z */
function stopShape() {
  const k = new Kit(), S = 0xc9ced8; for (let i = 0; i < 2; i++) k.add(new THREE.CylinderGeometry(0.065, 0.065, 1.35, 7, 1, true), S, 0, 0.675 + i * 1.35, 0);
  k.add(new THREE.CylinderGeometry(0.68, 0.68, 0.07, 8).rotateY(PI / 8), S, 0, 2.95, 0.07, { rx: PI / 2 });
  for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.15, 10, 7), 0xffffff, s * 0.2, 3.66, 0.08).add(new THREE.SphereGeometry(0.075, 7, 5), 0x1b2138, s * 0.18, 3.67, 0.19);
  const g = k.geo(), n = g.attributes.position.count, uv = new Float32Array(n * 2).fill(0.012); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const f = new THREE.CircleGeometry(0.68, 8, PI / 8).toNonIndexed(); f.translate(0, 2.95, 0.115); f.setAttribute('color', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 3).fill(1), 3));
  return mergeGeometries([g, f])!;
}
function stopMat() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); // (white in the corners, for everything that is only painted)
  const oct = (r: number, col: string) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 8; i++) { const a = PI / 8 + (i * PI) / 4; x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } x.fill(); };
  oct(128, '#fff'); oct(119, '#e0212f'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 88px Fredoka, system-ui, sans-serif'; x.fillText('STOP', 128, 134, 208);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.55 });
}

/** the city's one set of signals (v2/life.js builds it) */
export let signals: Signals | null = null;
export function buildSignals(parent: THREE.Object3D) { signals = new Signals(parent); return signals; }
