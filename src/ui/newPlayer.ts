// "New player" under "Who's playing?": type a name, pick Logan's level or Caleb's level, and play with
// a saved game of one's own on this computer.
import type { LearnUi } from './learnUi';
import { addPlayer, nameTaken, tidyName, type Kid } from '../learn/save';
import { KIDS } from '../learn/engine';

/** what each level is about, for the child who picks */
const ABOUT = { math: ['✖️', 'Times tables and more'], reading: ['🔤', 'Letters and first words'] } as const;

/** The new player's name, or null when they went back. */
export async function newPlayer(ui: LearnUi): Promise<Kid | null> {
  let name = '', bad = '';
  for (;;) {
    const { i, text } = await ui.form(`<p class="big">➕ New player</p><p>What is your name?</p><input type="text" value="${name}" placeholder="Your name" autocomplete="off" spellcheck="false" maxlength="12"><p class="bad">${bad}</p><div class="row2"><button class="mw-b go" data-i="0">Next</button><button class="mw-b" data-i="1">Back</button></div>`);
    if (i !== 0) return null; name = tidyName(text);
    if (!/[\p{L}\p{N}]/u.test(name)) { bad = 'Type your name first.'; continue; }
    if (nameTaken(name)) { bad = `There is already a ${name} here. Try another name.`; continue; }
    bad = '';
    const p = await ui.form(`<p class="big">Hi ${name}! Pick your level.</p><div class="row2">${KIDS.map((k, n) => `<button class="mw-b" data-i="${n}"><span class="face" style="background:${k.color}">${ABOUT[k.track][0]}</span>${k.name}'s level<br><small>${ABOUT[k.track][1]}</small></button>`).join('')}</div><div class="row2"><button class="mw-b" data-i="2">Back</button></div>`);
    const level = KIDS[p.i]; if (!level) continue;
    if (addPlayer({ name, track: level.track })) return name;
    bad = 'There is no room for another player on this computer.';
  }
}
