// The other players, as this browser shows them. Each friend tells rarely what they wear, which room they are in and
// what they ride (`Look`), and many times a second how they stand (pose.ts). Nothing here thinks for a friend: it
// only puts the picture together.
import * as THREE from 'three';
import { dressKid, undress } from '../actors/look';
import { Pet } from '../actors/pet';
import type { PetStage } from '../learn/engine';
import type { Player, RideKind } from '../actors/player';
import { wearRide } from '../world/rides';
import type { Culler } from '../engine/cull';
import { FLAG, Track, apply, pack, unpack } from './pose';
import type { Friend, Team } from './team';
// @ts-ignore preview code is plain JS
import { poseKid } from '../world/v2/actors.js';

/** something of the world that a friend can sit in or on */
export interface Thing {
  g: THREE.Object3D;
  /** a friend took it (its own life rests), or let it go where it is now */ hold: (on: boolean) => void;
  /** while it is with the friend: wheels, wings, legs */ live?: (dt: number, speed: number, air: boolean) => void;
  /** made just for this friend: it goes when they get off */ own?: boolean;
}
export interface Look { n: number; room: string; wear: Record<string, unknown>; pet: { name: string; stage: PetStage; hat?: string } | null; ride: { on: RideKind | null; color: number; jet: boolean }; /** what they sit in, and how to make one like it when it is their own */ thing: string | null; make?: unknown; /** where they are told from: 'train', or 'with:<name>' = beside that player in or on their thing */ on?: string | null }
export interface Mine extends Omit<Look, 'n' | 'on'> { on: { key: string; g: THREE.Object3D } | null; kid: any; g: THREE.Object3D | null; shown: boolean; busy: boolean; fire: boolean; /** no pet beside the child now */ away: boolean }
export interface FriendsTools {
  scene: THREE.Scene; culler: Culler;
  /** what this child is doing right now */ mine: () => Mine | null;
  /** the scene of the room this child is in, and its name; the city is '' */ here: () => { scene: THREE.Object3D; room: string };
  thing: (key: string, make: unknown) => Thing | null;
  /** what a friend's place is told from (`Look.on`), as it stands in this browser */ base: (key: string) => THREE.Object3D | null;
  eye: () => THREE.Vector3;
  ground: (x: number, y: number, z: number) => number;
  /** the ground a big pet can stand on */ spot: (x: number, z: number) => number | null;
}

