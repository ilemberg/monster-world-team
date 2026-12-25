// The sounds of everything that goes on for a while: the child's feet, engines and rides, the weather,
// the sea and the birds. It only watches the game (once a frame, a handful of sums) and asks sfx.ts for
// the right sound, so nothing in the game has to know about it. What happens once (a splash, a coin, a
// pie in the face) is called where it happens: `sfx('...')`.
import type * as THREE from 'three';
import type { Player } from '../actors/player';
import type { Learner, Profile } from '../learn/engine';
import { blaze } from '../world/groundFx';
import { hum, justBanged, sfx, soundFrame } from './sfx';

interface P3 { x: number; y: number; z: number }
/** what the child is in or on right now (main.ts fills it in every frame) */
export interface Scene {
  player: Player; learner: Learner | null; camera: THREE.Camera;
  /** the name of the room, or null outside */ room: string | null; cave: boolean; space: { mode: string; stay: boolean; v: number; push: boolean } | null;
  car: { position: P3; speed: number; turbo: boolean; flying: boolean; siren: boolean; bump: number; hopT: number; honkT: number; style: string; horn: string; spraying: boolean } | null;
  boat: { speed: number; pos: P3; len: number; sub: boolean; turbo: boolean } | null;
  fly: { kind: 'prop' | 'jet' | 'heli' | 'ufo' | 'bird' | 'dragon' | 'sleigh'; speed: number; vy: number; flap: number; turbo: boolean; fire: boolean } | null;
  /** sitting in the big jet or an island plane that flies by itself */ guest: boolean;
  train: { pos: P3; speed: number; on: boolean; stopped: boolean };
  /** a roller coaster or another ride on rails; any other thing that carries the child */ rails: boolean; carried: boolean; slide: boolean;
  race: { v: number; phase: string | null; boost: boolean } | null;
  hoof: boolean; /** reeling in a fish */ reel: boolean; grass: boolean; snowy: boolean;
  /** 0..1 */ night: number; rain: number; snow: boolean; storm: boolean; party: number; cold: number; diving: boolean;
  /** an arcade game covers the picture */ away: boolean;
  sea(x: number, z: number): boolean; fresh(x: number, z: number): boolean;
}

