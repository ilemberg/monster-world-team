// Inside the buildings. Every building's door leads to one room, styled by the shop
// on its sign. The room is built when the child walks in and thrown away when they
// leave. Everything in it is solid; small things can be picked up and thrown, and
// furniture does something: chairs to sit on, beds to bounce on, lights, doors and drawers.
import { Kit } from './kit';
import { PLUSH, plush } from './park/games';
import * as THREE from 'three';
import type { Shot } from '../fx/rocket';
// @ts-ignore preview code is plain JS
import { mat, pmat, mesh, G, rbox, rng, lerp, glow } from './v2/core.js';
// @ts-ignore
import { canvas, tex, T as T0 } from './v2/tex.js';
const T: any = T0;
import type { R } from '../engine/physics';
import type { Player } from '../actors/player';

type World = InstanceType<R['World']>;
type Body = InstanceType<R['RigidBody']>;
type Collider = InstanceType<R['Collider']>;

/** Something the child can use with the action button. */
export interface Usable {
  p: THREE.Vector3;       // where the label floats (world)
  reach: number;          // how close the child must be (to p, flat distance)
  verb: () => string;
  name?: string;
  use: () => void;
  /** works, but shows no label (it was explained at the start) */ quiet?: boolean;
}

export interface Item {
  mesh: THREE.Object3D; body: Body; collider: Collider; name: string; r: number;
}

export type Theme = 'diner' | 'shop' | 'hotel' | 'gym' | 'salon' | 'radio' | 'bank' | 'wash' | 'home' | 'lobby' | 'apartment' | 'cabin';
const THEMES: Record<string, Theme> = {
  'PIE PALACE': 'diner', 'GROWL CAFE': 'diner', 'BURP SODA': 'diner', 'DROOL DINER': 'diner',
  'MUNCH MART': 'shop', 'BOO-TIQUE': 'shop', 'TAIL TAILOR': 'shop', 'HORN POLISH': 'shop',
  'HOTEL ZZZ': 'hotel', 'SNORE INN': 'hotel',
  'FANG & FLOSS': 'salon', 'CLAW NAILS': 'salon', 'FUZZ SALON': 'salon', 'SCALE SPA': 'salon',
  'ROAR RADIO': 'radio', 'TICKLE GYM': 'gym', 'MONSTER BANK': 'bank', 'SLIME WASH': 'wash',
  'MY APARTMENT': 'lobby', 'MY CABIN': 'cabin',
};
export const themeOf = (name: string): Theme => THEMES[name] ?? 'home';

/** Rooms are built far from the city, so the two never touch. */
export const ROOM_ORIGIN = new THREE.Vector3(4000, 0, 4000);
const RW = 16, RD = 11, RH = 3.6; // room width, depth, wall height

const PAL: Record<Theme, { wall: string; wall2: string; floor: 'wood' | 'tile' | 'carpet'; accent: number[] }> = {
  diner: { wall: '#ffe3b8', wall2: '#ff9d8a', floor: 'tile', accent: [0xff5d73, 0x2ec4b6, 0xffc233] },
  shop: { wall: '#d9f2ea', wall2: '#9fdcc8', floor: 'tile', accent: [0x3d8bff, 0xffc233, 0xff8a1f] },
  hotel: { wall: '#e8dcff', wall2: '#c4b0f5', floor: 'carpet', accent: [0x7a5cff, 0xff7eb6, 0x2ec4b6] },
  gym: { wall: '#fff1c2', wall2: '#ffd166', floor: 'wood', accent: [0xff5d73, 0x3d8bff, 0x58c86a] },
  salon: { wall: '#ffe0ef', wall2: '#ffb3d1', floor: 'tile', accent: [0xff7eb6, 0x7fd8ff, 0xffffff] },
  radio: { wall: '#2a2440', wall2: '#3b3260', floor: 'carpet', accent: [0xff3d6e, 0x7fd8ff, 0xffd23f] },
  bank: { wall: '#f4ecd8', wall2: '#d8c79a', floor: 'tile', accent: [0x2f9e44, 0xffc928, 0x8a6f55] },
  wash: { wall: '#d6f0ff', wall2: '#9fd6ff', floor: 'tile', accent: [0x2ec4b6, 0xff7eb6, 0xffc233] },
  home: { wall: '#fdf0d5', wall2: '#ffcf99', floor: 'wood', accent: [0x58c86a, 0xff8a1f, 0x3d8bff] },
  lobby: { wall: '#ece6fa', wall2: '#cbbff2', floor: 'tile', accent: [0x7a5cff, 0xffc233, 0x2ec4b6] },
  apartment: { wall: '#f3f6fa', wall2: '#cfe0ef', floor: 'wood', accent: [0x3d8bff, 0xff7eb6, 0x2ec4b6] },
  cabin: { wall: 'logs', wall2: '#8a5a33', floor: 'wood', accent: [0xc0392b, 0x2f6e3b, 0xe0a040] },
};
/** The cabin's fire, so the chimney outside can smoke while it burns. */
export const cabinState = { fire: false };

const texCache = new Map<string, THREE.Texture>();
function wallTex(a: string, b: string) {
  const k = a + b; if (texCache.has(k)) return texCache.get(k)!;
  const t = tex(canvas(128, 128, (x: CanvasRenderingContext2D) => {
    if (a === 'logs') { // round logs stacked up
      for (let j = 0; j < 4; j++) { const g = x.createLinearGradient(0, j * 32, 0, j * 32 + 32); g.addColorStop(0, '#6b4226'); g.addColorStop(0.2, '#b07a4a'); g.addColorStop(0.55, '#c48c58'); g.addColorStop(0.9, '#7a4c2c'); g.addColorStop(1, '#4a2c18'); x.fillStyle = g; x.fillRect(0, j * 32, 128, 32); }
      x.globalAlpha = 0.25; x.fillStyle = '#4a2c18'; for (let i = 0; i < 40; i++) x.fillRect((i * 53) % 128, (i * 29) % 128, 18, 1);
      return;
    }
    x.fillStyle = a; x.fillRect(0, 0, 128, 128);
    x.fillStyle = b; for (let i = 0; i < 4; i++) x.fillRect(i * 32 + 12, 0, 8, 128);
    x.globalAlpha = 0.5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 32 + 28, j * 32 + 16 + (i % 2) * 16, 3, 0, 6.3); x.fill(); }
  }));
  texCache.set(k, t); return t;
}
function floorTex(kind: string, accent: number) {
  const k = kind + accent; if (texCache.has(k)) return texCache.get(k)!;
  const c = '#' + new THREE.Color(accent).getHexString();
  const t = kind === 'wood' ? T.wood.clone() : tex(canvas(128, 128, (x: CanvasRenderingContext2D) => {
    if (kind === 'tile') { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#f7f3ea' : c; x.fillRect(i * 32, j * 32, 32, 32); } }
    else { x.fillStyle = c; x.fillRect(0, 0, 128, 128); x.globalAlpha = 0.12; x.fillStyle = '#fff'; for (let i = 0; i < 400; i++) x.fillRect((i * 37) % 128, (i * 61) % 128, 2, 2); }
  }));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(kind === 'wood' ? 3 : 8, kind === 'wood' ? 2 : 5.5); t.needsUpdate = true;
  texCache.set(k, t); return t;
}

/** A face on a canvas: for pictures on the wall and the TV. */
function monsterPic(x: CanvasRenderingContext2D, W: number, H: number, col: string, t = 0) {
  x.fillStyle = '#bfe6ff'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#8fd07a'; x.fillRect(0, H * 0.75, W, H * 0.25);
  const cx = W / 2 + Math.sin(t * 2) * W * 0.2, cy = H * 0.52 - Math.abs(Math.sin(t * 4)) * H * 0.12, r = Math.min(W, H) * 0.26;
  x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, r, r * 1.1, 0, 0, 6.3); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - r * 0.35, cy - r * 0.2, r * 0.28, 0, 6.3); x.arc(cx + r * 0.35, cy - r * 0.2, r * 0.28, 0, 6.3); x.fill();
  x.fillStyle = '#1b1b2f'; x.beginPath(); x.arc(cx - r * 0.3, cy - r * 0.15, r * 0.12, 0, 6.3); x.arc(cx + r * 0.4, cy - r * 0.15, r * 0.12, 0, 6.3); x.fill();
  x.strokeStyle = '#1b1b2f'; x.lineWidth = r * 0.08; x.beginPath(); x.arc(cx, cy + r * 0.25, r * 0.35, 0.2, Math.PI - 0.2); x.stroke();
}

/** The game hooks in here: the shop till opens the shop screen. */
export const roomHooks: {
  onShop: null | (() => void);
  /** one learning question: true right, false wrong, null when the child quits */
  ask: null | ((title: string, icon: string, note: string) => Promise<boolean | null>);
  toast: null | ((text: string) => void);
  pay: null | ((coins: number) => void);
  onCloset: null | (() => void);
  onMusicNext: null | (() => void);
  onGames: null | (() => void);
  onElevator: null | ((to: number) => void);
  onRoof: null | (() => void);
  /** the cuddly toys won in the theme park */
  toys: null | (() => number[]);
} = { onShop: null, ask: null, toast: null, pay: null, onCloset: null, onMusicNext: null, onGames: null, onElevator: null, onRoof: null, toys: null };

export interface Room {
  scene: THREE.Scene;
  name: string; theme: Theme;
  spawn: THREE.Vector3; // where the child stands after walking in (world)
  usables: Usable[];
  items: Item[];
  held: Item | null;
  grab(it: Item): void;
  throwHeld(player: Player): void;
  update(dt: number, player: Player, skyTop: THREE.Color, night: number): void;
  step(player: Player): void;
  camera(dt: number, p: THREE.Vector3, cam: THREE.PerspectiveCamera, snap?: boolean): void;
  dispose(): void;
  /** a very big room (a museum): the street camera follows the child, and looks in through the walls */
  big?: boolean;
  /** a place with its own way home (space): leaving goes through here */
  exit?: () => void;
  /** the child is strapped in: nothing to press but the controls */
  flying?: boolean;
  /** where the camera looks while flying */
  view?: () => { p: THREE.Vector3; h: number; v: number; far: number };
  /** a film shot that takes the camera for now, or null (the way up to space) */
  shot?: () => Shot | null;
  /** the hero suits' powers work in here (HERO HQ), and its sign shows the child's hero name */
  powers?: boolean; renamed?: () => void;
  /** a place so big that the child may ride about in it (skateboard, e-scooter: rides.ts) */
  wheels?: boolean;
  /** Esc during such a film */
  skip?: () => void;
  /** the player's hands: hold for more power */
  push?: boolean;
  /** the stick, while flying */
  steer?: (x: number, y: number) => void;
  /** which line of buttons to show at the bottom (HOW in ui/hud.ts) */
  how?: () => string | null;
  /** how slippery the floor is at a place, 0 to 1 */
  slip?: (x: number, z: number) => number;
  onExit: () => void;
}

