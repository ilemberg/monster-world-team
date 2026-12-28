// The keys to a family's world. Every family has a random secret, made with the family and given out by the server for
// the right password only (supabase/migrations). From it come a key that locks everything before it is sent (saved
// games, the letters two browsers write to find each other), a scrambled name for the world and one for each player.
import { TEST, home } from './home';
export const homeLock = () => lockOf((home() ?? TEST).secret);

const enc = new TextEncoder(), dec = new TextDecoder(), hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
export interface Lock { key: CryptoKey; /** the family's scrambled name */ fam: string; /** the scrambled name of the family's meeting place */ room: string; /** the scrambled name of one of its files */ id: (name: string) => Promise<string> }
/** a new family's secret */
export const newSecret = () => hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
/** What is sent instead of the password. The family's id is in it, so the same password looks different for each family. */
export async function proofOf(id: string, password: string) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFC').trim()), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(`monster-world family ${id}`), iterations: 600_000 }, base, 256));
}
const locks = new Map<string, Promise<Lock>>();
export function lockOf(code: string) {
  let l = locks.get(code); if (!l) locks.set(code, (l = (async () => {
    const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']), bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('monster-world team 1'), iterations: 400_000 }, base, 512);
    const own = new Uint8Array(bits.slice(32)), scramble = async (what: string) => { const w = enc.encode(what), b = new Uint8Array(own.length + w.length); b.set(own); b.set(w, own.length); return hex(await crypto.subtle.digest('SHA-256', b)); };
    return { key: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), fam: await scramble('family'), room: await scramble('room'), id: (name: string) => scramble(`file ${name.toLowerCase()}`) };
  })())); return l;
}

const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const un64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const pipe = async (b: BlobPart, s: CompressionStream | DecompressionStream) => new Response(new Blob([b]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer();
/** Lock some bytes: a text nobody can read without the key. */
export async function sealBytes(l: Lock, body: BufferSource) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, l.key, body), out = new Uint8Array(12 + c.byteLength); out.set(iv); out.set(new Uint8Array(c), 12); return b64(out); }
export async function openBytes(l: Lock, s: string) { const b = un64(s); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, l.key, b.slice(12)); }
/** Lock anything that can be written as JSON (squeezed first). */
export const seal = async (l: Lock, x: unknown) => sealBytes(l, await pipe(JSON.stringify(x), new CompressionStream('gzip')));
export const unseal = async <T,>(l: Lock, s: string): Promise<T> => JSON.parse(dec.decode(await pipe(await openBytes(l, s), new DecompressionStream('gzip'))));
