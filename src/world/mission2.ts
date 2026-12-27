// The second mission, once Grumbo is beaten: the secret island. The town TV tells of a treasure;
// the map is hidden in the president's office at the top of MONSTER TOWER, past a hall of traps
// (tower.ts). Only the oldest monster, Old Mossbeard, can read it. He lives alone in the forest
// and will tell, but only after a party in the desert, so he comes along. Then by boat or plane
// to the island, where the volcano wakes up: dig up the chest at the X, carry it to whatever
// brought you there, and get away before the whole island blows up. Back home the gold is shared
// with the town, and one of three new babies becomes a pet. Nobody loses; if the child stops in
// the middle of the eruption, the island is calm again next time. Saved per kid.
import type { Quest } from '../ui/missionButton';
import * as THREE from 'three';
// @ts-ignore preview code is plain JS
import { makeMonster, poseMonster } from './v2/actors.js';
import type { Usable } from './interiors';
import type { Family } from './mission';
import type { LearnUi } from '../ui/learnUi';
import type { Learner } from '../learn/engine';
import type { Player } from '../actors/player';
import type { Lead } from './guide';
import type { Sparkles } from '../fx/sparkles';
import type { FollowCam } from '../engine/camera';
import type { Island } from './island';
import { heightAt, HERMIT, PARTY } from './terrain';
import { ISLE, TEMPLE } from './islandShape';
import { say, monsterVoice, stopVoice } from '../audio/voice';
import { Kit, signTex } from './kit';

/** 0 news · 1 the tower · 2 find the oldest monster · 3 party with him · 4 to the island · 5 find the treasure · 6 carry it back · 7 get away · 8 bring it home · 9 done */
export const STEP2 = { NEWS: 0, TOWER: 1, FOREST: 2, PARTY: 3, SAIL: 4, DIG: 5, CARRY: 6, ESCAPE: 7, HOME: 8, DONE: 9 };
export interface Mission2State { phase: number; hall: boolean }
/** Something that can bring the child to the island and take the chest home. */
export interface Ride2 { g: THREE.Object3D; name: string; reach: number; at: [number, number, number] }
export interface Mission2Tools {
  ui: LearnUi; sp: Sparkles; cam: FollowCam; player: Player; map: Lead; island: Island;
  learner(): Learner | null; onCoins(): void; groundAt(x: number, z: number): number | null;
  /** the first mission is over */
  ready(): boolean;
  ask(title: string, icon: string, note: string): Promise<boolean | null>;
  tv(lines: [string, string, string]): void;
  rides(): Ride2[];
  tower: THREE.Vector3; towerB: { x0: number; z0: number; x1: number; z1: number; H: number; door: number[]; nx: number; nz: number }; dock: THREE.Vector3; tvPos: THREE.Vector3;
  onPet3(i: number): void;
  startle(p: THREE.Vector3, r: number): void;
}
export const BABIES2: { name: string; blurb: string; color: string; face: string; spec: any }[] = [
  { name: 'Ember', blurb: 'Orange, warm and sparky', color: '#ff8a3c', face: '🔥', spec: { color: 0xff7a2a, shape: 'drop', eyes: 2, iris: 0x8a1c1c, top: 'spikes', tail: 'dino', teeth: 'one', pattern: 'belly', patColor: 0xffd23f, size: 0.62 } },
  { name: 'Coco', blurb: 'Brown, super fluffy', color: '#c08a5a', face: '🥥', spec: { color: 0x9a6a42, shape: 'round', eyes: 3, iris: 0x2f9e44, top: 'tuft', fur: true, tail: 'fluff', teeth: 'under', size: 0.62 } },
  { name: 'Bubbles', blurb: 'Pink, loves the sea', color: '#ff9ecb', face: '🫧', spec: { color: 0xff8fc7, shape: 'bean', eyes: 1, iris: 0x1c7ed6, top: 'fin', gloss: true, pattern: 'spots', patColor: 0xffffff, tail: 'fish', size: 0.62 } },
];
const OLD = 'Old Mossbeard', VOICE = { pitch: 0.35, rate: 0.82, who: 'oldman' };
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

export class Mission2 {
  st: Mission2State = { phase: 0, hall: false };
  busy = false;
  /** how the child is moving: 'foot', 'boat', 'plane', 'car', 'other' */
  how = 'foot';
  private group = new THREE.Group();
  get root() { return this.group; }
  private lastGoal = '';
  private old: any; private pos = new THREE.Vector3(); private yaw = 0; private walk = 0; private lineIn = 4; private talkT = 0;
  private chest: THREE.Group; private inRide: Ride2 | null = null;
  private t = 0; private danceT = 0; private partyT = 0; private wakeT = 0; private shout = 0; private onIsle = false;
  private uOld: Usable = { p: new THREE.Vector3(), reach: 3.4, verb: () => 'Talk', name: OLD, use: () => { void this.talk(); } };
  private uTv: Usable; private uX: Usable = { p: new THREE.Vector3(), reach: 3.6, verb: () => 'Dig up the treasure', use: () => { void this.dig(); } };
  private uLoad: Usable = { p: new THREE.Vector3(), reach: 16, verb: () => 'Load the treasure', use: () => {} };

