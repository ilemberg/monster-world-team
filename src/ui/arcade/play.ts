// The big screen an arcade game is played on: in front of a cabinet in the game store, or anywhere
// with the pocket game. It reads the keys, the mouse and the pad itself, because a game needs them
// more often than the world does; the world outside is not drawn meanwhile.
import type { LearnUi } from '../learnUi';
import type { Learner } from '../../learn/engine';
import { readPad } from '../../engine/input';
import { GAMES } from './games';
import { H, NO_PAD, W, type Game, type Pad, type Play } from './kit';
import { sfx } from '../../audio/sfx';

const css = `
#mw-arcade{position:fixed;inset:0;z-index:62;display:none;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(circle at 50% 30%,#3a2a78,#120c2c 75%);font-family:Fredoka,system-ui,sans-serif;color:#fff;user-select:none}
#mw-arcade.on{display:flex}
#mw-arcade .cab{position:relative;width:min(96vw,calc(88vh * 1.3333));display:flex;flex-direction:column;gap:1.2vh}
#mw-arcade .top{display:flex;align-items:center;justify-content:space-between;font-weight:700;font-size:clamp(20px,3.6vh,38px);padding:0 1vw}
#mw-arcade .st span{opacity:.25;filter:grayscale(1);transition:all .3s;display:inline-block}#mw-arcade .st span.on{opacity:1;filter:none;transform:scale(1.15)}
#mw-arcade .scr{position:relative;border:1.2vh solid var(--c);border-radius:3vh;overflow:hidden;box-shadow:0 0 6vh var(--c);background:#000;line-height:0}
#mw-arcade canvas{width:100%;display:block}
#mw-arcade .over{position:absolute;inset:0;background:#120c2ccc;display:none;flex-direction:column;align-items:center;justify-content:center;gap:2vh;line-height:1.25;text-align:center;padding:4%}
#mw-arcade .over.on{display:flex}#mw-arcade .over h1{margin:0;font-size:clamp(30px,7vh,72px)}#mw-arcade .over p{margin:0;font-size:clamp(20px,3.8vh,38px);font-weight:600;max-width:88%}
#mw-arcade .big{font-size:clamp(40px,10vh,96px)}#mw-arcade .bts{display:flex;gap:2vh;flex-wrap:wrap;justify-content:center}
#mw-arcade .mw-b{font:700 clamp(18px,3.4vh,34px) Fredoka,system-ui,sans-serif;border:0;border-radius:2.4vh;padding:1.6vh 3vh;background:#fff;color:#23305a;cursor:pointer}#mw-arcade .mw-b.go{background:#ffd23f}#mw-arcade .mw-b.f{outline:.8vh solid #7af2ff}
#mw-arcade .mw-b.x{padding:.5vh 1.6vh;font-size:clamp(16px,2.6vh,26px);background:#ffffff22;color:#fff}`;

export interface ArcadeTools { ui: LearnUi; learner(): Learner | null; pay(n: number): void; ask(title: string, icon: string, note: string): Promise<boolean | null> }
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };

