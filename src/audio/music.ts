// Background music: ilzworld's released tracks (from ilya), played from public/music as Opus files, shuffled.
// public/music/tracks.json lists the files: { "city": ["a.mp3"], "games": ["b.mp3"] }.
// City tracks play softly; in a game the game tracks play (or the city ones), quieter still.
// M turns music off and on, remembered on this PC.
// tracks.json also has each song's tempo and where its first beat falls, so the party dances in time.
const KEY = 'mw.music';
import { voiceLoud } from './voice';
const CITY_VOL = 0.2, GAME_VOL = 0.09, PARTY_VOL = 0.55;
/** "i-want-you-to-stay.ogg" -> "I Want You To Stay" */
export const songName = (f: string) => f.replace(/\.ogg$/, '').replace(/dont/, "don't").split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

export class Music {
  private on: boolean;
  private quiet = false;
  private lists: { city: string[]; games: string[] } = { city: [], games: [] };
  private el = new Audio();
  private idx = { city: 0, games: 0 };
  private started = false;
  private beats: Record<string, [number, number]> = {};
  /** the song playing now (its file name) */
  now = '';
  /** 0 away from the party .. 1 right in the middle of it: the music gets louder */
  party = 0;

  constructor() {
    this.on = localStorage.getItem(KEY) !== 'off';
    this.el.preload = 'auto';
    this.el.addEventListener('ended', () => this.next());
    fetch('/music/tracks.json').then((r) => r.json()).then((j) => { this.beats = j.beats ?? {}; const mix = (a: string[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]); this.lists = { city: mix(j.city ?? []), games: mix(j.games ?? []) }; if (this.started && this.el.paused) this.next(); }).catch(() => {});
    // browsers only allow sound after the child presses something
    const start = () => { if (!this.started && this.on) { this.started = true; this.next(); } };
    addEventListener('pointerdown', start);
    addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat) this.toggle(); else start(); });
  }

  get playing() { return this.on; }
  private list() { return this.quiet && this.lists.games.length ? 'games' : 'city'; }

  /** Skip to the next song (the smart speaker in the apartment). Turns music on if it was off. */
  skip() { if (!this.on) { this.toggle(); return; } this.started = true; this.next(); }

  /** every song, by name (for the DJ) */
  get songs() { return [...new Set([...this.lists.city, ...this.lists.games])].sort(); }
  /** Play this song now (the DJ's song picker). The shuffle goes on after it. */
  play(file: string) { if (!this.on) { this.on = true; localStorage.setItem(KEY, 'on'); } this.started = true; this.start(file); }

  /** How many beats of the song have gone by (half a beat = 0.5). With the music off the party keeps its own time, `t` seconds. */
  beat(t: number) { const b = this.beats[this.now]; return this.on && b && !this.el.paused ? Math.max(0, (this.el.currentTime - b[1]) * b[0] / 60) : t * 2; }

  private next() {
    if (!this.on) return;
    const k = this.list(), l = this.lists[k];
    if (!l.length) return;
    this.start(l[this.idx[k] % l.length]);
    this.idx[k]++;
  }
  private start(file: string) {
    this.now = file;
    this.el.src = `/music/${file}`;
    this.el.volume = this.want;
    this.el.play().catch(() => { this.started = false; });
  }

  toggle() {
    this.on = !this.on;
    localStorage.setItem(KEY, this.on ? 'on' : 'off');
    if (this.on) { this.started = true; this.next(); } else this.el.pause();
  }

  /** the music steps back while somebody speaks */
  private get want() { return (this.quiet ? GAME_VOL : CITY_VOL + (PARTY_VOL - CITY_VOL) * this.party) * (voiceLoud() ? 0.5 : 1); }
  /** Each frame. In a game: switch to the game tracks if there are any, and play quieter. The volume glides. */
  setQuiet(q: boolean, dt = 1 / 60) {
    if (q !== this.quiet) { this.quiet = q; if (this.on && this.started && this.lists.games.length) this.next(); }
    const d = this.want - this.el.volume; if (Math.abs(d) > 0.004) this.el.volume = Math.max(0, Math.min(1, this.el.volume + Math.sign(d) * Math.min(Math.abs(d), dt * 0.4)));
  }
}