const HEAVY: Record<string, number> = { bus: 0.72, truck: 0.7, fire: 0.72, monster: 0.66, minivan: 0.9, ambulance: 0.85 };
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export class Foley {
  private way = 0; private air = false; private fall = 0; private side = 1; private strokeT = 0; private wet = false;
  private eye = { x: 0, y: 0, z: 0 }; private rush = 0; private honk = false; private bumped = false; private hopped = false; private turbo = false; private flapT = 0; private trick = false; private chute = false; private phase: string | null = null; private stopped = true; private boosted = false;
  private lookT = 0; private sea = 0; private seaAt: P3 = { x: 0, y: 0, z: 0 }; private brook = 0; private brookAt: P3 = { x: 0, y: 0, z: 0 }; private birdT = 3; private dripT = 2;
  private who: Profile | null = null; private coins = 0; private found = 0; private done = 0;

  update(dt: number, s: Scene) {
    const P = s.player, m = s.camera.matrixWorld.elements, e = s.camera.position, body = s.car?.position ?? s.boat?.pos ?? P.mesh.position;
    // the ears are between the camera and the child
    soundFrame(dt, e.x + (body.x - e.x) * 0.7, e.y + (body.y - e.y) * 0.7, e.z + (body.z - e.z) * 0.7, m[0], m[2], s.party);
    this.purse(s.learner?.p ?? null);
    const d = Math.hypot(e.x - this.eye.x, e.y - this.eye.y, e.z - this.eye.z) / Math.max(dt, 1e-3); this.eye.x = e.x; this.eye.y = e.y; this.eye.z = e.z; if (d < 160) this.rush += (d - this.rush) * Math.min(1, dt * 4);
    if (s.away) return;
    this.feet(dt, s, P); this.wheels(P); this.machines(dt, s); this.world(dt, s, P);
  }

  /** coins, new things and finished missions: seen in the saved game, whoever gave them */
  private purse(p: Profile | null) {
    const found = p?.found?.length ?? 0, done = Object.values(p?.story ?? {}).filter((v) => v === 99).length;
    if (p !== this.who) { this.who = p; this.coins = p?.coins ?? 0; this.found = found; this.done = done; return; } if (!p) return;
    const n = p.coins - this.coins; this.coins = p.coins;
    if (n > 0) for (let i = 0, k = Math.min(6, n); i < k; i++) sfx('coin', { wait: 0.18 + i * 0.09, rate: 1 + i * 0.03, vol: 0.9 }); else if (n < 0) sfx('till');
    if (done > this.done) sfx('level'); else if (found > this.found) { const id = p.found![found - 1]; if (id.startsWith('trophy:')) sfx('win'); else if (!id.startsWith('place:')) sfx('find', { vol: 0.8 }); }
    this.found = found; this.done = done;
  }

  // ---------- on foot ----------
  private feet(dt: number, s: Scene, P: Player) {
    const v = P.vel, hs = Math.hypot(v.x, v.z), free = !P.seat && !P.carry && !s.car && !s.boat && !s.fly, swim = P.swimming;
    if (free && !swim && !P.climbing && !P.sky && !P.jetFlying) {
      if (!P.grounded) { this.fall = Math.max(this.fall * 0.98, -v.y); if (!this.air && v.y > 3 && !justBanged(0.1)) sfx(s.hoof ? 'swish' : 'jump', { vol: P.wheels ? 0.6 : 0.8 }); this.air = true; }
      else {
        if (this.air && this.fall > 4 && P.wade < 0.05) sfx('land', { vol: clamp(this.fall / 16, 0.25, 1) }); this.air = false; this.fall = 0;
        if (hs > 0.8 && !P.wheels && P.wade < 0.05) {
          this.way += hs * dt; const big = P.power && P.power.size > 2.6;
          if (this.way > (s.hoof ? 1.05 : 0.8 + hs * 0.13) * (big ? 5 : 1)) { this.way = 0; this.side = -this.side; if (big) sfx('thump', { vol: 0.5 }); else sfx(s.hoof ? 'hoof' : P.onSnow || s.snowy ? 'snow' : s.room && !s.cave ? 'floor' : s.grass || s.cave ? 'grass' : 'step', { vol: s.hoof ? 0.7 : clamp(0.55 + hs / 16), rate: 1 + this.side * 0.04 }); }
        } else if (hs < 0.3) this.way = 0.6; // the first step sounds at once
      }
    } else { this.air = false; this.fall = 0; }
    if (P.climbing && Math.hypot(v.x, v.y, v.z) > 0.6 && (this.strokeT -= dt) <= 0) { this.strokeT = 0.36; sfx('grass', { vol: 0.8, rate: 0.8 }); }
    // under water
    const wet = swim && P.diving || s.diving; if (wet !== this.wet) { this.wet = wet; sfx(wet ? 'splash2' : 'splash1', { vol: 0.7, rate: wet ? 0.7 : 1 }); }
    if (wet) { hum('under', 0.9); if ((this.strokeT -= dt) <= 0) { this.strokeT = 1 + Math.random() * 1.8; sfx('bubble', { vol: 0.7 }); } }
    // in the air
    if (P.jetFlying) hum('fire', 0.35 + 0.45 * P.jetThrust, 1.15 + 0.35 * P.jetThrust);
    const open = !!P.sky?.open; if (open && !this.chute) sfx('chute'); this.chute = open; if (P.sky) hum('wind', open ? 0.45 : 1, open ? 1 : 1.5);
  }

  private wheels(P: Player) {
    const w = P.wheels, v = Math.abs(P.roll), k = w?.kind, slide = P.carry?.slide;
    if (slide) { if (!slide.air) hum('slide', clamp(slide.v / 22) * (0.6 + Math.abs(slide.lean) * 0.6), 0.8 + slide.v / 60); hum('wind', clamp((slide.v - 8) / 30), 1 + slide.v / 80); return; }
    if (!w || !k || P.seat || P.carry) { this.trick = this.boosted = false; return; }
    const ground = P.grounded || !!P.grinding, r = v / w.max;
    if (k === 'moto' || k === 'quad' || k === 'sled') hum('motor', 0.45 + 0.4 * clamp(r), (k === 'moto' ? 0.7 : 0.52) + ((v * 0.09) % 0.5) + r * 0.4);
    else if (k === 'ebike' || k === 'scooter') hum('whine', 0.25 + 0.6 * clamp(r), 0.5 + r * 0.8);
    else if (k === 'hover') hum('hum', 0.5 + 0.4 * clamp(r), 0.9 + r * 0.6);
    if (ground && v > 0.8 && k !== 'hover') { if (w.snow || P.onSnow) hum('slide', clamp(v / 14) * 0.8, 0.8 + v / 50); else hum('roll', clamp(v / 11) * (k === 'board' || k === 'skates' ? 0.9 : 0.35), 0.7 + v / 24); }
    if (P.grinding) hum('grind', 0.7, 0.9 + Math.abs(P.grinding.v) / 40);
    if (P.boosting) hum('fire', 0.4, 1.4); if (P.boosting && !this.boosted) sfx('swish'); this.boosted = P.boosting;
    const t = !!P.stunt; if (t && !this.trick) sfx('swish', { vol: 0.9 }); this.trick = t;
  }

  // ---------- engines and rides ----------
  private machines(dt: number, s: Scene) {
    const c = s.car, f = s.fly;
    if (c) {
      const v = Math.abs(c.speed), big = HEAVY[c.style] ?? 1, gear = v < 9 ? v / 9 : ((v - 9) % 12) / 12; // the sound climbs, shifts and climbs again
      if (c.flying) hum('jet', 0.5 + clamp(v / 60) * 0.4, 0.8 + v / 90); else hum('engine', 0.5 + clamp(v / 25) * 0.4, (0.72 + gear * 0.55 + v * 0.014) * big);
      if (v > 4 && !c.flying) hum('roll', clamp(v / 40) * 0.5, 0.6 + v / 60);
      if (c.turbo) hum('fire', 0.6, 1.3); if (c.turbo && !this.turbo) sfx('swish', { vol: 1 }); this.turbo = c.turbo;
      if (c.siren) hum('siren', 0.55); if (c.spraying) hum('hose', 0.7);
      const h = c.honkT > 0; if (h && !this.honk && (!c.horn || c.horn === 'beep' || c.horn === 'toot')) sfx(c.horn === 'toot' ? 'toot' : big < 0.8 ? 'bighonk' : 'honk', { rate: c.horn === 'beep' ? 1.6 : 1, vol: 0.8 }); this.honk = h;
      const b = c.bump > 0.35; if (b && !this.bumped && !justBanged(0.2)) sfx('crash', { vol: 0.6 }); this.bumped = b;
      const u = c.hopT > 0; if (u && !this.hopped) sfx('boing', { vol: 0.8 }); this.hopped = u;
      if (v > 26) hum('wind', clamp((v - 26) / 40) * 0.6, 1.2);
    } else this.honk = this.bumped = this.hopped = this.turbo = false;
    if (s.boat) { const v = Math.abs(s.boat.speed), big = s.boat.len > 12 ? 0.6 : s.boat.len > 6 ? 0.8 : 1.15; if (s.boat.sub) hum('hum', 0.5 + clamp(v / 14) * 0.4, 0.45 + v / 40); else { hum(s.boat.len < 3.6 ? 'motor' : 'boat', 0.45 + clamp(v / 20) * 0.45, (0.8 + v / 26) * big); hum('hose', clamp((v - 2) / 22) * 0.7, 0.7 + v / 60); } if (s.boat.turbo && v > 10) hum('fire', 0.35, 1.2); }
    if (f) {
      const v = Math.abs(f.speed); this.flapT -= dt;
      if (f.kind === 'prop') hum('prop', 0.55 + clamp(v / 50) * 0.35, 0.8 + v / 70); else if (f.kind === 'jet') hum('jet', 0.55 + clamp(v / 80) * 0.45, 0.75 + v / 120);
      else if (f.kind === 'heli') hum('chopper', 0.75, 0.9 + clamp(v / 40) * 0.2 + clamp(f.vy / 30, -0.1, 0.15)); else if (f.kind === 'ufo') hum('hum', 0.8, 1.1 + v / 60 + f.vy / 60);
      else if (f.kind !== 'sleigh' && (f.flap > 0 || f.vy > 2) && this.flapT <= 0) { this.flapT = f.kind === 'dragon' ? 0.62 : 0.45; sfx('flap', { rate: f.kind === 'dragon' ? 0.7 : 1, vol: 1 }); }
      if (f.turbo && f.kind !== 'bird' && f.kind !== 'dragon' && f.kind !== 'sleigh') hum('fire', 0.5, 1.3); if (f.fire) hum('fire', 0.85, 0.95);
      hum('wind', clamp((v - 10) / 45) * 0.8, 1 + v / 140);
    }
    if (s.guest) hum('jet', 0.55, 0.85);
    // the sky train: from inside, and passing over the street
    const T = s.train; if (T.speed > 0.5) hum('train', T.on ? 0.35 + clamp(T.speed / 40) * 0.35 : clamp(T.speed / 24) * 0.8, 0.45 + T.speed / 34, T.on ? undefined : T.pos, 13); if (T.stopped && !this.stopped) sfx('ding', T.on ? { vol: 0.8 } : { at: T.pos, near: 9, vol: 0.8 }); this.stopped = T.stopped;
    if (s.race) {
      const { v, phase, boost } = s.race; if (phase) hum('racer', phase === 'podium' ? 0.25 : 0.5 + clamp(v / 60) * 0.35, 0.6 + ((v % 22) / 22) * 0.45 + v / 110); if (boost) hum('fire', 0.55, 1.4); if (boost && !this.boosted) sfx('swish'); this.boosted = boost; if (v > 20) hum('wind', clamp((v - 20) / 60) * 0.6, 1.3);
      if (phase !== this.phase) { if (phase === 'run' && this.phase === 'grid') sfx('go'); if (phase === 'podium') { sfx('win'); sfx('cheer'); } this.phase = phase; }
    } else this.phase = null;
    if (s.rails) hum('train', 0.15 + clamp(this.rush / 34) * 0.75, 0.55 + this.rush / 26); if (s.slide) hum('hose', clamp(this.rush / 16) * 0.7, 0.8 + this.rush / 50);
    if ((s.rails || s.carried || s.slide) && this.rush > 8) hum('wind', clamp((this.rush - 8) / 30), 1 + this.rush / 90);
    if (s.reel) hum('reel', 0.7, 1);
    // rockets: the big one on the ground lights up everything (`blaze`), in space the ship has a motor of its own
    if (blaze.value.w > 0.05) hum('fire', clamp(0.4 + blaze.value.w), 0.55, blaze.value, 60);
    if (s.space && !s.space.stay && s.space.mode !== 'moon') { hum('hum', 0.3, 0.6 + s.space.v / 300); hum('fire', s.space.mode === 'up' ? 0.55 : s.space.push ? 0.45 : 0.12, s.space.mode === 'up' ? 0.7 : 1); }
  }

  // ---------- weather, water, animals ----------
  private world(dt: number, s: Scene, P: Player) {
    if (s.cave && !s.diving) { hum('wind', 0.22, 0.6); if ((this.dripT -= dt) <= 0) { this.dripT = 1.2 + Math.random() * 4; const a = Math.random() * 6.28, p = P.mesh.position; sfx('drip', { at: { x: p.x + Math.sin(a) * 12, y: p.y + 2, z: p.z + Math.cos(a) * 12 }, near: 9 }); } }
    if (s.room || s.space) return; const p = s.car?.position ?? s.boat?.pos ?? P.mesh.position, high = clamp((p.y - 14) / 60), calm = 1 - high;
    if ((this.lookT -= dt) <= 0) { // where is the nearest water? (twice a second)
      this.lookT = 0.5; let sea = 0, fresh = 0, sx = 0, sz = 0, bx = 0, bz = 0; for (let i = 0; i < 24; i++) { const r = [0, 14, 34][(i / 8) | 0], a = (i % 8) * Math.PI / 4; if (!r && i) continue; const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, k = r === 0 ? 3 : r === 14 ? 2 : 1; if (s.sea(x, z)) { sea += k; sx += x * k; sz += z * k; } else if (r < 30 && s.fresh(x, z)) { fresh += k; bx += x * k; bz += z * k; } }
      this.sea = clamp(sea / 9); if (sea) this.seaAt = { x: sx / sea, y: 0, z: sz / sea }; this.brook = clamp(fresh / 5); if (fresh) this.brookAt = { x: bx / fresh, y: 0, z: bz / fresh };
    }
    const wet = s.diving || P.swimming && P.diving; if (wet) return;
    if (s.rain > 0.05 && !s.snow) hum('rain', clamp(s.rain) * 0.75);
    if (this.sea > 0) hum('waves', (0.25 + 0.55 * this.sea) * calm, 1, this.seaAt, 30); if (this.brook > 0) hum('stream', 0.6 * this.brook * calm, 1, this.brookAt, 12);
    hum('wind', Math.max(high * 0.5, s.cold * 0.4, s.storm ? s.rain * 0.4 : 0, 0.07), 0.9);
    const quiet = calm * (1 - s.party) * (1 - clamp(s.rain)) * (1 - s.cold * 0.7); if (s.night > 0.6 && this.sea < 0.6) hum('crickets', 0.8 * quiet);
    if ((this.birdT -= dt) <= 0) {
      this.birdT = 2.5 + Math.random() * 6; if (quiet < 0.3) return; const a = Math.random() * 6.28, at = { x: p.x + Math.sin(a) * 14, y: p.y + 7, z: p.z + Math.cos(a) * 14 };
      if (s.night > 0.6) { if (Math.random() < 0.18 && this.sea < 0.3) sfx('owl', { at, near: 14, vol: 0.8 }); } else if (this.sea > 0.35) { if (Math.random() < 0.4) sfx('gull', { at, near: 13, vol: 0.8 }); } else sfx('bird', { at, near: 11, vol: quiet * (s.grass ? 1 : 0.6) });
    }
  }
}
