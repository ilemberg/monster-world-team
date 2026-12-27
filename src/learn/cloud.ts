// Takes the saved games to the family's other computers. It only does something once a grown-up
// has asked for a family code (or typed one in). The code never leaves the browser: it is turned
// into a key that locks the save before it is sent, and into a scrambled file name, so nobody
// without the code can find or read it, not even where it is stored (api/save.ts).
import type { Profile } from './engine';
import { NAMES, type Kid, bringBack, merge, onChange, placeSave, pour, readSave, restart, stopSaving } from './save';

const CODE = 'mw.family', SYNC = (n: Kid) => `mw.sync.${n}`;
/** easy words to read out and type: 256 of them, 5 in a code */
const WORDS = ('apple arrow baby bacon badge bagel ball banana band bank barn basket bat beach bean bear bed bee bell berry bike bird blanket boat bone book boot bottle bowl box branch bread brick bridge brush bubble bucket bug bunny bus butter button cactus cake camel camera candle candy cap car carrot castle cat cave chair cheese cherry chick circle circus clock cloud clown coat coconut coin comet cookie corn couch cow crab crayon crown cup curtain daisy dance deer desk diamond dinner dish dog doll donkey donut door dragon dream dress drum duck eagle ear earth egg elbow engine fairy farm feather fence fern field finger fire fish flag flower flute fog forest fork fox frog fruit garden gate ghost giant gift giraffe glove goat gold goose grape grass guitar hammer hand hat hawk heart hill honey horn horse house igloo island jacket jam jar jelly jet jungle kettle key king kite kitten ladder lake lamp leaf lemon letter lion lizard magic mango map mask milk mirror mitten monkey moon mouse mud muffin museum mushroom needle nest night noodle nose nut ocean octopus olive onion orange otter oven owl paint pancake panda paper park parrot peach peanut pear pebble pen penguin piano pickle picnic pig pillow pilot pirate pizza planet plant plum pocket pond pony popcorn potato pumpkin puppet puppy puzzle queen rabbit radio rain rainbow ring river robot rocket roof rope rose ruler sail salad sand scarf school shark sheep shell ship shoe silver sky snail snow soap sock song soup spider spoon star sun').split(' ').slice(0, 256);
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map((b) => WORDS[b]).join('-');
/** what was typed, tidied up; null when a word is not one of ours */
export const tidy = (s: string) => { const w = s.toLowerCase().split(/[^a-z]+/).filter(Boolean); return w.length === 5 && w.every((q) => WORDS.includes(q)) ? w.join('-') : null; };
export const familyCode = () => localStorage.getItem(CODE);

// ---------- the lock ----------
const enc = new TextEncoder(), hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
interface Lock { key: CryptoKey; id: Record<Kid, string> }
const locks = new Map<string, Promise<Lock>>();
function lockOf(code: string) {
  let l = locks.get(code); if (!l) locks.set(code, (l = (async () => {
    const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']), bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('monster-world saves 1'), iterations: 250_000 }, base, 512), name = bits.slice(32), id = {} as Record<Kid, string>;
    for (let i = 0; i < NAMES.length; i++) { const b = new Uint8Array(33); b.set(new Uint8Array(name)); b[32] = i; id[NAMES[i]] = hex(await crypto.subtle.digest('SHA-256', b)); }
    return { key: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), id };
  })())); return l;
}
const pipe = async (b: BlobPart, s: CompressionStream | DecompressionStream) => new Response(new Blob([b]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer();
async function seal(l: Lock, p: Profile) { const iv = crypto.getRandomValues(new Uint8Array(12)), body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, l.key, await pipe(JSON.stringify(p), new CompressionStream('gzip'))), out = new Uint8Array(12 + body.byteLength); out.set(iv); out.set(new Uint8Array(body), 12); return out; }
async function unseal(l: Lock, b: ArrayBuffer): Promise<Profile> { return JSON.parse(new TextDecoder().decode(await pipe(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b, 0, 12) }, l.key, b.slice(12)), new DecompressionStream('gzip')))); }

