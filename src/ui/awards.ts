// Shows what learn/awards.ts works out: the ring and the level on the name badge, the party when a
// level or a badge is reached (it never stops the game, only a present every tenth level is a card),
// new places on the map, and the screen with all trophies and badges.
import type { Vector3 } from 'three';
import { BADGES, STATUS, TIERS, TOP, levelCoins, levelOf, nextGift, starsOf, statusOf, tierOf, toNext, type Badge } from '../learn/awards';
import type { Learner } from '../learn/engine';
import type { LearnUi } from './learnUi';
import { TALES, type TaleId } from '../world/tales/list';
import { item } from '../actors/outfit';
import { say, isSpeaking } from '../audio/voice';
import { sfx } from '../audio/sfx';

const css = `
#mw-badge .ring { position: relative; width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; background: conic-gradient(#ffb800 calc(var(--k, 0) * 1turn), #e6dfc8 0); margin: -3px 0 -3px -2px; }
#mw-badge .ring .dot { width: 33px; height: 33px; box-shadow: 0 0 0 2px #fffbef; } #mw-badge .ring b { position: absolute; right: -9px; bottom: -6px; min-width: 15px; padding: 1px 4px 2px; border-radius: 99px; background: #23305a; color: #ffe14d; font-size: 13px; line-height: 1.1; text-align: center; box-shadow: 0 0 0 2px #fffbef; }
#mw-badge .ring + span { margin-left: 5px; }
#mw-level { position: fixed; left: 50%; top: 15vh; transform: translateX(-50%); z-index: 15; pointer-events: none; font-family: Fredoka, system-ui, sans-serif; text-align: center; display: none; }
#mw-level.on { display: block; } #mw-level .in { animation: mw-lv 3.4s both; } @keyframes mw-lv { 0% { transform: scale(0) rotate(-25deg); } 9% { transform: scale(1.18) rotate(4deg); } 14% { transform: scale(1) rotate(0); } 90% { transform: scale(1); opacity: 1; } 100% { transform: scale(.6) translateY(-60px); opacity: 0; } }
#mw-level .star { width: 190px; height: 190px; margin: 0 auto; display: grid; place-items: center; font-size: 66px; font-weight: 700; color: #7a4a00; position: relative; } #mw-level .star svg { position: absolute; inset: 0; animation: mw-sp 3.4s ease-out both; filter: drop-shadow(0 6px 0 #0003); } @keyframes mw-sp { from { transform: rotate(-90deg); } to { transform: rotate(8deg); } } #mw-level .star i { position: relative; font-style: normal; padding-top: 8px; }
#mw-level .txt { font-size: 40px; font-weight: 700; color: #fff; text-shadow: 0 3px 0 #0007, 0 0 14px #0006; line-height: 1.1; } #mw-level .txt small { display: block; font-size: 26px; font-weight: 600; margin-top: 4px; }
.mw-medal { border-radius: 50%; display: grid; place-items: center; background: var(--c); box-shadow: inset 0 0 0 6px #ffffff66, 0 5px 0 #0003; position: relative; } .mw-medal.rainbow { background: conic-gradient(#ff6b6b, #ffb347, #ffe66b, #7bdc6a, #6bb8ff, #b48cff, #ff6b6b); } .mw-medal > span { background: #fffbef; border-radius: 50%; width: 70%; height: 70%; display: grid; place-items: center; }
#mw-level .mw-medal { width: 150px; height: 150px; font-size: 64px; margin: 0 auto 6px; }
#mw-awards { background: #0b1020aa; } #mw-awards .box { background: #fffbef; border-radius: 30px; box-shadow: 0 8px 0 #0003, 0 0 0 5px #ffc928; padding: 18px 26px 16px; width: 1180px; flex: none; box-sizing: border-box; }
#mw-awards .top { display: flex; align-items: center; gap: 18px; } #mw-awards .lv { width: 104px; height: 104px; flex: none; position: relative; display: grid; place-items: center; font-size: 36px; font-weight: 700; color: #7a4a00; } #mw-awards .lv svg { position: absolute; inset: 0; } #mw-awards .lv i { position: relative; font-style: normal; padding-top: 5px; }
#mw-awards .who { flex: 1; font-size: 30px; font-weight: 700; } #mw-awards .bar { height: 24px; border-radius: 99px; background: #e9e6f2; overflow: hidden; margin: 6px 0 4px; box-shadow: inset 0 2px 0 #0002; } #mw-awards .bar i { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #ffd23f, #ff9a2a); } #mw-awards .who small { font-size: 19px; font-weight: 500; }
#mw-awards h3 { margin: 12px 0 6px; font-size: 24px; } #mw-awards .g { display: grid; grid-template-columns: repeat(8, 1fr); gap: 8px; }
#mw-awards .it { padding: 8px 4px 7px; min-width: 0; font-size: 15px; font-weight: 600; line-height: 1.05; display: flex; flex-direction: column; align-items: center; gap: 5px; } #mw-awards .it .cup { width: 62px; height: 62px; display: grid; place-items: center; font-size: 40px; position: relative; } #mw-awards .it .cup::before { content: ''; position: absolute; left: 8px; right: 8px; bottom: -3px; height: 11px; border-radius: 5px; background: linear-gradient(#ffd75a, #d99a1c); box-shadow: 0 3px 0 #a86f10; }
#mw-awards .it.no .cup span { filter: brightness(0) opacity(.28); } #mw-awards .it.no .cup::before { background: #d9d4e4; box-shadow: 0 3px 0 #c2bcd0; } #mw-awards .it.no { color: #8a86a0; }
#mw-awards .it .mw-medal { width: 58px; height: 58px; font-size: 26px; } #mw-awards .it .mini { width: 74%; height: 7px; border-radius: 99px; background: #e9e6f2; overflow: hidden; } #mw-awards .it .mini i { display: block; height: 100%; background: #7bdc6a; }
#mw-awards .say2 { min-height: 34px; margin-top: 10px; font-size: 21px; font-weight: 600; text-align: center; display: flex; gap: 14px; align-items: center; justify-content: center; } #mw-awards .say2 .mw-b { font-size: 19px; padding: 7px 16px; }`;
const STAR = (fill: string) => `<svg viewBox="-52 -52 104 104"><path d="M${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 26 : 48; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join('L')}Z" fill="${fill}" stroke="#fff6d8" stroke-width="6" stroke-linejoin="round"/></svg>`;
const medal = (icon: string, tier: number) => `<div class="mw-medal ${tier === 4 ? 'rainbow' : ''}" style="--c:${TIERS[tier].color}"><span>${icon}</span></div>`;