export class Mate {
  look: Look | null = null; kid: any = null; pet: Pet | null = null; thing: Thing | null = null; thingKey: string | null = null;
  readonly track = new Track(); readonly pos = new THREE.Vector3(); facing = 0; speed = 0; /** seen in the last picture */ here = false; busy = false; away = false; /** when to ask for the looks again, 0 = nothing is missing */ lost = 0;
  /** they waved: seconds left */ hi = 0; readonly vel = new THREE.Vector3(); private ground = 0;
  private t = Math.random() * 9; private worn: ReturnType<typeof wearRide> | null = null; private bubble: THREE.Sprite; private was = new THREE.Vector3(); private air = 0; private saddle = 0;
  /** what a pet has to know about its child */ private stub: Player;
  /** a game puts this friend somewhere itself (the seat of a car that both browsers work out): called last in every update, null again afterwards */ place: ((m: Mate) => void) | null = null;
  constructor(readonly f: Friend, private k: FriendsTools) {
    this.bubble = new THREE.Sprite(bubbleM('think')); this.bubble.scale.setScalar(0.95); this.bubble.visible = false; this.bubble.userData.noCollide = true;
    const me = this; this.stub = { get position() { return me.pos; }, get facing() { return me.facing; }, get mesh() { return me.kid.g; }, get kid() { return me.kid; }, orient: null, seat: null, get grounded() { return me.air < 0.4; }, vel: me.vel } as unknown as Player;
  }
  get name() { return this.f.name; }
  wear(l: Look) {
    const o = this.look; this.look = l; this.track.clear();
    if (!this.kid || JSON.stringify(o?.wear) !== JSON.stringify(l.wear)) {
      if (this.kid) { this.k.culler.drop(this.kid.g); this.kid.g.removeFromParent(); this.bubble.removeFromParent(); undress(this.kid); }
      this.kid = dressKid(l.wear as any); this.kid.g.userData.noCollide = true; this.kid.g.visible = false; this.worn = null; this.kid.g.add(this.bubble); this.bubble.position.set(0.55, 2.35, 0); this.k.culler.actor(this.kid.g, 190);
    }
    if (!this.worn || JSON.stringify(o?.ride) !== JSON.stringify(l.ride)) { for (const w of this.worn?.worn ?? []) w.removeFromParent(); this.worn = wearRide(this.kid, l.ride.on, l.ride.color, l.ride.jet); for (const q of this.worn.fires) q.visible = false; this.k.culler.drop(this.kid.g); this.k.culler.actor(this.kid.g, 190); }
    if (JSON.stringify(o?.pet) !== JSON.stringify(l.pet)) { if (this.thingKey === 'pet') this.letGo(); if (this.pet) this.k.culler.drop(this.pet.m.g); this.pet?.dispose(); this.pet = l.pet ? new Pet(l.pet.name, l.pet.stage, this.k.scene) : null; if (this.pet) { this.pet.spot = this.k.spot; this.pet.wear(l.pet!.hat); this.pet.m.g.visible = false; this.k.culler.actor(this.pet.m.g, 110); } }
    if (this.thingKey !== l.thing) { this.letGo(); this.thingKey = l.thing; if (l.thing && l.room === '') { const p = this.pet; this.thing = l.thing !== 'pet' ? this.k.thing(l.thing, l.make) : p && { g: p.m.g, hold: (on) => { if (!on) p.dropFriend(); }, live: (dt, v, air) => p.carryFriend(dt, v, air) }; this.thing?.hold(true); } }
  }
  private letGo() { const q = this.thing; this.thing = null; this.thingKey = null; q?.hold(false); }
  update(dt: number) {
    this.t += dt; this.hi = Math.max(0, this.hi - dt); const l = this.look, kid = this.kid; if (!l || !kid) return; const r = this.track.at(), here = this.k.here(); this.busy = !!r && (r.flags & FLAG.busy) > 0; this.away = !!r && (r.flags & FLAG.away) > 0;
    this.here = !!r && l.room === here.room && (r.flags & FLAG.shown) > 0; const g = kid.g as THREE.Object3D; if (!r) { g.visible = false; if (this.pet) this.pet.m.g.visible = false; return; }
    if (l.on && r.flags & FLAG.thing) { const b = this.k.base(l.on); if (b) { r.tp.copy(b.position); r.tq.copy(b.quaternion); } }
    if (g.parent !== here.scene && this.here) here.scene.add(g);
    poseKid(kid, this.t, { emo: this.f.asleep ? 'sad' : r.emo }); apply(kid, r); this.pos.copy(g.position); this.facing = Math.atan2(2 * (g.quaternion.w * g.quaternion.y + g.quaternion.x * g.quaternion.z), 1 - 2 * (g.quaternion.x ** 2 + g.quaternion.y ** 2));
    const d = this.pos.distanceTo(this.was); this.speed += ((d > 20 ? 0 : d / Math.max(dt, 1e-3)) - this.speed) * Math.min(1, dt * 6); this.vel.subVectors(this.pos, this.was).multiplyScalar(d > 20 ? 0 : 1 / Math.max(dt, 1e-3)); this.was.copy(this.pos); this.ground -= dt; if (this.ground <= 0) { this.ground = 0.2; this.air = l.room ? 0 : this.pos.y - (this.thing ? this.saddle : 0) - this.k.ground(this.pos.x, this.pos.y + 0.6, this.pos.z); }
    if (!this.here || !g.parent || this.k.eye().distanceTo(this.pos) > 190) g.visible = false; else if (!g.visible) g.visible = true;
    if (this.thing && r.flags & FLAG.thing) { this.saddle = this.pos.y - r.tp.y; this.thing.g.position.copy(r.tp); this.thing.g.quaternion.copy(r.tq); this.thing.live?.(dt, this.speed, this.air > 0.9); }
    if (this.worn) { const on = (r.flags & FLAG.fire) > 0; for (const q of this.worn.fires) { q.visible = on; if (on) q.scale.set(1, 1, 0.7 + Math.random() * 0.6); } for (const w of this.worn.model?.wheels ?? []) w.rotation.x += (this.speed / 0.38) * dt; if (this.worn.model?.pedals) this.worn.model.pedals.rotation.x += this.speed * 1.1 * dt; for (const q of this.worn.jetM?.flames ?? []) q.visible = on; }
    const kind = this.f.asleep ? 'sleep' : this.hi > 0 ? 'hi' : 'think'; this.bubble.visible = this.busy || this.f.asleep || this.hi > 0; if (this.bubble.visible) { this.bubble.material = bubbleM(kind); this.bubble.position.y = 0.1 + 2.25 * (kid.size?.userData.k ?? 1) + Math.sin(this.t * 2.4) * 0.06; }
    const pet = this.pet; if (pet) { if (this.here && pet.m.g.parent !== here.scene) { pet.moveTo(here.scene as THREE.Scene); pet.pos.copy(this.pos); } if (this.thingKey === 'pet') void 0; else if (!this.here || this.away && pet.stage !== 'baby') pet.m.g.visible = false; else pet.update(dt, this.stub, this.away, l.room !== ''); }
    this.place?.(this);
  }
  gone() { this.letGo(); if (this.kid) { this.k.culler.drop(this.kid.g); this.bubble.removeFromParent(); this.kid.g.removeFromParent(); undress(this.kid); this.kid = null; } if (this.pet) { this.k.culler.drop(this.pet.m.g); this.pet.dispose(); this.pet = null; } }
}

