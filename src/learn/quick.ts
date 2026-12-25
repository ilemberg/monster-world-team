// One quick learning question for little jobs around the world (stocking a shelf,
// a hoop bonus, the cabin's cocoa). Right → true, wrong → false (after a gentle splat),
// quit → null. Uses the same engine, so placement, spacing and mastery all count.
import type { LearnUi } from '../ui/learnUi';
import type { Asked, Learner } from './engine';

/** the question on screen right now (for tests) */
export const quick: { cur: Asked | null } = { cur: null };

export async function askOne(ui: LearnUi, L: Learner, title: string, icon: string, note: string, rightText = 'Yes! Well done!'): Promise<boolean | null> {
  const reading = L.track === 'reading';
  let quit = false, resolveQuit = () => {};
  const quitP = new Promise<null>((r) => { resolveQuit = () => r(null); });
  ui.startDuel(title, icon);
  ui.onQuit = () => { quit = true; ui.hideCard(); ui.endDuel(); resolveQuit(); };
  L.startGame();
  try {
    const a = L.next(); quick.cur = a;
    if (a.isNew) { await Promise.race([ui.example(a, reading), quitP]); if (quit) return null; }
    const ans = await Promise.race([ui.ask(a, reading, note), quitP]);
    if (!ans) return null;
    const res = L.answer(a, ans.right, ans.helped, ans.ms, ans.think);
    if (res.levelUp) ui.toast('⭐ New level! ⭐');
    if (ans.right) { ui.right(rightText); await new Promise((r) => setTimeout(r, 900)); return true; }
    ui.hideCard();
    await Promise.race([ui.splat(a, ans.given, reading, 'water'), quitP]);
    return quit ? null : false;
  } finally {
    quick.cur = null;
    if (!quit) { ui.hideCard(); ui.endDuel(); }
  }
}
