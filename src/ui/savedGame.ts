// The "Saved game" card behind the name badge, and quitting the family. There is no starting over: a fresh start is
// a new player.
import type { LearnUi } from './learnUi';
import { stopSaving, type Kid } from '../learn/save';
import { allSent, pushAll, removePlayer } from '../learn/cloud';
import { online } from '../net/server';
import { home, signOut } from '../net/home';

const btn = (i: number, text: string, cls = '') => `<button class="mw-b ${cls}" data-i="${i}">${text}</button>`, row = (...b: string[]) => `<div class="row2">${b.join('')}</div>`;
const again = () => { stopSaving(); location.reload(); };

export async function savedGame(ui: LearnUi, kid: Kid) {
  await Promise.race([pushAll(), new Promise((r) => setTimeout(r, 2500))]);
  const how = online && allSent() ? 'It is saved here and online, for all your browsers and computers.' : 'It is saved here. It goes online as soon as the internet is back.';
  await ui.form(`<p class="big">💾 ${kid}'s game is saved</p><p>${how}</p>${row(btn(0, '▶️ Back to the game', 'go'))}`);
}

/** For grown-ups: a player leaves the family's world for good. It takes 3 seconds of holding. */
export async function takeOut(ui: LearnUi, kid: Kid) {
  let bad = '';
  for (;;) {
    const { i } = await ui.form(`<p class="big">🗑️ Take ${kid} out of our world?</p><p>Everything ${kid} has is gone for good, on all your computers. Everybody else's game stays just as it is.</p><p class="bad">${bad}</p>${row(btn(0, 'No, keep playing', 'go'), btn(1, `Hold for 3 seconds: take ${kid} out`, 'hold'))}`);
    if (i !== 1) return; if (await removePlayer(kid)) return again(); bad = 'That did not work. Is the internet on?';
  }
}

/** Out of this family, back to the list of families (src/start.ts). `told`: sends what the world is like. False when they stay. */
export async function quitFamily(ui: LearnUi, told: () => Promise<boolean>): Promise<boolean> {
  const h = home(); if (!h) return false;
  const { i } = await ui.form(`<p class="big">🚪 Quit ${esc(h.name)}?</p><p>Everything is saved. To come back you need the family's password.</p>${row(btn(0, 'No, keep playing', 'go'), btn(1, 'Quit'))}`);
  if (i !== 1) return false;
  // what is not online yet stays in this browser, for the next time the family signs in here
  const sent = await Promise.race([pushAll().then(async () => allSent() && await told()), new Promise<boolean>((r) => setTimeout(r, 8000, false))]);
  stopSaving(); signOut(online && sent); location.reload(); return true;
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
