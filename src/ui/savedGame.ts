// The family's door and the "Saved game" cards behind the name badge. The first browser of the family makes a
// code of five words; every other browser types it once. From then on all of them share one world and all saved
// games. There is no starting over: a fresh start is a new player.
import type { LearnUi } from './learnUi';
import { everybody, readSave, stopSaving, type Kid } from '../learn/save';
import { allSent, familyCode, join, oddWords, pushAll, removePlayer, share } from '../learn/cloud';
import { online } from '../net/server';

const btn = (i: number, text: string, cls = '') => `<button class="mw-b ${cls}" data-i="${i}">${text}</button>`, row = (...b: string[]) => `<div class="row2">${b.join('')}</div>`;
const again = () => { stopSaving(); location.reload(); };
const coins = (n: Kid) => `${n} 🪙 ${readSave(n)?.coins ?? 0}`;

/** Before the first game in this browser: into the family's world. */
export async function door(ui: LearnUi) {
  let bad = '';
  while (!familyCode() && online) {
    const { i } = await ui.form(`<p class="big">🌍 One world for the whole family</p><p>For grown-ups: a family code of 5 words brings everybody into the same world. You need it once in every browser.</p><p class="bad">${bad}</p>${row(btn(0, '🔑 We have a code', 'go'), btn(1, 'Make our code'), ...(bad ? [btn(2, 'Play alone for now')] : []))}`);
    if (i === 2) return; if (i === 0) { if (await typeCode(ui, false)) return; bad = ' '; continue; }
    const code = await share(); if (code) await showCode(ui, code); else bad = 'That did not work. Is the internet on?';
  }
}
const showCode = (ui: LearnUi, code: string) => ui.form(`<p class="big">🔑 Our family code</p><div class="words">${code.split('-').map((w) => `<b>${w}</b>`).join('')}</div><p>In every other browser and on every other computer: open the game, click "We have a code" and type these 5 words. You only do it once there.</p><p>Write them down and keep them secret: whoever has the words can come into your world.</p>${row(btn(0, 'Done', 'go'))}`);

export async function savedGame(ui: LearnUi, kid: Kid) {
  if (familyCode()) await Promise.race([pushAll(), new Promise((r) => setTimeout(r, 2500))]);
  const how = !familyCode() ? 'It saves by itself all the time, in this browser.' : allSent() ? 'It is saved here and online, for all your browsers and computers.' : 'It is saved here. It goes online as soon as the internet is back.';
  const { i } = await ui.form(`<p class="big">💾 ${kid}'s game is saved</p><p>${how}</p>${row(btn(0, familyCode() ? '🔑 Our family code' : '🌍 Into the family\'s world'), btn(1, '▶️ Back to the game'))}`, 1);
  if (i !== 0) return; const code = familyCode(); if (code) { await showCode(ui, code); return; } await door(ui); if (familyCode()) again();
}

/** The code from another browser. True when the family's games are here. */
export async function typeCode(ui: LearnUi, reload = true): Promise<boolean> {
  let bad = '', was = '';
  for (;;) {
    const { i, text } = await ui.form(`<p class="big">🔑 Type our family code</p><input type="text" value="${was.replace(/[^a-zA-Z -]/g, '')}" placeholder="5 words" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80"><p class="bad">${bad}</p>${row(btn(0, 'Go in', 'go'), btn(1, 'Back'))}`);
    if (i !== 0) return false; was = text; const odd = oddWords(text), got = await join(text);
    if (got === 'ok') { const all = everybody().filter((n) => readSave(n)); if (all.length) await ui.form(`<p class="big">🎉 Here is your world!</p><p>${all.map(coins).join(' &nbsp; ')}</p>${row(btn(0, "Let's play!", 'go'))}`); if (reload) again(); return true; }
    bad = got === 'offline' ? 'I can\'t reach your world. Is the internet on?' : odd.length ? `I don't know the word "${odd[0]}". Look at how it is spelled.` : 'There is no world with that code. Check the 5 words and their order.';
  }
}

/** For grown-ups: a player leaves the family's world for good. It takes 3 seconds of holding. */
export async function takeOut(ui: LearnUi, kid: Kid) {
  let bad = '';
  for (;;) {
    const { i } = await ui.form(`<p class="big">🗑️ Take ${kid} out of our world?</p><p>Everything ${kid} has is gone for good, on all your computers. Everybody else's game stays just as it is.</p><p class="bad">${bad}</p>${row(btn(0, 'No, keep playing', 'go'), btn(1, `Hold for 3 seconds: take ${kid} out`, 'hold'))}`);
    if (i !== 1) return; if (await removePlayer(kid)) return again(); bad = 'That did not work. Is the internet on?';
  }
}
