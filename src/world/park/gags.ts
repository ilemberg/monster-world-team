// The surprises on two of the coasters. LOOPY LIZARD: its mother lies across the track, swallows the
// train and toots it out again. MOUNTAIN MINER: dynamite, rocks that jump over the train, and a
// bridge with a piece missing over a pool of hungry mud snappers. Everything follows the train by
// how far it has come, so it is always on time.
import * as THREE from 'three';
import { Kit, signTex } from '../kit';
import { Smoke, bigText } from '../../fx/rocket';
import { say, monsterVoice } from '../../audio/voice';
import { LAND, bulbs, shine, type ParkTools } from './ride';
import { PEAK, peakAt, type TrackRide } from './coasters';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const shout = (t: string) => { bigText(t); setTimeout(() => bigText(''), 800); };

export class Gags {
  readonly group = new THREE.Group(); private green: Smoke; private grey: Smoke; private t = 0;
  // the lizard
  private jaw = new THREE.Group(); private maw = 0; private tail = 0;
  // the mine
  private rocks: { at: number; r: number; a: number; y: number }[] = []; private rockM!: THREE.InstancedMesh; private tnt: { i: number; p: THREE.Vector3; gone: boolean }[] = []; private tntM!: THREE.InstancedMesh; private snaps: { p: THREE.Vector3; i: number; h: number }[] = []; private snapM!: THREE.InstancedMesh; private was = 0;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = V();
  constructor(parent: THREE.Object3D, private lizard: TrackRide, private miner: TrackRide, private k: ParkTools, private glow: (m: THREE.MeshStandardMaterial, v: number) => void) {
    this.group.name = 'park-gags'; parent.add(this.group); this.mother(); this.mine(); this.bridge();
    this.green = new Smoke(this.group, 34, 0x9fe05a, 0.12, 2); this.grey = new Smoke(this.group, 60, 0xb9aca2, 0.1, 2);
    const at = () => k.player.mesh.position.clone().add(V(0, 1.2, 0));
    lizard.onMoment = (m) => {
      const { sp, cam } = k; if (m === '3' || m === '2' || m === '1') { bigText(m); return; } if (m === 'go') { shout('GO!'); sp.burst(at(), 60, [0xffe14d, 0xff8a3c, 0xff3d6e], 7, 0.16, 1); cam.kick(0.2, 0.4); return; }
      if (m === 'yum') { say('Mmmm! Lunch!', monsterVoice(4, 1.6)); return; } if (m === 'toot') { this.toot(); return; } if (m === 'over' || m === 'wee') { say(m === 'over' ? 'Woohoo!' : 'Wheee! My tummy tickles!', monsterVoice(m === 'over' ? 3 : 7, 1)); return; } sp.burst(at(), 40, [0x9be15d, 0xffe14d, 0x5cffb0], 5, 0.12, -1);
    };
    miner.onMoment = (m) => {
      const { sp, cam } = k; if (m === '3' || m === '2' || m === '1') { bigText(m); return; }
      if (m === 'boom') { shout('BOOM!'); { const f = miner.track.frame(miner.track.s); for (const s of [-1, 1]) this.blast(f.p.clone().addScaledVector(f.S, s * 6.5).addScaledVector(f.T, 5)); } cam.kick(0.35, 0.6); } if (m === 'cave') say('Ooooh! So many jewels!', monsterVoice(5, 1)); if (m === 'uhoh') { shout('OH NO!'); say('Stop! The bridge is broken!', monsterVoice(8, 1)); } if (m === 'jump') { cam.kick(0.12, 0.4); sp.burst(at(), 50, undefined, 6, 0.14, 0); } if (m === 'landed') { cam.kick(0.35, 0.5); say('Phew!', monsterVoice(8, 1)); }
      if (m === 'cave' || m === 'out') sp.burst(at(), 50, [0x5ce1e6, 0xff6bd6, 0xffe14d], 5, 0.12, -1);
    };
  }

