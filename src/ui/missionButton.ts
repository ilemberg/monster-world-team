// One button for every mission, always at the same spot top left: the picture of what to do next.
// A click, N on the keyboard or left on the pad's d-pad starts the next mission right there, goes on
// with one that rests, or tells what to do now and leads the way again.
import { stopVoice } from '../audio/voice';
import type { LearnUi } from './learnUi';

/** what there is to do, said by whoever runs it (the two first missions, the saga, a mini adventure) */
export interface Quest {
  icon: string; text: string;
  /** not begun yet, or having a rest: the button jumps, and one press is all it takes */ waits?: boolean;
  /** start it, or lead the way again */ go: () => void;
  /** not now */ later?: () => void; /** the word for that */ stop?: string;
}

export class MissionButton {
  private el = document.createElement('button'); private shown = ''; private t = 0; private was = false; private opening = false;
  /** a game, a card or the big map is up */ hidden = false;
  /** started indoors: it begins as soon as the child is out */ private next: { go: () => void; t: number; out: number } | null = null;

  constructor(private k: {
    ui: LearnUi; now: () => Quest | null; /** the sign on the pad or the key for it */ key: () => string;
    /** null: go ahead. 'out': leave this room first. Anything else is said instead. */ blocked: () => 'out' | string | null; leave: () => void; /** on the way: Boo tells how */ onGo: () => void; /** a child with the Hopper can be there at once (null: not from here) */ hop?: () => (() => void) | null;
  }) {
    this.el.id = 'mw-mission'; this.el.setAttribute('aria-label', 'Mission'); this.el.style.display = 'none'; document.body.append(this.el);
    this.el.addEventListener('click', () => { this.el.blur(); void this.open(); });
  }

  /** what it shows */ now() { return this.k.now(); }
  /** Each frame: the picture, and what waits for the door. */
  update(dt: number) {
    if (this.hidden !== this.was) { this.was = this.hidden; this.t = 0; }
    if (this.next) { this.next.t -= dt; const b = this.k.blocked(); if (!b) { const g = this.next.go; this.next = null; g(); this.k.onGo(); } else if (this.next.t <= 0) this.next = null; else if (b === 'out' && (this.next.out -= dt) <= 0) { this.next.out = 2; this.k.leave(); } }
    if ((this.t -= dt) > 0) return; this.t = 0.25; const q = this.hidden ? null : this.k.now(), html = q ? `<span>${q.icon}</span>${q.waits ? `<b>${this.k.key()}</b>` : ''}` : '';
    if (html === this.shown) return; this.shown = html; this.el.innerHTML = html; this.el.style.display = q ? 'flex' : 'none'; this.el.classList.toggle('waits', !!q?.waits);
  }

  async open(q = this.k.now()) {
    if (!q || this.hidden || this.opening || this.k.ui.open) return;
    if (q.waits) {
      const b = this.k.blocked(); if (b && b !== 'out') { this.k.ui.toast(b, 2.6); return; }
      if (b) { this.next = { go: q.go, t: 25, out: 0 }; return; } q.go(); this.k.onGo(); return;
    }
    this.opening = true; let i = 0; const hop = this.k.hop?.() ?? null;
    try { i = await this.k.ui.story(q.icon, `<p style="font-size:26px;font-weight:700;margin:6px 0">${q.text}</p>`, [...(hop ? [{ text: '🌀 Hop!' }] : []), { text: "Let's go!" }, ...(q.later ? [{ text: q.stop ?? 'Later' }] : [])], hop ? `${q.text} Hop there, or go with me?` : q.text, 'KeyN'); } finally { this.opening = false; }
    stopVoice(); if (hop && i === 0) { q.go(); hop(); return; } if (hop && i > 0) i--;
    if (i === 1) q.later?.(); else if (i === 0) { q.go(); this.k.onGo(); }
  }
}
