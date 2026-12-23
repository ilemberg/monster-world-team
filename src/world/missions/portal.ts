// The magic rings of the hopper machine: through each one you see a real picture of the place behind
// it (public/portals, made with tools/map/portals.mjs), and it moves a little as you walk past, like
// a window. `into` takes the child through one: into the ring, a dark moment, and out at the other end.
import * as THREE from 'three';
import { Mold, PI, rand, TAU, V, type Stage } from '../tales/stage';
import type { Saga } from './saga';

export type Land = 'snow' | 'desert' | 'jungle' | 'sea' | 'beach' | 'city' | 'zoo' | 'party';
export const LANDS: Record<Land, { icon: string; word: string; rim: number; lite: number }> = {
  snow: { icon: '🏔️', word: 'snow', rim: 0x3f9fe8, lite: 0x9fd8ff }, desert: { icon: '🏜️', word: 'desert', rim: 0xff9a2e, lite: 0xffe08a }, jungle: { icon: '🌴', word: 'jungle', rim: 0x3fbf5a, lite: 0xc8ff8a }, sea: { icon: '🌊', word: 'sea', rim: 0x2f7bff, lite: 0x8fe8ff },
  beach: { icon: '🏖️', word: 'beach', rim: 0xffc84a, lite: 0x8fe8ff }, city: { icon: '⛲', word: 'city', rim: 0xff5ca8, lite: 0xffe14d }, zoo: { icon: '🌳', word: 'grass', rim: 0x8fcf3a, lite: 0xfff3a0 }, party: { icon: '🪩', word: 'party', rim: 0xb06bff, lite: 0xff8ad8 },
};
const pics = new Map<Land, Promise<THREE.Texture>>();
/** the picture of a place, loaded once */
export function view(id: Land) { let p = pics.get(id); if (!p) { p = new THREE.TextureLoader().loadAsync(`./portals/${id}.webp`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }); p.catch(() => pics.delete(id)); pics.set(id, p); } return p; }

const SPAN = 0.74; // how much of the picture is seen at once: the rest is for looking round the corner
/** a round picture whose colours come through a white swirl at the rim */
function disc(r: number) { const g = new THREE.CircleGeometry(r, 44), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * SPAN, 0.5 + (uv.getY(i) - 0.5) * SPAN); return g; }

export class Portal {
  readonly g = new THREE.Group(); /** the middle of the ring */ readonly mid = V(); /** where one stands to walk in */ readonly foot = V(); /** how wide open it is, and what it wants to be (1 = as made) */ k = 0; want = 1; /** it turns fast: somebody goes through */ rush = 0;
  private rim: THREE.Object3D; private pic: THREE.Mesh | null = null; private map: THREE.Texture | null = null; private t = Math.random() * 9; private eye = V(); private look = V(); private off: () => void; gone = false; private sign: THREE.Mesh | null = null;
  /** `yaw`: where it looks; `lie`: flat in the air like a hole, looking up */
  constructor(private S: Stage, readonly land: Land, at: THREE.Vector3, yaw: number, readonly r = 1.45, o: { lie?: boolean; word?: boolean; foot?: boolean } = {}) {
    const L = LANDS[land], g = this.g; this.foot.copy(at); this.mid.set(at.x, at.y + (o.lie ? 0 : r + 0.32), at.z); g.position.copy(this.mid); g.rotation.set(o.lie ? -PI / 2 : 0, yaw, 0, 'YXZ'); g.scale.setScalar(0.01); S.group.add(g);
    const q = new Mold(), n = Math.round(9 + r * 2); q.tor(r, 0.13 + r * 0.03, L.rim, 0, 0, 0, { g: 0.75, n: 48, seg: 10 }).tor(r + 0.2 + r * 0.05, 0.05 + r * 0.012, L.lite, 0, 0, -0.03, { g: 1.1, n: 48 }); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; q.ball((0.1 + (i % 3) * 0.035) * (0.7 + r * 0.2), i % 2 ? L.lite : 0xffffff, Math.sin(a) * (r + 0.1), Math.cos(a) * (r + 0.1), 0.08, { g: 1.3, seg: 9 }); } this.rim = S.mesh(q, 0, 0, 0, 0, g); this.rim.castShadow = false;
    if (!o.lie && o.foot !== false) { const b = new Mold().cyl(r * 0.62, r * 0.78, 0.26, 0x6a5acd, 0, -r - 0.17, 0, { seg: 26 }).tor(r * 0.7, 0.05, L.lite, 0, -r - 0.05, 0, { rx: PI / 2, g: 1.4, n: 30 }); for (const s of [-1, 1]) b.box(0.24, 0.5, 0.3, 0x8a7bff, s * r * 0.42, -r * 0.94, 0, { rz: s * 0.45 }); S.mesh(b, 0, 0, 0, 0, g); }
    if (o.word) { this.sign = S.label(`${L.icon} ${L.word}`, 0.8 + L.word.length * 0.27, 0.62, '#fffbef', '#23305a', g, 0, r + 0.62, 0.05); }
    void view(land).then((t) => { if (this.gone) return; const m = t.clone(); m.needsUpdate = true; this.map = m; const mat = new THREE.MeshBasicMaterial({ map: m, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, toneMapped: false }); this.pic = new THREE.Mesh(disc(r * 0.98), mat); this.pic.userData.noCollide = true; g.add(this.pic); }).catch(() => {});
    this.off = S.every((dt) => this.step(dt)); S.after(() => this.toss());
  }
  private step(dt: number) {
    this.t += dt; this.k += (this.want - this.k) * Math.min(1, dt * 5); const g = this.g, breath = 1 + Math.sin(this.t * 2.2) * 0.012; g.visible = this.k > 0.015; g.scale.setScalar(Math.max(0.01, this.k * breath)); this.rush = Math.max(0, this.rush - dt * 0.9); this.rim.rotation.z += dt * (0.5 + this.rush * 14);
    if (this.pic && this.map) { g.updateMatrixWorld(); g.worldToLocal(this.eye.copy(this.S.k.cam.camera.position)); const d = Math.max(0.5, this.eye.length()), c = 1 - SPAN; this.look.set(-this.eye.x / d, -this.eye.y / d, 0); this.map.offset.set(Math.max(-c, Math.min(c, this.look.x * c * 0.62)) * 0.5, Math.max(-c, Math.min(c, this.look.y * c * 0.62)) * 0.5); this.pic.rotation.z = this.rush * this.rush * 5; if (this.sign) this.sign.rotation.y = this.eye.z < 0 ? PI : 0; }
    if (g.visible && Math.random() < dt * (3 + this.rush * 40) && this.S.kid.distanceTo(this.mid) < 40) { const a = rand(0, TAU), v = V(Math.sin(a) * this.r, Math.cos(a) * this.r, 0.1).applyMatrix4(g.matrixWorld); this.S.k.sp.burst(v, 1, [LANDS[this.land].lite, LANDS[this.land].rim, 0xffffff], 0.9, 0.12, 0.6); }
  }
  /** a word (or a number) over the ring */ mark(text: string | null) { if (this.sign) { this.S.drop(this.sign); this.sign = null; } if (text) this.sign = this.S.label(text, 0.8 + text.length * 0.3, 0.8, '#fffbef', '#23305a', this.g, 0, this.r + 0.72, 0.05); }
  /** somebody goes through */ flash(n = 40) { this.rush = 1; const L = LANDS[this.land]; this.S.k.sp.burst(this.mid.clone(), n, [L.rim, L.lite, 0xffffff], 5, 0.14, -1); }
  close() { this.want = 0; }
  /** its place in the world, `out` metres in front of it, on the ground */ front(out: number, side = 0) { const y = this.g.rotation.y; return V(this.foot.x + Math.sin(y) * out + Math.cos(y) * side, this.foot.y, this.foot.z + Math.cos(y) * out - Math.sin(y) * side); }
  toss() { if (this.gone) return; this.gone = true; this.off(); this.g.removeFromParent(); if (this.pic) { this.pic.geometry.dispose(); (this.pic.material as THREE.Material).dispose(); this.map?.dispose(); } }
}

