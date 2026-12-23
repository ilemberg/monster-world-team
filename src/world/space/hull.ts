// The space station's body: round rooms joined by tubes. One plan (`ROOMS`, `TUBES`) gives the
// inside to float in (float.ts), the outside to walk on with magnet boots (round.ts) and both
// walls: real openings from room to room, real windows with space behind them.
import * as THREE from 'three';
import { see } from '../../engine/clearView';
import type { Body } from './round';
import type { Hole } from './float';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), O = V();
export interface Room { id: string; at: THREE.Vector3; r: number; tint: number; trim: number }
/** hub in the middle, one room to each side; `dock` = the mouth, `hatch` = the way outside */
export const ROOMS: Room[] = [
  { id: 'hub', at: V(), r: 5.8, tint: 0xf3f0fb, trim: 0x7a6ff0 }, { id: 'kitchen', at: V(16, 0, 0), r: 5.0, tint: 0xfff0dc, trim: 0xff9a3c }, { id: 'garden', at: V(-16.6, 0, 0), r: 5.6, tint: 0xe2f7e6, trim: 0x4fc46a },
  { id: 'window', at: V(0, -15, 0), r: 4.8, tint: 0xdcecff, trim: 0x4a8cf0 }, { id: 'beds', at: V(0, 15, 0), r: 4.8, tint: 0xeee0ff, trim: 0xb06cf0 }];
export const roomAt = (id: string) => ROOMS.find((r) => r.id === id)!;
export const TR = 2.6, HATCH = V(0, 0, -14.5), DOCK = V(0, 0, 11.5);
/** from the hub to `to`; `end` = no room there, only a round end */
export const TUBES = [...ROOMS.slice(1).map((r) => ({ id: r.id, to: r.at, end: false, trim: r.trim })), { id: 'hatch', to: HATCH, end: true, trim: 0xffd23f }, { id: 'dock', to: DOCK, end: true, trim: 0xff6fa8 }];
/** the big round window looks this way: at our own world */
export const LOOK = V(-0.18, -0.39, 0.9).normalize(), LOOKA = 1.02;
export const HOLES: Hole[] = [...ROOMS.map((r) => ({ a: r.at, r: r.r })), ...TUBES.map((t) => ({ a: V(), b: t.to, r: TR }))];
export const THICK = 0.55, OUTER: Body[] = [...ROOMS.map((r) => ({ a: r.at, r: r.r + THICK })), ...TUBES.map((t) => ({ a: V(), b: t.to, r: TR + 0.45 }))];
/** small round windows in the hub, between the tubes */
export const PORTS = [V(1, 1, 1), V(-1, 1, 1), V(1, -1, 1), V(-1, -1, 1), V(1, 1, -1), V(-1, 1, -1)].map((v) => v.normalize()), PORT = 0.29;

