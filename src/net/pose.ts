// How a child stands, as a handful of bytes: where it is, and how every arm, leg and the head are turned. Whatever
// the child does (swims, hangs on a wall, sits in a coaster), the others see just that, without knowing what it is.
import * as THREE from 'three';

const EMOS = ['neutral', 'happy', 'laugh', 'wow', 'angry', 'roar', 'sad', 'scared', 'smug', 'love', 'brave', 'think'], TAU = Math.PI * 2;
/** the parts that turn, always in this order */
const bones = (k: any): THREE.Object3D[] => (k.bones ??= [k.inner, k.torso, k.head, ...k.legs, ...k.knees, ...k.arms, ...k.elbows]);
const N = 11, HEAD = 38, BASE = HEAD + N * 3 + 3, THING = 20;
export const FLAG = { shown: 1, thing: 2, busy: 4, fire: 8, away: 16 };

export interface Pose { /** the sender's clock, ms */ t: number; /** when it came in */ n: number; flags: number; emo: string; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; turn: Float32Array; hip: THREE.Vector3; tp: THREE.Vector3; tq: THREE.Quaternion }
const empty = (): Pose => ({ t: 0, n: 0, flags: 0, emo: 'happy', p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1), turn: new Float32Array(N * 3), hip: new THREE.Vector3(), tp: new THREE.Vector3(), tq: new THREE.Quaternion() });

const m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
/** `n` = the number of the last word about clothes, room and vehicle: this pose belongs to that. With a `thing` (the car the
 *  child sits in) the child's place is told as seen from the thing, so it never slides about in its seat. */
export function pack(kid: any, n: number, flags: number, thing: THREE.Object3D | null): Uint8Array<ArrayBuffer> {
  const b = new ArrayBuffer(BASE + (thing ? THING : 0)), v = new DataView(b), g = kid.g as THREE.Object3D; let o = HEAD;
  p.copy(g.position); q.copy(g.quaternion); s.copy(g.scale);
  if (thing) { m.compose(thing.position, thing.quaternion, s.set(1, 1, 1)).invert(); m2.compose(p, q, s.copy(g.scale)).premultiply(m).decompose(p, q, s); flags |= FLAG.thing; }
  v.setUint8(0, n & 255); v.setUint8(1, flags); v.setUint8(2, Math.max(0, EMOS.indexOf(kid.said?.emo ?? 'happy'))); v.setFloat64(4, performance.now(), true);
  put3(v, 12, p); put4(v, 24, q); v.setUint16(32, Math.min(65535, s.x * 8000), true); v.setUint16(34, Math.min(65535, s.y * 8000), true); v.setUint16(36, Math.min(65535, s.z * 8000), true);
  for (const c of bones(kid)) { const r = c.rotation; v.setInt8(o++, byte(r.x)); v.setInt8(o++, byte(r.y)); v.setInt8(o++, byte(r.z)); }
  const h = (kid.inner as THREE.Object3D).position; v.setInt8(o++, h.x * 100); v.setInt8(o++, h.y * 100); v.setInt8(o++, h.z * 100);
  if (thing) { put3(v, o, thing.position); put4(v, o + 12, thing.quaternion); }
  return new Uint8Array(b);
}
/** an angle in 256 steps all the way round */
const byte = (a: number) => (Math.round((a / TAU) * 256) << 24) >> 24;
const put3 = (v: DataView, o: number, a: THREE.Vector3) => { v.setFloat32(o, a.x, true); v.setFloat32(o + 4, a.y, true); v.setFloat32(o + 8, a.z, true); };
const put4 = (v: DataView, o: number, a: THREE.Quaternion) => { v.setInt16(o, a.x * 32767, true); v.setInt16(o + 2, a.y * 32767, true); v.setInt16(o + 4, a.z * 32767, true); v.setInt16(o + 6, a.w * 32767, true); };
const get4 = (v: DataView, o: number, a: THREE.Quaternion) => a.set(v.getInt16(o, true), v.getInt16(o + 2, true), v.getInt16(o + 4, true), v.getInt16(o + 6, true)).normalize();

