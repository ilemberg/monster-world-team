// THE PLAY STORE from outside, the tallest building in the city: a stack of giant toy blocks that spell
// PLAY STORE from the top down, an open deck in the middle where slides start (world/slides.ts), a teddy
// bear as big as a house on the roof, and a shop front with toys as big as cars.
import * as THREE from 'three';
import type { R } from '../../engine/physics';
import { noClimb } from '../../engine/thin';
// @ts-ignore preview code is plain JS
import { rbox } from '../v2/core.js';
import { PLAY } from '../v2/city.js';
import type { Usable } from '../interiors';
import { Kit, signTex } from '../kit';
import { bulbs, shine } from '../park/ride';
import { DECK, DECK_H, RAINBOW, TOP } from '../slides';

type World = InstanceType<R['World']>;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, INK = 0x23263a, WHITE = 0xfff8ea, BASE = 20;
export const RED = 0xe8434f, YEL = 0xffc93a, BLUE = 0x2f7de1, GRN = 0x4fbf5a, PINK = 0xff7ab8, PUR = 0x8a5cf0, ORA = 0xff8f3a, TEAL = 0x2ec4b6;
export interface TowerTools { nightMats: [THREE.Material, number][]; /** the elevator: 0 inside, 1 the slide deck, 2 the very top, 3 the street */ lift(to: number): void }

/** a teddy bear that sits, 1.6 m high at size 1; `k.at` says where */
export function teddy(k: Kit, c: number, c2: number, bow = RED) {
  k.ball(0.62, c, 0, 0.56, 0, { sy: 1.02 }).ball(0.44, c2, 0, 0.56, 0.24, { sz: 0.92 }).ball(0.46, c, 0, 1.3, 0.04).ball(0.2, c2, 0, 1.2, 0.42, { sy: 0.8 }).ball(0.075, INK, 0, 1.28, 0.6).add(new THREE.TorusGeometry(0.08, 0.018, 5, 10, PI), INK, 0, 1.17, 0.6, { rz: PI }).ball(0.08, bow, 0, 0.98, 0.42);
  for (const s of [-1, 1]) k.ball(0.18, c, s * 0.36, 1.66, 0).ball(0.11, c2, s * 0.36, 1.66, 0.1, { sz: 0.8 }).ball(0.062, INK, s * 0.17, 1.4, 0.43).ball(0.02, 0xffffff, s * 0.15, 1.43, 0.485).ball(0.2, c, s * 0.62, 0.72, 0.22, { sy: 1.5, rz: s * 0.5, rx: -0.5 }).ball(0.25, c, s * 0.42, 0.2, 0.6, { sz: 1.6 }).ball(0.17, c2, s * 0.44, 0.22, 0.98, { sz: 0.35 }).box(0.24, 0.16, 0.1, bow, s * 0.15, 0.98, 0.4, { rz: s * 0.35 });
  return k;
}
const scaled = (k: Kit, x: number, y: number, z: number, ry: number, s: number) => { k.at.compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s)); return k; };

