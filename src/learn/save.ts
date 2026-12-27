// The saved games. Each child's progress is kept in this browser after every change, with a second
// copy in case the first is ever damaged, and an old copy from before a restart. `cloud.ts` takes
// it from here to the other computers.
import type { Profile } from './engine';

/** a player is known by the name: Logan, Caleb, or the name somebody typed under "New player" */
export type Kid = string;
/** the two whose games the family code takes to other computers (cloud.ts: the place in this list is part of the file's name online, so never change it) */
export const NAMES: Kid[] = ['Logan', 'Caleb'];
/** the players made on this computer with "New player"; their games stay on it */
export interface Made { name: Kid; track: 'math' | 'reading' }
const MADE = 'mw.players';
export const made = (): Made[] => { try { const l = JSON.parse(localStorage.getItem(MADE) ?? '[]'); return Array.isArray(l) ? l.filter((p) => typeof p?.name === 'string' && (p.track === 'math' || p.track === 'reading')) : []; } catch { return []; } };
export const everybody = (): Kid[] => [...NAMES, ...made().map((p) => p.name)];
/** a typed name, tidied up: letters, numbers, spaces, - and ' only (it is put into the page and the save's key) */
export const tidyName = (s: string) => s.normalize('NFC').replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N}' -]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();
export const nameTaken = (n: string) => everybody().some((k) => k.toLowerCase() === n.toLowerCase());
/** false when the browser has no room for another player */
export const addPlayer = (p: Made) => { try { localStorage.setItem(MADE, JSON.stringify([...made(), p])); return true; } catch { return false; } };
const KEY = (n: Kid) => `mw.profile.${n}`, SAFE = (n: Kid) => `mw.safe.${n}`, OLD = (n: Kid) => `mw.old.${n}`;

/** Set when this page must not write any more: it is about to load again, or another tab plays on. */
let shut = false; export const stopSaving = () => { shut = true; };
/** called after every change */
let changed: (n: Kid) => void = () => {}; export const onChange = (f: (n: Kid) => void) => { changed = f; };

const read = (key: string): Profile | null => { try { const p = JSON.parse(localStorage.getItem(key) ?? 'null'); if (!p || typeof p !== 'object' || !('coins' in p)) return null; if (!Number.isFinite(p.coins)) p.coins = 0; return p; } catch { return null; } };
const write = (key: string, p: Profile) => {
  const s = JSON.stringify(p), put = () => { try { localStorage.setItem(key, s); return true; } catch { return false; } }; if (put()) return true;
  const all = everybody(); if (!all.some((n) => key === KEY(n))) return false; for (const n of all) localStorage.removeItem(SAFE(n)); return put(); // no space left: the second copies make room for the real game
};
export const readSave = (n: Kid) => read(KEY(n)) ?? read(SAFE(n));
/** this browser's own mark in a save's `clock`: a random word, nothing about the computer */
const DEVICE = (() => { try { let d = localStorage.getItem('mw.device'); if (!d) localStorage.setItem('mw.device', (d = Math.random().toString(36).slice(2, 8))); return d; } catch { return 'x'; } })();
const stamp = (p: Profile) => { p.lastActive = Date.now(); (p.clock ??= {})[DEVICE] = p.lastActive; return p; };
export function writeSave(p: Profile) { if (shut) return; write(KEY(p.name), stamp(p)); changed(p.name); }
/** put exactly this in place (from another computer) */
export const placeSave = (p: Profile) => { write(KEY(p.name), p); };
/** the second copy: made when a game starts, from a save that was read without trouble */
export const keepSafe = (n: Kid) => { const p = read(KEY(n)); if (p) write(SAFE(n), p); };

/** Things once won or bought never get lost: whatever the second copy of the same game still holds comes back. */
const KEPT = ['owned', 'found', 'spotted', 'treasure', 'gear', 'plush', 'toys', 'petHats', 'playroom', 'dragons', 'horses', 'bots', 'racers', 'pets'] as const;
export function mend(n: Kid): Profile | null {
  const p = read(KEY(n)), s = read(SAFE(n)); if (!p) return s; if (!s || (p.era ?? 0) !== (s.era ?? 0)) return p;
  for (const k of KEPT) { const a = p[k] as string[] | undefined, b = s[k] as string[] | undefined; if (Array.isArray(b) && b.length && !b.every((x) => a?.includes(x))) (p as unknown as Record<string, unknown>)[k] = [...new Set([...(a ?? []), ...b])]; }
  return p;
}
/** Back to the very start. The other players' games are not touched; what was there is kept as the old game. */
export function restart(n: Kid) {
  const p = readSave(n); if (p) write(OLD(n), p);
  write(KEY(n), stamp({ name: n, coins: 0, era: (p?.era ?? 0) + 1 } as Profile)); localStorage.removeItem(SAFE(n)); changed(n);
}
export const oldGame = (n: Kid) => read(OLD(n));
/** Undo the last restart: the old game comes back, and the new one becomes the old one. */
export function bringBack(n: Kid) { const old = read(OLD(n)), now = readSave(n); if (!old) return; write(KEY(n), stamp({ ...old, era: Math.max(old.era ?? 0, now?.era ?? 0) + 1 })); if (now) write(OLD(n), now); localStorage.removeItem(SAFE(n)); changed(n); }

