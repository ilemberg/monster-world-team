// Whose game this is: the family this browser is signed in to (ilya, 2026-12-28). It stays signed in until somebody
// picks "Quit our family". `start.ts` settles it before anything of the game is loaded, so everything else may
// simply ask. What this browser keeps for a family (saved games, the state of the world) has the family in its name
// (`own`), so two families on one computer never mix.
export interface Home { id: string; name: string; /** given out by the server for the right password: everything else comes from it (family.ts) */ secret: string }
const KEY = 'mw.home';
const read = (): Home | null => { try { const h = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return h && /^[0-9a-f-]{36}$/.test(h.id) && /^[0-9a-f]{64}$/.test(h.secret) && typeof h.name === 'string' ? h : null; } catch { return null; } };
let now = read();
export const home = () => now;
/** Tests on this computer play without a family, under the plain names. */
export const TEST: Home = { id: '', name: 'Test', secret: '0'.repeat(64) };

const PRE = (id: string) => `mw.f.${id}.`;
/** the name under which this browser keeps something of the family's: 'mw.world' -> 'mw.f.<id>.world' */
export const own = (key: string) => (now ? PRE(now.id) + key.slice(3) : key);

/** what belonged to the one world everybody was in before there were families */
const OLD = /^mw\.(profile\.|safe\.|surprise\.|players$|world$|year$)/;
/** Sign in. The games this browser has from before there were families go along with the first family it opens;
 *  what the family has online already is added to them (cloud.ts: the best of both). */
export function signIn(h: Home) {
  localStorage.setItem(KEY, JSON.stringify(h)); now = h; sessionStorage.removeItem('mw.who');
  for (const k of Object.keys(localStorage)) if (OLD.test(k)) {
    const v = localStorage.getItem(k)!, to = own(k); localStorage.removeItem(k); if (localStorage.getItem(to) === null) localStorage.setItem(to, v);
    if (k.startsWith('mw.profile.')) localStorage.setItem(own(`mw.sync.${k.slice(11)}`), '{"v":0,"dirty":true}');
  }
  for (const k of Object.keys(localStorage)) if (/^mw\.(sync\.|clock$|family$)/.test(k)) localStorage.removeItem(k);
}
/** Sign out. `wipe`: nothing of the family stays in this browser (it is all online, or the family is gone). */
export function signOut(wipe: boolean) { const id = now?.id; localStorage.removeItem(KEY); sessionStorage.removeItem('mw.who'); if (wipe && id) wipeHome(id); }
export function wipeHome(id: string) { for (const k of Object.keys(localStorage)) if (k.startsWith(PRE(id))) localStorage.removeItem(k); }
