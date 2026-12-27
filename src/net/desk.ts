// Both children on one computer, each in a browser of their own (two windows side by side). Then the browsers share
// what there is only once: each game listens to one controller, uses half of the graphics card, and one of them
// plays the music. That it is the same computer is seen by what the browsers say about it (`print`).
// Which controller is whose: one of the two asks "Press ✕ on your controller". Both browsers see every controller, so
// the other one sees the same press at the same moment and knows: that one is not mine. A browser cannot tell two
// controllers of the same kind apart in any other way, and they may have other numbers in the other browser.
import { pads } from '../engine/input';
import type { Team } from './team';

const css = `#mw-desk { position: fixed; inset: 0; z-index: 60; display: none; align-items: center; justify-content: center; background: #0b1020b0; font: 700 clamp(24px, 3.4vw, 54px)/1.25 Fredoka, system-ui, sans-serif; color: #23304f; text-align: center; }
#mw-desk > div { background: #fffbef; border-radius: 34px; padding: 34px 46px; box-shadow: 0 10px 0 #0003; max-width: 82vw; } #mw-desk i { display: block; font-style: normal; font-size: 2.6em; line-height: 1.15; } #mw-desk b { display: inline-block; width: 1.5em; line-height: 1.5em; border-radius: 50%; background: #3d63ff; color: #fff; } #mw-desk small { display: block; font-size: 0.55em; font-weight: 500; margin-top: 0.7em; opacity: 0.75; }`;
const KEY = 'mw.mypad';
/** the same in every browser of one computer, and hardly ever on another one */
function print() {
  let card = ''; try { const gl = document.createElement('canvas').getContext('webgl2'), x = gl?.getExtension('WEBGL_debug_renderer_info'); card = x ? String(gl!.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* no card, no name */ }
  return [card, navigator.hardwareConcurrency, screen.width, screen.height, screen.colorDepth, navigator.platform, Intl.DateTimeFormat().resolvedOptions().timeZone].join('|');
}
export interface DeskTools { team: Team; say: (t: string) => void; /** a child plays, no loading screen or first question is up */ ready: () => boolean }
export class Desk {
  /** the friend plays on this computer too */ same = false;
  private me = print(); private el: HTMLDivElement | null = null; private asking = false; private friendAsks = 0; private done = false; private was: number[] = []; private key = '';
  /** when each controller was pressed last */ private hit = new Map<number, number>(); private taken = new Set<number>();
  constructor(private k: DeskTools) {
    const team = k.team, tell = () => team.tell('desk', this.me);
    team.on('desk', (p: string, f) => { const same = p === this.me; if (same !== this.same) { this.same = same; this.done = false; this.taken.clear(); const n = Number(sessionStorage.getItem(KEY) ?? NaN); if (same && Number.isInteger(n)) { pads.own = n; this.done = true; } if (!same) pads.own = null; } if (!f.asleep) void 0; });
    team.on('desk:ask', (on: boolean) => { this.friendAsks = on ? performance.now() : 0; });
    team.on('desk:mine', (pad: boolean) => { this.friendAsks = 0; if (pad) this.theirs(); else this.taken.clear(); });
    team.on('desk:again', () => this.reset());
    const joined = team.onJoin; team.onJoin = (f) => { joined(f); tell(); }; const left = team.onLeft; team.onLeft = (f) => { left(f); if (!team.friends.size) { this.same = false; this.close(); pads.own = null; pads.rest = false; } };
    addEventListener('keydown', (e) => { if (e.repeat) return; if (this.asking) { e.preventDefault(); e.stopImmediatePropagation(); this.claim(-1); } else if (e.code === 'KeyG' && this.same) { this.reset(); team.tell('desk:again'); } }, true);
  }
  /** one of the two is silent */ get music() { return !this.same || this.k.team.leading; }
  private reset() { this.done = false; pads.own = null; this.taken.clear(); this.friendAsks = 0; sessionStorage.removeItem(KEY); }

  /** a controller was pressed in the friend's hands just now: it is theirs. Of two, the other one is ours. */
  private theirs() {
    const now = performance.now(); let k = -1, t = now - 1500; for (const [i, h] of this.hit) if (h > t) { t = h; k = i; } if (k < 0) return; this.taken.add(k); const rest = this.list().filter((i) => !this.taken.has(i));
    if (pads.own === k) { pads.own = null; this.done = false; } if (!this.done && rest.length < 2) this.own(rest[0] ?? -1);
  }
  private list() { return [...(navigator.getGamepads?.() ?? [])].filter((g): g is Gamepad => !!g && g.connected).map((g) => g.index); }
  private own(i: number) { pads.own = i; this.done = true; sessionStorage.setItem(KEY, String(i)); }
  private claim(i: number) { if (i < 0) this.done = true; if (i < 0) pads.own = -1; else this.own(i); this.k.team.tell('desk:mine', i >= 0); this.close(); }
  private close() { if (!this.asking) return; this.asking = false; this.el!.style.display = 'none'; this.k.team.tell('desk:ask', false); }
  private ask() {
    if (!this.el) { const st = document.createElement('style'); st.textContent = css; document.head.append(st); this.el = document.createElement('div'); this.el.id = 'mw-desk'; document.body.append(this.el); }
    const n = this.k.team.me.name; this.el.innerHTML = `<div><i>🎮</i>${n.replace(/[<&]/g, '')}, press <b>✕</b> on your controller!<small>No controller? Press any key.</small></div>`; this.el.style.display = 'flex'; this.asking = true; this.k.team.tell('desk:ask', true); this.k.say(`${n}! Press the X button on your controller!`);
  }

  /** once a frame, before the controllers are read */
  update() {
    const now = performance.now(), news: number[] = []; for (const g of navigator.getGamepads?.() ?? []) if (g?.connected) { const on = g.buttons.some((b) => b.pressed) ? 1 : 0; if (on && !this.was[g.index]) { this.hit.set(g.index, now); news.push(g.index); } this.was[g.index] = on; }
    if (!this.same) return; const team = this.k.team, list = this.list(), waits = this.friendAsks > now - 60000;
    if (this.asking) { const i = news.find((q) => !this.taken.has(q)); if (i != null) this.claim(i); }
    // (ours was plugged in again and got another number)
    else if (this.done && (pads.own ?? -1) >= 0 && !list.includes(pads.own!)) { const i = news.find((q) => !this.taken.has(q)); if (i != null) this.own(i); }
    else if (!this.done && list.length && !waits && this.k.ready() && (team.leading || this.taken.size)) this.ask();
    pads.rest = this.asking || !this.done && waits;
  }
}