// ---------- there and back ----------
/** what this computer knows of the online copy: its version, and whether something here is newer */
interface Sync { v: string | null; dirty: boolean; at: number }
const sync = (n: Kid): Sync => { try { return { v: null, dirty: false, at: 0, ...JSON.parse(localStorage.getItem(SYNC(n)) ?? '{}') }; } catch { return { v: null, dirty: false, at: 0 }; } };
const setSync = (n: Kid, s: Partial<Sync>) => localStorage.setItem(SYNC(n), JSON.stringify({ ...sync(n), ...s }));
const url = (id: string) => `/api/save?id=${id}`;
async function fetchSave(l: Lock, n: Kid): Promise<{ p: Profile; v: string } | null> { const r = await fetch(url(l.id[n]), { cache: 'no-store' }); if (r.status === 404) return null; if (!r.ok) throw new Error(`save ${r.status}`); return { p: await unseal(l, await r.arrayBuffer()), v: r.headers.get('x-save-version') ?? '' }; }
/** the profile the game is using right now, so that news from elsewhere reaches it too */
let live: () => Profile | null = () => null; export const setLive = (f: () => Profile | null, onNews: () => void) => { live = f; news = onNews; };
let news: () => void = () => {};
const now = (n: Kid) => { const p = live(); return p?.name === n ? p : readSave(n); };

/** Get the newest of one child from online. True when the game that is on right now is out of date: the page must load again. */
async function pull(n: Kid): Promise<boolean> {
  const code = familyCode(); if (!code) return false; const l = await lockOf(code), got = await fetchSave(l, n), mine = now(n); if (!got) { if (mine) setSync(n, { v: null, dirty: true }); return false; }
  if (got.v === sync(n).v) return false; const next = mine ? merge(mine, got.p) : got.p; setSync(n, { v: got.v, dirty: next !== got.p, at: Date.now() }); if (next === mine) return false;
  if (live()?.name === n) stopSaving(); placeSave(next); return live()?.name === n;
}
let busy: Promise<void> = Promise.resolve();
/** Send one child's save, if there is something new. */
async function push(n: Kid): Promise<void> {
  const code = familyCode(), p = now(n); if (!code || !p || !sync(n).dirty) return; const l = await lockOf(code);
  for (let i = 0; i < 3; i++) {
    const s = sync(n), body = await seal(l, now(n)!); setSync(n, { dirty: false });
    let r: Response; try { r = await fetch(url(l.id[n]), { method: 'PUT', body, headers: { 'x-save-version': s.v ?? 'new', 'content-type': 'application/octet-stream' } }); } catch (e) { setSync(n, { dirty: true }); throw e; }
    if (r.ok) { setSync(n, { v: r.headers.get('x-save-version'), at: Date.now() }); return; }
    setSync(n, { dirty: true }); if (r.status !== 409) throw new Error(`save ${r.status}`);
    // another computer wrote in the meantime: take the best of both and try again
    const got = await fetchSave(l, n); if (!got) { setSync(n, { v: null }); continue; } const mine = now(n)!, both = merge(mine, got.p), on = live()?.name === n; setSync(n, { v: got.v, dirty: both !== got.p }); if (both === mine) continue;
    if (on && (mine.era ?? 0) !== (both.era ?? 0)) { stopSaving(); placeSave(both); location.reload(); return; } // started over on another computer
    if (on) { pour(mine, structuredClone(both)); news(); } placeSave(both); if (both === got.p) return;
  }
}
const queue = (f: () => Promise<unknown>) => (busy = busy.then(f, f).then(() => {}, () => {}));
export const pushAll = () => queue(async () => { for (const n of NAMES) await push(n); });

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Before a child starts to play: the newest of their game, or what is here if the internet is slow or gone.
 *  News that comes in too late loads the page again, as nothing much has happened yet. */
export const freshen = (secs = 4): Promise<boolean> => { if (!familyCode()) return Promise.resolve(false); let old = false, late = false; const go = queue(async () => { for (const n of NAMES) old = (await pull(n)) || old; }); void go.then(() => { if (late && old) location.reload(); }); return Promise.race([go, wait(secs * 1000)]).then(() => { late = !old; return old; }); };