export class Tower {
  readonly group = new THREE.Group(); /** small things, only drawn from near by */ readonly near = new THREE.Group(); readonly usables: Usable[] = []; readonly box = new THREE.Box3(V(PLAY.x - 18, 0, PLAY.z - 18), V(PLAY.x + 18, 40, PLAY.z + 22));
  private body: InstanceType<R['RigidBody']>; private horse = new THREE.Group(); private pins = new THREE.Group(); private t = 0;
  /** where the elevator lets the child out: the deck, the top, the street */ readonly out = { deck: V(PLAY.x, DECK, PLAY.z + 5.2), top: V(PLAY.x - 6.6, TOP, PLAY.z + 3.4), street: V(PLAY.x - 7.6, 0, PLAY.z + 14.6) };
  constructor(scene: THREE.Scene, private RAPIER: R, private world: World, private T: TowerTools) {
    scene.add(this.group); this.group.add(this.near); this.group.name = 'playstore'; this.group.position.set(PLAY.x, 0, PLAY.z); this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(PLAY.x, 0, PLAY.z));
    const k = new Kit(), s = new Kit(), bd = new Kit(true), lit = new Kit(), h = PLAY.half, W = h * 2;
    this.blocks(k, bd); this.front(k, s, bd, lit, W); this.deck(k, bd); this.roof(k, bd);
    const m = k.mesh(this.group, { roughness: 0.5 }); shine(m, 0.3); shine(s.mesh(this.near, { roughness: 0.55 }), 0.32); const b = bd.mesh(this.group); b.material = bulbs.m; b.castShadow = false;
    // the windows: warm light behind them at night
    const g = lit.geo(), w = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.2, emissive: 0xffd48a, emissiveIntensity: 0 }); T.nightMats.push([w, 0.9]); const win = new THREE.Mesh(g, w); win.receiveShadow = true; this.group.add(win);
    this.group.traverse((o) => { o.userData.noCollide = true; }); for (let i = 0; i < this.body.numColliders(); i++) noClimb.add(this.body.collider(i).handle);
  }
  private solid(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0) { this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }), this.body); }

  /** nine letters, two under the deck and seven over it */
  private blocks(k: Kit, bd: Kit) {
    const word = 'PLAYSTORE', cs = [RED, BLUE, YEL, GRN, PINK, ORA, PUR, TEAL, RED], icons = ['🧸', '🚀', '⚽', '🦖', '🎈', '🚗', '🤖', '🦆', '🎁'], h = PLAY.half * 2, low = (DECK - BASE) / 2, up = (TOP - DECK - DECK_H) / 7;
    const c = document.createElement('canvas'); c.width = c.height = 1536; const x = c.getContext('2d')!; [...word].forEach((l, i) => { const X = (i % 3) * 512, Y = Math.floor(i / 3) * 512, col = '#' + new THREE.Color(cs[i]).getHexString(); x.save(); x.beginPath(); x.rect(X, Y, 512, 512); x.clip(); x.fillStyle = '#fff8ea'; x.fillRect(X, Y, 512, 512); x.fillStyle = col; x.globalAlpha = 0.16; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { x.beginPath(); x.arc(X + 50 + a * 82 + (b % 2) * 41, Y + 50 + b * 82, 15, 0, 7); x.fill(); } x.globalAlpha = 1; x.strokeStyle = col; x.lineWidth = 26; x.strokeRect(X + 30, Y + 30, 452, 452); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 430px Fredoka, system-ui, sans-serif'; x.lineJoin = 'round'; x.strokeStyle = '#23263a'; x.lineWidth = 34; x.strokeText(l, X + 256, Y + 278); x.fillStyle = col; x.fillText(l, X + 256, Y + 278); x.font = '74px sans-serif'; x.fillStyle = '#fff'; for (const [a, b] of [[88, 92], [424, 424]]) x.fillText(icons[i], X + a, Y + b); x.restore(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [], q = new THREE.Matrix4(), v = V();
    for (let i = 0; i < 9; i++) {
      const under = i > 6, H = under ? low : up, y = under ? BASE + (8 - i) * low : DECK + DECK_H + (6 - i) * up, ry = [0.06, -0.08, 0.09, -0.05, 0.08, -0.07, 0.04, -0.06, 0.05][i]; k.origin(0, y + H / 2, 0, ry).add(rbox(h, H - 0.25, h, 1.1), cs[i], 0, 0, 0); this.solid(0, y + H / 2, 0, h / 2, H / 2, h / 2, ry);
      // the round knobs that hold toy blocks together show at the edges
      for (const a of [-1, 1]) for (let j = -2; j <= 2; j++) k.box(0.5, 0.5, 1.6, cs[(i + 3) % 9], a * (h / 2 - 0.05), H / 2 - 0.3, j * 4.4).box(1.6, 0.5, 0.5, cs[(i + 3) % 9], j * 4.4, H / 2 - 0.3, a * (h / 2 - 0.05));
      for (let f = 0; f < 4; f++) { q.makeRotationY(ry + f * PI / 2).setPosition(0, y + H / 2, 0); const hw = h / 2 - 1.5, hh = H / 2 - 1.2, n = pos.length / 3, u0 = (i % 3) / 3, v0 = 1 - (Math.floor(i / 3) + 1) / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(a * hw, b * hh, h / 2 + 0.06).applyMatrix4(q); pos.push(v.x, v.y, v.z); v.set(0, 0, 1).transformDirection(q); nor.push(v.x, v.y, v.z); uv.push(u0 + (a > 0 ? 1 : 0) / 3, v0 + (b > 0 ? 1 : 0) / 3); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
      bd.origin(0, y + H / 2, 0, ry); for (let f = 0; f < 4; f++) for (let j = -4; j <= 4; j++) { const a = j * 2.7, r = h / 2 + 0.05, [bx, bz] = [[a, r], [r, a], [-a, -r], [-r, -a]][f]; bd.ball(0.2, RAINBOW[(j + 4 + i) % 6], bx, -H / 2 + 0.75, bz); }
    }
    k.origin(0, 0, 0); bd.origin(0, 0, 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }); this.T.nightMats.push([m, 0.55]); const o = new THREE.Mesh(g, m); o.receiveShadow = true; this.group.add(o);
  }
  /** the ground floor: shop windows, a door between a robot and a giraffe, the elevator to the slides, a rocking horse to look at */
  private front(k: Kit, s: Kit, bd: Kit, lit: Kit, W: number) {
    const h = W / 2, f = h - 0.25; k.box(W - 0.5, BASE, W - 0.5, 0x3a62d8, 0, BASE / 2, 0).box(W + 0.5, 0.9, W + 0.5, YEL, 0, BASE - 0.45, 0).box(W + 0.1, 0.7, W + 0.1, RED, 0, 0.35 - 0.36, 0).box(W + 0.3, 0.5, W + 0.3, YEL, 0, 9.6, 0); this.solid(0, BASE / 2, 0, h - 0.25, BASE / 2, h - 0.25);
    // stripes like on a present, and big windows with toys behind them on every side
    for (let a = 0; a < 4; a++) { const ry = a * PI / 2; k.origin(0, 0, 0, ry); lit.origin(0, 0, 0, ry); s.origin(0, 0, 0, ry); for (let i = 0; i < 9; i++) k.box(1.3, BASE - 10.4, 0.16, i % 2 ? RED : WHITE, (i - 4) * 2.85, 14.6, f + 0.04);
      for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 6.1 + (a ? 0 : Math.sign(i - 1.5) * 0.4); if (!a && (i === 1 || i === 2)) continue; lit.box(4.9, 6.4, 0.1, 0x9fdcff, x, 5.1, f + 0.06); k.box(5.3, 0.4, 0.4, WHITE, x, 1.8, f + 0.1).box(5.3, 0.4, 0.4, WHITE, x, 8.4, f + 0.1).box(0.35, 6.8, 0.4, WHITE, x - 2.5, 5.1, f + 0.1).box(0.35, 6.8, 0.4, WHITE, x + 2.5, 5.1, f + 0.1); const c = RAINBOW[(i + a * 2) % 6]; for (let j = 0; j < 6; j++) k.box(0.9, 0.12, 1.6, j % 2 ? WHITE : c, x - 2.25 + j * 0.9, 8.9, f + 0.8, { rx: 0.45 });
        // what stands in the window
        const z = f + 0.2; if ((i + a) % 3 === 0) { scaled(s, 0, 0, 0, ry, 1).ball(0.9, ORA, x - 0.6, 3.1, z, { sz: 0.3 }).ball(0.62, ORA, x - 0.6, 4.3, z, { sz: 0.3 }).ball(0.24, ORA, x - 1.1, 4.8, z, { sz: 0.3 }).ball(0.24, ORA, x - 0.1, 4.8, z, { sz: 0.3 }).ball(0.08, INK, x - 0.82, 4.4, z + 0.2).ball(0.08, INK, x - 0.38, 4.4, z + 0.2).ball(0.8, RED, x + 1.3, 2.8, z, { sz: 0.3 }).box(1.6, 0.25, 0.1, WHITE, x + 1.3, 2.8, z + 0.2); } else if ((i + a) % 3 === 1) { s.box(3, 0.9, 0.3, RED, x, 2.9, z).box(1.5, 0.8, 0.3, 0xbfe6ff, x - 0.1, 3.7, z).cyl(0.5, 0.5, 0.3, INK, x - 0.95, 2.4, z, { rx: PI / 2 }).cyl(0.5, 0.5, 0.3, INK, x + 0.95, 2.4, z, { rx: PI / 2 }).ball(0.5, YEL, x + 0.3, 6.6, z, { sz: 0.3 }).cyl(0.03, 0.03, 2.2, WHITE, x + 0.3, 5.2, z); } else { for (const [q, w, c2] of [[-1.2, 2.6, BLUE], [0.2, 2.6, YEL], [-0.5, 3.9, GRN], [1.5, 2.6, PINK]] as const) s.box(1.25, 1.25, 0.3, c2, x + q, w, z).ball(0.3, WHITE, x + q, w, z + 0.15, { sz: 0.3 }); } } }
    k.origin(0, 0, 0); lit.origin(0, 0, 0); s.origin(0, 0, 0);
    // the name in light bulbs over the door, on the street side and on the two others people see
    { const t = signTex('PLAY STORE', '#ff3d6e', '#fff6d8', 1536, 384), m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: 0.5 }); this.T.nightMats.push([m, 1.2]); for (const [ry, w] of [[0, 21], [PI / 2, 21], [-PI / 2, 21]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), m), c = Math.cos(ry), q = Math.sin(ry), z = h + 0.72; p.position.set(q * z, 14.6, c * z); p.rotation.y = ry; this.group.add(p); k.origin(0, 0, 0, ry).add(rbox(w + 1.2, w / 4 + 1.2, 0.8, 0.35), YEL, 0, 14.6, h + 0.28); bd.origin(0, 0, 0, ry); for (let i = 0; i <= 20; i++) for (const e of [-1, 1]) bd.ball(0.2, RAINBOW[i % 6], (i / 20 - 0.5) * (w + 0.6), 14.6 + e * (w / 8 + 0.3), h + 0.75); } k.origin(0, 0, 0); bd.origin(0, 0, 0); }
    // the door: a rainbow over it, a robot on one side and a giraffe on the other
    k.box(2.1, 3.0, 0.2, INK, 0, 1.5, f - 0.02).add(rbox(1.6, 2.7, 0.14, 0.06), RED, 0, 1.38, f + 0.12).ball(0.08, YEL, 0.5, 1.25, f + 0.22).ball(0.3, 0xbfe6ff, 0, 2.15, f + 0.2, { sz: 0.1 }).box(3.2, 0.1, 1.4, WHITE, 0, 0.05, f + 0.7); for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(2.0 + i * 0.34, 0.19, 7, 26, PI), RAINBOW[i], 0, 3.1, f + 0.3); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) k.cyl(0.19, 0.19, 3.1, RAINBOW[i], e * (2.0 + i * 0.34), 1.55, f + 0.3, {}, 8);
    this.solid(-2.7, 2, f + 0.3, 0.9, 2, 0.3); this.solid(2.7, 2, f + 0.3, 0.9, 2, 0.3);
    { const x = 4.7, z = f + 1.0; k.origin(x, 0, z).box(1.1, 1.1, 0.8, 0x9fb4c8, 0, 2.0, 0).box(0.9, 0.8, 0.8, 0xc6d4e2, 0, 3.05, 0).box(0.6, 0.12, 0.1, INK, 0, 2.85, 0.42).ball(0.15, YEL, -0.2, 3.2, 0.42).ball(0.15, YEL, 0.2, 3.2, 0.42).cyl(0.04, 0.04, 0.6, INK, 0, 3.7, 0).ball(0.14, RED, 0, 4.05, 0).ball(0.2, RED, 0, 2.1, 0.42, { sz: 0.3 }); for (const e of [-1, 1]) k.cyl(0.16, 0.16, 1.1, 0x7a8ea4, e * 0.75, 2.2, 0, { rz: e * 2.5 }).ball(0.22, RED, e * 1.05, 2.65, 0).box(0.4, 1.3, 0.5, 0x7a8ea4, e * 0.3, 0.75, 0).box(0.5, 0.25, 0.8, RED, e * 0.32, 0.12, 0.1); this.solid(x, 2, z, 0.7, 2, 0.5); }
    { const x = -4.6, z = f + 0.9; k.origin(x, 0, z, 0.25).ball(0.75, YEL, 0, 1.9, 0, { sz: 1.3 }).cyl(0.22, 0.36, 3.4, YEL, 0, 3.7, 0.7, { rx: 0.18 }).ball(0.42, YEL, 0, 5.4, 1.2, { sz: 1.3 }).ball(0.24, 0xffe9b0, 0, 5.3, 1.65); for (const e of [-1, 1]) { k.cyl(0.13, 0.16, 1.6, YEL, e * 0.4, 0.8, 0.55).cyl(0.13, 0.16, 1.6, YEL, e * 0.4, 0.8, -0.55).cyl(0.04, 0.04, 0.4, 0x9a5a2a, e * 0.18, 5.95, 1.1).ball(0.09, 0x9a5a2a, e * 0.18, 6.18, 1.1).ball(0.07, INK, e * 0.3, 5.55, 1.5); } for (let i = 0; i < 12; i++) k.ball(0.16, 0xc9702a, Math.cos(i * 2.4) * 0.66, 1.9 + Math.sin(i * 1.7) * 0.5, Math.sin(i * 2.4) * 0.8, { sx: 0.6 }); for (let i = 0; i < 5; i++) k.ball(0.14, 0xc9702a, (i % 2 ? 1 : -1) * 0.18, 2.8 + i * 0.5, 0.75 + i * 0.09); this.solid(x, 2, z, 0.6, 2, 0.8); }
    // the elevator to the slides, with its own door at the street
    this.door(k, this.out.street.x - PLAY.x, 0, f + 0.15, PUR, bd); { const t = signTex('SLIDES', '#8a5cf0', '#fff6d8', 512, 128), m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: 0.5 }); this.T.nightMats.push([m, 1.2]); const p = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.75), m); p.position.set(this.out.street.x - PLAY.x, 3.9, f + 0.62); this.group.add(p); }
    { const p = this.out.street, y = 2.9; this.usables.push({ p: V(p.x - 0.8, y, p.z), reach: 1.7, name: 'elevator', verb: () => 'Ride up to the MEGA SLIDE', use: () => this.T.lift(2) }, { p: V(p.x + 1.2, y, p.z), reach: 1.6, name: 'elevator', verb: () => 'Ride up to the slide deck', use: () => this.T.lift(1) }); }
    // a rocking horse as big as a van rocks on its own
    { const q = new Kit(), C = 0xf0ece4; for (const e of [-1, 1]) q.add(new THREE.TorusGeometry(3.4, 0.14, 7, 20, 1.5), RED, e * 0.7, 3.42, 0, { ry: PI / 2, rx: 0, rz: 0 }); q.ball(0.9, C, 0, 2.2, 0, { sz: 1.6 }).cyl(0.4, 0.62, 1.5, C, 0, 3.1, 1.25, { rx: 0.5 }).ball(0.5, C, 0, 3.85, 1.7, { sz: 1.5 }).ball(0.36, PINK, 0, 3.7, 2.3).box(1.3, 0.3, 1.1, BLUE, 0, 2.95, -0.1).box(1.1, 0.6, 0.2, YEL, 0, 3.15, -0.6); for (const e of [-1, 1]) q.ball(0.09, INK, e * 0.42, 4.05, 1.9).cone(0.15, 0.4, C, e * 0.24, 4.4, 1.5).cyl(0.2, 0.17, 1.8, C, e * 0.55, 1.1, 1.0, { rx: -0.25 }).cyl(0.2, 0.17, 1.8, C, e * 0.55, 1.1, -1.0, { rx: 0.25 }); for (let i = 0; i < 6; i++) q.ball(0.26, PUR, 0, 4.4 - i * 0.28, 1.35 - i * 0.17); for (let i = 0; i < 4; i++) q.ball(0.24, PUR, 0, 2.6 - i * 0.24, -1.45 - i * 0.12);
      // the curved feet: a quarter ring under the horse
      const m = q.mesh(this.horse, { roughness: 0.45 }); shine(m, 0.35); this.horse.position.set(-12.2, 0, h + 5.1); this.horse.rotation.y = 0.5; this.group.add(this.horse); this.solid(-12.2, 1.6, h + 5.1, 1.2, 1.6, 2.2, 0.5); }
  }
  /** elevator doors with a face over them */
  private door(k: Kit, x: number, y: number, z: number, c: number, bd: Kit) { k.origin(x, y, z).box(2.5, 3.3, 0.5, c, 0, 1.65, 0).box(0.92, 2.5, 0.12, 0xcfd6e4, -0.48, 1.27, 0.24).box(0.92, 2.5, 0.12, 0xcfd6e4, 0.48, 1.27, 0.24).ball(0.16, YEL, 0.0, 2.85, 0.26, { sz: 0.4 }); bd.origin(x, y, z); for (let i = 0; i < 7; i++) for (const e of [-1, 1]) bd.ball(0.09, RAINBOW[i % 6], e * 1.25, 0.4 + i * 0.45, 0.24); k.origin(0, 0, 0); bd.origin(0, 0, 0); this.solid(x, y + 1.65, z - 0.2, 1.25, 1.65, 0.42); }
  /** the open floor in the middle: crayons hold up the blocks above */
  private deck(k: Kit, bd: Kit) {
    const y = DECK, H = DECK_H, e = PLAY.half - 2.2; for (const [i, a, b] of [[0, -1, -1], [1, 1, -1], [2, -1, 1], [3, 1, 1]]) { const c = [RED, BLUE, GRN, ORA][i]; k.cyl(1.15, 1.15, H - 1.6, c, a * e, y + (H - 1.6) / 2, b * e, {}, 20).cyl(0.45, 1.15, 1.2, c, a * e, y + H - 1.0, b * e, {}, 20).cyl(1.18, 1.18, 0.3, INK, a * e, y + 0.9, b * e, {}, 20).cyl(1.18, 1.18, 0.3, INK, a * e, y + H - 2.4, b * e, {}, 20).box(1.0, 1.6, 0.1, WHITE, a * e, y + 2.9, b * e + (b > 0 ? 1.12 : 1.12)); this.solid(a * e, y + H / 2, b * e, 1.0, H / 2, 1.0); }
    // the middle: the elevator, with a face of blocks round it
    k.add(rbox(6.4, H, 5.2, 0.4), PUR, 0, y + H / 2, 0); this.solid(0, y + H / 2, 0, 3.2, H / 2, 2.6); this.door(k, 0, y, 2.75, 0x6d50e0, bd); for (const s of [-1, 1]) k.ball(0.7, WHITE, s * 1.5, y + 5.2, 2.5, { sz: 0.5 }).ball(0.34, INK, s * 1.4, y + 5.1, 2.82, { sz: 0.5 }); k.add(new THREE.TorusGeometry(0.9, 0.14, 7, 16, PI), WHITE, 0, y + 4.6, 2.72, { rz: PI });
    for (let i = 0; i <= 14; i++) for (const s of [-1, 1]) bd.ball(0.16, RAINBOW[i % 6], (i / 7 - 1) * 12, y + H - 0.35, s * 12.2).ball(0.16, RAINBOW[i % 6], s * 12.2, y + H - 0.35, (i / 7 - 1) * 12);
    const p = this.out.deck; this.usables.push({ p: V(p.x - 1.3, y + 2.8, p.z - 0.6), reach: 1.7, name: 'elevator', verb: () => 'Ride up to the very top', use: () => this.T.lift(2) }, { p: V(p.x + 1.3, y + 2.8, p.z - 0.6), reach: 1.7, name: 'elevator', verb: () => 'Ride down into the PLAY STORE', use: () => this.T.lift(0) });
  }
  /** the roof: a giant teddy bear with balloons looks out over the city */
  private roof(k: Kit, bd: Kit) {
    const y = TOP; teddy(scaled(k, 2.6, y - 0.1, -4.6, 0, 7.6), 0xd9964f, 0xf6d9a8, 0xe8434f); k.origin(0, 0, 0); this.solid(2.6, y + 5, -4.6, 4.6, 5, 4.2); this.solid(2.6, y + 1.5, 1.2, 4.6, 1.5, 2.4);
    this.door(k, this.out.top.x - PLAY.x, y, this.out.top.z - PLAY.z - 2.3, 0x6d50e0, bd); k.box(2.5, 3.3, 1.8, 0x8a5cf0, this.out.top.x - PLAY.x, y + 1.65, this.out.top.z - PLAY.z - 3.4); this.solid(this.out.top.x - PLAY.x, y + 1.65, this.out.top.z - PLAY.z - 3.4, 1.25, 1.65, 0.95);
    // five balloons in its paw
    for (let i = 0; i < 5; i++) { const a = i * 1.26, bx = 9.6 + Math.cos(a) * 2.6 * (i ? 1 : 0), bz = -2 + Math.sin(a) * 2.6 * (i ? 1 : 0), by = y + 17 + (i % 3) * 2.2, c = RAINBOW[i]; k.ball(1.9, c, bx, by, bz, { sy: 1.15 }).cone(0.3, 0.5, c, bx, by - 2.3, bz); const A = V(7.6, y + 6.2, -1.6), B = V(bx, by - 2.4, bz), d = B.clone().sub(A), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); k.cyl(0.05, 0.05, d.length(), WHITE, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, { rx: q.x, ry: q.y, rz: q.z }, 5); }
    // a pinwheel on every corner
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(0.1, 0.12, 4.4, WHITE, a * 11.6, y + 2.2, b * 11.6); void this.pins;
    const p = this.out.top; this.usables.push({ p: V(p.x, y + 2.8, p.z - 0.9), reach: 2, name: 'elevator', verb: () => 'Ride down into the PLAY STORE', use: () => this.T.lift(0) });
  }
  update(dt: number, eye: THREE.Vector3) { this.t += dt; const d = Math.hypot(eye.x - PLAY.x, eye.z - PLAY.z), on = d < 170 && eye.y < 90; this.near.visible = on; this.horse.visible = on; if (on) this.horse.rotation.x = Math.sin(this.t * 1.7) * 0.13; }
  best(p: THREE.Vector3): { u: Usable; d: number } | null { let b: { u: Usable; d: number } | null = null; for (const u of this.usables) { if (u.p.y - p.y > 3.6 || p.y > u.p.y) continue; const d = Math.hypot(u.p.x - p.x, u.p.z - p.z); if (d < u.reach && (!b || d < b.d)) b = { u, d }; } return b; }
  lights(put: (kind: 'bulb' | 'post', x: number, y: number, z: number, c: number) => void) { const { x, z, half: h } = PLAY; for (let i = 0; i < 5; i++) put('bulb', x - 10 + i * 5, 9.2, z + h + 1.6, RAINBOW[i]); for (const a of [-1, 1]) for (const b of [-1, 1]) { put('bulb', x + a * 8, DECK + 5.5, z + b * 8, YEL); put('bulb', x + a * 11.6, TOP + 4.6, z + b * 11.6, RAINBOW[a + b + 2]); } }
}
