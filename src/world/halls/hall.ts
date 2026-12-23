// A very big room (museums, and later the library and other grand places): two floors, a wide
// staircase, tall walls that the camera can look through from outside, visitors strolling about,
// and exhibits. Every exhibit does something when the child uses it, tells one true or silly fact,
// and is kept in the profile (`found`). A guide can start an exhibit hunt with clues.
// Like every room it is built on entry far from the city and thrown away on leaving.
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';
import type { R } from '../../engine/physics';
import { thin } from '../../engine/thin';
import type { Player } from '../../actors/player';
import type { LearnUi } from '../../ui/learnUi';
import type { Learner } from '../../learn/engine';
import type { Sparkles } from '../../fx/sparkles';
import type { FollowCam } from '../../engine/camera';
import { say, monsterVoice, type VoiceStyle } from '../../audio/voice';
import { ROOM_ORIGIN, type Room, type Usable } from '../interiors';
import { Kit } from '../kit';
import { Riders } from '../park/ride';

type World = InstanceType<R['World']>;
export interface HallTools {
  ui: LearnUi; sp: Sparkles; cam: FollowCam; player: Player; learner: () => Learner | null;
  pay(n: number): void;
  ask(title: string, icon: string, note: string): Promise<boolean | null>;
  nextSong(): void;
  /** onto something from a rack in here (getabout.ts, `rack`; only in a room with `wheels`) */ lend(kind: 'scooter' | 'quad', color: number): void;
  /** how many beats of the song have gone by */ beat?(t: number): number;
  /** a title at the top for a moment */ title?(text: string): void;
  /** the shop's counter */ shop?(name: string): void;
  /** something new was built in the room on show: the screen stays black until it is ready */ ready?(): void;
  /** through a door inside a room: walk along `from`, black, swap, bright again, walk to `to` */
  through?(from: { x: number; z: number }[], swap: () => void, to: () => { x: number; z: number }, done: () => void): void;
}
export interface Show {
  id: string; name: string; face: string;
  /** where the child stands to use it (local), the label floats above */ at: [number, number, number];
  reach?: number; verb: string | (() => string);
  /** what it tells; a list is told in turn */ fact: string | string[];
  go?(): void;
  /** [with numbers and bigger words, with easy words] */ clue?: [string, string];
}
export const O = ROOM_ORIGIN;
/** the height of the second floor */
export const GY = 5.2;
const GUIDE_VOICE: VoiceStyle = { pitch: 0.75, rate: 1 };
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

