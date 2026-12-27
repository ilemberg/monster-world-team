// One sky for everybody: the time of day, the month and the weather are the same in every browser and go on while
// nobody plays. Day and month are worked out from the family's clock, so nothing has to be sent until somebody
// changes them (a bed, the Year Wheel). Showers are started by the browser that leads.
import type { Team } from './team';
import type { Weather } from '../world/weather';
import type { Year } from '../world/year/year';

export type Hand = 'day' | 'month' | 'weather';
interface MonthWord { m: number; at: number } interface WeatherWord { want: number; snowy: boolean; storm: boolean; at: number }
export interface SkyTools {
  city: { clock: number; readonly DAY: number; readonly still: boolean };
  year: Year; weather: Weather;
  /** a friend changed it */ told: (what: Hand, who: string, v: 'night' | 'morning' | 'month' | 'sun' | 'rain' | 'snow' | 'storm') => void;
  /** it was only just changed by a friend */ wait: (who: string) => void;
}
/** After somebody changed something, only they can change it again for this long (ms). */
const REST = 120_000;
/** nobody plays: a shower does not last longer than this (ms) */
const DRY = 150_000;
const mod = (a: number, b: number) => ((a % b) + b) % b;

export class SharedSky {
  private off: number; private theirs = false; private monthT = 0; private run = false;
  constructor(private team: Team, private k: SkyTools) {
    const { city, year, weather } = k, now = () => team.now() / 1000;
    this.off = team.get<number>('day') ?? mod(city.clock - now(), city.DAY); if (team.get('day') == null) team.put('day', this.off);
    team.word<number>('day', (v) => { this.off = v; });
    if (!team.get('month')) team.put('month', { m: year.m, at: team.now() } satisfies MonthWord);
    team.word<MonthWord>('month', () => { this.monthT = 0; }); year.byClock = true;
    team.word<WeatherWord>('weather', (w, own) => { if (own) return; this.theirs = true; weather.set(w.want && team.now() - w.at > DRY ? { ...w, want: 0 } : w); this.theirs = false; });
    weather.onChange = () => { if (!this.theirs) team.put('weather', { want: weather.now.want, snowy: weather.now.snowy, storm: weather.now.storm, at: team.now() } satisfies WeatherWord); };
    team.on('hand', ([what, v]: [Hand, Parameters<SkyTools['told']>[2]], f) => { this.who.set(what, { name: f.name, t: team.now() }); k.told(what, f.name, v); });
  }
  private who = new Map<Hand, { name: string; t: number }>();
  /** May this child change it now? A friend who changed it a moment ago keeps it for a while. */
  may(what: Hand) { const w = this.who.get(what); if (!w || this.team.now() - w.t > REST) return true; this.k.wait(w.name); return false; }
  /** This child changed it: for everybody. Call it right after the change. */
  did(what: Hand) {
    const { city, year, weather } = this.k, t = this.team.now(); let v: Parameters<SkyTools['told']>[2] = 'morning'; this.who.delete(what);
    if (what === 'day') { this.off = mod(city.clock - t / 1000, city.DAY); this.team.put('day', this.off); const u = city.clock / city.DAY; v = u > 0.45 && u < 0.98 ? 'night' : 'morning'; }
    if (what === 'month') { this.team.put('month', { m: year.m, at: t }); v = 'month'; }
    if (what === 'weather') { const n = weather.now; v = !n.want ? 'sun' : n.storm ? 'storm' : n.snowy ? 'snow' : 'rain'; }
    this.team.tell('hand', [what, v]);
  }
  /** once a frame, before the city's own update */
  update(dt: number) {
    const { city, year, weather } = this.k, t = this.team.now();
    if (city.still) this.run = true; // a story held the sun: afterwards it runs on to the family's time instead of jumping
    else if (this.run) { const left = mod(t / 1000 + this.off - city.clock, city.DAY), st = Math.max(dt, 1 / 60) * 60; if (left < 4 || left > city.DAY - 4) this.run = false; else city.clock = mod(city.clock + Math.min(left, st), city.DAY); }
    else { const want = mod(t / 1000 + this.off, city.DAY), d = mod(want - city.clock + city.DAY / 2, city.DAY) - city.DAY / 2; city.clock = mod(city.clock + (Math.abs(d) > 4 ? d : Math.max(-dt * 0.5, Math.min(dt * 0.5, d))), city.DAY); }
    if ((this.monthT -= dt) <= 0) { this.monthT = 1; const w = this.team.get<MonthWord>('month')!, m = mod(w.m + Math.floor(Math.max(0, t - w.at) / 1000 / year.LONG), 12); if (m !== year.m && !year.hold?.()) year.turn(false, m); }
    weather.led = !this.team.leading;
  }
}
