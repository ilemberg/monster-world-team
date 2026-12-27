// The saved games of the whole family, online: every player's game follows them to whatever browser or computer
// they play on. Each game is kept in this browser first (save.ts) and goes online a little later, locked with the
// family's key (net/family.ts). Two places that both went on by themselves become the best of both (`merge`).
import type { Profile } from './engine';
import { NAMES, type Kid, addPlayer, everybody, forget, made, merge, onChange, placeSave, pour, readSave, stopSaving } from './save';
import { dropCode, homeLock, lockOf, oldCode, seal, unseal, type Lock } from '../net/family';
import * as server from '../net/server';

/** what this browser knows of the online copy: its version (0 = none), and whether something here is newer */
interface Sync { v: number; dirty: boolean }
const SYNC = (n: Kid) => `mw.sync.${n}`;
const sync = (n: Kid): Sync => { try { return { v: 0, dirty: false, ...JSON.parse(localStorage.getItem(SYNC(n)) ?? '{}') }; } catch { return { v: 0, dirty: false }; } };
const setSync = (n: Kid, s: Partial<Sync>) => localStorage.setItem(SYNC(n), JSON.stringify({ ...sync(n), ...s }));
/** the profile the game is using right now, so that news from elsewhere reaches it too */
let live: () => Profile | null = () => null, news: () => void = () => {}; export const setLive = (f: () => Profile | null, onNews: () => void) => { live = f; news = onNews; };
const now = (n: Kid) => { const p = live(); return p?.name === n ? p : readSave(n); };
let busy: Promise<void> = Promise.resolve();
const queue = (f: () => Promise<unknown>) => (busy = busy.then(f, f).then(() => {}, () => {}));
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** A browser from the days of the family code: its games, and what the others did under that code, come along into the
 *  one world (best of both). Throws when the store cannot be reached: then nothing goes online yet, and the next try does it. */
async function moveIn() {
  const c = oldCode(); if (!c) return; const l = await lockOf(c), rows = await server.list(l.fam), got: Profile[] = [];
  for (const n of NAMES) { const id = await l.id(n); if (rows.some((r) => r.id === id && !r.gone)) { const r = await server.read(l.fam, id); if (r?.body) got.push(await unseal<Profile>(l, r.body)); } }
  for (const p of got) { const mine = now(p.name), both = mine ? merge(mine, p) : p; if (both === mine) continue; if (mine && live()?.name === p.name) { pour(mine, structuredClone(both)); news(); } placeSave(both); }
  for (const n of everybody()) setSync(n, { v: 0, dirty: !!readSave(n) }); dropCode(); // (the versions counted for the old place)
}
/** The key to the family's world, only to be asked for in the queue. */
const lock = async () => { await moveIn(); return homeLock(); };

/** Take in what is online for one player. True when the game that is on right now is out of date: the page must load again. */
function takeIn(n: Kid, p: Profile, v: number): boolean {
  const mine = now(n), next = mine ? merge(mine, p) : p; setSync(n, { v, dirty: next !== p }); if (next === mine) return false;
  const on = live()?.name === n; if (on) stopSaving(); placeSave(next); return on;
}
/** Everything new from the family: games played elsewhere, new players, players a grown-up took out. */
async function pullAll(l: Lock): Promise<boolean> {
  const rows = await server.list(l.fam), ids = new Map<string, Kid>(); for (const n of everybody()) ids.set(await l.id(n), n); const world = await l.id('/world'); let old = false;
  for (const r of rows) {
    if (r.id === world) continue; const n = ids.get(r.id);
    if (r.gone) { if (n && !NAMES.includes(n) && sync(n).v && sync(n).v < r.v) { if (live()?.name === n) { stopSaving(); old = true; } forget(n); localStorage.removeItem(SYNC(n)); } continue; }
    if (n && sync(n).v === r.v) continue; const got = await server.read(l.fam, r.id); if (!got?.body) continue; const p = await unseal<Profile>(l, got.body);
    if (!n && !made().some((m) => m.name === p.name)) { if (NAMES.includes(p.name)) continue; addPlayer({ name: p.name, track: p.track }); }
    old = takeIn(p.name, p, got.v) || old;
  }
  for (const [id, n] of ids) if (!rows.some((r) => r.id === id) && readSave(n)) setSync(n, { v: 0, dirty: true });
  return old;
}
/** Send one player's game, if there is something new. */
async function push(l: Lock, n: Kid): Promise<void> {
  if (!now(n) || !sync(n).dirty) return; const id = await l.id(n);
  for (let i = 0; i < 4; i++) {
    const was = sync(n).v, body = await seal(l, now(n)!); setSync(n, { dirty: false }); let v: number | null;
    try { v = await server.write(l.fam, id, was, body); } catch (e) { setSync(n, { dirty: true }); throw e; }
    if (v) { setSync(n, { v }); return; }
    // another browser wrote in the meantime: take the best of both and try again
    setSync(n, { dirty: true }); const got = await server.read(l.fam, id); if (!got) { setSync(n, { v: 0 }); continue; } if (got.gone || !got.body) { setSync(n, { v: got.v }); continue; }
    const p = await unseal<Profile>(l, got.body), mine = now(n)!, both = merge(mine, p); setSync(n, { v: got.v, dirty: both !== p }); if (both === mine) continue;
    if (live()?.name === n) { pour(mine, structuredClone(both)); news(); } placeSave(both); if (both === p) return;
  }
}
export const pushAll = () => queue(async () => { if (!server.online) return; const l = await lock(); for (const n of everybody()) await push(l, n); });
/** Before somebody starts to play: the newest of all games, or what is here if the internet is slow or gone.
 *  News that comes in too late loads the page again, as nothing much has happened yet. */
