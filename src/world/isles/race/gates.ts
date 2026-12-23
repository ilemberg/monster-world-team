// The question gates of the race: an arch with three doors over the road. The doors are red, yellow and
// blue, each with an answer on it; the child drives through the right one.
import * as THREE from 'three';
import { Kit } from '../../kit';
import type { Asked, Learner } from '../../../learn/engine';
import type { Question } from '../../../learn/skills';
import { DOOR_COLORS, type GateAnswer } from '../../../ui/raceUi';
import { at, frame } from './plan';
import { DOORS } from './road';
import { raceGlow } from './raceCars';

/** where the three doors stand across the road (left is plus) */
export const LANES = [4.35, 0, -4.35];
const PI = Math.PI, HEX = DOOR_COLORS.map((c) => parseInt(c.slice(1), 16));
const flat = (s: string) => s.replace(/<[^>]+>/g, '');
/** short enough to read while driving */
const readable = (q: Question) => !q.passage && !q.art && !q.words && !/^(m4|m8|m5:long|n:story|w:clues)/.test(q.item) && flat(q.prompt).length <= 62 && (q.kind === 'number' ? /^\d+$/.test(q.answer) : q.kind === 'choice' && q.choices!.length >= 3 && q.choices!.every((c) => c.pic || c.label.length <= 12));
const mixUp = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export interface GateQ { a: Asked; right: number; answers: GateAnswer[]; say: string }
/** One question with three answers. */
export function gateQuestion(L: Learner): GateQ {
  const a = L.quickOne(readable), q = a.q; let good: GateAnswer, bad: GateAnswer[];
  if (q.kind === 'number') {
    const n = Number(q.answer), t = q.prompt.match(/^(\d+) × (\d+)$/), near = t ? [n + Number(t[1]), n - Number(t[1]), n + Number(t[2]), n - Number(t[2])] : n >= 100 ? [n + 10, n - 10, n + 100, n - 100, n + 1] : [n + 1, n - 1, n + 2, n + 10, n - 2];
    good = { label: String(n) }; bad = mixUp([...new Set(near)].filter((x) => x > 0 && x !== n)).slice(0, 2).map((x) => ({ label: String(x) })); for (let k = 3; bad.length < 2; k++) bad.push({ label: String(n + k) });
  } else {
    const c = (q.choices ?? []).map((o) => ({ k: o.label, v: { label: o.label, pic: o.pic } })); good = c.find((o) => o.k === q.answer)?.v ?? { label: q.answer }; bad = mixUp(c.filter((o) => o.k !== q.answer).map((o) => o.v)).slice(0, 2);
  }
  const answers = mixUp([good, ...bad]); return { a, right: answers.indexOf(good), answers, say: q.say ?? flat(q.prompt) };
}

/** the arches over the road that hold the three doors, at these metres of the track */
export function arches(g: THREE.Object3D, metres: number[]) {
  const f = frame(), m = new THREE.Matrix4(); for (const s of metres) {
    const k = new Kit(), n = new Kit(); // four posts with candy stripes, three round tops, a monster's face over the middle
    for (const x of [6.7, 2.18, -2.18, -6.7]) { for (let i = 0; i < 6; i++) k.cyl(0.24, 0.24, 0.62, i % 2 ? 0x2b2550 : 0xc9c2b4, x, 0.3 + i * 0.62, 0, {}, 14); k.ball(0.36, 0xe8b33a, x, 4.0, 0); }
    LANES.forEach((x, i) => { k.add(new THREE.TorusGeometry(2.14, 0.22, 10, 30, PI), HEX[i], x, 3.7, 0); n.add(new THREE.TorusGeometry(2.14, 0.07, 6, 30, PI), HEX[i], x, 3.7, 0.24).add(new THREE.TorusGeometry(2.14, 0.07, 6, 30, PI), HEX[i], x, 3.7, -0.24); });
    k.ball(1.05, 0x6a3fb0, 0, 6.6, 0, { sy: 0.86 }); for (const e of [-1, 1]) { k.ball(0.33, 0xf3efe0, e * 0.4, 6.85, -0.8).ball(0.16, 0x15151c, e * 0.38, 6.85, -1.09).cone(0.16, 0.6, 0xe8b33a, e * 0.55, 7.55, 0, { rz: -e * 0.35 }, 10); } k.box(0.95, 0.12, 0.1, 0x2a0d3a, 0, 6.28, -0.92); for (let i = 0; i < 4; i++) k.cone(0.09, 0.2, 0xf3efe0, -0.33 + i * 0.22, 6.2, -0.96, { rx: PI }, 6);
    at(s, f); m.makeBasis(f.s, f.u, f.t).setPosition(f.p); for (const [q, o] of [[k, null], [n, raceGlow]] as const) { const me = o ? new THREE.Mesh(q.geo(), o) : q.mesh(g, { roughness: 0.6 }); me.position.set(0, 0, 0); me.quaternion.identity(); me.applyMatrix4(m); if (o) g.add(me); me.castShadow = !o; }
  }
}

