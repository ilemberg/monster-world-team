// Chrome's speech voices: the reading track's prompts and the monsters' lines.
// Picks the most natural English voice the computer has (Windows' "Online (Natural)"
// voices, then Google's), and gives each monster its own pitch and speed.

let voices: SpeechSynthesisVoice[] = [];
let best: SpeechSynthesisVoice | null = null;
function load() {
  const s = window.speechSynthesis; if (!s) return;
  voices = s.getVoices().filter((v) => /^en/i.test(v.lang));
  const rank = (v: SpeechSynthesisVoice) =>
    (/natural/i.test(v.name) ? 40 : 0) + (/online/i.test(v.name) ? 10 : 0) + (/aria|jenny|ana|emma|ava/i.test(v.name) ? 8 : 0) +
    (/google us english/i.test(v.name) ? 30 : /google/i.test(v.name) ? 20 : 0) + (/en-US/i.test(v.lang) ? 5 : 0);
  best = [...voices].sort((a, b) => rank(b) - rank(a))[0] ?? null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  load();
  window.speechSynthesis.addEventListener?.('voiceschanged', load);
}

export interface VoiceStyle { pitch?: number; rate?: number }
let speaking = 0;
export const isSpeaking = () => speaking > 0;

/** Say something. Cuts off whatever was being said. Resolves when it finishes (or a time limit passes). */
export function say(text: string, style: VoiceStyle = {}): Promise<void> {
  text = text.replace(/<[^>]*>/g, ' '); // (cards have bold words and little pictures in them)
  const s = window.speechSynthesis; if (!s || !text) return Promise.resolve();
  if (!best) load();
  s.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (best) u.voice = best;
  u.rate = style.rate ?? 0.9; u.pitch = style.pitch ?? 1.1;
  speaking++;
  return new Promise((res) => {
    let done = false;
    const fin = () => { if (done) return; done = true; speaking = Math.max(0, speaking - 1); res(); };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, 1200 + text.length * 95);
    s.speak(u);
  });
}

/** Read a whole page. `onWord` gets the place in the text of each word as it is said (from the voice itself when it
 *  tells, otherwise worked out from the length of the words). `done` is true when it was read to the end. */
export function readAloud(text: string, onWord: (at: number) => void, style: VoiceStyle = {}): { done: Promise<boolean>; stop(): void } {
  const s = window.speechSynthesis, rate = style.rate ?? 0.92; let over = false, told = false, timer = 0, end: (ok: boolean) => void = () => {}; const done = new Promise<boolean>((r) => { end = r; });
  const words = [...text.matchAll(/\S+/g)].map((m) => ({ at: m.index!, ms: (170 + m[0].length * 46 + (/[.!?]"?$/.test(m[0]) ? 420 : /,$/.test(m[0]) ? 200 : 0)) / rate }));
  const fin = (ok: boolean) => { if (over) return; over = true; clearTimeout(timer); speaking = Math.max(0, speaking - 1); end(ok); };
  const guess = (i: number) => { if (over || told) return; if (i >= words.length) { if (!s || !best) fin(true); return; } onWord(words[i].at); timer = window.setTimeout(() => guess(i + 1), words[i].ms); };
  speaking++;
  if (!best) load(); if (!s || !best) { guess(0); return { done, stop: () => fin(false) }; }
  s.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = best; u.rate = rate; u.pitch = style.pitch ?? 1.08;
  u.onstart = () => guess(0); u.onboundary = (e) => { if (e.name && e.name !== 'word') return; told = true; clearTimeout(timer); if (!over) onWord(e.charIndex); }; u.onend = () => fin(true); u.onerror = () => fin(false);
  setTimeout(() => fin(true), 4000 + text.length * 120); s.speak(u);
  return { done, stop: () => { fin(false); s.cancel(); } };
}

/** A monster's own voice: low and slow for big ones, squeaky for small ones. */
export function monsterVoice(seed: number, size: number): VoiceStyle {
  const r = (Math.sin(seed * 12.9898) * 43758.5453) % 1, f = Math.abs(r);
  return { pitch: Math.max(0.2, Math.min(2, 1.55 - (size - 1) * 1.6 + (f - 0.5) * 0.6)), rate: 0.95 + f * 0.25 };
}
export const PET_VOICE: VoiceStyle = { pitch: 1.9, rate: 1.15 };
export const stopVoice = () => window.speechSynthesis?.cancel();
