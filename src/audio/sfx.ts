// Sound effects. All of them are in one file (public/sfx, made by tools/sound/make.mjs) that the browser
// unpacks beside everything else while the game loads, so playing one costs next to nothing.
//   sfx('splash2', { at: p })          once, at a place in the world (no `at` = at the child)
//   hum('engine', 0.6, 1.2)            goes on as long as it is asked for every frame, then fades out
// What makes which sound: things that happen call sfx() where they happen; what goes on for a while
// (engines, rain, the sea) and the child's own feet are watched in foley.ts.
import { voiceLoud } from './voice';

const KEY = 'mw.sounds', /** all of them together (ilya: 0.6 was too loud on 2026-12-25, 0.26 on 2026-12-28) */ MASTER = 0.15, /** what goes on for a while stays under the music */ UNDER = 0.5, MOST = 22;
export interface SfxOpts { at?: { x: number; y: number; z: number }; vol?: number; /** pitch, 1 = as made */ rate?: number; /** heard from this far away at full loudness, in meters */ near?: number; /** seconds from now */ wait?: number }
/** The same sound again only after this many seconds (everything else: 0.12). Few and quiet (ilya, 2026-12-28: "a lot less of them"):
 *  what only decorates rests long, what tells the child something in a game (a ball, a right answer) may come again soon. */
const REST: Record<string, number> = {
  sparkle: 5, shimmer: 6, harp: 6, zap: 0.6, puff: 6, swish: 1.2, boing: 1.2, jump: 1.5, hop: 1, pop: 0.35, toot: 1.5, whistle: 3, boom: 1.2, thump: 0.7, land: 1, flap: 1.8, chute: 1, cheer: 5,
  splash1: 1.5, splash2: 1.2, splash3: 1, mud: 1, splat: 0.4, bubble: 2, crash: 1, honk: 0.5, whine: 1, jet: 1.5,
  coin: 0.25, till: 1, tap: 0.4, open: 0.5, close: 0.5, ball: 0.12, blip: 0.12, right: 0.4, wrong: 0.4, find: 3, win: 3, level: 4,
};
/** something far away that would hardly be heard is left out */
const FAINT = 0.1;
/** cheerful notes: they step back where the music is the show (the party) */
const NOTES = new Set(['sparkle', 'shimmer', 'harp', 'find', 'coin']);

let ctx: AudioContext | null = null, out: GainNode | null = null, sound: AudioBuffer | null = null, index: Record<string, [number, number, number]> = {}, kinds: Record<string, string[]> = {};
let on = true, loading = false, dead = false; try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* outside the browser */ }
const last: Record<string, number> = {}, lately: Record<string, string> = {};
let playing = 0, hush = 1;
/** where the ears are, and which way is right */
const ear = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
/** the last sound of something hitting something (foley.ts and the camera's shake look at it) */
let bangAt = -9; const BANGS = new Set(['splash2', 'splash3', 'boom', 'crash', 'splat', 'thump', 'land', 'boing', 'pop', 'thunder', 'mud', 'puff']);
/** tests: every sound that was asked for, newest last (only kept when `sfxLog.on`) */
export const sfxLog = { on: false, list: [] as string[] };