export function buildRoom(RAPIER: R, world: World, b: { name: string; color: number; theme?: Theme; arrive?: boolean }, index: number, env: THREE.Texture | null): Room {
  const theme: Theme = (b as any).theme ?? themeOf(b.name), arrive = !!(b as any).arrive, pal = PAL[theme], R0 = rng(1000 + index), rr = (a: number, c: number) => lerp(a, c, R0());
  const pick = <T,>(a: T[]) => a[(R0() * a.length) | 0];
  const scene = new THREE.Scene();
  scene.environment = env; scene.environmentIntensity = 0.5;
  scene.background = new THREE.Color(0x1b2140);
  const O = ROOM_ORIGIN;
  const root = new THREE.Group(); root.position.copy(O); scene.add(root);
  const bodies: Body[] = [];
  const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(O.x, O.y, O.z)); bodies.push(fixed);
  const usables: Usable[] = [], items: Item[] = [], anims: ((dt: number, t: number) => void)[] = [], bouncers: { x0: number; z0: number; x1: number; z1: number; y: number; v: number; m: THREE.Object3D }[] = [];
  const W2 = RW / 2, D2 = RD / 2;
  const at = (x: number, y: number, z: number) => new THREE.Vector3(O.x + x, O.y + y, O.z + z);
  const acc = pal.accent.map((c) => pmat(c, { roughness: 0.45, clearcoat: 0.4 }));
  const woodM = mat(0xc28a55, { map: T.wood, roughness: 0.7 }), darkWood = mat(0x7a4e2e, { map: T.wood, roughness: 0.7 });
  const whiteM = pmat(0xfbf7ee, { roughness: 0.35, clearcoat: 0.3 }), metalM = mat(0xc9ced8, { metalness: 0.7, roughness: 0.3 }), blackM = mat(0x23202c, { roughness: 0.5 });
  const fabric = (c: number) => mat(c, { roughness: 0.95 });

  /** A solid box collider, local coords, rotated about y. */
  const solid = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) => {
    const c = RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) });
    return world.createCollider(c, fixed);
  };
  // local → rotated offset helper for furniture placed with a yaw
  const rot = (ry: number, dx: number, dz: number) => [dx * Math.cos(ry) + dz * Math.sin(ry), -dx * Math.sin(ry) + dz * Math.cos(ry)];
  const group = (x: number, z: number, ry = 0, y = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return g; };

  // ---------- the room shell ----------
  const floor = mesh(new THREE.BoxGeometry(RW, 0.2, RD), mat(0xffffff, { map: floorTex(pal.floor, pal.accent[0]), roughness: pal.floor === 'carpet' ? 0.95 : 0.4 }), root, 0, -0.1, 0);
  floor.castShadow = false;
  solid(RW + 4, 0.4, RD + 4, 0, -0.2, 0);
  const wt = wallTex(pal.wall, pal.wall2).clone(); wt.repeat.set(RW / 2.5, RH / 2.5); wt.needsUpdate = true;
  const wallM = mat(0xffffff, { map: wt, roughness: 0.85 }), trimM = mat(new THREE.Color(pal.wall2).multiplyScalar(0.8).getHex(), { roughness: 0.6 });
  const wall = (w: number, h: number, x: number, z: number, ry: number) => { const m = mesh(new THREE.BoxGeometry(w, h, 0.3), wallM, root, x, h / 2, z); m.rotation.y = ry; return m; };
  wall(RW + 0.6, RH, 0, -D2 - 0.15, 0); wall(RD, RH, -W2 - 0.15, 0, Math.PI / 2); wall(RD, RH, W2 + 0.15, 0, Math.PI / 2);
  // front wall is low, so the camera sees in like a doll's house
  const lowH = 1.0;
  wall(W2 - 1.2, lowH, -(W2 + 1.2) / 2, D2 + 0.15, 0); wall(W2 - 1.2, lowH, (W2 + 1.2) / 2, D2 + 0.15, 0);
  solid(RW + 0.6, RH * 2, 0.3, 0, RH, -D2 - 0.15); solid(0.3, RH * 2, RD, -W2 - 0.15, RH, 0); solid(0.3, RH * 2, RD, W2 + 0.15, RH, 0);
  solid(W2 - 1.2, RH * 2, 0.3, -(W2 + 1.2) / 2, RH, D2 + 0.15); solid(W2 - 1.2, RH * 2, 0.3, (W2 + 1.2) / 2, RH, D2 + 0.15);
  solid(2.4, RH * 2, 0.3, 0, RH, D2 + 1.0); // behind the door, so nobody walks out into the void
  // baseboards
  for (const [w, x, z, ry] of [[RW, 0, -D2 + 0.02, 0], [RD, -W2 + 0.02, 0, Math.PI / 2], [RD, W2 - 0.02, 0, Math.PI / 2]] as number[][]) { const m = mesh(new THREE.BoxGeometry(w, 0.18, 0.08), trimM, root, x, 0.09, z); m.rotation.y = ry; }
  // the way out: a low arch over the doorway and a mat with an arrow (kept low so it never hides the child)
  const doorG = group(0, D2 + 0.1);
  mesh(new THREE.BoxGeometry(0.3, lowH + 0.3, 0.42), trimM, doorG, -1.15, (lowH + 0.3) / 2, 0); mesh(new THREE.BoxGeometry(0.3, lowH + 0.3, 0.42), trimM, doorG, 1.15, (lowH + 0.3) / 2, 0);
  const exitSign = mesh(new THREE.PlaneGeometry(1.4, 0.45), new THREE.MeshBasicMaterial({ map: tex(canvas(256, 80, (x: CanvasRenderingContext2D) => { x.fillStyle = '#2f9e44'; x.fillRect(0, 0, 256, 80); x.fillStyle = '#fff'; x.font = '700 50px Fredoka'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EXIT', 128, 44); })), toneMapped: false }), doorG, 0, lowH + 0.25, 0.0);
  exitSign.rotation.x = -0.5; exitSign.position.z = -0.3;
  const doorPanel = exitSign;
  const mat2 = mesh(new THREE.BoxGeometry(2.0, 0.03, 1.1), fabric(pal.accent[1]), root, 0, 0.015, D2 - 0.6); mat2.castShadow = false;
  const arrow = mesh(new THREE.ConeGeometry(0.35, 0.6, 3), glow(new THREE.Color(0xffffff)), root, 0, 0.04, D2 - 0.6); arrow.rotation.set(Math.PI / 2, 0, 0); arrow.scale.set(1, 1, 0.05);
  const exitP = at(0, 1.7, D2 - 0.4);
  let exitFn = () => {};
  if (theme !== 'apartment') usables.push({ p: exitP, reach: 1.9, verb: () => 'Go outside', use: () => exitFn() });
  else { for (const o of [doorG, mat2, arrow]) o.visible = false; solid(2.4, RH * 2, 0.3, 0, RH, D2 + 0.15); mesh(new THREE.BoxGeometry(2.4, lowH, 0.3), wallM, root, 0, lowH / 2, D2 + 0.15); }
  // windows in the back wall show the sky outside
  const skyM = glow(new THREE.Color(0x9fd4ff));
  for (const x of [-RW * 0.3, RW * 0.3]) {
    const fr = mesh(new THREE.BoxGeometry(2.6, 1.9, 0.12), trimM, root, x, 2.2, -D2 + 0.02);
    mesh(new THREE.PlaneGeometry(2.3, 1.6), skyM, root, x, 2.2, -D2 + 0.09);
    mesh(new THREE.BoxGeometry(0.08, 1.6, 0.06), trimM, root, x, 2.2, -D2 + 0.12); mesh(new THREE.BoxGeometry(2.3, 0.08, 0.06), trimM, root, x, 2.2, -D2 + 0.12);
    void fr;
  }
  // pictures on the side walls
  for (const s of [-1, 1]) {
    const col = '#' + new THREE.Color(pick(pal.accent)).getHexString();
    const pic = mesh(new THREE.PlaneGeometry(1.3, 1.0), new THREE.MeshStandardMaterial({ map: tex(canvas(128, 100, (x: CanvasRenderingContext2D) => monsterPic(x, 128, 100, col))), roughness: 0.6 }), root, s * (W2 - 0.07), 2.2, 1.2);
    pic.rotation.y = -s * Math.PI / 2; const f = mesh(new THREE.BoxGeometry(0.06, 1.15, 1.45), darkWood, root, s * (W2 - 0.01), 2.2, 1.2); void f;
  }

  // ---------- light ----------
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x8a7a6a, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.2); sun.position.set(O.x + 4, O.y + 12, O.z + 8); sun.target.position.copy(O); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -11; sc.right = 11; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 40; sun.shadow.normalBias = 0.03;
  let roomLight = true;
  const sw = mesh(rbox(0.25, 0.4, 0.06, 0.04), whiteM, root, 1.6, 1.3, D2 - 0.02); sw.rotation.y = Math.PI;
  const swNub = mesh(new THREE.BoxGeometry(0.07, 0.14, 0.06), acc[0], root, 1.6, 1.33, D2 - 0.06);
  usables.push({ p: at(1.6, 1.6, D2 - 0.3), reach: 1.3, verb: () => (roomLight ? 'Lights off' : 'Lights on'), use: () => { roomLight = !roomLight; swNub.position.y = roomLight ? 1.33 : 1.27; } });
  let lightK = 1;

  // ---------- pickable things ----------
  const shapes: Record<string, () => { m: THREE.Object3D; c: InstanceType<R['ColliderDesc']>; r: number }> = {};
  function makeItem(kind: string, x: number, y: number, z: number, color?: number): Item {
    const col = color ?? pick(pal.accent);
    let m: THREE.Object3D, c: InstanceType<R['ColliderDesc']>, r = 0.25;
    switch (kind) {
      case 'ball': { r = rr(0.2, 0.32); m = mesh(G.sph, pmat(col, { roughness: 0.35, clearcoat: 0.6 }), null); m.scale.setScalar(r); c = RAPIER.ColliderDesc.ball(r).setRestitution(0.7); break; }
      case 'box': { const s = rr(0.28, 0.45); r = s / 2; m = mesh(rbox(s, s * 0.8, s, 0.04), mat(col, { roughness: 0.8 }), null); const band = mesh(new THREE.BoxGeometry(s * 1.01, s * 0.15, s * 1.01), whiteM, m as THREE.Mesh); void band; c = RAPIER.ColliderDesc.cuboid(s / 2, s * 0.4, s / 2); break; }
      case 'can': { r = 0.1; const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 14), pmat(col, { metalness: 0.6, roughness: 0.3 }), g); mesh(new THREE.CylinderGeometry(0.081, 0.081, 0.06, 14), whiteM, g); m = g; c = RAPIER.ColliderDesc.cylinder(0.12, 0.08); break; }
      case 'fruit': { r = 0.13; const g = new THREE.Group(); const b = mesh(G.sph, pmat(col, { roughness: 0.4, clearcoat: 0.5 }), g); b.scale.setScalar(0.13); const st = mesh(G.cyl, darkWood, g, 0, 0.14, 0); st.scale.set(0.015, 0.06, 0.015); m = g; c = RAPIER.ColliderDesc.ball(0.13).setRestitution(0.3); break; }
      case 'pie': { r = 0.22; const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.09, 20), mat(0xe0a050, { roughness: 0.8 }), g); const top = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 20), mat(col, { roughness: 0.5 }), g, 0, 0.05, 0); void top; m = g; c = RAPIER.ColliderDesc.cylinder(0.05, 0.22); break; }
      case 'cup': { r = 0.1; const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.18, 14), whiteM, g); const s2 = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.01, 14), mat(col), g, 0, 0.085, 0); void s2; m = g; c = RAPIER.ColliderDesc.cylinder(0.09, 0.09); break; }
      case 'pillow': { r = 0.3; m = mesh(rbox(0.6, 0.18, 0.4, 0.09), fabric(col), null); c = RAPIER.ColliderDesc.cuboid(0.3, 0.09, 0.2).setRestitution(0.1); break; }
      case 'plush': { r = 0.22; const g = new THREE.Group(); const b = mesh(G.sph, mat(col, { roughness: 0.95, map: T.fur }), g); b.scale.set(0.22, 0.24, 0.2); for (const s of [-1, 1]) { const e = mesh(G.sph, whiteM, g, s * 0.08, 0.07, 0.17); e.scale.setScalar(0.06); const p = mesh(G.sph, blackM, g, s * 0.08, 0.07, 0.22); p.scale.setScalar(0.03); const h = mesh(G.cone, whiteM, g, s * 0.12, 0.25, 0); h.scale.set(0.04, 0.12, 0.04); } m = g; c = RAPIER.ColliderDesc.ball(0.22).setRestitution(0.2); break; }
      case 'coin': { r = 0.14; m = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 20), pmat(0xffc928, { metalness: 0.9, roughness: 0.25 }), null); c = RAPIER.ColliderDesc.cylinder(0.02, 0.14).setRestitution(0.3); break; }
      case 'bag': { r = 0.22; const g = new THREE.Group(); const b = mesh(G.sph, mat(0xc9a66b, { roughness: 0.95 }), g); b.scale.set(0.22, 0.26, 0.22); const tie = mesh(G.cone, mat(0xc9a66b), g, 0, 0.3, 0); tie.scale.set(0.08, 0.14, 0.08); m = g; c = RAPIER.ColliderDesc.ball(0.22); break; }
      case 'dumbbell': { r = 0.25; const g = new THREE.Group(); const bar = mesh(G.cyl, metalM, g); bar.scale.set(0.03, 0.5, 0.03); bar.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const w = mesh(G.sph, mat(col, { roughness: 0.5 }), g, s * 0.22, 0, 0); w.scale.setScalar(0.1); } m = g; c = RAPIER.ColliderDesc.capsule(0.15, 0.1).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }); break; }
      case 'sock': { r = 0.15; const g = new THREE.Group(); const a = mesh(rbox(0.12, 0.3, 0.12, 0.05), fabric(col), g); void a; const f = mesh(rbox(0.12, 0.1, 0.22, 0.05), fabric(col), g, 0, -0.12, 0.06); void f; m = g; c = RAPIER.ColliderDesc.cuboid(0.07, 0.15, 0.1); break; }
      case 'bottle': { r = 0.1; const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.24, 12), pmat(col, { roughness: 0.15, clearcoat: 1 }), g); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10), whiteM, g, 0, 0.16, 0); m = g; c = RAPIER.ColliderDesc.cylinder(0.14, 0.08); break; }
      case 'log': { r = 0.2; const g = new THREE.Group(); const l = mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.6, 12), mat(0x7a4e2e, { map: T.bark ?? T.wood, roughness: 0.9 }), g); l.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const e = mesh(new THREE.CircleGeometry(0.13, 12), mat(0xd9a66b, { roughness: 0.8 }), g, s * 0.301, 0, 0); e.rotation.y = s * Math.PI / 2; } m = g; c = RAPIER.ColliderDesc.capsule(0.22, 0.13).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }); break; }
      case 'marshmallow': { r = 0.12; const g = new THREE.Group(); const st = mesh(G.cyl, mat(0x9a6a3a), g, 0, 0, -0.2); st.scale.set(0.012, 0.6, 0.012); st.rotation.x = Math.PI / 2; const mm = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 12), mat(col === 0xffffff ? 0xffffff : 0xe9b06a, { roughness: 0.9 }), g, 0, 0, 0.1); mm.rotation.x = Math.PI / 2; m = g; c = RAPIER.ColliderDesc.capsule(0.25, 0.04).setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }); break; }
      case 'popcorn': { r = 0.14; const g = new THREE.Group(); const bx = mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.26, 4, 1, true), mat(0xffffff, { map: T.stripe ?? null, color: 0xff4d4d, side: THREE.DoubleSide }), g); bx.rotation.y = Math.PI / 4; for (let i = 0; i < 12; i++) { const k = mesh(G.sph, mat(0xfff3c4, { roughness: 0.9 }), g, Math.cos(i * 2.4) * 0.07, 0.13 + (i % 3) * 0.03, Math.sin(i * 2.4) * 0.07); k.scale.setScalar(0.04); } m = g; c = RAPIER.ColliderDesc.cylinder(0.13, 0.12); break; }
      default: { r = 0.25; m = mesh(G.sph, mat(col), null); m.scale.setScalar(0.25); c = RAPIER.ColliderDesc.ball(0.25); }
    }
    root.add(m);
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(O.x + x, O.y + y, O.z + z).setCcdEnabled(true).setLinearDamping(0.2).setAngularDamping(0.6));
    bodies.push(body);
    const collider = world.createCollider(c.setDensity(kind === 'pillow' || kind === 'sock' ? 60 : 250).setFriction(0.7), body);
    const it = { mesh: m, body, collider, name: kind, r };
    items.push(it); return it;
  }
  void shapes;

  // ---------- furniture kit ----------
  const sit = (x: number, y: number, z: number, facing: number, name: string, spin = 0) => {
    usables.push({ p: at(x, y + 0.6, z), reach: 1.4, verb: () => 'Sit', name, use: () => sitAt({ x: O.x + x, y: O.y + y, z: O.z + z, facing, spin }) });
  };
  let sitAt = (_s: { x: number; y: number; z: number; facing: number; spin: number }) => {};
  function table(x: number, z: number, w: number, d: number, m = woodM, h = 0.78, round = false) {
    const g = group(x, z);
    if (round) { const top = mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.08, 28), m, g, 0, h, 0); void top; const leg = mesh(G.cyl, metalM, g, 0, h / 2, 0); leg.scale.set(0.06, h, 0.06); const ft = mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.05, 20), metalM, g, 0, 0.03, 0); void ft; }
    else { mesh(rbox(w, 0.08, d, 0.03), m, g, 0, h, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = mesh(G.box, m, g, sx * (w / 2 - 0.1), h / 2, sz * (d / 2 - 0.1)); l.scale.set(0.08, h, 0.08); } }
    solid(w, h + 0.04, d, x, (h + 0.04) / 2, z);
    return g;
  }
  function chair(x: number, z: number, ry: number, m: THREE.Material) {
    const g = group(x, z, ry);
    mesh(rbox(0.5, 0.08, 0.5, 0.03), m, g, 0, 0.48, 0); mesh(rbox(0.5, 0.6, 0.07, 0.03), m, g, 0, 0.8, -0.22);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = mesh(G.box, darkWood, g, sx * 0.2, 0.24, sz * 0.2); l.scale.set(0.05, 0.48, 0.05); }
    solid(0.5, 0.52, 0.5, x, 0.26, z, ry);
    sit(x, 0.52, z, ry, 'chair');
  }
  function stool(x: number, z: number, m: THREE.Material, facing: number, h = 0.75) {
    const g = group(x, z);
    mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 20), m, g, 0, h, 0); const p = mesh(G.cyl, metalM, g, 0, h / 2, 0); p.scale.set(0.05, h, 0.05); mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.04, 20), metalM, g, 0, 0.02, 0);
    solid(0.4, h + 0.05, 0.4, x, (h + 0.05) / 2, z);
    sit(x, h + 0.05, z, facing, 'stool');
  }
  function sofa(x: number, z: number, ry: number, len: number, col: number) {
    const g = group(x, z, ry), m = fabric(col);
    mesh(rbox(len, 0.42, 0.9, 0.12), m, g, 0, 0.3, 0); mesh(rbox(len, 0.7, 0.25, 0.1), m, g, 0, 0.75, -0.35);
    for (const s of [-1, 1]) mesh(rbox(0.25, 0.6, 0.9, 0.1), m, g, s * (len / 2 - 0.12), 0.45, 0);
    for (let k = 0; k < Math.round(len / 0.9); k++) mesh(rbox(0.8, 0.14, 0.7, 0.06), fabric(new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.25).getHex()), g, (k - (Math.round(len / 0.9) - 1) / 2) * 0.85, 0.55, 0.05);
    solid(len, 0.62, 0.9, x, 0.31, z, ry);
    const [bx, bz] = rot(ry, 0, -0.35); solid(len, 1.1, 0.25, x + bx, 0.55, z + bz, ry);
    for (const u of [-len / 4, len / 4]) { const [ox, oz] = rot(ry, u, 0.05); sit(x + ox, 0.62, z + oz, ry, 'sofa'); }
  }
  function bed(x: number, z: number, ry: number, col: number, size = 1) {
    const g = group(x, z, ry), w = 1.5 * size, l = 2.2;
    mesh(rbox(w + 0.15, 0.35, l + 0.1, 0.06), darkWood, g, 0, 0.2, 0);
    const mat3 = mesh(rbox(w, 0.25, l, 0.1), whiteM, g, 0, 0.5, 0);
    const blanket = mesh(rbox(w + 0.04, 0.08, l * 0.65, 0.04), fabric(col), g, 0, 0.62, 0.35);
    mesh(rbox(w + 0.15, 1.1, 0.12, 0.05), darkWood, g, 0, 0.75, -l / 2);
    solid(w + 0.15, 0.62, l + 0.1, x, 0.31, z, ry);
    const [hx, hz] = rot(ry, 0, -l / 2); solid(w + 0.15, 1.3, 0.12, x + hx, 0.65, z + hz, ry);
    const ww = ry % Math.PI === 0 ? w : l, ll = ry % Math.PI === 0 ? l : w;
    bouncers.push({ x0: x - ww / 2, z0: z - ll / 2, x1: x + ww / 2, z1: z + ll / 2, y: 0.62, v: 9.5, m: g });
    void mat3; void blanket;
    const [px, pz] = rot(ry, 0, -l / 2 + 0.35); makeItem('pillow', x + px, 0.85, z + pz, 0xffffff);
  }
  /** A lamp you can switch on and off. */
  function lamp(x: number, z: number, col: number, h = 1.5, onTable = 0) {
    const g = group(x, z, 0, onTable);
    const pole = mesh(G.cyl, metalM, g, 0, h / 2, 0); pole.scale.set(0.03, h, 0.03); mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 16), metalM, g, 0, 0.02, 0);
    const shadeM = mat(col, { roughness: 0.8, emissive: col, emissiveIntensity: 0.9, side: THREE.DoubleSide });
    const shade = mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.35, 18, 1, true), shadeM, g, 0, h, 0); void shade;
    const bulb = mesh(G.sph, glow(new THREE.Color(0xfff0c0).multiplyScalar(2)), g, 0, h - 0.05, 0); bulb.scale.setScalar(0.07);
    const light = new THREE.PointLight(0xffd9a0, 4, 6, 1.6); light.position.set(0, h - 0.1, 0); g.add(light);
    if (!onTable) solid(0.4, h, 0.4, x, h / 2, z);
    let on = true;
    usables.push({ p: at(x, onTable + h * 0.75, z), reach: 1.3, verb: () => (on ? 'Lamp off' : 'Lamp on'), use: () => { on = !on; light.visible = on; bulb.visible = on; shadeM.emissiveIntensity = on ? 0.9 : 0; } });
  }
  /** A cupboard, fridge or wardrobe with a door on a hinge, and things inside. */
  function cupboard(x: number, z: number, ry: number, w: number, h: number, d: number, m: THREE.Material, name: string, inside: string[], take?: string) {
    const g = group(x, z, ry);
    // a hollow box: back, sides, top and bottom, so the things inside sit inside
    const t = 0.06, innerM = mat(0xf2f2f2, { roughness: 0.5, emissive: name === 'fridge' ? 0xdff4ff : 0x000000, emissiveIntensity: 0 });
    mesh(new THREE.BoxGeometry(w, h, t), m, g, 0, h / 2, -d / 2 + t / 2);
    for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(t, h, d), m, g, sx * (w / 2 - t / 2), h / 2, 0);
    mesh(new THREE.BoxGeometry(w, t, d), m, g, 0, h - t / 2, 0); mesh(new THREE.BoxGeometry(w, t, d), m, g, 0, t / 2, 0);
    mesh(new THREE.BoxGeometry(w - 2 * t, h - 2 * t, 0.02), innerM, g, 0, h / 2, -d / 2 + t + 0.01);
    // shelves and things inside
    const stuff = new THREE.Group(); g.add(stuff);
    const nS = Math.max(2, Math.round(h / 0.55));
    for (let k = 1; k < nS; k++) mesh(new THREE.BoxGeometry(w - 2 * t, 0.03, d - t), innerM, stuff, 0, (h * k) / nS, t / 2);
    inside.forEach((kind, i) => {
      const sx = ((i % 3) - 1) * (w * 0.28), sy = (h * (1 + Math.floor(i / 3))) / nS + 0.12;
      if (sy > h - 0.1) return;
      const c = pick(pal.accent);
      const o = kind === 'can' ? mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 12), pmat(c, { metalness: 0.5, roughness: 0.3 }), stuff, sx, sy, 0)
        : kind === 'shirt' ? mesh(rbox(0.36, 0.5, 0.04, 0.03), fabric(c), stuff, sx, sy + 0.12, 0)
          : mesh(G.sph, pmat(c, { roughness: 0.4 }), stuff, sx, sy, 0);
      if (kind !== 'can' && kind !== 'shirt') o.scale.setScalar(0.1);
    });
    const hinge = new THREE.Group(); hinge.position.set(-w / 2, 0, d / 2); g.add(hinge);
    const door = mesh(rbox(w, h - 0.04, 0.08, 0.04), m, hinge, w / 2, h / 2, 0.04); void door;
    const handle = mesh(rbox(0.05, Math.min(0.5, h * 0.25), 0.06, 0.02), metalM, hinge, w - 0.12, h * 0.55, 0.12); void handle;
    solid(w, h, d, x, h / 2, z, ry);
    let open = false, a = 0;
    anims.push((dt) => { a += ((open ? 1.9 : 0) - a) * Math.min(1, dt * 7); hinge.rotation.y = -a; innerM.emissiveIntensity = name === 'fridge' && a > 0.05 ? 0.35 : 0; });
    // press to open; if something can be taken, the next press takes it; the next closes
    const [fx, fz] = rot(ry, 0, d / 2 + 0.3);
    let took = false;
    usables.push({
      p: at(x + fx, Math.min(h * 0.6, 1.5), z + fz), reach: 1.5, name,
      verb: () => (!open ? 'Open' : take && !took ? `Take a ${take}` : 'Close'),
      use: () => {
        if (!open) { open = true; took = false; return; }
        if (take && !took && !room.held) { took = true; const it = makeItem(take, x + fx, 1.2, z + fz); room.grab(it); return; }
        open = false;
      },
    });
  }
  /** A chest of drawers: each press opens the next drawer, then closes them all. */
  function drawers(x: number, z: number, ry: number, col: number, things: string) {
    const g = group(x, z, ry), m = pmat(col, { roughness: 0.5 }), w = 1.2, h = 1.0, d = 0.55;
    mesh(rbox(w, h, d, 0.04), m, g, 0, h / 2, 0);
    const dr: { g: THREE.Group; o: number }[] = [];
    for (let k = 0; k < 3; k++) {
      const dg = new THREE.Group(); dg.position.set(0, 0.2 + k * 0.3, 0); g.add(dg);
      mesh(new THREE.BoxGeometry(w - 0.12, 0.24, 0.05), mat(new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.3).getHex(), { roughness: 0.5 }), dg, 0, 0, d / 2 + 0.01);
      mesh(new THREE.BoxGeometry(w - 0.16, 0.02, d - 0.1), mat(0xe8dcc8), dg, 0, -0.1, 0.0);
      for (let i = 0; i < 3; i++) { const t = mesh(things === 'sock' ? rbox(0.18, 0.08, 0.3, 0.04) : G.sph, fabric(pick(pal.accent)), dg, (i - 1) * 0.3, -0.04, 0); if (things !== 'sock') t.scale.setScalar(0.08); }
      const knob = mesh(G.sph, metalM, dg, 0, 0, d / 2 + 0.06); knob.scale.setScalar(0.04);
      dr.push({ g: dg, o: 0 });
    }
    solid(w, h, d, x, h / 2, z, ry);
    let n = 0;
    anims.push((dt) => dr.forEach((q, k) => { q.o += ((k < n ? 0.42 : 0) - q.o) * Math.min(1, dt * 8); q.g.position.z = q.o; }));
    const [fx, fz] = rot(ry, 0, d / 2 + 0.4);
    usables.push({ p: at(x + fx, 1.1, z + fz), reach: 1.4, verb: () => (n < 3 ? 'Open a drawer' : 'Close drawers'), name: 'drawers', use: () => { n = n < 3 ? n + 1 : 0; } });
  }
  /** Shelves with things on them that can be taken off and thrown. */
  function shelves(x: number, z: number, ry: number, w: number, kinds: string[], col: number) {
    const g = group(x, z, ry), m = pmat(col, { roughness: 0.5 }), d = 0.5, levels = [0.05, 0.6, 1.15, 1.7];
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.06, 2.0, d), m, g, s * w / 2, 1.0, 0);
    mesh(new THREE.BoxGeometry(w, 2.0, 0.04), m, g, 0, 1.0, -d / 2);
    for (const y of levels) { mesh(new THREE.BoxGeometry(w, 0.05, d), m, g, 0, y, 0); const [ox, oz] = rot(ry, 0, 0); solid(w, 0.05, d, x + ox, y, z + oz, ry); }
    const [bx, bz] = rot(ry, 0, -d / 2); solid(w, 2.0, 0.06, x + bx, 1.0, z + bz, ry);
    for (const s of [-1, 1]) { const [sx, sz] = rot(ry, s * w / 2, 0); solid(0.06, 2.0, d, x + sx, 1.0, z + sz, ry); }
    levels.slice(1).forEach((y) => { const n = Math.floor(w / 0.45); for (let i = 0; i < n; i++) { if (R0() < 0.25) continue; const [ix, iz] = rot(ry, (i - (n - 1) / 2) * 0.42, 0.02); makeItem(pick(kinds), x + ix, y + 0.25, z + iz); } });
  }
  function counter(x: number, z: number, len: number, m: THREE.Material, ry = 0) {
    const g = group(x, z, ry);
    mesh(rbox(len, 1.0, 0.8, 0.05), m, g, 0, 0.5, 0); mesh(rbox(len + 0.1, 0.08, 0.95, 0.03), whiteM, g, 0, 1.04, 0);
    solid(len + 0.1, 1.08, 0.95, x, 0.54, z, ry);
  }
  /** The shop job: take a box from the pile, carry it to the glowing shelf, answer to stock it. */
  function shopJob() {
    const SX = [-4.8, 0, 4.8], N = 5;
    const job = { on: false, carry: null as THREE.Object3D | null, done: 0, rights: 0, target: 0, asking: false };
    const boxM = mat(0xc9a06b, { roughness: 0.85 }), tapeM = mat(0xeedc9a, { roughness: 0.6 });
    const crate = (parent: THREE.Object3D | null) => { const b = mesh(rbox(0.6, 0.42, 0.5, 0.04), boxM, parent); mesh(new THREE.BoxGeometry(0.61, 0.07, 0.51), tapeM, b as THREE.Mesh); return b; };
    const pile = group(-6.0, 3.0), pileBoxes: THREE.Object3D[] = [];
    for (let i = 0; i < N; i++) { const b = crate(pile); b.position.set((i % 2) * 0.66 - 0.33, 0.21 + Math.floor(i / 2) * 0.43, 0); b.rotation.y = (R0() - 0.5) * 0.2; pileBoxes.push(b); }
    solid(1.4, 1.3, 0.6, -6.0, 0.65, 3.0);
    // a sign by the pile
    const sign = mesh(new THREE.PlaneGeometry(1.3, 0.5), new THREE.MeshBasicMaterial({ map: tex(canvas(256, 100, (x: CanvasRenderingContext2D) => { x.fillStyle = '#ffc928'; x.fillRect(0, 0, 256, 100); x.fillStyle = '#23305a'; x.font = '700 40px Fredoka'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HELP WANTED', 128, 52); })), toneMapped: false }), root, -6.0, 1.75, 3.0);
    sign.rotation.y = Math.PI * 0.15;
    // the glowing arrow over the place to go next
    const mark = new THREE.Group(); root.add(mark); mark.visible = false;
    const cone = mesh(new THREE.ConeGeometry(0.22, 0.45, 18), glow(new THREE.Color(0xffd23f)), mark); cone.rotation.x = Math.PI;
    const ring = mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 40), glow(new THREE.Color(0xffd23f)), mark, 0, 0, 0); ring.rotation.x = Math.PI / 2;
    const stocked: THREE.Object3D[] = [];
    const markAt = () => {
      if (!job.on) { mark.visible = false; return; }
      mark.visible = true;
      if (job.carry) { mark.position.set(SX[job.target], 0, -0.2); } else mark.position.set(-6.0, 0, 2.2);
    };
    const end = (paid: boolean) => {
      if (job.carry) { root.remove(job.carry); job.carry = null; if (playerRef) playerRef.holding = false; }
      if (paid) { const pay = N + job.rights; roomHooks.pay?.(pay); roomHooks.toast?.(`Shift done! The boss pays you 🪙 ${pay}. Great work!`); }
      job.on = false; markAt();
    };
    usables.push({ p: at(1.4, 1.7, 2.6), reach: 1.4, name: 'shop job', verb: () => (job.asking ? '' : job.on ? 'Stop work' : 'Work a shift'), use: () => {
      if (job.on) { end(false); roomHooks.toast?.('Shift stopped. Come back any time!'); return; }
      job.on = true; job.done = 0; job.rights = 0; job.target = (R0() * 3) | 0;
      pileBoxes.forEach((b) => (b.visible = true)); stocked.forEach((o) => root.remove(o)); stocked.length = 0;
      roomHooks.toast?.('You got the job! Take a box from the pile by the sign.'); markAt();
    } });
    usables.push({ p: at(-6.0, 1.4, 2.3), reach: 1.7, name: 'box pile', verb: () => (job.on && !job.carry && !room.held ? 'Take a box' : ''), use: () => {
      pileBoxes[N - 1 - job.done].visible = false;
      job.carry = crate(root); if (playerRef) playerRef.holding = true;
      roomHooks.toast?.('Take it to the shelf with the glowing arrow!'); markAt();
    } });
    for (let k = 0; k < 3; k++) usables.push({ p: at(SX[k], 1.4, -0.35), reach: 1.6, name: 'shelf', verb: () => (job.carry && job.target === k && !job.asking ? 'Stock the shelf' : ''), use: async () => {
      if (!roomHooks.ask) return;
      job.asking = true;
      const r = await roomHooks.ask('Stock the shelf', '📦', 'Answer right to put the things on the shelf!');
      job.asking = false;
      if (r === null) { end(false); return; }
      if (!r) { roomHooks.toast?.('Oops, the box wobbled! Try another one.'); return; }
      // the things go on the shelf
      job.rights++; roomHooks.pay?.(1);
      for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const c = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12), pmat(pick(pal.accent), { metalness: 0.5, roughness: 0.3 }), g); void c; g.position.set(SX[k] + (i - 2.5) * 0.36, 0.06 + 0.11, -0.95); root.add(g); stocked.push(g); g.userData.pop = 0; }
      root.remove(job.carry!); job.carry = null; if (playerRef) playerRef.holding = false;
      job.done++;
      if (job.done >= N) { end(true); return; }
      job.target = (job.target + 1 + ((R0() * 2) | 0)) % 3;
      roomHooks.toast?.(`Nice! ${N - job.done} more box${N - job.done > 1 ? 'es' : ''} to go.`); markAt();
    } });
    anims.push((dt, tt) => {
      if (mark.visible) { cone.position.y = 2.6 + Math.sin(tt * 4) * 0.15; ring.scale.setScalar(1 + Math.sin(tt * 3) * 0.08); ring.position.y = 0.03; }
      if (job.carry && playerRef) { playerRef.holding = true; const hp = playerRef.handPoint(v3b); job.carry.position.set(hp.x - O.x, hp.y - O.y, hp.z - O.z); job.carry.rotation.y = playerRef.facing; }
      for (const o of stocked) if (o.userData.pop < 1) { o.userData.pop = Math.min(1, o.userData.pop + dt * 3); o.scale.setScalar(Math.sin(o.userData.pop * Math.PI * 0.5) * (1 + Math.sin(o.userData.pop * Math.PI) * 0.4)); }
    });
    jobEnd = () => { if (job.carry && playerRef) playerRef.holding = false; };
  }
  let jobEnd = () => {};
  const v3b = new THREE.Vector3();

  /** The elevator at the back: buttons for each floor. Doors slide open and shut. */
  let elevDoors = arrive ? 1 : 0, elevWant = 0, elevHold = arrive ? 1.4 : 0;
  function elevator(stops: { verb: string; to: number }[], here: string) {
    const g = group(0, -D2 + 0.18);
    const frameM = mat(0xb9bfca, { metalness: 0.8, roughness: 0.3 });
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.26, 2.9, 0.34), frameM, g, s * 1.12, 1.45, 0);
    mesh(new THREE.BoxGeometry(2.5, 0.34, 0.34), frameM, g, 0, 3.05, 0);
    mesh(new THREE.PlaneGeometry(2.0, 2.8), mat(0xd9c9a3, { roughness: 0.6, emissive: 0xffe9b0, emissiveIntensity: 0.4 }), g, 0, 1.4, -0.12);
    const doorM = mat(0xd5dae2, { metalness: 0.85, roughness: 0.22 });
    const dl = mesh(rbox(1.0, 2.78, 0.06, 0.02), doorM, g, -0.5, 1.4, 0.06), dr = mesh(rbox(1.0, 2.78, 0.06, 0.02), doorM, g, 0.5, 1.4, 0.06);
    const cv = canvas(128, 64, (x: CanvasRenderingContext2D) => { x.fillStyle = '#111'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#ff9a3a'; x.font = '700 44px Fredoka'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(here, 64, 34); });
    const disp = mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: tex(cv), toneMapped: false }), g, 0, 3.05, 0.18); void disp;
    stops.forEach((st, i) => {
      const bx = i === 0 ? -1.6 : i === 1 ? 1.6 : 0;
      const pg = group(i === 2 ? 1.6 : bx, -D2 + 0.08); if (i === 2) pg.position.y += 0.55; mesh(rbox(0.3, 0.5, 0.05, 0.02), frameM, pg, 0, 1.25, 0); const b2 = mesh(G.sph, glow(new THREE.Color(i === 0 ? 0x7fd8ff : i === 1 ? 0xffd23f : 0xff8ad0)), pg, 0, 1.25 + (st.to > 0 && i > 0 ? 0.08 : -0.08), 0.04); b2.scale.setScalar(0.06);
      usables.push({ p: at(bx * 0.75, 1.7, -D2 + (i === 2 ? 1.5 : 1.1)), reach: 1.25, name: 'elevator', verb: () => (elevWant || elevHold > 0 ? '' : st.verb), use: () => { elevWant = 1; elevHold = 0; setTimeout(() => roomHooks.onElevator?.(st.to), 450); } });
    });
    anims.push((dt) => { if (elevHold > 0) { elevHold -= dt; if (elevHold <= 0) elevDoors = Math.min(elevDoors, 1); } const want = elevWant || elevHold > 0 ? 1 : 0; elevDoors += Math.sign(want - elevDoors) * Math.min(Math.abs(want - elevDoors), dt * 2.2); dl.position.x = -0.5 - elevDoors * 0.95; dr.position.x = 0.5 + elevDoors * 0.95; });
    solid(2.6, RH * 2, 0.3, 0, RH, -D2 + 0.05);
  }

  /** A TV that shows a bouncing monster cartoon when switched on. */
  function tv(x: number, z: number, ry: number, y = 0.8) {
    const g = group(x, z, ry, y);
    mesh(rbox(1.6, 0.95, 0.1, 0.03), blackM, g, 0, 0.5, 0);
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 90; const cx = cv.getContext('2d')!; const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = THREE.SRGBColorSpace;
    const scrM = new THREE.MeshBasicMaterial({ color: 0x111118, toneMapped: false });
    mesh(new THREE.PlaneGeometry(1.48, 0.83), scrM, g, 0, 0.5, 0.055);
    let on = false, tt = 0;
    anims.push((dt) => { if (!on) return; tt += dt; monsterPic(cx, 160, 90, ['#ff7a59', '#7fd8ff', '#b388ff'][Math.floor(tt / 3) % 3], tt); t2.needsUpdate = true; });
    const [fx, fz] = rot(ry, 0, 0.8);
    usables.push({ p: at(x + fx, y + 0.6, z + fz), reach: 1.8, verb: () => (on ? 'TV off' : 'TV on'), name: 'TV', use: () => { on = !on; scrM.map = on ? t2 : null; scrM.color.set(on ? 0xffffff : 0x111118); scrM.needsUpdate = true; } });
  }
  function plant(x: number, z: number) {
    const g = group(x, z);
    mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.45, 16), acc[1], g, 0, 0.22, 0);
    for (let k = 0; k < 7; k++) { const l = mesh(G.sph, mat(0x3fb56a, { roughness: 0.7 }), g, Math.cos(k) * 0.18, 0.7 + (k % 3) * 0.15, Math.sin(k) * 0.18); l.scale.set(0.16, 0.3, 0.08); l.rotation.set(Math.sin(k) * 0.6, k, Math.cos(k) * 0.6); }
    solid(0.5, 1.0, 0.5, x, 0.5, z);
  }
  function rug(x: number, z: number, w: number, d: number, col: number) { const r = mesh(new THREE.BoxGeometry(w, 0.02, d), fabric(col), root, x, 0.01, z); r.castShadow = false; }

  // ---------- one room per kind of building ----------
  switch (theme) {
    case 'diner': {
      counter(-3, -3.6, 7, acc[0]);
      for (let k = 0; k < 4; k++) stool(-5.6 + k * 1.7, -2.6, acc[1], Math.PI);
      for (const [px, pz] of [[-5.2, -3.7], [-3.2, -3.7], [-1.2, -3.7]]) makeItem(pick(['pie', 'cup', 'pie']), px, 1.3, pz);
      cupboard(4.5, -4.9, 0, 1.2, 2.2, 0.8, whiteM, 'fridge', ['can', 'can', 'fruit', 'can', 'fruit', 'can', 'fruit'], pick(['can', 'fruit']));
      cupboard(6.4, -4.9, 0, 1.2, 1.0, 0.8, metalM, 'oven', ['pie'], 'pie');
      for (const [tx, tz] of [[-4.5, 1.3], [0.5, 1.3], [4.8, 0.9]]) {
        table(tx, tz, 1.1, 1.1, acc[2], 0.78, true);
        chair(tx - 0.95, tz, Math.PI / 2, acc[0]); chair(tx + 0.95, tz, -Math.PI / 2, acc[0]);
        makeItem(pick(['cup', 'fruit', 'pie']), tx, 1.0, tz);
      }
      plant(7.2, 4.6); plant(-7.2, 4.6);
      break;
    }
    case 'shop': {
      for (const x of [-4.8, 0, 4.8]) shelves(x, -1.0, 0, 3.0, b.name === 'BOO-TIQUE' || b.name === 'TAIL TAILOR' ? ['sock', 'plush', 'box'] : ['box', 'can', 'fruit', 'bottle'], pal.accent[1]);
      for (const s of [-1, 1]) shelves(s * 7.4, -2.8, -s * Math.PI / 2, 3.0, ['box', 'ball', 'can'], pal.accent[0]);
      counter(3.6, 3.2, 3.2, acc[0]);
      // till: press to pop the drawer and make it ring (visual only)
      const tg = group(3.0, 3.2, Math.PI, 1.08); mesh(rbox(0.6, 0.35, 0.45, 0.05), metalM, tg, 0, 0.18, 0); const disp = mesh(rbox(0.4, 0.2, 0.05, 0.02), glow(new THREE.Color(0x44ff88)), tg, 0, 0.45, -0.1); void disp;
      const tray = mesh(rbox(0.5, 0.1, 0.35, 0.02), metalM, tg, 0, 0.03, 0); let ring = 0;
      for (let i = 0; i < 4; i++) { const c = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), pmat(0xffc928, { metalness: 0.9, roughness: 0.25 }), tray, (i - 1.5) * 0.1, 0.06, 0); void c; }
      anims.push((dt) => { ring = Math.max(0, ring - dt); tray.position.z = ring > 0 ? -Math.min(0.3, (1.5 - ring) * 2) * (ring > 0.2 ? 1 : ring / 0.2) : 0; tg.position.y = 1.08 + (ring > 1.3 ? Math.sin((1.5 - ring) * 30) * 0.03 : 0); });
      usables.push({ p: at(3.0, 1.7, 2.6), reach: 1.8, verb: () => 'Shop', name: 'spend coins', use: () => { ring = 1.5; roomHooks.onShop?.(); } });
      makeItem('box', 4.6, 1.4, 3.2); plant(-7.2, 4.6);
      shopJob();
      break;
    }
    case 'hotel': {
      bed(-4.5, -3.2, 0, pal.accent[0], 1.2); bed(0.5, -3.2, 0, pal.accent[2], 1.2);
      drawers(-1.9, -4.9, 0, pal.accent[1], 'sock'); lamp(-6.8, -4.6, pal.accent[1]); lamp(3.0, -4.7, pal.accent[1]);
      cupboard(6.6, -3.6, -Math.PI / 2, 1.4, 2.3, 0.7, darkWood, 'wardrobe', ['shirt', 'shirt', 'shirt', 'shirt', 'shirt', 'shirt'], 'pillow');
      sofa(3.6, 2.4, Math.PI / 2, 2.6, pal.accent[0]); tv(7.3, 2.4, -Math.PI / 2, 0.6); { const g = group(7.3, 2.4, -Math.PI / 2); mesh(rbox(2.0, 0.6, 0.5, 0.05), darkWood, g, 0, 0.3, 0); solid(0.5, 0.6, 2.0, 7.3, 0.3, 2.4); }
      rug(-2, 1.5, 5, 3, pal.accent[1]); makeItem('plush', -2, 0.6, 1.5); makeItem('ball', -3, 0.6, 2.2);
      break;
    }
    case 'gym': {
      // trampolines, a punching bag, balls and weights
      for (const tx of [-4.5, 0]) {
        const g = group(tx, -2.8); const pad = mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.08, 32), blackM, g, 0, 0.6, 0); void pad;
        const rim = mesh(new THREE.TorusGeometry(1.55, 0.12, 10, 36), acc[0], g, 0, 0.62, 0); rim.rotation.x = Math.PI / 2;
        for (let k = 0; k < 6; k++) { const l = mesh(G.cyl, metalM, g, Math.cos(k) * 1.5, 0.3, Math.sin(k) * 1.5); l.scale.set(0.05, 0.6, 0.05); }
        world.createCollider(RAPIER.ColliderDesc.cylinder(0.32, 1.6).setTranslation(tx, 0.32, -2.8), fixed);
        bouncers.push({ x0: tx - 1.5, z0: -4.3, x1: tx + 1.5, z1: -1.3, y: 0.64, v: 13, m: pad });
      }
      { // punching bag that swings
        const g = group(5.2, -2.5); const post = mesh(G.box, metalM, g, -1.0, 1.5, 0); post.scale.set(0.12, 3.0, 0.12); const arm = mesh(G.box, metalM, g, -0.5, 2.95, 0); arm.scale.set(1.1, 0.1, 0.1);
        solid(0.15, 3, 0.15, 4.2, 1.5, -2.5);
        const piv = new THREE.Group(); piv.position.set(0, 2.9, 0); g.add(piv);
        const chain = mesh(G.cyl, metalM, piv, 0, -0.3, 0); chain.scale.set(0.02, 0.6, 0.02);
        const bag = mesh(rbox(0.6, 1.2, 0.6, 0.28), acc[0], piv, 0, -1.2, 0); void bag;
        let ax = 0, vx = 0, az = 0, vz = 0;
        const bagBody = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(O.x + 5.2, O.y + 1.7, O.z - 2.5)); bodies.push(bagBody);
        world.createCollider(RAPIER.ColliderDesc.capsule(0.35, 0.3), bagBody);
        anims.push((dt) => {
          vx += (-ax * 9 - vx * 0.8) * dt; ax += vx * dt; vz += (-az * 9 - vz * 0.8) * dt; az += vz * dt; piv.rotation.set(az, 0, -ax);
          const p = playerRef?.position; if (p) { const dx = O.x + 5.2 - p.x, dz = O.z - 2.5 - p.z, d = Math.hypot(dx, dz); if (d < 0.85 && Math.abs(vx) + Math.abs(vz) < 1) { vx += (dx / d) * 2.2; vz -= (dz / d) * 2.2; } }
          bagBody.setNextKinematicTranslation({ x: O.x + 5.2 + Math.sin(ax) * 1.2, y: O.y + 1.7, z: O.z - 2.5 - Math.sin(az) * 1.2 });
        });
        usables.push({ p: at(5.2, 1.8, -2.5), reach: 1.6, verb: () => 'Punch', name: 'bag', use: () => { const p = playerRef!; const f = p.facing; vx += Math.sin(f) * 3.5; vz -= Math.cos(f) * 3.5; } });
      }
      for (let k = 0; k < 6; k++) makeItem('ball', rr(-6, 6), 0.6, rr(0, 3.5));
      const rack = group(-6.8, 1.5, Math.PI / 2); mesh(rbox(2.4, 0.5, 0.5, 0.05), metalM, rack, 0, 0.25, 0); solid(0.5, 0.5, 2.4, -6.8, 0.25, 1.5);
      for (let k = 0; k < 4; k++) makeItem('dumbbell', -6.8, 0.8, 0.6 + k * 0.6);
      rug(2.5, 2.5, 4, 2.5, pal.accent[1]);
      break;
    }
    case 'salon': {
      // spinning chairs facing mirrors, sinks with taps, bottles to grab
      for (let k = 0; k < 3; k++) {
        const x = -4.5 + k * 4.5;
        const mir = mesh(rbox(1.3, 1.6, 0.06, 0.05), pmat(0xdde8f2, { metalness: 1, roughness: 0.05 }), root, x, 1.9, -D2 + 0.05); void mir;
        const fr = mesh(new THREE.TorusGeometry(0.85, 0.06, 8, 30), acc[0], root, x, 1.9, -D2 + 0.08); fr.scale.set(0.85, 1.05, 1);
        const sh = group(x, -D2 + 0.45); mesh(rbox(1.6, 0.06, 0.45, 0.02), whiteM, sh, 0, 1.05, 0); solid(1.6, 0.1, 0.5, x, 1.05, -D2 + 0.45);
        makeItem('bottle', x - 0.4, 1.3, -D2 + 0.45); makeItem('bottle', x + 0.4, 1.3, -D2 + 0.45);
        const cg = group(x, -2.6); const seat = new THREE.Group(); cg.add(seat);
        mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.08, 20), metalM, cg, 0, 0.04, 0); const p2 = mesh(G.cyl, metalM, cg, 0, 0.3, 0); p2.scale.set(0.07, 0.6, 0.07);
        mesh(rbox(0.7, 0.18, 0.65, 0.08), acc[1], seat, 0, 0.62, 0); mesh(rbox(0.7, 0.8, 0.15, 0.07), acc[1], seat, 0, 1.05, 0.3);
        solid(0.7, 0.7, 0.7, x, 0.35, -2.6);
        const spin = 0.9;
        usables.push({ p: at(x, 1.1, -2.6), reach: 1.4, verb: () => 'Sit', name: 'spinny chair', use: () => sitAt({ x: O.x + x, y: O.y + 0.72, z: O.z - 2.6, facing: Math.PI, spin }) });
        anims.push(() => { const st = playerRef?.seat; if (st && Math.abs(st.x - (O.x + x)) < 0.01 && Math.abs(st.z - (O.z - 2.6)) < 0.01) seat.rotation.y = st.facing - Math.PI; });
      }
      { // sink with a tap that runs
        const sx = 6.4, g = group(sx, 2.0, -Math.PI / 2); mesh(rbox(1.2, 0.9, 0.6, 0.06), whiteM, g, 0, 0.45, 0); const bowl = mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.2, 20), metalM, g, 0, 0.88, 0); void bowl;
        const tap = mesh(G.cyl, metalM, g, 0, 1.15, -0.2); tap.scale.set(0.04, 0.5, 0.04);
        const water = mesh(G.cyl, new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.6, roughness: 0.1 }), g, 0, 1.08, -0.05); water.scale.set(0.035, 0.38, 0.035); water.visible = false;
        solid(0.6, 1.0, 1.2, sx, 0.5, 2.0);
        let run = false; anims.push((_dt, t) => { water.scale.x = water.scale.z = 0.035 + Math.sin(t * 40) * 0.004; });
        usables.push({ p: at(sx - 0.5, 1.3, 2.0), reach: 1.4, verb: () => (run ? 'Tap off' : 'Tap on'), name: 'sink', use: () => { run = !run; water.visible = run; } });
      }
      sofa(-4.0, 3.6, Math.PI, 3.0, pal.accent[0]); plant(-7.2, 1.2); drawers(1.6, 3.9, Math.PI, pal.accent[2], 'ball');
      makeItem('plush', -4.0, 1.0, 3.6);
      break;
    }
    case 'radio': {
      // the studio: a desk with glowing buttons, a big mic and an ON AIR sign
      counter(0, -2.6, 5, acc[1]);
      const onAirM = new THREE.MeshBasicMaterial({ color: 0x401018, toneMapped: false });
      const air = mesh(rbox(2.2, 0.7, 0.1, 0.06), onAirM, root, 0, 2.9, -D2 + 0.06); void air;
      const airTxt = mesh(new THREE.PlaneGeometry(1.9, 0.5), new THREE.MeshBasicMaterial({ map: tex(canvas(256, 64, (x: CanvasRenderingContext2D) => { x.fillStyle = '#fff'; x.font = '700 48px Fredoka'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ON AIR', 128, 34); })), transparent: true, toneMapped: false }), root, 0, 2.9, -D2 + 0.12); void airTxt;
      let live = false;
      usables.push({ p: at(-1.6, 1.6, -2.0), reach: 1.5, verb: () => (live ? 'Stop the show' : 'Start the show'), name: 'ON AIR', use: () => { live = !live; onAirM.color.set(live ? 0xff2244 : 0x401018); } });
      const btnM = [0xff3d6e, 0x7fd8ff, 0xffd23f, 0x58c86a].map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
      const btns: THREE.Mesh[] = [];
      for (let i = 0; i < 12; i++) { const bt = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), btnM[i % 4], root, 0.2 + (i % 6) * 0.22, 1.1, -2.75 + Math.floor(i / 6) * 0.25); btns.push(bt); }
      let blink = 0;
      anims.push((dt, t) => { blink = Math.max(0, blink - dt); btns.forEach((bt, i) => { const lit = live ? Math.sin(t * 6 + i * 1.7) > 0 : blink > 0 ? (Math.floor(blink * 12) + i) % 2 === 0 : true; bt.material = lit ? btnM[i % 4] : blackM; bt.position.y = 1.1 - (blink > 0 && i % 3 === 0 ? 0.02 : 0); }); });
      usables.push({ p: at(0.8, 1.5, -2.0), reach: 1.5, verb: () => 'Press buttons', use: () => { blink = 1.2; } });
      { const g = group(-1.6, -2.6, 0, 1.08); const st = mesh(G.cyl, metalM, g, 0, 0.3, 0); st.scale.set(0.03, 0.6, 0.03); const mic = mesh(G.sph, blackM, g, 0, 0.68, 0.05); mic.scale.set(0.12, 0.17, 0.12); }
      for (const x of [-1.2, 1.2]) chair(x, -1.6, Math.PI, acc[0]);
      // speakers that pulse while the show is on
      const sp: THREE.Object3D[] = [];
      for (const s of [-1, 1]) { const g = group(s * 6.4, -4.6); mesh(rbox(1.0, 1.8, 0.8, 0.06), blackM, g, 0, 0.9, 0); for (const y of [0.55, 1.3]) { const c = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 20), metalM, g, 0, y, 0.41); c.rotation.x = Math.PI / 2; sp.push(c); } solid(1.0, 1.8, 0.8, s * 6.4, 0.9, -4.6); }
      anims.push((_dt, t) => sp.forEach((c, i) => c.scale.setScalar(live ? 1 + Math.max(0, Math.sin(t * 14 + i)) * 0.15 : 1)));
      sofa(-4, 3.6, Math.PI, 2.6, pal.accent[1]); makeItem('plush', 2.5, 0.6, 2.5); makeItem('box', 3.5, 0.6, 3.0);
      lamp(6.8, 3.8, pal.accent[2]); rug(0, 1.5, 6, 3, pal.accent[0]);
      break;
    }
    case 'bank': {
      counter(-2.5, -1.2, 8, acc[2]);
      for (let k = 0; k < 3; k++) { const g = group(-5.5 + k * 3, -1.2, 0, 1.08); mesh(new THREE.BoxGeometry(0.05, 1.0, 0.05), metalM, g, 0, 0.5, 0); }
      makeItem('bag', -4.5, 1.5, -1.2); makeItem('coin', -2, 1.3, -1.2); makeItem('coin', -1.6, 1.3, -1.2);
      // the vault: a steel room in the corner with a huge round door that swings open
      const vx0 = 3.0, vx1 = W2, vz1 = -D2 + 2.8, vcx = (vx0 + vx1) / 2, steel = metalM, vh = RH - 0.4;
      const vfloor = mesh(new THREE.BoxGeometry(vx1 - vx0, 0.04, 2.8), mat(0x8a93a3, { metalness: 0.6, roughness: 0.4 }), root, vcx, 0.02, -D2 + 1.4); vfloor.castShadow = false;
      mesh(new THREE.BoxGeometry(0.3, vh, 2.8), steel, root, vx0, vh / 2, -D2 + 1.4); solid(0.3, vh, 2.8, vx0, vh / 2, -D2 + 1.4);
      // front wall with a round hole: two sides and a top, door in the middle
      const hw2 = 1.25, sideW = (vx1 - vx0 - hw2 * 2) / 2;
      for (const sx of [vx0 + sideW / 2, vx1 - sideW / 2]) { mesh(new THREE.BoxGeometry(sideW, vh, 0.4), steel, root, sx, vh / 2, vz1); solid(sideW, vh, 0.4, sx, vh / 2, vz1); }
      mesh(new THREE.BoxGeometry(hw2 * 2, vh - 2.6, 0.4), steel, root, vcx, 2.6 + (vh - 2.6) / 2, vz1); solid(hw2 * 2, vh - 2.6, 0.4, vcx, 2.6 + (vh - 2.6) / 2, vz1);
      const hinge = new THREE.Group(); hinge.position.set(vcx - hw2, 1.3, vz1 + 0.25); root.add(hinge);
      const vd = mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.3, 40), pmat(0xb8c0cc, { metalness: 0.9, roughness: 0.3 }), hinge, hw2, 0, 0); vd.rotation.x = Math.PI / 2;
      const wheel = new THREE.Group(); wheel.position.set(hw2, 0, 0.2); hinge.add(wheel);
      const gold = pmat(0xffc928, { metalness: 0.9, roughness: 0.25 });
      mesh(new THREE.TorusGeometry(0.4, 0.05, 8, 24), gold, wheel);
      for (let k = 0; k < 3; k++) { const sp = mesh(G.box, gold, wheel); sp.scale.set(0.8, 0.04, 0.04); sp.rotation.z = (k * Math.PI) / 3; }
      for (let k = 0; k < 10; k++) makeItem(k % 3 ? 'coin' : 'bag', vcx + rr(-1.2, 1.2), 0.4 + k * 0.1, -D2 + rr(0.5, 2.0));
      const vaultDoor = world.createCollider(RAPIER.ColliderDesc.cuboid(hw2, 1.3, 0.2).setTranslation(vcx, 1.3, vz1), fixed);
      let open = false, a = 0, spin = 0;
      anims.push((dt) => { spin += ((open ? 6 : 0) - spin) * dt * 2; wheel.rotation.z += spin * dt; a += ((open ? 1.8 : 0) - a) * Math.min(1, dt * 2.2); hinge.rotation.y = -a; vaultDoor.setEnabled(a < 1.2); });
      usables.push({ p: at(vcx, 1.8, vz1 + 1.0), reach: 1.8, verb: () => (open ? 'Close the vault' : 'Open the vault'), use: () => { open = !open; } });
      sofa(-4.5, 3.6, Math.PI, 3, pal.accent[0]); plant(-7.2, 1.0); plant(1.0, 4.4); lamp(7.0, 3.8, pal.accent[1]);
      break;
    }
    case 'wash': {
      // washing machines: open the door, start them and the drum spins
      for (let k = 0; k < 5; k++) {
        const x = -6 + k * 2.2, g = group(x, -4.7);
        mesh(rbox(1.5, 1.6, 1.0, 0.08), whiteM, g, 0, 0.8, 0);
        const drum = new THREE.Group(); drum.position.set(0, 0.85, 0.45); g.add(drum);
        const dm = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 24), mat(0x3b4a66, { roughness: 0.4 }), drum); dm.rotation.x = Math.PI / 2;
        for (let i = 0; i < 4; i++) { const c = mesh(G.sph, fabric(pal.accent[i % 3]), drum, Math.cos(i * 1.6) * 0.22, Math.sin(i * 1.6) * 0.22, 0.03); c.scale.set(0.15, 0.1, 0.04); }
        const hinge = new THREE.Group(); hinge.position.set(-0.5, 0.85, 0.52); g.add(hinge);
        const ring = mesh(new THREE.TorusGeometry(0.48, 0.07, 10, 28), metalM, hinge, 0.5, 0, 0); void ring;
        const glass = mesh(new THREE.CircleGeometry(0.46, 24), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.35, roughness: 0.05 }), hinge, 0.5, 0, 0.01); void glass;
        const lightM = new THREE.MeshBasicMaterial({ color: 0x224422, toneMapped: false }); mesh(G.sph, lightM, g, 0.55, 1.45, 0.5).scale.setScalar(0.06);
        solid(1.5, 1.6, 1.0, x, 0.8, -4.7);
        let open = false, run = false, a = 0, w = 0;
        anims.push((dt) => { a += ((open ? 1.7 : 0) - a) * Math.min(1, dt * 7); hinge.rotation.y = -a; w += ((run ? 14 : 0) - w) * dt * 1.5; drum.rotation.z += w * dt; g.position.x = x + (run ? Math.sin(performance.now() * 0.05) * 0.01 : 0); lightM.color.set(run ? 0x44ff66 : 0x224422); });
        usables.push({ p: at(x - 0.35, 1.2, -3.9), reach: 1.2, verb: () => (open ? 'Close' : 'Open'), name: 'washer', use: () => { open = !open; if (open) run = false; } });
        usables.push({ p: at(x + 0.45, 1.5, -3.9), reach: 1.2, verb: () => (open ? '' : run ? 'Stop' : 'Start'), name: 'washer', use: () => { run = !run; } });
      }
      table(2.5, 1.0, 2.6, 1.2, acc[0]);
      for (let k = 0; k < 4; k++) makeItem('sock', 2.0 + k * 0.35, 1.1, 1.0);
      makeItem('box', 3.3, 1.1, 1.0, 0xffffff);
      for (const x of [-5, -3.6, -2.2]) stool(x, 1.0, acc[1], Math.PI, 0.55);
      cupboard(6.6, 2.0, -Math.PI / 2, 1.4, 2.0, 0.6, acc[1], 'cupboard', ['ball', 'ball', 'ball', 'ball'], 'sock');
      for (let k = 0; k < 3; k++) makeItem('ball', rr(-6, 0), 0.5, rr(2.5, 4), 0xffffff); // bubbles to throw
      plant(7.2, 4.6);
      break;
    }
    case 'lobby': {
      elevator([{ verb: 'Go up to my home', to: 1 }, { verb: 'Go up to the roof pool', to: 2 }], 'L');
      // mailboxes on the left wall
      { const g = group(-W2 + 0.25, -1.0, Math.PI / 2); mesh(rbox(3.2, 1.6, 0.4, 0.04), metalM, g, 0, 1.4, 0);
        for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { mesh(rbox(0.46, 0.4, 0.04, 0.02), pmat(pal.accent[(i + j) % 3], { roughness: 0.4 }), g, (i - 2.5) * 0.5, 0.9 + j * 0.48, 0.21); }
        solid(0.45, 2.3, 3.2, -W2 + 0.25, 1.1, -1.0); }
      const LETTERS = ['A letter from Grandma Goo: "Eat your veggies and your socks!"', 'A postcard from the beach: "Blubbo the whale says hi!"', 'A coupon: one free giggle at the Tickle Gym!', 'A drawing from your pet. It is mostly scribbles. It is lovely.', 'A note: "Someone left a slime in the elevator. Again."', 'A birthday card for a monster named Gus. Wrong box!'];
      let li = (R0() * LETTERS.length) | 0;
      usables.push({ p: at(-W2 + 1.0, 1.5, -1.0), reach: 1.5, name: 'mailboxes', verb: () => 'Check mail', use: () => roomHooks.toast?.('📬 ' + LETTERS[li++ % LETTERS.length]) });
      // a fish tank with monster fish
      { const g = group(-3.4, -4.7); mesh(rbox(2.2, 0.8, 0.8, 0.04), darkWood, g, 0, 0.4, 0); solid(2.2, 2.0, 0.8, -3.4, 1.0, -4.7);
        const glass = mesh(new THREE.BoxGeometry(2.1, 1.0, 0.7), new THREE.MeshPhysicalMaterial({ color: 0x9fe2ff, transparent: true, opacity: 0.35, roughness: 0.05, transmission: 0.2 }), g, 0, 1.32, 0); glass.castShadow = false;
        const fish: THREE.Object3D[] = []; let feed = 0;
        for (let i = 0; i < 6; i++) { const f = new THREE.Group(); const bd = mesh(G.sph, pmat(pal.accent[i % 3], { roughness: 0.3, clearcoat: 1 }), f); bd.scale.set(0.12, 0.08, 0.05); const tl = mesh(G.cone, pmat(pal.accent[(i + 1) % 3]), f, -0.13, 0, 0); tl.scale.set(0.05, 0.08, 0.03); tl.rotation.z = Math.PI / 2; const e = mesh(G.sph, whiteM, f, 0.07, 0.02, 0.03); e.scale.setScalar(0.03); g.add(f); fish.push(f); }
        anims.push((dt, tt) => { feed = Math.max(0, feed - dt); fish.forEach((f, i) => { const a = tt * (0.5 + i * 0.1) + i * 1.7; f.position.set(Math.sin(a) * 0.85, feed > 0 ? 1.7 : 1.1 + Math.sin(a * 1.7) * 0.2, Math.cos(a * 0.7) * 0.2); f.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; }); });
        usables.push({ p: at(-3.4, 1.6, -3.9), reach: 1.5, name: 'fish tank', verb: () => 'Feed the fish', use: () => { feed = 3; } }); }
      sofa(6.6, 0.6, -Math.PI / 2, 2.8, pal.accent[0]); rug(4.6, 0.6, 3.2, 3.4, pal.accent[1]); table(4.8, 0.6, 0.8, 1.2, woodM, 0.42);
      plant(-7.2, 4.4); plant(7.2, 4.4); plant(3.0, -4.8); lamp(6.9, -2.4, pal.accent[1]);
      break;
    }
    case 'apartment': {
      elevator([{ verb: 'Go down to the lobby', to: 0 }, { verb: 'Go up to the roof pool', to: 2 }, { verb: 'Go up to my playroom', to: 3 }], '7');
      // living room: the big game TV and the sofa
      rug(-4.4, -0.2, 4.6, 3.6, pal.accent[1]);
      sofa(-4.4, 1.5, Math.PI, 3.0, pal.accent[0]);
      { const g = group(-4.4, -2.4); mesh(rbox(2.6, 0.5, 0.5, 0.05), darkWood, g, 0, 0.25, 0); solid(2.6, 0.5, 0.5, -4.4, 0.25, -2.4);
        mesh(rbox(2.3, 1.3, 0.08, 0.03), blackM, g, 0, 1.25, 0);
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 144; const c2 = cv.getContext('2d')!; const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = THREE.SRGBColorSpace;
        const scr = new THREE.MeshBasicMaterial({ color: 0x111118, toneMapped: false }); mesh(new THREE.PlaneGeometry(2.16, 1.18), scr, g, 0, 1.25, 0.045);
        // controllers on the table
        for (const s of [-1, 1]) { const pad = mesh(rbox(0.22, 0.05, 0.12, 0.02), mat(s < 0 ? 0x3d8bff : 0xff5d73), g, s * 0.5, 0.52, 0.1); void pad; }
        let on = false, gt = 0, score = 0;
        anims.push((dt) => { if (!on) return; gt += dt; score += dt * 37;
          const x = c2; x.fillStyle = '#1b1440'; x.fillRect(0, 0, 256, 144);
          for (let i = 0; i < 30; i++) { x.fillStyle = i % 2 ? '#fff' : '#7fd8ff'; x.fillRect((i * 47 - gt * 60) % 256 + (((i * 47 - gt * 60) % 256) < 0 ? 256 : 0), (i * 31) % 70, 2, 2); }
          x.fillStyle = '#3a2d7a'; x.fillRect(0, 100, 256, 44); x.fillStyle = '#ffd23f'; for (let i = 0; i < 8; i++) x.fillRect(((i * 40 - gt * 140) % 320 + 320) % 320 - 32, 120, 20, 4);
          const jy = Math.abs(Math.sin(gt * 3)) * 30; x.fillStyle = '#58c86a'; x.beginPath(); x.ellipse(60, 92 - jy, 14, 16, 0, 0, 6.3); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 86 - jy, 5, 0, 6.3); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(66, 86 - jy, 2.2, 0, 6.3); x.fill();
          const ox = ((200 - gt * 140) % 300 + 300) % 300; x.fillStyle = '#ff5d73'; x.beginPath(); x.moveTo(ox, 100); x.lineTo(ox + 10, 80); x.lineTo(ox + 20, 100); x.fill();
          x.fillStyle = '#fff'; x.font = '700 16px Fredoka'; x.fillText('MONSTER JUMP  ' + Math.floor(score), 8, 18); t2.needsUpdate = true; });
        usables.push({ p: at(-4.4, 1.3, -1.5), reach: 1.8, name: 'game TV', verb: () => (on ? 'Stop the game' : 'Play the video game'), use: () => { on = !on; score = 0; scr.map = on ? t2 : null; scr.color.set(on ? 0xffffff : 0x111118); scr.needsUpdate = true; if (on) roomHooks.toast?.('Monster Jump is on! Sit on the sofa and watch the high score go up.'); } }); }
      // smart speaker: next song
      { const g = group(-7.2, -0.6); mesh(rbox(0.6, 0.7, 0.6, 0.05), woodM, g, 0, 0.35, 0); solid(0.6, 0.7, 0.6, -7.2, 0.35, -0.6);
        mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.32, 20), mat(0x2a2a3a, { roughness: 0.9 }), g, 0, 0.86, 0);
        const ringM = glow(new THREE.Color(0x7fd8ff)); const ring = mesh(new THREE.TorusGeometry(0.13, 0.015, 6, 24), ringM, g, 0, 1.03, 0); ring.rotation.x = Math.PI / 2;
        let pulse = 0; anims.push((dt, tt) => { pulse = Math.max(0, pulse - dt); ring.scale.setScalar(1 + (pulse > 0 ? Math.sin(tt * 20) * 0.15 : 0)); ringM.color.setHSL((tt * 0.1) % 1, 0.8, 0.6); });
        usables.push({ p: at(-7.2, 1.3, -0.6), reach: 1.3, name: 'smart speaker', verb: () => 'Next song', use: () => { pulse = 1.2; roomHooks.onMusicNext?.(); roomHooks.toast?.('🎵 Next song!'); } }); }
      // kitchen: fridge, microwave popcorn, cocoa machine
      counter(4.0, -4.7, 4.4, acc[0]);
      cupboard(7.1, -4.7, 0, 1.2, 2.2, 0.8, whiteM, 'fridge', ['can', 'fruit', 'can', 'fruit', 'can', 'fruit'], 'fruit');
      { const g = group(2.6, -4.75, 0, 1.08); mesh(rbox(0.75, 0.42, 0.5, 0.04), mat(0xe8e8ee, { metalness: 0.3, roughness: 0.35 }), g, 0, 0.21, 0);
        const win = mat(0x111118, { emissive: 0xffc070, emissiveIntensity: 0 }); mesh(new THREE.PlaneGeometry(0.45, 0.3), win, g, -0.08, 0.21, 0.255);
        let cook = 0; anims.push((dt) => { if (cook > 0) { cook -= dt; win.emissiveIntensity = 1.2; if (cook <= 0) { win.emissiveIntensity = 0; makeItem('popcorn', 2.6, 1.7, -4.2); roomHooks.toast?.('Ding! Popcorn is ready. Pick it up!'); } } });
        usables.push({ p: at(2.6, 1.5, -4.0), reach: 1.2, name: 'microwave', verb: () => (cook > 0 ? '' : 'Make popcorn'), use: () => { cook = 2.5; } }); }
      { const g = group(4.6, -4.8, 0, 1.08); mesh(rbox(0.4, 0.55, 0.38, 0.05), mat(0xb33a3a, { roughness: 0.4, clearcoat: 0.6 }), g, 0, 0.28, 0); mesh(rbox(0.22, 0.05, 0.22, 0.02), metalM, g, 0, 0.02, 0.12);
        let brew = 0; anims.push((dt) => { if (brew > 0) { brew -= dt; if (brew <= 0) { makeItem('cup', 4.6, 1.3, -4.45, 0x7a4a2a); roomHooks.toast?.('Hot cocoa! Careful, it\'s yummy.'); } } });
        usables.push({ p: at(4.6, 1.5, -4.0), reach: 1.1, name: 'cocoa machine', verb: () => (brew > 0 ? '' : 'Make hot cocoa'), use: () => { brew = 1.6; } }); }
      makeItem('fruit', 3.6, 1.3, -4.6); makeItem('pie', 5.6, 1.3, -4.6);
      table(4.2, -1.8, 1.6, 0.9, woodM); chair(3.2, -1.8, Math.PI / 2, acc[2]); chair(5.2, -1.8, -Math.PI / 2, acc[2]);
      // bedroom corner: bed, desk with laptop, closet
      bed(5.8, 2.9, Math.PI / 2, pal.accent[1]);
      { const g = group(7.35, 0.4, -Math.PI / 2); mesh(rbox(1.6, 2.3, 0.6, 0.05), mat(0xf4efe6, { roughness: 0.5 }), g, 0, 1.15, 0); mesh(new THREE.BoxGeometry(0.02, 2.1, 0.02), darkWood, g, 0, 1.15, 0.31);
        for (const s of [-1, 1]) { const h = mesh(rbox(0.05, 0.4, 0.05, 0.02), metalM, g, s * 0.1, 1.2, 0.33); void h; }
        solid(0.6, 2.3, 1.6, 7.35, 1.15, 0.4);
        usables.push({ p: at(6.6, 1.5, 0.4), reach: 1.4, name: 'closet', verb: () => 'Change clothes', use: () => roomHooks.onCloset?.() }); }
      { table(-2.6, -4.85, 1.4, 0.7, woodM); chair(-2.6, -4.0, Math.PI, acc[1]);
        const g = group(-2.6, -4.95, 0, 0.82); mesh(rbox(0.5, 0.03, 0.34, 0.01), metalM, g, 0, 0.015, 0.05); const lid = new THREE.Group(); lid.position.set(0, 0.03, -0.12); lid.rotation.x = -0.25; g.add(lid); mesh(rbox(0.5, 0.33, 0.02, 0.01), metalM, lid, 0, 0.17, 0);
        const cv = document.createElement('canvas'); cv.width = 128; cv.height = 80; const c2 = cv.getContext('2d')!; const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = THREE.SRGBColorSpace;
        const scr = new THREE.MeshBasicMaterial({ color: 0x111118, toneMapped: false }); mesh(new THREE.PlaneGeometry(0.44, 0.27), scr, lid, 0, 0.17, 0.012);
        let on = false, tt2 = 0; anims.push((dt) => { if (!on) return; tt2 += dt; monsterPic(c2, 128, 80, ['#ff7eb6', '#58c86a', '#ffd23f'][Math.floor(tt2 / 2.5) % 3], tt2); c2.fillStyle = '#ff3d3d'; c2.fillRect(0, 0, 128, 12); c2.fillStyle = '#fff'; c2.font = '700 10px Fredoka'; c2.fillText('MonsterTube', 4, 10); t2.needsUpdate = true; });
        usables.push({ p: at(-2.6, 1.4, -4.2), reach: 1.2, name: 'laptop', verb: () => (on ? 'Close the laptop' : 'Watch MonsterTube'), use: () => { on = !on; scr.map = on ? t2 : null; scr.color.set(on ? 0xffffff : 0x111118); scr.needsUpdate = true; } }); }
      // shower in the front corner
      { const g = group(-6.8, 4.1); mesh(new THREE.BoxGeometry(1.6, 0.12, 1.4), whiteM, g, 0, 0.06, 0);
        const glassM = new THREE.MeshPhysicalMaterial({ color: 0xcfefff, transparent: true, opacity: 0.25, roughness: 0.05 });
        const gl = mesh(new THREE.BoxGeometry(0.04, 2.1, 1.4), glassM, g, 0.8, 1.1, 0); gl.castShadow = false; solid(0.05, 2.1, 1.4, -6.0, 1.05, 4.1);
        const head = mesh(new THREE.CylinderGeometry(0.15, 0.05, 0.08, 14), metalM, g, -0.4, 2.2, 0); void head;
        const drops: THREE.Mesh[] = []; const dm = new THREE.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.7 });
        for (let i = 0; i < 24; i++) { const d = mesh(new THREE.BoxGeometry(0.015, 0.18, 0.015), dm, g, -0.4 + Math.cos(i) * 0.12, 2, Math.sin(i * 1.7) * 0.12); d.visible = false; d.castShadow = false; drops.push(d); }
        let on = false; anims.push((dt, tt) => { drops.forEach((d, i) => { d.visible = on; if (on) d.position.y = 2.1 - ((tt * 3 + i * 0.37) % 1) * 2.0; }); });
        usables.push({ p: at(-6.2, 1.5, 3.2), reach: 1.4, name: 'shower', verb: () => (on ? 'Shower off' : 'Shower on'), use: () => { on = !on; } }); }
      // the toy shelf: every cuddly toy won in the theme park sits here
      { const g = group(-7.72, -3.3, Math.PI / 2), have = roomHooks.toys?.() ?? []; for (const y of [0.35, 1.25, 2.15]) mesh(rbox(3.0, 0.08, 0.62, 0.02), woodM, g, 0, y, 0); for (const s of [-1, 1]) mesh(rbox(0.08, 2.6, 0.62, 0.02), woodM, g, s * 1.5, 1.3, 0); mesh(rbox(3.0, 0.08, 0.62, 0.02), woodM, g, 0, 2.6, 0); solid(0.62, 2.6, 3.0, -7.72, 1.3, -3.3);
        const toys = have.map((t, i) => { const k = new Kit(); plush(k, t, 0, 0, 0, i < 8 ? 0.5 : 0.28); const m = k.mesh(g, { roughness: 0.95 }); m.position.set(-1.12 + (i % 4) * 0.75, [0.39, 1.29, 2.19][Math.floor(i / 4)], 0.03); return m; });
        let hop = 0; anims.push((dt, tt) => { hop = Math.max(0, hop - dt); toys.forEach((m, i) => { m.position.y = [0.39, 1.29, 2.19][Math.floor(i / 4)] + Math.abs(Math.sin(tt * 9 + i)) * 0.1 * Math.min(1, hop); m.rotation.y = Math.sin(tt * 6 + i) * 0.35 * Math.min(1, hop); }); });
        usables.push({ p: at(-6.9, 1.7, -3.3), reach: 1.7, name: `${have.length} of ${PLUSH.length} toys`, verb: () => 'Hug your toys', use: () => { hop = 3; roomHooks.toast?.(have.length ? `${PLUSH[have[(Math.random() * have.length) | 0]][0]} loves you!` : 'Win cuddly toys in the Fun Park!'); } }); }
      // robot vacuum that roams the floor
      { const g = group(0, 2.5); mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 24), mat(0x2a2a3a, { roughness: 0.4, clearcoat: 0.6 }), g, 0, 0.06, 0);
        const ledM = glow(new THREE.Color(0x58ff9a)); const led = mesh(G.sph, ledM, g, 0, 0.12, 0.15); led.scale.setScalar(0.03);
        const eyes = [-1, 1].map((s) => { const e = mesh(G.sph, whiteM, g, s * 0.08, 0.13, 0.2); e.scale.setScalar(0.04); return e; }); void eyes;
        let on = true, dir = R0() * 6.28, vx = 2.5, vz = 2.5;
        const u: Usable = { p: at(0, 0.8, 2.5), reach: 1.2, name: 'robot vacuum', verb: () => (on ? 'Vacuum off' : 'Vacuum on'), use: () => { on = !on; ledM.color.set(on ? 0x58ff9a : 0xff5d5d); } };
        usables.push(u);
        anims.push((dt) => { if (!on) return; vx = g.position.x + Math.sin(dir) * dt * 0.7; vz = g.position.z + Math.cos(dir) * dt * 0.7;
          const blocked = vx < -1.8 || vx > 2.2 || vz < -0.6 || vz > 4.6 || (playerRef && Math.hypot(playerRef.position.x - O.x - vx, playerRef.position.z - O.z - vz) < 0.6);
          if (blocked) dir += Math.PI * (0.6 + R0() * 0.8); else { g.position.x = vx; g.position.z = vz; }
          g.rotation.y = dir; u.p.set(O.x + g.position.x, O.y + 0.8, O.z + g.position.z); }); }
      plant(-0.9, 4.6); plant(1.6, -4.8); lamp(-7.2, 2.0, pal.accent[2]);
      makeItem('plush', 4.4, 0.9, 2.9); makeItem('ball', 1.0, 0.5, 1.0);
      break;
    }
    case 'cabin': {
      // the fireplace on the left wall
      { const g = group(-W2 + 0.55, -0.4, Math.PI / 2); const stone = mat(0x9a8f86, { roughness: 0.95, map: T.stone ?? null });
        mesh(rbox(2.4, 1.3, 0.9, 0.06), stone, g, 0, 0.65, 0); mesh(rbox(1.5, RH - 1.3, 0.7, 0.05), stone, g, 0, 1.3 + (RH - 1.3) / 2, -0.1); mesh(rbox(2.6, 0.14, 1.0, 0.04), darkWood, g, 0, 1.36, 0);
        mesh(new THREE.BoxGeometry(1.3, 0.8, 0.5), blackM, g, 0, 0.55, 0.22);
        solid(1.0, RH, 2.4, -W2 + 0.55, RH / 2, -0.4);
        for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.9, 10), darkWood, g, 0, 0.25 + i * 0.05, 0.3 + (i - 1) * 0.08); l.rotation.z = Math.PI / 2; l.rotation.y = (i - 1) * 0.3; }
        const flameM = [0xff4a1c, 0xff9a1f, 0xffe066].map((c) => glow(new THREE.Color(c).multiplyScalar(2.2)));
        const flames: THREE.Mesh[] = []; for (let i = 0; i < 7; i++) { const f = mesh(G.cone, flameM[i % 3], g, (i - 3) * 0.12, 0.45, 0.32 + (i % 2) * 0.06); f.castShadow = false; f.visible = false; flames.push(f); }
        const fire = new THREE.PointLight(0xff8a3a, 0, 9, 1.4); fire.position.set(0, 0.8, 0.9); g.add(fire);
        anims.push((dt, tt) => { const on = cabinState.fire; fire.intensity += ((on ? 9 + Math.sin(tt * 17) * 2 + Math.sin(tt * 7.3) * 1.5 : 0) - fire.intensity) * Math.min(1, dt * 6);
          flames.forEach((f, i) => { f.visible = on; if (on) { const k = 0.8 + Math.sin(tt * (9 + i) + i) * 0.25; f.scale.set(0.12 * k, 0.45 * k * (1 + (i % 3) * 0.3), 0.12 * k); f.position.y = 0.35 + f.scale.y * 0.5; } }); });
        usables.push({ p: at(-W2 + 1.8, 1.2, -0.4), reach: 1.6, name: 'fireplace', verb: () => (cabinState.fire ? 'Put out the fire' : 'Light the fire'), use: () => { cabinState.fire = !cabinState.fire; roomHooks.toast?.(cabinState.fire ? '🔥 Crackle crackle! Now you can roast a marshmallow.' : 'The fire is out.'); } });
        usables.push({ p: at(-W2 + 1.9, 1.2, 1.1), reach: 1.2, name: 'marshmallows', verb: () => (cabinState.fire && !room.held ? 'Roast a marshmallow' : ''), use: () => { const it = makeItem('marshmallow', -W2 + 1.6, 1.0, 0.0, 0xe9b06a); room.grab(it); if (playerRef) playerRef.holding = true; roomHooks.toast?.('Mmm, golden and toasty!'); } }); }
      rug(-4.6, -0.4, 3.2, 3.0, pal.accent[0]);
      // firewood stack
      { for (let i = 0; i < 5; i++) makeItem('log', -W2 + 0.7, 0.3 + i * 0.3, 2.0 + (i % 2) * 0.1); }
      // rocking chair facing the fire
      { const g = group(-4.0, 1.2, -Math.PI / 2); const rock = new THREE.Group(); g.add(rock);
        mesh(rbox(0.6, 0.08, 0.6, 0.03), woodM, rock, 0, 0.5, 0); mesh(rbox(0.6, 0.8, 0.07, 0.03), woodM, rock, 0, 0.92, -0.27);
        for (const s of [-1, 1]) { const r2 = mesh(new THREE.TorusGeometry(0.6, 0.03, 6, 20, 1.2), darkWood, rock, s * 0.25, 0.62, 0); r2.rotation.set(0, Math.PI / 2, Math.PI + 0.94); for (const z2 of [-0.2, 0.2]) { const l = mesh(G.cyl, darkWood, rock, s * 0.25, 0.27, z2); l.scale.set(0.03, 0.46, 0.03); } }
        solid(0.6, 0.54, 0.6, -4.0, 0.27, 1.2); sit(-4.0, 0.54, 1.2, -Math.PI / 2, 'rocking chair');
        anims.push((_dt, tt) => { const st = playerRef?.seat; const on = st && Math.abs(st.x - (O.x - 4.0)) < 0.01 && Math.abs(st.z - (O.z + 1.2)) < 0.01; rock.rotation.x = on ? Math.sin(tt * 2.2) * 0.12 : rock.rotation.x * 0.9; }); }
      // bunk bed
      bed(6.2, -3.6, 0, pal.accent[0]);
      { const g = group(6.2, -3.6); const top = mesh(rbox(1.65, 0.3, 2.3, 0.05), darkWood, g, 0, 1.75, 0); void top; mesh(rbox(1.5, 0.2, 2.2, 0.08), whiteM, g, 0, 1.98, 0); mesh(rbox(1.54, 0.08, 1.4, 0.04), fabric(pal.accent[1]), g, 0, 2.1, 0.35);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p2 = mesh(G.box, darkWood, g, sx * 0.8, 1.05, sz * 1.12); p2.scale.set(0.1, 2.1, 0.1); }
        for (let i = 0; i < 5; i++) { const rg = mesh(G.cyl, woodM, g, -0.95, 0.3 + i * 0.36, 0.6); rg.scale.set(0.03, 0.4, 0.03); rg.rotation.x = Math.PI / 2; } solid(1.65, 0.3, 2.3, 6.2, 1.75, -3.6); }
      // wood stove with a kettle: hot cocoa
      { const g = group(2.8, -4.6); mesh(rbox(1.0, 0.9, 0.7, 0.06), mat(0x2b2b30, { metalness: 0.6, roughness: 0.5 }), g, 0, 0.45, 0); const pipe = mesh(G.cyl, mat(0x2b2b30, { metalness: 0.6, roughness: 0.5 }), g, 0, 2.2, -0.15); pipe.scale.set(0.12, 2.6, 0.12);
        const glowM = glow(new THREE.Color(0xff6a2a)); mesh(new THREE.PlaneGeometry(0.4, 0.25), glowM, g, 0, 0.4, 0.36);
        const kettle = mesh(G.sph, mat(0xc0392b, { roughness: 0.3, clearcoat: 0.7 }), g, 0.2, 1.05, 0); kettle.scale.set(0.2, 0.16, 0.2);
        solid(1.0, 0.9, 0.7, 2.8, 0.45, -4.6);
        let brew = 0; anims.push((dt, tt) => { kettle.position.y = 1.05 + (brew > 0 ? Math.abs(Math.sin(tt * 30)) * 0.02 : 0); if (brew > 0) { brew -= dt; if (brew <= 0) { makeItem('cup', 2.8, 1.4, -4.0, 0x7a4a2a); roomHooks.toast?.('Hot cocoa from the stove! Yum.'); } } });
        usables.push({ p: at(2.8, 1.4, -3.8), reach: 1.4, name: 'wood stove', verb: () => (brew > 0 ? '' : 'Make hot cocoa'), use: () => { brew = 1.8; } }); }
      // table, chairs and a lantern
      table(2.4, 1.0, 1.6, 1.0, woodM); chair(1.4, 1.0, Math.PI / 2, darkWood); chair(3.4, 1.0, -Math.PI / 2, darkWood);
      lamp(2.4, 1.0, 0xffb347, 0.45, 0.82);
      cupboard(6.9, 1.6, -Math.PI / 2, 1.2, 1.9, 0.6, darkWood, 'cupboard', ['can', 'fruit', 'can', 'fruit'], 'fruit');
      makeItem('fruit', 2.0, 1.1, 1.0); makeItem('plush', 6.0, 1.0, -3.0);
      break;
    }
    default: { // home: sofa, TV, kitchen, bed
      sofa(-3.6, 1.0, Math.PI, 3.0, pal.accent[0]); tv(-3.6, -2.0, 0, 0.55); { const g = group(-3.6, -2.0); mesh(rbox(2.0, 0.55, 0.5, 0.05), darkWood, g, 0, 0.27, 0); solid(2.0, 0.55, 0.5, -3.6, 0.27, -2.0); }
      table(-3.6, -0.6, 1.4, 0.7, woodM, 0.42); makeItem('cup', -3.9, 0.6, -0.6); makeItem('fruit', -3.3, 0.6, -0.6);
      rug(-3.6, -0.5, 4.5, 3.2, pal.accent[1]);
      counter(3.2, -4.6, 4.2, acc[2]); cupboard(6.2, -4.7, 0, 1.2, 2.2, 0.8, whiteM, 'fridge', ['can', 'fruit', 'can', 'fruit', 'can', 'fruit'], 'fruit');
      makeItem('fruit', 2.2, 1.3, -4.6); makeItem('cup', 3.0, 1.3, -4.6); makeItem('pie', 4.0, 1.3, -4.6);
      table(3.6, -1.4, 1.8, 1.0, woodM); chair(2.6, -1.4, Math.PI / 2, acc[0]); chair(4.6, -1.4, -Math.PI / 2, acc[0]);
      bed(5.6, 2.6, Math.PI / 2, pal.accent[2]); drawers(7.3, 0.2, -Math.PI / 2, pal.accent[1], 'sock'); lamp(7.2, 4.6, pal.accent[0]);
      makeItem('plush', -6.8, 0.5, 3.8); makeItem('ball', -1.0, 0.5, 3.0); makeItem('box', -6.8, 0.5, -4.6); plant(-7.2, -2.2);
      break;
    }
  }

  // ---------- running the room ----------
  let playerRef: Player | null = null, t = 0;
  const v3 = new THREE.Vector3();
  const room: Room = {
    scene, name: b.name, theme, usables, items, held: null,
    spawn: arrive ? at(0, 0.05, -D2 + 1.4) : at(0, 0.05, D2 - 1.7),
    onExit: () => {},
    grab(it: Item) {
      room.held = it;
      it.collider.setEnabled(false);
      it.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
    },
    throwHeld(player: Player) {
      const it = room.held; if (!it) return;
      room.held = null;
      const f = player.facing, hp = player.handPoint(v3);
      it.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
      it.body.setTranslation({ x: hp.x + Math.sin(f) * (0.25 + it.r), y: hp.y + 0.1, z: hp.z + Math.cos(f) * (0.25 + it.r) }, true);
      it.collider.setEnabled(true);
      it.body.setLinvel({ x: Math.sin(f) * 7 + player.vel.x * 0.5, y: 3.8, z: Math.cos(f) * 7 + player.vel.z * 0.5 }, true);
      it.body.setAngvel({ x: 4 * Math.cos(f), y: 2, z: -4 * Math.sin(f) }, true);
    },
    step(player: Player) {
      // beds and trampolines throw the child back up when they land on them
      const pp = player.position;
      if (!player.landed && !(player.grounded && player.vel.y <= 0)) return;
      for (const bo of bouncers) {
        const lx = pp.x - O.x, lz = pp.z - O.z;
        if (lx > bo.x0 && lx < bo.x1 && lz > bo.z0 && lz < bo.z1 && Math.abs(pp.y - O.y - bo.y) < 0.35) { player.bounce(player.landed > 3 ? bo.v : bo.v * 0.75); bo.m.scale.y = 0.75; }
      }
    },
    update(dt: number, player: Player, skyTop: THREE.Color, night: number) {
      t += dt; playerRef = player;
      sitAt = (s) => { if (room.held) return; player.seat = { ...s, facing: s.facing }; };
      exitFn = () => room.onExit();
      // carried thing follows the hands
      if (room.held) { const hp = player.handPoint(v3); room.held.body.setNextKinematicTranslation({ x: hp.x, y: hp.y, z: hp.z }); room.held.body.setNextKinematicRotation({ x: 0, y: Math.sin(player.facing / 2), z: 0, w: Math.cos(player.facing / 2) }); }
      for (const it of items) {
        if (it === room.held) { const hp = player.handPoint(v3); it.mesh.position.set(hp.x - O.x, hp.y - O.y, hp.z - O.z); it.mesh.quaternion.set(0, Math.sin(player.facing / 2), 0, Math.cos(player.facing / 2)); continue; }
        const p = it.body.translation(), q = it.body.rotation();
        it.mesh.position.set(p.x - O.x, p.y - O.y, p.z - O.z); it.mesh.quaternion.set(q.x, q.y, q.z, q.w);
        if (p.y < -5) { it.body.setTranslation({ x: O.x, y: O.y + 1, z: O.z }, true); it.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
      }
      for (const bo of bouncers) bo.m.scale.y += (1 - bo.m.scale.y) * Math.min(1, dt * 10);
      for (const a of anims) a(dt, t);
      // light: room light switch, and the sky in the windows
      lightK += ((roomLight ? 1 : 0) - lightK) * Math.min(1, dt * 10);
      sun.intensity = 2.2 * lightK; hemi.intensity = 0.25 + 0.65 * lightK;
      skyM.color.copy(skyTop).multiplyScalar(lerp(1.4, 0.6, night));
      void doorPanel;
    },
    camera(dt: number, p: THREE.Vector3, cam: THREE.PerspectiveCamera, snap = false) {
      const lx = p.x - O.x, lz = p.z - O.z;
      const want = v3.set(O.x + Math.max(-2.2, Math.min(2.2, lx * 0.3)), O.y + 7.4, O.z + D2 + 5.6 + Math.max(0, lz) * 0.2);
      const k = snap ? 1 : 1 - Math.exp(-5 * dt);
      cam.position.lerp(want, k);
      const look = new THREE.Vector3(O.x + lx * 0.5, O.y + 0.6, O.z + lz * 0.5 - 1.0);
      cam.userData.look = (cam.userData.look as THREE.Vector3 | undefined)?.lerp(look, k) ?? look;
      cam.lookAt(cam.userData.look);
    },
    dispose() {
      jobEnd();
      for (const bd of bodies) world.removeRigidBody(bd);
      scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.keep && m.geometry !== G.sph && m.geometry !== G.box && m.geometry !== G.cyl && m.geometry !== G.cone) m.geometry.dispose(); });
    },
  };
  return room;
}
