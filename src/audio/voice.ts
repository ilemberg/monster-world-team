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

/** A monster's own voice: low and slow for big ones, squeaky for small ones. */
export function monsterVoice(seed: number, size: number): VoiceStyle {
  const r = (Math.sin(seed * 12.9898) * 43758.5453) % 1, f = Math.abs(r);
  return { pitch: Math.max(0.2, Math.min(2, 1.55 - (size - 1) * 1.6 + (f - 0.5) * 0.6)), rate: 0.95 + f * 0.25 };
}
export const PET_VOICE: VoiceStyle = { pitch: 1.9, rate: 1.15 };
export const stopVoice = () => window.speechSynthesis?.cancel();