export function unpack(b: ArrayBuffer): Pose | null {
  if (b.byteLength < BASE) return null; const v = new DataView(b), r = empty(); let o = HEAD; r.n = v.getUint8(0); r.flags = v.getUint8(1); r.emo = EMOS[v.getUint8(2)] ?? 'happy'; r.t = v.getFloat64(4, true);
  r.p.set(v.getFloat32(12, true), v.getFloat32(16, true), v.getFloat32(20, true)); get4(v, 24, r.q); r.s.set(v.getUint16(32, true) / 8000, v.getUint16(34, true) / 8000, v.getUint16(36, true) / 8000);
  for (let i = 0; i < N * 3; i++) r.turn[i] = (v.getInt8(o++) / 256) * TAU; r.hip.set(v.getInt8(o++) / 100, v.getInt8(o++) / 100, v.getInt8(o++) / 100);
  if (r.flags & FLAG.thing && b.byteLength >= BASE + THING) { r.tp.set(v.getFloat32(o, true), v.getFloat32(o + 4, true), v.getFloat32(o + 8, true)); get4(v, o + 12, r.tq); } else r.flags &= ~FLAG.thing;
  return Number.isFinite(r.p.x + r.p.y + r.p.z + r.tp.x + r.tp.y + r.tp.z + r.t) ? r : null;
}

/** The moves of one friend, played a moment later than they come in, so they are smooth although they come 15 times a second. */
export class Track {
  private list: Pose[] = []; private lag = Infinity; readonly now = empty(); private wait = 0.12;
  clear() { this.list.length = 0; }
  add(r: Pose, slow: boolean) {
    const l = this.list; if (l.length && r.t <= l[l.length - 1].t) return; if (l.length && l[l.length - 1].p.distanceTo(r.p) + l[l.length - 1].tp.distanceTo(r.tp) > 30) l.length = 0; // jumped to another place
    l.push(r); if (l.length > 24) l.shift(); const d = performance.now() - r.t; this.lag = d < this.lag || d > this.lag + 4000 ? d : this.lag + (d - this.lag) * 0.004; const want = slow ? 0.6 : 0.12; this.wait += (want - this.wait) * 0.1;
  }
  /** how the friend stands right now; null while nothing came in */
  at(): Pose | null {
    const l = this.list; if (!l.length) return null; const t = performance.now() - this.lag - this.wait * 1000; while (l.length > 2 && l[1].t <= t) l.shift();
    const a = l[0], b = l[1] ?? a, k = b === a ? 0 : Math.max(0, Math.min(1.6, (t - a.t) / Math.max(1, b.t - a.t))), j = Math.min(1, k), o = this.now; // (a little further along the same way when the next one is late)
    o.t = t; o.flags = (k > 0.5 ? b : a).flags; o.emo = b.emo; o.p.lerpVectors(a.p, b.p, k); o.q.slerpQuaternions(a.q, b.q, j); o.s.lerpVectors(a.s, b.s, j); o.hip.lerpVectors(a.hip, b.hip, j); o.tp.lerpVectors(a.tp, b.tp, k); o.tq.slerpQuaternions(a.tq, b.tq, j);
    for (let i = 0; i < N * 3; i++) { let d = b.turn[i] - a.turn[i]; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; o.turn[i] = a.turn[i] + d * j; }
    return o;
  }
}
/** Put a child into this pose (the face is done by `poseKid` before). */
export function apply(kid: any, r: Pose) {
  const g = kid.g as THREE.Object3D; if (r.flags & FLAG.thing) { p.copy(r.p).applyQuaternion(r.tq).add(r.tp); g.position.copy(p); g.quaternion.copy(r.tq).multiply(r.q); } else { g.position.copy(r.p); g.quaternion.copy(r.q); }
  g.scale.copy(r.s); let i = 0; for (const c of bones(kid)) { c.rotation.set(r.turn[i], r.turn[i + 1], r.turn[i + 2]); i += 3; } (kid.inner as THREE.Object3D).position.copy(r.hip);
}
