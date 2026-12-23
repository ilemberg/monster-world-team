// The basketball monsters: who they are, what each one is good at, their shirts, and how they
// move (dribble, shoot, dunk, sneeze, fall asleep). The game itself is in `match.ts`.
import * as THREE from 'three';
import { monsterVoice, type VoiceStyle } from '../../audio/voice';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from '../v2/actors.js';

export type TrickKind = 'boing' | 'stretch' | 'zippy' | 'stomp' | 'sneeze' | 'nap' | 'disco' | 'gulp' | 'king';
export interface BallerSpec {
  id: string; name: string; icon: string; /** a few easy words for the card */ can: string; look: Record<string, unknown>; num: number; trick: TrickKind;
  speed: number; /** how high it jumps, in metres */ jump: number; /** how often a shot from near by and from far goes in */ near: number; far: number; steal: number; /** how far its arms reach */ reach: number;
  lines: string[];
}
export const BALLERS: BallerSpec[] = [
  { id: 'boing', name: 'Boing', icon: '🐸', can: 'jumps sky high', num: 7, trick: 'boing', speed: 6, jump: 2.5, near: 0.78, far: 0.3, steal: 0.3, reach: 1.1, look: { color: 0x59c94a, shape: 'drop', eyes: 2, top: 'stalks', pattern: 'spots', size: 0.86 }, lines: ['Boing! Boing!', 'I touched a cloud!', 'My legs are springs!'] },
  { id: 'stretch', name: 'Stretch', icon: '🐙', can: 'has spaghetti arms', num: 88, trick: 'stretch', speed: 5.6, jump: 0.9, near: 0.85, far: 0.35, steal: 0.45, reach: 2.1, look: { color: 0x9a6bff, shape: 'bean', eyes: 1, iris: 0x2f9e44, top: 'antenna', size: 0.98 }, lines: ['My arms are spaghetti!', 'I can reach the fridge from my bed!', 'Long arm surprise!'] },
  { id: 'zippy', name: 'Zippy', icon: '🐇', can: 'is super fast', num: 1, trick: 'zippy', speed: 8.2, jump: 1.1, near: 0.7, far: 0.32, steal: 0.5, reach: 1, look: { color: 0x2fa8ff, shape: 'egg', eyes: 2, top: 'fin', teeth: 'one', size: 0.78 }, lines: ['Zoom! Too slow!', 'Catch me!', 'Where are my shoes? Oh, I ran out of them!'] },
  { id: 'bo', name: 'Big Bo', icon: '🐻', can: 'shakes the ground', num: 100, trick: 'stomp', speed: 4.9, jump: 0.8, near: 0.86, far: 0.18, steal: 0.25, reach: 1.5, look: { color: 0xff8a3c, shape: 'squat', eyes: 2, top: 'horns', teeth: 'under', size: 1.24 }, lines: ['BOOM! Sorry!', 'I had pizza for breakfast. Nine pizzas!', 'Bo big. Hoop small!'] },
  { id: 'sneezy', name: 'Sneezy', icon: '🤧', can: 'sneezes the ball away', num: 5, trick: 'sneeze', speed: 5.8, jump: 1, near: 0.7, far: 0.4, steal: 0.35, reach: 1.1, look: { color: 0xffd23f, shape: 'pear', eyes: 3, top: 'tuft', size: 0.92 }, lines: ['Ah... ah... ACHOO!', 'Bless me!', 'Is there a flower on this court?'] },
  { id: 'nappy', name: 'Nappy', icon: '😴', can: 'naps, but never misses', num: 0, trick: 'nap', speed: 5.1, jump: 0.7, near: 0.92, far: 0.85, steal: 0.12, reach: 1.1, look: { color: 0x7f9bd4, shape: 'round', eyes: 2, top: 'floppy', size: 0.94 }, lines: ['Zzz... two points... zzz...', 'Wake me up when we win.', 'Is it bedtime yet?'] },
  { id: 'disco', name: 'Disco', icon: '🕺', can: 'makes you dizzy', num: 77, trick: 'disco', speed: 6.3, jump: 1.2, near: 0.76, far: 0.42, steal: 0.35, reach: 1.1, look: { color: 0xff6bb5, shape: 'egg', eyes: 2, top: 'horns', hornColor: 0xffe14d, lashes: true, size: 0.9 }, lines: ['Shake it! Shake it!', 'Dance first, dunk later!', 'Look at my feet! Now I am gone!'] },
  { id: 'gulp', name: 'Gulp', icon: '🐊', can: 'eats the ball', num: 42, trick: 'gulp', speed: 5.5, jump: 0.9, near: 0.74, far: 0.55, steal: 0.35, reach: 1.1, look: { color: 0x2ec4a0, shape: 'round', eyes: 2, top: 'spikes', teeth: 'under', mouthSize: 1.5, tail: 'dino', size: 0.98 }, lines: ['Yum! Rubber!', 'Oops, I ate it again!', 'Burp! Three points!'] },
  { id: 'king', name: 'King Dunk', icon: '👑', can: 'is the champion', num: 99, trick: 'king', speed: 6.8, jump: 1.8, near: 0.9, far: 0.5, steal: 0.5, reach: 1.4, look: { color: 0xffc928, shape: 'pear', eyes: 2, top: 'horns', teeth: 'grin', gloss: true, size: 1.12 }, lines: ['I am the king of the rim!', 'You are good! Very good!', 'Nobody dunks like me!'] },
];
export interface TeamSpec { id: string; name: string; icon: string; who: string[]; /** 0 easy .. 1 hard */ hard: number }
/** the teams, one after the other: for 2 on 2 and for 3 on 3 */
export const TEAMS: Record<2 | 3, TeamSpec[]> = {
  2: [{ id: 'socks', name: 'The Wobbly Socks', icon: '🧦', who: ['nappy', 'sneezy'], hard: 0 }, { id: 'slime', name: 'The Slime Dunkers', icon: '🟢', who: ['gulp', 'boing'], hard: 0.35 }, { id: 'giants', name: 'The Giggle Giants', icon: '🤣', who: ['bo', 'stretch'], hard: 0.65 }, { id: 'royal', name: 'The Royal Dunkers', icon: '👑', who: ['king', 'disco'], hard: 1 }],
  3: [{ id: 'sleepy', name: 'The Sleepy Heads', icon: '🛌', who: ['nappy', 'gulp', 'sneezy'], hard: 0.1 }, { id: 'beans', name: 'The Jumping Beans', icon: '🫘', who: ['boing', 'zippy', 'disco'], hard: 0.45 }, { id: 'giggle3', name: 'The Pizza Giants', icon: '🍕', who: ['bo', 'stretch', 'gulp'], hard: 0.7 }, { id: 'super', name: 'The Super Monsters', icon: '🏆', who: ['king', 'boing', 'stretch'], hard: 1 }],
};
export const TEAM_COL = [0x2f7fe0, 0xe8434f];

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** what a player on the court looks like this moment; the match fills it in */
export interface Pose {
  run: number; phase: number; air: number; /** 0..1 how far the ball arm is up for a shot or a dunk */ up: number; both: boolean; dribble: number | null; lean: number; tilt: number; spin: number; flip: number;
  emo: string; talk: number; cheer: number; squash: number; sleep: boolean; belly: number; /** how long the arms are */ arms: number; grab: number; size: number; look?: [number, number, number]; fear: number;
}
export const newPose = (): Pose => ({ run: 0, phase: 0, air: 0, up: 0, both: false, dribble: null, lean: 0, tilt: 0, spin: 0, flip: 0, emo: 'happy', talk: 0, cheer: 0, squash: 0, sleep: false, belly: 0, arms: 1, grab: 0, size: 1, fear: 0 });

