// "This is me!": who the child is in the world. Girl or boy, one of five heights, and the hair. It comes once, before the
// very first game; later all of it is in the dressing room (first page). The child stands on the stage on the left and
// changes at once. A new child already wears something random and the big green button has the focus, so one press goes on. Everything is a picture, so nobody has to read, and none of it makes anybody faster or stronger.
import type { LearnUi } from './learnUi';
import type { DressingRoom } from './dressing';
import type { Wear } from '../actors/look';
import { asBody, CATALOG, DEFAULT_WEAR, firstCut, isNew, item, randomWear, type Slot } from '../actors/outfit';
import { say } from './learnUi';

const css = `
#mw-me { place-items: stretch; } body:has(#mw-me.on) :is(#mw-badge, #mw-mission, #mw-way, #mw-toast) { display: none !important; }
#mw-me .box { position: absolute; right: 2vw; top: 3vh; bottom: 3vh; width: 50vw; box-sizing: border-box; background: #fffbef; border-radius: 28px; padding: 1.8vh 20px; display: flex; flex-direction: column; justify-content: space-between; gap: 1vh; }
#mw-me h1 { margin: 0; font-size: min(38px, 5vh); text-align: center; }
#mw-me .row { display: grid; gap: 10px; } #mw-me .row .mw-b { min-width: 0; padding: 5px; border-radius: 18px; font-size: min(17px, 2.2vh); line-height: 1.15; display: flex; flex-direction: column; align-items: center; gap: 2px; background: #fff; }
#mw-me .row .mw-b.on { background: #b9f0a4; } #mw-me canvas { border-radius: 13px; background: #cfe4ff; aspect-ratio: 1; }
#mw-me .body { grid-template-columns: repeat(2, max-content); justify-content: center; gap: 26px; } #mw-me .body canvas { height: 21vh; } #mw-me .body .mw-b { font-size: min(26px, 3.2vh); padding: 7px 7px 4px; }
#mw-me .tall { grid-template-columns: repeat(5, max-content); justify-content: center; } #mw-me .tall canvas { height: min(15vh, 8vw); }
#mw-me .style { grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 7px; } #mw-me .style canvas { width: 100%; } #mw-me .style .mw-b { font-size: min(14px, 1.9vh); }
#mw-me .hair { display: flex; justify-content: center; gap: 12px; } #mw-me .hair .mw-b { flex: none; width: min(46px, 6vh); height: min(46px, 6vh); border-radius: 50%; padding: 0; border: 4px solid #fff; box-shadow: 0 0 0 2px #23305a33; } #mw-me .hair .mw-b.on { box-shadow: 0 0 0 5px #7bdc6a; } #mw-me .hair .mw-b.f { box-shadow: 0 0 0 5px #ffc928; }
#mw-me .go { align-self: stretch; font-size: min(40px, 5.2vh); padding: 1.6vh 20px; border-radius: 24px; animation: mw-go 1.1s ease-in-out infinite; }
`;
const ROWS: Slot[] = ['body', 'tall', 'style', 'hair'];

/** Asks, and gives back the clothes with the choice in them. `tall` = the height that is picked at first. */
export function pickMe(ui: LearnUi, room: DressingRoom, wear: Wear, name: string, tall: string): Promise<Wear> {
  if (!document.getElementById('mw-me-css')) { const s = document.createElement('style'); s.id = 'mw-me-css'; s.textContent = css; document.head.appendChild(s); }
  let w: Wear = { ...DEFAULT_WEAR, body: 'body-boy', tall, ...wear };
  /** the hair and pants that come with a girl and with a boy, until the child picks hair */ let cut: Record<string, Partial<Wear>> | null = isNew(wear) ? { 'body-girl': firstCut('body-girl'), 'body-boy': firstCut('body-boy') } : null;
  if (cut) w = { ...randomWear(w), ...cut[w.body!] };
  const el = document.createElement('div'); el.id = 'mw-me'; el.className = 'mw-ov on'; document.body.appendChild(el);
  const free = (s: Slot) => CATALOG.filter((i) => i.slot === s && !i.price && !i.shop), hex = (c = 0) => '#' + c.toString(16).padStart(6, '0');
  el.innerHTML = `<div class="box"><h1></h1>${ROWS.map((s) => `<div class="row ${s}">${free(s).map((i) => `<button class="mw-b" data-id="${i.id}"${s === 'hair' ? ` aria-label="${i.name}" style="background:${hex(i.color)}"></button>` : `><canvas width="${s === 'body' ? 260 : 150}" height="${s === 'body' ? 260 : 150}"></canvas>${s === 'tall' ? '' : i.name}</button>`}`).join('')}</div>`).join('')}<button class="mw-b go">✔ Done!</button></div>`;
  el.querySelector('h1')!.textContent = `Who are you, ${name}?`;
  const all = [...el.querySelectorAll<HTMLButtonElement>('[data-id]')], go = el.querySelector<HTMLButtonElement>('.go')!;
  /** without a hat or costume, so the hair shows */ const bare = (o: Wear) => { const q = { ...o }; delete q.hat; delete q.suit; return q; };
  const put = (id: string): Wear => { const i = item(id)!; return i.slot === 'body' ? { ...asBody(w, id), ...cut?.[id] } : { ...w, [i.slot]: id }; };
  const paint = (pop: boolean) => {
    room.show(bare(w), pop);
    for (const b of all) { const i = item(b.dataset.id)!; b.classList.toggle('on', w[i.slot] === i.id); const c = b.querySelector('canvas'); if (c) room.picture(c, bare(put(i.id)), i.slot); }
  };
  room.open(bare(w)); room.part('tall'); paint(false);
  return new Promise((res) => {
    for (const b of all) b.onclick = () => { ui.refocus([...all, go].indexOf(b)); w = put(b.dataset.id!); if (item(b.dataset.id)!.slot === 'style') cut = null; room.part('tall'); paint(true); if (item(b.dataset.id)!.slot !== 'hair') say(item(b.dataset.id)!.name); };
    go.onclick = () => { ui.release(); el.remove(); room.close(); res(w); };
    const ask = () => void say(`This is you, ${name}! Do you like it? Then press the big green button. Or change what you want!`);
    ui.claim(el, (e) => { if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); ui.press(); } }, ask); ui.refocus(all.length); ask();
  });
}
