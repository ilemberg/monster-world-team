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

/** where the arrows lead just now */
export interface Way { /** 0 = straight ahead, turning right */ turn: number | null; meters: number | null; /** the child picked this place on the map: its name instead of the mission */ name?: string; icon?: string; /** what to do first (the train, a door) */ first?: string }

export class MissionButton {
  /** beside the button: what to do, which way and how far (ilya, 2026-12-25: "the mission needs to be clear") */
  private line = document.createElement('button'); private dial = document.createElement('i'); private words = document.createElement('span'); private said = ''; private a = 0; private newT = 0; private newFor = '';
  /** the mission rests after "Later", until its step changes or the child asks again */ private off = ''; private leadT = 3;
  private el = document.createElement('button'); private shown = ''; private t = 0; private was = false; private opening = false;
  /** a game, a card or the big map is up */ hidden = false;
  /** started indoors: it begins as soon as the child is out */ private next: { go: () => void; t: number; out: number } | null = null;

  constructor(private k: {
    ui: LearnUi; now: () => Quest | null; /** the sign on the pad or the key for it */ key: () => string;
    /** null: go ahead. 'out': leave this room first. Anything else is said instead. */ blocked: () => 'out' | string | null; leave: () => void; /** which way it is */ way: () => Way | null; /** nobody leads to the mission any more though it goes on, and it is far: lead again */ lost: () => boolean; /** on the way: Boo tells how */ onGo: () => void; /** a child with the Hopper can be there at once (null: not from here) */ hop?: () => (() => void) | null;
  }) {
    this.el.id = 'mw-mission'; this.el.setAttribute('aria-label', 'Mission'); this.el.style.display = 'none'; document.body.append(this.el);
    this.line.id = 'mw-way'; this.line.style.display = 'none'; this.dial.innerHTML = '<svg viewBox="-12 -12 24 24"><path d="M0 -10 L9 8 L0 3.5 L-9 8 Z" fill="#ffd23f" stroke="#23305a" stroke-width="2" stroke-linejoin="round"/></svg>'; this.line.append(this.dial, this.words); document.body.append(this.line); this.line.addEventListener('click', () => { this.line.blur(); void this.open(); });
    this.el.addEventListener('click', () => { this.el.blur(); void this.open(); });
  }

  /** what it shows */ now() { return this.k.now(); }
  /** Each frame: the picture, and what waits for the door. */
  update(dt: number) {
    if (this.hidden !== this.was) { this.was = this.hidden; this.t = 0; }
    if (this.next) { this.next.t -= dt; const b = this.k.blocked(); if (!b) { const g = this.next.go; this.next = null; g(); this.k.onGo(); } else if (this.next.t <= 0) this.next = null; else if (b === 'out' && (this.next.out -= dt) <= 0) { this.next.out = 2; this.k.leave(); } }
    const w = this.hidden ? null : this.k.way(); if (w?.turn != null) { this.a += Math.atan2(Math.sin(w.turn - this.a), Math.cos(w.turn - this.a)) * Math.min(1, dt * 10); this.dial.style.transform = `rotate(${this.a.toFixed(3)}rad)`; }
    if (this.newT > 0) this.newT -= dt;
    if ((this.t -= dt) > 0) return; this.t = 0.25; const q = this.hidden ? null : this.k.now(); this.tell(q, w); const html = q ? `<span>${q.icon}</span>${q.waits ? `<b>${this.k.key()}</b>` : ''}` : '';
    if (html === this.shown) return; this.shown = html; this.el.innerHTML = html; this.el.style.display = q ? 'flex' : 'none'; this.el.classList.toggle('waits', !!q?.waits);
  }

  /** the line beside the button */
  private tell(q: Quest | null, w: Way | null) {
    const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;'), fresh = !!q?.waits && !w?.name, r = (w?.meters ?? 0) > 100 ? 10 : 5; let h = '';
    if (fresh) { if (this.newFor !== q!.text) { this.newFor = q!.text; this.newT = 12; } if (this.newT > 0) h = `<b>New mission!</b><small>${q!.text}</small>`; }
    else if (w?.name) h = `<b>${w.icon ?? ''} ${esc(w.name)}</b>`; else if (q && this.off !== q.text) h = `<b>${q.text}</b>`;
    if (h && !fresh) { const low = `${w?.meters != null && w.meters > 6 ? `<em>${Math.round(w.meters / r) * r} m</em>` : ''}${w?.first ? esc(w.first) : ''}`; if (low) h += `<small>${low}</small>`; }
    const turn = !!h && w?.turn != null && !fresh; this.dial.style.display = turn ? 'block' : 'none';
    if (h !== this.said) { this.said = h; this.words.innerHTML = h; this.line.style.display = h ? 'flex' : 'none'; }
    if (q && !q.waits && this.off !== q.text && (this.leadT -= 0.25) <= 0) { this.leadT = 3; if (this.k.lost()) q.go(); }
  }

  async open(q = this.k.now()) {
    if (!q || this.hidden || this.opening || this.k.ui.open) return;
    if (q.waits) {
      const b = this.k.blocked(); if (b && b !== 'out') { this.k.ui.toast(b, 2.6); return; }
      if (b) { this.next = { go: q.go, t: 25, out: 0 }; return; } q.go(); this.k.onGo(); return;
    }
    this.opening = true; let i = 0; const hop = this.k.hop?.() ?? null;
    try { i = await this.k.ui.story(q.icon, `<p style="font-size:26px;font-weight:700;margin:6px 0">${q.text}</p>`, [...(hop ? [{ text: '🌀 Hop!' }] : []), { text: "Let's go!" }, ...(q.later ? [{ text: q.stop ?? 'Later' }] : [])], hop ? `${q.text} Hop there, or go with me?` : q.text, 'KeyN'); } finally { this.opening = false; }
    stopVoice(); if (hop && i === 0) { this.off = ''; q.go(); hop(); return; } if (hop && i > 0) i--;
    if (i === 1) { this.off = q.text; q.later?.(); } else if (i === 0) { this.off = ''; q.go(); this.k.onGo(); }
  }
}