interface Cut { d: THREE.Vector3; a: number }
class Shell {
  pos: number[] = []; col: number[] = []; acc: number[] = []; pan: number[] = []; nor: number[] = []; idx: number[] = [];
  private c = new THREE.Color(); private c2 = new THREE.Color();
  constructor(private inward: boolean) {}
  private tri(a: number, b: number, c: number) { this.inward ? this.idx.push(a, c, b) : this.idx.push(a, b, c); }
  private put(p: THREE.Vector3, n: THREE.Vector3, tint: number, trim: number, edge: number, px: number, py: number, wx: number, wy: number) { this.pos.push(p.x, p.y, p.z); const s = this.inward ? -1 : 1; this.nor.push(n.x * s, n.y * s, n.z * s); this.c.set(tint); if (edge > 0) this.c.lerp(this.c2.set(trim), edge); this.col.push(this.c.r, this.c.g, this.c.b); this.c2.set(trim); this.acc.push(this.c2.r, this.c2.g, this.c2.b); this.pan.push(px, py, wx, wy); }
  /** a ball with round holes; `pole` = where the panels run together */
  ball(at: THREE.Vector3, r: number, pole: THREE.Vector3, cuts: Cut[], tint: number, trim: number, nPan = 16, a0 = 0, a1 = Math.PI) {
    const N = 96, M = Math.max(6, Math.round((a1 - a0) / 0.066)), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), pole), base = this.pos.length / 3, off: number[] = [], d = V(), step = 0.07;
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const th = a0 + ((a1 - a0) * j) / M, ph = (i / N) * Math.PI * 2; d.set(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)).applyQuaternion(q); let gone = 0; const s = Math.sin(th);
      for (const c of cuts) { const a = Math.acos(Math.max(-1, Math.min(1, d.dot(c.d)))); if (a < c.a - step * 0.62) gone = 1; else if (a < c.a + step * 0.3) { const ax = V().crossVectors(c.d, d).normalize(); d.copy(c.d).applyAxisAngle(ax, c.a); } }
      off.push(gone); this.put(d.clone().multiplyScalar(r).add(at), d, tint, trim, 0, (i / N) * nPan, (th * r) / 1.35, (2 * Math.PI * r * Math.max(0.02, s)) / nPan, 1.35);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, e = c + 1; if (!off[a] && !off[b] && !off[c]) this.tri(base + a, base + b, base + c); if (!off[b] && !off[c] && !off[e]) this.tri(base + b, base + e, base + c); }
  }
  /** a tube along `d` from s0 to s1, with round windows at (s, angle) */
  tube(d: THREE.Vector3, r: number, s0: number, s1: number, wins: { s: number; a: number; r: number }[], tint: number, trim: number, band: number) {
    const N = 64, M = Math.max(4, Math.round((s1 - s0) / 0.24)), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), base = this.pos.length / 3, off: number[] = [], n = V();
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      let s = s0 + ((s1 - s0) * j) / M, a = (i / N) * Math.PI * 2, gone = 0; for (const w of wins) { const da = Math.atan2(Math.sin(a - w.a), Math.cos(a - w.a)), x = da * r, y = s - w.s, l = Math.hypot(x, y); if (l < w.r - 0.16) gone = 1; else if (l < w.r + 0.07) { a = w.a + (x / l) * w.r / r; s = w.s + (y / l) * w.r; } }
      n.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q); off.push(gone); this.put(n.clone().multiplyScalar(r).addScaledVector(d, s), n, tint, trim, Math.min(s - s0, s1 - s) < band ? 1 : 0, (i / N) * 12, s / 1.35, (2 * Math.PI * r) / 12, 1.35);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, e = c + 1; if (!off[a] && !off[b] && !off[c]) this.tri(base + a, base + c, base + b); if (!off[b] && !off[c] && !off[e]) this.tri(base + b, base + c, base + e); }
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('acc', new THREE.Float32BufferAttribute(this.acc, 3)); g.setAttribute('pan', new THREE.Float32BufferAttribute(this.pan, 4)); g.setIndex(this.idx); g.computeBoundingSphere(); return g; }
}
/** soft pads inside, metal plates outside; `glow` = how bright the lamps in the wall are */
export function panelMat(soft: number, o: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o }), u = { soft: { value: soft }, glow: { value: 0.3 } }, old = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) { old.call(m, s, r); s.uniforms.uSoft = u.soft; s.uniforms.uGlow = u.glow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 pan; attribute vec3 acc; varying vec4 vPan; varying vec3 vAcc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPan = pan; vAcc = acc;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPan; varying vec3 vAcc; uniform float uSoft, uGlow; float pnH(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }').replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 id = floor(vPan.xy), f = fract(vPan.xy), d = min(f, 1.0 - f) * vPan.zw; float e = min(d.x, d.y), w = fwidth(e) + 0.004, line = smoothstep(0.022, 0.022 + max(w, 0.03), e), h = pnH(mod(id, 37.0)); vec2 c = (f - 0.5) * vPan.zw; float mid = length(c), seen = step(0.45, vPan.z);
  float pad = mix(0.9, 1.0, smoothstep(0.0, 0.4, e)), dot_ = 1.0 - (1.0 - smoothstep(0.05, 0.07, mid)) * 0.35 * seen; vec2 k = vPan.zw * 0.5 - abs(c) - 0.12; float riv = 1.0 - (1.0 - smoothstep(0.03, 0.05, length(k))) * 0.4 * seen;
  float hit = uSoft > 0.5 ? step(0.5, mod(id.y, 2.0)) * step(0.5, mod(id.x + floor(id.y * 0.5), 2.0)) : step(0.86, h); diffuseColor.rgb = mix(diffuseColor.rgb, vAcc, hit * mix(0.75, 0.5, uSoft));
  diffuseColor.rgb *= mix(0.55, 1.0, line) * mix(riv * (0.9 + 0.14 * h), pad * dot_ * (0.96 + 0.06 * h), uSoft); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow;'); };
  m.customProgramCacheKey = () => 'station-panel'; return Object.assign(m, { glow: u.glow });
}
/** windows along the tubes: how far from the middle, and the angle round */
export const TWIN: { d: THREE.Vector3; s: number; a: number; r: number }[] = TUBES.filter((t) => t.id === 'kitchen' || t.id === 'garden' || t.id === 'hatch').flatMap((t) => { const d = t.to.clone().normalize(), s = t.end ? 9.6 : (5.2 + t.to.length() - 4.3) / 2; return [0, 1].map((i) => ({ d, s, a: t.end ? i * Math.PI : Math.PI / 2 + i * Math.PI, r: 0.95 })); });
/** a point on a tube's wall */
export function onTube(d: THREE.Vector3, r: number, s: number, a: number) { const n = V(Math.cos(a), 0, Math.sin(a)).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); return { p: n.clone().multiplyScalar(r).addScaledVector(d, s), n }; }
/** the whole wall, seen from inside or from outside */
export function buildShell(inside: boolean) {
  const S = new Shell(inside), add = inside ? 0 : THICK, tr = TR + (inside ? 0 : 0.45), white = 0xf2f3f8;
  for (const r of ROOMS) {
    const R = r.r + add, a = Math.asin(tr / R), cuts: Cut[] = []; let pole = V(0, 1, 0), a0 = 0; if (r.id === 'hub') { for (const t of TUBES) cuts.push({ d: t.to.clone().normalize(), a }); if (inside) for (const d of PORTS) cuts.push({ d, a: PORT }); } else { cuts.push({ d: r.at.clone().normalize().negate(), a }); pole = r.at.clone().normalize(); } if (r.id === 'window') { pole = LOOK; a0 = LOOKA; }
    S.ball(r.at, R, pole, cuts, inside ? r.tint : white, r.trim, 16, a0);
  }
  for (const t of TUBES) {
    const d = t.to.clone().normalize(), l = t.to.length(), s0 = Math.sqrt((5.8 + add) ** 2 - tr * tr), far = t.end ? null : ROOMS.find((r) => r.id === t.id)!, s1 = far ? l - Math.sqrt((far.r + add) ** 2 - tr * tr) : l, mouth = t.id === 'dock' && !inside;
    S.tube(d, tr, s0, s1, inside ? TWIN.filter((w) => w.d.dot(d) > 0.9) : [], inside ? 0xfaf8ff : white, t.trim, inside ? 0.3 : 0.7); if (t.end && !mouth) S.ball(t.to, tr, d, [], inside ? 0xfaf8ff : white, t.trim, 12, 0, Math.PI / 2);
  }
  return S.geo();
}

/** the camera may stand outside the wall: whatever is right in front of it is left out */
export function cutNear<T extends THREE.Material>(m: T): T {
  const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); Object.assign(sh.uniforms, see); sh.vertexShader = 'varying vec3 vCut;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvCut = mvPosition.xyz;'); sh.fragmentShader = 'varying vec3 vCut; uniform vec3 uMe; uniform float uSee;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
{ vec3 me = (viewMatrix * vec4(uMe, 1.0)).xyz; float l = length(me), a = dot(vCut, me / l), d = length(vCut - me / l * a); if (a < l - 1.2) { float R = mix(0.9, 3.0, smoothstep(0.75, 0.4, a / l)); if (d < R && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(0.72 * R, R, d)) discard; } }`); }; m.customProgramCacheKey = () => 'station-cut'; return m;
}
