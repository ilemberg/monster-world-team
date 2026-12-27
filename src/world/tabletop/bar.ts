// A row of big buttons low in the picture, for a child who sits at a table: the stick or the arrows move, the button of
// the pad, Space or a click takes one.
const css = `#mw-bar { position: fixed; left: 50%; bottom: 4.5vh; transform: translateX(-50%); z-index: 12; display: none; gap: 14px; font: 700 clamp(18px, 1.9vw, 34px)/1.1 Fredoka, system-ui, sans-serif; } #mw-bar button { all: unset; cursor: pointer; background: #fffbef; color: #23305a; border-radius: 26px; padding: .5em 1.05em; box-shadow: 0 5px 0 #0003; white-space: nowrap; border: 5px solid transparent; transition: transform .12s; } #mw-bar button.on { border-color: #ffc928; background: #fff2b8; transform: translateY(-6px) scale(1.06); }`;
export interface Button { id: string; text: string }
export class Bar {
  private el: HTMLDivElement | null = null; private key = ''; private list: Button[] = []; at = 0; onPick: (id: string) => void = () => {};
  /** `focus` false = the child is somewhere else (on the cards) */
  show(list: Button[] | null, onPick: (id: string) => void = () => {}, focus = true) {
    this.onPick = onPick; const key = list ? JSON.stringify(list) : ''; if (!list && !this.key) return; if (!this.el) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); this.el = document.createElement('div'); this.el.id = 'mw-bar'; document.body.append(this.el); }
    if (key !== this.key) { const same = !!list && list.map((b) => b.id).join() === this.list.map((b) => b.id).join(); this.key = key; this.list = list ?? []; if (!same) this.at = 0; this.el.style.display = list ? 'flex' : 'none'; this.el.replaceChildren(...this.list.map((b, i) => { const q = document.createElement('button'); q.textContent = b.text; q.tabIndex = -1; q.onpointerdown = (e) => e.preventDefault(); q.onpointerenter = () => { this.at = i; }; q.onclick = () => { this.at = i; this.onPick(b.id); }; return q; })); }
    [...this.el.children].forEach((c, i) => c.classList.toggle('on', focus && i === this.at));
  }
  /** how high it stands (percent of the picture): over the line about the buttons, over the cards */ lift(k: number) { if (this.el) this.el.style.bottom = k + 'vh'; }
  get on() { return this.list.length > 0; } get now() { return this.list[this.at] ?? null; }
  /** false = there is nothing further on that side */
  move(d: number) { const n = this.at + d; if (n < 0 || n >= this.list.length) return false; this.at = n; return true; }
  press() { const b = this.now; if (b) this.onPick(b.id); }
}