  constructor(scene: THREE.Scene, private k: Mission2Tools) {
    scene.add(this.group); this.group.name = 'mission2';
    this.uTv = { p: k.tvPos.clone().add(new THREE.Vector3(0, 2.6, 0)), reach: 4.5, verb: () => 'Watch the news', name: 'Town TV', use: () => { void this.news(); } };
    // ---------- the oldest monster: moss, a very long beard, a stick ----------
    this.old = makeMonster({ color: 0x5f7d48, shape: 'pear', eyes: 2, iris: 0x8a6a2a, top: 'horns', hornSize: 1.3, teeth: 'one', fur: true, brows: true, tail: 'dino', size: 1.15 });
    { const q = new Kit(); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.19; for (let s = 0; s < 4; s++) q.ball(0.23 - s * 0.035, (i + s) % 3 ? 0xaebb98 : 0x8fa56c, Math.sin(a) * 0.98, 0.62 - s * 0.19 - Math.cos(a) * 0.12, Math.cos(a) * 0.98 + 0.06 - s * 0.03); }
      for (let i = 0; i < 8; i++) q.ball(0.13, i % 2 ? 0x5f9e42 : 0x79b356, Math.sin(i * 2.4) * 0.6, 1.92 + Math.cos(i) * 0.08, Math.cos(i * 2.4) * 0.5);
      q.cyl(0.05, 0.07, 2.1, 0x7a5236, 1.25, 0.95, 0.35).ball(0.14, 0x7a5236, 1.25, 2.05, 0.35).cone(0.18, 0.2, 0xff5470, 0.3, 2.15, 0.1).cyl(0.05, 0.06, 0.16, 0xffffff, 0.3, 2.02, 0.1); const m = q.mesh(this.old.g, { roughness: 0.95 }); m.userData.noCollide = true; }
    this.old.g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); this.group.add(this.old.g);
    // ---------- his house: a hollow tree stump with a crooked chimney, all alone ----------
    { const h = new THREE.Group(), x = HERMIT.x, z = HERMIT.z - 4; h.position.set(x, heightAt(x, z), z); this.group.add(h); const q = new Kit();
      q.cyl(2.7, 3.5, 4.2, 0x7a5a3c, 0, 2.0, 0, {}, 14).cone(4.0, 2.6, 0x4f8a3c, 0, 5.2, 0, {}, 14).cone(2.6, 1.9, 0x68a84c, 0.2, 6.3, 0, {}, 12).cyl(0.3, 0.36, 2.2, 0x8f8798, 1.7, 6.3, -0.6, { rz: -0.22 });
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3; q.add(new THREE.ConeGeometry(0.8, 2.6, 6), 0x6b4c30, Math.cos(a) * 3.5, 0.4, Math.sin(a) * 3.5, { rz: Math.cos(a) * 1.1, rx: -Math.sin(a) * 1.1 }); }
      for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 0.8 + (i % 5) * 0.8; q.ball(0.4, i % 2 ? 0x5f9e42 : 0x79b356, Math.cos(a) * (3.3 - y * 0.18), y, Math.sin(a) * (3.3 - y * 0.18), { sy: 0.6 }); }
      q.box(1.5, 2.3, 0.3, 0x4a2f1c, 0, 1.15, 3.15).ball(0.75, 0x4a2f1c, 0, 2.3, 3.0, { sz: 0.35 }).ball(0.1, 0xffc928, 0.5, 1.2, 3.35).cyl(0.5, 0.5, 0.2, 0xffe08a, -1.75, 2.4, 2.5, { rx: Math.PI / 2, rz: 0.6 }).cyl(0.5, 0.5, 0.2, 0xffe08a, 1.75, 2.4, 2.5, { rx: Math.PI / 2, rz: -0.6 });
      for (const [mx, mz, s, c] of [[-4.4, 2.4, 1, 0xff5470], [4.6, 3.2, 1.3, 0xffb347], [5.4, 1.6, 0.8, 0xff5470], [-5.2, 0.6, 1.5, 0xb388ff]] as const) q.cyl(0.18 * s, 0.24 * s, 1.0 * s, 0xf4ead2, mx, 0.5 * s, mz).ball(0.65 * s, c, mx, 1.0 * s, mz, { sy: 0.6 });
      q.cyl(0.8, 0.9, 0.6, 0x7a5a3c, 2.4, 0.3, 6.2).cyl(0.1, 0.1, 0.24, 0xffffff, 2.4, 0.72, 6.2); q.mesh(h, { roughness: 0.9 }); this.hut = h; }
    // ---------- MONSTER TOWER from the street: gold crown and flag on the roof, a grand front door ----------
    { const b = k.towerB, q = new Kit(), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, H = b.H, g = new THREE.Group(); this.group.add(g); g.userData.noCollide = true;
      q.cyl(6.5, 7.5, 4, 0xffc928, cx, H + 2, cz, {}, 10); for (let i = 0; i < 10; i++) { const a = i * 0.628; q.cone(1.3, 4.4, 0xffc928, cx + Math.cos(a) * 6.2, H + 6, cz + Math.sin(a) * 6.2, {}, 6).ball(0.7, [0xff5470, 0x36c5d8, 0x7bd389][i % 3], cx + Math.cos(a) * 6.2, H + 8.4, cz + Math.sin(a) * 6.2); }
      q.ball(5.6, 0x7a4fd0, cx, H + 4, cz, { sy: 0.9 }).cyl(0.16, 0.2, 14, 0xffffff, cx, H + 15, cz).box(5.2, 3, 0.1, 0xff5ca8, cx + 2.7, H + 20, cz).ball(0.9, 0xffffff, cx + 2.7, H + 20, cz, { sz: 0.1 }).ball(0.42, 0x14141f, cx + 2.7, H + 20, cz, { sz: 0.26 });
      const ry = Math.atan2(b.nx, b.nz); q.origin(b.door[0], 0, b.door[1], ry); for (const s of [-1, 1]) q.cyl(0.32, 0.4, 4.4, 0xffc928, s * 2.1, 2.2, 1.3).ball(0.5, 0xffffff, s * 2.1, 4.7, 1.3).cyl(0.7, 0.5, 0.7, 0x8a5a2b, s * 3.4, 0.35, 1.2).ball(0.8, 0x3a9e48, s * 3.4, 1.2, 1.2); q.box(5.4, 0.35, 1.9, 0x7a4fd0, 0, 4.3, 0.8); q.mesh(g, { roughness: 0.45 });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.1), new THREE.MeshStandardMaterial({ map: signTex('MONSTER TOWER', '#7a4fd0', '#ffd23f'), roughness: 0.6 })); s.position.set(b.door[0] + b.nx * 1.8, 5.05, b.door[1] + b.nz * 1.8); s.rotation.y = ry; g.add(s); }
    // ---------- the treasure ----------
    { const g = new THREE.Group(), q = new Kit(); q.box(1.5, 0.75, 0.95, 0x9a5a2a, 0, 0.38, 0).cyl(0.48, 0.48, 1.5, 0xa9652f, 0, 0.76, 0, { rz: Math.PI / 2 }, 16); for (const s of [-0.55, 0, 0.55]) q.box(0.13, 0.8, 1.0, 0xffc928, s, 0.39, 0).cyl(0.5, 0.5, 0.13, 0xffc928, s, 0.76, 0, { rz: Math.PI / 2 }, 16); q.box(0.3, 0.34, 0.1, 0xfff0a0, 0, 0.75, 0.52); for (let i = 0; i < 14; i++) q.cyl(0.13, 0.13, 0.05, 0xffd23f, Math.sin(i * 2.4) * 0.6, 1.2 + (i % 3) * 0.06, Math.cos(i * 2.4) * 0.3, { rx: i, rz: i * 0.7 }); q.mesh(g, { metalness: 0.25, roughness: 0.4 }); g.visible = false; this.group.add(g); this.chest = g; }
  }
  private hut: THREE.Group;
  /** the chest is in the child's arms */
  get carrying() { return this.how === 'foot' && this.on && (this.st.phase === STEP2.CARRY || (this.st.phase === STEP2.HOME && !this.busy)); }
  get partying() { return this.partyT > 0; }
  /** he walks (or rides) with the child */
  get together() { return this.on && this.st.phase === STEP2.PARTY; }
  private get on() { return this.k.ready() && !!this.k.learner(); }

  // ---------- saving ----------
  load() {
    const L = this.k.learner(); this.st = { phase: 0, hall: false, ...(L?.p.mission2 ?? {}) };
    if (this.st.phase > STEP2.SAIL && this.st.phase < STEP2.HOME) this.st.phase = STEP2.SAIL; // the volcano sleeps again until the child comes back
    this.busy = false; this.inRide = null; this.danceT = this.partyT = this.wakeT = 0; this.k.island.setGone(this.st.phase >= STEP2.HOME); this.k.island.slab.position.set(0, 0, 0);
    this.place(); this.objective(true); this.screen();
  }
  private save() { const L = this.k.learner(); if (!L) return; L.p.mission2 = { ...this.st }; L.save(); this.tell(); }
  // ---------- one story for the whole family (see mission.ts) ----------
  family: Family<number> | null = null; private lookT = 0; private boomT = 0;
  private tell() { const F = this.family, o = F?.get() ?? -1; if (F && (this.st.phase > o || o > STEP2.SAIL && o < STEP2.HOME && !F.who() && this.st.phase !== o)) F.put(this.st.phase); }
  /** what the friend did counts here, too; on the island only for a child who is there */
  private pull(isle: number) {
    const F = this.family, o = F?.get(); if (!F || o == null || this.busy || this.st.phase >= STEP2.HOME) { this.tell(); return; } let p = Math.min(o, STEP2.HOME); if (p > STEP2.SAIL && p < STEP2.HOME && !(F.who() && isle < ISLE.reach)) p = STEP2.SAIL;
    const was = this.st.phase, I = this.k.island; if (p <= was) { this.tell(); return; } const who = F.who();
    if (p >= STEP2.DIG && p < STEP2.HOME && I.heat <= 0) I.heat = 0.05; if (p >= STEP2.CARRY && p < STEP2.HOME && was < STEP2.CARRY) this.slabT = 0.001; if (p === STEP2.HOME && I.boom == null) { if (isle < 700) I.explode(); else I.setGone(true); } this.inRide = null; this.danceT = 0;
    this.st.phase = p; if (p <= STEP2.SAIL || p === STEP2.HOME) this.save(); this.place(); this.objective(true); this.screen(); if (who) this.k.ui.toast(p === STEP2.CARRY ? `💰 ${who} has the treasure! RUN to your boat or plane!` : p === STEP2.ESCAPE ? `💨 ${who} has the treasure on board! Get in and GO!` : `🙌 ${who} did it!`, 3.4);
  }
  private go(p: number) { this.st.phase = p; this.save(); this.objective(true); this.screen(); }
  private screen() { if (!this.on) return; const p = this.st.phase; this.k.tv(p === 0 ? ['TREASURE NEWS', '🏝️💰', 'A secret island?'] : p < STEP2.HOME ? ['LIVE', '🗺️🧒', 'The hero is on the hunt!'] : p < STEP2.DONE ? ['WOW', '🌋💥', 'The island went BOOM!'] : ['MONSTER TV', '💰🎉', 'Thank you, hero!']); }
  private place() { const p = this.st.phase; if (p === STEP2.PARTY) { this.pos.copy(this.k.player.position).add(new THREE.Vector3(1.5, 0, 1.5)); return; } const at = p > STEP2.PARTY ? [PARTY.x + 9, PARTY.z + 13] : [HERMIT.x + 1.5, HERMIT.z + 2.6]; this.pos.set(at[0], heightAt(at[0], at[1]), at[1]); this.yaw = p > STEP2.PARTY ? Math.PI : 0; }

  // ---------- what to do next ----------
  private goal(): { text: string; at: THREE.Vector3; name: string; icon: string; idea: string; how: string } | null {
    const v = (x: number, z: number) => new THREE.Vector3(x, heightAt(x, z), z), away = this.how === 'boat' || this.how === 'plane';
    switch (this.st.phase) {
      case STEP2.NEWS: return { text: 'There is new news on the town TV', at: this.k.tvPos, name: 'Town TV', icon: '📺', idea: 'The TV is talking about a treasure! Let\'s watch!', how: 'Press N to hear it right here, or follow the arrows to the big TV.' };
      case STEP2.TOWER: return { text: 'Get the secret map from the top of Monster Tower', at: this.k.tower, name: 'Monster Tower', icon: '🏢', idea: 'The president hides the map at the top of the tallest building!', how: 'Follow the arrows to Monster Tower and go in. Jump over the lasers and watch out for the traps!' };
      case STEP2.FOREST: return { text: `Find ${OLD}, the oldest monster, in the forest`, at: v(HERMIT.x + 1.5, HERMIT.z + 5), name: OLD, icon: '🧓', idea: 'Only the oldest monster can read the map. He lives all alone in the forest.', how: 'Take the sky train to the Jungle, or drive, and follow the arrows.' };
      case STEP2.PARTY: return { text: `Take ${OLD} to the party in the desert and dance`, at: v(PARTY.x, PARTY.z + 16), name: 'Desert party', icon: '🕺', idea: `${OLD} wants to dance! Let's take him to the desert party!`, how: 'He comes along by himself. Go to the dance floor and press E to dance with him.' };
      case STEP2.SAIL: return away ? { text: 'Go to the secret island', at: v(ISLE.x, ISLE.z - 130), name: 'Secret island', icon: '🏝️', idea: 'There it is! The secret island!', how: 'Stop at the beach and get out.' } : { text: 'Get a boat at the dock or a plane at the airport, and go to the island', at: this.k.dock, name: 'Boat to the island', icon: '⛵', idea: 'We need a boat or a plane to get to the secret island!', how: 'Go to the dock at the beach and press E by the boat. Then follow the arrows over the sea.' };
      case STEP2.DIG: return { text: 'Quick! Find the X in the old temple', at: v(TEMPLE.x, TEMPLE.z), name: 'X marks the spot', icon: '❌', idea: 'The volcano is waking up! Quick, find the X!', how: 'Follow the arrows to the old temple, stand by the X and press E.' };
      case STEP2.CARRY: { const r = this.nearRide(1e9); return { text: 'Carry the treasure to your boat or plane', at: r ? r.g.position : v(ISLE.x, ISLE.z - 150), name: 'Load the treasure', icon: '💰', idea: 'Run! Take the treasure to your boat or plane!', how: 'Follow the arrows and press E to load it.' }; }
      case STEP2.ESCAPE: return { text: 'Get away from the island!', at: this.k.dock, name: 'Get away', icon: '💨', idea: 'The island is going to blow up! Go, go, go!', how: 'Get in and go as fast as you can!' };
      case STEP2.HOME: return { text: 'Bring the treasure home to the plaza', at: new THREE.Vector3(0, 0, 9), name: 'Share the treasure', icon: '🎁', idea: 'We did it! Let\'s take the gold home to the town!', how: 'Follow the arrows back to the fountain.' };
    } return null;
  }
  private objective(force = false) {
    const g = this.on ? this.goal() : null;
    if (g && (force || g.name !== this.lastGoal)) this.k.map.go({ name: g.name, icon: g.icon, p: g.at }); if (g) this.lastGoal = g.name;
  }
  /** lead the way again (a little adventure was in between) */ remind() { this.objective(true); }
  /** for the mission button: the news right here, or what to do now */
  quest(): Quest | null { const g = this.on && !this.busy ? this.goal() : null; return !g ? null : this.st.phase === STEP2.NEWS ? { icon: g.icon, text: g.text, waits: true, go: () => { void this.news(); } } : { icon: g.icon, text: g.text, go: () => this.remind(), later: () => this.k.map.clear() }; }
  idea(): { text: string; how: string; at: (() => THREE.Vector3) | null } | null { const g = this.on ? this.goal() : null; return g ? { text: g.idea, how: g.how, at: () => g.at } : null; }
  private nearRide(max: number): Ride2 | null { const p = this.k.player.position; let b: Ride2 | null = null, bd = max; for (const r of this.k.rides()) { const d = Math.hypot(r.g.position.x - p.x, r.g.position.z - p.z); if (d < bd && (max > 1e6 || d < r.reach)) { bd = d; b = r; } } return b; }

  // ---------- the action button ----------
  best(p: THREE.Vector3): { u: Usable; d: number; first?: boolean } | null {
    if (this.busy || !this.k.learner()) return null; const ph = this.st.phase, f = (q: THREE.Vector3) => Math.hypot(q.x - p.x, q.z - p.z);
    if (this.on) {
      if (ph === STEP2.NEWS && f(this.k.tvPos) < 4.5) return { u: this.uTv, d: f(this.k.tvPos) - 1, first: true };
      if (ph === STEP2.DIG) { const d = Math.hypot(TEMPLE.x - p.x, TEMPLE.z - p.z); if (d < 3.6) { this.uX.p.set(TEMPLE.x, p.y + 2, TEMPLE.z); return { u: this.uX, d: -1, first: true }; } }
      if (ph === STEP2.CARRY) { const r = this.nearRide(60); if (r) { this.uLoad.p.copy(r.g.position).add(new THREE.Vector3(0, 3.4, 0)); this.uLoad.name = r.name; this.uLoad.use = () => this.loadUp(r); return { u: this.uLoad, d: -5, first: true }; } }
      if (ph === STEP2.PARTY && this.danceT <= 0) { if (Math.hypot(PARTY.x - p.x, PARTY.z - p.z) > 34 || f(this.pos) > 6) return null; this.uOld.verb = () => 'Dance'; this.uOld.p.copy(this.pos).setY(this.pos.y + 3.3); return { u: this.uOld, d: -1, first: true }; }
    }
    if (ph === STEP2.PARTY) return null;
    const d = f(this.pos) - 0.8; if (d > 3.4 || Math.abs(p.y - this.pos.y) > 3) return null; this.uOld.verb = () => 'Talk'; this.uOld.p.copy(this.pos).setY(this.pos.y + 3.3); return { u: this.uOld, d, first: this.on && ph === STEP2.FOREST };
  }
  private speak(text: string, secs = 4) { say(text, VOICE); this.k.ui.toast(text, secs); this.talkT = secs; }
  private card(pic: string, title: string, text: string, opts: string[], spoken?: string) { return this.k.ui.story(pic, `<p style="font-size:30px;font-weight:700;margin:4px 0">${title}</p><p style="font-size:22px;margin:4px 0">${text}</p>`, opts.map((t) => ({ text: t })), spoken ?? `${title} ${text}`); }

  // ---------- the steps ----------
  private async news() {
    this.busy = true; await this.card('📺', 'A secret treasure!', 'There is an island nobody has seen for a hundred years, full of gold! The only map is hidden by the president of Monster World, in the office at the top of Monster Tower. And the tower is full of traps!', ['I\'ll get that map! 🗺️']);
    stopVoice(); this.busy = false; this.go(STEP2.TOWER); this.k.ui.toast('🏢 Follow the arrows to Monster Tower!', 4);
  }
  crossed() { if (!this.st.hall) { this.st.hall = true; this.save(); } }
  /** In the office (tower.ts): the map is found and the president wakes up. */
  async foundMap(boss: any) {
    this.busy = true; const v = monsterVoice(boss.seed, boss.size);
    const i = await this.k.ui.story('😴', '<p style="font-size:28px;font-weight:700">"Huh? Wha? Who has my secret map?"</p>', [{ text: '🙏 Sorry! May I borrow it?' }, { text: '🍕 Look! A flying pizza!' }, { text: '🤗 Tickle his tummy' }], 'Huh? Wha? Who has my secret map?');
    say(['So polite! Yes, you may.', 'Pizza? Where? Where? Oh, fine, take the map.', 'Hee hee hee! Stop! Okay, okay, take it!'][i], v); await wait(2.6);
    await this.card('🗺️', 'The map is in old monster writing!', `Nobody can read it any more. Only ${OLD}, the oldest monster in the world. He lives all alone in the forest. Go and find him!`, ['To the forest! 🌲']);
    this.busy = false; this.go(STEP2.FOREST);
  }
  private async talk() {
    if (this.busy) return; const ph = this.st.phase;
    if (this.on && ph === STEP2.PARTY) { this.dance(); return; }
    if (!this.on || ph < STEP2.FOREST) { this.speak(pick(['Eh? Is somebody there? Speak up!', 'I am nine hundred years old. Or was it nine thousand?', 'I like it quiet. But a visitor is nice too.'])); return; }
    if (ph > STEP2.PARTY) { this.speak(pick(['Boogie woogie! I am never going home!', 'My beard is dancing all by itself!', 'Thank you for the best day in a hundred years.'])); return; }
    this.busy = true;
    const i = await this.card('🧓', '"Eh? A visitor? After a hundred years?"', 'He looks at you with big, sleepy eyes.', ['🗺️ Can you read this map?', '👋 Hello! Are you lonely?']);
    if (i === 1) { this.speak('Lonely? Well, yes. A little bit. Thank you for asking.', 3.5); await wait(3.6); }
    const j = await this.card('🧓', '"Ah, the secret island! I know it well."', '"But I will only tell you after a party. I have not danced for a hundred years! They say there is a party in the desert that never stops."', ['🕺 Let\'s go and dance!', '🦴 Can you still dance?']);
    if (j === 1) { this.speak('Can I dance? CAN I DANCE? Just you wait!', 3); await wait(3); }
    this.busy = false; this.pos.copy(this.pos); this.go(STEP2.PARTY); this.speak('Wait for me! My knees are a bit creaky.', 3.5);
  }
  private dance() { this.danceT = 12; this.speak('Hold my stick! Here I go!', 3); this.k.sp.burst(this.pos.clone().setY(this.pos.y + 2), 60, undefined, 5, 0.14, -2); }
  private async tale() {
    this.busy = true; this.k.player.act = null;
    await this.card('🏝️', '"Phew! What a party! Now, the island."', '"It is far out in the sea. You can only get there by boat or by plane. Look for the big X in the old temple. But be quick! The mountain there is very, very grumpy."', ['Thank you, Mossbeard! 💚']);
    this.speak('Go! I will stay and dance some more!', 3.5); this.busy = false; const p = this.pos.clone(); this.go(STEP2.SAIL); this.pos.copy(p);
  }
  private async dig() {
    if (this.busy) return; this.busy = true; let note = 'One right answer lifts the stone!';
    try { for (;;) { const r = await this.k.ask('The stone lid', '❌', note); if (r === null) return; if (r) break; note = 'Quick, another one!'; } } finally { this.busy = false; }
    const at = new THREE.Vector3(TEMPLE.x, heightAt(TEMPLE.x, TEMPLE.z) + 1.5, TEMPLE.z); this.k.sp.burst(at, 120, [0xffd23f, 0xfff3b0, 0xffffff], 8, 0.18, -5); this.k.cam.kick(0.2, 1); this.slabT = 0.001;
    this.k.ui.toast('💰 The treasure! Now RUN to your boat or plane!', 4); say('You found the treasure! Now run! Back to your boat or plane!', monsterVoice(71, 0.5)); this.st.phase = STEP2.CARRY; this.tell(); this.objective(true);
  }
  private slabT = 0;
  private loadUp(r: Ride2) { this.inRide = r; this.st.phase = STEP2.ESCAPE; this.boomT = 0; this.tell(); this.objective(true); this.k.sp.burst(r.g.position.clone().add(new THREE.Vector3(0, 2, 0)), 50, [0xffd23f, 0xffffff], 4, 0.13, -3); this.k.ui.toast('Treasure on board! Get in and GO!', 3.5); say('Treasure on board! Get in and go, go, go!', monsterVoice(71, 0.5)); }
  private async share() {
    this.busy = true; const L = this.k.learner(), at = this.k.player.position.clone(), sp = this.k.sp; this.k.player.act = { emo: 'laugh', cheer: 1 };
    this.chest.visible = true; this.chest.position.set(at.x + Math.sin(this.k.player.facing) * 1.8, this.k.groundAt(at.x, at.z) ?? 0, at.z + Math.cos(this.k.player.facing) * 1.8);
    this.partyT = 26; say('You are back! The hero is back! Hooray!', monsterVoice(7, 1)); this.k.ui.toast('🎉 The whole town is cheering for you!', 3); await wait(2.6);
    const i = await this.card('💰', 'So much gold! What will you do?', 'All the town monsters are looking at you with big eyes.', ['🤝 Share it with everyone', '🎂 A giant cake for the whole town', '🎠 New toys for all the baby monsters']);
    for (let n = 0; n < 5; n++) sp.burst(this.chest.position.clone().add(new THREE.Vector3(0, 1.5 + n, 0)), 60, [0xffd23f, 0xffe98a, 0xffc928], 9, 0.2, -7);
    say(['You shared it with all of us! You are the best!', 'Cake! Cake for everybody! Yum!', 'Toys! Wheee! Thank you!'][i], monsterVoice(33, 0.8)); if (L) { L.addCoins(40); this.k.onCoins(); } this.k.ui.toast('The town is so happy! 🪙 +40 for you', 3.5); await wait(3.6);
    const b = await this.k.ui.story('🐣', '<p style="font-size:30px;font-weight:700">The town has a present for you!</p><p style="font-size:22px">Three babies came back from the island. One of them wants to live with you. Who will it be?</p>', BABIES2.map((q) => ({ text: `${q.name}<small style="display:block;font-size:15px;opacity:.8">${q.blurb}</small>`, face: q.face, color: q.color })), 'The town has a present for you! Three babies came back from the island. One of them wants to live with you. Who will it be?');
    if (L) { L.p.pet3 = { name: BABIES2[b].name, i: b }; L.save(); } this.k.onPet3(b); this.k.ui.toast(`💖 ${BABIES2[b].name} is your new pet!`, 3.5); await wait(2.4);
    this.k.player.act = null; await this.card('🏆', 'Mission complete!', 'You found the secret treasure, got away from the volcano, and made the whole town happy!', ['Woo hoo! 🎉']); this.chest.visible = false; this.busy = false; this.go(STEP2.DONE); this.partyT = Math.max(this.partyT, 8);
  }

  // ---------- every frame ----------
  update(dt: number, busyUi: boolean) {
    this.t += dt; const P = this.k.player, kid = P.position, ph = this.st.phase, I = this.k.island, isle = Math.hypot(kid.x - ISLE.x, kid.z - ISLE.z);
    this.hut.visible = Math.hypot(kid.x - HERMIT.x, kid.z - HERMIT.z) < 320; if (this.hut.visible && Math.random() < dt * 0.7 && !busyUi) this.k.sp.burst(this.hut.position.clone().add(new THREE.Vector3(2, 7.6, -0.6)), 1, [0xffffff, 0xd8e4ea], 0.4, 0.3, 0.8);
    this.oldie(dt, kid); this.gold(dt, kid);
    if (this.partyT > 0) { this.partyT -= dt; if (Math.random() < dt * 2.4) this.k.sp.firework(new THREE.Vector3((Math.random() - 0.5) * 34, 11 + Math.random() * 9, (Math.random() - 0.5) * 34)); }
    if (this.slabT > 0 && this.slabT < 1) { this.slabT = Math.min(1, this.slabT + dt * 1.3); I.slab.position.set(this.slabT * 5.5, Math.sin(this.slabT * Math.PI) * 1.6, 0); }
    if (!this.on || busyUi || this.busy) return; if ((this.lookT -= dt) <= 0) { this.lookT = 0.5; this.pull(isle); }
    // the island: the volcano wakes a few moments after the child steps ashore
    if (ph === STEP2.SAIL && isle < ISLE.reach - 40 && this.how === 'foot' && !P.swimming) { this.wakeT += dt; if (this.wakeT > 3) { this.wakeT = 0; this.slabT = 0; I.heat = 0.05; this.k.cam.kick(0.25, 1.6); this.st.phase = STEP2.DIG; this.tell(); this.objective(true); this.k.ui.toast('🌋 The volcano is waking up! Find the X, quick!', 4); say('Uh oh! The volcano is waking up! Quick, find the X in the old temple!', monsterVoice(71, 0.5)); } }
    if (ph >= STEP2.DIG && ph <= STEP2.ESCAPE) {
      if (I.heat <= 0 && I.boom == null) I.heat = 0.05;
      this.shout -= dt; if (this.shout <= 0) { this.shout = 11; if (isle < ISLE.reach) say(pick(ph === STEP2.DIG ? ['Rumble rumble! Hurry!', 'The ground is shaking!'] : ['Run, run, run!', 'It is going to blow!', 'Hold on tight to that gold!']), monsterVoice(71, 0.5)); }
      if (ph !== STEP2.ESCAPE && isle > ISLE.reach + 70 && this.onIsle) { this.k.ui.toast('The treasure is still on the island! Go back!', 3.5); }
      this.onIsle = isle < ISLE.reach + 70;
      if (ph === STEP2.ESCAPE && isle > ISLE.reach + 45 && I.boom == null && !this.waits(dt)) { I.explode(); this.k.ui.toast('💥 KA-BOOM! There goes the island!', 4); }
    }
    if (ph === STEP2.HOME && this.how === 'foot' && Math.hypot(kid.x, kid.z) < 22) { void this.share(); return; }
    this.objective();
  }
  /** the friend is still on the island: the volcano waits, but not for ever */
  private waits(dt: number) { const l = this.family?.at() ?? []; if (this.boomT > 45 || !l.some((q) => Math.hypot(q.x - ISLE.x, q.z - ISLE.z) < ISLE.reach + 30)) return false; if (this.boomT === 0) this.k.ui.toast(`⏳ Wait for ${this.family!.who() ?? 'your friend'}!`, 3); this.boomT += dt; return true; }
  /** The island is gone: the treasure is safe. */
  islandGone() { if (this.st.phase !== STEP2.ESCAPE) return; this.inRide = null; this.go(STEP2.HOME); say('We made it! We are rich! Let us take the gold home!', monsterVoice(71, 0.5)); this.k.ui.toast('🎉 You made it! Take the gold home!', 4); }

  private oldie(dt: number, kid: THREE.Vector3) {
    const m = this.old, P = this.k.player, g = m.g as THREE.Group, d = Math.hypot(this.pos.x - kid.x, this.pos.z - kid.z); let emo = 'happy', step = 0, hop = 0, cheer = 0; this.talkT -= dt;
    if (this.together) {
      const seat = this.how === 'car' || this.how === 'boat', f = P.mesh.rotation.y;
      if (this.how !== 'foot' && !seat) { g.visible = false; this.pos.copy(kid); this.pos.x += 1; return; }
      if (seat) { this.pos.copy(P.mesh.position).add(new THREE.Vector3(Math.cos(f) * -0.95, 0.05, -Math.sin(f) * -0.95)); this.yaw = f; emo = 'laugh'; cheer = 0.6; }
      else if (this.danceT <= 0) {
        const tx = kid.x - Math.sin(P.facing - 0.7) * 2.6, tz = kid.z - Math.cos(P.facing - 0.7) * 2.6, dx = tx - this.pos.x, dz = tz - this.pos.z, l = Math.hypot(dx, dz);
        if (l > 26) this.pos.set(tx, kid.y, tz); else if (l > 0.6) { const v = Math.min(l * 2.2, 11) * dt; this.pos.x += (dx / l) * v; this.pos.z += (dz / l) * v; this.yaw += Math.atan2(Math.sin(Math.atan2(dx, dz) - this.yaw), Math.cos(Math.atan2(dx, dz) - this.yaw)) * Math.min(1, dt * 8); this.walk += v * 2.6; step = this.walk; hop = Math.abs(Math.sin(this.walk)) * 0.14; }
        else this.yaw += Math.atan2(Math.sin(Math.atan2(kid.x - this.pos.x, kid.z - this.pos.z) - this.yaw), Math.cos(Math.atan2(kid.x - this.pos.x, kid.z - this.pos.z) - this.yaw)) * Math.min(1, dt * 4);
        const y = Math.max(this.k.groundAt(this.pos.x, this.pos.z) ?? -1e9, heightAt(this.pos.x, this.pos.z)), want = Math.abs(kid.y - y) > 3.5 ? kid.y : y; this.pos.y += (want - this.pos.y) * Math.min(1, dt * 12);
        this.lineIn -= dt; if (this.lineIn <= 0 && !this.busy) { this.lineIn = 24; this.speak(pick(['Ooh! What is that? A car? We used to ride snails.', 'Is it far? My beard is getting tired.', 'When I was small, the moon was a baby.', 'I packed one sock. That is enough.', 'Hum dee dum. Party, party, party!']), 3.5); }
      } else {
        this.danceT -= dt; const b = this.t * 7.6; this.yaw += dt * 5; hop = Math.abs(Math.sin(b)) * 0.55; cheer = 1; emo = 'laugh';
        if (!P.script) P.act = { emo: 'laugh', cheer: 1, hop: Math.abs(Math.sin(b + 0.4)) * 0.45, spin: Math.floor(this.t / 2) % 2 ? this.t * 6 : 0 };
        if (Math.random() < dt * 5) this.k.sp.burst(this.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 2, (Math.random() - 0.5) * 6)), 12, undefined, 3, 0.14, -2); if (Math.random() < dt * 0.8) this.k.sp.firework(this.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 16, 11, (Math.random() - 0.5) * 16)));
        if (this.danceT <= 0) void this.tale();
      }
    } else {
      if (d > 150) { g.visible = false; return; }
      if (this.st.phase > STEP2.PARTY) { hop = Math.abs(Math.sin(this.t * 5)) * 0.3; cheer = 0.8; emo = 'laugh'; this.yaw += dt * 1.2; } else if (d < 9) this.yaw = Math.atan2(kid.x - this.pos.x, kid.z - this.pos.z);
    }
    g.scale.setScalar(m.size * (this.together && this.how !== 'foot' ? 0.5 : 0.85)); g.visible = true; g.position.copy(this.pos); g.rotation.set(0, this.yaw, 0); const near = d < 14 && this.danceT <= 0;
    poseMonster(m, this.t, { emo, hop, step, cheer, talk: this.talkT > 0 ? Math.abs(Math.sin(this.t * 11)) * 0.7 : 0, tilt: step ? 0 : Math.sin(this.t * 0.9) * 0.05, eyesClosed: !this.together && d > 9 && this.st.phase <= STEP2.FOREST ? 1 : 0, waveR: near && this.st.phase === STEP2.FOREST ? Math.max(0, Math.sin(this.t * 4)) * 0.7 : 0, lookAt: near ? [kid.x, kid.y + 1.2, kid.z] : undefined });
  }
  private v = new THREE.Vector3();
  private gold(dt: number, kid: THREE.Vector3) {
    const c = this.chest, P = this.k.player; if (this.busy && this.st.phase === STEP2.HOME) return;
    if (this.carrying) { P.handPoint(this.v); c.visible = true; c.position.copy(this.v).add(new THREE.Vector3(Math.sin(P.facing) * 0.25, -0.35, Math.cos(P.facing) * 0.25)); c.rotation.set(0, P.facing, 0); c.scale.setScalar(0.72); if (Math.random() < dt * 5) this.k.sp.burst(c.position.clone().add(new THREE.Vector3(0, 0.9, 0)), 1, [0xffd23f, 0xffffff], 1, 0.09, -1); }
    else if (this.inRide && this.st.phase === STEP2.ESCAPE) { const r = this.inRide; r.g.updateMatrixWorld(); c.visible = true; c.position.set(...r.at).applyMatrix4(r.g.matrixWorld); r.g.getWorldQuaternion(c.quaternion); c.scale.setScalar(1); }
    else c.visible = false; void kid;
  }
}