export class Hall {
  readonly scene = new THREE.Scene(); readonly root = new THREE.Group(); readonly room: Room; readonly usables: Usable[] = [];
  /** everything that stands still, and everything that shines by itself */
  readonly k = new Kit(); readonly lit = new Kit();
  readonly shows: Show[] = []; readonly steps: ((dt: number, t: number, p: THREE.Vector3) => void)[] = [];
  /** more monsters to draw each frame, besides the visitors */ readonly crew: ((r: Riders, t: number) => void)[] = []; /** what the lamp shines on (local): move it for a part of the room far away */ readonly mid = new THREE.Vector3();
  readonly riders: Riders; readonly RAPIER: R; readonly world: World; private body; private t = 0;
  /** everything solid in here belongs to this */ get solidBody() { return this.body; }
  private hemi = new THREE.HemisphereLight(0xfff6e6, 0x8d86a8, 1.1); private sun = new THREE.DirectionalLight(0xfff2dc, 2.3);
  private spots: THREE.Vector3[] = []; private walls: { k: Kit; n: THREE.Vector3; at: number; sides: boolean }[] = [];
  private folk: { path: THREE.Vector3[]; i: number; p: THREE.Vector3; h: number; wait: number; look: number; v: number; ph: number }[] = [];
  /** the child's place in this room (local) */ readonly me = new THREE.Vector3();
  constructor(RAPIER: R, world: World, env: THREE.Texture | null, readonly T: HallTools, readonly key: string, name: string, readonly W: number, readonly D: number, readonly H: number) {
    this.RAPIER = RAPIER; this.world = world; const S = this.scene; S.environment = env; S.environmentIntensity = 0.55; S.background = new THREE.Color(0x9fd4ff); this.root.position.copy(O); S.add(this.root);
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(O.x, O.y, O.z));
    S.add(this.hemi, this.sun, this.sun.target); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const c = this.sun.shadow.camera, r = Math.max(W, D) * 0.62; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 80; this.sun.shadow.normalBias = 0.04; this.sun.shadow.bias = -0.0003;
    this.sun.position.set(O.x + 12, O.y + 34, O.z + 16); this.sun.target.position.set(O.x, O.y, O.z);
    this.riders = new Riders(this.root, 14);
    this.room = {
      scene: S, name, theme: 'lobby', big: true, spawn: new THREE.Vector3(O.x, O.y + 0.02, O.z + D / 2 - 2.6), usables: this.usables, items: [], held: null,
      grab() {}, throwHeld() {}, step() {}, camera() {}, onExit() {}, update: (dt, player, sky, night) => this.update(dt, player, sky, night),
      dispose: () => { world.removeRigidBody(this.body); S.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.keep) { m.geometry.dispose(); for (const q of [m.material].flat() as THREE.MeshStandardMaterial[]) { if (q.map && !q.map.userData.keep) q.map.dispose(); q.dispose(); } } }); },
    };
    (this.room as Room & { hall?: Hall }).hall = this; // for tests
    this.usables.push({ p: new THREE.Vector3(O.x, O.y + 1.8, O.z + D / 2 - 0.6), reach: 1.9, verb: () => 'Go outside', use: () => this.room.onExit() });
  }
  // ---------- solid things (local places, half sizes) ----------
  solid(x: number, y: number, z: number, hx: number, hy: number, hz: number, ry = 0, see = true) { const c = this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }), this.body); if (see) thin.add(c.handle); return c; }
  round(x: number, y: number, z: number, r: number, hh: number, see = true) { const c = this.world.createCollider(this.RAPIER.ColliderDesc.cylinder(hh, r).setTranslation(x, y, z), this.body); if (see) thin.add(c.handle); return c; }
  /** a slope along z */
  ramp(x: number, z0: number, y0: number, z1: number, y1: number, hw: number, up = 0) { const len = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y1 - y0, z0 - z1), h = up / 2 || 0.2, off = up ? up / 2 : -0.2; const c = this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(hw, h, len / 2).setTranslation(x, (y0 + y1) / 2 + off * Math.cos(a), (z0 + z1) / 2 + off * Math.sin(a)).setRotation({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }), this.body); thin.add(c.handle); return c; }
  // ---------- floor, walls, roof ----------
  /** a painted floor: `a` and `b` squares of `s` metres with thin lines of `line` */
  floor(x0: number, z0: number, x1: number, z1: number, y: number, a: string, b: string, line: string, s = 2) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 128, j * 128, 128, 128); g.globalAlpha = 0.08; g.fillStyle = '#000'; for (let q = 0; q < 26; q++) g.fillRect(i * 128 + ((q * 53) % 120), j * 128 + ((q * 37) % 124), 9 + (q % 5) * 8, 1.4); g.globalAlpha = 1; } g.strokeStyle = line; g.lineWidth = 3; for (const q of [0, 128, 256]) { g.beginPath(); g.moveTo(q, 0); g.lineTo(q, 256); g.moveTo(0, q); g.lineTo(256, q); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((x1 - x0) / (s * 2), (z1 - z0) / (s * 2)); t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.32, metalness: 0.02 })); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; this.root.add(m); return m;
  }
  /** a wall to decorate: things built in it vanish when looked at from outside. Local: x along the wall, z = 0 at its face, +z into the room */
  wall(side: 'n' | 's' | 'e' | 'w') { const { W, D } = this, a = { n: [0, -D / 2, 0], s: [0, D / 2, Math.PI], w: [-W / 2, 0, Math.PI / 2], e: [W / 2, 0, -Math.PI / 2] }[side], k = new Kit().origin(a[0], 0, a[1], a[2]); const n = new THREE.Vector3(Math.sin(a[2]), 0, Math.cos(a[2])); this.walls.push({ k, n, at: n.x * a[0] + n.z * a[1], sides: side === 'n' }); return k; }
  /** four walls with the door in the south one, all with panels, pilasters and a cornice */
  shell(c: { wall: number; panel: number; trim: number; dark: number }, windows = true) {
    const { W, D, H } = this; this.solid(0, -0.5, 0, W / 2 + 3, 0.5, D / 2 + 4, 0, false);
    this.solid(0, H, -D / 2 - 0.3, W / 2, H, 0.3); for (const s of [-1, 1]) this.solid(s * (W / 2 + 0.3), H, 0, 0.3, H, D / 2), this.solid(s * (W / 2 + 1.4) / 2, H, D / 2 + 0.3, (W / 2 - 1.4) / 2, H, 0.3); this.solid(0, 4, D / 2 + 1.9, 2, 4, 0.3);
    for (const side of ['n', 's', 'e', 'w'] as const) {
      const L = side === 'n' || side === 's' ? W : D, k = this.wall(side), door = side === 's' ? 1.5 : 0;
      if (door) for (const s of [-1, 1]) k.box(L / 2 - door, H, 0.2, c.wall, s * (L / 2 + door) / 2, H / 2, -0.1); else k.box(L, H, 0.2, c.wall, 0, H / 2, -0.1);
      if (door) k.box(3, H - 3.4, 0.2, c.wall, 0, 3.4 + (H - 3.4) / 2, -0.1).box(3.5, 0.35, 0.3, c.trim, 0, 3.4, 0.05).box(0.3, 3.4, 0.3, c.trim, -1.6, 1.7, 0.05).box(0.3, 3.4, 0.3, c.trim, 1.6, 1.7, 0.05);
      const n = Math.round(L / 5.5), step = L / n; for (let i = 0; i <= n; i++) { const x = -L / 2 + i * step; if (door && Math.abs(x) < 2) continue; k.box(0.7, H, 0.24, c.trim, x, H / 2, 0.08).box(0.95, 0.5, 0.36, c.dark, x, 0.25, 0.1).box(1.0, 0.4, 0.4, c.trim, x, H - 0.9, 0.1); }
      for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * step; if (door && Math.abs(x) < 2.6) continue; k.box(step - 1.2, 1.1, 0.1, c.panel, x, 0.95, 0.03).box(step - 0.9, 0.12, 0.2, c.dark, x, 1.65, 0.05); if (windows && side !== 'n') { k.box(step - 1.8, H * 0.32, 0.06, 0xbfe4ff, x, H * 0.72, 0.03).box(0.12, H * 0.32, 0.12, c.trim, x, H * 0.72, 0.06).box(step - 1.7, 0.14, 0.16, c.trim, x, H * 0.72, 0.06).box(step - 1.6, 0.2, 0.24, c.trim, x, H * 0.56, 0.08).box(step - 1.6, 0.2, 0.24, c.trim, x, H * 0.88, 0.08); } }
      k.box(L, 0.5, 0.5, c.trim, 0, H - 0.25, 0.2).box(L, 0.22, 0.7, c.dark, 0, H - 0.6, 0.12);
    }
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(W + 40, D + 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: c.dark, roughness: 1 })); m.position.y = -0.06; this.root.add(m); }
    // the way out: a green mat with an arrow
    this.k.box(2.4, 0.04, 1.5, 0x2f9e44, 0, 0.02, D / 2 - 0.9).add(new THREE.ConeGeometry(0.42, 0.74, 3), 0xdfe9df, 0, 0.06, D / 2 - 0.9, { rx: Math.PI / 2, sz: 0.06 });
    // ribs of the glass roof
    for (let z = -D / 2 + 1; z <= D / 2; z += (D - 2) / 6) { this.k.add(new THREE.TorusGeometry(W / 2, 0.16, 6, 40, Math.PI), c.trim, 0, H - 0.1, z, { sy: 0.32 }); } for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; this.k.box(0.14, 0.14, D, c.trim, Math.cos(a) * W / 2, H - 0.1 + Math.sin(a) * W * 0.16, 0); }
  }
  /** a second floor along the back and both sides, on columns, with a wide staircase in the middle; its floor is at GY */
  gallery(c: { slab: number; trim: number; post: number; rail: number; step: number; carpet: number; a: string; b: string; line: string }) {
    const { W, D, k } = this, X = W / 2, Z = D / 2, Y = GY, x1 = X - 6, z1 = -Z + 6.5, z2 = Z - 7;
    const slab = (ax: number, az: number, bx: number, bz: number) => { k.box(bx - ax, 0.4, bz - az, c.slab, (ax + bx) / 2, Y - 0.21, (az + bz) / 2); this.solid((ax + bx) / 2, Y - 0.2, (az + bz) / 2, (bx - ax) / 2, 0.2, (bz - az) / 2, 0, false); this.floor(ax, az, bx, bz, Y + 0.004, c.a, c.b, c.line, 1.5); };
    slab(-X, -Z, X, z1); slab(-X, z1, -x1, z2); slab(x1, z1, X, z2);
    // columns, and beams along the edge
    const post = (x: number, z: number) => { k.cyl(0.26, 0.3, Y - 0.4, c.post, x, (Y - 0.4) / 2, z, {}, 14).box(0.85, 0.35, 0.85, c.trim, x, 0.17, z).box(0.8, 0.3, 0.8, c.trim, x, Y - 0.55, z); this.round(x, 2.4, z, 0.32, 2.4); };
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) post(s * (x1 + 0.45), z1 + 0.3 + i * ((z2 - z1 - 0.9) / 3)); for (const x of [4.6, 10.2]) post(s * x, z1 - 0.45); }
    // the balustrade
    const rail = (ax: number, az: number, bx: number, bz: number) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.62)), ry = Math.atan2(bx - ax, bz - az); for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (i % 6 === 0) k.box(0.22, 1.15, 0.22, c.trim, x, Y + 0.57, z).ball(0.16, c.rail, x, Y + 1.24, z); else k.cyl(0.045, 0.075, 0.9, c.post, x, Y + 0.5, z, {}, 6); } k.box(0.2, 0.12, L, c.rail, (ax + bx) / 2, Y + 1.02, (az + bz) / 2, { ry }).box(0.24, 0.12, L, c.trim, (ax + bx) / 2, Y + 0.06, (az + bz) / 2, { ry }); this.solid((ax + bx) / 2, Y + 0.9, (az + bz) / 2, 0.08, 0.9, L / 2, ry); };
    for (const s of [-1, 1]) { rail(s * x1, z1, s * 2.75, z1); rail(s * x1, z1, s * x1, z2); rail(s * x1, z2, s * X, z2); }
    // the stairs
    const za = -1, n = 16, dz = (za - z1) / n; for (let i = 0; i < n; i++) { const y = (i + 1) * Y / n, z = za - (i + 0.5) * dz; k.box(5.4, y, dz, c.step, 0, y / 2 - 0.02, z).box(5.4, 0.05, dz + 0.08, c.trim, 0, y - 0.02, z + 0.04).box(2.6, 0.02, dz + 0.09, c.carpet, 0, y + 0.015, z + 0.045).box(2.6, Y / n, 0.02, c.carpet, 0, y - Y / n / 2, z + dz / 2 + 0.02); }
    this.ramp(0, za + 0.15, 0, z1, Y, 2.7); this.solid(0, 2.4, z1 - 0.2, 2.7, 2.3, 0.2); for (let i = 0; i < 6; i++) { const h = (i + 0.4) * Y / 6; this.solid(0, h / 2, za - (i + 0.5) * (za - z1) / 6, 2.7, h / 2, (za - z1) / 12); }
    const a = Math.atan2(Y, za - z1), L = Math.hypot(Y, za - z1); for (const s of [-1, 1]) { this.ramp(s * 2.75, za + 0.1, 0, z1, Y, 0.1, 2.6); k.box(0.2, 0.12, L, c.rail, s * 2.75, Y / 2 + 1.05, (za + z1) / 2, { rx: a }).box(0.24, 0.5, L, c.trim, s * 2.75, Y / 2 + 0.05, (za + z1) / 2, { rx: a }); for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12; k.cyl(0.045, 0.075, 0.9, c.post, s * 2.75, u * Y + 0.62, za - u * (za - z1), {}, 6); } k.box(0.42, 1.5, 0.42, c.trim, s * 2.75, 0.75, za + 0.1).ball(0.34, c.rail, s * 2.75, 1.75, za + 0.1); }
  }
  /** a picture painted on a canvas */
  picture(parent: THREE.Object3D, x: number, y: number, z: number, ry: number, w: number, h: number, paint: (g: CanvasRenderingContext2D, W: number, H: number) => void, glow = 0) {
    const c = document.createElement('canvas'); c.width = Math.round(w * 128); c.height = Math.round(h * 128); paint(c.getContext('2d')!, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: glow ? 0xffffff : 0, emissiveMap: glow ? t : null, emissiveIntensity: glow })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; parent.add(m); return { m, g: c.getContext('2d')!, t, w: c.width, h: c.height };
  }
  /** a gold frame round a picture (local x, y, z, turned by ry) */
  frame(x: number, y: number, z: number, ry: number, w: number, h: number, color = 0xd9a93a) { this.k.origin(x, y, z, ry); for (const s of [-1, 1]) this.k.box(w + 0.5, 0.25, 0.16, color, 0, s * (h / 2 + 0.12), 0.02).box(0.25, h, 0.16, color, s * (w / 2 + 0.12), 0, 0.02).ball(0.2, color, s * (w / 2 + 0.12), h / 2 + 0.12, 0.08).ball(0.2, color, s * (w / 2 + 0.12), -h / 2 - 0.12, 0.08); this.k.origin(0, 0, 0); }
  // ---------- exhibits ----------
  show(s: Show) {
    this.shows.push(s); this.spots.push(new THREE.Vector3(...s.at)); let turn = 0; const P = new THREE.Vector3(O.x + s.at[0], O.y + s.at[1] + 1.95, O.z + s.at[2]);
    this.usables.push({ p: P, reach: s.reach ?? 2.1, name: s.name, verb: () => (typeof s.verb === 'string' ? s.verb : s.verb()), use: () => {
      const f = typeof s.fact === 'string' ? s.fact : s.fact[turn++ % s.fact.length]; s.go?.(); if (f) { this.T.ui.toast(`${s.face} ${f}`, Math.min(9, 3 + f.length / 16)); say(f, GUIDE_VOICE); }
      this.find(s.id); this.hit(s);
    } });
  }
  /** keep in the profile what was found; true the first time */
  find(id: string) { const L = this.T.learner(); if (!L) return false; const f = (L.p.found ??= []); if (f.includes(id)) return false; f.push(id); L.save(); return true; }
  // ---------- the guide and the hunt ----------
  hunt: { list: Show[]; i: number; t: number } | null = null; private guide: any = null; private gp = new THREE.Vector3(); private asking = false; private joke = 0;
  addGuide(spec: Record<string, unknown>, at: [number, number, number], who: string, jokes: [string, string][], prize: { coins: number; text: string; onFirst?: () => void }) {
    this.guide = makeMonster(spec); this.root.add(this.guide.g); this.gp.set(...at); this.guide.g.position.copy(this.gp); this.round(at[0], at[1] + 1, at[2], 0.6, 1);
    this.prize = prize; this.usables.push({ p: new THREE.Vector3(O.x + at[0], O.y + at[1] + 2.6, O.z + at[2]), reach: 2.6, name: who, verb: () => (this.hunt ? 'Hear the clue' : `Talk to ${who}`), use: async () => {
      if (this.asking) return; if (this.hunt) { this.clue(); return; } this.asking = true;
      try {
        const hi = 'Hello! Want to play detective? I give you a clue. You find the exhibit!'; const i = await this.T.ui.story('🕵️', `<p style="font-size:30px;font-weight:700">${hi}</p>`, [{ text: 'Start the hunt', face: '🔎', color: '#ffd23f' }, { text: 'Tell me a joke', face: '😂', color: '#8fd8ff' }, { text: 'Just looking', face: '👋', color: '#b8f0a8' }], hi);
        if (i === 0) { const l = this.shows.filter((s) => s.clue).sort(() => Math.random() - 0.5).slice(0, 4); this.hunt = { list: l, i: 0, t: 0 }; this.clue(); }
        else if (i === 1) { const [q, a] = jokes[this.joke++ % jokes.length]; await this.T.ui.story('🤔', `<p style="font-size:30px;font-weight:700">${q}</p>`, [{ text: 'I give up!', face: '🤷', color: '#ffd23f' }], q); this.T.ui.toast(`😂 ${a}`, 5); say(a, GUIDE_VOICE); this.laugh = 2.5; }
      } finally { this.asking = false; }
    } });
  }
  private prize: { coins: number; text: string; onFirst?: () => void } = { coins: 10, text: '' }; private laugh = 0;
  clue() { const h = this.hunt!, s = h.list[h.i], easy = this.T.learner()?.track === 'reading', c = s.clue![easy ? 1 : 0]; h.t = 0; this.T.ui.toast(`🔎 ${h.i + 1}/4 · ${c}`, 8); say(c, GUIDE_VOICE); }
  private hit(s: Show) {
    const h = this.hunt; if (!h || h.list[h.i] !== s) return; const p = this.T.player.position; this.T.sp.burst(new THREE.Vector3(p.x, p.y + 1.6, p.z), 50, undefined, 4, 0.12, -1); h.i++; h.t = -5;
    if (h.i < h.list.length) { setTimeout(() => { if (this.hunt === h) this.clue(); }, 5200); return; }
    this.hunt = null; setTimeout(() => void this.win(), 4200);
  }
  private async win() {
    if (this.asking) return; this.asking = true;
    try { const r = await this.T.ask('Detective', '🕵️', 'You found all four! One last question.'); const n = r ? this.prize.coins : Math.round(this.prize.coins / 2); this.T.pay(n); const p = this.T.player.position; this.T.sp.rain(p, 80, 4); const first = this.find(`${this.key}:hunt`); if (first) this.prize.onFirst?.(); const t = first && this.prize.text ? this.prize.text : 'Great detective work!'; this.T.ui.toast(`🎉 ${t} 🪙 +${n}`, 5); say(t, GUIDE_VOICE); this.laugh = 3; } finally { this.asking = false; }
  }
  /** visitors going round and round this path, stopping to look at things */
  stroll(path: [number, number, number][], n: number) { const P = path.map((q) => new THREE.Vector3(...q)); for (let i = 0; i < n; i++) { const at = Math.floor((i / n) * P.length), a = P[at], b = P[(at + 1) % P.length]; this.folk.push({ path: P, i: (at + 1) % P.length, p: a.clone().lerp(b, 0.2 + Math.random() * 0.6), h: 0, wait: Math.random() * 3, look: this.folk.length, v: 0.9 + Math.random() * 0.7, ph: Math.random() * 6 }); } }
  /** build the meshes: call once, last */
  finish(o: THREE.MeshStandardMaterialParameters = {}) {
    this.k.mesh(this.root, { roughness: 0.6, ...o }); if ((this.lit as unknown as { parts: unknown[] }).parts.length) this.litM = this.lit.mesh(this.root, { roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.5 }).material as THREE.MeshStandardMaterial;
    if (this.litM) { this.litM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); }; this.litM.customProgramCacheKey = () => 'hall-lit'; }
    // from outside a wall is not there: drop every face that looks away from the room
    for (const w of this.walls) { const g = w.k.geo(), p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, keep: number[] = []; for (let i = 0; i < p.count; i += 3) { const out = n.getX(i) * w.n.x + n.getZ(i) * w.n.z; if (out > 0.3 || (w.sides && out > -0.3 && (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 * w.n.x + (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 * w.n.z > w.at + 0.02)) keep.push(i, i + 1, i + 2); }
      const q = new THREE.BufferGeometry(); for (const [name, a] of [['position', p], ['normal', n], ['color', c]] as const) { const f = new Float32Array(keep.length * 3); keep.forEach((i, j) => { f[j * 3] = a.getX(i); f[j * 3 + 1] = a.getY(i); f[j * 3 + 2] = a.getZ(i); }); q.setAttribute(name, new THREE.BufferAttribute(f, 3)); } g.dispose(); const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })); m.receiveShadow = true; this.root.add(m); }
    return this.room;
  }
  private litM: THREE.MeshStandardMaterial | null = null;
  /** 0 bright .. 1 dark: an exhibit can turn the lights down */
  dim = 0; private dimmed = 0;
  private update(dt: number, player: Player, sky: THREE.Color, night: number) {
    this.t += dt; const t = this.t, p = player.position, me = this.me.set(p.x - O.x, p.y - O.y, p.z - O.z);
    this.dimmed += (this.dim - this.dimmed) * Math.min(1, dt * 3); const lite = (1 - night * 0.45) * (1 - this.dimmed * 0.85);
    (this.scene.background as THREE.Color).copy(sky).multiplyScalar(1 - this.dimmed * 0.7); this.hemi.intensity = 1.15 * lite; this.sun.intensity = 2.3 * (1 - night * 0.6) * (1 - this.dimmed * 0.9); this.sun.color.setHex(night > 0.5 ? 0xffe0b0 : 0xfff2dc); this.scene.environmentIntensity = 0.55 * lite; if (this.litM) this.litM.emissiveIntensity = 0.45 + night * 0.35 + this.dimmed * 0.5;
    for (const f of this.steps) f(dt, t, me);
    // visitors
    this.sun.position.set(O.x + this.mid.x + 12, O.y + 34, O.z + this.mid.z + 16); this.sun.target.position.set(O.x + this.mid.x, O.y, O.z + this.mid.z);
    const R_ = this.riders; R_.begin(); for (const f of this.crew) f(R_, t);
    this.folk.forEach((f, i) => {
      const near = Math.hypot(f.p.x - me.x, f.p.z - me.z) < 1.5 && Math.abs(f.p.y - me.y) < 1.5; let step = 0;
      if (near) { const h = Math.atan2(me.x - f.p.x, me.z - f.p.z); f.h += Math.atan2(Math.sin(h - f.h), Math.cos(h - f.h)) * Math.min(1, dt * 5); }
      else if (f.wait > 0) { f.wait -= dt; let b = 1e9, bx = 0, bz = 0; for (const s of this.spots) { const d = Math.hypot(s.x - f.p.x, s.z - f.p.z); if (d < b && Math.abs(s.y - f.p.y) < 1) { b = d; bx = s.x; bz = s.z; } } if (b < 9) { const o = Math.abs(bx) > Math.abs(bz) * 0.9 ? [Math.sign(bx) * 40, bz] : [bx, Math.sign(bz) * 40], h = Math.atan2(o[0] - f.p.x, o[1] - f.p.z); f.h += Math.atan2(Math.sin(h - f.h), Math.cos(h - f.h)) * Math.min(1, dt * 3); } }
      else { const q = f.path[f.i], dx = q.x - f.p.x, dz = q.z - f.p.z, d = Math.hypot(dx, dz); if (d < 0.3) { f.i = (f.i + 1) % f.path.length; if (Math.random() < 0.6) f.wait = 2 + Math.random() * 5; } else { f.p.x += dx / d * f.v * dt; f.p.z += dz / d * f.v * dt; f.p.y += (q.y - f.p.y) * Math.min(1, f.v * dt / d); const h = Math.atan2(dx, dz); f.h += Math.atan2(Math.sin(h - f.h), Math.cos(h - f.h)) * Math.min(1, dt * 5); step = 1; } }
      const w = Math.sin(t * 7 * f.v + f.ph); R_.stand(f.look, V.set(f.p.x, f.p.y + (step ? Math.abs(w) * 0.07 : 0), f.p.z), f.h, step ? w * 0.06 : Math.sin(t * 1.3 + f.ph) * 0.02, step ? 0 : Math.sin(t * 2.2 + f.ph) * 0.02, 0.95);
    });
    R_.end();
    // the guide
    const g = this.guide; if (g) { this.laugh = Math.max(0, this.laugh - dt); const d = Math.hypot(me.x - this.gp.x, me.z - this.gp.z), h = d < 9 ? Math.atan2(me.x - this.gp.x, me.z - this.gp.z) : 0; g.g.rotation.y += Math.atan2(Math.sin(h - g.g.rotation.y), Math.cos(h - g.g.rotation.y)) * Math.min(1, dt * 4); poseMonster(g, t, this.laugh > 0 ? { emo: 'laugh', cheer: 1 } : { emo: 'happy', waveR: d < 9 && d > 3 ? Math.max(0, Math.sin(t * 3)) : 0, talk: d < 3.5 ? Math.max(0, Math.sin(t * 9)) * 0.3 : 0 }); }
    const hn = this.hunt; if (hn && !this.asking) { hn.t += dt; if (hn.t > 28) this.clue(); }
  }
}
const V = new THREE.Vector3();
export { pick, say, monsterVoice };
