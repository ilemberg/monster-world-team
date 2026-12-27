// The saved games of the whole family, online: every player's game follows them to whatever browser or computer
// they play on. Each game is kept in this browser first (save.ts) and goes online a little later, locked with the
// family code (net/family.ts). Two places that both went on by themselves become the best of both (`merge`).
import type { Profile } from './engine';
import { NAMES, type Kid, addPlayer, everybody, forget, made, merge, onChange, placeSave, pour, readSave, stopSaving } from './save';
import { familyCode, keepCode, lockOf, newCode, seal, tidy, unseal, type Lock } from '../net/family';
import * as server from '../net/server';
export { familyCode, oddWords } from '../net/family';

/** what this browser knows of the online copy: its version (0 = none), and whether something here is newer */
interface Sync { v: number; dirty: boolean }
const SYNC = (n: Kid) => `mw.sync.${n}`;
const sync = (n: Kid): Sync => { try { return { v: 0, dirty: false, ...JSON.parse(localStorage.getItem(SYNC(n)) ?? '{}') }; } catch { return { v: 0, dirty: false }; } };
const setSync = (n: Kid, s: Partial<Sync>) => localStorage.setItem(SYNC(n), JSON.stringify({ ...sync(n), ...s }));
/** the profile the game is using right now, so that news from elsewhere reaches it too */
let live: () => Profile | null = () => null, news: () => void = () => {}; export const setLive = (f: () => Profile | null, onNews: () => void) => { live = f; news = onNews; };
const now = (n: Kid) => { const p = live(); return p?.name === n ? p : readSave(n); };
const lock = async () => { const c = familyCode(); return c ? lockOf(c) : null; };
let busy: Promise<void> = Promise.resolve();
const queue = (f: () => Promise<unknown>) => (busy = busy.then(f, f).then(() => {}, () => {}));
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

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
export const pushAll = () => queue(async () => { const l = await lock(); if (l) for (const n of everybody()) await push(l, n); });
/** Before somebody starts to play: the newest of all games, or what is here if the internet is slow or gone.
 *  News that comes in too late loads the page again, as nothing much has happened yet. */
export const freshen = (secs = 4): Promise<boolean> => { if (!familyCode() || !server.online) return Promise.resolve(false); let old = false, late = false; const go = queue(async () => { old = await pullAll((await lock())!); }); void go.then(() => { if (late && old) location.reload(); }); return Promise.race([go, wait(secs * 1000).then(() => wait(250)) /* a busy loading screen may only look at the answer now */]).then(() => { late = !old; return old; }); };

/** The first browser of the family: make the code and send what is here. Null when that did not work. */
export async function share(): Promise<string | null> {
  const had = familyCode(); if (had) return had; const code = newCode(), l = await lockOf(code); try { await server.write(l.fam, await l.id('/world'), 0, await seal(l, [])); /* so the next browser finds this family */ } catch { return null; }
  keepCode(code); for (const n of everybody()) setSync(n, { v: 0, dirty: !!readSave(n) }); await pushAll(); return code;
}
/** The code, typed in another browser. 'ok': the family's games are here now. */
export async function join(typed: string): Promise<'ok' | 'wrong' | 'offline'> {
  const code = tidy(typed); if (!code) return 'wrong'; const l = await lockOf(code); let rows: server.Row[]; try { rows = await server.list(l.fam); } catch { return 'offline'; } if (!rows.length) return 'wrong';
  keepCode(code); for (const n of everybody()) setSync(n, { v: 0, dirty: false }); let ok = true; await queue(async () => { try { await pullAll(l); } catch { ok = false; } }); await pushAll(); return ok ? 'ok' : 'offline';
}
/** nothing here is still waiting to go online */
export const allSent = () => everybody().every((n) => !sync(n).dirty);
/** A grown-up takes a player out of the family's world, everywhere. False when that did not reach the family's store. */
export async function removePlayer(n: Kid): Promise<boolean> {
  const l = await lock(); if (l) { let ok = true; await queue(async () => { try { const id = await l.id(n); for (let i = 0; i < 3; i++) { const r = await server.read(l.fam, id); if (!r || r.gone || await server.write(l.fam, id, r.v, '', true)) return; } ok = false; } catch { ok = false; } }); if (!ok) return false; }
  if (live()?.name === n) { stopSaving(); live = () => null; } ready.delete(n); forget(n); localStorage.removeItem(SYNC(n)); return true;
}

// ---------- when it goes ----------
/** The last save, already locked: when the page closes there is no time left to do it then. */
const ready = new Map<Kid, { body: string; id: string; fam: string }>(); let prepT: ReturnType<typeof setTimeout> | null = null;
const prepare = () => { if (prepT) return; prepT = setTimeout(async () => { prepT = null; const l = await lock(); if (!l) return; for (const n of everybody()) { const p = now(n); if (p && sync(n).dirty) ready.set(n, { body: await seal(l, p), id: await l.id(n), fam: l.fam }); } }, 1500); };
/** The child leaves: send what is ready, at once. */
function leave() { for (const [n, r] of [...ready]) { const s = sync(n); ready.delete(n); if (!s.dirty) continue; setSync(n, { dirty: false }); server.write(r.fam, r.id, s.v, r.body, false, r.body.length < 60_000).then((v) => setSync(n, v ? { v } : { dirty: true }), () => setSync(n, { dirty: true })); } }
const EVERY = 60_000; let sent = Date.now() - EVERY + 20_000, hid = 0;
export function startCloud() {
  if (!server.online) return;
  onChange((n) => { if (!familyCode()) return; if (!sync(n).dirty) setSync(n, { dirty: true }); prepare(); });
  const some = () => everybody().some((n) => sync(n).dirty);
  setInterval(() => { if (familyCode() && Date.now() - sent > EVERY && some()) { sent = Date.now(); void pushAll(); } }, 10_000);
  document.addEventListener('visibilitychange', () => {
    if (!familyCode()) return; if (document.visibilityState === 'hidden') { hid = Date.now(); if (some()) { sent = Date.now(); leave(); } return; }
    // back after a while: maybe the child played somewhere else
    if (Date.now() - hid > 3 * 60_000) void freshen(8).then((old) => { if (old) location.reload(); });
  });
}