export class Gates {
  private doors: THREE.Mesh[] = []; private tex: THREE.CanvasTexture[] = []; private pop = 0; private open = -1; private at = 0;
  constructor(private g: THREE.Group) {
    arches(g, DOORS);
    LANES.forEach((_x, i) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 320; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.tex.push(t); const sh = new THREE.Shape(); sh.moveTo(-1.94, 0); sh.lineTo(-1.94, 3.7); sh.absarc(0, 3.7, 1.94, PI, 0, true); sh.lineTo(1.94, 0); sh.closePath();
      const geo = new THREE.ShapeGeometry(sh, 16), p = geo.attributes.position, uv = geo.attributes.uv; for (let j = 0; j < p.count; j++) uv.setXY(j, 0.5 - p.getX(j) / 3.9, p.getY(j) / 5.7); // seen from the front, which is the back of the shape
      const d = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })); d.renderOrder = 7; d.visible = false; d.matrixAutoUpdate = true; g.add(d); this.doors.push(d); void i;
    });
  }
  /** shut the three doors of the gate at this metre, with the answers on them */
  shut(metre: number, answers: GateAnswer[]) {
    const f = frame(), m = new THREE.Matrix4(); at(metre, f); this.at = metre; this.pop = 0; this.open = -1;
    this.doors.forEach((d, i) => { const x = (this.tex[i].image as HTMLCanvasElement).getContext('2d')!, a = answers[i], t = a.pic ?? a.label; x.clearRect(0, 0, 256, 320); x.fillStyle = DOOR_COLORS[i]; x.fillRect(0, 0, 256, 320); x.fillStyle = '#ffffff30'; for (let j = 0; j < 6; j++) x.fillRect(j * 46, 0, 20, 320); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.strokeStyle = '#23305a'; x.lineJoin = 'round'; let s = a.pic ? 120 : 130; x.font = `700 ${s}px Fredoka, sans-serif`; while (x.measureText(t).width > 226 && s > 30) x.font = `700 ${(s -= 6)}px Fredoka, sans-serif`; x.lineWidth = 14; if (!a.pic) x.strokeText(t, 128, 178); x.fillText(t, 128, 178); this.tex[i].needsUpdate = true;
      m.makeBasis(f.s, f.u, f.t).setPosition(f.p.clone().addScaledVector(f.s, LANES[i]).addScaledVector(f.u, 0.05)); d.matrix.copy(m); m.decompose(d.position, d.quaternion, d.scale); d.visible = true; });
  }
  /** the car went through this one */ burst(i: number) { this.open = i; this.pop = 0.001; }
  /** the middle of a door */ door(i: number, v: THREE.Vector3) { const f = frame(); at(this.at, f); return v.copy(f.p).addScaledVector(f.s, LANES[i]).addScaledVector(f.u, 2.2); }
  clear() { for (const d of this.doors) d.visible = false; this.pop = 0; }
  update(dt: number) { if (!this.pop) return; this.pop += dt * 2.2; this.doors.forEach((d, i) => { const k = Math.max(0, 1 - this.pop * (i === this.open ? 3 : 1)); d.scale.set(1, k, 1); if (k <= 0) d.visible = false; }); if (this.pop > 1) this.clear(); }
  static lane(x: number) { let b = 0; LANES.forEach((l, i) => { if (Math.abs(l - x) < Math.abs(LANES[b] - x)) b = i; }); return b; }
}