/** Turn it on: make a family code and send what is on this computer. Null when that did not work. */
export async function share(): Promise<string | null> { const had = familyCode(); if (had) { await pushAll(); return had; } const code = newCode(); localStorage.setItem(CODE, code); for (const n of NAMES) setSync(n, { v: null, dirty: !!readSave(n), at: 0 }); let ok = true; await queue(async () => { try { for (const n of NAMES) await push(n); } catch { ok = false; } }); if (ok) return code; localStorage.removeItem(CODE); return null; }
/** A code from another computer. 'ok': the saves are here, load the page again. */
export async function join(typed: string): Promise<'ok' | 'wrong' | 'offline'> {
  const code = tidy(typed); if (!code) return 'wrong'; let got: ({ p: Profile; v: string } | null)[]; const l = await lockOf(code); try { got = await Promise.all(NAMES.map((n) => fetchSave(l, n))); } catch { return 'offline'; } if (!got.some(Boolean)) return 'wrong';
  localStorage.setItem(CODE, code); NAMES.forEach((n, i) => { const g = got[i], mine = readSave(n); if (!g) { setSync(n, { v: null, dirty: !!mine, at: 0 }); return; } const next = mine ? merge(mine, g.p) : g.p; placeSave(next); setSync(n, { v: g.v, dirty: next !== g.p, at: Date.now() }); }); await pushAll(); return 'ok';
}
/** nothing here is still waiting to go online */
export const allSent = () => NAMES.every((n) => !sync(n).dirty);
/** the words that are not ours, to show what was typed wrong */
export const oddWords = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((q) => q && !WORDS.includes(q));
/** Back to the start for one child, here and on the other computers (or undo that). The page must load again when that child is playing. */
export async function startOver(n: Kid, undo = false) { if (live()?.name === n) { stopSaving(); live = () => null; } ready.delete(n); (undo ? bringBack : restart)(n); await Promise.race([pushAll(), wait(5000)]); }

// ---------- when it goes ----------
/** The last save, already locked: when the page closes there is no time left to do it then. */
const ready = new Map<Kid, { body: Uint8Array<ArrayBuffer>; id: string }>(); let prepT: ReturnType<typeof setTimeout> | null = null;
const prepare = () => { if (prepT) return; prepT = setTimeout(() => { prepT = null; const code = familyCode(); if (!code) return; void lockOf(code).then(async (l) => { for (const n of NAMES) { const p = now(n); if (p && sync(n).dirty) ready.set(n, { body: await seal(l, p), id: l.id[n] }); } }); }, 1500); };
/** The child leaves: send what is ready, at once. */
function leave() { for (const n of NAMES) { const r = ready.get(n), s = sync(n); if (!r || !s.dirty) continue; ready.delete(n); setSync(n, { dirty: false }); void fetch(url(r.id), { method: 'PUT', body: r.body, headers: { 'x-save-version': s.v ?? 'new', 'content-type': 'application/octet-stream' }, keepalive: r.body.byteLength < 60_000 }).then((a) => setSync(n, a.ok ? { v: a.headers.get('x-save-version'), at: Date.now() } : { dirty: true }), () => setSync(n, { dirty: true })); } }
/** The free store allows about 2,000 uploads a month, so play is sent every few minutes and when the child leaves. */
const EVERY = 6 * 60_000; let sent = Date.now() - EVERY + 30_000, hid = 0;
export function startCloud() {
  onChange((n) => { if (!familyCode() || !NAMES.includes(n)) return; /* a new player's game stays on this computer */ if (!sync(n).dirty) setSync(n, { dirty: true }); prepare(); });
  setInterval(() => { if (familyCode() && Date.now() - sent > EVERY && NAMES.some((n) => sync(n).dirty)) { sent = Date.now(); void pushAll(); } }, 20_000);
  document.addEventListener('visibilitychange', () => {
    if (!familyCode()) return; if (document.visibilityState === 'hidden') { hid = Date.now(); if (Date.now() - sent > 5_000 && NAMES.some((n) => sync(n).dirty)) { sent = Date.now(); leave(); } return; }
    // back after a while: maybe the child played somewhere else
    if (Date.now() - hid > 3 * 60_000) void freshen(8).then((old) => { if (old) location.reload(); });
  });
}
