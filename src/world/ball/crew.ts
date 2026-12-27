// The eight monsters of the Ball Park. All four games take whoever is free; the others stand by the games and cheer.
import * as THREE from 'three';
import { newPose, Rig, type BallerSpec, type Pose } from '../court/ballers';

const who = (id: string, name: string, icon: string, look: Record<string, unknown>, speed: number, near: number, lines: string[], num: number): BallerSpec => ({ id, name, icon, can: '', look, num, trick: 'zippy', speed, jump: 1.1, near, far: near, steal: near * 0.6, reach: 1, lines });
/** `near` = how good it is, 0..1 */
export const CREW: BallerSpec[] = [
  who('pogo', 'Pogo', '🦘', { color: 0xff7a59, shape: 'drop', eyes: 2, top: 'ears', tail: 'dino', size: 0.9 }, 6.4, 0.6, ['Hop hop hooray!', 'My feet are bouncy castles!', 'I had springs for lunch!'], 8),
  who('moss', 'Mossy', '🌿', { color: 0x4fb36a, shape: 'squat', eyes: 2, top: 'tuft', teeth: 'under', size: 1.1 }, 5.2, 0.7, ['Slow and mossy wins the race!', 'A bird lives in my hair.', 'Ooh! Grass! My cousins!'], 33),
  who('blip', 'Blip', '🛸', { color: 0x5bd0e8, shape: 'egg', eyes: 1, top: 'antenna', size: 0.82 }, 7, 0.65, ['Beep! Ball detected!', 'On my planet the ball kicks you!', 'Blip blip hooray!'], 10),
  who('tutu', 'Tutu', '🩰', { color: 0xff8fc8, shape: 'pear', eyes: 2, top: 'horns', hornColor: 0xffffff, lashes: true, size: 0.9 }, 6.6, 0.75, ['Twirl and score!', 'I do ballet AND burping!', 'Tippy toes, watch out!'], 22),
  who('chunk', 'Chunk', '🧀', { color: 0xf2b632, shape: 'round', eyes: 3, top: 'spikes', teeth: 'grin', size: 1.16 }, 5, 0.8, ['Is the ball made of cheese?', 'I am not slow. I am enjoying the view!', 'Nothing gets past my belly!'], 99),
  who('fizz', 'Fizz', '🥤', { color: 0x9b6bff, shape: 'bean', eyes: 2, top: 'stalks', pattern: 'spots', size: 0.92 }, 6.8, 0.6, ['Somebody shook me! Pssshhh!', 'I am ninety percent bubbles!', 'Burp! That was my turbo.'], 7),
  who('shaggy', 'Shaggy', '🧶', { color: 0x8a5a3c, shape: 'round', eyes: 2, top: 'floppy', teeth: 'one', size: 1 }, 5.6, 0.7, ['I can not see anything! Fun!', 'Has anyone seen my comb? Or my eyes?', 'Wait! My shoelace! Oh, no shoes.'], 41),
  who('zappa', 'Zappa', '⚡', { color: 0x3f7bff, shape: 'egg', eyes: 2, top: 'fin', teeth: 'grin', gloss: true, size: 0.95 }, 7.4, 0.9, ['Zap! Too fast for you!', 'I practice in my sleep!', 'Lightning legs!'], 1),
];

export class Crew {
  readonly rigs: Rig[]; private at: THREE.Vector3[] = []; private taken = new Map<Rig, object>(); private q: Pose[] = []; private byId = new Map<string, Rig>();
  constructor(scene: THREE.Object3D, /** where they stand when they do not play, and where they look */ private spots: [number, number, number, number, number][]) { this.rigs = CREW.map((c, i) => { const r = new Rig(scene, c, i + 31); r.team(null); r.g.traverse((o) => { o.userData.noCollide = true; }); this.byId.set(c.id, r); this.at.push(new THREE.Vector3()); this.q.push(newPose()); return r; }); }
  get(id: string) { return this.byId.get(id)!; }
  take(r: Rig, by: object) { this.taken.set(r, by); }
  free(by: object) { for (const [r, b] of this.taken) if (b === by) { this.taken.delete(r); r.team(null); } }
  /** `n` random ones who do nothing right now */
  pick(n: number, not: string[] = []) { const l = CREW.map((c) => c.id).filter((i) => !not.includes(i)).sort(() => Math.random() - 0.5), idle = l.filter((i) => !this.taken.has(this.get(i))); return [...idle, ...l.filter((i) => !idle.includes(i))].slice(0, n); }
  update(t: number, kid: THREE.Vector3, /** how wild it is at each game (0..1) */ hype: number[]) {
    this.rigs.forEach((r, i) => { if (this.taken.has(r)) return; const [x, z, lx, lz, g] = this.spots[i], q = this.q[i], h = hype[g] ?? 0, near = Math.hypot(kid.x - x, kid.z - z) < 7; r.g.position.set(x, FLOOR_Y, z); r.g.rotation.set(0, near && h < 0.2 ? Math.atan2(kid.x - x, kid.z - z) : Math.atan2(lx - x, lz - z), 0); q.cheer = h > 0.25 ? h : near ? 0.35 + 0.3 * Math.sin(t * 6 + i) : 0; q.emo = h > 0.3 || near ? 'laugh' : 'happy'; q.air = 0; q.tilt = Math.sin(t * 1.3 + i) * 0.04; r.g.position.y += h > 0.3 ? Math.abs(Math.sin(t * 8 + i)) * 0.35 * h : 0; r.pose(t + i * 1.3, q); });
  }
}
const FLOOR_Y = -0.26;