export class Friends {
  mates = new Map<string, Mate>(); private look: Look | null = null; private said = ''; private n = 0; private lookT = 0; private sendT = 0; private calm = 0; private last: Uint8Array | null = null;
  constructor(private team: Team, private k: FriendsTools) {
    for (const x of ['think', 'sleep', 'hi'] as const) bubbleM(x);
    team.onJoin = (f) => { this.mates.set(f.id, new Mate(f, k)); if (this.look) team.tell('look', this.look, f); this.onJoin(f); };
    team.onLeft = (f) => { this.mates.get(f.id)?.gone(); this.mates.delete(f.id); this.onLeft(f); };
    team.on('look', (l: Look, f) => this.mates.get(f.id)?.wear(l));
    // (the very first message can come before this browser knows who sends it: whoever misses the friend's looks asks for them)
    team.on('look?', (_, f) => { if (this.look) team.tell('look', this.look, f); });
    team.onQuick = (f, b) => { const m = this.mates.get(f.id), r = m && unpack(b); if (!r) return; if (m.look && r.n === (m.look.n & 255)) { m.lost = 0; m.track.add(r, !f.link.direct); return; } const now = performance.now(); if (!m.lost) m.lost = now + 1000; else if (now > m.lost) { m.lost = now + 2000; team.tell('look?', 0, f); } };
  }
  onJoin: (f: Friend) => void = () => {}; onLeft: (f: Friend) => void = () => {};
  /** those in the same place as this child */ get near() { return [...this.mates.values()].filter((m) => m.here && !m.f.asleep); }
  get all() { return [...this.mates.values()]; }
  /** something new to wear, pictures on the graphics card: for the loading screen */
  static warm() { const g = new THREE.Group(); for (const x of ['think', 'sleep', 'hi'] as const) g.add(new THREE.Sprite(bubbleM(x))); return g; }
  update(dt: number) {
    const now = performance.now(), me = this.k.mine();
    if (me && this.team.friends.size) {
      const key = `${me.room}|${me.thing}|${me.on?.key}`; this.lookT -= dt; if (this.lookT <= 0 || !this.look || key !== `${this.look.room}|${this.look.thing}|${this.look.on ?? undefined}`) {
        this.lookT = 0.25; const l = { room: me.room, wear: me.wear, pet: me.pet, ride: me.ride, thing: me.thing, make: me.make, on: me.on?.key ?? null }, s = JSON.stringify(l); if (s !== this.said) { this.said = s; this.look = { n: ++this.n, ...JSON.parse(s) }; this.team.tell('look', this.look); this.sendT = 0; }
      }
      if (now >= this.sendT) {
        const b = pack(me.kid, this.n, (me.shown ? FLAG.shown : 0) | (me.busy ? FLAG.busy : 0) | (me.fire ? FLAG.fire : 0) | (me.away ? FLAG.away : 0), me.on?.g ?? me.g);
        const same = !!this.last && this.last.length === b.length && b.every((x, i) => i >= 4 && i < 12 || Math.abs(x - this.last![i]) < 2); this.calm = same ? this.calm + 1 : 0; this.last = b;
        this.sendT = now + (this.calm > 8 ? 400 : 1000 / 16); this.team.move(b);
      }
    }
    for (const m of this.mates.values()) m.update(dt);
  }
}

/** a thought or a sleepy bubble over a friend's head */
const made: Record<string, THREE.SpriteMaterial> = {};
function bubbleM(kind: 'think' | 'sleep' | 'hi') {
  return (made[kind] ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(68, 54, 46, 0, 7); x.fill(); x.beginPath(); x.arc(28, 100, 11, 0, 7); x.fill(); x.beginPath(); x.arc(13, 118, 6, 0, 7); x.fill(); x.font = '58px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText({ think: '🤔', sleep: '💤', hi: '👋' }[kind], 68, 58); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t, depthWrite: false, toneMapped: false }); })());
}