/** The child goes through: pulled into the ring `q` (or not, when it just happens), dark for a moment, then `to`. */
export async function into(S: Stage, M: Saga, q: Portal | null, to: THREE.Vector3, yaw: number, o: { /** while it is dark */ dark?: () => void; title?: string; /** falls out this high over the ground */ high?: number; wet?: boolean } = {}) {
  const kid = S.k.player, a = kid.position.clone(); let t = 0; S.quiet();
  if (q) { q.flash(60); const c = q.mid; await S.held({ step: (dt) => { t += dt; const u = Math.min(1, t / 0.62), v = u * u; kid.carry = { x: a.x + (c.x - a.x) * v, y: a.y + (c.y - 0.5 - a.y) * v, z: a.z + (c.z - a.z) * v, facing: kid.facing + dt * 16 * v, vx: 0, vz: 0 }; kid.act = { emo: 'wow', cheer: 1, scale: 1 - v * 0.86 }; return u < 1; }, off: () => { kid.carry = null; } }); }
  M.T.fade(true); let hush = false; const still = S.every(() => { if (!hush) kid.vel.set(0, 0, 0); }); await S.wait(0.32); kid.act = null; kid.carry = null; o.dark?.(); kid.teleport(to.x, to.y + (o.high ?? 0.12), to.z, yaw); S.k.cam.snap(V(to.x, to.y + (o.high ?? 0.12), to.z), yaw + PI); await S.wait(0.28); hush = true; still(); M.T.fade(false);
  S.sparkle(V(to.x, to.y + (o.high ?? 0) + 1.2, to.z), 50, [0xb06bff, 0x5ce1ff, 0xffffff, 0xffe14d], 5); if (!o.wet && !o.high) M.T.wave(to.x, to.z); if (o.title) S.k.title(o.title);
}

/** The child is on foot (or swims): out of whatever they are in. */
export async function onFoot(S: Stage, what = 'Get out here. A magic ring is waiting!') {
  const ok = () => (S.k.how() === 'foot' && S.k.player.grounded) || S.k.how() === 'swim'; if (ok()) return; S.aim(what, '🌀', null, 'Stop and get out first. Then the ring opens next to you.'); await S.until(ok);
}
/** A ring opens right beside the child, wherever that is; done when they walk in. The story then goes on at `to`. */
export async function door(S: Stage, M: Saga, land: Land, text: string, to: THREE.Vector3, yaw: number, o: Parameters<typeof into>[5] = {}) {
  await onFoot(S); const swim = S.k.how() === 'swim', p = S.kid, f = S.k.player.facing; let at: THREE.Vector3; if (swim) at = V(p.x + Math.sin(f) * 5, p.y - 0.9, p.z + Math.cos(f) * 5); else { at = S.spot(p, 4.2, 9, [], 1, 1.4); }
  const q = new Portal(S, land, at, Math.atan2(p.x - at.x, p.z - at.z)); q.flash(50); S.aim(text, '🌀', at, 'It is the glowing ring. Just walk into it!'); S.k.title('A magic ring opens!'); await S.visit([{ p: q.foot, reach: 1.5, arrow: 3.9 }]); await into(S, M, q, to, yaw, o); q.toss();
}
