// What the zoo's animals are built from: smooth round shapes with painted colours, big eyes that blink,
// chains (trunks, long necks) and a jaw that moves while the animal talks. All of them share one material.
import * as THREE from 'three';
import { Kit, type Put } from '../kit';
import { arm } from '../beach/hotel';
import { shine } from '../park/ride';
import { say } from '../beach/house';
import type { VoiceStyle } from '../../audio/voice';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, L = PI / 2, TAU = PI * 2, INK = 0x23263a, WHITE = 0xf3eee2;
export const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }); shine({ material: fur } as unknown as THREE.Object3D, 0.38);
export const sph = (r = 1, seg = 26) => new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7)));
export const ease = (u: number) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, mix = (a: number, b: number, u: number) => a + (b - a) * u;

/** a Kit with rounder balls, tubes, eyes and patches */
export class Skin extends Kit {
  /** a smooth ball, stretched any way */
  s(r: number, c: number, x: number, y: number, z: number, o: Put = {}, seg = 26) { return this.add(sph(r, seg), c, x, y, z, o); }
  tube(pts: number[][], r0: number, r1: number, c: number, seg = 18, ring = 10) { return this.add(arm(pts.map((p) => V(p[0], p[1], p[2])), r0, r1, seg, ring).g, c); }
  /** two big eyes at ±x: `ry` = how far they look outwards */
  eyes(x: number, y: number, z: number, r: number, ry = 0.25, pupil = 0.58, white = 0xffffff) {
    for (const s of [-1, 1]) { const a = s * ry, dx = Math.sin(a), dz = Math.cos(a); this.s(r, white, s * x, y, z, {}, 20).s(r * pupil, INK, s * x + dx * r * 0.62 - s * r * 0.06, y, z + dz * r * 0.62, {}, 16).s(r * 0.2, 0xffffff, s * x + dx * r * 1.02 + r * 0.16, y + r * 0.28, z + dz * r * 1.04, {}, 8); }
    return this;
  }
  /** flat patches lying on an egg-shaped body: middle, radii, how many, how big, which are left out */
  patches(c: number[], R: number[], n: number, size: number, col: number, keep: (x: number, y: number, z: number) => boolean = () => true, sides = 6) {
    const q = new THREE.Quaternion(), e = new THREE.Euler(), d = V(), up = V(0, 1, 0);
    for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!keep(x, y, z)) continue; d.set(x / R[0], y / R[1], z / R[2]).normalize(); e.setFromQuaternion(q.setFromUnitVectors(up, d)); const k = size * (0.8 + ((i * 37) % 10) * 0.045); this.add(new THREE.CylinderGeometry(k, k * 1.12, 0.09, sides), col, c[0] + x * R[0] * 0.985, c[1] + y * R[1] * 0.985, c[2] + z * R[2] * 0.985, { rx: e.x, ry: e.y, rz: e.z }); }
    return this;
  }
  smile(x: number, y: number, z: number, r: number, o: Put = {}, c = INK, t = 0.03) { return this.add(new THREE.TorusGeometry(r, t, 6, 18, PI), c, x, y, z, { rz: PI, ...o }); }
}
/** a part that can move: a group with one mesh in it */
export function part(p: THREE.Object3D, k: Kit | null, x = 0, y = 0, z = 0, m: THREE.Material = fur) {
  const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); if (k && !k.empty) { const o = new THREE.Mesh(k.geo(), m); o.castShadow = o.receiveShadow = true; o.userData.noCollide = true; g.add(o); } return g;
}

/** a row of links, each hanging on the one before (a trunk, a long neck); every link points along +z */
export class Chain {
  readonly seg: THREE.Group[] = []; readonly tip = new THREE.Group();
  constructor(parent: THREE.Object3D, x: number, y: number, z: number, n: number, readonly len: number, r0: number, r1: number, col: (i: number) => number, more?: (k: Skin, i: number, r: number, len: number) => void) {
    let p = parent; for (let i = 0; i < n; i++) { const a = r0 + (r1 - r0) * (i / n), b = r0 + (r1 - r0) * ((i + 1) / n), k = new Skin().s(a, col(i), 0, 0, 0, {}, 18).cyl(b, a, len, col(i), 0, 0, len / 2, { rx: L }, 18); more?.(k, i, a, len); const g = part(p, k, i ? 0 : x, i ? 0 : y, i ? len : z); g.rotation.order = 'YXZ'; this.seg.push(g); p = g; }
    this.tip.position.z = len; p.add(this.tip);
  }
  /** bend every link: + is down (or towards the belly), y sideways */
  pose(f: (i: number, u: number) => number, side: (i: number, u: number) => number = () => 0) { const n = this.seg.length; this.seg.forEach((g, i) => { g.rotation.x = f(i, i / (n - 1)); g.rotation.y = side(i, i / (n - 1)); }); }
  /** how far the tip has turned altogether */ get sum() { return this.seg.reduce((a, g) => a + g.rotation.x, 0); }
}

/** an animal with a face: it blinks, looks at the child and moves its mouth while it talks */
export class Beast {
  readonly g = new THREE.Group(); head: THREE.Group | null = null; jaw: THREE.Group | null = null; lids: THREE.Group | null = null; voice: VoiceStyle = { pitch: 1, rate: 1 }; talk = 0; /** how far the mouth opens */ gape = 0.32; /** looks at the child this far left and right */ turn = 0.8; open = 0; private blink = 1 + Math.random() * 4; private yaw = 0; private at = V(); /** the head's own tilt */ pitch = 0; roll = 0;
  constructor(readonly name: string) { this.g.name = 'zoo-' + name; }
  say(text: string) { void say(text, this.voice); this.talk = 0.7 + text.length * 0.058; }
  life(dt: number, t: number, p: THREE.Vector3 | null) {
    this.blink -= dt; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3.6; if (this.lids) this.lids.visible = this.blink < 0.13; this.talk = Math.max(0, this.talk - dt);
    if (this.jaw) this.jaw.rotation.x = Math.max(this.open, this.talk > 0 ? Math.max(0, Math.sin(t * 13) * 0.6 + Math.sin(t * 7.3) * 0.5) * this.gape : 0);
    if (this.head) { let want = 0; if (p) { this.g.getWorldPosition(this.at); const dx = p.x - this.at.x, dz = p.z - this.at.z; if (dx * dx + dz * dz < 500) { want = Math.atan2(dx, dz) - this.g.rotation.y; want = Math.atan2(Math.sin(want), Math.cos(want)); want = Math.abs(want) > 2.3 ? 0 : Math.max(-this.turn, Math.min(this.turn, want)); } } this.yaw += (want - this.yaw) * Math.min(1, dt * 3.5); this.head.rotation.set(this.pitch + Math.sin(t * 1.1 + this.blink) * 0.012, this.yaw, this.roll + (this.talk > 0 ? Math.sin(t * 5) * 0.05 : 0)); }
  }
}
