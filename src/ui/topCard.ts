// The card at the top of the screen while a game is on: a question with its three colours, a clock,
// points. One line, gone as soon as the game is over.
const css = `#mw-top { position: fixed; left: 50%; top: 14px; transform: translateX(-50%); z-index: 12; display: none; font: 700 clamp(17px, 1.9vw, 34px)/1.2 Fredoka, system-ui, sans-serif; text-align: center; color: #23305a; pointer-events: none; max-width: 66vw; } #mw-top .q { background: #fffbef; border-radius: 24px; padding: 10px 24px; box-shadow: 0 5px 0 #0003; display: inline-block; text-wrap: balance; } #mw-top .n { display: inline-block; margin-top: 8px; background: #23305acc; color: #fff; border-radius: 18px; padding: 4px 18px; font-size: .8em; } #mw-top .a { display: inline-block; border-radius: 14px; padding: 2px 14px; margin: 6px 5px 0; color: #fff; }
body.mw-topped #where { top: calc(var(--mw-top, 100px) + 8px); } body.mw-topped #mw-toast { top: calc(var(--mw-top, 100px) + 52px); }`;
export class TopCard {
  private el: HTMLDivElement | null = null; private now = '';
  /** `q` = the question (html), `n` = the small line under it (clock and points) */
  show(q: string | null, n: string | null = null) {
    const html = (q ? `<div class="q">${q}</div>` : '') + (n ? `<div>${`<span class="n">${n}</span>`}</div>` : ''); if (html === this.now) return; this.now = html;
    if (!this.el) { const st = document.createElement('style'); st.textContent = css; document.head.append(st); this.el = document.createElement('div'); this.el.id = 'mw-top'; document.body.append(this.el); }
    this.el.style.display = html ? 'block' : 'none'; this.el.innerHTML = html; document.body.classList.toggle('mw-topped', !!html); if (html) document.body.style.setProperty('--mw-top', `${14 + this.el.offsetHeight}px`); // big words and little notes go under it
  }
  clear() { this.show(null); }
  /** is there anything on it now */ get on() { return !!this.now; }
}
/** one for the whole game */
export const topCard = new TopCard();
