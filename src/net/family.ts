// The family code: five words that open the family's world. It never leaves the browser. From it come a key that
// locks everything before it is sent (saved games, the letters two browsers write to find each other), a scrambled
// family name and a scrambled file name for each player, so nobody without the code can find or read anything.
const CODE = 'mw.family';
/** easy words to read out and type: 256 of them, 5 in a code */
const WORDS = ('apple arrow baby bacon badge bagel ball banana band bank barn basket bat beach bean bear bed bee bell berry bike bird blanket boat bone book boot bottle bowl box branch bread brick bridge brush bubble bucket bug bunny bus butter button cactus cake camel camera candle candy cap car carrot castle cat cave chair cheese cherry chick circle circus clock cloud clown coat coconut coin comet cookie corn couch cow crab crayon crown cup curtain daisy dance deer desk diamond dinner dish dog doll donkey donut door dragon dream dress drum duck eagle ear earth egg elbow engine fairy farm feather fence fern field finger fire fish flag flower flute fog forest fork fox frog fruit garden gate ghost giant gift giraffe glove goat gold goose grape grass guitar hammer hand hat hawk heart hill honey horn horse house igloo island jacket jam jar jelly jet jungle kettle key king kite kitten ladder lake lamp leaf lemon letter lion lizard magic mango map mask milk mirror mitten monkey moon mouse mud muffin museum mushroom needle nest night noodle nose nut ocean octopus olive onion orange otter oven owl paint pancake panda paper park parrot peach peanut pear pebble pen penguin piano pickle picnic pig pillow pilot pirate pizza planet plant plum pocket pond pony popcorn potato pumpkin puppet puppy puzzle queen rabbit radio rain rainbow ring river robot rocket roof rope rose ruler sail salad sand scarf school shark sheep shell ship shoe silver sky snail snow soap sock song soup spider spoon star sun').split(' ').slice(0, 256);
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map((b) => WORDS[b]).join('-');
/** what was typed, tidied up; null when a word is not one of ours */
export const tidy = (s: string) => { const w = s.toLowerCase().split(/[^a-z]+/).filter(Boolean); return w.length === 5 && w.every((q) => WORDS.includes(q)) ? w.join('-') : null; };
/** the words that are not ours, to show what was typed wrong */
export const oddWords = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((q) => q && !WORDS.includes(q));
export const familyCode = () => localStorage.getItem(CODE);
export const keepCode = (code: string) => localStorage.setItem(CODE, code);

const enc = new TextEncoder(), dec = new TextDecoder(), hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
export interface Lock { key: CryptoKey; /** the family's scrambled name */ fam: string; /** the scrambled name of the family's meeting place */ room: string; /** the scrambled name of one of its files */ id: (name: string) => Promise<string> }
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
/** Lock some bytes: a text nobody can read without the code. */
export async function sealBytes(l: Lock, body: BufferSource) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, l.key, body), out = new Uint8Array(12 + c.byteLength); out.set(iv); out.set(new Uint8Array(c), 12); return b64(out); }
export async function openBytes(l: Lock, s: string) { const b = un64(s); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, l.key, b.slice(12)); }
/** Lock anything that can be written as JSON (squeezed first). */
export const seal = async (l: Lock, x: unknown) => sealBytes(l, await pipe(JSON.stringify(x), new CompressionStream('gzip')));
export const unseal = async <T,>(l: Lock, s: string): Promise<T> => JSON.parse(dec.decode(await pipe(await openBytes(l, s), new DecompressionStream('gzip'))));