/** a shirt cut out of the monster's own round body, a little bigger, with a number on it */
export function shirt(m: any, num: number | null, top = 0.47): { mesh: THREE.Mesh; maps: THREE.CanvasTexture[] } {
  const body = m.inner.children[0] as THREE.Mesh, src = body.geometry.index ? body.geometry.toNonIndexed() : body.geometry.clone(), p = src.attributes.position, n = src.attributes.normal, uv = src.attributes.uv; src.computeBoundingBox(); const y0 = src.boundingBox!.min.y, h = src.boundingBox!.max.y - y0, P: number[] = [], N: number[] = [], U: number[] = [];
  for (let i = 0; i < p.count; i += 3) { const mid = ((p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 - y0) / h; if (mid < 0.12 || mid > top) continue; for (let j = i; j < i + 3; j++) { const e = 0.035; P.push(p.getX(j) + n.getX(j) * e, p.getY(j) + n.getY(j) * e, p.getZ(j) + n.getZ(j) * e); N.push(n.getX(j), n.getY(j), n.getZ(j)); U.push(uv.getX(j), uv.getY(j)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); src.dispose();
  const maps = TEAM_COL.map((c) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d')!; if (num == null) { for (let i = 0; i < 24; i++) { x.fillStyle = i % 2 ? '#20243a' : '#dfe3ea'; x.fillRect((i * 256) / 24, 0, 11, 256); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; } const hex = '#' + c.toString(16).padStart(6, '0'); x.fillStyle = hex; x.fillRect(0, 0, 256, 256); x.fillStyle = '#ffffff'; x.fillRect(0, 138, 256, 7); x.fillRect(0, 219, 256, 7);
    x.textAlign = 'center'; x.textBaseline = 'middle'; const s = String(num); for (const cx of [64, 192]) { x.save(); x.translate(cx, 182); x.scale(s.length > 2 ? 0.36 : 0.5, 1); x.font = '700 62px Fredoka, system-ui, sans-serif'; x.fillText(s, 0, 2); x.restore(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: maps[0], roughness: 0.75 })); mesh.position.copy(body.position); mesh.castShadow = false; mesh.receiveShadow = true; m.inner.add(mesh); return { mesh, maps };
}

/** One monster: its body, its shirt, and the moves. */
export class Rig {
  readonly m: any; readonly g: THREE.Group; readonly voice: VoiceStyle; private sh: { mesh: THREE.Mesh; maps: THREE.CanvasTexture[] }; readonly tall: number; readonly wide: number; /** the arm's own length, before it stretches */ readonly spec: BallerSpec;
  constructor(parent: THREE.Object3D, spec: BallerSpec, i: number) {
    this.spec = spec; this.m = makeMonster(spec.look); this.g = this.m.g; parent.add(this.g); this.sh = shirt(this.m, spec.num); this.voice = monsterVoice(i * 7 + 3, this.m.size); const b = new THREE.Box3().setFromObject(this.m.inner.children[0]); this.tall = b.max.y - b.min.y; this.wide = (b.max.x - b.min.x) / 2;
    if (spec.id === 'king') { const gold = new THREE.MeshStandardMaterial({ color: 0xffd84d, roughness: 0.25, metalness: 0.5 }), red = new THREE.MeshStandardMaterial({ color: 0xe8344e, roughness: 0.4 }), c = new THREE.Group(); c.position.set(0, this.m.top - 0.06, 0); c.rotation.x = -0.1; this.m.inner.add(c); const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.2, 20, 1, false), gold); c.add(ring); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283, s = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 8), gold); s.position.set(Math.sin(a) * 0.32, 0.22, Math.cos(a) * 0.32); c.add(s); const j = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), red); j.position.set(Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4); c.add(j); } c.traverse((o) => { o.castShadow = true; }); }
  }
  team(t: 0 | 1 | null) { this.sh.mesh.visible = t != null; if (t != null) (this.sh.mesh.material as THREE.MeshStandardMaterial).map = this.sh.maps[t]; }
  pose(t: number, q: Pose) {
    const m = this.m, base = m.size * q.size; this.g.scale.setScalar(base);
    poseMonster(m, t, { emo: q.emo, talk: q.talk, cheer: q.cheer, hop: q.run > 0.1 ? Math.abs(Math.sin(q.phase)) * 0.1 * q.run : 0, lean: q.lean, tilt: q.tilt + (q.run > 0.1 ? Math.sin(q.phase) * 0.06 * q.run : 0), step: q.run > 0.1 ? q.phase + 20 : 0, squash: q.squash, eyesClosed: q.sleep, lookAt: q.look });
    if (q.belly > 0.01) { m.inner.scale.x *= 1 + q.belly * 0.2; m.inner.scale.z *= 1 + q.belly * 0.24; }
    if (q.air > 0.05) for (let i = 0; i < 2; i++) { m.feet[i].rotation.x = 0.7 * q.air; m.feet[i].position.y = -0.08 * q.air; }
    if (q.flip || q.spin) { const c = this.tall * 0.5 / base; m.inner.rotation.y += q.spin; if (q.flip) { m.inner.rotation.x += q.flip; m.inner.position.y += c - Math.cos(q.flip) * c; m.inner.position.z -= Math.sin(q.flip) * c; } }
    // the ball hand (the monster's right one is arm 0)
    const arm = (i: number, x: number, z: number, e: number) => { m.arms[i].rotation.x = x; m.arms[i].rotation.z = (i ? 1 : -1) * z; m.elbows[i].rotation.x = e; m.elbows[i].rotation.z = (i ? 1 : -1) * 0.1; };
    if (q.dribble != null) arm(0, -0.95 + q.dribble * 0.35, 0.5, -0.3);
    if (q.up > 0.01) { const x = lerp(-0.8, -2.85, q.up); arm(0, x, lerp(0.4, 0.15, q.up), -0.3 * (1 - q.up)); if (q.both) arm(1, x, lerp(0.4, 0.15, q.up), -0.3 * (1 - q.up)); }
    if (q.grab > 0.01) for (const i of [0, 1]) arm(i, -1.45 * q.grab, 0.3, -0.1);
    for (const i of [0, 1]) m.arms[i].scale.y = i && !q.both && q.arms > 1.01 ? 1 : q.arms;
  }
}
