// The "Saved game" cards behind the name badge: play on another computer with a family code, start
// one child over from the very beginning (held down for 3 seconds, never by accident), or bring the
// old game back.
import type { LearnUi } from './learnUi';
import { everybody, NAMES, oldGame, readSave, stopSaving, type Kid } from '../learn/save';
import { allSent, familyCode, join, oddWords, pushAll, share, startOver } from '../learn/cloud';

const btn = (i: number, text: string, cls = '') => `<button class="mw-b ${cls}" data-i="${i}">${text}</button>`, row = (...b: string[]) => `<div class="row2">${b.join('')}</div>`;
const again = () => { stopSaving(); location.reload(); };
const coins = (n: Kid) => `${n} 🪙 ${readSave(n)?.coins ?? 0}`;

export async function savedGame(ui: LearnUi, kid: Kid) {
  if (familyCode()) await Promise.race([pushAll(), new Promise((r) => setTimeout(r, 2500))]);
  const old = everybody().filter((n) => oldGame(n)), how = !familyCode() || !NAMES.includes(kid) ? 'It saves by itself all the time, on this computer.' : allSent() ? 'It is saved here and online, for all your computers.' : 'It is saved here. It goes online as soon as the internet is back.';
  const { i } = await ui.form(`<p class="big">💾 ${kid}'s game is saved</p><p>${how}</p>${row(btn(0, '💻 Play on another computer'), btn(1, '🔄 Start over'), ...(old.length ? [btn(2, '⏪ Bring back an old game')] : []), btn(3, '▶️ Back to the game'))}`, old.length ? 3 : 2);
  if (i === 0) await otherComputer(ui); else if (i === 1) await startAgain(ui); else if (i === 2) await bringBack(ui, old);
}

/** show the family code, or make one */
async function otherComputer(ui: LearnUi) {
  let code = familyCode(), bad = '';
  while (!code) {
    const { i } = await ui.form(`<p class="big">💻 Play on another computer</p><p>For grown-ups: this makes a secret family code of 5 words. Type it on the other computer and Logan's and Caleb's games are there too. From then on they stay the same everywhere.</p><p class="bad">${bad}</p>${row(btn(0, '🔑 Make our family code', 'go'), btn(1, 'I have a code'), btn(2, 'Back'))}`);
    if (i === 1) return typeCode(ui); if (i !== 0) return;
    code = await share(); bad = 'That did not work. Is the internet on?';
  }
  await pushAll();
  const { i } = await ui.form(`<p class="big">🔑 Our family code</p><div class="words">${code.split('-').map((w) => `<b>${w}</b>`).join('')}</div><p>On the other computer, open the game, click "I have a family code" under "Who's playing?" and type these 5 words. You only do it once.</p><p>Write them down and keep them secret: whoever has the words can open the games.</p>${row(btn(0, 'Done', 'go'), btn(1, 'Type another code'))}`);
  if (i === 1) await typeCode(ui);
}

/** a code from another computer */
export async function typeCode(ui: LearnUi): Promise<void> {
  let bad = '', was = '';
  for (;;) {
    const { i, text } = await ui.form(`<p class="big">🔑 Type our family code</p><input type="text" value="${was.replace(/[^a-zA-Z -]/g, '')}" placeholder="5 words" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80"><p class="bad">${bad}</p>${row(btn(0, 'Get our games', 'go'), btn(1, 'Back'))}`);
    if (i !== 0) return; was = text; const odd = oddWords(text), got = await join(text);
    if (got === 'ok') { await ui.form(`<p class="big">🎉 Here are your games!</p><p>${NAMES.map(coins).join(' &nbsp; ')}</p>${row(btn(0, "Let's play!", 'go'))}`); return again(); }
    bad = got === 'offline' ? 'I can\'t reach the saved games. Is the internet on?' : odd.length ? `I don't know the word "${odd[0]}". Look at how it is spelled.` : 'No games with that code. Check the 5 words and their order.';
  }
}

/** One child back to the very start. Nothing happens by accident: it takes 3 seconds of holding, and the old game is kept. */
export async function startAgain(ui: LearnUi, kid?: Kid) {
  if (!kid) { const all = everybody(), { i } = await ui.form(`<p class="big">🔄 Who starts over?</p>${row(...all.map((n, k) => btn(k, n)), btn(all.length, 'Nobody', 'go'))}`, all.length); kid = all[i]; if (!kid) return; }
  const { i } = await ui.form(`<p class="big">🔄 Start ${kid}'s game over?</p><p>Everything ${kid} has goes back to the very start: coins, clothes, pets, missions, treasures and learning.${familyCode() && NAMES.includes(kid) ? ' On all your computers.' : ''}</p><p><b>Everybody else's game stays just as it is.</b></p>${row(btn(0, 'No, keep playing', 'go'), btn(1, `Hold for 3 seconds: start ${kid} over`, 'hold'))}`);
  if (i !== 1) return; await startOver(kid); localStorage.removeItem('mw.who'); again();
}

async function bringBack(ui: LearnUi, who: Kid[]) {
  const { i } = await ui.form(`<p class="big">⏪ Bring back an old game?</p><p>This is the game from before you started over. The game from now is kept, so you can switch back again.</p>${row(btn(9, 'No', 'go'), ...who.map((n, k) => btn(k, `Hold for 3 seconds: ${n} 🪙 ${oldGame(n)!.coins}`, 'hold')))}`);
  const kid = who[i]; if (!kid) return; await startOver(kid, true); localStorage.removeItem('mw.who'); again();
}