/** Fetch and unpack the sounds. Called once while the game loads; does not hold it up. */
export function startSounds() {
  if (loading || typeof AudioContext === 'undefined') return; loading = true;
  // sound is allowed once something was pressed; while the game is not to be seen it is silent
  const wake = () => { if (ctx && on && !document.hidden && ctx.state !== 'running') void ctx.resume(); }; for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake); addEventListener('gamepadconnected', wake);
  document.addEventListener('visibilitychange', () => { if (document.hidden) void ctx?.suspend(); else wake(); });
  void (async () => {
    try {
      const c = ctx = new AudioContext({ latencyHint: 'interactive' }), press = c.createDynamicsCompressor(); press.threshold.value = -9; press.knee.value = 6; press.ratio.value = 12; press.attack.value = 0.003; press.release.value = 0.2; out = c.createGain(); out.gain.value = MASTER; out.connect(press); press.connect(c.destination);
      if (!on) void c.suspend();
      const [i, b] = await Promise.all([fetch('/sfx/sounds.json').then((r) => r.json()), fetch('/sfx/sounds.ogg').then((r) => r.arrayBuffer())]); const s = await c.decodeAudioData(b);
      index = i; for (const n of Object.keys(index)) (kinds[n.split('.')[0]] ??= []).push(n); sound = s;
    } catch (e) { dead = true; console.warn('No sound effects:', (e as Error).message); }
  })();
}
export const soundsOn = () => on;
export const soundsReady = () => !!sound || dead;
export function toggleSounds() { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* not kept */ } if (on) void ctx?.resume(); else { for (const l of loops.values()) stopLoop(l, 0); loops.clear(); void ctx?.suspend(); } return on; }
const now = () => (ctx && ctx.state === 'running' ? ctx.currentTime : performance.now() / 1000);

/** how loud (0..1) and how far to the right (-1..1) a place is */
const spot = { k: 1, pan: 0 };
function hear(at: SfxOpts['at'], near: number) {
  if (!at) { spot.k = 1; spot.pan = 0; return spot; }
  const dx = at.x - ear.x, dy = at.y - ear.y, dz = at.z - ear.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), u = d / near; spot.k = u < 1 ? 1 : u > 9 ? 0 : (1 / (u * u) - 1 / 81) * (81 / 80);
  spot.pan = d < 1.5 ? 0 : Math.max(-0.8, Math.min(0.8, ((dx * ear.rx + dz * ear.rz) / d) * Math.min(1, d / 6))); return spot;
}

/** Play a sound once. */
export function sfx(name: string, o: SfxOpts = {}) {
  if (!on || !loading) return; const t = performance.now() / 1000, wait = o.wait ?? 0; if (t + wait - (last[name] ?? -9) < (REST[name] ?? 0.12)) return;
  const { k, pan } = hear(o.at, o.near ?? 7), vol = (o.vol ?? 1) * k; if (vol < (o.at ? FAINT : 0.02)) return;
  last[name] = t + wait; if (BANGS.has(name) && k > 0.3) bangAt = t; if (sfxLog.on) sfxLog.list.push(name);
  if (!sound || !ctx || ctx.state !== 'running' || playing >= MOST) return;
  const all = kinds[name]; if (!all) { console.warn('No such sound:', name); return; } let v = all[(Math.random() * all.length) | 0]; if (all.length > 1 && v === lately[name]) v = all[(all.indexOf(v) + 1) % all.length]; lately[name] = v;
  const [at, len] = index[v], n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = sound; n.playbackRate.value = (o.rate ?? 1) * (all.length > 1 ? 0.95 + Math.random() * 0.1 : 1);
  g.gain.value = vol * (NOTES.has(name) ? 1 - 0.75 * party : 1) * (voiceLoud() ? 0.7 : 1); n.connect(g); let end: AudioNode = g; if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); end = p; } end.connect(out!);
  playing++; n.onended = () => { playing--; n.disconnect(); g.disconnect(); if (end !== g) end.disconnect(); }; n.start(wait ? ctx.currentTime + wait : 0, at, len);
}
let party = 0;
/** something hit something a moment ago: no second bang for the same thing */
export const justBanged = (secs = 0.14) => performance.now() / 1000 - bangAt < secs;