export const freshen = (secs = 4): Promise<boolean> => { if (!server.online) return Promise.resolve(false); let old = false, late = false; const go = queue(async () => { old = await pullAll(await lock()); }); void go.then(() => { if (late && old) location.reload(); }); return Promise.race([go, wait(secs * 1000).then(() => wait(250)) /* a busy loading screen may only look at the answer now */]).then(() => { late = !old; return old; }); };

/** nothing here is still waiting to go online */
export const allSent = () => everybody().every((n) => !sync(n).dirty);
/** A grown-up takes a player out of the family's world, everywhere. False when that did not reach the family's store. */
export async function removePlayer(n: Kid): Promise<boolean> {
  if (server.online) { let ok = true; await queue(async () => { try { const l = await lock(), id = await l.id(n); for (let i = 0; i < 3; i++) { const r = await server.read(l.fam, id); if (!r || r.gone || await server.write(l.fam, id, r.v, '', true)) return; } ok = false; } catch { ok = false; } }); if (!ok) return false; }
  if (live()?.name === n) { stopSaving(); live = () => null; } ready.delete(n); forget(n); localStorage.removeItem(SYNC(n)); return true;
}

// ---------- when it goes ----------
/** The last save, already locked: when the page closes there is no time left to do it then. */
const ready = new Map<Kid, { body: string; id: string; fam: string }>(); let prepT: ReturnType<typeof setTimeout> | null = null;
const prepare = () => { if (prepT) return; prepT = setTimeout(async () => { prepT = null; if (oldCode()) return; const l = await homeLock(); for (const n of everybody()) { const p = now(n); if (p && sync(n).dirty) ready.set(n, { body: await seal(l, p), id: await l.id(n), fam: l.fam }); } }, 1500); };
/** The child leaves: send what is ready, at once. */
function leave() { for (const [n, r] of [...ready]) { const s = sync(n); ready.delete(n); if (!s.dirty) continue; setSync(n, { dirty: false }); server.write(r.fam, r.id, s.v, r.body, false, r.body.length < 60_000).then((v) => setSync(n, v ? { v } : { dirty: true }), () => setSync(n, { dirty: true })); } }
const EVERY = 60_000; let sent = Date.now() - EVERY + 20_000, hid = 0;
export function startCloud() {
  if (!server.online) return;
  onChange((n) => { if (!sync(n).dirty) setSync(n, { dirty: true }); prepare(); });
  const some = () => everybody().some((n) => sync(n).dirty);
  setInterval(() => { if (Date.now() - sent > EVERY && some()) { sent = Date.now(); void pushAll(); } }, 10_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hid = Date.now(); if (some()) { sent = Date.now(); leave(); } return; }
    // back after a while: maybe the child played somewhere else
    if (Date.now() - hid > 3 * 60_000) void freshen(8).then((old) => { if (old) location.reload(); });
  });
}