/** `a` was saved after everything that is in `b` */
const covers = (a: Profile, b: Profile) => !!a.clock && !!b.clock && Object.entries(b.clock).every(([d, t]) => (a.clock![d] ?? 0) >= t);
/** Put `from` into `into` without swapping its parts, as the game holds on to them. */
export function pour(into: any, from: any) { for (const k of Object.keys(into)) if (!(k in from)) delete into[k]; for (const k of Object.keys(from)) { const a = into[k], b = from[k], obj = (v: unknown) => !!v && typeof v === 'object'; if (Array.isArray(a) && Array.isArray(b)) a.splice(0, a.length, ...b); else if (obj(a) && obj(b) && !Array.isArray(a) && !Array.isArray(b)) pour(a, b); else into[k] = b; } }
/** Two saves of the same child: the later one, or the best of both when two computers each went their own way. */
export function merge(a: Profile, b: Profile): Profile {
  if ((a.era ?? 0) !== (b.era ?? 0)) return (a.era ?? 0) > (b.era ?? 0) ? a : b; // a restart wins over everything from before it
  if (covers(b, a)) return b; if (covers(a, b)) return a;
  const [n, o] = a.lastActive >= b.lastActive ? [a, b] : [b, a], out: Profile = structuredClone(n), max = (x?: number, y?: number) => Math.max(x ?? 0, y ?? 0);
  const all = <T,>(x?: T[], y?: T[]) => (x || y ? [...new Set([...(x ?? []), ...(y ?? [])])] : undefined);
  const each = <T,>(x: Record<string, T> | undefined, y: Record<string, T> | undefined, f: (p: T, q: T) => T) => { if (!x || !y) return x ?? y; const r = { ...y, ...x }; for (const k of Object.keys(x)) if (k in y) r[k] = f(x[k], y[k]); return r; };
  out.coins = max(n.coins, o.coins); out.level = max(n.level, o.level); out.session = max(n.session, o.session); out.turn = max(n.turn, o.turn); out.placed = n.placed || o.placed;
  out.levels = each(n.levels as Record<string, number>, o.levels as Record<string, number>, Math.max); out.intro = each(n.intro, o.intro, Math.min) ?? {};
  out.items = each(n.items, o.items, (p, q) => { const r = q.right + q.wrong > p.right + p.wrong ? q : p; return (p.once || q.once) && !r.once ? { ...r, once: true } : r; }) ?? {}; out.log = each(n.log, o.log, (p, q) => (q.q > p.q ? q : p)) ?? {};
  out.owned = all(n.owned, o.owned) ?? []; for (const k of ['found', 'spotted', 'treasure', 'gear', 'plush', 'toys', 'petHats', 'playroom', 'dragons', 'horses', 'bots', 'books', 'racers', 'myFish', 'pets'] as const) (out as unknown as Record<string, unknown>)[k] = all(n[k] as unknown[], o[k] as unknown[]);
  if ((o.mission?.phase ?? -1) > (n.mission?.phase ?? -1)) out.mission = o.mission; if ((o.mission2?.phase ?? -1) > (n.mission2?.phase ?? -1)) out.mission2 = o.mission2;
  if (n.blocko || o.blocko) out.blocko = max(n.blocko, o.blocko); // once it flew away it never comes back
  out.two ??= o.two; out.blank ??= o.blank; if (n.rank || o.rank) out.rank = max(n.rank, o.rank); if (n.badges || o.badges) out.badges = each(n.badges, o.badges, Math.max); if (n.story || o.story) out.story = each(n.story, o.story, Math.max);
  out.jobs = each(n.jobs, o.jobs, Math.max); out.scores = each(n.scores, o.scores, Math.max); for (const k of ['roborun', 'stampede']) { const a = n.scores?.[k], b = o.scores?.[k]; if (a && b) out.scores![k] = Math.min(a, b); } /* a race time: less is better */ out.myBot ??= o.myBot; if (n.fish || o.fish) out.fish = each(n.fish, o.fish, Math.max); if (n.sold || o.sold) out.sold = max(n.sold, o.sold); if (n.garage || o.garage) out.garage = [...(n.garage ?? []), ...(o.garage ?? []).filter((c) => !c.id.startsWith('my') && !n.garage?.some((q) => q.id === c.id))]; // prizes are never lost; the child's own cars are the newer ones
  if (n.bestLap && o.bestLap) out.bestLap = Math.min(n.bestLap, o.bestLap); else out.bestLap = n.bestLap ?? o.bestLap; out.racer ??= o.racer;
  if (n.space || o.space) out.space = { in: n.space?.in || o.space?.in, trips: max(n.space?.trips, o.space?.trips) };
  out.friends = each(n.friends, o.friends, (p) => p); out.pet ??= o.pet; if (n.pet && o.pet && n.pet.name === o.pet.name && o.pet.xp > n.pet.xp) out.pet = { ...n.pet, xp: o.pet.xp, stage: o.pet.stage }; out.pet2 ??= o.pet2; out.pet3 ??= o.pet3; out.party ??= o.party;
  return out;
}

// another tab with the same child saved: this one is out of date, so it stops writing and loads again when looked at
if (typeof window !== 'undefined') addEventListener('storage', (e) => { if (e.key && everybody().some((n) => e.key === KEY(n)) && e.newValue) { if (document.visibilityState === 'visible' && document.hasFocus()) return; /* this is the one being played: a tab that only opened behind it must not stop it from saving */ shut = true; const again = () => { if (document.visibilityState === 'visible') location.reload(); }; addEventListener('focus', again); document.addEventListener('visibilitychange', again); } });
/** ask the browser not to clear the saves when the disk gets full */
export const guardSaves = () => { void navigator.storage?.persist?.().catch(() => false); };
