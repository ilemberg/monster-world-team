// The year goes round. One month lasts as long as one day in the game (20 minutes of play), and
// the Year Wheel on the plaza turns it on by hand. The first month is the real one, so the game
// starts in the season it is outside. When a month changes, leaves change colour, snow falls or
// melts, the river freezes over or thaws and the decorations are swapped, all while you watch.
import { own } from '../../net/home';
import * as THREE from 'three';
import { year as look } from '../groundFx';
import { Air } from './air';
import { MONTHS, type Month } from './months';

const KEY = own('mw.year'), LONG = 1200;
export interface YearWorld { scene: THREE.Scene; S: any; groundAt(x: number, z: number): number | null; free(x: number, z: number): boolean; city: { tint: { top: THREE.Color; bot: THREE.Color; sun: THREE.Color; k: number } }; weather: { kinds: ('rain' | 'snow' | 'storm')[] } }

export class Year {
  readonly LONG = LONG; /** the months follow the family's clock (net/sky.ts) */ byClock = false;
  m: number; private t = 0; private saveIn = 20; readonly air: Air;
  /** how frozen the river is (0..1) */ ice = 0;
  /** a new month has begun: `turned` = by hand on the wheel */ onMonth: ((m: Month, turned: boolean) => void) | null = null;
  /** nothing changes by itself while this says so (a mission scene, a race) */ hold: (() => boolean) | null = null;
  private tint = { top: new THREE.Color(), bot: new THREE.Color(), sun: new THREE.Color() };

  constructor(private w: YearWorld) {
    this.air = new Air(w.scene, w.groundAt, w.free); this.m = new Date().getMonth();
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s && s.m >= 0 && s.m < 12) { this.m = s.m | 0; this.t = Math.min(LONG - 60, +s.t || 0); } } catch { /* a fresh start */ }
    this.air.set(this.now, true); this.ease(1e3); w.weather.kinds = this.now.showers;
  }
  get now() { return MONTHS[this.m]; }
  /** a mission shows another month for a while (null: the real one again) */
  show(m: number | null) { if (m === this.shown) return; this.shown = m; this.air.set(MONTHS[m ?? this.m], false); } private shown: number | null = null;
  /** On to the next month (or to month `to`). */
  turn(byHand = false, to = (this.m + 1) % 12) { this.m = to; this.t = 0; this.air.set(this.now, false); this.w.weather.kinds = this.now.showers; this.save(); this.onMonth?.(this.now, byHand); }
  private save() { this.saveIn = 20; try { localStorage.setItem(KEY, JSON.stringify({ m: this.m, t: Math.round(this.t) })); } catch { /* full or blocked: it starts at the real month next time */ } }
  /** Everything glides to how it should be now. */
  private ease(dt: number) {
    const n = MONTHS[this.shown ?? this.m], k = 1 - Math.exp(-dt * (this.shown != null ? 3 : 1.1)), s = look.season.value; s.x += (n.look[0] - s.x) * k; s.y += (n.look[1] - s.y) * k; s.z += (n.look[2] - s.z) * k;
    look.winter.value += (n.snow - look.winter.value) * k; if (look.winter.value < 0.01 && !n.snow) look.winter.value = 0;
    this.ice += ((n.snow > 0.3 ? 1 : 0) - this.ice) * k; if (this.ice < 0.01) this.ice = 0; this.w.S.riverMat.uniforms.uIce.value = this.ice; if (this.w.S.life) this.w.S.life.iced = this.ice > 0.4;
    const t = this.tint, c = this.w.city.tint; t.top.lerp(new THREE.Color(n.sky[0]), k); t.bot.lerp(new THREE.Color(n.sky[1]), k); t.sun.lerp(new THREE.Color(n.sky[2]), k); c.top.copy(t.top); c.bot.copy(t.bot); c.sun.copy(t.sun); c.k += (n.sky[3] - c.k) * k; if (Math.abs(c.k - n.sky[3]) < 0.004) c.k = n.sky[3];
  }
  update(dt: number, kid: THREE.Vector3, speed: number, eye: THREE.Vector3, o: { out: boolean; night: number; landed: boolean; dry: boolean }) {
    this.t += dt; if ((this.saveIn -= dt) < 0) this.save();
    if (!this.byClock && this.t > LONG && this.shown == null && !this.hold?.()) this.turn();
    this.ease(dt); this.air.update(dt, kid, speed, eye, { out: o.out, day: 1 - o.night, landed: o.landed, dry: o.dry });
  }
}
