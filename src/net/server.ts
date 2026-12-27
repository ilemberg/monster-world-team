// Where the family's things are kept online (Supabase: one table of locked texts, and a place where browsers call
// each other). The key below is the public one, made for being in the page: what may be read or written is decided
// by the rules of the table (supabase/migrations), and everything in it is locked with the family's key anyway.
const test = typeof location !== 'undefined' && /^(localhost|127\.)/.test(location.hostname) ? new URLSearchParams(location.search).get('server') : null;
export const SERVER = test ?? 'https://oqiqzsxkktcysvybphay.supabase.co', KEY = 'sb_publishable_JtsCQKCp4wpj7Mvn64j0Kw_7e0kA0AL';
/** in tests on this computer the game stays offline unless it is told where to go */
export const online = !!test || typeof location === 'undefined' || !/^(localhost|127\.)/.test(location.hostname);

export interface Row { id: string; v: number; body?: string; gone?: boolean }
const ask = async (fam: string, query: string, init: RequestInit = {}) => {
  if (!online) throw new Error('offline'); const r = await fetch(`${SERVER}/rest/v1/saves${query}`, { cache: 'no-store', signal: AbortSignal.timeout(12_000), ...init, headers: { apikey: KEY, 'x-family': fam, 'content-type': 'application/json', prefer: 'return=representation', ...init.headers } });
  return r;
};
const ok = async (r: Response) => { if (!r.ok) throw new Error(`saves ${r.status}`); return (await r.json()) as Row[]; };
/** every file of the family with its version, without what is in it */
export const list = async (fam: string) => ok(await ask(fam, '?select=id,v,gone'));
export const read = async (fam: string, id: string): Promise<Row | null> => (await ok(await ask(fam, `?select=id,v,body,gone&id=eq.${id}`)))[0] ?? null;
/** Write a file over version `was` (0 = it must not be there yet). The new version, or null when somebody else wrote first. */
export async function write(fam: string, id: string, was: number, body: string, gone = false, keepalive = false): Promise<number | null> {
  if (!was) { const r = await ask(fam, '?select=id,v', { method: 'POST', body: JSON.stringify({ fam, id, body, gone }), keepalive }); if (r.status === 409) return null; return (await ok(r))[0].v; }
  return (await ok(await ask(fam, `?select=id,v&id=eq.${id}&v=eq.${was}`, { method: 'PATCH', body: JSON.stringify({ body, gone }), keepalive })))[0]?.v ?? null;
}