export class Arcade {
  private el = document.createElement('div'); private cv!: HTMLCanvasElement; private g!: CanvasRenderingContext2D; private down = new Map<string, [number, number]>(); private hit = { a: false, dx: 0, dy: 0 }; private prev = { x: 0, y: 0, a: false }; private hold = false;
  private mouse: Pad['mouse'] = null; private click: Pad['click'] = null; private raf = 0; private last = 0;
  /** for tests: the game that is on */ game: Game | null = null; play_: Play | null = null; private running = false; private quit: (() => void) | null = null;
  constructor(private T: ArcadeTools) {
    const s = document.createElement('style'); s.textContent = css; document.head.append(s); this.el.id = 'mw-arcade'; document.body.append(this.el);
    addEventListener('keydown', (e) => { if (!this.running) return; const k = KEYS[e.code]; if (k) { e.preventDefault(); if (!e.repeat) { this.down.set(e.code, k); if (k[0]) this.hit.dx = k[0]; if (k[1]) this.hit.dy = k[1]; this.mouse = null; } } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); if (!e.repeat) this.hit.a = true; this.hold = true; } });
    addEventListener('keyup', (e) => { this.down.delete(e.code); if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') this.hold = false; }); addEventListener('blur', () => { this.down.clear(); this.hold = false; });
  }
  get open() { return this.el.classList.contains('on'); }
  best(id: string) { return this.T.learner()?.p.scores?.[id] ?? 0; }
  stars(id: string) { const g = GAMES.find((q) => q.id === id)!; return g.goals.filter((n) => this.best(id) >= n).length; }
  /** play until the child has had enough; gives back how many new stars were won */
  async run(game: Game): Promise<number> {
    const { ui } = this.T, L = this.T.learner(); if (!L || this.open) return 0; const el = this.el, easy = L.track === 'reading'; let won = 0; this.game = game; el.style.setProperty('--c', game.color);
    el.innerHTML = `<div class="cab"><div class="top"><span>${game.icon} ${game.name}</span><span class="st"><span>⭐</span><span>⭐</span><span>⭐</span></span><span class="lv"></span><span class="sc">0</span><button class="mw-b x">✖</button></div><div class="scr"><canvas width="${W * 2}" height="${H * 2}"></canvas><div class="over"></div></div></div>`;
    this.cv = el.querySelector('canvas')!; this.g = this.cv.getContext('2d')!; const over = el.querySelector<HTMLElement>('.over')!; el.classList.add('on');
    const spot = (e: PointerEvent) => { const r = this.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }; this.cv.addEventListener('pointermove', (e) => { this.mouse = spot(e); }); this.cv.addEventListener('pointerdown', (e) => { this.click = this.mouse = spot(e); this.hold = true; }); this.cv.addEventListener('pointerup', () => { this.hold = false; });
    el.querySelector('.x')!.addEventListener('click', () => this.quit?.());
    const claim = () => ui.claim(el, (e) => { if (e.code === 'Escape') this.quit?.(); else if (!this.running && !(e as KeyboardEvent).repeat && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE')) ui.press(); }); claim();
    /** a card over the game; the first button has the focus, and a moment passes so that mashing the button does not choose */
    const card = (html: string, bts: [string, boolean?][], wait = 0) => new Promise<number>((res) => { over.innerHTML = html + '<div class="bts"></div>'; over.classList.add('on'); this.quit = () => done(bts.length - 1); const x = el.querySelector<HTMLButtonElement>('.x')!; x.style.visibility = 'hidden'; x.disabled = true; const done = (i: number) => { this.quit = null; over.classList.remove('on'); over.innerHTML = ''; x.style.visibility = ''; x.disabled = false; res(i); };
      setTimeout(() => { const b = over.querySelector('.bts'); if (!b) return; bts.forEach(([t, go], i) => { const q = document.createElement('button'); q.className = `mw-b${go ? ' go' : ''}`; q.textContent = t; q.addEventListener('click', () => done(i)); b.append(q); }); ui.refocus(0); }, wait); });
    const pad = L && ui ? !!readPad() : false; let p = this.play_ = game.make(easy); this.paint(p); const move = pad ? '🕹️' : '⬅️ ⬆️ ⬇️ ➡️', btn = game.button ? `<p>${pad ? '✕' : 'Space'}: ${game.button}</p>` : '';
    let go = await card(`<div class="big">${game.icon}</div><h1>${game.name}</h1><p>${game.how}</p><p>${move}</p>${btn}`, [['Play', true], ['Not now']]) === 0;
    while (go) {
      let helped = false, stopped = false;
      for (;;) {
        stopped = !(await this.loop(p)); if (stopped || helped) break;
        const i = await card(`<div class="big">💔</div><p>One more try? Answer a question!</p>`, [['Yes!', true], ['No, I am done']], 650); if (i) break; helped = true; el.style.visibility = 'hidden'; ui.release(); const ok = await this.T.ask(game.name, game.icon, 'Get it right to keep playing!'); el.style.visibility = ''; claim(); if (!ok) break; p.revive(); this.paint(p); await new Promise((r) => setTimeout(r, 500));
      }
      const old = this.best(game.id), was = this.stars(game.id), top = p.score > old; if (top) { (L.p.scores ??= {})[game.id] = p.score; L.save(); } const now = this.stars(game.id), fresh = now - was, n = game.goals.filter((q) => p.score >= q).length, pay = fresh * 5 + n; won += fresh; if (pay) this.T.pay(pay);
      const next = game.goals.find((q) => q > this.best(game.id)); go = await card(`<div class="big">${n ? '⭐'.repeat(n) : '🎮'}</div><h1>${p.score}</h1>${top && old ? '<p>🎉 Your best ever!</p>' : ''}${pay ? `<p>🪙 +${pay}</p>` : ''}${next ? `<p>Next star: ${next}</p>` : '<p>👑 You have all the stars!</p>'}`, [['Again', true], ['Done']], stopped ? 0 : 500) === 0;
      if (go) p = this.play_ = game.make(easy);
    }
    el.classList.remove('on'); el.innerHTML = ''; ui.release(); this.game = this.play_ = null; return won;
  }
  private paint(p: Play) { this.g.setTransform(2, 0, 0, 2, 0, 0); p.draw(this.g); const q = <T extends Element>(s: string) => this.el.querySelectorAll<T & HTMLElement>(s); q('.sc')[0].textContent = String(p.score); const lv = '❤️'.repeat(Math.max(0, p.lives)); if (q('.lv')[0].textContent !== lv) q('.lv')[0].textContent = lv; q('.st span').forEach((s, i) => s.classList.toggle('on', p.score >= this.game!.goals[i])); }
  /** what the child does right now */
  private pad(): Pad {
    let x = 0, y = 0; for (const [a, b] of this.down.values()) { x += a; y += b; } const j = readPad(); let a = this.hit.a, hold = this.hold, { dx, dy } = this.hit;
    if (j) { const ax = (j.ax[0] ?? 0) + (j.b[15] ? 1 : 0) - (j.b[14] ? 1 : 0), ay = (j.ax[1] ?? 0) + (j.b[13] ? 1 : 0) - (j.b[12] ? 1 : 0), sx = Math.abs(ax) > 0.5 ? Math.sign(ax) : 0, sy = Math.abs(ay) > 0.5 && Math.abs(ay) >= Math.abs(ax) ? Math.sign(ay) : 0, sx2 = sy ? 0 : sx, b = !!(j.b[0] || j.b[2]); if (sx2 && sx2 !== this.prev.x) dx = sx2; if (sy && sy !== this.prev.y) dy = sy; if (b && !this.prev.a) a = true; this.prev = { x: sx2, y: sy, a: b }; if (Math.abs(ax) > 0.2) x += ax; if (Math.abs(ay) > 0.2) y += ay; hold ||= b; if (sx || sy) this.mouse = null; }
    const r: Pad = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), dx, dy: dx ? 0 : dy, a, hold, click: this.click, mouse: this.mouse }; this.hit = { a: false, dx: 0, dy: 0 }; this.click = null; return r;
  }
  /** runs until the game is over (true) or the child stops (false) */
  private loop(p: Play): Promise<boolean> {
    this.running = true; this.down.clear(); this.hold = false; this.mouse = this.click = null; this.hit = { a: false, dx: 0, dy: 0 }; const j = readPad(); this.prev = { x: 0, y: 0, a: !!(j?.b[0] || j?.b[2]) }; (document.activeElement as HTMLElement | null)?.blur?.();
    return new Promise((res) => { const end = (ok: boolean) => { cancelAnimationFrame(this.raf); this.running = false; this.quit = null; res(ok); }; this.quit = () => end(false); this.last = performance.now();
      const f = (now: number) => { this.raf = requestAnimationFrame(f); const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (document.hidden) return; this.tick(dt); if (p.over) end(true); }; this.raf = requestAnimationFrame(f); });
  }
  /** one frame (tests call it by hand, with what is pressed) */
  tick(dt: number, pad?: Partial<Pad>) {
    const p = this.play_; if (!p || p.over) return; const h = pad ? { ...NO_PAD, ...pad } : this.pad(), was = p.score, had = p.lives; p.step(dt, h); this.paint(p);
    if (p.lives < had || p.over) sfx('ouch'); else if (p.score > was) sfx('blip', { rate: 1 + Math.min(0.5, (p.score - was) / 200) }); else if (h.a || h.click) sfx('blop');
  }
  /** the pocket game: pick one of the eight, play, pick again */
  async pocket() { const { ui } = this.T; for (;;) { let at = -1; await ui.pickGrid('🎮 Pocket game', () => null, () => GAMES.map((g) => ({ icon: g.icon, name: g.name, note: '⭐'.repeat(this.stars(g.id)) || '·' })), (i) => { at = i; return false; }, 4); if (at < 0) return; await this.run(GAMES[at]); } }
}