  // ---------- the mother lizard ----------
  private mother() {
    const t = this.lizard.track, a = this.maw = t.at('maw'), b = this.tail = t.at('tail'), cy = 1.7, n = 20, fat = (u: number) => 4.3 + 2.4 * Math.sin(Math.min(1, u * 1.08) * Math.PI) ** 0.8, ring = (n: number) => Array.from({ length: n }, (_, j) => { const g = (j / n) * TAU; return [Math.cos(g), cy + Math.sin(g)] as [number, number]; });
    const skin = t.sweep(ring(n), true, 1, a, b, fat, cy), c = new Float32Array(skin.attributes.position.count * 3), A = new THREE.Color(0x58c86a), B = new THREE.Color(0x3aa856), belly = new THREE.Color(0xf6e7a1);
    for (let k = 0; k < c.length / 3; k++) { const j = k % n, row = Math.floor(k / n), up = Math.sin((j / n) * TAU); (up < -0.35 ? belly : (row + Math.round(Math.abs(Math.cos((j / n) * TAU)) * 3)) % 9 < 3 ? B : A).toArray(c, k * 3); } skin.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const out = new THREE.Mesh(skin, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })); out.castShadow = out.receiveShadow = true; shine(out, 0.4); this.group.add(out);
    this.group.add(new THREE.Mesh(t.sweep(ring(14), true, 2, a, b, (u) => fat(u) - 0.3, cy), new THREE.MeshStandardMaterial({ color: 0xd9566f, roughness: 0.45, side: THREE.DoubleSide, emissive: 0x9a2f4a, emissiveIntensity: 0.4 })));
    const k = new Kit(), l = new Kit(true), G = 0x58c86a, D = 0x2f9e55;
    for (let i = a + 5; i < b - 2; i += 4.6) { const w = fat((i - a) / (b - a)); t.on(k, i); k.cone(1.0, 2.7, 0xff8a3c, 0, cy + w + 0.9, 0, {}, 5); }
    for (const i of [a + 15, b - 13]) for (const s of [-1, 1]) { const f = t.frame(i), h = Math.atan2(f.T.x, f.T.z); k.origin(f.p.x + f.S.x * s * 6.6, LAND, f.p.z + f.S.z * s * 6.6, h); k.ball(2.7, G, 0, 3.4, 0, { sy: 1.2 }).cyl(1.3, 1.7, 3, D, s * 0.9, 1.6, -0.5).ball(2, G, s * 1.2, 0.6, -1.4, { sy: 0.45, sz: 1.5 }); for (let q = -1; q <= 1; q++) k.cone(0.45, 1.4, 0xfffaf0, s * 1.2 + q * 1.1, 0.5, -4.3, { rx: -Math.PI / 2 }, 7); this.k.solid(f.p.x + f.S.x * s * 7, 1.5, f.p.z + f.S.z * s * 7, 2, 2, 2.4, h); }
    // the tail goes up in the air, just in time
    t.on(k, b); k.add(new THREE.TorusGeometry(4.2, 0.8, 8, 26), 0xffb0c0, 0, cy, 0.1); for (let q = 0; q < 12; q++) k.ball(3 - q * 0.23, q % 2 ? G : D, Math.sin(q * 0.42) * 2.2, cy + 5 + q * 1.9, -1.5 + Math.sin(q * 0.3) * 3.4); k.cone(0.9, 2.4, 0xff8a3c, Math.sin(5) * 2.2, cy + 27.5, 0.2);
    // what she had for lunch, and lights to see it by
    for (let i = a + 6, q = 0; i < b - 6; i += 3, q++) { const w = fat((i - a) / (b - a)) - 0.9; t.on(k, i); const g = q * 1.9 + 0.6, x = Math.cos(g) * w * 0.9, y = cy + Math.sin(g) * w * 0.9; if (y < 0.4 && Math.abs(x) < 2.2) continue; if (q % 4 === 0) { k.cyl(0.14, 0.14, 2, 0xfffaf0, x, y, 0, { rz: 0.6 }, 7); for (const e of [-1, 1]) k.ball(0.32, 0xfffaf0, x - Math.sin(0.6) * e, y + Math.cos(0.6) * e, 0.1); } else if (q % 4 === 1) k.add(new THREE.TorusGeometry(0.7, 0.34, 8, 18), 0xff8fc7, x, y, 0, { ry: 0.5 }).add(new THREE.TorusGeometry(0.7, 0.2, 6, 18), 0xfff2b8, x, y, 0.2, { ry: 0.5 }); else if (q % 4 === 2) k.box(0.8, 1.5, 0.8, 0x7a4a26, x, y, 0).box(0.8, 0.6, 1.5, 0x7a4a26, x, y - 0.5, -0.5); else k.ball(0.8, 0xff3d6e, x, y, 0).cyl(0.06, 0.06, 0.6, 0x5a3a1e, x, y + 0.9, 0, {}, 5).ball(0.3, 0x5ed96b, x + 0.25, y + 0.95, 0, { sy: 0.4 }); }
    for (let i = a + 4; i < b; i += 7) { t.on(l, i); const w = fat((i - a) / (b - a)) - 0.5; for (let q = 0; q < 18; q++) { const g = (q / 18) * TAU; l.ball(0.22, [0xffe14d, 0x9be15d, 0xff5ca8][(q + i) % 3], Math.cos(g) * w, cy + Math.sin(g) * w, 0); } } l.at.identity(); l.mesh(this.group).material = bulbs.m;
    // the lower jaw with the tongue lies under the rails
    t.on(k, a); k.at.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); const low = new THREE.SphereGeometry(1, 24, 8, 0, TAU, Math.PI / 2, Math.PI / 2); k.add(low, G, 0, -0.9, 2, { sx: 5.6, sy: 3.4, sz: 9.4 }).cyl(1, 1, 0.3, 0xc23a5a, 0, -0.95, 2, { sx: 5.5, sz: 9.3 }, 24).box(2.7, 0.3, 11, 0xff6f86, 0, -0.75, 4.6).cyl(1.35, 1.35, 0.3, 0xff6f86, 0, -0.75, 10, {}, 16); for (let q = 0; q < 12; q++) { const g = -0.15 + (q / 11) * (Math.PI + 0.3); if (Math.abs(Math.cos(g)) < 0.4) continue; k.cone(0.55, 1.5, 0xfffaf0, Math.cos(g) * 5, -0.3, 2 + Math.sin(g) * 8.6, {}, 7); } k.at.identity(); shine(k.mesh(this.group, { roughness: 0.5 }), 0.45);
    // the upper jaw opens for the train and shuts behind it
    const f = t.frame(a); this.jaw.matrix.makeBasis(f.S, f.U, f.T).setPosition(f.p); this.jaw.matrix.decompose(this.jaw.position, this.jaw.quaternion, this.jaw.scale); this.jaw.rotateY(Math.PI); this.group.add(this.jaw); const h = new Kit(), dome = new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2); h.add(dome, G, 0, 0, 5, { sx: 5.9, sy: 5.4, sz: 9.8 }).add(dome, 0x3aa856, 0, 0.3, 3.4, { sx: 4.4, sy: 6, sz: 6 }); for (let q = 0; q < 14; q++) { const g = -0.2 + (q / 13) * (Math.PI + 0.4); h.cone(0.65, 1.9, 0xfffaf0, Math.cos(g) * 5.5, -0.7, 5 + Math.sin(g) * 9.2, { rx: Math.PI }, 7); }
    for (const s of [-1, 1]) h.ball(2.1, 0xffffff, s * 3.1, 5.4, 5).ball(1.0, 0x1b1b2f, s * 3.2, 5.6, 6.6).ball(0.34, 0xffffff, s * 3.2 + 0.4, 6.2, 7.4).ball(2.3, D, s * 3.1, 6, 4.5, { sy: 0.8 }).ball(0.5, D, s * 1.2, 2.7, 13.2).ball(1.3, 0xff9ec4, s * 4.8, 2, 8.4, { sx: 0.6 }); for (let q = 0; q < 3; q++) h.cone(0.8, 2.4, 0xff8a3c, 0, 6.4 - q * 0.4, 2.6 - q * 2.2, {}, 5);
    const up = shine(h.mesh(this.jaw, { roughness: 0.5 }), 0.45); up.position.set(0, 2.3, -2); const roof = new THREE.Mesh(dome.clone().scale(5.6, 4.9, 9.4), new THREE.MeshStandardMaterial({ color: 0xff8f9f, roughness: 0.4, side: THREE.BackSide, emissive: 0xb0405a, emissiveIntensity: 0.4 })); roof.position.set(0, 0, 5); up.add(roof); this.lid = up;
  }
  private lid!: THREE.Object3D;
  private toot() {
    const t = this.lizard.track, f = t.frame(this.tail + 1), p = f.p.clone().addScaledVector(f.U, 1.6); shout('TOOT!'); this.k.cam.kick(0.25, 0.7); say('Oops! Excuse me!', monsterVoice(4, 1.6));
    for (let i = 0; i < 26; i++) this.green.add(p.clone().add(V((Math.random() - 0.5) * 5, Math.random() * 3, Math.random() * 4)), f.T.clone().multiplyScalar(8 + Math.random() * 22).add(V((Math.random() - 0.5) * 14, Math.random() * 7, 0)), 1.6 + Math.random() * 1.8, 1.8 + Math.random(), 0, 1.6); this.k.sp.burst(p, 50, [0x9be15d, 0xd7f58a, 0xffe14d], 10, 0.2, -1);
  }

  // ---------- the mine ----------
  private blast(p: THREE.Vector3) { const { sp } = this.k; sp.burst(p.clone().add(V(0, 1, 0)), 60, [0xffe14d, 0xff8a3c, 0xff3d6e, 0xffffff], 11, 0.17, -4); for (let i = 0; i < 12; i++) this.grey.add(p.clone().add(V((Math.random() - 0.5) * 2, 0.5 + Math.random(), (Math.random() - 0.5) * 2)), V((Math.random() - 0.5) * 12, 4 + Math.random() * 9, (Math.random() - 0.5) * 12), 1.3 + Math.random() * 1.6, 1.6 + Math.random(), 1, 1.5); }
  private mine() {
    const t = this.miner.track, out = t.at('out'), gap = t.at('gap');
    // rocks up on the slope that come down when the train is near
    for (const [d, r] of [[46, 2.6], [72, 3.3], [98, 2.4], [128, 2.9]]) { const p = t.P[out + d]; this.rocks.push({ at: out + d, r, a: Math.atan2(p.x - PEAK.x, p.z - PEAK.z), y: p.y }); }
    const g = new THREE.IcosahedronGeometry(1, 4), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = V().fromBufferAttribute(P, i), k = 1 + 0.12 * Math.sin(v.x * 5 + 1) * Math.cos(v.y * 6) + 0.08 * Math.sin(v.z * 8); P.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals(); const rock = new Kit(); rock.add(g, 0xa08672); for (const s of [-1, 1]) rock.ball(0.24, 0xffffff, s * 0.32, 0.3, 0.92).ball(0.11, 0x1b1b2f, s * 0.31, 0.29, 1.12); rock.ball(0.22, 0x5b3140, 0, -0.22, 0.95, { sy: 0.7 });
    this.rockM = new THREE.InstancedMesh(rock.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), this.rocks.length); this.rockM.castShadow = true; this.rockM.frustumCulled = false; this.group.add(this.rockM);
    // red barrels beside the rails
    const b = new Kit(); for (const [x, y, z] of [[0, 0.7, 0], [1.35, 0.7, 0.2], [0.6, 0.7, 1.2], [0.65, 2.05, 0.5]]) b.cyl(0.62, 0.62, 1.3, 0xe0303f, x, y, z, {}, 14).cyl(0.65, 0.65, 0.16, 0xffe9a0, x, y + 0.36, z, {}, 14).cyl(0.65, 0.65, 0.16, 0xffe9a0, x, y - 0.36, z, {}, 14); b.cyl(0.05, 0.05, 0.7, 0xe2d3b4, 0.65, 3, 0.5, { rz: 0.4 }, 5).ball(0.18, 0xffb52e, 0.5, 3.35, 0.5);
    for (const [i, s] of [[t.at('lift') + 16, 1], [t.at('lift') + 52, -1], [gap - 82, -1], [gap - 60, 1], [gap - 40, -1], [t.at('gap1') + 34, 1], [t.at('gap1') + 56, -1]]) { const f = t.frame(i), p = f.p.clone().addScaledVector(V(f.S.x, 0, f.S.z).normalize(), s * 5.4); p.y = peakAt(p.x, p.z); this.tnt.push({ i, p, gone: false }); }
    this.tntM = new THREE.InstancedMesh(b.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), this.tnt.length); this.tntM.castShadow = true; this.tntM.frustumCulled = false; this.group.add(this.tntM);
  }
  private bridge() {
    const t = this.miner.track, a = t.at('gap'), b = t.at('gap1'), mid = t.frame((a + b) / 2).p, k = new Kit(), w = 0x8a5a33, w2 = 0x6b4526;
    for (const [i, s] of [[a, 1], [b, -1]]) {
      t.on(k, i); for (let q = 0; q < 6; q++) k.box(2.5 - (q % 2) * 0.5, 0.14, 0.5, q % 2 ? w : w2, (q % 3 - 1) * 0.16, -0.32, -s * q * 0.62, { ry: (q % 3 - 1) * 0.1 }); for (const x of [-0.62, 0.62]) k.cyl(0.09, 0.09, 1.7, 0x9aa3bd, x, -0.42, s * 0.7, { rx: Math.PI / 2 + s * 0.62 }, 6); k.box(0.5, 0.12, 1.9, w, 0.7, -0.75, s * 0.5, { rx: s * 0.9, rz: 0.3 }).box(0.5, 0.12, 1.5, w2, -0.6, -0.8, s * 0.4, { rx: s * 1.2, rz: -0.2 });
      const f = t.frame(i - s * 1.5), h = Math.atan2(f.T.x, f.T.z), top = f.p.y - 0.6; k.origin(f.p.x, LAND, f.p.z, h); for (const x of [-1, 1]) for (const z of [-1.6, 1.6]) { const l = top; k.cyl(0.24, 0.3, l, w, x * 1.9, l / 2, z, { rz: x * 0.12 }, 8); } for (let y = 2; y < top; y += 3.4) { k.box(5 - y * 0.14, 0.3, 0.3, w2, 0, y, 1.6).box(5 - y * 0.14, 0.3, 0.3, w2, 0, y, -1.6).box(0.24, 4.6, 0.24, w, 1.7, y + 0.6, 0, { rx: 0.75 }).box(0.24, 4.6, 0.24, w, -1.7, y + 0.6, 0, { rx: -0.75 }); } k.box(3.6, 0.4, 3.8, w2, 0, top, 0);
    }
    // the mud pool with its rim of stones
    const X = mid.x, Z = mid.z; k.origin(X, LAND, Z); for (let q = 0; q < 30; q++) { const g = (q / 30) * TAU; k.add(new THREE.IcosahedronGeometry(1.1 + (q % 4) * 0.2, 1), q % 2 ? 0x8a7a70 : 0x77685f, Math.sin(g) * 11.6, 0.2, Math.cos(g) * 11.6, { sy: 0.7 }); } k.at.identity(); shine(k.mesh(this.group, { roughness: 0.85 }), 0.3);
    const mud = new THREE.MeshStandardMaterial({ color: 0xff7a2e, roughness: 0.35, emissive: 0xff4d12, emissiveIntensity: 0.55 }); mud.userData.water = true; const pool = new THREE.Mesh(new THREE.CircleGeometry(11.6, 40).rotateX(-Math.PI / 2), mud); pool.position.set(X, LAND + 0.45, Z); this.group.add(pool); this.k.round(X, 0.4, Z, 12, 0.6);
    // hungry snappers: they jump as the train flies over
    const f0 = t.frame((a + b) / 2), side = V(f0.S.x, 0, f0.S.z).normalize(), along = V(f0.T.x, 0, f0.T.z).normalize(); for (const [u, v, h, d] of [[-3.6, -4.5, 9.4, -5], [3.7, 0, 10.4, 0], [-3.6, 4.5, 9.2, 5]]) this.snaps.push({ p: V(X, LAND, Z).addScaledVector(side, u).addScaledVector(along, v), i: (a + b) / 2 + d, h });
    const s = new Kit(), C = 0x9b5cff, E = 0x7a3fe0; s.ball(1.5, C, 0, -0.6, 0, { sy: 1.5 }).cyl(1.5, 1.9, 5, C, 0, -3.6, 0, {}, 14); for (const q of [-1, 1]) { s.ball(1.5, C, 0, 1.2, q * 1.0, { sy: 1.35, sz: 0.42, rx: q * 0.42 }).ball(1.15, 0xff7f92, 0, 1.4, q * 0.72, { sy: 1.2, sz: 0.3, rx: q * 0.42 }); for (let i = -2; i <= 2; i++) s.cone(0.22, 0.7, 0xfffaf0, i * 0.48, 2.7 - Math.abs(i) * 0.3, q * 1.35, { rx: -q * 0.5 }, 6); } for (const q of [-1, 1]) s.ball(0.55, 0xffffff, q * 1.15, 0.2, 1.15).ball(0.26, 0x1b1b2f, q * 1.2, 0.35, 1.6).ball(0.5, E, q * 1.5, -1.2, 0); for (let i = 0; i < 3; i++) s.cone(0.4, 1.1, 0xffc928, 0, -0.4 - i * 1.3, -1.7, { rx: -1.1 }, 5);
    this.snapM = new THREE.InstancedMesh(s.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), 3); this.snapM.castShadow = true; this.snapM.frustumCulled = false; this.group.add(this.snapM); this.face = Math.atan2(-f0.T.x, -f0.T.z);
    const sg = signTex('OOPS!', '#ffc928', '#23305a', 256, 110), g = t.frame(a - 24), m = new THREE.MeshStandardMaterial({ map: sg, emissive: 0xffffff, emissiveMap: sg, emissiveIntensity: 0, side: THREE.DoubleSide }), o = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2), m); o.position.copy(g.p).addScaledVector(V(g.S.x, 0, g.S.z).normalize(), -4.4); o.position.y += 2.2; o.rotation.y = Math.atan2(-g.T.x, -g.T.z); this.group.add(o); this.glow(m, 1.2); const pole = new Kit(); pole.cyl(0.12, 0.14, o.position.y - LAND, w, o.position.x, (o.position.y + LAND) / 2 - 0.6, o.position.z, {}, 8); pole.mesh(this.group);
  }
  private face = 0;

  // ---------- once a frame ----------
  update(dt: number, eye: THREE.Vector3, near: boolean) {
    this.t += dt; if (!near) return; const t = this.t, L = this.lizard.track, M = this.miner.track, mine = (r: TrackRide) => r.track.kid && r.track.running;
    { const d = this.maw - L.s, open = L.running ? ss(75, 34, d) * ss(-16, -8, d) : 0; this.lid.rotation.x = -(0.16 + 0.05 * Math.sin(t * 1.3) + open * 0.5) - 0.12 * Math.max(0, Math.sin(t * 9)) * ss(-60, -20, d) * (1 - ss(-12, -6, d)) * (L.running ? 1 : 0); }
    const s = M.running ? M.s : 0;
    this.rocks.forEach((r, i) => { const w = THREE.MathUtils.clamp((s - r.at + 52) / 88, 0, 1), rr = 36 + 50 * w, x = PEAK.x + Math.sin(r.a) * rr, z = PEAK.z + Math.cos(r.a) * rr, m = 21 / 50, g = peakAt(x, z) + r.r * 0.9, H = r.y + 7.4 + r.r - peakAt(PEAK.x + Math.sin(r.a) * 57, PEAK.z + Math.cos(r.a) * 57) - r.r * 0.9, u = THREE.MathUtils.clamp((w - m) / 0.34 + 0.5, 0, 1), y = g + Math.max(0, H) * Math.sin(u * Math.PI) + (w > 0 && w < 1 ? Math.abs(Math.sin(w * 26)) * 1.1 * (u > 0 && u < 1 ? 0 : 1) : 0); this.rockM.setMatrixAt(i, this.m.compose(this.s.set(x, y, z).clone(), this.q.setFromEuler(this.e.set(w * 16, r.a, 0, 'YXZ')), V(r.r, r.r, r.r))); if (mine(this.miner) && w > 0 && w < 0.9 && Math.random() < dt * 14) this.k.fx.dust(V(x, g - r.r, z), 1.4, 0xb8a18c); }); this.rockM.instanceMatrix.needsUpdate = true;
    if (!M.running || s < this.was - 5) for (const b of this.tnt) b.gone = false; this.was = s;
    this.tnt.forEach((b, i) => { if (M.running && !b.gone && s > b.i - 7) { b.gone = true; if (mine(this.miner)) { this.blast(b.p); this.k.cam.kick(0.2, 0.4); } } const z = b.gone ? 0 : 1; this.tntM.setMatrixAt(i, this.m.compose(b.p, this.q.setFromAxisAngle(this.s.set(0, 1, 0), i * 1.3), V(z, z, z))); }); this.tntM.instanceMatrix.needsUpdate = true;
    this.snaps.forEach((n, i) => { const u = M.running ? Math.max(0, 1 - Math.abs(s - n.i + 1) / 15) : 0, y = -2.2 + Math.sin(t * 1.4 + i * 2) * 0.35 + ss(0, 1, u) * n.h; this.snapM.setMatrixAt(i, this.m.compose(V(n.p.x, n.p.y + y, n.p.z), this.q.setFromEuler(this.e.set(0, this.face + Math.sin(t * 0.7 + i) * 0.5 * (1 - u), Math.sin(t * 2 + i) * 0.06)), V(1.15, 1.15, 1.15))); }); this.snapM.instanceMatrix.needsUpdate = true;
    if (mine(this.miner) && M.speed > 17 && !M.gone(M.s)) for (const x of [-0.8, 0.8]) if (Math.random() < dt * 30) this.k.sp.burst(V(x, -0.1, 0.6).applyQuaternion(M.q).add(M.P[Math.floor(M.s) % M.length]), 2, [0xffe14d, 0xffb52e], 3.4, 0.09, -5);
    this.green.update(dt, 0, eye); this.grey.update(dt, 0, eye);
  }
}
