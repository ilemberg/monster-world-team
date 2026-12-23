// What the rides and games of Thunder Valley share: being thrown through the air, signs with answers
// that look at the camera, a herd drawn in a few draw calls, cards with somebody's name on them.
import * as THREE from 'three';
import { Flock } from '../../../../actors/bake';
import { DOOR_COLORS } from '../../../../ui/raceUi';
import { say, type VoiceStyle } from '../../../../audio/voice';
import type { Hold } from '../../../beach/house';
import { gateQuestion, type GateQ } from '../../race/gates';
import { Part, PI, TAU, V, clamp } from '../../robo/part';
import { Dino, dinoMat, type DinoLook } from '../dinos';
import { bigIsle, dinoIsle } from '../../shape';

export const SEA = -1.25;
/** the ground of either footprint at a world place (under the sea too) */
export const ground = (x: number, z: number) => Math.max(bigIsle.at(x, z) ?? -22, dinoIsle.at(x, z) ?? -22);
/** the ground, or the top of the sea */ export const top = (x: number, z: number) => Math.max(SEA, ground(x, z));
export const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * clamp(k, 0, 1);
export interface Who { name: string; icon: string; color: string; v: VoiceStyle }

/** a sign with an answer on it; it always looks at the camera */
export class Plate {
  readonly m: THREE.Mesh; private t: THREE.CanvasTexture; private text = '';
  constructor(parent: THREE.Object3D, readonly i: number, size = 2.6) { const c = document.createElement('canvas'); c.width = 256; c.height = 160; this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.625), new THREE.MeshBasicMaterial({ map: this.t, transparent: true, side: THREE.DoubleSide, depthWrite: false })); this.m.renderOrder = 7; this.m.visible = false; this.m.userData.noHide = this.m.userData.noCollide = true; parent.add(this.m); }
  write(a: { label: string; pic?: string }) { const t = a.pic ?? a.label, x = (this.t.image as HTMLCanvasElement).getContext('2d')!; if (t === this.text) return; this.text = t; x.clearRect(0, 0, 256, 160); x.fillStyle = DOOR_COLORS[this.i]; x.beginPath(); x.roundRect(6, 6, 244, 148, 34); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 9; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; let s = 104; do { x.font = `700 ${s}px Fredoka, system-ui, sans-serif`; s -= 6; } while (x.measureText(t).width > 210 && s > 20); x.fillText(t, 128, 86); this.t.needsUpdate = true; }
  at(x: number, y: number, z: number, cam: THREE.Camera) { this.m.visible = true; this.m.position.set(x, y, z); this.m.quaternion.copy(cam.quaternion); }
  hide() { this.m.visible = false; }
}

/** many dinosaurs of one kind: every step of the walk is one still shape */
export class Pack {
  private f: Flock[]; private n: number[] = []; readonly back: number;
  constructor(look: DinoLook, readonly max: number, parent: THREE.Object3D, stand: number, far = 46) { const d = new Dino(look); d.pose(0, { walk: 1 }); this.back = stand * look.size; this.f = [0, 1, 2, 3].map(() => { d.pose(0.25, { walk: 1 }); const q = new Flock(d.bake(), max, parent, dinoMat()).light(far, 0.16 * look.size); q.mesh.count = 0; parent.children.slice(-2).forEach((m) => { m.userData.noHide = m.userData.noCollide = true; }); return q; }); }
  begin() { this.n = this.f.map(() => 0); }
  /** `beat` = how many steps it has done */
  put(x: number, y: number, z: number, yaw: number, beat: number, size = 1, pitch = 0, roll = 0) { const k = ((Math.floor(beat * 4) % 4) + 4) % 4; this.f[k].set(this.n[k]++, x, y, z, pitch, yaw, roll, size); }
  end() { this.f.forEach((f, i) => f.done(this.n[i])); }
}

