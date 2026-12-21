// Background music: ilzworld's released tracks (from ilya), played from public/music as Opus files, shuffled.
// public/music/tracks.json lists the files: { "city": ["a.mp3"], "games": ["b.mp3"] }.
// City tracks play softly; in a game the game tracks play (or the city ones), quieter still.
// M turns music off and on, remembered on this PC.
const KEY = 'mw.music';
const CITY_VOL = 0.35, GAME_VOL = 0.15;

export class Music {
  private on: boolean;
  private quiet = false;
  private lists: { city: string[]; games: string[] } = { city: [], games: [] };
  private el = new Audio();
  private idx = { city: 0, games: 0 };
  private started = false;
  private fade = 0;

  constructor() {
    this.on = localStorage.getItem(KEY) !== 'off';
    this.el.preload = 'auto';
    this.el.addEventListener('ended', () => this.next());
    fetch('/music/tracks.json').then((r) => r.json()).then((j) => { const mix = (a: string[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]); this.lists = { city: mix(j.city ?? []), games: mix(j.games ?? []) }; if (this.started && this.el.paused) this.next(); }).catch(() => {});
    // browsers only allow sound after the child presses something
    const start = () => { if (!this.started && this.on) { this.started = true; this.next(); } };
    addEventListener('pointerdown', start);
    addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) this.toggle(); else start(); });
  }

  get playing() { return this.on; }
  private list() { return this.quiet && this.lists.games.length ? 'games' : 'city'; }

  /** Skip to the next song (the smart speaker in the apartment). Turns music on if it was off. */
  skip() { if (!this.on) { this.toggle(); return; } this.started = true; this.next(); }

  private next() {
    if (!this.on) return;
    const k = this.list(), l = this.lists[k];
    if (!l.length) return;
    this.el.src = `/music/${l[this.idx[k] % l.length]}`;
    this.idx[k]++;
    this.el.volume = this.quiet ? GAME_VOL : CITY_VOL;
    this.el.play().catch(() => { this.started = false; });
  }

  toggle() {
    this.on = !this.on;
    localStorage.setItem(KEY, this.on ? 'on' : 'off');
    if (this.on) { this.started = true; this.next(); } else this.el.pause();
  }

  /** In a game: switch to the game tracks if there are any, and play quieter. */
  setQuiet(q: boolean) {
    if (q === this.quiet) return;
    const switchList = this.lists.games.length > 0;
    this.quiet = q;
    if (!this.on || !this.started) return;
    if (switchList) this.next();
    else { const want = q ? GAME_VOL : CITY_VOL; clearInterval(this.fade); this.fade = window.setInterval(() => { const v = this.el.volume + Math.sign(want - this.el.volume) * 0.02; this.el.volume = Math.max(0, Math.min(1, v)); if (Math.abs(this.el.volume - want) < 0.025) { this.el.volume = want; clearInterval(this.fade); } }, 50); }
  }
}