// ---------- sounds that go on ----------
interface Loop { name: string; n: AudioBufferSourceNode | null; g: GainNode | null; p: StereoPannerNode | null; vol: number; rate: number; pan: number; want: number; wantRate: number; wantPan: number; asked: boolean; quiet: number }
const loops = new Map<string, Loop>();
function stopLoop(l: Loop, fade: number) { if (!l.n || !ctx) return; const { n, g, p } = l; n.onended = () => { n.disconnect(); g!.disconnect(); p!.disconnect(); }; try { n.stop(ctx.currentTime + fade); } catch { /* it had not begun */ } l.n = null; }
/** Goes on while this is called every frame. The loudest of several calls in one frame counts. */
export function hum(name: string, vol: number, rate = 1, at?: SfxOpts['at'], near = 9) {
  if (!on) return; const { k, pan } = hear(at, near), v = vol * k; if (v < 0.012) return;
  let l = loops.get(name); if (!l) loops.set(name, l = { name, n: null, g: null, p: null, vol: 0, rate: 1, pan: 0, want: 0, wantRate: 1, wantPan: 0, asked: false, quiet: 0 });
  if (!l.asked || v > l.want) { l.want = v; l.wantRate = Math.max(0.25, Math.min(3, rate)); l.wantPan = pan; } l.asked = true;
}
/** tests: what goes on right now, and how loud */
export const humming = () => Object.fromEntries([...loops.values()].filter((l) => l.want > 0).map((l) => [l.name, [Number(l.want.toFixed(2)), Number(l.wantRate.toFixed(2))]]));
/** Things the sound goes on for although it is not the child's doing (rain, wind) are softer while somebody speaks. */
export function soundFrame(dt: number, x: number, y: number, z: number, rx: number, rz: number, atParty: number) {
  ear.x = x; ear.y = y; ear.z = z; ear.rx = rx; ear.rz = rz; party = atParty; hush += ((voiceLoud() ? 0.5 : 1) - hush) * Math.min(1, dt * 5);
  const live = !!sound && !!ctx && ctx.state === 'running' && on;
  for (const l of loops.values()) {
    if (!l.asked) l.want = 0; l.asked = false; if (!live) { if (!l.want) loops.delete(l.name); continue; }
    if (l.want > 0 && !l.n) {
      const e = index[l.name]; if (!e) { console.warn('No such sound:', l.name); loops.delete(l.name); continue; }
      const n = l.n = ctx!.createBufferSource(), g = l.g = ctx!.createGain(), p = l.p = ctx!.createStereoPanner(); n.buffer = sound; n.loop = true; n.loopStart = e[0]; n.loopEnd = e[0] + e[1]; g.gain.value = 0; l.vol = 0; l.rate = l.wantRate; n.playbackRate.value = l.rate; p.pan.value = l.pan = l.wantPan; n.connect(g).connect(p).connect(out!); n.start(0, e[0] + Math.random() * e[1]);
    }
    if (!l.n) { loops.delete(l.name); continue; }
    // only what really changed is told to the sound card
    const v = l.want * hush * UNDER, t = ctx!.currentTime; if (Math.abs(v - l.vol) > 0.01 || (v === 0 && l.vol > 0)) { l.g!.gain.setTargetAtTime(v, t, v < l.vol ? 0.12 : 0.07); l.vol = v; }
    if (l.want > 0 && Math.abs(l.wantRate - l.rate) > 0.008) { l.n.playbackRate.setTargetAtTime(l.wantRate, t, 0.06); l.rate = l.wantRate; }
    if (Math.abs(l.wantPan - l.pan) > 0.03) { l.p!.pan.setTargetAtTime(l.wantPan, t, 0.08); l.pan = l.wantPan; }
    l.quiet = l.want > 0 ? 0 : l.quiet + dt; if (l.quiet > 1) { stopLoop(l, 0); loops.delete(l.name); }
  }
}

/** The picture shakes: something heavy came down (one shake), or something rumbles (a shake every frame). */
let shook = -9;
export function shake(k: number) { const t = performance.now() / 1000, on = t - shook < 0.12; shook = t; if (on) hum('fire', Math.min(0.8, k * 4), 0.55); else if (k >= 0.1 && !justBanged()) /* a small bump is only seen */ sfx('thump', { vol: Math.min(1, 0.25 + k * 4) }); }