export class BigPart extends Part {
  ask(): GateQ | null { const L = this.k.learner(); return L ? gateQuestion(L) : null; }
  /** the question for the card at the top, with its answers in their colours */
  protected line(q: GateQ, gone: boolean[] = []) { return `${q.a.q.picture ? `<span style="font-size:1.4em;vertical-align:middle">${q.a.q.picture}</span> ` : ''}${q.a.q.prompt}<br>${q.answers.map((a, i) => `<span class="a" style="background:${DOOR_COLORS[i]};${gone[i] ? 'opacity:.25' : ''}">${a.pic ?? a.label}</span>`).join('')}`; }
  protected card(w: Who, text: string, buttons: string[], speak?: string) { return this.talk(w.icon, w.name, w.color, text, buttons, speak); }
  protected tell(w: Who, text: string, secs = 4) { say(text, w.v); this.k.ui.toast(`${w.icon} ${text}`, secs); }
  /** Logan counts, Caleb spells */ protected get math() { return this.k.learner()?.track === 'math'; }
  has(id: string) { return !!this.k.learner()?.p.found?.includes('dino:' + id); }
  /** the first time something here is done */
  find(id: string) { const l = this.k.learner(); if (!l || this.has(id)) return false; (l.p.found ??= []).push('dino:' + id); l.save(); return true; }
  /** keep the best score; true when it is a new one */
  best_(id: string, v: number, less = false) { const l = this.k.learner(); if (!l) return false; const s = (l.p.scores ??= {}), was = s[id]; if (was && (less ? v >= was : v <= was)) return false; s[id] = v; l.save(); return !!was; }
  /** through the air in an arc, turning over; the camera flies along behind. `then` gives what holds the child afterwards, `quit` = the child wants out on the way */
  fling(to: THREE.Vector3, high: number, secs: number, turns: number, then: () => Hold | null, quit?: () => void) {
    const P = this.k.player, a = P.mesh.position.clone(), p = V(), n = V(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), eye = V(), at = V(), f = Math.atan2(to.x - a.x, to.z - a.z); let t = 0; const pos = (u: number, o: THREE.Vector3) => o.set(a.x + (to.x - a.x) * u, a.y + (to.y - a.y) * u + 4 * high * u * (1 - u), a.z + (to.z - a.z) * u);
    const end = () => { P.seat = null; P.orient = null; P.act = null; P.setSolid(true); this.k.S.hold = null; }; P.carry = null; P.setSolid(false); let first = true;
    this.k.S.hold = { verb: '', off: () => { end(); if (quit) return quit(); P.teleport(to.x, to.y, to.z, f); then(); }, step: (dt) => { t = Math.min(1, t + dt / secs); pos(t, p); const k = t * t * (3 - 2 * t); q.setFromEuler(e.set(-k * turns * TAU, f, 0)); P.seat = { x: p.x, y: p.y, z: p.z, facing: f }; P.orient = q; P.act = { emo: 'laugh', cheer: 1 }; if (Math.random() < dt * 22) this.k.sp.burst(p, 2, undefined, 1, 0.14, -1); if (t < 1) return true; end(); const h = then(); if (h) { this.k.S.hold = h; return true; } P.teleport(to.x, to.y, to.z, f); return false; },
      shot: () => { pos(t, at); pos(Math.min(1, t + 0.1), n); const back = clamp(5 + high * 0.14, 6, 13), w = V(to.x - a.x, 0, to.z - a.z); if (w.lengthSq() < 1) w.set(0, 0, 1); w.normalize(); eye.copy(at).addScaledVector(w, -back).add(V(-w.z * back * 0.3, 2.6 + high * 0.05, w.x * back * 0.3)); eye.y = Math.max(eye.y, top(eye.x, eye.z) + 1.4); if (first) first = false; return { eye, at: n.lerp(at, 0.5), fov: 62 }; } };
  }
  protected splash(x: number, z: number, big = 1) { const p = this.b.set(x, SEA + 0.2, z).clone(); this.k.fx.splash(p, SEA, 1); this.k.sp.burst(p, Math.round(90 * big), [0xffffff, 0xbfefff, 0x7fd8f5], 7 + big * 3, 0.16 + big * 0.08, -10); }
}
export { PI, TAU, V, clamp };