export interface AwardTools {
  ui: LearnUi; learner(): Learner | null; onCoins(): void; wear(id: string): void; confetti(big: boolean): void;
  /** the places on the map, for "New place!" */ places: { name: string; icon: string; p: Vector3; at?: Vector3 }[]; inCity(p: Vector3): boolean;
  /** lead the way to the monster of this adventure */ lead(id: TaleId): void; ready(id: TaleId): boolean;
}
const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export class Awards {
  stars = 0; level = 1; private shown = -1; private tick = 0; private spot = 0; private banner: HTMLDivElement; private box: HTMLDivElement; private left = 0; private queue: { html: string; text: string; coins: number; big: boolean }[] = []; private busy = false; private kid = '';
  constructor(private k: AwardTools) {
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    this.banner = document.createElement('div'); this.banner.id = 'mw-level'; document.body.append(this.banner); this.box = document.createElement('div'); this.box.id = 'mw-awards'; this.box.className = 'mw-ov'; document.body.append(this.box);
  }
  private calm = false;
  /** work it out again now (another child plays, a save came in) */
  refresh() { this.tick = 0; this.shown = -1; this.queue = []; }

  /** `free`: nothing else is going on that a party would disturb; `at`: where the child is out in the world */
  update(dt: number, free: boolean, at: Vector3 | null) {
    this.calm = free;
    const L = this.k.learner(); if (!L) return; const p = L.p; if (p.name !== this.kid) { this.kid = p.name; this.refresh(); this.left = 0; this.banner.className = ''; }
    if (this.left > 0) { this.left -= dt; if (this.left <= 0) this.banner.className = ''; }
    if (at && (this.spot -= dt) < 0) { this.spot = 0.4; this.look(at); }
    if ((this.tick -= dt) < 0) { this.tick = 1; this.stars = starsOf(p); this.level = levelOf(this.stars); const k = Math.round(toNext(this.stars).k * 40) / 40, id = this.level * 100 + k; if (id !== this.shown) { this.shown = id; this.k.ui.setLevel(this.level, k); } if (free && !this.busy) this.news(); }
    if (free && this.queue.length && this.left <= 0 && !this.busy && !this.k.ui.toasting && !isSpeaking()) { const q = this.queue.shift()!; sfx('level'); this.banner.innerHTML = `<div class="in">${q.html}</div>`; this.banner.className = 'on'; this.left = 3.4; L.addCoins(q.coins); this.k.onCoins(); this.k.confetti(q.big); void say(q.text, { pitch: 1.35, rate: 1.02 }); }
  }
  /** a place the child has never been to */
  private look(at: Vector3) {
    const p = this.k.learner()!.p, f = (p.found ??= []); for (const pl of this.k.places) { const id = `place:${slug(pl.name)}`; if (f.includes(id)) continue; const c = pl.at ?? pl.p, r = this.k.inCity(c) ? 17 : 75; if (Math.hypot(at.x - c.x, at.z - c.z) > r && !(Math.hypot(pl.p.x - c.x, pl.p.z - c.z) < 60 && Math.hypot(at.x - pl.p.x, at.z - pl.p.z) < 12)) continue; f.push(id); this.k.learner()!.save(); this.k.ui.toast(`${pl.icon} You found a new place: ${pl.name}!`, 2.6); this.spot = 3; return; }
  }
  /** anything reached since the last time? */
  private news() {
    const L = this.k.learner()!, p = L.p, lv = this.level, was = p.rank;
    if (was == null) { // the first time with levels: what was done before counts too
      const b: Record<string, number> = {}; for (const q of BADGES) { const t = tierOf(q, p); if (t) b[q.id] = t; } p.badges = b; p.rank = lv; L.save(); if (lv < 2) return; void this.welcome(lv, Object.keys(b).length); return;
    }
    for (const q of BADGES) { const t = tierOf(q, p), o = p.badges?.[q.id] ?? 0; if (t <= o) continue; (p.badges ??= {})[q.id] = t; L.save(); this.queue.push({ html: `${medal(q.icon, t)}<div class="txt">${TIERS[t].name} badge!<small>${q.name}: ${q.steps[t - 1]} ${q.what}</small></div>`, text: `${TIERS[t].name} badge! ${q.name}!`, coins: [0, 5, 10, 20, 50][t], big: t > 2 }); }
    if (lv <= was) return; p.rank = lv; L.save(); let coins = 0; for (let n = was + 1; n <= lv; n++) coins += levelCoins(n); const s = statusOf(lv), up = statusOf(was) !== s;
    this.queue.unshift({ html: `<div class="star">${STAR(s.color)}<i>${lv}</i></div><div class="txt">LEVEL ${lv}!<small>${s.icon} ${s.name} &nbsp; +${coins} 🪙</small></div>`, text: up ? `Level ${lv}! Now you are ${/^[AEIOU]/.test(s.name) ? 'an' : 'a'} ${s.name.toLowerCase()}!` : `Level ${lv}!`, coins, big: up });
    if (up) void this.presents(was, lv);
  }
  private give(from: number, to: number) { const L = this.k.learner()!, out: string[] = []; for (const s of STATUS) if (s.gift && s.from > from && s.from <= to && !L.p.owned.includes(s.gift)) { L.p.owned.push(s.gift); out.push(s.gift); } L.save(); return out; }
  private async presents(from: number, to: number) { const g = this.give(from, to); await new Promise((r) => setTimeout(r, 4200)); while (!this.calm) await new Promise((r) => setTimeout(r, 1000)); this.busy = true; try { for (const id of g) await this.present(id, to); } finally { this.busy = false; } }
  private async present(id: string, lv: number) { const it = item(id); if (!it || this.k.ui.open) return; const s = statusOf(lv), i = await this.k.ui.story(it.icon, `<p style="font-size:30px;font-weight:700;margin:4px 0">A present for level ${s.from}!</p><p style="font-size:26px;margin:4px 0">${it.name}</p>`, [{ text: 'Put it on!' }, { text: 'Later' }], `A present for you! ${it.name}!`); if (i === 0) this.k.wear(id); }
  private async welcome(lv: number, badges: number) {
    this.busy = true; this.k.ui.toast('', 0); const g = this.give(0, lv), s = statusOf(lv), c = lv * 2; this.k.learner()!.addCoins(c); this.k.onCoins(); this.k.confetti(true);
    const i = await this.k.ui.story('⭐', `<p style="font-size:34px;font-weight:700;margin:4px 0">You are level ${lv}!</p><p style="font-size:24px;margin:4px 0">${s.icon} ${s.name}. Everything you did counts!<br>${badges} badges${g.length ? `, ${g.length} present${g.length > 1 ? 's' : ''} for your closet` : ''} and +${c} 🪙</p>`, [{ text: 'Show me!' }, { text: 'Cool!' }], `Wow! You are level ${lv} already! Everything you did counts!`); this.busy = false; if (i === 0) await this.open();
  }

  /** All trophies and badges. */
  open(): Promise<void> {
    const L = this.k.learner(); if (!L) return Promise.resolve(); const p = L.p; this.stars = starsOf(p); this.level = levelOf(this.stars); const lv = this.level, s = statusOf(lv), n = toNext(this.stars), gift = nextGift(lv), it = gift && item(gift.gift), won = (id: string) => !!p.found?.includes(`trophy:${id}`), many = TALES.filter((t) => won(t.id)).length;
    const bar = (b: Badge) => { const t = tierOf(b, p); if (t === 4) return 1; const lo = t ? b.steps[t - 1] : 0; return (b.count(p) - lo) / (b.steps[t] - lo); };
    this.box.innerHTML = `<div class="box"><div class="top"><div class="lv">${STAR(s.color)}<i>${lv}</i></div><div class="who">${s.icon} ${p.name}, ${s.name}<div class="bar"><i style="width:${Math.round(n.k * 100)}%"></i></div><small>${lv >= TOP ? 'You did it! There is nothing higher!' : `⭐ ${n.left} more for level ${lv + 1}`}${it ? ` &nbsp;·&nbsp; level ${gift!.from}: ${it.icon} ${it.name}` : ''}</small></div><button class="mw-b no x">Done</button></div>
      ${TALES.some((t) => this.k.ready(t.id)) ? `<h3>🏆 Trophies ${many} of ${TALES.filter((t) => this.k.ready(t.id)).length}</h3>` : ''}<div class="g">${TALES.map((t, i) => (!this.k.ready(t.id) ? '' : `<button class="mw-b it${won(t.id) ? '' : ' no'}" data-t="${i}"><div class="cup"><span>${t.icon}</span></div>${won(t.id) ? t.name : '???'}</button>`)).join('')}</div>
      <h3>🎖️ Badges</h3><div class="g">${BADGES.map((b, i) => `<button class="mw-b it" data-b="${i}">${medal(b.icon, tierOf(b, p))}${b.name}<div class="mini"><i style="width:${Math.round(bar(b) * 100)}%"></i></div></button>`).join('')}</div><div class="say2"></div></div>`;
    this.box.classList.add('on'); this.k.ui.toast('', 0); const inner = this.box.querySelector<HTMLElement>('.box')!; inner.style.zoom = String(Math.min(1, (innerHeight * 0.94) / (inner.scrollHeight + 10), (innerWidth * 0.94) / 1180)); const line = this.box.querySelector<HTMLDivElement>('.say2')!;
    return new Promise((res) => {
      let last = ''; const close = () => { this.box.classList.remove('on'); this.k.ui.release(); res(); }, tell = (t: string, btn?: [string, () => void]) => { last = t; line.innerHTML = `<span>${t}</span>`; if (btn) { const b = document.createElement('button'); b.className = 'mw-b go'; b.textContent = btn[0]; b.addEventListener('click', btn[1]); line.append(b); } void say(t, { pitch: 1.3 }); };
      this.box.querySelector('.x')!.addEventListener('click', close);
      this.box.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => b.addEventListener('click', () => { const t = TALES[Number(b.dataset.t)]; tell(won(t.id) ? `${t.name}. You won this trophy!` : t.hint, [won(t.id) ? 'Play again' : 'Show me the way', () => { close(); this.k.lead(t.id); }]); }));
      this.box.querySelectorAll<HTMLButtonElement>('[data-b]').forEach((b) => b.addEventListener('click', () => { const q = BADGES[Number(b.dataset.b)], t = tierOf(q, p), c = q.count(p); tell(t === 4 ? `${q.name}: ${c} ${q.what}. Rainbow! That is the best there is!` : `${q.name}: ${c} ${q.what}. ${q.steps[t]} for ${TIERS[t + 1].name.toLowerCase()}! ${c ? '' : q.how}`); }));
      this.k.ui.claim(this.box, (e) => { if (e.code === 'Escape') close(); else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') this.k.ui.press(); }, () => { if (last) void say(last, { pitch: 1.3 }); }); this.k.ui.refocus(1);
    });
  }
}
